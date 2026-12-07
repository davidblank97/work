// Weld Cross-Section: Fuge (Original-DXF), Lagenaufbau aus den Schedules, Deckenlagen, DXF-Import.
const fs = require("fs");
const { waitForAppFrame } = require("./lib");
const DIR = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
const DXF = "Schedule_editor/data/weld_crosssection/fuge orginal-Sketch.dxf";

module.exports = [
    {
        name: "bevel geometry, pass layout from the schedules, cap beads",
        async run(t) {
            const { page, frame: editor } = await t.openApp("editor");
            t.check("start page card", await page.locator(".app-card[data-app=crosssection]").count() === 1);
            const files = fs.readdirSync(t.file(DIR)).filter(name => name.endsWith(".xml")).map(name => t.file(DIR + name));
            await editor.setInputFiles("#fileInput", files);
            await page.waitForTimeout(500);
            await page.click("#suite-bar [data-route=crosssection]");
            const xs = await waitForAppFrame(page, "crosssection");

            const geo = await xs.evaluate(() => {
                const g = CrossSection.geometry(undefined, { shrink: false });
                return { top: g.widthAt(41), bottom: g.widthAt(0), at10: g.widthAt(10), area: g.areaBetween(0, 41), top50: g.widthAt(50) };
            });
            // Fuge: Spalt 5, bei 10 mm 2 × 8.2735, oben 8.8146 + 8.8146 (DXF), Flaeche als Trapeze
            const expectedArea = (5 + 2 * 8.273502692) / 2 * 10 + (2 * 8.273502692 + 8.814609295 + 8.814609705) / 2 * 31;
            t.check("groove widths", Math.abs(geo.bottom - 5) < 1e-9 && Math.abs(geo.at10 - 16.547005384) < 1e-6 && Math.abs(geo.top - 17.629219) < 1e-6, JSON.stringify(geo));
            t.check("groove area", Math.abs(geo.area - expectedArea) < 1e-6, `${geo.area} vs ${expectedArea}`);
            t.check("upper flank extended above the DXF (wall thickness 50)", geo.top50 > geo.top && geo.top50 - geo.top < 0.5, JSON.stringify(geo));

            // Schrumpfung: oben 17.6 -> 12 mm, an der Wurzel nichts, dazwischen linear
            const shrunk = await xs.evaluate(() => {
                const g = CrossSection.geometry();
                const o = CrossSection.geometry(undefined, { shrink: false });
                return { top: g.widthAt(41), root: g.widthAt(0), mid: g.widthAt(20.5), midOriginal: o.widthAt(20.5), area: g.areaBetween(0, 41), target: CrossSection.shrinkTarget() };
            });
            t.check("shrinkage: default 12 mm for the original bevel", shrunk.target === 12 && Math.abs(shrunk.top - 12) < 1e-9 && Math.abs(shrunk.root - 5) < 1e-9, JSON.stringify(shrunk));
            t.check("shrinkage linear with the height", Math.abs(shrunk.midOriginal - shrunk.mid - (geo.top - 12) / 2) < 1e-9, JSON.stringify(shrunk));
            t.check("shrinkage reduces the groove area", shrunk.area < geo.area - 50, JSON.stringify(shrunk));

            // Flaeche je Lage aus dem Schedule: Draht / Vorschub × π·0.8²/4
            const area0404 = await xs.evaluate(() => CrossSection.schedules().find(item => item.name.startsWith("0404")).area);
            const expected0404 = await editor.evaluate(() => {
                const segment = loadedFiles.find(file => file.name.startsWith("0404")).sections.segments[0];
                const read = name => Number(segment.querySelector(name).textContent);
                const phase = segmentPhaseTimes({ syncMode: read("sync_mode"), pulseWidth: read("pulse_width"), indwell: read("indwell"), outdwell: read("outdwell"), excursion: read("excursion") });
                const cycle = phase.primary + phase.background;
                const wire = (read("pri_wire") * phase.primary + read("bkg_wire") * phase.background) / cycle;
                const travel = (read("pri_travel") * phase.primary + read("bkg_travel") * phase.background) / cycle;
                return wire / travel * Math.PI * 0.8 ** 2 / 4;
            });
            t.check("deposited area per pass from wire feed / travel", Math.abs(area0404 - expected0404) < 1e-9, `${area0404} vs ${expected0404}`);

            const result = await xs.evaluate(() => {
                const r = CrossSection.layout();
                const beadCounts = {};
                r.passes.forEach(pass => { (beadCounts[pass.type] = beadCounts[pass.type] || []).push(pass.beads.length); });
                return { types: r.passes.map(pass => pass.type), beadCounts, last: r.passes[r.passes.length - 1].y1, T: r.T, beads: r.beads.length,
                    filled: r.filled, groove: r.grooveArea, notes: r.notes };
            });
            t.check("order hot pass 1 → hot pass 2 → fill → compensation (no hand root by default)", result.types.slice(0, 3).join() === "hotpass1,hotpass2,fill"
                && result.types[result.types.length - 1] === "compensation", result.types.join());
            t.check("2 beads per fill and compensation layer, 1 per hot pass", result.beadCounts.fill.every(count => count === 2)
                && result.beadCounts.compensation.every(count => count === 2) && result.beadCounts.hotpass1.join() === "1" && result.beadCounts.fill.length > 10, JSON.stringify(result.beadCounts));
            t.check("compensation ends at the wall thickness, groove filled", Math.abs(result.last - result.T) < 1e-9 && Math.abs(result.filled - result.groove) < 1e-6, JSON.stringify(result));
            t.check("drawing: one colour class per pass type", await xs.locator("svg .xs-pass.is-root").count() === 0
                && await xs.locator("svg .xs-pass.is-hotpass1").count() === 1 && await xs.locator("svg .xs-pass.is-hotpass2").count() === 1
                && await xs.locator("svg .xs-pass.is-compensation").count() >= 1 && await xs.locator("svg .xs-pass.is-cap").count() === result.beads);

            // Fuellung mit 1 Raupe je Lage: doppelt so viele Lagen; Schrumpfung aus: groessere Fuge, mehr Raupen
            const fillLayers = async () => xs.evaluate(() => CrossSection.layout().passes.filter(pass => pass.type === "fill").length);
            const twoBeads = await fillLayers();
            await xs.fill("#xsBeadsFill", "1");
            await xs.dispatchEvent("#xsBeadsFill", "change");
            const oneBead = await fillLayers();
            t.check("beads per layer setting", oneBead >= 2 * twoBeads - 2 && oneBead <= 2 * twoBeads + 2, `${twoBeads} -> ${oneBead}`);
            // 3 Raupen je Lage (Skizze): Raupe 1 an der linken Wand, Raupe 2 an der rechten, Raupe 3 als Linse in der Mitte
            await xs.fill("#xsBeadsFill", "3");
            await xs.dispatchEvent("#xsBeadsFill", "change");
            const three = await xs.evaluate(() => {
                const shapes = [...document.querySelectorAll("svg .xs-pass.is-fill")];
                const box = shape => { const b = shape.getBBox(); return { left: b.x, right: b.x + b.width, mid: b.x + b.width / 2 }; };
                const byBead = k => shapes.filter(shape => shape.querySelector("title").textContent.includes(`bead ${k}/3`)).map(box);
                const layers = CrossSection.layout().passes.filter(pass => pass.type === "fill");
                const geo = CrossSection.geometry();
                const centre = layers.map(pass => (geo.left(pass.y1) + geo.right(pass.y1)) / 2);
                return { count: shapes.length, layers: layers.length, b1: byBead(1), b2: byBead(2), b3: byBead(3), centre };
            });
            t.check("3 beads: left wall, right wall, middle", three.count === three.layers * 3
                && three.b1.every((b, i) => b.mid < three.centre[i]) && three.b2.every((b, i) => b.mid > three.centre[i])
                && three.b3.every((b, i) => Math.abs(b.mid - three.centre[i]) < 0.5 && b.left > three.b1[i].left && b.right < three.b2[i].right),
                JSON.stringify({ count: three.count, layers: three.layers, b1: three.b1[0], b2: three.b2[0], b3: three.b3[0], c: three.centre[0] }));
            await xs.fill("#xsBeadsFill", "1");
            await xs.dispatchEvent("#xsBeadsFill", "change");
            const beadsShrunk = await xs.evaluate(() => CrossSection.layout().passes.filter(pass => pass.type === "fill").length);
            await xs.fill("#xsShrink", "");
            await xs.dispatchEvent("#xsShrink", "change");
            const beadsOriginal = await xs.evaluate(() => CrossSection.layout().passes.filter(pass => pass.type === "fill").length);
            t.check("without shrinkage more fill passes", beadsOriginal > beadsShrunk && await xs.evaluate(() => CrossSection.shrinkTarget()) === null, `${beadsShrunk} -> ${beadsOriginal}`);
            t.check("dashed original outline only with shrinkage", await xs.locator("svg polyline[stroke-dasharray]").count() === 0);

            // Decklage: Breite 40, Raupe 10, Versatz 5 -> 7 Raupen
            await xs.fill("#xsCapWidth", "40");
            await xs.dispatchEvent("#xsCapWidth", "change");
            t.check("cap 40 mm, bead 10, offset 5 -> 7 beads", await xs.evaluate(() => CrossSection.layout().beads.length) === 7);
            // Decklage von links: die erste gezeichnete Raupe ist die linke (Tooltip 1/7 ganz links)
            const firstCap = async () => xs.evaluate(() => {
                const shapes = [...document.querySelectorAll("svg .xs-pass.is-cap")];
                const box = shapes[0].getBBox();
                const all = shapes.map(shape => shape.getBBox().x);
                return box.x === Math.min(...all) ? "left" : box.x === Math.max(...all) ? "right" : "middle";
            });
            t.check("cap laid from the left", await firstCap() === "left");
            await xs.selectOption("#xsCapDirection", "rtl");
            t.check("cap laid from the right", await firstCap() === "right");

            // Wandstaerke aendern
            await xs.fill("#xsThickness", "30");
            await xs.dispatchEvent("#xsThickness", "change");
            t.check("wall thickness 30: layout ends at 30", await xs.evaluate(() => { const r = CrossSection.layout(); return r.passes[r.passes.length - 1].y1; }) === 30);

            // Lagentyp aendern: 0406 nicht verwenden
            const fillsBefore = await xs.evaluate(() => CrossSection.schedules().filter(item => item.type === "fill").length);
            await xs.selectOption("select[aria-label='Pass type of 0406-Fill-MID.xml']", "other");
            t.check("pass type changed", await xs.evaluate(() => CrossSection.schedules().filter(item => item.type === "fill").length) === fillsBefore - 1);

            // Schedules bleiben unveraendert
            t.check("schedules unchanged", await editor.evaluate(() => loadedFiles.every(file => !isFileDirty(file))));
        }
    },
    {
        name: "DXF import gives the built-in bevel",
        async run(t) {
            if (!fs.existsSync(t.file(DXF))) { t.check("DXF missing (skipped)", true); return; }
            const { frame } = await t.openApp("crosssection");
            const bevel = await frame.evaluate(text => CrossSection.parseDxf(text, "fuge.dxf"), fs.readFileSync(t.file(DXF), "utf8"));
            const near = (a, b) => a.length === b.length && a.every((point, i) => Math.abs(point[0] - b[i][0]) < 1e-6 && Math.abs(point[1] - b[i][1]) < 1e-6);
            t.check("left wall", near(bevel.left, [[-2.5, 0], [-8.273502692, 10], [-8.814609295, 41]]), JSON.stringify(bevel.left));
            t.check("right wall", near(bevel.right, [[2.5, 0], [8.273502692, 10], [8.814609705, 41]]), JSON.stringify(bevel.right));
            t.check("wall thickness from the DXF", bevel.thickness === 41);
            await frame.setInputFiles("#xsDxfInput", t.file(DXF));
            await frame.waitForFunction(() => document.getElementById("xsBevel").value.startsWith("dxf-"));
            t.check("imported bevel selected and stored", (await frame.textContent("#xsStatus")).includes("imported")
                && await frame.evaluate(() => JSON.parse(localStorage.getItem("crossSectionBevels")).length) === 1);
        }
    },
    {
        name: "weld time of the whole seam with return travel",
        async run(t) {
            const ret = "Schedule_editor/data/cainset/0009-Ruecklauf_Rev1.xml";
            const hasReturn = fs.existsSync(t.file(ret));
            const { page, frame: editor } = await t.openApp("editor");
            const files = fs.readdirSync(t.file(DIR)).filter(name => name.endsWith(".xml")).map(name => t.file(DIR + name));
            await editor.setInputFiles("#fileInput", hasReturn ? [...files, t.file(ret)] : files);
            await page.waitForTimeout(500);
            await page.click("#suite-bar [data-route=crosssection]");
            const xs = await waitForAppFrame(page, "crosssection");
            if (!hasReturn) await xs.selectOption("select[aria-label='Pass type of 0409-Cap-LOW _W.xml']", "return");
            const result = await xs.evaluate(() => {
                const list = CrossSection.schedules();
                const time = CrossSection.weldTime(CrossSection.layout(list), list);
                const sequence = CrossSection.chainsetSequence({ scope: "full" });
                const beadNames = sequence.names.filter((name, index) => index % 2 === 0);
                const expected = beadNames.reduce((sum, name) => sum + list.find(item => item.name === name).weldTimeSeconds, 0);
                return { time, expected, beads: sequence.beads };
            });
            const { time, expected, beads } = result;
            t.check("weld time = sum of the bead schedules", Math.abs(time.weld - expected) < 1e-6 && time.beads === beads, JSON.stringify(result));
            t.check("one return travel per bead", time.returnTravel && time.returnTravel.count === beads
                && Math.abs(time.returnTravel.sum - time.returnTravel.each * beads) < 1e-6, JSON.stringify(time.returnTravel));
            t.check("total = weld + return travel", Math.abs(time.total - time.weld - time.returnTravel.sum) < 1e-6);
            const legend = await xs.textContent("#xsLegend");
            t.check("legend column and footer", legend.includes("Weld time") && legend.includes("Weld time of the seam") && legend.includes("Total:"), legend);
        }
    },
    {
        name: "create a chainset from the layout with a return travel after every bead",
        async run(t) {
            const ret = "Schedule_editor/data/cainset/0009-Ruecklauf_Rev1.xml";
            const hasReturn = fs.existsSync(t.file(ret));
            const { page, frame: editor } = await t.openApp("editor");
            const files = fs.readdirSync(t.file(DIR)).filter(name => name.endsWith(".xml")).map(name => t.file(DIR + name));
            await editor.setInputFiles("#fileInput", hasReturn ? [...files, t.file(ret)] : files);
            await page.waitForTimeout(500);
            await page.click("#suite-bar [data-route=crosssection]");
            const xs = await waitForAppFrame(page, "crosssection");
            const returnName = hasReturn ? "0009-Ruecklauf_Rev1.xml" : "0409-Cap-LOW _W.xml";
            if (hasReturn) {
                t.check("return program detected (reverse_travel)", await xs.evaluate(() => CrossSection.schedules().find(item => item.name.startsWith("0009")).type) === "return");
            } else {
                await xs.selectOption(`select[aria-label='Pass type of ${returnName}']`, "return");
            }
            // ohne Rueckfahrt: Fehlermeldung
            await xs.selectOption(`select[aria-label='Pass type of ${returnName}']`, "other");
            const noReturn = (await xs.evaluate(() => CrossSection.chainsetSequence())).error;
            t.check("return travel loaded but not assigned: error", hasReturn ? noReturn.includes("is loaded but not assigned") : noReturn.includes("No return travel program loaded"), noReturn);
            // Meldung als Dialog, kein Chainset
            const dialogText = new Promise(resolve => page.once("dialog", dialog => { resolve(dialog.message()); dialog.accept(); }));
            await xs.click("#xsChainsetBtn");
            const shown = await dialogText;
            t.check("message box without return travel", shown === noReturn, shown);
            await xs.selectOption(`select[aria-label='Pass type of ${returnName}']`, "return");

            const expected = await xs.evaluate(() => {
                const r = CrossSection.layout();
                return { beads: r.passes.filter(pass => pass.type !== "root").flatMap(pass => pass.beads.map(bead => bead.schedule)).concat(r.beads.map(bead => bead.schedule)), cap: r.beads.length,
                    fill: r.passes.filter(pass => pass.type !== "root" && pass.type !== "compensation").reduce((sum, pass) => sum + pass.beads.length, 0) };
            });
            // ohne Schleife: alles ausgeschrieben
            await xs.uncheck("#xsUseLoop");
            await xs.selectOption("#xsChainsetScope", "full");
            await xs.click("#xsChainsetBtn");
            const cs = await waitForAppFrame(page, "chainset");
            await cs.waitForFunction(() => ChainsetEditor.state.entries.length > 0);
            const entries = await cs.evaluate(() => ChainsetEditor.state.entries.map(entry => entry.fileName));
            t.check("bead / return alternating, also after the last bead", entries.length === 2 * expected.beads.length
                && entries.every((name, i) => (i % 2 ? name === returnName : name === expected.beads[i / 2])), JSON.stringify(entries.slice(0, 8)));
            t.check("first bead hot pass 1, no hand root", entries[0].startsWith("0402") && !entries.includes("manual"));
            t.check("return tiles blue", hasReturn ? await cs.locator(".cs-tile.is-reverse").count() === expected.beads.length : true);
            t.check("note stays empty", (await cs.evaluate(() => ChainsetEditor.state.note)) === "");

            // nur Decklage (ersetzt nach Rueckfrage), ohne Schleife
            page.on("dialog", dialog => dialog.accept());
            const create = async (scope, loop) => {
                await page.click("#suite-bar [data-route=crosssection]");
                await xs.selectOption("#xsChainsetScope", scope);
                if (loop) await xs.check("#xsUseLoop"); else await xs.uncheck("#xsUseLoop");
                // Marker in der Notiz: das neue Chainset setzt sie wieder leer
                await cs.evaluate(() => { ChainsetEditor.state.note = "__before__"; });
                await xs.click("#xsChainsetBtn");
                await cs.waitForFunction(() => ChainsetEditor.state.note === "");
                return cs.evaluate(() => ({ entries: ChainsetEditor.state.entries.map(entry => entry.fileName), loopto: ChainsetEditor.state.loopto, loopcount: ChainsetEditor.state.loopcount }));
            };
            let chain = await create("cap", false);
            t.check("cap chainset: cap beads with return travels", chain.entries.length === 2 * expected.cap
                && chain.entries.every((name, i) => (i % 2 ? name === returnName : name.startsWith("0408"))), JSON.stringify(chain));

            // Decklage mit Schleife: [Cap, R] einmal, loop to 0, × (Raupen - 1)
            chain = await create("cap", true);
            t.check("cap chainset as loop", chain.entries.length === 2 && chain.loopto === 0 && chain.loopcount === expected.cap - 1, JSON.stringify(chain));
            t.check("loop arc drawn", await cs.locator(".cs-loop").count() === 1);

            // bis Fuellung: keine Ausgleichs- und Decklagenraupen
            chain = await create("fill", false);
            t.check("up to fill: no compensation, no cap", chain.entries.length === 2 * expected.fill
                && !chain.entries.some(name => name.startsWith("0407") || name.startsWith("0408")) && chain.entries[chain.entries.length - 1] === returnName, JSON.stringify(chain.entries.slice(-6)));

            // komplett mit Schleife: das Ende (Decklage) als Schleife
            chain = await create("full", true);
            t.check("full chainset: end as loop", chain.loopcount >= expected.cap - 1 && chain.entries.length < 2 * expected.beads.length
                && chain.entries.length - chain.loopto >= 2, JSON.stringify({ length: chain.entries.length, loopto: chain.loopto, loopcount: chain.loopcount }));

            // reine Funktion
            const unit = await xs.evaluate(() => [
                CrossSection.compressTailLoop(["A", "R", "A", "R", "A", "R"]),
                CrossSection.compressTailLoop(["H", "R", "F", "R", "C", "R", "C", "R"]),
                CrossSection.compressTailLoop(["H", "R", "F", "R"])
            ]);
            t.check("compressTailLoop", JSON.stringify(unit) === JSON.stringify([
                { entries: ["A", "R"], loopto: 0, loopcount: 2 },
                { entries: ["H", "R", "F", "R", "C", "R"], loopto: 4, loopcount: 1 },
                { entries: ["H", "R", "F", "R"], loopto: 0, loopcount: 0 }
            ]), JSON.stringify(unit));
        }
    },
    {
        name: "cross-section in the program overview when the checkbox is set",
        async run(t) {
            const { page, frame: editor, context } = await t.openApp("editor");
            const files = fs.readdirSync(t.file(DIR)).filter(name => name.endsWith(".xml")).map(name => t.file(DIR + name));
            await editor.setInputFiles("#fileInput", files);
            await page.waitForTimeout(400);
            const openOverview = async () => {
                await editor.click("#programOverviewBtn");
                const [overview] = await Promise.all([context.waitForEvent("page"), editor.click("#overviewConfirmBtn")]);
                await overview.waitForFunction(() => document.querySelector("h2"), null, { timeout: 15000 });
                return overview;
            };
            // ohne Haekchen: kein Abschnitt
            let overview = await openOverview();
            t.check("unchecked: no cross-section in the overview", await overview.locator("h2", { hasText: "Weld cross-section" }).count() === 0);
            await overview.close();
            // Haekchen im Nahtquerschnitt setzen, dann Nahtquerschnitt wieder verlassen
            await page.click("#suite-bar [data-route=crosssection]");
            const xs = await waitForAppFrame(page, "crosssection");
            await xs.check("#xsInOverview");
            t.check("flag stored", await xs.evaluate(() => localStorage.getItem("crossSectionInOverview")) === "1");
            await page.click("#suite-bar [data-route=editor]");
            overview = await openOverview();
            const section = overview.locator("section.cross-section");
            t.check("checked: section with drawing and table", await section.count() === 1
                && await section.locator(".xs-svg svg .xs-pass").count() > 10 && await section.locator("table tbody tr").count() >= 5);
            t.check("print colours (no dark plate fill)", !(await section.innerHTML()).includes("#2b2521"));
            const sectionText = await section.textContent();
            t.check("weld time in the overview", sectionText.includes("Weld time") && sectionText.includes("Weld time of the seam") && sectionText.includes("Total:"), sectionText);
            const headings = await overview.$$eval("h2", items => items.map(item => item.textContent));
            t.check("after the heat input", headings.indexOf("Weld cross-section") === headings.indexOf("Heat input") + 1, headings.join(" | "));
            await overview.close();
        }
    },
    {
        name: "overview starts the cross-section app in the background",
        async run(t) {
            const { page, frame: editor, context } = await t.openApp("editor", {
                beforeLoad: page => page.addInitScript(() => localStorage.setItem("crossSectionInOverview", "1"))
            });
            await editor.setInputFiles("#fileInput", [t.file(DIR + "0402-Hotpass1.xml"), t.file(DIR + "0404-Fill-OUT.xml")]);
            await page.waitForTimeout(400);
            await editor.click("#programOverviewBtn");
            const [overview] = await Promise.all([context.waitForEvent("page"), editor.click("#overviewConfirmBtn")]);
            await overview.waitForFunction(() => document.querySelector("h2"), null, { timeout: 15000 });
            t.check("cross-section added without opening the app", await overview.locator("section.cross-section .xs-svg svg").count() === 1);
            t.check("editor stays visible", await page.evaluate(() => location.hash) === "#editor"
                && await page.evaluate(() => [...document.querySelectorAll("#app-host iframe")].filter(frame => !frame.hidden).length) === 1);
        }
    },
    {
        name: "orbital root from a schedule and wing cap",
        async run(t) {
            const { page, frame: editor } = await t.openApp("editor");
            const files = fs.readdirSync(t.file(DIR)).filter(name => name.endsWith(".xml")).map(name => t.file(DIR + name));
            await editor.setInputFiles("#fileInput", files);
            await page.waitForTimeout(400);
            await page.click("#suite-bar [data-route=crosssection]");
            const xs = await waitForAppFrame(page, "crosssection");
            // Handwurzel: standardmaessig aus, mit Haekchen feste 4 mm
            t.check("no hand root by default", await xs.evaluate(() => CrossSection.layout().passes[0].type === "hotpass1"));
            await xs.check("#xsHandRoot");
            t.check("hand root when switched on", await xs.evaluate(() => { const r = CrossSection.layout().passes[0]; return r.type === "root" && !r.orbital && r.y1 === 4; }));
            // 0402 as orbital root -> area from the schedule, first bead of the chainset
            await xs.selectOption("select[aria-label='Pass type of 0402-Hotpass1.xml']", "root");
            const root = await xs.evaluate(() => {
                const r = CrossSection.layout().passes[0];
                const area = CrossSection.schedules().find(item => item.name.startsWith("0402")).area;
                return { orbital: r.orbital, schedule: r.beads[0].schedule, area: r.area, planned: area };
            });
            t.check("orbital root from the schedule", root.orbital && root.schedule.startsWith("0402") && Math.abs(root.area - root.planned) < 1e-6, JSON.stringify(root));
            t.check("legend says orbital", (await xs.textContent("#xsLegend")).includes("Root (orbital)"));
            await xs.selectOption("#xsBevel", "builtin-orbital");
            t.check("root pushed through the land", await xs.locator("svg .xs-penetration").count() === 1);
            t.check("groove line under the root dashed", await xs.locator("svg .xs-root-outline[stroke-dasharray]").count() === 2);
            // Hide all: nur die Fuge, Tabelle bleibt
            await xs.click("#xsHidePassesBtn");
            t.check("hide all: only the bevel", await xs.locator("#xsDrawing svg .xs-pass").count() === 0 && await xs.locator("#xsDrawing svg polygon").count() >= 2
                && await xs.textContent("#xsHidePassesBtn") === "Show all" && (await xs.textContent("#xsLegend")).includes("Root (orbital)"));
            await xs.click("#xsHidePassesBtn");
            t.check("show all again", await xs.locator("#xsDrawing svg .xs-pass").count() > 0 && await xs.textContent("#xsHidePassesBtn") === "Hide all");
            await xs.selectOption("#xsBevel", "builtin-original");
            t.check("no penetration shape without land", await xs.locator("svg .xs-penetration").count() === 0);
            // Wing cap: cap 25 mm (4 beads), +5 mm per side = 35 mm -> 6 beads
            await xs.fill("#xsCapWidth", "25");
            await xs.dispatchEvent("#xsCapWidth", "change");
            await xs.check("#xsWingCap");
            const wing = await xs.evaluate(() => { const r = CrossSection.layout(); return { cap: r.beads.length, wing: r.wingBeads.length, width: r.wingWidth, schedule: r.wingBeads[0]?.schedule }; });
            t.check("wing cap: 2 × 5 mm wider, 6 beads, cap schedule", wing.cap === 4 && wing.wing === 6 && wing.width === 35 && wing.schedule.startsWith("0408"), JSON.stringify(wing));
            t.check("wing cap drawn", await xs.locator("svg .xs-pass.is-wingcap").count() === 6);
            // eigene Einstellungen: Breite 45, Raupe 12, Versatz 6 -> 7 Raupen, von rechts
            for (const [id, value] of [["#xsWingWidth", "45"], ["#xsWingBead", "12"], ["#xsWingOffset", "6"]]) {
                await xs.fill(id, value);
                await xs.dispatchEvent(id, "change");
            }
            await xs.selectOption("#xsWingDirection", "rtl");
            const own = await xs.evaluate(() => { const r = CrossSection.layout(); return { n: r.wingBeads.length, width: r.wingWidth, bead: r.wingBeads[0].width, cap: r.beads.length }; });
            t.check("wing cap with its own width, bead width and offset", own.n === 7 && own.width === 48 && own.bead === 12 && own.cap === 4, JSON.stringify(own));
            const firstWing = await xs.evaluate(() => {
                const shapes = [...document.querySelectorAll("svg .xs-pass.is-wingcap")];
                const xs = shapes.map(shape => shape.getBBox().x);
                return shapes[0].getBBox().x === Math.max(...xs);
            });
            t.check("wing cap laid from the right", firstWing);
            await xs.fill("#xsWingWidth", "");
            await xs.dispatchEvent("#xsWingWidth", "change");
            await xs.fill("#xsWingBead", "10");
            await xs.dispatchEvent("#xsWingBead", "change");
            await xs.fill("#xsWingOffset", "5");
            await xs.dispatchEvent("#xsWingOffset", "change");
            // Chainset (nur Decklage, ohne Schleife): erst Decklage, dann Wing Cap; Rueckfahrt: 0409 als Rueckfahrt markieren
            await xs.selectOption("select[aria-label='Pass type of 0409-Cap-LOW _W.xml']", "return");
            const seq = await xs.evaluate(() => CrossSection.chainsetSequence({ scope: "cap" }));
            t.check("cap chainset: cap beads then wing cap beads", seq.beads === 10);
            const full = await xs.evaluate(() => CrossSection.chainsetSequence({ scope: "full" }).names[0]);
            t.check("full chainset starts with the orbital root", full.startsWith("0402"), full);
        }
    },
    {
        name: "DXF import with radius (ARC and polyline bulge)",
        async run(t) {
            const { frame } = await t.openApp("crosssection");
            // U-Fuge: Halbkreis R 3 um (0|3) unten, dann Flanken bis y = 20 (x = ±5), Bleche bis ±30
            const entities = list => ["0", "SECTION", "2", "ENTITIES", ...list.flat(), "0", "ENDSEC", "0", "EOF"].join("\n");
            const line = (x1, y1, x2, y2) => ["0", "LINE", "8", "0", "10", x1, "20", y1, "11", x2, "21", y2];
            const plates = [line(3, 3, 5, 20), line(5, 20, 30, 20), line(30, 20, 30, 0), line(-3, 3, -5, 20), line(-5, 20, -30, 20), line(-30, 20, -30, 0)];
            const arcDxf = entities([["0", "ARC", "8", "0", "10", 0, "20", 3, "40", 3, "50", 180, "51", 360], ...plates]);
            // gleiche Form als LWPOLYLINE: (-3|3) -> (3|3) mit Bulge 1 (Halbkreis, Mitte unten -> im Uhrzeigersinn: Bulge -1? unten herum)
            const polyDxf = entities([["0", "LWPOLYLINE", "8", "0", "90", 2, "70", 0, "10", -3, "20", 3, "42", 1, "10", 3, "20", 3], ...plates]);
            const check = async (text, label) => {
                const result = await frame.evaluate(text => {
                    const bevel = CrossSection.parseDxf(text, "U.dxf");
                    const left = bevel.left; const right = bevel.right;
                    const wall = (points, y) => {
                        for (let i = 1; i < points.length; i++) {
                            const [x0, y0] = points[i - 1]; const [x1, y1] = points[i];
                            if (y >= y0 && y <= y1) return x0 + (x1 - x0) * (y - y0) / (y1 - y0);
                        }
                        return NaN;
                    };
                    return { width15: wall(right, 1.5) - wall(left, 1.5), width3: wall(right, 3) - wall(left, 3), top: wall(right, 20) - wall(left, 20),
                        bottom: [left[0], right[0]], thickness: bevel.thickness, points: right.length };
                }, text);
                // exakt: bei y = 1.5 halbe Breite sqrt(9 - 1.5²) = 2.598
                t.check(`${label}: radius follows the arc`, Math.abs(result.width15 - 2 * Math.sqrt(9 - 2.25)) < 0.05 && Math.abs(result.width3 - 6) < 1e-6 && Math.abs(result.top - 10) < 1e-6, JSON.stringify(result));
                t.check(`${label}: bottom at y = 0, several arc points`, Math.abs(result.bottom[0][1]) < 1e-6 && result.points > 10 && result.thickness === 20, JSON.stringify(result));
            };
            await check(arcDxf, "ARC");
            await check(polyDxf, "bulge");
        }
    },
    {
        name: "built-in bevels, root gap per bevel, bevel only without schedules",
        async run(t) {
            const { frame } = await t.openApp("crosssection");
            const names = await frame.$$eval("#xsBevel option", options => options.map(option => option.textContent));
            t.check("five built-in bevels", ["N1° (Hand)", "J10° (Hand)", "J6° (Hand)", "J6° Orbital WHP", "Original Orbital"].every(name => names.includes(name)), names.join(" | "));
            // ohne Schedules: nur die Fuge
            const empty = await frame.evaluate(() => { const r = CrossSection.layout(); return { passes: r.passes.length, beads: r.beads.length, notes: r.notes.length }; });
            t.check("no schedules: bevel only, no notes", empty.passes === 0 && empty.beads === 0 && empty.notes === 0, JSON.stringify(empty));
            t.check("no passes drawn", await frame.locator("svg .xs-pass").count() === 0 && await frame.locator("svg polygon").count() >= 2);
            // Spalt je Fuge
            await frame.selectOption("#xsBevel", "builtin-j10-hand");
            t.check("thickness from the bevel", await frame.inputValue("#xsThickness") === "41");
            const gapOf = () => frame.evaluate(() => CrossSection.geometry().widthAt(0));
            t.check("gap of the drawing 5 mm", Math.abs(await gapOf() - 5) < 1e-6);
            const topBefore = await frame.evaluate(() => CrossSection.geometry(undefined, { shrink: false }).widthAt(20));
            await frame.fill("#xsGap", "3");
            await frame.dispatchEvent("#xsGap", "change");
            t.check("gap 3 mm applied", Math.abs(await gapOf() - 3) < 1e-6);
            const topAfter = await frame.evaluate(() => CrossSection.geometry(undefined, { shrink: false }).widthAt(20));
            t.check("walls shifted (whole groove 2 mm narrower)", Math.abs(topBefore - topAfter - 2) < 1e-6, `${topBefore} ${topAfter}`);
            t.check("gap stored per bevel", await frame.evaluate(() => JSON.parse(localStorage.getItem("crossSectionSettings")).gaps["builtin-j10-hand"]) === 3);
            await frame.selectOption("#xsBevel", "builtin-j6-orbital-whp");
            { const g = await gapOf(), v = await frame.inputValue("#xsGap"); t.check("other bevel keeps its own gap (orbital: closed, gap 0)", Math.abs(g) < 1e-6 && v === "", `${g} "${v}"`); }
            // Orbital-Fuge: Steg 1,5 mm, U-Boden 3,69 mm breit, Wanddicke 41 mm
            const land = await frame.evaluate(() => { const g = CrossSection.geometry(undefined, { shrink: false }); return { land: g.land, bottom: g.widthAbove(1.5), below: g.widthAt(1), T: g.T }; });
            t.check("orbital bevel: land 1.5 mm, closed below, groove bottom 3.69 mm", land.land === 1.5 && land.below === 0 && Math.abs(land.bottom - 3.69) < 0.01, JSON.stringify(land));
            t.check("orbital bevel: wall thickness 41 incl. land", await frame.inputValue("#xsThickness") === "41");
            t.check("label names the land", (await frame.textContent("svg")).includes("land 1.5 mm"));
            await frame.selectOption("#xsBevel", "builtin-j10-hand");
            await frame.fill("#xsGap", "");
            await frame.dispatchEvent("#xsGap", "change");
            t.check("empty = gap of the drawing again", Math.abs(await gapOf() - 5) < 1e-6);
        }
    }
];
