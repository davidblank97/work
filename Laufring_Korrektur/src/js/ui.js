        // ---- User interface ------------------------------------------------------------------------
        // Reads the inputs, computes curve and plan (TrackRingModel), draws the curve, the plan table and the live view.
        // All inputs are kept in localStorage (trackRingSettings); a loaded schedule too (its motion, not the file).
        const TrackRing = (() => {
            const KEY = "trackRingSettings";
            const $ = id => document.getElementById(id);
            const FIELDS = ["trD12", "trD3", "trD6", "trD9", "trTolerance", "trDiameter", "trRingDiameter", "trTravelSpeed", "trTurns",
                "trDirection", "trStartAngle", "trBeadOffset", "trBead", "trInterval", "trIntervalUnit", "trStep", "trLead"];
            const CHECKS = ["trOutPlus", "trSound", "trArrowInvert"];
            const t = text => TrackRingI18n.t(text);
            let schedule = null;   // parsed schedule (TrackRingSchedule.parse) or null = manual values
            let last = null;       // last computation { curve, motion, plan, start, ... }

            const num = id => {
                const text = String($(id).value).trim().replace(",", ".");
                if (text === "") return null;
                const value = Number(text);
                return Number.isFinite(value) ? value : NaN;
            };
            const fmt = (value, digits = 2) => (Number.isFinite(value) ? Number(value.toFixed(digits)).toString() : "–");
            const clockText = deg => {
                const hours = TrackRingModel.norm(deg) / 30;
                const h = Math.floor(hours) || 12;
                const m = Math.round((hours - Math.floor(hours)) * 60);
                return m === 60 ? `${(h % 12) + 1}:00` : `${h}:${String(m).padStart(2, "0")}`;
            };
            const timeText = seconds => {
                if (!Number.isFinite(seconds)) return "–";
                const s = Math.max(0, Math.round(seconds));
                return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
            };

            function save() {
                const data = { fields: {}, checks: {}, schedule };
                FIELDS.forEach(id => { data.fields[id] = $(id).value; });
                CHECKS.forEach(id => { data.checks[id] = $(id).checked; });
                try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* no storage */ }
            }
            function load() {
                let data = null;
                try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (error) { data = null; }
                if (!data) return;
                FIELDS.forEach(id => { if (data.fields?.[id] !== undefined) $(id).value = data.fields[id]; });
                CHECKS.forEach(id => { if (data.checks?.[id] !== undefined) $(id).checked = data.checks[id]; });
                schedule = data.schedule || null;
            }

            function compute() {
                const measure = { d12: num("trD12"), d3: num("trD3"), d6: num("trD6"), d9: num("trD9") };
                const curve = TrackRingModel.fitCurve(measure);
                const direction = Number($("trDirection").value) || 1;
                const motion = schedule ? { segments: schedule.segments, seconds: schedule.seconds, degrees: schedule.degrees, manualStop: schedule.manualStop }
                    : TrackRingModel.manualMotion({ diameter: num("trDiameter"), travel: num("trTravelSpeed"), turns: num("trTurns") ?? 1 });
                const bead = Math.max(1, Math.round(num("trBead") || 1));
                const start = TrackRingModel.beadStart({ start: num("trStartAngle") || 0, offset: num("trBeadOffset") || 0, bead, direction });
                const plan = TrackRingModel.plan({ curve, motion, start, direction, interval: num("trInterval"), intervalUnit: $("trIntervalUnit").value,
                    step: num("trStep"), outIsPlus: $("trOutPlus").checked });
                return { measure, curve, motion, plan, start, bead, direction, tolerance: num("trTolerance") ?? 0.3 };
            }

            function render() {
                FIELDS.forEach(id => { const el = $(id); if (el.tagName === "INPUT") el.classList.toggle("is-invalid", Number.isNaN(num(id))); });
                $("trInterval").hidden = $("trIntervalUnit").value === "step";
                last = compute();
                const { curve, motion, plan, start, bead, tolerance } = last;
                // measurement check
                const check = $("trCheck");
                if (!curve) {
                    check.className = "tr-check";
                    check.textContent = "Enter the four measurements.";
                } else if (Math.abs(curve.closure) > tolerance) {
                    check.className = "tr-check is-warn";
                    check.textContent = `Measurement check: the four points deviate from a sine by ${fmt(Math.abs(curve.closure))} mm (12 + 6 vs. 3 + 9) – check the measurement.`;
                } else {
                    check.className = "tr-check is-ok";
                    check.textContent = `Eccentricity ${fmt(curve.amplitude)} mm · maximum at ${fmt(curve.maxAngle, 0)}° · minimum at ${fmt(curve.minAngle, 0)}°`;
                }
                // schedule info
                $("trManual").hidden = !schedule;
                ["trDiameter", "trTravelSpeed", "trTurns"].forEach(id => { $(id).disabled = Boolean(schedule); });
                $("trScheduleInfo").textContent = schedule
                    ? `Schedule ${schedule.name}: Ø ${fmt(schedule.diameterMm, 1)} mm, ${fmt(schedule.travelMmMin, 1)} mm/min, ${fmt(schedule.degrees, 0)}° in ${timeText(schedule.seconds)}`
                    : "";
                $("trBeadInfo").textContent = `Bead ${bead}: start at ${fmt(start, 0)}°`;
                // summary
                const summary = [];
                if (!motion) summary.push(t("Enter diameter and travel speed or load a schedule."));
                if (plan) {
                    summary.push(t(`Set the OSC to ${fmt(plan.startTarget)} mm before the start.`));
                    const corrections = plan.steps.filter(step => step.presses);
                    summary.push(t(`${corrections.length} corrections, ${corrections.reduce((sum, step) => sum + step.presses, 0)} presses in total`));
                    if (motion.manualStop) summary.push(t("End: by hand (manual stop, mode 2)"));
                }
                $("trSummary").textContent = summary.join(" · ");
                drawCurve();
                drawPlan();
                renderLive($("trLive"), TrackRingLive.snapshot());
                $("trStartBtn").disabled = !plan || TrackRingLive.running;
                save();
                TrackRingI18n.apply();
            }

            function drawCurve() {
                const box = $("trCurve");
                const { curve, plan, start } = last;
                if (!curve) { box.replaceChildren(); return; }
                const W = 900, H = 260, L = 56, R = 40, T = 14, B = 34;
                const values = Array.from({ length: 361 }, (_, deg) => curve.at(deg));
                const pts = [last.measure.d12, last.measure.d3, last.measure.d6, last.measure.d9];
                let min = Math.min(...values, ...pts);
                let max = Math.max(...values, ...pts);
                if (max - min < 0.2) { min -= 0.1; max += 0.1; }
                const pad = (max - min) * 0.12;
                min -= pad; max += pad;
                const x = deg => L + deg / 360 * (W - L - R);
                const y = value => T + (max - value) / (max - min) * (H - T - B);
                const parts = [];
                for (let deg = 0; deg <= 360; deg += 90) {
                    parts.push(`<line class="grid" x1="${x(deg)}" x2="${x(deg)}" y1="${T}" y2="${H - B}"/>`);
                    parts.push(`<text x="${x(deg)}" y="${H - B + 16}" text-anchor="middle">${deg}° (${["12", "3", "6", "9", "12"][deg / 90]})</text>`);
                }
                const ticks = 4;
                for (let i = 0; i <= ticks; i++) {
                    const value = min + (max - min) * i / ticks;
                    parts.push(`<line class="grid" x1="${L}" x2="${W - R}" y1="${y(value)}" y2="${y(value)}"/>`);
                    parts.push(`<text x="${L - 6}" y="${y(value) + 4}" text-anchor="end">${fmt(value)}</text>`);
                }
                if (plan) plan.steps.forEach(step => parts.push(`<line class="interval" x1="${x(step.clock)}" x2="${x(step.clock)}" y1="${T}" y2="${H - B}"/>`));
                parts.push(`<polyline class="curve" points="${values.map((value, deg) => `${x(deg).toFixed(1)},${y(value).toFixed(1)}`).join(" ")}"/>`);
                [[0, pts[0]], [90, pts[1]], [180, pts[2]], [270, pts[3]], [360, pts[0]]].forEach(([deg, value]) =>
                    parts.push(`<circle class="point" cx="${x(deg)}" cy="${y(value)}" r="5"><title>${t("Measured points")}: ${fmt(value)} mm</title></circle>`));
                parts.push(`<line class="start" x1="${x(start)}" x2="${x(start)}" y1="${T}" y2="${H - B}"><title>${t("Start of the bead")}</title></line>`);
                parts.push(`<text class="legend-start" x="${x(start) + 4}" y="${T + 12}">${t("Start")}</text>`);
                const snap = TrackRingLive.snapshot();
                if (snap.running && snap.current) parts.push(`<line class="now" x1="${x(snap.current.clock)}" x2="${x(snap.current.clock)}" y1="${T}" y2="${H - B}"/>`);
                box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("Curve")}">${parts.join("")}</svg>`;
            }

            function drawPlan() {
                const box = $("trPlan");
                const { plan } = last;
                if (!plan) { box.replaceChildren(); $("trPlanInfo").textContent = ""; return; }
                $("trPlanInfo").textContent = t(`Set the OSC to ${fmt(plan.startTarget)} mm before the start.`);
                const current = TrackRingLive.snapshot().current;
                const rows = plan.steps.map(step => `<tr data-index="${step.index}"${current && current.index === step.index ? ' class="is-current"' : ""}>`
                    + `<td>${timeText(step.time)}</td><td>${fmt(step.angle, 0)}°</td><td>${clockText(step.clock)}</td><td>${fmt(step.target)}</td>`
                    + `<td class="${step.button ? `press-${step.button}` : ""}">${step.presses ? `${step.presses}× OSC ${step.button.toUpperCase()}` : "–"}</td></tr>`).join("");
                box.innerHTML = `<table class="tr-plan"><thead><tr><th>${t("Time")}</th><th>${t("Angle")}</th><th>${t("Clock")}</th><th>${t("Target OSC")} (mm)</th><th>${t("Press")}</th></tr></thead><tbody>${rows}</tbody></table>`;
            }

            // Big green arrow for a due correction: OUT points right, IN left; "Invert arrows" swaps them.
            function arrowSvg(button) {
                const right = (button === "out") !== $("trArrowInvert").checked;
                return `<svg class="tr-live-arrow ${right ? "is-right" : "is-left"}" viewBox="0 0 120 80" aria-label="${right ? "→" : "←"}">`
                    + `<path d="M4 28 H68 V6 L116 40 L68 74 V52 H4 Z"/></svg>`;
            }

            // Live view (also rendered into the picture-in-picture window)
            function renderLive(box, snap) {
                const lines = [];
                if (!snap.running && snap.elapsed === undefined) {
                    lines.push(`<div class="tr-live-call hold">${t("Ready – start with the arc (button or space bar).")}</div>`);
                } else if (!snap.running) {
                    lines.push(`<div class="tr-live-call hold">${t(snap.done ? "Finished." : "Stopped.")}</div>`);
                } else {
                    const next = snap.next;
                    const dueNow = snap.current && snap.current.presses && snap.elapsed - snap.current.time < 2 ? snap.current : null;
                    if (dueNow) {
                        lines.push(`<div class="tr-live-now">${arrowSvg(dueNow.button)}<div class="tr-live-call ${dueNow.button}">${t("now")}: ${dueNow.presses}× OSC ${dueNow.button.toUpperCase()}</div></div>`);
                    } else if (next) {
                        // countdown to the next correction, with a bar that runs empty from the last correction (or the start)
                        const left = Math.max(0, next.time - snap.elapsed);
                        const from = snap.current && snap.current.time < next.time ? snap.current.time : 0;
                        const share = next.time > from ? Math.min(1, left / (next.time - from)) : 0;
                        const soon = left <= snap.lead;
                        lines.push(`<div class="tr-live-label">${t("Next correction in")}</div>`);
                        lines.push(`<div class="tr-live-call tr-live-countdown ${soon ? next.button : "hold"}"><span class="tr-live-count">${timeText(Math.ceil(left))}</span>`
                            + `<span class="tr-live-press ${next.button}">${next.presses}× OSC ${next.button.toUpperCase()}</span></div>`);
                        lines.push(`<div class="tr-live-bar ${next.button}"><span style="width:${(share * 100).toFixed(1)}%"></span></div>`);
                    } else {
                        lines.push(`<div class="tr-live-call hold">${t("No further corrections")}</div>`);
                    }
                    const held = snap.current ? snap.current.commanded : last?.plan?.startTarget;
                    const clock = last?.motion ? TrackRingModel.norm(last.plan.start + last.direction * TrackRingModel.angleAt(last.motion, snap.elapsed)) : last?.plan?.start;
                    if (Number.isFinite(held)) lines.push(`<div class="tr-live-target">${t("Target OSC")}: ${fmt(held)} mm · ${clockText(clock)}</div>`);
                    const sub = [];
                    sub.push(snap.remaining === null ? t("End: by hand (manual stop, mode 2)") : t(`Remaining ${timeText(snap.remaining)}`));
                    lines.push(`<div class="tr-live-sub">${sub.join(" · ")}</div>`);
                }
                box.innerHTML = lines.join("");
            }

            function startLive() {
                if (!last?.plan || TrackRingLive.running) return;
                TrackRingLive.start(last.plan, { lead: num("trLead") ?? 3, sound: $("trSound").checked, manualEnd: Boolean(last.motion.manualStop) });
                $("trStopBtn").disabled = false;
                $("trStartBtn").disabled = true;
            }
            function stopLive() {
                TrackRingLive.stop();
            }

            function init() {
                load();
                FIELDS.concat(CHECKS).forEach(id => { $(id).addEventListener("input", render); $(id).addEventListener("change", render); });
                $("trLoadSchedule").onclick = () => $("trScheduleFile").click();
                $("trScheduleFile").onchange = async event => {
                    const file = event.target.files[0];
                    event.target.value = "";
                    if (!file) return;
                    try {
                        schedule = TrackRingSchedule.parse(await file.text(), file.name.replace(/\.xml$/i, ""));
                        $("trDiameter").value = fmt(schedule.diameterMm, 1);
                        $("trTravelSpeed").value = fmt(schedule.travelMmMin, 1);
                        $("trTurns").value = fmt(schedule.degrees / 360, 3);
                    } catch (error) {
                        schedule = null;
                        $("trScheduleInfo").textContent = t(`Could not read the schedule: ${error.message}`);
                    }
                    render();
                };
                $("trManual").onclick = () => { schedule = null; render(); };
                $("trStartBtn").onclick = startLive;
                $("trStopBtn").onclick = stopLive;
                $("trPrintBtn").onclick = () => window.print();
                $("trLogBtn").onclick = () => {
                    const blob = new Blob([TrackRingLive.csv()], { type: "text/csv" });
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(blob);
                    link.download = `track_ring_log_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                };
                $("trPipBtn").onclick = async () => {
                    try {
                        const pip = await TrackRingLive.openPip((box, snap) => { renderLive(box, snap); TrackRingI18n.apply(box); });
                        if (!pip) window.alert(t("Picture-in-picture is not supported by this browser (Chrome/Edge 116 or newer); the live view stays in this window."));
                    } catch (error) { /* closed or refused */ }
                };
                TrackRingLive.subscribe(snap => {
                    renderLive($("trLive"), snap);
                    if (!snap.running) {
                        $("trStopBtn").disabled = true;
                        $("trStartBtn").disabled = !last?.plan;
                    }
                    $("trLogBtn").disabled = !TrackRingLive.log.length;
                    drawCurve();
                    const current = snap.current?.index;
                    document.querySelectorAll("table.tr-plan tbody tr").forEach(row => row.classList.toggle("is-current", snap.running && Number(row.dataset.index) === current));
                    TrackRingI18n.apply($("trLivePanel"));
                    TrackRingI18n.apply($("trCurvePanel"));
                });
                document.addEventListener("keydown", event => {
                    if (event.target.closest?.("input, select, textarea, button")) return;
                    if (event.code === "Space") { event.preventDefault(); startLive(); }
                    if (event.key === "Escape") stopLive();
                });
                document.addEventListener("keydown", event => { if (event.key === "Escape") stopLive(); }, true);
                document.querySelectorAll("[data-lang-btn]").forEach(button => {
                    button.onclick = () => {
                        TrackRingI18n.set(button.dataset.langBtn);
                        document.querySelectorAll("[data-lang-btn]").forEach(item => item.classList.toggle("is-active", item === button));
                        render();
                    };
                    button.classList.toggle("is-active", button.dataset.langBtn === TrackRingI18n.lang);
                });
                render();
            }

            document.addEventListener("DOMContentLoaded", init);
            return { render, compute: () => compute(), get schedule() { return schedule; }, set schedule(value) { schedule = value; render(); }, live: TrackRingLive, model: TrackRingModel };
        })();
