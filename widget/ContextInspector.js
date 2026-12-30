sap.ui.define([
    "sap/dm/dme/pod2/widget/Widget",
    "sap/dm/dme/pod2/context/PodContext",
    "sap/dm/dme/pod2/context/ModelPath",
    "sap/dm/dme/pod2/control/CustomPanel",
    "sap/dm/dme/pod2/model/I18nResourceModel",
    "custom/pod2/contextinspector/util/ContextSnapshot",
    "sap/ui/model/json/JSONModel",
    "sap/m/VBox",
    "sap/m/OverflowToolbar",
    "sap/m/ToolbarSpacer",
    "sap/m/Title",
    "sap/m/Text",
    "sap/m/ObjectStatus",
    "sap/m/Button",
    "sap/m/MessageStrip",
    "sap/m/MessageToast",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem"
], (
    Widget, PodContext, ModelPath, CustomPanel, I18nResourceModel, ContextSnapshot, JSONModel,
    VBox, OverflowToolbar, ToolbarSpacer, Title, Text, ObjectStatus, Button, MessageStrip,
    MessageToast, Table, Column, ColumnListItem
) => {
    "use strict";

    const MODEL = "inspector";
    const MAX_LOG_ENTRIES = 50;

    // Module-scoped because the UI5 loader can reject private class fields.
    const i18nModel = new I18nResourceModel({ bundleName: "custom.pod2.contextinspector.i18n.i18n" });

    // What to watch, how to name it in the log, and which property identifies an entry.
    const WATCHED = [
        { path: ModelPath.SelectedWorkListItems, label: "log.sfcs", idKey: "sfc" },
        { path: ModelPath.SelectedOperationActivities, label: "log.operations", idKey: "operationActivity" },
        { path: ModelPath.FilterResources, label: "log.resources", idKey: "resource" },
        { path: ModelPath.FilterWorkCenters, label: "log.workCenters", idKey: "workCenter" }
    ];

    /** Read-only widget that shows what the POD currently has selected. */
    class ContextInspector extends Widget {

        static getDisplayName() { return "POD Context Inspector"; }
        static getDescription() { return "Shows the live POD context and flags common selection problems"; }
        static getIcon() { return "sap-icon://inspection"; }
        static getCategory() { return "Custom"; }
        static getI18nModel() { return i18nModel; }
        static getDefaultConfig() { return { properties: {} }; }

        onInit() {
            super.onInit();
            if (!PodContext.isRunMode()) return;
            PodContext.subscribe(WATCHED.map((entry) => entry.path), this._onContextChanged, this);
            this._refresh();
        }

        onExit() {
            PodContext.unsubscribeAll(this);
            this._model?.destroy();
            this._model = null;
            super.onExit();
        }

        _createView() {
            const id = this.getConfig().id;
            this._model = new JSONModel({ rows: [], customFields: [], warnings: [], log: [] });
            const content = PodContext.isRunMode() ? this._createContent() : this._createPlaceholder();
            const panel = new CustomPanel(id, { width: "100%", height: "100%", content: [content] });
            panel.setModel(this._model, MODEL);
            return panel;
        }

        _createPlaceholder() {
            return new Text({ text: this.getI18nText("message.designMode") }).addStyleClass("sapUiSmallMargin");
        }

        _createContent() {
            return new VBox({
                items: [
                    this._createToolbar(),
                    this._createWarnings(),
                    this._createContextTable(),
                    this._createCustomFieldTable(),
                    this._createLogTable()
                ]
            });
        }

        _createToolbar() {
            return new OverflowToolbar({
                content: [
                    new Title({ text: this.getI18nText("widget.title"), level: "H2" }),
                    new ToolbarSpacer(),
                    new Button({
                        icon: "sap-icon://copy",
                        tooltip: this.getI18nText("button.copy"),
                        press: () => this._copyReport()
                    }),
                    new Button({
                        icon: "sap-icon://clear-all",
                        tooltip: this.getI18nText("button.clear"),
                        press: () => this._model.setProperty("/log", [])
                    })
                ]
            });
        }

        _createWarnings() {
            return new VBox({
                items: {
                    path: `${MODEL}>/warnings`,
                    template: new MessageStrip({
                        text: `{${MODEL}>text}`, type: "Warning", showIcon: true
                    }).addStyleClass("sapUiTinyMarginBottom"),
                    templateShareable: false
                }
            }).addStyleClass("sapUiTinyMargin");
        }

        _createContextTable() {
            return this._createTable("rows", ["column.field", "column.value"], [
                new Text({ text: `{${MODEL}>label}` }),
                new ObjectStatus({ text: `{${MODEL}>display}`, state: `{${MODEL}>state}` })
            ]);
        }

        _createCustomFieldTable() {
            const table = this._createTable("customFields", ["column.customField", "column.value"], [
                new Text({ text: `{${MODEL}>name}` }),
                new Text({ text: `{${MODEL}>value}` })
            ]);
            table.bindProperty("visible", {
                path: `${MODEL}>/customFields`,
                formatter: (fields) => Boolean(fields?.length)
            });
            return table;
        }

        _createLogTable() {
            return this._createTable("log", ["column.time", "column.changed", "column.newValue"], [
                new Text({ text: `{${MODEL}>time}` }),
                new Text({ text: `{${MODEL}>label}` }),
                new Text({ text: `{${MODEL}>value}` })
            ]);
        }

        _createTable(collection, headerKeys, cells) {
            return new Table({
                noDataText: this.getI18nText("message.noData"),
                columns: headerKeys.map((key) => new Column({ header: new Text({ text: this.getI18nText(key) }) })),
                items: {
                    path: `${MODEL}>/${collection}`,
                    template: new ColumnListItem({ cells }),
                    templateShareable: false
                }
            }).addStyleClass("sapUiSmallMarginBottom");
        }

        /** With several paths, PodContext passes a Map of values and a Map of changed flags. */
        _onContextChanged(values, changed) {
            const time = new Date().toLocaleTimeString();
            const entries = WATCHED
                .filter((entry) => changed.get(entry.path))
                .map((entry) => ({
                    time,
                    label: this.getI18nText(entry.label),
                    value: ContextSnapshot.describe(values.get(entry.path), entry.idKey) || this.getI18nText("value.empty")
                }));
            this._model.setProperty("/log", [...entries, ...this._model.getProperty("/log")].slice(0, MAX_LOG_ENTRIES));
            this._refresh();
        }

        _refresh() {
            const context = this._readContext();
            this._model.setProperty("/rows", ContextSnapshot.buildRows(context).map((row) => this._toViewRow(row)));
            this._model.setProperty("/customFields", ContextSnapshot.buildCustomFields(context));
            this._model.setProperty("/warnings",
                ContextSnapshot.findWarnings(context).map((key) => ({ text: this.getI18nText(key) })));
        }

        _toViewRow(row) {
            return {
                label: this.getI18nText(`field.${row.key}`),
                display: row.empty ? this.getI18nText("value.empty") : row.value,
                state: row.empty ? "Information" : "None"
            };
        }

        _readContext() {
            return {
                plant: PodContext.getPlant(),
                podId: PodContext.getPodId(),
                industryType: PodContext.getIndustryType(),
                workListItem: PodContext.getLastSelectedWorkListItem(),
                operationActivity: PodContext.getLastSelectedOperationActivity(),
                selectedWorkListItems: PodContext.getSelectedWorkListItems(),
                resources: PodContext.getFilterResources(),
                workCenters: PodContext.getFilterWorkCenters()
            };
        }

        async _copyReport() {
            const report = ContextSnapshot.toReport(this._readContext(), new Date().toISOString());
            try {
                await navigator.clipboard.writeText(report);
                MessageToast.show(this.getI18nText("message.copied"));
            } catch {
                MessageToast.show(this.getI18nText("message.copyFailed"));
            }
        }
    }

    return ContextInspector;
});
