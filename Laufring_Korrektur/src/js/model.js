        // ---- Model (no DOM) -------------------------------------------------------------------------
        // Angles in clock degrees: 0 = 12 o'clock, 90 = 3 o'clock, 180 = 6, 270 = 9 (seen from the operator side).
        // The measurements are OSC positions with the torch centred over the joint at 12/3/6/9 o'clock (OSC Position
        // Feedback, e.g. by touching the joint). The target OSC position at the clock angle φ is therefore the curve
        //   d(φ) = a + b·cos φ + c·sin φ   with a = mean, b = (d12 − d6)/2, c = (d3 − d9)/2.
        // Four points over-determine the curve (three would do): for an exact sine d12 + d6 = d3 + d9.
        const TrackRingModel = (() => {
            const rad = deg => deg * Math.PI / 180;
            const norm = deg => ((deg % 360) + 360) % 360;

            function fitCurve({ d12, d3, d6, d9 }) {
                const values = [d12, d3, d6, d9];
                if (!values.every(Number.isFinite)) return null;
                const a = (d12 + d3 + d6 + d9) / 4;
                const b = (d12 - d6) / 2;
                const c = (d3 - d9) / 2;
                const amplitude = Math.hypot(b, c);
                // closure error: deviation of the four points from a pure sine (half of it at each point)
                const closure = (d12 + d6) - (d3 + d9);
                const maxAngle = amplitude > 0 ? norm(Math.atan2(c, b) * 180 / Math.PI) : 0;
                return { a, b, c, amplitude, closure, maxAngle, minAngle: norm(maxAngle + 180),
                    at: phi => a + b * Math.cos(rad(phi)) + c * Math.sin(rad(phi)) };
            }

            // Motion of the torch: list of segments { seconds, degrees, manual }. Built from a schedule (schedule.js) or
            // from manual values (diameter mm, travel mm/min, turns).
            function manualMotion({ diameter, travel, turns = 1 }) {
                if (!(diameter > 0) || !(travel > 0) || !(turns > 0)) return null;
                const seconds = Math.PI * diameter / travel * 60 * turns;
                return { segments: [{ seconds, degrees: 360 * turns, manual: false }], seconds, degrees: 360 * turns, manualStop: false };
            }

            // Travelled angle (≥ 0) after t seconds; beyond the end it stays at the total angle.
            function angleAt(motion, t) {
                let elapsed = 0;
                let degrees = 0;
                for (const segment of motion.segments) {
                    if (t <= elapsed + segment.seconds) return degrees + (segment.seconds > 0 ? (t - elapsed) / segment.seconds * segment.degrees : 0);
                    elapsed += segment.seconds;
                    degrees += segment.degrees;
                }
                return degrees;
            }
            // Inverse: time at which the travelled angle reaches `degrees`
            function timeAt(motion, degrees) {
                let elapsed = 0;
                let travelled = 0;
                for (const segment of motion.segments) {
                    if (degrees <= travelled + segment.degrees) return elapsed + (segment.degrees > 0 ? (degrees - travelled) / segment.degrees * segment.seconds : 0);
                    elapsed += segment.seconds;
                    travelled += segment.degrees;
                }
                return elapsed;
            }

            // Start angle of a bead: start of bead 1 + (bead − 1) × offset, in travel direction.
            function beadStart({ start = 0, offset = 0, bead = 1, direction = 1 }) {
                return norm(start + direction * offset * (Math.max(1, bead) - 1));
            }

            // Correction plan. Fixed interval: every interval (seconds or degrees) the OSC is moved to the target at the middle of the
            // next interval; the moves are whole button presses of `step`, the rest is carried on. outIsPlus: OSC OUT
            // raises the OSC position value (otherwise OUT lowers it).
            // Returns { start, startTarget, steps: [{ index, time, angle, clock, target, commanded, presses, button }] }.
            // intervalUnit "step": no fixed interval; one press as soon as the target is one `step` away from the
            // commanded value (the moment is found to 0.1° and then refined).
            function plan({ curve, motion, start = 0, direction = 1, interval = 30, intervalUnit = "deg", step = 0.1, outIsPlus = true }) {
                if (!curve || !motion || !(step > 0)) return null;
                const clockAt = t => norm(start + direction * angleAt(motion, t));
                if (intervalUnit === "step") return stepPlan({ curve, motion, start, step, outIsPlus, clockAt });
                if (!(interval > 0)) return null;
                const times = [];
                if (intervalUnit === "s") {
                    for (let t = 0; t < motion.seconds - 1e-9; t += interval) times.push(t);
                } else {
                    for (let deg = 0; deg < motion.degrees - 1e-9; deg += interval) times.push(timeAt(motion, deg));
                }
                const startTarget = curve.at(start);
                let commanded = startTarget;
                const steps = times.map((time, index) => {
                    const next = index + 1 < times.length ? times[index + 1] : motion.seconds;
                    const middle = (time + next) / 2;
                    const target = curve.at(clockAt(middle));
                    const presses = Math.round((target - commanded) / step);
                    commanded += presses * step;
                    return { index, time, end: next, angle: angleAt(motion, time), clock: clockAt(time), target, commanded,
                        presses: Math.abs(presses), button: presses === 0 ? "" : (presses > 0) === outIsPlus ? "out" : "in" };
                });
                return { start, startTarget, steps, seconds: motion.seconds };
            }

            function stepPlan({ curve, motion, start, step, outIsPlus, clockAt }) {
                const startTarget = curve.at(start);
                const targetAt = t => curve.at(clockAt(t));
                const limit = step * (1 - 1e-9);
                let commanded = startTarget;
                const hits = [];
                const count = Math.max(1, Math.ceil(motion.degrees / 0.1));
                let before = 0;
                for (let i = 1; i <= count; i++) {
                    const after = timeAt(motion, motion.degrees * i / count);
                    while (Math.abs(targetAt(after) - commanded) >= limit) {
                        // first moment in (before, after] at which the difference reaches one step
                        let lo = before, hi = after;
                        for (let k = 0; k < 40; k++) {
                            const mid = (lo + hi) / 2;
                            if (Math.abs(targetAt(mid) - commanded) >= limit) hi = mid; else lo = mid;
                        }
                        const sign = targetAt(hi) > commanded ? 1 : -1;
                        commanded += sign * step;
                        hits.push({ time: hi, sign, commanded });
                        before = hi;
                    }
                    before = after;
                }
                const steps = hits.map((hit, index) => ({ index, time: hit.time, end: index + 1 < hits.length ? hits[index + 1].time : motion.seconds,
                    angle: angleAt(motion, hit.time), clock: clockAt(hit.time), target: hit.commanded, commanded: hit.commanded,
                    presses: 1, button: (hit.sign > 0) === outIsPlus ? "out" : "in" }));
                return { start, startTarget, steps, seconds: motion.seconds };
            }

            return { fitCurve, manualMotion, angleAt, timeAt, beadStart, plan, norm };
        })();
