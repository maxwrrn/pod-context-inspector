const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

let snapshot;
global.sap = { ui: { define: (_dependencies, factory) => { snapshot = factory(); } } };
require("../util/ContextSnapshot.js");

const item = { sfc: "S1", operationActivity: "OP10", stepId: "10", customFields: { B: 2, A: null } };
const operation = { sfc: "S1", operationActivity: "OP20", stepId: "20", resource: null };
const resources = [{ resource: "R1" }];

test("operation list wins over the work list", () => {
    const result = snapshot.resolveSelection({ workListItem: item, operationActivity: operation, resources });
    assert.equal(result.operation, "OP20");
    assert.equal(result.stepId, "20");
    assert.equal(result.resource, "R1");
});
test("works with only a work list, only an operation list, or neither", () => {
    assert.equal(snapshot.resolveSelection({ workListItem: item }).operation, "OP10");
    assert.equal(snapshot.resolveSelection({ operationActivity: operation }).sfc, "S1");
    assert.equal(snapshot.resolveSelection({}).sfc, null);
    assert.equal(snapshot.resolveSelection({ selectedWorkListItems: [item] }).sfc, "S1");
});
test("flags each problem and stays quiet when all is well", () => {
    const warn = (context) => snapshot.findWarnings(context);
    assert.deepEqual(warn({ workListItem: item, operationActivity: { ...operation, operationActivity: "OP10" }, resources }), []);
    assert.deepEqual(warn({ workListItem: item, operationActivity: operation, resources }), ["warning.staleOperation"]);
    assert.ok(warn({ workListItem: item, operationActivity: { ...operation, sfc: "S2" }, resources }).includes("warning.sfcMismatch"));
    assert.deepEqual(warn({}), ["warning.nothingSelected", "warning.noResource"]);
    assert.ok(warn({ selectedWorkListItems: [item, item], resources }).includes("warning.multipleSfcs"));
});
test("a quantity of zero is a value, not empty", () => {
    const row = snapshot.buildRows({ workListItem: { sfcQuantity: 0 } }).find((entry) => entry.key === "quantity");
    assert.deepEqual(row, { key: "quantity", value: "0", empty: false });
});
test("custom fields are sorted and survive nulls and bad input", () => {
    assert.deepEqual(snapshot.buildCustomFields({ workListItem: item }), [{ name: "A", value: "" }, { name: "B", value: "2" }]);
    assert.deepEqual(snapshot.buildCustomFields({ workListItem: { customFields: ["x"] } }), []);
});
test("long lists are shortened", () => {
    assert.equal(snapshot.describe([1, 2, 3, 4, 5].map((n) => ({ sfc: n })), "sfc"), "1, 2, 3 +2");
    assert.equal(snapshot.describe([], "sfc"), "");
});
test("every language has the same keys", () => {
    const folder = path.join(__dirname, "../i18n");
    const keys = (file) => fs.readFileSync(path.join(folder, file), "utf8").split("\n").filter(Boolean).map((line) => line.split("=")[0]);
    fs.readdirSync(folder).forEach((file) => assert.deepEqual(keys(file), keys("i18n.properties"), file));
});
test("widget sources contain no hash characters, which can break the UI5 loader", () => {
    ["widget/ContextInspector.js", "util/ContextSnapshot.js"].forEach((file) => {
        assert.ok(!fs.readFileSync(path.join(__dirname, "..", file), "utf8").includes("#"), file);
    });
});
