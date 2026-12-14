// WPS-Import (digitale PDF) und WPS-Pruefung im Schedule Editor.
const fs = require("fs");
const path = require("path");
const REF = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0402-Hotpass1.xml";

// Kleine digitale PDF (Helvetica, WinAnsi) mit Textstuecken an festen Positionen.
function makePdf(items) {
    const encode = text => [...text].map(char => (char === "–" ? "\x96" : char)).join("")
        .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    const stream = items.map(({ x, y, text, size = 9 }) => `BT /F1 ${size} Tf 1 0 0 1 ${x} ${y} Tm (${encode(text)}) Tj ET`).join("\n");
    const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = objects.map((body, index) => {
        const offset = Buffer.byteLength(pdf, "latin1");
        pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
        return offset;
    });
    const xref = Buffer.byteLength(pdf, "latin1");
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`;
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(pdf, "latin1");
}

// WPS-Tabelle nach EN ISO 15609-1 (deutsch): Kopf ueber drei Zeilen, Vorschub in cm/min.
function wpsPdf() {
    const columns = [40, 110, 180, 260, 330, 410, 510, 620];
    const row = (y, cells) => cells.map((text, index) => (text ? { x: columns[index], y, text } : null)).filter(Boolean);
    return makePdf([
        { x: 40, y: 540, text: "Schweißanweisung (WPS) nach DIN EN ISO 15609-1", size: 12 },
        { x: 40, y: 515, text: "WPS-Nr.: 0402-HP-01" },
        { x: 300, y: 515, text: "Grundwerkstoff: P355 / Rohr 764 x 32" },
        ...row(420, ["Raupe", "Prozess", "Stromstärke", "Spannung", "Stromart/", "Drahtvorschub", "Schweiß-", "Wärme-"]),
        ...row(408, ["", "", "I [A]", "U [V]", "Polung", "m/min", "geschwindigkeit", "einbringung"]),
        ...row(396, ["", "", "", "", "", "", "cm/min", "kJ/mm"]),
        ...row(380, ["Wurzel", "141", "80 – 120", "9 – 11", "DC -", "0,5 – 1,0", "6 – 9", "0,5 – 0,9"]),
        ...row(366, ["Hotpass", "141", "130 – 190", "9 – 11", "DC -", "1,0 – 1,5", "6 – 8", "max. 1,2"]),
        ...row(352, ["Fülllage", "141", "140 – 200", "10 – 12", "DC -", "1,5 – 3,0", "8 – 12", "0,8 – 1,6"]),
        ...row(338, ["Decklage", "141", "150 – 190", "10 – 12", "DC -", "1,0 – 2,5", "9 ± 2", "1,0 – 1,5"]),
        { x: 40, y: 300, text: "Bemerkungen: Pendeln, Zwischenlagentemperatur siehe Prüfbericht" }
    ]);
}

// Erfundene WPS im Formular-Layout (Lagen als Spalten, Beschriftung deutsch mit englischer Zeile darunter).
function formWpsPdf() {
    const label = (y, de, en) => [{ x: 40, y, text: de }, { x: 40, y: y - 9, text: en }];
    const cols = (y, values) => values.map((text, index) => (text ? { x: [260, 400, 540][index], y, text } : null)).filter(Boolean);
    return makePdf([
        { x: 500, y: 580, text: "WPS-no.:" }, { x: 560, y: 580, text: "TEST-07 Rev.002" },
        ...label(560, "Werkstoff 1:", "Material 1:"), { x: 150, y: 556, text: "P265GH (Testgruppe 1.1)" },
        ...label(540, "Durchmesser:", "Diameter:"), { x: 150, y: 536, text: "300 - 900 mm" },
        ...label(520, "Nahtdicke:", "weld thickness:"), { x: 150, y: 516, text: "10 - 40 mm" },
        ...label(500, "Vorwärmtemperatur: Tp", "Preheat temperature:"), { x: 150, y: 496, text: "min. 80 °C" },
        ...label(480, "Zwischenlagentemp: T", "Inter Pass temperature"), { x: 150, y: 476, text: "max. 220 °C" },
        ...label(460, "Schweißposition", "Welding position:"), { x: 150, y: 456, text: "PC, PF (m-141)" },
        { x: 40, y: 430, text: "Schweißlage:" }, ...cols(430, ["Wurzellage", "Fülllage", "Decklage"]),
        ...cols(420, ["141", "m-141", "m-141"]),
        ...label(400, "Schweißzusatz:", "Welding material:"), ...cols(396, ["Testdraht A", "Testdraht B", "Testdraht B"]),
        ...cols(384, ["./.", "EN ISO 636-A / W2Si", "EN ISO 636-A / W2Si"]),
        ...label(370, "Draht/Elektroden Durchmesser:", "Wire / Electrode diameter:"), ...cols(366, ["2,4", "1,0", "1,0"]),
        { x: 40, y: 340, text: "Schweißstrom: [A]" }, { x: 190, y: 340, text: "min." }, { x: 190, y: 330, text: "max." },
        ...cols(340, ["80", "120", "110"]), ...cols(330, ["150", "220", "200"]),
        { x: 40, y: 310, text: "Schweißspannung: [V]" }, { x: 190, y: 310, text: "min." }, { x: 190, y: 300, text: "max." },
        ...cols(310, ["8", "9", "9"]), ...cols(300, ["11", "12", "12"]),
        ...label(280, "Schutzgas:", "Shielding Gas"), ...cols(280, ["", "12", "12"]), ...cols(276, ["I 1", "I 3", "I 3"]), ...cols(271, ["", "25", "25"]),
        ...label(250, "Spülgas:", "Backing gas:"), ...cols(246, ["I 1", "./.", "./."]),
        { x: 40, y: 220, text: "Wärmeeinbringung [kJ/mm]:" }, { x: 190, y: 220, text: "min." }, { x: 190, y: 210, text: "max." },
        ...cols(220, ["0,5", "0,6", "0,6"]), ...cols(210, ["1,5", "1,4", "1,2"]),
        { x: 40, y: 190, text: "Bemerkungen /Remarks:" },
        { x: 40, y: 182, text: "Kanten reinigen / Clean the bevel." },
        { x: 40, y: 175, text: "141: Nur Hand / manual only." },
        { x: 40, y: 168, text: "m-141: Testhinweis mechanisiert / mechanised test note, first part" },
        { x: 40, y: 161, text: "and its continuation." },
        { x: 40, y: 150, text: "Prüfung:" }, { x: 300, y: 150, text: "Abnahme:" }
    ]);
}

// Erfundene RCC-M-artige WPS: Kopf mit Label und Wert in einer Zeile, Lauf-Tabelle mit Size/Consumable, Fussnoten.
function runTableWpsPdf() {
    return makePdf([
        { x: 40, y: 580, text: "WPS" }, { x: 80, y: 580, text: "RT-15" }, { x: 130, y: 580, text: "Rev" }, { x: 150, y: 580, text: "004" },
        { x: 40, y: 560, text: "Material 1" }, { x: 110, y: 560, text: "Testgroup 2 steel" }, { x: 330, y: 560, text: "Material Thickness Range" }, { x: 460, y: 560, text: "8.0 – 30.0 mm" },
        { x: 40, y: 545, text: "Material 2" }, { x: 110, y: 545, text: "Testgroup 2 steel" }, { x: 330, y: 545, text: "Diameter Range ø" }, { x: 460, y: 545, text: "200.0 mm" },
        { x: 40, y: 530, text: "Position" }, { x: 110, y: 530, text: "PC 141-m" }, { x: 330, y: 530, text: "Preheat Min" }, { x: 460, y: 530, text: "50 °C" },
        { x: 520, y: 530, text: "Application" }, { x: 590, y: 530, text: "Gas flame" },
        { x: 40, y: 515, text: "Designation (Fill/Cap)" }, { x: 150, y: 515, text: "EN ISO 636-A / W 3Si" }, { x: 330, y: 515, text: "Interpass Max" },
        { x: 460, y: 515, text: "200 °C (*1)" }, { x: 520, y: 515, text: "Control" }, { x: 590, y: 515, text: "Probe" },
        { x: 40, y: 500, text: "Manufacturer (Fill/Cap)" }, { x: 150, y: 500, text: "Testmaker Wire 7" },
        { x: 40, y: 485, text: "Shielding Type" }, { x: 110, y: 485, text: "ISO 14175 (*2)" }, { x: 200, y: 485, text: "Flow Rate" }, { x: 250, y: 485, text: "(*2)" },
        { x: 330, y: 485, text: "Rate of Rise" }, { x: 460, y: 485, text: "free" },
        { x: 40, y: 470, text: "Purging Type" }, { x: 110, y: 470, text: "ISO 14175 I1" }, { x: 200, y: 470, text: "Flow Rate" }, { x: 250, y: 470, text: "10-20 l/min" },
        { x: 330, y: 470, text: "Rate of Fall" }, { x: 460, y: 470, text: "free" },
        { x: 40, y: 400, text: "Run" }, { x: 80, y: 400, text: "Process" }, { x: 130, y: 400, text: "Size" }, { x: 170, y: 400, text: "Consumable" },
        { x: 250, y: 400, text: "Amperage" }, { x: 330, y: 400, text: "Voltage" }, { x: 400, y: 400, text: "Travel Speed" }, { x: 480, y: 400, text: "WFS" }, { x: 560, y: 400, text: "Heat Input" },
        { x: 130, y: 390, text: "(mm)" }, { x: 400, y: 390, text: "(mm/min)" }, { x: 480, y: 390, text: "(cm/min)" }, { x: 560, y: 390, text: "(kJ/mm)" },
        { x: 250, y: 380, text: "B" }, { x: 272, y: 380, text: "P" }, { x: 325, y: 380, text: "Min" }, { x: 348, y: 380, text: "Max" },
        { x: 40, y: 365, text: "1" }, { x: 80, y: 365, text: "141" }, { x: 130, y: 365, text: "2.4" }, { x: 170, y: 365, text: "Rod A" },
        { x: 236, y: 365, text: "80-100" }, { x: 276, y: 365, text: "100-120" }, { x: 330, y: 365, text: "9" }, { x: 350, y: 365, text: "11" },
        { x: 405, y: 365, text: "50-70" }, { x: 480, y: 365, text: "N/A" }, { x: 560, y: 365, text: "0.8-1.2" },
        { x: 40, y: 345, text: "2+" }, { x: 80, y: 345, text: "141-m" }, { x: 130, y: 345, text: "1.0" }, { x: 170, y: 345, text: "W 3Si" },
        { x: 236, y: 345, text: "100-150" }, { x: 276, y: 345, text: "150-220" }, { x: 330, y: 345, text: "9" }, { x: 350, y: 345, text: "12" },
        { x: 405, y: 345, text: "70-90" }, { x: 480, y: 345, text: "100-200" }, { x: 560, y: 345, text: "0.5-1.0" },
        { x: 200, y: 300, text: "General Mechanised Welding Notes" },
        { x: 40, y: 285, text: "1" }, { x: 60, y: 285, text: "(*1) Manual root and hot pass only: interpass 150 °C" },
        { x: 40, y: 272, text: "2" }, { x: 60, y: 272, text: "(*2) Orbital TIG shielding gas - ISO 14175: Ar/He 70/30 - flow 15-25 l/min" },
        { x: 60, y: 259, text: "Test note three, first line of a longer note" }, { x: 40, y: 253, text: "3" }, { x: 60, y: 247, text: "and its second line." },
        { x: 40, y: 234, text: "4" }, { x: 60, y: 234, text: "Check the test ring before welding." },
        { x: 250, y: 215, text: "Heat Treatment" },
        { x: 40, y: 200, text: "5" }, { x: 60, y: 200, text: "Not a welding note." }
    ]);
}

const wpsWeldNotes = frame => frame.$$eval("#wpsWeldNotes textarea", list => list.map(text => text.value));

const wpsInfoValues = frame => frame.evaluate(() => Object.fromEntries(WPS_INFO_KEYS.map(key => [key, document.getElementById(`wpsInfo-${key}`)?.value ?? null])));

// Pruefzellen je Feld zusammenfassen: Text "P 180 / B 140" (Mittelwert ohne Praefix), Status = schlechtester Teil.
const checkCells = () => {
    const rank = { "is-ok": 0, "is-na": 0, "is-warn": 1, "is-fail": 2 };
    const fields = {};
    document.querySelectorAll(".wps-check-table .wps-cell[data-field]").forEach(cell => {
        const status = [...cell.classList].find(name => name.startsWith("is-"));
        const prefix = { pri: "P ", bkg: "B " }[cell.dataset.part] || "";
        const field = fields[cell.dataset.field] || (fields[cell.dataset.field] = { parts: [], status: "is-ok" });
        if (field.parts.length >= 2 || field.done) { field.done = true; return; }
        field.parts.push(prefix + cell.textContent);
        if (rank[status] > rank[field.status]) field.status = status;
        if (cell.dataset.part !== "pri") field.done = true;
    });
    return Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, { text: field.parts.join(" / "), status: field.status }]));
};

// Werkzeug "Heat Input & WPS" oeffnen (eine Seite: WPS-Teil und Heat Input).
async function openWps(frame) {
    await frame.click("#heatInputBtn");
}

const rowValues = (frame, label) => frame.evaluate(text => {
    const rowElement = [...document.querySelectorAll(".wps-range-card")].find(card => card.querySelector(".wps-label-input").value === text);
    if (!rowElement) return null;
    const inputs = [...rowElement.querySelectorAll("input")].map(input => input.value);
    const files = rowElement.querySelector(".wps-files-cell").textContent;
    return { label: inputs[0], files: files === "—" ? "" : files, numbers: inputs.slice(1), type: rowElement.querySelector("select").value };
}, label);

module.exports = [
    {
        name: "import digital WPS PDF offline, apply and check",
        async run(t) {
            const { page, frame } = await t.openApp("editor", {
                beforeLoad: page => page.route(url => !url.href.startsWith(t.baseUrl), route => route.abort())
            });
            await frame.evaluate(() => localStorage.setItem("scheduleEditorHeatInputTargets", JSON.stringify([{ id: "m1", name: "Manual", min: "0.1", max: "5", files: null }])));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            await openWps(frame);
            t.check("one page: WPS and heat input", (await frame.textContent("#content h2")) === "Heat Input & WPS"
                && await frame.locator("#wpsSteps").count() === 1 && await frame.locator("#wpsImportPanel").count() === 1
                && await frame.locator("#heatInputPanel .heat-chart").count() === 1
                && await frame.locator(".heat-tool-tab").count() === 0 && await frame.locator("#wpsBtn").count() === 0);
            const pdfPath = path.join(t.tmpDir, "WPS_0402.pdf");
            fs.writeFileSync(pdfPath, wpsPdf());
            await frame.setInputFiles("#wpsFileInput", [pdfPath]);
            await frame.waitForSelector(".wps-range-card", { timeout: 20000 });
            t.check("status", /4 pass row\(s\) found, WPS 0402-HP-01/.test(await frame.textContent("#wpsStatus")), await frame.textContent("#wpsStatus"));
            t.check("wps number", await frame.inputValue("#wpsNumberInput") === "0402-HP-01");
            const hot = await rowValues(frame, "Hotpass");
            // Reihenfolge: Strom, Spannung, Vorschub (mm/min), Draht (m/min), Heat Input – je min/max
            t.check("hot pass row", hot && hot.type === "Hot pass" && hot.files === "0402"
                && hot.numbers.join("|") === "130|190|9|11|60|80|100|150||||||1.2", JSON.stringify(hot));
            const root = await rowValues(frame, "Wurzel");
            t.check("root row (decimal comma, cm/min -> mm/min)", root && root.type === "Root" && root.numbers.join("|") === "80|120|9|11|60|90|50|100|||||0.5|0.9", JSON.stringify(root));
            const cap = await rowValues(frame, "Decklage");
            t.check("cap row (± range)", cap && cap.type === "Cap" && cap.numbers.slice(4, 6).join("|") === "70|110", JSON.stringify(cap));
            const fill = await rowValues(frame, "Fülllage");
            t.check("fill row", fill && fill.type === "Fill", JSON.stringify(fill));
            t.check("unit note", (await frame.textContent("#content")).includes("converted from cm/min"));
            t.check("raw text shown", (await frame.textContent(".wps-raw pre")).includes("Schweißanweisung"));

            // Zuordnung je Schedule: Auswahlliste, genau eine Lage, gelb ohne Zuordnung, automatisch nach Namen
            const assign = "select[aria-label='WPS pass of 0402']";
            t.check("assignment list: 0402 in Hotpass", (await frame.$eval(assign, select => select.selectedOptions[0].textContent)) === "Hotpass");
            const rootIndex = await frame.$eval(assign, select => [...select.options].find(option => option.textContent === "Wurzel").value);
            await frame.selectOption(assign, rootIndex);
            t.check("assignment exclusive (moved to root)", (await rowValues(frame, "Wurzel")).files === "0402" && (await rowValues(frame, "Hotpass")).files === "");
            await frame.selectOption(assign, "");
            const stepClass = key => frame.getAttribute(`#wpsSteps [data-step=${key}]`, "class");
            t.check("step bar: assign warns, apply open", (await stepClass("assign")).includes("is-warn") && (await stepClass("apply")).includes("is-open")
                && (await frame.textContent("#wpsSteps [data-step=assign]")).includes("1 not assigned"));
            t.check("apply bar shows pending changes", (await frame.getAttribute("#wpsApplyBar", "class")).includes("is-dirty"));
            t.check("not assigned: marked", await frame.locator(".wps-assign-line.is-unassigned[data-key='0402']").count() === 1
                && (await frame.textContent(".wps-assign-title")).includes("1 not assigned"));
            t.check("apply enabled after assignment change", await frame.isEnabled("#wpsApplyBtn"));
            await frame.click("#wpsAutoAssignBtn");
            t.check("assign automatically by name", (await rowValues(frame, "Hotpass")).files === "0402" && await frame.locator(".wps-assign-line.is-unassigned").count() === 0);

            // Zelle bearbeiten, uebernehmen
            await frame.fill(".wps-range-card:first-child .wps-heat-max", "1,0");
            await frame.click("#wpsApplyBtn");
            const store = await frame.evaluate(() => JSON.parse(localStorage.getItem("scheduleEditorWpsRanges")));
            const doneSteps = await frame.$$eval("#wpsSteps .wps-step.is-done", items => items.map(item => item.dataset.step).join());
            t.check("step bar after apply: load, assign and apply done", ["load", "assign", "apply"].every(key => doneSteps.split(",").includes(key)), doneSteps);
            t.check("apply bar clean after apply", !(await frame.getAttribute("#wpsApplyBar", "class")).includes("is-dirty"));
            // Eine Seite: nach Apply sind Laden und Bereiche zugeklappt, der Heat Input steht darunter
            const layout = await frame.evaluate(() => ({
                importCollapsed: document.getElementById("wpsImportPanel").classList.contains("is-collapsed"),
                rangesCollapsed: document.getElementById("wpsRangePanel").classList.contains("is-collapsed"),
                info: document.querySelector("#wpsRangePanel .wps-collapsed-info").textContent,
                order: [...document.querySelectorAll("#content > [id]")].map(item => item.id).join()
            }));
            t.check("WPS panels collapsed after apply", layout.importCollapsed && layout.rangesCollapsed && layout.info === "WPS 0402-HP-01 · 4 passes", JSON.stringify(layout));
            t.check("order: steps, import, ranges, heat input, check", layout.order === "wpsSteps,wpsImportPanel,wpsRangePanel,heatInputSection,wpsCheckPanel", layout.order);
            await frame.click("#wpsSteps [data-step=ranges] button");
            t.check("step click opens the ranges panel", !(await frame.getAttribute("#wpsRangePanel", "class")).includes("is-collapsed"));
            const scroll = await frame.evaluate(() => {
                const content = document.getElementById("content");
                content.scrollTop = 400;
                const before = content.scrollTop;
                renderHeatInput();
                return [before, content.scrollTop];
            });
            t.check("re-render keeps the scroll position", scroll[0] > 0 && scroll[0] === scroll[1], JSON.stringify(scroll));
            await frame.click("#wpsRangePanel .wps-collapse-toggle");
            t.check("stored ranges", store.rows.length === 4 && store.wpsNumber === "0402-HP-01" && store.rows[0].heat.max === 1 && store.document === "WPS_0402.pdf", JSON.stringify(store).slice(0, 300));
            let targets = await frame.evaluate(() => JSON.parse(localStorage.getItem("scheduleEditorHeatInputTargets")));
            const wpsTargets = targets.filter(target => target.source === "wps");
            t.check("heat input targets from WPS", wpsTargets.length === 4 && targets.some(target => target.name === "Manual")
                && wpsTargets.some(target => target.name === "WPS 0402-HP-01 Hotpass" && target.max === "1.2" && target.min === "" && target.files.join() === "0402"), JSON.stringify(targets));
            t.check("WPS target keeps the pass label", wpsTargets.some(target => target.label === "Hotpass"), JSON.stringify(wpsTargets));
            // Heat-Input-Teil: WPS-Bereiche nur als Liste (bearbeitet unter WPS ranges), eigene Bereiche editierbar
            const heatTargets = await frame.evaluate(() => ({
                wps: [...document.querySelectorAll("#heatInputPanel .heat-wps-target")].map(line => line.textContent),
                wpsInputs: document.querySelectorAll("#heatInputPanel .heat-wps-targets input").length,
                own: [...document.querySelectorAll("#heatInputPanel .heat-target-row .heat-target-name")].map(input => input.value),
                labels: [...document.querySelectorAll("#heatInputPanel .heat-chart svg .heat-target-label")].map(label => label.textContent)
            }));
            t.check("WPS ranges read-only in the heat input part", heatTargets.wps.length === 4 && heatTargets.wpsInputs === 0
                && heatTargets.wps.some(text => text.startsWith("Hotpass") && text.includes("– – 1.2 kJ/mm") && text.endsWith("0402"))
                && JSON.stringify(heatTargets.own) === '["Manual"]', JSON.stringify(heatTargets));
            t.check("short names in the chart", heatTargets.labels.includes("Hotpass max 1.2"), JSON.stringify(heatTargets.labels));
            await frame.click("#heatEditWpsBtn");
            t.check("'Edit in WPS ranges' opens the ranges panel", !(await frame.getAttribute("#wpsRangePanel", "class")).includes("is-collapsed"));
            await frame.click("#wpsRangePanel .wps-collapse-toggle");

            // Diagramm umschaltbar: Strom je P/B mit WPS-Bereich 130–190 als Band; zurueck auf Heat Input
            await frame.click(".heat-chart-field[data-field=current]");
            const currentChart = await frame.evaluate(() => {
                const svg = document.querySelector("#heatInputPanel .heat-chart svg");
                return {
                    rows: [...svg.querySelectorAll(".heat-row-label")].map(label => label.firstChild.textContent),
                    outside: [...svg.querySelectorAll(".heat-column.is-outside .heat-row-label")].map(label => label.firstChild.textContent),
                    labels: [...svg.querySelectorAll(".heat-target-label")].map(label => label.textContent),
                    bands: svg.querySelectorAll(".heat-target-band").length,
                    margin: svg.querySelectorAll(".heat-margin-line").length,
                    unit: [...svg.querySelectorAll(".heat-tick:not(.heat-row-label)")].pop().textContent,
                    active: document.querySelector(".heat-chart-field.is-active").dataset.field
                };
            });
            t.check("chart: current per P and B against the WPS range", currentChart.active === "current" && currentChart.rows.length === 2
                && currentChart.rows[0].endsWith("· P") && currentChart.rows[1].endsWith("· B") && currentChart.bands === 2
                && currentChart.labels.includes("Hotpass min 130") && currentChart.labels.includes("Hotpass max 190")
                && currentChart.outside.length === 2 && currentChart.unit === "A", JSON.stringify(currentChart));
            // Programmuebersicht zeigt immer den Heat Input
            const overviewSvg = await frame.evaluate(() => {
                const targets = readHeatInputTargets();
                return buildOverviewHeatChart(loadedFiles.map((file, fileIndex) => ({ ...heatInputCheck(file, targets), fileIndex })));
            });
            t.check("program overview chart stays heat input", overviewSvg.includes("kJ/mm") && !overviewSvg.includes("· P"), overviewSvg.slice(0, 200));
            await frame.click("#heatInputBtn");
            t.check("reopening shows heat input again", await frame.getAttribute(".heat-chart-field.is-active", "data-field") === "heat");
            // Leere Zeile ohne Schedules (z. B. Hand-Wurzel) ist kein offener Punkt in der Schritt-Leiste
            await frame.click("#wpsRangePanel .wps-collapse-toggle");
            await frame.click("#wpsApplyBar >> text=+ Add row");
            const rangeStep = await frame.textContent("#wpsSteps [data-step=ranges]");
            t.check("empty row without schedules: no 'row(s) empty'", (await frame.locator(".wps-range-card").count()) === 5 && !rangeStep.includes("empty"), rangeStep);
            await frame.click("#wpsApplyBar >> text=Discard");

            // Pruefung 0402: Strom 180/140 A (±10 %) gegen 130–190 -> Override 198 > 190 = Warnung;
            // Draht 66.93 in/min = 1.70 m/min > 1.5 = ausserhalb; Vorschub 2.9528 in/min = 75 mm/min in 60–80.
            const cells = await frame.evaluate(checkCells);
            t.check("current: warn (override range)", cells.current?.status === "is-warn" && cells.current.text === "P 180 / B 140", JSON.stringify(cells.current));
            t.check("wire: outside", cells.wire?.status === "is-fail" && cells.wire.text === "P 170 / B 130", JSON.stringify(cells.wire));
            t.check("travel: ok (converted)", cells.travel?.status === "is-ok" && cells.travel.text === "P 75 / B 75", JSON.stringify(cells.travel));
            const heat = await frame.evaluate(() => calculateSegmentHeatInput(loadedFiles[0].sections.segments[0], loadedFiles[0].sections.overrides));
            const heatStatus = heat.heatInput > 1.2 ? "is-fail" : heat.maxHeatInput > 1.2 ? "is-warn" : "is-ok";
            t.check("heat input against WPS max", cells.heat?.status === heatStatus, `${JSON.stringify(cells.heat)} ${heat.heatInput}`);
            t.check("summary", /1 file\(s\) checked · 1 value\(s\) outside the WPS · 2 value\(s\) with override range outside/.test(await frame.textContent("#wpsSummary")), await frame.textContent("#wpsSummary"));

            // Mittelwert-Modus (Pendelperiode mit 2 Excursions): Strom (180·1.0 + 140·2·0.3)/1.6 = 165 A, Override 148.5–181.5 -> ok
            await frame.selectOption("#wpsCheckMode", "mean");
            const meanCurrent = await frame.evaluate(() => {
                const cell = document.querySelector(".wps-check-table .wps-cell[data-field=current]");
                return { text: cell.textContent, ok: cell.classList.contains("is-ok") };
            });
            t.check("mean mode", meanCurrent.ok && meanCurrent.text === "165", JSON.stringify(meanCurrent));

            // Erneuter Import ersetzt nur die WPS-Ziel-Bereiche.
            await frame.setInputFiles("#wpsFileInput", [pdfPath]);
            await frame.waitForSelector("#wpsApplyBtn:not([disabled])");
            await frame.click("#wpsApplyBtn");
            targets = await frame.evaluate(() => JSON.parse(localStorage.getItem("scheduleEditorHeatInputTargets")));
            t.check("re-import replaces only WPS targets", targets.length === 5 && targets.filter(target => target.source === "wps").length === 4, targets.length);

            // Batch Save warnt (Heat-Input-Dialog ggf. zuerst bestaetigen).
            await frame.click("#batchSaveBtn");
            await frame.click("#batchSaveConfirmBtn");
            if (await frame.locator("#heatSaveModal.show").count()) await frame.click("#heatSaveConfirmBtn");
            t.check("batch save: WPS dialog", await frame.locator("#wpsSaveModal.show").count() === 1);
            t.check("dialog names the segment", /0402 · Segment 1: wire feed/.test(await frame.textContent("#wpsSaveList")), await frame.textContent("#wpsSaveList"));
            await frame.click("#wpsSaveCancelBtn");
            t.check("cancel message", (await frame.textContent("#status")).includes("values outside the WPS"));
        }
    },
    {
        // Erfundene Werte (die echten WPS sind vertraulich): Kopfdaten nur aus den m-141-Spalten
        name: "WPS details (141-m) from a form: edit, apply, program overview",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            await openWps(frame);
            const pdfPath = path.join(t.tmpDir, "form.pdf");
            fs.writeFileSync(pdfPath, formWpsPdf());
            await frame.setInputFiles("#wpsFileInput", [pdfPath]);
            await frame.waitForSelector("#wpsInfoPanel", { timeout: 20000 });
            t.check("two m-141 rows", await frame.locator(".wps-range-card").count() === 2);
            const info = await wpsInfoValues(frame);
            const expected = {
                revision: "002", material: "P265GH (Testgruppe 1.1)", diameter: "300 - 900 mm", thickness: "10 - 40 mm",
                filler: "Testdraht B · EN ISO 636-A / W2Si", fillerDiameter: "1,0 mm", shieldingGas: "I 3 · flow 12–25", backingGas: "none",
                preheat: "min. 80 °C", interpass: "max. 220 °C", position: "PC, PF (m-141)"
            };
            t.check("details read from the m-141 columns only", JSON.stringify(info) === JSON.stringify(expected), JSON.stringify(info));
            const notes = await wpsWeldNotes(frame);
            t.check("remarks: manual 141 line dropped, wrapped line joined", JSON.stringify(notes) === JSON.stringify(["Kanten reinigen / Clean the bevel.",
                "m-141: Testhinweis mechanisiert / mechanised test note, first part and its continuation."]), JSON.stringify(notes));
            await frame.uncheck("#wpsWeldNotes input[type=checkbox] >> nth=0");
            t.check("notes title counts the used notes", (await frame.textContent(".wps-notes-title")).includes("1 of 2 in the program overview"));
            await frame.evaluate(() => localStorage.setItem("scheduleEditorOverviewNotes", JSON.stringify([{ text: "Own note", red: false }])));
            await frame.fill("#wpsInfo-position", "PC only");
            await frame.click("#wpsApplyBtn");
            t.check("notes stored with use flag", JSON.stringify(await frame.evaluate(() => readWpsStore().weldNotes.map(note => note.use))) === "[false,true]");
            const stored = await frame.evaluate(() => readWpsStore().info);
            t.check("stored with Apply (edited value)", stored.position === "PC only" && stored.material === expected.material, JSON.stringify(stored));
            const html = await frame.evaluate(() => buildProgramOverviewHtml("x", ""));
            const block = html.indexOf("WPS – key data (141-m)");
            t.check("overview block before the WPS check", block > 0 && block < html.indexOf("WPS – ranges and check"));
            t.check("overview values", html.includes("P265GH (Testgruppe 1.1)") && html.includes("PC only") && html.includes("Filler metal"));
            const noteTexts = await frame.evaluate(source => [...new DOMParser().parseFromString(source, "text/html").querySelectorAll("table.notes td.note-text")].map(cell => cell.textContent), html);
            t.check("overview notes: Head/Track, used WPS note, then own note", noteTexts.slice(-2).join(" | ") === "m-141: Testhinweis mechanisiert / mechanised test note, first part and its continuation. | Own note"
                && !noteTexts.some(text => text.startsWith("Kanten")), JSON.stringify(noteTexts));
            await frame.evaluate(() => openProgramOverview());
            const hint = await frame.textContent("#overviewWpsNotesHint");
            await frame.click("#overviewCancelBtn");
            t.check("overview dialog names the WPS notes", hint.includes("1 note(s) from the WPS TEST-07 Rev.002"), hint);
            await frame.evaluate(() => removeWps());
            t.check("no block without a WPS", !(await frame.evaluate(() => buildProgramOverviewHtml("x", ""))).includes("WPS – key data"));
        }
    },
    {
        name: "WPS details (141-m) from a run table: header, footnotes, size and consumable",
        async run(t) {
            const { frame } = await t.openApp("editor");
            await openWps(frame);
            const pdfPath = path.join(t.tmpDir, "runs.pdf");
            fs.writeFileSync(pdfPath, runTableWpsPdf());
            await frame.setInputFiles("#wpsFileInput", [pdfPath]);
            await frame.waitForSelector("#wpsInfoPanel", { timeout: 20000 });
            t.check("one mechanised run", await frame.locator(".wps-range-card").count() === 1);
            const info = await wpsInfoValues(frame);
            const expected = {
                revision: "004", material: "Testgroup 2 steel", diameter: "200.0 mm", thickness: "8.0 – 30.0 mm",
                filler: "EN ISO 636-A / W 3Si · Testmaker Wire 7", fillerDiameter: "1.0 mm",
                shieldingGas: "Orbital TIG shielding gas - ISO 14175: Ar/He 70/30 - flow 15-25 l/min",
                backingGas: "ISO 14175 I1 · flow 10-20 l/min", preheat: "50 °C", interpass: "200 °C", position: "PC 141-m"
            };
            t.check("details: header, orbital footnote, size of the 141-m run", JSON.stringify(info) === JSON.stringify(expected), JSON.stringify(info));
            const notes = await wpsWeldNotes(frame);
            t.check("mechanised notes: numbered list, two-line note, ends at the next heading", JSON.stringify(notes) === JSON.stringify([
                "(*1) Manual root and hot pass only: interpass 150 °C",
                "(*2) Orbital TIG shielding gas - ISO 14175: Ar/He 70/30 - flow 15-25 l/min",
                "Test note three, first line of a longer note and its second line.",
                "Check the test ring before welding."]), JSON.stringify(notes));
        }
    },
    {
        name: "manual entry when the PDF has no table",
        async run(t) {
            const { frame } = await t.openApp("editor");
            await openWps(frame);
            const pdfPath = path.join(t.tmpDir, "empty.pdf");
            fs.writeFileSync(pdfPath, makePdf([{ x: 40, y: 500, text: "Deckblatt ohne Parametertabelle" }]));
            await frame.setInputFiles("#wpsFileInput", [pdfPath]);
            await frame.waitForSelector(".wps-note", { timeout: 20000 });
            t.check("note: no table", (await frame.textContent(".wps-note")).includes("No parameter table found"));
            await frame.click("text=+ Add row");
            t.check("row added", await frame.locator(".wps-range-card").count() === 1);
            await frame.click("text=Discard");
            await frame.click("text=Enter ranges manually");
            t.check("manual template rows", await frame.locator(".wps-range-card").count() === 4);
        }
    },
    {
        // Echte WPS (Bilfinger-Vordruck, Lagen als Spalten): Seite 24 = HIC-O01-1P, Seite 27 = HIC-O01-2P.
        name: "real WPS document (transposed form, m-141 only)",
        async run(t) {
            const pdf = "Schedule_editor/data/samples/ACCEPTED_NSSS_WDP-3_Rev_006.PDF";
            if (!fs.existsSync(t.file(pdf))) {
                t.check("sample WPS not present – skipped", true);
                return;
            }
            const { page, frame } = await t.openApp("editor", {
                beforeLoad: page => page.route(url => !url.href.startsWith(t.baseUrl), route => route.abort())
            });
            const sample = name => t.file(`Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/${name}`);
            await frame.setInputFiles("#fileInput", [sample("0402-Hotpass1.xml"), sample("0404-Fill-OUT.xml"), sample("0407-Comp.xml"), sample("0408-Cap.xml")]);
            await page.waitForTimeout(400);
            await openWps(frame);
            await frame.setInputFiles("#wpsFileInput", [t.file(pdf)]);
            await frame.waitForSelector(".wps-range-card", { timeout: 30000 });
            const status = await frame.textContent("#wpsStatus");
            t.check("status: two forms, page 24 first", status.includes("2 WPS forms in the document (pages 24, 27); showing page 24") && status.includes("WPS HIC-O01-1P Rev.005"), status);
            t.check("form choice", (await frame.$$eval("#wpsFormSelect option", options => options.map(option => option.textContent))).join("|")
                === "Page 24 – HIC-O01-1P Rev.005 (2 pass row(s))|Page 27 – HIC-O01-2P Rev.005 (2 pass row(s))");
            const fill = await rowValues(frame, "Füllage (m-141)");
            // Strom, Spannung, Vorschub (cm/min -> mm/min), Draht (cm/min -> m/min), Heat Input
            t.check("filling layer", fill && fill.type === "Fill" && fill.files === "0404, 0407"
                && fill.numbers.join("|") === "108|300|8.6|11.77|50|100|80|300|0.2|0.8|0.2|0.6|0.46|1.52", JSON.stringify(fill));
            const cap = await rowValues(frame, "Decklage (m-141)");
            t.check("cap layer", cap && cap.type === "Cap" && cap.files === "0408"
                && cap.numbers.join("|") === "108|200|8.7|11.6|50|100|80|300|0.2|0.6|0.2|0.6|0.47|0.7", JSON.stringify(cap));
            t.check("manual root/hot pass (141) skipped", (await frame.textContent("#content")).includes("Wurzel-/Stützlage (141) skipped"));
            t.check("WPS details filled (values not checked: confidential)", Object.entries(await wpsInfoValues(frame)).filter(([, value]) => !value).length === 0,
                JSON.stringify(Object.entries(await wpsInfoValues(frame)).filter(([, value]) => !value).map(([key]) => key)));
            t.check("remarks read as notes", (await wpsWeldNotes(frame)).length >= 8, String((await wpsWeldNotes(frame)).length));
            t.check("raw text of page 24 only", (await frame.textContent(".wps-raw summary")).includes("page 24") && !(await frame.textContent(".wps-raw pre")).includes("HIC-O01- 2P"));
            await frame.selectOption("#wpsFormSelect", "1");
            t.check("switch to page 27", await frame.inputValue("#wpsNumberInput") === "HIC-O01-2P Rev.005");
            await frame.selectOption("#wpsFormSelect", "0");
            await frame.click("#wpsApplyBtn");
            const store = await frame.evaluate(() => JSON.parse(localStorage.getItem("scheduleEditorWpsRanges")));
            t.check("applied with page", store.page === 24 && store.wpsNumber === "HIC-O01-1P Rev.005" && store.rows.length === 2, JSON.stringify(store).slice(0, 200));
            const summary = await frame.textContent("#wpsSummary");
            t.check("check: 3 files, hot pass without WPS row", /^3 file\(s\) checked/.test(summary) && summary.includes("no WPS row: 0402"), summary);
            // 0408: pri_travel 3.937008 in/min = 100 mm/min = WPS-Maximum (10 cm/min) -> innerhalb, nicht durch Rundung ausserhalb
            const capTravel = await frame.evaluate(() => document.querySelector('.wps-check-table tr[data-file="0408-Cap.xml"] [data-field=travel]')?.className);
            t.check("travel at the WPS maximum is inside", capTravel && !capTravel.includes("is-fail"), capTravel);
        }
    },
    {
        // 0402: Strom 180/140 A (±10 %), Spannung 9.9/9.4 V (±10 %), Draht 66.93/51.18 in/min = 1.70/1.30 m/min (±10 %).
        name: "fit overrides and values to the WPS",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-1", checkMode: "separate",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 130, max: 190 }, voltage: { min: 9, max: 11 },
                    travel: { min: 60, max: 80 }, wire: { min: 1, max: 1.5 }, heat: { min: null, max: 1.2 } }]
            })));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            await openWps(frame);
            const xml = (section, key) => frame.evaluate(([sectionName, name]) => {
                const file = loadedFiles[0];
                const parent = sectionName === "overrides" ? file.sections.overrides : file.sections.segments[0];
                return [...parent.children].find(child => child.tagName === name).textContent;
            }, [section, key]);
            const statuses = async () => Object.fromEntries(Object.entries(await frame.evaluate(checkCells)).map(([field, cell]) => [field, cell.status]));
            t.check("before: current warn, wire fail", JSON.stringify(await statuses()).includes('"current":"is-warn"') && (await statuses()).wire === "is-fail", JSON.stringify(await statuses()));

            await frame.click("#wpsFitOverridesBtn");
            // pri: (190-180)/180 = 5.56 % -> 5.5; bkg: (140-130)/140 = 7.14 % -> 7.1; Spannung: (9.4-9)/9.4 = 4.26 % -> 4.2
            t.check("pri_amp_max", await xml("overrides", "pri_amp_max") === "5.500000", await xml("overrides", "pri_amp_max"));
            t.check("bkg_amp_max", await xml("overrides", "bkg_amp_max") === "7.100000", await xml("overrides", "bkg_amp_max"));
            t.check("avc_override_max", await xml("overrides", "avc_override_max") === "4.200000", await xml("overrides", "avc_override_max"));
            t.check("values unchanged", await xml("segments", "pri_amp") === "180.000000" && await xml("segments", "pri_wire") === "66.929170");
            let after = await statuses();
            t.check("after overrides: current and voltage ok, wire still outside", after.current === "is-ok" && after.voltage === "is-ok" && after.wire === "is-fail", JSON.stringify(after));
            t.check("not solved: wire value", (await frame.textContent("#wpsFitResult")).includes("pri_wire 170 cm/min is outside the WPS"), await frame.textContent("#wpsFitResult"));
            t.check("dwell/excursion overrides always 0 %", await xml("overrides", "dwell_max") === "0.000000" && await xml("overrides", "excursion_max") === "0.000000",
                `${await xml("overrides", "dwell_max")} ${await xml("overrides", "excursion_max")}`);
            t.check("change log entries", await frame.evaluate(() => changeLog.filter(entry => entry.section === "overrides").length) === 3);

            // Fit Values fragt nach; Abbrechen aendert nichts
            await frame.click("#wpsFitValuesBtn");
            await frame.waitForFunction(() => document.activeElement.id === "wpsFitValuesCancelBtn", null, { timeout: 3000 }).catch(() => {});
            t.check("confirmation dialog", await frame.locator("#wpsFitValuesModal.show").count() === 1
                && (await frame.textContent("#wpsFitValuesText")).includes("Affected program(s) (1): 0402")
                && await frame.evaluate(() => document.activeElement.id) === "wpsFitValuesCancelBtn", JSON.stringify([await frame.locator("#wpsFitValuesModal.show").count(), await frame.textContent("#wpsFitValuesText"), await frame.evaluate(() => document.activeElement.id)]));
            await frame.click("#wpsFitValuesCancelBtn");
            t.check("cancel keeps the values", await xml("segments", "pri_wire") === "66.929170" && (await frame.textContent("#status")).includes("Fit Values cancelled"));
            await frame.click("#wpsFitValuesBtn");
            await frame.click("#wpsFitValuesConfirmBtn");
            // 1.5 m/min = 59.0551181 in/min -> abgerundet 59.055118
            t.check("pri_wire set to the WPS max", await xml("segments", "pri_wire") === "59.055118", await xml("segments", "pri_wire"));
            t.check("other values unchanged", await xml("segments", "bkg_wire") === "51.181130" && await xml("segments", "pri_amp") === "180.000000");
            after = await statuses();
            // Wert liegt jetzt auf der WPS-Grenze -> der Draht-Override (10 %) reicht noch hinaus
            t.check("after values: inside, wire override still reaches outside", after.wire === "is-warn" && Object.entries(after).every(([key, status]) => key === "wire" || status === "is-ok"), JSON.stringify(after));
            await frame.click("#wpsFitOverridesBtn");
            t.check("then fit overrides: wire_max 0", await xml("overrides", "wire_max") === "0.000000", await xml("overrides", "wire_max"));
            after = await statuses();
            t.check("all inside", Object.values(after).every(status => status === "is-ok"), JSON.stringify(after));
            t.check("summary clean", (await frame.textContent("#wpsSummary")).includes("0 value(s) outside the WPS · 0 value(s) with override range outside"), await frame.textContent("#wpsSummary"));

            await frame.evaluate(() => undoLastEdit());
            t.check("undo restores the override", await xml("overrides", "wire_max") === "10.000000");
            await frame.evaluate(() => undoLastEdit());
            t.check("undo restores the value", await xml("segments", "pri_wire") === "66.929170");
            await frame.evaluate(() => undoLastEdit());
            t.check("undo restores the overrides", await xml("overrides", "pri_amp_max") === "10.000000");
        }
    },
    {
        name: "fit overrides: heat input range reduced together",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            const heat = await frame.evaluate(() => calculateSegmentHeatInput(loadedFiles[0].sections.segments[0], loadedFiles[0].sections.overrides));
            // Max knapp ueber dem Nominalwert: nur die Heat-Input-Overrides koennen das loesen.
            const max = Number((heat.heatInput * 1.02).toFixed(3));
            await frame.evaluate(limit => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-2", checkMode: "separate",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: null, max: null }, voltage: { min: null, max: null },
                    travel: { min: null, max: null }, wire: { min: null, max: null }, heat: { min: null, max: limit } }]
            })), max);
            await openWps(frame);
            const heatStatus = () => frame.evaluate(() => document.querySelector(".wps-check-table .wps-cell[data-field=heat]").className);
            t.check("before: heat override range outside", (await heatStatus()).includes("is-warn"), await heatStatus());
            await frame.click("#wpsFitOverridesBtn");
            t.check("after: heat inside", (await heatStatus()).includes("is-ok"), await heatStatus());
            const result = await frame.evaluate(() => calculateSegmentHeatInput(loadedFiles[0].sections.segments[0], loadedFiles[0].sections.overrides));
            t.check("max heat input <= WPS max", result.maxHeatInput <= max + 1e-6 && result.heatInput === heat.heatInput, `${result.maxHeatInput} vs ${max}`);
            const amp = await frame.evaluate(() => [...loadedFiles[0].sections.overrides.children].find(child => child.tagName === "pri_amp_max").textContent);
            t.check("overrides reduced, one decimal", /^\d+\.\d0{5}$/.test(amp) && Number(amp) < 10, amp);
        }
    },
    {
        name: "travel speed is never changed; heat input corrected by the current",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            const heat = await frame.evaluate(() => calculateSegmentHeatInput(loadedFiles[0].sections.segments[0], loadedFiles[0].sections.overrides));
            // Vorschub 75 mm/min ausserhalb 80–90; Heat Input 10 % ueber dem WPS-Maximum; Strom 120–190 (pri 180, bkg 140).
            const max = Number((heat.heatInput / 1.1).toFixed(3));
            await frame.evaluate(limit => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-3", checkMode: "separate",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 120, max: 190 }, voltage: { min: null, max: null },
                    travel: { min: 80, max: 90 }, wire: { min: null, max: null }, heat: { min: null, max: limit } }]
            })), max);
            await openWps(frame);
            const value = key => frame.evaluate(name => {
                const file = loadedFiles[0];
                const parent = name.endsWith("_max") ? file.sections.overrides : file.sections.segments[0];
                return [...parent.children].find(child => child.tagName === name).textContent;
            }, key);
            const travelBefore = [await value("pri_travel"), await value("bkg_travel"), await value("travel_max")];
            await frame.click("#wpsFitValuesBtn");
            await frame.click("#wpsFitValuesConfirmBtn");
            t.check("travel unchanged by Fit Values", JSON.stringify([await value("pri_travel"), await value("bkg_travel"), await value("travel_max")]) === JSON.stringify(travelBefore));
            const result = await frame.textContent("#wpsFitResult");
            t.check("travel reported, not changed", result.includes("pri_travel 75 mm/min is outside the WPS (travel speed is never changed)"), result);
            const after = await frame.evaluate(() => calculateSegmentHeatInput(loadedFiles[0].sections.segments[0], loadedFiles[0].sections.overrides));
            t.check("heat input inside by lower current", after.heatInput <= max + 1e-6 && Number(await value("pri_amp")) < 180 && Number(await value("bkg_amp")) < 140, `${after.heatInput} ${await value("pri_amp")} ${await value("bkg_amp")}`);
            t.check("current stays inside the WPS", Number(await value("bkg_amp")) >= 120 && Number(await value("pri_amp")) <= 190, await value("bkg_amp"));
            await frame.click("#wpsFitOverridesBtn");
            t.check("travel values unchanged by Fit Overrides", JSON.stringify([await value("pri_travel"), await value("bkg_travel")]) === JSON.stringify(travelBefore.slice(0, 2)));
            t.check("travel_max set to 0 by Fit Overrides", Number(await value("travel_max")) === 0, await value("travel_max"));
        }
    },
    {
        // Weite WPS: alle Heat-Input-Overrides auf 10 %, auch wenn sie vorher kleiner waren; Werte bleiben, travel_max -> 0.
        name: "fit overrides enlarges to the largest range (max 10 %)",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-4", checkMode: "separate", wireUnit: "cm/min",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 50, max: 400 }, voltage: { min: 5, max: 20 },
                    travel: { min: null, max: null }, wire: { min: 50, max: 500 }, heat: { min: null, max: 5 } }]
            })));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            const names = ["pri_amp_max", "bkg_amp_max", "avc_override_max", "dwell_max", "excursion_max", "travel_max", "wire_max"];
            const read = () => frame.evaluate(list => {
                const file = loadedFiles[0];
                const get = (parent, name) => [...parent.children].find(child => child.tagName === name).textContent;
                return { ...Object.fromEntries(list.map(name => [name, get(file.sections.overrides, name)])),
                    values: ["pri_amp", "bkg_amp", "pri_ahc", "pri_travel", "pri_wire"].map(name => get(file.sections.segments[0], name)).join("|") };
            }, names);
            await frame.evaluate(() => ["pri_amp_max", "bkg_amp_max", "avc_override_max", "wire_max", "travel_max"].forEach(name => {
                [...loadedFiles[0].sections.overrides.children].find(child => child.tagName === name).textContent = "3.000000";
            }));
            const before = await read();
            await openWps(frame);
            await frame.click("#wpsFitOverridesBtn");
            const after = await read();
            t.check("current/voltage overrides at 10 %", ["pri_amp_max", "bkg_amp_max", "avc_override_max"].every(name => after[name] === "10.000000"), JSON.stringify(after));
            t.check("dwell/excursion overrides at 0 %", after.dwell_max === "0.000000" && after.excursion_max === "0.000000", JSON.stringify(after));
            t.check("wire_max enlarged to 10 %", before.wire_max === "3.000000" && after.wire_max === "10.000000", JSON.stringify([before.wire_max, after.wire_max]));
            t.check("values unchanged", after.values === before.values, JSON.stringify([before, after]));
            t.check("travel_max from 3 % to 0 %", before.travel_max === "3.000000" && Number(after.travel_max) === 0, JSON.stringify([before.travel_max, after.travel_max]));
            const cells = await frame.evaluate(checkCells);
            t.check("no override setting can leave the WPS", Object.values(cells).every(cell => cell.status === "is-ok"), JSON.stringify(cells));
        }
    },
    {
        // RCC-M-WPS (BPT-0000131115): Lauf-Tabelle "Mechanised Orbital Parameters" auf Seite 3, Zahlen Zeichen fuer
        // Zeichen gespeichert, ein Lauf ueber drei Textzeilen, getrennte Bereiche fuer Puls (P) und Grund (B).
        name: "real WPS document (run table with P/B ranges)",
        async run(t) {
            const pdf = "Schedule_editor/data/samples/BPT-0000131115_003_003 (6).PDF";
            if (!fs.existsSync(t.file(pdf))) {
                t.check("sample WPS not present – skipped", true);
                return;
            }
            const { page, frame } = await t.openApp("editor");
            const sample = name => t.file(`Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/${name}`);
            await frame.setInputFiles("#fileInput", [sample("0404-Fill-OUT.xml"), sample("0408-Cap.xml")]);
            await page.waitForTimeout(300);
            await openWps(frame);
            await frame.setInputFiles("#wpsFileInput", [t.file(pdf)]);
            await frame.waitForSelector(".wps-range-card", { timeout: 30000 });
            t.check("WPS number", await frame.inputValue("#wpsNumberInput") === "HIC_O01-1 Rev 003");
            t.check("mechanised welding notes read", (await wpsWeldNotes(frame)).length >= 15, String((await wpsWeldNotes(frame)).length));
            t.check("WPS details filled (values not checked: confidential)", Object.entries(await wpsInfoValues(frame)).filter(([, value]) => !value).length === 0,
                JSON.stringify(Object.entries(await wpsInfoValues(frame)).filter(([, value]) => !value).map(([key]) => key)));
            const notes = await frame.textContent("#content");
            t.check("manual table skipped", notes.includes("Manual runs skipped") && notes.includes("Run TACK (141)"), notes.slice(0, 400));
            const rows = await frame.evaluate(() => wpsDraft.rows.map(row => ({ label: row.label, current: row.current, voltage: row.voltage, travel: row.travel, wire: row.wire, heat: row.heat })));
            const run3 = rows.find(row => row.label === "Run 3+ (141-m)");
            const run4 = rows.find(row => row.label === "Run 4+ (141-m)");
            t.check("two mechanised runs", rows.length === 2 && run3 && run4, JSON.stringify(rows.map(row => row.label)));
            t.check("run 3+: current P/B", run3 && JSON.stringify(run3.current) === JSON.stringify({ min: 140, max: 290, pri: { min: 180, max: 290 }, bkg: { min: 140, max: 250 } }), JSON.stringify(run3?.current));
            t.check("run 3+: voltage, travel, heat", run3 && run3.voltage.min === 9 && run3.voltage.max === 11 && run3.travel.min === 65 && run3.travel.max === 85
                && run3.heat.min === 0.81 && run3.heat.max === 1.54, JSON.stringify(run3));
            t.check("run 3+: wire P/B (cm/min)", run3 && run3.wire.pri.min === 150 && run3.wire.pri.max === 270 && run3.wire.bkg.min === 110 && run3.wire.bkg.max === 250, JSON.stringify(run3?.wire));
            t.check("run 4+", run4 && run4.current.pri.max === 190 && run4.current.bkg.min === 110 && run4.travel.min === 90 && run4.travel.max === 110
                && run4.wire.bkg.max === 90 && run4.heat.min === 0.45 && run4.heat.max === 0.66, JSON.stringify(run4));
            t.check("split inputs shown", await frame.locator(".wps-range-cards .wps-current-pri-min").count() === 2 && await frame.locator(".wps-range-cards .wps-wire-bkg-max").count() === 2);
            // Pulsstrom gegen P, Grundstrom gegen B: 0408 (Run 4+): pri 180 > P 190? nein; bkg 150 = B max 150 -> innerhalb
            await frame.selectOption("select[aria-label='WPS pass of 0404']", "0");
            await frame.selectOption("select[aria-label='WPS pass of 0408']", "1");
            await frame.fill(".wps-range-card:nth-child(2) .wps-current-pri-max", "170");
            await frame.click("#wpsApplyBtn");
            const store = await frame.evaluate(() => JSON.parse(localStorage.getItem("scheduleEditorWpsRanges")));
            t.check("edited P max stored, union updated", store.rows[1].current.pri.max === 170 && store.rows[1].current.max === 170, JSON.stringify(store.rows[1].current));
            const cells = await frame.evaluate(() => {
                const row = document.querySelector('.wps-check-table tr[data-file="0408-Cap.xml"]');
                return ["pri", "bkg"].map(part => row.querySelector(`[data-field=current][data-part=${part}]`).className);
            });
            t.check("pri checked against P (180 > 170), bkg against B (150 within 110–150)", cells[0].includes("is-fail") && !cells[1].includes("is-fail"), JSON.stringify(cells));
        }
    },
    {
        // 0402: indwell 0.6 s, outdwell 0.4 s, excursion 0.3 s. WPS: Dwell In 0.2–0.5, Out 0.2–0.8, Excursion 0.2–0.25.
        name: "dwell and excursion checked; their overrides always 0 %",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-5", checkMode: "separate", wireUnit: "cm/min",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: null, max: null }, voltage: { min: null, max: null },
                    travel: { min: null, max: null }, wire: { min: null, max: null },
                    dwell: { min: 0.2, max: 0.8, in: { min: 0.2, max: 0.5 }, out: { min: 0.2, max: 0.8 } }, excursion: { min: 0.2, max: 0.25 }, heat: { min: null, max: null } }]
            })));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            await frame.evaluate(() => { [...loadedFiles[0].sections.overrides.children].find(child => child.tagName === "dwell_max").textContent = "5.000000"; });
            await openWps(frame);
            const cell = (field, part) => frame.evaluate(([name, piece]) => {
                const element = document.querySelector(`.wps-check-table [data-field="${name}"][data-part="${piece}"]`);
                return element ? { text: element.textContent, status: [...element.classList].find(item => item.startsWith("is-")) } : null;
            }, [field, part]);
            const head = await frame.textContent(".wps-check-table thead");
            t.check("columns Dwell In/Out and Excursion", head.includes("Dwell (s)") && head.includes("In") && head.includes("Out") && head.includes("Excursion (s)"), head);
            t.check("indwell 0.6 outside In 0.2–0.5", JSON.stringify(await cell("dwell", "in")) === JSON.stringify({ text: "0.6", status: "is-fail" }), JSON.stringify(await cell("dwell", "in")));
            t.check("outdwell 0.4 inside, but dwell_max 5 % reaches nothing outside", (await cell("dwell", "out")).status === "is-ok", JSON.stringify(await cell("dwell", "out")));
            t.check("excursion 0.3 outside 0.2–0.25", (await cell("excursion", "")).status === "is-fail", JSON.stringify(await cell("excursion", "")));
            const group = await frame.textContent(".wps-check-table .wps-group-row");
            t.check("group row shows In/Out ranges", group.includes("0.2 – 0.5") && group.includes("0.2 – 0.8") && group.includes("0.2 – 0.25"), group);
            await frame.click("#wpsFitOverridesBtn");
            const value = name => frame.evaluate(key => {
                const file = loadedFiles[0];
                const parent = key.endsWith("_max") ? file.sections.overrides : file.sections.segments[0];
                return [...parent.children].find(child => child.tagName === key).textContent;
            }, name);
            t.check("Fit Overrides: dwell_max and excursion_max 0", await value("dwell_max") === "0.000000" && await value("excursion_max") === "0.000000");
            await frame.click("#wpsFitValuesBtn");
            await frame.click("#wpsFitValuesConfirmBtn");
            t.check("Fit Values: indwell to 0.5, excursion to 0.25", await value("indwell") === "0.500000" && await value("excursion") === "0.250000" && await value("outdwell") === "0.400000",
                `${await value("indwell")} ${await value("excursion")} ${await value("outdwell")}`);
        }
    },
    {
        name: "remove the applied WPS (own target ranges stay)",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-9", checkMode: "separate", wireUnit: "cm/min",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 50, max: 400 }, voltage: { min: null, max: null },
                    travel: { min: null, max: null }, wire: { min: null, max: null }, heat: { min: 0.4, max: 1.5 } }]
            })));
            await frame.evaluate(() => saveHeatInputTargets([
                { id: "own-1", name: "Own", min: 0.5, max: 1, files: null },
                { id: "wps-1", name: "WPS T-9 Hotpass", min: 0.4, max: 1.5, files: ["0402"], source: "wps", label: "Hotpass" }
            ]));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await frame.waitForFunction(() => loadedFiles.length === 1);
            await openWps(frame);
            t.check("remove button with an applied WPS", await frame.locator("#wpsRemoveBtn").count() === 1);
            // "WPS document" ist nach Apply zugeklappt: aufklappen
            await frame.click("#wpsImportPanel .wps-collapse-toggle");
            // Abbrechen: nichts passiert
            page.once("dialog", dialog => dialog.dismiss());
            await frame.click("#wpsRemoveBtn");
            t.check("cancel keeps the WPS", await frame.evaluate(() => readWpsStore() !== null));
            page.once("dialog", dialog => dialog.accept());
            await frame.click("#wpsRemoveBtn");
            const state = await frame.evaluate(() => ({ store: readWpsStore(), targets: readHeatInputTargets().map(target => target.name) }));
            t.check("WPS removed, own target stays", state.store === null && JSON.stringify(state.targets) === '["Own"]', JSON.stringify(state));
            t.check("no remove button without a WPS", await frame.locator("#wpsRemoveBtn").count() === 0);
            t.check("status names the WPS", (await frame.textContent("#status")).includes("WPS removed: WPS T-9 · test.pdf"));
            t.check("overview without WPS section", !(await frame.evaluate(() => buildProgramOverviewHtml("x", ""))).includes("WPS – ranges and check"));
        }
    },
    {
        // Zuordnung je Schedule: alte (nicht geladene) Schedules blockieren nichts, kombinierte Zeilen, Runs, Werte
        name: "WPS assignment: old schedules, combined passes, no run numbers, values",
        async run(t) {
            const dir = "Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/";
            const range = (min, max) => ({ min, max });
            const row = (label, passType, files, current = range(null, null)) => ({ label, passType, files, current, voltage: range(null, null),
                travel: range(null, null), wire: range(null, null), heat: range(null, null) });
            const open = async (rows, names) => {
                const { page, frame } = await t.openApp("editor");
                await frame.evaluate(list => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({ document: "t.pdf", wpsNumber: "T", checkMode: "separate", rows: list })), rows);
                await frame.setInputFiles("#fileInput", names.map(name => t.file(dir + name)));
                await page.waitForTimeout(300);
                await openWps(frame);
                const draft = await frame.evaluate(() => wpsDraft && wpsDraft.rows.map(item => item.files.join("/")));
                return { frame, draft };
            };

            let { frame, draft } = await open([row("Fülllage", "Fill", ["0904"]), row("Wurzel-/Stützlage", "Root", [])], ["0402-Hotpass1.xml", "0404-Fill-OUT.xml"]);
            t.check("old schedule does not block, combined pass gets the hot pass", JSON.stringify(draft) === '["0904/0404","0402"]', JSON.stringify(draft));
            t.check("draft to apply with a note", (await frame.getAttribute("#wpsApplyBar", "class")).includes("is-dirty")
                && (await frame.textContent(".wps-assign-auto")).includes("2 schedule(s) assigned automatically"));
            t.check("reason shown", (await frame.textContent(".wps-assign-line[data-key='0404'] .wps-assign-reason")) === "by name");
            t.check("old schedule summed up", (await frame.textContent("#wpsAssignStale")).includes("1 schedule(s) assigned but not loaded: 0904"));
            await frame.click("#wpsRemoveStaleBtn");
            t.check("Remove drops the old schedule", await frame.locator("#wpsAssignStale").count() === 0
                && JSON.stringify(await frame.evaluate(() => wpsDraft.rows.map(item => item.files.join("/")))) === '["0404","0402"]');
            await frame.click("#wpsApplyBtn");
            t.check("no new draft after apply", await frame.evaluate(() => wpsDraft === null));

            // Run-Nummern der WPS sind keine Schedule-Nummern: "Run 3+" wird nicht ueber 0403 zugeordnet
            ({ draft } = await open([row("Run 3+ (141-m)", "Fill", []), row("Run 4+ (141-m)", "Cap", [])], ["0404-Fill-OUT.xml", "0403-Hotpass2.xml"]));
            t.check("no assignment by run number", JSON.stringify(draft) === '["0404",""]', JSON.stringify(draft));

            ({ frame, draft } = await open([row("Fill A", "Fill", [], range(10, 20)), row("Fill B", "Fill", [], range(100, 400))], ["0404-Fill-OUT.xml"]));
            t.check("two fill rows: values decide, assigned once", JSON.stringify(draft) === '["","0404"]', JSON.stringify(draft));
            t.check("reason with values", (await frame.textContent(".wps-assign-line[data-key='0404'] .wps-assign-reason")).startsWith("by name + values"));
        }
    },
    {
        // P/B von Hand getrennt eintragen (Split) und wieder zusammenfassen (Join)
        name: "split a range into P/B by hand and join it again",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "t.pdf", wpsNumber: "T", checkMode: "separate",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 100, max: 250 }, voltage: { min: 8, max: 12 },
                    travel: { min: null, max: null }, wire: { min: null, max: null }, heat: { min: 0.3, max: 1.5 } }]
            })));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await frame.waitForFunction(() => loadedFiles.length === 1);
            await page.waitForTimeout(300);
            await openWps(frame);
            await frame.click("#wpsRangePanel .wps-collapse-toggle");
            const labels = await frame.$$eval(".wps-range-card .wps-split-btn", els => els.map(el => el.getAttribute("aria-label")));
            t.check("split buttons for current, voltage, travel, wire, dwell", JSON.stringify(labels) === '["Split P/B","Split P/B","Split P/B","Split P/B","Split In/Out"]', JSON.stringify(labels));
            await frame.click(".wps-range-card tr[data-field='current'] .wps-split-btn");
            const lines = await frame.$$eval(".wps-range-card tr[data-field='current']", rows => rows.map(row =>
                `${row.querySelector("th").textContent} ${[...row.querySelectorAll("input")].map(input => input.value).join("-")}`));
            t.check("two lines start with the old range", JSON.stringify(lines) === '["Current P 100-250","Current B 100-250"]', JSON.stringify(lines));
            await frame.fill(".wps-current-bkg-min", "60");
            await frame.fill(".wps-current-bkg-max", "140");
            await frame.click("#wpsApplyBtn");
            const stored = await frame.evaluate(() => readWpsStore().rows[0].current);
            t.check("stored with pri/bkg, min/max = union", JSON.stringify(stored) === '{"min":60,"max":250,"pri":{"min":100,"max":250},"bkg":{"min":60,"max":140}}', JSON.stringify(stored));
            const cells = await frame.$$eval(".wps-check-table .wps-cell[data-field='current']", els => els.slice(0, 2).map(el => `${el.dataset.part}:${el.classList.contains("is-warn") ? "warn" : el.classList.contains("is-ok") ? "ok" : "other"}`));
            t.check("check uses the own B range (140 A at its limit: override outside)", JSON.stringify(cells) === '["pri:ok","bkg:warn"]', JSON.stringify(cells));
            // Der Aufklapp-Zustand bleibt in der Sitzung erhalten: nur aufklappen, wenn zugeklappt
            if ((await frame.getAttribute("#wpsRangePanel", "class")).includes("is-collapsed")) await frame.click("#wpsRangePanel .wps-collapse-toggle");
            await frame.click(".wps-range-card tr[data-field='current'] .wps-split-btn");
            await frame.click("#wpsApplyBtn");
            const joined = await frame.evaluate(() => readWpsStore().rows[0].current);
            t.check("Join keeps one range covering both", JSON.stringify(joined) === '{"min":60,"max":250}', JSON.stringify(joined));
        }
    },
    {
        // Hoechstwert neben Fit Overrides statt fest 10 %; gespeichert, im Backup, ungueltige Eingabe abgelehnt
        name: "maximum override for Fit Overrides",
        async run(t) {
            const { page, frame } = await t.openApp("editor");
            await frame.evaluate(() => localStorage.setItem("scheduleEditorWpsRanges", JSON.stringify({
                document: "test.pdf", wpsNumber: "T-1", checkMode: "separate",
                rows: [{ label: "Hotpass", passType: "Hot pass", files: ["0402"], current: { min: 50, max: 400 }, voltage: { min: 5, max: 20 },
                    travel: { min: null, max: null }, wire: { min: null, max: null }, heat: { min: null, max: null } }]
            })));
            await frame.setInputFiles("#fileInput", [t.file(REF)]);
            await page.waitForTimeout(300);
            await openWps(frame);
            t.check("default 10 %", await frame.inputValue("#wpsOverrideMax") === "10");
            await frame.fill("#wpsOverrideMax", "3,5");
            await frame.press("#wpsOverrideMax", "Enter");
            t.check("stored", await frame.evaluate(() => localStorage.getItem("scheduleEditorOverrideMax")) === "3.5");
            await frame.click("#wpsFitOverridesBtn");
            const values = await frame.evaluate(() => ["pri_amp_max", "bkg_amp_max", "avc_override_max"].map(name =>
                Number([...loadedFiles[0].sections.overrides.children].find(child => child.tagName === name).textContent)));
            t.check("wide WPS: overrides set to the maximum", values.every(value => value === 3.5), JSON.stringify(values));
            await frame.fill("#wpsOverrideMax", "150");
            await frame.press("#wpsOverrideMax", "Enter");
            t.check("invalid value rejected", await frame.inputValue("#wpsOverrideMax") === "3.5"
                && (await frame.textContent("#status")).includes("0 to 100"));
            t.check("in the backup", await frame.evaluate(() => LOCAL_STORAGE_BACKUP_KEYS.includes("scheduleEditorOverrideMax")
                && Boolean(validateLocalStorageBackup({ format: "liburdi-schedule-editor-local-storage", version: 1, data: { scheduleEditorOverrideMax: "3.5" } }))));
        }
    }
];
