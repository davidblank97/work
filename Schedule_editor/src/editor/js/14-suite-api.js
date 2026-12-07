        // Interface for the Chainset Editor (src/chainset/) and the Weld Cross-Section app (src/crosssection/): they run
        // in their own iframes and read the loaded schedules through window.ChainsetApi of this editor window (same origin).
        // Read only: nothing in a schedule is changed from there.
        // Travel direction per segment: reverse_travel = 1 means return travel. The Chainset Editor only shows it;
        // nothing in the schedule is changed from there.
        function chainsetDirection(file) {
            const data = segmentWeldData(file).segmentData.filter(segment => segment.enabled);
            const parts = data.map(segment => ({ reverse: segment.reverse, seconds: segment.weldTimeSeconds, lengthIn: segment.lengthIn }));
            const reverseCount = parts.filter(part => part.reverse).length;
            const direction = !parts.length || reverseCount === 0 ? "forward" : reverseCount === parts.length ? "reverse" : "mixed";
            return { direction, parts };
        }

        // No arc: all enabled segments with pri_amp and bkg_amp 0 (travel only).
        function chainsetHasArc(file) {
            return file.sections.segments.some(segment => {
                const read = name => Number(segment.querySelector(name)?.textContent.trim() || 0);
                return segment.querySelector("enable")?.textContent.trim() !== "0" && (read("pri_amp") > 0 || read("bkg_amp") > 0);
            });
        }

        // Pass type from the file name (like the WDR pass detection), e.g. 0402-Hotpass1 or 0402-Hot -> hotpass1,
        // 0403-Hot2 -> hotpass2, 0404-Fill-OUT -> fill, 0009-Ruecklauf -> return. "Hot" counts only as a word (not "Shot").
        function suitePassType(name) {
            const text = String(name).toLowerCase().replace(/\.xml$/, "");
            if (/r(ue|ü)ck|return/.test(text)) return "return";
            if (/root|wurzel/.test(text)) return "root";
            if (/(^|[^a-z])(hot[\s_-]*(pass)?|hp)[\s_-]*2(?!\d)|hot[\s_-]*pass[\s_-]*2(?!\d)/.test(text)) return "hotpass2";
            if (/(^|[^a-z])hot([^a-z]|$)|hot[\s_-]*pass|(^|[^a-z])hp([^a-z]|$)/.test(text)) return "hotpass1";
            if (/comp/.test(text)) return "compensation";
            if (/wing/.test(text)) return "wingcap";
            if (/cap|deck/.test(text)) return "cap";
            if (/fill|f(ue|ü)ll/.test(text)) return "fill";
            return "other";
        }

        // Average wire feed and travel speed (in/min) of a schedule: per enabled segment time-weighted over pulse and
        // background (segmentPhaseTimes), then weighted by segment length. wireToTravel = wire / travel (dimensionless):
        // the deposited area per pass is wireToTravel × wire cross-section.
        function suiteWireAndTravel(file) {
            let weightSum = 0;
            let wireSum = 0;
            let travelSum = 0;
            let ratioSum = 0;
            file.sections.segments.forEach(segment => {
                const read = name => {
                    const text = segment.querySelector(name)?.textContent.trim();
                    const value = text === undefined || text === "" ? null : Number(text);
                    return Number.isFinite(value) ? value : null;
                };
                if (read("enable") === 0) return;
                const phase = segmentPhaseTimes({ syncMode: read("sync_mode"), pulseWidth: read("pulse_width"),
                    indwell: read("indwell"), outdwell: read("outdwell"), excursion: read("excursion") });
                const cycle = phase.error ? 0 : phase.primary + phase.background;
                const priWire = read("pri_wire") ?? 0;
                const bkgWire = read("bkg_wire") ?? 0;
                const priTravel = read("pri_travel");
                const bkgTravel = read("bkg_travel");
                if (!(cycle > 0) || !(priTravel > 0) || !(bkgTravel > 0)) return;
                const wire = (priWire * phase.primary + bkgWire * phase.background) / cycle;
                const travel = (priTravel * phase.primary + bkgTravel * phase.background) / cycle;
                const weight = Math.max(read("segment_time") ?? 0, 0) || 1;
                weightSum += weight;
                wireSum += wire * weight;
                travelSum += travel * weight;
                ratioSum += wire / travel * weight;
            });
            return weightSum > 0
                ? { wireFeedAvg: wireSum / weightSum, travelAvg: travelSum / weightSum, wireToTravel: ratioSum / weightSum }
                : { wireFeedAvg: null, travelAvg: null, wireToTravel: null };
        }

        window.ChainsetApi = {
            list() {
                const mismatch = trackDiameterMismatch();
                return loadedFiles.map(file => {
                    const { direction, parts } = chainsetDirection(file);
                    return {
                        id: file.id,
                        name: file.name,
                        label: fileShortLabel(file),
                        key: fileTargetKey(file),
                        direction,
                        parts,
                        arc: chainsetHasArc(file),
                        weldTimeSeconds: estimateWeldTimeSeconds(file),
                        // mode 2 (manual stop): the weld time counts one turn
                        manualStop: segmentWeldData(file).hasInfinite,
                        segments: file.sections.segments.length,
                        // return travel: reverse_travel in all segments, or named like it
                        passType: direction === "reverse" ? "return" : suitePassType(file.name),
                        ...suiteWireAndTravel(file),
                        unsaved: isFileDirty(file) || needsDownload(file),
                        trackDiameter: trackDiameterOf(file).label,
                        trackDeviates: Boolean(mismatch?.deviating.some(entry => entry.file === file))
                    };
                });
            },
            trackDiameterMismatch() {
                const mismatch = trackDiameterMismatch();
                return mismatch ? { reference: mismatch.reference, deviating: mismatch.deviating.map(entry => entry.file.name) } : null;
            }
        };
