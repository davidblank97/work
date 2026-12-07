// Small test runner: loads every *.test.js, each exports [{ name, run(page) }].
// Playwright comes from the Schedule Editor tests (npm install there once).
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "../../Schedule_editor/tests/node_modules/playwright"));

const APP = "file://" + path.join(__dirname, "../Laufring_Korrektur.html");

(async () => {
    const files = fs.readdirSync(__dirname).filter(name => name.endsWith(".test.js")).sort();
    const browser = await chromium.launch();
    let passed = 0, failed = 0;
    for (const file of files) {
        for (const test of require(path.join(__dirname, file))) {
            const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
            const page = await context.newPage();
            const errors = [];
            page.on("pageerror", error => errors.push(error.message));
            try {
                await page.goto(APP);
                await test.run(page);
                if (errors.length) throw new Error("page error: " + errors.join("; "));
                passed++;
                console.log(`ok    ${file} › ${test.name}`);
            } catch (error) {
                failed++;
                console.log(`FAIL  ${file} › ${test.name}\n      ${error.message}`);
            }
            await context.close();
        }
    }
    await browser.close();
    console.log(`\n${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
})();
