# Track Ring Correction – sources

`node build.js` (one folder up) expands the `<!-- @include path -->` lines in `index.html`
into the single offline file `Laufring_Korrektur.html`. `node build.js --check` fails if the built file is out of date.

| File | Content |
|---|---|
| `index.html` | Page layout, panels, include order |
| `style.css` | Dark theme (same colours as the Schedule Editor), curve, plan table, live view, print |
| `js/i18n.js` | `TrackRingI18n`: EN → DE text nodes and attributes (`DE` exact, `DE_PATTERNS` regex); language in `trackRingLanguage` |
| `js/model.js` | `TrackRingModel`, no DOM: `fitCurve`, `manualMotion`, `angleAt`, `timeAt`, `beadStart`, `plan`, `norm` |
| `js/schedule.js` | `TrackRingSchedule.parse(xml, name)`: diameter, time-weighted travel speed, segment times, manual stop |
| `js/live.js` | `TrackRingLive`: Web Worker clock, beeps, log/CSV, Document Picture-in-Picture; `timeScale` is a test hook |
| `js/ui.js` | `TrackRing`: inputs, curve SVG, plan table, live view, settings in `trackRingSettings` |

## Model

- Curve: `d(θ) = a + b·cos θ + c·sin θ`, `b = (d12 − d6)/2`, `c = (d3 − d9)/2`, θ in degrees (measuring points 0°/90°/180°/270° = d12/d3/d6/d9).
- Measurement check: `closure = (d12 + d6) − (d3 + d9)` must stay within the tolerance.
- Motion: one turn takes `π·D / v` minutes; schedule segments are walked in order (`mode = 2` = one turn, manual stop).
- Plan, default `intervalUnit = "step"`: one press as soon as the target is one step away from the commanded value
  (found on a 0.1° grid, then bisected).
- Plan with a fixed interval (`deg` / `s`): the target of each interval is taken at its middle; presses = round(Δ / step), the rest is carried on.
  `outIsPlus` decides whether a positive move is OSC OUT or OSC IN.

## Later

Stage B (`js/ocr.js`, screen capture + learned digit templates) and stage C (`bridge/trackring-bridge.ps1` + `js/bridge.js`).
The model has no DOM so it can move into the Schedule Editor shell later.

Tests: `../tests` (`npm test`).
