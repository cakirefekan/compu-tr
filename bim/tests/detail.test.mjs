// node bim/tests/detail.test.mjs: detail items (p2a-spec.md §5.4, behaviour-map §22): detail lines (straight, arc,
// circle) by line style; filled regions (closed loops, holes, the read-only area, patterns); masking regions; detail
// components at model size whatever the view's scale, point- and line-based; insulation; all owned by their view (a
// drafting view too), clipped by the model crop, used by the modify tools.
import { test, done, assert, near, M, evaluate, house } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const R = await import("../public/app/views/render.js");
const X = await import("../public/app/modify.js");
const VM = M.VM;
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const drafting = () => { let p = M.createProject({ guid: "g", date: new Date(0) }), v; [p, v] = VM.addDrafting(p, { name: "Duvar kesiti", scale: 10 }); return { p, v }; };
const items = (p, v, id) => R.drawing(p, evaluate(p), v, {}).items.filter(it => it.el === id);
const lineType = (p, n) => p.families.find(f => f.libraryId === "sys.detailline").types.find(x => x.name === n).id;
const regionType = (p, n) => p.families.find(f => f.libraryId === "sys.region").types.find(x => x.name === n).id;

test("detail lines: straight, arc and circle, by their line style", () => {
  let { p, v } = drafting(), a, b, c;
  [p, a] = A.addDetailLine(p, { view: v, a: [0, 0], b: [100, 0], type: lineType(p, "type.line.wide") });
  [p, b] = A.addDetailLine(p, { view: v, c: [0, 0], r: 50, a0: 0, a1: 90 });
  [p, c] = A.addDetailLine(p, { view: v, c: [200, 0], r: 30, type: lineType(p, "type.line.dashed") });
  assert.equal(items(p, v, a)[0].w, 6); assert.equal(items(p, v, a)[0].layer, "detail");
  assert.match(items(p, v, b)[0].d, /A50,50 0 0 1 /); assert.equal(items(p, v, c)[0].dash, "dash");
  const ev = evaluate(p); near(ev.values(a).length, 100); near(ev.values(b).length, 50 * Math.PI / 2, 1e-9); near(ev.values(c).length, 2 * 30 * Math.PI, 1e-9);
  assert.equal(code(() => A.addDetailLine(p, { view: v, a: [0, 0], b: [0, 0] })), "TOO_SHORT");
  assert.equal(code(() => A.addDetailLine(p, { view: VM.views(p).find(x => x.kind === "3d").id, a: [0, 0], b: [10, 0] })), "CANNOT_ANNOTATE");
  // the modify tools take straight detail lines
  const [q, parts] = X.split(p, evaluate(p), a, [40, 0]); assert.equal(parts.length, 2); void q;
  p = X.scale(p, evaluate(p), [a], [0, 0], 2); assert.deepEqual(M.element(p, a).geom.b, [200, 0]);
});
test("filled regions: closed simple loops, holes, the area, patterns", () => {
  let { p, v } = drafting(), r, s;
  const sq = [[0, 0], [100, 0], [100, 100], [0, 100]], hole = [[25, 25], [75, 25], [75, 75], [25, 75]];
  [p, r] = A.addRegion(p, { view: v, loops: [sq, hole], type: regionType(p, "type.region.diagonal") });
  near(evaluate(p).values(r).area, 10000 - 2500, 1e-9);
  assert.equal(code(() => M.setParam(p, r, "area", 5)), "READ_ONLY");
  const its = items(p, v, r);
  assert.ok(its.some(x => x.cls === "hatch") && its.some(x => x.cls === "region-edge" && x.evenodd));
  // the hatch skips the hole
  const hatch = its.find(x => x.cls === "hatch").d;
  assert.ok(!R.pointsOf(hatch).some(q => q[0] > 26 && q[0] < 74 && q[1] > 26 && q[1] < 74), "no hatch inside the hole");
  [p, s] = A.addRegion(p, { view: v, loops: [sq], type: regionType(p, "type.region.solid") });
  assert.ok(items(p, v, s).some(x => x.fill && x.fill !== "white" && x.cls === "region"));
  assert.equal(code(() => A.addRegion(p, { view: v, loops: [[[0, 0], [100, 100], [100, 0], [0, 100]]] })), "SKETCH_CROSS");
  assert.match(code(() => A.addRegion(p, { view: v, loops: [[[0, 0], [10, 0]]] })), /^SKETCH_/);
  assert.equal(code(() => A.addRegion(p, { view: v, loops: [sq, [[200, 200], [300, 200], [300, 300]]] })), "SKETCH_HOLE_OUTSIDE");
  // the boundary changed afterwards
  p = M.reshape(p, s, { loop: [[0, 0], [200, 0], [200, 100], [0, 100]] }); near(evaluate(p).values(s).area, 20000, 1e-9);
});
test("masking regions: white, no edge", () => {
  let { p, v } = drafting(), m;
  [p, m] = A.addRegion(p, { view: v, loops: [[[0, 0], [100, 0], [100, 100], [0, 100]]], masking: true });
  const its = items(p, v, m);
  assert.equal(its.length, 1); assert.equal(its[0].fill, "white"); assert.equal(its[0].stroke, null);
  assert.equal(M.familyOf(p, M.element(p, m)).libraryId, "sys.masking");
});
test("detail components: model size at any scale, point- and line-based", () => {
  let { p, v } = drafting(), b, k;
  [p] = M.loadFamily(p, "detail.brick"); [p] = M.loadFamily(p, "detail.break");
  const brick = p.families.find(f => f.libraryId === "detail.brick").types[0].id, brk = p.families.find(f => f.libraryId === "detail.break").types[0].id;
  [p, b] = A.addDetail(p, { view: v, type: brick, at: [50, 50] });
  const ext = (q) => { const pts = R.pointsOf(items(q, v, b)[0].d); return [Math.max(...pts.map(x => x[0])) - Math.min(...pts.map(x => x[0])), Math.max(...pts.map(x => x[1])) - Math.min(...pts.map(x => x[1]))]; };
  assert.deepEqual(ext(p).map(Math.round), [19, 9]);
  const q = VM.setView(p, v, { scale: 50 }); assert.deepEqual(ext(q).map(Math.round), [19, 9], "the same size in the model at 1:50");
  p = M.setParam(p, b, "rotation", 90); assert.deepEqual(ext(p).map(Math.round), [9, 19]);
  [p, k] = A.addDetail(p, { view: v, type: brk, a: [0, 0], b: [100, 0] });
  const pts = R.pointsOf(items(p, v, k)[0].d); near(Math.max(...pts.map(x => x[0])), 100); near(Math.max(...pts.map(x => x[1])), 10);
  assert.equal(code(() => A.addDetail(p, { view: v, type: brick })), "NO_POINT");
  assert.equal(code(() => A.addDetail(p, { view: v, type: lineType(p, "type.line.thin"), at: [0, 0] })), "TYPE_CATEGORY");
});
test("insulation: loops along its path, width and bulge", () => {
  let { p, v } = drafting(), i;
  [p, i] = A.addInsulation(p, { view: v, a: [0, 0], b: [0, 200], width: 10, bulge: 2 });
  const its = items(p, v, i), pts = R.pointsOf(its[0].d);
  assert.equal(its.length, 2);
  near(Math.max(...pts.map(q => q[0])) - Math.min(...pts.map(q => q[0])), 10, 1e-6, "as wide as its width");
  near(evaluate(p).values(i).length, 200);
  // the loops: one per width / bulge (5 cm) along 2 m
  const turns = pts.filter((q, k) => k && k < pts.length - 1 && q[0] < pts[k - 1][0] && q[0] <= pts[k + 1][0]).length;
  assert.equal(turns, 40);
  p = M.setParam(p, i, "width", 20); near(Math.max(...R.pointsOf(items(p, v, i)[0].d).map(q => Math.abs(q[0]))), 10, 1e-6);
});
test("detail items belong to their view: clipped by its crop, gone with it", () => {
  let { p, l0, walls } = house(), d, c;
  const plan = VM.views(p).find(x => x.kind === "plan" && x.level === l0).id;
  [p, c] = VM.addCallout(p, plan, { box: [-50, -50, 150, 150], subtype: "detail" });
  [p, d] = A.addDetailLine(p, { view: c, a: [0, 0], b: [500, 0] });
  const dr = R.drawing(p, evaluate(p), c, {});
  assert.ok(dr.crop.model && dr.items.some(it => it.el === d && it.layer === "detail"), "drawn in the clipped detail layer");
  assert.ok(!R.drawing(p, evaluate(p), plan, {}).items.some(it => it.el === d), "not in the parent view");
  p = VM.removeView(p, c); assert.equal(M.element(p, d), null); void walls;
});
done("detail.test.mjs");
