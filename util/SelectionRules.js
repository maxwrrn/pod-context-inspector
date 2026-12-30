/**
 * Pure functions that turn raw PodContext values into something readable.
 * No UI5 or SAP DM dependencies, so this file can be unit tested in Node.
 */
sap.ui.define([], () => {
    "use strict";

    const MAX_LISTED = 3;

    function isBlank(value) {
        return value === undefined || value === null || value === "";
    }

    function toList(value) {
        return Array.isArray(value) ? value : [];
    }

    /**
     * Works out the active SFC and operation in any POD layout.
     * The operation list wins when present, because the operation held on a
     * work list item can be out of date.
     */
    function resolveSelection(context) {
        const operation = context.operationActivity || null;
        const item = context.workListItem || toList(context.selectedWorkListItems)[0] || null;
        const sources = [];
        if (item) sources.push("workList");
        if (operation) sources.push("operationList");
        return {
            sfc: item?.sfc ?? operation?.sfc ?? null,
            operation: operation?.operationActivity ?? item?.operationActivity ?? null,
            stepId: operation?.stepId ?? item?.stepId ?? null,
            workCenter: operation?.workCenter ?? item?.workCenter ?? null,
            resource: toList(context.resources)[0]?.resource ?? null,
            sources
        };
    }

    /** Returns the i18n keys of every problem found in the current context. */
    function findWarnings(context) {
        const operation = context.operationActivity;
        const item = context.workListItem;
        const warnings = [];
        if (!item && !operation && !toList(context.selectedWorkListItems).length) {
            warnings.push("warning.nothingSelected");
        }
        if (operation && item) {
            if (differs(operation.operationActivity, item.operationActivity)) {
                warnings.push("warning.staleOperation");
            }
            if (differs(operation.sfc, item.sfc)) warnings.push("warning.sfcMismatch");
        }
        if (toList(context.selectedWorkListItems).length > 1) warnings.push("warning.multipleSfcs");
        if (!toList(context.resources).length) warnings.push("warning.noResource");
        if (toList(context.resources).length > 1) warnings.push("warning.multipleResources");
        return warnings;
    }

    function differs(first, second) {
        return !isBlank(first) && !isBlank(second) && first !== second;
    }

    /** Builds the label/value pairs shown in the table. */
    function buildRows(context) {
        const selection = resolveSelection(context);
        const item = context.workListItem || toList(context.selectedWorkListItems)[0] || {};
        return [
            ["plant", context.plant],
            ["pod", context.podId],
            ["industry", context.industryType],
            ["sfc", selection.sfc],
            ["operation", selection.operation],
            ["stepId", selection.stepId],
            ["workCenter", selection.workCenter],
            ["resource", selection.resource],
            ["material", item.material],
            ["order", item.order],
            ["status", item.sfcStatusCode],
            ["quantity", item.sfcQuantity]
        ].map(([key, value]) => ({ key, value: isBlank(value) ? "" : String(value), empty: isBlank(value) }));
    }

    /** Custom fields are an object keyed by field name, not an array. */
    function buildCustomFields(context) {
        const fields = context.workListItem?.customFields;
        if (!fields || typeof fields !== "object" || Array.isArray(fields)) return [];
        return Object.keys(fields).sort().map((name) => ({ name, value: String(fields[name] ?? "") }));
    }

    function describe(value, idKey) {
        const identify = (entry) => String(entry && typeof entry === "object" ? entry[idKey] ?? "?" : entry);
        if (!Array.isArray(value)) return isBlank(value) ? "" : identify(value);
        const shown = value.slice(0, MAX_LISTED).map(identify).join(", ");
        const hidden = value.length - MAX_LISTED;
        return hidden > 0 ? `${shown} +${hidden}` : shown;
    }

    /** JSON for a bug report. The user ID is deliberately never included. */
    function toReport(context, capturedAt) {
        return JSON.stringify({
            capturedAt,
            selection: resolveSelection(context),
            warnings: findWarnings(context).map((key) => key.replace("warning.", "")),
            context
        }, null, 2);
    }

    return { resolveSelection, findWarnings, buildRows, buildCustomFields, describe, toReport };
});
