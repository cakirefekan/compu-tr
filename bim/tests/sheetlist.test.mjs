// node bim/tests/sheetlist.test.mjs: the sheet list (p2b-spec.md §2.6, §12): its fields, sheets left out of it, sorted
// by number, a cell edited edits the sheet, and its exported text reads back through lesson 14's reader.
import { test, done, assert, M, evaluate } from "./lib.mjs";
import { SM, RV, SC, sheetProject, err } from "./sheets-lib.mjs";
const CK = await import("../public/app/check/checks-p2b.js");

test("the sheet source: fields, sorted by number, Appears in sheet list", () => {
  let { p, a, b } = sheetProject(), s, c;
  [p, c] = SM.addSheet(p, { number: "A100", name: "Kapak" });
  [p, s] = SC.addSchedule(p, { category: "sheet", lang: "tr" });
  assert.equal(SC.schedule(p, s).name, "Pafta listesi");
  const keys = SC.fieldsOf(p, "sheet", "en").map(f => f.key);
  for (const k of ["number", "name", "drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate", "count"]) assert.ok(keys.includes(k), k);
  let R = SC.rows(p, evaluate(p), s, { lang: "en" });
  assert.deepEqual(R.head, ["Sheet number", "Sheet name"]);
  assert.deepEqual(R.rows.map(r => r.cells[0].text), ["A100", "A101", "A102"]);
  p = SM.setSheet(p, c, { inList: false });
  R = SC.rows(p, evaluate(p), s, { lang: "en" }); assert.deepEqual(R.rows.map(r => r.cells[0].text), ["A101", "A102"], "a sheet left out");
  void a; void b;
});
test("setCell on number, name and drawn by; read-only fields", () => {
  let { p, a } = sheetProject(), s;
  [p, s] = SC.addSchedule(p, { category: "sheet", fields: ["number", "name", "drawnBy", "currentRevision"] });
  p = SC.setCell(p, evaluate(p), s, [a], "drawnBy", "EÇ"); assert.equal(SM.sheet(p, a).values.drawnBy, "EÇ");
  p = SC.setCell(p, evaluate(p), s, [a], "name", "Plan"); assert.equal(SM.sheet(p, a).name, "Plan");
  p = SC.setCell(p, evaluate(p), s, [a], "number", "A201"); assert.equal(SM.sheet(p, a).number, "A201");
  assert.equal(err(() => SC.setCell(p, evaluate(p), s, [a], "currentRevision", "3")).code, "READ_ONLY");
  const R = SC.rows(p, evaluate(p), s, {}); assert.equal(R.rows.find(r => r.ids[0] === a).cells[1].editable, true); assert.equal(R.rows[0].cells[3].editable, false);
});
test("toText round trip through readSheetList", () => {
  let { p, a, b } = sheetProject(), s;
  p = SM.setSheet(p, a, { drawnBy: "L14-A" }); p = SM.setSheet(p, b, { drawnBy: "L14-B" });
  [p] = RV.addCloud(p, { sheet: a, loops: [[[20, 20], [60, 20], [60, 60]]] });
  [p, s] = SC.addSchedule(p, { category: "sheet", fields: ["number", "name", "drawnBy", "currentRevision"], lang: "en" });
  const text = SC.toText(SC.rows(p, evaluate(p), s, { lang: "en" }));
  const L = CK.readSheetList(text);
  assert.deepEqual(L.head, ["Sheet number", "Sheet name", "Drawn by", "Current revision"]);
  assert.deepEqual(L.rows, [["A101", "Zemin kat planı", "L14-A", "1"], ["A102", "Kesit", "L14-B", ""]]);
});
done("sheetlist.test.mjs");
