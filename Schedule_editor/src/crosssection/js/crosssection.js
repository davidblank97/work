        // Weld Cross-Section: draws the bevel and the pass layout (hand root, hot pass 1/2, fill, compensation, cap).
        // Pass areas come from the schedules loaded in the Schedule Editor (window.ChainsetApi, editor/js/14-suite-api.js):
        // deposited area per pass = wire feed / travel speed × wire cross-section (the weld length cancels out).
        // Coordinates in mm: x across the groove (0 = centre), y from the root (0 = inside of the pipe) up to the wall
        // thickness T. Nothing in the schedules is changed.
        (() => {
            const SETTINGS_KEY = "crossSectionSettings";
            const BEVELS_KEY = "crossSectionBevels";
            const TYPES_KEY = "crossSectionPassTypes";
            const ORDER_KEY = "crossSectionOrder";
            const $ = id => document.getElementById(id);

            const PASS_TYPES = [
                { key: "root", label: "Root (manual)", color: "#9b8fb5" },
                { key: "hotpass1", label: "Hot pass 1", color: "#4fb3a9" },
                { key: "hotpass2", label: "Hot pass 2", color: "#5b8fd9" },
                { key: "fill", label: "Fill", color: "#f28a3d" },
                { key: "compensation", label: "Compensation", color: "#e3c84a" },
                { key: "cap", label: "Cap", color: "#c4533a" },
                { key: "wingcap", label: "Wing cap", color: "#b0457a" }
            ];
            const TYPE = Object.fromEntries(PASS_TYPES.map(type => [type.key, type]));
            // Return travel program: not part of the cross-section, put between the beads when a chainset is created
            const RETURN_TYPE = { key: "return", label: "Return travel", color: "#6aa8e8" };

            // Built-in bevels from the DXF files in data/weld_crosssection/ (walls from the root y = 0 upwards, mm; radii split
            // into pieces of at most 3°). The thickness is that of the drawing; it can be changed in the app.
            const BUILTIN_BEVELS = [
                { id: "builtin-original", name: "N1° (Hand)", thickness: 41,
                    left: [[-2.5, 0], [-8.273502692, 10], [-8.814609295, 41]],
                    right: [[2.5, 0], [8.273502692, 10], [8.814609705, 41]] },
                { id: "builtin-j10-hand", name: "J10° (Hand)", thickness: 41,
                    left: [[-2.5,0],[-4.521,3.5],[-4.801,3.608],[-5.076,3.731],[-5.344,3.867],[-5.606,4.016],[-5.859,4.178],[-6.104,4.352],[-6.34,4.539],[-6.566,4.737],[-6.782,4.946],[-6.987,5.166],[-7.181,5.396],[-7.363,5.635],[-7.533,5.884],[-7.691,6.14],[-7.835,6.404],[-7.966,6.675],[-8.083,6.952],[-8.186,7.234],[-8.275,7.521],[-8.349,7.813],[-8.409,8.108],[-14.209,41]],
                    right: [[2.5,0],[4.521,3.5],[4.801,3.608],[5.076,3.731],[5.344,3.867],[5.606,4.016],[5.859,4.178],[6.104,4.352],[6.34,4.539],[6.566,4.737],[6.782,4.946],[6.987,5.166],[7.181,5.396],[7.363,5.635],[7.533,5.884],[7.691,6.14],[7.835,6.404],[7.966,6.675],[8.083,6.952],[8.186,7.234],[8.275,7.521],[8.349,7.813],[8.409,8.108],[14.209,41]] },
                { id: "builtin-j6-hand", name: "J6° (Hand)", thickness: 25,
                    left: [[-2.5,0],[-4.521,3.5],[-4.806,3.61],[-5.086,3.735],[-5.359,3.874],[-5.624,4.027],[-5.881,4.193],[-6.129,4.372],[-6.368,4.563],[-6.597,4.766],[-6.816,4.981],[-7.023,5.207],[-7.218,5.442],[-7.401,5.688],[-7.571,5.942],[-7.728,6.205],[-7.871,6.476],[-8.001,6.753],[-8.116,7.037],[-8.216,7.326],[-8.302,7.62],[-8.372,7.918],[-8.427,8.219],[-8.467,8.522],[-10.199,25]],
                    right: [[2.5,0],[4.521,3.5],[4.806,3.61],[5.086,3.735],[5.359,3.874],[5.624,4.027],[5.881,4.193],[6.129,4.372],[6.368,4.563],[6.597,4.766],[6.816,4.981],[7.023,5.207],[7.218,5.442],[7.401,5.688],[7.571,5.942],[7.728,6.205],[7.871,6.476],[8.001,6.753],[8.116,7.037],[8.216,7.326],[8.302,7.62],[8.372,7.918],[8.427,8.219],[8.467,8.522],[10.199,25]] },
                { id: "builtin-j6-orbital-whp", name: "J6° Orbital WHP", thickness: 41, land: 1.5,
                    left: [[0,0],[0,1.5],[-1.845,1.5],[-1.945,1.502],[-2.044,1.51],[-2.143,1.522],[-2.242,1.54],[-2.339,1.562],[-2.435,1.589],[-2.529,1.621],[-2.622,1.657],[-2.713,1.698],[-2.802,1.744],[-2.888,1.793],[-2.972,1.848],[-3.053,1.906],[-3.131,1.968],[-3.206,2.034],[-3.277,2.104],[-3.345,2.177],[-3.409,2.253],[-3.469,2.333],[-3.525,2.415],[-3.577,2.5],[-7.907,10],[-11.166,41]],
                    right: [[0,0],[0,1.5],[1.845,1.5],[1.945,1.502],[2.044,1.51],[2.143,1.522],[2.242,1.54],[2.339,1.562],[2.435,1.589],[2.529,1.621],[2.622,1.657],[2.713,1.698],[2.802,1.744],[2.888,1.793],[2.972,1.848],[3.053,1.906],[3.131,1.968],[3.206,2.034],[3.277,2.104],[3.345,2.177],[3.409,2.253],[3.469,2.333],[3.525,2.415],[3.577,2.5],[7.907,10],[11.166,41]] },
                { id: "builtin-orbital", name: "Original Orbital", thickness: 14, land: 1.5,
                    left: [[0,0],[0,1.5],[-1.511,1.5],[-1.616,1.503],[-1.72,1.511],[-1.824,1.525],[-1.927,1.544],[-2.029,1.568],[-2.129,1.598],[-2.228,1.633],[-2.324,1.673],[-2.419,1.718],[-2.511,1.768],[-2.6,1.823],[-2.687,1.882],[-2.77,1.946],[-2.849,2.014],[-2.925,2.086],[-2.997,2.162],[-3.065,2.241],[-3.129,2.324],[-3.188,2.411],[-3.243,2.5],[-3.293,2.592],[-3.338,2.687],[-3.378,2.783],[-3.413,2.882],[-3.443,2.982],[-3.467,3.084],[-3.486,3.187],[-3.5,3.291],[-4.626,14]],
                    right: [[0,0],[0,1.5],[1.511,1.5],[1.612,1.503],[1.713,1.51],[1.813,1.523],[1.913,1.541],[2.011,1.564],[2.108,1.591],[2.204,1.624],[2.298,1.661],[2.39,1.703],[2.48,1.75],[2.567,1.801],[2.651,1.857],[2.733,1.917],[2.811,1.98],[2.886,2.048],[2.958,2.119],[3.026,2.194],[3.09,2.272],[3.15,2.354],[3.206,2.438],[3.257,2.525],[3.304,2.615],[3.347,2.706],[3.385,2.8],[3.417,2.896],[3.446,2.993],[3.469,3.091],[3.487,3.191],[3.5,3.291],[4.626,14]] }
            ];
            const DEFAULTS = {
                bevel: "builtin-original", thickness: 41, wireDiameter: 0.8, rootHeight: 4, rootReinforcement: 1,
                // hand-welded root (no schedule): off by default
                handRoot: false,
                // root gap per bevel id (null/missing = gap of the drawing)
                capWidth: null, capBeadWidth: 10, capOffset: 5,
                gaps: {},
                gap: 5, angle1: 30, height1: 10, angle2: 1,
                // groove top width after welding per bevel (shrinkage); null = no shrinkage
                shrink: {},
                // beads side by side in one layer
                beads: { hotpass1: 1, hotpass2: 1, fill: 2, compensation: 2 },
                // drawing: each bead of a multi-bead layer covers this share of the groove width from its wall (%)
                beadCoverage: 75,
                // cap beads laid from the left („ltr“) or from the right („rtl“)
                capDirection: "ltr",
                // chainset from the layout: scope and loop for a repeated end
                chainsetScope: "full",
                useLoop: true,
                // second cap layer over the first, wider by this much on each side
                wingCap: false,
                // wing cap: own total width (null = cap width + 10), bead width, offset and direction like the cap
                wingWidth: null, wingBeadWidth: 10, wingOffset: 5, wingDirection: "ltr"
            };
            // Measured: the original bevel shrinks at the top from about 17.5 mm to 12 mm during welding.
            const DEFAULT_SHRINK = { "builtin-original": 12 };

            const readJson = (key, fallback) => {
                try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (error) { return fallback; }
            };
            const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* ignore */ } };
            const stored = readJson(SETTINGS_KEY, {});
            const settings = { ...DEFAULTS, ...stored, shrink: { ...(stored.shrink || {}) }, gaps: { ...(stored.gaps || {}) }, beads: { ...DEFAULTS.beads, ...(stored.beads || {}) } };
            const thickness = () => Math.max(1, Number(settings.thickness) || DEFAULTS.thickness);
            const beadsPerLayer = type => Math.max(1, Math.round(Number(settings.beads[type]) || 1));
            // Groove top width after welding for the current bevel (null = no shrinkage)
            const shrinkTarget = (bevel = currentBevel()) => {
                const value = Object.prototype.hasOwnProperty.call(settings.shrink, bevel.id) ? settings.shrink[bevel.id] : DEFAULT_SHRINK[bevel.id];
                return Number.isFinite(value) && value > 0 ? value : null;
            };
            const status = text => { $("xsStatus").textContent = text; };
            const round = (value, places = 1) => Number.isFinite(value) ? Number(value.toFixed(places)).toString() : "–";

            // ---- Bevels and geometry ------------------------------------------------------------
            const storedBevels = () => readJson(BEVELS_KEY, []).filter(bevel => Array.isArray(bevel.left) && Array.isArray(bevel.right));
            function parametricBevel() {
                const rad = degrees => degrees * Math.PI / 180;
                const g = Math.max(0, settings.gap) / 2;
                const h1 = Math.max(0, settings.height1);
                const x1 = g + h1 * Math.tan(rad(settings.angle1));
                const x2 = x1 + 100 * Math.tan(rad(settings.angle2));
                return { id: "parametric", name: "Parametric", right: [[g, 0], [x1, h1], [x2, h1 + 100]], left: [[-g, 0], [-x1, h1], [-x2, h1 + 100]] };
            }
            const allBevels = () => [...BUILTIN_BEVELS, ...storedBevels(), parametricBevel()];
            // gap of the drawing at the root (y = 0)
            const drawingGap = bevel => wallX(bevel.right, 0) - wallX(bevel.left, 0);
            // root gap set for a bevel (null = gap of the drawing)
            const gapSetting = id => (Number.isFinite(settings.gaps[id]) && settings.gaps[id] >= 0 ? settings.gaps[id] : null);
            // The selected bevel with the root gap applied: both walls are shifted sideways by half the difference.
            const currentBevel = () => {
                const raw = allBevels().find(bevel => bevel.id === settings.bevel) || BUILTIN_BEVELS[0];
                const gap = gapSetting(raw.id);
                if (gap === null) return raw;
                const shift = (gap - drawingGap(raw)) / 2;
                return { ...raw, left: raw.left.map(([x, y]) => [x - shift, y]), right: raw.right.map(([x, y]) => [x + shift, y]) };
            };

            // Wall x at height y: linear between the points, beyond the ends extended with the end segment.
            function wallX(points, y) {
                const pts = [...points].sort((a, b) => a[1] - b[1]);
                if (pts.length === 1) return pts[0][0];
                let index = pts.findIndex((point, i) => i > 0 && y <= point[1]);
                if (index < 0) index = pts.length - 1;
                if (index === 0) index = 1;
                const [x0, y0] = pts[index - 1];
                const [x1, y1] = pts[index];
                return y1 === y0 ? x1 : x0 + (x1 - x0) * (y - y0) / (y1 - y0);
            }

            // Groove geometry. With shrinkage (shrink = true) the groove narrows linearly with the height: nothing at the
            // root (welded first), the full reduction at the wall thickness T (top width after welding = shrinkTarget).
            function geometry(bevel = currentBevel(), { shrink = true, T = thickness() } = {}) {
                const leftRaw = y => wallX(bevel.left, y);
                const rightRaw = y => wallX(bevel.right, y);
                const originalTop = rightRaw(T) - leftRaw(T);
                const target = shrink ? shrinkTarget(bevel) : null;
                const reduction = target !== null && target < originalTop ? originalTop - target : 0;
                const delta = y => reduction * Math.min(1, Math.max(0, y / T));
                const left = y => leftRaw(y) + delta(y) / 2;
                const right = y => rightRaw(y) - delta(y) / 2;
                const widthAt = y => Math.max(0, right(y) - left(y));
                // just above y (differs from widthAt only at a horizontal step, e.g. the groove bottom on a land)
                const widthAbove = y => widthAt(y + 1e-9);
                // land (root face): closed or narrow joint below the groove bottom
                const land = Number(bevel.land) || 0;
                const breaks = [...new Set([...bevel.left, ...bevel.right].map(point => point[1]).concat(T))].sort((a, b) => a - b);
                // Exact for piecewise linear walls: trapezoids between all break points.
                const areaBetween = (y0, y1) => {
                    if (y1 <= y0) return 0;
                    const ys = [y0, ...breaks.filter(y => y > y0 && y < y1), y1].sort((a, b) => a - b);
                    let area = 0;
                    for (let i = 1; i < ys.length; i++) area += (widthAbove(ys[i - 1]) + widthAt(ys[i])) / 2 * (ys[i] - ys[i - 1]);
                    return area;
                };
                // Height at which the groove area above y0 equals the pass area (bisection).
                const layerTop = (y0, area) => {
                    let low = y0;
                    let high = y0 + 1;
                    while (areaBetween(y0, high) < area && high < y0 + 1000) high = y0 + (high - y0) * 2;
                    for (let i = 0; i < 60; i++) {
                        const mid = (low + high) / 2;
                        if (areaBetween(y0, mid) < area) low = mid; else high = mid;
                    }
                    return (low + high) / 2;
                };
                return { bevel, left, right, widthAt, widthAbove, areaBetween, layerTop, breaks, reduction, originalTop, T, land };
            }

            // ---- Schedules ----------------------------------------------------------------------
            function editorApi() {
                let win = null;
                try { win = window.parent.SuiteApps?.window("editor") || null; } catch (error) { win = null; }
                if (win && !win.__crossSectionListener) {
                    win.__crossSectionListener = true;
                    win.addEventListener("schedules-changed", () => render());
                }
                try { return win?.ChainsetApi || null; } catch (error) { return null; }
            }
            const wireArea = () => Math.PI * (settings.wireDiameter ** 2) / 4;
            function schedules() {
                const types = readJson(TYPES_KEY, {});
                const order = readJson(ORDER_KEY, []);
                const list = (editorApi()?.list() || []).map(item => ({
                    ...item,
                    type: types[item.name] || item.passType,
                    area: Number.isFinite(item.wireToTravel) ? item.wireToTravel * wireArea() : null
                }));
                const rank = item => { const index = order.indexOf(item.name); return index < 0 ? Infinity : index; };
                return list.map((item, index) => ({ item, index }))
                    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
                    .map(entry => entry.item);
            }

            // ---- Pass layout --------------------------------------------------------------------
            // Layers from the root upwards. A layer spans the full groove width and holds n beads side by side
            // (beads per layer per pass type); each bead has the area of its schedule.
            function layout(list = schedules(), geo = geometry()) {
                // no schedules loaded: draw only the bevel (and the hand root, if switched on)
                const bevelOnly = !list.length;
                const T = geo.T;
                const layers = [];
                const notes = [];
                const usable = type => list.filter(item => item.type === type && Number.isFinite(item.area) && item.area > 0);
                const addLayer = (type, y0, area, beads, top = null) => {
                    const y1 = top ?? Math.min(T, geo.layerTop(y0, area));
                    const real = geo.areaBetween(y0, y1);
                    const planned = beads.reduce((sum, bead) => sum + bead.planned, 0) || real;
                    // the beads share the real layer area in proportion to their schedules
                    const scaled = beads.map(bead => ({ ...bead, area: real * bead.planned / planned }));
                    layers.push({ type, y0, y1, area: real, beads: scaled, schedule: [...new Set(beads.map(bead => bead.schedule))].join(", ") });
                    return y1;
                };
                let y = 0;
                // 1. Root: orbital (a schedule with pass type „Root (orbital)“, area from the schedule) or hand-welded
                //    (fixed height, no schedule)
                const rootSchedule = usable("root")[0];
                if (rootSchedule) {
                    const beads = Array.from({ length: beadsPerLayer("root") }, () => ({ schedule: rootSchedule.name, planned: rootSchedule.area }));
                    y = addLayer("root", 0, rootSchedule.area * beads.length, beads);
                    layers[layers.length - 1].orbital = true;
                } else if (settings.handRoot) {
                    const rootTop = Math.min(T, Math.max(0, Number(settings.rootHeight) || 0));
                    if (rootTop > 0) y = addLayer("root", 0, 0, [{ schedule: "manual", planned: geo.areaBetween(0, rootTop) }], rootTop);
                }
                // 2. Hot pass 1 and 2: one layer each with n beads
                for (const type of ["hotpass1", "hotpass2"]) {
                    const schedule = usable(type)[0];
                    if (!schedule) { if (!bevelOnly) notes.push(`No ${TYPE[type].label.toLowerCase()} schedule assigned.`); continue; }
                    if (y >= T) break;
                    const beads = Array.from({ length: beadsPerLayer(type) }, () => ({ schedule: schedule.name, planned: schedule.area }));
                    y = addLayer(type, y, schedule.area * beads.length, beads);
                }
                // 3. Fill: the fill schedules are used bead by bead in turn
                const fills = usable("fill");
                const comp = usable("compensation")[0];
                const compLayer = comp ? comp.area * beadsPerLayer("compensation") : 0;
                if (!fills.length) if (!bevelOnly) notes.push("No fill schedule assigned.");
                let bead = 0;
                while (fills.length && y < T - 1e-6 && layers.length < 500) {
                    const beads = Array.from({ length: beadsPerLayer("fill") }, (_, i) => {
                        const schedule = fills[(bead + i) % fills.length];
                        return { schedule: schedule.name, planned: schedule.area };
                    });
                    const area = beads.reduce((sum, item) => sum + item.planned, 0);
                    // stop when the compensation layer would get less than half of its area
                    if (comp && geo.areaBetween(y, T) - area < compLayer / 2) break;
                    y = addLayer("fill", y, area, beads);
                    bead += beads.length;
                }
                // 4. Compensation: fills up to T; the layers share the rest equally
                if (y < T - 1e-6) {
                    if (comp) {
                        const remaining = geo.areaBetween(y, T);
                        const number = Math.max(1, Math.round(remaining / compLayer));
                        const perBead = remaining / number / beadsPerLayer("compensation");
                        const deviation = perBead / comp.area - 1;
                        if (Math.abs(deviation) > 0.05) {
                            notes.push(`Compensation: ${number} layer(s) with ${round(perBead)} mm² per bead, schedule gives ${round(comp.area)} mm² (${deviation > 0 ? "+" : ""}${round(deviation * 100, 0)} %).`);
                        }
                        for (let i = 0; i < number; i++) {
                            const beads = Array.from({ length: beadsPerLayer("compensation") }, () => ({ schedule: comp.name, planned: comp.area }));
                            y = addLayer("compensation", y, remaining / number, beads, i === number - 1 ? T : null);
                        }
                    } else {
                        if (!bevelOnly) notes.push(`No compensation schedule assigned: ${round(geo.areaBetween(y, T))} mm² up to the wall thickness remain open.`);
                    }
                }
                // 5. Cap above T: overlapping beads, parabolic segments
                const cap = usable("cap")[0];
                const topWidth = geo.widthAt(T);
                const beadWidth = Math.max(1, Number(settings.capBeadWidth) || DEFAULTS.capBeadWidth);
                const offset = Math.max(0.5, Number(settings.capOffset) || DEFAULTS.capOffset);
                const capWidth = Math.max(beadWidth, Number(settings.capWidth) || Math.ceil(topWidth + 10));
                const capBeads = [];
                if (cap) {
                    const number = Math.ceil((capWidth - beadWidth) / offset - 1e-9) + 1;
                    const height = 1.5 * cap.area / beadWidth;
                    const span = (number - 1) * offset;
                    for (let i = 0; i < number; i++) {
                        capBeads.push({ type: "cap", schedule: cap.name, x: -span / 2 + i * offset, width: beadWidth, height, area: cap.area, planned: cap.area });
                    }
                } else {
                    if (!bevelOnly) notes.push("No cap schedule assigned.");
                }
                // 6. Wing cap: second cap layer over the first with its own total width, bead width, offset and direction
                //    (own schedule, otherwise the cap schedule)
                const wingBeads = [];
                const firstCapWidth = capBeads.length ? (capBeads.length - 1) * offset + beadWidth : capWidth;
                const wingBeadWidth = Math.max(1, Number(settings.wingBeadWidth) || DEFAULTS.wingBeadWidth);
                const wingOffset = Math.max(0.5, Number(settings.wingOffset) || DEFAULTS.wingOffset);
                const wingWidth = Math.max(wingBeadWidth, Number(settings.wingWidth) || firstCapWidth + 10);
                if (settings.wingCap) {
                    const wing = usable("wingcap")[0] || cap;
                    if (wing) {
                        const number = Math.ceil((wingWidth - wingBeadWidth) / wingOffset - 1e-9) + 1;
                        const height = 1.5 * wing.area / wingBeadWidth;
                        const span = (number - 1) * wingOffset;
                        for (let i = 0; i < number; i++) {
                            wingBeads.push({ type: "wingcap", schedule: wing.name, x: -span / 2 + i * wingOffset, width: wingBeadWidth, height, area: wing.area, planned: wing.area });
                        }
                    } else {
                        if (!bevelOnly) notes.push("No schedule for the wing cap (wing cap or cap).");
                    }
                }
                const grooveArea = geo.areaBetween(0, T);
                const originalArea = geometry(geo.bevel, { shrink: false, T }).areaBetween(0, T);
                const filled = layers.reduce((sum, layer) => sum + layer.area, 0);
                return {
                    T, passes: layers, layers, beads: capBeads, wingBeads, notes, topWidth, grooveArea, originalArea, filled, geo,
                    capWidth: firstCapWidth,
                    wingWidth: wingBeads.length ? (wingBeads.length - 1) * wingOffset + wingBeadWidth : null
                };
            }

            // ---- Drawing ------------------------------------------------------------------------
            const ns = "http://www.w3.org/2000/svg";
            function make(tag, attributes, parent, text) {
                const element = document.createElementNS(ns, tag);
                Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
                if (text !== undefined) element.textContent = text;
                if (parent) parent.appendChild(element);
                return element;
            }
            const fmt = value => Number(value.toFixed(3));

            function drawing(result) {
                const { T, passes, beads, geo } = result;
                const wingBeads = result.wingBeads || [];
                const capHeight = (beads.length ? 1.6 * Math.max(...beads.map(bead => bead.height)) : 0)
                    + (wingBeads.length ? 1.6 * Math.max(...wingBeads.map(bead => bead.height)) : 0);
                const reinf = Math.max(0, Number(settings.rootReinforcement) || 0);
                const half = Math.max(result.capWidth / 2 + 10, (result.wingWidth || 0) / 2 + 10, result.topWidth / 2 + 14, 25);
                const top = -(T + capHeight + 9);
                const bottom = reinf + 9;
                const svg = make("svg", { xmlns: ns, viewBox: `${fmt(-half)} ${fmt(top)} ${fmt(2 * half)} ${fmt(bottom - top)}`, role: "img", "aria-label": "Weld cross-section" });
                const defs = make("defs", {}, svg);
                const hatch = make("pattern", { id: "xsHatch", width: 2.4, height: 2.4, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
                make("rect", { width: 2.4, height: 2.4, fill: "#2b2521" }, hatch);
                make("line", { x1: 0, y1: 0, x2: 0, y2: 2.4, stroke: "#5d5149", "stroke-width": 0.5 }, hatch);
                const Y = y => -y; // mm up -> svg down
                const stroke = { "vector-effect": "non-scaling-stroke" };

                // Wall points of the (shrunk) groove between y0 and y1
                // (at a horizontal step, e.g. the groove bottom on a land, both corners, from bottom to top)
                const wallPoints = (side, y0, y1) => geo.breaks.filter(y => y > y0 && y < y1).flatMap(y => {
                    const at = side === "left" ? geo.left(y) : geo.right(y);
                    const above = side === "left" ? geo.left(y + 1e-9) : geo.right(y + 1e-9);
                    return Math.abs(above - at) > 1e-4 ? [[at, y], [above, y]] : [[at, y]];
                });
                // Base material, left and right plate
                const leftPath = [[-half, 0], [geo.left(0), 0], ...wallPoints("left", 0, T), [geo.left(T), T], [-half, T]];
                const rightPath = [[half, 0], [geo.right(0), 0], ...wallPoints("right", 0, T), [geo.right(T), T], [half, T]];
                [leftPath, rightPath].forEach(points => make("polygon", { points: points.map(([x, y]) => `${fmt(x)},${fmt(Y(y))}`).join(" "),
                    fill: "url(#xsHatch)", stroke: "#8a7a6e", "stroke-width": 1, ...stroke }, svg));

                // Stacked beads like the photo: every bead starts thick at its groove wall and runs out with a hollow
                // top over a part of the groove width (setting „Bead width“, e.g. 75 %). The next bead lies on top of the
                // previous one where they overlap (its bottom follows the surface below), so the layer looks piled up.
                // Single-bead layers have a hollow top across the full width. Visual only: the areas use straight layers.
                // Layers are drawn from the top down and reach below their bottom, so the top of the layer below stays
                // visible. Clipped to the groove walls.
                const passGroup = make("g", {}, svg);
                const fillLayers = passes.filter(item => item.type === "fill");
                const reach = 2.2;
                const coverage = Math.min(100, Math.max(10, Number(settings.beadCoverage) || DEFAULTS.beadCoverage)) / 100;
                const SAMPLES = 40;
                [...passes.keys()].reverse().forEach(index => {
                    const pass = passes[index];
                    const h = pass.y1 - pass.y0;
                    const atSurface = pass.y1 >= T - 1e-6;
                    const rise = atSurface ? 0 : Math.min(0.35 * h, 0.9);   // height above y1 at the wall
                    const dip = Math.min(0.35 * h, 1.0);                     // single bead: hollow below y1 in the middle
                    const yBottom = pass.type === "root" ? pass.y0 : pass.y0 - reach;
                    const yTop = pass.y1 + rise + 0.5;
                    const clipPoints = [[geo.left(yBottom), yBottom], ...wallPoints("left", yBottom, yTop), [geo.left(yTop), yTop],
                        [geo.right(yTop), yTop], ...wallPoints("right", yBottom, yTop).reverse(), [geo.right(yBottom), yBottom]];
                    const clipId = `xsLayer${index}`;
                    make("polygon", { points: clipPoints.map(([x, y]) => `${fmt(x)},${fmt(Y(y))}`).join(" ") }, make("clipPath", { id: clipId }, defs));
                    const layerGroup = make("g", { "clip-path": `url(#${clipId})` }, passGroup);
                    const fillColor = pass.type === "fill" && fillLayers.indexOf(pass) % 2 ? "#d9752c" : TYPE[pass.type].color;
                    const xl = geo.left(pass.y1);
                    const xr = geo.right(pass.y1);
                    const W = xr - xl;
                    const outerLeft = Math.min(geo.left(yBottom), xl) - 3;
                    const outerRight = Math.max(geo.right(yBottom), xr) + 3;
                    // current surface of the layer (beads drawn so far), sampled over [outerLeft, outerRight]
                    const xs = Array.from({ length: SAMPLES * 3 + 1 }, (_, i) => outerLeft + (outerRight - outerLeft) * i / (SAMPLES * 3));
                    const surface = xs.map(() => yBottom);
                    const surfaceAt = x => {
                        const t = (x - outerLeft) / (outerRight - outerLeft) * (xs.length - 1);
                        const i = Math.max(0, Math.min(xs.length - 2, Math.floor(t)));
                        return surface[i] + (surface[i + 1] - surface[i]) * (t - i);
                    };
                    const lines = [];
                    const n = pass.beads.length;
                    pass.beads.forEach((bead, k) => {
                        let topAt;
                        let from;
                        let to;
                        if (n === 1) {
                            // hollow across the full width: high at both walls, low in the middle
                            from = outerLeft; to = outerRight;
                            topAt = x => pass.y1 - dip + (dip + rise) * Math.min(1, Math.abs(x - (xl + xr) / 2) / (W / 2)) ** 1.6;
                        } else if (n >= 3 && k >= 2) {
                            // three or more beads (sketch): bead 1 at the left wall, bead 2 at the right wall, the others
                            // as lenses side by side in the middle, on the valley between them (bottom follows the surface,
                            // top arched). Each reaches „coverage × 0.4“ of the width per side (shared out for more beads).
                            const c = xl + W * (k - 1) / (n - 1);
                            const halfSpan = Math.max(0.1, Math.min(0.5, coverage * 0.4 * 2 / (n - 1))) * W;
                            from = c - halfSpan; to = c + halfSpan;
                            const endL = surfaceAt(from);
                            const endR = surfaceAt(to);
                            const peak = Math.max(pass.y1 + 0.3 * rise, endL, endR);
                            topAt = x => {
                                const u = (x - c) / halfSpan;
                                return peak - (peak - (u < 0 ? endL : endR)) * u * u;
                            };
                        } else {
                            // wall beads: two beads each cover „coverage“ of the width from their wall; with three or more
                            // beads the two wall beads (k = 0 left, k = 1 right) reach to the middle and meet in a valley.
                            const span = (n === 2 ? coverage : 0.5) * W;
                            const fromLeft = k === 0;
                            const anchor = fromLeft ? xl : xr;
                            const tipX = fromLeft ? anchor + span : anchor - span;
                            const highY = pass.y1 + rise;
                            const tipY = Math.max(pass.y0 + 0.15 * h, k === 0 ? pass.y0 + 0.15 * h : surfaceAt(tipX));
                            // reaches to the wall (outside is clipped)
                            from = fromLeft ? outerLeft : tipX;
                            to = fromLeft ? tipX : outerRight;
                            topAt = x => {
                                const u = Math.min(1, Math.max(0, Math.abs(x - tipX) / Math.abs(anchor - tipX)));
                                return tipY + (highY - tipY) * u ** 1.6; // hollow (below the chord)
                            };
                        }
                        // bead region: between the current surface (below) and its own top, where the top is higher
                        const sample = Array.from({ length: SAMPLES + 1 }, (_, i) => from + (to - from) * i / SAMPLES);
                        const tops = sample.map(x => Math.max(topAt(x), surfaceAt(x)));
                        const bottoms = sample.map(x => surfaceAt(x));
                        const d = `M${sample.map((x, i) => `${fmt(x)} ${fmt(Y(bottoms[i]))}`).join(" L")}`
                            + ` L${[...sample].reverse().map((x, i) => `${fmt(x)} ${fmt(Y(tops[SAMPLES - i]))}`).join(" L")} Z`;
                        const shape = make("path", { d, fill: fillColor, stroke: "none", class: `xs-pass is-${pass.type}` }, layerGroup);
                        make("title", {}, shape, `${pass.orbital ? "Root (orbital)" : TYPE[pass.type].label} ${passNumber(passes, index)}${n > 1 ? ` · bead ${k + 1}/${n}` : ""} · ${bead.schedule}\n`
                            + `${round(bead.area)} mm² · ${round(pass.y0)}–${round(pass.y1)} mm`);
                        lines.push(`M${sample.map((x, i) => `${fmt(x)} ${fmt(Y(tops[i]))}`).join(" L")}`);
                        // the surface grows by this bead
                        xs.forEach((x, i) => { if (x >= Math.min(from, to) && x <= Math.max(from, to)) surface[i] = Math.max(surface[i], topAt(x)); });
                    });
                    // top layer: fill up to the surface, the cap sits on it
                    if (atSurface) {
                        const fillUp = `M${xs.map((x, i) => `${fmt(x)} ${fmt(Y(surface[i]))}`).join(" L")} L${fmt(outerRight)} ${fmt(Y(T))} L${fmt(outerLeft)} ${fmt(Y(T))} Z`;
                        make("path", { d: fillUp, fill: fillColor, stroke: "none", "pointer-events": "none" }, layerGroup);
                    }
                    make("path", { d: lines.join(" "), fill: "none", stroke: "#1d1a17", "stroke-width": 1, "pointer-events": "none", ...stroke }, layerGroup);
                });
                // Original groove before shrinkage (dashed)
                if (geo.reduction > 0) {
                    const original = geometry(geo.bevel, { shrink: false, T });
                    ["left", "right"].forEach(side => {
                        const points = [0, ...geo.breaks.filter(y => y > 0 && y < T), T].map(y => `${fmt(original[side](y))},${fmt(Y(y))}`).join(" ");
                        make("polyline", { points, fill: "none", stroke: "#e4b363", "stroke-width": 1, "stroke-dasharray": "4 3", "pointer-events": "none", ...stroke }, svg);
                    });
                }
                // Root on a land: the root is pushed through (penetration). The land melts from the groove bottom
                // down to the inside of the pipe, slightly narrower than the groove bottom. Visual only.
                const rootPass = passes[0]?.type === "root" ? passes[0] : null;
                let rootLeft = geo.left(0);
                let rootRight = geo.right(0);
                if (rootPass && geo.land > 0) {
                    const yTop = Math.min(rootPass.y1, geo.land + 0.6);   // blends into the bottom radius
                    const topL = geo.left(yTop);
                    const topR = geo.right(yTop);
                    const mid = (geo.left(0) + geo.right(0)) / 2;
                    const inner = Math.max(geo.widthAt(0), 0.85 * geo.widthAbove(geo.land)) / 2;
                    rootLeft = mid - inner;
                    rootRight = mid + inner;
                    const c = geo.land * 0.55;
                    const shape = make("path", { d: `M${fmt(topL)} ${fmt(Y(yTop))} L${fmt(topR)} ${fmt(Y(yTop))}`
                        + ` C${fmt(topR)} ${fmt(Y(c))} ${fmt(rootRight)} ${fmt(Y(c))} ${fmt(rootRight)} 0`
                        + ` L${fmt(rootLeft)} 0 C${fmt(rootLeft)} ${fmt(Y(c))} ${fmt(topL)} ${fmt(Y(c))} ${fmt(topL)} ${fmt(Y(yTop))} Z`,
                        fill: TYPE.root.color, stroke: "none", class: "xs-pass is-root xs-penetration" }, passGroup);
                    make("title", {}, shape, `Root penetration through the land (${round(geo.land)} mm)`);
                }
                // Root reinforcement below the inside of the pipe
                if (reinf > 0 && rootPass) {
                    const xl = rootLeft - 1; const xr = rootRight + 1;
                    make("path", { d: `M${fmt(xl)} 0 Q${fmt((xl + xr) / 2)} ${fmt(2 * reinf)} ${fmt(xr)} 0 Z`, fill: TYPE.root.color, stroke: "#1d1a17", "stroke-width": 1, class: "xs-pass is-root", ...stroke }, passGroup);
                }
                // Groove line covered by the root (land joint, groove bottom, walls up to the top of the root): dashed
                if (rootPass) {
                    const yTop = Math.min(T, rootPass.y1);
                    ["left", "right"].forEach(side => {
                        const x = y => (side === "left" ? geo.left(y) : geo.right(y));
                        const points = [[x(0), 0], ...wallPoints(side, 0, yTop), [x(yTop), yTop]].map(([px, py]) => `${fmt(px)},${fmt(Y(py))}`).join(" ");
                        make("polyline", { points, fill: "none", stroke: "#4a3f38", "stroke-width": 1, "stroke-dasharray": "3 2", class: "xs-root-outline", "pointer-events": "none", ...stroke }, svg);
                    });
                }
                // Cap beads above T, laid from one side (setting „Cap direction“): each bead lies partly on the previous
                // one, its top is lifted by the bead below on the overlapping side. The wing cap is a second row on top
                // of the first cap, laid the same way. Visual only.
                const allCap = [...beads, ...wingBeads];
                const capLeft = allCap.length ? Math.min(...allCap.map(bead => bead.x - bead.width / 2)) - 1 : 0;
                const capRight = allCap.length ? Math.max(...allCap.map(bead => bead.x + bead.width / 2)) + 1 : 0;
                const capXs = Array.from({ length: 321 }, (_, i) => capLeft + (capRight - capLeft) * i / 320);
                const capSurface = capXs.map(() => T);
                const capSurfaceAt = (x, surface = capSurface) => {
                    const t = (x - capLeft) / (capRight - capLeft) * (capXs.length - 1);
                    const i = Math.max(0, Math.min(capXs.length - 2, Math.floor(t)));
                    return surface[i] + (surface[i + 1] - surface[i]) * (t - i);
                };
                const drawCapRow = (row, type, direction) => {
                    const base = [...capSurface]; // the row lies on this surface
                    const order = row.map((bead, index) => index);
                    if (direction === "rtl") order.reverse();
                    order.forEach((index, step) => {
                        const bead = row[index];
                        const x0 = bead.x - bead.width / 2;
                        const x1 = bead.x + bead.width / 2;
                        // parabola on the base surface, lifted by 60 % of the bead below where they overlap
                        const topAt = x => {
                            const u = (x - bead.x) / (bead.width / 2);
                            const own = Math.abs(u) >= 1 ? 0 : bead.height * (1 - u * u);
                            const floor = capSurfaceAt(x, base);
                            return floor + own + 0.6 * (capSurfaceAt(x) - floor);
                        };
                        const sample = Array.from({ length: 41 }, (_, i) => x0 + (x1 - x0) * i / 40);
                        const tops = sample.map(x => Math.max(topAt(x), capSurfaceAt(x)));
                        const d = `M${sample.map(x => `${fmt(x)} ${fmt(Y(capSurfaceAt(x)))}`).join(" L")}`
                            + ` L${[...sample].reverse().map((x, i) => `${fmt(x)} ${fmt(Y(tops[40 - i]))}`).join(" L")} Z`;
                        const shape = make("path", { d, fill: TYPE[type].color, stroke: "none", class: `xs-pass is-${type}` }, passGroup);
                        make("title", {}, shape, `${TYPE[type].label} ${step + 1}/${row.length} · ${bead.schedule}\n${round(bead.area)} mm² · ${round(bead.width)} × ${round(bead.height)} mm`);
                        make("path", { d: `M${sample.map((x, i) => `${fmt(x)} ${fmt(Y(tops[i]))}`).join(" L")}`, fill: "none", stroke: "#1d1a17",
                            "stroke-width": 1, "pointer-events": "none", ...stroke }, passGroup);
                        capXs.forEach((x, i) => { if (x >= x0 && x <= x1) capSurface[i] = Math.max(capSurface[i], topAt(x)); });
                    });
                };
                drawCapRow(beads, "cap", settings.capDirection);
                if (wingBeads.length) drawCapRow(wingBeads, "wingcap", settings.wingDirection);
                // Groove outline (inside of the pipe and walls)
                make("line", { x1: fmt(-half), y1: 0, x2: fmt(half), y2: 0, stroke: "#8a7a6e", "stroke-width": 1, ...stroke }, svg);

                // Dimensions
                const dim = make("g", { fill: "#a79a90", stroke: "#a79a90", "font-size": 1.8, "font-family": "Arial, sans-serif" }, svg);
                const dx = -half + 4;
                make("line", { x1: dx, y1: 0, x2: dx, y2: fmt(Y(T)), "stroke-width": 1, ...stroke }, dim);
                make("text", { x: dx + 1, y: fmt(Y(T / 2)), stroke: "none" }, dim, `T = ${round(T)} mm`);
                make("text", { x: 0, y: fmt(reinf + 4), "text-anchor": "middle", stroke: "none" }, dim, geo.land > 0 ? `root gap ${round(geo.widthAt(0))} mm · land ${round(geo.land)} mm` : `root gap ${round(geo.widthAt(0))} mm`);
                if (beads.length) {
                    const capY = Y(T + capHeight + 3);
                    make("line", { x1: fmt(-(result.wingWidth || result.capWidth) / 2), y1: fmt(capY), x2: fmt((result.wingWidth || result.capWidth) / 2), y2: fmt(capY), "stroke-width": 1, ...stroke }, dim);
                    make("text", { x: 0, y: fmt(capY - 1.2), "text-anchor": "middle", stroke: "none" }, dim,
                        result.wingWidth ? `cap ${round(result.capWidth)} mm · wing cap ${round(result.wingWidth)} mm` : `cap ${round(result.capWidth)} mm`);
                }
                return svg;
            }

            function passNumber(passes, index) {
                const type = passes[index].type;
                const same = passes.filter(pass => pass.type === type);
                return same.length > 1 ? `${same.indexOf(passes[index]) + 1}/${same.length}` : "";
            }

            function legend(result) {
                const time = weldTime(result);
                const rows = PASS_TYPES.map(type => {
                    const capRow = type.key === "cap" ? result.beads : type.key === "wingcap" ? (result.wingBeads || []) : null;
                    const layers = capRow ? [] : result.passes.filter(pass => pass.type === type.key);
                    const beads = capRow || layers.flatMap(layer => layer.beads);
                    if (!beads.length) return null;
                    const names = [...new Set(beads.map(item => item.schedule))].join(", ");
                    const total = beads.reduce((sum, item) => sum + item.area, 0);
                    const height = capRow ? Math.max(...beads.map(item => item.height)) : layers.reduce((sum, item) => sum + item.y1 - item.y0, 0);
                    const layerCount = capRow ? 1 : layers.length;
                    const label = type.key === "root" && layers.some(layer => layer.orbital) ? "Root (orbital)" : type.label;
                    return `<tr><td><span class="xs-swatch" style="background:${type.color}"></span>${label}</td><td>${escapeHtml(names)}</td>`
                        + `<td class="num">${layerCount}</td><td class="num">${beads.length}</td><td class="num">${perPass(beads)}</td><td class="num">${round(total)}</td><td class="num">${round(height)}</td><td class="num">${typeWeldTime(time, type.key)}</td></tr>`;
                }).filter(Boolean).join("");
                const shrink = result.geo.reduction > 0
                    ? `<tr><td colspan="8">Shrinkage: top width ${round(result.geo.originalTop)} → ${round(result.topWidth)} mm, groove ${round(result.originalArea)} → ${round(result.grooveArea)} mm² (−${round((1 - result.grooveArea / result.originalArea) * 100, 0)} %)</td></tr>`
                    : "";
                return `<table><thead><tr><th>Pass</th><th>Schedule</th><th class="num">Layers</th><th class="num">Beads</th><th class="num">mm² / bead</th><th class="num">mm² total</th><th class="num">Height (mm)</th><th class="num">Weld time</th></tr></thead>`
                    + `<tbody>${rows}</tbody><tfoot>${shrink}${weldTimeLines(time).map(line => `<tr class="xs-weld-time"><td colspan="8">${escapeHtml(line)}</td></tr>`).join("")}<tr><td colspan="8">Groove ${round(result.grooveArea)} mm² · top width ${round(result.topWidth)} mm · wire Ø ${round(settings.wireDiameter, 2)} mm</td></tr></tfoot></table>`;
            }
            // ---- Weld time of the seam -------------------------------------------------------------
            // All beads of the layout (orbital root, hot passes, fill, compensation, cap, wing cap; the hand root has
            // no schedule), each with the weld time of its schedule (editor API, one turn). One return travel per bead.
            function weldTime(result, list = schedules()) {
                const byName = new Map(list.map(item => [item.name, item]));
                const rows = [
                    ...result.passes.filter(pass => pass.type !== "root" || pass.orbital).flatMap(pass => pass.beads.map(bead => ({ type: pass.type, name: bead.schedule }))),
                    ...result.beads.map(bead => ({ type: "cap", name: bead.schedule })),
                    ...(result.wingBeads || []).map(bead => ({ type: "wingcap", name: bead.schedule }))
                ].filter(row => row.name);
                const byType = {};
                const missing = new Set();
                const manualStop = new Set();
                let weld = 0;
                rows.forEach(row => {
                    const item = byName.get(row.name);
                    const seconds = item?.weldTimeSeconds;
                    if (item?.manualStop) manualStop.add(row.name);
                    if (!Number.isFinite(seconds)) { missing.add(row.name); byType[row.type] = { ...(byType[row.type] || { seconds: 0 }), missing: true }; return; }
                    weld += seconds;
                    byType[row.type] = { ...(byType[row.type] || {}), seconds: (byType[row.type]?.seconds || 0) + seconds };
                });
                const back = list.find(item => item.type === "return");
                const each = back && Number.isFinite(back.weldTimeSeconds) ? back.weldTimeSeconds : null;
                const returnTravel = back ? { name: back.name, each, count: rows.length, sum: each === null ? null : each * rows.length } : null;
                if (back?.manualStop) manualStop.add(back.name);
                return { byType, weld, beads: rows.length, missing: [...missing], manualStop: [...manualStop], returnTravel,
                    total: weld + (returnTravel?.sum || 0) };
            }
            // Same format as the editor's weld time: "1 h 5 min 12 s", "12 min 30 s", "45 s"
            function duration(seconds) {
                if (!Number.isFinite(seconds)) return "n/a";
                const total = Math.round(seconds);
                const hours = Math.floor(total / 3600);
                const minutes = Math.floor(total % 3600 / 60);
                const rest = total % 60;
                if (hours) return `${hours} h ${minutes} min ${rest} s`;
                if (minutes) return `${minutes} min ${rest} s`;
                return `${rest} s`;
            }
            const typeWeldTime = (time, key) => time.byType[key] ? `${time.byType[key].missing ? "≥ " : ""}${duration(time.byType[key].seconds)}` : "–";
            // Footer lines: weld time, return travel, total; then hints (manual stop, missing times)
            function weldTimeLines(time) {
                if (!time.beads) return [];
                const partial = time.missing.length ? "≥ " : "";
                const back = time.returnTravel;
                const backText = !back ? "Return travel: no return travel program"
                    : back.each === null ? "Return travel: n/a" : `Return travel: ${duration(back.sum)} (${back.count} × ${duration(back.each)})`;
                const lines = [[`Weld time of the seam: ${partial}${duration(time.weld)} (${time.beads} beads)`, backText,
                    `Total: ${partial || (back && back.each !== null ? "" : "≥ ")}${duration(time.total)}`].join(" · ")];
                if (time.manualStop.length) lines.push(`Manual stop (mode 2), one turn counted: ${time.manualStop.join(", ")}`);
                if (time.missing.length) lines.push(`No weld time for: ${time.missing.join(", ")}`);
                return lines;
            }
            // Program overview: colour assignment (pass with swatch | schedules) and weld time; no areas, heights or notes
            function legendCompact(result) {
                const time = weldTime(result);
                const rows = PASS_TYPES.map(type => {
                    const capRow = type.key === "cap" ? result.beads : type.key === "wingcap" ? (result.wingBeads || []) : null;
                    const beads = capRow || result.passes.filter(pass => pass.type === type.key).flatMap(layer => layer.beads);
                    if (!beads.length) return null;
                    const label = type.key === "root" && result.passes.some(layer => layer.type === "root" && layer.orbital) ? "Root (orbital)" : type.label;
                    const names = [...new Set(beads.map(item => String(item.schedule).replace(/\.xml$/i, "")))].join(", ");
                    return `<tr><td><span class="xs-swatch" style="background:${type.color}"></span>${label}</td><td>${escapeHtml(names)}</td><td class="num">${typeWeldTime(time, type.key)}</td></tr>`;
                }).filter(Boolean).join("");
                const foot = weldTimeLines(time).map(line => line.split(" · ")).flat()
                    .map(line => `<tr class="xs-weld-time"><td colspan="3"${line.startsWith("Total:") ? ' style="font-weight:700"' : ""}>${escapeHtml(line)}</td></tr>`).join("");
                return `<table class="xs-legend"><thead><tr><th>Pass</th><th>Schedule</th><th class="num">Weld time</th></tr></thead><tbody>${rows}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ""}</table>`;
            }
            // Area per pass as planned by the schedule(s); a range if several schedules differ
            function perPass(items) {
                const values = [...new Set(items.map(item => round(item.planned ?? item.area)))].map(Number).sort((a, b) => a - b);
                return values.length > 1 ? `${values[0]}–${values[values.length - 1]}` : String(values[0]);
            }
            const escapeHtml = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

            // ---- Panels -------------------------------------------------------------------------
            function renderSchedules(list) {
                const box = $("xsSchedules");
                box.replaceChildren();
                if (!list.length) {
                    const empty = document.createElement("div");
                    empty.className = "xs-empty";
                    empty.textContent = "No schedules loaded – open the Schedule Editor and load schedules.";
                    empty.appendChild(document.createElement("br"));
                    const open = document.createElement("button");
                    open.type = "button";
                    open.className = "btn-secondary";
                    open.textContent = "Open Schedule Editor";
                    open.onclick = () => window.parent.SuiteApps?.open("editor");
                    empty.appendChild(open);
                    box.appendChild(empty);
                    return;
                }
                list.forEach((item, index) => {
                    const row = document.createElement("div");
                    row.className = "xs-row";
                    const swatch = document.createElement("span");
                    swatch.className = "xs-swatch";
                    const typeInfo = item.type === "return" ? RETURN_TYPE : TYPE[item.type];
                    swatch.style.background = typeInfo?.color || "transparent";
                    swatch.style.border = typeInfo ? "none" : "1px solid #6b5d52";
                    const name = document.createElement("span");
                    name.className = "xs-row-name";
                    name.textContent = item.label;
                    name.title = item.name;
                    const area = document.createElement("span");
                    area.className = "xs-row-area";
                    area.textContent = Number.isFinite(item.area) ? `${round(item.area)} mm²` : "–";
                    area.title = Number.isFinite(item.area) ? `wire ${round(item.wireFeedAvg)} / travel ${round(item.travelAvg, 2)} in/min × π·${settings.wireDiameter}²/4` : "No wire feed / travel speed";
                    const select = document.createElement("select");
                    select.className = "xs-input";
                    select.setAttribute("aria-label", `Pass type of ${item.name}`);
                    [{ key: "root", label: "Root (orbital)" }, ...PASS_TYPES.filter(type => type.key !== "root"), RETURN_TYPE, { key: "other", label: "Not used" }].forEach(type =>
                        select.appendChild(new Option(type.label, type.key, false, type.key === item.type)));
                    select.onchange = () => {
                        const types = readJson(TYPES_KEY, {});
                        types[item.name] = select.value;
                        writeJson(TYPES_KEY, types);
                        render();
                    };
                    const move = (text, title, delta) => {
                        const button = document.createElement("button");
                        button.type = "button";
                        button.className = "xs-icon-btn";
                        button.textContent = text;
                        button.title = title;
                        button.disabled = index + delta < 0 || index + delta >= list.length;
                        button.onclick = () => {
                            const names = list.map(entry => entry.name);
                            [names[index], names[index + delta]] = [names[index + delta], names[index]];
                            writeJson(ORDER_KEY, names);
                            render();
                        };
                        return button;
                    };
                    row.append(swatch, name, area, select, move("↑", "Move up (order of the fill passes)", -1), move("↓", "Move down (order of the fill passes)", 1));
                    box.appendChild(row);
                });
            }

            const BEAD_FIELDS = [["xsBeadsHotpass1", "hotpass1"], ["xsBeadsHotpass2", "hotpass2"], ["xsBeadsFill", "fill"], ["xsBeadsCompensation", "compensation"]];
            function renderSettings() {
                const bevels = allBevels();
                const select = $("xsBevel");
                select.replaceChildren(...bevels.map(bevel => new Option(bevel.name, bevel.id, false, bevel.id === currentBevel().id)));
                $("xsDeleteBevelBtn").disabled = !storedBevels().some(bevel => bevel.id === settings.bevel);
                $("xsParametric").hidden = settings.bevel !== "parametric";
                $("xsCapDirection").value = settings.capDirection === "rtl" ? "rtl" : "ltr";
                $("xsWingCap").checked = Boolean(settings.wingCap);
                $("xsWingDirection").value = settings.wingDirection === "rtl" ? "rtl" : "ltr";
                ["xsWingWidth", "xsWingBead", "xsWingOffset", "xsWingDirection"].forEach(id => { $(id).disabled = !settings.wingCap; });
                if (document.activeElement !== $("xsWingWidth")) $("xsWingWidth").value = settings.wingWidth ?? "";
                $("xsWingWidth").placeholder = `auto (${round((lastResult?.capWidth ?? Math.ceil(geometry().widthAt(thickness()) + 10)) + 10)})`;
                $("xsHandRoot").checked = Boolean(settings.handRoot);
                ["xsRootHeight", "xsRootReinf"].forEach(id => { $(id).disabled = !settings.handRoot; });
                const rawBevel = allBevels().find(bevel => bevel.id === settings.bevel) || BUILTIN_BEVELS[0];
                // Fokus schuetzt die Eingabe nur, solange dieselbe Fuge gewaehlt bleibt.
                if (document.activeElement !== $("xsGap") || $("xsGap").dataset.bevel !== rawBevel.id) $("xsGap").value = gapSetting(rawBevel.id) ?? "";
                $("xsGap").dataset.bevel = rawBevel.id;
                $("xsGap").placeholder = `drawing (${round(drawingGap(rawBevel), 2)})`;
                const fields = { xsWingBead: "wingBeadWidth", xsWingOffset: "wingOffset", xsCoverage: "beadCoverage", xsThickness: "thickness", xsWire: "wireDiameter", xsRootHeight: "rootHeight", xsRootReinf: "rootReinforcement",
                    xsCapBead: "capBeadWidth", xsCapOffset: "capOffset", xsAngle1: "angle1", xsHeight1: "height1", xsAngle2: "angle2" };
                Object.entries(fields).forEach(([id, key]) => { if (document.activeElement !== $(id)) $(id).value = settings[key]; });
                if (document.activeElement !== $("xsCapWidth")) $("xsCapWidth").value = settings.capWidth ?? "";
                const shrink = shrinkTarget();
                if (document.activeElement !== $("xsShrink")) $("xsShrink").value = shrink ?? "";
                $("xsShrink").placeholder = `none (${round(geometry(currentBevel(), { shrink: false }).widthAt(thickness()))})`;
                BEAD_FIELDS.forEach(([id, type]) => { if (document.activeElement !== $(id)) $(id).value = beadsPerLayer(type); });
                $("xsCapWidth").placeholder = `auto (${Math.ceil(geometry().widthAt(thickness()) + 10)})`;
            }

            let lastResult = null;
            // „Hide all“: the drawing shows only the bevel (view only, not stored; table, legend and export unchanged)
            let passesHidden = false;
            const bevelView = result => ({ ...result, passes: [], beads: [], wingBeads: [], wingWidth: null });
            function render() {
                const list = schedules();
                renderSettings();
                renderSchedules(list);
                const result = layout(list);
                lastResult = result;
                $("xsDrawing").replaceChildren(drawing(passesHidden ? bevelView(result) : result));
                $("xsHidePassesBtn").textContent = passesHidden ? "Show all" : "Hide all";
                $("xsHidePassesBtn").setAttribute("aria-pressed", String(passesHidden));
                $("xsLegend").innerHTML = legend(result);
                $("xsNotes").replaceChildren(...result.notes.map(note => { const line = document.createElement("div"); line.textContent = note; return line; }));
            }

            // ---- DXF import ---------------------------------------------------------------------
            // LINE, ARC and LWPOLYLINE entities (also with bulges = radii); the groove walls are the non-horizontal edges closest to the centre line on
            // each side (outer plate edges are ignored), chained from the lowest to the highest point.
            function parseDxf(text, name = "DXF") {
                const lines = text.split(/\r?\n/).map(line => line.trim());
                const pairs = [];
                for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([lines[i], lines[i + 1]]);
                const segments = [];
                let inEntities = false;
                let entity = null;
                // Arcs (radii) are split into short straight pieces of at most 3°, so the wall model stays piecewise linear.
                const arcPoints = (cx, cy, r, from, to) => {
                    const steps = Math.max(2, Math.ceil(Math.abs(to - from) / (Math.PI / 60)));
                    return Array.from({ length: steps + 1 }, (_, i) => {
                        const angle = from + (to - from) * i / steps;
                        return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
                    });
                };
                const pushPath = points => { for (let i = 1; i < points.length; i++) segments.push([points[i - 1], points[i]]); };
                // LWPOLYLINE bulge (code 42) = tan(included angle / 4), positive = counter-clockwise
                const bulgePoints = (p1, p2, bulge) => {
                    const theta = 4 * Math.atan(bulge);
                    const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
                    const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
                    const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
                    const d = Math.sqrt(Math.max(0, r * r - (chord / 2) ** 2));
                    // centre to the left of p1->p2 for a positive bulge below 180°
                    const nx = -(p2[1] - p1[1]) / chord;
                    const ny = (p2[0] - p1[0]) / chord;
                    const side = (bulge > 0 ? 1 : -1) * (Math.abs(theta) > Math.PI ? -1 : 1);
                    const cx = mid[0] + side * d * nx;
                    const cy = mid[1] + side * d * ny;
                    const from = Math.atan2(p1[1] - cy, p1[0] - cx);
                    let to = Math.atan2(p2[1] - cy, p2[0] - cx);
                    if (bulge > 0 && to < from) to += 2 * Math.PI;
                    if (bulge < 0 && to > from) to -= 2 * Math.PI;
                    const points = arcPoints(cx, cy, r, from, to);
                    points[0] = p1;
                    points[points.length - 1] = p2;
                    return points;
                };
                const flush = () => {
                    if (!entity) return;
                    if (entity.type === "LINE" && entity.x.length && entity.x2 !== undefined) {
                        segments.push([[entity.x[0], entity.y[0]], [entity.x2, entity.y2]]);
                    } else if (entity.type === "ARC" && entity.x.length && entity.radius > 0) {
                        // counter-clockwise from the start to the end angle (degrees)
                        const from = entity.start * Math.PI / 180;
                        let to = entity.end * Math.PI / 180;
                        if (to <= from) to += 2 * Math.PI;
                        pushPath(arcPoints(entity.x[0], entity.y[0], entity.radius, from, to));
                    } else if (entity.type === "LWPOLYLINE" && entity.x.length > 1) {
                        const points = entity.x.map((x, i) => [x, entity.y[i]]);
                        const count = entity.closed ? points.length : points.length - 1;
                        for (let i = 0; i < count; i++) {
                            const p1 = points[i];
                            const p2 = points[(i + 1) % points.length];
                            const bulge = entity.bulges[i] || 0;
                            if (Math.abs(bulge) > 1e-9) pushPath(bulgePoints(p1, p2, bulge));
                            else segments.push([p1, p2]);
                        }
                    }
                    entity = null;
                };
                for (const [code, value] of pairs) {
                    if (code === "2" && value === "ENTITIES") { inEntities = true; continue; }
                    if (!inEntities) continue;
                    if (code === "0") {
                        flush();
                        if (value === "ENDSEC") break;
                        entity = { type: value, x: [], y: [], closed: false, bulges: [], radius: 0, start: 0, end: 360 };
                        continue;
                    }
                    if (!entity) continue;
                    const number = Number(value);
                    if (code === "10") entity.x.push(number);
                    else if (code === "20") entity.y.push(number);
                    else if (code === "11") entity.x2 = number;
                    else if (code === "21") entity.y2 = number;
                    else if (code === "70") entity.closed = (Number(value) & 1) === 1;
                    else if (code === "40") entity.radius = number;
                    else if (code === "50") entity.start = number;
                    else if (code === "51") entity.end = number;
                    else if (code === "42") entity.bulges[entity.x.length - 1] = number;
                }
                flush();
                if (!segments.length) throw new Error("No LINE, ARC or LWPOLYLINE entities found.");
                const allX = segments.flat().map(point => point[0]);
                const minX = Math.min(...allX);
                const maxX = Math.max(...allX);
                const near = (a, b) => Math.abs(a - b) < 1e-6;
                const inner = segments.filter(([a, b]) => !near(a[1], b[1])
                    && !(near(a[0], minX) && near(b[0], minX)) && !(near(a[0], maxX) && near(b[0], maxX)));
                if (inner.length < 2) throw new Error("No groove walls found (non-horizontal inner edges).");
                const innerX = inner.flat().map(point => point[0]);
                const centre = (Math.min(...innerX) + Math.max(...innerX)) / 2;
                const chain = side => {
                    const points = [];
                    inner.filter(([a, b]) => (side === "left" ? (a[0] + b[0]) / 2 < centre : (a[0] + b[0]) / 2 > centre))
                        .map(([a, b]) => (a[1] <= b[1] ? [a, b] : [b, a]))
                        .sort((s1, s2) => s1[0][1] - s2[0][1])
                        .forEach(([a, b]) => {
                            if (!points.length || !near(points[points.length - 1][1], a[1])) points.push(a);
                            points.push(b);
                        });
                    return points;
                };
                const left = chain("left");
                const right = chain("right");
                if (!left.length || !right.length) throw new Error("The groove needs a wall on both sides.");
                // y = 0 is the inside of the pipe (bottom of the plate). Walls that start above it sit on a land
                // (root face): the joint below is closed (gap 0, the land faces touch on the centre line).
                const minY = Math.min(...segments.flat().map(point => point[1]));
                const shift = points => points.map(([x, y]) => [Number((x - centre).toFixed(6)), Number((y - minY).toFixed(6))]);
                const shiftedLeft = shift(left);
                const shiftedRight = shift(right);
                const land = Number(Math.min(shiftedLeft[0][1], shiftedRight[0][1]).toFixed(6));
                if (land > 1e-6) {
                    shiftedLeft.unshift([0, 0], [0, land]);
                    shiftedRight.unshift([0, 0], [0, land]);
                }
                const thickness = Math.max(shiftedLeft[shiftedLeft.length - 1][1], shiftedRight[shiftedRight.length - 1][1]);
                return { id: `dxf-${Date.now().toString(36)}`, name: String(name).replace(/\.dxf$/i, ""), left: shiftedLeft, right: shiftedRight, thickness, land };
            }

            // ---- Chainset from the layout ---------------------------------------------------------
            // Beads in welding order (hot pass 1 … compensation layer by layer, bead by bead, then the cap beads in
            // the cap direction), each followed by the return travel program, also after the last bead. The hand
            // root is not a schedule and is left out.
            // scope: "full" (hot pass 1 – cap), "fill" (hot pass 1 – fill, the compensation is usually welded by hand),
            // "cap" (cap beads only).
            const SCOPES = ["full", "fill", "cap"];
            function chainsetSequence({ scope = "full" } = {}) {
                const list = schedules();
                const result = layout(list);
                const returnTravel = list.find(item => item.type === "return");
                if (!returnTravel) {
                    // loaded (detected by the editor) but set to another pass type, or not loaded at all
                    const unassigned = list.find(item => item.passType === "return");
                    return unassigned
                        ? { error: `The return travel program ${unassigned.name} is loaded but not assigned as „Return travel“. Set its pass type to „Return travel“ in the list „Schedules and pass types“.` }
                        : { error: "No return travel program loaded. Open the return travel schedule in the Schedule Editor (or assign the pass type „Return travel“ to a loaded schedule), then create the chainset again." };
                }
                const beads = [];
                if (scope !== "cap") {
                    result.passes.filter(pass => (pass.type !== "root" || pass.orbital) && (scope === "full" || pass.type !== "compensation"))
                        .forEach(pass => pass.beads.forEach(bead => beads.push(bead.schedule)));
                }
                if (scope !== "fill") {
                    // cap, then the wing cap, each in its own direction
                    [[result.beads, settings.capDirection], [result.wingBeads || [], settings.wingDirection]].forEach(([row, direction]) => {
                        const names = row.map(bead => bead.schedule);
                        if (direction === "rtl") names.reverse();
                        beads.push(...names);
                    });
                }
                if (!beads.length) return { error: "No beads to chain – load the schedules and assign the pass types first." };
                return { names: beads.flatMap(name => [name, returnTravel.name]), beads: beads.length, returnTravel: returnTravel.name, result };
            }

            // The machine loops back to „loopto“ after the last schedule, „loopcount“ times, so only the end of a
            // chainset can repeat. Finds the repeating block at the end with the largest saving and writes it once.
            function compressTailLoop(names) {
                let best = { length: 0, repeats: 1, saving: 0 };
                for (let length = 1; length <= names.length / 2; length++) {
                    const block = names.slice(names.length - length);
                    let repeats = 1;
                    while ((repeats + 1) * length <= names.length) {
                        const start = names.length - (repeats + 1) * length;
                        if (!block.every((name, i) => names[start + i] === name)) break;
                        repeats++;
                    }
                    const saving = length * (repeats - 1);
                    if (repeats >= 2 && saving > best.saving) best = { length, repeats, saving };
                }
                if (!best.saving) return { entries: [...names], loopto: 0, loopcount: 0 };
                const entries = names.slice(0, names.length - best.length * (best.repeats - 1));
                return { entries, loopto: entries.length - best.length, loopcount: best.repeats - 1 };
            }

            async function createChainset(scope = settings.chainsetScope) {
                if (!SCOPES.includes(scope)) scope = "full";
                const sequence = chainsetSequence({ scope });
                // visible message (the chainset needs a return travel after every bead)
                if (sequence.error) { status(sequence.error); alert(sequence.error); return false; }
                const loop = settings.useLoop ? compressTailLoop(sequence.names) : { entries: sequence.names, loopto: 0, loopcount: 0 };
                const apps = window.parent.SuiteApps;
                if (!apps) { status("The Chainset Editor is not available."); return false; }
                apps.open("chainset");
                let editor = null;
                for (let attempt = 0; attempt < 60 && !editor; attempt++) {
                    try { editor = apps.window("chainset")?.ChainsetEditor || null; } catch (error) { editor = null; }
                    if (!editor) await new Promise(resolve => setTimeout(resolve, 100));
                }
                if (!editor) { status("The Chainset Editor could not be started."); return false; }
                const loopText = loop.loopcount ? `, loop to ${loop.loopto} × ${loop.loopcount}` : "";
                // the note of the chainset stays empty
                const done = editor.setSequence(loop.entries, { loopto: loop.loopto, loopcount: loop.loopcount });
                status(done ? `Chainset with ${sequence.beads} bead(s) and ${sequence.beads} return travel(s) created${loopText ? ` (${loop.entries.length} entries${loopText})` : ""}.` : "Chainset not created.");
                return done;
            }

            // ---- Program overview -----------------------------------------------------------------
            // The Schedule Editor reads the flag (localStorage, shared by all apps) and asks for the drawing and the table.
            const OVERVIEW_KEY = "crossSectionInOverview";
            // dark drawing colours -> light colours for the printed overview
            const PRINT_COLOURS = { "#2b2521": "#ffffff", "#5d5149": "#cfc4b9", "#8a7a6e": "#6b5f55", "#a79a90": "#4a4038", "#e4b363": "#b8860b" };
            function overviewExport() {
                const result = layout();
                const svg = drawing(result);
                svg.removeAttribute("width");
                let markup = new XMLSerializer().serializeToString(svg);
                Object.entries(PRINT_COLOURS).forEach(([dark, light]) => { markup = markup.split(dark).join(light); });
                return {
                    title: `${currentBevel().name} · T = ${round(result.T)} mm`,
                    svg: markup,
                    table: legendCompact(result),
                    weldTime: weldTime(result),
                    notes: [...result.notes]
                };
            }

            // ---- SVG download -------------------------------------------------------------------
            function downloadSvg() {
                if (!lastResult) return;
                const svg = drawing(lastResult);
                svg.setAttribute("width", "1200");
                const body = new XMLSerializer().serializeToString(svg);
                const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${body}`], { type: "image/svg+xml" });
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `weld-cross-section_${currentBevel().name.replace(/[^\w.-]+/g, "_")}_T${round(lastResult.T)}.svg`;
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                status(`SVG saved: ${link.download}`);
            }

            // ---- Wiring -------------------------------------------------------------------------
            const saveSettings = () => writeJson(SETTINGS_KEY, settings);
            const numberField = (id, key, { allowEmpty = false } = {}) => {
                $(id).onchange = () => {
                    const text = $(id).value.trim().replace(",", ".");
                    const value = Number(text);
                    if (allowEmpty && text === "") settings[key] = null;
                    else if (text === "" || !Number.isFinite(value) || value < 0) { status("Please enter a number ≥ 0."); renderSettings(); return; }
                    else settings[key] = value;
                    saveSettings();
                    render();
                };
            };
            numberField("xsThickness", "thickness");
            numberField("xsWire", "wireDiameter");
            numberField("xsRootHeight", "rootHeight");
            numberField("xsRootReinf", "rootReinforcement");
            numberField("xsCapWidth", "capWidth", { allowEmpty: true });
            numberField("xsCapBead", "capBeadWidth");
            numberField("xsCapOffset", "capOffset");
            // root gap per bevel; empty = gap of the drawing
            $("xsHidePassesBtn").onclick = () => { passesHidden = !passesHidden; render(); };
            $("xsGap").onchange = () => {
                const text = $("xsGap").value.trim().replace(",", ".");
                const value = Number(text);
                if (text !== "" && (!Number.isFinite(value) || value < 0)) { status("Please enter a number ≥ 0."); renderSettings(); return; }
                const id = (allBevels().find(bevel => bevel.id === settings.bevel) || BUILTIN_BEVELS[0]).id;
                if (text === "") delete settings.gaps[id]; else settings.gaps[id] = value;
                saveSettings();
                render();
            };
            $("xsHandRoot").onchange = () => { settings.handRoot = $("xsHandRoot").checked; saveSettings(); render(); };
            numberField("xsAngle1", "angle1");
            numberField("xsHeight1", "height1");
            numberField("xsAngle2", "angle2");
            numberField("xsCoverage", "beadCoverage");
            numberField("xsWingWidth", "wingWidth", { allowEmpty: true });
            numberField("xsWingBead", "wingBeadWidth");
            numberField("xsWingOffset", "wingOffset");
            $("xsWingDirection").onchange = () => { settings.wingDirection = $("xsWingDirection").value; saveSettings(); render(); };
            $("xsWingCap").onchange = () => { settings.wingCap = $("xsWingCap").checked; saveSettings(); render(); };
            $("xsCapDirection").onchange = () => { settings.capDirection = $("xsCapDirection").value; saveSettings(); render(); };
            // Shrinkage per bevel: empty = no shrinkage (also for the built-in bevel)
            $("xsShrink").onchange = () => {
                const text = $("xsShrink").value.trim().replace(",", ".");
                const value = Number(text);
                if (text !== "" && (!Number.isFinite(value) || value <= 0)) { status("Please enter a number > 0."); renderSettings(); return; }
                settings.shrink[currentBevel().id] = text === "" ? null : value;
                saveSettings();
                render();
            };
            BEAD_FIELDS.forEach(([id, type]) => {
                $(id).onchange = () => {
                    const value = Math.round(Number($(id).value));
                    if (!Number.isFinite(value) || value < 1) { status("Please enter a whole number ≥ 1."); renderSettings(); return; }
                    settings.beads[type] = value;
                    saveSettings();
                    render();
                };
            });
            $("xsBevel").onchange = () => {
                settings.bevel = $("xsBevel").value;
                const bevel = currentBevel();
                if (bevel.thickness) settings.thickness = bevel.thickness;
                saveSettings();
                render();
            };
            $("xsImportBtn").onclick = () => $("xsDxfInput").click();
            $("xsDxfInput").onchange = async event => {
                const file = event.target.files[0];
                event.target.value = "";
                if (!file) return;
                try {
                    const bevel = parseDxf(await file.text(), file.name);
                    writeJson(BEVELS_KEY, [...storedBevels(), bevel]);
                    settings.bevel = bevel.id;
                    settings.thickness = bevel.thickness;
                    saveSettings();
                    status(`Bevel ${bevel.name} imported (wall thickness ${round(bevel.thickness)} mm).`);
                } catch (error) {
                    status(`DXF not imported: ${error.message}`);
                }
                render();
            };
            $("xsDeleteBevelBtn").onclick = () => {
                const bevel = currentBevel();
                if (!window.confirm(`Delete bevel ${bevel.name}?`)) return;
                writeJson(BEVELS_KEY, storedBevels().filter(item => item.id !== bevel.id));
                settings.bevel = DEFAULTS.bevel;
                saveSettings();
                render();
            };
            $("xsDownloadBtn").onclick = downloadSvg;
            try { $("xsInOverview").checked = localStorage.getItem(OVERVIEW_KEY) === "1"; } catch (error) { /* ignore */ }
            $("xsInOverview").onchange = () => {
                try { localStorage.setItem(OVERVIEW_KEY, $("xsInOverview").checked ? "1" : "0"); } catch (error) { /* ignore */ }
                status($("xsInOverview").checked ? "The weld cross-section is added to the program overview." : "The weld cross-section is not added to the program overview.");
            };
            $("xsChainsetBtn").onclick = () => createChainset();
            $("xsChainsetScope").value = SCOPES.includes(settings.chainsetScope) ? settings.chainsetScope : "full";
            $("xsChainsetScope").onchange = () => { settings.chainsetScope = $("xsChainsetScope").value; saveSettings(); };
            $("xsUseLoop").checked = settings.useLoop !== false;
            $("xsUseLoop").onchange = () => { settings.useLoop = $("xsUseLoop").checked; saveSettings(); };
            window.addEventListener("suite-show", () => render());

            // For tests and debugging
            window.CrossSection = { currentBevel, settings, geometry, layout, parseDxf, schedules, render, PASS_TYPES, wireArea, shrinkTarget, chainsetSequence, createChainset, compressTailLoop, overviewExport, weldTime };
            render();
        })();
