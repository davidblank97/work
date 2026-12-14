        /* WPS IMPORT (digital PDF) + WPS CHECK */
        // Liest die Parametertabelle einer WPS (digitale PDF, Textebene ueber pdf.js – kein OCR) und
        // speichert je Lage die Bereiche fuer Strom, Spannung, Vorschub, Draht und Heat Input.
        // Der Heat-Input-Bereich wird als Ziel-Bereich (source "wps") uebernommen; "WPS Check" prueft
        // alle Segmente der geladenen Dateien gegen die Bereiche.
        const WPS_STORE_KEY = "scheduleEditorWpsRanges";
        const WPS_PASS_TYPES = ["Root", "Hot pass", "Fill", "Comp", "Cap", "Other"];
        // Felder mit Ziel-Einheit und Umrechnung (Faktor auf die Ziel-Einheit) je erkannter Einheit.
        const WPS_FIELDS = {
            current: { label: "Current", unit: "A", units: {} },
            voltage: { label: "Voltage", unit: "V", units: {} },
            travel: { label: "Travel speed", unit: "mm/min", units: { "mm/min": 1, "cm/min": 10, "m/min": 1000, "mm/s": 60, "cm/s": 600, "in/min": 25.4, "ipm": 25.4 } },
            wire: { label: "Wire feed", unit: "cm/min", units: { "cm/min": 1, "m/min": 100, "mm/min": 0.1, "mm/s": 6, "in/min": 2.54, "ipm": 2.54 } },
            heat: { label: "Heat input", unit: "kJ/mm", units: { "kj/mm": 1, "kj/cm": 0.1, "j/mm": 0.001, "kj/in": 1 / 25.4 } }
        };
        WPS_FIELDS.dwell = { label: "Dwell", unit: "s", units: {} };
        WPS_FIELDS.excursion = { label: "Excursion", unit: "s", units: {} };
        const WPS_FIELD_KEYS = ["current", "voltage", "travel", "wire", "dwell", "excursion", "heat"];
        // Pruefspalten je Feld: Teilbereich (part), Schedule-Feld, Faktor in die WPS-Einheit, Override, Kurzzeichen.
        const WPS_CHECK_PARTS = {
            current: [{ part: "pri", key: "pri_amp", override: "pri_amp_max", tag: "P" }, { part: "bkg", key: "bkg_amp", override: "bkg_amp_max", tag: "B" }],
            voltage: [{ part: "pri", key: "pri_ahc", override: "avc_override_max", tag: "P" }, { part: "bkg", key: "bkg_ahc", override: "avc_override_max", tag: "B" }],
            travel: [{ part: "pri", key: "pri_travel", override: "travel_max", tag: "P", factor: 25.4 }, { part: "bkg", key: "bkg_travel", override: "travel_max", tag: "B", factor: 25.4 }],
            wire: [{ part: "pri", key: "pri_wire", override: "wire_max", tag: "P", factor: 2.54 }, { part: "bkg", key: "bkg_wire", override: "wire_max", tag: "B", factor: 2.54 }],
            dwell: [{ part: "in", key: "indwell", override: "dwell_max", tag: "In" }, { part: "out", key: "outdwell", override: "dwell_max", tag: "Out" }],
            excursion: [{ part: "", key: "excursion", override: "excursion_max", tag: "" }],
            heat: [{ part: "", key: null, override: null, tag: "nominal" }]
        };
        const WPS_SUB_PARTS = ["pri", "bkg", "in", "out"];
        const WPS_PART_TAGS = { pri: "P", bkg: "B", in: "In", out: "Out" };
        // Kopfdaten der WPS fuer den mechanisierten Prozess (141-m), Reihenfolge = Anzeige. pattern: Beschriftung im
        // Kopf (deutsch/englisch, beide Layouts); Felder ohne pattern kommen aus den Lagenspalten bzw. Laufzeilen.
        const WPS_INFO_FIELDS = {
            revision: { label: "Revision", pattern: /^(rev\.?|revision|revisionsstand)\s*:?$/i },
            material: { label: "Base material", pattern: /^(werkstoff|grundwerkstoff|material|base material|parent material) ?[12]?\s*:?$/i },
            diameter: { label: "Pipe Ø", pattern: /^(durchmesser|diameter|diameter range ?ø?|(au(ß|ss)en|rohr)durchmesser|outside diameter|pipe diameter)\s*:?$/i },
            thickness: { label: "Wall / weld thickness", pattern: /^(nahtdicke|wanddicke|weld thickness|wall thickness|(material )?thickness range)\s*:?$/i },
            filler: { label: "Filler metal", pattern: /^(manufacturer|designation)( \((fill\/cap|fill|cap)\))?\s*:?$/i },
            fillerDiameter: { label: "Filler Ø" },
            shieldingGas: { label: "Shielding gas", pattern: /^(shielding type|shielding gas|schutzgas)\s*:?$/i },
            backingGas: { label: "Backing gas", pattern: /^(purging type|purge gas|backing gas|sp(ü|ue)lgas|formiergas|wurzelschutz)\s*:?$/i },
            preheat: { label: "Preheat", pattern: /^(vorw(ä|ae)rmtemperatur:?( ?t ?p)?|preheat(ing)?( temperature| temp\.?| min\.?)?)\s*:?$/i },
            interpass: { label: "Interpass", pattern: /^(zwischenlagentemp\w*\.?:?( ?t)?|inter ?-?pass( temperature| temp\.?| max\.?)?)\s*:?$/i },
            position: { label: "Welding position", pattern: /^(schwei(ß|ss)position|welding position|position)\s*:?$/i }
        };
        const WPS_INFO_KEYS = Object.keys(WPS_INFO_FIELDS);
        // Beschriftungen anderer Kopf-Felder: hier endet ein Wert in derselben Zeile.
        const WPS_INFO_STOP = /^(fillet|transfer mode|deposited|flow rate|application|control|soak|rate of|method|spec\b|post-heating|nozzle|technique|run width|tungsten|backing\b|gouging|stick-out|joint type|process|w\d\.?-?gr|mat\.? ?\d-?gr)/i;
        let wpsDraft = null;          // eingelesene, noch nicht uebernommene WPS
        let pdfJsPromise = null;

        function readWpsStore() {
            const stored = readStoredJson(WPS_STORE_KEY, null);
            if (!stored || typeof stored !== "object" || !Array.isArray(stored.rows)) return null;
            const rows = stored.rows.map(normalizeWpsRow);
            // Fruehere Versionen speicherten den Drahtvorschub in m/min -> cm/min
            if (stored.wireUnit !== "cm/min") {
                const scale = range => ["min", "max"].forEach(bound => { if (range && range[bound] !== null) range[bound] = Number((range[bound] * 100).toPrecision(6)); });
                rows.forEach(row => { scale(row.wire); scale(row.wire.pri); scale(row.wire.bkg); });
            }
            return { ...stored, wireUnit: "cm/min", checkMode: stored.checkMode === "mean" ? "mean" : "separate", rows, info: normalizeWpsInfo(stored.info), weldNotes: normalizeWpsWeldNotes(stored.weldNotes) };
        }

        // Hinweise aus der WPS (fuer die Notes der Programmuebersicht): { text, use }; use = in der Uebersicht zeigen.
        function normalizeWpsWeldNotes(list) {
            return (Array.isArray(list) ? list : [])
                .map(note => (typeof note === "string" ? { text: note, use: true } : { text: String(note?.text ?? ""), use: note?.use !== false }))
                .map(note => ({ text: note.text.replace(/[ \t]+/g, " ").trim(), use: note.use }))
                .filter(note => note.text);
        }

        // Kopfdaten: nur bekannte Felder, nur nicht leere Texte.
        function normalizeWpsInfo(info) {
            const result = {};
            WPS_INFO_KEYS.forEach(key => {
                const value = typeof info?.[key] === "string" ? info[key].replace(/\s+/g, " ").trim() : "";
                if (value) result[key] = value;
            });
            return result;
        }

        function saveWpsStore(store) {
            try { localStorage.setItem(WPS_STORE_KEY, JSON.stringify({ ...store, wireUnit: "cm/min" })); } catch (error) { console.warn("Could not store the WPS ranges.", error); }
        }

        // Bereich {min, max}; optional getrennt fuer Puls (pri) und Grund (bkg), z. B. Strom "B 140–250 / P 180–290".
        // min/max ist dann die Vereinigung beider Teilbereiche.
        function normalizeWpsRow(row) {
            const simple = value => ({
                min: Number.isFinite(value?.min) ? value.min : null,
                max: Number.isFinite(value?.max) ? value.max : null
            });
            const range = value => {
                const result = simple(value);
                WPS_SUB_PARTS.forEach(part => {
                    const sub = value?.[part] && simple(value[part]);
                    if (sub && (sub.min !== null || sub.max !== null)) result[part] = sub;
                });
                return result;
            };
            const result = {
                label: String(row?.label ?? ""),
                passType: WPS_PASS_TYPES.includes(row?.passType) ? row.passType : "Other",
                files: Array.isArray(row?.files) ? row.files.map(String) : []
            };
            WPS_FIELD_KEYS.forEach(key => { result[key] = range(row?.[key]); });
            return result;
        }

        // pdf.js aus dem eingebetteten Text starten (einmalig). Der Worker-Code laeuft im Haupt-Thread
        // (globalThis.pdfjsWorker), damit es offline und auch ueber file:// funktioniert.
        function loadPdfJs() {
            if (!pdfJsPromise) {
                pdfJsPromise = new Promise((resolve, reject) => {
                    try {
                        ["pdfjs-worker", "pdfjs"].forEach(name => {
                            const block = document.querySelector(`script[type="text/x-library"][data-library="${name}"]`);
                            if (!block) throw new Error(`Library ${name} is missing.`);
                            const script = document.createElement("script");
                            script.textContent = block.textContent;
                            document.head.appendChild(script);
                        });
                        const lib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
                        if (!lib || !globalThis.pdfjsWorker) throw new Error("pdf.js could not be started.");
                        resolve(lib);
                    } catch (error) {
                        pdfJsPromise = null;
                        reject(error);
                    }
                });
            }
            return pdfJsPromise;
        }

        // Textzeilen einer PDF: Textstuecke mit gleicher Hoehe (y) je Seite, nach x sortiert.
        async function readWpsPdf(file) {
            const lib = await loadPdfJs();
            const data = new Uint8Array(await file.arrayBuffer());
            const pdf = await lib.getDocument({ data, isEvalSupported: false, useSystemFonts: false }).promise;
            const lines = [];
            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
                const page = await pdf.getPage(pageNumber);
                const content = await page.getTextContent();
                const items = content.items
                    .filter(item => item.str && item.str.trim() !== "")
                    .map(item => ({ str: item.str.trim(), x: item.transform[4], y: item.transform[5], w: item.width || 0, h: Math.abs(item.transform[3]) || 8 }));
                items.sort((a, b) => b.y - a.y || a.x - b.x);
                const pageLines = [];
                items.forEach(item => {
                    const line = pageLines.find(candidate => Math.abs(candidate.y - item.y) <= Math.max(2, item.h * 0.35));
                    if (line) line.items.push(item);
                    else pageLines.push({ page: pageNumber, y: item.y, items: [item] });
                });
                pageLines.forEach(line => {
                    line.items.sort((a, b) => a.x - b.x);
                    // Aneinanderstossende Textstuecke zu Woertern zusammenfuegen ("1" "4" "0" "-" -> "140-"):
                    // manche PDFs speichern Zahlen Zeichen fuer Zeichen.
                    const merged = [];
                    line.items.forEach(item => {
                        const last = merged[merged.length - 1];
                        if (last && Math.abs(last.y - item.y) < 0.6 && item.x >= last.x && item.x - (last.x + last.w) <= 0.6) {
                            last.str += item.str;
                            last.w = item.x + item.w - last.x;
                        } else {
                            merged.push({ ...item });
                        }
                    });
                    line.items = merged;
                    line.text = line.items.map(item => item.str).join(" ");
                });
                lines.push(...pageLines);
            }
            await pdf.destroy();
            return lines;
        }

        function wpsNumberValue(text) {
            const value = Number(String(text).replace(/(\d),(\d)/g, "$1.$2"));
            return Number.isFinite(value) ? value : null;
        }

        // "120 – 150", "120-150", "120 … 150", "120 bis 150", "135 ± 15", "max. 1,2", "≤ 1,2", "min 80", "130"
        function parseWpsRange(text) {
            const value = String(text || "").replace(/(\d),(\d)/g, "$1.$2").replace(/\s+/g, " ").trim();
            if (!value) return null;
            const number = "(\\d+(?:\\.\\d+)?)";
            let match = value.match(new RegExp(`${number}\\s*±\\s*${number}`));
            if (match) return { min: +match[1] - +match[2], max: +match[1] + +match[2] };
            match = value.match(new RegExp(`${number}\\s*(?:-|–|—|\\.{2,3}|…|bis|to)\\s*${number}`, "i"));
            if (match) return { min: Math.min(+match[1], +match[2]), max: Math.max(+match[1], +match[2]) };
            match = value.match(new RegExp(`(?:max\\.?|≤|<=|<|höchstens|hoechstens)\\s*${number}`, "i"));
            if (match) return { min: null, max: +match[1] };
            match = value.match(new RegExp(`(?:min\\.?|≥|>=|>|mind\\.?|ab)\\s*${number}`, "i"));
            if (match) return { min: +match[1], max: null };
            match = value.match(new RegExp(`^${number}$`)) || value.match(new RegExp(`^${number}\\s*[a-z/%]*$`, "i"));
            if (match) return { min: +match[1], max: +match[1] };
            return null;
        }

        // Spaltenart aus dem (zusammengesetzten) Kopftext.
        function classifyWpsColumn(text) {
            const value = text.toLowerCase().replace(/-\s+/g, "").replace(/\s+/g, " ");
            if (/w(ä|ae)rmeeinbring|streckenenergie|heat ?input|energy ?input|arc energy/.test(value)) return "heat";
            if (/draht|wire/.test(value)) return /vorschub|geschw|feed|speed|m\/min/.test(value) ? "wire" : null;
            if (/\bwfs\b/.test(value)) return "wire";
            if (/\bdwell|haltez/.test(value)) return "dwell";
            if (/oscillation|excursion|weave/.test(value) && !/width|breite|ampl|\(mm\)/.test(value)) return "excursion";
            if (/^(process|prozess|verfahren)\b/.test(value)) return "process";
            if (/stromart|art des strom|polung|polarit|type of current|current type|kind of current/.test(value)) return null;
            if (/schwei(ß|ss)geschw|vorschub|travel|welding speed|geschwindigkeit/.test(value)) return "travel";
            if (/spannung|voltage|\bu\b ?\(?v\)?/.test(value)) return "voltage";
            if (/strom|current|\bi\b ?\(?a\)?|ampere|amperage/.test(value)) return "current";
            if (/^(size|durchmesser|diameter|ø)\b/.test(value)) return "size";
            if (/^(consumable|zusatz|schwei(ß|ss)zusatz|filler)/.test(value)) return "consumable";
            if (/raupe|lage|pass|run|layer|bead/.test(value)) return "pass";
            return null;
        }

        function detectWpsUnit(field, text) {
            const value = String(text).toLowerCase().replace(/\s*\/\s*/g, "/");
            // Einheit nicht als Teil einer anderen lesen ("m/min" in "cm/min"): kein Buchstabe davor.
            return Object.keys(WPS_FIELDS[field].units).find(unit => {
                const index = value.indexOf(unit);
                return index >= 0 && !/[a-z]/.test(value[index - 1] || "");
            }) || null;
        }

        function wpsPassType(text) {
            const value = String(text || "").toLowerCase();
            if (/wurzel|root/.test(value)) return "Root";
            if (/hot ?pass|hotpass|st(ü|ue)tz|zwischen/.test(value)) return "Hot pass";
            if (/ausgleich|comp/.test(value)) return "Comp";
            if (/deck|cap|wing/.test(value)) return "Cap";
            if (/f(ü|ue)ll|fill/.test(value)) return "Fill";
            return "Other";
        }

        // Zerlegt die Textzeilen in Kopffelder und die Parametertabelle (eine Zeile je Lage).
        // WPS-Formulare "quer" (z. B. Bilfinger/Liburdi-Vordruck): Lagen als Spalten (Wurzel-/Stuetzlage,
        // Fuellage, Decklage), Parameter als Zeilen mit je einer "min."- und "max."-Zeile. Ein Formular je Seite;
        // ein Dokument kann mehrere WPS enthalten. Uebernommen werden nur mechanisierte Prozesse (m-141 …),
        // wenn das Formular solche enthaelt.
        const WPS_FORM_LABELS = {
            current: /^(schwei(ß|ss)strom|weld(ing)? current)/i,
            voltage: /^(schwei(ß|ss)spannung|(arc )?voltage)/i,
            travel: /^(schwei(ß|ss)s?geschw|welding speed|travel speed)/i,
            wire: /^(drahtgeschw|drahtvorschub|wire (feed )?speed)/i,
            heat: /^(w(ä|ae)rmeeinbringung|streckenenergie|heat input)/i
        };
        function parseWpsForms(lines) {
            const pages = [...new Set(lines.map(line => line.page))];
            const forms = [];
            pages.forEach(pageNumber => {
                const items = lines.filter(line => line.page === pageNumber).flatMap(line => line.items);
                // Kopfzeile der Lagen: mindestens zwei Lagenbezeichnungen in einer Zeile, rechts der Beschriftungen.
                const passWord = /wurzel|st(ü|ue)tz|f(ü|ue)ll|deck|root|hot.?pass|fill|cap/i;
                const passItems = items.filter(item => item.x > 200 && passWord.test(item.str));
                const headerY = [...new Set(passItems.map(item => Math.round(item.y)))]
                    .sort((a, b) => b - a)
                    .find(y => passItems.filter(item => Math.abs(item.y - y) <= 2).length >= 2);
                if (headerY === undefined) return;
                const columns = passItems.filter(item => Math.abs(item.y - headerY) <= 2).sort((a, b) => a.x - b.x)
                    .map((item, index, list) => ({ label: item.str.trim(), left: item.x - 4, right: index + 1 < list.length ? list[index + 1].x - 4 : Infinity }));
                const inColumn = (item, column) => item.x >= column.left && item.x < column.right;
                const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
                // Prozess je Spalte (z. B. "141", "m-141") aus der naechsten Zeile mit Prozessnummern unter dem Kopf.
                const processItems = items.filter(item => /^m?-?\d{2,3}$/i.test(item.str.trim()) && item.y < headerY && item.y > headerY - 40 && item.x > 200);
                columns.forEach(column => {
                    column.process = processItems.filter(item => inColumn(item, column)).sort((a, b) => b.y - a.y || a.x - b.x)[0]?.str.trim() || "";
                });
                // Parameterzeilen: Beschriftung links, Zeilen "min." und "max." daneben, Werte in den Lagenspalten.
                const values = {};
                const units = {};
                Object.entries(WPS_FORM_LABELS).forEach(([field, pattern]) => {
                    const label = items.find(item => item.x < 170 && item.y < headerY && pattern.test(item.str.trim()));
                    if (!label) return;
                    const unitText = items.filter(item => item.x < 200 && near(item.y, label.y, 3)).map(item => item.str).join(" ");
                    units[field] = detectWpsUnit(field, unitText) || null;
                    const minMarker = items.find(item => /^min\.?$/i.test(item.str.trim()) && item.x > 140 && near(item.y, label.y, 3));
                    const maxMarker = minMarker && items.find(item => /^max\.?$/i.test(item.str.trim()) && item.x > 140 && item.y < minMarker.y - 3 && item.y > minMarker.y - 15);
                    const rowValue = (y, column) => items
                        .filter(item => near(item.y, y, 2) && inColumn(item, column) && wpsNumberValue(item.str.trim()) !== null)
                        .sort((a, b) => a.x - b.x)[0];
                    values[field] = columns.map(column => {
                        if (minMarker) {
                            const min = rowValue(minMarker.y, column);
                            const max = maxMarker ? rowValue(maxMarker.y, column) : null;
                            return { min: min ? wpsNumberValue(min.str.trim()) : null, max: max ? wpsNumberValue(max.str.trim()) : null };
                        }
                        const single = items.filter(item => near(item.y, label.y, 2) && inColumn(item, column)).map(item => item.str).join(" ");
                        return parseWpsRange(single) || { min: null, max: null };
                    });
                });
                // Pulszeiten: "Haltez. in / geschw. Rate / Haltez. Aussen" mit den Unterspalten dwell in / weave rate /
                // dwell out je Lage; dwell in/out -> Dwell (indwell/outdwell), weave rate -> Excursion.
                const dwellLabel = items.find(item => item.x < 170 && item.y < headerY && /^(haltez|dwell in)/i.test(item.str.trim()));
                if (dwellLabel) {
                    const subs = items.filter(item => item.x > 200 && near(item.y, dwellLabel.y, 4)
                        && /^(dwell in|weave rate|dwell out|haltez\.? ?(in|au(ß|ss)en)|geschw\.? ?rate)$/i.test(item.str.trim()));
                    const valueItems = items.filter(item => item.x > 200 && item.y < dwellLabel.y - 3 && item.y > dwellLabel.y - 16 && parseWpsRange(item.str));
                    const dwell = [];
                    const excursion = [];
                    columns.forEach(column => {
                        const own = subs.filter(sub => inColumn(sub, column));
                        const found = {};
                        valueItems.filter(item => inColumn(item, column)).forEach(item => {
                            const center = item.x + item.w / 2;
                            const sub = own.reduce((best, candidate) => (!best || Math.abs(candidate.x + candidate.w / 2 - center) < Math.abs(best.x + best.w / 2 - center) ? candidate : best), null);
                            if (!sub) return;
                            const kind = /out|au(ß|ss)en/i.test(sub.str) ? "out" : /weave|rate/i.test(sub.str) ? "exc" : "in";
                            found[kind] = parseWpsRange(item.str);
                        });
                        const parts = ["in", "out"].filter(kind => found[kind]);
                        const union = bound => (parts.length ? (bound === "min" ? Math.min(...parts.map(kind => found[kind].min)) : Math.max(...parts.map(kind => found[kind].max))) : null);
                        const range = { min: union("min"), max: union("max") };
                        const same = parts.length === 2 && found.in.min === found.out.min && found.in.max === found.out.max;
                        if (parts.length && !same) parts.forEach(kind => { range[kind] = found[kind]; });
                        dwell.push(range);
                        excursion.push(found.exc || { min: null, max: null });
                    });
                    if (dwell.some(range => range.min !== null || range.max !== null)) values.dwell = dwell;
                    if (excursion.some(range => range.min !== null || range.max !== null)) values.excursion = excursion;
                }
                const fields = Object.keys(values);
                if (fields.length < 2) return;
                // WPS-Nummer: Wert rechts neben "Sp.-Nr.:" bzw. "WPS-no.:" (ggf. mit "Rev.…").
                const numberLabel = items.find(item => /^(sp\.?-?nr\.?|wps[ -]?(no|nr)\.?):?$/i.test(item.str.trim()));
                let wpsNumber = "";
                if (numberLabel) {
                    const right = items.filter(item => item.x > numberLabel.x + numberLabel.w && near(item.y, numberLabel.y, 8) && !/^(sp\.?-?nr|wps)/i.test(item.str.trim()))
                        .sort((a, b) => a.x - b.x);
                    wpsNumber = right.map(item => item.str.trim()).join(" ").replace(/-\s+/g, "-").trim();
                }
                const mechanized = columns.some(column => /^m-/i.test(column.process));
                const notes = [];
                const rows = [];
                columns.forEach((column, index) => {
                    if (mechanized && !/^m-/i.test(column.process)) {
                        notes.push(`${column.label} (${column.process || "no process"}) skipped: only mechanized processes (m-…) are imported.`);
                        return;
                    }
                    const row = normalizeWpsRow({ label: `${column.label}${column.process ? ` (${column.process})` : ""}`, passType: wpsPassType(column.label) });
                    fields.forEach(field => {
                        const range = values[field][index];
                        const factor = units[field] && WPS_FIELDS[field].units[units[field]] ? WPS_FIELDS[field].units[units[field]] : 1;
                        const convert = value => (value === null ? null : Number((value * factor).toPrecision(6)));
                        row[field] = normalizeWpsRow({ [field]: { ...range, min: convert(range.min), max: convert(range.max) } })[field];
                    });
                    if (WPS_FIELD_KEYS.some(field => row[field].min !== null || row[field].max !== null)) rows.push(row);
                });
                Object.entries(units).forEach(([field, unit]) => {
                    if (unit && WPS_FIELDS[field].units[unit] !== 1) notes.push(`${WPS_FIELDS[field].label}: converted from ${unit} to ${WPS_FIELDS[field].unit}.`);
                });
                if (rows.length) forms.push({ page: pageNumber, wpsNumber, rows, notes, info: wpsFormColumnInfo(items, headerY, mechanized ? columns.filter(column => /^m-/i.test(column.process)) : columns, inColumn) });
            });
            return forms;
        }

        // Kopfdaten aus den Lagenspalten des Formulars (nur die uebernommenen Spalten, z. B. m-141): Schweisszusatz
        // (Hersteller, Bezeichnung, Norm), Draht-Ø, Schutzgas (Gruppe, Menge min–max), Spuelgas. "./." = keine Angabe.
        function wpsFormColumnInfo(items, headerY, columns, inColumn) {
            const labelOf = pattern => items.find(item => item.x < 170 && item.y < headerY && pattern.test(item.str.trim()));
            const twinOf = label => items.find(item => Math.abs(item.x - label.x) < 4 && item.y < label.y - 3 && item.y > label.y - 16);
            const bandItems = (column, top, bottom) => items
                .filter(item => item.y <= top && item.y >= bottom && item.x > 200 && inColumn(item, column) && !/^\.\/\.$/.test(item.str.trim()))
                .sort((a, b) => b.y - a.y || a.x - b.x);
            const unique = list => [...new Set(list.filter(Boolean))].join(" / ");
            const info = {};
            const filler = labelOf(/^(schwei(ß|ss)zusatz|welding material|filler)/i);
            const wire = labelOf(/^((draht|wire).*(durchmesser|diameter))/i);
            if (filler && wire && wire.y < filler.y) {
                info.filler = unique(columns.map(column => bandItems(column, filler.y + 2, wire.y + 3).map(item => item.str.trim()).join(" · ")));
            }
            const band = label => {
                const twin = twinOf(label);
                return { top: label.y + 2, bottom: twin ? twin.y - 1 : label.y - 3 };
            };
            if (wire) {
                const { top, bottom } = band(wire);
                const value = unique(columns.map(column => bandItems(column, top, bottom).map(item => item.str.trim()).join(" ")));
                if (value) info.fillerDiameter = `${value} mm`;
            }
            const gas = labelOf(/^(schutzgas|shielding gas)/i);
            if (gas) {
                const { top, bottom } = band(gas);
                info.shieldingGas = unique(columns.map(column => {
                    const found = bandItems(column, top, bottom);
                    const flow = found.filter(item => wpsNumberValue(item.str.trim()) !== null).map(item => item.str.trim());
                    const group = found.filter(item => wpsNumberValue(item.str.trim()) === null).map(item => item.str.trim()).join(" ");
                    return [group, flow.length ? `flow ${flow.join("–")}` : ""].filter(Boolean).join(" · ");
                }));
            }
            const backing = labelOf(/^(sp(ü|ue)lgas|formiergas|backing gas|purg)/i);
            if (backing && columns.length) {
                const { top, bottom } = band(backing);
                info.backingGas = unique(columns.map(column => bandItems(column, top, bottom).map(item => item.str.trim()).join(" "))) || "none";
            }
            return normalizeWpsInfo(info);
        }

        // Lauf-Tabellen (z. B. RCC-M-WPS "Mechanised Orbital Parameters"): eine Zeile je Lauf ("3+", "4+"), ein Lauf
        // ueber mehrere Textzeilen, Unterspalten B/P (Grund/Puls) oder Min/Max, Angaben wie "B=110-250 P=150-270".
        // Je Seite und Tabelle ein Formular; nur mechanisierte Prozesse (141-m), wenn das Dokument solche enthaelt.
        function parseWpsRunTables(lines) {
            const forms = [];
            [...new Set(lines.map(line => line.page))].forEach(pageNumber => {
                const pageLines = lines.filter(line => line.page === pageNumber);
                const items = pageLines.flatMap(line => line.items);
                const numberLine = pageLines.map(line => line.text.match(/^\s*p?WPS\s+([A-Z0-9][\w./-]{2,30})(?:\s+(Rev\.?\s*\w+))?/i)).find(Boolean);
                const wpsNumber = numberLine ? [numberLine[1], numberLine[2]].filter(Boolean).join(" ") : "";
                items.filter(item => /^(amperage|current|strom|stromst(ä|ae)rke)$/i.test(item.str)).forEach(anchor => {
                    const near = (item, distance) => Math.abs(item.y - anchor.y) <= distance;
                    if (!items.some(item => /^(voltage|spannung)$/i.test(item.str) && near(item, 12))) return;
                    if (!items.some(item => /^heat ?input$|w(ä|ae)rmeeinbringung/i.test(item.str) && near(item, 12))) return;
                    if (!items.some(item => /^(run|pass|lage|raupe)$/i.test(item.str) && near(item, 14))) return;
                    // Kopf: Zeilen um die Ueberschriften bis zur Zeile mit den Unterspalten (B/P, Min/Max)
                    const subLabel = /^(b|p|min|max)$/i;
                    const subs = items.filter(item => subLabel.test(item.str) && item.y < anchor.y && item.y > anchor.y - 25);
                    const bottom = subs.length ? Math.min(...subs.map(item => item.y)) : anchor.y - 14;
                    const headerItems = items.filter(item => item.y <= anchor.y + 14 && item.y >= bottom - 1 && !subs.includes(item));
                    const columns = [];
                    [...headerItems].sort((a, b) => a.x - b.x).forEach(item => {
                        const column = columns.find(candidate => item.x <= candidate.right + 2 && item.x + item.w >= candidate.left - 2);
                        if (column) {
                            column.left = Math.min(column.left, item.x);
                            column.right = Math.max(column.right, item.x + item.w);
                            column.items.push(item);
                        } else {
                            columns.push({ left: item.x, right: item.x + item.w, items: [item] });
                        }
                    });
                    columns.forEach(column => {
                        column.text = column.items.sort((a, b) => b.y - a.y || a.x - b.x).map(item => item.str).join(" ");
                        column.field = classifyWpsColumn(column.text);
                        column.center = (column.left + column.right) / 2;
                        column.subs = subs.filter(sub => sub.x + sub.w / 2 >= column.left - 3 && sub.x + sub.w / 2 <= column.right + 3)
                            .map(sub => ({ label: sub.str.toLowerCase(), x: sub.x + sub.w / 2 }));
                    });
                    const passColumn = columns.find(column => column.field === "pass");
                    if (!passColumn) return;
                    const columnOf = item => {
                        const center = item.x + item.w / 2;
                        return columns.reduce((best, candidate) => {
                            const distance = center >= candidate.left - 3 && center <= candidate.right + 3 ? 0 : Math.abs(candidate.center - center);
                            return !best || distance < best.distance ? { column: candidate, distance } : best;
                        }, null)?.column;
                    };
                    // Datenbereich bis zur naechsten Ueberschrift (Notes, General …)
                    const stopY = Math.max(-Infinity, ...items.filter(item => item.y < bottom - 1 && /^(general|notes?|remarks|bemerkung)/i.test(item.str)).map(item => item.y));
                    const dataItems = items.filter(item => item.y < bottom - 1 && item.y > stopY);
                    const labels = dataItems.filter(item => columnOf(item) === passColumn && /^[A-Za-z0-9+]{1,8}$/.test(item.str)).sort((a, b) => b.y - a.y);
                    if (!labels.length) return;
                    const notes = [];
                    const rawRows = labels.map((label, index) => {
                        const top = index > 0 ? (labels[index - 1].y + label.y) / 2 : label.y + 12;
                        const low = index + 1 < labels.length ? (label.y + labels[index + 1].y) / 2 : label.y - 12;
                        const cells = {};
                        dataItems.filter(item => item.y < top && item.y >= low && item !== label).sort((a, b) => b.y - a.y || a.x - b.x).forEach(item => {
                            const column = columnOf(item);
                            if (!column || !column.field || column === passColumn) return;
                            let key = column.field;
                            if (column.subs.length) {
                                const center = item.x + item.w / 2;
                                key += `:${column.subs.reduce((best, sub) => (Math.abs(sub.x - center) < Math.abs(best.x - center) ? sub : best)).label}`;
                            }
                            cells[key] = cells[key] ? `${cells[key]} ${item.str}` : item.str;
                        });
                        return { label: label.str, cells };
                    });
                    const units = {};
                    ["travel", "wire", "heat"].forEach(field => {
                        const column = columns.find(item => item.field === field);
                        units[field] = column ? detectWpsUnit(field, column.text) : null;
                    });
                    const factorOf = field => (units[field] && WPS_FIELDS[field].units[units[field]]) || 1;
                    const convert = (range, field) => (range ? {
                        min: range.min === null ? null : Number((range.min * factorOf(field)).toPrecision(6)),
                        max: range.max === null ? null : Number((range.max * factorOf(field)).toPrecision(6))
                    } : null);
                    const partRange = (text, part) => {
                        const match = String(text || "").match(new RegExp(`(?:^|\\s)${part}\\s*=\\s*([^=]+?)(?=\\s+[BP]\\s*=|$)`, "i"));
                        return match ? parseWpsRange(match[1]) : null;
                    };
                    const rows = [];
                    rawRows.forEach(raw => {
                        const row = normalizeWpsRow({ label: `Run ${raw.label}`, passType: wpsPassType(raw.label) });
                        const process = raw.cells.process || "";
                        let found = 0;
                        WPS_FIELD_KEYS.forEach(field => {
                            let pri = null;
                            let bkg = null;
                            let range = null;
                            if (raw.cells[`${field}:p`] || raw.cells[`${field}:b`]) {
                                pri = parseWpsRange(raw.cells[`${field}:p`]);
                                bkg = parseWpsRange(raw.cells[`${field}:b`]);
                            } else if (raw.cells[`${field}:min`] || raw.cells[`${field}:max`]) {
                                range = { min: wpsNumberValue((raw.cells[`${field}:min`] || "").match(/\d+(?:[.,]\d+)?/)?.[0] ?? ""), max: wpsNumberValue((raw.cells[`${field}:max`] || "").match(/\d+(?:[.,]\d+)?/)?.[0] ?? "") };
                            } else if (raw.cells[field]) {
                                pri = partRange(raw.cells[field], "P");
                                bkg = partRange(raw.cells[field], "B");
                                if (!pri && !bkg) range = parseWpsRange(raw.cells[field]);
                            }
                            pri = convert(pri, field);
                            bkg = convert(bkg, field);
                            range = convert(range, field);
                            if (pri || bkg) {
                                const parts = [pri, bkg].filter(Boolean);
                                const mins = parts.map(part => part.min).filter(value => value !== null);
                                const maxs = parts.map(part => part.max).filter(value => value !== null);
                                range = { min: mins.length ? Math.min(...mins) : null, max: maxs.length ? Math.max(...maxs) : null };
                                if (pri) range.pri = pri;
                                if (bkg) range.bkg = bkg;
                            }
                            if (range && (range.min !== null || range.max !== null)) {
                                row[field] = normalizeWpsRow({ [field]: range })[field];
                                found++;
                            }
                        });
                        if (found < 2) return;
                        row.process = process;
                        row.size = (raw.cells.size || "").replace(/\s+/g, " ").trim();
                        row.consumable = (raw.cells.consumable || "").replace(/\s+/g, " ").trim();
                        rows.push(row);
                    });
                    if (!rows.length) return;
                    Object.entries(units).forEach(([field, unit]) => {
                        if (unit && WPS_FIELDS[field].units[unit] !== 1) notes.push(`${WPS_FIELDS[field].label}: converted from ${unit} to ${WPS_FIELDS[field].unit}.`);
                    });
                    if (rows.some(row => row.current.pri || row.wire.pri)) notes.push("Separate P/B ranges.");
                    forms.push({ page: pageNumber, wpsNumber, rows, notes });
                });
            });
            // Nur mechanisierte Prozesse (z. B. "141-m"), wenn das Dokument solche enthaelt
            const mechanized = row => /(^|[^a-z])m([^a-z]|$)/i.test(row.process || "");
            if (forms.some(form => form.rows.some(mechanized))) {
                const skipped = [];
                forms.forEach(form => {
                    const manual = form.rows.filter(row => !mechanized(row));
                    if (manual.length) skipped.push(`page ${form.page}: ${manual.map(row => `${row.label} (${row.process || "no process"})`).join(", ")}`);
                    form.rows = form.rows.filter(mechanized);
                });
                if (skipped.length) {
                    forms.forEach(form => form.notes.unshift(`Manual runs skipped (only mechanized processes, 141-m, are imported) – ${skipped.join("; ")}.`));
                }
            }
            // Kopfdaten aus den uebernommenen Laeufen: Draht-Ø ("Size") und Zusatz ("Consumable", nur falls der Kopf keinen nennt)
            forms.forEach(form => {
                const unique = key => [...new Set(form.rows.map(row => row[key]).filter(Boolean))].join(" / ");
                form.info = normalizeWpsInfo({ fillerDiameter: unique("size") ? `${unique("size")} mm` : "" });
                form.fillerFallback = unique("consumable");
            });
            forms.forEach(form => form.rows.forEach(row => {
                if (row.process) row.label = `${row.label} (${row.process})`;
                delete row.process;
                delete row.size;
                delete row.consumable;
            }));
            return forms.filter(form => form.rows.length);
        }

        function parseWpsDocument(lines) {
            const forms = [...parseWpsForms(lines), ...parseWpsRunTables(lines)].sort((a, b) => a.page - b.page);
            if (forms.length) {
                // Kopfdaten je Formular: Seite der Tabelle, dann die Seiten davor bis zum vorigen Formular.
                // Werte aus den Lagenspalten/Laufzeilen gehen vor; der Zusatz aus der Laufzeile nur, wenn der Kopf keinen nennt.
                forms.forEach((form, index) => {
                    const first = index > 0 && forms[index - 1].page < form.page ? forms[index - 1].page + 1 : (index > 0 ? form.page : 1);
                    const info = { ...parseWpsInfo(lines, form.page, first, form.wpsNumber), ...form.info };
                    if (!info.filler && form.fillerFallback) info.filler = form.fillerFallback;
                    form.info = normalizeWpsInfo(info);
                    form.weldNotes = parseWpsWeldNotes(lines, form.page, first);
                    delete form.fillerFallback;
                });
                return { wpsNumber: forms[0].wpsNumber, rows: forms[0].rows, notes: forms[0].notes, info: forms[0].info, weldNotes: forms[0].weldNotes, forms, formIndex: 0 };
            }
            const parsed = parseWpsRowTable(lines);
            const pages = lines.map(line => line.page);
            parsed.info = pages.length ? parseWpsInfo(lines, Math.max(...pages), Math.min(...pages), parsed.wpsNumber) : {};
            parsed.weldNotes = pages.length ? parseWpsWeldNotes(lines, Math.max(...pages), Math.min(...pages)) : [];
            return parsed;
        }

        // Hinweise zum mechanisierten Schweissen: Abschnitt "General Mechanised Welding Notes" (nummerierte Liste) oder
        // im Formular "Bemerkungen / Remarks" (eine Zeile je Hinweis; beginnt eine Zeile klein und endet die Zeile davor
        // nicht mit einem Punkt, gehoert sie dazu; Hinweise nur fuer das Handschweissen "141: …" entfallen). Der Abschnitt endet an der naechsten
        // Ueberschrift (weiter rechts), an der Fusszeile oder an "Pruefung"/"Examination". Seiten wie bei parseWpsInfo.
        function parseWpsWeldNotes(lines, page, firstPage) {
            const heading = /general mechani[sz]ed (welding )?notes|mechani[sz]ed welding notes|bemerkungen ?\/ ?remarks/i;
            for (let number = page; number >= Math.max(Math.min(firstPage, page), page - 2); number--) {
                const pageLines = lines.filter(line => line.page === number).sort((a, b) => b.y - a.y);
                const start = pageLines.findIndex(line => heading.test(line.text));
                if (start < 0) continue;
                const below = pageLines.slice(start + 1);
                if (!below.length) continue;
                const left = Math.min(...below.slice(0, 3).map(line => line.items[0].x));
                const section = [];
                for (const line of below) {
                    if (line.items[0].x > left + 80 || /©|page \d+ of \d+|^(pr(ü|ue)fung|examination|datum|date|erstellt|prepared)\b/i.test(line.text)) break;
                    section.push(line);
                }
                const isNumber = item => /^\d{1,3}$/.test(item.str.trim()) && item.x <= left + 5;
                const numberOf = line => (isNumber(line.items[0]) ? line.items[0] : null);
                const textOf = line => line.items.filter(item => item !== numberOf(line)).map(item => item.str.trim()).join(" ");
                const notes = [];
                const numbered = section.filter(numberOf);
                if (numbered.length >= 2) {
                    // Bloecke nach Zeilenabstand: innerhalb eines Hinweises enger als zwischen zwei Nummern. Steht die Nummer
                    // mittig neben einem zweizeiligen Text, liegt sie im selben Block; sonst gehoeren Zeilen zur Nummer davor.
                    const limit = Math.min(...numbered.slice(1).map((line, index) => numbered[index].y - line.y)) * 0.7;
                    const blocks = [];
                    section.forEach((line, index) => {
                        if (index === 0 || section[index - 1].y - line.y > limit) blocks.push([]);
                        blocks[blocks.length - 1].push(line);
                    });
                    blocks.forEach(block => {
                        const parts = [];
                        block.forEach(line => {
                            if (numberOf(line) && parts.length && (block.filter(numberOf).length > 1)) {
                                notes.push(parts.splice(0).join(" "));
                            }
                            const text = textOf(line);
                            if (text) parts.push(text);
                        });
                        if (parts.length) notes.push(parts.join(" "));
                    });
                } else {
                    section.forEach(line => {
                        const text = textOf(line);
                        const previous = notes[notes.length - 1];
                        if (previous && /^[a-zäöü]/.test(text) && !/^m-?\d/i.test(text) && !/[.!?]$/.test(previous)) notes[notes.length - 1] += ` ${text}`;
                        else notes.push(text);
                    });
                }
                return normalizeWpsWeldNotes(notes.filter(text => !/^141\s*[:/]/.test(text)).slice(0, 60));
            }
            return [];
        }

        // Kopfdaten (WPS_INFO_FIELDS) aus dem Text: Beschriftung, Wert rechts daneben bis zur naechsten Beschriftung
        // oder einer grossen Luecke. Zweisprachige Formulare (deutsche Zeile, englische darunter): der Wert steht
        // zwischen den beiden Zeilen. Fussnoten "(*n)" werden entfernt; nennt die Fussnote den mechanisierten Prozess
        // (Orbital, Mechanised, 141-m), ersetzt ihr Text den Wert. Seiten: page, dann rueckwaerts bis firstPage (hoechstens 2).
        function parseWpsInfo(lines, page, firstPage, wpsNumber = "") {
            const info = {};
            const revision = String(wpsNumber || "").match(/\brev(?:ision)?\.?\s*([A-Z0-9]{1,5})\b/i);
            if (revision) info.revision = revision[1];
            const pageList = [];
            for (let number = page; number >= Math.max(Math.min(firstPage, page), page - 2); number--) pageList.push(number);
            const noteLines = lines.filter(line => pageList.includes(line.page));
            const isLabel = item => {
                const text = item.str.trim();
                return /:$/.test(text) || WPS_INFO_STOP.test(text) || WPS_INFO_KEYS.some(key => WPS_INFO_FIELDS[key].pattern?.test(text));
            };
            const clean = text => text.replace(/\(\*\d+\)/g, " ").replace(/\.\/\./g, " ").replace(/\s+/g, " ").replace(/^[\s&,;–-]+|[\s&,;–-]+$/g, "").trim();
            // Fussnote "(*n)" -> Text bis zur naechsten Fussnote, nur wenn sie den mechanisierten Prozess nennt
            const mechanisedNote = (raw, ownLine) => {
                const markers = [...new Set((raw.match(/\(\*\d+\)/g) || []))];
                for (const marker of markers) {
                    const escaped = marker.replace(/[()*]/g, "\\$&");
                    for (const line of noteLines) {
                        if (line === ownLine) continue;
                        const match = line.text.match(new RegExp(`(?:^|\\s)${escaped}\\s*(.+?)(?=\\s\\(\\*\\d+\\)|$)`));
                        if (match && /orbital|mechani[sz]|141-m|m-141/i.test(match[1]) && /[a-z]{3}/i.test(match[1])) return clean(match[1]);
                    }
                }
                return "";
            };
            // Werte rechts der Beschriftung in einer Zeile; "Flow Rate" wird als Menge angehaengt.
            const sameLine = (label, lineItems) => {
                const parts = [];
                let flow = null;
                let last = label.x + label.w;
                for (const item of lineItems.filter(candidate => candidate.x > label.x + 1).sort((a, b) => a.x - b.x)) {
                    if (item.x - last > 50 && parts.length) break;
                    if (/^flow rate/i.test(item.str.trim()) && flow === null) { flow = []; last = item.x + item.w; continue; }
                    if (isLabel(item)) break;
                    (flow || parts).push(item.str.trim());
                    last = item.x + item.w;
                }
                return { raw: parts.join(" "), flow: flow ? flow.join(" ") : "" };
            };
            const used = new Set();
            const valueOf = (label, items) => {
                const line = noteLines.find(candidate => candidate.items.includes(label));
                // Zweisprachig: englische Beschriftung direkt darunter in derselben Spalte
                const twin = items.find(item => item !== label && Math.abs(item.x - label.x) < 4 && item.y < label.y - 3 && item.y > label.y - 16);
                if (twin) {
                    const between = items.filter(item => item.y < label.y - 2.5 && item.y > twin.y + 2.5 && item.x > label.x + 40);
                    const first = between.sort((a, b) => a.x - b.x)[0];
                    if (first) {
                        const result = sameLine({ x: first.x - 2, w: 0 }, between);
                        if (clean(result.raw)) { used.add(twin); return { ...result, line }; }
                    }
                }
                return { ...sameLine(label, line ? line.items : []), line };
            };
            WPS_INFO_KEYS.forEach(key => {
                const pattern = WPS_INFO_FIELDS[key].pattern;
                if (!pattern || info[key]) return;
                const found = [];
                for (const number of pageList) {
                    const items = lines.filter(line => line.page === number).flatMap(line => line.items);
                    for (const label of items) {
                        if (used.has(label) || !pattern.test(label.str.trim())) continue;
                        const { raw, flow, line } = valueOf(label, items);
                        let value = mechanisedNote(`${raw} ${flow}`, line) || clean(raw);
                        if (key === "revision" && !/^[A-Z0-9]{1,5}$/i.test(value)) continue;
                        if (!value) continue;
                        if (flow && /\d/.test(clean(flow)) && !value.includes(clean(flow))) value += ` · flow ${clean(flow)}`;
                        if (!found.some(other => other.replace(/\s/g, "").toLowerCase() === value.replace(/\s/g, "").toLowerCase())) found.push(value);
                        // Werkstoff 1 und 2, Hersteller und Bezeichnung: alle sammeln; sonst der erste Wert
                        if (key !== "material" && key !== "filler") break;
                    }
                    if (found.length) break;
                }
                if (found.length) info[key] = found.join(key === "filler" ? " · " : " / ");
            });
            return normalizeWpsInfo(info);
        }

        // Tabelle mit einer Zeile je Lage (Kopfzeile mit Strom, Spannung, … als Spalten).
        function parseWpsRowTable(lines) {
            const allText = lines.map(line => line.text).join("\n");
            // WPS-Nummer: "WPS-Nr.: 0408-01", "WPS No. 12/3", "WPS: A-17" (nur innerhalb einer Zeile)
            const numberMatch = allText.match(/\b(?:p?WPS|SAA)[ \t-]*(?:Nr\.?|No\.?|Number|Nummer)[ \t]*[:.]?[ \t]*([A-Z0-9][\w./-]{0,30})/i)
                || allText.match(/\bp?WPS[ \t]*:[ \t]*([A-Z0-9][\w./-]{0,30})/i);
            const wpsNumber = numberMatch ? numberMatch[1] : "";
            const notes = [];
            const headerIndex = lines.findIndex(line => {
                const fields = new Set(line.items.map(item => classifyWpsColumn(item.str)).concat(classifyWpsColumn(line.text)).filter(Boolean));
                return WPS_FIELD_KEYS.filter(key => fields.has(key)).length >= 2;
            });
            if (headerIndex < 0) {
                notes.push("No parameter table found (header with current, voltage, travel speed …). Enter the values manually.");
                return { wpsNumber, rows: [], notes };
            }
            const hasDigits = line => /\d/.test(line.items.map(item => item.str).join(" ").replace(/\b(?:1[45]\d|13[1-8]|111|121|141)\b/g, ""));
            // Kopfblock: Kopfzeile plus angrenzende Zeilen ohne Zahlen (z. B. Einheiten, Worttrennung).
            let first = headerIndex;
            let last = headerIndex;
            const lineHeight = Math.max(8, ...lines[headerIndex].items.map(item => item.h * 1.6));
            while (first > 0 && lines[first - 1].page === lines[headerIndex].page && Math.abs(lines[first - 1].y - lines[first].y) <= lineHeight && !hasDigits(lines[first - 1])) first--;
            while (last + 1 < lines.length && lines[last + 1].page === lines[headerIndex].page && Math.abs(lines[last + 1].y - lines[last].y) <= lineHeight && !hasDigits(lines[last + 1])) last++;
            // Spalten: ueberlappende Kopf-Textstuecke (x-Bereich) zusammenfassen.
            const headerItems = lines.slice(first, last + 1).flatMap(line => line.items.map(item => ({ ...item, y: line.y })));
            headerItems.sort((a, b) => a.x - b.x);
            const columns = [];
            headerItems.forEach(item => {
                const column = columns.find(candidate => item.x <= candidate.right + 2 && item.x + item.w >= candidate.left - 2);
                if (column) {
                    column.left = Math.min(column.left, item.x);
                    column.right = Math.max(column.right, item.x + item.w);
                    column.items.push(item);
                } else {
                    columns.push({ left: item.x, right: item.x + item.w, items: [item] });
                }
            });
            columns.forEach(column => {
                column.text = column.items.sort((a, b) => b.y - a.y || a.x - b.x).map(item => item.str).join(" ").replace(/-\s+(?=[a-zäöü])/g, "");
                column.field = classifyWpsColumn(column.text);
                column.center = (column.left + column.right) / 2;
            });
            if (!columns.some(column => column.field === "pass") && columns.length) columns[0].field = "pass";
            const fieldColumns = WPS_FIELD_KEYS.filter(key => columns.some(column => column.field === key));
            const units = {};
            fieldColumns.forEach(key => { units[key] = detectWpsUnit(key, columns.find(column => column.field === key).text); });

            // Datenzeilen: Textstuecke der naechstgelegenen Spalte zuordnen.
            const rawRows = [];
            let misses = 0;
            for (let index = last + 1; index < lines.length && misses < 3; index++) {
                const cells = {};
                lines[index].items.forEach(item => {
                    const center = item.x + item.w / 2;
                    const column = columns.reduce((best, candidate) => {
                        const inside = center >= candidate.left - 4 && center <= candidate.right + 4;
                        const distance = inside ? 0 : Math.abs(candidate.center - center);
                        return !best || distance < best.distance ? { column: candidate, distance } : best;
                    }, null)?.column;
                    if (!column || !column.field) return;
                    cells[column.field] = cells[column.field] ? `${cells[column.field]} ${item.str}` : item.str;
                });
                const ranges = {};
                WPS_FIELD_KEYS.forEach(key => { if (cells[key]) ranges[key] = parseWpsRange(cells[key]); });
                const found = WPS_FIELD_KEYS.filter(key => ranges[key]).length;
                if (found >= 2) {
                    misses = 0;
                    rawRows.push({ label: cells.pass || `Row ${rawRows.length + 1}`, ranges, cells });
                } else if (rawRows.length) {
                    misses++;
                }
            }
            if (!rawRows.length) notes.push("Table header found, but no rows with values. Enter the values manually.");

            // Einheiten ohne Angabe schaetzen (typische WIG-Werte) und in die Ziel-Einheit umrechnen.
            const guess = {
                travel: values => (Math.max(...values) < 40 ? "cm/min" : "mm/min"),
                wire: values => (Math.max(...values) <= 20 ? "m/min" : "cm/min"),
                heat: values => (Math.max(...values) > 5 ? "kj/cm" : "kj/mm")
            };
            const rows = rawRows.map(raw => {
                const row = normalizeWpsRow({ label: raw.label, passType: wpsPassType(raw.label) });
                WPS_FIELD_KEYS.forEach(key => {
                    const range = raw.ranges[key];
                    if (!range) return;
                    let factor = 1;
                    if (Object.keys(WPS_FIELDS[key].units).length) {
                        const values = rawRows.map(item => item.ranges[key]).filter(Boolean).flatMap(item => [item.min, item.max]).filter(Number.isFinite);
                        const unit = units[key] || detectWpsUnit(key, raw.cells[key]) || (guess[key] && values.length ? guess[key](values) : null);
                        if (unit && !units[key] && !detectWpsUnit(key, raw.cells[key])) {
                            const note = `${WPS_FIELDS[key].label}: no unit in the document, assumed ${unit}.`;
                            if (!notes.includes(note)) notes.push(note);
                        }
                        factor = unit ? WPS_FIELDS[key].units[unit] : 1;
                    }
                    const convert = value => (value === null ? null : Number((value * factor).toPrecision(6)));
                    row[key] = { min: convert(range.min), max: convert(range.max) };
                });
                return row;
            });
            fieldColumns.forEach(key => {
                if (units[key] && WPS_FIELDS[key].units[units[key]] !== 1) notes.push(`${WPS_FIELDS[key].label}: converted from ${units[key]} to ${WPS_FIELDS[key].unit}.`);
            });
            rows.filter(row => WPS_FIELD_KEYS.some(key => row[key].min !== null && row[key].min === row[key].max))
                .slice(0, 1).forEach(() => notes.push("Single values (min = max): check against the document."));
            return { wpsNumber, rows, notes };
        }

        // Lagentyp eines Schedules aus dem Dateinamen (wie im WDR Converter).
        function scheduleWpsPassType(name) {
            return { root: "Root", hotpass1: "Hot pass", hotpass2: "Hot pass", compensation: "Comp", cap: "Cap",
                wingcap: "Cap", fill: "Fill" }[namingPassType(name)] || "Other";
        }

        // ---- Zuordnung Schedules -> WPS-Zeilen ---------------------------------------------------
        // Lagentypen einer WPS-Zeile: die gewaehlte Lage (Auswahlfeld) und alle Lagen, die im Label stehen
        // (z. B. "Wurzel-/Stuetzlage" -> Root + Hot pass), auch ueber die Woerter des Benennungs-Schemas.
        const WPS_LABEL_TYPES = { Root: /wurzel|root/, "Hot pass": /hot ?pass|hotpass|st(ü|ue)tz|zwischen/, Comp: /ausgleich|comp/,
            Cap: /deck|cap|wing/, Fill: /f(ü|ue)ll|fill/ };
        function wpsRowTypes(row) {
            const types = new Set();
            if (row.passType && row.passType !== "Other") types.add(row.passType);
            const text = String(row.label || "").toLowerCase();
            Object.entries(WPS_LABEL_TYPES).forEach(([type, pattern]) => { if (pattern.test(text)) types.add(type); });
            const named = scheduleWpsPassType(row.label);
            if (named !== "Other") types.add(named);
            return types;
        }
        // Wie gut passen die Werte einer Datei in eine WPS-Zeile: Anzahl Pruefwerte ok/warn (fit) von allen (total).
        function wpsFitScore(file, row) {
            const key = fileTargetKey(file);
            const result = wpsCheckFile(file, { checkMode: readWpsStore()?.checkMode || "separate", rows: [{ ...row, files: [key] }] });
            let fit = 0;
            let total = 0;
            result.entries.forEach(entry => Object.values(entry.values || {}).forEach(value => value.checks.forEach(check => {
                total++;
                if (check.status !== "fail") fit++;
            })));
            return { fit, total, ratio: total ? fit / total : 0 };
        }
        // Grund der automatischen Zuordnung je Schedule-Schluessel (Anzeige in der Liste), nur fuer diese Sitzung
        let wpsAssignReasons = {};
        // Schluessel, die die automatische Zuordnung beim Laden schon gesehen hat (nicht erneut zuordnen)
        const wpsAutoSeen = new Set();

        // Ordnet geladene Schedules einzeln zu: 1. Lagentyp aus dem Namen (Comp ohne eigene Zeile -> Fill), 2. bei mehreren Kandidaten (oder Schedule ohne erkannten Typ: alle Zeilen)
        // entscheiden die Werte (wpsFitScore). Jedes Schedule landet in hoechstens einer Zeile.
        // replace: alle Zuordnungen (auch nicht geladene Schedules) neu; only: nur diese Schluessel.
        function autoAssignWps(rows, { replace = false, only = null } = {}) {
            if (replace) { rows.forEach(row => { row.files = []; }); wpsAssignReasons = {}; }
            const assigned = new Set(rows.flatMap(row => row.files));
            const files = new Map();
            loadedFiles.forEach(file => {
                const key = fileTargetKey(file);
                if (!files.has(key) && !isReturnTravelFile(file)) files.set(key, file);
            });
            const hasComp = rows.some(row => wpsRowTypes(row).has("Comp"));
            let count = 0;
            files.forEach((file, key) => {
                if (assigned.has(key) || (only && !only.includes(key))) return;
                let type = scheduleWpsPassType(file.name);
                if (type === "Comp" && !hasComp) type = "Fill";
                let reason = "name";
                let candidates = type !== "Other" ? rows.filter(row => wpsRowTypes(row).has(type)) : [];
                if (!candidates.length && type === "Other") { candidates = rows; reason = "values"; }
                if (!candidates.length) { wpsAssignReasons[key] = { none: `no WPS pass of type ${type}` }; return; }
                let chosen = candidates[0];
                let score = null;
                if (candidates.length > 1 || reason === "values") {
                    const scored = candidates.map(row => ({ row, score: wpsFitScore(file, row) }))
                        .sort((a, b) => b.score.ratio - a.score.ratio || b.score.total - a.score.total);
                    if (scored[0].score.total === 0 && reason !== "values") {
                        // keine Bereiche zum Vergleichen: erste Zeile des Typs
                    } else if (!scored[0].score.fit) {
                        wpsAssignReasons[key] = { none: "no pass fits the values" };
                        return;
                    } else {
                        chosen = scored[0].row;
                        score = scored[0].score;
                        if (reason !== "values") reason += " + values";
                    }
                }
                chosen.files.push(key);
                wpsAssignReasons[key] = { reason, score };
                count++;
            });
            return { rows, count };
        }
        // Frueherer Name (Import, leere Tabelle): ordnet alle noch freien Schedules zu.
        function assignWpsFiles(rows) {
            return autoAssignWps(rows).rows;
        }

        // Uebernehmen: Bereiche speichern, Heat-Input-Ziel-Bereiche (source "wps") ersetzen.
        function applyWps(working) {
            const previous = readWpsStore();
            const store = {
                document: working.document || "",
                wpsNumber: working.wpsNumber || "",
                page: working.page ?? null,
                info: normalizeWpsInfo(working.info),
                weldNotes: normalizeWpsWeldNotes(working.weldNotes),
                importedAt: new Date().toISOString(),
                checkMode: previous?.checkMode || "separate",
                rows: working.rows.map(normalizeWpsRow)
            };
            saveWpsStore(store);
            const targets = readHeatInputTargets().filter(target => target.source !== "wps");
            store.rows.forEach((row, index) => {
                if (row.heat.min === null && row.heat.max === null) return;
                targets.push({
                    id: `wps-${index + 1}`,
                    name: `WPS ${store.wpsNumber || ""} ${row.label}`.replace(/\s+/g, " ").trim(),
                    min: row.heat.min, max: row.heat.max,
                    files: row.files.slice(),
                    source: "wps",
                    label: row.label
                });
            });
            saveHeatInputTargets(targets);
            wpsDraft = null;
            // nach Apply: die aktuelle Zuordnung gilt, beim naechsten Rendern nicht wieder automatisch zuordnen
            loadedFiles.forEach(file => wpsAutoSeen.add(fileTargetKey(file)));
            return store;
        }

        // Entfernen: gespeicherte WPS (Bereiche, Zuordnung, Pruefmodus) und ihre Heat-Input-Ziel-Bereiche loeschen;
        // eigene Ziel-Bereiche bleiben. Die Schedules selbst werden nicht veraendert.
        function removeWps() {
            try { localStorage.removeItem(WPS_STORE_KEY); } catch (error) { console.warn("Could not remove the WPS ranges.", error); }
            saveHeatInputTargets(readHeatInputTargets().filter(target => target.source !== "wps"));
            wpsDraft = null;
        }

        // Teilbereich fuer Puls/Grund, falls die WPS ihn getrennt angibt; sonst der gemeinsame Bereich.
        const wpsPartRange = (range, part) => (part && range?.[part] ? range[part] : range);
        const wpsKeyPart = key => (/^pri_/.test(key) ? "pri" : /^bkg_/.test(key) ? "bkg" : key === "indwell" ? "in" : key === "outdwell" ? "out" : "");

        const wpsReadValue = (parent, name) => {
            const element = parent && [...parent.children].find(child => child.tagName === name);
            const value = Number(element?.textContent);
            return element && element.textContent.trim() !== "" && Number.isFinite(value) ? value : null;
        };

        // Bewertung eines Werts: nominal ausserhalb -> fail; Override-Bereich ragt hinaus -> warn.
        function wpsRate(nominal, percent, range) {
            if (!range || (range.min === null && range.max === null) || nominal === null) return { status: "na" };
            // Kleine relative Toleranz: Umrechnungsreste (3.937008 in/min = 100.0000003 mm/min) zaehlen nicht als ausserhalb.
            const eps = bound => Math.max(1e-6, Math.abs(bound) * 1e-6);
            const outside = value => (range.min !== null && value < range.min - eps(range.min)) || (range.max !== null && value > range.max + eps(range.max));
            if (outside(nominal)) return { status: "fail" };
            if (percent > 0) {
                const low = nominal * (1 - percent / 100);
                const high = nominal * (1 + percent / 100);
                if (outside(low) || outside(high)) return { status: "warn", low, high };
            }
            return { status: "ok" };
        }

        // Pruefung einer Datei gegen alle zugeordneten WPS-Zeilen.
        function wpsCheckFile(file, store = readWpsStore()) {
            if (!store) return { file, rows: [], entries: [] };
            const key = fileTargetKey(file);
            const rows = store.rows.filter(row => row.files.includes(key));
            const overrides = file.sections.overrides;
            const percent = name => Math.max(0, wpsReadValue(overrides, name) ?? 0);
            const entries = rows.length ? file.sections.segments.map((segment, segmentIndex) => {
                const read = name => wpsReadValue(segment, name);
                if (read("enable") === 0) return { segmentIndex, disabled: true, values: {} };
                const phase = segmentPhaseTimes({
                    syncMode: read("sync_mode"), pulseWidth: read("pulse_width"),
                    indwell: read("indwell"), outdwell: read("outdwell"), excursion: read("excursion")
                });
                const priTime = phase.error ? 0 : phase.primary;
                const bkgTime = phase.error ? 0 : phase.background;
                const mean = (pri, bkg) => (pri === null || bkg === null || priTime + bkgTime <= 0 ? null : (pri * priTime + bkg * bkgTime) / (priTime + bkgTime));
                const heat = calculateSegmentHeatInput(segment, overrides);
                const values = {};
                WPS_FIELD_KEYS.forEach(field => {
                    const checks = [];
                    rows.forEach(row => {
                        let range = row[field];
                        if (range.min === null && range.max === null) return;
                        if (field === "heat") {
                            if (heat.disabled || heat.error) return;
                            // Heat Input gegen die Grenzen einschliesslich Safety Margin (gelbe Linien)
                            const marginRange = heatMarginRange(range);
                            const original = range;
                            range = marginRange;
                            const rating = wpsRate(heat.heatInput, 0, range);
                            if (rating.status === "ok" && ((range.min !== null && heat.minHeatInput < range.min) || (range.max !== null && heat.maxHeatInput > range.max))) {
                                rating.status = "warn"; rating.low = heat.minHeatInput; rating.high = heat.maxHeatInput;
                            }
                            checks.push({ row, part: "", value: heat.heatInput, ...rating, wpsRange: original });
                            return;
                        }
                        const parts = WPS_CHECK_PARTS[field].map(item => {
                            const raw = read(item.key);
                            return { ...item, value: raw === null ? null : raw * (item.factor || 1), percent: percent(item.override) };
                        });
                        // Mittelwert-Modus nur fuer Puls/Grund-Paare (zeitgewichtet ueber Dwell/Excursion)
                        if (store.checkMode === "mean" && parts.length === 2 && parts[0].part === "pri") {
                            const value = mean(parts[0].value, parts[1].value);
                            if (value !== null) {
                                checks.push({ row, part: "mean", value, ...wpsRate(value, Math.max(parts[0].percent, parts[1].percent), range) });
                                return;
                            }
                        }
                        parts.forEach(item => {
                            if (item.value !== null) checks.push({ row, part: item.part, value: item.value, ...wpsRate(item.value, item.percent, wpsPartRange(range, item.part)) });
                        });
                    });
                    const status = checks.some(check => check.status === "fail") ? "fail" : checks.some(check => check.status === "warn") ? "warn" : checks.length ? "ok" : "na";
                    values[field] = { status, checks };
                });
                const statuses = Object.values(values).map(value => value.status);
                return { segmentIndex, values, status: statuses.includes("fail") ? "fail" : statuses.includes("warn") ? "warn" : "ok" };
            }) : [];
            return { file, rows, entries };
        }

        // Daten fuer das umschaltbare Diagramm im Heat-Input-Teil (renderHeatChartView in 05): je Datei und Teil (P/B,
        // In/Out oder ein Wert) eine Gruppe; Balken = Wert ± Override %, Punkt = Wert, Band = WPS-Bereich der Lage.
        function wpsFieldChartGroups(field, visibleFiles, store = readWpsStore()) {
            const unit = WPS_FIELDS[field].unit;
            const groups = [];
            visibleFiles.forEach(({ file, fileIndex }) => {
                const key = fileTargetKey(file);
                // Zeilen mit ihrem Index in der WPS (stabile id, damit die Beschriftung nur beim Wechsel der Lage erscheint)
                const rows = store ? store.rows.map((row, rowIndex) => ({ row, rowIndex })).filter(({ row }) => row.files.includes(key)) : [];
                const percent = name => Math.max(0, wpsReadValue(file.sections.overrides, name) ?? 0);
                WPS_CHECK_PARTS[field].forEach(item => {
                    const targets = rows.map(({ row, rowIndex }) => ({ id: `wps-${rowIndex}-${field}`, name: row.label, ...wpsPartRange(row[field], item.part) }))
                        .filter(range => range.min !== null || range.max !== null)
                        .map(({ id, name, min, max }) => ({ id, name, min, max }));
                    const entries = file.sections.segments.map((segment, segmentIndex) => {
                        if (wpsReadValue(segment, "enable") === 0) return { segmentIndex, result: { disabled: true } };
                        const raw = wpsReadValue(segment, item.key);
                        if (raw === null) return { segmentIndex, result: { error: `No ${item.key} in this segment` } };
                        const value = raw * (item.factor || 1);
                        const p = percent(item.override);
                        const low = value * (1 - p / 100);
                        const high = value * (1 + p / 100);
                        const fail = targets.some(range => wpsAbove(value, range) || wpsBelow(value, range));
                        const warn = !fail && targets.some(range => wpsAbove(high, range) || wpsBelow(low, range));
                        const text = number => `${formatWpsNumber(number, field)} ${unit}`;
                        return {
                            segmentIndex,
                            result: { heatInput: value, minHeatInput: low, maxHeatInput: high },
                            outside: fail || warn,
                            outsideText: fail ? "! outside the WPS" : warn ? "! override outside the WPS" : "",
                            tooltip: [`${item.key}: ${text(value)}`, `Override ±${formatWpsNumber(p, "")} %: ${text(low)} – ${text(high)}`,
                                ...targets.map(range => `WPS ${range.name}: ${range.min ?? "–"} – ${range.max ?? "–"} ${unit}`)]
                        };
                    });
                    groups.push({ file, fileIndex, partTag: item.tag, entries, targets, limitLow: null, limitHigh: null });
                });
            });
            return { groups, unit };
        }

        /* Anpassen an die WPS: Overrides verkleinern ("Fit overrides") bzw. Werte in den Bereich setzen ("Fit values") */
        // Overrides je WPS-Feld und die Segmentwerte, die sie betreffen (Faktor: Schedule-Einheit -> WPS-Einheit).
        // fixed: Werte werden nie veraendert (Schweissgeschwindigkeit), nur geprueft und gemeldet; travel_max setzt Fit Overrides auf 0.
        const WPS_OVERRIDE_MAP = [
            { field: "current", override: "pri_amp_max", keys: ["pri_amp"], factor: 1 },
            { field: "current", override: "bkg_amp_max", keys: ["bkg_amp"], factor: 1 },
            { field: "voltage", override: "avc_override_max", keys: ["pri_ahc", "bkg_ahc"], factor: 1 },
            { field: "travel", override: "travel_max", keys: ["pri_travel", "bkg_travel"], factor: 25.4, fixed: true },
            { field: "wire", override: "wire_max", keys: ["pri_wire", "bkg_wire"], factor: 2.54 },
            { field: "dwell", override: "dwell_max", keys: ["indwell", "outdwell"], factor: 1 },
            { field: "excursion", override: "excursion_max", keys: ["excursion"], factor: 1 }
        ];
        // Gemeinsam reduzierbare Heat-Input-Overrides.
        const WPS_HEAT_OVERRIDES = ["pri_amp_max", "bkg_amp_max", "avc_override_max"];
        // Dwell/Excursion/Travel: Werte werden geprueft, die Overrides immer auf 0 % gesetzt (kein Spielraum fuer den Schweisser).
        const WPS_ZERO_OVERRIDES = ["dwell_max", "excursion_max", "travel_max"];

        // Gleiche Toleranz wie die Pruefung (wpsRate): Werte genau auf der Grenze gelten als innerhalb.
        const wpsEps = bound => Math.max(1e-6, Math.abs(bound) * 1e-6);
        const wpsAbove = (value, range) => range.max !== null && value > range.max + wpsEps(range.max);
        const wpsBelow = (value, range) => range.min !== null && value < range.min - wpsEps(range.min);

        // Gemeinsamer Bereich aller zugeordneten WPS-Zeilen (Schnittmenge).
        function wpsCombinedRange(rows, field, part = "") {
            const ranges = rows.map(row => wpsPartRange(row[field], part));
            const mins = ranges.map(range => range.min).filter(value => value !== null);
            const maxs = ranges.map(range => range.max).filter(value => value !== null);
            if (!mins.length && !maxs.length) return null;
            return { min: mins.length ? Math.max(...mins) : null, max: maxs.length ? Math.min(...maxs) : null };
        }

        // Wert schreiben (Stellen der Datei, Change Log); liefert true bei einer Aenderung.
        function wpsWriteValue(file, parent, sectionName, segmentIndex, key, text, changes) {
            const node = parent && [...parent.children].find(child => child.tagName === key);
            if (!node || node.textContent === text) return false;
            const oldValue = node.textContent;
            node.textContent = text;
            const fileIndex = loadedFiles.indexOf(file);
            updateChangeLogEntry({ fileIndex, fileName: file.name, sectionName, key, segmentIndex, oldValue, newValue: text });
            changes.push({ file: file.name, key, segmentIndex, oldValue, newValue: text });
            return true;
        }

        // Zahl mit den Nachkommastellen des bisherigen Werts, Rundung in Richtung "down" (abrunden) oder "up".
        function wpsFormatLike(oldText, value, direction) {
            const places = getDecimalPlaces(String(oldText).trim());
            const scale = 10 ** places;
            const rounded = direction === "down" ? Math.floor(value * scale + 1e-9) / scale
                : direction === "up" ? Math.ceil(value * scale - 1e-9) / scale : Math.round(value * scale) / scale;
            return rounded.toFixed(places);
        }

        function wpsSegmentsOf(file) {
            return file.sections.segments.filter(segment => wpsReadValue(segment, "enable") !== 0);
        }

        // Overrides so gross wie moeglich (hoechstens readOverrideMax() %, Feld neben Fit Overrides), ohne dass der Schweisser mit irgendeiner
        // Override-Stellung die WPS verletzen kann: je Wert (Nominal ± Override) und beim Heat Input (alle Overrides
        // gleichzeitig im unguenstigsten Fall). Werte werden nie geaendert; dwell_max, excursion_max und travel_max -> 0. wire_max ebenso bis 10 %
        // (nur gegen den WPS-Drahtbereich, kein Einfluss auf den Heat Input).
        // Hoechstwert fuer Fit Overrides (Strom, Spannung, Draht), einstellbar neben dem Knopf; Standard 10 %.
        const WPS_OVERRIDE_DEFAULT = 10;
        const OVERRIDE_MAX_KEY = "scheduleEditorOverrideMax";
        function parseOverrideMax(text) {
            const value = Number(String(text ?? "").trim().replace(",", "."));
            return String(text ?? "").trim() !== "" && Number.isFinite(value) && value >= 0 && value <= 100 ? Math.round(value * 10) / 10 : null;
        }
        function readOverrideMax() {
            let stored = null;
            try { stored = localStorage.getItem(OVERRIDE_MAX_KEY); } catch (error) { stored = null; }
            return parseOverrideMax(stored) ?? WPS_OVERRIDE_DEFAULT;
        }
        function saveOverrideMax(value) {
            try { localStorage.setItem(OVERRIDE_MAX_KEY, String(value)); } catch (error) { /* ohne Speicher */ }
        }
        function fitWpsOverrides(file, rows, changes, issues) {
            const overrides = file.sections.overrides;
            if (!overrides) return;
            const label = fileShortLabel(file);
            const nodeOf = (parent, name) => [...parent.children].find(child => child.tagName === name);
            const targets = {};
            WPS_OVERRIDE_MAP.forEach(({ field, override, keys, factor, fixed }) => {
                const current = wpsReadValue(overrides, override);
                // Null-Overrides ueberspringen; beim Vorschub (fixed) die Werte trotzdem pruefen und melden.
                if (current === null || (WPS_ZERO_OVERRIDES.includes(override) && !fixed)) return;
                const maximize = WPS_HEAT_OVERRIDES.includes(override) || override === "wire_max";
                let allowed = maximize ? readOverrideMax() : current;
                if (wpsCombinedRange(rows, field)) {
                    wpsSegmentsOf(file).forEach(segment => keys.forEach(key => {
                        // Puls-/Grundwert gegen seinen Teilbereich, falls die WPS ihn getrennt angibt
                        const range = wpsCombinedRange(rows, field, wpsKeyPart(key));
                        const raw = wpsReadValue(segment, key);
                        if (raw === null || raw <= 0) return;
                        const value = raw * factor;
                        if (wpsBelow(value, range) || wpsAbove(value, range)) {
                            issues.push(fixed
                                ? `${label}: ${key} ${formatWpsNumber(value, field)} ${WPS_FIELDS[field].unit} is outside the WPS (travel speed is never changed)`
                                : `${label}: ${key} ${formatWpsNumber(value, field)} ${WPS_FIELDS[field].unit} is outside the WPS (use Fit Values)`);
                            return;
                        }
                        const up = range.max !== null ? Math.max(0, (range.max - value) / value * 100) : Infinity;
                        const down = range.min !== null ? Math.max(0, (value - range.min) / value * 100) : Infinity;
                        allowed = Math.min(allowed, up, down);
                    }));
                }
                if (fixed) return;   // travel_max wird ueber WPS_ZERO_OVERRIDES auf 0 gesetzt
                const next = Math.floor(Math.max(0, allowed) * 10 + 1e-9) / 10;   // abgerundet auf 0.1 %: sicher innerhalb
                if (maximize || next < current) targets[override] = next;
            });
            WPS_ZERO_OVERRIDES.forEach(name => { if (nodeOf(overrides, name)) targets[name] = 0; });
            Object.keys(targets).forEach(name => {
                const current = wpsReadValue(overrides, name);
                if (isLocked(name) && targets[name] !== current) {
                    issues.push(`${label}: ${name} is locked`);
                    targets[name] = current;
                }
            });

            // Heat Input: min/max (alle Overrides gleichzeitig) muss in der WPS liegen; sonst die Heat-Overrides gemeinsam
            // so wenig wie noetig skalieren (groesster gemeinsamer Bereich).
            const scalable = WPS_HEAT_OVERRIDES.filter(name => name in targets && !isLocked(name));
            const build = scale => {
                const copy = overrides.cloneNode(true);
                Object.entries(targets).forEach(([name, value]) => {
                    const node = nodeOf(copy, name);
                    if (node) node.textContent = String(scalable.includes(name) ? Math.floor(value * scale * 10 + 1e-9) / 10 : value);
                });
                return copy;
            };
            let scale = 1;
            const heatRange = heatMarginRange(wpsCombinedRange(rows, "heat"));   // mit Safety Margin
            if (heatRange) {
                const heatOutside = (testOverrides, nominalOnly) => wpsSegmentsOf(file).some(segment => {
                    const result = calculateSegmentHeatInput(segment, testOverrides);
                    if (result.disabled || result.error) return false;
                    return wpsBelow(nominalOnly ? result.heatInput : result.minHeatInput, heatRange)
                        || wpsAbove(nominalOnly ? result.heatInput : result.maxHeatInput, heatRange);
                });
                if (heatOutside(overrides, true)) {
                    issues.push(`${label}: nominal heat input is outside the WPS (use Fit Values)`);
                } else if (heatOutside(build(1), false)) {
                    let low = 0;
                    let high = 1;
                    for (let step = 0; step < 30; step++) {
                        const middle = (low + high) / 2;
                        if (heatOutside(build(middle), false)) high = middle; else low = middle;
                    }
                    scale = low;
                    // Kontrolle: niemals mit Override-Bereich ausserhalb (sonst schrittweise weiter verkleinern)
                    while (scale > 0 && heatOutside(build(scale), false)) scale = Math.max(0, scale - 0.01);
                    if (heatOutside(build(scale), false)) issues.push(`${label}: heat input min/max outside the WPS also without heat input overrides (locked overrides or travel_max)`);
                }
            }

            // Einmal schreiben (Change Log, Undo ueber applyWpsFit)
            const final = build(scale);
            Object.keys(targets).forEach(name => {
                const node = nodeOf(overrides, name);
                const value = Number(nodeOf(final, name).textContent);
                if (node) wpsWriteValue(file, overrides, "overrides", "", name, wpsFormatLike(node.textContent, value, "down"), changes);
            });
        }

        // Nominalwerte in den WPS-Bereich setzen (nie den Vorschub); Heat Input danach ueber den Strom korrigieren.
        function fitWpsValues(file, rows, changes, issues) {
            const label = fileShortLabel(file);
            wpsSegmentsOf(file).forEach(segment => {
                const segmentIndex = segment.getAttribute("index") || "";
                const segmentLabel = `${label} · Segment ${segmentDisplayNumber(segment, file.sections.segments.indexOf(segment))}`;
                WPS_OVERRIDE_MAP.forEach(({ field, keys, factor, fixed }) => {
                    if (!wpsCombinedRange(rows, field)) return;
                    keys.forEach(key => {
                        const range = wpsCombinedRange(rows, field, wpsKeyPart(key));
                        const raw = wpsReadValue(segment, key);
                        if (raw === null) return;
                        const node = [...segment.children].find(child => child.tagName === key);
                        const value = raw * factor;
                        let text = null;
                        if (wpsAbove(value, range)) text = wpsFormatLike(node.textContent, range.max / factor, "down");
                        else if (wpsBelow(value, range)) text = wpsFormatLike(node.textContent, range.min / factor, "up");
                        if (text === null) return;
                        if (fixed) { issues.push(`${segmentLabel}: ${key} ${formatWpsNumber(value, field)} ${WPS_FIELDS[field].unit} is outside the WPS (travel speed is never changed)`); return; }
                        if (isLocked(key)) { issues.push(`${segmentLabel}: ${key} is locked`); return; }
                        wpsWriteValue(file, segment, "segments", segmentIndex, key, text, changes);
                    });
                });
                const heatRange = heatMarginRange(wpsCombinedRange(rows, "heat"));   // mit Safety Margin
                if (!heatRange) return;
                const result = calculateSegmentHeatInput(segment, file.sections.overrides);
                if (result.disabled || result.error) return;
                let target = null;
                if (wpsAbove(result.heatInput, heatRange)) target = heatRange.max * (1 - 1e-4);
                else if (wpsBelow(result.heatInput, heatRange)) target = heatRange.min * (1 + 1e-4);
                if (target === null) return;
                // Heat Input ~ Strom (U·I): Puls- und Grundstrom mit demselben Faktor aendern, im WPS-Strombereich.
                let ratio = target / result.heatInput;
                const amps = ["pri_amp", "bkg_amp"].map(key => ({ key, value: wpsReadValue(segment, key) })).filter(item => item.value > 0);
                if (!amps.length || amps.some(item => isLocked(item.key))) { issues.push(`${segmentLabel}: heat input outside, current cannot be changed`); return; }
                amps.forEach(({ key, value }) => {
                    const currentRange = wpsCombinedRange(rows, "current", wpsKeyPart(key));
                    if (!currentRange) return;
                    if (currentRange.max !== null && ratio > 1) ratio = Math.min(ratio, currentRange.max / value);
                    if (currentRange.min !== null && ratio < 1) ratio = Math.max(ratio, currentRange.min / value);
                });
                amps.forEach(({ key, value }) => {
                    const node = [...segment.children].find(child => child.tagName === key);
                    wpsWriteValue(file, segment, "segments", segmentIndex, key, wpsFormatLike(node.textContent, value * ratio, ratio < 1 ? "down" : "up"), changes);
                });
                const after = calculateSegmentHeatInput(segment, file.sections.overrides);
                if (wpsAbove(after.heatInput, heatRange) || wpsBelow(after.heatInput, heatRange)) {
                    issues.push(`${segmentLabel}: heat input ${formatWpsNumber(after.heatInput, "heat")} kJ/mm still outside (current at the WPS limit)`);
                }
            });
        }

        // Auf die markierten Dateien mit WPS-Zeile anwenden (keine Markierung: alle), mit Undo.
        // Fit Values ist ein tiefer Eingriff ins Programm: vorher bestaetigen lassen (Cancel ist vorausgewaehlt).
        const wpsFitValuesModal = document.getElementById("wpsFitValuesModal");
        function confirmWpsFitValues() {
            const store = readWpsStore();
            if (!store) return;
            const affected = loadedFiles.filter((file, index) => (!selectedFiles.size || selectedFiles.has(index))
                && store.rows.some(row => row.files.includes(fileTargetKey(file))));
            document.getElementById("wpsFitValuesText").textContent = affected.length
                ? `Affected program(s) (${affected.length}): ${affected.map(fileShortLabel).join(", ")}. Every change is listed in the change log and can be undone with Ctrl+Z.`
                : "No selected program is assigned to a WPS pass – nothing will be changed.";
            document.getElementById("wpsFitValuesConfirmBtn").disabled = !affected.length;
            const cancel = document.getElementById("wpsFitValuesCancelBtn");
            openModal(wpsFitValuesModal, cancel);
            // erst sichtbar, dann fokussieren: Enter bestaetigt so nie versehentlich
            window.setTimeout(() => cancel.focus(), 60);
        }
        document.getElementById("wpsFitValuesCancelBtn").onclick = () => {
            closeModal(wpsFitValuesModal);
            document.getElementById("status").textContent = "Fit Values cancelled – no values changed.";
        };
        document.getElementById("wpsFitValuesConfirmBtn").onclick = () => {
            closeModal(wpsFitValuesModal);
            applyWpsFit("values");
        };

        function applyWpsFit(mode) {
            const store = readWpsStore();
            if (!store) return;
            const selected = loadedFiles.filter((file, index) => !selectedFiles.size || selectedFiles.has(index));
            const targets = selected.map(file => ({ file, rows: store.rows.filter(row => row.files.includes(fileTargetKey(file))) })).filter(item => item.rows.length);
            const changes = [];
            const issues = [];
            recordHistoryAction(mode === "overrides" ? "Fit overrides to WPS" : "Fit values to WPS", () => {
                targets.forEach(({ file, rows }) => (mode === "overrides" ? fitWpsOverrides : fitWpsValues)(file, rows, changes, issues));
            });
            renderFileList();
            renderWps();
            const files = new Set(changes.map(change => change.file)).size;
            const what = mode === "overrides" ? "Overrides fitted" : "Values fitted";
            document.getElementById("status").textContent = `${what} to the WPS: ${changes.length} value(s) changed in ${files} file(s) (undo with Ctrl+Z).`
                + (issues.length ? ` Not solved: ${issues.slice(0, 4).join("; ")}${issues.length > 4 ? ` … (+${issues.length - 4})` : ""}` : "");
            const list = document.getElementById("wpsFitResult");
            if (list) {
                list.replaceChildren(...[...changes.map(change => `${change.file}${change.segmentIndex !== "" ? ` · segment ${Number(change.segmentIndex) + 1}` : ""}: ${change.key} ${change.oldValue} → ${change.newValue}`),
                    ...issues.map(issue => `Not solved – ${issue}`)].map(text => {
                    const line = document.createElement("div");
                    line.className = text.startsWith("Not solved") ? "wps-fit-line is-issue" : "wps-fit-line";
                    line.textContent = text;
                    return line;
                }));
                if (!changes.length && !issues.length) list.textContent = "Nothing to change: all values and override ranges are inside the WPS.";
            }
        }

        function formatWpsNumber(value, field) {
            if (value === null || !Number.isFinite(value)) return "–";
            return Number(value.toFixed(DISPLAY_DECIMALS)).toString();
        }

        function describeWpsRange(range, field) {
            if (!range || (range.min === null && range.max === null)) return "–";
            // Getrennte Puls-/Grundbereiche: "P 180 – 290 · B 140 – 250"
            if (WPS_SUB_PARTS.some(part => range[part])) {
                return WPS_SUB_PARTS.filter(part => range[part]).map(part => `${WPS_PART_TAGS[part]} ${describeWpsRange({ min: range[part].min, max: range[part].max }, field)}`).join(" · ");
            }
            if (range.min === null) return `≤ ${formatWpsNumber(range.max, field)}`;
            if (range.max === null) return `≥ ${formatWpsNumber(range.min, field)}`;
            return `${formatWpsNumber(range.min, field)} – ${formatWpsNumber(range.max, field)}`;
        }

        /* Ansicht "WPS Import / Check" */
        // Return travel programs (all segments reverse_travel = 1 or named like it) belong to no WPS pass.
        function isReturnTravelFile(file) {
            try { return chainsetDirection(file).direction === "reverse" || suitePassType(file.name) === "return"; } catch (error) { return false; }
        }

        // Loaded schedule keys without a WPS pass (return travel programs need none).
        function wpsUnassignedKeys(rows) {
            const assigned = new Set(rows.flatMap(row => row.files));
            const keys = new Map();
            loadedFiles.forEach(file => {
                const key = fileTargetKey(file);
                keys.set(key, (keys.get(key) ?? true) && isReturnTravelFile(file));
            });
            return [...keys].filter(([key, isReturn]) => !isReturn && !assigned.has(key)).map(([key]) => key);
        }

        // WPS rows without any range.
        function wpsEmptyRows(rows) {
            // nur Zeilen mit zugeordneten Schedules: eine leere Zeile ohne Schedules (z. B. Hand-Wurzel) ist kein offener Punkt
            return rows.filter(row => row.files.length > 0 && WPS_FIELD_KEYS.every(key => row[key].min === null && row[key].max === null)).length;
        }

        // Step bar of the WPS tab. Each step shows its state and scrolls to its panel when clicked.
        function renderWpsSteps(list, state) {
            const steps = [
                { key: "load", label: "Load WPS", target: "wpsImportPanel",
                    status: state.loaded ? "done" : "open", info: state.loaded ? "" : "PDF or manual" },
                { key: "ranges", label: "Check ranges", target: "wpsRangePanel",
                    status: !state.loaded ? "idle" : state.emptyRows ? "warn" : "done", info: state.loaded && state.emptyRows ? `${state.emptyRows} row(s) empty` : "" },
                { key: "assign", label: "Assign schedules", target: "wpsAssignPanel",
                    status: !state.loaded ? "idle" : state.unassigned ? "warn" : "done", info: state.loaded && state.unassigned ? `${state.unassigned} not assigned` : "" },
                { key: "apply", label: "Apply", target: "wpsApplyBar",
                    status: !state.loaded ? "idle" : state.dirty || !state.applied ? "open" : "done", info: state.loaded && (state.dirty || !state.applied) ? "not applied" : "" },
                { key: "check", label: "Check and fit", target: "wpsCheckPanel",
                    status: !state.check ? "idle" : state.check.fail ? "warn" : "done",
                    info: !state.check ? "" : state.check.fail ? `${state.check.fail} outside` : state.check.warn ? `OK · ${state.check.warn} override` : "OK" }
            ];
            list.replaceChildren(...steps.map((step, index) => {
                const item = document.createElement("li");
                item.className = `wps-step is-${step.status}`;
                item.dataset.step = step.key;
                const button = document.createElement("button");
                button.type = "button";
                button.className = "wps-step-button";
                const number = document.createElement("span");
                number.className = "wps-step-number";
                number.textContent = step.status === "done" ? "✓" : String(index + 1);
                const text = document.createElement("span");
                text.className = "wps-step-label";
                text.textContent = step.label;
                button.append(number, text);
                if (step.info) {
                    const info = document.createElement("span");
                    info.className = "wps-step-info";
                    info.textContent = step.info;
                    button.appendChild(info);
                }
                button.onclick = () => {
                    // zugeklapptes Panel erst aufklappen
                    const panelId = step.target === "wpsImportPanel" ? "wpsImportPanel"
                        : ["wpsRangePanel", "wpsAssignPanel", "wpsApplyBar"].includes(step.target) ? "wpsRangePanel" : null;
                    const panel = panelId && document.getElementById(panelId);
                    if (panel?.classList.contains("is-collapsed")) panel.querySelector(".wps-collapse-toggle")?.click();
                    document.getElementById(step.target)?.scrollIntoView({ behavior: "smooth", block: "start" });
                };
                item.appendChild(button);
                return item;
            }));
        }

        // Zuklappen der WPS-Panels (Laden, Bereiche): nur wenn eine WPS uebernommen ist und kein Entwurf offen ist.
        // Zustand je Sitzung; Standard zugeklappt, damit der Heat Input nach oben rueckt.
        let wpsPanelOpen = { import: false, ranges: false };
        function makeWpsCollapsible(panel, key, title, info) {
            const open = wpsPanelOpen[key];
            panel.classList.toggle("is-collapsed", !open);
            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "wps-collapse-toggle";
            const arrow = document.createElement("span");
            arrow.className = "wps-collapse-arrow";
            const label = document.createElement("span");
            label.textContent = title.textContent;
            const infoText = document.createElement("span");
            infoText.className = "wps-collapsed-info";
            infoText.textContent = info;
            toggle.append(arrow, label, infoText);
            const show = state => {
                arrow.textContent = state ? "▾" : "▸";
                infoText.hidden = state;
                toggle.setAttribute("aria-expanded", String(state));
                toggle.title = state ? "Hide section" : "Show section";
            };
            show(open);
            toggle.onclick = () => {
                const state = panel.classList.toggle("is-collapsed") === false;
                wpsPanelOpen[key] = state;
                show(state);
            };
            title.replaceChildren(toggle);
        }

        // Assignment per schedule: one row per loaded schedule (4-digit key) with a choice of the WPS pass.
        // A schedule belongs to one pass at most; the choice changes row.files of the draft (applied with „Apply“).
        // Keys assigned in the WPS but not loaded are summed up in one line with „Remove“ (they no longer block anything).
        function renderWpsAssignment(working, markDirty, onChange) {
            const panel = document.createElement("div");
            panel.className = "wps-assign";
            const head = document.createElement("div");
            head.className = "wps-assign-head";
            const title = document.createElement("h4");
            title.className = "wps-assign-title";
            const auto = document.createElement("button");
            auto.type = "button";
            auto.className = "btn-secondary";
            auto.id = "wpsAutoAssignBtn";
            auto.textContent = "Assign automatically";
            auto.title = "Assign every loaded schedule to one WPS pass: by the pass type from the file name (Root, Hot pass, Fill, Comp, Cap; also combined passes like \u201eWurzel-/St\u00fctzlage\u201c). With several matching passes, or no pass type in the name, the values decide (current, voltage, wire, heat input inside the WPS range). Replaces the current assignment and removes schedules that are not loaded.";
            auto.onclick = () => {
                autoAssignWps(working.rows, { replace: true });
                working.autoNote = "";
                loadedFiles.forEach(file => wpsAutoSeen.add(fileTargetKey(file)));
                markDirty();
                renderWps();
            };
            head.append(title, auto);
            panel.appendChild(head);

            const loaded = new Map();
            loadedFiles.forEach(file => {
                const key = fileTargetKey(file);
                if (!loaded.has(key)) loaded.set(key, { key, names: [], isReturn: true });
                const entry = loaded.get(key);
                entry.names.push(file.name);
                entry.isReturn = entry.isReturn && isReturnTravelFile(file);
            });
            // Zugeordnet, aber nicht geladen (alte Schedules): eine Sammelzeile mit "Remove" statt einer Zeile je Schluessel
            const missing = [...new Set(working.rows.flatMap(row => row.files))].filter(key => !loaded.has(key));
            const entries = [...loaded.values()];
            const rowOf = key => working.rows.findIndex(row => row.files.includes(key));

            const list = document.createElement("div");
            list.className = "wps-assign-list";
            const selects = [];
            const update = () => {
                let open = 0;
                entries.forEach((entry, index) => {
                    const unassigned = rowOf(entry.key) < 0 && !entry.isReturn;
                    if (unassigned) open++;
                    selects[index].line.classList.toggle("is-unassigned", unassigned);
                });
                title.textContent = `Schedule assignment${open ? ` · ${open} not assigned` : ""}`;
                title.classList.toggle("is-open", open > 0);
            };
            entries.forEach(entry => {
                const line = document.createElement("label");
                line.className = "wps-assign-line";
                line.dataset.key = entry.key;
                const key = document.createElement("span");
                key.className = "wps-assign-key";
                key.textContent = entry.key;
                const name = document.createElement("span");
                name.className = "wps-assign-name";
                name.textContent = entry.isReturn ? `${entry.names.join(", ")} · return travel` : entry.names.join(", ");
                name.title = name.textContent;
                const reason = document.createElement("span");
                reason.className = "wps-assign-reason";
                const showReason = () => {
                    const info = wpsAssignReasons[entry.key];
                    const assignedNow = rowOf(entry.key) >= 0;
                    reason.textContent = !info || entry.isReturn ? "" : info.manual ? "" : info.none && !assignedNow ? info.none
                        : info.reason && assignedNow ? `by ${info.reason}${info.score ? ` (${info.score.fit}/${info.score.total} ok)` : ""}` : "";
                    reason.title = reason.textContent ? "How the schedule was assigned automatically" : "";
                };
                const select = document.createElement("select");
                select.className = "wps-assign-select";
                select.setAttribute("aria-label", `WPS pass of ${entry.key}`);
                const fill = () => {
                    const current = rowOf(entry.key);
                    select.replaceChildren(new Option("— none —", "", false, current < 0));
                    working.rows.forEach((row, index) => select.add(new Option(row.label || `Row ${index + 1}`, String(index), false, index === current)));
                };
                fill();
                select.onchange = () => {
                    working.rows.forEach(row => { row.files = row.files.filter(item => item !== entry.key); });
                    if (select.value !== "") working.rows[Number(select.value)].files.push(entry.key);
                    wpsAssignReasons[entry.key] = { manual: true };
                    wpsAutoSeen.add(entry.key);
                    showReason();
                    markDirty();
                    update();
                    onChange();
                };
                showReason();
                line.append(key, name, select, reason);
                list.appendChild(line);
                selects.push({ line, fill });
            });
            if (missing.length) {
                const stale = document.createElement("div");
                stale.className = "wps-assign-stale";
                stale.id = "wpsAssignStale";
                const text = document.createElement("span");
                text.textContent = `${missing.length} schedule(s) assigned but not loaded: ${missing.join(", ")}`;
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "btn-secondary";
                remove.id = "wpsRemoveStaleBtn";
                remove.textContent = "Remove";
                remove.title = "Remove the schedules that are not loaded from the WPS assignment (apply to keep the change).";
                remove.onclick = () => {
                    working.rows.forEach(row => { row.files = row.files.filter(item => loaded.has(item)); });
                    markDirty();
                    renderWps();
                };
                stale.append(text, remove);
                list.appendChild(stale);
            }
            if (working.autoNote) {
                const note = document.createElement("p");
                note.className = "wps-note wps-assign-auto";
                note.textContent = working.autoNote;
                list.prepend(note);
            }
            if (!entries.length) {
                const empty = document.createElement("p");
                empty.className = "wps-empty";
                empty.textContent = "Load schedules in the editor to assign them to the WPS passes.";
                list.appendChild(empty);
            }
            panel.appendChild(list);
            update();
            // labels of the passes changed: refresh the choices
            panel.refreshLabels = () => selects.forEach(item => item.fill());
            return panel;
        }

        // Alter Name: zeichnet die ganze Seite Heat Input & WPS neu (05-heat-input.js)
        function renderWps() { renderHeatTool(); }

        // Kopfdaten der WPS (141-m) als editierbare Felder; Aenderungen gelten mit "Apply" wie die Bereiche.
        function renderWpsInfoCard(working, markDirty) {
            if (!working.info) working.info = {};
            const box = document.createElement("div");
            box.className = "wps-info";
            box.id = "wpsInfoPanel";
            const heading = document.createElement("h4");
            heading.className = "wps-assign-title";
            heading.textContent = "WPS details (141-m)";
            const grid = document.createElement("div");
            grid.className = "wps-info-grid";
            WPS_INFO_KEYS.forEach(key => {
                const field = document.createElement("label");
                field.className = "wps-info-field";
                const name = document.createElement("span");
                name.textContent = WPS_INFO_FIELDS[key].label;
                const input = document.createElement("input");
                input.type = "text";
                input.id = `wpsInfo-${key}`;
                input.value = working.info[key] || "";
                input.placeholder = "not found";
                input.title = input.value;
                input.oninput = () => { working.info[key] = input.value; input.title = input.value; markDirty(); };
                field.append(name, input);
                grid.appendChild(field);
            });
            box.append(heading, grid);
            // Hinweise aus der WPS: Haekchen = in den Notes der Programmuebersicht zeigen, Text editierbar
            if (!Array.isArray(working.weldNotes)) working.weldNotes = [];
            if (working.weldNotes.length) {
                const notesTitle = document.createElement("h4");
                notesTitle.className = "wps-assign-title wps-notes-title";
                const countText = () => `Welding notes from the WPS · ${working.weldNotes.filter(note => note.use).length} of ${working.weldNotes.length} in the program overview`;
                notesTitle.textContent = countText();
                const list = document.createElement("div");
                list.className = "wps-weld-notes";
                list.id = "wpsWeldNotes";
                working.weldNotes.forEach((note, index) => {
                    const row = document.createElement("div");
                    row.className = "wps-weld-note";
                    const use = document.createElement("input");
                    use.type = "checkbox";
                    use.checked = note.use;
                    use.title = "Show this note in the program overview";
                    use.setAttribute("aria-label", `Use note ${index + 1}`);
                    const text = document.createElement("textarea");
                    text.rows = 1;
                    text.value = note.text;
                    text.setAttribute("aria-label", `Note ${index + 1}`);
                    text.classList.toggle("is-unused", !note.use);
                    use.onchange = () => { note.use = use.checked; text.classList.toggle("is-unused", !note.use); notesTitle.textContent = countText(); markDirty(); };
                    text.oninput = () => { note.text = text.value; markDirty(); };
                    row.append(use, text);
                    list.appendChild(row);
                });
                box.append(notesTitle, list);
            }
            return box;
        }

        // WPS-Teil der Seite; der Heat Input kommt in den Platzhalter #heatInputSection (vor der WPS-Pruefung).
        function renderWpsSections(content) {
            const store = readWpsStore();
            const working = wpsDraft || (store ? { document: store.document, wpsNumber: store.wpsNumber, page: store.page ?? null, info: { ...store.info }, weldNotes: store.weldNotes.map(note => ({ ...note })), rows: store.rows.map(normalizeWpsRow), notes: [], lines: null } : null);
            // Neu geladene Schedules ohne Zeile einer gespeicherten WPS automatisch zuordnen (als Entwurf, mit Apply)
            if (store && !wpsDraft && working) {
                const fresh = wpsUnassignedKeys(working.rows).filter(key => !wpsAutoSeen.has(key));
                fresh.forEach(key => wpsAutoSeen.add(key));
                if (fresh.length && autoAssignWps(working.rows, { only: fresh }).count) {
                    const count = fresh.filter(key => working.rows.some(row => row.files.includes(key))).length;
                    working.autoNote = `${count} schedule(s) assigned automatically – check and Apply`;
                    wpsDraft = working;
                }
            }
            // Step bar: load → check ranges → assign → apply → check / fit
            const stepState = { loaded: Boolean(working), emptyRows: 0, unassigned: 0, dirty: false, applied: Boolean(store), check: null };
            const steps = document.createElement("ol");
            steps.className = "wps-steps";
            steps.id = "wpsSteps";
            content.appendChild(steps);
            const updateSteps = () => renderWpsSteps(steps, stepState);

            /* Import */
            const importPanel = document.createElement("div");
            importPanel.className = "panel wps-panel";
            importPanel.id = "wpsImportPanel";
            const importTitle = document.createElement("h3");
            importTitle.className = "wps-title";
            importTitle.textContent = "WPS document";
            importPanel.appendChild(importTitle);
            const collapsible = Boolean(store) && !wpsDraft;
            if (collapsible) makeWpsCollapsible(importPanel, "import", importTitle, store.document || "entered manually");
            const drop = document.createElement("div");
            drop.className = "wps-drop";
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".pdf,application/pdf";
            input.id = "wpsFileInput";
            input.hidden = true;
            const pick = document.createElement("button");
            pick.type = "button";
            pick.className = "btn-primary";
            pick.textContent = "Load WPS (PDF)…";
            pick.onclick = () => input.click();
            pick.title = "Digital PDF (text can be selected). The parameter table is read per pass; the values are shown below for checking before they are applied.";
            const hint = document.createElement("span");
            hint.className = "wps-hint";
            hint.textContent = "Digital PDF";
            const status = document.createElement("span");
            status.className = "wps-status";
            status.id = "wpsStatus";
            drop.append(pick, input, hint, status);
            if (store) {
                const remove = document.createElement("button");
                remove.type = "button";
                remove.id = "wpsRemoveBtn";
                remove.className = "btn-secondary wps-remove-btn";
                remove.textContent = "Remove WPS";
                remove.title = "Remove the applied WPS: ranges, schedule assignment and the heat input target ranges from the WPS. Own target ranges and the schedules stay unchanged.";
                remove.onclick = () => {
                    const name = [store.wpsNumber ? `WPS ${store.wpsNumber}` : "", store.document].filter(Boolean).join(" · ") || "the WPS";
                    if (!window.confirm(`Remove ${name}? Its ranges, the schedule assignment and its heat input target ranges are deleted.`)) return;
                    removeWps();
                    renderWps();
                    document.getElementById("status").textContent = `WPS removed: ${name}.`;
                };
                drop.appendChild(remove);
            }
            const load = async file => {
                if (!file) return;
                status.textContent = `Reading ${file.name}…`;
                status.classList.remove("is-error");
                try {
                    const lines = await readWpsPdf(file);
                    if (!lines.length) throw new Error("The PDF contains no text (scanned document?). Enter the values manually.");
                    const parsed = parseWpsDocument(lines);
                    wpsDraft = {
                        document: file.name, wpsNumber: parsed.wpsNumber, page: parsed.forms?.[0]?.page ?? null, info: { ...parsed.info }, weldNotes: normalizeWpsWeldNotes(parsed.weldNotes),
                        rows: assignWpsFiles(parsed.rows.map(normalizeWpsRow)), notes: parsed.notes, lines,
                        forms: parsed.forms || null, formIndex: 0
                    };
                    renderWps();
                    const formInfo = parsed.forms?.length > 1 ? ` ${parsed.forms.length} WPS forms in the document (pages ${parsed.forms.map(form => form.page).join(", ")}); showing page ${parsed.forms[0].page}.` : "";
                    document.getElementById("wpsStatus").textContent = `${file.name}: ${parsed.rows.length} pass row(s) found${parsed.wpsNumber ? `, WPS ${parsed.wpsNumber}` : ""}.${formInfo} Check the values and click "Apply".`;
                } catch (error) {
                    // Nicht lesbar (z. B. gescannt): Tabelle zum Ausfuellen von Hand anbieten.
                    wpsDraft = { document: file.name, wpsNumber: "", rows: assignWpsFiles(["Root", "Hot pass", "Fill", "Cap"].map(type => normalizeWpsRow({ label: type, passType: type }))), notes: [], lines: null };
                    renderWps();
                    const message = document.getElementById("wpsStatus");
                    message.textContent = `Could not read ${file.name}: ${error.message}`;
                    message.classList.add("is-error");
                }
            };
            input.onchange = () => { load(input.files[0]); input.value = ""; };
            drop.addEventListener("dragover", event => { event.preventDefault(); drop.classList.add("is-over"); });
            drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
            drop.addEventListener("drop", event => {
                event.preventDefault();
                drop.classList.remove("is-over");
                const file = [...event.dataTransfer.files].find(item => /\.pdf$/i.test(item.name));
                if (file) load(file);
            });
            importPanel.appendChild(drop);
            content.appendChild(importPanel);

            if (!working) {
                const empty = document.createElement("p");
                empty.className = "wps-empty";
                empty.textContent = "No WPS imported yet.";
                const manual = document.createElement("button");
                manual.type = "button";
                manual.className = "btn-secondary";
                manual.textContent = "Enter ranges manually";
                manual.onclick = () => {
                    wpsDraft = { document: "", wpsNumber: "", rows: assignWpsFiles(["Root", "Hot pass", "Fill", "Cap"].map(type => normalizeWpsRow({ label: type, passType: type }))), notes: [], lines: null };
                    renderWps();
                };
                const slot = document.createElement("div");
                slot.id = "heatInputSection";
                importPanel.append(empty, manual);
                content.appendChild(slot);
                updateSteps();
                return;
            }

            /* Bereiche (editierbar) */
            const rangePanel = document.createElement("div");
            rangePanel.className = "panel wps-panel";
            rangePanel.id = "wpsRangePanel";
            const title = document.createElement("h3");
            title.className = "wps-title";
            title.textContent = wpsDraft ? "Ranges read from the WPS (not applied yet)" : `WPS ranges in use${store.document ? ` – ${store.document}${store.page ? `, page ${store.page}` : ""}` : ""}`;
            rangePanel.appendChild(title);
            const meta = document.createElement("label");
            meta.className = "wps-meta";
            const numberInput = document.createElement("input");
            numberInput.type = "text";
            numberInput.value = working.wpsNumber || "";
            numberInput.id = "wpsNumberInput";
            numberInput.oninput = () => { working.wpsNumber = numberInput.value.trim(); markDirty(); };
            meta.append(document.createTextNode("WPS no. "), numberInput);
            rangePanel.appendChild(meta);
            // Mehrere WPS-Formulare im Dokument: Auswahl
            if (working.forms?.length > 1) {
                const formLabel = document.createElement("label");
                formLabel.className = "wps-meta wps-form-choice";
                const formSelect = document.createElement("select");
                formSelect.id = "wpsFormSelect";
                working.forms.forEach((form, index) => formSelect.add(new Option(
                    `Page ${form.page}${form.wpsNumber ? ` – ${form.wpsNumber}` : ""} (${form.rows.length} pass row(s))`, String(index), false, index === working.formIndex)));
                formSelect.onchange = () => {
                    const form = working.forms[Number(formSelect.value)];
                    Object.assign(working, {
                        formIndex: Number(formSelect.value), page: form.page, wpsNumber: form.wpsNumber, info: { ...form.info }, weldNotes: normalizeWpsWeldNotes(form.weldNotes),
                        rows: assignWpsFiles(form.rows.map(normalizeWpsRow)), notes: form.notes
                    });
                    wpsDraft = working;
                    renderWps();
                };
                formLabel.append(document.createTextNode("WPS in the document: "), formSelect);
                rangePanel.appendChild(formLabel);
            }
            (working.notes || []).forEach(note => {
                const line = document.createElement("p");
                line.className = "wps-note";
                line.textContent = note;
                rangePanel.appendChild(line);
            });
            rangePanel.appendChild(renderWpsInfoCard(working, () => markDirty()));

            let dirty = Boolean(wpsDraft);
            const applyBtn = document.createElement("button");
            const actions = document.createElement("div");
            const pending = document.createElement("span");
            function markDirty() {
                dirty = true;
                applyBtn.disabled = false;
                if (!wpsDraft) wpsDraft = working;
                actions.classList.add("is-dirty");
                stepState.dirty = true;
                stepState.emptyRows = wpsEmptyRows(working.rows);
                stepState.unassigned = wpsUnassignedKeys(working.rows).length;
                updateSteps();
            }
            stepState.dirty = dirty;
            stepState.emptyRows = wpsEmptyRows(working.rows);
            stepState.unassigned = wpsUnassignedKeys(working.rows).length;

            // Ranges as cards (one per WPS pass): name, type, assigned schedules, then one line per parameter (min/max)
            const cards = document.createElement("div");
            cards.className = "wps-range-cards";
            const filesCells = [];
            const assignment = renderWpsAssignment(working, markDirty, () => filesCells.forEach(item => { item.cell.textContent = item.row.files.join(", ") || "—"; }));
            assignment.id = "wpsAssignPanel";
            const numberField = (value, className, onInput) => {
                const field = document.createElement("input");
                field.type = "text";
                field.inputMode = "decimal";
                field.className = `wps-number-input ${className}`;
                field.value = value === null ? "" : String(value);
                field.oninput = () => { onInput(field.value.trim() === "" ? null : parseNumberInput(field.value)); markDirty(); };
                return field;
            };
            working.rows.forEach((row, rowIndex) => {
                const card = document.createElement("div");
                card.className = "wps-range-card";
                card.dataset.row = String(rowIndex);
                const head = document.createElement("div");
                head.className = "wps-card-head";
                const label = document.createElement("input");
                label.type = "text";
                label.className = "wps-label-input";
                label.value = row.label;
                label.placeholder = "Pass";
                label.setAttribute("aria-label", "Pass name");
                label.oninput = () => { row.label = label.value; assignment.refreshLabels(); markDirty(); };
                const select = document.createElement("select");
                select.className = "wps-type-select";
                select.setAttribute("aria-label", "Pass type");
                WPS_PASS_TYPES.forEach(type => select.add(new Option(type, type, false, type === row.passType)));
                select.onchange = () => { row.passType = select.value; markDirty(); };
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "btn-secondary wps-remove";
                remove.textContent = "✕";
                remove.title = "Remove row";
                remove.onclick = () => { working.rows.splice(rowIndex, 1); if (!wpsDraft) wpsDraft = working; renderWps(); };
                head.append(label, select, remove);
                // assigned schedules (read only; chosen in the list „Schedule assignment“ above)
                const files = document.createElement("div");
                files.className = "wps-card-files";
                const filesLabel = document.createElement("span");
                filesLabel.textContent = "Schedules: ";
                const filesCell = document.createElement("span");
                filesCell.className = "wps-files-cell";
                filesCell.textContent = row.files.join(", ") || "—";
                filesCells.push({ cell: filesCell, row });
                files.append(filesLabel, filesCell);
                const table = document.createElement("table");
                table.className = "wps-card-table";
                table.innerHTML = "<thead><tr><th></th><th>min</th><th>max</th><th></th><th></th></tr></thead>";
                const body = document.createElement("tbody");
                WPS_FIELD_KEYS.forEach(key => {
                    const parts = WPS_SUB_PARTS.filter(part => row[key][part]);
                    // Fields with two parts (P/B, dwell In/Out) can be split into separate ranges by hand and joined again
                    const splitParts = WPS_CHECK_PARTS[key].length === 2 ? WPS_CHECK_PARTS[key].map(item => item.part) : null;
                    const splitButton = split => {
                        if (!splitParts) return null;
                        const tags = splitParts.map(part => WPS_PART_TAGS[part]).join("/");
                        const button = document.createElement("button");
                        button.type = "button";
                        button.className = "btn-secondary wps-split-btn";
                        button.textContent = split ? "Split" : "Join";
                        button.setAttribute("aria-label", split ? `Split ${tags}` : `Join ${tags}`);
                        button.title = split
                            ? `Enter separate ranges for ${splitParts.map(part => WPS_PART_TAGS[part]).join(" and ")}`
                            : "Use one range for both (the union of the two ranges)";
                        button.onclick = () => {
                            if (split) splitParts.forEach(part => { row[key][part] = { min: row[key].min, max: row[key].max }; });
                            else WPS_SUB_PARTS.forEach(part => { delete row[key][part]; });
                            markDirty();
                            renderWps();
                        };
                        return button;
                    };
                    const line = (name, minField, maxField, button = null) => {
                        const tr = document.createElement("tr");
                        tr.dataset.field = key;
                        const th = document.createElement("th");
                        th.textContent = name;
                        const unit = document.createElement("td");
                        unit.className = "wps-card-unit";
                        unit.textContent = WPS_FIELDS[key].unit;
                        const minCell = document.createElement("td");
                        minCell.appendChild(minField);
                        const maxCell = document.createElement("td");
                        maxCell.appendChild(maxField);
                        const action = document.createElement("td");
                        action.className = "wps-card-action";
                        if (button) action.appendChild(button);
                        tr.append(th, minCell, maxCell, unit, action);
                        body.appendChild(tr);
                    };
                    if (!parts.length) {
                        line(WPS_FIELDS[key].label,
                            numberField(row[key].min, `wps-${key}-min`, value => { row[key].min = Number.isFinite(value) ? value : null; }),
                            numberField(row[key].max, `wps-${key}-max`, value => { row[key].max = Number.isFinite(value) ? value : null; }),
                            splitButton(true));
                        return;
                    }
                    // Separate ranges for pulse (P) and background (B) or in/out dwell: one line each, min/max = union
                    parts.forEach((part, index) => {
                        const field = bound => numberField(row[key][part][bound], `wps-${key}-${part}-${bound}`, value => {
                            row[key][part][bound] = Number.isFinite(value) ? value : null;
                            const values = parts.map(name => row[key][name][bound]).filter(item => item !== null);
                            row[key][bound] = values.length ? (bound === "min" ? Math.min(...values) : Math.max(...values)) : null;
                        });
                        line(`${WPS_FIELDS[key].label} ${WPS_PART_TAGS[part]}`, field("min"), field("max"), index === 0 ? splitButton(false) : null);
                    });
                });
                table.appendChild(body);
                card.append(head, files, table);
                cards.appendChild(card);
            });
            rangePanel.appendChild(assignment);
            const cardsTitle = document.createElement("h4");
            cardsTitle.className = "wps-assign-title wps-cards-title";
            cardsTitle.textContent = "Ranges per pass";
            rangePanel.append(cardsTitle, cards);

            // Bar at the bottom (sticky): add a row, apply, discard; shows when changes are not applied yet
            actions.className = `wps-actions wps-apply-bar${dirty ? " is-dirty" : ""}`;
            actions.id = "wpsApplyBar";
            pending.className = "wps-pending";
            pending.textContent = "Changes not applied yet";
            const addRow = document.createElement("button");
            addRow.type = "button";
            addRow.className = "btn-secondary";
            addRow.textContent = "+ Add row";
            addRow.onclick = () => { working.rows.push(normalizeWpsRow({ label: "", passType: "Other" })); if (!wpsDraft) wpsDraft = working; renderWps(); };
            applyBtn.type = "button";
            applyBtn.className = "btn-primary";
            applyBtn.id = "wpsApplyBtn";
            applyBtn.textContent = "Apply";
            applyBtn.title = "Store the ranges and set the heat input ranges as target ranges (Heat Input tab)";
            applyBtn.disabled = !dirty;
            applyBtn.onclick = () => {
                const stored = applyWps(working);
                renderWps();
                document.getElementById("status").textContent = `WPS ranges applied (${stored.rows.length} pass row(s)); heat input target ranges updated.`;
            };
            actions.append(addRow, pending, applyBtn);
            if (wpsDraft) {
                const discard = document.createElement("button");
                discard.type = "button";
                discard.className = "btn-secondary";
                discard.textContent = "Discard";
                discard.onclick = () => { wpsDraft = null; renderWps(); };
                actions.appendChild(discard);
            }
            rangePanel.appendChild(actions);
            if (working.lines?.length) {
                const details = document.createElement("details");
                details.className = "wps-raw";
                const summary = document.createElement("summary");
                summary.textContent = `Text read from the PDF${working.page ? ` (page ${working.page})` : ""} for comparison`;
                const pre = document.createElement("pre");
                pre.textContent = working.lines.filter(line => !working.page || line.page === working.page).map(line => line.text).join("\n");
                details.append(summary, pre);
                rangePanel.appendChild(details);
            }
            content.appendChild(rangePanel);
            if (collapsible) makeWpsCollapsible(rangePanel, "ranges", title,
                `${working.wpsNumber ? `WPS ${working.wpsNumber} · ` : ""}${working.info?.material ? `${working.info.material} · ` : ""}${working.rows.length} passes`);
            const heatSlot = document.createElement("div");
            heatSlot.id = "heatInputSection";
            content.appendChild(heatSlot);

            /* Pruefung */
            if (!store) { updateSteps(); return; }
            const checkPanel = document.createElement("div");
            checkPanel.className = "panel wps-panel";
            checkPanel.id = "wpsCheckPanel";
            const checkTitle = document.createElement("h3");
            checkTitle.className = "wps-title";
            checkTitle.textContent = "Check of the loaded schedules";
            checkPanel.appendChild(checkTitle);
            const modeLabel = document.createElement("label");
            modeLabel.className = "wps-meta";
            const mode = document.createElement("select");
            mode.id = "wpsCheckMode";
            mode.add(new Option("Pulse and background separately", "separate", false, store.checkMode !== "mean"));
            mode.add(new Option("Time-weighted mean (dwell/excursion)", "mean", false, store.checkMode === "mean"));
            mode.onchange = () => { saveWpsStore({ ...store, checkMode: mode.value }); renderWps(); };
            modeLabel.append(document.createTextNode("Current, voltage, travel, wire: "), mode);
            checkPanel.appendChild(modeLabel);

            const results = loadedFiles.map((file, fileIndex) => ({ ...wpsCheckFile(file, store), fileIndex }));
            const checked = results.filter(result => result.rows.length);
            // Zaehlung je Wert (Segment × Parameter)
            const counts = { fail: 0, warn: 0 };
            checked.forEach(result => result.entries.forEach(entry => Object.values(entry.values || {}).forEach(value => {
                if (counts[value.status] !== undefined) counts[value.status]++;
            })));
            const summaryLine = document.createElement("p");
            summaryLine.className = "wps-summary";
            summaryLine.id = "wpsSummary";
            const unassigned = results.filter(result => !result.rows.length && !isReturnTravelFile(result.file)).map(result => fileShortLabel(result.file));
            summaryLine.textContent = loadedFiles.length
                ? `${checked.length} file(s) checked · ${counts.fail} value(s) outside the WPS · ${counts.warn} value(s) with override range outside`
                    + (unassigned.length ? ` · no WPS row: ${unassigned.join(", ")}` : "")
                : "Load schedules to check them against the WPS.";
            if (counts.fail) summaryLine.classList.add("is-fail");
            checkPanel.appendChild(summaryLine);
            stepState.check = loadedFiles.length ? { ...counts, checked: checked.length } : null;
            updateSteps();
            if (checked.length) {
                const fitActions = document.createElement("div");
                fitActions.className = "wps-actions wps-fit-actions";
                const fitOverrides = document.createElement("button");
                fitOverrides.type = "button";
                fitOverrides.className = "btn-secondary";
                fitOverrides.id = "wpsFitOverridesBtn";
                fitOverrides.textContent = "Fit Overrides";
                fitOverrides.title = "Set the current and voltage overrides of the selected files to the largest range up to the maximum override (field next to the button) so that no override setting can leave the WPS (each value and the heat input); dwell_max, excursion_max and travel_max are set to 0 %. wire_max likewise up to the maximum within the WPS wire range. Values are not changed.";
                fitOverrides.onclick = () => applyWpsFit("overrides");
                const fitValues = document.createElement("button");
                fitValues.type = "button";
                fitValues.className = "btn-secondary";
                fitValues.id = "wpsFitValuesBtn";
                fitValues.textContent = "Fit Values";
                fitValues.title = "Set current, voltage, wire, dwell and excursion of the selected files to the nearest WPS limit; then correct the heat input with the current (within the WPS current range). The travel speed is never changed.";
                fitValues.onclick = confirmWpsFitValues;
                const scope = " Applies to the selected files with a WPS row; undo with Ctrl+Z; listed in the change log.";
                fitOverrides.title += scope;
                fitValues.title += scope;
                const maxLabel = document.createElement("label");
                maxLabel.className = "wps-override-max";
                maxLabel.title = "Largest override range Fit Overrides may set (current, voltage, wire feed); default 10 %.";
                const maxInput = document.createElement("input");
                maxInput.type = "text";
                maxInput.inputMode = "decimal";
                maxInput.id = "wpsOverrideMax";
                maxInput.value = String(readOverrideMax());
                maxInput.setAttribute("aria-label", "Maximum override (%)");
                maxInput.onchange = () => {
                    const value = parseOverrideMax(maxInput.value);
                    if (value === null) {
                        maxInput.value = String(readOverrideMax());
                        document.getElementById("status").textContent = "Maximum override: enter a number from 0 to 100 %.";
                        return;
                    }
                    saveOverrideMax(value);
                    maxInput.value = String(value);
                    document.getElementById("status").textContent = `Maximum override for Fit Overrides: ${value} %.`;
                };
                maxInput.onkeydown = event => { if (event.key === "Enter") maxInput.blur(); };
                maxLabel.append(document.createTextNode("Max. override"), maxInput, document.createTextNode("%"));
                fitActions.append(maxLabel, fitOverrides, fitValues);
                checkPanel.appendChild(fitActions);
                const fitResult = document.createElement("div");
                fitResult.className = "wps-fit-result";
                fitResult.id = "wpsFitResult";
                checkPanel.appendChild(fitResult);
            }
            if (checked.length) {
                // Tabelle: je WPS-Lage eine Gruppenzeile mit den Bereichen, darunter je Datei/Segment eine Zeile;
                // Puls (P) und Grund (B) in eigenen Spalten, Status als Wort.
                const mean = store.checkMode === "mean";
                // Spalten je Feld (P/B, In/Out oder ein Wert); im Mittelwert-Modus P/B zusammengefasst
                const fieldParts = key => (mean && WPS_CHECK_PARTS[key][0].part === "pri" ? [{ part: "mean", tag: "mean" }] : WPS_CHECK_PARTS[key]);
                const columnCount = 2 + WPS_FIELD_KEYS.reduce((sum, key) => sum + fieldParts(key).length, 0);
                const checkTable = document.createElement("table");
                checkTable.className = "heat-table wps-check-table";
                checkTable.innerHTML = "<thead><tr><th rowspan=\"2\">Schedule</th>"
                    + WPS_FIELD_KEYS.map(key => `<th colspan="${fieldParts(key).length}" class="wps-col-group">${WPS_FIELDS[key].label} (${WPS_FIELDS[key].unit})</th>`).join("")
                    + "<th rowspan=\"2\">Status</th></tr><tr class=\"heat-unit-row\">"
                    + WPS_FIELD_KEYS.map(key => fieldParts(key).map((item, index) => `<th class="num${index === 0 ? " wps-col-group" : ""}">${item.tag}</th>`).join("")).join("")
                    + "</tr></thead>";
                const checkBody = document.createElement("tbody");
                const statusWord = { ok: "OK", warn: "Override", fail: "Outside", na: "–", off: "Off" };
                const worst = list => (list.some(item => item.status === "fail") ? "fail" : list.some(item => item.status === "warn") ? "warn" : list.length ? "ok" : "na");
                const describeCheck = (check, key) => {
                    const part = { pri: "pulse", bkg: "background", in: "in-dwell", out: "out-dwell", mean: "mean", "": "nominal" }[check.part];
                    const state = { ok: "inside", warn: "override range outside", fail: "outside", na: "–" }[check.status];
                    const span = check.low !== undefined ? ` (override ${formatWpsNumber(check.low, key)} – ${formatWpsNumber(check.high, key)})` : "";
                    const marginText = key === "heat" && readHeatMargin().value ? ` (safety margin ${describeWpsRange(heatMarginRange(check.row[key]), key)})` : "";
                    return `${check.row.label}: ${part} ${formatWpsNumber(check.value, key)} ${WPS_FIELDS[key].unit}, WPS ${describeWpsRange(check.row[key], key)}${marginText} → ${state}${span}`;
                };
                // Gruppen nach zugeordneten WPS-Zeilen (Reihenfolge wie in der WPS)
                const groups = [];
                checked.forEach(result => {
                    const key = result.rows.map(row => store.rows.indexOf(row)).join("+");
                    let group = groups.find(item => item.key === key);
                    if (!group) groups.push(group = { key, rows: result.rows, results: [] });
                    group.results.push(result);
                });
                groups.sort((x, y) => store.rows.indexOf(x.rows[0]) - store.rows.indexOf(y.rows[0]));
                groups.forEach(group => {
                    const groupRow = document.createElement("tr");
                    groupRow.className = "wps-group-row";
                    const name = document.createElement("td");
                    name.className = "wps-group-name";
                    name.textContent = group.rows.map(row => row.label).join(" + ");
                    groupRow.appendChild(name);
                    const rangeCell = (key, span, part = "", separator = true) => {
                        const td = document.createElement("td");
                        td.className = `num wps-range-cell${separator ? " wps-col-group" : ""}`;
                        if (span) td.colSpan = span;
                        const range = wpsCombinedRange(group.rows, key, part);
                        td.textContent = describeWpsRange(range, key);
                        if (key === "heat" && readHeatMargin().value && range) {
                            const margin = document.createElement("div");
                            margin.className = "wps-margin-range";
                            margin.textContent = `margin ${describeWpsRange(heatMarginRange(range), key)}`;
                            td.appendChild(margin);
                        }
                        return td;
                    };
                    // Getrennte Teilbereiche (P/B, In/Out) unter ihren Spalten, sonst ein Bereich ueber alle Spalten des Felds
                    WPS_FIELD_KEYS.forEach(key => {
                        const parts = fieldParts(key);
                        const split = parts.length > 1 && group.rows.some(row => parts.some(item => row[key][item.part]));
                        if (split) parts.forEach((item, index) => groupRow.appendChild(rangeCell(key, 0, item.part, index === 0)));
                        else groupRow.appendChild(rangeCell(key, parts.length > 1 ? parts.length : 0));
                    });
                    const rangeLabel = document.createElement("td");
                    rangeLabel.className = "wps-range-label";
                    rangeLabel.textContent = "WPS range";
                    groupRow.appendChild(rangeLabel);
                    checkBody.appendChild(groupRow);
                    group.results.forEach(result => {
                        const segmentCount = result.file.sections.segments.length;
                        result.entries.forEach(entry => {
                            const segment = result.file.sections.segments[entry.segmentIndex];
                            const tr = document.createElement("tr");
                            const status = entry.disabled ? "off" : entry.status;
                            tr.className = `heat-segment-row wps-segment-row is-${status}`;
                            tr.dataset.file = result.file.name;
                            tr.tabIndex = 0;
                            tr.title = "Open segment";
                            tr.onclick = () => openHeatInputSegment(result.fileIndex, entry.segmentIndex);
                            tr.onkeydown = event => { if (event.key === "Enter") tr.click(); };
                            const label = document.createElement("td");
                            label.className = "wps-schedule-name";
                            label.textContent = result.file.name.replace(/\.xml$/i, "")
                                + (segmentCount > 1 ? ` · Seg ${segmentDisplayNumber(segment, entry.segmentIndex)}` : "");
                            tr.appendChild(label);
                            const valueCell = (key, checks, part, span, first) => {
                                const td = document.createElement("td");
                                td.className = "num wps-cell";
                                if (span) td.colSpan = span;
                                if (first) td.classList.add("wps-col-group");
                                if (!checks.length) { td.textContent = "–"; return td; }
                                td.classList.add(`is-${worst(checks)}`);
                                td.dataset.field = key;
                                td.dataset.part = part;
                                td.textContent = formatWpsNumber(checks[0].value, key);
                                td.title = checks.map(check => describeCheck(check, key)).join("\n");
                                return td;
                            };
                            WPS_FIELD_KEYS.forEach(key => {
                                const parts = fieldParts(key);
                                const checks = entry.values[key]?.checks || [];
                                if (entry.disabled) { tr.appendChild(valueCell(key, [], "", parts.length > 1 ? parts.length : 0, true)); return; }
                                parts.forEach((item, index) => tr.appendChild(valueCell(key, checks.filter(check => check.part === item.part), item.part, 0, index === 0)));
                            });
                            const statusCell = document.createElement("td");
                            statusCell.className = `wps-status-cell is-${status}`;
                            statusCell.textContent = statusWord[status] || "–";
                            tr.appendChild(statusCell);
                            checkBody.appendChild(tr);
                        });
                    });
                });
                if (unassigned.length) {
                    const row = document.createElement("tr");
                    row.className = "wps-unassigned-row";
                    const cell = document.createElement("td");
                    cell.colSpan = columnCount;
                    cell.textContent = `Not checked (no WPS pass assigned): ${unassigned.join(", ")}`;
                    row.appendChild(cell);
                    checkBody.appendChild(row);
                }
                checkTable.appendChild(checkBody);
                const checkWrap = document.createElement("div");
                checkWrap.className = "heat-table-wrap";
                checkWrap.appendChild(checkTable);
                checkPanel.appendChild(checkWrap);
                const legend = document.createElement("p");
                legend.className = "wps-hint";
                legend.textContent = "P = primary, B = background · Outside: value outside the WPS · Override: value ± override reaches outside";
                legend.title = "P = primary (pri), B = background (bkg). Override: value inside, but value ± override (pri/bkg_amp_max, avc_override_max, travel_max, wire_max, dwell_max, excursion_max; heat input min/max) reaches outside. Dwell: In = indwell, Out = outdwell. Travel and wire converted from in/min. Click a row to open the segment; hover a value for details.";
                checkPanel.appendChild(legend);
            }
            content.appendChild(checkPanel);
        }

        // Batch Save: Segmente ausserhalb der WPS melden (wie die Heat-Input-Pruefung).
        const wpsSaveModal = document.getElementById("wpsSaveModal");
        let pendingWpsSave = null;
        function confirmWpsBeforeSave(files, proceed) {
            const store = readWpsStore();
            if (!store) { proceed(); return; }
            const problems = [];
            files.filter(Boolean).forEach(file => {
                wpsCheckFile(file, store).entries.filter(entry => entry.status === "fail").forEach(entry => {
                    const fields = WPS_FIELD_KEYS.filter(key => entry.values[key]?.status === "fail").map(key => WPS_FIELDS[key].label.toLowerCase());
                    const segmentNumber = segmentDisplayNumber(file.sections.segments[entry.segmentIndex], entry.segmentIndex);
                    problems.push(`${fileShortLabel(file)} · Segment ${segmentNumber}: ${fields.join(", ")}`);
                });
            });
            if (!problems.length) { proceed(); return; }
            document.getElementById("wpsSaveText").textContent = `${problems.length} segment(s) have values outside the WPS${store.wpsNumber ? ` ${store.wpsNumber}` : ""}. Save anyway?`;
            const list = document.getElementById("wpsSaveList");
            list.replaceChildren();
            problems.slice(0, 8).forEach(text => {
                const line = document.createElement("div");
                line.className = "schema-save-line";
                line.textContent = text;
                list.appendChild(line);
            });
            if (problems.length > 8) {
                const more = document.createElement("div");
                more.className = "schema-save-line";
                more.textContent = `… and ${problems.length - 8} more`;
                list.appendChild(more);
            }
            pendingWpsSave = proceed;
            openModal(wpsSaveModal, document.getElementById("wpsSaveCancelBtn"));
        }
        document.getElementById("wpsSaveCancelBtn").onclick = () => {
            pendingWpsSave = null;
            closeModal(wpsSaveModal);
            document.getElementById("status").textContent = "Batch save cancelled: values outside the WPS (Tools › Heat Input & WPS).";
        };
        document.getElementById("wpsSaveShowBtn").onclick = () => {
            pendingWpsSave = null;
            closeModal(wpsSaveModal);
            openHeatTool("wps");
        };
        document.getElementById("wpsSaveConfirmBtn").onclick = () => {
            const proceed = pendingWpsSave;
            pendingWpsSave = null;
            closeModal(wpsSaveModal);
            if (proceed) proceed();
        };

