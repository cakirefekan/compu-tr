// node bim/tests/clouds.test.mjs: revision cloud geometry and tags (p2b-spec.md §3.5, §12): the arc count is about the
// perimeter over the arc length at the view's scale; flipping turns the arcs; loops are checked; a tag shows the
// number per project in a view and the sheet's number on a sheet when clouds are numbered per sheet.
import { test, done, assert, M, evaluate } from "./lib.mjs";
import { SM, RV, R, VM, sheetProject, err } from "./sheets-lib.mjs";
const C = await import("../public/app/sheets/clouds.js");
const A = await import("../public/app/annot/model.js");
const VR = await import("../public/app/views/render.js");
const sq = (x, y, s = 100) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];

test("cloudPath: arcs along the edges, about the arc length apart", () => {
  const loop = sq(0, 0, 600), d = C.cloudPath(loop, 60);
  assert.equal((d.match(/A/g) || []).length, 40); assert.equal(C.arcCount(loop, 60), 40);
  assert.ok(/ 0 0 1 /.test(d) && !/ 0 0 0 /.test(d), "outwards on a counter-clockwise loop");
  const f = C.cloudPath(loop, 60, true); assert.ok(/ 0 0 0 /.test(f) && !/ 0 0 1 /.test(f), "flipped: inwards");
  // in a view at 1:100, an arc length of 6 mm on paper is 60 cm
  let { p, plan } = sheetProject(), c; [p, c] = RV.addCloud(p, { view: plan, loops: [sq(0, 0, 600)] });
  const it = VR.drawing(p, evaluate(p), plan, {}).items.find(x => x.el === c);
  assert.equal((it.d.match(/A/g) || []).length, 40);
});
test("loops are checked", () => {
  const { p, plan } = sheetProject();
  assert.equal(err(() => RV.addCloud(p, { view: plan, loops: [[[0, 0], [100, 0]]] })).code, "SKETCH_OPEN");
  assert.equal(err(() => RV.addCloud(p, { view: plan, loops: [[[0, 0], [100, 100], [100, 0], [0, 100]]] })).code, "SKETCH_CROSS");
  const [q, c] = RV.addCloud(p, { view: plan, loops: [[[0, 0], [0, 100], [100, 100], [100, 0]]] });
  assert.ok(M.VM && C.cloudPath(M.element(q, c).geom.loops[0], 10).length, "a clockwise sketch is kept counter-clockwise");
});
test("tag text per project in a view, per sheet on a sheet", () => {
  let { p, a, b, plan, ids } = sheetProject(), r2, c1, c2, sc;
  [p, r2] = RV.addRevision(p);
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  [p, c1] = RV.addCloud(p, { view: plan, loops: [sq(0, 0, 200)], revision: r2 });   // (revision 2 only on sheet A101)
  [p] = A.addTag(p, evaluate(p), { view: plan, host: c1, at: [250, 250] });
  const tagText = (d, host) => d.items.find(it => it.text && it.cls && it.cls.includes("revcloud-tag") && (it.host === host || it.src)).text.lines[0];
  assert.equal(tagText(VR.drawing(p, evaluate(p), plan, {}), c1), "2", "in the view: the number per project");
  assert.equal(tagText(R.sheetDrawing(p, evaluate(p), a, {}), c1), "2");
  p = RV.setRevisionSettings(p, { by: "sheet" });
  assert.equal(tagText(R.sheetDrawing(p, evaluate(p), a, {}), c1), "1", "on the sheet, numbered per sheet: 1");
  [p, sc] = RV.addCloud(p, { sheet: b, loops: [sq(30, 30, 40)], revision: r2 });
  [p] = RV.addSheetTag(p, { sheet: b, host: sc, at: [80, 80] });
  const d = R.sheetDrawing(p, evaluate(p), b, {});
  assert.ok(d.items.some(it => it.el === sc && it.d), "a cloud on the sheet itself");
  assert.equal(d.items.find(it => it.text && it.cls && it.cls.includes("revcloud-tag")).text.lines[0], "1");
  void c2; void ids; void VM;
});
done("clouds.test.mjs");
