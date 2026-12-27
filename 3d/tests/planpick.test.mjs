// node 3d/tests/planpick.test.mjs: a plan read with the pointer (app/planpick.js)
import * as PP from "../public/app/planpick.js";
import assert from "node:assert/strict";
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ""} ${a} != ${b}`);
const wall = (path, o = {}) => ({ path, closed: false, left: 10, right: 10, ...o });

// a straight wall runs from end to end; a click anywhere in its thickness finds it, and the side it is on
const w = wall([[0, 0], [400, 0]]), [r] = PP.runsOf(w);
near(r.lo, 0); near(r.hi, 400);
for (const y of [-9.9, -5, -0.1, 0, 5, 9.9]) { const u = PP.runUnder([w], [100, y]); assert.equal(u.wall, w); near(u.t, 100); assert.equal(u.side, y >= 0 ? 1 : -1); }
assert.equal(PP.runUnder([w], [100, 15]), null); assert.ok(PP.runUnder([w], [100, 15], 6), "within reach"); assert.equal(PP.runUnder([w], [420, 0], 6), null);

// a wall drawn by its left face lies to the right of its path
assert.equal(PP.runUnder([wall([[0, 0], [400, 0]], { left: 0, right: 20 })], [50, -15]).side, -1);
assert.equal(PP.runUnder([wall([[0, 0], [400, 0]], { left: 0, right: 20 })], [50, 5]), null);

// a ring: each side runs between its inner corners, whichever way it was drawn
for (const path of [[[0, 0], [400, 0], [400, 300], [0, 300]], [[0, 0], [0, 300], [400, 300], [400, 0]]]) {
  const rs = PP.runsOf(wall(path, { closed: true }));
  assert.equal(rs.length, 4);
  for (const x of rs) { near(x.lo, 10); near(x.hi, x.len - 10); }
}
// a bend: the opening stays on its own side of the corner
{
  const L = wall([[0, 0], [300, 0], [300, 300]]), s = PP.runUnder([L], [298, 2]);
  const at = PP.slotAt(s.run, [], s.t, 45);
  assert.ok(at.t + 45 <= s.run.hi + 1e-6 && at.t - 45 >= s.run.lo - 1e-6, "not past the corner");
}
// two walls meeting under the pointer (a T): the one with room there, not the end of the other
{
  const stem = wall([[200, 10], [200, 300]]);
  assert.equal(PP.runUnder([stem, w], [200, 9.99]).wall, w); assert.equal(PP.runUnder([w, stem], [200, 50]).wall, stem);
}

// distances: to the wall's ends, to a column's face, to the next opening
{
  const col = { a: -5, b: 30, pier: 25 }, win = { a: 250, b: 330 };
  const g = PP.gaps(r, [col, win], 150, 45);
  near(g.a, 75); near(g.b, 55);
  near(PP.gaps(r, [], 100, 45).a, 55);
}
// a distance typed: from the nearer side, or from the one asked for, exactly
{
  let s = PP.slotAt(r, [], 90, 45, { want: { side: null, d: 120 } }); near(s.t, 165); near(s.a, 120); assert.equal(s.near, "a");
  s = PP.slotAt(r, [], 310, 45, { want: { side: null, d: 120 } }); near(s.t, 235); near(s.b, 120);
  s = PP.slotAt(r, [], 90, 45, { want: { side: "b", d: 20 } }); near(s.b, 20);
  assert.equal(PP.slotAt(r, [], 90, 45, { want: { side: null, d: 350 } }).err, "typed", "off the wall");
  assert.equal(PP.slotAt(r, [{ a: 200, b: 230, pier: 25 }], 90, 45, { want: { side: "a", d: 100 } }).err, "typed", "a sliver of 10 beside the column");
}
// the nearer distance goes in whole steps
{ const s = PP.slotAt(r, [], 103.7, 45, { step: 10 }); near(s.a, 60); near(s.t, 105); }
// never over a column or another opening; right against a column, or a pier away
{
  const col = { a: 180, b: 210, pier: 25 };
  for (let t = 45; t <= 355; t += 3) { const s = PP.slotAt(r, [col], t, 45); const gap = Math.max(180 - s.t - 45, s.t - 45 - 210); assert.ok(Math.abs(gap) <= 0.5 || gap >= 25 - 1e-6, `t ${t}: gap ${gap}`); }
  assert.equal(PP.slotAt(r, [{ a: 60, b: 340 }], 200, 45).err, "room");
  assert.equal(PP.slotAt(PP.runsOf(wall([[0, 0], [80, 0]]))[0], [], 40, 45).err, "short", "a wall shorter than the door");
}
// what stands in the wall or against it, as an interval along it
{
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  assert.deepEqual(PP.spanOf(r, box(100, 10, 120, 300), 1).map(Math.round), [100, 120], "a wall that meets it");
  assert.equal(PP.spanOf(r, box(100, 14, 120, 300), 1), null); assert.equal(PP.spanOf(r, box(400, -10, 420, 300), 1), null, "beyond its end");
  // a slanted one: only the part of it in this wall counts
  const s = PP.spanOf(r, [[0, 300], [20, 300], [320, 0], [300, 0]], 0); assert.ok(s[0] > 285 && s[1] < 321);
}
// the arc follows the hinge and the swing
{
  const tip = (o) => PP.doorLines({ width: 90, frame: 5, leaf: "single", hinge: "left", swing: "in", ...o }, 20)[0];
  assert.ok(tip({})[1][1] > 80 && tip({ swing: "out" })[1][1] < -80);
  near(tip({})[0][0], -tip({ hinge: "right" })[0][0]);
  assert.equal(PP.doorLines({ width: 160, frame: 5, leaf: "double" }, 20).length, 4); assert.equal(PP.doorLines({ width: 90, frame: 5, leaf: "sliding" }, 20).length, 1);
}
// the toolbar's door, window and stairs: a tip in both languages (a tool without one does not start), one key
// each in the default keys only, none in a frame that names no tools
{
  const { TIPS, KEYMAPS } = await import("../public/app/strings.js"), { readFileSync } = await import("node:fs");
  for (const l of ["tr", "en"]) for (const k of ["door", "window", "stairs"]) assert.ok(TIPS[l][k][0] && TIPS[l][k][1], l + " " + k);
  const maps = Object.entries(KEYMAPS), def = KEYMAPS.default || maps[0][1];
  assert.equal(def.door, "o"); assert.equal(def.window, "n");
  assert.equal(Object.values(def).filter(k => k === "o" || k === "n").length, 2, "a key of its own");
  assert.equal(maps.filter(([, m]) => m.door).length, 1);
  assert.match(readFileSync(new URL("../public/app/ui.js", import.meta.url), "utf8"), /opts\.embed && !lessonTools && set\) \{ PLACE\.forEach/);
}
// a closed wall cut by a plan: anywhere in its thickness is the wall, the room inside it is not
{
  const sq = (a, b) => [[a, a], [b, a], [b, b], [a, b]], wall = [[sq(0, 400), sq(25, 375)]];
  for (const x of [1, 6, 12, 18, 24]) assert.ok(PP.inCut([x, 200], wall), "across the thickness " + x);
  assert.ok(!PP.inCut([200, 200], wall)); assert.ok(!PP.inCut([-1, 200], wall));
}
// a sofa 90 deep near a wall 20 thick along x: its back to the face, on the side the pointer is
{
  const w = [{ path: [[0, 0], [400, 0]], closed: false, left: 10, right: 10 }], at = (q, o) => PP.toWall(w, q, 45, o), near = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, a + " " + b);
  near(at([200, -60]).p, [200, -55]); assert.equal(at([200, -60]).rot % 360, 0, "under the wall its back (+y) is up");
  near(at([200, 30]).p, [200, 55]); assert.equal(at([200, 30]).rot, 180);
  assert.equal(at([200, 200]), null, "too far"); assert.equal(at([500, 30]), null, "past its end");
  assert.equal(at([200, 30], { turn: 90 }), null, "the reader's turn is kept"); near(at([200, 30], { turn: 180, skin: 2 }).p, [200, 57]);
}
// room labels: whole where they fit, the name alone in a low room, none where neither fits or another lies there
{
  const tag = (x, y, area, w, h) => ({ x, y, area, full: { w: 60, h: 32 }, short: { w: 50, h: 18 }, room: w ? { w, h } : null });
  assert.deepEqual(PP.fitTags([tag(0, 0, 10, 100, 100), tag(100, 0, 5, 100, 20), tag(200, 0, 5, 30, 100)]), ["full", "short", ""]);
  assert.deepEqual(PP.fitTags([tag(0, 0, 5), tag(20, 0, 50), tag(20, 26, 4)]), ["", "full", "short"], "the bigger room keeps its label");
}
console.log("planpick ok");
