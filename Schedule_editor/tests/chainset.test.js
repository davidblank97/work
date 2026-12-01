// Chainset Editor: reiht die im Schedule Editor geladenen Schedules zu einem Chainset (CHAINSET.XDR 1.5.0.0).
const fs = require("fs");
const { waitForAppFrame } = require("./lib");
const DIR = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";

module.exports = [
    {
        name: "chain loaded schedules, direction, loop, save and reload",
        async run(t) {
            const { page, frame: editor } = await t.openApp("editor", { acceptDownloads: true });
            t.check("start page card and bar button", await page.locator(".app-card[data-app=chainset]").count() === 1
                && await page.locator("#suite-bar [data-route=chainset]").count() === 1);
            // Chainset Editor ohne geladene Schedules
            await page.click("#suite-bar [data-route=chainset]");
            const cs = await waitForAppFrame(page, "chainset");
            t.check("hint without schedules", (await cs.textContent("#csSource")).includes("No schedules loaded"));

            // Schedules im Editor laden -> Liste aktualisiert sich
            await page.click("#suite-bar [data-route=editor]");
            await editor.setInputFiles("#fileInput", ["0402-Hotpass1.xml", "0403-Hotpass2.xml", "0404-Fill-OUT.xml"].map(name => t.file(DIR + name)));
            await page.waitForTimeout(400);
            await page.click("#suite-bar [data-route=chainset]");
            await page.waitForTimeout(200);
            t.check("loaded schedules listed", await cs.locator("#csSource .cs-row").count() === 3);

            // Alle anhaengen, 0404 nach oben, 0403 deaktivieren
            await cs.click("#csAddAllBtn");
            t.check("three entries", await cs.locator("#csEntries .cs-row").count() === 3);
            await cs.locator("#csEntries .cs-row").nth(2).locator("button[title='Move up']").click();
            const order = await cs.$$eval("#csEntries .cs-row-name", items => items.map(item => item.textContent));
            t.check("reordered", order.join() === "0402-Hotpass1.xml,0404-Fill-OUT.xml,0403-Hotpass2.xml", order.join());
            await cs.locator("#csEntries .cs-row").nth(2).locator("input[type=checkbox]").uncheck();

            // Richtung: 0404 auf Rueckfahrt -> travel_direction -1 im Editor
            await cs.locator("#csEntries .cs-row").nth(1).locator(".cs-dir").click();
            const direction = await editor.evaluate(() => [...loadedFiles[2].sections.global.children].find(child => child.tagName === "travel_direction").textContent);
            t.check("travel_direction -1 written in the editor", direction === "-1", direction);
            t.check("reverse tile blue with ◀", await cs.locator(".cs-tile.is-reverse").count() === 1
                && (await cs.textContent(".cs-tile.is-reverse .cs-tile-dir")).includes("◀"));
            t.check("disabled tile", await cs.locator(".cs-tile.is-disabled").count() === 1 && await cs.locator(".cs-tile.is-forward").count() === 1);

            // Schleife und manueller Start
            await cs.selectOption("#csLoopTo", "1");
            await cs.fill("#csLoopCount", "2");
            await cs.dispatchEvent("#csLoopCount", "change");
            await cs.uncheck("#csAutorun");
            t.check("loop arc with × 2", await cs.locator(".cs-loop").count() === 1 && (await cs.textContent(".cs-loop-label")).includes("× 2"));
            t.check("manual start: dashed links", await cs.locator(".cs-link.is-manual").count() === 2);

            // Speichern: XML nach CHAINSET.XDR
            await cs.fill("#csPathFolder", "04_HIC_PK_764_CS_NGRT");
            await cs.dispatchEvent("#csPathFolder", "change");
            await cs.fill("#csName", "0002-Test");
            await cs.fill("#csAuthor", "Tester");
            page.on("dialog", dialog => dialog.accept());
            const [download] = await Promise.all([page.waitForEvent("download"), cs.click("#csSaveBtn")]);
            const xml = fs.readFileSync(await download.path(), "utf8");
            t.check("file name", download.suggestedFilename() === "0002-Test.xml", download.suggestedFilename());
            t.check("schedules in order with isEnabled and path", xml.includes('\t\t<schedule isEnabled="true">04_HIC_PK_764_CS_NGRT\\0402-Hotpass1.xml</schedule>\n\t\t<schedule isEnabled="true">04_HIC_PK_764_CS_NGRT\\0404-Fill-OUT.xml</schedule>\n\t\t<schedule isEnabled="false">04_HIC_PK_764_CS_NGRT\\0403-Hotpass2.xml</schedule>'), xml);
            t.check("desc", xml.includes("<autorun>false</autorun>") && xml.includes("<loopto>1</loopto>") && xml.includes("<loopcount>2</loopcount>"), xml);
            t.check("metadata", /<author>Tester<\/author>/.test(xml) && /<date>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}<\/date>/.test(xml) && xml.includes("<config_version>1.4.0.0</config_version>"), xml);
            // Struktur gegen das Schema (Reihenfolge der Elemente)
            const structure = await cs.evaluate(text => {
                const doc = new DOMParser().parseFromString(text, "application/xml");
                const names = node => [...node.children].map(child => child.tagName).join(",");
                const root = doc.documentElement;
                return [root.tagName, names(root), names(root.children[0]), names(root.children[1])].join(" | ");
            }, xml);
            t.check("structure as CHAINSET.XDR", structure === "chainset | metadata,desc,schedules | schema_version,config_version,author,date,signature | note,autorun,loopto,loopcount", structure);

            // Laden: nicht geladene Eintraege bleiben erhalten
            await cs.evaluate(text => { ChainsetEditor.loadChainset(text, "0003-x.xml"); ChainsetEditor.render(); },
                xml.replace("</schedules>", '\t<schedule isEnabled="true">OTHER\\9999-Missing.xml</schedule>\n\t</schedules>'));
            t.check("missing entry marked", await cs.locator("#csEntries .cs-tag.is-missing", { hasText: "not loaded" }).count() === 1 && await cs.locator(".cs-tile.is-missing").count() === 1);
            const again = await cs.evaluate(() => ChainsetEditor.buildChainsetXml(new Date(2026, 0, 2, 3, 4, 5)));
            t.check("missing entry written back unchanged", again.includes("OTHER\\9999-Missing.xml") && again.includes("<date>2026/01/02 03:04:05</date>"), again);

            // Undo im Editor stellt die Richtung zurueck
            await page.click("#suite-bar [data-route=editor]");
            await editor.click("#returnBtn");
            const undone = await editor.evaluate(() => [...loadedFiles[2].sections.global.children].find(child => child.tagName === "travel_direction").textContent);
            t.check("undo in the editor restores travel_direction", undone === "0", undone);
        }
    },
    {
        name: "machine sample chainset round trip",
        async run(t) {
            const sample = "Schedule_editor/data/machine_backup/Backup_v1.8.3.87_2026-11-23 04-32_0030110114873916/Chainsets/0001-123.xml";
            if (!fs.existsSync(t.file(sample))) { t.check("sample missing (skipped)", true); return; }
            const { frame } = await t.openApp("chainset");
            const original = fs.readFileSync(t.file(sample), "utf8");
            const out = await frame.evaluate(text => {
                ChainsetEditor.loadChainset(text, "0001-123.xml");
                document.getElementById("csAuthor").value = "ADMIN";
                return ChainsetEditor.buildChainsetXml(new Date(2026, 2, 23, 11, 23, 28));
            }, original);
            t.check("identical to the machine file", out.trim() === original.replace(/\r\n/g, "\n").trim(), JSON.stringify([out, original]));
        }
    }
];
