// Programmuebersicht (PDF): Zusammenfassung aller geladenen Dateien als Druckansicht.
module.exports = [
    {
        name: "overview of all loaded files",
        async run(t) {
            const { context, page, frame } = await t.openApp("editor");
            const dir = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
            await frame.setInputFiles("#fileInput", ["0402-Hotpass1.xml", "0403-Hotpass2.xml", "0408-Cap.xml"].map(name => t.file(dir + name)));
            await page.waitForTimeout(400);
            await frame.evaluate(() => { parameterOrder = { segments: ["indwell", "pri_amp", "slope"] }; });
            await frame.click("#programOverviewBtn");
            t.check("dialog asks for the seam name", await frame.locator("#overviewModal.show").count() === 1);
            await frame.fill("#seamNameInput", "HIC PK 764 – Naht 04");
            await frame.fill("#preparedByInput", "M. Muster");
            const [overview] = await Promise.all([context.waitForEvent("page"), frame.press("#preparedByInput", "Enter")]);
            overview.on("pageerror", error => t.errors.push(`overview: ${error.message}`));
            await overview.waitForLoadState();
            t.check("seam name as heading", await overview.textContent("h1") === "HIC PK 764 – Naht 04" && (await overview.title()).startsWith("HIC PK 764 – Naht 04"), await overview.textContent("h1"));
            t.check("subtitle", (await overview.textContent(".subtitle")).includes("Program overview"));
            t.check("prepared by in the header", (await overview.textContent(".meta")).includes("Prepared by M. Muster"), await overview.textContent(".meta"));
            const headings = await overview.$$eval("h2", items => items.map(item => item.textContent));
            // ohne WPS und ohne hervorgehobene Global-Werte: kein WPS- und kein Global-Abschnitt
            t.check("section order", JSON.stringify(headings) === JSON.stringify(["Segments – main values", "Overrides (%)", "Heat input"]), headings.join(" | "));
            // Keine Files-Tabelle: Head und Track diameter (outer_diameter als mm mit Laufring) im Kopf
            const expectedTrack = await frame.evaluate(() => {
                const inch = Number([...loadedFiles[0].sections.description.children].find(child => child.tagName === "outer_diameter").textContent);
                const ring = matchOuterDiameter(inch);
                return ring ? `${OUTER_DIAMETERS[ring]} mm (${ring})` : `${(inch * 25.4).toFixed(2)} mm`;
            });
            const meta = await overview.textContent(".meta");
            const head = await frame.evaluate(() => loadedFiles[0].xml.documentElement.getAttribute("head"));
            t.check("head and track diameter in the header", meta.includes(`Head ${head} · Track diameter ${expectedTrack}`), meta);
            t.check("no files table, no warning", await overview.locator("table.files, p.legend.is-fail").count() === 0 && !headings.includes("Files"));
            t.check("no safety margin in the header", !/safety margin/i.test(meta), meta);
            // Segmente: je Schedule eine Zeile, Werte als Spalten unter Gruppenkoepfen
            const segmentRows = await overview.$$eval("h2:text-is('Segments – main values') ~ table.segments tbody td.schedule", cells => cells.map(cell => cell.textContent));
            t.check("one row per schedule and segment", JSON.stringify(segmentRows.slice(0, 3)) === JSON.stringify(["0402-Hotpass1", "0403-Hotpass2", "0408-Cap"]), JSON.stringify(segmentRows));
            // Gespeicherte eigene Reihenfolge darf die Gruppen nicht aufbrechen
            const segmentGroups = await overview.$$eval("h2:text-is('Segments – main values') ~ table.segments th.group-head", cells => cells.map(cell => cell.textContent));
            t.check("segment groups", segmentGroups.slice(0, 5).join("|") === "Current (A)|Voltage / AHC (V)|Travel speed (in/min)|Wire feed (in/min)|Oscillation (s)", segmentGroups.join("|"));
            const subHeads = await overview.$$eval("h2:text-is('Segments – main values') ~ table.segments thead tr:nth-child(2) th", cells => cells.map(cell => cell.textContent));
            t.check("P/B and In/Exc/Out sub-columns", subHeads.slice(0, 2).join() === "P,B" && ["In", "Exc", "Out"].every(text => subHeads.includes(text)), subHeads.join(","));
            const slopeGrey = await overview.evaluate(() => {
                const table = [...document.querySelectorAll("table.segments")].find(item => [...item.querySelectorAll("th")].some(th => th.textContent === "slope"));
                const index = [...table.querySelectorAll("thead tr:nth-child(2) th")].findIndex(th => th.textContent === "slope") + 1;
                return [...table.querySelectorAll("tbody tr")].every(row => row.children[index].classList.contains("same"));
            });
            t.check("same values grey", slopeGrey);
            const expectedStart = ["pri_amp", "bkg_amp", "pri_ahc", "bkg_ahc", "pri_travel", "bkg_travel", "pri_wire", "bkg_wire", "indwell", "excursion", "outdwell"];
            const segmentKeys = await overview.$$eval("h2:text-is('Segments – main values') ~ table.segments thead tr:nth-child(2) th", cells => cells.map(cell => cell.title));
            t.check("segment columns grouped", JSON.stringify(segmentKeys.slice(0, expectedStart.length)) === JSON.stringify(expectedStart), segmentKeys.join(","));
            t.check("further starred values follow", segmentKeys.includes("pulse_freq") && segmentKeys.indexOf("pulse_freq") > segmentKeys.indexOf("wire_manipulator_in_out_width"));
            t.check("heat chart svg", await overview.locator(".chart svg .heat-range").count() === 3);
            t.check("heat table rows", await overview.locator("table.heat tbody tr").count() === 3);
            const overrideRows = await overview.$$eval("h2:text-is('Overrides (%)') + table.matrix td.key", cells => cells.map(cell => cell.textContent));
            t.check("heat input overrides and wire_max", overrideRows.join(",") === "pri_amp_max,bkg_amp_max,avc_override_max,travel_max,dwell_max,excursion_max,wire_max", overrideRows.join(","));
            t.check("overrides: unit only in the heading", !(await overview.locator("h2:text-is('Overrides (%)') + table.matrix td.num").first().textContent()).includes("%"));
            // Einheitliche Tabellen: Zebra-Streifen (jede zweite Zeile), Heat-Tabelle mit 5 Spalten
            const zebra = await overview.$$eval("table.segments tbody tr", rows => rows.map(row => row.classList.contains("alt")));
            t.check("zebra rows", JSON.stringify(zebra.slice(0, 3)) === "[false,true,false]", JSON.stringify(zebra));
            t.check("heat table: 5 columns", await overview.locator("table.heat thead th").count() === 5);
            t.check("no units in segment cells", (await overview.$$eval("table.segments tbody td.num", cells => cells.map(cell => cell.textContent))).every(text => /^(-?[\d.,]+|–)$/.test(text)));
            // Safety margin: bei der Grafik, nicht im Kopf
            const marginHtml = await frame.evaluate(() => {
                localStorage.setItem("scheduleEditorHeatMargin", JSON.stringify({ mode: "percent", value: 2, side: "both" }));
                const html = buildProgramOverviewHtml("Naht", "");
                localStorage.removeItem("scheduleEditorHeatMargin");
                const doc = new DOMParser().parseFromString(html, "text/html");
                return { meta: doc.querySelector(".meta").textContent, heat: [...doc.querySelectorAll("h2")].find(h => h.textContent === "Heat input").nextElementSibling.textContent };
            });
            t.check("safety margin next to the chart", marginHtml.heat.startsWith("Safety margin 2 %") && !/margin/i.test(marginHtml.meta), JSON.stringify(marginHtml));
            t.check("print button", await overview.locator("button", { hasText: "Print / Save as PDF" }).count() === 1);
            const pdf = await overview.pdf({ format: "A4", landscape: true });
            t.check("PDF can be generated", pdf.length > 20000, String(pdf.length));
            require("fs").writeFileSync(require("path").join(t.tmpDir, "overview.pdf"), pdf);
        }
    },
    {
        name: "WPS ranges and check in the overview",
        async run(t) {
            const { context, page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "wps.pdf", wpsNumber: "HIC-T-1", page: 24, checkMode: "separate", wireUnit: "cm/min",
                rows: [{ label: "Füllage (m-141)", passType: "Fill", files: ["0402", "0403"], current: { min: 108, max: 300 }, voltage: { min: 8.6, max: 11.77 },
                    travel: { min: 50, max: 100 }, wire: { min: 80, max: 300 }, heat: { min: 0.46, max: 1.52 } }]
            })));
            const dir = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
            await frame.setInputFiles("#fileInput", ["0402-Hotpass1.xml", "0403-Hotpass2.xml", "0408-Cap.xml"].map(name => t.file(dir + name)));
            await page.waitForTimeout(400);
            await frame.click("#programOverviewBtn");
            await page.waitForTimeout(150);
            await frame.fill("#seamNameInput", "");
            const [overview] = await Promise.all([context.waitForEvent("page"), frame.click("#overviewConfirmBtn")]);
            overview.on("pageerror", error => t.errors.push(`overview: ${error.message}`));
            await overview.waitForLoadState();
            const headings = await overview.$$eval("h2", items => items.map(item => item.textContent));
            t.check("no seam name: default heading", (await overview.textContent("h1")).startsWith("Program overview"));
            t.check("no author: no prepared-by line", !(await overview.textContent(".meta")).includes("Prepared by"));
            t.check("WPS section at the end", headings[headings.length - 1] === "WPS – ranges and check" && headings[headings.length - 2] === "Heat input", headings.join(" | "));
            // Seitenumbrueche: Abschnitte und Tabellen werden nicht zerschnitten, Tabellenkoepfe wiederholen sich
            const breaks = await overview.evaluate(() => ({
                sections: [...document.querySelectorAll("section.block")].every(section => getComputedStyle(section).breakInside === "avoid"),
                tables: [...document.querySelectorAll("table")].every(table => getComputedStyle(table).breakInside === "avoid"),
                headings: [...document.querySelectorAll("h2")].every(heading => heading.closest("section.block"))
            }));
            t.check("page breaks: blocks and tables kept together", breaks.sections && breaks.tables && breaks.headings, JSON.stringify(breaks));
            t.check("WPS number in the header", (await overview.textContent(".meta")).includes("WPS HIC-T-1"));
            t.check("WPS source", (await overview.textContent("h2:text-is('WPS – ranges and check') + div")).includes("wps.pdf, page 24"));
            t.check("no separate ranges table", await overview.locator("table.wps:not(.check)").count() === 0);
            const range = (await overview.locator("table.wps.check tbody tr.group").first().innerText()).replace(/\s+/g, " ");
            t.check("ranges in the group row", range.includes("Füllage (m-141)") && range.includes("0.46 – 1.52"), range);
            const checkRows = await overview.$$eval("table.wps.check tbody tr:not(.group)", rows => rows.map(row => row.innerText.replace(/\s+/g, " ")));
            t.check("check rows for assigned files", checkRows.length === 2 && checkRows[0].startsWith("0402-Hotpass1 180 140") && /(OK|Override|Outside)$/.test(checkRows[0]), JSON.stringify(checkRows));
            t.check("unassigned file named", (await overview.textContent("table.wps.check + p.legend")).includes("not assigned to a WPS pass: 0408"));
        }
    },
    {
        name: "seam name dialog: cancel and suggestion",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => { localStorage.setItem("scheduleEditorOverviewSeamName", "Naht 07"); localStorage.setItem("scheduleEditorOverviewPreparedBy", "A. Beispiel"); });
            await frame.setInputFiles("#fileInput", [t.file("Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0402-Hotpass1.xml")]);
            await page.waitForTimeout(300);
            await frame.click("#programOverviewBtn");
            await frame.waitForFunction(() => document.activeElement.id === "seamNameInput", null, { timeout: 3000 }).catch(() => {});
            t.check("last seam name and author suggested", await frame.inputValue("#seamNameInput") === "Naht 07" && await frame.inputValue("#preparedByInput") === "A. Beispiel");
            t.check("input focused", await frame.evaluate(() => document.activeElement.id) === "seamNameInput");
            let opened = 0;
            page.context().on("page", () => { opened++; });
            await frame.click("#overviewCancelBtn");
            await page.waitForTimeout(200);
            t.check("cancel opens nothing", opened === 0 && await frame.locator("#overviewModal.show").count() === 0);
        }
    }
];
