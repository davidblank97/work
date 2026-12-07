const { assert } = require("./lib");

module.exports = [
    {
        name: "sine from four points, eccentricity and closure",
        async run(page) {
            const curve = await page.evaluate(() => {
                const c = TrackRingModel.fitCurve({ d12: 2.4, d3: 1.8, d6: 1.2, d9: 1.8 });
                return { a: c.a, amplitude: c.amplitude, closure: c.closure, max: c.maxAngle, at90: c.at(90), at180: c.at(180) };
            });
            assert.ok(Math.abs(curve.a - 1.8) < 1e-9);
            assert.ok(Math.abs(curve.amplitude - 0.6) < 1e-9);
            assert.ok(Math.abs(curve.closure) < 1e-9);
            assert.ok(Math.abs(curve.max) < 1e-6 || Math.abs(curve.max - 360) < 1e-6);
            assert.ok(Math.abs(curve.at90 - 1.8) < 1e-9);
            assert.ok(Math.abs(curve.at180 - 1.2) < 1e-9);
            assert.strictEqual(await page.evaluate(() => TrackRingModel.fitCurve({ d12: 1, d3: 1, d6: 1 })), null);
        },
    },
    {
        name: "plan: presses for a known example, rest carried on",
        async run(page) {
            const result = await page.evaluate(() => {
                const curve = TrackRingModel.fitCurve({ d12: 2.4, d3: 1.8, d6: 1.2, d9: 1.8 });
                const motion = TrackRingModel.manualMotion({ diameter: 764, travel: 75, turns: 1 });
                return { seconds: motion.seconds, plan: TrackRingModel.plan({ curve, motion, start: 0, interval: 30, step: 0.1 }) };
            });
            assert.ok(Math.abs(result.seconds - Math.PI * 764 / 75 * 60) < 1e-6);
            const steps = result.plan.steps;
            assert.strictEqual(steps.length, 12);
            assert.ok(Math.abs(result.plan.startTarget - 2.4) < 1e-9);
            const sum = button => steps.filter(s => s.button === button).reduce((total, s) => total + s.presses, 0);
            assert.strictEqual(sum("in"), 12);
            assert.strictEqual(sum("out"), 12);
            assert.strictEqual(steps[3].presses, 4);
            assert.strictEqual(steps[3].button, "in");
            // OSC OUT lowers the value: the buttons swap
            const swapped = await page.evaluate(() => {
                const curve = TrackRingModel.fitCurve({ d12: 2.4, d3: 1.8, d6: 1.2, d9: 1.8 });
                const motion = TrackRingModel.manualMotion({ diameter: 764, travel: 75 });
                return TrackRingModel.plan({ curve, motion, interval: 30, step: 0.1, outIsPlus: false }).steps[3].button;
            });
            assert.strictEqual(swapped, "out");
        },
    },
    {
        name: "plan at 1 step difference: one press each time the target is one step away",
        async run(page) {
            const result = await page.evaluate(() => {
                const curve = TrackRingModel.fitCurve({ d12: 2.4, d3: 1.8, d6: 1.2, d9: 1.8 });
                const motion = TrackRingModel.manualMotion({ diameter: 764, travel: 75 });
                const plan = TrackRingModel.plan({ curve, motion, start: 0, intervalUnit: "step", step: 0.1, interval: NaN });
                const clock = t => TrackRingModel.norm(TrackRingModel.angleAt(motion, t));
                return { steps: plan.steps, gaps: plan.steps.map(s => Math.abs(curve.at(clock(s.time)) - (s.commanded - (s.button === "out" ? 0.1 : -0.1)))) };
            });
            assert.strictEqual(result.steps.length, 24);
            assert.ok(result.steps.every(s => s.presses === 1));
            assert.strictEqual(result.steps.filter(s => s.button === "in").length, 12);
            assert.strictEqual(result.steps[0].button, "in");
            assert.strictEqual(result.steps[23].button, "out");
            // each press comes exactly when the difference reaches one step
            assert.ok(result.gaps.every(gap => Math.abs(gap - 0.1) < 1e-6), result.gaps.join(", "));
            assert.ok(result.steps.every((s, i) => i === 0 || s.time > result.steps[i - 1].time));
        },
    },
    {
        name: "offset per bead and direction",
        async run(page) {
            const values = await page.evaluate(() => [
                TrackRingModel.beadStart({ start: 0, offset: 20, bead: 1, direction: 1 }),
                TrackRingModel.beadStart({ start: 0, offset: 20, bead: 3, direction: 1 }),
                TrackRingModel.beadStart({ start: 10, offset: 20, bead: 2, direction: -1 }),
            ]);
            assert.deepStrictEqual(values, [0, 40, 350]);
        },
    },
];
