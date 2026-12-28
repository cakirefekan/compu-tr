// node bim/lessons/02-openings-ceilings-components/check.mjs <file.ifc> [tr|en]: checks an IFC4 export against this lesson's mirror task
// (5-mirror-task.md) with the tool's own checker (checkLesson) and the lesson's expect.json; one line per check.
// Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkLesson, report } from "../../public/app/check/ifccheck.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/02-openings-ceilings-components/check.mjs <file.ifc> [tr|en]"); process.exit(2); }
const expect = JSON.parse(readFileSync(new URL("./expect.json", import.meta.url), "utf8"));
const r = checkLesson(readFileSync(file, "utf8"), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
