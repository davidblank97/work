const assert = require("assert");
const path = require("path");

const SAMPLE = path.join(__dirname, "../../Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0402-Hotpass1.xml");

async function measure(page, d12, d3, d6, d9) {
    await page.fill("#trD12", String(d12));
    await page.fill("#trD3", String(d3));
    await page.fill("#trD6", String(d6));
    await page.fill("#trD9", String(d9));
}

module.exports = { assert, SAMPLE, measure };
