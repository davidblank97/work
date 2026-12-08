        // ---- Live mode: clock, announcements, picture-in-picture, sound, log -----------------------------
        // The clock runs in a Web Worker (timers of a page behind FireView are throttled by the browser).
        // timeScale > 1 only for tests (faster clock).
        const TrackRingLive = (() => {
            const workerSource = "let start = 0, timer = null;"
                + "onmessage = e => { if (e.data === 'start') { start = performance.now(); clearInterval(timer);"
                + " timer = setInterval(() => postMessage((performance.now() - start) / 1000), 100); }"
                + " else if (e.data === 'stop') { clearInterval(timer); timer = null; } };";
            let worker = null;
            let state = null;
            let audio = null;
            const listeners = new Set();
            const api = { timeScale: 1, running: false, log: [] };

            // Sounds: the announcement is one short, quiet, soft tick; the press itself is a loud double beep.
            // Pitch: high for OSC OUT, low for OSC IN.
            function tone(frequency, at, length, volume, type) {
                const oscillator = audio.createOscillator();
                const gain = audio.createGain();
                oscillator.type = type;
                oscillator.frequency.value = frequency;
                gain.gain.setValueAtTime(0.0001, at);
                gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
                oscillator.connect(gain).connect(audio.destination);
                oscillator.start(at);
                oscillator.stop(at + length + 0.02);
            }
            function beep(button, kind = "press") {
                if (!state?.sound) return;
                try {
                    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
                    const frequency = button === "out" ? 880 : button === "in" ? 523 : 660;
                    const now = audio.currentTime;
                    if (kind === "announce") {
                        tone(frequency, now, 0.12, 0.06, "sine");
                    } else {
                        tone(frequency, now, 0.22, 0.35, "square");
                        tone(frequency, now + 0.28, 0.22, 0.35, "square");
                    }
                } catch (error) { /* no audio */ }
            }

            function emit() { listeners.forEach(fn => fn(snapshot())); }
            function snapshot() {
                if (!state) return { running: false };
                const { plan, elapsed } = state;
                const nextIndex = plan.steps.findIndex(step => step.time > elapsed + 1e-6 && step.presses > 0);
                const currentIndex = plan.steps.reduce((found, step, index) => (step.time <= elapsed + 1e-6 ? index : found), -1);
                const current = plan.steps[currentIndex] || null;
                return { running: api.running, elapsed, remaining: state.manualEnd ? null : Math.max(0, plan.seconds - elapsed),
                    current, next: nextIndex >= 0 ? plan.steps[nextIndex] : null, lead: state.lead, done: state.done };
            }

            function onTick(seconds) {
                if (!state) return;
                state.elapsed = seconds * api.timeScale;
                const { plan } = state;
                // announce each correction `lead` seconds ahead, and once more when it is due
                plan.steps.forEach(step => {
                    if (!step.presses) return;
                    if (!state.announced.has(step.index) && state.elapsed >= step.time - state.lead) {
                        state.announced.add(step.index);
                        beep(step.button, "announce");
                    }
                    if (!state.due.has(step.index) && state.elapsed >= step.time) {
                        state.due.add(step.index);
                        beep(step.button);
                        api.log.push({ time: step.time, elapsed: state.elapsed, clock: step.clock, target: step.target, presses: step.presses, button: step.button });
                    }
                });
                if (!state.manualEnd && state.elapsed >= plan.seconds) { state.done = true; stop(); return; }
                emit();
            }

            function start(plan, { lead = 3, sound = true, manualEnd = false } = {}) {
                stop(true);
                api.log = [];
                state = { plan, lead, sound, manualEnd, elapsed: 0, announced: new Set(), due: new Set(), done: false };
                if (!worker) {
                    worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" })));
                    worker.onmessage = event => onTick(event.data);
                }
                api.running = true;
                worker.postMessage("start");
                onTick(0);
            }
            function stop(silent = false) {
                if (worker) worker.postMessage("stop");
                api.running = false;
                if (!silent) emit();
            }

            function csv() {
                const rows = [["time_s", "elapsed_s", "position_deg", "target_mm", "presses", "button"]]
                    .concat(api.log.map(entry => [entry.time.toFixed(1), entry.elapsed.toFixed(1), entry.clock.toFixed(0), entry.target.toFixed(3), entry.presses, entry.button]));
                return rows.map(row => row.join(";")).join("\r\n") + "\r\n";
            }

            // Always-on-top window (Document Picture-in-Picture, Chrome/Edge 116+). Returns the window or null.
            async function openPip(render) {
                if (!("documentPictureInPicture" in window)) return null;
                const pip = await window.documentPictureInPicture.requestWindow({ width: 400, height: 260 });
                [...document.querySelectorAll("style")].forEach(style => pip.document.head.appendChild(style.cloneNode(true)));
                pip.document.body.className = "tr-pip-body";
                const box = pip.document.createElement("div");
                pip.document.body.appendChild(box);
                const update = data => render(box, data);
                listeners.add(update);
                update(snapshot());
                pip.addEventListener("pagehide", () => listeners.delete(update));
                return pip;
            }

            return Object.assign(api, { start, stop, snapshot, csv, openPip, subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); } });
        })();
