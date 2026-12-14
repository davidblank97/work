// Comparison: nur die Tabelle scrollt; Kopfzeile und erste Spalten bleiben stehen.
const fs = require("fs");

module.exports = [
    {
        name: "single scroll area with sticky header",
        async run(t) {
            for (const width of [1440, 900]) {
                const { page, frame } = await t.openApp("editor", { viewport: { width, height: 760 } });
                const dir = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
                const files = fs.readdirSync(t.file(dir)).filter(name => name.endsWith(".xml")).map(name => t.file(dir + name));
                await frame.setInputFiles("#fileInput", files);
                await page.waitForTimeout(500);
                await frame.click("#compareBtn");
                await page.waitForTimeout(300);
                const scrollers = await frame.evaluate(() => [...document.querySelectorAll("#content, #content *")].filter(element => {
                    const style = getComputedStyle(element);
                    return (element.scrollWidth > element.clientWidth + 1 && /(auto|scroll)/.test(style.overflowX))
                        || (element.scrollHeight > element.clientHeight + 1 && /(auto|scroll)/.test(style.overflowY));
                }).map(element => element.className || element.id));
                t.check(`${width}px: only the table scrolls`, scrollers.length === 1 && scrollers[0] === "comparison-table-wrap", scrollers.join(", "));
                const sticky = await frame.evaluate(() => {
                    const wrap = document.querySelector(".comparison-table-wrap");
                    wrap.scrollTop = 600;
                    wrap.scrollLeft = 400;
                    const header = wrap.querySelector("th").getBoundingClientRect().top - wrap.getBoundingClientRect().top;
                    const parameter = wrap.querySelector("tr:nth-child(10) > :nth-child(2)").getBoundingClientRect().left - wrap.getBoundingClientRect().left;
                    return { header: Math.round(header), parameter: Math.round(parameter) };
                });
                t.check(`${width}px: header stays on top`, Math.abs(sticky.header) <= 2, JSON.stringify(sticky));
                t.check(`${width}px: parameter column stays visible`, sticky.parameter >= 0 && sticky.parameter < 200, JSON.stringify(sticky));
            }
        }
    },
    {
        name: "section filter and hidden parameters",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            const dir = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
            const files = fs.readdirSync(t.file(dir)).filter(name => name.endsWith(".xml")).slice(0, 3).map(name => t.file(dir + name));
            await frame.setInputFiles("#fileInput", files);
            await page.waitForTimeout(400);
            await frame.evaluate(() => hiddenFields.add("tungsten_width"));
            await frame.click("#compareBtn");
            const names = () => frame.$$eval(".diff-table tr td:nth-child(2)", cells => cells.map(cell => cell.textContent));
            t.check("hidden parameter not shown by default", !(await names()).some(name => name.includes("tungsten_width")));
            await frame.selectOption("#comparisonSectionSelect", "global");
            const globalNames = await names();
            t.check("only global parameters", globalNames.length > 0 && globalNames.every(name => name.startsWith("global.")), globalNames.slice(0, 5).join(", "));
            t.check("summary names the section", (await frame.textContent(".comparison-summary")).includes("(Global)"));
            await frame.selectOption("#comparisonSectionSelect", "segment:0");
            t.check("only segment 1", (await names()).every(name => name.startsWith("segment 1.")));
            await frame.check("#comparisonShowHidden");
            const hidden = await frame.$$eval(".comparison-hidden-tag", tags => tags.map(tag => tag.parentElement.textContent));
            t.check("hidden parameter shown and marked", hidden.length === 1 && hidden[0].startsWith("segment 1.tungsten_width"), JSON.stringify(hidden));
            await frame.click("#hiddenManagerBtn");
            await frame.click("#compareBtn");
            t.check("filter kept when the comparison is opened again", await frame.inputValue("#comparisonSectionSelect") === "segment:0"
                && await frame.isChecked("#comparisonShowHidden"));
        }
    }
];
