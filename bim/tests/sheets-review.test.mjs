// node bim/tests/sheets-review.test.mjs: the problems found in P2b's code review, kept fixed:
// P1 a schedule removed takes its placed schedules on sheets with it, so the file stays valid;
// P2 viewports, title blocks and placed schedules are never copied (Copy, the clipboard, paste), so a view stays on one
//    sheet and a sheet has one title block;
// P4 a new project's id counter is P2a's (the default revision is "r0"), so later elements keep their ids;
// P5 an issued revision keeps its number: a reorder, delete or numbering change that would renumber it is refused;
// P6 removing a sheet or a view that would take an issued revision's cloud with it is refused, as the Delete key is;
// P7 the next sheet number follows the highest numbered sheet, not the last made.
import { test, done, assert, M } from "./lib.mjs";
import { lesson14 } from "./lesson14-state.mjs";
const PF = await import("../public/app/project-file.js");
const SC = await import("../public/app/schedule.js");
const X = await import("../public/app/modify.js");
const { SM, RV } = await import("../public/app/sheets/index.js");
const VM = M.VM;
const code = (fn) => { try { fn(); return null; } catch (e) { return e.code; } };
const valid = (p) => PF.validate(JSON.parse(PF.toJSON(p)));

test("P1: removing a placed schedule keeps the file valid", () => {
  const { p, b } = lesson14("en");
  const sv = SM.schedulesOn(p, b)[0], q = SC.removeSchedule(p, sv.geom.schedule);
  assert.equal(SM.schedulesOn(q, b).length, 0); assert.deepEqual(valid(q), []);
  assert.ok(PF.fromJSON(PF.toJSON(q)), "it opens again");
});

test("P2: sheet parts are not copied", () => {
  const { p, a, vp } = lesson14("en"), tb = SM.titleblockOf(p, a).id;
  for (const ids of [[vp], [tb], [vp, tb]]) {
    assert.equal(code(() => M.copy(p, ids, [10, 0])), "SHEET_PART_COPY");
    assert.equal(code(() => X.clip(p, ids, null)), "SHEET_PART_COPY");
  }
  // a clipboard holding a viewport (made some other way) pastes nothing of it
  const cb = { elements: [JSON.parse(JSON.stringify(M.element(p, vp)))], level: M.levels(p)[0].id, levelZ: 0, view: null, drawAs: null, roots: [vp] };
  const [q] = X.pasteAligned(p, null, cb, { mode: "same" });
  assert.equal(q.elements.filter(e => e.category === "viewport").length, p.elements.filter(e => e.category === "viewport").length);
  assert.deepEqual(valid(q), []);
});

test("P4: the id counter of a new project is P2a's", () => {
  const p = M.createProject({ name: "x", guid: "g", date: new Date(0) });
  assert.equal(p.revisions[0].id, "r0"); assert.equal(p.next, 84, "84 on the base branch before P2b");
  assert.deepEqual(PF.validate(JSON.parse(PF.toJSON(p))), []);
});

test("P5: an issued revision keeps its number", () => {
  let { p, r1, r2 } = lesson14("en"), r3;
  [p, r3] = RV.addRevision(p, { description: "three" });
  p = RV.setRevision(p, r1, { issued: false }); p = RV.setRevision(p, r2, { issued: true });   // r2 issued, number 2
  assert.equal(RV.revisionNumber(p, r2), "2");
  assert.equal(code(() => RV.moveRevision(p, r2, -1)), "ISSUED_LOCKED", "moving it up");
  assert.equal(code(() => RV.moveRevision(p, r1, +1)), "ISSUED_LOCKED", "moving the one before it past it");
  assert.equal(code(() => RV.setRevision(p, r1, { numbering: "alpha" })), "ISSUED_LOCKED", "a numbering change before it");
  assert.equal(code(() => RV.moveRevision(p, r3, -1)), "ISSUED_LOCKED", "r3 up past r2");
  const q = RV.setRevision(p, r3, { numbering: "alpha" }); assert.equal(RV.revisionNumber(q, r2), "2", "after it: allowed");
  const u = RV.moveRevision(RV.setRevision(p, r2, { issued: false }), r2, -1); assert.equal(RV.revisionNumber(u, r2), "1", "un-issued: free");
});

test("P6: a sheet or a view taking an issued cloud with it is refused", () => {
  const { p, a, plan } = lesson14("en");   // revision 1 is issued; its cloud is in the plan
  assert.equal(code(() => VM.removeView(p, plan)), "ISSUED_LOCKED");
  let [q, c] = RV.addCloud(RV.setRevision(p, p.revisions[0].id, { issued: false }), { sheet: a, loops: [[[20, 20], [60, 20], [60, 50], [20, 50]]], revision: p.revisions[0].id });
  q = RV.setRevision(q, p.revisions[0].id, { issued: true });
  assert.equal(code(() => SM.removeSheet(q, a)), "ISSUED_LOCKED"); assert.equal(code(() => M.remove(q, [c])), "ISSUED_LOCKED", "the Delete key, the same");
  const open = RV.setRevision(q, p.revisions[0].id, { issued: false });
  assert.ok(SM.removeSheet(open, a).sheets.length === 1 && VM.removeView(open, plan));
});

test("P7: the next number follows the highest numbered sheet", () => {
  let { p, a } = lesson14("en");
  p = SM.setSheet(p, SM.sheets(p).at(-1).id, { number: "Detail" });   // A102 renamed: A101 is the highest left
  assert.equal(SM.nextNumber(p), "A102");
  p = SM.setSheet(p, a, { number: "A109" }); assert.equal(SM.nextNumber(p), "A110");
});
done("sheets-review.test.mjs");
