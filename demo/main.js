sap.ui.define([
    "custom/pod2/contextinspector/widget/ContextInspector",
    "sap/dm/dme/pod2/context/PodContext",
    "sap/dm/dme/pod2/context/ModelPath"
], (ContextInspector, PodContext, ModelPath) => {
    "use strict";
    const item = (sfc, operationActivity) => ({
        sfc, operationActivity, stepId: "0010", workCenter: "WC-DEMO", material: "BIKE-BELL", order: "ORDER-7",
        sfcStatusCode: "403", sfcQuantity: 1, customFields: { "ORDER.COLOUR": "Teal", "ITEM.BOX_SIZE": "Small" }
    });
    const operation = (sfc, operationActivity) => ({
        sfc, operationActivity, stepId: "0020", workCenter: "WC-DEMO", resource: null
    });
    const bench = [{ resource: "BENCH-1" }];
    const show = (items, operations, resources) => {
        PodContext.set(ModelPath.SelectedWorkListItems, items);
        PodContext.set(ModelPath.SelectedOperationActivities, operations);
        PodContext.set(ModelPath.FilterResources, resources);
    };
    const scenarios = {
        healthy: () => show([item("SFC-101", "ASSEMBLE")], [operation("SFC-101", "ASSEMBLE")], bench),
        stale: () => show([item("SFC-101", "ASSEMBLE")], [operation("SFC-101", "TEST")], bench),
        mismatch: () => show([item("SFC-102", "ASSEMBLE")], [operation("SFC-101", "ASSEMBLE")], bench),
        multiple: () => show([item("SFC-101", "PACK"), item("SFC-102", "PACK")], [], bench),
        none: () => show([], [], [])
    };
    scenarios.healthy();
    const widget = new ContextInspector({ id: "contextInspector", properties: {} });
    widget.getView().placeAt("pod");
    widget.onInit();
    window.demo = { widget, PodContext, scenarios };
    document.querySelectorAll("[data-scenario]").forEach((button) => {
        button.addEventListener("click", () => scenarios[button.dataset.scenario]());
    });
});
