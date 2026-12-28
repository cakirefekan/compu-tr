// A bay changed with the building in it: node 3d/tests/bay.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as B from "../public/app/bay.js";
import * as M from "../public/core/mesh.js";
import * as SC from "../public/app/scene.js";

const near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, a + " for " + b);
// 1. on the lines and past them a thing stays whole, between them it keeps its place in proportion
{
  const f = B.shiftOf(0, 500, 100); near(f(-300), 0); near(f(12), 0); near(f(250), 50); near(f(488), 100); near(f(2000), 100);
  const g = B.shiftOf(0, 500, -150); near(g(250), -75); let was = -1e9; for (let x = -100; x < 700; x += 5) { const y = x + g(x); assert.ok(y > was, "nothing passes another"); was = y; }
  // a stair in the bay goes in one piece, the rest of the bay takes the change
  const h = B.shiftOf(0, 500, 100, [[150, 300]]); near(h(150), h(300)); near(h(500), 100); assert.ok(h(150) > 0 && h(150) < 100);
  near(B.shiftOf(0, 500, 100, [[20, 300]])(300), 0); near(B.shiftOf(0, 500, 100, [[10, 490]])(250), 50);
}
// 2. the example: the third line across moved a metre; columns, footings, beams, slabs, walls, rooms and the roof go along
{
  const load = () => SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
  const was = load(), sc = load(), X = was.guides.filter(g => g.name && Math.abs(g.d[0]) < 1e-4).map(g => g.p[0]).sort((a, b) => a - b), hi = X.at(-1), lo = X.at(-2), keep = sc.objects.map(o => o.mesh);
  const copies = keep.map(m => m.v.length ? m.v[0].slice() : null);
  B.moveBay(sc, { dir: "x", lo, hi, by: 100 });
  const box = (s, id) => M.bounds(SC.worldPoints(s.objects.find(o => o.id === id)));
  for (const o of was.objects.filter(o => o.kind === "column" && o.part !== "landing")) near(sc.objects.find(x => x.id === o.id).pos[0], o.pos[0] + (o.pos[0] > hi - 5 ? 100 : 0));
  for (const k of ["slab", "roof", "wall", "beam", "foundation"]) {
    const end = (s) => Math.max(...s.objects.filter(o => o.kind === k && SC.storeyOf(s, o)).map(o => box(s, o.id).hi[0])), start = (s) => Math.min(...s.objects.filter(o => o.kind === k && SC.storeyOf(s, o)).map(o => box(s, o.id).lo[0]));
    near(end(sc), end(was) + 100); near(start(sc), start(was));
  }
  // columns, doors and chairs keep their sizes; a pad stays under its column; the plot stays
  for (const o of was.objects.filter(o => ["column", "door", "window", "furniture", "stairs"].includes(o.kind) && o.mesh.v.length)) { const a = box(was, o.id), b = box(sc, o.id); near(b.hi[0] - b.lo[0], a.hi[0] - a.lo[0], 0.01); near(b.lo[1], a.lo[1], 0.01); }
  for (const o of was.objects.filter(o => o.kind === "parcel" || o.kind === "terrain" || (o.kind === "plant" && !SC.storeyOf(was, o)))) assert.deepEqual(sc.objects.find(x => x.id === o.id).pos, o.pos);
  keep.forEach((m, i) => { if (copies[i]) assert.deepEqual(m.v[0], copies[i], "meshes are never written in place"); });
}
// 3. a locked thing stays and is counted
{
  const sc = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {}), c = sc.objects.filter(o => o.kind === "column").sort((a, b) => b.pos[0] - a.pos[0])[0], at = c.pos[0];
  const r = B.moveBay(sc, { dir: "x", lo: 600, hi: 985, by: 50, locked: (o) => o === c }); assert.equal(r.held, 1); assert.equal(c.pos[0], at);
}
console.log("bay: all good");
