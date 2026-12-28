// node 3d/tests/plansvg.test.mjs: the floor plan sheet in vector SVG (poché by material, window and
// door symbols, the stair symbol, clashes, room labels, grid lines, dimension chains in cm, section
// lines, beams and the eave overhead, level, north, scale bar, legend, notes, title block)
import { planSVG, sliceMesh, svgToDataURL, plantSymbol } from "../public/app/plansvg.js";
import * as R from "../public/app/recipes.js";
import * as L from "../public/app/library.js";
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";
import { ROLES, area } from "../public/app/sheetframe.js";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const bbox = (l) => M.bounds(l.map(p => [p[0], p[1], 0]));

// 1. a box cut through its middle: one rectangle
let loops = sliceMesh(M.box(200, 100, 300), null, 150);
assert.equal(loops.length, 1); assert.equal(loops[0].length, 4, "the corners only");
let b = bbox(loops[0]);
near(b.hi[0] - b.lo[0], 200); near(b.hi[1] - b.lo[1], 100); near(b.lo[0], -100);
// moved and turned (the object's matrix): 100 wide in x now, centred on x = 50
loops = sliceMesh(M.box(200, 100, 300), SC.matrixOf({ pos: [50, 0, 0], rot: [0, 0, 90] }), 10);
b = bbox(loops[0]);
near(b.hi[0] - b.lo[0], 100); near(b.hi[1] - b.lo[1], 200); near((b.lo[0] + b.hi[0]) / 2, 50);
assert.deepEqual(sliceMesh(M.box(200, 100, 300), null, 400), [], "above it: nothing");
assert.deepEqual(sliceMesh({ v: [], f: [] }, null, 0), []);

// 2. the house: a ring of walls 1000 x 800 on the axis, 25 thick, 280 high; a window in the south
// wall, a door in the east one, a column, a table; grid lines 1 and A; one room
let n = 0;
const obj = (kind, name, extra = {}) => ({ id: kind + (++n), name, kind, color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "t" + n, parent: "", made: "", ...extra });
const G = obj("storey", "Zemin Kat", { elevation: 0, height: 300 }), K1 = obj("storey", "1. Kat", { elevation: 300, height: 300, pos: [0, 0, 300] });
const wallR = { type: "wall", params: { path: [[0, 0], [1000, 0], [1000, 800], [0, 800]], closed: true, thickness: 25, height: 280 } };
const wall = obj("wall", "Dis duvar", { recipe: wallR, mesh: R.make(wallR), parent: G.id });
const guest = (kind, type, params, pos, rot) => {
  const p = L.paramsOf(type, params);
  const g = obj(kind, kind, { pos, rot: [0, 0, rot], recipe: { type, params: p }, host: wall.id, parent: G.id,
    void: { poly: [[-p.width / 2, 0], [p.width / 2, 0], [p.width / 2, p.height], [-p.width / 2, p.height]], depth: 25 } });
  return [g, ...L.make(type, p).map(x => obj("shape", x.part, { pos, rot: [0, 0, rot], mesh: x.mesh, parent: g.id, part: x.part }))];
};
const win = guest("window", "window", { width: 120, height: 120, sill: 90, depth: 25 }, [500, 0, 90], 0);
const door = guest("door", "door", { width: 90, height: 210, depth: 25 }, [1000, 400, 0], 90);
const colR = { type: "column", params: { width: 30, depth: 30, height: 280 } };
const column = obj("column", "Kolon", { recipe: colR, mesh: R.make(colR), pos: [300, 300, 0], parent: G.id });
const upper = obj("column", "Kolon 2", { recipe: colR, mesh: R.make(colR), pos: [300, 300, 300], parent: K1.id });
const table = obj("furniture", "Masa", { pos: [600, 500, 0], parent: G.id, recipe: { type: "table", params: L.paramsOf("table") } });
const tparts = L.make("table").map(x => obj("shape", x.part, { pos: [600, 500, 0], mesh: x.mesh, parent: table.id, part: x.part }));
// a beam on the south wall (not drawn: it belongs to the formwork plan) and one across the room (dashed)
const beamOn = obj("beam", "Kiris 1", { recipe: { type: "beam", params: { path: [[0, 0], [1000, 0]], width: 25, depth: 50 } }, pos: [0, 0, 280], parent: G.id });
beamOn.mesh = R.make(beamOn.recipe);
const beamFree = obj("beam", "Kiris 2", { recipe: { type: "beam", params: { path: [[0, 0], [0, 800]], width: 25, depth: 50 } }, pos: [500, 0, 280], parent: G.id });
beamFree.mesh = R.make(beamFree.recipe);
// a U stair from the ground floor up to the first, in the north-east corner
const stairR = { type: "stairs", params: { rise: 300, width: 100, shape: "U" } };
const stair = obj("stairs", "Merdiven", { recipe: stairR, mesh: R.make(stairR), pos: [800, 450, 0], parent: G.id });
// a roof over the first floor: only its eave is drawn there
const roofR = { type: "roof", params: { outline: [[0, 0], [1000, 0], [1000, 800], [0, 800]], pitch: 30, form: "hip", overhang: 50, thickness: 20 } };
const roof = obj("roof", "Cati", { recipe: roofR, mesh: R.make(roofR), pos: [0, 0, 580], parent: K1.id });
const scene = { unit: "m", north: 30, objects: [G, K1, wall, ...win, ...door, column, upper, table, ...tparts, beamOn, beamFree, stair, roof],
  guides: [{ p: [0, -100, 0], d: [0, 1, 0], name: "1", end: [0, 900, 0] }, { p: [-100, 0, 0], d: [1, 0, 0], name: "A", end: [1100, 0, 0] }, { p: [0, 0, 0], d: [1, 0, 0] }] };
const rooms = [{ name: "Salon", area: 77.88, at: [500, 400] }];

// the wall cut at 1,20: its outer and inner outlines
loops = sliceMesh(wall.mesh, SC.matrixOf(wall), 120);
assert.equal(loops.length, 2);
const sizes = loops.map(l => { const q = bbox(l); return [q.hi[0] - q.lo[0], q.hi[1] - q.lo[1]]; }).sort((x, y) => y[0] - x[0]);
near(sizes[0][0], 1025); near(sizes[0][1], 825); near(sizes[1][0], 975); near(sizes[1][1], 775);

let warned = null;
const svg = planSVG(scene, { storeyId: G.id, scale: 100, paper: "A3", title: "Konut", date: "24.12.2026", lang: "tr", rooms, author: "E. Cakir", onWarn: (l) => { warned = l; } });
assert.deepEqual(warned, [], "no clash in the house as drawn");
// a standalone document in millimetres
assert.match(svg, /^<\?xml[^>]*\?>\s*<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="420mm" height="297mm" viewBox="0 0 420 297"/);
// the tags are balanced
function balanced(s) {
  const stack = [];
  for (const m of s.replace(/<\?[\s\S]*?\?>/g, "").replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([A-Za-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) { const top = stack.pop(); if (top !== name) return "</" + name + "> closes <" + top + ">"; }
    else stack.push(name);
  }
  return stack.length ? "unclosed: " + stack.join(",") : "";
}
assert.equal(balanced(svg), "");
assert.equal((svg.match(/</g) || []).length, (svg.match(/>/g) || []).length, "no stray angle brackets");
// poché: the wall and the column (not the window's frame, not the table, not the stair, not the
// upper storey's column); the brick wall hatched, the concrete column black, outlines drawn apart
const poche = [...svg.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]).sort();
assert.deepEqual(poche, ["column", "wall"]);
assert.match(svg, /class="poche" data-kind="wall" data-mat="tugla" d="M[^"]+Z M[^"]+Z" fill="url\(#hatch-tugla\)" fill-rule="evenodd" stroke="none"/, "the ring: outline and hole in one path, hatched");
assert.match(svg, /class="poche" data-kind="column" data-mat="betonarme"[^>]* fill="#000"/);
assert.match(svg, /class="poche-edge"[^>]*stroke-width="1"/, "outline 2 x 0,5 under the fill (0,5 shows)");
assert.match(svg, /<pattern id="hatch-tugla" patternUnits="userSpaceOnUse" width="1.2"/, "hatch spacing on paper");
assert.match(svg, /class="legend"[\s\S]*?>Betonarme<[\s\S]*?>Tuğla duvar</);
// the window: the wall opened, the reveals, the frame band, the glass, the sill, two jambs
assert.equal((svg.match(/class="window"/g) || []).length, 2);
assert.equal((svg.match(/class="window-face"/g) || []).length, 2);
assert.equal((svg.match(/class="window-glass"[^>]*stroke-width="0.13"/g) || []).length, 1);
assert.equal((svg.match(/class="window-sill"/g) || []).length, 1);
assert.equal((svg.match(/class="opening-mask"/g) || []).length, 2);
assert.equal((svg.match(/class="jamb"/g) || []).length, 4);
// the door: a leaf and a quarter circle of its width (90 - 2 x 5 frame = 80 cm = 8 mm at 1:100)
assert.match(svg, /class="door-leaf"/);
const arc = svg.match(/class="door-swing" d="M([\d.]+) ([\d.]+) A([\d.]+) ([\d.]+) 0 0 [01] ([\d.]+) ([\d.]+)"/);
assert.ok(arc, "an arc for the door"); near(Number(arc[3]), 8);
near(Math.hypot(arc[1] - arc[5], arc[2] - arc[6]), 8 * Math.SQRT2, 1e-2);
// below the cut: the table's outline (thin), the window's sill and frame are not drawn as poché
assert.match(svg, /class="furniture"[^>]*stroke-width="0.13"/);
// the room: name, area, its own level; a white plate under the text (the halo), each text once
assert.match(svg, /class="room-name"[^>]*>Salon<\/text>/);
assert.match(svg, /class="room-name"[^>]*font-size="3.5"|font-size="3.5"[^>]*class="room-name"/);
assert.match(svg, />A=77,88 m²<\/text>/);
assert.match(svg, /<rect class="halo"[^>]*fill="#fff" stroke="none"\/><text[^>]*>Salon<\/text>/); assert.equal(svg.match(/>Salon<\/text>/g).length, 1);
// dimensions in centimetres at 1/100 (the scene is in metres): the overall 1025 and 825, the window
// 120 wide (and 120 high under it) on the south face, the chain through the room 25 | 975 | 25
assert.match(svg, /class="dim-text"[^>]*>1025<\/text>/);
assert.match(svg, /class="dim-text"[^>]*>825<\/text>/);
assert.match(svg, /class="dim-text"[^>]*>975<\/text>/);
assert.match(svg, /class="dim-text"[^>]*>25<\/text>/);
assert.match(svg, /class="dim-text"[^>]*>120<\/text>/, "the window's width on the facade chain");
assert.match(svg, /class="dim-height"[^>]*>120<\/text>/, "and its height under it");
assert.match(svg, /class="dim-openings"/);
assert.match(svg, /class="dim-room"/, "a chain through the room");
assert.match(svg, /class="dim-tick"[^>]*stroke-width="0.35"/);
assert.match(svg, />1\. Ölçüler cm, kotlar m'dir\.<\/text>/);
// no slivers: nothing under 5 cm on any chain, every figure a whole (or half) centimetre
const figs = [...svg.matchAll(/class="dim-text"[^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
assert.ok(figs.length > 5);
for (const f of figs) { assert.match(f, /^\d+⁵?$/, "a cm figure: " + f); assert.ok(parseInt(f, 10) >= 5, "a sliver: " + f); }
// one chain of a kind per side: no two equal chains on one side
const chains = [...svg.matchAll(/<line class="(dim-openings|dim-walls|dim-overall)" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)].map(m => m.slice(1).join(","));
assert.equal(new Set(chains).size, chains.length);
// the first chain 12 mm from the building, then 7,5 mm out
const south = [...svg.matchAll(/<line class="dim-(openings|overall)" x1="[\d.]+" y1="([\d.]+)"/g)].map(m => Number(m[2])).sort((a, b) => b - a);
near(south[0] - south.find(y => y < south[0] - 1), 7.5, 1e-6);
// the beam on the wall is not drawn; the one across the room is, dashed, only where it is over the room
const over = [...svg.matchAll(/<line class="above" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
assert.ok(over.length >= 2);
for (const [x1, , x2] of over) assert.ok(Math.abs(x1 - x2) < 1e-6, "only the beam along y (across the room) is drawn");
assert.match(svg, /class="above" stroke-dasharray="2 1"/);
// the stair: no poché, treads seen below the cut, the rest dashed, the break, the walking line with its
// start and arrow, UP, the riser numbers below the cut (1-6 of 17), the note
assert.match(svg, /<g class="stair" data-mode="here">/);
assert.ok((svg.match(/class="stair-tread"/g) || []).length >= 6);
assert.ok((svg.match(/class="stair-over"/g) || []).length >= 6);
assert.equal((svg.match(/class="stair-break"/g) || []).length, 2);
assert.match(svg, /class="stair-walk"[\s\S]*?class="stair-start"[\s\S]*?class="stair-arrow"/);
assert.match(svg, /class="stair-label"[^>]*>ÇIKIŞ<\/text>/);
const nos = [...svg.matchAll(/class="stair-no"[^>]*>(\d+)<\/text>/g)].map(m => Number(m[1])).sort((a, b) => a - b);
assert.deepEqual(nos, [1, 2, 3, 4, 5, 6]);
assert.match(svg, /class="stair-note"[^>]*>17 × 17,6 \/ 28<\/text>/);
// section lines A-A (along the stair) and B-B, heavy ends, letters 5 mm
assert.equal((svg.match(/class="section-name"[^>]*>A<\/text>/g) || []).length, 2);
assert.equal((svg.match(/class="section-name"[^>]*>B<\/text>/g) || []).length, 2);
assert.match(svg, /class="section-name" text-anchor="middle" font-weight="700"[^>]*>A</);
assert.equal((svg.match(/class="section-end"[^>]*stroke-width="0.7"/g) || []).length, 4);
// grid lines: dash-dot, a bubble at each end, the names (the unnamed tape guide is not drawn)
assert.equal((svg.match(/class="axis-line"/g) || []).length, 2);
assert.equal((svg.match(/class="axis-bubble"/g) || []).length, 4);
assert.match(svg, /class="axis-name"[^>]*>1<\/text>/);
assert.match(svg, /class="axis-name"[^>]*>A<\/text>/);
// level, north, scale bar, title block (antet) and the drawing's title
assert.match(svg, /class="level-text"[^>]*>±0,00<\/text>/);
assert.match(svg, /class="north"[^>]*>[\s\S]*?rotate\(30\)[\s\S]*?>K<\/text>/);
assert.match(svg, /class="scale-bar"/);
assert.match(svg, /class="antet"[\s\S]*?width="185" height="50"/);
for (const t of ["Proje", "Pafta adı", "Pafta no", "Ölçek", "Kağıt", "Tarih", "Çizen"]) assert.match(svg, new RegExp(`class="antet-cap">${t}</text>`));
assert.match(svg, /class="antet-value"[^>]*>1\/100<\/text>/); assert.match(svg, />A3<\/text>/); assert.match(svg, />24\.12\.2026<\/text>/);
assert.match(svg, />Konut<\/text>/); assert.match(svg, /class="antet-value"[^>]*>ZEMİN KAT PLANI<\/text>/); assert.match(svg, />E\. Cakir<\/text>/);
assert.match(svg, /class="drawing-name"[^>]*>ZEMİN KAT PLANI<\/text>/); assert.match(svg, /class="drawing-scale">Ö: 1\/100<\/text>/);
assert.doesNotMatch(svg, /[âîû]/, "no circumflex letters");
// the drawing sits in the middle of the drawing area: the ring 1025 cm = 102,5 mm wide at 1:100
const ringPts = [...svg.match(/class="poche" data-kind="wall" data-mat="\w+" d="([^"]+)"/)[1].matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
const rb = bbox(ringPts);
near(rb.hi[0] - rb.lo[0], 102.5, 1e-2); near(rb.hi[1] - rb.lo[1], 82.5, 1e-2);

// 3. the upper storey: its column only, at +3,00; English, 1/50 on A2: the 1/50 pens, the stair from
// below seen through the void (all its treads, DN), the roof's eave dashed
const up = planSVG(scene, { storeyId: K1.id, scale: 50, paper: "A2", lang: "en", rooms: [{ name: "Hall", area: 12.5, at: [300, 200] }] });
assert.match(up, /width="594mm" height="420mm" viewBox="0 0 594 420"/);
assert.deepEqual([...up.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]), ["column"]);
assert.match(up, />\+3\.00<\/text>/); assert.match(up, />A=12\.50 m²<\/text>/); assert.match(up, />N<\/text>/); assert.match(up, />1\/50<\/text>/);
assert.match(up, /class="dim-text"[^>]*>30<\/text>/, "the column's own size, in cm");
assert.match(up, /class="poche-edge"[^>]*stroke-width="1.4"/, "0,7 pen at 1/50");
assert.match(up, /<g class="stair" data-mode="below">/);
assert.doesNotMatch(up, /class="stair-over"|class="stair-break"/);
assert.equal((up.match(/class="stair-no"/g) || []).length, 15, "every tread seen from above (17 risers: 8 treads, the landing, 7 treads)");
assert.match(up, /class="stair-label"[^>]*>DN<\/text>/);
assert.equal((up.match(/class="eave"/g) || []).length, 1);
assert.match(up, /class="eave-label"[^>]*>eaves<\/text>/);
assert.match(up, />1\. Dimensions in cm, levels in m\.<\/text>/);
assert.equal(balanced(up), "");
const upTr = planSVG(scene, { storeyId: K1.id, lang: "tr" });
assert.match(upTr, /class="stair-label"[^>]*>İNİŞ<\/text>/); assert.match(upTr, />saçak<\/text>/); assert.match(upTr, />1\. KAT PLANI<\/text>/);
// a cut above everything on the ground floor: no poché, the walls seen from above in thin lines
const high = planSVG(scene, { storeyId: G.id, cutZ: 400 });
assert.doesNotMatch(high, /class="poche"/);
assert.match(high, /class="below"/);
// hidden things are left out; centimetres for a scene in cm
const noCol = planSVG({ ...scene, unit: "cm" }, { storeyId: G.id, hiddenIds: new Set([column.id]) });
assert.deepEqual([...noCol.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]), ["wall"]);
assert.match(noCol, /class="dim-text"[^>]*>1025<\/text>/);
// metres when asked for (and by default on site plans)
assert.match(planSVG(scene, { storeyId: G.id, dimUnit: "m" }), /class="dim-text"[^>]*>10,25<\/text>/);
assert.match(planSVG(scene, { storeyId: G.id, scale: 500 }), /class="dim-text"[^>]*>10,25<\/text>/);
// sections given by the caller (and none when the list is empty)
const sec = planSVG(scene, { storeyId: G.id, sections: [{ name: "C", a: [0, 400], b: [1000, 400], look: [0, 1] }] });
assert.equal((sec.match(/class="section-name"[^>]*>C<\/text>/g) || []).length, 2);
assert.doesNotMatch(sec, /class="section-name"[^>]*>A<\/text>/);
assert.doesNotMatch(planSVG(scene, { storeyId: G.id, sections: [] }), /class="section-name"/);
// 4. a clash: a column standing in the window is drawn over it, ringed red, and reported
const inWin = obj("column", "Kolon 3", { recipe: colR, mesh: R.make(colR), pos: [500, 0, 0], parent: G.id });
let clashes = null;
const cl = planSVG({ ...scene, objects: [...scene.objects, inWin] }, { storeyId: G.id, onWarn: (l) => { clashes = l; } });
assert.equal(clashes.length, 1);
assert.equal(clashes[0].type, "clash"); assert.equal(clashes[0].guest, win[0].id); assert.equal(clashes[0].other, inWin.id);
assert.equal(clashes[0].otherName, "Kolon 3");
assert.match(cl, /<g class="cut-over">[\s\S]*?data-kind="column"/, "the column drawn over the opened wall");
assert.match(cl, /<g class="clash" stroke="#d00"[^>]*><circle class="clash-mark"/);
assert.match(cl, /Kırmızı daire/);
assert.equal(balanced(cl), "");
// the whole scene: both storeys' things, cut at 1,20 over the lowest level
const whole = planSVG(scene, { storeyId: null });
assert.deepEqual([...whole.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]).sort(), ["column", "wall"]);

// 5. a brick house 800 x 600 (walls 20, tiled inside, rendered outside): doors with each leaf, the
// sanitary and kitchen fixtures, a lintel and rebar cut by the plane (never drawn); 1/100, then 1/50
const S2 = obj("storey", "Zemin", { elevation: 0, height: 300 });
const ringR = { type: "wall", params: { path: [[0, 0], [800, 0], [800, 600], [0, 600]], closed: true, thickness: 20, height: 280, material: "tugla_yatay", finishIn: "kaba,seramik", finishOut: "kaba,ince,boya", outSide: "right" } };
const ring = obj("wall", "Duvar", { recipe: ringR, mesh: R.make(ringR), parent: S2.id });
const hosted = (kind, type, params, pos, rot) => {
  const p = L.paramsOf(type, params);
  const g = obj(kind, kind, { pos, rot: [0, 0, rot], recipe: { type, params: p }, host: ring.id, parent: S2.id,
    void: { poly: [[-p.width / 2, 0], [p.width / 2, 0], [p.width / 2, p.height], [-p.width / 2, p.height]], depth: 20 } });
  return [g, ...L.make(type, p).map(x => obj("shape", x.part, { pos, rot: [0, 0, rot], mesh: x.mesh, parent: g.id, part: x.part }))];
};
const dDouble = hosted("door", "door", { width: 140, depth: 20, leaf: "double" }, [200, 0, 0], 0);
const dSlide = hosted("door", "door", { width: 90, depth: 20, leaf: "sliding", hinge: "right" }, [500, 0, 0], 0);
const dSingle = hosted("door", "door", { width: 90, depth: 20 }, [800, 300, 0], 90);
const fixture = (type, pos, rot = 0) => {
  const f = obj("furniture", type, { pos, rot: [0, 0, rot], parent: S2.id, recipe: { type, params: L.paramsOf(type) } });
  return [f, ...L.make(type).map(x => obj("shape", x.part, { pos, rot: [0, 0, rot], mesh: x.mesh, parent: f.id, part: x.part }))];
};
const fixtures = [fixture("wc", [80, 550, 0]), fixture("basin", [180, 565, 0]), fixture("shower", [330, 540, 0]), fixture("bath", [600, 550, 0]),
  fixture("sink", [200, 300, 0]), fixture("hob", [320, 300, 0])].flat();
const lintel = obj("lintel", "Lento", { pos: [400, 300, 0], mesh: M.box(100, 20, 300), parent: S2.id });
const rebar = obj("rebar", "Donati", { pos: [400, 200, 0], mesh: M.box(100, 20, 300), parent: S2.id });
const house2 = { unit: "cm", objects: [S2, ring, ...dDouble, ...dSlide, ...dSingle, ...fixtures, lintel, rebar] };
const h100 = planSVG(house2, { storeyId: S2.id });
assert.equal(balanced(h100), "");
// only the wall is cut: not the lintel, not the rebar, not the fixtures' parts; brick hatched at 45 degrees
assert.deepEqual([...h100.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]), ["wall"]);
assert.match(h100, /class="poche" data-kind="wall" data-mat="tugla"[^>]* fill="url\(#hatch-tugla\)"/);
assert.match(h100, /<pattern id="hatch-tugla"[^>]*patternTransform="rotate\(45\)"><rect[^>]*\/><line [^>]*\/><\/pattern>/, "one line, turned 45 degrees");
assert.match(h100, /class="legend-text"[^>]*>Yatay delikli tuğla</);
assert.doesNotMatch(h100, /class="layers"|class="legend-layer"/, "no layers at 1/100");
// doors: a frame (kasa) at each jamb of each; two leaves and two arcs for the double one, one for the
// single, none for the sliding one: its leaf beside the opening and an arrow
assert.equal((h100.match(/class="door-frame"/g) || []).length, 6);
assert.equal((h100.match(/class="door-leaf"/g) || []).length, 3);
assert.equal((h100.match(/class="door-swing"/g) || []).length, 3);
const arcsR = [...h100.matchAll(/class="door-swing" d="M[\d. ]+A([\d.]+) /g)].map(m => Number(m[1])).sort((a, b) => a - b);
near(arcsR[0], 6.5); near(arcsR[1], 6.5); near(arcsR[2], 8);   // (140 - 2 x 5) / 2 = 65 cm, 90 - 2 x 5 = 80 cm
assert.equal((h100.match(/class="door-slide"/g) || []).length, 1);
assert.equal((h100.match(/class="door-slide-arrow"/g) || []).length, 1);
assert.match(h100, /class="door-slide-head" data-dir="1"/, "hinge right: it slides open to +x");
const slideOnly = planSVG({ ...house2, objects: [S2, ring, ...dSlide] }, { storeyId: S2.id });
assert.doesNotMatch(slideOnly, /class="door-swing"|class="door-leaf"/, "a sliding door has no arc");
assert.match(slideOnly, /class="door-slide"[\s\S]*?class="door-slide-arrow"[\s\S]*?class="door-slide-head"/);
// the sliding leaf lies on the inner face (+y, into the room) and beside the opening on the +x side
{
  const pts = slideOnly.match(/class="door-slide" points="([^"]+)"/)[1].split(" ").map(q => q.split(",").map(Number));
  const jam = [...slideOnly.matchAll(/<line class="jamb" x1="([\d.]+)" y1="([\d.]+)"/g)].map(m => [Number(m[1]), Number(m[2])]);
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), jx = Math.max(...jam.map(q => q[0])), jy = Math.min(...jam.map(q => q[1]));
  near(Math.min(...xs), jx, 1e-3); near(Math.max(...xs) - Math.min(...xs), 7.9, 1e-3);   // 90 - 2 x 5 - 1 = 79 cm
  assert.ok(Math.max(...ys) < jy, "above the wall on the paper: inside the room");
}
// fixtures: their plan symbols in thin lines, not the edges of their parts
assert.match(h100, /<g class="fixtures" stroke-width="0.13">/);
assert.doesNotMatch(h100, /class="furniture"/);
for (const t of ["wc", "basin", "shower", "bath", "sink", "hob"]) assert.match(h100, new RegExp(`<g class="fx-${t}" data-id="furniture\\d+" transform="translate`));
const fx = (t) => h100.match(new RegExp(`<g class="fx-${t}"[^>]*>([\\s\\S]*?)</g>`))[1];
assert.match(fx("wc"), /<rect class="fx-cistern"[\s\S]*<ellipse class="fx-bowl"/, "the cistern, the long bowl");
{ const e = fx("wc").match(/<ellipse class="fx-bowl" cx="[-\d.]+" cy="[-\d.]+" rx="([\d.]+)" ry="([\d.]+)"/); assert.ok(Number(e[2]) > Number(e[1]) * 1.2, "the bowl longer than wide"); }
// the cistern at the back (+y in the model: up on the paper, before the turn)
{ const r = fx("wc").match(/<rect class="fx-cistern" x="[-\d.]+" y="([-\d.]+)" width="[\d.]+" height="([\d.]+)"/); near(Number(r[1]), -3.5, 1e-3); }
assert.match(fx("basin"), /<rect [^>]*rx=[\s\S]*<ellipse class="fx-bowl"[\s\S]*<circle class="fx-tap"[^>]*fill="#000"/);
assert.equal((fx("shower").match(/<line /g) || []).length, 2, "both diagonals");
assert.match(fx("shower"), /<rect [\s\S]*<circle class="fx-drain"/);
assert.match(fx("bath"), /<rect [^>]*\/><rect class="fx-tub"[^>]*rx="[\d.]+"[\s\S]*<circle class="fx-drain"/);
assert.equal((fx("sink").match(/<rect class="fx-bowl"[^>]*rx=/g) || []).length, 2, "two rounded bowls");
assert.match(fx("sink"), /class="fx-drainer"/);
const burners = [...fx("hob").matchAll(/<circle class="fx-burner" [^>]*r="([\d.]+)"/g)].map(m => Number(m[1])).sort((a, b) => a - b);
assert.equal(burners.length, 4); assert.ok(burners[0] === burners[1] && burners[2] === burners[3] && burners[2] > burners[1], "two small, two large");
// turned with the fixture
assert.match(planSVG({ ...house2, objects: [S2, ring, ...fixture("wc", [400, 300, 0], 90)] }, { storeyId: S2.id }), /<g class="fx-wc"[^>]*rotate\(-90\)">/);
// a fixture's sizes from its params
const wideBath = fixture("bath", [400, 300, 0]); wideBath[0].recipe.params = { ...wideBath[0].recipe.params, width: 150 };
const wb = planSVG({ ...house2, objects: [S2, ring, ...wideBath] }, { storeyId: S2.id }).match(/<g class="fx-bath"[^>]*><rect x="([-\d.]+)" y="[-\d.]+" width="([\d.]+)"/);
near(Number(wb[2]), 15); near(Number(wb[1]), -7.5);
// 1/50: the layers on both faces, the finished face heavy, the layer lines thin, the tiles' joints
const h50 = planSVG(house2, { storeyId: S2.id, scale: 50, paper: "A2" });
assert.equal(balanced(h50), "");
assert.match(h50, /<g class="layers">/);
assert.ok((h50.match(/class="layer-face"/g) || []).length >= 8);
assert.ok((h50.match(/class="layer-mark"/g) || []).length >= 10, "seramik: short ticks across its band");
assert.match(h50, /class="poche-edge"[^>]*stroke-width="0.36"/, "the core's outline thin under the layers");
for (const key of ["kaba", "ince", "seramik"]) assert.match(h50, new RegExp(`class="legend-layer" data-layer="${key}"`));
assert.doesNotMatch(h50, /data-layer="boya"/, "paint is not drawn");
assert.match(h50, />Kaba sıva 2 cm</); assert.match(h50, />Seramik \(fayans\) 1 cm</);
{
  // the south wall: its core 20 cm (4 mm at 1/50); inside kaba 2 + seramik 1, the line between them
  // 0,4 mm in from the core, the finished face 0,6 mm + half its pen; outside kaba 2 + ince 0,5 (the line
  // between them too close to draw), the face 0,5 mm + half its pen out
  const ring50 = h50.match(/class="poche" data-kind="wall"[^>]* d="([^"]+)"/)[1].split("Z").filter(s => s.trim()).map(s => [...s.matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]));
  const [outer, inner] = ring50.map(bbox).sort((a, b) => (b.hi[0] - b.lo[0]) - (a.hi[0] - a.lo[0]));
  const ysOf = (cls) => [...h50.matchAll(new RegExp(`<line class="${cls}" x1="([\\d.]+)" y1="([\\d.]+)" x2="([\\d.]+)" y2="([\\d.]+)"`, "g"))].filter(m => Math.abs(Number(m[2]) - Number(m[4])) < 1e-6 && Math.abs(Number(m[1]) - Number(m[3])) > 5).map(m => Number(m[2]));
  const has = (list, y) => list.some(v => Math.abs(v - y) < 2e-3);
  near(outer.hi[1] - inner.hi[1], 4, 1e-3);
  assert.ok(has(ysOf("layer"), inner.hi[1] - 0.4), "kaba | seramik inside");
  assert.ok(has(ysOf("layer-face"), inner.hi[1] - 0.6 - 0.35), "the finished face inside");
  assert.ok(has(ysOf("layer-face"), outer.hi[1] + 0.5 + 0.35), "the finished face outside");
  assert.ok(!has(ysOf("layer"), outer.hi[1] + 0.4), "kaba | ince: 1 mm apart at 1/50 paper, one line");
}
// a wall saved without finishes reads as plastered and painted inside (kaba, alçı, saten) on both faces
const bare = planSVG({ ...house2, objects: [S2, { ...ring, recipe: { type: "wall", params: { ...ringR.params, finishIn: undefined, finishOut: undefined, outSide: undefined } } }] }, { storeyId: S2.id, scale: 50 });
for (const key of ["kaba", "alci", "saten"]) assert.match(bare, new RegExp(`data-layer="${key}"`));
assert.doesNotMatch(bare, /data-layer="(seramik|ince)"/);
// the hatch of each wall material: gazbeton dots, bims and briket crossed, betonarme solid
const matFill = (material) => planSVG({ ...house2, objects: [S2, { ...ring, recipe: { type: "wall", params: { ...ringR.params, material } } }] }, { storeyId: S2.id }).match(/class="poche" data-kind="wall" data-mat="(\w+)"[^>]* fill="([^"]+)"/).slice(1).join(" ");
assert.equal(matFill("gazbeton"), "gazbeton url(#hatch-gazbeton)");
assert.equal(matFill("bims"), "bims url(#hatch-bims)");
assert.equal(matFill("briket"), "bims url(#hatch-bims)");
assert.equal(matFill("tugla_dolu"), "tugla url(#hatch-tugla)");
assert.equal(matFill("betonarme"), "betonarme #000");
assert.match(h100, /<pattern id="hatch-gazbeton"[^>]*><rect[^>]*\/><circle /);
assert.match(h100, /<pattern id="hatch-bims"[^>]*patternTransform="rotate\(45\)"><rect[^>]*\/><line [^>]*\/><line [^>]*\/><\/pattern>/);

// 6. the stair's text: UP / DOWN and its note never on each other, on a figure of a dimension chain or
// on a room's label; on the floor above, inside the stair (a room's label put right on the stair moves)
// the boxes of the text on the sheet (paper mm): [x0, y0, x1, y1, class, text]
function textBoxes(s) {
  const out = [];
  for (const m of s.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const at = m[1], t = m[2];
    if (/class="halo"/.test(at) || !t) continue;
    const num = (re, d = 0) => { const x = at.match(re); return x ? Number(x[1]) : d; };
    const size = num(/font-size="([\d.]+)"/), cls = (at.match(/class="([^"]+)"/) || [])[1] || "";
    const tr = at.match(/transform="translate\(([-\d.]+) ([-\d.]+)\)(?: rotate\(([-\d.]+)\))?"/);
    const x = tr ? Number(tr[1]) : num(/(?:^| )x="([-\d.]+)"/), y = tr ? Number(tr[2]) : num(/(?:^| )y="([-\d.]+)"/), ang = tr && tr[3] ? Number(tr[3]) : 0;
    const w = t.length * size * 0.56, anchor = (at.match(/text-anchor="(\w+)"/) || [])[1] || "start", dy = num(/ dy="([-\d.]+)"/);
    const x0 = anchor === "middle" ? -w / 2 : anchor === "end" ? -w : 0;
    const corners = [[x0, dy - size * 0.72], [x0 + w, dy - size * 0.72], [x0 + w, dy + size * 0.05], [x0, dy + size * 0.05]].map(([u, v]) => {
      const a = ang * Math.PI / 180; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
    });
    const bx = bbox(corners);
    out.push([bx.lo[0], bx.lo[1], bx.hi[0], bx.hi[1], cls, t]);
  }
  return out;
}
const hit = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
function stairTextClear(s, msg) {
  const tb = textBoxes(s), st = tb.filter(b => b[4] === "stair-label" || b[4] === "stair-note");
  const others = tb.filter(b => /^(dim-text|dim-height|room-name|room-area|room-finish|level-text|stair-no)$/.test(b[4]));
  assert.ok(st.length >= 1, msg + ": the stair's text");
  for (let i = 0; i < st.length; i++) {
    for (let j = i + 1; j < st.length; j++) assert.ok(!hit(st[i], st[j]), `${msg}: ${st[i][5]} on ${st[j][5]}`);
    for (const o of others) assert.ok(!hit(st[i], o), `${msg}: ${st[i][5]} on ${o[4]} ${o[5]}`);
  }
  return st;
}
// the hall right on the stair, a room beside it
const busy = [{ name: "Hol", area: 12.4, at: [850, 620] }, { name: "Salon", area: 50.2, at: [400, 400] }];
for (const [sid, sc, paper] of [[G.id, 100, "A3"], [K1.id, 100, "A3"], [K1.id, 50, "A2"], [G.id, 50, "A2"]]) {
  const s = planSVG(scene, { storeyId: sid, scale: sc, paper, rooms: busy, lang: "tr" });
  const st = stairTextClear(s, `${sid} 1/${sc}`);
  assert.match(s, /class="stair-note"[^>]*>17 × 17,6 \/ 28<\/text>/, "the note fits on this stair");
  if (sid === K1.id) {
    // inside the stair: its treads' extent on the sheet
    const tr = [...s.matchAll(/<line class="stair-tread" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)].flatMap(m => [[+m[1], +m[2]], [+m[3], +m[4]]]), fb = bbox(tr);
    for (const b of st) assert.ok(b[0] >= fb.lo[0] - 0.3 && b[2] <= fb.hi[0] + 0.3 && b[1] >= fb.lo[1] - 0.6 && b[3] <= fb.hi[1] + 0.6, `${b[5]} inside the stair`);
  }
}

// 7. railings: a handrail on the stair (its child) drawn on the ground floor, a guard round the well on
// the first floor (a double thin line); never poché; a helper named "__..." never drawn
const hand = obj("railing", "Küpeşte", { parent: stair.id, pos: [750, 575, 90], mesh: M.box(5, 250, 5) });
const guard = obj("railing", "Korkuluk", { parent: K1.id, pos: [850, 780, 300], mesh: M.box(200, 5, 100) });
const helper = obj("column", "__kesici", { recipe: colR, mesh: R.make(colR), pos: [150, 150, 0], parent: G.id });
const helperChild = obj("shape", "parca", { mesh: M.box(40, 40, 200), pos: [150, 600, 0], parent: helper.id });
const sceneR = { ...scene, objects: [...scene.objects, hand, guard, helper, helperChild] };
const railsOf = (s) => [...s.matchAll(/<line class="railing" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)" stroke-width="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
const gR = planSVG(sceneR, { storeyId: G.id }), kR = planSVG(sceneR, { storeyId: K1.id });
assert.equal(balanced(gR), ""); assert.equal(balanced(kR), "");
assert.deepEqual([...gR.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]).sort(), ["column", "wall"], "no poché for the railing, nothing of the helper");
assert.equal(railsOf(gR).length, 4, "the handrail's outline from above");
for (const l of railsOf(gR)) assert.equal(l[4], 0.13, "thin");
{
  const ls = railsOf(kR), long = ls.filter(l => Math.abs(Math.hypot(l[2] - l[0], l[3] - l[1]) - 20) < 1e-3);
  assert.equal(long.length, 2, "the guard: two long lines");
  near(Math.abs(long[0][1] - long[1][1]), 0.5, 1e-3); near(long[0][1], long[0][3]);
  assert.equal(ls.length, 4, "the stair's handrail not on the floor above");
}
assert.equal(railsOf(planSVG(scene, { storeyId: G.id })).length, 0);

// 8. the well in the first floor: a slab with a hole over the stair and past it; the hole's edge heavy,
// the cross over the part of the hole the stair is not seen through (none where it is)
const holed = (hole) => {
  const v = [], f0 = [];
  for (const l of [[[0, 0], [1000, 0], [1000, 800], [0, 800]], hole]) f0.push(l.map(([x, y]) => { v.push([x, y, 0]); return v.length - 1; }));
  return obj("slab", "Doseme", { parent: K1.id, pos: [0, 0, 285], mesh: M.pushPull({ v, f: [f0] }, 0, 15).mesh });
};
const wellOf = (hole) => planSVG({ ...scene, objects: [...scene.objects, holed(hole)] }, { storeyId: K1.id });
const w1 = wellOf([[750, 450], [750, 774], [950, 774], [950, 450]]);
assert.equal((w1.match(/class="well-edge"[^>]*stroke-width="0.35"/g) || []).length, 4, "the hole's four edges, heavy");
assert.doesNotMatch(w1, /class="well-cross"/, "the stair fills the hole: no cross");
assert.equal((w1.match(/class="stair-no"/g) || []).length, 15, "the stair seen through the hole");
const w2 = wellOf([[750, 300], [750, 774], [950, 774], [950, 300]]);
const cross = [...w2.matchAll(/<line class="well-cross" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(m => m.slice(1).map(Number));
assert.equal(cross.length, 2, "a cross over the 150 cm of the hole past the stair");
for (const [x1, y1, x2, y2] of cross) { near(Math.abs(x2 - x1), 20, 1e-3); near(Math.abs(y2 - y1), 15, 1e-3); }
stairTextClear(w2, "with the well");

// 9. a U stair with a gap between its flights (stairPlan's gap; where recipes do not know it yet, the
// second flight moved by hand): both flights, the landing whole across the gap, the walking line up the
// middle of each flight
const knowsGap = R.stairPlan({ rise: 300, width: 100, shape: "U", gap: 0 }).flights[1][2] < R.stairPlan({ rise: 300, width: 100, shape: "U", gap: 15 }).flights[1][2];
const gapPlan = (p) => {
  const sp = R.stairPlan(p), gap = Number(p.gap) || 0;
  if (knowsGap || !gap) return sp;
  return { ...sp, flights: sp.flights.map((f, i) => (i === 1 ? [f[0], f[1], f[2] + gap, f[3] + gap] : f)), footprint: sp.footprint.map(([x, y]) => [x > 49 ? x + gap : x, y]) };
};
for (const [sid, gap] of [[K1.id, 15], [K1.id, 0], [G.id, 15]]) {
  const st2 = { ...stair, recipe: { type: "stairs", params: { ...stairR.params, gap } } };
  const s = planSVG({ ...scene, objects: scene.objects.map(o => (o === stair ? st2 : o)) }, { storeyId: sid, scale: 50, paper: "A2", stairPlan: gapPlan });
  assert.equal(balanced(s), "");
  const walk = s.match(/class="stair-walk" points="([^"]+)"/)[1].split(" ").map(q => q.split(",").map(Number)), xs = walk.map(q => q[0]);
  if (sid === G.id) { assert.equal((s.match(/class="stair-break"/g) || []).length, 2); continue; }
  assert.equal((s.match(/class="stair-no"/g) || []).length, 15, "every tread of both flights");
  near(Math.max(...xs) - Math.min(...xs), (100 + gap) * 0.2, 1e-3);
  const tread = [...s.matchAll(/<line class="stair-tread" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
  const tx = tread.flatMap(l => [l[0], l[2]]);
  near(Math.max(...tx) - Math.min(...tx), (200 + gap) * 0.2, 1e-3);
  // the walking line's second leg in the middle of the second flight
  near(Math.max(...xs), Math.max(...tx) - 10, 1e-3);
  // the landing's far edge in one line across both flights and the gap
  assert.ok(tread.some(l => Math.abs(l[1] - l[3]) < 1e-6 && Math.abs(Math.abs(l[2] - l[0]) - (200 + gap) * 0.2) < 1e-3), "the landing whole");
  // and no line between the flights across the landing
  const ly = Math.min(...tread.map(l => Math.min(l[1], l[3])));
  assert.ok(!tread.some(l => Math.abs(l[0] - l[2]) < 1e-6 && Math.min(l[1], l[3]) < ly + 1e-6 && l[0] > Math.min(...tx) + 1 && l[0] < Math.max(...tx) - 1), "the landing is not split");
}

// 10. the example house: the building and all its chains inside the frame on both storeys, every chain adding
// up to the overall size, the same on both; no tick inside a window or a door; nothing of the site, nothing
// temporary; the same grid lines and section marks on both
{
  const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8"))), whole = [];
  const north0 = ex.objects.find(o => o.kind === "window" && Math.abs(SC.worldPoints({ ...o, mesh: { v: [[0, 0, 0]], f: [] } })[0][1] - 787.5) < 15);
  assert.ok(north0, "the house has a window in its north wall");
  const both = {};
  for (const sid of ["stg", "st1"]) {
    let w = null;
    const s = both[sid] = planSVG(ex, { storeyId: sid, scale: 100, paper: "A3", lang: "tr", onWarn: (l) => { w = l; } });
    assert.equal(balanced(s), ""); assert.deepEqual(w, [], sid + ": fits, no clash");
    const A = area("A3"), nums = (re) => [...s.matchAll(re)].map(m => m.slice(1).map(Number));
    const inside = (x, y, what) => assert.ok(x >= A.x0 && x <= A.x1 && y >= A.y0 && y <= A.y1, `${sid}: ${what} at ${x}, ${y} is off the sheet`);
    for (const m of s.matchAll(/class="poche" [^>]* d="([^"]+)"/g)) for (const q of m[1].matchAll(/([-\d.]+) ([-\d.]+)/g)) inside(Number(q[1]), Number(q[2]), "the building");
    for (const [x1, y1, x2, y2] of nums(/<line class="(?:dim-\w+|axis-line|section-end)" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)) { inside(x1, y1, "a chain"); inside(x2, y2, "a chain"); }
    for (const [x, y, r] of nums(/class="axis-bubble" cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"/g)) { inside(x - r, y - r, "a bubble"); inside(x + r, y + r, "a bubble"); }
    // the chains round the house, each with the figures between its line and the next element group
    const dims = s.match(/<g class="dimensions"[\s\S]*?<\/g>/)[0], parts = dims.split(/(?=<line class="dim-(?:openings|walls|overall)")/).slice(1);
    const val = (t) => parseInt(t, 10) + (t.includes("⁵") ? 0.5 : 0);
    const chains = parts.map(p => ({ cls: p.match(/class="(dim-\w+)"/)[1], x: p.match(/x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/).slice(1).map(Number), figs: [...p.matchAll(/class="dim-text"[^>]*>([^<]+)</g)].map(m => val(m[1])) }));
    assert.equal(chains.filter(c => c.cls === "dim-overall").length, 4);
    for (const c of chains) assert.equal(c.figs.reduce((a, x) => a + x, 0), Math.abs(c.x[0] - c.x[2]) < 0.01 ? 800 : 1000, `${sid}: ${c.cls} ${c.figs.join(" + ")}`);
    whole.push(chains.filter(c => c.cls === "dim-overall").flatMap(c => c.figs).sort().join());
    // the openings of the facade on this storey, and only those: their widths each once in its chain
    const jambs = ex.objects.filter(o => ["window", "door"].includes(o.kind) && SC.storeyOf(ex, o)?.id === sid).map(o => { const p = SC.worldPoints({ ...o, mesh: { v: [[-o.recipe.params.width / 2, 0, 0], [o.recipe.params.width / 2, 0, 0]], f: [] } }); return p.map(q => [Math.round(q[0]), Math.round(q[1])]); });
    const sides = { S: (p) => p[0][1] < 30 && p[1][1] < 30, N: (p) => p[0][1] > 770 && p[1][1] > 770, W: (p) => p[0][0] < 30 && p[1][0] < 30, E: (p) => p[0][0] > 970 && p[1][0] > 970 };
    const k = Number(s.match(/data-k="([\d.]+)"/)[1]), ox = Number(s.match(/data-ox="([-\d.]+)"/)[1]), oy = Number(s.match(/data-oy="([-\d.]+)"/)[1]);
    near(k, 0.1, 1e-9);
    const poche = [...s.matchAll(/class="poche" data-kind="column"[^>]* d="M([-\d.]+) ([-\d.]+)/g)].map(m => [(Number(m[1]) - ox) / k, (oy - Number(m[2])) / k]);
    assert.ok(poche.some(q => Math.abs(q[0]) < 31 && Math.abs(q[1]) < 31), "data-ox and data-oy: the model's origin on the paper");
    for (const c of parts) {
      const ticks = [...c.matchAll(/class="dim-tick" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].map(m => [(Number(m[1]) + Number(m[3])) / 2, (Number(m[2]) + Number(m[4])) / 2]).map(([x, y]) => [(x - ox) / k, (oy - y) / k]);
      const vert = Math.abs(ticks[0][0] - ticks[1][0]) < 1, side = vert ? (ticks[0][0] < 0 ? "W" : "E") : ticks[0][1] < 0 ? "S" : "N", a = vert ? 1 : 0;
      const mine = jambs.filter(sides[side]).map(p => [Math.min(p[0][a], p[1][a]), Math.max(p[0][a], p[1][a])]);
      for (const t of ticks) for (const [j0, j1] of mine) assert.ok(!(t[a] > j0 + 1 && t[a] < j1 - 1), `${sid} ${side}: a tick at ${t[a]} inside the opening ${j0}-${j1}`);
      if (/class="dim-openings"/.test(c)) {
        const at = mine.flat().concat([0, vert ? 800 : 1000]).sort((x, y) => x - y);
        assert.deepEqual(ticks.map(t => Math.round(t[a])).sort((x, y) => x - y), at, `${sid} ${side}: this facade's own openings, no other's`);
      }
    }
    assert.doesNotMatch(s, /class="site"/, "nothing of the site");
    // but the way in: the landing with its steps and its level, on the ground floor
    if (sid === "stg") { assert.ok((s.match(/<line class="entrance"/g) || []).length > 6, "landing and steps"); assert.match(s, />\+0,05</); } else assert.doesNotMatch(s, /class="entrance"/);
    // sizes run to faces: a thin inner wall that meets the facade has both of its own; a door's height is the list's
    if (sid === "stg") { assert.deepEqual(chains.find(c => c.cls === "dim-walls" && c.figs.includes(10)).figs.filter(x => x === 10).length, 1); assert.match(s, /class="dim-height"[^>]*>210</); assert.doesNotMatch(s, /class="dim-height"[^>]*>217</); assert.ok(s.includes("Kapı yüksekliği bitmiş döşemedendir (duvar boşluğu 7 cm fazla).")); }
    // no text is there twice at one place (a PDF's text layer)
    const seen = new Set(); for (const m of s.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) { const at = m[2] + "|" + (m[1].match(/transform="[^"]*"/) || m[1].match(/x="[^"]*" y="[^"]*"/))[0]; assert.ok(!seen.has(at), "twice: " + at); seen.add(at); }
    assert.equal((s.match(/class="axis-bubble"/g) || []).length, 12, "three axes each way, from the columns");
    assert.equal((s.match(/class="section-name"/g) || []).length, 4);
    assert.doesNotMatch(s, /data-mat="diger"/, "the bath's glass screen is not poché, nor is a downpipe");
    assert.match(s, /class="pipe"/, "the downpipes beside the wall");
  }
  assert.equal(whole[0], whole[1], "both storeys give the same overall size"); assert.equal(whole[0], "1000,1000,800,800");
  const mark = (s) => { const oy = Number(s.match(/data-oy="([-\d.]+)"/)[1]), ox = Number(s.match(/data-ox="([-\d.]+)"/)[1]); return [...s.matchAll(/class="section-line" x1="([-\d.]+)" y1="([-\d.]+)"/g)].map(m => [Math.round(m[1] - ox), Math.round(oy - m[2])].join()).join(" "); };
  assert.equal(mark(both.stg), mark(both.st1), "the same section marks on every storey");
  // the props under the slab, the lamps: nothing of them; the landing beam the cut only touches is not filled
  const objs = ex.objects.filter(o => o.kind !== "column" && o.kind !== "wall"), black = [...both.stg.matchAll(/class="poche" data-kind="(\w+)"/g)].map(m => m[1]);
  assert.ok(objs.length && !black.includes("beam"), "a beam touched by the plane (119 to 159, cut at 120) is seen, not cut");
  assert.match(both.stg, />İ\.K\. \+0,07\s+K\.K\. ±0,00</, "finished and structural level under the title");
  // the site on request: clipped to 3 m round the house, on the lowest storey only
  const env = planSVG(ex, { storeyId: "stg", site: true }), kk = 0.1, [ox, oy] = ["ox", "oy"].map(x => Number(env.match(new RegExp(`data-${x}="([-\\d.]+)"`))[1]));
  const site = [...env.matchAll(/<line class="site" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/g)].flatMap(m => [[(m[1] - ox) / kk, (oy - m[2]) / kk], [(m[3] - ox) / kk, (oy - m[4]) / kk]]);
  assert.ok(site.length > 10); for (const [x, y] of site) assert.ok(x > -301 && x < 1301 && y > -301 && y < 1101, `site line at ${x}, ${y}`);
  assert.doesNotMatch(planSVG(ex, { storeyId: "st1", site: true }), /class="site"/);
  // a sheet too small says so, with a paper that does
  let small = null; planSVG(ex, { storeyId: "stg", scale: 50, paper: "A4", onWarn: (l) => { small = l; } });
  assert.deepEqual(small, [{ type: "fit", suggest: { scale: null, paper: "A2" } }]);
  // a hedge is its own rectangle, not a circle 17 m wide
  const hedge = ex.objects.find(o => o.kind === "plant" && o.recipe.params.form === "hedge" && o.recipe.params.width > 1000), sym = plantSymbol(hedge, ex.objects.filter(o => o.parent === hedge.id));
  assert.equal(sym.length, 4); const hb = bbox(sym.map(x => x[0])); near(hb.hi[0] - hb.lo[0], 1700, 30); assert.ok(hb.hi[1] - hb.lo[1] < 150);
  // every class of line on the sheet has its role (sheetframe.js: what other programs read)
  for (const m of (both.stg + both.st1 + env + h50 + svg + cl).matchAll(/<(?:line|path|polyline|polygon|circle|rect|ellipse|text) class="([\w-]+)"/g)) assert.ok(ROLES[m[1]] || m[1] === "halo" || m[1] === "opening-mask", "no role: " + m[1]);
}

// a data URL for an <img>
const url = svgToDataURL(svg);
assert.ok(url.startsWith("data:image/svg+xml;charset=utf-8,%3C%3Fxml"));
assert.equal(decodeURIComponent(url.slice(url.indexOf(",") + 1)), svg);
if (process.env.PLAN_OUT) writeFileSync(process.env.PLAN_OUT, svg);
// figures keep off the grid lines where their piece has room, and a window's mark off its own sill (1/50 and 1/100)
{
  const { marks } = await import("../public/app/schedule.js"), ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {}), m = marks(ex, "tr"), st = ex.objects.filter(o => o.kind === "storey");
  for (const s of st) for (const [scale, paper] of [[100, "A3"], [50, "A2"]]) {
    const svg = planSVG(ex, { storeyId: s.id, scale, paper, marks: m }), at = (re) => [...svg.matchAll(re)].map(x => x.slice(1).map(Number));
    const sills = [...svg.matchAll(/class="window-sill" points="([^"]*)"/g)].map(x => x[1].split(" ").map(q => q.split(",").map(Number))), pm = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*class="opening-mark"[^>]*>P/g)].map(x => [Number(x[1]), Number(x[2]) - 0.8]);
    assert.ok(pm.length > 3 && sills.length > 3);
    for (const [x, y] of pm) for (const l of sills) { const xs = l.map(q => q[0]), ys = l.map(q => q[1]); assert.ok(!(x + 1.5 > Math.min(...xs) && x - 1.5 < Math.max(...xs) && y + 0.8 > Math.min(...ys) && y - 0.8 < Math.max(...ys)), `mark on a sill at 1/${scale}`); }
    const grid = at(/class="axis-line" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)"/g).filter(a => Math.abs(a[0] - a[2]) < 0.01).map(a => a[0]);
    for (const x of svg.matchAll(/<text x="([\d.]+)"[^>]*class="dim-text"[^>]*>(\d{3})</g)) if (Number(x[2]) > 150 && Number(x[2]) < 600) for (const g of grid) assert.ok(Math.abs(g - Number(x[1])) > 2, `${x[2]} on a grid line`);
  }
}
// a landing beam the cut runs through (bottom at 115, cut at 120): dashed, not a black bar; its column, which ends under it, is solid
{
  const lb = obj("beam", "Sahanlik kirisi", { recipe: { type: "beam", params: { path: [[0, 0], [0, 300]], width: 25, depth: 40 } }, pos: [600, 200, 115], parent: G.id });
  lb.mesh = R.make(lb.recipe);
  const z0 = Math.min(...lb.mesh.v.map(p => p[2])); lb.pos[2] = 115 - z0;
  const cr = { type: "column", params: { width: 30, depth: 30, height: 115 } }, lc = obj("column", "Sahanlik kolonu", { recipe: cr, mesh: R.make(cr), pos: [600, 215, 0], parent: G.id });
  const kinds = (list) => [...planSVG({ ...scene, objects: scene.objects.concat(list) }, { storeyId: G.id, scale: 100, paper: "A3" }).matchAll(/class="poche" data-kind="(\w+)"/g)].map(m => m[1]);
  const base = kinds([]), now = kinds([lb, lc]), n = (l, k) => l.filter(x => x === k).length;
  assert.equal(n(now, "beam"), 0, "the landing beam is not filled");
  assert.equal(n(now, "column"), n(base, "column") + 1, "the column under it is");
  assert.equal(n(kinds([lc]), "column"), n(base, "column"), "a low column that carries nothing stays as it was");
}
console.log("plansvg: ok");
