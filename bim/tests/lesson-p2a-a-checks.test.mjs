// node bim/tests/lesson-p2a-a-checks.test.mjs: the IFC4 check of lesson 08's mirror task (course author A of P2a,
// bim/public/app/check/checks-p2a-a.js):
// - expect.json holds the same values as the checker's MIRROR_08;
// - the hand-written passing fixture passes with no error and no warning, also when its walls have no 'Axis'
//   representation (the checker then reads the walls' bodies);
// - variants derived from it fail on the check they break, with both languages in every message;
// - the check page (app/check/lessons.js) offers lesson 08 with the same expectations;
// - the checker names no other program (as brand.test.mjs, for this file alone, with a clearer message).
// The tutorial's model built with the kernel: lesson-p2a-a-kernel.test.mjs; through the interface: bench/lessons-p2a-tutorials.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkMirror08, checkLessonP2aA, MIRROR_08, model08, report } from "../public/app/check/checks-p2a-a.js";
import { readStep } from "../public/app/check/ifccheck.js";
import { test, done } from "./lib.mjs";
const { EXPECT, lessonById } = await import("../public/app/check/lessons.js");

const here = (p) => new URL(p, import.meta.url);
const F = readFileSync(here("../lessons/08-modify-tools/fixtures/mirror-08-pass.ifc"), "utf8");
const errors = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
const warnings = (r) => r.results.filter(x => !x.ok && x.severity === "warning").map(x => x.id);
const msg = (r, id) => r.results.find(x => x.id === id)?.msg;
const sub = (text, a, b) => { assert.ok(text.includes(a), "fixture has " + a); return text.split(a).join(b); };
const both = (r) => { for (const x of r.results) { assert.ok(x.msg.tr && x.msg.en, x.id + " has both languages"); assert.notEqual(x.msg.tr, x.msg.en, x.id + " is translated"); } };

test("expect.json equals MIRROR_08", () => {
  assert.deepEqual(JSON.parse(readFileSync(here("../lessons/08-modify-tools/expect.json"), "utf8")), JSON.parse(JSON.stringify(MIRROR_08)));
});

test("the passing fixture passes", () => {
  const r = checkMirror08(F);
  assert.deepEqual(errors(r), [], report(r, "en"));
  assert.deepEqual(warnings(r), [], report(r, "en"));
  assert.ok(r.ok); both(r);
  assert.deepEqual(errors(checkLessonP2aA(F, MIRROR_08)), []);
  assert.throws(() => checkLessonP2aA(F, { lesson: "99-none" }), /no check/);
});

test("the model reads wall axes, storeys and columns", () => {
  const m = model08(readStep(F));
  assert.equal(m.wallLines.length, 13);
  const inner = m.wallLines.find(w => w.name.endsWith(":inner"));
  assert.equal(inner.line.from, "axis"); assert.equal(inner.line.dir, "v");
  assert.equal(Math.round(inner.line.at), 1500); assert.deepEqual([inner.line.lo, inner.line.hi].map(Math.round), [2000, 2600]);
  assert.equal(m.wallLines.filter(w => w.storey === 300).length, 2);
  assert.equal(m.columns.length, 13);
});

test("walls without an axis are read from their bodies", () => {
  const noAxis = F.split("'Axis','Curve2D'").join("'Annotation','Curve2D'");
  const m = model08(readStep(noAxis));
  assert.ok(m.wallLines.every(w => w.line && w.line.from === "body"));
  const r = checkMirror08(noAxis);
  assert.deepEqual(errors(r), [], report(r, "en"));
  assert.deepEqual(warnings(r), [], report(r, "en"));
});

test("variants fail where they should", () => {
  // the gap made 11 cm instead of 2 cm
  let r = checkMirror08(sub(F, "#116=IFCCARTESIANPOINT((12510.,20000.,0.));", "#116=IFCCARTESIANPOINT((12600.,20000.,0.));"));
  assert.ok(errors(r).includes("gap"), report(r, "en")); assert.match(msg(r, "gap").en, /11 cm apart/); both(r);
  // the mirrored column copied, not mirrored: the same turn twice (a warning)
  r = checkMirror08(sub(F, "#308=IFCDIRECTION((0.866025,-0.5,0.));", "#308=IFCDIRECTION((0.866025,0.5,0.));"));
  assert.deepEqual(errors(r), [], report(r, "en")); assert.ok(warnings(r).includes("mirrorTurn")); assert.ok(r.ok);
  // the last member of the linear array 50 cm too far
  r = checkMirror08(sub(F, "#362=IFCCARTESIANPOINT((22000.,18000.,0.));", "#362=IFCCARTESIANPOINT((22500.,18000.,0.));"));
  assert.ok(errors(r).includes("linear"), report(r, "en")); assert.match(msg(r, "linear").en, /300 cm apart/);
  // a radial member off the circle
  r = checkMirror08(sub(F, "#373=IFCCARTESIANPOINT((7000.,23000.,0.));", "#373=IFCCARTESIANPOINT((7500.,23000.,0.));"));
  assert.ok(errors(r).includes("radial"), report(r, "en"));
  // pasted to the same level, not to the level above
  r = checkMirror08(sub(F, "(#280,#295),#21);", "(#280,#295),#20);"));
  assert.ok(errors(r).includes("upperWalls") && errors(r).includes("lowerWalls"), report(r, "en")); assert.match(msg(r, "upperWalls").en, /selected levels/);
  // the type not renamed
  r = checkMirror08(F.split("L08-WALL").join("Generic - 200mm"));
  assert.deepEqual(errors(r), ["walltype"]); assert.match(msg(r, "walltype").tr, /L08-WALL/);
  // IFC 2x3
  r = checkMirror08(sub(F, "FILE_SCHEMA(('IFC4'));", "FILE_SCHEMA(('IFC2X3'));"));
  assert.deepEqual(errors(r), ["schema"]);
  // not a STEP file
  r = checkMirror08("<ifcXML/>");
  assert.deepEqual(errors(r), ["read"]); both(r);
});

test("the check page offers lesson 08 with expect.json's values", () => {
  assert.deepEqual(EXPECT["08-modify-tools"], JSON.parse(readFileSync(here("../lessons/08-modify-tools/expect.json"), "utf8")));
  assert.ok(lessonById("08").check(F).ok);
});

test("the checker names no other program", () => {
  assert.ok(!/bimapp|vendor/i.test(readFileSync(here("../public/app/check/checks-p2a-a.js"), "utf8")));
});

done("lesson-p2a-a-checks");
