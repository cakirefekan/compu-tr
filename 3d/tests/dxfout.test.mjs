// node 3d/tests/dxfout.test.mjs: a sheet's SVG as an AutoCAD file. Read back twice: by a strict reader of
// its own (pairs, handles, tables, layers, counts: what AutoCAD refuses a file for) and by the tool's
// importer (dxf.js), which must find the house in its real size
import { svgToDXF, unite, pathLines, LAYERS } from "../public/core/dxfout.js";
import { planSVG } from "../public/app/plansvg.js";
import { readDXF } from "../public/core/dxf.js";
import * as SC from "../public/app/scene.js";
import { house } from "./house.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const near = (a, b, e = 0.05, m = "") => assert.ok(Math.abs(a - b) < e, m + " " + a + " != " + b);

// ---- the strict reader
function strict(text) {
  assert.match(text, /^[\x0a\x0d\x20-\x7e]*$/, "ASCII only");
  const l = text.split("\r\n"); assert.equal(l.pop(), ""); assert.equal(l.length % 2, 0, "whole pairs");
  const P = []; for (let i = 0; i < l.length; i += 2) { assert.match(l[i], /^ {0,2}\d{1,3}$/, "a code: " + l[i]); P.push([+l[i], l[i + 1]]); }
  assert.deepEqual(P.at(-1), [0, "EOF"]);
  for (const [c, v] of P) { if ((c >= 10 && c < 60) || (c >= 140 && c < 150)) assert.match(v, /^-?\d+(\.\d+)?(e-?\d+)?$/, c + " a number: " + v); if ((c >= 60 && c < 100) || (c >= 270 && c < 290) || c === 370) assert.match(v, /^-?\d+$/, c + " a whole number: " + v); if (c === 5 || c === 105 || (c >= 330 && c < 370)) assert.match(v, /^[0-9A-F]+$/, "a handle: " + v); }
  const secs = {}, recs = []; let sec = null, cur = null;
  P.forEach(([c, v], i) => {
    if (c === 0) { cur = { type: v, g: [] }; if (v === "ENDSEC") { assert.ok(sec, "a section to end"); sec = null; return; } if (v === "SECTION") { assert.ok(!sec); sec = P[i + 1][1]; secs[sec] = []; return; } if (v !== "EOF") { assert.ok(sec, v + " stands in a section"); secs[sec].push(cur); recs.push(cur); } }
    else if (cur && cur.type !== "SECTION") cur.g.push([c, v]);
  });
  assert.deepEqual(Object.keys(secs), ["HEADER", "CLASSES", "TABLES", "BLOCKS", "ENTITIES", "OBJECTS"]);
  const one = (r, c) => (r.g.find(x => x[0] === c) || [])[1], handles = recs.map(r => one(r, r.type === "DIMSTYLE" ? 105 : 5)).filter(Boolean);
  assert.equal(new Set(handles).size, handles.length, "every handle once");
  const all = new Set(handles);
  for (const r of recs) for (const [c, v] of r.g) if ((c === 330 || c === 340 || c === 350 || c === 390) && v !== "0") assert.ok(all.has(v), r.type + " points to " + v);
  const seed = P[P.findIndex(x => x[1] === "$HANDSEED") + 1][1]; assert.ok(handles.every(x => parseInt(x, 16) < parseInt(seed, 16)), "the seed lies over all handles");
  const names = (t) => new Set(secs.TABLES.filter(r => r.type === t).map(r => one(r, 2).toUpperCase())), layers = names("LAYER"), lts = names("LTYPE"), styles = names("STYLE");
  for (const t of secs.TABLES.filter(r => r.type === "TABLE")) assert.equal(Number(one(t, 70)), secs.TABLES.filter(r => r.type === one(t, 2)).length, "the count of " + one(t, 2));
  for (const e of secs.ENTITIES) {
    assert.ok(one(e, 5) && one(e, 330) === "1F" && e.g.some(x => x[0] === 100), e.type + " is whole");
    assert.ok(layers.has(one(e, 8).toUpperCase()), "layer " + one(e, 8)); if (one(e, 6)) assert.ok(lts.has(one(e, 6))); if (e.type === "TEXT") assert.ok(styles.has(one(e, 7)) && Number(one(e, 40)) > 0);
    if (e.type === "LWPOLYLINE") assert.equal(Number(one(e, 90)), e.g.filter(x => x[0] === 10).length);
    if (e.type === "HATCH") { const loops = Number(one(e, 91)); assert.equal(e.g.filter(x => x[0] === 92).length, loops); assert.equal(e.g.filter(x => x[0] === 93).reduce((s, x) => s + Number(x[1]), 0), e.g.filter(x => x[0] === 10).length - 2); assert.equal(Number(one(e, 70)), one(e, 2) === "SOLID" ? 1 : 0); }
  }
  return { ...secs, one, P };
}

// ---- small things: a path with arcs, pieces joined
{
  const [a] = pathLines("M10 0 A10 10 0 0 1 0 10");
  assert.equal(a.pts.length, 2); near(a.pts[0][2], Math.tan(Math.PI / 8), 1e-9, "a quarter's bulge");
  assert.equal(pathLines("M0 0h10v10h-10z M2 2 4 2 4 4Z").length, 2); assert.ok(pathLines("M0 0h10v10z")[0].closed);
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  assert.deepEqual(unite([[box(0, 0, 10, 2)], [box(10, 0, 20, 2)]]).map(l => l.length), [4], "two walls end to end: one outline, no seam");
  const ring = unite([[box(0, 0, 10, 1)], [box(0, 9, 10, 10)], [box(0, 1, 1, 9)], [box(9, 1, 10, 9)]]);
  assert.deepEqual(ring.map(l => l.length), [4, 4], "four walls: outside and inside");
  assert.deepEqual(unite([[box(0, 0, 10, 2)], [box(4, 1, 6, 8)]]).map(l => l.length), [8], "a T that goes into the other wall");
  assert.deepEqual(unite([[box(0, 0, 10, 10), box(2, 2, 8, 8)]]).length, 2, "a hole stays");
}

// ---- a house of 10 x 8 m
const scene = await house();
const svg = planSVG(scene, { storeyId: scene.objects[0].id, scale: 100, paper: "A3", title: "Işık Evi", rooms: [{ name: "Çalışma Odası", area: 71.25, at: [600, 300] }] });
const dxf = svgToDXF(svg), S = strict(dxf), on = (l, t) => S.ENTITIES.filter(e => S.one(e, 8) === l && (!t || e.type === t));
for (const l of ["KESIT-DUVAR", "KESIT-BETON", "KAPI", "PENCERE", "OLCU", "YAZI", "TARAMA", "CERCEVE-ANTET"]) assert.ok(on(l).length, "something on " + l);
assert.equal(S.P[S.P.findIndex(x => x[1] === "$INSUNITS") + 1][1], "5", "centimetres"); assert.equal(S.P[S.P.findIndex(x => x[1] === "$ACADVER") + 1][1], "AC1015");
// the importer finds the outer walls at 10,00 x 8,00 m
const back = readDXF(dxf); assert.equal(back.unit, "cm");
const spread = (r, layer) => { const p = r.polylines.filter(x => x.layer === layer).flatMap(x => x.points || x.pts); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
let b = spread(back, "KESIT-DUVAR"); near(b[2] - b[0], 1000, 0.05, "10,00 m"); near(b[3] - b[1], 800, 0.05, "8,00 m");
b = spread(back, "KESIT-BETON"); near(b[2] - b[0], 30, 0.05); near(b[3] - b[1], 30, 0.05);
// concrete is filled, brick is hatched, each closed area has both its outline and its fill
assert.deepEqual([...new Set(on("TARAMA", "HATCH").map(e => S.one(e, 2)))].sort(), ["ANSI31", "SOLID"]);
assert.ok(on("KESIT-DUVAR", "LWPOLYLINE").every(e => S.one(e, 70) === "1"), "closed outlines"); assert.equal(on("KESIT-DUVAR", "LWPOLYLINE").length, 2, "the ring, parted by the door and the window");
// the door's swing stays an arc; texts: once, Turkish letters coded, no white copies
assert.ok(on("KAPI", "LWPOLYLINE").some(e => S.one(e, 42)), "the swing is an arc");
const texts = S.ENTITIES.filter(e => e.type === "TEXT").map(e => S.one(e, 1));
assert.equal(texts.filter(t => t === "\\U+00C7al\\U+0131\\U+015Fma Odas\\U+0131").length, 1); assert.ok(texts.includes("I\\U+015F\\U+0131k Evi"));
assert.ok(S.ENTITIES.some(e => e.type === "TEXT" && S.one(e, 8) === "OLCU" && S.one(e, 1) === "1000"), "the overall dimension's figure");
// the sheet's own place when it says so (P4's attributes): x and y as in the scene, whatever the scale
{
  const k = 0.1, wall = readDXF(dxf), p0 = spread(wall, "KESIT-DUVAR"), placed = svg.replace("<svg ", `<svg data-k="${k}" data-ox="${p0[0] * k}" data-oy="${297 - p0[1] * k}" `), c = spread(readDXF(svgToDXF(placed)), "KESIT-DUVAR");
  near(c[0], 0); near(c[1], 0); near(c[2], 1000); near(c[3], 800);
  const half = planSVG(scene, { storeyId: scene.objects[0].id, scale: 50, paper: "A2", rooms: [] }), d = spread(readDXF(svgToDXF(half)), "KESIT-DUVAR"); near(d[2] - d[0], 1000, 0.05, "1/50, the same size");
}
// English layers, roles of the frame's module, awkward texts, an empty and a broken sheet
{
  const E = strict(svgToDXF(svg, { lang: "en" })); assert.ok(E.ENTITIES.some(e => E.one(e, 8) === "CUT-WALL")); assert.ok(!E.ENTITIES.some(e => E.one(e, 8) === "KAPI"));
  const odd = (body, o) => strict(svgToDXF(`<svg viewBox="0 0 420 297" data-k="0.1" fill="none" stroke="#000">${body}</svg>`, o));
  let o = odd(`<g class="mimar"><line class="new" x1="0" y1="0" x2="10" y2="0"/></g><text x="1" y="1" stroke="none" font-size="3">a &quot;b&quot; &lt;c&gt; ^ 5%% \u{1F3E0}</text>`, { roles: { mimar: "seen" } });
  assert.equal(o.one(o.ENTITIES[0], 8), "GORUNUS"); assert.equal(o.one(o.ENTITIES[1], 1), 'a "b" <c> ^  5%%37%%37 \\U+D83C\\U+DFE0');
  o = odd(`<g transform="translate(10 20) rotate(90)"><line x1="0" y1="0" x2="10" y2="0"/><circle cx="0" cy="0" r="2"/><ellipse cx="0" cy="0" rx="2" ry="4"/></g>`);
  const ln = o.ENTITIES[0]; near(+o.one(ln, 10), 100); near(+o.one(ln, 11), 100); near(+o.one(ln, 21) - +o.one(ln, 20), -100); assert.equal(o.ENTITIES.length, 3);
  // what sticks out of the drawing's frame is cut there
  o = odd(`<defs><clipPath id="c"><rect x="10" y="10" width="20" height="20"/></clipPath></defs><g clip-path="url(#c)"><line class="below" x1="0" y1="15" x2="100" y2="15"/><line class="below" x1="0" y1="5" x2="100" y2="5"/></g>`);
  assert.equal(o.ENTITIES.length, 1); near(+o.one(o.ENTITIES[0], 10), 100); near(+o.one(o.ENTITIES[0], 11), 300);
  odd(""); strict(svgToDXF("")); strict(svgToDXF("<svg><path d='M 0 0 L'/><g><line x1='a'/>"));
}
// guards, the plot and the setback line have layers of their own; a line drawn twice is there once
{
  const { ROLES } = await import("../public/app/sheetframe.js"), svg = '<svg viewBox="0 0 420 297" data-k="0.1" data-ox="0" data-oy="297" stroke="#000" fill="none"><g class="railing"><line class="railing" x1="10" y1="10" x2="20" y2="10"/></g><path class="parcel" d="M0 0L50 0L50 50Z"/><path class="setback" d="M5 5L40 5L40 40Z"/><line class="furniture" x1="1" y1="1" x2="9" y2="1"/><line class="furniture" x1="9" y1="1" x2="1" y2="1"/><line class="stair-tread" x1="1" y1="1" x2="9" y2="1"/></svg>';
  for (const roles of [ROLES, null]) { const E = strict(svgToDXF(svg, { roles })), on = E.ENTITIES.map(e => E.one(e, 8)).sort(); assert.deepEqual(on, ["KORKULUK", "MERDIVEN", "PARSEL", "TEFRIS", "YAPI-YAKLASMA"]); }
}
// the example's two storeys
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url))), {});
for (const st of ex.objects.filter(o => o.kind === "storey")) {
  const t0 = performance.now(), out = svgToDXF(planSVG(ex, { storeyId: st.id, scale: 100, paper: "A3" })), E = strict(out);
  assert.ok(E.ENTITIES.filter(e => e.type === "HATCH" && E.one(e, 2) === "SOLID").length >= 9, "nine columns, filled"); assert.ok(performance.now() - t0 < 5000);
  if (st.elevation) continue;
  const r = readDXF(out), w = spread(r, "KESIT-DUVAR"), c = spread(r, "KESIT-BETON"); near(Math.max(w[2], c[2]) - Math.min(w[0], c[0]), 1000, 0.05, st.name + ": 10 m"); near(Math.max(w[3], c[3]) - Math.min(w[1], c[1]), 800, 0.05, st.name + ": 8 m, whole though the paper cuts it");
}
assert.ok(Object.values(LAYERS).every(l => l[0] !== l[1] && /^[A-Z-]+$/.test(l[0] + l[1])));
console.log("dxfout ok");
