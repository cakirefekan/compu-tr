// 3d.compu.tr: areas for architects. Net room areas (mahal listesi), the region walls enclose
// ("click inside the walls to make a room"), gross storey areas (brut kat alani) and the imar
// figures of a parcel: TAKS, KAKS, building height (Hmax) and setbacks (cekme mesafeleri).
// Everything is read in world coordinates, centimetres, z up; plans are (x, y).
// Polygons are lists of [x, y]; a polygon with holes is [outer, hole, ...] (outer counter-clockwise).
// Unions and differences use manifold's CrossSection (boolean.js load()); the functions that need
// it are synchronous once ready() has resolved (checks run on every change and cannot wait), and
// throw Error("areas: not ready") before that. roomAt waits by itself.
import * as M from "./mesh.js";
import * as R from "./recipes.js";
import { worldPoints, matrixOf, storeyOf, ancestors } from "./scene.js";
import { load } from "./boolean.js";
import { Vector3 } from "../vendor/three/three.module.js";

let W = null;
// load the geometry engine; resolves to it
export async function ready() { if (!W) W = await load(); return W; }
export const isReady = () => !!W;
function engine() { if (!W) throw new Error("areas: not ready"); return W; }

// wall pieces closer than this (cm) still close a room: a corner drawn a few millimetres short
const GAP = 1;
// what is not part of a building: the site, helpers, air, trees (nor are their parts)
const NOT_BUILDING = new Set(["parcel", "terrain", "guide", "room", "plant", "furniture", "underlay", "foundation", "rebar", "lintel", "layer", "roofpart", "railing"]);
// what bounds a room: walls, and the columns walls stop at
const BOUNDS = new Set(["wall", "column"]);
// what a gross area is made of, besides the walls and what they enclose: slabs, and massing
// shapes that stand by themselves (not the parts of a chair)
const loose = (scene, o) => { const p = scene.objects.find(x => x.id === o.parent); return !p || p.kind === "storey" || p.kind === "building"; };
const isFloor = (scene, o) => o.kind === "slab" || (o.kind === "shape" && loose(scene, o));

// ---------- small plane geometry ----------
const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const polyArea = (p) => Math.abs(area2(p));
const ccw = (p) => (area2(p) < 0 ? p.slice().reverse() : p.slice());
function inside([x, y], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function segDist([x, y], a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)) : 0;
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
}
// inside the polygon or within tol of its edge
export function inPoly(p, poly, tol = 0) {
  if (inside(p, poly)) return true;
  return tol > 0 && poly.some((a, i) => segDist(p, a, poly[(i + 1) % poly.length]) <= tol);
}

// ---------- footprints ----------
// An object seen from above: the plan projections of its faces that look up. Any solid is covered,
// seen from above, exactly by the faces that look up, so this is its true outline (a box, an L, a
// gable, a wall with a door or a window in it: the opening does not show from above).
// -> [[outer, hole, ...], ...], one polygon a face, not merged (the engine merges them)
function upFaces(o) {
  const mesh = o.mesh && o.mesh.f.length ? o.mesh : R.isSized(o.recipe) ? R.make(o.recipe) : null;
  if (!mesh || !mesh.f.length) return [];
  const v = mesh === o.mesh ? worldPoints(o) : worldPoints({ ...o, mesh });
  const wm = { v, f: mesh.f }, out = [];
  for (let i = 0; i < mesh.f.length; i++) {
    if (!(M.faceNormal(wm, i)[2] > 1e-4)) continue;
    const loops = mesh.f[i].map(l => l.map(k => [v[k][0], v[k][1]])).filter(l => l.length >= 3 && polyArea(l) > 1e-9);
    if (loops.length) out.push(loops);
  }
  return out;
}
// the objects of a storey (by id), or of the top of the tree (storeyId empty)
function onStorey(scene, storeyId) {
  return scene.objects.filter(o => ((storeyOf(scene, o) || {}).id || "") === (storeyId || ""));
}
// 1. the walls of a storey seen from above: [{id, name, polys: [[outer, hole, ...], ...]}]
// (each face that looks up is one polygon; a closed-path wall gives a ring: an outline and a hole)
export function wallFootprints(scene, storeyId) {
  return onStorey(scene, storeyId).filter(o => o.kind === "wall").map(o => ({ id: o.id, name: o.name, polys: upFaces(o) }));
}

// ---------- the engine's sections ----------
// polygons with holes -> one section; made: every section made, to free afterwards
function section(w, polys, made) {
  const parts = polys.map(loops => { const s = w.CrossSection.evenOdd(loops); made.push(s); return s; });
  if (!parts.length) { const e = new w.CrossSection([]); made.push(e); return e; }
  const u = parts.length === 1 ? parts[0] : w.CrossSection.union(parts);
  made.push(u);
  return u;
}
const keep = (made, s) => { made.push(s); return s; };
const toPolys = (s) => s.toPolygons().map(l => l.map(p => [p[0], p[1]]));
// a section's pieces as {outline (ccw), holes (cw), area}
function pieces(s, made) {
  return s.decompose().map(p => {
    made.push(p);
    const loops = toPolys(p).sort((a, b) => polyArea(b) - polyArea(a));
    return { part: p, outline: ccw(loops[0]), holes: loops.slice(1).map(l => ccw(l).reverse()), area: p.area() };
  });
}
// the walls (and columns) of a storey as one closed section, small gaps closed
function boundsOf(w, scene, storeyId, made) {
  const polys = onStorey(scene, storeyId).filter(o => BOUNDS.has(o.kind)).flatMap(upFaces);
  const u = section(w, polys, made);
  if (u.isEmpty()) return u;
  return keep(made, keep(made, u.offset(GAP / 2, "Miter")).offset(-GAP / 2, "Miter"));
}
// the regions walls enclose: what is left of a big box around them, without the part open to outside
function enclosed(w, walls, made) {
  if (walls.isEmpty()) return [];
  const b = walls.bounds(), pad = 100;
  const lo = [b.min[0] - pad, b.min[1] - pad], hi = [b.max[0] + pad, b.max[1] + pad];
  const box = keep(made, new w.CrossSection([[lo, [hi[0], lo[1]], hi, [lo[0], hi[1]]]]));
  const rest = keep(made, box.subtract(walls));
  // a piece that reaches the box's edge is the outside
  return pieces(rest, made).filter(p => { const q = p.part.bounds(); return q.min[0] > lo[0] + 1e-6 && q.min[1] > lo[1] + 1e-6 && q.max[0] < hi[0] - 1e-6 && q.max[1] < hi[1] - 1e-6; });
}
function freeAll(made) { for (const x of made) try { x.delete(); } catch { } }

// 2. the room around a plan point: the region the storey's walls close that holds point [x, y]
// -> {outline: [[x, y], ...] (ccw), holes: [[[x, y], ...], ...] (cw), area (cm²)}, or null when the
// point is in a wall or not closed in (a wall missing, a gap wider than 1 cm)
export async function roomAt(scene, point, storeyId) {
  const w = await ready(), made = [];
  try {
    const walls = boundsOf(w, scene, storeyId, made);
    for (const p of enclosed(w, walls, made)) {
      if (p.part.windingNumber([[point[0], point[1]]])[0] > 0) return { outline: p.outline, holes: p.holes, area: p.area };
    }
    return null;
  } finally { freeAll(made); }
}

// ---------- rooms: the mahal listesi ----------
// a room's net area (cm²): its recipe's outline, else the faces its free shape stands on
export function roomArea(o) {
  // net: the stair well over its floor (its holes) left out
  if (o.recipe && o.recipe.type === "room" && o.recipe.params && Array.isArray(o.recipe.params.outline)) return R.roomNetArea(o.recipe.params);
  const wm = { v: worldPoints(o), f: o.mesh.f };
  if (!wm.v.length) return 0;
  const lo = M.bounds(wm.v).lo[2], tol = 1e-3 * Math.max(1, M.scaleOf(wm.v));
  let a = 0;
  for (let i = 0; i < wm.f.length; i++) {
    if (M.faceNormal(wm, i)[2] < -0.999 && wm.f[i][0].every(k => Math.abs(wm.v[k][2] - lo) < tol)) a += M.faceArea(wm, i);
  }
  return a;
}
function roomHeight(o) {
  if (o.recipe && o.recipe.type === "room" && o.recipe.params && o.recipe.params.height > 0) return o.recipe.params.height;
  if (!o.mesh.v.length) return 0;
  const b = M.bounds(worldPoints(o));
  return b.hi[2] - b.lo[2];
}
// 3. -> {rows: [{id, name, storey, storeyId, area, height, volume}], storeys: [{id, name, elevation,
// count, area, volume}] (by level, rooms on no storey under id ""), total: {count, area, volume}}
// area cm², height cm, volume cm³ (net: area × height for a sized room, else the solid's volume)
export function roomTable(scene) {
  const rows = scene.objects.filter(o => o.kind === "room").map(o => {
    const st = storeyOf(scene, o), area = roomArea(o), height = roomHeight(o);
    const sized = o.recipe && o.recipe.type === "room";
    const volume = sized || !M.isClosed(o.mesh) ? area * height : Math.abs(M.volume({ v: worldPoints(o), f: o.mesh.f }));
    return { id: o.id, name: o.name, storey: st ? st.name : "", storeyId: st ? st.id : "", area, height, volume };
  });
  const by = new Map();
  for (const r of rows) {
    if (!by.has(r.storeyId)) {
      const st = scene.objects.find(o => o.id === r.storeyId);
      by.set(r.storeyId, { id: r.storeyId, name: r.storey, elevation: st ? st.elevation || 0 : -Infinity, count: 0, area: 0, volume: 0 });
    }
    const s = by.get(r.storeyId);
    s.count++; s.area += r.area; s.volume += r.volume;
  }
  const storeys = [...by.values()].sort((a, b) => a.elevation - b.elevation);
  for (const s of storeys) if (s.elevation === -Infinity) s.elevation = null;
  const total = rows.reduce((t, r) => ({ count: t.count + 1, area: t.area + r.area, volume: t.volume + r.volume }), { count: 0, area: 0, volume: 0 });
  return { rows, storeys, total };
}

// ---------- gross storey area ----------
// The gross area (brut alan) of a storey: what its walls (and columns) cover together with the regions
// they close in, joined with its slabs and its massing shapes, all seen from above. Measured to
// the outer face of the walls, as imar counts it; a slab that runs out past the walls (a balcony)
// adds its part. Empty walls and no slab: 0.
function grossSection(w, scene, storeyId, made) {
  const walls = boundsOf(w, scene, storeyId, made);
  const rooms = enclosed(w, walls, made).map(p => p.part);
  const floors = section(w, onStorey(scene, storeyId).filter(o => isFloor(scene, o)).flatMap(upFaces), made);
  const all = [walls, ...rooms, floors].filter(s => !s.isEmpty());
  if (!all.length) return keep(made, new w.CrossSection([]));
  return all.length === 1 ? all[0] : keep(made, w.CrossSection.union(all));
}
// 4. the gross area of a storey (cm²); storeyId empty: what stands on no storey
export function grossArea(scene, storeyId) {
  const w = engine(), made = [];
  try { return grossSection(w, scene, storeyId, made).area(); } finally { freeAll(made); }
}
// the same as outlines: [{outline, holes, area}]
export function grossOutline(scene, storeyId) {
  const w = engine(), made = [];
  try { return pieces(grossSection(w, scene, storeyId, made), made).map(({ outline, holes, area }) => ({ outline, holes, area })); } finally { freeAll(made); }
}

// ---------- parcel and imar ----------
// the parcel's outline in the world (its recipe's outline is in its own coordinates)
export function parcelOutline(p) {
  const m = matrixOf(p), v = new Vector3();
  const out = ((p.recipe && p.recipe.params && p.recipe.params.outline) || []).map(q => v.set(Number(q[0]), Number(q[1]), 0).applyMatrix4(m).toArray());
  return { pts: out.map(q => [q[0], q[1]]), level: out.length ? out.reduce((s, q) => s + q[2], 0) / out.length : p.pos[2] };
}
// The parcel shrunk by its setbacks: every edge moved in by its own distance, the corners where the
// moved edges meet (mitred). The front edge(s) by front; an edge that faces away from the front
// (more than 135°) by rear; the others by side. frontEdge: an edge's index (edge i runs from point i
// to point i + 1) or a list of them (a corner parcel has two fronts). -> {pts, edges: ["front" |
// "side" | "rear"]}. Setbacks larger than the parcel give a crossed outline (nothing can be built).
export function buildable(outline, { front = 0, side = 0, rear = 0, frontEdge = 0 } = {}) {
  const n = outline.length;
  if (n < 3) return { pts: [], edges: [] };
  const s = area2(outline) > 0 ? 1 : -1;
  const fronts = new Set((Array.isArray(frontEdge) ? frontEdge : [frontEdge]).map(i => Math.round(Number(i))).filter(i => i >= 0 && i < n));
  if (!fronts.size) fronts.add(0);
  // each edge's way in (unit, toward the parcel)
  const inward = outline.map((a, i) => {
    const b = outline[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    return [-dy / L * s, dx / L * s];
  });
  const fn = [...fronts].reduce((m, i) => [m[0] + inward[i][0], m[1] + inward[i][1]], [0, 0]), fl = Math.hypot(...fn) || 1;
  const edges = inward.map((d, i) => (fronts.has(i) ? "front" : (d[0] * fn[0] + d[1] * fn[1]) / fl < -Math.SQRT1_2 - 1e-9 ? "rear" : "side"));
  const dist = edges.map(e => Math.max(0, Number({ front, side, rear }[e]) || 0));
  // edge i moved in: the line through a + inward·d along the edge
  const line = (i) => { const a = outline[i], b = outline[(i + 1) % n], d = dist[i], k = inward[i]; return [[a[0] + k[0] * d, a[1] + k[1] * d], [b[0] - a[0], b[1] - a[1]]]; };
  const pts = outline.map((_, i) => {
    const [p1, d1] = line((i - 1 + n) % n), [p2, d2] = line(i);
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9 * Math.hypot(...d1) * Math.hypot(...d2)) return p2;
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
    return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  });
  return { pts, edges };
}
// the storeys at or above the parcel's level, lowest first
function storeysAbove(scene, level) {
  return scene.objects.filter(o => o.kind === "storey" && (o.elevation || 0) >= level - 1).sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
}
// 5. -> {parcelArea (cm²), footprint (cm²: the ground storey's gross area), taks, kaks, height (cm, the
// building's highest point over the parcel's level), level, buildable: [[x, y], ...], edges,
// setbacksOk, outside: [names of what crosses the setbacks], storeys: [{id, name, area}],
// limits: {taks, kaks, hmax}, ok: {taks, kaks, hmax, setbacks}}, or null when there is no parcel.
// parcelId empty: the first parcel. The building: everything but parcels, terrain, guides, rooms and
// plants. Its gross area (KAKS) adds up the storeys at or above the parcel's level (no basements);
// with no storeys, what stands on the ground counts once.
export function imar(scene, parcelId) {
  const w = engine();
  const parcel = scene.objects.find(o => o.kind === "parcel" && (!parcelId || o.id === parcelId));
  if (!parcel) return null;
  const P = (parcel.recipe && parcel.recipe.params) || {};
  const { pts: outline, level } = parcelOutline(parcel);
  const parcelArea = polyArea(outline);
  const bld = buildable(outline, P);
  const building = scene.objects.filter(o => o.mesh && o.mesh.f.length && !NOT_BUILDING.has(o.kind) && !ancestors(scene, o).some(a => NOT_BUILDING.has(a.kind)));
  // height
  let top = -Infinity;
  for (const o of building) for (const q of worldPoints(o)) top = Math.max(top, q[2]);
  const height = top === -Infinity ? 0 : Math.max(0, top - level);
  // areas
  const above = storeysAbove(scene, level);
  const storeys = above.length ? above.map(s => ({ id: s.id, name: s.name, area: grossArea(scene, s.id) })) : [{ id: "", name: "", area: grossArea(scene, "") }];
  const footprint = storeys[0].area, gross = storeys.reduce((t, s) => t + s.area, 0);
  // setbacks: each thing's outline from above, beyond the buildable area (0.5 cm let through)
  const outside = [], made = [];
  try {
    const okArea = bld.pts.length >= 3 && area2(bld.pts) * area2(outline) > 0
      ? keep(made, keep(made, new w.CrossSection([ccw(bld.pts)])).offset(0.5, "Miter")) : keep(made, new w.CrossSection([]));
    for (const o of building) {
      const f = upFaces(o);
      if (!f.length) continue;
      const out = keep(made, section(w, f, made).subtract(okArea));
      if (!out.isEmpty() && out.area() > 1e-3) outside.push(o.name);
    }
  } finally { freeAll(made); }
  const lim = (x) => (x == null || x === "" || !Number.isFinite(Number(x)) || Number(x) <= 0 ? null : Number(x));
  const limits = { taks: lim(P.taks), kaks: lim(P.kaks), hmax: lim(P.hmax) };
  const taks = parcelArea ? footprint / parcelArea : 0, kaks = parcelArea ? gross / parcelArea : 0;
  const eps = 1e-9;
  return {
    parcelArea, footprint, taks, kaks, height, level, buildable: bld.pts, edges: bld.edges,
    setbacksOk: !outside.length, outside, storeys, limits,
    ok: {
      taks: limits.taks == null || taks <= limits.taks + eps,
      kaks: limits.kaks == null || kaks <= limits.kaks + eps,
      hmax: limits.hmax == null || height <= limits.hmax + 1e-6,
      setbacks: !outside.length,
    },
  };
}
