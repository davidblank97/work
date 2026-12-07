        // ---- Language EN/DE ---------------------------------------------------------------------------
        // The UI is written in English. In German mode every text node and the attributes title/placeholder/aria-label
        // are looked up in DE (exact text, inner whitespace collapsed) or in DE_PATTERNS. The English original is kept,
        // so switching back works without reload. apply() runs after every render.
        const TrackRingI18n = (() => {
            const KEY = "trackRingLanguage";
            const DE = {
                "Track Ring Correction": "Laufring-Korrektur",
                "In development – check the results before using them at the machine.": "In Entwicklung – Ergebnisse vor dem Einsatz an der Maschine prüfen.",
                "1. Measurement": "1. Messung",
                "OSC position with the torch centred over the joint (OSC Position Feedback), at the four clock positions.": "OSC-Position mit dem Brenner mittig über der Fuge (OSC Position Feedback), an den vier Uhr-Positionen.",
                "12 o'clock": "12 Uhr", "3 o'clock": "3 Uhr", "6 o'clock": "6 Uhr", "9 o'clock": "9 Uhr",
                "Tolerance": "Toleranz",
                "2. Pipe and travel": "2. Rohr und Fahrt",
                "Load schedule (XML)…": "Schedule laden (XML)…",
                "Use manual values": "Eigene Werte verwenden",
                "Diameter (mm)": "Durchmesser (mm)",
                "Track ring Ø (mm, info)": "Laufring-Ø (mm, Info)",
                "Travel speed (mm/min)": "Schweißgeschwindigkeit (mm/min)",
                "Turns": "Umdrehungen",
                "Travel direction": "Fahrtrichtung",
                "12 → 3 → 6 → 9 (clockwise)": "12 → 3 → 6 → 9 (im Uhrzeigersinn)",
                "12 → 9 → 6 → 3 (counter-clockwise)": "12 → 9 → 6 → 3 (gegen den Uhrzeigersinn)",
                "3. Start and correction": "3. Start und Korrektur",
                "Start of bead 1 (°, 0 = 12 o'clock)": "Start Raupe 1 (°, 0 = 12 Uhr)",
                "Offset per bead (°)": "Versatz je Raupe (°)",
                "Bead": "Raupe",
                "Correction": "Korrektur",
                "Next correction in": "Nächste Korrektur in",
                "No further corrections": "Keine weiteren Korrekturen",
                "at 1 step difference": "bei 1 Schritt Abweichung",
                "every … °": "alle … °",
                "every … s": "alle … s",
                "OSC step per press (mm)": "OSC-Schritt je Tastendruck (mm)",
                "OSC OUT raises the position value": "OSC OUT erhöht den Positionswert",
                "Invert arrows (OUT ← / IN →)": "Pfeile umkehren (OUT ← / IN →)",
                "Announce ahead (s)": "Vorankündigung (s)",
                "Curve": "Kurve",
                "Correction plan": "Korrekturplan",
                "Time": "Zeit", "Angle": "Winkel", "Clock": "Uhr", "Target OSC": "Soll-OSC", "Press": "Drücken",
                "Print plan": "Plan drucken",
                "4. Live": "4. Live",
                "Start": "Start", "Stop": "Stopp",
                "Show on top (PiP)": "Im Vordergrund zeigen (PiP)",
                "Sound": "Ton",
                "Download log (CSV)": "Protokoll herunterladen (CSV)",
                "Ready – start with the arc (button or space bar).": "Bereit – mit dem Lichtbogen starten (Knopf oder Leertaste).",
                "Stopped.": "Gestoppt.",
                "Finished.": "Fertig.",
                "Enter the four measurements.": "Die vier Messwerte eingeben.",
                "Enter diameter and travel speed or load a schedule.": "Durchmesser und Schweißgeschwindigkeit eingeben oder ein Schedule laden.",
                "now": "jetzt",
                "hold": "halten",
                "End: by hand (manual stop, mode 2)": "Ende: von Hand (Handstopp, mode 2)",
                "Measured points": "Messpunkte",
                "Start of the bead": "Start der Raupe",
                "Picture-in-picture is not supported by this browser (Chrome/Edge 116 or newer); the live view stays in this window.": "Picture-in-Picture wird von diesem Browser nicht unterstützt (Chrome/Edge ab 116); die Live-Anzeige bleibt in diesem Fenster.",
                "Language": "Sprache"
            };
            const DE_PATTERNS = [
                [/^Measurement check: the four points deviate from a sine by (.+) mm \(12 \+ 6 vs\. 3 \+ 9\) – check the measurement\.$/, "Messung prüfen: Die vier Punkte weichen um $1 mm von einer Sinuskurve ab (12 + 6 gegen 3 + 9)."],
                [/^Eccentricity (.+) mm · maximum at (.+)° · minimum at (.+)°$/, "Exzentrizität $1 mm · Maximum bei $2° · Minimum bei $3°"],
                [/^Schedule (.+): Ø (.+) mm, (.+) mm\/min, (.+)° in (.+)$/, "Schedule $1: Ø $2 mm, $3 mm/min, $4° in $5"],
                [/^Set the OSC to (.+) mm before the start\.$/, "OSC vor dem Start auf $1 mm stellen."],
                [/^(\d+) corrections, (\d+) presses in total$/, "$1 Korrekturen, insgesamt $2 Tastendrücke"],
                [/^Next: (.+)$/, "Nächste: $1"],
                [/^in (\d+) s$/, "in $1 s"],
                [/^Remaining (.+)$/, "Rest $1"],
                [/^Could not read the schedule: (.+)$/, "Schedule nicht lesbar: $1"],
                [/^Bead (\d+): start at (.+)°$/, "Raupe $1: Start bei $2°"]
            ];
            let lang = (() => { try { return localStorage.getItem(KEY) === "de" ? "de" : "en"; } catch (error) { return "en"; } })();
            const originals = new WeakMap();
            const attrOriginals = new WeakMap();
            const ATTRS = ["title", "placeholder", "aria-label"];

            function translate(text) {
                if (lang !== "de") return text;
                const key = String(text).replace(/\s+/g, " ").trim();
                if (!key) return text;
                if (Object.prototype.hasOwnProperty.call(DE, key)) return DE[key];
                for (const [pattern, replacement] of DE_PATTERNS) if (pattern.test(key)) return key.replace(pattern, replacement);
                return text;
            }
            function apply(root = document.body) {
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                const nodes = [];
                while (walker.nextNode()) nodes.push(walker.currentNode);
                nodes.forEach(node => {
                    if (node.parentElement?.closest("script, style, [data-no-i18n]")) return;
                    if (!originals.has(node)) originals.set(node, node.textContent);
                    const original = originals.get(node);
                    // text changed by the app since the last apply: that is the new original
                    if (node.textContent !== original && node.textContent !== translateExact(original)) originals.set(node, node.textContent);
                    const next = translateExact(originals.get(node));
                    if (node.textContent !== next) node.textContent = next;
                });
                root.querySelectorAll("*").forEach(element => ATTRS.forEach(name => {
                    if (!element.hasAttribute(name)) return;
                    const store = attrOriginals.get(element) || {};
                    const value = element.getAttribute(name);
                    if (store[name] === undefined || (value !== store[name] && value !== translateExact(store[name]))) store[name] = value;
                    attrOriginals.set(element, store);
                    const next = translateExact(store[name]);
                    if (value !== next) element.setAttribute(name, next);
                }));
                document.documentElement.lang = lang;
            }
            const translateExact = text => {
                const trimmed = String(text).trim();
                if (!trimmed) return text;
                const done = translate(trimmed);
                return done === trimmed ? text : text.replace(trimmed, done);
            };
            return {
                get lang() { return lang; },
                set(next) { lang = next === "de" ? "de" : "en"; try { localStorage.setItem(KEY, lang); } catch (error) { /* no storage */ } },
                t: translateExact, apply, DE, DE_PATTERNS
            };
        })();
