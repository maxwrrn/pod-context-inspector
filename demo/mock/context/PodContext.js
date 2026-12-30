// Stand-in for SAP's PodContext, holding made-up data. Demo only, not SAP code.
sap.ui.define(["./ModelPath"], (ModelPath) => {
    const state = new Map();
    const pending = new Set();
    let subscriptions = [];
    const last = (path) => (state.get(path) || []).at(-1) || null;

    function flush() {
        const changed = new Set(pending);
        pending.clear();
        subscriptions.filter((sub) => sub.paths.some((path) => changed.has(path))).forEach((sub) => sub.callback.call(
            sub.owner,
            new Map(sub.paths.map((path) => [path, state.get(path)])),
            new Map(sub.paths.map((path) => [path, changed.has(path)]))
        ));
    }

    return class PodContext {
        static designMode = false;
        static isRunMode() { return !this.designMode; }
        static getPlant() { return "DEMO"; }
        static getPodId() { return "DEMO_POD"; }
        static getIndustryType() { return "DISCRETE"; }
        static getLastSelectedWorkListItem() { return last(ModelPath.SelectedWorkListItems); }
        static getLastSelectedOperationActivity() { return last(ModelPath.SelectedOperationActivities); }
        static getSelectedWorkListItems() { return state.get(ModelPath.SelectedWorkListItems) || []; }
        static getFilterResources() { return state.get(ModelPath.FilterResources) || []; }
        static getFilterWorkCenters() { return state.get(ModelPath.FilterWorkCenters) || []; }
        static subscribe(paths, callback, owner) { subscriptions.push({ paths, callback, owner }); }
        static unsubscribeAll(owner) { subscriptions = subscriptions.filter((sub) => sub.owner !== owner); }
        static subscriptionCount() { return subscriptions.length; }
        static set(path, value) {
            state.set(path, value);
            if (!pending.size) queueMicrotask(flush);
            pending.add(path);
        }
    };
});
