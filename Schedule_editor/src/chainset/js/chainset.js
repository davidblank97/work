        // Chainset Editor: chains the schedules loaded in the Schedule Editor into a Liburdi chainset
        // (CHAINSET.XDR 1.5.0.0). The schedules come from window.ChainsetApi of the editor iframe (same origin),
        // see src/editor/js/14-suite-api.js. Direction per segment (reverse_travel = 1 = return travel); the
        // Chainset Editor only shows it and never changes a schedule.
        (() => {
            const AUTHOR_KEY = "chainsetEditorAuthor";
            const PATH_KEY = "chainsetEditorPathFormat";
            const $ = id => document.getElementById(id);

            // Chainset state. entries: { fileName, path (from a loaded chainset, else null), enabled }
            const state = { name: "", configVersion: "1.4.0.0", note: "", autorun: true, loopto: 0, loopcount: 0, entries: [] };
            let selected = -1;
            let dragIndex = -1;
            let editorWindow = null;

            const readJson = (key, fallback) => {
                try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (error) { return fallback; }
            };
            const pathFormat = () => ({ mode: "folder", folder: "", ...readJson(PATH_KEY, {}) });
            const status = text => { $("csStatus").textContent = text; };

            // ---- Schedule Editor ---------------------------------------------------------------
            function editorApi() {
                let win = null;
                try { win = window.parent.SuiteApps?.window("editor") || null; } catch (error) { win = null; }
                if (win !== editorWindow) {
                    editorWindow = win;
                    if (win) win.addEventListener("schedules-changed", render);
                }
                try { return win?.ChainsetApi || null; } catch (error) { return null; }
            }
            const schedules = () => editorApi()?.list() || [];
            const baseName = path => String(path).split(/[\\/]/).pop();
            const findSchedule = (list, fileName) => list.find(item => item.name.toLowerCase() === String(fileName).toLowerCase()) || null;

            function formatDuration(seconds) {
                if (!Number.isFinite(seconds)) return "–";
                const total = Math.round(seconds);
                const hours = Math.floor(total / 3600);
                const minutes = Math.floor(total % 3600 / 60);
                const rest = total % 60;
                if (hours) return `${hours} h ${minutes} min`;
                if (minutes) return `${minutes} min ${rest} s`;
                return `${rest} s`;
            }
            const DIRECTION_TEXT = { forward: "▶ forward", reverse: "◀ reverse", mixed: "▶◀ mixed" };

            // ---- Editing -----------------------------------------------------------------------
            function addEntry(schedule) {
                state.entries.push({ fileName: schedule.name, path: null, enabled: true });
                selected = state.entries.length - 1;
                render();
            }
            function moveEntry(from, to) {
                if (to < 0 || to >= state.entries.length || from === to) return;
                const [entry] = state.entries.splice(from, 1);
                state.entries.splice(to, 0, entry);
                // loopto follows the moved entry
                if (state.loopto === from) state.loopto = to;
                else if (from < state.loopto && to >= state.loopto) state.loopto--;
                else if (from > state.loopto && to <= state.loopto) state.loopto++;
                selected = to;
                render();
            }
            function removeEntry(index) {
                state.entries.splice(index, 1);
                if (state.loopto >= state.entries.length) state.loopto = Math.max(0, state.entries.length - 1);
                selected = -1;
                render();
            }

            // ---- Rendering ---------------------------------------------------------------------
            function render() {
                const list = schedules();
                renderSource(list);
                renderEntries(list);
                renderSettings();
                renderFlow(list);
            }

            function button(text, className, title, onClick) {
                const element = document.createElement("button");
                element.type = "button";
                element.className = className;
                element.textContent = text;
                if (title) element.title = title;
                element.onclick = onClick;
                return element;
            }

            // Richtung nur anzeigen (reverse_travel der Segmente); wird hier nie geaendert.
            function directionTag(schedule) {
                if (!schedule) return tag("–", "is-missing", "Direction unknown: the schedule is not loaded");
                const title = schedule.direction === "mixed"
                    ? "Some segments travel in the opposite direction (reverse_travel)"
                    : schedule.direction === "reverse" ? "Return travel: reverse_travel = 1 in all segments" : "Forward travel";
                return tag(DIRECTION_TEXT[schedule.direction], `cs-dir is-${schedule.direction}`, title);
            }

            function renderSource(list) {
                const box = $("csSource");
                box.replaceChildren();
                $("csAddAllBtn").disabled = !list.length;
                if (!list.length) {
                    const empty = document.createElement("div");
                    empty.className = "cs-empty";
                    empty.textContent = "No schedules loaded – open the Schedule Editor and load schedules.";
                    empty.appendChild(document.createElement("br"));
                    empty.appendChild(button("Open Schedule Editor", "btn-secondary", "", () => window.parent.SuiteApps?.open("editor")));
                    box.appendChild(empty);
                    return;
                }
                list.forEach(schedule => {
                    const row = document.createElement("div");
                    row.className = "cs-row";
                    const name = document.createElement("span");
                    name.className = "cs-row-name";
                    name.textContent = schedule.name;
                    name.title = `${schedule.name} · ${schedule.segments} segment(s) · track diameter ${schedule.trackDiameter}`;
                    const time = document.createElement("span");
                    time.className = "cs-row-time";
                    time.textContent = formatDuration(schedule.weldTimeSeconds);
                    row.append(name);
                    if (schedule.unsaved) row.append(tag("unsaved", "is-warning", "Changed in the Schedule Editor and not downloaded yet – save it there with Batch Save"));
                    if (!schedule.arc) row.append(tag("no arc", "is-missing", "pri_amp and bkg_amp are 0: travel only"));
                    if (schedule.trackDeviates) row.append(tag("Ø", "is-warning", `Track diameter ${schedule.trackDiameter} differs from the other schedules`));
                    row.append(directionTag(schedule), time, button("+", "cs-icon-btn", "Append to the chainset", () => addEntry(schedule)));
                    box.appendChild(row);
                });
            }

            function tag(text, className, title) {
                const element = document.createElement("span");
                element.className = `cs-tag ${className}`;
                element.textContent = text;
                if (title) element.title = title;
                return element;
            }

            function renderEntries(list) {
                const box = $("csEntries");
                box.replaceChildren();
                $("csCount").textContent = state.entries.length ? `${state.entries.length} schedule(s)` : "";
                if (!state.entries.length) {
                    const empty = document.createElement("div");
                    empty.className = "cs-empty";
                    empty.textContent = "Empty – add schedules with + or All →.";
                    box.appendChild(empty);
                    return;
                }
                state.entries.forEach((entry, index) => {
                    const schedule = findSchedule(list, entry.fileName);
                    const row = document.createElement("div");
                    row.className = "cs-row" + (index === selected ? " is-selected" : "") + (entry.enabled ? "" : " is-disabled");
                    row.draggable = true;
                    row.dataset.index = index;
                    row.ondragstart = event => { dragIndex = index; row.classList.add("is-dragging"); event.dataTransfer.effectAllowed = "move"; };
                    row.ondragend = () => { dragIndex = -1; row.classList.remove("is-dragging"); };
                    row.ondragover = event => { if (dragIndex >= 0) { event.preventDefault(); row.classList.add("is-drop-target"); } };
                    row.ondragleave = () => row.classList.remove("is-drop-target");
                    row.ondrop = event => { event.preventDefault(); row.classList.remove("is-drop-target"); moveEntry(dragIndex, index); };
                    row.onclick = event => { if (event.target === row || event.target.classList.contains("cs-row-name")) { selected = index; render(); } };

                    const handle = document.createElement("span");
                    handle.className = "cs-handle";
                    handle.textContent = "⠿";
                    handle.title = "Drag to reorder";
                    const number = document.createElement("span");
                    number.className = "cs-row-index";
                    number.textContent = index;
                    const enabled = document.createElement("input");
                    enabled.type = "checkbox";
                    enabled.checked = entry.enabled;
                    enabled.title = "Enabled (isEnabled)";
                    enabled.setAttribute("aria-label", `Enable ${entry.fileName}`);
                    enabled.onchange = () => { entry.enabled = enabled.checked; render(); };
                    const name = document.createElement("span");
                    name.className = "cs-row-name";
                    name.textContent = entry.fileName;
                    name.title = entry.path || entry.fileName;
                    const time = document.createElement("span");
                    time.className = "cs-row-time";
                    time.textContent = schedule ? formatDuration(schedule.weldTimeSeconds) : "–";
                    row.append(handle, number, enabled, name);
                    if (!schedule) row.append(tag("not loaded", "is-missing", "This schedule is not loaded in the Schedule Editor; the entry is kept unchanged"));
                    if (schedule && !schedule.arc) row.append(tag("no arc", "is-missing", "pri_amp and bkg_amp are 0: travel only"));
                    row.append(directionTag(schedule), time,
                        button("↑", "cs-icon-btn", "Move up", () => moveEntry(index, index - 1)),
                        button("↓", "cs-icon-btn", "Move down", () => moveEntry(index, index + 1)),
                        button("×", "cs-icon-btn", "Remove from the chainset", () => removeEntry(index)));
                    row.children[row.children.length - 3].disabled = index === 0;
                    row.children[row.children.length - 2].disabled = index === state.entries.length - 1;
                    box.appendChild(row);
                });
            }

            function renderSettings() {
                $("csName").value = state.name;
                $("csAutorun").checked = state.autorun;
                $("csLoopCount").value = state.loopcount;
                $("csNote").value = state.note;
                const loopTo = $("csLoopTo");
                loopTo.replaceChildren(...(state.entries.length ? state.entries : [{ fileName: "–" }]).map((entry, index) =>
                    new Option(`${index} · ${entry.fileName}`, index, false, index === state.loopto)));
                const format = pathFormat();
                $("csPathMode").value = format.mode;
                $("csPathFolder").value = format.folder;
                $("csPathFolder").disabled = format.mode !== "folder";
            }

            // Ablauf-Leiste: Kacheln (Breite nach Schweisszeit), Pfeile, Schleifenbogen.
            function renderFlow(list) {
                const box = $("csFlow");
                const items = state.entries.map((entry, index) => {
                    const schedule = findSchedule(list, entry.fileName);
                    const kind = !schedule ? "is-missing" : !entry.enabled ? "is-disabled" : `is-${schedule.direction}`;
                    return { entry, index, schedule, kind, seconds: schedule && entry.enabled ? schedule.weldTimeSeconds : null };
                });
                const counted = items.filter(item => Number.isFinite(item.seconds));
                const loopSeconds = state.loopcount > 0
                    ? items.slice(state.loopto).filter(item => Number.isFinite(item.seconds)).reduce((sum, item) => sum + item.seconds, 0) * state.loopcount
                    : 0;
                const total = counted.reduce((sum, item) => sum + item.seconds, 0) + loopSeconds;
                $("csTotal").textContent = items.length
                    ? `Total weld time ${formatDuration(total)}${state.loopcount > 0 ? ` (incl. ${state.loopcount} × loop)` : ""}`
                    : "";
                if (!items.length) {
                    const empty = document.createElement("div");
                    empty.className = "cs-flow-empty";
                    empty.textContent = "No schedules in the chainset.";
                    box.replaceChildren(empty);
                    return;
                }
                const ns = "http://www.w3.org/2000/svg";
                const make = (tagName, attributes, parent, text) => {
                    const element = document.createElementNS(ns, tagName);
                    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
                    if (text !== undefined) element.textContent = text;
                    if (parent) parent.appendChild(element);
                    return element;
                };
                const gap = 26;
                const minWidth = 120;
                // Too many schedules for 1000 units: the drawing grows at the same scale and the box scrolls sideways
                const width = Math.max(1000, items.length * (minWidth + gap) - gap);
                const tileY = 14;
                const tileHeight = 54;
                const loop = state.loopcount > 0;
                const height = tileY + tileHeight + (loop ? 46 : 12);
                const average = counted.length ? counted.reduce((sum, item) => sum + item.seconds, 0) / counted.length : 1;
                // Breite nach der Wurzel der Schweisszeit: lange Schedules dominieren nicht, kurze bleiben lesbar
                const weights = items.map(item => Math.sqrt(Number.isFinite(item.seconds) ? item.seconds : average || 1));
                const free = Math.max(0, width - gap * (items.length - 1) - minWidth * items.length);
                const weightSum = weights.reduce((sum, value) => sum + value, 0) || 1;
                let x = 0;
                const boxes = items.map((item, index) => {
                    const tileWidth = minWidth + free * weights[index] / weightSum;
                    const result = { x, width: tileWidth };
                    x += tileWidth + gap;
                    return result;
                });
                const svg = make("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": "Chainset sequence" });
                const defs = make("defs", {}, svg);
                const marker = make("marker", { id: "csArrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
                make("path", { d: "M0 0L10 5L0 10z", fill: "#a79a90" }, marker);
                const loopMarker = make("marker", { id: "csLoopArrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
                make("path", { d: "M0 0L10 5L0 10z", fill: "#e4b363" }, loopMarker);

                // Verbindungen: durchgezogen mit Autorun, gestrichelt bei manuellem Start
                boxes.slice(0, -1).forEach((current, index) => {
                    const y = tileY + tileHeight / 2;
                    make("line", { x1: current.x + current.width + 3, y1: y, x2: boxes[index + 1].x - 3, y2: y,
                        class: `cs-link${state.autorun ? "" : " is-manual"}`, "marker-end": "url(#csArrow)" }, svg);
                });
                items.forEach((item, index) => {
                    const { x: tileX, width: tileWidth } = boxes[index];
                    const group = make("g", { class: `cs-tile ${item.kind}${index === selected ? " is-selected" : ""}`, "data-index": index }, svg);
                    make("rect", { x: tileX, y: tileY, width: tileWidth, height: tileHeight, rx: 7 }, group);
                    // Gemischt: Streifen je Segment in dessen Richtung (Breite nach Schweisszeit bzw. Laenge)
                    if (item.kind === "is-mixed") {
                        const parts = item.schedule.parts;
                        const size = part => Number.isFinite(part.seconds) ? part.seconds : part.lengthIn || 1;
                        const sum = parts.reduce((total, part) => total + size(part), 0) || 1;
                        let partX = tileX + 2;
                        parts.forEach(part => {
                            const partWidth = (tileWidth - 4) * size(part) / sum;
                            make("rect", { x: partX, y: tileY + tileHeight - 9, width: Math.max(1, partWidth - 1), height: 6, rx: 2,
                                class: part.reverse ? "cs-part is-reverse" : "cs-part is-forward" }, group);
                            partX += partWidth;
                        });
                    }
                    const arrow = { "is-reverse": "◀", "is-mixed": "▶◀", "is-missing": "?" }[item.kind] || "▶";
                    make("text", { x: tileX + 8, y: tileY + 20, class: "cs-tile-dir" }, group, `${index} ${arrow}`);
                    const label = item.schedule ? item.schedule.label : item.entry.fileName;
                    const maxChars = Math.max(4, Math.floor((tileWidth - 50) / 7.5));
                    make("text", { x: tileX + (item.kind === "is-mixed" ? 50 : 40), y: tileY + 20, class: "cs-tile-name" }, group, label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label);
                    make("text", { x: tileX + 8, y: tileY + 40, class: "cs-tile-time" }, group,
                        item.kind === "is-missing" ? "not loaded" : item.kind === "is-disabled" ? "disabled"
                            : `${formatDuration(item.seconds)}${item.schedule.arc ? "" : " · no arc"}`);
                    make("title", {}, group, [item.entry.fileName,
                        item.kind === "is-missing" ? "not loaded" : item.kind === "is-disabled" ? "disabled" : DIRECTION_TEXT[item.schedule.direction],
                        item.schedule ? `${formatDuration(item.schedule.weldTimeSeconds)} · ${item.schedule.segments} segment(s)` : item.entry.path || ""].filter(Boolean).join("\n"));
                    group.addEventListener("click", () => { selected = index; render(); });
                });
                // Schleife: Bogen vom letzten Schedule zurueck zu loopto
                if (loop) {
                    const last = boxes[boxes.length - 1];
                    const target = boxes[Math.min(state.loopto, boxes.length - 1)];
                    const fromX = last.x + last.width / 2;
                    const toX = target.x + target.width / 2;
                    const bottom = tileY + tileHeight;
                    const depth = bottom + 30;
                    make("path", { d: `M${fromX} ${bottom + 2} C ${fromX} ${depth}, ${toX} ${depth}, ${toX} ${bottom + 4}`,
                        class: "cs-loop", "marker-end": "url(#csLoopArrow)" }, svg);
                    make("text", { x: (fromX + toX) / 2, y: depth + 10, class: "cs-loop-label", "text-anchor": "middle" }, svg,
                        `× ${state.loopcount} (loop to ${state.loopto})`);
                }
                // keep the tile size of a 1000-unit drawing; wider drawings scroll (overflow-x on .cs-flow)
                const scale = Math.max(600, box.clientWidth || 1000) / 1000;
                svg.style.width = width > 1000 ? `${Math.round(width * scale)}px` : "100%";
                box.replaceChildren(svg);
                if (width > 1000 && selected >= 0) {
                    const target = boxes[selected];
                    if (target) box.scrollLeft = Math.max(0, (target.x + target.width / 2) * scale - box.clientWidth / 2);
                }
            }

            // ---- Load / save ------------------------------------------------------------------
            const xmlEscape = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
            const childText = (parent, name) => parent?.getElementsByTagName(name)[0]?.textContent ?? "";

            function loadChainset(text, fileName) {
                const doc = new DOMParser().parseFromString(text, "application/xml");
                const root = doc.documentElement;
                if (doc.getElementsByTagName("parsererror").length || root.tagName !== "chainset") {
                    throw new Error("Not a chainset XML (root <chainset> expected).");
                }
                const metadata = root.getElementsByTagName("metadata")[0];
                const desc = root.getElementsByTagName("desc")[0];
                const toInt = value => { const number = parseInt(value, 10); return Number.isFinite(number) && number >= 0 ? number : 0; };
                state.name = String(fileName || "").replace(/\.xml$/i, "");
                state.configVersion = childText(metadata, "config_version") || "1.4.0.0";
                state.note = childText(desc, "note");
                state.autorun = childText(desc, "autorun").trim().toLowerCase() !== "false";
                state.loopto = toInt(childText(desc, "loopto"));
                state.loopcount = toInt(childText(desc, "loopcount"));
                const author = childText(metadata, "author");
                if (author) $("csAuthor").value = author;
                state.entries = [...root.getElementsByTagName("schedule")].map(node => ({
                    fileName: baseName(node.textContent.trim()),
                    path: node.textContent.trim(),
                    enabled: (node.getAttribute("isEnabled") || "true").toLowerCase() !== "false"
                }));
                selected = -1;
            }

            function entryPath(entry) {
                if (entry.path) return entry.path;
                const format = pathFormat();
                const folder = format.folder.trim().replace(/[\\/]+$/, "");
                return format.mode === "folder" && folder ? `${folder}\\${entry.fileName}` : entry.fileName;
            }

            function machineDate(date = new Date()) {
                const pad = value => String(value).padStart(2, "0");
                return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
            }

            // XML nach CHAINSET.XDR, eingerueckt mit Tabs wie die Dateien der Maschine.
            function buildChainsetXml(date = new Date()) {
                const author = $("csAuthor").value.trim();
                const schedulesXml = state.entries.length
                    ? `\t<schedules>\n${state.entries.map(entry => `\t\t<schedule isEnabled="${entry.enabled ? "true" : "false"}">${xmlEscape(entryPath(entry))}</schedule>`).join("\n")}\n\t</schedules>`
                    : "\t<schedules/>";
                return [
                    "<chainset>",
                    "\t<metadata>",
                    "\t\t<schema_version/>",
                    `\t\t<config_version>${xmlEscape(state.configVersion)}</config_version>`,
                    author ? `\t\t<author>${xmlEscape(author)}</author>` : "\t\t<author/>",
                    `\t\t<date>${machineDate(date)}</date>`,
                    "\t\t<signature/>",
                    "\t</metadata>",
                    "\t<desc>",
                    state.note ? `\t\t<note>${xmlEscape(state.note)}</note>` : "\t\t<note/>",
                    `\t\t<autorun>${state.autorun ? "true" : "false"}</autorun>`,
                    `\t\t<loopto>${state.loopto}</loopto>`,
                    `\t\t<loopcount>${state.loopcount}</loopcount>`,
                    "\t</desc>",
                    schedulesXml,
                    "</chainset>"
                ].join("\n");
            }

            function saveWarnings() {
                const list = schedules();
                const warnings = [];
                if (!state.entries.length) warnings.push("The chainset is empty.");
                if (state.entries.length && state.loopto >= state.entries.length) warnings.push(`Loop to ${state.loopto} is outside the chainset.`);
                const missing = state.entries.filter(entry => !findSchedule(list, entry.fileName));
                if (missing.length) warnings.push(`Not loaded in the Schedule Editor: ${missing.map(entry => entry.fileName).join(", ")}.`);
                const unsaved = state.entries.map(entry => findSchedule(list, entry.fileName)).filter(schedule => schedule?.unsaved);
                if (unsaved.length) warnings.push(`Not downloaded from the Schedule Editor yet (Batch Save): ${[...new Set(unsaved.map(schedule => schedule.name))].join(", ")}.`);
                const mismatch = editorApi()?.trackDiameterMismatch();
                if (mismatch) warnings.push(`Different track diameters: ${mismatch.deviating.join(", ")} (others ${mismatch.reference}).`);
                return warnings;
            }

            function saveChainset() {
                const warnings = saveWarnings();
                if (warnings.length && !window.confirm(`${warnings.join("\n")}\n\nSave the chainset anyway?`)) {
                    status("Chainset not saved.");
                    return;
                }
                const name = (state.name.trim() || "0001-Chainset").replace(/\.xml$/i, "");
                state.name = name;
                const blob = new Blob([buildChainsetXml()], { type: "application/xml" });
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `${name}.xml`;
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 1000);
                status(`Chainset ${name}.xml saved (${state.entries.length} schedule(s)).`);
                render();
            }

            // ---- Wiring ------------------------------------------------------------------------
            $("csAddAllBtn").onclick = () => {
                schedules().forEach(schedule => state.entries.push({ fileName: schedule.name, path: null, enabled: true }));
                render();
            };
            $("csNewBtn").onclick = () => {
                if (state.entries.length && !window.confirm("Discard the current chainset?")) return;
                Object.assign(state, { name: "", configVersion: "1.4.0.0", note: "", autorun: true, loopto: 0, loopcount: 0, entries: [] });
                selected = -1;
                render();
                status("New chainset.");
            };
            $("csOpenBtn").onclick = () => $("csFileInput").click();
            $("csFileInput").onchange = async event => {
                const file = event.target.files[0];
                event.target.value = "";
                if (!file) return;
                try {
                    loadChainset(await file.text(), file.name);
                    const missing = state.entries.filter(entry => !findSchedule(schedules(), entry.fileName)).length;
                    status(`Chainset ${file.name} loaded: ${state.entries.length} schedule(s)${missing ? `, ${missing} not loaded in the Schedule Editor` : ""}.`);
                } catch (error) {
                    status(`Chainset not loaded: ${error.message}`);
                }
                render();
            };
            $("csSaveBtn").onclick = saveChainset;
            $("csName").oninput = () => { state.name = $("csName").value; };
            $("csAutorun").onchange = () => { state.autorun = $("csAutorun").checked; render(); };
            $("csLoopTo").onchange = () => { state.loopto = Number($("csLoopTo").value) || 0; render(); };
            $("csLoopCount").onchange = () => {
                const value = parseInt($("csLoopCount").value, 10);
                state.loopcount = Number.isFinite(value) && value >= 0 ? value : 0;
                render();
            };
            $("csNote").oninput = () => { state.note = $("csNote").value; };
            const author = $("csAuthor");
            try { author.value = localStorage.getItem(AUTHOR_KEY) || ""; } catch (error) { /* ignore */ }
            author.oninput = () => { try { localStorage.setItem(AUTHOR_KEY, author.value); } catch (error) { /* ignore */ } };
            const savePathFormat = () => {
                try { localStorage.setItem(PATH_KEY, JSON.stringify({ mode: $("csPathMode").value, folder: $("csPathFolder").value })); } catch (error) { /* ignore */ }
                renderSettings();
            };
            $("csPathMode").onchange = savePathFormat;
            $("csPathFolder").onchange = savePathFormat;
            window.addEventListener("suite-show", render);
            window.addEventListener("storage", event => { if (event.key === PATH_KEY) renderSettings(); });

            // New chainset from a list of schedule file names (used by the Weld Cross-Section app).
            function setSequence(fileNames, { note = "", loopto = 0, loopcount = 0 } = {}) {
                if (state.entries.length && !window.confirm("Replace the current chainset?")) return false;
                Object.assign(state, {
                    name: "", configVersion: "1.4.0.0", note, autorun: true,
                    loopto: Math.max(0, Math.min(fileNames.length - 1, loopto | 0)), loopcount: Math.max(0, loopcount | 0),
                    entries: fileNames.map(fileName => ({ fileName, path: null, enabled: true }))
                });
                selected = -1;
                render();
                status(`Chainset created from the weld cross-section: ${fileNames.length} entries.`);
                return true;
            }

            // For tests and debugging
            window.ChainsetEditor = { state, buildChainsetXml, loadChainset, render, setSequence };
            render();
        })();
