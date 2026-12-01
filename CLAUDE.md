# Liburdi Schedule Suite – working rules

- **Product:** `Schedule_editor/Lib_Schedule_Editor_v3_4.html`. This is a single offline HTML file containing a start page and three apps: Schedule Editor, WDR Converter and Pendant Layout.
- **Generated file:** That HTML is **generated**. Never edit or read it. Edit the sources in `Schedule_editor/src/`.
- **Start every task** with `Schedule_editor/src/MAP.md` (topic → file). Then read only the module README and the files it points to.
- **After a change:** only `node build.js` in `Schedule_editor/` (fast, keeps the built file current). No tests, no diagnostics.
- **Tests and VS Code diagnostics** only (to save tokens):
  - before a push (merge to `main` + push): the full `cd Schedule_editor/tests && npm test` and the diagnostics;
  - or after several changes, or after a risky change (calculation, save, parser): once for the affected area, `node run.js <name>` (e.g. `wps`) or `npm run test:quick`.
  - Commits on a feature branch need no test run. `npm test` runs the build check (`build.js --check`) first.
- **Do not read** (large, never needed for edits): the built HTML, `src/vendor/`, `src/editor/data/*.xdr`/`*.xml`, `Schedule_editor/data/` (samples, logs, machine backup), `_archiv/`.
- **Workflow:**
  - One feature branch per change.
  - Commit with the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - Merge to `main`, push or delete branches only when the user asks.
- **Language:** The user writes German. The UI and code docs are English; `Schedule_editor/README_v3_4.md` (user manual) is German. Update it when behavior changes.
- **Layout:**
  - `Schedule_editor/data/`: samples, schema, WDR reference files, machine backup with real data logs.
  - `Schedule_editor/docs/`: user notes, to-do list, findings.
  - `_archiv/`: old versions and tools. Leave them untouched.
