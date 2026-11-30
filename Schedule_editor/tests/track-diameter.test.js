// Kontrolle: alle geladenen Schedules muessen denselben Track diameter (outer_diameter) haben.
const DIR = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";

module.exports = [
    {
        name: "different track diameters: warning bar, file badge, batch save question, overview",
        async run(t) {
            const { page, frame, context } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", ["0402-Hotpass1.xml", "0403-Hotpass2.xml", "0404-Fill-OUT.xml"].map(name => t.file(DIR + name)));
            await page.waitForTimeout(400);
            const bannerVisible = () => frame.evaluate(() => !document.getElementById("trackDiameterBanner").hidden);
            t.check("same diameter: no warning", !(await bannerVisible()) && await frame.locator(".file-track-badge").count() === 0);

            // 0403 auf einen anderen Laufring setzen (G26 = 717 mm)
            await frame.evaluate(() => {
                const element = [...loadedFiles[1].sections.description.children].find(child => child.tagName === "outer_diameter");
                element.textContent = (717 / 25.4).toFixed(6);
                updateUI();
            });
            const text = await frame.textContent("#trackDiameterBannerText");
            t.check("warning bar names the deviating file", await bannerVisible() && text.includes("0403 717 (G26)"), text);
            t.check("badge on the deviating file only", await frame.locator(".file-track-badge").count() === 1);

            // Batch Save fragt nach; Abbrechen speichert nicht
            await frame.click("#batchSaveBtn");
            await frame.click("#batchSaveConfirmBtn");
            t.check("batch save asks", await frame.locator("#trackDiameterSaveModal.show").count() === 1
                && (await frame.textContent("#trackDiameterSaveList")).includes("0403: 717 (G26)"));
            await frame.click("#trackDiameterSaveCancelBtn");
            t.check("cancel stops the save", (await frame.textContent("#status")).includes("different track diameters"));

            // Programmuebersicht markiert den Wert
            await frame.click("#programOverviewBtn");
            const [overview] = await Promise.all([context.waitForEvent("page"), frame.click("#overviewConfirmBtn")]);
            await overview.waitForLoadState();
            const marked = await overview.$$eval("h2:text-is('Files') + table td.is-fail", cells => cells.map(cell => cell.textContent));
            t.check("overview marks the deviating diameter", marked.includes("717 (G26)"), marked.join(" | "));
            t.check("overview note", (await overview.textContent("p.legend.is-fail")).includes("Track diameter differs"));
            await overview.close();

            // Wieder gleich -> keine Warnung
            await frame.evaluate(() => {
                const source = [...loadedFiles[0].sections.description.children].find(child => child.tagName === "outer_diameter").textContent;
                [...loadedFiles[1].sections.description.children].find(child => child.tagName === "outer_diameter").textContent = source;
                updateUI();
            });
            t.check("equal again: warning gone", !(await bannerVisible()));
        }
    }
];
