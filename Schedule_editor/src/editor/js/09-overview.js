        /* PROGRAM OVERVIEW (PDF) */
        // Druckansicht aller geladenen Dateien: hervorgehobene (★) Global- und Segmentwerte, Heat-Input-Diagramm
        // mit Tabelle und alle Overrides. Speichern als PDF ueber den Druckdialog des Browsers.
        function escapeHtml(text) {
            return String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        }

        function directChildValue(node, key) {
            const child = node ? [...node.children].find(element => element.tagName === key) : null;
            return child ? child.textContent.trim() : null;
        }

        // Zahl und Einheit trennen: die Einheit steht in der Uebersicht nur im Tabellenkopf.
        function overviewValue(key, value, format = formatComparisonValue) {
            if (value === null || value === undefined) return { text: "–", unit: "" };
            if (value === "∞") return { text: "∞", unit: "" };   // segment_time bei mode = 2 (manual stop)
            const formatted = String(format(key, value));
            const match = /^(-?[\d.,]+)\s+(\S.*)$/.exec(formatted);
            return match ? { text: match[1], unit: match[2] } : { text: formatted, unit: "" };
        }

        // Einheitlicher Schedule-Name in allen Tabellen: Dateiname ohne .xml, bei mehreren Segmenten „ · S2“.
        function overviewScheduleName(file, segmentIndex) {
            const name = file.name.replace(/\.xml$/i, "");
            return file.sections.segments.length > 1
                ? `${name} · S${segmentDisplayNumber(file.sections.segments[segmentIndex], segmentIndex)}` : name;
        }

        // Tabelle Parameter × Spalten; bei vielen Spalten in mehrere Bloecke aufgeteilt. rows: Schluessel oder
        // { group: "Titel" } fuer eine Gruppenzeile. Zeilen mit ueberall gleichem Wert erscheinen grau.
        function overviewMatrix(rows, columns, valueOf, maxColumns = 8, format = (key, value) => formatComparisonValue(key, value)) {
            if (!rows.some(row => typeof row === "string") || !columns.length) return '<p class="muted">No values.</p>';
            let html = "";
            for (let start = 0; start < columns.length; start += maxColumns) {
                const chunk = columns.slice(start, start + maxColumns);
                html += '<table class="matrix"><thead><tr><th>Parameter</th>'
                    + chunk.map(column => `<th class="num">${escapeHtml(column.label)}</th>`).join("") + "</tr></thead><tbody>";
                rows.forEach(row => {
                    if (typeof row !== "string") {
                        html += `<tr class="group"><td colspan="${chunk.length + 1}">${escapeHtml(row.group)}</td></tr>`;
                        return;
                    }
                    const values = chunk.map(column => valueOf(column, row));
                    const cells = values.map(value => overviewValue(row, value, format));
                    const unit = cells.find(cell => cell.unit)?.unit || "";
                    html += `<tr><td class="key">${escapeHtml(row)}${unit ? ` <small>${escapeHtml(unit)}</small>` : ""}</td>`
                        + cells.map(cell => `<td class="num">${escapeHtml(cell.text)}</td>`).join("") + "</tr>";
                });
                html += "</tbody></table>";
            }
            return html;
        }

        // Segmente als Tabelle: je Schedule/Segment eine Zeile, die Werte als Spalten unter Gruppenkoepfen
        // (Strom P/B, Spannung P/B, …). Bei vielen Spalten wird an Gruppengrenzen in mehrere Tabellen geteilt.
        // Spalten mit ueberall gleichem Wert erscheinen grau.
        function overviewSegmentTable(rows, segments, valueOf, maxColumns = 14) {
            const groups = [];
            rows.forEach(row => {
                if (typeof row !== "string") groups.push({ title: row.group, keys: [] });
                else if (groups.length) groups[groups.length - 1].keys.push(row);
                else groups.push({ title: "", keys: [row] });
            });
            const filled = groups.filter(group => group.keys.length);
            if (!filled.length || !segments.length) return '<p class="muted">No values.</p>';
            const tag = (key, group) => {
                const match = /^(pri|bkg)_(.+?)(\d*)$/.exec(key);
                if (match && group.title !== "Further values") return `${match[1] === "pri" ? "P" : "B"}${match[3]}`;
                return { indwell: "In", excursion: "Exc", outdwell: "Out" }[key] || key;
            };
            // Gruppen zu Tabellen zusammenfassen (hoechstens maxColumns Wertespalten; eine grosse Gruppe bleibt ganz)
            const chunks = [];
            filled.forEach(group => {
                const last = chunks[chunks.length - 1];
                if (last && last.reduce((sum, item) => sum + item.keys.length, 0) + group.keys.length <= maxColumns) last.push(group);
                else chunks.push([group]);
            });
            return chunks.map(chunk => {
                const keys = chunk.flatMap(group => group.keys.map(key => ({ key, group, first: group.keys[0] === key })));
                const values = segments.map(segment => keys.map(({ key }) => valueOf(segment, key)));
                const cells = values.map(row => row.map((value, index) => overviewValue(keys[index].key, value)));
                const units = keys.map((_, index) => cells.map(row => row[index].unit).find(Boolean) || "");
                // Einheit der Gruppe: eine gemeinsame Einheit ersetzt die im Titel; ohne Einheit bleibt der Titel
                // (Standardeinheit, z. B. „Current (A)“); gemischt steht sie je Spalte unter dem Kopf.
                const groupInfo = new Map(chunk.map(group => {
                    const groupUnits = keys.map((item, index) => (item.group === group ? units[index] : null)).filter(unit => unit !== null);
                    const shared = groupUnits.every(unit => unit === groupUnits[0]) ? groupUnits[0] : null;
                    const plain = group.title.replace(/\s*\([^)]*\)$/, "");
                    return [group, { title: shared ? `${plain} (${shared})` : shared === "" ? group.title : plain, perColumn: shared === null }];
                }));
                const head = '<tr><th rowspan="2">Schedule</th>'
                    + chunk.map(group => `<th class="num sep group-head" colspan="${group.keys.length}">${escapeHtml(groupInfo.get(group).title)}</th>`).join("") + "</tr><tr>"
                    + keys.map(({ key, group, first }, index) => `<th class="num${first ? " sep" : ""}" title="${escapeHtml(key)}">${escapeHtml(tag(key, group))}`
                        + `${groupInfo.get(group).perColumn && units[index] ? `<br><small>${escapeHtml(units[index])}</small>` : ""}</th>`).join("") + "</tr>";
                const body = segments.map((segment, row) => `<tr><td class="schedule">${escapeHtml(segment.label)}</td>`
                    + keys.map(({ first }, index) => `<td class="num${first ? " sep" : ""}">${escapeHtml(cells[row][index].text)}</td>`).join("") + "</tr>").join("");
                return `<table class="segments"><thead>${head}</thead><tbody>${body}</tbody></table>`;
            }).join("");
        }

        // Segmentfelder in Gruppen (Strom, Spannung, Vorschub, Draht, Pendeln, weitere) mit Gruppenzeilen.
        function overviewSegmentRows(keys) {
            const groups = [
                ["Current (A)", key => /^(pri|bkg)_amp$/.test(key)],
                ["Voltage / AHC (V)", key => /^(pri|bkg)_ahc$/.test(key)],
                ["Travel speed (in/min)", key => /^(pri|bkg)_travel$/.test(key)],
                ["Wire feed (in/min)", key => /^(pri|bkg)_wire2?$/.test(key)],
                ["Oscillation (s)", key => /^(indwell|excursion|outdwell)$/.test(key)]
            ];
            const rows = [];
            const used = new Set();
            groups.forEach(([title, test]) => {
                const members = keys.filter(test);
                if (!members.length) return;
                rows.push({ group: title }, ...members);
                members.forEach(key => used.add(key));
            });
            const rest = keys.filter(key => !used.has(key));
            if (rest.length) rows.push({ group: "Further values" }, ...rest);
            return rows;
        }

        // WPS-Kopfdaten (141-m): Werkstoff, Rohr-Ø, Zusatz, Gase, Temperaturen, Position; nur gefuellte Felder.
        function buildOverviewWpsInfo() {
            const store = readWpsStore();
            const keys = store ? WPS_INFO_KEYS.filter(key => store.info[key]) : [];
            if (!keys.length) return "";
            const source = [store.wpsNumber ? `WPS ${store.wpsNumber}` : "", store.document ? `${store.document}${store.page ? `, page ${store.page}` : ""}` : ""].filter(Boolean).join(" · ");
            const rows = keys.map(key => `<tr><th class="info-label">${escapeHtml(WPS_INFO_FIELDS[key].label)}</th><td>${escapeHtml(store.info[key])}</td></tr>`).join("");
            return `<section class="block">
    <h2>WPS – key data (141-m)</h2>
    <div class="muted">${escapeHtml(source)}</div>
    <table class="wps-info"><tbody>${rows}</tbody></table>
    </section>`;
        }

        // WPS: Bereiche je Lage und Pruefung der Schedules (wie im Editor, Reiter WPS Import / Check).
        function buildOverviewWps(files) {
            const store = readWpsStore();
            if (!store || !store.rows.length) return "";
            const fields = WPS_FIELD_KEYS;
            const mean = store.checkMode === "mean";
            const results = files.map(file => wpsCheckFile(file, store)).filter(result => result.rows.length);
            const unassigned = files.filter(file => !store.rows.some(row => row.files.includes(fileTargetKey(file)))).map(fileShortLabel);
            const word = { ok: "OK", warn: "Override", fail: "Outside", off: "Off", na: "–" };
            const worst = list => (list.some(item => item.status === "fail") ? "fail" : list.some(item => item.status === "warn") ? "warn" : list.length ? "ok" : "na");
            // Spalten je Feld wie im Editor (P/B, In/Out oder ein Wert; Mittelwert-Modus fasst P/B zusammen)
            const fieldParts = key => (mean && WPS_CHECK_PARTS[key][0].part === "pri" ? [{ part: "mean", tag: "mean" }] : WPS_CHECK_PARTS[key]);
            let check = '<table class="wps check"><thead><tr><th rowspan="2">Schedule</th>'
                + fields.map(key => `<th colspan="${fieldParts(key).length}" class="num sep">${escapeHtml(WPS_FIELDS[key].label)} <small>${escapeHtml(WPS_FIELDS[key].unit)}</small></th>`).join("")
                + '<th rowspan="2">Status</th></tr><tr>'
                + fields.map(key => fieldParts(key).map((item, index) => `<th class="num${index === 0 ? " sep" : ""}"><small>${escapeHtml(item.tag)}</small></th>`).join("")).join("")
                + "</tr></thead><tbody>";
            store.rows.forEach(wpsRow => {
                const members = results.filter(result => result.rows[0] === wpsRow);
                if (!members.length) return;
                check += `<tr class="group"><td>${escapeHtml(wpsRow.label)}</td>`
                    + fields.map(key => {
                        const parts = fieldParts(key);
                        if (parts.length > 1 && parts.some(item => wpsRow[key][item.part])) {
                            return parts.map((item, index) => `<td class="num${index === 0 ? " sep" : ""} range">${escapeHtml(describeWpsRange(wpsPartRange(wpsRow[key], item.part), key))}</td>`).join("");
                        }
                        const marginText = key === "heat" && readHeatMargin().value ? `<br><small>margin ${escapeHtml(describeWpsRange(heatMarginRange(wpsRow[key]), key))}</small>` : "";
                        return `<td${parts.length > 1 ? ` colspan="${parts.length}"` : ""} class="num sep range">${escapeHtml(describeWpsRange(wpsRow[key], key))}${marginText}</td>`;
                    }).join("")
                    + '<td class="range">WPS range</td></tr>';
                members.forEach(result => {
                    result.entries.forEach(entry => {
                        const status = entry.disabled ? "off" : entry.status;
                        const name = overviewScheduleName(result.file, entry.segmentIndex);
                        const cell = (key, checks, span, separator) => (checks.length
                            ? `<td class="num ${separator ? "sep " : ""}is-${worst(checks)}"${span ? ` colspan="${span}"` : ""}>${escapeHtml(formatWpsNumber(checks[0].value, key))}</td>`
                            : `<td class="num${separator ? " sep" : ""}"${span ? ` colspan="${span}"` : ""}>–</td>`);
                        check += `<tr><td>${escapeHtml(name)}</td>`
                            + fields.map(key => {
                                const checks = entry.disabled ? [] : entry.values[key]?.checks || [];
                                return fieldParts(key).map((item, index) => cell(key, checks.filter(check => check.part === item.part), 0, index === 0)).join("");
                            }).join("")
                            + `<td class="status is-${status}">${word[status] || "–"}</td></tr>`;
                    });
                });
            });
            check += "</tbody></table>";
            const source = [store.wpsNumber ? `WPS ${store.wpsNumber}` : "", store.document ? `${store.document}${store.page ? `, page ${store.page}` : ""}` : ""].filter(Boolean).join(" · ");
            // Ein Block: die Bereiche je Lage stehen in den Gruppenzeilen der Pruefung.
            return `<section class="block">
    <h2>WPS – ranges and check</h2>
    <div class="muted">${escapeHtml(source)}${mean ? " · current, voltage, travel and wire checked as time-weighted mean" : ""}</div>
    ${results.length ? check : '<p class="muted">No loaded schedule is assigned to a WPS pass.</p>'}
    <p class="legend">P = primary, B = background${unassigned.length ? ` · not assigned to a WPS pass: ${escapeHtml(unassigned.join(", "))}` : ""}</p>
    </section>`;
        }

        function buildOverviewHeatChart(entriesByFile) {
            const holder = document.createElement("div");
            holder.style.cssText = "position:absolute;left:-10000px;top:0;width:1100px;";
            document.body.appendChild(holder);
            try {
                renderHeatInputChart(entriesByFile, holder);
                const svg = holder.querySelector("svg");
                if (!svg) return '<p class="muted">No segment with a valid heat input to chart.</p>';
                svg.querySelectorAll(".heat-hit").forEach(element => element.remove());
                svg.removeAttribute("height");
                svg.setAttribute("width", "100%");
                return svg.outerHTML;
            } finally {
                holder.remove();
            }
        }

        // Heat-Tabelle: Schedule, Nennwert, Bereich mit Overrides, Zielbereich (nur min – max), Status.
        // Strom und Vorschub stehen in der Segment-Tabelle, Margin und Limits im Kopf bzw. im Diagramm.
        function buildOverviewHeatTable(entriesByFile) {
            let html = '<table class="heat"><thead><tr><th>Schedule</th><th class="num">Heat input<br><small>kJ/mm</small></th>'
                + '<th class="num">Range with overrides<br><small>kJ/mm</small></th><th class="num">Target range<br><small>kJ/mm</small></th>'
                + "<th>Status</th></tr></thead><tbody>";
            entriesByFile.forEach(group => {
                const targetText = group.targets.map(target => `${target.min ?? "–"} – ${target.max ?? "–"}`).join(" · ") || "–";
                group.entries.forEach(entry => {
                    const { result } = entry;
                    const valid = !result.disabled && !result.error;
                    const status = result.disabled ? "Off" : result.error ? "Not calculable"
                        : entry.outside ? "Outside" : (group.limitLow !== null || group.limitHigh !== null || group.targets.length) ? "OK" : "–";
                    const color = SEGMENT_COLORS[entry.segmentIndex % SEGMENT_COLORS.length];
                    html += "<tr>"
                        + `<td><span class="swatch" style="background:${color}"></span>${escapeHtml(overviewScheduleName(group.file, entry.segmentIndex))}</td>`
                        + `<td class="num"><strong>${valid ? result.heatInput.toFixed(DISPLAY_DECIMALS) : "–"}</strong></td>`
                        + `<td class="num">${valid ? `${result.minHeatInput.toFixed(DISPLAY_DECIMALS)} – ${result.maxHeatInput.toFixed(DISPLAY_DECIMALS)}` : "–"}</td>`
                        + `<td class="num">${escapeHtml(targetText)}</td>`
                        + `<td class="status is-${status === "OK" ? "ok" : status === "Outside" ? "fail" : "na"}">${escapeHtml(status)}</td></tr>`;
                });
            });
            return html + "</tbody></table>";
        }

        // Overrides, aus denen calculateSegmentHeatInput den Min/Max-Bereich berechnet (gruppiert: Strom, Spannung, Bewegung),
        // dazu wire_max (WPS-Pruefung des Drahtvorschubs).
        const HEAT_INPUT_OVERRIDE_KEYS = ["pri_amp_max", "bkg_amp_max", "avc_override_max", "travel_max", "dwell_max", "excursion_max"];
        const OVERVIEW_OVERRIDE_KEYS = [...HEAT_INPUT_OVERRIDE_KEYS, "wire_max"];

        // Weld cross-section for the overview: drawing and table from the Weld Cross-Section app, when its checkbox
        // „Show in program overview“ is set (localStorage crossSectionInOverview). The app is started in the background
        // if needed. Returns null when not wanted or not available.
        async function crossSectionForOverview() {
            try { if (localStorage.getItem("crossSectionInOverview") !== "1") return null; } catch (error) { return null; }
            let apps = null;
            try { apps = window.parent?.SuiteApps || null; } catch (error) { apps = null; }
            if (!apps) return null;
            let win = apps.window("crosssection") || apps.start?.("crosssection");
            for (let attempt = 0; attempt < 80; attempt++) {
                try {
                    const api = win?.CrossSection;
                    if (api) return api.overviewExport();
                } catch (error) { /* not ready */ }
                await new Promise(resolve => setTimeout(resolve, 100));
                win = apps.window("crosssection");
            }
            return null;
        }

        function buildOverviewCrossSection(cross) {
            if (!cross) return "";
            return `<section class="block cross-section">
    <h2>Weld cross-section</h2>
    <div class="muted">${escapeHtml(cross.title)}</div>
    <div class="xs-svg">${cross.svg}</div>
    ${cross.table}
    </section>`;
        }

        // Notes (Hinweise) der Uebersicht: eine Liste fuer alle Naehte, im Dialog gepflegt, localStorage.
        // Eintrag { text, red }; rot = hervorgehobene Note (wie im Pruefplan).
        const OVERVIEW_NOTES_KEY = "scheduleEditorOverviewNotes";
        function readOverviewNotes() {
            try {
                const stored = JSON.parse(localStorage.getItem(OVERVIEW_NOTES_KEY) || "[]");
                return Array.isArray(stored) ? stored.filter(note => note && typeof note.text === "string").map(note => ({ text: note.text, red: Boolean(note.red) })) : [];
            } catch (error) { return []; }
        }

        function saveOverviewNotes(notes) {
            try { localStorage.setItem(OVERVIEW_NOTES_KEY, JSON.stringify(notes)); } catch (error) { /* ohne Speicher */ }
        }

        // machineNotes: Head und Track diameter (aus den Dateien) und die gewaehlten Hinweise der WPS stehen als erste
        // Notes, danach die eigenen.
        function buildOverviewNotes(notes, machineNotes = []) {
            const list = [...machineNotes.map(text => ({ text, red: false })), ...notes].filter(note => note.text.trim());
            if (!list.length) return "";
            return `
    <section class="block">
    <h2>Notes</h2>
    <table class="notes"><tbody>${list.map((note, index) => `<tr><td class="num note-number">${index + 1}</td><td class="note-text${note.red ? " note-red" : ""}">${escapeHtml(note.text.trim()).replace(/\n/g, "<br>")}</td></tr>`).join("")}</tbody></table>
    </section>
`;
        }

        function buildProgramOverviewHtml(seamName = "", preparedBy = "", crossSection = null) {
            // Logo aus dem Kopf des Editors (shared/logo.svg), damit die Pfade nur einmal existieren
            const suiteLogo = document.querySelector(".editor-brand .suite-logo")?.outerHTML || "";
            const seam = String(seamName || "").trim();
            const author = String(preparedBy || "").trim();
            const files = loadedFiles;
            // Ziel-Bereiche aus der WPS: im Diagramm ohne WPS-Nummer (steht im Kopf), damit die Beschriftung passt.
            const wpsStore = readWpsStore();
            const targets = readHeatInputTargets().map(target => (target.source === "wps"
                ? { ...target, name: target.name.replace(/^WPS\s+/, "").replace(wpsStore?.wpsNumber ? `${wpsStore.wpsNumber} ` : "\u0000", "").trim() || target.name }
                : target));
            const fileColumns = files.map(file => ({ label: fileShortLabel(file), file }));
            const keysOf = node => node ? [...node.children].map(child => child.tagName) : [];
            const unionKeys = list => [...new Set(list.flat())];

            // Global: hervorgehobene Werte (★)
            const globalKeys = unionKeys(files.map(file => keysOf(file.sections.global))).filter(key => importantFields.has(key));
            // Segmente: die Feldgruppen der Segmentansicht, danach weitere hervorgehobene (★) Werte; in Gruppen mit Titel.
            const presentSegmentKeys = unionKeys(files.map(file => file.sections.segments.flatMap(keysOf)));
            const groupedSegmentKeys = segmentColumns.flat().filter(key => presentSegmentKeys.includes(key));
            const segmentKeys = [...groupedSegmentKeys,
                ...presentSegmentKeys.filter(key => importantFields.has(key) && !groupedSegmentKeys.includes(key))];
            const segmentColumnsList = files.flatMap(file => file.sections.segments.map((segment, index) => ({
                label: overviewScheduleName(file, index), segment
            })));
            const presentOverrideKeys = unionKeys(files.map(file => keysOf(file.sections.overrides)));
            const overrideKeys = OVERVIEW_OVERRIDE_KEYS.filter(key => presentOverrideKeys.includes(key));
            const entriesByFile = files.map((file, fileIndex) => ({ ...heatInputCheck(file, targets), fileIndex }));
            const schema = getActiveXdr();
            const now = new Date();
            const versions = [...new Set(files.map(file => getFileVersion(file).version || "–"))];
            const trackMismatch = trackDiameterMismatch(files);
            const trackLabels = files.map(file => trackDiameterOf(file)).filter(entry => entry.key !== "–");
            const trackText = trackMismatch ? trackMismatch.reference : trackLabels[0]?.label || "";
            const headOf = file => file.xml.documentElement.getAttribute("head") || "–";
            const headCounts = new Map();
            files.forEach(file => headCounts.set(headOf(file), (headCounts.get(headOf(file)) || 0) + 1));
            const heads = [...headCounts.entries()].sort((a, b) => b[1] - a[1]).map(entry => entry[0]);
            const machineNotes = [heads.length && !(heads.length === 1 && heads[0] === "–") ? `Head ${heads.join(" / ")}` : "",
                trackText ? `Track diameter ${trackText.replace(/^(\S+)/, "$1 mm")}` : ""].filter(Boolean);
            const warnings = [
                trackMismatch ? `Track diameter differs: ${trackMismatch.deviating.map(entry => `${entry.label} in ${overviewScheduleName(entry.file)}`).join(", ")} – ${trackMismatch.reference} in most files.` : "",
                heads.length > 1 ? `Head differs: ${files.filter(file => headOf(file) !== heads[0]).map(file => `${headOf(file)} in ${overviewScheduleName(file)}`).join(", ")} – ${heads[0]} in most files.` : ""
            ].filter(Boolean);
            const metaLines = [author ? `Prepared by ${author}` : "", now.toLocaleString(),
                [schema ? `Schema v${schema.version}` : "", versions.some(version => version !== "–") ? `files ${versions.map(version => `v${version}`).join(" / ")}` : ""].filter(Boolean).join(" · "),
                wpsStore?.wpsNumber ? `WPS ${wpsStore.wpsNumber}` : ""].filter(Boolean);
            const percent = (key, value) => String(Number(Number(value).toFixed(DISPLAY_DECIMALS)));

            return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>${seam ? `${escapeHtml(seam)} – program overview` : `Program overview – ${escapeHtml(now.toLocaleDateString())}`}</title>
<style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 18px; background: #f4f1ec; color: #1d1a17; font: 11px/1.4 -apple-system, "Segoe UI", Arial, sans-serif; }
    .toolbar { position: sticky; top: 0; display: flex; gap: 8px; justify-content: flex-end; padding: 8px 0 12px; background: #f4f1ec; }
    .toolbar button { padding: 7px 14px; border: 1px solid #805236; border-radius: 7px; background: #fff; color: #9a4a12; font-weight: 600; cursor: pointer; }
    .toolbar button.primary { background: #f28a3d; border-color: #d9702c; color: #24150d; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #f28a3d; padding-bottom: 6px; margin-bottom: 12px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .xs-svg svg { display: block; width: 100%; max-height: 120mm; height: auto; margin: 6px 0; background: #fff; }
    .xs-swatch { display: inline-block; width: 12px; height: 9px; margin-right: 5px; border-radius: 2px; vertical-align: middle; }
    .cross-section table.xs-legend { width: auto; min-width: 45%; }
    .brand .suite-logo { width: 34px; height: 34px; flex: none; color: #d96f22; --logo-dot: #24150d; }
    h1 { margin: 0; font-size: 20px; } h1 span, .subtitle span { color: #d9702c; }
    .subtitle { margin-top: 2px; font-size: 13px; font-weight: 700; color: #3a322c; }
    h2 { margin: 20px 0 6px; font-size: 14px; color: #9a4a12; border-bottom: 1px solid #e0d6cc; padding-bottom: 3px; break-after: avoid; }
    .meta { text-align: right; color: #6b5f55; }
    .muted, small { color: #6b5f55; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; background: #fff; break-inside: avoid; page-break-inside: avoid; }
    thead { display: table-header-group; }
    section.block { break-inside: avoid; page-break-inside: avoid; }
    tr.group { break-after: avoid; page-break-after: avoid; }
    th, td { padding: 3px 7px; border-bottom: 1px solid #ece3da; text-align: left; vertical-align: top; }
    /* Einheitlich: Spaltenlinien, Zebra-Streifen (Klasse alt, nach jeder Gruppenzeile neu), Einheiten nur im Kopf */
    th + th, td + td { border-left: 1px solid #ece3da; }
    tbody tr.alt td { background: #f5f1ec; }
    td.sep, th.sep { border-left: 1px solid #cdbcad; }
    th { background: #f6ebe1; font-weight: 700; border-bottom: 1px solid #d8c8b9; vertical-align: bottom; }
    tr { break-inside: avoid; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    td.key { font-family: Consolas, monospace; white-space: nowrap; }
    .sep { border-left: 1px solid #e0d6cc; }
    /* Tabellen: immer schwarze Schrift (Kopf, Einheiten, Gruppenzeilen); nur Status rot/gelb */
    table, table small { color: #000; }
    tr.group td { padding-top: 7px; background: #faf4ee; font-weight: 700; border-top: 1px solid #d8c8b9; }
    tr.group td.range { font-weight: 600; }
    table.segments th.group-head { text-align: center; }
    table.notes td.note-number { width: 34px; text-align: center; font-weight: 700; }
    table.notes td.note-text.note-red { color: #c4161c; }
    table.segments td.schedule { white-space: nowrap; font-weight: 700; }
    table.wps-info th.info-label { width: 170px; vertical-align: top; border-bottom-color: #ece3da; }
    .is-warn { color: #a15c07; font-weight: 700; }
    .is-fail { color: #b42318; font-weight: 700; }
    td.status { white-space: nowrap; font-weight: 700; }
    .swatch { display: inline-block; width: 9px; height: 9px; margin-right: 5px; border-radius: 50%; vertical-align: middle; }
    .chart { background: #fff; border: 1px solid #e3d9cf; padding: 6px; break-inside: avoid; }
    .chart svg { display: block; width: 100%; height: auto; }
    .chart text { font-family: -apple-system, "Segoe UI", Arial, sans-serif; }
    .heat-grid { stroke: #e6ded6; stroke-width: 1; } .heat-axis { stroke: #b9a99b; stroke-width: 1; }
    .heat-tick, .heat-limit-label, .heat-column-note { fill: #5f544b; font-size: 11px; }
    .heat-limit { stroke: #6b5f55; stroke-width: 1.5; stroke-dasharray: 5 4; }
    .heat-range { opacity: 0.55; } .heat-nominal { stroke: #fff; stroke-width: 2; }
    .heat-column.is-outside .heat-range { stroke: #b42318; stroke-width: 2; } .heat-column.is-outside .heat-nominal { stroke: #b42318; }
    .heat-target-line { stroke: #d92d20; stroke-width: 2; }
    .heat-target-band { fill: #2f9e6e; fill-opacity: 0.1; }
    .heat-margin-line { stroke: #d9a400; stroke-width: 2; stroke-dasharray: 5 3; }
    .heat-margin-label { fill: #9a7400; font-size: 10px; font-weight: 700; }
    .heat-target-label, .heat-group-label, .heat-warning { fill: #1d1a17; font-size: 11px; font-weight: 700; }
    .heat-group-divider { stroke: #b9a99b; stroke-dasharray: 2 3; }
    .legend { margin: 2px 0 0; color: #6b5f55; }
    .page-break { break-before: page; }
    /* Browser lassen Hintergruende beim Drucken weg (Zebra, Farbfelder, Tabellenkopf): erzwingen */
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    @media print { body { background: #fff; padding: 0; } .toolbar { display: none; } }
</style></head>
<body>
    <div class="toolbar"><button class="primary" onclick="window.print()">Print / Save as PDF</button><button onclick="window.close()">Close</button></div>
    <header>
        <div class="brand">${suiteLogo}<div>${seam ? `<h1>${escapeHtml(seam)}</h1><div class="subtitle">Program overview <span>· ${files.length} file(s)</span></div>` : `<h1>Program overview <span>· ${files.length} file(s)</span></h1>`}
            </div></div>
        <div class="meta">${metaLines.map(escapeHtml).join("<br>")}</div>
    </header>

${warnings.map(text => `    <p class="legend is-fail">${escapeHtml(text)}</p>`).join("\n")}

    <section class="block">
    <h2>Segments – main values</h2>
    ${overviewSegmentTable(overviewSegmentRows(segmentKeys), segmentColumnsList, (column, key) => (key === "segment_time" && segmentIsManualStop(column.segment) ? "∞" : directChildValue(column.segment, key)))}
    <p class="legend">P = primary, B = background</p>
    </section>
${buildOverviewNotes(readOverviewNotes(), [...machineNotes, ...(wpsStore?.weldNotes || []).filter(note => note.use).map(note => note.text)])}
${globalKeys.length ? `
    <section class="block">
    <h2>Global – highlighted values</h2>
    ${overviewMatrix(globalKeys, fileColumns, (column, key) => directChildValue(column.file.sections.global, key))}
    </section>` : ""}

    <section class="block">
    <h2>Overrides (%)</h2>
    ${overviewMatrix(overrideKeys, fileColumns, (column, key) => directChildValue(column.file.sections.overrides, key), 10, percent)}
    </section>

    <section class="block">
    <h2>Heat input</h2>
    <div class="muted">${readHeatMargin().value ? `<strong>Safety margin ${escapeHtml(describeHeatMargin())}</strong> · Bar: min–max, dot: nominal, red: target range, yellow: safety margin` : "Bar: min–max, dot: nominal, red: target range"}</div>
    <div class="chart">${buildOverviewHeatChart(entriesByFile)}</div>
    ${buildOverviewHeatTable(entriesByFile)}
    </section>

    ${buildOverviewCrossSection(crossSection)}

    ${buildOverviewWpsInfo()}

    ${buildOverviewWps(files)}
    <script>
        // Zebra-Streifen in allen Tabellen; nach einer Gruppenzeile beginnt die Folge neu (weiss, grau, weiss …)
        document.querySelectorAll("tbody").forEach(body => {
            let index = 0;
            [...body.rows].forEach(row => {
                if (row.classList.contains("group")) { index = 0; return; }
                row.classList.toggle("alt", index++ % 2 === 1);
            });
        });
    <\/script>
</body></html>`;
        }

        // Vor dem Oeffnen nach dem Nahtnamen fragen (Ueberschrift der Uebersicht); der letzte Name wird vorgeschlagen.
        const OVERVIEW_SEAM_KEY = "scheduleEditorOverviewSeamName";
        const OVERVIEW_AUTHOR_KEY = "scheduleEditorOverviewPreparedBy";
        const preparedByInput = document.getElementById("preparedByInput");
        const overviewModal = document.getElementById("overviewModal");
        const seamNameInput = document.getElementById("seamNameInput");
        function openProgramOverview() {
            commitPendingEdit();
            if (!loadedFiles.length) {
                document.getElementById("status").textContent = "Please load at least one XML file for the program overview.";
                return;
            }
            let lastName = "";
            let lastAuthor = "";
            try {
                lastName = localStorage.getItem(OVERVIEW_SEAM_KEY) || "";
                lastAuthor = localStorage.getItem(OVERVIEW_AUTHOR_KEY) || "";
            } catch (error) { /* ohne Speicher */ }
            seamNameInput.value = lastName;
            preparedByInput.value = lastAuthor;
            renderOverviewNotesEditor(readOverviewNotes());
            const wpsStore = readWpsStore();
            const wpsNotes = (wpsStore?.weldNotes || []).filter(note => note.use).length;
            document.getElementById("overviewWpsNotesHint").textContent = wpsNotes
                ? `${wpsNotes} note(s) from the WPS${wpsStore.wpsNumber ? ` ${wpsStore.wpsNumber}` : ""} come before these (change them under Heat Input & WPS).`
                : "";
            openModal(overviewModal, seamNameInput);
            window.setTimeout(() => { seamNameInput.focus(); seamNameInput.select(); }, 60);
        }
        // Notes-Liste im Dialog: je Note Nummer, Text, „red“, Entfernen
        const overviewNotesList = document.getElementById("overviewNotesList");
        function renderOverviewNotesEditor(notes) {
            overviewNotesList.innerHTML = "";
            notes.forEach(note => addOverviewNoteRow(note));
        }
        function renumberOverviewNotes() {
            [...overviewNotesList.children].forEach((row, index) => { row.querySelector(".overview-note-number").textContent = `${index + 1}`; });
        }
        function addOverviewNoteRow(note = { text: "", red: false }) {
            const row = document.createElement("div");
            row.className = "overview-note-row";
            row.innerHTML = '<span class="overview-note-number"></span><textarea rows="1" maxlength="600" aria-label="Note text"></textarea>'
                + '<label class="overview-note-red" title="Highlight this note in red"><input type="checkbox"> red</label>'
                + '<button type="button" class="btn-secondary overview-note-remove" title="Remove note" aria-label="Remove note">✕</button>';
            const text = row.querySelector("textarea");
            const red = row.querySelector('input[type="checkbox"]');
            text.value = note.text;
            red.checked = note.red;
            text.classList.toggle("is-red", red.checked);
            red.addEventListener("change", () => text.classList.toggle("is-red", red.checked));
            row.querySelector(".overview-note-remove").addEventListener("click", () => { row.remove(); renumberOverviewNotes(); });
            overviewNotesList.appendChild(row);
            renumberOverviewNotes();
            return text;
        }
        function collectOverviewNotes() {
            return [...overviewNotesList.children].map(row => ({
                text: row.querySelector("textarea").value.trim(),
                red: row.querySelector('input[type="checkbox"]').checked
            })).filter(note => note.text);
        }
        document.getElementById("overviewAddNoteBtn").onclick = () => {
            const text = addOverviewNoteRow();
            overviewNotesList.scrollTop = overviewNotesList.scrollHeight;
            text.focus();
        };

        document.getElementById("overviewCancelBtn").onclick = () => closeModal(overviewModal);
        document.getElementById("overviewConfirmBtn").onclick = () => {
            const seamName = seamNameInput.value.trim();
            const preparedBy = preparedByInput.value.trim();
            try {
                localStorage.setItem(OVERVIEW_SEAM_KEY, seamName);
                localStorage.setItem(OVERVIEW_AUTHOR_KEY, preparedBy);
            } catch (error) { /* ohne Speicher */ }
            saveOverviewNotes(collectOverviewNotes());
            closeModal(overviewModal);
            showProgramOverview(seamName, preparedBy);
        };
        bindEnterToConfirm(seamNameInput, document.getElementById("overviewConfirmBtn"));
        bindEnterToConfirm(preparedByInput, document.getElementById("overviewConfirmBtn"));

        async function showProgramOverview(seamName, preparedBy) {
            // open the window right away (pop-up blockers), fill it once the cross-section is ready
            const overviewWindow = window.open("", "_blank");
            if (!overviewWindow) {
                document.getElementById("status").textContent = "Could not open the program overview. Please allow pop-ups for this page.";
                return;
            }
            const crossSection = await crossSectionForOverview();
            overviewWindow.document.open();
            overviewWindow.document.write(buildProgramOverviewHtml(seamName, preparedBy, crossSection));
            overviewWindow.document.close();
            overviewWindow.focus();
            document.getElementById("status").textContent = `Program overview of ${loadedFiles.length} file(s) opened – use "Print / Save as PDF".`;
        }
        document.getElementById("programOverviewBtn").onclick = openProgramOverview;

