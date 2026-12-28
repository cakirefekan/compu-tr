// node bim/lessons/01-levels-types/check.mjs <file.ifc> [tr|en]: checks an IFC4 export against lesson 01's mirror
// task (5-mirror-task.md) with the tool's own checker, and prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { checkMirror, report } from "../../public/app/check/ifccheck.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/01-levels-types/check.mjs <file.ifc> [tr|en]"); process.exit(2); }
const r = checkMirror(readFileSync(file, "utf8"));
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
