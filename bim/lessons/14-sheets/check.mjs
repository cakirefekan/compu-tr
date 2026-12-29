// node bim/lessons/14-sheets/check.mjs <file.txt|file.pdf> [tr|en]: checks a file exported in lesson 14's mirror task
// (5-mirror-task.md): the sheet list (delimited text) or the sheets (one PDF), with the tool's checker
// (bim/public/app/check/checks-p2b.js) and this lesson's expect.json, and prints one line per check. Exit code 1 when a
// check fails.
import { readFileSync } from "node:fs";
import { checkLessonP2b } from "../../public/app/check/checks-p2b.js";
import { report } from "../../public/app/check/checks-p2a-b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/14-sheets/check.mjs <file.txt|file.pdf> [tr|en]"); process.exit(2); }
const expect = JSON.parse(readFileSync(new URL("expect.json", import.meta.url), "utf8"));
const r = await checkLessonP2b(new Uint8Array(readFileSync(file)), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
