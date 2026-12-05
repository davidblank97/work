// Dateinamen-Hilfe neben "Files" und Lagenerkennung aus dem Namen ("Hot" als Wort).
const fs = require("fs");
const DIR = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";

module.exports = [
    {
        name: "file naming help: rules and check of the loaded files",
        async run(t) {
            const { frame } = await t.openApp("editor");
            const buffer = fs.readFileSync(t.file(DIR + "0408-Cap.xml"));
            const asFile = name => ({ name, mimeType: "text/xml", buffer });
            await frame.setInputFiles("#fileInput", [asFile("0402-Hot.xml"), asFile("Cap-Test.xml"), asFile("0405-Special.xml")]);
            await frame.waitForFunction(() => loadedFiles.length === 3);
            await frame.click("#fileNamingHelpBtn");
            t.check("modal opens", await frame.locator("#fileNamingModal.show").count() === 1);
            t.check("files section stays open", await frame.getAttribute("[aria-controls=filesSection]", "aria-expanded") === "true");
            const rows = await frame.$$eval("#fileNamingCheck tbody tr", items => items.map(row => [...row.children].map(cell => cell.textContent)));
            const byName = Object.fromEntries(rows.map(row => [row[0], row.slice(1)]));
            t.check("index and pass", JSON.stringify(byName["0402-Hot.xml"]) === '["0402","Hot pass 1"]', JSON.stringify(rows));
            t.check("missing index", byName["Cap-Test.xml"][0] === "missing" && byName["Cap-Test.xml"][1] === "Cap", JSON.stringify(rows));
            t.check("pass not recognised", byName["0405-Special.xml"][1] === "not recognised", JSON.stringify(rows));
            await frame.click("#fileNamingCloseBtn");
            t.check("modal closes", await frame.locator("#fileNamingModal.show").count() === 0);
        }
    },
    {
        name: "pass detection: Hot as a word",
        async run(t) {
            const { frame } = await t.openApp("editor");
            const result = await frame.evaluate(() => ["0402-Hot", "0403-Hot2", "0402-Hot1-2", "0402-Hotpass1", "0403-Hotpass2", "Shot", "Hotwire"]
                .map(name => [suitePassType(name), scheduleWpsPassType(name)].join("/")));
            t.check("suite and WPS detection", JSON.stringify(result) === JSON.stringify(["hotpass1/Hot pass", "hotpass2/Hot pass", "hotpass1/Hot pass",
                "hotpass1/Hot pass", "hotpass2/Hot pass", "other/Other", "other/Other"]), JSON.stringify(result));
        }
    }
];
