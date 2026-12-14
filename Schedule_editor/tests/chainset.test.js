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

            // Richtung wird nur angezeigt: kein Schalter, Schedules unveraendert
            t.check("no direction switch", await cs.locator("button.cs-dir").count() === 0 && await cs.locator("#csEntries .cs-tag.cs-dir.is-forward").count() === 3);
            t.check("forward tiles and disabled tile", await cs.locator(".cs-tile.is-forward").count() === 2 && await cs.locator(".cs-tile.is-disabled").count() === 1);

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
            t.check("editor schedules unchanged", await editor.evaluate(() => loadedFiles.every(file => !isFileDirty(file))));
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

        }
    },
    {
        name: "return program (reverse_travel) shown in blue, mixed schedule, no change to the schedules",
        async run(t) {
            const ret = "Schedule_editor/data/cainset/0009-Ruecklauf_Rev1.xml";
            if (!fs.existsSync(t.file(ret))) { t.check("return program missing (skipped)", true); return; }
            const { page, frame: editor } = await t.openApp("editor");
            await editor.setInputFiles("#fileInput", [t.file(DIR + "0402-Hotpass1.xml"), t.file(ret), t.file("Schedule_editor/data/samples/Test 2 Segmente.xml")]);
            await page.waitForTimeout(400);
            const before = await editor.evaluate(() => loadedFiles.map(file => new XMLSerializer().serializeToString(file.xml)).join("|"));
            // outer_diameter 0 des Ruecklaufs zaehlt nicht als Abweichung (nur 0402 und Ruecklauf vergleichen)
            t.check("return program without outer_diameter is not a track diameter mismatch",
                await editor.evaluate(() => trackDiameterMismatch(loadedFiles.filter(file => !file.name.startsWith("Test 2"))) === null));
            // zweites Segment der Testdatei faehrt zurueck -> gemischt
            await editor.evaluate(() => {
                const file = loadedFiles.find(item => item.name.startsWith("Test 2"));
                [...file.sections.segments[1].children].find(child => child.tagName === "reverse_travel").textContent = "1";
                updateUI();
            });
            await page.click("#suite-bar [data-route=chainset]");
            const cs = await waitForAppFrame(page, "chainset");
            await cs.click("#csAddAllBtn");
            t.check("return program: reverse tile ◀ and blue tag", await cs.locator(".cs-tile.is-reverse").count() === 1
                && (await cs.textContent(".cs-tile.is-reverse .cs-tile-dir")).includes("◀")
                && await cs.locator("#csEntries .cs-tag.cs-dir.is-reverse").count() === 1);
            t.check("return program: no arc", (await cs.textContent(".cs-tile.is-reverse")).includes("no arc")
                && await cs.locator("#csEntries .cs-tag", { hasText: "no arc" }).count() === 1);
            const reverseTime = await cs.textContent(".cs-tile.is-reverse .cs-tile-time");
            t.check("return program: weld time from the segment length", /\d/.test(reverseTime), reverseTime);
            t.check("mixed schedule with stripes per segment", await cs.locator(".cs-tile.is-mixed").count() === 1
                && await cs.locator(".cs-tile.is-mixed .cs-part.is-reverse").count() === 1 && await cs.locator(".cs-tile.is-mixed .cs-part.is-forward").count() === 1);
            const after = await editor.evaluate(() => {
                const file = loadedFiles.find(item => item.name.startsWith("Test 2"));
                [...file.sections.segments[1].children].find(child => child.tagName === "reverse_travel").textContent = "0";
                return loadedFiles.map(item => new XMLSerializer().serializeToString(item.xml)).join("|");
            });
            t.check("chainset editor does not change the schedules", after === before);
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
    },
    {
        name: "long chainset: sequence scrolls sideways",
        async run(t) {
            const { page, frame } = await t.openApp("chainset");
            page.on("dialog", dialog => dialog.accept());
            await frame.evaluate(() => ChainsetEditor.setSequence(Array.from({ length: 40 }, (_, i) => `${String(i).padStart(4, "0")}-Bead.xml`)));
            const size = await frame.evaluate(() => {
                const box = document.getElementById("csFlow");
                return { scroll: box.scrollWidth, client: box.clientWidth, tiles: box.querySelectorAll(".cs-tile").length };
            });
            t.check("all 40 tiles drawn", size.tiles === 40);
            t.check("sequence wider than the box -> scrollbar", size.scroll > size.client * 2, JSON.stringify(size));
            await frame.evaluate(() => ChainsetEditor.setSequence(["0001-A.xml", "0002-B.xml"]));
            const small = await frame.evaluate(() => { const box = document.getElementById("csFlow"); return box.scrollWidth <= box.clientWidth + 1; });
            t.check("short chainset fits without scrolling", small);
        }
    },
    {
        name: "development notice only for the chainset editor",
        async run(t) {
            const { page } = await t.newPage({ devNotice: true });
            await page.goto(t.suiteUrl);
            const visible = () => page.evaluate(() => !document.getElementById("dev-notice").hidden);
            await page.click('a[data-app="chainset"]');
            await page.waitForFunction(() => !document.getElementById("dev-notice").hidden);
            t.check("notice for the Chainset Editor", (await page.textContent("#devNoticeText")).includes("Chainset Editor is still in the development phase"));
            t.check("OK has the focus", await page.evaluate(() => document.activeElement.id) === "devNoticeOk");
            await page.click("#devNoticeOk");
            t.check("OK closes it", !(await visible()));
            await page.click("#suite-bar [data-route=editor]");
            await page.waitForTimeout(200);
            t.check("no notice for the Schedule Editor", !(await visible()));
            await page.click("#suite-bar [data-route=crosssection]");
            await page.waitForTimeout(200);
            t.check("no notice for the Weld Cross-Section (released)", !(await visible()));
            await page.click("#suite-bar [data-route=chainset]");
            await page.waitForFunction(() => !document.getElementById("dev-notice").hidden);
            await page.keyboard.press("Escape");
            t.check("Esc closes it", !(await visible()));
        }
    }
];
