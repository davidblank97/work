# Chainset Editor (`<template id="app-chainset">`)

Chains the schedules loaded in the Schedule Editor into a Liburdi chainset (`Chainsets/NNNN-Name.xml`, schema `CHAINSET.XDR` 1.5.0.0 in the machine backup).

- **Files:** `index.html` (markup), `style.css` (suite colours; `--reverse` blue for return travel), `js/chainset.js` (all logic in one IIFE; `window.ChainsetEditor` for tests).
- **Format:** `<chainset>` → `metadata` (schema_version, config_version, author, date `YYYY/MM/DD HH:MM:SS`, signature), `desc` (note, autorun, loopto = 0-based index, loopcount), `schedules` → `<schedule isEnabled="true|false">path</schedule>`. Written with tabs like the machine files, without XML declaration; `buildChainsetXml` reproduces the machine sample byte for byte.
- **Schedules:** read from the editor iframe through `window.parent.SuiteApps.window("editor").ChainsetApi` (`src/editor/js/14-chainset-api.js`): `list()`, `setTravelDirection(id, value)`, `trackDiameterMismatch()`. The editor fires `schedules-changed` after `updateUI`; the router fires `suite-show` when the app becomes visible.
- **Travel direction:** `<global><travel_direction>` of the schedule: −1 = reverse (blue, ◀), 0/1 = forward (orange, ▶). The direction button writes it in the editor (undo/change log there); it is a property of the schedule file, so all entries of the same file share it.
- **Entries:** matched to loaded schedules by file name (part after the last `\` or `/`). Entries from a loaded chainset keep their original path; new entries use the path format setting (localStorage `chainsetEditorPathFormat`: `Folder\File.xml` or `File.xml`). Not loaded entries stay unchanged.
- **Sequence graphic:** SVG tiles in order, width by estimated weld time (`estimateWeldTimeSeconds`, 04), arrows (dashed without autorun), loop arc back to `loopto` with `× loopcount`.
- **Save warnings:** empty, loopto outside, not loaded entries, schedules not downloaded in the editor, different track diameters.
- **Open:** the path format of real machine chainsets is not confirmed yet (the sample is empty); adjust the default once a filled example is available.
- **Tests:** `tests/chainset.test.js`.
