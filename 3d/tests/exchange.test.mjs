// node 3d/tests/exchange.test.mjs: what goes out (the finished building, or just what shows), the files' names, the
// folder's note, and a big scene in good time
import { outgoing, realName, auditSays, slug, sheetFile, readmeText, WORDS } from "../public/app/exchange.js";
import { ifc } from "../public/app/ifc.js";
import * as SC from "../public/app/scene.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url))), {}), has = (r, f) => ex.objects.some(o => f(o) && r.ids.has(o.id));
const all = outgoing(ex), rebar = (o) => o.kind === "rebar", temp = (o) => ["scaffold", "props", "tempguard"].includes(o.part);
assert.ok(!has(all, rebar) && !has(all, temp) && has(all, o => o.kind === "terrain") && has(all, o => o.kind === "room")); assert.equal(all.hidden, 0); assert.ok(all.things > 300 && all.things < 400);
assert.ok(has(outgoing(ex, { rebar: true }), rebar)); assert.ok(!has(outgoing(ex, { furniture: false }), o => o.kind === "furniture")); assert.ok(!has(outgoing(ex, { site: false }), o => o.kind === "terrain" || o.name.startsWith("Bahçe duvarı")));
// what shows, whatever it is: props too; the other choices say nothing then
{ const see = new Set(ex.objects.filter(o => o.part === "props" || rebar(o) || o.kind === "column").map(o => o.id)), r = outgoing(ex, { visible: see }); assert.ok(has(r, temp) && has(r, rebar)); assert.deepEqual([...r.ids].filter(i => ex.objects.find(o => o.id === i).kind !== "storey").sort(), [...see].sort()); }
// a hidden wall stays behind with its window, and is counted; a facade's window coat finds its storey
{ const w = ex.objects.find(o => o.kind === "wall" && o.cut?.length), s = { ...ex, objects: ex.objects.map(o => (o === w ? { ...o, hidden: true } : o)) }, r = outgoing(s); assert.ok(!r.ids.has(w.id)); for (const c of w.cut) assert.ok(!r.ids.has(c.guest), "its guests"); assert.ok(r.hidden >= 1 + w.cut.length); }
{ const c = ex.objects.find(o => o.name.startsWith("Dış cephe sıvası - Pencere 9")); assert.equal(all.floor.get(c.id), ex.objects.filter(o => o.kind === "storey")[1].id); assert.equal(all.floor.get(ex.objects.find(o => o.name === "Dış cephe sıvası").id), undefined, "a coat over two storeys is the building's"); }
assert.deepEqual([outgoing({ unit: "m", objects: [] }).things, outgoing({ unit: "m", objects: [] }).ids.size], [0, 0]);
// a door is in a group of its own parts: with its wall hidden none of them goes out, and the file has no door without an opening
{ const d = ex.objects.find(o => o.kind === "door" && o.host), s = { ...ex, objects: ex.objects.map(o => (o.id === d.host ? { ...o, hidden: true } : o)) }, r = outgoing(s), kids = ex.objects.filter(o => o.parent === d.id); assert.ok(kids.length > 2 && !r.ids.has(d.id));
  assert.deepEqual(kids.filter(o => r.ids.has(o.id)).map(o => o.name), [], "no part of the door"); const t = await ifc(s, { ids: r.ids }), n = (x) => (t.match(new RegExp("=" + x + "\\(", "g")) || []).length; assert.equal(n("IFCDOOR"), ex.objects.filter(o => o.kind === "door").length - 1); assert.equal(n("IFCRELFILLSELEMENT"), n("IFCDOOR") + n("IFCWINDOW"), "each in its opening"); }
// before the hand-in: a name the tool gave is no name; what is missing is said, and nothing is green before there is something to check
{ assert.deepEqual(["", "Adsız proje", " untitled project ", "Göl Evi "].map(realName), ["", "", "", "Göl Evi"]); const W = WORDS.tr, c = (engel, uyari, veri) => ({ engel, uyari, veri, bilgi: 0 });
  assert.equal(auditSays(null, false, W)[0], "idle"); assert.deepEqual(auditSays(c(0, 0, 3), false, W), ["warn", "3 veri eksik, parsel yok"]); assert.deepEqual(auditSays(c(0, 2, 0), true, W), ["warn", "2 uyarı"]);
  assert.deepEqual(auditSays(c(1, 2, 0), true, W), [false, "1 açık aykırılık, 2 uyarı"]); assert.deepEqual(auditSays({ ...c(0, 0, 0), kept: 1 }, true, W), ["warn", "1 aykırılık gerekçesiyle kabul edildi"]); assert.deepEqual(auditSays(c(0, 0, 0), true, W), [true, W.audit_ok]); }
// names
assert.equal(slug("Işık Köşkü: Göl/Evi İ"), "isik-kosku-gol-evi-i"); assert.equal(slug("???", "x"), "x"); assert.equal(sheetFile("ev", { no: "M-02", title: "Zemin Kat Planı", scale: 100 }), "ev_M-02_zemin-kat-plani_1-100"); assert.equal(sheetFile("ev", { no: "", title: "" }), "ev_pafta");
{ const t = readmeText(WORDS.tr, ["ev/a.dxf", "ev/b.ifc"], { project: "Ev", plot: "", date: "26.12.2026", audit: 3, missed: ["GLB"] }); assert.match(t, /^\ufeffTeslim klasörü\r\n/); assert.match(t, /DXF: AutoCAD/); assert.doesNotMatch(t, /CSV:/); assert.match(t, /açık aykırılık: 3/); assert.match(t, /Hazırlanamayanlar: GLB/); }
// ten copies of the example, each with its own meshes and ids (openings too): written in seconds, letting the page breathe
{ const text = JSON.stringify(ex.objects), known = new Set(ex.objects.map(o => o.id)), wallsOf = (t) => (t.match(/=IFCWALL\(/g) || []).length, holesOf = (t) => (t.match(/=IFCOPENINGELEMENT\(/g) || []).length;
  const big = { unit: "m", objects: Array.from({ length: 10 }, (_, k) => JSON.parse(text, (key, v) => (typeof v === "string" && known.has(v) ? v + "_" + k : v)).map(o => ({ ...o, pos: [o.pos[0] + 4000 * k, o.pos[1], o.pos[2]] }))).flat() };
  const one = await ifc(ex, { ids: all.ids }), t0 = performance.now(); let last = t0, gap = 0;
  const t = await ifc(big, { ids: outgoing(big).ids, tick: async () => { gap = Math.max(gap, performance.now() - last); await new Promise(r => setTimeout(r, 0)); last = performance.now(); } }), took = performance.now() - t0;
  assert.ok(big.objects.length > 5000); assert.equal(wallsOf(t), 10 * wallsOf(one), "every copy's walls"); assert.equal(holesOf(t), 10 * holesOf(one), "every copy's openings"); assert.ok(took < 20000, took + " ms");
  console.log("exchange ok,", big.objects.length, "objects,", Math.round(t.length / 1e6) + " MB,", Math.round(took) + " ms, longest step", Math.round(gap) + " ms"); }
