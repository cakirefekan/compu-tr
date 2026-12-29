// node bim/tests/sheets-frame.test.mjs: a viewport's transform and box (p2b-spec.md §2.3, §3.2, §12): toSheet and
// toView are inverse; the box from the annotation crop, the model crop or the extent; resizing through the viewport
// changes the view's crop and keeps the model on the paper; a scale change keeps the box's centre; Show title.
import { test, done, assert, M, evaluate, near } from "./lib.mjs";
import { SM, FR, VM, sheetProject, err, planOf } from "./sheets-lib.mjs";

const placed = () => { let { p, a, b, plan, ids } = sheetProject(), vp; [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [200, 150] }); return { p, a, b, plan, vp, ids }; };
test("toSheet and toView are inverse", () => {
  const { p, vp } = placed();
  for (const q of [[0, 0], [500, -120], [33.3, 777]]) { const x = FR.toSheet(p, vp, q), back = FR.toView(p, vp, x); near(back[0], q[0], 1e-9); near(back[1], q[1], 1e-9); }
  const a = FR.toSheet(p, vp, [0, 0]), b = FR.toSheet(p, vp, [1000, 0]);
  near(b[0] - a[0], 100, 1e-9, "1000 cm at 1:100 is 100 mm");
});
test("the viewport box: extent, model crop, annotation crop", () => {
  let { p, vp, plan } = placed();
  const ev = evaluate(p), ext = SM.localBox(p, ev, plan), b0 = SM.viewportBox(p, ev, vp);
  near(b0[2] - b0[0], (ext[2] - ext[0]) / 10, 1e-9, "no crop: the drawing's extent");
  const v = VM.view(p, plan);
  p = VM.setView(p, plan, { crop: { ...v.crop, on: true, annotation: false, box: [0, 0, 800, 600] } });
  let b = SM.viewportBox(p, evaluate(p), vp); near(b[2] - b[0], 80, 1e-9); near(b[3] - b[1], 60, 1e-9);
  p = VM.setView(p, plan, { crop: { ...VM.view(p, plan).crop, annotation: true, pad: 5 } });
  b = SM.viewportBox(p, evaluate(p), vp); near(b[2] - b[0], 90, 1e-9, "the annotation crop's gap of 5 mm each side");
});
test("setViewportCrop and setViewportCropSize change the view's crop and keep the model on the paper", () => {
  let { p, vp, plan } = placed();
  const at0 = M.element(p, vp).geom.at.slice(), w0 = FR.toSheet(p, vp, [0, 0]);
  p = SM.setViewportCrop(p, evaluate(p), vp, [w0[0] - 5, w0[1] - 5, w0[0] + 45, w0[1] + 35]);
  const v = VM.view(p, plan);
  assert.equal(v.crop.on, true);
  assert.deepEqual(v.crop.box, [-50, -50, 450, 350], "the paper box in the view's cm");
  assert.deepEqual(M.element(p, vp).geom.at, at0, "the model stays on the paper");
  p = SM.setViewportCropSize(p, evaluate(p), vp, { w: 30, h: 20 });
  const b = SM.viewportBox(p, evaluate(p), vp); near(b[2] - b[0], 30, 1e-6); near(b[3] - b[1], 20, 1e-6);
  near((b[0] + b[2]) / 2, w0[0] + 20, 1e-6, "about the centre");
  assert.equal(err(() => SM.setViewportCropSize(p, evaluate(p), vp, { w: 0 })).code, "CROP_SMALL");
});
test("setViewScaleOnSheet keeps the box centre", () => {
  let { p, vp, plan } = placed();
  p = SM.setViewportCrop(p, evaluate(p), vp, [150, 100, 250, 180]);
  const b0 = SM.viewportBox(p, evaluate(p), vp);
  p = SM.setViewScaleOnSheet(p, evaluate(p), vp, 50);
  const b1 = SM.viewportBox(p, evaluate(p), vp);
  assert.equal(VM.view(p, plan).scale, 50);
  near((b1[0] + b1[2]) / 2, (b0[0] + b0[2]) / 2, 1e-6); near((b1[1] + b1[3]) / 2, (b0[1] + b0[3]) / 2, 1e-6);
  near(b1[2] - b1[0], 2 * (b0[2] - b0[0]), 1e-6, "twice as big at 1:50");
});
test("Show title: always, never, multiple", () => {
  let { p, vp, a, ids } = placed();
  const fam = M.familyOf(p, M.element(p, vp));
  assert.equal(SM.titleShown(p, vp), true);
  const noTitle = fam.types.find(x => x.name === "type.viewport.noTitle").id;
  assert.equal(SM.titleShown(M.changeType(p, vp, noTitle), vp), false);
  let multi; [p, multi] = M.duplicateType(p, fam.types[0].id, "Çoksa"); p = M.setTypeParam(p, multi, "showTitle", "multiple"); p = M.changeType(p, vp, multi);
  assert.equal(SM.titleShown(p, vp), false, "one viewport on the sheet");
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: planOf(p, ids.l1) });
  assert.equal(SM.titleShown(p, vp), true, "two viewports");
  p = SM.setTitleOnSheet(p, M.element(p, vp).geom.placed, "ZEMİN KAT");
  assert.equal(SM.titleOf(p, M.element(p, vp).geom.placed), "ZEMİN KAT");
  p = SM.setTitleOnSheet(p, M.element(p, vp).geom.placed, ""); assert.equal(SM.titleOf(p, M.element(p, vp).geom.placed), VM.view(p, M.element(p, vp).geom.placed).name);
});
done("sheets-frame.test.mjs");
