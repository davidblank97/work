# Suite shell (start page + router)

- **`shell.html`:** the document head and the start page with the `#launcher` cards (styles inline): section „Tools“ (`nav.app-cards`, large cards) and section „In development“ (`nav.app-cards.is-compact`, compact cards with `.app-dev-badge`).
  - It also holds the suite bar `#suite-bar` (order: Start, Schedule Editor, Chainset Editor, Weld Cross-Section, WDR Converter, Pendant Layout), the `#app-host` and one include per app template.
  - The header comment of the built file lives here.
- **`router.js`:** `APPS` maps a route to its template.
  - `getFrame(route)` creates one iframe per app (`srcdoc` = template HTML with `<base href>` = suite URL, same origin). The iframe is kept alive when switching.
  - `showRoute()` handles the hash routes `#editor`, `#wdr` and `#pendant`; an empty hash shows the start page.
  - Same origin means the apps share localStorage: WDR reads the editor's heat input targets.
  - `window.SuiteApps.window(route)` returns the window of a started app, `SuiteApps.open(route)` switches to it, `SuiteApps.start(route)` starts it hidden in the background. The Chainset Editor and the Weld Cross-Section use it to read the editor's schedules. After showing an app the router dispatches `suite-show` in its window.
  - Apps: `editor`, `wdr`, `pendant`, `chainset`, `crosssection`.
  - Apps in development (`DEV_APPS`: chainset; Weld Cross-Section is a regular tool since 3.6): switching to them shows the notice `#dev-notice` (OK/Esc closes it). Tests switch it off with `window.__suiteSkipDevNotice` (`tests/lib.js`, `newPage({ devNotice: true })` keeps it).
- **Language (English | Deutsch):** `shared/i18n.js` (engine) and `shared/i18n-de.js` (dictionary) are included in the shell head; the switch `.language-option` is on the start page (handled in `router.js`).
  - The UI is written in English. `SuiteI18n.attach(win)` translates a same-origin window at runtime: text nodes and the attributes title/placeholder/aria-label/alt (and button `value`), through a MutationObserver; alert/confirm/prompt are wrapped and `window.open` children (program overview, XML viewer) are attached too. English originals are kept per node, so `setLanguage("en")` restores them.
  - `getFrame` puts `parent.SuiteI18n.attach(window)` as the first script of every app document and sets `<html lang>`.
  - Skipped: script/style/textarea/pre/code, `[data-no-i18n]` and `[data-lang]`. Long mixed-markup text (editor help, pendant help/banner) exists twice as `data-lang="en"` / `data-lang="de"` blocks; CSS in the app shows the one matching `html[lang]`.
  - Dictionary: `exact` (whitespace-collapsed English text → German) and `patterns` (anchored regex for messages with numbers/names; a group that is an exact key is translated too). Keep XML keys, product names, "Overrides", "WPS", "Head", "Schedule" English.
  - Adding UI text: write it in English and add the German entry. The test `tests/i18n.test.js` › "every visible text has a German translation" walks all views in German and fails with the list of missing texts (its ignore list covers XML keys, units, file data). At runtime: `SuiteI18n.misses()`.
  - localStorage `scheduleSuiteLanguage` ("en"/"de"); the `suite-language` event fires in every attached window.
- **Logo:** `shared/logo.svg` is a one-line inline SVG (class `suite-logo`, ring in `currentColor`, dot in `--logo-dot`), included with `<!-- @include shared/logo.svg -->` on the start page (card, header), in the editor header (`.editor-brand`) and read from there by the program overview. The favicon is a data URI in the shell head (same paths as the snippet). Files for documents: `docs/pics/logo-dark.svg`, `logo-light.svg`, `logo-app-icon.svg`. Test: `tests/logo.test.js`.
- **New app:**
  1. Add `src/<app>/index.html`, wrapped in `<template id="app-…">`.
  2. Add an include line in `shell.html`.
  3. Add an entry in `APPS`, a launcher card and a suite-bar button.
  4. Add a probe in `tests/lib.js` `waitForAppFrame`.
- **Tests:** `tests/wdr.test.js` › "start page and switching"; `tests/i18n.test.js` (language switch).
