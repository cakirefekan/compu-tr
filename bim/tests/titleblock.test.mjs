// node bim/tests/titleblock.test.mjs: title blocks and their labels (p2b-spec.md §3.3, §4.2, §12): every field box
// inside the border and none overlapping, for every paper; label values of sheet and project fields; a project field
// set on one sheet shows on every sheet; read-only fields; the Scale label "As indicated"; Project name is the
// project's name; the label under a point.
import { test, done, assert, M, evaluate } from "./lib.mjs";
import { SM, TB, INFO, R, VM, sheetProject, err, planOf } from "./sheets-lib.mjs";
const { LOADABLE } = await import("../public/app/library.js");

const TB_set = (p, s, scope, key, text) => INFO.setLabel(p, s, { scope, key }, text);
test("layouts: fields inside the border, none overlapping", () => {
  for (const lib of LOADABLE.filter(f => f.category === "titleblock")) for (const ty of lib.types) {
    const tv = { margin: 10, revisionRows: 6, ...ty.values }, L = TB.layout(tv, lib.libId), b = L.border;
    assert.ok(b[0] >= 0 && b[1] >= 0 && b[2] <= tv.paperW && b[3] <= tv.paperH, ty.name + ": border on the paper");
    const boxes = [...L.fields.map(f => [f.key, f.box]), ...(L.revisionTable ? [["revisions", L.revisionTable.box]] : [])];
    for (const [k, x] of boxes) assert.ok(x[0] >= b[0] - 1e-6 && x[1] >= b[1] - 1e-6 && x[2] <= b[2] + 1e-6 && x[3] <= b[3] + 1e-6 && x[2] > x[0] && x[3] > x[1], `${lib.libId} ${ty.name}: ${k} inside the border`);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [ka, A] = boxes[i], [kb, B] = boxes[j], ov = Math.min(A[2], B[2]) - Math.max(A[0], B[0]) > 1e-6 && Math.min(A[3], B[3]) - Math.max(A[1], B[1]) > 1e-6;
      assert.ok(!ov, `${ty.name}: ${ka} and ${kb} overlap`);
    }
    if (lib.libId === "titleblock.std") { assert.ok(["number", "name", "drawnBy", "projectName", "clientName", "scale"].every(k => L.fields.some(f => f.key === k)), ty.name + ": the fields"); assert.ok(L.revisionTable, "a revision table"); }
    else assert.equal(L.fields.length, 0, "the plain border has no fields");
  }
});
test("labelValue for sheet and project fields; a project field on every sheet", () => {
  let { p, a, b } = sheetProject();
  p = TB_set(p, a, "sheet", "drawnBy", "EÇ");
  p = TB_set(p, a, "project", "clientName", "İşveren A.Ş.");
  const ev = evaluate(p), v = (s, scope, key) => INFO.labelValue(p, ev, s, { scope, key }, "tr");
  assert.equal(v(a, "sheet", "drawnBy"), "EÇ"); assert.equal(v(b, "sheet", "drawnBy"), "", "a sheet field is the sheet's own");
  assert.equal(v(a, "project", "clientName"), "İşveren A.Ş."); assert.equal(v(b, "project", "clientName"), "İşveren A.Ş.", "a project field shows on every sheet");
  assert.equal(v(a, "sheet", "number"), "A101"); assert.equal(v(b, "sheet", "name"), "Kesit");
  // and the drawing shows them
  const texts = (s) => R.sheetDrawing(p, ev, s, { forExport: true }).items.filter(it => it.text).map(it => it.text.lines.join(" "));
  assert.ok(texts(b).includes("İşveren A.Ş.") && texts(a).includes("EÇ") && !texts(b).includes("EÇ"));
  assert.ok(!texts(b).includes("Çizen"), "an empty label's caption is not printed");
});
test("read-only labels; Scale as indicated; Project name", () => {
  let { p, a, plan, ids } = sheetProject();
  for (const key of ["scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate"]) assert.equal(err(() => TB_set(p, a, "sheet", key, "x")).code, "READ_ONLY");
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  const up = planOf(p, ids.l1); p = VM.setView(p, up, { scale: 50 }); [p] = SM.placeView(p, evaluate(p), { sheet: a, view: up });
  assert.equal(INFO.labelValue(p, evaluate(p), a, { scope: "sheet", key: "scale" }, "en"), "As indicated");
  p = TB_set(p, a, "project", "projectName", "Konut");
  assert.equal(p.name, "Konut"); assert.equal(INFO.info(p).projectName, "Konut");
  p = INFO.setInfo(p, { projectNumber: "2026-14" }); assert.equal(p.info.projectNumber, "2026-14");
  assert.equal(err(() => INFO.setInfo(p, { nope: "x" })).code, "UNKNOWN_PARAM");
});
test("the label under a point", () => {
  const { p, a } = sheetProject();
  const L = TB.layout({ ...M.typeValuesOf(p, SM.titleblockOf(p, a).type) }, "titleblock.std"), f = L.fields.find(x => x.key === "drawnBy");
  const hit = TB.labelAt(p, a, [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2]);
  assert.deepEqual([hit.scope, hit.key, hit.readOnly], ["sheet", "drawnBy", false]);
  const sc = L.fields.find(x => x.key === "scale"); assert.equal(TB.labelAt(p, a, [sc.box[0] + 1, sc.box[1] + 1]).readOnly, true);
  assert.equal(TB.labelAt(p, a, [100, 100]), null);
});
done("titleblock.test.mjs");
