# WDR (Welddata) Converter (`<template id="app-wdr">`)

Converts Liburdi data logs (CSV). Output format `evaluation` (the default) creates one heat input workbook per CSV plus a summary. Output format `Excel` writes the raw data only. XML files are copied unchanged. Output goes to a chosen folder (`showDirectoryPicker`) or, as a fallback, to ZIP parts.

## Files
- `index.html`: includes SheetJS and JSZip as `type="text/x-library"`; a loader runs them, so VS Code does not lint them. Then follow markup, `js/evaluation.js`, `js/xlsx-writer.js`, `js/workbooks.js` and `js/main.js`.
- `evaluation.js`:
  - `parseLiburdiLog` handles log v2 (metric) and v3 (imperial), with `,` or with `;` plus decimal comma.
  - `evaluateHeatInput` works as follows:
    - the range is the steady state from the SETPOINT block, before the down-slope; without set points, the whole log;
    - the windows are the oscillation period (In-Dwell + Out-Dwell + 2×Excursion), otherwise `periodSeconds`;
    - Method A is computed per sample, Method C is the logged value, plus energy/distance;
    - it also returns weld time, wire length and mass (`wireDiameter`, `wireDensity`) and the shielding gas volume `gasVolume` in litres (`gasFlow` l/min × weld time; `gasType` „Ar 4.6“ or „Ar/He 50/50“ is only printed). Summary: column V „Shielding gas“, total and per-pass sums.
  - Further helpers: `wdrPassType` (maps `namingPassType` from `shared/naming.js`), `wdrBeadId` (`Test 2-L3-B4.3`, `L3 B4.3`, `L21_B42`, `Layer 7 Bead 12`; regex from `namingBeadPattern()`, i.e. the layer/bead words and part separator of the naming schema set in the editor's Settings; returns label, layer, bead, part; only data logs carry a part, schedules are never split), `wdrLayerDiameter` (second-to-last number of `…_764.000_694.000_0`), `wdrTargetsForSchedule` (reads the editor's `scheduleEditorHeatInputTargets`), `wdrTargetStatus`.
- `xlsx-writer.js`:
  - `XlSheet` (streams rows, omits cell refs where possible, inline strings) and `xlBuildWorkbook` (JSZip, scatter charts via `xlScatterChartXml`).
  - Styles are in `XL_STYLE` / `XL_STYLES` (0.00, [h]:mm:ss, 0.000). SheetJS is **not** used for output, because it cannot write charts.
- `workbooks.js`:
  - `buildEvaluationWorkbook`: sheets Data (A–P, stats in row 4 as formulas), Charts, Chart data, Factors and limits, Machine averages, optionally Raw data. Always metric.
  - `buildSummaryWorkbook`: one row per bead (column C = layer diameter), a total row and a per-pass block.
- `index.html` panel 1 has a "?" button `#wdrNameInfoBtn` in its header that opens the `<dialog id="wdrNameInfo">` (file-name scheme; 764.000 = pipe diameter; `data-lang` en/de; CSS rule for `data-lang` in `style.css`).
- `main.js`: settings panel (`readEvaluationSettings`, localStorage `wdrEvaluationSettings`), file list, convert loop (`storeOutput`, `flushZip`).

## Tests
- `tests/wdr.test.js` (offline, start page)
- `tests/wdr-evaluation.test.js`:
  - synthetic v2 log, full v3 sample, raw mode;
  - optionally `data/wdr/template_metric_Short.xlsx`.
- Real logs with schedule snapshots are in `data/machine_backup/.../DataLogs/`.
