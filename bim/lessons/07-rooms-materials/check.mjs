// node bim/lessons/07-rooms-materials/check.mjs <file.ifc> [tr|en]: checks the IFC4 file downloaded from the tool at the end of
// lesson 07's tutorial with the tool's own checker, the same one as the lesson file check page (app/check/?lesson=07,
// expectations in bim/public/app/check/lessons.js), and prints one line per check. Exit code 1 when a check fails.
import { readFileSync } from "node:fs";
import { EXPECT } from "../../public/app/check/lessons.js";
import { checkLessonB, report } from "../../public/app/check/checks-b.js";

const [file, lang = "tr"] = process.argv.slice(2);
if (!file) { console.error("usage: node bim/lessons/07-rooms-materials/check.mjs <file.ifc> [tr|en]"); process.exit(2); }
const expect = EXPECT["07-rooms-materials"];
const r = checkLessonB(readFileSync(file, "utf8"), expect);
console.log(report(r, lang === "en" ? "en" : "tr"));
process.exit(r.ok ? 0 : 1);
