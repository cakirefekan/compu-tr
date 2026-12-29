// node bim/tests/revisions.test.mjs: revisions and clouds in the kernel (p2b-spec.md §3.5, §12; behaviour-map §31):
// numbering ranks, moving renumbers, numbering per sheet, the locks of issued revisions, removing a revision with its
// clouds and tags, a sheet's revisions (clouds in its viewports inside the box, on the sheet, ticked), the current
// revision, Show, the default revision of a new cloud, no clouds in 3D views.
import { test, done, assert, M, evaluate } from "./lib.mjs";
import { SM, RV, R, VM, sheetProject, err } from "./sheets-lib.mjs";
const A = await import("../public/app/annot/model.js");
const VIEWS = await import("../public/app/views/render.js");
const sq = (x, y, s = 100) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];

test("numbering: numeric, alphanumeric, none; moving renumbers", () => {
  let { p } = sheetProject(), r2, r3, r4;
  const r1 = p.revisions[0].id;
  [p, r2] = RV.addRevision(p, { numbering: "alpha" }); [p, r3] = RV.addRevision(p); [p, r4] = RV.addRevision(p, { numbering: "none" });
  assert.deepEqual([r1, r2, r3, r4].map(id => RV.revisionNumber(p, id)), ["1", "A", "2", ""]);
  assert.deepEqual([r1, r2, r3, r4].map(id => RV.sequenceOf(p, id)), [1, 2, 3, 4]);
  p = RV.moveRevision(p, r3, -1); p = RV.moveRevision(p, r3, -1);
  assert.deepEqual([r3, r1].map(id => RV.revisionNumber(p, id)), ["1", "2"], "the numbers follow the order");
  let q = p; for (let i = 0; i < 26; i++) [q] = RV.addRevision(q, { numbering: "alpha" });
  assert.equal(RV.revisionNumber(q, q.revisions.at(-1).id), "AA");
});
test("issued revisions are locked; removing; at least one", () => {
  let { p } = sheetProject(), r2;
  const r1 = p.revisions[0].id;
  p = RV.setRevision(p, r1, { description: "Ruhsat", date: "2026-12-29", issuedTo: "Belediye", issuedBy: "EÇ" });
  p = RV.setRevision(p, r1, { issued: true });
  assert.equal(err(() => RV.setRevision(p, r1, { description: "x" })).code, "ISSUED_LOCKED");
  assert.equal(err(() => RV.removeRevision(p, r1)).code, "REVISION_ISSUED");
  assert.equal(err(() => RV.addCloud(p, { sheet: SM.sheets(p)[0].id, loops: [sq(20, 20, 30)] })).code, "ALL_ISSUED");
  [p, r2] = RV.addRevision(p);
  assert.equal(err(() => RV.addCloud(p, { sheet: SM.sheets(p)[0].id, loops: [sq(20, 20, 30)], revision: r1 })).code, "REVISION_ISSUED");
  const q = RV.setRevision(p, r1, { issued: false }); assert.equal(RV.setRevision(q, r1, { description: "y" }).revisions[0].description, "y", "un-issued, it can change");
  assert.equal(err(() => RV.removeRevision(RV.removeRevision(q, r2), r1)).code, "LAST_REVISION");
});
test("a cloud's edits are locked once its revision is issued; removing a revision removes its clouds and tags", () => {
  let { p, plan } = sheetProject(), c, tag;
  const r1 = p.revisions[0].id;
  [p, c] = RV.addCloud(p, { view: plan, loops: [sq(0, 0, 300)] });
  assert.equal(M.element(p, c).values.revision, r1, "the default revision");
  [p, tag] = A.addTag(p, evaluate(p), { view: plan, host: c, at: [350, 350] });
  assert.equal(M.familyOf(p, M.element(p, tag)).libraryId, "tag.revcloud");
  const issued = RV.setRevision(p, r1, { issued: true });
  assert.equal(err(() => M.move(issued, [c], [10, 0])).code, "ISSUED_LOCKED");
  assert.equal(err(() => M.remove(issued, [c])).code, "ISSUED_LOCKED");
  assert.equal(err(() => M.reshape(issued, c, { loop: sq(0, 0, 200) })).code, "ISSUED_LOCKED");
  let r2; [p, r2] = RV.addRevision(p);
  assert.equal(err(() => RV.setCloudRevision(issued, c, r2)).code, "ISSUED_LOCKED");
  p = RV.setCloudRevision(p, c, r2); p = RV.removeRevision(p, r2);
  assert.ok(!M.element(p, c) && !M.element(p, tag), "the cloud and its tag went with the revision");
});
test("a sheet's revisions: clouds inside its viewports, on the sheet, ticked; numbering per sheet; current revision", () => {
  let { p, a, b, plan } = sheetProject(), r2, r3;
  const r1 = p.revisions[0].id;
  [p, r2] = RV.addRevision(p, { description: "İki" }); [p, r3] = RV.addRevision(p, { description: "Üç" });
  p = VM.setView(p, plan, { crop: { ...VM.view(p, plan).crop, on: true, annotation: false, box: [0, 0, 800, 600] } });
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  [p] = RV.addCloud(p, { view: plan, loops: [sq(100, 100)], revision: r2 });
  [p] = RV.addCloud(p, { view: plan, loops: [sq(2000, 2000)], revision: r1 });   // (outside the crop: not on the sheet)
  [p] = RV.addCloud(p, { sheet: b, loops: [sq(20, 20, 30)], revision: r3 });
  p = SM.setSheet(p, b, { revisions: [r1] });
  const ev = evaluate(p);
  assert.deepEqual(RV.sheetRevisions(p, ev, a).map(r => [r.id, r.number, r.auto]), [[r2, "2", true]]);
  assert.deepEqual(RV.sheetRevisions(p, ev, b).map(r => [r.id, r.auto]), [[r1, false], [r3, true]]);
  assert.equal(RV.currentRevision(p, ev, b).id, r3);
  p = RV.setRevisionSettings(p, { by: "sheet" });
  assert.deepEqual(RV.sheetRevisions(p, evaluate(p), b).map(r => r.number), ["1", "2"], "per sheet: 1..n on each sheet");
  assert.deepEqual(RV.sheetRevisions(p, evaluate(p), a).map(r => r.number), ["1"]);
  assert.equal(err(() => RV.setRevisionSettings(p, { arcLength: 0 })).code, "RANGE");
});
test("Show: cloud and tag, tag, none; clouds not in 3D", () => {
  let { p, plan } = sheetProject(), c, tag;
  const r1 = p.revisions[0].id;
  [p, c] = RV.addCloud(p, { view: plan, loops: [sq(0, 0, 300)] }); [p, tag] = A.addTag(p, evaluate(p), { view: plan, host: c, at: [350, 350] });
  const drawn = (q) => { const its = (R_view(q)).items; return [its.some(it => it.el === c && !it.screenOnly), its.some(it => it.el === tag)]; };
  assert.deepEqual(drawn(p), [true, true]);
  assert.deepEqual(drawn(RV.setRevision(p, r1, { show: "tag" })), [false, true]);
  assert.deepEqual(drawn(RV.setRevision(p, r1, { show: "none" })), [false, false]);
  const v3 = VM.views(p).find(v => v.kind === "3d").id;
  assert.equal(err(() => RV.addCloud(p, { view: v3, loops: [sq(0, 0)] })).code, "NO_3D");
  function R_view(q) { return VIEWS.drawing(q, evaluate(q), plan, {}); }
  void R;
});
done("revisions.test.mjs");
