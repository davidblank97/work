// Segment mode = 2 (manual stop): "∞" statt segment_time; Schweisszeit fuer eine Umdrehung; Nahtlaenge ohne diese Segmente.
const FILE = "Schedule_editor/data/samples/Test 2 Segmente.xml";

module.exports = [
    {
        name: "mode 2 shows ∞, weld time for one turn, excluded from the seam length",
        async run(t) {
            const { frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file(FILE)]);
            await frame.waitForFunction(() => loadedFiles.length === 1);
            // Segment 1: mode 1 (segment_time aktiv), Segment 2: mode 2 (manual stop)
            const before = await frame.evaluate(() => {
                const [first, second] = loadedFiles[0].sections.segments;
                first.querySelector("mode").textContent = "1";
                second.querySelector("mode").textContent = "2";
                second.querySelector("segment_time").textContent = "99999.000000";
                showSection("segments");
                renderSegment(second);
                return { time2: second.querySelector("segment_time").textContent, length1: Number(first.querySelector("segment_time").textContent) };
            });
            const rows = await frame.$$eval(".segment-overview-table tbody tr", items => items.map(row => [...row.children].map(cell => cell.textContent.trim())));
            t.check("∞ in length, angle, turns", rows[1].slice(1, 4).join() === "∞,∞,∞", JSON.stringify(rows));
            t.check("weld time for one turn", rows[1][4].endsWith("/ turn"), rows[1][4]);
            const expected = await frame.evaluate(() => {
                const data = segmentWeldData(loadedFiles[0]);
                const info = data.segmentData[1];
                return { seconds: info.weldTimeSeconds, oneTurn: data.diameter * Math.PI * 25.4 / info.averageTravelMmPerMinute * 60, total: data.totalLengthIn };
            });
            t.check("one turn = circumference / average travel", Math.abs(expected.seconds - expected.oneTurn) < 1e-6, JSON.stringify(expected));
            t.check("seam length only from mode-1 segments", Math.abs(expected.total - before.length1) < 1e-6, JSON.stringify([expected, before]));
            t.check("ring centre ∞", (await frame.$$eval(".segment-ring-total", items => items.map(item => item.textContent).join("|"))) === "∞ turns|Σ ∞");
            t.check("summary names one turn", (await frame.textContent(".segment-weld-time-summary")).includes("(manual stop: 1 turn)"));
            const field = await frame.evaluate(() => { const input = document.querySelector('[data-param-name="segment_time"] input'); return [input.value, input.readOnly]; });
            t.check("segment_time field shows ∞, read only", field[0] === "∞" && field[1] === true, JSON.stringify(field));

            // Split evenly / Nahtlaenge: segment_time des ∞-Segments bleibt
            await frame.evaluate(() => distributeSeamLength(loadedFiles[0], 100));
            const after = await frame.evaluate(() => loadedFiles[0].sections.segments.map(segment => Number(segment.querySelector("segment_time").textContent)));
            t.check("distribution skips manual stop", Math.abs(after[0] - 100) < 1e-6 && after[1] === Number(before.time2), JSON.stringify(after));

            // Programmuebersicht: ∞ in der Spalte segment_time
            const overview = await frame.evaluate(() => {
                importantFields.add("segment_time");
                const doc = new DOMParser().parseFromString(buildProgramOverviewHtml("Test", ""), "text/html");
                const table = [...doc.querySelectorAll("table.segments")].find(item => [...item.querySelectorAll("th")].some(th => th.title === "segment_time"));
                const column = [...table.querySelectorAll("thead tr:nth-child(2) th")].findIndex(th => th.title === "segment_time") + 1;
                return [...table.querySelectorAll("tbody tr")].map(row => row.children[column].textContent);
            });
            t.check("overview shows ∞ for mode 2", overview[1] === "∞" && overview[0] !== "∞", JSON.stringify(overview));

            // mode wieder 1: normaler Wert
            await frame.evaluate(() => {
                const second = loadedFiles[0].sections.segments[1];
                second.querySelector("mode").textContent = "1";
                showSection("segments");
                renderSegment(second);
            });
            const normal = await frame.evaluate(() => document.querySelector('[data-param-name="segment_time"] input').value);
            t.check("mode 1: value again", normal !== "∞" && /\d/.test(normal), normal);
        }
    }
];
