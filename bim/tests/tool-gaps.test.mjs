// node bim/tests/tool-gaps.test.mjs: the tool gaps closed after the 2026-12-29 verification (behaviour-map §34,
// bim/docs/verify-2026-12-29.md): a dimension's witness line cycling a wall reference (centre, interior face,
// exterior face) and a segment's text moved and reset; the rest is added below as each gap is closed.
import { test, done, assert, near, M, evaluate, house, typeNamed } from "./lib.mjs";
const A = await import("../public/app/annot/model.js");
const R = await import("../public/app/views/render.js");
const VM = M.VM;
const F = await import("../public/app/project-file.js");
const MX = await import("../public/app/modify.js");
const SCH = await import("../public/app/schedule.js");
const IFC = await import("../public/app/ifc.js");
const AR = await import("../public/app/geom/arc.js");
const G = await import("../public/app/geom/util.js");
const F2 = F;
const SK = await import("../public/app/sketch.js");
const arcMidOf = (q, id) => { const g = M.element(q, id).geom; return AR.arcMid(g.a, g.b, g.bulge); };
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && v.level === l && !v.primary).id;
const C = (el) => ({ el, kind: "center" });
function row(xs = [0, 300, 600]) {
  let p = M.createProject({ guid: "g", date: new Date(0) }), id; const l0 = M.levels(p)[0].id, walls = [];
  for (const x of xs) { [p, id] = M.addWall(p, { a: [x, 0], b: [x, 400], level: l0 }); walls.push(id); }
  return { p, l0, walls, view: planOf(p, l0) };
}

test("witness line: a click cycles a wall reference centre → interior face → exterior face", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1])], at: [150, 500] });
  const val = (q) => A.dimValues(q, evaluate(q), d)[0], ref = (q) => M.element(q, d).geom.refs.find(r => r.el === walls[1]);
  near(val(p), 300);
  const W = evaluate(p).geom(walls[1]).frame.W;
  p = A.cycleWitness(p, evaluate(p), d, 1); assert.deepEqual([ref(p).kind, ref(p).side], ["face", "int"]); near(Math.abs(val(p) - 300), W / 2);
  const a = val(p);
  p = A.cycleWitness(p, evaluate(p), d, 1); assert.deepEqual([ref(p).kind, ref(p).side], ["face", "ext"]); near(Math.abs(val(p) - 300), W / 2); assert.ok(Math.abs(val(p) - a) > W - 1e-6);
  p = A.cycleWitness(p, evaluate(p), d, 1); assert.equal(ref(p).kind, "center"); near(val(p), 300);
  // (a reference that is not a wall's: nothing to cycle to)
  [p] = M.loadFamily(p, "column.rect"); let c;
  [p, c] = M.addColumn(p, { type: p.families.find(x => x.libraryId === "column.rect").types[0].id, at: [450, 200] });
  let e; [p, e] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[1]), C(c)], at: [0, 200] });
  const ci = M.element(p, e).geom.refs.findIndex(r => r.el === c);
  assert.equal(code(() => A.cycleWitness(p, evaluate(p), e, ci)), "NO_CYCLE");
  // moved by a drag to another reference (moveWitness)
  const wi = M.element(p, e).geom.refs.findIndex(r => r.el === walls[1]);
  p = A.moveWitness(p, evaluate(p), e, wi, C(walls[0]));
  near(A.dimValues(p, evaluate(p), e)[0], 450);
});

test("dimension text: dragged away, kept, drawn there, and reset", () => {
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [C(walls[0]), C(walls[1]), C(walls[2])], at: [150, 500] });
  const texts = (q) => R.drawing(q, evaluate(q), view).items.filter(x => x.el === d && x.text).map(x => x.text.at);
  const before = texts(p);
  p = M.reshape(p, d, { textOff: { i: 1, off: [40, 60] } });
  assert.deepEqual(M.element(p, d).geom.textOff, [null, [40, 60]]);
  const after = texts(p);
  near(after[0][0], before[0][0]); near(after[1][0], before[1][0] + 40); near(after[1][1], before[1][1] + 60);
  // moving the dimension line carries the moved text with it
  p = M.reshape(p, d, { at: [150, 520] });
  near(texts(p)[1][1], after[1][1] + 20);
  assert.equal(code(() => A.moveDimText(p, d, 5, [1, 1])), "NO_SEGMENT");
  p = A.resetDimText(p, d);
  assert.equal(M.element(p, d).geom.textOff, undefined);
  near(texts(p)[1][1], before[1][1] + 20);
  // the file keeps it
  let q = M.reshape(p, d, { textOff: { i: 0, off: [0, 30] } });
  q = F.fromJSON(F.toJSON(q)); assert.deepEqual(M.element(q, d).geom.textOff, [[0, 30], null]);
});

test("trim/extend multiple by a box: left to right takes what is inside, right to left what it touches", () => {
  let p = M.createProject({ guid: "g", date: new Date(0) }), b, s1, s2; const l0 = M.levels(p)[0].id;
  [p, b] = M.addWall(p, { a: [500, -100], b: [500, 600], level: l0 });
  [p, s1] = M.addSeparation(p, { a: [0, 100], b: [700, 100], level: l0 });   // crosses the boundary, ends outside the box
  [p, s2] = M.addSeparation(p, { a: [100, 300], b: [450, 300], level: l0 }); // short of the boundary, inside the box
  const g = (q, id) => M.element(q, id).geom;
  // left to right from (50, 50) to (480, 350): only s2 lies wholly inside; it is extended to the boundary
  let q = MX.trimExtend(p, evaluate(p), { mode: "multiple", boundary: b, box: [[50, 50], [480, 350]], start: [50, 50], inside: true });
  assert.deepEqual(g(q, s1).b, [700, 100]); near(g(q, s2).b[0], 500);
  // right to left over the same box: both are touched; the side where the box started (x < 500) is kept
  q = MX.trimExtend(p, evaluate(p), { mode: "multiple", boundary: b, box: [[480, 350], [50, 50]], start: [480, 350], inside: false });
  near(g(q, s1).b[0], 500); near(g(q, s1).a[0], 0); near(g(q, s2).b[0], 500);
  // among: only the listed ids are taken
  q = MX.trimExtend(p, evaluate(p), { mode: "multiple", boundary: b, box: [[480, 350], [50, 50]], start: [480, 350], among: [s2] });
  assert.deepEqual(g(q, s1).b, [700, 100]);
});

test("two rooms in one region: the first keeps the area, the other is redundant (not counted twice)", () => {
  let { p, l0 } = house(), r1, r2;
  [p, r1] = M.addRoom(p, { point: [100, 100], level: l0 });
  [p, r2] = M.addRoom(p, { point: [400, 300], level: l0 });
  let ev = evaluate(p);
  assert.ok(ev.values(r1).area > 0); assert.equal(ev.values(r1).redundant, false);
  assert.equal(ev.values(r2).redundant, true); assert.equal(ev.values(r2).area, 0); assert.equal(ev.values(r2).volume, 0);
  assert.ok(ev.issuesOf(r2).some(i => i.key === "issue.ROOM_SHARED"));
  // a schedule shows "Redundant room" in its area cell; the grand total counts the region once
  let s; [p, s] = SCH.addSchedule(p, { category: "room", lang: "en" });
  p = SCH.setSchedule(p, s, { fields: [{ key: "number" }, { key: "area" }], grandTotals: true });
  const R2 = SCH.rows(p, evaluate(p), s, { lang: "en" }), items = R2.rows.filter(r => r.kind === "item"), tot = R2.rows.find(r => r.kind === "total");
  assert.equal(items.find(r => r.ids[0] === r2).cells[1].text, "Redundant room");
  near(tot.cells[1].value, ev.values(r1).area);
  // split by a separation line: both have their own area again
  let q; [q] = M.addSeparation(p, { a: [250, 0], b: [250, 400], level: l0 });
  ev = evaluate(q); assert.equal(ev.values(r2).redundant, false); assert.ok(ev.values(r2).area > 0);
  // the IFC writes the redundant room's space without area quantities (one Qto_SpaceBaseQuantities)
  const text = IFC.ifc(p, evaluate(p), { date: new Date(0) });
  assert.equal((typeof text === "string" ? text : text.text || "").match(/Qto_SpaceBaseQuantities/g).length, 1);
});

test("a wall's top attached to several hosts: each over its own stretch, the lowest where they overlap, the level elsewhere", () => {
  let p = M.createProject({ guid: "g", date: new Date(0) }), w, c1, c2, c3; const [l0, l1] = M.levels(p).map(l => l.id);
  [p, w] = M.addWall(p, { a: [0, 0], b: [1000, 0], level: l0, values: { topConstraint: l1 } });
  const top0 = evaluate(p).geom(w).zmax;
  [p, c1] = M.addCeiling(p, { loop: [[-50, -50], [400, -50], [400, 50], [-50, 50]], level: l0, values: { heightOffset: 240 } });
  [p, c2] = M.addCeiling(p, { loop: [[600, -50], [1050, -50], [1050, 50], [600, 50]], level: l0, values: { heightOffset: 200 } });
  p = M.attach(p, w, "top", c1);
  // (one host: only the overlapped part attaches, "only the overlapped part will attach to the floor", U49)
  { const ev1 = evaluate(p), g1 = ev1.geom(w); near(g1.zmin, ev1.geom(c1).z0); near(g1.zmax, top0); assert.equal(ev1.values(w).topAttached, true); }
  p = M.attach(p, w, "top", c2, { add: true });
  assert.deepEqual(M.topHosts(M.element(p, w)), [c1, c2]);
  let ev = evaluate(p); const g = ev.geom(w), zt = (t) => { const s = g.top; let z = null; for (let i = 1; i < s.length; i++) if (t >= s[i - 1][0] && t <= s[i][0]) { z = s[i - 1][1]; break; } return z; };
  near(zt(200), ev.geom(c1).z0); near(zt(500), top0); near(zt(800), ev.geom(c2).z0);
  assert.ok(ev.values(w).volume > 0 && ev.issuesOf(w).every(i => i.severity !== "error"));
  // the body's volume is the elevation area under that profile times the thickness
  const W = g.frame.W, want = (400 * (ev.geom(c1).z0) + 200 * top0 + 400 * ev.geom(c2).z0) * W;
  near(ev.values(w).volume, want, W * 1000);
  // where two overlap, the lower one
  [p, c3] = M.addCeiling(p, { loop: [[300, -50], [700, -50], [700, 50], [300, 50]], level: l0, values: { heightOffset: 180 } });
  p = M.attach(p, w, "top", c3, { add: true }); ev = evaluate(p);
  { const s = ev.geom(w).top, at = (t) => { for (let i = 1; i < s.length; i++) if (t >= s[i - 1][0] && t <= s[i][0]) return s[i - 1][1]; }; near(at(350), ev.geom(c3).z0); near(at(500), ev.geom(c3).z0); }
  // one detached, then all; deleting a host lets go of it only; the file keeps the list
  let q = M.detach(p, w, "top", c1); assert.deepEqual(M.topHosts(M.element(q, w)), [c2, c3]);
  q = M.remove(p, [c2]); assert.deepEqual(M.topHosts(M.element(q, w)), [c1, c3]);
  q = F.fromJSON(F.toJSON(p)); assert.deepEqual(M.topHosts(M.element(q, w)), [c1, c2, c3]);
  q = M.detach(p, w, "top"); assert.deepEqual(M.topHosts(M.element(q, w)), []); near(evaluate(q).geom(w).zmax, top0);
  // copied with its hosts: the copy takes the copied hosts
  const [q2, made] = M.copy(p, [w, c1, c2, c3], [0, 500]);
  const cw = made.map(id => M.element(q2, id)).find(e => e.category === "wall");
  assert.equal(M.topHosts(cw).length, 3); assert.ok(M.topHosts(cw).every(id => made.includes(id)));
});

test("a wall dragged while joined: it moves at right angles to itself, the joined ends follow; Shift frees it", () => {
  let { p, walls, l0 } = house();   // (0,0)-(500,0)-(500,400)-(0,400), clockwise from walls[0] along y = 0
  const g = (q, id) => M.element(q, id).geom;
  const [s, e, n, w] = walls;
  // dragged by (30, -80): only the -80 across the wall is taken; both neighbours' ends follow
  let q = M.dragWall(p, s, [30, -80]);
  assert.deepEqual([g(q, s).a, g(q, s).b], [[0, -80], [500, -80]]);
  assert.deepEqual(g(q, e).a, [500, -80]); assert.deepEqual(g(q, w).b, [0, -80]);
  assert.deepEqual(g(q, n).a, [500, 400], "the far wall stays");
  const J = evaluate(q).issuesOf(s); assert.ok(!J.some(i => i.severity === "error"));
  // a door on a neighbour keeps its place in the plan when the neighbour's start moves
  let d; [p, d] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: e, t: 200 }); q = M.dragWall(p, s, [0, -80]);
  near(M.element(q, d).geom.t, 280, 1e-6, "t from the new start");
  // free: as dragged, the L-joined ends go with it
  q = M.dragWall(p, s, [30, -80], { free: true });
  assert.deepEqual(g(q, s).a, [30, -80]); assert.deepEqual(g(q, e).a, [530, -80]); assert.deepEqual(g(q, w).b, [30, -80]);
  // a wall with no joins moves freely
  let lone; [p, lone] = M.addWall(p, { a: [0, 800], b: [300, 800], level: l0 });
  q = M.dragWall(p, lone, [30, -80]); assert.deepEqual(g(q, lone).a, [30, 720]);
  // a T: the inner wall's end on the outer wall's middle slides along it
  let t; [p, t] = M.addWall(p, { a: [250, 0], b: [250, 400], level: l0 });
  q = M.dragWall(p, t, [40, 25]);
  assert.deepEqual(g(q, t).a, [290, 0]); assert.deepEqual(g(q, t).b, [290, 400]);
  // Move without Disjoin: the unselected neighbours keep their joins (L: the end follows; T: stretches to it)
  q = M.moveJoined(p, [n], [0, 100]);
  assert.deepEqual(g(q, e).b, [500, 500]); assert.deepEqual(g(q, w).a, [0, 500]); assert.deepEqual(g(q, t).b, [250, 500]);
  // with Disjoin: M.move, the neighbours stay
  q = M.move(p, [n], [0, 100]); assert.deepEqual(g(q, e).b, [500, 400]);
  // a pinned neighbour refuses
  q = MX.pin(p, [e]); assert.equal(code(() => M.dragWall(q, s, [0, -10])), "PINNED");
});

test("a true arc wall: its length, faces, body, plan, joins, a door on it, refs, split, mirror, scale, the file and IFC", () => {
  const ARC = AR, W = (q, id) => evaluate(q).geom(id);
  let p = M.createProject({ guid: "g", date: new Date(0) }), w, s1; const [l0, l1] = M.levels(p).map(l => l.id);
  // a half circle of radius 300 from (0, 0) to (600, 0), bulging to -y (on the right of a → b: clockwise is +)
  [p, w] = M.addWall(p, { type: typeNamed(p, "wall", "type.wall.brick19plaster"), a: [0, 0], b: [600, 0], level: l0, bulge: -300, values: { topConstraint: l1 } });
  const ev = evaluate(p), g = ev.geom(w), F = g.frame, v = ev.values(w);
  near(F.L, Math.PI * 300, 1e-6, "the length is the arc's"); near(v.length, Math.PI * 300, 1e-6);
  near(F.arc.R, 300); assert.deepEqual(F.arc.c.map(x => Math.round(x)), [300, 0]);
  // every point of the location line and of each face is on its circle
  for (const t of [0, 100, 471, 900, F.L]) { near(G.dist(F.loc(t), [300, 0]), 300, 1e-6); near(G.dist(F.at(t, 0), [300, 0]), F.radius(0), 1e-6); near(G.dist(F.at(t, F.W), [300, 0]), F.radius(F.W), 1e-6); }
  near(Math.abs(F.radius(0) - F.radius(F.W)), F.W, 1e-6, "the faces are parallel to the axis");
  // the body's volume: the ring sector times the height, to the pieces' chord error (3° pieces)
  const H = g.zmax - g.zb, want = Math.PI / 2 * Math.abs(F.radius(0) ** 2 - F.radius(F.W) ** 2) * H;
  assert.ok(v.volume < want && v.volume > want * 0.999, v.volume + " vs " + want);
  // the plan outline follows the arcs (points on both faces) and is closed
  assert.ok(g.plan.outline.length > 100 && g.plan.outline.every(q => Math.abs(G.dist(q, [300, 0]) - F.radius(0)) < 1e-6 || Math.abs(G.dist(q, [300, 0]) - F.radius(F.W)) < 1e-6));
  assert.ok(g.solids.length > 0 && ev.issuesOf(w).every(i => i.severity !== "error"));
  // the faces as arcs for references; a radial dimension to the outer face
  const view = VM.views(p).find(x => x.kind === "plan" && x.level === l0 && !x.primary).id;
  let d; [p, d] = A.addDimension(p, evaluate(p), { view, kind: "radial", refs: [{ el: w, kind: "face", side: "ext" }], at: [300, -350] });
  near(A.dimValues(p, evaluate(p), d)[0], evaluate(p).geom(w).frame.radius(0), 1e-6);
  assert.equal(code(() => A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [{ el: w, kind: "face", side: "ext" }, { el: w, kind: "face", side: "int" }], at: [0, 0] })), "DIM_NOT_ARC");
  // a straight wall joined at its end: an L join cut along the arc's tangent there
  [p, s1] = M.addWall(p, { a: [600, 0], b: [900, 0], level: l0, values: { topConstraint: l1 } });
  { const e2 = evaluate(p); assert.ok(e2.geom(w).ends.end && e2.geom(s1).ends.start, "both ends cut"); assert.ok(e2.issuesOf(w).every(i => i.severity !== "error")); }
  // a door on the arc: its place by length along the arc, its cut in the body
  let dr; [p, dr] = M.addDoor(p, { type: typeNamed(p, "door", "type.door.90x210"), host: w, t: 471 });
  { const e3 = evaluate(p); assert.ok(e3.values(w).volume < evaluate(M.remove(p, [dr])).values(w).volume - 1000); near(M.element(p, dr).geom.t, 471); assert.ok(e3.issuesOf(dr).every(i => i.severity !== "error")); }
  // moved and turned, the arc keeps its bulge; mirrored, its ends swap and the arc is reflected
  let q = M.move(p, [w], [100, 50]); near(W(q, w).frame.arc.R, 300); assert.equal(M.element(q, w).geom.bulge, -300);
  q = M.rotate(p, [w], [0, 0], 90); near(W(q, w).frame.arc.c[1], 300, 1e-6);
  [q] = MX.mirror(p, evaluate(p), [w], { a: [0, 100], b: [600, 100] }, { copy: false });
  { const Fm = W(q, w).frame; near(Fm.arc.c[1], 200, 1e-6); near(G.dist(arcMidOf(q, w), [300, 200]), 300, 1e-6); near(arcMidOf(q, w)[1], 500, 1e-6); }
  q = MX.scale(p, evaluate(p), [w, s1], [0, 0], 2); near(W(q, w).frame.arc.R, 600, 1e-6);
  // split: two arcs on the same circle; the door goes with the part that holds it
  let parts; [q, parts] = MX.split(p, evaluate(p), w, F.loc(200));
  near(W(q, parts[0]).frame.L + W(q, parts[1]).frame.L, F.L, 1e-6); near(W(q, parts[1]).frame.arc.R, 300, 1e-6);
  assert.equal(M.element(q, dr).geom.host, parts[1]);
  // trim/extend and offset refuse an arc wall
  assert.equal(code(() => MX.trimExtend(p, evaluate(p), { mode: "single", boundary: s1, target: { id: w, keep: [0, 0] } })), "ARC_WALL");
  // made straight again, and back
  q = M.reshape(p, w, { bulge: 0 }); near(W(q, w).frame.L, 600, 1e-6); assert.equal(M.element(q, w).geom.bulge, undefined);
  // the file keeps it; a bad bulge is refused
  q = F2.fromJSON(F2.toJSON(p)); assert.equal(M.element(q, w).geom.bulge, -300);
  { const o = JSON.parse(F2.toJSON(p)); o.elements.find(e => e.id === w).geom.bulge = "x"; assert.throws(() => F2.fromJSON(JSON.stringify(o)), /INVALID/); }
  // IFC: the axis is an IfcTrimmedCurve on an IfcCircle of 3 m trimmed by its end points; this arc runs
  // counter-clockwise (from 180° through 270° to 360° round its centre): .T.; the other way round: .F.
  const ifcOf = (q) => { const r = IFC.ifc(q, evaluate(q), { date: new Date(0) }); return typeof r === "string" ? r : r.text; };
  const s = ifcOf(p);
  assert.ok(/IFCCIRCLE\(#\d+,3\.\);/.test(s), "a circle of radius 3 m");
  assert.ok(/IFCTRIMMEDCURVE\(#\d+,\(#\d+\),\(#\d+\),\.T\.,\.CARTESIAN\.\);/.test(s));
  assert.ok(/'Axis','Curve2D',\(#\d+\)\)/.test(s));
  const [p2] = M.addWall(M.createProject({ guid: "g", date: new Date(0) }), { a: [0, 0], b: [600, 0], bulge: 300 });
  assert.ok(/IFCTRIMMEDCURVE\(#\d+,\(#\d+\),\(#\d+\),\.F\.,\.CARTESIAN\.\);/.test(ifcOf(p2)));
  void ARC;
});

test("straight pieces of an older file's arc made one arc wall; the file opens as it was", () => {
  // the old Arc box: a half circle of radius 300 as 12 straight walls of 15°, a window on the fourth
  const K = SK; let p = M.createProject({ guid: "g", date: new Date(0) }), id; const l0 = M.levels(p)[0].id;
  const arc = K.arcThrough([0, 0], [600, 0], [300, -300]); let a = [0, 0]; const ws = [];
  for (const b of arc.points) { [p, id] = M.addWall(p, { a, b, level: l0 }); ws.push(id); a = b; }
  assert.equal(ws.length, 12);
  let dr; [p, dr] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.60x60"), host: ws[3], t: 39 });
  const doorAt = (q) => { const g = evaluate(q).geom(dr); return g.frame.at((g.cuts[0].t0 + g.cuts[0].t1) / 2, g.frame.W / 2); };
  const before = doorAt(p);
  // an old file (version 3, no bulge) opens unchanged
  const q0 = F.fromJSON(F.toJSON(p)); assert.equal(M.elementsOf(q0, "wall").length, 12);
  let q = M.joinArc(p, [...ws].reverse());
  assert.equal(M.elementsOf(q, "wall").length, 1); const w = M.element(q, ws[0]);
  assert.ok(Math.abs(w.geom.bulge + 300) < 1e-6, String(w.geom.bulge)); assert.deepEqual(w.geom.b.map(Math.round), [600, 0]);
  assert.equal(M.element(q, dr).geom.host, ws[0]); assert.ok(G.dist(doorAt(q), before) < 300 * (1 - Math.cos(Math.PI / 24)) + 1e-6, "the window stays where it was in the plan (to the piece's sagitta)");
  // refused: not a chain, not on one circle, mixed types
  assert.equal(code(() => M.joinArc(p, [ws[0], ws[2]])), "ARC_JOIN_CHAIN");
  let r, x; [r, x] = M.addWall(p, { a: arc.points.at(-1), b: [900, 300], level: l0 }); assert.equal(code(() => M.joinArc(r, [...ws, x])), "ARC_JOIN_CIRCLE");
  r = M.changeType(p, ws[5], typeNamed(p, "wall", "type.wall.partition10")); assert.equal(code(() => M.joinArc(r, ws)), "ARC_JOIN_MIXED");
});

test("review fixes: a dimension to a wall made an arc, an arc wall dragged with its door, a pinned neighbour, the sweep limit", () => {
  // (1) an aligned dimension to a straight wall that is then made an arc: no throw, the dimension gives no value
  let { p, walls, view } = row(), d;
  [p, d] = A.addDimension(p, evaluate(p), { view, kind: "aligned", refs: [{ el: walls[0], kind: "face", side: "ext" }, { el: walls[1], kind: "face", side: "int" }], at: [150, 500] });
  let q = M.reshape(p, walls[1], { bulge: 80 });
  assert.doesNotThrow(() => R.drawing(q, evaluate(q), view));
  assert.equal(A.measureDim(q, evaluate(q), M.element(q, d)).ok, false);
  q = M.reshape(q, walls[1], { bulge: 0 }); assert.equal(A.measureDim(q, evaluate(q), M.element(q, d)).ok, true);
  // (2) an arc wall dragged by its move control: its door goes with it, the same share of the arc
  let p2 = M.createProject({ guid: "g", date: new Date(0) }), w, dr; const l0 = M.levels(p2)[0].id;
  [p2, w] = M.addWall(p2, { a: [0, 0], b: [600, 0], level: l0, bulge: 200 });
  [p2, dr] = M.addDoor(p2, { type: typeNamed(p2, "door", "type.door.90x210"), host: w, t: 200 });
  const at = (r) => { const g = M.element(r, w).geom; return AR.pathOf(g).at(M.element(r, dr).geom.t); };
  const before = at(p2), p3 = M.dragWall(p2, w, [30, 50]);
  assert.equal(M.element(p3, w).geom.bulge, 200); near(M.element(p3, dr).geom.t, 200, 1e-6);
  near(G.dist(at(p3), G.add(before, [30, 50])), 0, 1e-6);
  // an arc wall that follows an L-join keeps its turn: the bulge scales with the chord
  let p4 = M.createProject({ guid: "g", date: new Date(0) }), s1, aw; const m0 = M.levels(p4)[0].id;
  [p4, s1] = M.addWall(p4, { a: [0, 0], b: [0, 400], level: m0 });
  [p4, aw] = M.addWall(p4, { a: [0, 400], b: [600, 400], level: m0, bulge: 150 });
  const sw = (r) => AR.arcOf(M.element(r, aw).geom.a, M.element(r, aw).geom.b, M.element(r, aw).geom.bulge).sweep, sw0 = sw(p4);
  const p5 = M.moveJoined(p4, [s1], [-200, 0]); near(sw(p5), sw0, 1e-9); assert.deepEqual(M.element(p5, aw).geom.a, [-200, 400]);
  // (3) the Move tool keeping joins next to a pinned wall: the move goes ahead, the pinned wall stays
  const pinned = MX.pin(p4, [aw]), p6 = M.moveJoined(pinned, [s1], [-200, 0]);
  assert.deepEqual(M.element(p6, s1).geom.a, [-200, 0]); assert.deepEqual(M.element(p6, aw).geom.a, [0, 400]);
  // (4) the sweep limit: 270 degrees
  assert.equal(code(() => M.addWall(p2, { a: [0, 0], b: [600, 0], level: l0, bulge: 1e7 })), "ARC_SWEEP");
  assert.equal(code(() => M.reshape(p2, w, { bulge: 1e7 })), "ARC_SWEEP");
  assert.equal(code(() => M.reshape(p2, w, { b: [20, 0] })), "ARC_SWEEP");
  assert.ok(AR.sweepOk([0, 0], [600, 0], 300) && !AR.sweepOk([0, 0], [600, 0], 300 * Math.tan(3 * Math.PI / 8) + 1));
});

done("tool-gaps.test.mjs");
