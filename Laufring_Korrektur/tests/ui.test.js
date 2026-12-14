const { assert, SAMPLE, measure } = require("./lib");

module.exports = [
    {
        name: "measurement check warns when the points do not fit a sine",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            assert.match(await page.textContent("#trCheck"), /^Eccentricity 0\.6 mm/);
            assert.ok(await page.$eval("#trCheck", el => el.classList.contains("is-ok")));
            await page.fill("#trD9", "1.2");
            assert.match(await page.textContent("#trCheck"), /deviate from a sine by 0\.6 mm/);
            assert.ok(await page.$eval("#trCheck", el => el.classList.contains("is-warn")));
        },
    },
    {
        name: "load schedule XML: diameter, travel speed, manual stop",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.selectOption("#trIntervalUnit", "deg");
            await page.setInputFiles("#trScheduleFile", SAMPLE);
            await page.waitForFunction(() => document.getElementById("trScheduleInfo").textContent.startsWith("Schedule"));
            assert.match(await page.textContent("#trScheduleInfo"), /^Schedule 0402-Hotpass1: Ø 764 mm, 75 mm\/min, 360° in 32:00$/);
            assert.strictEqual(await page.inputValue("#trDiameter"), "764");
            assert.ok(await page.$eval("#trDiameter", el => el.disabled));
            assert.match(await page.textContent("#trSummary"), /End: by hand/);
            assert.strictEqual((await page.$$("table.tr-plan tbody tr")).length, 12);
            await page.click("#trManual");
            assert.strictEqual(await page.textContent("#trScheduleInfo"), "");
            assert.ok(!(await page.$eval("#trDiameter", el => el.disabled)));
        },
    },
    {
        name: "settings are kept after reload",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trBead", "3");
            await page.selectOption("#trIntervalUnit", "deg");
            await page.reload();
            assert.strictEqual(await page.inputValue("#trD12"), "2.4");
            assert.strictEqual(await page.textContent("#trBeadInfo"), "Bead 3: start at 40°");
            assert.strictEqual(await page.inputValue("#trIntervalUnit"), "deg");
            assert.ok(await page.isVisible("#trInterval"));
        },
    },
    {
        name: "live mode with a fast clock: calls, log, finish",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "100");
            await page.fill("#trTravelSpeed", "600");
            await page.uncheck("#trSound");
            await page.evaluate(() => { TrackRingLive.timeScale = 20; });
            await page.click("#trStartBtn");
            await page.waitForFunction(() => TrackRingLive.log.length > 0);
            await page.waitForFunction(() => document.getElementById("trLive").textContent.includes("Finished."), null, { timeout: 10000 });
            const log = await page.evaluate(() => TrackRingLive.log);
            assert.strictEqual(log.reduce((sum, entry) => sum + entry.presses, 0), 24);
            assert.ok(!(await page.$eval("#trLogBtn", el => el.disabled)));
        },
    },
    {
        name: "default: correction at 1 step difference, interval field hidden",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "764");
            await page.fill("#trTravelSpeed", "75");
            assert.strictEqual(await page.inputValue("#trIntervalUnit"), "step");
            assert.ok(!(await page.isVisible("#trInterval")));
            assert.strictEqual((await page.$$("table.tr-plan tbody tr")).length, 24);
            assert.match(await page.textContent("#trSummary"), /24 corrections, 24 presses in total/);
        },
    },
    {
        name: "live view counts down to the next correction",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "764");
            await page.fill("#trTravelSpeed", "75");
            await page.uncheck("#trSound");
            await page.click("#trStartBtn");
            await page.waitForFunction(() => TrackRingLive.running);
            const first = await page.evaluate(() => TrackRingLive.snapshot().next.time);
            const count = await page.textContent("#trLive .tr-live-count");
            const [m, s] = count.split(":").map(Number);
            assert.ok(Math.abs(m * 60 + s - first) <= 2, `${count} vs ${first}`);
            assert.match(await page.textContent("#trLive .tr-live-press"), /^1× OSC IN$/);
            assert.ok(await page.$("#trLive .tr-live-bar.in span"));
            assert.match(await page.textContent("#trLive"), /Next correction in/);
            await page.keyboard.press("Escape");
        },
    },
    {
        name: "big green arrow at each correction, invertible",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "100");
            await page.fill("#trTravelSpeed", "600");
            await page.uncheck("#trSound");
            assert.strictEqual(await page.$("#trLive .tr-live-arrow"), null);
            for (const [invert, side] of [[false, "is-left"], [true, "is-right"]]) {
                if (invert) await page.check("#trArrowInvert");
                await page.click("#trStartBtn");
                await page.waitForSelector("#trLive .tr-live-arrow", { timeout: 10000 });
                // first correction is OSC IN: left by default, right when inverted
                assert.match(await page.textContent("#trLive .tr-live-call"), /1× OSC IN/);
                assert.ok(await page.$eval("#trLive .tr-live-arrow", (el, cls) => el.classList.contains(cls), side));
                await page.click("#trStopBtn");
            }
        },
    },
    {
        name: "all positions in degrees, no clock times",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "764");
            await page.fill("#trTravelSpeed", "75");
            const labels = await page.$$eval(".tr-clock-grid label", els => els.map(el => el.textContent.trim()).filter(text => /°$/.test(text)));
            assert.deepStrictEqual(labels, ["0°", "90°", "180°", "270°"]);
            const head = await page.$$eval("table.tr-plan th", els => els.map(el => el.textContent));
            assert.deepStrictEqual(head.slice(0, 3), ["Time", "Travelled", "Position"]);
            const first = await page.$$eval("table.tr-plan tbody tr:first-child td", els => els.map(el => el.textContent));
            assert.strictEqual(first[2], "34°");
            assert.ok(!(await page.textContent("body")).includes("o'clock"));
            assert.strictEqual(await page.$$eval("#trCurve text", els => els.filter(el => /\(\d+\)/.test(el.textContent)).length), 0);
        },
    },
    {
        name: "race-start sound: short low countdown beeps, then a long high beep",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "100");
            await page.fill("#trTravelSpeed", "600");
            await page.fill("#trLead", "2");
            await page.evaluate(() => {
                window.toneLog = [];
                window.freqLog = [];
                const Real = window.AudioContext;
                window.AudioContext = class extends Real {
                    createOscillator() { const o = super.createOscillator(); const start = o.start.bind(o); o.start = at => { window.freqLog.push(o.frequency.value); start(at); }; return o; }
                    createGain() { const g = super.createGain(); const ramp = g.gain.exponentialRampToValueAtTime.bind(g.gain); g.gain.exponentialRampToValueAtTime = (v, t) => { if (v > 0.001) window.toneLog.push(v); return ramp(v, t); }; return g; }
                };
            });
            await page.click("#trStartBtn");
            await page.waitForFunction(() => TrackRingLive.log.length > 0, null, { timeout: 10000 });
            await page.click("#trStopBtn");
            const { peaks, freqs } = await page.evaluate(() => ({ peaks: window.toneLog, freqs: window.freqLog }));
            // 2 – 1 – go: two quieter low beeps, then one loud high beep (the countdown of the next correction may follow)
            assert.deepStrictEqual(freqs.slice(0, 3), [440, 440, 880]);
            assert.ok(peaks[0] < 0.2 && peaks[1] < 0.2 && peaks[2] > 0.3, peaks.join(", "));
        },
    },
    {
        name: "Esc stops the live mode",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "764");
            await page.fill("#trTravelSpeed", "75");
            await page.uncheck("#trSound");
            await page.click("#trStartBtn");
            await page.waitForFunction(() => TrackRingLive.running);
            await page.keyboard.press("Escape");
            await page.waitForFunction(() => document.getElementById("trLive").textContent.includes("Stopped."));
            assert.ok(await page.$eval("#trStopBtn", el => el.disabled));
        },
    },
    {
        name: "German switch translates the computed texts",
        async run(page) {
            await measure(page, 2.4, 1.8, 1.2, 1.8);
            await page.fill("#trDiameter", "764");
            await page.fill("#trTravelSpeed", "75");
            await page.click('[data-lang-btn="de"]');
            assert.match(await page.textContent("#trCheck"), /^Exzentrizität 0\.6 mm/);
            assert.match(await page.textContent("#trSummary"), /OSC vor dem Start auf 2\.4 mm stellen/);
            await page.click('[data-lang-btn="en"]');
            assert.match(await page.textContent("#trCheck"), /^Eccentricity/);
        },
    },
];
