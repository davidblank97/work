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
                const g = CrossSection.geometry();
                return { top: g.widthAt(41), bottom: g.widthAt(0), at10: g.widthAt(10), area: g.areaBetween(0, 41), top50: g.widthAt(50) };
            });
            // Fuge: Spalt 5, bei 10 mm 2 × 8.2735, oben 8.8146 + 8.8146 (DXF), Flaeche als Trapeze
            const expectedArea = (5 + 2 * 8.273502692) / 2 * 10 + (2 * 8.273502692 + 8.814609295 + 8.814609705) / 2 * 31;
            t.check("groove widths", Math.abs(geo.bottom - 5) < 1e-9 && Math.abs(geo.at10 - 16.547005384) < 1e-6 && Math.abs(geo.top - 17.629219) < 1e-6, JSON.stringify(geo));
            t.check("groove area", Math.abs(geo.area - expectedArea) < 1e-6, `${geo.area} vs ${expectedArea}`);
            t.check("upper flank extended above the DXF (wall thickness 50)", geo.top50 > geo.top && geo.top50 - geo.top < 0.5, JSON.stringify(geo));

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
                return { types: r.passes.map(pass => pass.type), last: r.passes[r.passes.length - 1].y1, T: r.T, beads: r.beads.length,
                    filled: r.filled, groove: r.grooveArea, notes: r.notes };
            });
            t.check("order root → hot pass 1 → hot pass 2 → fill → compensation", result.types.slice(0, 4).join() === "root,hotpass1,hotpass2,fill"
                && result.types[result.types.length - 1] === "compensation" && result.types.filter(type => type === "fill").length > 20, result.types.join());
            t.check("compensation ends at the wall thickness, groove filled", Math.abs(result.last - result.T) < 1e-9 && Math.abs(result.filled - result.groove) < 1e-6, JSON.stringify(result));
            t.check("drawing: one colour class per pass type", await xs.locator("svg .xs-pass.is-root").count() >= 1
                && await xs.locator("svg .xs-pass.is-hotpass1").count() === 1 && await xs.locator("svg .xs-pass.is-hotpass2").count() === 1
                && await xs.locator("svg .xs-pass.is-compensation").count() >= 1 && await xs.locator("svg .xs-pass.is-cap").count() === result.beads);

            // Decklage: Breite 40, Raupe 10, Versatz 5 -> 7 Raupen
            await xs.fill("#xsCapWidth", "40");
            await xs.dispatchEvent("#xsCapWidth", "change");
            t.check("cap 40 mm, bead 10, offset 5 -> 7 beads", await xs.evaluate(() => CrossSection.layout().beads.length) === 7);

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
    }
];
