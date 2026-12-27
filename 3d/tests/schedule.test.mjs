// node 3d/tests/schedule.test.mjs: marks and the room, door and window lists (schedule.js)
import * as SC from "../public/app/scene.js";
import * as S from "../public/app/schedule.js";
import * as L from "../public/app/library.js";
import { roomTable } from "../public/app/areas.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
// (without the marks the example keeps for its own sheets: what is tried here is how they are given)
const read = () => { const s = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8"))); if (s.doc) delete s.doc.lists; return s; };
const table = async (s, id, lang = "tr") => (await S.tables(s, lang, { only: [id] }))[0];
// what the marks need of the editor
const editor = (scene) => ({ scene, writes: 0, setDoc(k, v) { scene.doc = { ...(scene.doc || {}), [k]: SC.docValue(k, v) }; this.writes++; return true; }, setData(ids, patch) { for (const o of scene.objects) if (ids.includes(o.id)) { const d = Object.fromEntries(Object.entries({ ...(o.data || {}), ...patch }).filter(([, v]) => v != null)); if (Object.keys(d).length) o.data = d; else delete o.data; } } });
const num = (x) => Number(String(x).replace(",", "."));

// ---------- the example's doors and windows ----------
{
  const s = read(), d = await table(s, "doors"), w = await table(s, "windows");
  for (const [t, all] of [[d, 7], [w, 14]]) {
    assert.equal(t.rows.reduce((a, r) => a + r.ids.length, 0), all); assert.equal(new Set(t.rows.flatMap(r => r.ids)).size, all);
    const st = t.cols.filter(c => "storeyId" in c); assert.equal(st.length, 2);
    for (const r of t.rows) { assert.equal(st.reduce((a, c) => a + num(r.cells[c.key]), 0), num(r.cells.total)); assert.equal(r.cells.length, t.cols.length); assert.ok(r.draw.body.includes("currentColor")); }
    assert.equal(st.reduce((a, c) => a + num(t.sum[c.key]), 0), all); assert.equal(num(t.sum.total), all);
  }
  assert.deepEqual(d.rows.map(r => r.cells.mark), ["K1", "K2", "K3"]); assert.equal(w.rows[0].cells.mark, "P1");
  // one mark for one type: the same kind and sizes, whatever the hinge; largest first
  const k2 = d.rows[1]; assert.equal(k2.cells.size, "100 × 210"); assert.equal(k2.ids.length, 5); assert.equal(num(k2.cells.left) + num(k2.cells.right), 5); assert.equal(k2.cells.clear, "90");
  assert.ok(d.rows[0].cells.where.includes("dış") && d.rows[0].cells.where.includes("Giriş holü")); assert.equal(d.rows.find(r => r.cells.leaf === "Sürgülü").cells.left, "");
  assert.equal(num(w.rows[0].cells.head), 2.1);
  // the sill the list gives is the one the properties and the audit give: from the finished floor
  for (const r of w.rows) for (const id of r.ids) assert.ok(Math.abs(num(r.cells.sill) - s.objects.find(o => o.id === id).recipe.params.sill) < 0.06, r.cells.mark);
  assert.equal(w.notes.length, 1);
  // marks an older file kept with the sill from the slab stay with their windows
  { const o = read(), P1 = o.objects.find(x => x.id === w.rows[2].ids[0]), q = P1.recipe.params; o.doc = { ...(o.doc || {}), lists: { marks: { [["window", q.width, Math.round(q.height * 10) / 10, 97, q.panes].join("|")]: "P77" } } }; assert.equal(S.marks(o).get(P1.id), "P77"); }
  const m = S.marks(s); for (const t of [d, w]) for (const r of t.rows) for (const id of r.ids) assert.equal(m.get(id), r.cells.mark);
  assert.deepEqual((await table(s, "doors", "en")).rows.map(r => r.cells.mark), ["D1", "D2", "D3"]);
}
// the hinge side and the way a door swings make no new type; a leaf of another kind does
{
  const s = read(), a = S.marks(s), door = s.objects.find(o => o.name === "Kapı 5"), before = a.get(door.id);
  door.recipe.params.hinge = door.recipe.params.hinge === "left" ? "right" : "left"; door.recipe.params.swing = "out"; assert.equal(S.marks(s).get(door.id), before);
  const twin = [...a].find(([id, m]) => m === before && id !== door.id)[0]; assert.equal(S.marks(s).get(twin), before);
  door.recipe.params.leaf = "double"; assert.notEqual(S.marks(s).get(door.id), S.marks(s).get(twin));
}

// ---------- the rooms ----------
{
  const s = read(), t = await table(s, "rooms"), rows = t.rows.filter(r => !r.kind), subs = t.rows.filter(r => r.kind === "sub");
  assert.equal(t.sum.area, "131,59"); assert.ok(Math.abs(roomTable(s).total.area / 1e4 - t.sumValues[3]) < 1e-6);
  assert.equal(rows.length, 8); assert.equal(subs.length, 2); assert.ok(Math.abs(subs.reduce((a, r) => a + r.values[3], 0) - t.sumValues[3]) < 1e-9);
  // by storey from below, each storey's subtotal under it
  assert.deepEqual(t.rows.map(r => r.kind || r.cells.storey), ["Zemin Kat", "Zemin Kat", "Zemin Kat", "Zemin Kat", "sub", "1. Kat", "1. Kat", "1. Kat", "1. Kat", "sub"]);
  const wc = rows.find(r => r.cells.name === "Misafir WC"); assert.equal(wc.cells.storey, "Zemin Kat"); assert.equal(wc.cells.wall, "Seramik"); assert.equal(wc.cells.floor, "Seramik");
  // finished floor +7, finished ceiling 283: 2,76 clear
  assert.equal(wc.cells.height, "2,76"); assert.equal(rows[0].cells.no, "Z01"); assert.deepEqual(rows.slice(4).map(r => r.cells.no), ["101", "102", "103", "104"]);
  // the first number is the north-west room's; north turned half round, the south-east one's
  const nw = rows[0].ids[0]; s.north = 180; assert.notEqual((await table(s, "rooms")).rows[0].ids[0], nw);
}
// a scene with no layers: the room's own height, no finishes said of floor and ceiling; a room on no storey; in mm
{
  const s = SC.parse({ unit: "mm", objects: [{ id: "a", kind: "room", name: "Oda", box: [4000, 3000, 2500], at: [0, 0, 0] }, { id: "b", kind: "room", name: "Oda", box: [4000, 3000, 2500], at: [6000, 0, 0] }] }), t = await table(s, "rooms");
  assert.deepEqual(t.rows.filter(r => !r.kind).map(r => [r.cells.no, r.cells.name, r.cells.area, r.cells.per, r.cells.height, r.cells.volume, r.cells.floor, r.cells.wall]), [["01", "Oda", "12,00", "14,00", "2,50", "30,00", "-", "-"], ["02", "Oda", "12,00", "14,00", "2,50", "30,00", "-", "-"]]);
  assert.equal(t.sum.area, "24,00");
  for (const id of ["doors", "windows"]) { const e = await table(s, id); assert.deepEqual(e.rows, []); assert.equal(e.sum, null); assert.ok(e.empty); }
  assert.equal((await table({ unit: "m", objects: [] }, "doors")).empty, "Henüz kapı yok.");
}
// a door in a wall on no storey, with no room beside it: outside on both sides
{
  const s = { unit: "m", objects: [{ id: "k", kind: "door", name: "Kapı", color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "k", parent: "", made: "", recipe: { type: "door", params: L.paramsOf("door", {}) } }] };
  const t = await table(s, "doors"); assert.equal(t.rows[0].cells.where, "dış / dış"); assert.equal(t.cols.find(c => "storeyId" in c).title, "Kat dışı");
}

// ---------- marks that stay ----------
{
  const s = read(), ed = editor(s), first = S.marks(s);
  assert.equal(S.keepMarks(ed), true); assert.equal(S.keepMarks(ed), false); assert.equal(ed.writes, 1);
  assert.deepEqual([...S.marks(s)], [...first]);
  // a larger window than all others: the marks given do not move, it gets the next number
  const w = s.objects.find(o => o.kind === "window" && first.get(o.id) === "P3"), c = SC.cloneObject(w); c.id = "yeni"; c.recipe.params.width = 300; c.void.poly = c.void.poly.map(q => [q[0] * 2, q[1]]); s.objects.push(c);
  const after = S.marks(s); for (const [id, m] of first) assert.equal(after.get(id), m); assert.equal(after.get("yeni"), "P9");
  S.keepMarks(ed); assert.equal(s.doc.lists.next.P, 10);
  // that type gone again and another come: its number is not given to something else
  s.objects.pop(); const d = SC.cloneObject(c); d.id = "baska"; d.recipe.params.width = 310; s.objects.push(d); assert.equal(S.marks(s).get("baska"), "P10");
  // a new room gets the next free number of its storey, the others keep theirs
  const r = SC.cloneObject(s.objects.find(o => o.name === "Misafir WC")); r.id = "oda9"; r.pos = [-3000, 3000, 0]; delete r.data; s.objects.push(r); assert.equal(S.marks(s).get("oda9"), "Z05"); assert.equal(S.marks(s).get(s.objects.find(o => o.name === "Mutfak").id), "Z01");
  // through a file
  const again = SC.parse(JSON.parse(JSON.stringify(SC.toJSON(s)))); assert.equal(S.marks(again).get("baska"), "P10");
}
// a reader's own marks: one for one type, six characters at most
{
  const s = read(), ed = editor(s), w = await table(s, "windows"), [a, b] = w.rows;
  assert.equal(S.setMark(ed, a.key, "PN-1"), ""); assert.equal(S.marks(s).get(a.ids[0]), "PN-1"); assert.equal(S.setMark(ed, b.key, "pn-1"), "taken"); assert.equal(S.setMark(ed, b.key, "PENCERE"), "long");
  assert.equal(S.setMark(ed, b.key, "K1"), "taken", "a door's mark"); assert.equal(S.setMark(ed, a.key, ""), ""); assert.equal(S.marks(s).get(a.ids[0]), "P1");
  const [r, q] = (await table(s, "rooms")).rows; assert.equal(S.setRoomMark(ed, r.ids[0], "Z02"), "taken"); assert.equal(S.setRoomMark(ed, r.ids[0], "M-1"), ""); assert.equal(S.marks(s).get(r.ids[0]), "M-1"); assert.equal(S.marks(s).get(q.ids[0]), "Z02");
}
// what is hidden, and a door leaf's parts, are not listed; broken lists in a file do no harm
{
  const s = read(); s.objects.find(o => o.name === "Kapı").hidden = true; s.doc = { lists: { marks: [1], next: { P: "x" }, rooms: 3 } };
  assert.equal((await table(s, "doors")).rows.flatMap(r => r.ids).length, 6); assert.equal(S.marks(s).size, 6 + 14 + 8);
}

// ---------- as text ----------
{
  const s = read(); s.objects.find(o => o.name === "Mutfak").name = '=Mutfak; "açık"';
  const tr = S.toCSV(await table(s, "rooms"), "tr"), en = S.toCSV(await table(s, "rooms", "en"), "en"), lines = tr.split("\r\n");
  assert.ok(tr.startsWith("\ufeffNo;Mahal;Kat;Net alan (m²);")); assert.ok(lines[1].startsWith(`Z01;"'=Mutfak; ""açık""";Zemin Kat;11,3`)); assert.equal(lines.length, 1 + 8 + 1 + 1); assert.ok(lines.at(-2).startsWith(";Toplam;;131,5"));
  assert.ok(en.includes(",Salon,Zemin Kat,42.5"));
  const q = await table(s, "quantities"), csv = S.toCSV(q, "tr").split("\r\n"), said = csv.splice(csv.indexOf(""), csv.length - 1 - csv.indexOf("")); assert.ok(csv[0].endsWith(";Birim;Nasıl ölçüldü")); assert.ok(csv.slice(1, -1).every(l => l.split(";").length >= 6 && !l.endsWith(";")), "each says how it was measured");
  assert.equal(csv.length - 2, q.rows.filter(r => !r.kind).length); assert.ok(S.toText(q, "tr", { sep: "\t" }).split("\r\n")[0].includes("\t"));
  // what is missing and how it was measured stands under the table, not in what is copied into a spreadsheet
  assert.ok(said.some(l => l.startsWith("Donatı ve kalıp metrajı yok")) && said.some(l => l.startsWith("Miktarlar modelden ölçülmüştür")), said.join("\n")); assert.doesNotMatch(S.toText(q, "tr"), /Donatı ve kalıp/);
  assert.match(S.toCSV(await table(s, "doors"), "tr"), /Kapı yüksekliği bitmiş döşemeden ölçülür/);
  const st = s.objects.find(o => o.kind === "storey").id; assert.ok(S.toText(q, "tr", { storeyId: st }).split("\r\n").slice(1, -1).every(l => l.includes("Zemin Kat")));
}
assert.deepEqual(Object.keys(S.WORDS.tr).sort(), Object.keys(S.WORDS.en).sort());
console.log("schedule ok");
// the panel's words, and the file names it gives
{
  const P = await import("../public/app/lists.js");
  assert.deepEqual(Object.keys(P.WORDS.tr).sort(), Object.keys(P.WORDS.en).sort()); for (const w of Object.values(P.WORDS)) for (const [k, v] of Object.entries(w)) { assert.ok(v, k); assert.ok(!v.includes("\u2014"), k); }
  assert.equal(P.slug("Ömer Işık Evi, Çeşme"), "omer-isik-evi-cesme"); assert.equal(P.slug("  "), "");
}
