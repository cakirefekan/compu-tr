// node bim/lessons/12-dimensions-details/check.mjs <file.ifc> [tr|en]: checks the IFC4 file exported at the end of lesson 12's tutorial with the tool's checker
// (bim/public/app/check/checks-p2a-b.js) and the lesson's expectations (TASKS_P2A_B, the same values the lesson file check page uses),
// and prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkLessonP2aB, report, TASKS_P2A_B } from "../../public/app/check/checks-p2a-b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/12-dimensions-details/check.mjs <file.ifc> [tr|en]"); process.exit(2); }
const expect = TASKS_P2A_B["12-dimensions-details"];
const r = checkLessonP2aB(readFileSync(file, "utf8"), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
