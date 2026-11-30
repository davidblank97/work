// Heat Input: Pendelperiode = In-Dwell + 2 × Excursion + Out-Dwell (EXCURSIONS_PER_CYCLE in 01-state-history.js).
// Abgleich mit dem Maschinen-Log zu 0404 (data/wdr/DL_2026-11-10_…): Segment-Heat-Input der Maschine 1.1848 kJ/mm.
const REF = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0404-Fill-OUT.xml";

module.exports = [
    {
        name: "heat input uses two excursions per oscillation period and matches the machine log",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            const result = await frame.evaluate(() => {
                const file = loadedFiles[0];
                const segment = file.sections.segments[0];
                const read = name => Number(segment.querySelector(name).textContent);
                const v = {
                    Ip: read("pri_amp"), Ib: read("bkg_amp"), Up: read("pri_ahc"), Ub: read("bkg_ahc"),
                    vp: read("pri_travel"), vb: read("bkg_travel"), ti: read("indwell"), to: read("outdwell"), te: read("excursion")
                };
                // Erwartung von Hand: Grundstrom waehrend 2 × Excursion, Pulsstrom waehrend In- und Out-Dwell
                const expected = 0.6 * (v.Ub * v.Ib * 2 * v.te + v.Up * v.Ip * (v.ti + v.to))
                    / ((v.vb * 2 * v.te + v.vp * (v.ti + v.to)) * 25.4 / 60 * 1000);
                return { constant: EXCURSIONS_PER_CYCLE, heat: calculateSegmentHeatInput(segment, file.sections.overrides).heatInput, expected };
            });
            t.check("two excursions per period", result.constant === 2);
            t.check("formula with 2 × excursion", Math.abs(result.heat - result.expected) < 1e-9, JSON.stringify(result));
            const machine = 1.1848;
            t.check("within 1 % of the machine heat input (1.1848 kJ/mm)", Math.abs(result.heat / machine - 1) < 0.01, result.heat);
        }
    },
    {
        name: "sync_mode 0 or no oscillation: weighted by pulse_width",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file("Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0402-Hotpass1.xml")]);
            await page.waitForTimeout(300);
            const run = changes => frame.evaluate(changes => {
                const file = loadedFiles[0];
                const segment = file.sections.segments[0];
                const set = (parent, name, value) => { [...parent.children].find(child => child.tagName === name).textContent = String(value); };
                Object.entries(changes.segment || {}).forEach(([name, value]) => set(segment, name, value));
                Object.entries(changes.overrides || {}).forEach(([name, value]) => set(file.sections.overrides, name, value));
                const read = name => Number([...segment.children].find(child => child.tagName === name).textContent);
                const v = { Ip: read("pri_amp"), Ib: read("bkg_amp"), Up: read("pri_ahc"), Ub: read("bkg_ahc"), vp: read("pri_travel"), vb: read("bkg_travel"), pw: read("pulse_width") / 100 };
                const expected = 0.6 * (v.Ub * v.Ib * (1 - v.pw) + v.Up * v.Ip * v.pw) / ((v.vb * (1 - v.pw) + v.vp * v.pw) * 25.4 / 60 * 1000);
                const result = calculateSegmentHeatInput(segment, file.sections.overrides);
                return { expected, heat: result.heatInput, min: result.minHeatInput, max: result.maxHeatInput, weighting: result.weighting, error: result.error || "" };
            }, changes);

            const pulse = await run({ segment: { sync_mode: 0, pulse_width: 60 } });
            t.check("sync_mode 0: weighting by pulse_width", pulse.weighting === "pulse" && Math.abs(pulse.heat - pulse.expected) < 1e-9, JSON.stringify(pulse));
            const wider = await run({ overrides: { dwell_max: 50, excursion_max: 50 } });
            t.check("dwell_max/excursion_max do not change min/max in pulse mode", Math.abs(wider.min - pulse.min) < 1e-12 && Math.abs(wider.max - pulse.max) < 1e-12, JSON.stringify([pulse, wider]));
            const still = await run({ segment: { sync_mode: 3, indwell: 0, outdwell: 0, excursion: 0 } });
            t.check("no oscillation: value instead of an error", !still.error && still.weighting === "pulse" && Math.abs(still.heat - still.expected) < 1e-9, JSON.stringify(still));
            const back = await run({ segment: { indwell: 0.6, outdwell: 0.4, excursion: 0.3 } });
            t.check("sync_mode 3 with oscillation: dwell/excursion weighting again", back.weighting === "oscillation" && !back.error, JSON.stringify(back));

            // Hinweis in der Heat-Input-Tabelle
            await run({ segment: { sync_mode: 0 } });
            await frame.click("#heatInputBtn");
            t.check("table note pulse_width", (await frame.textContent(".heat-weighting-note")).trim() === "pulse_width 60 %");
        }
    },
    {
        name: "weld time without oscillation is calculated from pulse_width",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file("Schedule_editor/data/samples/Test 2 Segmente.xml")]);
            await page.waitForTimeout(300);
            const weldTime = () => frame.evaluate(() => {
                showSection("segments");
                return document.body.textContent.match(/Estimated weld time: ([^\n]*?s)\b/)?.[1] || "";
            });
            t.check("weld time with oscillation", /\d/.test(await weldTime()), await weldTime());
            await frame.evaluate(() => loadedFiles[0].sections.segments.forEach(segment => {
                const set = (name, value) => { [...segment.children].find(child => child.tagName === name).textContent = String(value); };
                set("sync_mode", 0); set("indwell", 0); set("outdwell", 0); set("excursion", 0);
            }));
            const text = await weldTime();
            t.check("weld time without oscillation (pulse_width)", /\d/.test(text) && !/n\/a/.test(text), text);
        }
    }
];
