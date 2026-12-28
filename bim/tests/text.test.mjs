// node bim/tests/text.test.mjs: text notes and model text (p2a-spec.md §5.1, behaviour-map §18): the layout (the
// width table read from the font, wrapping, anchors, width factor, keep readable), text types duplicated, renamed and
// changed with P1's type operations, a note's box made wrapping, turned and moved, leaders, alignment, model text in the
// plan of its level, the file round trip.
import { readFileSync } from "node:fs";
import { test, done, assert, near, M, evaluate, house } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const T = await import("../public/app/annot/text.js");
const { WIDTHS } = await import("../public/app/annot/widths.js");
const R = await import("../public/app/views/render.js");
const F = await import("../public/app/project-file.js");
const { table } = await import("./gen-widths.mjs");
const X = await import("../public/app/views/export.js");
const VM = M.VM;
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && v.level === l && !v.primary).id;
const textType = (p, name) => p.families.find(f => f.libraryId === "sys.text").types.find(x => x.name === name).id;
const items = (p, view, id) => R.drawing(p, evaluate(p), view, {}).items.filter(it => it.el === id);

test("the width table is the font's", () => {
  const live = table();
  assert.deepEqual(WIDTHS, live, "widths.js was written from vendor/liberation (node bim/tests/gen-widths.mjs)");
  near(WIDTHS.regular["A".codePointAt(0) - 32], 0.667, 1e-3); near(WIDTHS.bold["A".codePointAt(0) - 32], 0.7222, 1e-3);
  assert.ok(WIDTHS.regular.length === 0x24f - 0x20 + 1 && WIDTHS.regular["ğ".codePointAt(0) - 32] > 0);
  void readFileSync;
});
test("layout: lines, wrapping at a width, the width factor", () => {
  const one = T.layout("Salon", { size: 2.5 });
  assert.deepEqual(one.lines, ["Salon"]); near(one.w, T.measure("Salon", { size: 2.5 })); near(one.h, 3);
  assert.deepEqual(T.layout("a\nb c", { size: 2.5 }).lines, ["a", "b c"]);
  const wrapped = T.layout("bir iki üç dört beş altı", { size: 2.5, width: 15 });
  assert.ok(wrapped.lines.length > 1 && wrapped.widths.every(w => w <= 15 + 1e-9), JSON.stringify(wrapped));
  assert.equal(wrapped.w, 15);
  near(T.measure("Salon", { size: 2.5, widthFactor: 2 }), 2 * T.measure("Salon", { size: 2.5 }));
  assert.ok(T.measure("Salon", { size: 2.5, bold: true }) > T.measure("Salon", { size: 2.5 }));
});
test("anchors and keep readable", () => {
  assert.equal(T.anchorOf("left"), "start"); assert.equal(T.anchorOf("center"), "middle"); assert.equal(T.anchorOf("right"), "end");
  assert.equal(T.readable(180, true), 0); assert.equal(T.readable(200, true), 20); assert.equal(T.readable(90, true), 90); assert.equal(T.readable(270, true), 90);
  assert.equal(T.readable(180, false), 180);
  const L = T.layout("ab", { size: 10 }), c = T.corners([0, 0], L, { hAlign: "right", vAlign: "bottom" });
  near(Math.max(...c.map(q => q[0])), 0); near(Math.min(...c.map(q => q[1])), 0);
  const m = T.corners([0, 0], L, { hAlign: "center", vAlign: "middle" });
  near(m[0][0] + m[1][0], 0); near(m[0][1] + m[2][1], 0);
});
test("a note placed, its box made wrapping, turned and moved", () => {
  let { p, l0 } = house(), id;
  const v = planOf(p, l0);
  [p, id] = A.addText(p, { view: v, at: [100, 100], text: "Yeni duvar örülecek" });
  const el = M.element(p, id);
  assert.equal(el.category, "text"); assert.equal(el.geom.view, v); assert.equal(el.geom.width, 0);
  let it = items(p, v, id).find(x => x.text);
  assert.deepEqual(it.text.lines, ["Yeni duvar örülecek"]); assert.equal(it.text.size, 2.5);
  p = A.setTextBox(p, id, { width: 20 });
  it = items(p, v, id).find(x => x.text);
  assert.ok(it.text.lines.length >= 2, "a width makes it wrap: " + JSON.stringify(it.text.lines));
  p = A.setTextBox(p, id, { rotation: 30 });
  assert.equal(items(p, v, id).find(x => x.text).text.rot, 30);
  p = M.reshape(p, id, { at: [200, 50] });
  assert.deepEqual(M.element(p, id).geom.at, [200, 50]);
  p = M.move(p, [id], [10, 0]); assert.deepEqual(M.element(p, id).geom.at, [210, 50]);
  p = M.rotate(p, [id], [210, 50], 15); near(M.element(p, id).values.rotation, 45);
  assert.equal(code(() => A.addText(p, { view: VM.views(p).find(x => x.kind === "3d").id, at: [0, 0], text: "x" })), "CANNOT_ANNOTATE");
  assert.equal(code(() => A.setTextBox(p, id, { width: -1 })), "RANGE");
});
test("text types: chosen, duplicated, renamed, font and size changed", () => {
  let { p, l0 } = house(), a, b, dup;
  const v = planOf(p, l0), t25 = textType(p, "type.text.25"), t35 = textType(p, "type.text.35");
  [p, a] = A.addText(p, { view: v, at: [0, 0], text: "A", type: t25 });
  [p, b] = A.addText(p, { view: v, at: [0, 100], text: "B", type: t35 });
  assert.equal(items(p, v, b).find(x => x.text).text.size, 3.5);
  p = M.changeType(p, a, t35); assert.equal(items(p, v, a).find(x => x.text).text.size, 3.5);
  [p, dup] = M.duplicateType(p, t35, "Başlık 7");
  p = M.renameType(p, dup, "Başlık 7 mm");
  p = M.setTypeParam(p, dup, "size", 7); p = M.setTypeParam(p, dup, "font", "serif"); p = M.setTypeParam(p, dup, "bold", true);
  p = M.changeType(p, b, dup);
  const it = items(p, v, b).find(x => x.text);
  assert.equal(it.text.size, 7); assert.equal(it.text.font, "serif"); assert.equal(it.text.bold, true);
  assert.equal(items(p, v, a).find(x => x.text).text.size, 3.5, "the other type unchanged");
  assert.equal(code(() => M.setTypeParam(p, dup, "widthFactor", 20)), "RANGE");
  assert.equal(code(() => M.setTypeParam(p, dup, "font", "comic")), "KIND");
});
test("leaders: one and two segments, removed", () => {
  let { p, l0 } = house(), id;
  const v = planOf(p, l0);
  [p, id] = A.addText(p, { view: v, at: [100, 100], text: "Not" });
  p = A.addLeader(p, id, { kind: "one", side: "left", attach: "middle", pts: [[0, 0]] });
  p = A.addLeader(p, id, { kind: "two", side: "right", attach: "top", pts: [[300, 150], [350, 50]] });
  const lead = items(p, v, id).filter(x => x.cls === "leader");
  assert.equal(lead.length, 2);
  assert.ok(lead[0].d.endsWith("L0,0"), lead[0].d);
  assert.equal(items(p, v, id).filter(x => x.cls === "arrow").length, 2);
  p = A.removeLeader(p, id, 0); assert.equal(M.element(p, id).geom.leaders.length, 1);
  assert.equal(code(() => A.addLeader(p, id, { kind: "two", pts: [[0, 0]] })), "LEADER_POINTS");
  assert.equal(code(() => A.removeLeader(p, id, 5)), "NO_LEADER");
  // a moved note takes its leaders' points with it
  p = M.move(p, [id], [0, 10]); assert.deepEqual(M.element(p, id).geom.leaders[0].pts[1], [350, 60]);
});
test("horizontal and vertical alignment", () => {
  let { p, l0 } = house(), id;
  const v = planOf(p, l0);
  [p, id] = A.addText(p, { view: v, at: [100, 100], text: "Hizalı not" });
  for (const [h, anchor] of [["left", "start"], ["center", "middle"], ["right", "end"]]) {
    const q = M.setParam(p, id, "hAlign", h), it = items(q, v, id).find(x => x.text);
    assert.equal(it.text.anchor, anchor);
    // (the box carries a margin of 0.8 mm on paper: 8 cm at 1:100)
    if (h === "right") near(it.box[2], 108, 1e-6);
    if (h === "left") near(it.box[0], 92, 1e-6);
  }
  for (const va of ["top", "middle", "bottom"]) { const q = M.setParam(p, id, "vAlign", va), it = items(q, v, id).find(x => x.text); assert.equal(it.text.valign, va); if (va === "top") near(it.box[3], 108, 1e-6); if (va === "bottom") near(it.box[1], 92, 1e-6); }
  assert.equal(code(() => M.setParam(p, id, "hAlign", "justify")), "KIND");
});
test("a background, a border and an underline", () => {
  let { p, l0 } = house(), id;
  const v = planOf(p, l0), ty = textType(p, "type.text.25");
  [p, id] = A.addText(p, { view: v, at: [0, 0], text: "Kutulu" });
  p = M.setTypeParam(p, ty, "background", "opaque"); p = M.setTypeParam(p, ty, "border", true); p = M.setTypeParam(p, ty, "underline", true);
  const its = items(p, v, id);
  assert.ok(its.some(x => x.cls === "text-box" && x.fill === "white" && x.stroke));
  assert.ok(its.some(x => x.cls === "underline"));
});
test("model text: on a level, drawn in its plans at model size, kept in the file", () => {
  let { p, l0, l1 } = house(), id;
  [p, id] = A.addModelText(p, { level: l0, at: [100, 200], text: "GİRİŞ" });
  const el = M.element(p, id); assert.equal(el.category, "modeltext"); assert.ok(!el.geom.view);
  const it = R.drawing(p, evaluate(p), planOf(p, l0), {}).items.find(x => x.el === id);
  assert.ok(it && it.text); near(it.text.size * 100 / 10, 30, 1e-9, "30 cm at 1:100");
  assert.ok(!R.drawing(p, evaluate(p), planOf(p, l1), {}).items.some(x => x.el === id), "not in another level's plan");
  assert.equal(code(() => A.addModelText(p, { level: "e999", at: [0, 0], text: "x" })), "NO_LEVEL");
  const back = F.fromJSON(F.toJSON(p));
  assert.deepEqual(back.elements.find(e => e.id === id), el);
});
test("annotations in the file: a round trip, and an older project gets the families on first use", () => {
  let { p, l0 } = house(), id;
  [p, id] = A.addText(p, { view: planOf(p, l0), at: [0, 0], text: "x" });
  const back = F.fromJSON(F.toJSON(p)); assert.deepEqual(back.elements.find(e => e.id === id), M.element(p, id));
  // a project without the text family (made before it): placing installs it
  const old = { ...p, families: p.families.filter(f => f.libraryId !== "sys.text"), elements: p.elements.filter(e => e.category !== "text") };
  const [q, id2] = A.addText(old, { view: planOf(p, l0), at: [0, 0], text: "y" });
  assert.ok(q.families.some(f => f.libraryId === "sys.text") && M.element(q, id2));
});
// the PDF of a view carries its notes as text (the mirror tasks' self-check reads them), with the width factor and
// italic as transforms
const pdfCase = await (async () => {
  let { p, l0 } = house(), id; const v = planOf(p, l0), ty = textType(p, "type.text.35");
  [p, id] = A.addText(p, { view: v, at: [100, 100], text: "Sıva yenilenecek", type: ty });
  p = M.setTypeParam(p, ty, "widthFactor", 0.8); p = M.setTypeParam(p, ty, "italic", true);
  const ev = evaluate(p);
  return { sheet: X.viewSheets(p, ev, [v])[0], bytes: await X.viewsPdf(p, ev, [v], { date: new Date(0) }) };
})();
test("a view's PDF carries its notes as text", () => {
  assert.match(pdfCase.sheet.svg, /<text[^>]*transform="[^"]*scale\(0\.8 1\)[^"]*skewX\(-12\)[^"]*"[^>]*>Sıva yenilenecek<\/text>/);
  assert.ok(pdfCase.bytes.length > 1000 && String.fromCharCode(...pdfCase.bytes.slice(0, 5)) === "%PDF-");
});
done("text.test.mjs");
