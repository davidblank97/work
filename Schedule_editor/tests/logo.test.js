// Logo (shared/logo.svg): Favicon, Startseite, Editor-Kopf und Programmuebersicht.
module.exports = [
    {
        name: "logo in favicon, start page, editor header and program overview",
        async run(t) {
            const { page, frame, context } = await t.openApp("editor");
            const hasLogo = html => (html.match(/<path /g) || []).length === 3 && /<circle /.test(html);
            t.check("favicon", (await page.getAttribute("link[rel=icon]", "href")).startsWith("data:image/svg+xml,"));
            t.check("start page card", hasLogo(await page.innerHTML(".app-card[data-app=editor] .app-icon")));
            t.check("start page header", hasLogo(await page.innerHTML(".launcher-brand")));
            t.check("editor header", hasLogo(await frame.innerHTML("#header .editor-brand")));
            t.check("logo is decorative", await frame.getAttribute("#header .editor-brand svg", "aria-hidden") === "true");
            await frame.setInputFiles("#fileInput", [t.file("Schedule_editor/data/samples/04_HIC_PK_764_CS_NGRT_Rev1/0402-Hotpass1.xml")]);
            await page.waitForTimeout(300);
            await frame.click("#programOverviewBtn");
            const [popup] = await Promise.all([context.waitForEvent("page"), frame.click("#overviewConfirmBtn")]);
            await popup.waitForLoadState();
            t.check("program overview", hasLogo(await popup.innerHTML("header .brand")));
        }
    }
];
