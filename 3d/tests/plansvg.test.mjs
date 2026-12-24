// node 3d/tests/plansvg.test.mjs: the floor plan sheet in vector SVG (poché in the cut, window and
// door symbols, room labels, grid lines, dimension chains, level, north, scale bar, title strip)
import { planSVG, sliceMesh, svgToDataURL } from "../public/app/plansvg.js";
import * as R from "../public/app/recipes.js";
import * as L from "../public/app/library.js";
import * as M from "../public/app/mesh.js";
import * as SC from "../public/app/scene.js";
import { writeFileSync } from "node:fs";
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
const scene = { unit: "m", north: 30, objects: [G, K1, wall, ...win, ...door, column, upper, table, ...tparts],
  guides: [{ p: [0, -100, 0], d: [0, 1, 0], name: "1", end: [0, 900, 0] }, { p: [-100, 0, 0], d: [1, 0, 0], name: "A", end: [1100, 0, 0] }, { p: [0, 0, 0], d: [1, 0, 0] }] };
const rooms = [{ name: "Salon", area: 77.88, at: [500, 400] }];

// the wall cut at 1,20: its outer and inner outlines
loops = sliceMesh(wall.mesh, SC.matrixOf(wall), 120);
assert.equal(loops.length, 2);
const sizes = loops.map(l => { const q = bbox(l); return [q.hi[0] - q.lo[0], q.hi[1] - q.lo[1]]; }).sort((x, y) => y[0] - x[0]);
near(sizes[0][0], 1025); near(sizes[0][1], 825); near(sizes[1][0], 975); near(sizes[1][1], 775);

const svg = planSVG(scene, { storeyId: G.id, scale: 100, paper: "A3", title: "Konut", date: "24.12.2026", lang: "tr", rooms });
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
// poché: the wall and the column (not the window's frame, not the table, not the upper storey's column)
const poche = [...svg.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]).sort();
assert.deepEqual(poche, ["column", "wall"]);
assert.match(svg, /class="poche"[^>]* d="M[^"]+Z M[^"]+Z"[^>]*fill-rule="evenodd"[^>]*stroke-width="0.5"/, "the ring: outline and hole in one path");
// the window: the wall opened, three lines and two jambs
assert.equal((svg.match(/class="window"/g) || []).length, 3);
assert.equal((svg.match(/class="opening-mask"/g) || []).length, 2);
assert.equal((svg.match(/class="jamb"/g) || []).length, 4);
// the door: a leaf and a quarter circle of its width (90 - 2 x 5 frame = 80 cm = 8 mm at 1:100)
assert.match(svg, /class="door-leaf"/);
const arc = svg.match(/class="door-swing" d="M([\d.]+) ([\d.]+) A([\d.]+) ([\d.]+) 0 0 [01] ([\d.]+) ([\d.]+)"/);
assert.ok(arc, "an arc for the door"); near(Number(arc[3]), 8);
near(Math.hypot(arc[1] - arc[5], arc[2] - arc[6]), 8 * Math.SQRT2, 1e-2);
// below the cut: the table's outline (thin), the window's sill and frame are not drawn as poché
assert.match(svg, /class="furniture"[^>]*stroke-width="0.13"/);
// the room
assert.match(svg, /class="room-name"[^>]*>Salon<\/text>/);
assert.match(svg, />77,88 m²<\/text>/);
// dimensions: the overall 10,25 and 8,25, the wall chain 0,25 | 9,75 | 0,25, the window on the south face
assert.match(svg, /class="dim-text"[^>]*>10,25<\/text>/);
assert.match(svg, /class="dim-text"[^>]*>8,25<\/text>/);
assert.match(svg, />9,75<\/text>/);
assert.match(svg, />0,25<\/text>/);
assert.match(svg, />1,20<\/text>/, "the window's width on the facade chain");
assert.match(svg, /class="dim-openings"/);
assert.match(svg, /class="dim-tick"[^>]*stroke-width="0.35"/);
// grid lines: dash-dot, a bubble at each end, the names (the unnamed tape guide is not drawn)
assert.equal((svg.match(/class="axis-line"/g) || []).length, 2);
assert.equal((svg.match(/class="axis-bubble"/g) || []).length, 4);
assert.match(svg, /class="axis-name"[^>]*>1<\/text>/);
assert.match(svg, /class="axis-name"[^>]*>A<\/text>/);
// level, north, scale bar, title strip
assert.match(svg, /class="level-text"[^>]*>±0,00<\/text>/);
assert.match(svg, /class="north"[^>]*>[\s\S]*?rotate\(30\)[\s\S]*?>K<\/text>/);
assert.match(svg, /class="scale-bar"/);
assert.match(svg, />1:100<\/text>/); assert.match(svg, />A3<\/text>/); assert.match(svg, />24\.12\.2026<\/text>/);
assert.match(svg, />Konut<\/text>/); assert.match(svg, /Zemin Kat Planı/);
// the drawing sits in the middle of the drawing area: the ring 1025 cm = 102,5 mm wide at 1:100
const xs = [...svg.matchAll(/class="poche" data-kind="wall" d="([^"]+)"/g)][0][1].match(/M([\d.]+) ([\d.]+)/);
assert.ok(xs);
const ringPts = [...svg.match(/class="poche" data-kind="wall" d="([^"]+)"/)[1].matchAll(/([\d.]+) ([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
const rb = bbox(ringPts);
near(rb.hi[0] - rb.lo[0], 102.5, 1e-2); near(rb.hi[1] - rb.lo[1], 82.5, 1e-2);

// 3. the upper storey: its column only, at +3,00; English, 1:50 on A2
const up = planSVG(scene, { storeyId: K1.id, scale: 50, paper: "A2", lang: "en", rooms: [{ name: "Hall", area: 12.5, at: [300, 200] }] });
assert.match(up, /width="594mm" height="420mm" viewBox="0 0 594 420"/);
assert.deepEqual([...up.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]), ["column"]);
assert.match(up, />\+3\.00<\/text>/); assert.match(up, />12\.50 m²<\/text>/); assert.match(up, />N<\/text>/); assert.match(up, />1:50<\/text>/);
assert.match(up, /class="dim-text"[^>]*>0\.30<\/text>/, "the column's own size");
assert.equal(balanced(up), "");
// a cut above everything on the ground floor: no poché, the walls seen from above in thin lines
const high = planSVG(scene, { storeyId: G.id, cutZ: 400 });
assert.doesNotMatch(high, /class="poche"/);
assert.match(high, /class="below"/);
// hidden things are left out; centimetres for a scene in cm
const noCol = planSVG({ ...scene, unit: "cm" }, { storeyId: G.id, hiddenIds: new Set([column.id]) });
assert.deepEqual([...noCol.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]), ["wall"]);
assert.match(noCol, /class="dim-text"[^>]*>1025<\/text>/);
assert.match(noCol, /class="dim-text"[^>]*>12⁵<\/text>|class="dim-text"[^>]*>25<\/text>/);
// the whole scene: both storeys' things, cut at 1,20 over the lowest level
const whole = planSVG(scene, { storeyId: null });
assert.deepEqual([...whole.matchAll(/<path class="poche" data-kind="(\w+)"/g)].map(m => m[1]).sort(), ["column", "wall"]);
// a data URL for an <img>
const url = svgToDataURL(svg);
assert.ok(url.startsWith("data:image/svg+xml;charset=utf-8,%3C%3Fxml"));
assert.equal(decodeURIComponent(url.slice(url.indexOf(",") + 1)), svg);
if (process.env.PLAN_OUT) writeFileSync(process.env.PLAN_OUT, svg);
console.log("plansvg: ok");
