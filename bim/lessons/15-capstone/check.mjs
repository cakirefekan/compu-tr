// node bim/lessons/15-capstone/check.mjs <file.ifc|file.txt|file.pdf> [tr|en]: checks a file exported in the capstone (1-tutorial.md: the IFC4 model, the door schedule as text, or the sheets as one PDF) with the tool's checker
// (bim/public/app/check/checks-p2b.js) and the lesson's expectations (TASKS_P2B, the same values the lesson file check page uses),
// and prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkLessonP2b, isPdf, report, TASKS_P2B } from "../../public/app/check/checks-p2b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/15-capstone/check.mjs <file.ifc|file.txt|file.pdf> [tr|en]"); process.exit(2); }
const expect = TASKS_P2B["15-capstone"];
const bytes = new Uint8Array(readFileSync(file));
const r = await checkLessonP2b(isPdf(bytes) ? bytes : new TextDecoder("utf-8").decode(bytes), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
