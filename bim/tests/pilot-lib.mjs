// The pilot tests' shared part (bim/tests/pilot-*.test.mjs, bench/pilot.mjs): the form's modules, and the files a
// student hands over, made from the lessons' own fixtures. The hand-written fixtures of lessons 01-07 get the tool's
// FILE_NAME (as an export of the tool has it); lesson 18's brief 1 package was written by the tool. `personal(...)`
// puts made-up personal data into a file, as a student's file might have it, for the clearing tests. The names in
// it are invented for the tests.
import { readFileSync, readdirSync } from "node:fs";
export const here = (p) => new URL(p, import.meta.url);
export const F = await import(here("../public/pilot/form.js"));
export const X = await import(here("../public/pilot/files.js"));
export const T = await import(here("../public/pilot/strings.js"));
export const { unzip } = await import(here("../../scripts/unzip.mjs"));
export const enc = (s) => new TextEncoder().encode(s), dec = (b) => new TextDecoder().decode(b);
const lessonDir = (n) => readdirSync(here("../lessons/")).find(d => d.startsWith(n + "-"));
// a lesson's passing IFC fixture as the tool would export it
export function toolIfc(n) {
  const d = lessonDir(n), f = readdirSync(here(`../lessons/${d}/fixtures/`)).find(x => /pass\.ifc$/.test(x));
  return readFileSync(here(`../lessons/${d}/fixtures/${f}`), "utf8").replace(/FILE_NAME\(([^;]*)'hand-written','hand-written'/, "FILE_NAME($1'bim.compu.tr','bim.compu.tr'");
}
// lesson 18's brief 1 package: [{name, bytes}] (the portfolio page is left out: the form does not take it)
export const brief1 = () => readdirSync(here("../lessons/18-capstone-projects/fixtures/")).filter(f => !f.endsWith(".html")).sort()
  .map(f => ({ name: f, bytes: new Uint8Array(readFileSync(here(`../lessons/18-capstone-projects/fixtures/${f}`))) }));
// a hand-written tab-separated list as the tool writes it (bim/public/app/schedule.js toText: every cell in double
// quotes; tab, or a comma for .csv)
export const toolText = (text, d = "\t") => text.split(/\r?\n/).map(l => l === "" ? "" : l.split("\t").map(c => '"' + c.replace(/"/g, '""') + '"').join(d)).join("\r\n");
export const INVENTED = { person: "Deniz Örnekoğlu", org: "Örnek Mimarlık Ltd", mail: "deniz@example.com", path: "C:\\Users\\deniz\\Desktop\\ev.ifc" };
// an IFC with the invented person in FILE_NAME, an IfcPerson and an e-mail in a property, and a path as its name
export function personalIfc(text) {
  const t = text.replace(/FILE_NAME\('[^']*','([^']*)',\(''\),\(''\)/, `FILE_NAME('${INVENTED.path.replace(/\\/g, "\\\\")}','$1',('${INVENTED.person}'),('${INVENTED.org}')`);
  return t.replace(/ENDSEC;\s*END-ISO-10303-21;/, `#990001=IFCPERSON($,'${INVENTED.person.split(" ")[1]}','${INVENTED.person.split(" ")[0]}',$,$,$,$,$);\r\n#990002=IFCPROPERTYSINGLEVALUE('Author',$,IFCLABEL('${INVENTED.mail}'),$);\r\nENDSEC;\r\nEND-ISO-10303-21;`);
}
// a project file with the invented person in its people fields
export function personalProject(text) {
  const p = JSON.parse(text);
  p.info = { ...p.info, author: INVENTED.person, organizationName: INVENTED.org };
  if (p.sheets?.[0]) p.sheets[0].values = { ...p.sheets[0].values, drawnBy: INVENTED.person, checkedBy: INVENTED.mail };
  if (p.revisions?.[0]) p.revisions[0] = { ...p.revisions[0], issuedBy: INVENTED.person };
  return JSON.stringify(p, null, 1) + "\n";
}
// a state that has passed the age question and the notice, with a code
export function ready(code = "Ö1", lang = "tr") { const s = F.newState(lang); s.adult = true; s.noticeRead = true; s.code = code; return s; }
export const NOW = Date.parse("2027-01-10T10:00:00");
