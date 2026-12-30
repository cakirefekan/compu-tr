// node bim/tests/lesson18-tool.test.mjs: lesson 18's part of the tool. The Capstone check's words are in strings.js
// (strings-capstone.js, both languages; the briefs' names equal checks-capstone.js BRIEFS), the command is registered
// in ui/commands.js through main.js (group Help, so it is in All and found by the search, with its former words), the
// Lessons list names lesson 18, lesson 15 is called the level 1 final task, the check page loads the capstone checker,
// and the in-tool check of a project alone gives partial evidence (no IFC, PDF or package checks) that holds.
import { test, done, assert } from "./lib.mjs";
import { readFileSync } from "node:fs";
const { S } = await import("../public/app/strings.js");
const { CAP } = await import("../public/app/strings-capstone.js");
const C = await import("../public/app/check/checks-capstone.js");
const R = await import("./capstone-ref.mjs");
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("K21.a: the Capstone check's words are in strings.js in both languages; the briefs' names are the checker's", () => {
  for (const k of Object.keys(CAP)) { assert.ok(S.tr[k] && S.en[k] && S.tr[k] !== S.en[k], k); }
  for (const b of Object.values(C.BRIEFS)) { assert.equal(S.tr["cap.b." + b.id], b.name.tr); assert.equal(S.en["cap.b." + b.id], b.name.en); }
  for (const k of ["cap.title", "cap.run", "cap.brief", "cap.evidence", "cap.evidenceProject", "cap.noEvidence", "cap.limit", "shell.cmd.capstone", "shell.d.capstone", "shell.lesson.18"]) assert.ok(k in CAP, k);
  assert.ok(/not a grade/.test(S.en["cap.evidence"]) && /bir not değildir/.test(S.tr["cap.evidence"]));
  assert.ok(/IDS/.test(S.en["cap.limit"]) && /level 2/.test(S.en["cap.limit"]));
  assert.equal(S.tr["shell.lesson.15"], "Düzey 1 son görevi: küçük ev"); assert.equal(S.en["shell.lesson.15"], "Level 1 final task: a small house");
});

test("K21.a: the command is registered in the Help group with its former words; the Lessons list and the check page know lesson 18", () => {
  const main = read("../public/app/ui/main.js"), ui = read("../public/app/ui/capstone.js"), page = read("../public/app/check/index.html");
  assert.match(main, /C\("help\.capstone", "help", "shell\.cmd\.capstone", \(\) => openCapstone\(\), \{ where: "shell\.where\.help", desc: "shell\.d\.capstone", old: \[[^\]]*"bitirme"[^\]]*"capstone"[^\]]*\] \}\);/);
  assert.match(main, /nums = \[[^\]]*"17", "18"(, "\d\d")*\]/);
  assert.ok(ui.includes("checkProject(project(), b)") && !/fetch\(|XMLHttpRequest|sendBeacon/.test(ui), "the dialog checks the open project and sends nothing");
  assert.ok(page.includes('from "./checks-capstone.js"') && page.includes("window.checkFiles") && page.includes("multiple"));
});

test("K21.a: the in-tool check of the project alone: partial evidence that holds for brief 1's reference", () => {
  const ref = R.reference("18-1", "tr"), r = C.checkProject(ref.p, C.BRIEFS["18-1"]), e = C.evidence(r);
  assert.ok(r.ok); assert.ok(e.partial && e.held && !e.complete);
  assert.deepEqual(e.criteria.filter(c => !c.checks).map(c => c.id), ["exchange", "package"]);
});

done("lesson18-tool.test.mjs");
