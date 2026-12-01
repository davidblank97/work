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
- **Layout (`layout`):**
  1. Root of fixed height (hand-welded, no schedule), reinforcement drawn below the ID.
  2. Hot pass 1, hot pass 2: one full-width layer each (`layerTop` = height at which the groove area equals the pass area, bisection on `areaBetween`; exact trapezoids between the wall break points).
  3. Fill schedules in turn until the rest would give the compensation less than half its pass.
  4. Compensation passes share the rest equally and end exactly at T. A deviation > 5 % from the schedule is noted.
  5. Cap above T: n = ceil((W − bead width) / offset) + 1 beads, centred, parabolic segments with height = 1.5 × area / bead width. W = cap width setting (empty = groove top width + 10, rounded up).
- **Drawing:** SVG in mm (y flipped). Layer tops are slight arcs (visual only; areas use straight layers). Fill layers alternate between two orange shades. „Download SVG“ saves the drawing.
- **Tests:** `tests/crosssection.test.js`.
