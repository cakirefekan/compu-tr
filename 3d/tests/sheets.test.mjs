// node 3d/tests/sheets.test.mjs : the set of sheets (sheets.js), the table and picture sheets, what goes into the PDF
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as SC from "../public/app/scene.js";
import * as SH from "../public/app/sheets.js";
import * as PS from "../public/app/plansvg.js";
import { sectionSVG } from "../public/app/elevsvg.js";
import { tableSVG, pictureSVG, pictureSize } from "../public/app/tablesvg.js";
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
// an editor that only keeps the document
const fake = (scene) => { const ed = { scene, setDoc(k, v) { const x = SC.docValue(k, v); if (!x) return false; ed.scene = { ...ed.scene, doc: { ...(ed.scene.doc || {}), [k]: x } }; return true; } }; return { ed, ui: "tr", opts: {} }; };

// 1 the default set: site, plans, roof, sections, elevations, the views kept, numbered in that order
const set = SH.defaultSet(ex);
assert.deepEqual(set.list.map(x => x.no + " " + x.type + " " + x.ref), ["M-01 site ", "M-02 plan stg", "M-03 plan st1", "M-04 roof ", "M-05 section secA", "M-06 section secB", "M-07 elevation S", "M-08 elevation N", "M-09 elevation E", "M-10 elevation W", "M-11 view v15021mh5", "M-12 view v1503hkgd"]);
assert.deepEqual(set.list.map(x => SH.titleOf(ex, x, "tr")).slice(0, 7), ["VAZİYET PLANI", "ZEMİN KAT PLANI", "1. KAT PLANI", "ÇATI PLANI", "A-A KESİTİ", "B-B KESİTİ", "GÜNEY CEPHESİ"]);
assert.equal(SH.titleOf(ex, set.list[6], "en"), "SOUTH ELEVATION");
assert.equal(SH.defaultSet({ objects: [] }).list.filter(x => x.type === "plan").length, 1, "no storeys: one plan of all there is");
assert.equal(new Set(set.list.map(x => x.id)).size, set.list.length);
// two storeys of one name tell each other apart by their level
{ const two = { ...ex, objects: ex.objects.map(o => (o.kind === "storey" ? { ...o, name: "Kat" } : o)) }, t = ["stg", "st1"].map(ref => SH.titleOf(two, { type: "plan", ref }, "tr")); assert.notEqual(t[0], t[1]); assert.ok(t[1].includes("+3,00")); }

// 2 the document: added sheets take their place and renumber; a new storey is offered, a deleted one marked
{
  const ctx = fake({ ...ex, doc: { sheets: set } }), st2 = { ...ex.objects.find(o => o.id === "st1"), id: "st2", name: "2. Kat", elevation: 600 };
  ctx.ed.scene = { ...ctx.ed.scene, objects: [...ctx.ed.scene.objects, st2] };
  assert.deepEqual(SH.withoutPlan(ctx.ed.scene).map(s => s.id), ["st2"]);
  const id = SH.addSheet(ctx, { type: "plan", ref: "st2" }), l = SH.setOf(ctx.ed.scene).list;
  assert.equal(l.findIndex(x => x.id === id), 3, "after the plan of the storey under it"); assert.equal(l[3].no, "M-04"); assert.equal(l.at(-1).no, "M-13"); assert.equal(SH.withoutPlan(ctx.ed.scene).length, 0);
  assert.equal(SH.addSheet(ctx, { type: "plan", ref: "st2" }), id, "the same sheet is not added twice"); assert.equal(SH.addSheet(ctx, { type: "nothing" }), "");
  ctx.ed.scene = { ...ctx.ed.scene, objects: ctx.ed.scene.objects.filter(o => o.id !== "st2") };
  assert.equal(SH.refOf(ctx.ed.scene, l[3]), null, "the storey is gone");
  // P5's lists add theirs at the end
  SH.addSheet(ctx, { type: "table", ref: "doors" }); assert.equal(SH.setOf(ctx.ed.scene).list.at(-1).type, "table");
}
// 3 a section kept: the two the building had by itself stay, it takes the next letter, its own sheet, its mark on the plan
{
  const ctx = fake({ ...ex, doc: { sheets: set } }); assert.equal(SH.saveSection(ctx, { p: [250, 0, 0], n: [1, 0, 0] }), "C");
  const all = PS.sectionsOf(ctx.ed.scene); assert.deepEqual(all.map(s => s.name), ["A", "B", "C"]); assert.ok(Math.abs(all[2].p[0] - 250) < 0.01, "where the reader cut");
  const sh = SH.setOf(ctx.ed.scene).list.find(x => x.ref === all[2].id); assert.equal(sh.no, "M-07"); assert.equal(SH.titleOf(ctx.ed.scene, sh, "tr"), "C-C KESİTİ");
  // the sheet is cut on the line the plan marks: its own coordinates read back
  const plan = PS.planSVG(ctx.ed.scene, { storeyId: "stg" }), ox = +plan.match(/data-ox="([-\d.]+)/)[1], k = +plan.match(/data-k="([-\d.]+)/)[1], xs = [...plan.matchAll(/<line class="section-line"[^>]*x1="([-\d.]+)"[^>]*x2="([-\d.]+)"/g)].filter(m => m[1] === m[2]).map(m => (m[1] - ox) / k);
  assert.ok(xs.some(x => Math.abs(x - 250) < 1), "the mark stands at 2,50 m: " + xs.map(Math.round)); assert.ok(sectionSVG(ctx.ed.scene, { section: all[2] }).includes("C-C KESİTİ"));
  assert.equal(SH.saveSection(ctx, { p: [0, 0, 100], n: [0, 0, 1] }), "", "a level cut is a plan, not a section");
}
// 4 names of files; what goes into the PDF: no two drawings share a pattern, the hatches are lines
assert.equal(SH.fileName("İki Katlı Ev", { no: "M-02", title: "ZEMİN KAT PLANI", scale: 100 }), "iki-katli-ev_M-02_zemin-kat-plani_1-100");
assert.equal(SH.fileName("", { no: "M/1", title: "..//Ş", scale: 0 }), "proje_M-1_s");
{
  // what goes into the PDF: each drawing's ids its own (pdf.js reads the clips by name), the hatches as lines
  const svg = sectionSVG(ex, { section: PS.sectionsOf(ex)[0] }), page = [1, 2, 3].map(i => SH.ownIds(SH.inkHatches(svg), "s" + i)).join("");
  const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, "every id once");
  for (const m of page.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), "points at something: " + m[1]);
  assert.ok(!/fill="url\(#/.test(page) && /<g clip-path="url\(#s1-ink\d+\)" class="ink-hatch"/.test(page) && !page.includes("<?xml"));
}
// 5 a table on paper: every row, figures to the right, too long for one column: two; far too long: another paper is named
{
  const t = { id: "doors", title: "Kapı listesi", cols: [{ key: "no", title: "No" }, { key: "w", title: "Genişlik", unit: "cm", align: "right" }], rows: Array.from({ length: 50 }, (_, i) => ({ cells: { no: "K" + (i + 1), w: 90 + i }, ids: [] })), sum: { no: "Toplam", w: 50 } }; let w = null;
  const s = tableSVG(t, { paper: "A3", sheetNo: "M-11", onWarn: (l) => (w = l) }); for (const x of ["K1<", "K50<", "139<", "Toplam", "Genişlik (cm)", "Kapı listesi", "M-11"]) assert.ok(s.includes(x), x); assert.deepEqual(w, []);
  assert.ok(tableSVG({ ...t, rows: t.rows.map(r => ({ cells: ["<x>", 1] })) }).includes("&lt;x&gt;"), "cells in order, escaped");
  tableSVG({ ...t, rows: Array.from({ length: 900 }, () => t.rows[0]) }, { paper: "A4", onWarn: (l) => (w = l) }); assert.equal(w[0].suggest.paper, "A3");
  assert.ok(pictureSVG("data:image/jpeg;base64,AA", { paper: "A2", sheetTitle: "Güneyden" }).includes("Güneyden")); assert.ok(pictureSize("A3")[0] > 300);
}
// the doors' list as a sheet: each type's small elevation in its row, black
{
  const S = await import("../public/app/schedule.js"), [t] = await S.tables(ex, "tr", { only: ["doors"] }), s = tableSVG(t, { paper: "A3" });
  assert.equal((s.match(/class="table-draw"/g) || []).length, t.rows.length); assert.ok(!s.includes("currentColor")); assert.ok(!tableSVG({ ...t, cols: t.cols.filter(c => c.key !== "draw") }).includes("table-draw"));
  // on the plan an opening's mark stands clear of the rooms' names
  for (const st of ["stg", "st1"]) {
    const plan = PS.planSVG(ex, { storeyId: st, marks: S.marks(ex) }), at = (cls) => [...plan.matchAll(new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)"[^>]*class="${cls}"[^>]*>([^<]*)`, "g"))].map(m => [+m[1], +m[2], m[3]]);
    const marks = at("opening-mark"), names = at("room-name"); assert.ok(marks.length > 9 && names.length === 4, marks.length + " " + names.length);
    for (const [x, y, k] of marks) for (const [u, v, n] of names) assert.ok(Math.abs(y - v) > 2.4 || Math.abs(x - u) > 2 + n.length * 0.6, `${k} on ${n}`);
  }
}
// the example comes with its set: every sheet's reference is there, its sections and views too, and nothing against a rule
{
  const l = SH.setOf(ex).list; assert.equal(l.length, 17); assert.deepEqual(l.map(x => x.type).slice(0, 6), ["site", "plan", "plan", "roof", "section", "section"]);
  for (const x of l) if (x.type !== "table") assert.ok(SH.refOf(ex, x), x.type); assert.deepEqual(PS.sectionsOf(ex).map(x => x.name), ["A", "B"]); assert.equal(ex.doc.views.length, 2);
  assert.deepEqual((ex.guides || []).map(g => g.name).join(""), "123ABC"); assert.equal(ex.doc.project.guid, undefined);
}
// the scale of a new set: as large as the building allows, on a larger paper where it needs one; one scale and paper for all
{
  const of = (w, h) => async (sh, scale) => ["A3", "A2", "A1"].find(p => { const [W, H] = { A3: [390, 207], A2: [564, 330], A1: [811, 504] }[p]; return w * 10 / scale + 100 <= W && h * 10 / scale + 100 <= H; }) || null, l = [{ type: "plan" }, { type: "elevation" }];
  assert.deepEqual(await SH.chooseScale(l, of(1100, 850)), { scale: 50, paper: "A2" }); assert.deepEqual(await SH.chooseScale(l, of(600, 400)), { scale: 50, paper: "A3" });
  assert.deepEqual(await SH.chooseScale(l, of(6000, 2000)), { scale: 100, paper: "A1" }); assert.equal((await SH.chooseScale(l, of(900000, 900000))).scale, 500);
  const t = SH.forTicked([{ type: "site", scale: 200, paper: "A3" }, { type: "plan", scale: 100, paper: "A3" }, { type: "plan", scale: 100, paper: "A3", on: false }], { scale: 50 }); assert.deepEqual(t.map(x => x.scale), [200, 50, 100]); assert.deepEqual(SH.forTicked(t, { paper: "A2" }).map(x => x.paper), ["A2", "A2", "A3"]);
}
console.log("sheets.test.mjs: ok");
