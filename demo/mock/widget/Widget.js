// Stand-in for SAP's Widget base class. Demo only, not SAP code.
sap.ui.define([], () => class Widget {
    constructor(config) { this._config = config; }
    getConfig() { return this._config; }
    getI18nText(key) { return this.constructor.getI18nModel().getResourceBundle().getText(key); }
    getView() { this._view ??= this._createView(); return this._view; }
    onInit() {}
    onExit() {}
});
