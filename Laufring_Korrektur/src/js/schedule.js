        // ---- Liburdi schedule XML (no editor needed) --------------------------------------------------
        // Reads the motion of the torch like the Schedule Editor (04-segments.js segmentWeldData):
        //   segment_time = segment length (inch), layer_diameter (inch) of the first segment that has one,
        //   travel = pri_travel/bkg_travel (in/min) weighted by pulse/background time (pulse_width, or dwell and
        //   2 × excursion with oscillation), mode = 2 (manual stop) = one turn, ended by hand.
        // Later the values can come from the Schedule Editor (ChainsetApi) instead.
        const TrackRingSchedule = (() => {
            const EXCURSIONS_PER_CYCLE = 2;
            const child = (parent, name) => parent ? [...parent.children].find(item => item.tagName === name) : null;
            const number = (parent, name) => {
                const node = child(parent, name);
                if (!node || node.textContent.trim() === "") return null;
                const value = Number(node.textContent);
                return Number.isFinite(value) ? value : null;
            };

            function phaseTimes(segment) {
                const indwell = number(segment, "indwell");
                const outdwell = number(segment, "outdwell");
                const excursion = number(segment, "excursion");
                const sync = number(segment, "sync_mode");
                const oscillation = [indwell, outdwell, excursion].every(value => value !== null && value >= 0) && indwell + outdwell + excursion > 0;
                if (sync !== 0 && oscillation) return { primary: indwell + outdwell, background: EXCURSIONS_PER_CYCLE * excursion };
                const pulse = number(segment, "pulse_width");
                if (pulse === null || pulse < 0 || pulse > 100) return null;
                return { primary: pulse / 100, background: 1 - pulse / 100 };
            }

            // XML text -> { name, head, diameterMm, outerDiameterMm, segments: [{ seconds, degrees, manual, travelMmMin }],
            //   seconds, degrees, manualStop, travelMmMin } or throws an Error
            function parse(text, name = "") {
                const xml = new DOMParser().parseFromString(text, "application/xml");
                if (xml.querySelector("parsererror") || xml.documentElement.tagName !== "sched") throw new Error("Not a Liburdi schedule (root <sched> expected).");
                const segmentNodes = [...xml.querySelectorAll("segment")];
                if (!segmentNodes.length) throw new Error("The schedule has no segments.");
                const layer = segmentNodes.map(segment => number(segment, "layer_diameter")).find(value => value > 0) ?? null;
                const outer = number(xml.querySelector("description"), "outer_diameter");
                const diameterIn = layer ?? (outer > 0 ? outer : null);
                if (!diameterIn) throw new Error("No layer_diameter or outer_diameter in the schedule.");
                const segments = [];
                segmentNodes.forEach(segment => {
                    if (number(segment, "enable") === 0) return;
                    const pri = number(segment, "pri_travel");
                    const bkg = number(segment, "bkg_travel");
                    const phase = phaseTimes(segment);
                    const cycle = phase ? phase.primary + phase.background : 0;
                    if (!(pri > 0) || !(bkg > 0) || !(cycle > 0)) throw new Error("A segment has no valid travel speed or pulse/oscillation times.");
                    const travelMmMin = (pri * phase.primary + bkg * phase.background) / cycle * 25.4;
                    const manual = number(segment, "mode") === 2;
                    const lengthIn = manual ? Math.PI * diameterIn : Math.max(0, number(segment, "segment_time") ?? 0);
                    const degrees = lengthIn / (Math.PI * diameterIn) * 360;
                    segments.push({ seconds: lengthIn * 25.4 / travelMmMin * 60, degrees, manual, travelMmMin });
                });
                if (!segments.length) throw new Error("All segments are disabled.");
                const seconds = segments.reduce((sum, item) => sum + item.seconds, 0);
                const degrees = segments.reduce((sum, item) => sum + item.degrees, 0);
                return {
                    name, head: xml.documentElement.getAttribute("head") || "",
                    diameterMm: diameterIn * 25.4, outerDiameterMm: outer > 0 ? outer * 25.4 : null,
                    segments, seconds, degrees, manualStop: segments.some(item => item.manual),
                    // time-weighted mean travel speed of the whole schedule
                    travelMmMin: seconds > 0 ? segments.reduce((sum, item) => sum + item.travelMmMin * item.seconds, 0) / seconds : null
                };
            }
            return { parse };
        })();
