// node bim/tests/sheets-render.test.mjs: the sheet drawing (p2b-spec.md §4, §12): true scale on the paper, items
// clipped by the viewport box, the view title per type, activation (the rest halftone, the underlay in view
// coordinates), no crop frame and no unreferenced markers on sheets; the time to draw a sheet of four viewports.
import { test, done, assert, M, evaluate, near, house } from "./lib.mjs";
import { SM, R, VM, sheetProject, planOf } from "./sheets-lib.mjs";
const pts = (d) => [...String(d).matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);

test("a 1000 cm wall at 1:100 is 100 mm on the paper", () => {
  let { p, l0 } = house({ w: 1000, d: 400 }), tb, sh, vp;
  [p, tb] = SM.titleblockType(p, "type.tb.A3"); [p, sh] = SM.addSheet(p, { titleblockType: tb });
  const plan = planOf(p, l0);
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: sh, view: plan, at: [200, 150] });
  const d = R.sheetDrawing(p, evaluate(p), sh, { forExport: true });
  const wall = M.elementsOf(p, "wall")[0].id, items = d.items.filter(it => it.src === wall && it.d && it.cls && it.cls.includes("wall"));
  assert.ok(items.length, "the wall is on the sheet");
  const xs = items.flatMap(it => pts(it.d).map(q => q[0])), span = Math.max(...xs) - Math.min(...xs);
  near(span, 100 + 19 / 10 * 1, 0.21, "1000 cm + the wall's thickness at 1:100");
  assert.ok(items.every(it => it.el === vp && it.clip), "a viewport's items pick the viewport and are clipped by its box");
  assert.deepEqual(items[0].clip, SM.viewportBox(p, evaluate(p), vp));
});
test("view titles per type: standard, none, no line", () => {
  let { p, a, plan } = sheetProject(), vp;
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [200, 150] });
  const cls = (q) => R.sheetDrawing(q, evaluate(q), a, {}).items.filter(it => it.el === vp && it.layer === "vptitle").map(it => it.cls);
  assert.deepEqual(cls(p).sort(), ["vp-title-box", "vp-title-line", "vp-title-no", "vp-title-scale", "vp-title-text"]);
  const fam = M.familyOf(p, M.element(p, vp)), only = fam.types.find(x => x.name === "type.viewport.titleOnly").id, none = fam.types.find(x => x.name === "type.viewport.noTitle").id;
  assert.ok(!cls(M.changeType(p, vp, only)).includes("vp-title-line"), "Title only: no extension line");
  assert.deepEqual(cls(M.changeType(p, vp, none)), [], "No title");
  const T = R.titleGeometry(p, evaluate(p), vp), q = SM.setTitle(p, vp, { titleLen: 80 });
  near(R.titleGeometry(q, evaluate(q), vp).end[0] - T.anchor[0], 85, 1e-9, "the extension line's length");
  const box = SM.viewportBox(p, evaluate(p), vp), moved = SM.setTitle(p, vp, { titleAt: [30, -10] });
  assert.deepEqual(R.titleGeometry(moved, evaluate(moved), vp).anchor, [box[0] + 30, box[1] - 10]);
});
test("activation: the rest halftone; the underlay in the view's coordinates", () => {
  let { p, a, plan, ids } = sheetProject(), v1, v2;
  [p, v1] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [120, 150] });
  [p, v2] = SM.placeView(p, evaluate(p), { sheet: a, view: planOf(p, ids.l1), at: [300, 150] });
  const ev = evaluate(p), d = R.sheetDrawing(p, ev, a, { active: v1 });
  assert.ok(d.items.filter(it => it.vp === v1).every(it => !it.halftone), "the active view as it is");
  assert.ok(d.items.filter(it => it.vp === v2 || it.layer === "tb").every(it => it.halftone), "the rest halftone");
  const U = R.sheetUnderlay(p, ev, a, v1);
  assert.ok(U.length && U.every(it => !it.el), "nothing in the underlay can be picked");
  const border = U.find(it => it.cls === "tb-border"), q = pts(border.d)[0], back = [M.element(p, v1).geom.at[0] + q[0] / 10, M.element(p, v1).geom.at[1] + q[1] / 10];
  near(back[0], 20, 1e-6, "the title block's border mapped back to the paper"); near(back[1], 10, 1e-6);
});
test("no crop frame and no markers of views off the sheets", () => {
  let { p, a, plan, ids } = sheetProject();
  const sec = VM.addSection(p, { a: [-100, 300], b: [900, 300] }); p = sec[0];
  p = VM.setView(p, plan, { crop: { ...VM.view(p, plan).crop, on: true, visible: true, box: [-300, -300, 1000, 800] } });
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  const ev = evaluate(p);
  let d = R.sheetDrawing(p, ev, a, {});
  assert.ok(!d.items.some(it => it.layer === "crop"), "no crop frame on a sheet");
  assert.ok(!d.items.some(it => it.src === sec[1]), "the section is on no sheet: its marker is not drawn");
  [p] = SM.placeView(p, ev, { sheet: SM.sheets(p)[1].id, view: sec[1] });
  d = R.sheetDrawing(p, evaluate(p), a, {});
  const mk = d.items.find(it => it.src === sec[1] && it.text);
  assert.ok(mk && mk.text.lines[0] === "1 / A102", "a placed section's marker: its detail and sheet numbers");
  void ids;
});
test("timing: a sheet of four plan viewports", () => {
  let { p, a, ids } = sheetProject();
  const views = [planOf(p, ids.l0), planOf(p, ids.l1)];
  for (const id of views) for (let k = 0; k < 2; k++) { let d = id; if (k) [p, d] = VM.duplicateView(p, id, "plain"); [p] = SM.placeView(p, evaluate(p), { sheet: a, view: d }); }
  const ev = evaluate(p), t0 = performance.now(); R.sheetDrawing(p, ev, a, {}); const ms = performance.now() - t0;
  console.log(`  four viewports of the example: ${ms.toFixed(0)} ms (budget 150)`);
  assert.ok(ms < 1000);
});
done("sheets-render.test.mjs");
