# Chainset Editor (`<template id="app-chainset">`)

Chains the schedules loaded in the Schedule Editor into a Liburdi chainset (`Chainsets/NNNN-Name.xml`, schema `CHAINSET.XDR` 1.5.0.0 in the machine backup).

- **Files:** `index.html` (markup), `style.css` (suite colours; `--reverse` blue for return travel), `js/chainset.js` (all logic in one IIFE; `window.ChainsetEditor` for tests).
- **Format:** `<chainset>` → `metadata` (schema_version, config_version, author, date `YYYY/MM/DD HH:MM:SS`, signature), `desc` (note, autorun, loopto = 0-based index, loopcount), `schedules` → `<schedule isEnabled="true|false">path</schedule>`. Written with tabs like the machine files, without XML declaration; `buildChainsetXml` reproduces the machine sample byte for byte.
- **Schedules:** read from the editor iframe through `window.parent.SuiteApps.window("editor").ChainsetApi` (`src/editor/js/14-suite-api.js`): `list()` and `trackDiameterMismatch()`. Read only: the Chainset Editor never changes a schedule. The editor fires `schedules-changed` after `updateUI`; the router fires `suite-show` when the app becomes visible.
- **Travel direction (display only):** per segment `<reverse_travel>` (1 = return travel). `list()` gives `direction` = forward / reverse (all enabled segments reverse) / mixed, plus `parts` per segment. Reverse tiles are blue with ◀, forward orange with ▶, mixed tiles get a stripe per segment. `travel_direction` in `<global>` is 0 in all known programs and is not used. Sample return program: `data/cainset/0009-Ruecklauf_Rev1.xml` (travel only, `pri_amp`/`bkg_amp` 0 → "no arc", `outer_diameter` 0).
- **Entries:** matched to loaded schedules by file name (part after the last `\` or `/`). Entries from a loaded chainset keep their original path; new entries use the path format setting (localStorage `chainsetEditorPathFormat`: `Folder\File.xml` or `File.xml`). Not loaded entries stay unchanged.
- **Sequence graphic:** SVG tiles in order (at least 120 units each; a longer chainset makes the drawing wider at the same scale and `.cs-flow` scrolls sideways with a visible scrollbar; the selected tile is scrolled into view), width by estimated weld time (`estimateWeldTimeSeconds`, 04; one segment without `layer_diameter` uses the segment length), arrows (dashed without autorun), loop arc back to `loopto` with `× loopcount`.
- **Save warnings:** empty, loopto outside, not loaded entries, schedules not downloaded in the editor, different track diameters.
- **Material:** user folder `data/cainset/` (CHAINSET.XDR, return program).
- **Open:** the path format of real machine chainsets is not confirmed yet (the sample is empty); adjust the default once a filled example is available.
- **`setSequence(fileNames, { note })`:** new chainset from a list of schedule names (used by the Weld Cross-Section „Create chainset“); asks before replacing existing entries.
- **Tests:** `tests/chainset.test.js`, `tests/crosssection.test.js` (create chainset).
