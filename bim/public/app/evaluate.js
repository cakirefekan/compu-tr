// Parameters -> values -> geometry -> derived values, in one pass (p1-spec.md §4). Pure; runs in node.
//   evaluate(p, prev?) -> {project, values(id), typeValues(typeId), geom(id), room(id), faces(wallId),
//                           boundaryAt(level, point), wallBoundaryAt(level, point), issues: [{id, severity, key, args}]}
// geom(id) = {solids: [{mesh, material, part}], plan: {...}, cuts, bbox, ...per category}; prev: the evaluation of
// an earlier project, returned as it is when the project is the same object.
import * as Mo from "./model.js";
import * as G from "./geom/util.js";
import { frame, joins, body as wallBody } from "./geom/walls.js";
import { slab } from "./geom/slabs.js";
import { roofSurface, roofBody } from "./geom/roof.js";
import { insert, cutOf, voidBox, column, component } from "./geom/parts.js";
import { stair, ramp, railing, sidePath } from "./geom/stairs.js";
import { plan as roomPlan } from "./geom/rooms.js";
import { instanceValues, typeValues } from "./resolve.js";

const EMPTY = { solids: [], plan: {}, cuts: [], bbox: null };
// (P2b) values a category works out from the rest of the project (a revision cloud's revision number, date and issue:
// sheets/revisions.js registers): fn(p, el, values) -> the values to add
const DERIVED = new Map();
export function registerDerived(category, fn) { DERIVED.set(category, fn); }
export function evaluate(p, prev) {
  if (prev && prev.project === p) return prev;
  const vals = new Map(), geoms = new Map(), rooms = new Map(), faces = new Map(), issues = [];
  const issue = (id, severity, key, args = {}) => issues.push({ id, severity, key, args });
  const lev = (id) => Mo.elevationOf(p, id), el = (id) => Mo.element(p, id);
  const layersOf = (e) => Mo.typeOf(p, e).layers || [];
  const put = (id, g) => { g.solids = g.solids || []; g.cuts = g.cuts || []; g.plan = g.plan || {}; g.bbox = G.bboxOf(g.solids.map(s => s.mesh)); geoms.set(id, g); };
  const by = (cat) => p.elements.filter(e => e.category === cat);

  // ---- values (type, instance, formulas)
  for (const e of p.elements) {
    const fam = Mo.familyOf(p, e), ty = Mo.typeOf(p, e);
    if (!fam || !ty) { issue(e.id, "error", "issue.BROKEN", {}); vals.set(e.id, {}); continue; }
    const r = instanceValues(fam, ty, e); vals.set(e.id, { ...r.values });
    for (const i of r.issues) issue(e.id, i.severity, i.key, i.args);
  }
  for (const e of p.elements) { const fn = DERIVED.get(e.category); if (fn && vals.has(e.id)) Object.assign(vals.get(e.id), fn(p, e, vals.get(e.id))); }
  const V = (id) => vals.get(id);
  const fam = (e) => Mo.familyOf(p, e);

  // ---- shafts
  const shafts = by("opening").filter(e => fam(e).template === "opening.shaft").map(e => {
    const v = V(e.id), z0 = lev(v.baseConstraint) + v.baseOffset, z1 = lev(v.topConstraint) + v.topOffset;
    if (!(z1 > z0)) issue(e.id, "error", "issue.SHAFT_HEIGHT");
    put(e.id, { plan: { outline: e.geom.loop }, z0, z1, solids: [] });
    return { id: e.id, loop: e.geom.loop, z0, z1 };
  });
  const missed = (hostId, list) => { for (const s of list) issue(s, "warning", "issue.SHAFT_EDGE", { host: hostId }); };
  const solidsOf = (layers) => layers.map(l => ({ mesh: l.mesh, material: l.material, part: l.function, volume: l.volume }));

  // ---- floors and ceilings
  for (const e of [...by("floor"), ...by("ceiling")]) {
    const v = V(e.id), ls = layersOf(e), T = ls.reduce((s, l) => s + l.thickness, 0), z = lev(v.level) + v.heightOffset;
    const [z0, z1] = e.category === "floor" ? [z - T, z] : [z, z + T];
    const s = slab(e.geom.loop, ls, z0, z1, shafts); missed(e.id, s.misses);
    v.area = s.area; v.perimeter = s.perimeter; if (e.category === "floor") v.volume = s.volume;
    put(e.id, { solids: solidsOf(s.layers), plan: { outline: e.geom.loop, holes: s.holes }, z0, z1, slab: s });
  }
  // ---- roofs
  for (const e of by("roof")) {
    const v = V(e.id), ls = layersOf(e), z0 = lev(v.baseLevel) + v.baseOffset, R = roofSurface(e.geom.edges, z0);
    if (R.error) { issue(e.id, "error", "issue." + R.error); put(e.id, { plan: { outline: e.geom.edges.map(x => x.a) } }); continue; }
    const B = roofBody(R, ls, shafts); missed(e.id, B.misses);
    v.area = B.area; v.volume = B.volume;
    put(e.id, { solids: B.cells.flatMap(c => solidsOf(c.layers)), plan: { outline: R.footprint, cells: B.cells.map(c => c.ring) }, roof: { surface: R, body: B, form: R.form }, z0 });
  }
  // ---- walls
  // (O-T, behaviour-map §34 U49) a top attached to several hosts: along the wall, the lowest underside of the hosts
  // over each stretch (a roof's surface, a floor's or ceiling's bottom where its loop covers the wall's line), the
  // wall's own top where none is over it; steps between stretches are 1e-3 cm wide
  function attachedTop(w, F, hosts, zFlat) {
    const ts = new Set([0, F.L, ...F.steps()]), at = F.loc;
    const rings = (h) => { const g = geoms.get(h.id); if (!g) return []; if (h.category === "roof" && g.roof) return g.roof.body.cells.map(c => c.ring); return h.geom.loop ? [h.geom.loop] : []; };
    for (const h of hosts) for (const r of rings(h)) for (const t of crossTs(F, r)) ts.add(Math.round(t * 1e6) / 1e6);
    // (over a host: inside its loop, or on its edge within half the wall's thickness, as a wall a floor was sketched on)
    const tol = (F.W || 0) / 2 + 1e-6, onRing = (q, r) => G.inside(q, r) || r.some((a, i) => G.segDist(q, a, r[(i + 1) % r.length]) <= tol);
    const under = (h, q) => { const g = geoms.get(h.id); if (!g) return null; if (!rings(h).some(r => onRing(q, r))) return null; if (h.category === "roof" && g.roof) return g.roof.body.under(q); return g.z0 !== undefined ? g.z0 : null; };
    const list = [...ts].sort((x, y) => x - y), out = [];
    for (let i = 0; i + 1 < list.length; i++) {
      const t0 = list[i], t1 = list[i + 1]; if (t1 - t0 < 1e-6) continue;
      const mid = at((t0 + t1) / 2), over = hosts.map(h => [h, under(h, mid)]).filter(x => x[1] !== null);
      const zAt = (t) => { if (!over.length) return zFlat; return Math.min(...over.map(([h]) => { const z = h.category === "roof" ? geoms.get(h.id).roof.body.under(at(t)) : geoms.get(h.id).z0; return z; })); };
      const a = out.length ? t0 + 1e-3 : t0;
      if (out.length && a >= t1) continue;
      out.push([a, zAt(t0)], [t1, zAt(t1)]);
    }
    return out.length ? out : [[0, zFlat], [F.L, zFlat]];
  }
  // where a wall's location line crosses a ring's edges, as t along it (an arc by its pieces at the steps)
  function crossTs(F, r) {
    const ts = [], knots = [0, ...F.steps(), F.L];
    for (let j = 0; j + 1 < knots.length; j++) {
      const p0 = F.loc(knots[j]), p1 = F.loc(knots[j + 1]);
      r.forEach((q, i) => { const x = G.segX(p0, p1, q, r[(i + 1) % r.length]); if (x) ts.push(knots[j] + x.s * (knots[j + 1] - knots[j])); });
    }
    return ts;
  }
  const walls = by("wall"), frames = new Map();
  for (const w of walls) frames.set(w.id, frame(w, layersOf(w), V(w.id)));
  const J = joins([...frames.values()]);
  for (const i of J.issues) issue(i.id, i.severity, i.key, i.args);
  const inserts = new Map();
  for (const e of p.elements) if (e.geom && e.geom.host && e.geom.t !== undefined) { if (!inserts.has(e.geom.host)) inserts.set(e.geom.host, []); inserts.get(e.geom.host).push(e); }
  for (const w of walls) {
    const v = V(w.id), F = frames.get(w.id), ls = layersOf(w);
    const baseHost = w.geom.attachBase && el(w.geom.attachBase), topHost = w.geom.attachTop && el(w.geom.attachTop);
    const zb = baseHost && geoms.get(baseHost.id)?.z1 !== undefined ? geoms.get(baseHost.id).z1 : lev(v.baseConstraint) + v.baseOffset;
    const zTopFlat = v.topConstraint ? lev(v.topConstraint) + v.topOffset : zb + v.unconnectedHeight;
    let top = [[0, zTopFlat], [F.L, zTopFlat]];
    const also = (w.geom.attachTopAlso || []).map(el).filter(Boolean);
    if (topHost && also.length) top = attachedTop(w, F, [topHost, ...also], zTopFlat);
    else if (topHost) {
      const g = geoms.get(topHost.id);
      if (g && topHost.category === "roof" && g.roof) {
        const ts = new Set([0, F.L, ...F.steps()]);
        for (const c of g.roof.body.cells) for (const t of crossTs(F, c.ring)) ts.add(t);
        top = [...ts].sort((x, y) => x - y).map(t => [t, g.roof.body.under(F.loc(t))]);
      } else if (g && g.z0 !== undefined) top = attachedTop(w, F, [topHost], zTopFlat);   // ("only the overlapped part will attach to the floor", U49)
    }
    v.topAttached = !!topHost; v.baseAttached = !!baseHost; v.length = F.L;
    if (v.topConstraint) v.unconnectedHeight = zTopFlat - zb;
    const zmin = Math.min(...top.map(q => q[1])), zmax = Math.max(...top.map(q => q[1]));
    if (!(zmin > zb + 1e-9)) { issue(w.id, "error", "issue.WALL_HEIGHT", { bottom: zb, top: zmin }); v.area = 0; v.volume = 0; put(w.id, { plan: {}, frame: F, zb }); continue; }
    // the cuts of what it hosts
    const holes = [];
    for (const h of inserts.get(w.id) || []) {
      const hv = V(h.id), z = lev(v.baseConstraint) + hv.sillHeight, c = { ...cutOf(h.geom.t, hv.width, z, hv.height), id: h.id };
      if (c.t0 < -1e-6 || c.t1 > F.L + 1e-6 || c.z0 < zb - 1e-6 || c.z1 > zmin + 1e-6) issue(h.id, "error", "issue.OPENING_OUTSIDE", { host: w.id });
      holes.push(c);
    }
    const B = wallBody(F, ls, J.ends.get(w.id), { zb, top }, holes);
    v.area = B.area; v.volume = B.volume; faces.set(w.id, B.faces);
    put(w.id, { solids: solidsOf(B.layers), plan: { outline: B.outline, core: B.coreOutline, layers: B.layerOutlines }, cuts: holes, frame: F, ends: J.ends.get(w.id), layers: ls, zb, top, zmin, zmax, flat: zmax - zmin < 1e-6, body: B });
  }
  // ---- doors, windows, wall openings
  for (const e of p.elements) {
    if (!(e.geom && e.geom.host && e.geom.t !== undefined)) continue;
    const v = V(e.id), host = el(e.geom.host), F = frames.get(e.geom.host);
    if (!host || !F) { issue(e.id, "error", "issue.NO_HOST"); put(e.id, {}); continue; }
    const hv = V(host.id), z = lev(hv.baseConstraint) + v.sillHeight;
    v.level = hv.baseConstraint; v.headHeight = v.sillHeight + v.height;
    const c = cutOf(e.geom.t, v.width, z, v.height);
    if (e.category === "opening") { put(e.id, { cuts: [c], void: voidBox(F, c), frame: F }); continue; }
    const g = insert(e.category, F, e.geom.t, v, z);
    put(e.id, { solids: g.solids, plan: g.plan, cuts: [c], void: voidBox(F, c), frame: F, z0: z });
  }
  // ---- columns and components
  for (const e of by("column")) {
    const v = V(e.id), z0 = lev(v.baseLevel) + v.baseOffset, z1 = lev(v.topLevel) + v.topOffset;
    if (!(z1 > z0)) { issue(e.id, "error", "issue.COLUMN_HEIGHT"); put(e.id, {}); continue; }
    const g = column(e.geom.at, v, z0, z1); put(e.id, { solids: g.solids, plan: { outline: g.outline, ...(g.arc ? { arc: g.arc } : {}) }, z0, z1 });
  }
  for (const e of by("component")) { const v = V(e.id), z0 = lev(v.level) + v.offset, g = component(fam(e).template, e.geom.at, v, z0); put(e.id, { solids: g.solids, plan: { outline: g.outline }, z0 }); }
  // ---- stairs, ramps, railings
  const runs = new Map();
  for (const e of [...by("stair"), ...by("ramp")]) {
    const v = V(e.id), z0 = lev(v.baseLevel) + v.baseOffset, z1 = lev(v.topLevel) + v.topOffset;
    const r = e.category === "stair" ? stair(e.geom.a, e.geom.b, z0, z1, v) : ramp(e.geom.a, e.geom.b, z0, z1, v);
    if (r.error) { issue(e.id, "error", "issue." + r.error); put(e.id, {}); continue; }
    for (const i of r.issues) issue(e.id, i.severity, i.key, i.args);
    v.height = z1 - z0;
    if (e.category === "stair") { v.actualRiserHeight = r.riser; if (!Number.isInteger(v.desiredRisers)) v.desiredRisers = r.risers; v.risers = r.risers; v.treads = r.treads; }
    else { v.slope = r.slope; v.length = r.run; }
    runs.set(e.id, r);
    put(e.id, { solids: r.solids, plan: { outline: r.outline, run: [e.geom.a, e.geom.b] }, run: r, z0, z1 });
  }
  for (const e of by("railing")) {
    const v = V(e.id);
    let path;
    if (e.geom.host) { const r = runs.get(e.geom.host); if (!r) { issue(e.id, "error", "issue.NO_HOST"); put(e.id, {}); continue; } path = sidePath(r, e.geom.side); v.level = V(e.geom.host).baseLevel; }
    else { const z = lev(v.level) + v.offset; path = e.geom.path.map(q => [q[0], q[1], z]); }
    const g = railing(path, v); put(e.id, { solids: g.solids, plan: { path: path.map(q => [q[0], q[1]]) }, path });
  }
  // ---- rooms
  const bounding = (levelId) => {
    const L = el(levelId), zc = lev(levelId) + (L ? V(levelId).computationHeight : 0) + 1, bodies = [];
    for (const w of walls) { const g = geoms.get(w.id), v = V(w.id); if (v.roomBounding && g.plan.outline && g.zb <= zc && zc < g.zmax) bodies.push(g.plan.outline); }
    for (const c of by("column")) { const g = geoms.get(c.id), v = V(c.id); if (v.roomBounding && g.plan.outline && g.z0 <= zc && zc < g.z1) bodies.push(g.plan.outline); }
    const lines = by("separation").filter(s => V(s.id).level === levelId).map(s => [s.geom.a, s.geom.b]);
    return { bodies, lines };
  };
  const cache = new Map(), boundaryAt = (levelId, point) => { if (!cache.has(levelId)) { const b = bounding(levelId); cache.set(levelId, roomPlan(b.bodies, b.lines)); } return cache.get(levelId).find(point); };
  // the automatic ceiling's loop: the same finder without room separation lines (the verified behaviour,
  // lessons/02-openings-ceilings-components/sources.md A3)
  const wallCache = new Map(), wallBoundaryAt = (levelId, point) => { if (!wallCache.has(levelId)) wallCache.set(levelId, roomPlan(bounding(levelId).bodies, [])); return wallCache.get(levelId).find(point); };
  // two rooms in one enclosed region (after a separation line is deleted, say): each carries a warning (our own rule);
  // (O-T, behaviour-map §34 U64) the first placed keeps the area, the others are redundant: no area, perimeter or
  // volume (so a schedule does not count the region twice), "Redundant room" in their tags, as the other program does
  const shared = new Map();
  for (const r of by("room")) {
    const v = V(r.id), loop = boundaryAt(v.level, r.geom.point), zbase = lev(v.level) + v.baseOffset;
    let ztop = lev(v.upperLimit) + v.limitOffset;
    v.unboundedHeight = ztop - zbase;
    for (const c of by("ceiling")) { const g = geoms.get(c.id), cv = V(c.id); if (cv.roomBounding && g.z0 > zbase && g.z0 < ztop && G.inside(r.geom.point, c.geom.loop)) ztop = g.z0; }
    const h = Math.max(0, ztop - zbase);
    v.enclosed = !!loop; v.area = loop ? loop.area : 0; v.perimeter = loop ? loop.perimeter : 0; v.volume = v.area * h; v.height = h;
    if (!loop) issue(r.id, "warning", "issue.NOT_ENCLOSED");
    else { const k = v.level + "|" + loop.loop.map(q => q.join(",")).join(";"), o = shared.get(k); if (o) { issue(r.id, "warning", "issue.ROOM_SHARED", { number: o.number }); if (!o.told) { issue(o.id, "warning", "issue.ROOM_SHARED", { number: String(v.number) }); o.told = true; } v.redundant = true; v.area = 0; v.perimeter = 0; v.volume = 0; } else shared.set(k, { id: r.id, number: String(v.number) }); }
    if (!v.redundant) v.redundant = false;
    rooms.set(r.id, { loop: loop ? loop.loop : null, holes: loop ? loop.holes : [], area: v.area, perimeter: v.perimeter, volume: v.volume, enclosed: !!loop, redundant: v.redundant, z0: zbase, z1: zbase + h });
    put(r.id, { plan: { outline: loop ? loop.loop : null, holes: loop ? loop.holes : [], point: r.geom.point }, z0: zbase, z1: zbase + h });
  }
  // ---- what has a plan only
  for (const e of [...by("separation"), ...by("grid")]) put(e.id, { plan: { line: [e.geom.a, e.geom.b] } });
  for (const e of by("level")) put(e.id, { z: V(e.id).elevation });
  // ---- P2a (B): annotation elements have no geometry; a region's area, a line's length; a door or window mark that
  // another of its category has is a warning (behaviour-map §19: the program warns and lets it be)
  for (const e of by("region")) { const v = V(e.id); if (v && e.geom.loops) v.area = Math.abs(G.area(e.geom.loops[0])) - e.geom.loops.slice(1).reduce((s, l) => s + Math.abs(G.area(l)), 0); }
  for (const e of [...by("detailline"), ...by("insulation"), ...by("detail")]) { const v = V(e.id), g = e.geom; if (v && g.a && g.b) v.length = G.dist(g.a, g.b); else if (v && g.c && g.r) v.length = g.r * Math.abs(((g.a1 ?? 360) - (g.a0 ?? 0))) * Math.PI / 180; }
  for (const cat of ["door", "window"]) {
    const seen = new Map();
    for (const e of by(cat)) { const m = V(e.id) && V(e.id).mark; if (m === undefined || m === "") continue; if (!seen.has(m)) seen.set(m, []); seen.get(m).push(e.id); }
    for (const [mark, ids] of seen) if (ids.length > 1) for (const id of ids) issue(id, "warning", "issue.MARK_TAKEN", { mark });
  }

  return {
    project: p, issues,
    values: (id) => vals.get(id),
    typeValues: (typeId) => Mo.typeValuesOf(p, typeId),
    geom: (id) => geoms.get(id) || EMPTY,
    room: (id) => rooms.get(id) || null,
    faces: (id) => faces.get(id) || null,
    boundaryAt, wallBoundaryAt,
    issuesOf: (id) => issues.filter(i => i.id === id),
  };
}
export { typeValues };
