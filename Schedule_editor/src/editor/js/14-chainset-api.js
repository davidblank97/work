        // Interface for the Chainset Editor app (src/chainset/): it runs in its own iframe and reads the loaded
        // schedules through window.ChainsetApi of this editor window (same origin).
        // travel_direction (<global>): -1 = reverse (return travel), 0 / 1 = forward.
        function chainsetTravelDirection(file) {
            const node = file.sections.global && [...file.sections.global.children].find(child => child.tagName === "travel_direction");
            const value = node ? Number(node.textContent.trim()) : 0;
            return Number.isFinite(value) ? value : 0;
        }

        window.ChainsetApi = {
            list() {
                const mismatch = trackDiameterMismatch();
                return loadedFiles.map(file => ({
                    id: file.id,
                    name: file.name,
                    label: fileShortLabel(file),
                    key: fileTargetKey(file),
                    travelDirection: chainsetTravelDirection(file),
                    weldTimeSeconds: estimateWeldTimeSeconds(file),
                    segments: file.sections.segments.length,
                    unsaved: isFileDirty(file) || needsDownload(file),
                    trackDiameter: trackDiameterOf(file).label,
                    trackDeviates: Boolean(mismatch?.deviating.some(entry => entry.file === file))
                }));
            },
            // Sets <global><travel_direction> (undo and change log in the editor). Returns false if the field is missing.
            setTravelDirection(id, value) {
                const file = loadedFiles.find(item => item.id === id);
                const node = file?.sections.global && [...file.sections.global.children].find(child => child.tagName === "travel_direction");
                if (!node) return false;
                const text = String(value);
                if (node.textContent.trim() === text) return true;
                recordHistoryAction("Travel direction", () => {
                    const oldValue = node.textContent;
                    node.textContent = text;
                    updateChangeLogEntry({ fileIndex: loadedFiles.indexOf(file), fileName: file.name, sectionName: "global", key: "travel_direction", segmentIndex: "", oldValue, newValue: text });
                });
                updateUI();
                document.getElementById("status").textContent = `travel_direction of ${file.name} set to ${text} (${value === -1 ? "reverse" : "forward"}).`;
                return true;
            },
            trackDiameterMismatch() {
                const mismatch = trackDiameterMismatch();
                return mismatch ? { reference: mismatch.reference, deviating: mismatch.deviating.map(entry => entry.file.name) } : null;
            }
        };
