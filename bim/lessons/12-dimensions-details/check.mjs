// node bim/lessons/12-dimensions-details/check.mjs <file.ifc> [tr|en]: checks a file exported in lesson 12's mirror task
// (5-mirror-task.md) with the tool's checker (bim/public/app/check/checks-p2a-b.js) and this lesson's expect.json, and
// prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkLessonP2aB, report } from "../../public/app/check/checks-p2a-b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/12-dimensions-details/check.mjs <file.ifc> [tr|en]"); process.exit(2); }
const expect = JSON.parse(readFileSync(new URL("expect.json", import.meta.url), "utf8"));
const r = checkLessonP2aB(readFileSync(file, "utf8"), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
