        // Interface for the Chainset Editor app (src/chainset/): it runs in its own iframe and reads the loaded
        // schedules through window.ChainsetApi of this editor window (same origin).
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
                        segments: file.sections.segments.length,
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
