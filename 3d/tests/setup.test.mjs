// node 3d/tests/setup.test.mjs: a building set up at once, and the grid as a table (setup.js)
import { START, setupObjects, faults, warnings, plotOf, gridOf, respace, addLine, leftBehind } from "../public/app/setup.js";
import * as SC from "../public/app/scene.js";
import * as MK from "../public/app/make.js";
import * as M from "../public/core/mesh.js";
import * as AR from "../public/app/areas.js";
import { planSVG } from "../public/app/plansvg.js";
import assert from "node:assert/strict";
const N = { ground: "Zemin Kat", storey: "{n}. Kat", basement: "Bodrum Kat", column: "Kolon", parcel: "Parsel" };
const spec = { ...START, plot: true, pw: 2400, pd: 3000 }, of = (r, k) => r.objects.filter(o => o.kind === k);

// "5; 5", "4; 4", two storeys, a plot of 24 x 30
const r = setupObjects(spec, N);
assert.deepEqual(of(r, "storey").map(o => [o.name, o.elevation, o.height]), [["Zemin Kat", 0, 300], ["1. Kat", 300, 300]]);
assert.equal(r.enter, of(r, "storey")[0].id); assert.deepEqual(r.guides.map(g => g.name).join(""), "123ABC");
for (const st of of(r, "storey")) assert.equal(of(r, "column").filter(c => c.parent === st.id && c.pos[2] === st.elevation).length, 9);
assert.equal(new Set(r.objects.map(o => o.id)).size, r.objects.length); assert.equal(new Set(r.objects.map(o => o.name)).size, r.objects.length); assert.equal(new Set(of(r, "column").map(o => o.type)).size, 1);
// axis 3 is at x = 10 and runs up the page past both outer ones; every column stands on a crossing
{ const g = r.guides[2]; assert.deepEqual([g.p[0], g.end[0], g.d], [1000, 1000, [0, 1, 0]]); assert.ok(g.p[1] < 0 && g.end[1] > 800); }
assert.ok(of(r, "column").every(c => [0, 500, 1000].includes(c.pos[0]) && [0, 400, 800].includes(c.pos[1])));
// the same shape as the tools give: all of it goes through a file and back
{
  const s = SC.parse({ unit: "cm", objects: [] }); s.objects = r.objects; s.guides = r.guides;
  const j = JSON.parse(JSON.stringify(SC.toJSON(s))), b = SC.parse(j); assert.equal(SC.parseReport(j).skipped, 0); assert.equal(b.objects.length, r.objects.length); assert.equal(b.guides.length, 6);
  const same = (o) => Object.keys(o).sort().join();
  assert.equal(same(of(r, "column")[0]), same(MK.columnObj({ name: "K", x: 0, y: 0 }))); assert.equal(same(of(r, "parcel")[0]), same(MK.parcelObj({ name: "P", outline: [[0, 0], [1, 0], [1, 1]] })));
}
// the plot: at level 0, no limit is null and not 0, the building in the middle of what may be built on
{
  const p = of(r, "parcel")[0]; assert.equal(p.pos[2], 0); assert.deepEqual([p.recipe.params.taks, p.recipe.params.kaks, p.recipe.params.hmax, p.recipe.params.front], [null, null, null, 500]);
  const b = M.bounds(AR.buildable(plotOf(spec), { front: 500, side: 300, rear: 300, frontEdge: 0 }).pts.map(q => [...q, 0])); assert.deepEqual([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2], [500, 400]);
  assert.ok(plotOf(spec)[0][1] < 0 && plotOf(spec)[0][1] + 500 < 0, "the road is in front");
}
assert.deepEqual(warnings(spec), []); assert.deepEqual(warnings({ ...spec, pw: 1500 }), ["w_out"]); assert.deepEqual(warnings({ ...spec, taks: 0.05, hmax: 500 }), ["w_taks", "w_hmax"]); assert.deepEqual(warnings({ ...spec, plot: false, pw: 1 }), []);
// a basement under it; no columns; what cannot be built is said
{ const b = setupObjects({ ...spec, basement: true, columns: false }, N); assert.deepEqual(of(b, "storey").map(o => o.elevation), [-300, 0, 300]); assert.equal(b.enter, of(b, "storey")[1].id); assert.equal(of(b, "column").length, 0); }
assert.equal(faults(START), "");
for (const [ch, k] of [[{ storeys: 0 }, "e_storeys"], [{ storeys: 1.5 }, "e_storeys"], [{ height: 0 }, "e_height"], [{ x: [500, -1] }, "e_sp"], [{ y: [NaN] }, "e_sp"], [{ y: [] }, "e_sp"], [{ cw: 0 }, "e_col"], [{ plot: true, pw: NaN }, "e_plot"], [{ plot: true, side: -1 }, "e_set"], [{ plot: true, taks: 3 }, "e_lim"], [{ plot: true, hmax: 0 }, "e_lim"], [{ storeys: 40, x: Array(20).fill(300), y: Array(20).fill(300) }, "e_many"]]) assert.equal(faults({ ...START, ...ch }), k, k);

// the table: the second spacing from 5 to 6 takes axis 3 along, and the bubbles past it
{
  const tape = { p: [3, 3, 0], d: [1, 0, 0] }, gs = [tape, ...r.guides], g = gridOf(gs); assert.deepEqual(g.x.map(a => a.name), ["1", "2", "3"]); assert.deepEqual(g.y.map(a => a.at), [0, 400, 800]);
  const n = respace(gs, "x", 2, 600), at = (name) => n.guides.find(q => q.name === name);
  assert.deepEqual([at("1").p[0], at("2").p[0], at("3").p[0], at("3").end[0]], [0, 500, 1100, 1100]); assert.equal(at("A").end[0], 1250); assert.equal(at("A").p[0], -150);
  assert.deepEqual(n.guides[0], tape); assert.equal(r.guides[2].p[0], 1000, "the scene's own list is not written in");
  // axis 2: 3 follows; the columns of both stayed (and the ones on 1 did not)
  const two = respace(gs, "x", 1, 400); assert.deepEqual(two.moved, [{ from: 500, to: 400 }, { from: 1000, to: 900 }]);
  assert.equal(leftBehind({ objects: r.objects, guides: two.guides }, "x", two.moved).length, 12);
  assert.equal(leftBehind({ objects: r.objects, guides: n.guides }, "x", n.moved).length, 6);
  // the bubble in the plan drawing follows
  const plan = (guides) => { const s = SC.parse({ unit: "cm", objects: [] }); s.objects = r.objects; s.guides = guides; return planSVG(s, { storeyId: r.enter, scale: 100, paper: "A3", title: "", lang: "tr", rooms: [], hiddenIds: new Set() }); };
  const bubble = (svg, t) => { const m = [...svg.matchAll(new RegExp(`<text[^>]*?x="([-\\d.]+)"[^>]*>${t}</text>`, "g"))].map(x => Number(x[1])); return m.length ? Math.max(...m) : null; };
  const a = plan(gs), b = plan(n.guides); assert.notEqual(bubble(a, "3"), null); assert.ok(Math.abs((bubble(b, "3") - bubble(b, "2")) / (bubble(a, "3") - bubble(a, "2")) - 1.2) < 0.02);
}
// one more: named after its own row, the lines across reach past it; a skewed one is only listed
{
  const x = addLine(r.guides, "x"), y = addLine(r.guides, "y"); assert.deepEqual([x.at(-1).name, x.at(-1).p[0], y.at(-1).name, y.at(-1).p[1]], ["4", 1500, "D", 1200]);
  assert.equal(x.find(g => g.name === "A").end[0], 1650);
  assert.equal(addLine([], "x").length, 1); assert.equal(gridOf([MK.axisGuide({ p: [0, 0], end: [500, 500], name: "E1" })]).skew.length, 1);
  // drawn with the tool: as before on an empty page, and as the grid that is there
  assert.deepEqual([MK.nextAxisName([], [0, 0], [500, 0]), MK.nextAxisName([], [0, 0], [0, 500])], ["1", "A"]);
  assert.deepEqual([MK.nextAxisName(r.guides, [0, 0], [500, 0]), MK.nextAxisName(r.guides, [0, 0], [0, 500])], ["D", "4"]);
}
// the person for scale: one closed body, 1,75 m, known again after a file
{ const p = MK.personObj({ name: "İnsan (ölçek)" }), b = M.bounds(p.mesh.v); assert.ok(M.isClosed(p.mesh) && M.volume(p.mesh) > 0); assert.equal(b.hi[2] - b.lo[2], 175); assert.ok(MK.isScale(SC.parse(SC.toJSON({ unit: "m", objects: [p] })).objects[0])); }
// the plot and a slab on every storey by default: TAKS and KAKS have a mass at once; the storeys the zoning allows
{
  assert.equal(START.plot, true); assert.equal(START.slabs, true);
  const r2 = setupObjects({ ...START }, N), sl = of(r2, "slab"), sts = of(r2, "storey");
  assert.equal(sl.length, sts.length); assert.equal(new Set(sl.map(o => o.type)).size, 1);
  for (const st of sts) { const s1 = sl.find(o => o.parent === st.id), b = M.bounds(SC.worldPoints(s1)); assert.equal(b.hi[2], st.elevation); assert.deepEqual([b.lo[0], b.lo[1], b.hi[0], b.hi[1]], [-15, -15, 1015, 815]); }
  assert.equal(of(setupObjects({ ...START, slabs: false }, N), "slab").length, 0);
  assert.equal(of(r2, "parcel")[0].recipe.params.floors, undefined); assert.equal(of(setupObjects({ ...START, floors: 3 }, N), "parcel")[0].recipe.params.floors, 3);
  assert.deepEqual(warnings({ ...START, floors: 1 }), ["w_floors"]); assert.equal(faults({ ...START, floors: 1.5 }), "e_lim");
  // setbacks accepted with Kur are the reader's
  assert.equal(of(setupObjects({ ...START, typed: true }, N), "parcel")[0].recipe.params.assumed, null);
  await AR.ready(); const im = (() => { const s = SC.parse({ unit: "cm", objects: [] }); s.objects = r2.objects; return AR.imar(s); })();
  assert.ok(im.taks > 0.1 && im.kaks > 0.2, JSON.stringify([im.taks, im.kaks]));
}
console.log("setup ok");
