// Stand-in for SAP's I18nResourceModel. Demo only.
sap.ui.define(["sap/ui/model/resource/ResourceModel"], (ResourceModel) => class I18nResourceModel {
    constructor(settings) {
        this._model = new ResourceModel({
            ...settings, supportedLocales: ["", "en", "de", "fr"], fallbackLocale: "en"
        });
    }
    getResourceBundle() { return this._model.getResourceBundle(); }
});
