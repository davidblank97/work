// Benennungs-Schema (shared/naming.js): Standard-Erkennung, Export/Import/Reset in Settings, WDR-Kennwoerter,
// Fehlersymbol in der Dateiliste.
const fs = require("fs");
const { waitForAppFrame } = require("./lib");
const DIR = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";

module.exports = [
    {
        name: "naming schema: default detection",
        async run(t) {
            const { frame } = await t.openApp("editor");
            const names = ["0402-Hotpass1", "0402-Hot", "0403-Hot-2", "0402-Hot1-2", "0410-Wing-Cap", "0009-Ruecklauf_Rev1",
                "0009-Rücklauf", "0404-F-OUT", "0407-Comp", "0409-Cap-LOW _W", "Shot", "Hotwire"];
            const result = await frame.evaluate(list => list.map(name => suitePassType(name)), names);
            t.check("pass types", JSON.stringify(result) === JSON.stringify(["hotpass1", "hotpass1", "hotpass2", "hotpass1", "wingcap", "return",
                "return", "fill", "compensation", "cap", "other", "other"]), JSON.stringify(result));
            t.check("settings state default", await frame.evaluate(() => { openSettings(); return document.getElementById("namingSchemaState").textContent; })
                === "Active: default schema");
        }
    },
    {
        name: "naming schema: export, import, invalid file, reset, backup",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.click("#localStorageBackupBtn");
            const [download] = await Promise.all([page.waitForEvent("download"), frame.click("#namingSchemaExportBtn")]);
            t.check("file name", download.suggestedFilename() === "naming_schema.json", download.suggestedFilename());
            const schema = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
            t.check("exported schema", schema.format === "liburdi-naming-schema" && Array.isArray(schema._help)
                && schema.passes.length === 8 && schema.wdr.layer.includes("L"), JSON.stringify(schema).slice(0, 300));

            schema.passes.find(pass => pass.type === "hotpass1").words.push("zwischen");
            schema.wdr.layer = ["Lage"];
            schema.wdr.bead = ["Raupe"];
            const asJson = (name, value) => ({ name, mimeType: "application/json", buffer: Buffer.from(typeof value === "string" ? value : JSON.stringify(value)) });
            await frame.setInputFiles("#namingSchemaFile", asJson("naming_schema.json", schema));
            await frame.waitForFunction(() => /imported/.test(document.getElementById("localStorageBackupStatus").textContent));
            t.check("custom state", /^Active: custom schema \(imported \d{4}-\d{2}-\d{2}\)$/.test(await frame.textContent("#namingSchemaState")));
            await frame.click("#localStorageBackupCloseBtn");

            const buffer = fs.readFileSync(t.file(DIR + "0408-Cap.xml"));
            await frame.setInputFiles("#fileInput", [{ name: "0402-Zwischen.xml", mimeType: "text/xml", buffer }]);
            await frame.waitForFunction(() => loadedFiles.length === 1);
            await frame.click("#fileNamingHelpBtn");
            const row = await frame.$$eval("#fileNamingCheck tbody tr td", cells => cells.map(cell => cell.textContent));
            t.check("help check uses the new word", JSON.stringify(row) === '["0402-Zwischen.xml","0402","Hot pass 1"]', JSON.stringify(row));
            t.check("words table from the schema", (await frame.textContent("#fileNamingWords")).includes("zwischen"));
            await frame.click("#fileNamingCloseBtn");

            await page.evaluate(() => { location.hash = "wdr"; });
            const wdr = await waitForAppFrame(page, "wdr");
            const ids = await wdr.evaluate(() => [wdrBeadId("DL_2026_Test Lage 3 Raupe 4.2_764.000_694.000_0").label, wdrBeadId("Test L3 B4").label,
                wdrPassType("0402-Zwischen")]);
            t.check("WDR uses the schema", JSON.stringify(ids) === '["L3_B4.2","","Hot pass"]', JSON.stringify(ids));
            await page.evaluate(() => { location.hash = "editor"; });
            await waitForAppFrame(page, "editor");

            await frame.click("#localStorageBackupBtn");
            const [backupDownload] = await Promise.all([page.waitForEvent("download"), frame.click("#localStorageBackupExportBtn")]);
            const backup = JSON.parse(fs.readFileSync(await backupDownload.path(), "utf8"));
            t.check("backup contains the schema", backup.data.scheduleNamingSchema?.wdr?.layer?.[0] === "Lage");
            t.check("backup validates", await frame.evaluate(data => { try { validateLocalStorageBackup(data); return true; } catch (error) { return error.message; } }, backup) === true);

            await frame.setInputFiles("#namingSchemaFile", asJson("bad.json", { format: "liburdi-naming-schema", version: 1, passes: [{ type: "foo", words: ["x"] }], wdr: {} }));
            await frame.waitForFunction(() => /not imported/.test(document.getElementById("localStorageBackupStatus").textContent));
            t.check("invalid file rejected", /unknown type "foo"/.test(await frame.textContent("#localStorageBackupStatus")));
            t.check("custom schema kept", await frame.evaluate(() => suitePassType("0402-Zwischen")) === "hotpass1");

            await frame.click("#namingSchemaResetBtn");
            t.check("reset", await frame.textContent("#namingSchemaState") === "Active: default schema"
                && await frame.evaluate(() => suitePassType("0402-Zwischen") === "other" && localStorage.getItem("scheduleNamingSchema") === null));
        }
    },
    {
        name: "naming schema: warning symbol in the file list",
        async run(t) {
            const { frame } = await t.openApp("editor");
            const buffer = fs.readFileSync(t.file(DIR + "0408-Cap.xml"));
            const asFile = name => ({ name, mimeType: "text/xml", buffer });
            await frame.setInputFiles("#fileInput", [asFile("0402-Hotpass1.xml"), asFile("Cap-Test.xml"), asFile("0405-Special.xml")]);
            await frame.waitForFunction(() => loadedFiles.length === 3);
            const badges = await frame.$$eval("#fileList .sidebar-item", rows => rows.map(row => {
                const badge = row.querySelector(".file-naming-badge");
                return [row.textContent.includes("0402") ? "0402" : row.textContent.includes("Cap-Test") ? "cap" : "0405",
                    badge ? badge.className : "", badge ? badge.title : ""];
            }));
            const byName = Object.fromEntries(badges.map(entry => [entry[0], entry.slice(1)]));
            t.check("no symbol for a good name", byName["0402"][0] === "", JSON.stringify(badges));
            t.check("red without index", byName.cap[0] === "file-naming-badge" && /No 4-digit index/.test(byName.cap[1]), JSON.stringify(badges));
            t.check("yellow for unknown pass", byName["0405"][0] === "file-naming-badge is-warn" && /Pass not recognised/.test(byName["0405"][1]), JSON.stringify(badges));
            const selected = await frame.evaluate(() => activeFile);
            await frame.click(".file-naming-badge.is-warn");
            t.check("click opens the naming help", await frame.locator("#fileNamingModal.show").count() === 1);
            t.check("click does not select the file", await frame.evaluate(() => activeFile) === selected);
        }
    }
];
