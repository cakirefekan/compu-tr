// node bim/tests/sheets-model.test.mjs: sheets and viewports in the kernel (p2b-spec.md §3.1, §3.2, §12): numbers,
// the one-sheet-per-view rule, kinds, schedules on several sheets, detail numbers, what goes with what, title blocks.
import { test, done, assert, M, evaluate } from "./lib.mjs";
import { SM, RV, VM, SC, sheetProject, err, planOf } from "./sheets-lib.mjs";
import { lesson14 } from "./lesson14-state.mjs";
const IFC = await import("../public/app/ifc.js");

test("addSheet defaults and numbers", () => {
  let { p, a, b, tb } = sheetProject();
  assert.equal(SM.sheet(p, a).number, "A101"); assert.equal(SM.sheet(p, b).number, "A102");
  assert.equal(SM.sheet(p, a).inList, true);
  assert.deepEqual(SM.paperOf(p, a), [420, 297]);
  assert.ok(SM.titleblockOf(p, a), "a title block placed");
  let c; [p, c] = SM.addSheet(p, { number: "A109", titleblockType: null, name: "x" });
  assert.equal(SM.nextNumber(p), "A110");
  assert.deepEqual(SM.paperOf(p, c), [420, 297], "no title block: A3 landscape");
  assert.equal(err(() => SM.addSheet(p, { number: "A101" })).code, "SHEET_NUMBER_TAKEN");
  assert.equal(err(() => SM.addSheet(p, { number: "  " })).code, "SHEET_NUMBER_EMPTY");
  [p] = SM.addSheet(p, { number: "A10", name: "y" });
  assert.deepEqual(SM.sheets(p).map(s => s.number), ["A10", "A101", "A102", "A109"], "natural order");
  assert.equal(err(() => SM.setSheet(p, a, { number: "A102" })).code, "SHEET_NUMBER_TAKEN");
  p = SM.setSheet(p, a, { drawnBy: "EÇ", name: "Plan" });
  assert.equal(SM.sheet(p, a).values.drawnBy, "EÇ"); assert.equal(SM.sheet(p, a).name, "Plan");
  void tb;
});
test("placeView: one sheet per view, kinds, dependents", () => {
  let { p, a, b, plan, ids } = sheetProject(), vp;
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [200, 150] });
  assert.equal(SM.sheetOf(p, plan), a);
  const e = err(() => SM.placeView(p, evaluate(p), { sheet: b, view: plan }));
  assert.equal(e.code, "VIEW_ON_SHEET"); assert.equal(e.args.sheet, "A101");
  const v3 = VM.views(p).find(v => v.kind === "3d").id;
  assert.equal(err(() => SM.placeView(p, evaluate(p), { sheet: b, view: v3 })).code, "VIEW_KIND");
  let dep; [p, dep] = VM.duplicateView(p, planOf(p, ids.l1), "dependent");
  let vp2; [p, vp2] = SM.placeView(p, evaluate(p), { sheet: b, view: dep });
  assert.equal(M.element(p, vp2).geom.placed, dep, "a dependent view placed");
  // the viewport box's centre is where it was placed
  const box = SM.viewportBox(p, evaluate(p), vp);
  assert.ok(Math.abs((box[0] + box[2]) / 2 - 200) < 1e-6 && Math.abs((box[1] + box[3]) / 2 - 150) < 1e-6);
});
test("detail numbers and schedules on sheets", () => {
  let { p, a, b, plan, ids } = sheetProject(), v1, v2, s;
  [p, v1] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  [p, v2] = SM.placeView(p, evaluate(p), { sheet: a, view: planOf(p, ids.l1) });
  assert.deepEqual([M.element(p, v1).values.detailNumber, M.element(p, v2).values.detailNumber], ["1", "2"]);
  assert.equal(err(() => SM.setDetailNumber(p, v2, "1")).code, "DETAIL_TAKEN");
  p = SM.setDetailNumber(p, v2, "5"); assert.equal(M.element(p, v2).values.detailNumber, "5");
  [p, s] = SC.addSchedule(p, { category: "door" });
  [p] = SM.placeSchedule(p, { sheet: a, schedule: s });
  [p] = SM.placeSchedule(p, { sheet: b, schedule: s });
  assert.equal(SM.schedulesOn(p, a).length + SM.schedulesOn(p, b).length, 2, "a schedule on two sheets");
  assert.equal(err(() => SM.placeSchedule(p, { sheet: a, schedule: s })).code, "SCHEDULE_TWICE");
});
test("cascades: viewport, view, sheet", () => {
  let { p, a, plan, ids } = sheetProject(), vp, rc;
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  let q = M.remove(p, [vp]);
  assert.ok(VM.view(q, plan) && !SM.sheetOf(q, plan), "deleting the viewport takes the view off the sheet");
  q = VM.removeView(p, plan);
  assert.equal(SM.viewportsOf(q, a).length, 0, "deleting the view deletes its viewport");
  [p, rc] = RV.addCloud(p, { sheet: a, loops: [[[20, 20], [60, 20], [60, 50]]] });
  q = SM.removeSheet(p, a);
  assert.ok(!SM.sheet(q, a) && !M.element(q, vp) && !M.element(q, rc) && !q.elements.some(e => e.category === "titleblock" && e.geom.sheet === a));
  assert.ok(VM.view(q, plan), "the view stays");
  void ids;
});
test("title block change keeps the viewports; pinned viewport refuses a move", () => {
  let { p, a, plan } = sheetProject(), vp, a1;
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan, at: [200, 150] });
  [p, a1] = SM.titleblockType(p, "type.tb.A1");
  p = SM.setTitleblock(p, a, a1);
  assert.deepEqual(SM.paperOf(p, a), [841, 594]); assert.ok(M.element(p, vp), "the viewport stays");
  assert.equal(err(() => SM.placeTitleblock(p, a, a1)).code, "TITLEBLOCK_TAKEN");
  let plain; [p, plain] = SM.titleblockType(p, "type.tb.A3", "titleblock.plain");
  p = SM.setTitleblock(p, a, plain); assert.equal(M.familyOf(p, SM.titleblockOf(p, a)).libraryId, "titleblock.plain");
  p = SM.setTitleblock(p, a, null); assert.equal(SM.titleblockOf(p, a), null); assert.ok(M.element(p, vp));
  const X_ = { ...p, elements: p.elements.map(e => (e.id === vp ? { ...e, pinned: true } : e)) };
  assert.equal(err(() => SM.moveViewport(X_, vp, [10, 0])).code, "PINNED");
  const moved = SM.moveViewport(p, vp, [10, 5]);
  assert.deepEqual(M.element(moved, vp).geom.at, [M.element(p, vp).geom.at[0] + 10, M.element(p, vp).geom.at[1] + 5]);
});
test("sheet scale: one, as indicated, override", () => {
  let { p, a, plan, ids } = sheetProject();
  assert.equal(SM.sheetScale(p, evaluate(p), a, "en"), "");
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  assert.equal(SM.sheetScale(p, evaluate(p), a, "en"), "1 : 100");
  const up = planOf(p, ids.l1); p = VM.setView(p, up, { scale: 50 });
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: up });
  assert.equal(SM.sheetScale(p, evaluate(p), a, "en"), "As indicated"); assert.equal(SM.sheetScale(p, evaluate(p), a, "tr"), "Gösterildiği gibi");
  p = SM.setSheet(p, a, { scaleOverride: "1 : 100 / 1 : 50" }); assert.equal(SM.sheetScale(p, evaluate(p), a), "1 : 100 / 1 : 50");
});
test("sheet sets", () => {
  let { p, a, b } = sheetProject(), id;
  [p, id] = SM.saveSheetSet(p, { name: "Hepsi", sheets: [a, b] });
  assert.deepEqual(p.sheetSets[0].sheets, [a, b]);
  [p] = SM.saveSheetSet(p, { name: "Hepsi", sheets: [a] }); assert.equal(p.sheetSets.length, 1, "saved again under its name");
  p = SM.removeSheet(p, a); assert.deepEqual(p.sheetSets[0].sheets, []);
  p = SM.removeSheetSet(p, id); assert.equal(p.sheetSets.length, 0);
});
test("the IFC is the same with or without sheets, viewports, title blocks and clouds (ifc-map §9)", () => {
  const s = lesson14("en");
  const bare = { ...s.p, sheets: [], elements: s.p.elements.filter(e => !["titleblock", "viewport", "schedview", "revcloud"].includes(e.category) && !(e.category === "tag" && M.element(s.p, e.geom.host)?.category === "revcloud")) };
  assert.equal(IFC.ifc(s.p, s.ev, { lang: "en", date: new Date(0) }), IFC.ifc(bare, evaluate(bare), { lang: "en", date: new Date(0) }));
});
done("sheets-model.test.mjs");
