# Schedule Editor (`<template id="app-editor">`)

Edits Liburdi schedule XML files. The root element is `<sched>`, with the sections `metadata`, `description`, `global`, `limits`, `overrides` and `segment`. Several files can be loaded at once. Everything runs client-side.

## Files
- `index.html`: markup and the include order: vendor JSZip → style → markup → `data/` blocks (`#defaultXdr`, `#layoutNGRT`, `#layoutNG`) → pdf.js as `text/x-library` (started on demand by `loadPdfJs`) → `js/01…13`.
- `js/NN-*.js`: one area per file. See `../MAP.md` for the list.

## State and conventions
- **State** (01): `loadedFiles` holds records from `createFileRecord`, each with a stable `id`. Also: `selectedFiles` (indexes), `activeFile`, `changeLog`.
- **History** (01):
  - Structural changes go through `recordHistoryAction(label, fn)` (snapshots).
  - Field edits go through `registerChange` → `pendingEdit` → `commitPendingEdit`.
- **Propagation** (06): An edit outside the segments is copied to the other selected files by `propagateValueToSelectedFiles`. It must stay logged in the change log and in undo.
- **Numbers:** `parseNumberInput` accepts a decimal comma. Values are stored with the original number of decimals. Display: at most 2 decimals (`DISPLAY_DECIMALS`, `displayPlaces` in 02).
  - Input fields write back only after real typing (`typedSinceFocus` in 03). Focus and blur, or typing back to the shown text, keep the file value. This avoids losing precision through the rounded display. Preserve the `XMLSerializer` output and never rewrite `<note>`.
- **Save:**
  - Save (`saveActiveFile`) does not download. It makes the current state the new baseline (`markFilesSaved`).
  - Downloads happen only in Batch Save (`markFilesDownloaded`, `needsDownload` → "Saved ↓").
  - Both run through `confirmSchemaBeforeSave` and `confirmHeatInputBeforeSave`.
- **Schema** (07): `validateAgainstXdr` / `getSchemaResult` check every file against the active XDR (built-in or from localStorage).
- **Upgrade** (08): `upgradeDocument` does the following:
  - keeps the values;
  - adds missing fields from the layout template for the head;
  - applies `SCHEMA_RENAMES`;
  - drops unknown fields;
  - orders the fields by the XDR;
  - sets `config_version` and `jog_speed_edit_mode`=1.
- **Heat input** (05): `calculateSegmentHeatInput` is in 01. The target ranges are `{id,name,min,max,files|null}` and are matched by the 4-digit schedule prefix (`fileTargetKey`).
  - Pulse/background weighting comes from `segmentPhaseTimes` (01): with `sync_mode` ≠ 0 and oscillation, period = indwell + 2 × excursion + outdwell (`EXCURSIONS_PER_CYCLE`; background values during both excursions); with `sync_mode` 0 or without oscillation, `pulse_width` % pulse and the rest background (dwell_max/excursion_max then have no effect; result `weighting: "pulse"`, shown as a note in the heat table). Confirmed with the machine logs (0404, 0408, 0409: within ~0.5 % of the measured heat input). The same function is used for the average travel/weld time (04) and the WPS mean mode (13). Test: `heat-cycle`.
- Heat table/chart (05): files with one segment get no `.heat-file-row` / group header (label "file · Segment n"); column "Target range" (`.heat-target-cell`, `.heat-wps-tag`); `rect.heat-target-band` between target min and max; These render inside `renderHeatInputSection`, which also places `buildHeatTargetControls` above the chart.
  - Targets: WPS targets (`source: "wps"`, `label` = pass label) are listed read-only (`.heat-wps-targets`, `#heatEditWpsBtn` opens `#wpsRangePanel`); only own targets get `buildHeatTargetRow`. `heatTargetName(target)` (label or name) for chart and table; the full `name` stays for WDR, Batch Save, overview.
  - Chart selector (`renderHeatChartView`, `HEAT_CHART_FIELDS`, session `heatChartField`, reset to "heat" in `openHeatTool`): other fields come from `wpsFieldChartGroups(field, visibleFiles)` (13; one group per file × part with `partTag`, entries in the heat result shape plus `tooltip`/`outsideText`, `targets` = WPS ranges per part). `renderHeatInputChart(groups, container, options)` with `{ unit, title, controls, margin: false }`; without options (program overview) always heat input; non-heat axes start near the smallest value (`xMin`).
- **Heat Input & WPS** is one tool (`#heatInputBtn`) on one page. `renderHeatTool()` (05) keeps `#content` scrollTop, writes the heading (`appendHeatToolHeader`), calls `renderWpsSections(content)` (13: steps, import, ranges, then the placeholder `#heatInputSection`, then the check panel) and fills the placeholder with `renderHeatInputSection(slot)` (05, `#heatInputPanel`). `renderHeatInput()` and `renderWps()` are aliases of `renderHeatTool()`. `openHeatTool(section)` opens the page and scrolls to "wps"/"heat".
  - `#wpsImportPanel` and `#wpsRangePanel` collapse (`makeWpsCollapsible`, `.is-collapsed`, `.wps-collapse-toggle`) when a WPS is applied and no draft is open; state per session in `wpsPanelOpen`. A step click opens the target panel first.
- **WPS** (13):
  - `readWpsPdf` (pdf.js text layer; the worker runs in the main thread, no OCR) → `parseWpsDocument`. Units are converted to A, V, mm/min (travel), cm/min (wire), kJ/mm. The store has `wireUnit: "cm/min"`; older stores in m/min are converted when read (`detectWpsUnit`; "m/min" is not read inside "cm/min").
    - First `parseWpsForms`: forms with the passes as columns and parameter rows with `min.`/`max.` lines, one form per page. Only `m-…` process columns are kept if the form has any. The WPS no. is read next to "Sp.-Nr."/"WPS-no.". Several forms can be chosen in the UI (`wpsFormSelect`).
    - Then `parseWpsRunTables`: run tables such as "Mechanised Orbital Parameters" (RCC-M WPS). One run can span several lines, anchored at the run label. Sub-columns B/P or Min/Max and "B=… P=…" text are read. Manual runs (141) are dropped when 141-m exists.
    - `readWpsPdf` merges touching text items into words, because some PDFs store numbers character by character.
    - Ranges may carry `pri`/`bkg` sub-ranges, and `min`/`max` is then their union. `wpsPartRange` and `wpsKeyPart` select the sub-range: the check, `wpsCombinedRange(rows, field, part)` and both fits measure pri/bkg values against it.
    - Header data (`WPS_INFO_FIELDS`, 141-m only): `parseWpsDocument` adds `info` per form. `parseWpsInfo(lines, page, firstPage, wpsNumber)` reads label → value on the form page and up to 2 pages before it (same line, or between a German label and its English line below; footnotes `(*n)` removed, a footnote that names Orbital/Mechanised/141-m replaces the value; revision from the WPS no.). Column values win: `wpsFormColumnInfo` (filler, wire Ø, shielding gas group + flow, backing gas from the m-… columns, "./." → none) and, for run tables, `size`/`consumable` columns of the kept runs (`classifyWpsColumn`). Stored as `store.info` (strings, `normalizeWpsInfo`), edited in `renderWpsInfoCard` (`#wpsInfoPanel`, inputs `#wpsInfo-<key>`), saved with Apply. Overview: `buildOverviewWpsInfo` (09) before the WPS check. Tests use invented PDFs only (the real WPS are confidential).
    - Welding notes: `parseWpsWeldNotes(lines, page, firstPage)` reads the section "General Mechanised Welding Notes" (numbered; blocks by line gap < 0.7 × smallest number gap, so a number centred beside two lines stays with them) or the form's "Bemerkungen /Remarks" lines (a line starting in lower case joins the previous one unless that ends with a period; "141: …" lines are dropped). The section ends at a heading further right, the footer or "Prüfung"/"Examination". Stored as `store.weldNotes` `[{ text, use }]` (`normalizeWpsWeldNotes`), edited in `#wpsWeldNotes` of the details card. `buildProgramOverviewHtml` adds the used ones after Head/Track diameter in the Notes; `#overviewWpsNotesHint` in the overview dialog counts them.
    - Otherwise `parseWpsRowTable`: one row per pass. The header row is found by keywords (DE/EN), the columns by x position, and ranges by `parseWpsRange`.
    - The check uses a relative tolerance of 1e-6, so conversion rest values at a WPS bound do not count as outside.
  - Fit (`applyWpsFit`, under `recordHistoryAction`, change log through `wpsWriteValue`; applies to the selected files with a WPS row):
    - Check columns per field come from `WPS_CHECK_PARTS`: P/B, In/Out (dwell: indwell/outdwell) or a single value (excursion, heat). Sub-ranges use `pri`, `bkg`, `in` and `out` (`WPS_SUB_PARTS`).
    - `fitWpsOverrides` always sets `WPS_ZERO_OVERRIDES` (dwell_max, excursion_max) to 0. It sets `WPS_HEAT_OVERRIDES` (amps, avc) to the largest value up to `WPS_OVERRIDE_TARGET` (10 %) at which every value ± override stays in the WPS (floored to 0.1 %).
      - If the heat min/max (all overrides together) is outside, it scales them together by binary search and checks the result again.
      - Values are never changed. `wire_max` uses the same logic, up to 10 % within the WPS wire range; it is not part of the heat scaling. `travel_max` is in `WPS_ZERO_OVERRIDES` and set to 0 like dwell/excursion.
      - It writes once, after the scaling.
    - `fitWpsValues` clamps the values to the WPS bound, rounded inwards. If the heat input is still outside, it scales pri/bkg amps, within the current range.
    - **Travel speed is never changed:** the `fixed` entry in `WPS_OVERRIDE_MAP` covers pri/bkg_travel (checked and reported, also in Fit Overrides; the zero-override skip does not apply to `fixed`). Only the override `travel_max` is set to 0 by Fit Overrides.
    - Both use the same tolerance as the check (`wpsAbove`/`wpsBelow`).
  - Schedule assignment (`renderWpsAssignment`): one line per loaded schedule key with a select of the WPS rows; a key is in one `row.files` at most; unassigned keys are marked `.is-unassigned` (return travel programs via `isReturnTravelFile` are exempt); assigned but not loaded keys stay listed. `#wpsAutoAssignBtn` clears and reruns `assignWpsFiles`. The range table shows the files read-only (`.wps-files-cell`).
  - Step bar `#wpsSteps` (`renderWpsSteps`, steps load/ranges/assign/apply/check with `is-done`/`is-open`/`is-warn`; `updateSteps()` refreshes it from `markDirty` without a re-render; helpers `wpsUnassignedKeys`, `wpsEmptyRows` (only rows with assigned schedules)). Panels `#wpsImportPanel`, `#wpsRangePanel`, `#wpsAssignPanel`, `#wpsCheckPanel`; sticky `#wpsApplyBar` (`.is-dirty` while changes are open).
  - Ranges as cards (`.wps-range-card[data-row]`, one table line per field or sub-part; input classes `wps-${key}-${bound}` / `wps-${key}-${part}-${bound}`).
    - Fields with two check parts (current, voltage, travel, wire: P/B; dwell: In/Out) have a button `.wps-split-btn` in the last column: "Split" copies min/max into both sub-ranges, "Join" (on the first sub line) deletes the sub-ranges and keeps the union in min/max. Both mark the draft dirty and re-render.
  - Editable review cards, then `applyWps`. It stores `scheduleEditorWpsRanges` and replaces the heat input targets with `source: "wps"`; manual targets stay.
  - `wpsCheckFile` compares pri/bkg amp, ahc, travel and wire (stored in in/min) and the heat input per segment. Results: fail (nominal outside), warn (override range outside), ok. `confirmWpsBeforeSave` runs in Batch Save.
- **Track diameter check** (02): `trackDiameterOf(file)` (label "666 (G24)", key for comparison) and `trackDiameterMismatch(files)` (reference = most common value). Used by the warning bar `#trackDiameterBanner` (refreshed in `renderFileList`), the `Ø` badge in the file list, `confirmTrackDiameterBeforeSave` (first step of Batch Save) and the program overview (header line / red note).
- **Suite interface** (14, `14-suite-api.js`, read only; used by Chainset Editor and Weld Cross-Section): `window.ChainsetApi` with `list()` (name, label, key, passType from the file name (root, hotpass1/2, fill, compensation, cap, wingcap) or "return" for return travel programs (all segments reverse_travel), wireFeedAvg/travelAvg/wireToTravel, direction forward/reverse/mixed from `reverse_travel` per segment, parts, arc, weldTimeSeconds, segments, unsaved, trackDiameter) and `trackDiameterMismatch()`. `updateUI` fires `schedules-changed`. The weld time comes from `segmentWeldData`/`estimateWeldTimeSeconds` (04), shared with the segment view. The track diameter check ignores schedules without `outer_diameter` (0, e.g. return programs).
- **Program overview segments** (09): `overviewSegmentTable(rows, segments, valueOf)` – one row per schedule·segment, columns grouped from `overviewSegmentRows` (group header row + P/B, In/Exc/Out sub-header; `th[title]` = key), split at group borders above 14 value columns. Table text always black (no grey for constant or 0 values; only `.is-warn`/`.is-fail` coloured). Global and overrides still use `overviewMatrix`. Units only in headers: `overviewValue(key, value)` splits `formatComparisonValue` output into `{ text, unit }` (group title takes a shared unit, mixed units go under the sub-header; `overviewMatrix` puts it after the key). `overviewScheduleName(file, segmentIndex)` = file name without `.xml` (+ " · S#") for segments, heat and WPS tables. One table style: column lines, zebra class `alt` set by an inline script (restarts after `tr.group`), `.sep` at group borders. Heat table: Schedule | Heat input | Range with overrides | Target range | Status. No files table: head and track diameter (`trackDiameterOf`, `trackDiameterMismatch`) form a `.meta` line in the header; differing values give a red `p.legend.is-fail` under the header. Safety margin is shown above the heat chart, not in `.meta`. `buildOverviewWps`: one block, only the check table (WPS ranges in its `tr.group` rows).
- **Remove WPS** (13): `#wpsRemoveBtn` in the WPS document panel (only with a stored WPS) asks with `confirm`, then `removeWps()` deletes `scheduleEditorWpsRanges` and the heat targets with `source: "wps"` (own targets stay), clears `wpsDraft` and re-renders.
- **Segment mode = 2 (manual stop)** (04): `segmentIsManualStop(segment)` (`<mode>` = 2). `segmentWeldData` sets `infinite` per segment (lengthIn/angle 0, weld time = one turn from layer_diameter and average travel) and `hasInfinite`; the ring gives such a segment a 360° share, centre „∞ turns / Σ ∞“, table cells „∞“ and „… / turn“. `sumSegmentTimeOf`, `distributeSeamLength` and `rebalanceAfterManualEdit` skip these segments; all manual stop → seam length and totals „∞“, read only. 03: the `segment_time` field shows „∞“ read only (`isManualStopTime`), a change of `mode` refreshes it. 09: overview `segment_time` cell „∞“ (`overviewValue` passes it through).
- **File naming help** (12, `index.html`, `style.css`): `#fileNamingHelpBtn` sits inside the Files sidebar toggle (click/keydown stop propagation so the section does not collapse) and opens `#fileNamingModal` via `openFileNamingHelp()` (index rules in `data-lang` en/de). `renderFileNamingWords()` builds the word table `#fileNamingWords` from the active naming schema; `renderFileNamingCheck()` lists the loaded files via `fileNamingIssues(file)` (index = `^\d{4}`, else „missing“; pass = `suitePassType` via `FILE_NAMING_PASS_LABELS`, else „not recognised“).
- **Naming badge** (02 `renderFileList`, `style.css`): `button.file-naming-badge` „⚠“ next to a file whose name fails `fileNamingIssues`: red = no 4-digit index, `.is-warn` yellow = pass not recognised; tooltip lists the problems, click opens the naming help without selecting the file. Own class (not `file-schema-badge`, which counts schema errors).
- **Pass detection from the name:** `suitePassType` (14), `scheduleWpsPassType` (13) and `wdrPassType` (wdr) all call `namingPassType` from `shared/naming.js` (words from the naming schema; default keeps „Hot“ as a whole word: `0402-Hot`, `0402-Hot1`, not „Shot“/„Hotwire“).
- **Naming schema** (`shared/naming.js`, Settings section in `index.html`, handlers in 12): `NAMING_DEFAULT`, `namingSchema()`, `namingPassType()`, `namingBeadPattern()`, `validateNamingSchema()`, `namingSchemaFileText()` (export with `_help`). Stored in localStorage `scheduleNamingSchema` (+ `importedAt`), cached per raw text; invalid stored data falls back to the default. Settings: `#namingSchemaExportBtn` (`naming_schema.json`), `#namingSchemaImportBtn`/`#namingSchemaFile`, `#namingSchemaResetBtn`, state `#namingSchemaState`; after a change `renderFileList()` runs. Part of the JSON backup (validator calls `validateNamingSchema`).
- **Maximum override** (13): field `#wpsOverrideMax` (label `.wps-override-max`) left of `Fit Overrides`; `readOverrideMax()` / `saveOverrideMax()` / `parseOverrideMax()` (0–100 %, 0.1 steps, default `WPS_OVERRIDE_DEFAULT` 10), localStorage `scheduleEditorOverrideMax` (text key, in the backup). `fitWpsOverrides` uses it as the upper limit for pri/bkg_amp_max, avc_override_max and wire_max.
- **WPS assignment** (13): `autoAssignWps(rows, { replace, only })` assigns each loaded schedule (not return travel) to one row (no matching by run numbers: WPS runs like „Run 3+“ are not schedule numbers): pass type from the name against `wpsRowTypes(row)` (chosen pass type + all types in the label, also naming-schema words; Comp without own row → Fill), with several candidates (or no type in the name: all rows) the values decide (`wpsFitScore` = ok/warn checks of `wpsCheckFile` with that row). Reasons per key in `wpsAssignReasons` (shown as `.wps-assign-reason`). `renderWpsSections` auto-assigns newly loaded unassigned keys of a stored WPS into a draft (`working.autoNote`, Apply needed); `wpsAutoSeen` keeps keys already handled (manual choice, Apply) from being reassigned. Assigned but not loaded keys: one line `#wpsAssignStale` with `#wpsRemoveStaleBtn`. `assignWpsFiles` is a wrapper.
- **Program overview notes** (09): `#overviewModal` has a notes list (`#overviewNotesList`, `addOverviewNoteRow`, `collectOverviewNotes`, `#overviewAddNoteBtn`); one list for all seams in `scheduleEditorOverviewNotes` (part of the JSON backup; `readOverviewNotes` / `saveOverviewNotes`, entries `{ text, red }`). `buildOverviewNotes(notes, machineNotes)` adds the section „Notes“ (`table.notes`, numbered, `.note-red`) right after the segment table: first Head and Track diameter of the files (`machineNotes`, no longer in the header `.meta`), then the user notes; no section without any entry.
- **Program overview + cross-section** (09): with the Weld Cross-Section checkbox set, `crossSectionForOverview()` (async, starts the app in the background) adds drawing and table after „Heat input“.
- **Segment field order:** `segments_sorting.json` next to the built HTML. It is loaded only over http(s); otherwise `SEGMENT_SORTING_CONFIG` is used.
- **localStorage** (all keys are listed in `LOCAL_STORAGE_BACKUP_KEYS`, file 12):
  - `hiddenFields`, `lockedFields`, `importantFields`, `parameterUnits`
  - `scheduleEditorChangeLog`, `scheduleEditorCustomHeads`, `scheduleEditorSidebarState`, `scheduleEditorBatchSave`, `scheduleEditorParameterOrder`
  - `scheduleEditorXdrSchemas`, `scheduleEditorActiveXdr`, `scheduleEditorLayoutTemplates`
  - `scheduleEditorHeatInputTargets` (also read by WDR); the old key `scheduleEditorHeatInputTarget`
  - `scheduleEditorOverviewSeamName`, `scheduleEditorOverviewPreparedBy` (last seam name and author of the program overview), `scheduleEditorOverviewNotes` (notes of the program overview)
  - `scheduleEditorHeatMargin` (`{mode: "percent"|"absolute", value, side: "both"|"lower"|"upper"}`). `heatMarginRange`/`heatMarginBound` in 05 narrow the heat input range at both limits. They are used by `heatInputCheck`, the chart (`.heat-margin-line`), `wpsCheckFile` (heat) and both fits.
  - `scheduleEditorWpsRanges` (`{document, wpsNumber, checkMode, rows[{label, passType, files, current|voltage|travel|wire|heat: {min,max}}]}`)
  - Read through `readStoredJson`, which tolerates corrupt values.

## Tests (`../../tests/`)
- schema, upgrade, viewer, save, reorder, invalid-values, comparison
- text-fields, segment-layout, heat-save, heat-targets, overview, wps (builds its own test PDF)
- Sample files: `Schedule_editor/data/samples/`

## UI conventions (from the suite design system, https://claude.ai/artifact/Swt1V8HuXWB9nRmP11GMc2)
- **Theme:** one warm dark theme. Use the CSS variables in `style.css` (`--bg-*`, `--text-*`, `--accent*`, `--success`, `--warning`, `--danger`); no new hex values.
- **Accent** (`--accent` #f28a3d, weld orange) marks what acts or is active. Text on an accent fill uses `on-accent` (#24150d), never white.
- **State colours** carry one meaning each and always come with a word:
  - `success` = changed, not saved;
  - `warning` = saved but not downloaded, or a warning;
  - `danger` = invalid or destructive.
  - Do not spread `teal`.
- **Copy:**
  - English, with parameters named exactly as their XML keys. Every new UI text or message needs a German entry in `../shared/i18n-de.js` (exact text, or a pattern for messages with numbers/names); see `../suite/README.md`.
  - Units always visible, e.g. "Length (mm)".
  - Buttons are short verbs in title case: "…" when a button opens a dialog or file picker, "+" when it appends (`+ Add segment`).
  - Status text is plain, without "!". No emoji; icons are Unicode glyphs.
  - Keep explanatory text out of the layout: a short label or legend line is visible, the explanation goes into a `title` tooltip (or the help dialog). Status, error and confirmation texts stay visible.
- **Logo:** the segment ring with the torch dot (`../shared/logo.svg`); ring in `--accent`, dot `#ffb57f` on dark, dark dot on the light print page. Do not recolour it with other state colours.
- **Shape and size:**
  - Radius 7px on controls, 8px on panels.
  - Control heights 32px in the header, 28px in panels.
  - Depth comes from grounds and 1px borders, not shadows.
  - Value fields use the mono font, right-aligned.

