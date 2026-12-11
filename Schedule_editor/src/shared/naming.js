        // Naming schema, shared by the Schedule Editor and the WDR Converter (same origin, same localStorage).
        // Which words in a schedule name mark the pass, and which letters mark layer/bead in a WDR log name.
        // The user changes it only as a file: Settings › Naming schema › Export, edit, Import.
        // Rules for pass words (also written into the exported file as "_help"):
        //   - list order = priority, the first match wins (Hot pass 2 before Hot pass 1, Wing before Cap);
        //   - case does not matter, umlauts are normalised (ü = ue, ö = oe, ä = ae, ß = ss);
        //   - a word must start a word in the name (no letter before it), so "hot" does not match "Shot";
        //   - a word must also end there (no letter after a letter, no digit after a digit), unless it ends
        //     with "*": "rueck*" matches "Ruecklauf", "hot" matches "Hot1" but not "Hotwire";
        //   - a space in the word and a letter/digit change allow any "-", "_" or space in the name:
        //     "hot pass 2" matches "Hotpass2", "Hot-Pass_2"; "hot 2" matches "Hot-2" and "Hot2".
        // "var": this file is included in two app templates (editor, WDR); in the built HTML const/let would look
        // like a redeclaration to the editor's checker (at runtime each app runs in its own iframe).
        var NAMING_STORAGE_KEY = "scheduleNamingSchema";
        var NAMING_FORMAT = "liburdi-naming-schema";
        var NAMING_PASS_TYPES = ["return", "root", "hotpass2", "hotpass1", "compensation", "wingcap", "cap", "fill"];
        var NAMING_DEFAULT = {
            format: NAMING_FORMAT,
            version: 1,
            passes: [
                { type: "return", words: ["rueck*", "return*"] },
                { type: "root", words: ["root*", "wurzel*"] },
                { type: "hotpass2", words: ["hot pass 2", "hot 2", "hp 2"] },
                { type: "hotpass1", words: ["hot pass*", "hot", "hp"] },
                { type: "compensation", words: ["comp*", "ausgleich*"] },
                { type: "wingcap", words: ["wing*"] },
                { type: "cap", words: ["cap*", "deck*"] },
                { type: "fill", words: ["fill*", "fuell*", "f out", "f in", "f mid"] }
            ],
            wdr: { layer: ["Layer", "L"], bead: ["Bead", "B"], partSeparator: "." }
        };
        var NAMING_HELP = [
            "Naming schema of the Liburdi Schedule Editor. Edit the words, then import the file in Settings > Naming schema.",
            "passes: pass types in priority order, the first match wins. Types: " + NAMING_PASS_TYPES.join(", ") + ".",
            "Case does not matter, umlauts count as ue/oe/ae.",
            "A word must start a word in the name and end there; a trailing * allows more letters (rueck* = Ruecklauf).",
            "A space in a word, or a change between letters and digits, allows -, _ or a space in the name (hot 2 = Hot-2, Hot2).",
            "wdr: words for layer and bead in the WDR log name (Test-L3-B4.2) and the character before the part number."
        ];

        function namingNormalize(text) {
            return String(text ?? "").toLowerCase()
                .replace(/ü/g, "ue").replace(/ö/g, "oe").replace(/ä/g, "ae").replace(/ß/g, "ss");
        }

        function namingEscape(text) {
            return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        }

        // One pass word -> RegExp on the normalised name.
        function namingWordRegExp(word) {
            const text = namingNormalize(word).trim();
            const prefix = text.endsWith("*");
            const core = prefix ? text.slice(0, -1).trim() : text;
            const tokens = core.match(/[a-z]+|\d+|[^a-z\d\s]+/g) || [];
            const last = core.slice(-1);
            const end = prefix ? "" : /[a-z]/.test(last) ? "(?![a-z])" : /\d/.test(last) ? "(?!\\d)" : "";
            return new RegExp("(?:^|[^a-z])" + tokens.map(namingEscape).join("[\\s_-]*") + end);
        }

        // Checks a schema object (parsed JSON); returns a clean copy or throws an Error with a clear message.
        function validateNamingSchema(schema) {
            if (!schema || typeof schema !== "object" || Array.isArray(schema) || schema.format !== NAMING_FORMAT) {
                throw new Error(`Not a naming schema file (format must be "${NAMING_FORMAT}").`);
            }
            if (schema.version !== 1) throw new Error("Unsupported naming schema version (expected 1).");
            if (!Array.isArray(schema.passes)) throw new Error('"passes" must be a list.');
            const seen = new Set();
            const passes = schema.passes.map((pass, index) => {
                const where = `passes[${index}]`;
                if (!pass || typeof pass !== "object") throw new Error(`${where} must be an object with "type" and "words".`);
                if (!NAMING_PASS_TYPES.includes(pass.type)) {
                    throw new Error(`${where}: unknown type "${pass.type}" (allowed: ${NAMING_PASS_TYPES.join(", ")}).`);
                }
                if (seen.has(pass.type)) throw new Error(`${where}: type "${pass.type}" appears twice.`);
                seen.add(pass.type);
                if (!Array.isArray(pass.words) || !pass.words.length) throw new Error(`${where}: "words" must be a non-empty list.`);
                const words = pass.words.map(word => {
                    if (typeof word !== "string" || !/[a-z\d]/i.test(namingNormalize(word))) {
                        throw new Error(`${where}: every word must be text with at least one letter or digit.`);
                    }
                    if (word.trim().slice(0, -1).includes("*")) throw new Error(`${where}: "*" is only allowed at the end of a word ("${word}").`);
                    return word.trim();
                });
                return { type: pass.type, words };
            });
            const wdr = schema.wdr;
            if (!wdr || typeof wdr !== "object") throw new Error('"wdr" must be an object with "layer", "bead" and "partSeparator".');
            const letters = (list, key) => {
                if (!Array.isArray(list) || !list.length || !list.every(item => typeof item === "string" && /^[A-Za-zÄÖÜäöüß]+$/.test(item.trim()))) {
                    throw new Error(`wdr.${key} must be a non-empty list of words made of letters only.`);
                }
                return list.map(item => item.trim());
            };
            const layer = letters(wdr.layer, "layer");
            const bead = letters(wdr.bead, "bead");
            if (typeof wdr.partSeparator !== "string" || wdr.partSeparator.length !== 1 || /[A-Za-z\d\s]/.test(wdr.partSeparator)) {
                throw new Error("wdr.partSeparator must be a single character that is not a letter, digit or space.");
            }
            return { format: NAMING_FORMAT, version: 1, passes, wdr: { layer, bead, partSeparator: wdr.partSeparator } };
        }

        // Active schema: the imported one from localStorage, otherwise the default. Compiled once per stored text.
        var namingCache = { raw: undefined, schema: null, passes: null, bead: null };
        function namingActive() {
            let raw = null;
            try { raw = localStorage.getItem(NAMING_STORAGE_KEY); } catch (error) { raw = null; }
            if (raw === namingCache.raw && namingCache.schema) return namingCache;
            let schema = NAMING_DEFAULT;
            let custom = null;
            if (raw) {
                try {
                    const stored = JSON.parse(raw);
                    schema = validateNamingSchema(stored);
                    custom = { importedAt: typeof stored.importedAt === "string" ? stored.importedAt : "" };
                } catch (error) {
                    schema = NAMING_DEFAULT;
                }
            }
            const passes = schema.passes.map(pass => ({ type: pass.type, patterns: pass.words.map(namingWordRegExp) }));
            const alternation = words => [...words].sort((a, b) => b.length - a.length).map(namingEscape).join("|");
            const bead = new RegExp(`(?:^|[^A-Za-z])(?:${alternation(schema.wdr.layer)})[\\s_-]*(\\d+)[\\s_-]*`
                + `(?:${alternation(schema.wdr.bead)})[\\s_-]*(\\d+)(?:${namingEscape(schema.wdr.partSeparator)}(\\d+))?`, "i");
            namingCache = { raw, schema, custom, passes, bead };
            return namingCache;
        }

        function namingSchema() {
            return namingActive().schema;
        }

        // null = default schema, otherwise { importedAt }.
        function namingCustomInfo() {
            return namingActive().custom;
        }

        // Pass type of a schedule (or log) name: return | root | hotpass2 | hotpass1 | compensation | wingcap | cap | fill | other
        function namingPassType(name) {
            const text = namingNormalize(name).replace(/\.(xml|csv|xlsx?)$/, "");
            for (const pass of namingActive().passes) {
                if (pass.patterns.some(pattern => pattern.test(text))) return pass.type;
            }
            return "other";
        }

        // RegExp for layer/bead in a WDR log name: groups 1 layer, 2 bead, 3 part (".2" after an interruption).
        // Only the machine data logs get a part; schedules are never split.
        function namingBeadPattern() {
            return namingActive().bead;
        }

        // Schema as file content (with the "_help" text for editing).
        function namingSchemaFileText(schema = namingSchema()) {
            const { format, version, passes, wdr } = schema;
            return JSON.stringify({ format, version, _help: NAMING_HELP, passes, wdr }, null, 2);
        }
