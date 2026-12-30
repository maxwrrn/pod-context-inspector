# POD Context Inspector for SAP Digital Manufacturing

A read-only POD 2.0 widget that shows what a Production Operator Dashboard currently has selected, and warns you when something about that selection is likely to cause trouble.

**[Try the demo](https://maxwrrn.github.io/pod-context-inspector/)** (made-up data, no SAP login needed)

> **Status: experimental.** Tested with unit tests and in a browser against stand-ins for SAP's classes. It has not yet been run in a live SAP DM tenant. Try it in a test environment first.

## Why

When a custom widget or action misbehaves, the first question is usually "what did the POD think was selected?" The answer is spread across the work list, the operation list and the filter bar, and they don't always agree. Drop this widget into a POD while you're developing and you can see it.

## What it shows

- The active SFC, operation, step, work center, resource, material, order, status and quantity
- Custom fields on the selected SFC
- A log of the last 50 selection and filter changes
- A **Copy as JSON** button for bug reports

## What it warns about

| Warning | Why it matters |
|---|---|
| Work list and operation list disagree on the operation | The operation held on a work list item can be out of date |
| Selected operation belongs to a different SFC | An action could run against the wrong unit |
| Several SFCs or resources selected | Code that reads only one of them ignores the rest |
| No resource in the filter | Starting an SFC may need one |
| Nothing selected | Any action that needs an SFC will fail |

## Design decisions

- **Read-only.** It makes no API calls and changes nothing in SAP DM.
- **Works in any layout.** It handles PODs with a work list, an operation list, or both.
- **No user ID.** The user ID is never read, shown or copied. The JSON does include order, SFC and custom field data, so check it before sharing.
- **Logic kept separate.** The rules live in `util/ContextSnapshot.js`, which has no SAP dependencies and can be tested in Node.

## Install

1. Run `npm run build` to create `dist/pod-context-inspector.zip`.
2. In Manage PODs 2.0, open **Extensions** and upload the zip with the namespace `custom/pod2/contextinspector`.
3. Add **POD Context Inspector** from the Custom category to a POD.

Labels are in English, German and French.

## Test

```bash
npm test
```

To run the demo locally, serve this folder with any web server and open `index.html`. The classes in `demo/mock` are simple stand-ins written for the demo. They are not SAP code and are not part of the zip.

## Credits

By [Maximilian Warren](https://maxwrrn.github.io/). Built with Claude, using Kevin Hunter's [SAP DM POD 2.0 skill](https://github.com/KevinHunter12/SAP_DM_AI_POD_SKILL) as the reference for the POD 2.0 framework.

A personal project. Not affiliated with or endorsed by SAP or any employer. SAP and SAP Digital Manufacturing are trademarks of SAP SE.

## License

[MIT](LICENSE)
