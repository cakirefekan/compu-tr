// node 3d/tests/elevsvg.test.mjs : elevations and sections as line drawings (hidden lines, cut faces, levels, grid)
import assert from "node:assert";
import { readFileSync } from "node:fs";
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";
import { elevationSVG, sectionSVG, sight, facing, paced, groundOf } from "../public/app/elevsvg.js";
import { sectionsOf, planSVG } from "../public/app/plansvg.js";
import { ROLES, area } from "../public/app/sheetframe.js";

const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const run = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
const at = (m, x, y, z) => m.v.map(p => [p[0] + x, p[1] + y, p[2] + z]);
const box = (w, d, h, x, y, z, o = {}) => { const m = M.box(w, d, h); return { W: at(m, x, y, z), f: m.f, finish: o.finish || "a", ...o }; };
const south = { h: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], cell: 1 };
const total = (segs, p = () => true) => segs.filter(p).reduce((s, g) => s + Math.hypot(g.a[0] - g.b[0], g.a[1] - g.b[1]), 0);

// 1 one box: its outline, once, and heavier against the sky
{
  const { segs } = run(sight([box(100, 50, 80, 0, 0, 0)], south));
  assert.ok(near(total(segs), 360, 6), "a box from the south is four lines: " + total(segs));
  assert.ok(segs.every(g => g.pen === "outline"));
}
// 2 a box behind another is hidden; what looks out beside it is seen; the nearer one covers nothing of itself
{
  const { segs } = run(sight([box(100, 50, 80, 0, 0, 0), box(60, 50, 60, 0, 100, 0, { finish: "b" })], south));
  assert.ok(near(total(segs), 360, 6), "the box behind is not drawn: " + total(segs));
  const t = run(sight([box(100, 50, 80, 0, 0, 0), box(60, 50, 120, 0, 100, 0, { finish: "b" })], south)).segs;
  assert.ok(near(total(t), 360 + 60 + 80, 8), "only the part over it: " + total(t));
}
// 3 two pieces in one plane with one finish read as one wall; with another finish the joint shows
{
  const a = box(100, 20, 100, 0, 0, 0), b = (finish) => box(100, 20, 100, 0, 0, 100, { finish });
  const inner = (segs) => total(segs, g => near(g.a[1], 100, 2) && near(g.b[1], 100, 2));
  assert.ok(inner(run(sight([a, b("a")], south)).segs) < 3, "no line between them");
  assert.ok(near(inner(run(sight([a, b("b")], south)).segs), 100, 3), "a joint where the finish changes");
}
// 4 a thing that hides nothing (a pane of glass) and a cut that hides all behind it
{
  const back = box(60, 10, 60, 0, 100, 0, { finish: "b" });
  const seen = run(sight([box(100, 4, 100, 0, 0, 0, { solid: false }), back], south)).segs;
  assert.ok(near(total(seen), 400 + 240 - 60, 14), "both are drawn, the shared ground line once: " + total(seen));
  const cut = run(sight([back], { ...south, at: -50 }, { cuts: [{ loops: [[[-50, 0], [50, 0], [50, 100], [-50, 100]]] }] })).segs;
  assert.ok(cut.every(g => Math.abs(g.a[1]) < 1 && Math.abs(g.b[1]) < 1), "behind a cut wall nothing is seen (but on its very edge)");
}

// 5 the example: complete, in its frame, levels, nothing foreign in it
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
const attr = (s, k) => Number(s.match(new RegExp(`${k}="(-?[\\d.]+)"`))[1]);
const drawn = (svg) => { const body = svg.slice(svg.indexOf('clip-path="url(#plan-area)"'), svg.indexOf('class="drawing-title"')), out = []; for (const m of body.matchAll(/ d="([^"]+)"/g)) for (const q of m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)) out.push([+q[1], +q[2]]); return out; };
const sheets = {};
for (const dir of ["S", "N", "E", "W"]) {
  let warn = null; const svg = sheets[dir] = elevationSVG(ex, { dir, scale: 100, paper: "A3", onWarn: (l) => (warn = l) }), A = area("A3");
  assert.deepEqual(warn, [], dir + " fits A3 at 1/100");
  for (const [x, y] of drawn(svg)) assert.ok(x > A.x0 - 1 && x < A.x1 + 1 && y > A.y0 - 1 && y < A.y1 + 1, `${dir}: a point outside the drawing area: ${x} ${y}`);
  for (const l of ["+7,57", "+6,02", "+3,07", "+0,07"]) assert.ok(svg.includes(l), `${dir}: level ${l}`);
  assert.ok(!/plant|stroke="#(?!000|fff)/.test(svg.replace(/ROLES/g, "")), dir + ": no trees, no colours");
  assert.ok(!/furniture/.test(svg));
}
assert.ok(sheets.S.includes("GÜNEY CEPHESİ") && sheets.N.includes("KUZEY CEPHESİ") && sheets.E.includes("DOĞU CEPHESİ") && sheets.W.includes("BATI CEPHESİ"));
assert.ok(elevationSVG(ex, { dir: "S", lang: "en" }).includes("SOUTH ELEVATION"));
// from the south the grid runs 1 2 3, from the north 3 2 1
const names = (s) => [...s.matchAll(/class="axis-name"[^>]*>([^<]+)</g)].map(m => m[1]).join("");
assert.equal(names(sheets.S), "123"); assert.equal(names(sheets.N), "321"); assert.equal(names(sheets.E), "ABC"); assert.equal(names(sheets.W), "CBA");
// the wall's edge in the drawing measures the building: 10 m between the outer corners of the walls (6 cm of render on them)
{
  const k = attr(sheets.S, "data-k"); assert.equal(k, 0.1);
  const d = sheets.S.match(/<path class="(?:seen|outline)" d="[^"]+"/g).join(""), up = [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].map(m => m.slice(1).map(Number)).filter(q => Math.abs(q[0] - q[2]) < 0.05 && Math.abs(q[1] - q[3]) > 5).map(q => (q[0] - attr(sheets.S, "data-ox")) / k);
  assert.ok(up.some(x => near(x, -6, 1.5)) && up.some(x => near(x, 1006, 1.5)), "both corners of the house stand where they are: " + up.map(Math.round));
}
// the upright chain adds up
for (const s of Object.values(sheets)) { const t = [...s.matchAll(/class="dim-text" transform="[^"]*"[^>]*>(\d+)</g)].map(m => +m[1]); assert.equal(t.slice(0, -1).reduce((a, b) => a + b, 0), t.at(-1), "chain " + t); }
// trees only when asked for
assert.ok(elevationSVG(ex, { dir: "S", trees: true, scale: 200 }).includes('class="plant"'));

// 6 the section: cut where the plan's mark stands, with its materials, rooms, levels
{
  const [A, B] = sectionsOf(ex), svg = sectionSVG(ex, { section: A }), sb = sectionSVG(ex, { section: B, lang: "en" });
  assert.ok(svg.includes("A-A KESİTİ") && sb.includes("SECTION B-B"));
  for (const m of ["betonarme", "gazbeton", "yalitim", "sap", "blokaj", "toprak"]) assert.ok(svg.includes(`data-mat="${m}"`) && (m === "betonarme" || svg.includes(`id="hatch-${m}"`)), "cut material " + m);
  for (const l of ["İ.K. +3,07", "K.K. +3,00", "K.K. ±0,00", "Mahya +7,57", "Saçak +6,02"]) assert.ok(svg.includes(l), "level " + l);
  assert.ok(/class="room-height"[^>]*>h = 2,7\d/.test(svg), "clear height");
  assert.ok(!/h = 5,/.test(svg + sb), "beside the stairwell the storey's height, not the shaft's");
  // every cut face really lies on the plane: move the section and the wall cut changes
  const moved = sectionSVG(ex, { section: { ...A, p: [A.p[0] + A.n[0] * 40, A.p[1] + A.n[1] * 40] } }); assert.notEqual(moved, svg);
  // the plan draws its mark on that very line
  const plan = planSVG(ex, "stg", {}); assert.ok(/class="section-/.test(plan));
  // no temporary works, no rebar
  assert.ok(!/formwork|rebar/.test(svg));
  // every class has a role (a CAD export puts lines on layers by it)
  for (const s of [svg, ...Object.values(sheets)]) for (const m of s.matchAll(/<(?:path|line|polygon|circle|text)[^>]* class="([^"]+)"/g)) assert.ok(m[1].split(" ").some(c => ROLES[c] || c === "halo"), "no role for " + m[1]);
}
// 7 north turned: the south elevation is the one that faces south
{
  const s = { ...ex, north: 90 }, f = facing(s, "N"); assert.ok(near(f[0], 1, 1e-6) && near(f[1], 0, 1e-6), "north to the right: " + f);
  assert.equal(names(elevationSVG(s, { dir: "N" })), "ABC", "looking from the north now shows the old east side");
  // north turned a little: square to the same façade still, no slanted view; over half a right angle the next façade
  assert.deepEqual(facing({ ...ex, north: 30 }, "S"), [0, -1, 0]); assert.deepEqual(facing({ ...ex, north: 60 }, "N"), [1, 0, 0]);
  assert.equal(new Set(["N", "E", "S", "W"].map(d => facing({ ...ex, north: 45 }, d).join())).size, 4);
  // a house that stands turned on its plot: its façade square to the eye
  const w = { id: "w", kind: "wall", name: "Duvar", pos: [0, 0, 0], rot: [0, 0, 20], mesh: M.box(600, 20, 300) }, t = facing({ objects: [w] }, "S"); assert.ok(near(Math.atan2(t[1], t[0]) * 180 / Math.PI, -70, 0.1), "turned with the walls: " + t);
}
// 8 hidden things stay out; an empty scene, a single box, a storey under ±0,00 are drawn too
{
  const roof = ex.objects.filter(o => ["roof", "roofpart"].includes(o.kind)).map(o => o.id), s = elevationSVG(ex, { dir: "S", hiddenIds: roof }); assert.ok(!s.includes("Mahya"));
  let w = null; assert.ok(elevationSVG({ objects: [] }, { onWarn: (l) => (w = l) }).startsWith("<")); assert.equal(w[0].type, "empty");
  assert.ok(sectionSVG({ objects: [] }, { section: { name: "A", p: [0, 0], n: [0, -1] } }).includes("A-A"));
  const one = SC.parse({ v: 1, objects: [{ id: "k", name: "Kutu", mesh: M.toJSON(M.box(200, 200, 300)), pos: [0, 0, 0] }] }, {});
  assert.ok(elevationSVG(one, { dir: "S" }).includes("+3,00")); assert.ok(sectionSVG(one, { section: { name: "A", p: [0, 0], n: [0, -1] } }).includes('class="poche"'));
  const low = { ...ex, objects: ex.objects.map(o => (o.id === "stg" ? { ...o, recipe: { ...o.recipe, params: { ...o.recipe?.params, elevation: -300 } } } : o)) }; assert.ok(sectionSVG(low, { section: sectionsOf(low)[0] }).includes("</svg>"));
  let f = null; elevationSVG(ex, { dir: "S", scale: 50, paper: "A4", onWarn: (l) => (f = l) }); assert.equal(f[0].type, "fit"); assert.ok(f[0].suggest.paper);
  assert.equal(groundOf(ex).terrain, true);
}
// 9 a little at a time gives the same sheet, and can be stopped
{
  let n = 0; const svg = await paced(elevationSVG.steps(ex, { dir: "S" }), { slice: 5, onProgress: () => n++ });
  assert.equal(svg, sheets.S); assert.ok(n > 3, "it let the page breathe " + n + " times");
  const c = new AbortController(); setTimeout(() => c.abort(), 0);
  await assert.rejects(paced(sectionSVG.steps(ex, { section: sectionsOf(ex)[0] }), { slice: 1, signal: c.signal }), /abort/i);
}
// 10 the chain is the difference of the levels written beside it (+0,07 and -0,46: 53, as in the section); the entrance door has its mark
{
  const { marks } = await import("../public/app/schedule.js"), m = marks(ex, "tr");
  for (const dir of ["N", "S", "E", "W"]) {
    const svg = elevationSVG(ex, { dir, marks: m }), lv = [...svg.matchAll(/class="level-text"[^>]*>[^<]*?([+±-]?\d+,\d\d)</g)].map(x => Math.round(Number(x[1].replace("±", "").replace(",", ".")) * 100)), dims = [...svg.matchAll(/class="dim-text"[^>]*rotate\(-90\)[^>]*>(\d+)</g)].map(x => Number(x[1]));
    const all = new Set(lv.flatMap(a => lv.map(b => Math.abs(a - b)))); assert.ok(dims.length > 3); for (const d of dims) assert.ok(all.has(d), `${dir}: ${d} is no difference of ${lv}`);
    if (dir === "E") assert.match(svg, /class="opening-mark"[^>]*>K1</);
  }
}
console.log("elevsvg.test.mjs: ok");
