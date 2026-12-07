#!/usr/bin/env node
// Builds Laufring_Korrektur.html from src/ (no dependencies), same scheme as the Schedule Editor.
//   node build.js          -> writes the file
//   node build.js --check  -> error if the file does not match src/
// A line "<!-- @include path -->" (path relative to src/) is replaced by the content of that file (recursive).
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "src");
const OUT = path.join(__dirname, "Laufring_Korrektur.html");
const INCLUDE = /^\s*<!-- @include (\S+) -->\s*$/;

function expand(file, stack = []) {
    if (stack.includes(file)) throw new Error(`Include cycle: ${[...stack, file].join(" -> ")}`);
    const text = fs.readFileSync(path.join(SRC, file), "utf8");
    if (!text.endsWith("\n")) throw new Error(`${file} must end with a newline`);
    return text.slice(0, -1).split("\n").map(line => {
        const match = line.match(INCLUDE);
        return match ? expand(match[1], [...stack, file]).slice(0, -1) : line;
    }).join("\n") + "\n";
}

const html = expand("index.html");
if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if (current !== html) {
        console.error("Laufring_Korrektur.html is out of date: run `node build.js` in Laufring_Korrektur/.");
        process.exit(1);
    }
    console.log("Build is up to date.");
} else {
    fs.writeFileSync(OUT, html);
    console.log(`Wrote ${path.basename(OUT)} (${(html.length / 1024).toFixed(0)} KB)`);
}
