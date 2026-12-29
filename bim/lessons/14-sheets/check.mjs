// node bim/lessons/14-sheets/check.mjs <file.txt|file.pdf> [tr|en]: checks a file exported at the end of lesson 14's tutorial: the sheet list (delimited text) or the sheets (one PDF) with the tool's checker
// (bim/public/app/check/checks-p2b.js) and the lesson's expectations (TASKS_P2B, the same values the lesson file check page uses),
// and prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkLessonP2b, TASKS_P2B } from "../../public/app/check/checks-p2b.js";
import { report } from "../../public/app/check/checks-p2a-b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/14-sheets/check.mjs <file.txt|file.pdf> [tr|en]"); process.exit(2); }
const expect = TASKS_P2B["14-sheets"];
const r = await checkLessonP2b(new Uint8Array(readFileSync(file)), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
