# Weld Cross-Section (`<template id="app-crosssection">`)

Draws the bevel and the pass layout (hand root, hot pass 1/2, fill, compensation, cap) from the schedules loaded in the Schedule Editor. Read only: no schedule is changed.

- **Files:** `index.html`, `style.css`, `js/crosssection.js` (one IIFE; `window.CrossSection` exposes `geometry`, `layout`, `parseDxf`, `schedules`, `settings` for tests).
- **Coordinates:** mm, x across the groove (0 = centre), y from the root (0 = inside of the pipe) up to the wall thickness T.
- **Bevels:** left/right wall as point lists.
  - Built-in „Original (DXF)“ = `data/weld_crosssection/fuge orginal-Sketch.dxf` (gap 5 mm, 30° per side to 10 mm, ≈1° per side to 41 mm).
  - „Parametric“ (gap, lower angle/height, upper angle) and DXF imports (localStorage `crossSectionBevels`).
  - Beyond the last point a wall is extended with its last segment, so T is free.
- **DXF import (`parseDxf`):** LINE and LWPOLYLINE in the ENTITIES section. Groove walls = non-horizontal edges that are not on the outer plate boundary (min/max x), split by the centre line and chained by y. The result is shifted to centre x = 0 and root y = 0; T = top of the walls.
- **Area per pass:** wire feed / travel speed × π·d²/4 (d = wire diameter setting, default 0.8 mm).
  - Wire and travel come from `ChainsetApi.list()` (`editor/js/14-suite-api.js`: `wireFeedAvg`, `travelAvg`, `wireToTravel`, time-weighted over pulse/background with `segmentPhaseTimes`, length-weighted over segments).
  - The weld length cancels out.
- **Pass types:** from the file name (`passType`), changeable per schedule (localStorage `crossSectionPassTypes`). Order of the schedules (fill sequence) in `crossSectionOrder`.
- **Shrinkage:** the groove narrows at the top during welding. Setting „Top width after welding“ per bevel (`settings.shrink[bevelId]`, default 12 mm for the original bevel = measured 17.5 → 12 mm; empty = none). `geometry()` reduces the width linearly with the height: 0 at the root (welded first), the full reduction at T. The layout uses the shrunk groove (final state, smaller area to fill); the original walls are drawn dashed. `geometry(bevel, { shrink: false })` gives the original.
- **Beads per layer:** setting per pass type (`settings.beads`, default hot passes 1, fill 2, compensation 2). A layer holds n beads side by side, each with the area of its schedule; fill schedules are used bead by bead in turn (e.g. Fill-OUT + Fill-IN in one layer). The beads are drawn stacked like the user's photo (`data/weld_crosssection/crosssection concave.png`): each bead of a multi-bead layer starts thick at its groove wall and runs out with a hollow top over „Bead width (% of groove width)“ (`settings.beadCoverage`, default 75 %); the next bead lies on the surface of the previous one (sampled surface, 40 points per bead). Single-bead layers get a hollow top across the full width. Layers are drawn top down and reach below their bottom, so the top of the layer below stays visible; the top layer is filled up flat to the surface.
- **Layout (`layout`):** returns `passes` = layers `{ type, y0, y1, area, beads: [{ schedule, area, planned }] }`.
  1. Root of fixed height (hand-welded, no schedule), reinforcement drawn below the ID.
  2. Hot pass 1, hot pass 2: one layer each with n beads (`layerTop` = height at which the groove area equals the pass area, bisection on `areaBetween`; exact trapezoids between the wall break points).
  3. Fill layers (beads from the fill schedules in turn) until the rest would give the compensation layer less than half its area.
  4. Compensation layers share the rest equally and end exactly at T. A deviation > 5 % per bead from the schedule is noted.
  5. Cap above T (drawn from one side, `settings.capDirection` „ltr“/„rtl“: each bead lies on the previous one, lifted by 60 % of the bead below where they overlap): n = ceil((W − bead width) / offset) + 1 beads, centred, parabolic segments with height = 1.5 × area / bead width. W = cap width setting (empty = groove top width + 10, rounded up).
- **Drawing:** SVG in mm (y flipped). Bead shapes are visual only; the areas use straight layers. Fill layers alternate between two orange shades. „Download SVG“ saves the drawing.
- **Tests:** `tests/crosssection.test.js`.
- **Create chainset (`chainsetSequence`, `createChainset`):** beads in welding order (hot pass 1 … compensation, layer by layer, bead by bead; then the cap beads in the cap direction; the hand root is left out), each followed by the return travel program (first schedule with pass type „Return travel“ – detected by the editor API when all segments have `reverse_travel` = 1 or the name contains „rueck“/„return“), also after the last bead.
  - Scope (`settings.chainsetScope`): „full“ hot pass 1 → cap, „fill“ hot pass 1 → fill (compensation by hand, no cap), „cap“ cap only.
  - Loop (`settings.useLoop`, default on): the machine repeats only the end of a chainset (after the last schedule back to `loopto`, `loopcount` times). `compressTailLoop` finds the repeating block at the end with the largest saving and writes it once (e.g. `[Cap, R] × 4` → `[Cap, R]`, loop to 0 × 3).
  - The list is handed to the Chainset Editor (`SuiteApps.open("chainset")`, then `ChainsetEditor.setSequence(names, { note, loopto, loopcount })`), which asks before replacing an existing chainset.
- **Program overview:** checkbox „Show in program overview“ (localStorage `crossSectionInOverview` = "1"). The editor's `showProgramOverview` (`editor/js/09-overview.js`) opens the window at once, then `crossSectionForOverview()` asks `CrossSection.overviewExport()` for `{ title, svg (print colours), table, notes }` and adds the section „Weld cross-section“ after „Heat input“. If the app is not running, the editor starts it in the background with `SuiteApps.start("crosssection")` (router; the frame stays hidden).
