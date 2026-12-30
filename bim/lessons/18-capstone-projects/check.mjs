// node bim/lessons/18-capstone-projects/check.mjs <brief 1|2|3|4> <file> [file …] [--en]: checks a capstone's delivery
// package (the project file and its interim saves .json, the IFC4 export, the sheets' PDF, the schedules' text exports,
// the portfolio page .html) with the tool's capstone checker (bim/public/app/check/checks-capstone.js, BRIEFS and
// checkDeliverables, the same the lesson file check page uses), prints one line per check, then whether the automatic
// evidence is complete. Exit code 1 when a check fails. Nothing is sent anywhere.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { checkDeliverables, evidence, report, BRIEFS } from "../../public/app/check/checks-capstone.js";

const args = process.argv.slice(2), en = args.includes("--en"), rest = args.filter(a => a !== "--en" && a !== "--tr");
const brief = BRIEFS["18-" + rest[0]];
if (!brief || rest.length < 2) { console.error("usage: node bim/lessons/18-capstone-projects/check.mjs <1|2|3|4> <file> [file …] [--en]"); process.exit(2); }
const files = rest.slice(1).map(f => ({ name: basename(f), bytes: new Uint8Array(readFileSync(f)) }));
const r = await checkDeliverables(files, brief), e = evidence(r), lang = en ? "en" : "tr";
console.log(report(r, lang));
console.log(e.complete ? (en ? "Automatic evidence complete (not a grade)." : "Otomatik kanıt tamam (bir not değildir).") : (en ? "Automatic evidence not complete yet." : "Otomatik kanıt henüz tamam değil."));
process.exit(r.ok ? 0 : 1);
