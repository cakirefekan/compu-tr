// 3d.compu.tr: areas for architects. Net room areas (mahal listesi), the region walls enclose
// ("click inside the walls to make a room"), gross storey areas (brut kat alani) and the imar
// figures of a parcel: TAKS, KAKS, building height (Hmax) and setbacks (cekme mesafeleri).
// Everything is read in world coordinates, centimetres, z up; plans are (x, y).
// Polygons are lists of [x, y]; a polygon with holes is [outer, hole, ...] (outer counter-clockwise).
// Unions and differences use manifold's CrossSection (boolean.js load()); the functions that need
// it are synchronous once ready() has resolved (checks run on every change and cannot wait), and
// throw Error("areas: not ready") before that. roomAt waits by itself.
import * as M from "../core/mesh.js";
import * as R from "./recipes.js";
import { worldPoints, matrixOf, storeyOf, ancestors } from "./scene.js";
import { classify } from "./classify.js";
export { classify };
import { heightAt } from "../core/shape.js";
import { load } from "../core/boolean.js";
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
// (one its reader called site works, an open terrace on the ground, is none of the building's)
const isFloor = (scene, o) => (o.kind === "slab" || (o.kind === "shape" && loose(scene, o))) && !(o.data && o.data.site === true);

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
export function upFaces(o) {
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
// a room's clear height: from its finished floor to its finished ceiling (its own layers, those that are not
// hidden); without layers the room as drawn. lo, hi: the two levels in the world. Every list, sheet, panel and file
// says this one height
export function roomClear(scene, o) {
  const raw = roomHeight(o), base = o.recipe && o.recipe.type === "room" ? new Vector3(0, 0, 0).applyMatrix4(matrixOf(o)).z : o.mesh.v.length ? M.bounds(worldPoints(o)).lo[2] : o.pos[2];
  let lo = base, hi = base + raw, ceil = Infinity;
  for (const x of scene.objects) if (x.kind === "layer" && x.parent === o.id && (x.part === "floor" || x.part === "plaster") && x.mesh.v.length && !x.hidden) {
    const b = M.bounds(worldPoints(x)); if (x.part === "floor") lo = Math.max(lo, b.hi[2]); else ceil = Math.min(ceil, b.lo[2]);
  }
  if (Number.isFinite(ceil)) hi = ceil;
  return { lo, hi, height: hi - lo, raw, base };
}
// 3. -> {rows: [{id, name, storey, storeyId, area, height, volume}], storeys: [{id, name, elevation,
// count, area, volume}] (by level, rooms on no storey under id ""), total: {count, area, volume}}
// area cm², height cm (clear), volume cm³ (net: area × height; a free solid's own less what floor and ceiling take)
export function roomTable(scene) {
  const rows = scene.objects.filter(o => o.kind === "room").map(o => {
    const st = storeyOf(scene, o), area = roomArea(o), { height, raw } = roomClear(scene, o);
    const sized = o.recipe && o.recipe.type === "room";
    const volume = sized || !M.isClosed(o.mesh) ? area * height : Math.abs(M.volume({ v: worldPoints(o), f: o.mesh.f })) - area * (raw - height);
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

// The same for a slab to be laid: columns a little wider than the wall leave no teeth in its edge (steps out of
// less than TOOTH). A free end of a wall stays
const TOOTH = 6;
// (at an inner corner the column's corner stands in the corner itself: the two faces are carried on to meet)
function squareCorners(p) {
  const n = p.length, L = p.map((a, i) => { const b = p[(i + 1) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), out = [];
  const first = L.findIndex(l => l >= TOOTH); if (first < 0) return p;
  for (let s = 0; s < n;) {
    const i = (first + s) % n; let k = 1; while (k < n && L[(i + k) % n] < TOOTH) k++;
    const a = p[i], b = p[(i + 1) % n], c = p[(i + k) % n], d = p[(i + k + 1) % n], r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0];
    if (k > 1 && Math.abs(den) > 0.5 * Math.hypot(...r) * Math.hypot(...q)) { const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den; out.push([a[0] + r[0] * t, a[1] + r[1] * t]); }
    else for (let j = 1; j <= k; j++) out.push(p[(i + j) % n]);
    s += k;
  }
  return out;
}
export function floorOutline(scene, storeyId) {
  const w = engine(), made = [];
  try {
    const g = grossSection(w, scene, storeyId, made); if (g.isEmpty()) return [];
    const open = (s, d) => keep(made, keep(made, s.offset(-d, "Miter")).offset(d, "Miter"));
    const body = open(g, 30), rest = open(keep(made, g.subtract(body)), TOOTH / 2), all = rest.isEmpty() ? body : keep(made, body.add(rest));
    return pieces(body.isEmpty() ? g : keep(made, all.simplify(0.05)), made).map(({ outline, holes, area }) => ({ outline: squareCorners(outline), holes, area }));
  } finally { freeAll(made); }
}

// what the walls and columns of a storey close in, without its slabs (a balcony is outside); none before ready()
export function shellOf(scene, storeyId) { try { return grossOutline({ objects: scene.objects.filter(o => o.kind === "storey" || o.kind === "wall" || o.kind === "column") }, storeyId); } catch { return []; } }
export const inShell = (shell, q) => shell.some(p => inPoly(q, p.outline) && !p.holes.some(h => inPoly(q, h)));
// at a place in a wall T thick, across it n: is one side in the building and the other out of it?
export function oneSideOut(shell, at, n, T) { const d = T / 2 + 15, side = [1, -1].map(k => inShell(shell, [at[0] + n[0] * d * k, at[1] + n[1] * d * k])); return side[0] !== side[1]; }

// The true outline from above, notches and all, as loops [outer, hole, ...] (even-odd: an L stays an L, a yard is a
// hole). of a storey: its walls and columns with what they close in (walls that close nothing: with its slabs);
// skip(o): left out. coverOutline: of these things
export function wallsOutline(scene, storeyId, skip = () => false) {
  const w = engine(), made = [], sc = { ...scene, objects: scene.objects.filter(o => !BOUNDS.has(o.kind) && !isFloor(scene, o) || !skip(o)) };
  try {
    const walls = boundsOf(w, sc, storeyId, made), rooms = enclosed(w, walls, made).map(p => p.part);
    return loopsOf(rooms.length ? keep(made, w.CrossSection.union([walls, ...rooms])) : walls.isEmpty() ? walls : grossSection(w, sc, storeyId, made), made);
  } finally { freeAll(made); }
}
export function coverOutline(objs) {
  const w = engine(), made = [];
  try { return loopsOf(keep(made, keep(made, section(w, objs.flatMap(upFaces), made).offset(GAP / 2, "Miter")).offset(-GAP / 2, "Miter")), made); } finally { freeAll(made); }
}
const loopsOf = (s, made) => (s.isEmpty() ? [] : pieces(keep(made, s.simplify(0.1)), made).flatMap(p => [p.outline, ...p.holes.filter(h => polyArea(h) > 1e4)]));

// what a stair is for (o.data.use): inside a dwelling, shared by dwellings, elsewhere. When it says nothing: in a
// building of up to three storeys it is taken for one inside a dwelling
export const STAIR_USES = ["konut_ici", "ortak", "diger"];
export function stairUse(scene, o) { const said = o.data && o.data.use; return STAIR_USES.includes(said) ? said : scene.objects.filter(x => x.kind === "storey" && (x.elevation || 0) > -1).length > 3 ? "ortak" : "konut_ici"; }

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
// which way an edge of a plot (or a facade) looks: 0 north, 1 north-east, ... 7 north-west; north as in scene.north
export const FACING = { tr: ["kuzey", "kuzeydoğu", "doğu", "güneydoğu", "güney", "güneybatı", "batı", "kuzeybatı"], en: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] };
export function edgeFacing(outline, i, north = 0) {
  const a = outline[i], b = outline[(i + 1) % outline.length], s = area2(outline) > 0 ? 1 : -1, nx = (b[1] - a[1]) * s, ny = -(b[0] - a[0]) * s;
  return ((Math.round((Math.atan2(nx, ny) * 180 / Math.PI - north) / 45) % 8) + 8) % 8;
}
// The storeys, lowest first, and whether each one counts in TAKS and KAKS: one whose ceiling is over the
// plot's level does (a basement wholly under it does not), unless its own o.data.emsal says "evet" or
// "hayır" -> [{st, counted, why: "over" | "under" | "evet" | "hayir"}]
export function countedStoreys(scene, level) {
  return scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0)).map(st => {
    const said = st.data && st.data.emsal, over = (st.elevation || 0) + (st.height || 300) > level + 1;
    return said === "evet" ? { st, counted: true, why: "evet" } : said === "hayır" ? { st, counted: false, why: "hayir" } : { st, counted: over, why: over ? "over" : "under" };
  });
}
// the ground under a plan point: the highest terrain there -> (x, y) => z, or null where there is none
export function groundOf(scene) {
  const ts = scene.objects.filter(o => o.kind === "terrain" && o.mesh && o.mesh.f.length).map(o => { const m = { v: worldPoints(o), f: o.mesh.f }; return { m, tris: M.triangulate(m), b: M.bounds(m.v) }; });
  return (x, y) => { let best = null; for (const g of ts) { if (x < g.b.lo[0] || x > g.b.hi[0] || y < g.b.lo[1] || y > g.b.hi[1]) continue; const h = heightAt(g.m, x, y, g.tris); if (h !== null && (best === null || h > best)) best = h; } return best; };
}
// the level a plot lies at when it is drawn: the ground at the middle of its road's edge, else 0
export function plotLevel(scene, outline, frontEdge = 0) {
  const i = Math.max(0, Math.round(Number(Array.isArray(frontEdge) ? frontEdge[0] : frontEdge)) || 0) % outline.length, a = outline[i], b = outline[(i + 1) % outline.length];
  return groundOf(scene)((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ?? 0;
}
// What a plot's figures are about: the things of the building with the owner a reader would name. Site works
// (a garden wall, a road: classify.js, o.data.site), temporary works, the ground, helpers and air are not.
// -> {parts: [{o, owner}], left: [owner, ...] (loose things taken for site works without anyone saying so)}
export function buildingOf(scene, cls = classify(scene)) {
  const by = new Map(scene.objects.map(o => [o.id, o])), parts = [], left = new Set();
  for (const o of scene.objects) {
    if (!o.mesh || !o.mesh.f.length || NOT_BUILDING.has(o.kind) || ancestors(scene, o).some(a => NOT_BUILDING.has(a.kind))) continue;
    const c = cls.get(o.id), owner = by.get(c.owner) || o;
    if (c.temporary) continue;
    if (c.cat !== "site") parts.push({ o, owner });
    else if (!c.storeyId && !(owner.data && typeof owner.data.site === "boolean")) left.add(owner);
  }
  return { parts, left: [...left] };
}
// how far points are from each edge of the outline: + inside the plot, - over the edge. In a plot with no
// inward corner an edge is its whole line; else only the edge itself
export function edgeDistances(outline, pts) {
  const n = outline.length, s = area2(outline) > 0 ? 1 : -1, out = outline.map(() => Infinity);
  const turns = (i) => { const a = outline[i], b = outline[(i + 1) % n], c = outline[(i + 2) % n]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * s; };
  const convex = outline.every((_, i) => turns(i) > -1e-6);
  for (const q of pts) for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const d = convex ? ((q[1] - a[1]) * dx - (q[0] - a[0]) * dy) / L * s : segDist(q, a, b) * (inside(q, outline) ? 1 : -1);
    if (d < out[i]) out[i] = d;
  }
  return out;
}
// A projection (cikma: a balcony, eaves) hangs at least a door's height over the ground; it may pass the
// approach line by 1.50 m but stays 3.00 m from the side and rear boundaries (PAIY art. 41)
export const PROJECTION = { clear: 200, past: 150, keep: 300 };
// 5. -> {parcelArea (cm²), footprint (cm²: the lowest counted storey's gross area), taks, kaks, height (cm,
// the building's highest point over the parcel's level: what a lesson's hmax() reads), level,
// buildable: [[x, y], ...], edges, setbacksOk, outside: [names of what crosses the setbacks],
// storeys: [{id, name, area}] (counted), limits: {taks, kaks, hmax} (null: none given),
// ok: {taks, kaks, hmax, setbacks} (booleans, as the lessons know them; no limit: true)}; and for reading:
//   kot, kotFrom       the level the height is measured from ("param" | "ground" | "level")
//   heightSlab, slabTop  the top of the last storey's ceiling slab over the kot (the regulation's building height)
//   ridge              the pitched roof's highest point over that slab (null: no pitched roof)
//   all                every storey: {id, name, area, counted, why}
//   sides              each edge: {i, side, len, need, measured (the nearest thing of the building), by: name}
//                      (body: the nearest of its walls, columns and floors; measured counts its eaves and balconies too)
//   crosses            the same edge by edge, a row each: {edge, side, need, measured, by, projection, allowed, ids: the
//                      things past it, the farthest first}
//   over               what crosses the approach line: [{id, name, edge, side, need, measured, by, projection, allowed}]
//   left               loose things taken for site works: [{id, name}]
//   state              {taks, kaks, hmax: "ok" | "bad" | "none" (no limit given) | "empty" (no wall or slab yet), setbacks: "ok" | "warn" | "bad"}
// or null when there is no parcel. parcelId empty: the first parcel. KAKS adds up the counted storeys; with
// no storeys, what stands on the ground counts once.
export function imar(scene, parcelId) {
  const w = engine();
  const parcel = scene.objects.find(o => o.kind === "parcel" && (!parcelId || o.id === parcelId));
  if (!parcel) return null;
  const P = (parcel.recipe && parcel.recipe.params) || {};
  const { pts: outline, level } = parcelOutline(parcel);
  const parcelArea = polyArea(outline);
  const bld = buildable(outline, P);
  const { parts, left } = buildingOf(scene);
  // height
  let top = -Infinity;
  for (const { o } of parts) for (const q of worldPoints(o)) top = Math.max(top, q[2]);
  const height = top === -Infinity ? 0 : Math.max(0, top - level);
  // areas
  const all = countedStoreys(scene, level).map(({ st, counted, why }) => ({ id: st.id, name: st.name, area: grossArea(scene, st.id), counted, why }));
  const storeys = all.length ? all.filter(s => s.counted).map(({ id, name, area }) => ({ id, name, area })) : [{ id: "", name: "", area: grossArea(scene, "") }];
  const footprint = storeys.length ? storeys[0].area : 0, gross = storeys.reduce((t, s) => t + s.area, 0);
  // the regulation's height: from the kot to the top of the last built storey's ceiling slab
  const said = P.kot != null && P.kot !== "" && Number.isFinite(Number(P.kot)), i0 = Math.max(0, bld.edges.indexOf("front"));
  const ground = said || !outline.length ? null : (() => { const a = outline[i0], b = outline[(i0 + 1) % outline.length]; return groundOf(scene)((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); })();
  const kot = said ? Number(P.kot) : ground ?? level, kotFrom = said ? "param" : ground != null ? "ground" : "level";
  const last = storeys.filter(s => s.id && s.area > 1).map(s => scene.objects.find(o => o.id === s.id)).pop();
  let slabTop = top === -Infinity ? kot : top;
  if (last) {
    const z0 = last.elevation || 0, z1 = z0 + (last.height || 300), over = parts.filter(({ o }) => o.kind === "slab").map(({ o }) => M.bounds(worldPoints(o)).hi[2]).filter(z => z > (z0 + z1) / 2 && z < z1 + 60);
    slabTop = over.length ? Math.max(...over) : z1;
  }
  let ridgeZ = -Infinity;
  for (const { o } of parts) if (o.kind === "roof" && !(o.recipe && o.recipe.params && o.recipe.params.form === "flat")) for (const q of worldPoints(o)) ridgeZ = Math.max(ridgeZ, q[2]);
  // setbacks: each thing's outline from above, beyond the buildable area (0.5 cm let through)
  const made = [], outs = new Map(), sides = bld.edges.map((side, i) => { const a = outline[i], b = outline[(i + 1) % outline.length]; return { i, side, len: Math.hypot(b[0] - a[0], b[1] - a[1]), need: Math.max(0, Number(P[side]) || 0), measured: null, by: "", body: null, bodyBy: "" }; }), crosses = new Map(), convex = outline.length > 2 && outline.every((_, i) => { const n = outline.length, a = outline[i], b = outline[(i + 1) % n], c = outline[(i + 2) % n]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * area2(outline) > -1e-6; });
  try {
    const okArea = bld.pts.length >= 3 && area2(bld.pts) * area2(outline) > 0
      ? keep(made, keep(made, new w.CrossSection([ccw(bld.pts)])).offset(0.5, "Miter")) : keep(made, new w.CrossSection([]));
    for (const { o, owner } of parts) {
      const f = upFaces(o);
      if (!f.length) continue;
      const d = edgeDistances(outline, f.flatMap(l => l[0]));
      d.forEach((x, i) => { if (sides[i].measured === null || x < sides[i].measured - 1e-6) { sides[i].measured = x; sides[i].by = owner.name; } });
      const low = M.bounds(worldPoints(o)).lo[2], projection = low >= kot + PROJECTION.clear;
      if (low < kot + PROJECTION.clear || ["wall", "column"].includes(o.kind)) d.forEach((x, i) => { if (sides[i].body === null || x < sides[i].body - 1e-6) { sides[i].body = x; sides[i].bodyBy = owner.name; } });
      const out = keep(made, section(w, f, made).subtract(okArea));
      if (out.isEmpty() || !(out.area() > 1e-3)) continue;
      // the edge it passes most
      const by = d.map((x, i) => sides[i].need - x), k = by.indexOf(Math.max(...by)), e = sides[k];
      const allowed = projection && by.every((x, i) => x <= 0.5 || (x <= PROJECTION.past + 0.5 && (sides[i].side === "front" || d[i] >= PROJECTION.keep - 0.5)));
      const row = { id: owner.id, name: owner.name, edge: k, side: e.side, need: e.need, measured: d[k], by: by[k], projection, allowed }, was = outs.get(owner.id);
      // (every edge it passes; of a plot with an inward corner the one it passes most)
      by.forEach((x, i) => {
        if (!(x > 0.5) || (!convex && i !== k)) return;
        const key = i + (projection ? "p" : ""), ok = projection && x <= PROJECTION.past + 0.5 && (sides[i].side === "front" || d[i] >= PROJECTION.keep - 0.5), c = crosses.get(key) || crosses.set(key, { edge: i, side: sides[i].side, need: sides[i].need, measured: Infinity, by: 0, projection, allowed: true, ids: [] }).get(key);
        c.allowed = c.allowed && ok; if (x > c.by) { c.by = x; c.measured = d[i]; c.ids = [owner.id, ...c.ids.filter(q => q !== owner.id)]; } else if (!c.ids.includes(owner.id)) c.ids.push(owner.id);
      });
      if (!was || (was.projection && !projection) || (was.projection === projection && row.by > was.by)) outs.set(owner.id, row);
    }
  } finally { freeAll(made); }
  const over = [...outs.values()];
  const lim = (x) => (x == null || x === "" || !Number.isFinite(Number(x)) || Number(x) <= 0 ? null : Number(x));
  const limits = { taks: lim(P.taks), kaks: lim(P.kaks), hmax: lim(P.hmax) };
  const taks = parcelArea ? footprint / parcelArea : 0, kaks = parcelArea ? gross / parcelArea : 0;
  // (columns alone cover next to nothing: no verdict before there is a wall or a slab)
  const bare = !parts.some(({ o }) => ["wall", "slab", "shape"].includes(o.kind));
  const eps = 1e-9, heightSlab = Math.max(0, slabTop - kot), st = (x, l, e) => (l == null ? "none" : x > l + e ? "bad" : bare ? "empty" : "ok");
  return {
    parcelId: parcel.id, parcelArea, footprint, gross, taks, kaks, height, level, buildable: bld.pts, edges: bld.edges,
    setbacksOk: !over.length, outside: over.map(x => x.name), storeys, limits,
    ok: {
      taks: limits.taks == null || taks <= limits.taks + eps,
      kaks: limits.kaks == null || kaks <= limits.kaks + eps,
      hmax: limits.hmax == null || height <= limits.hmax + 1e-6,
      setbacks: !over.length,
    },
    kot, kotFrom, slabTop, heightSlab, bare, ridge: ridgeZ > slabTop ? ridgeZ - slabTop : null, all, sides, over, crosses: [...crosses.values()].sort((a, b) => a.edge - b.edge), left: left.map(o => ({ id: o.id, name: o.name })),
    state: { taks: st(taks, limits.taks, eps), kaks: st(kaks, limits.kaks, eps), hmax: st(heightSlab, limits.hmax, 1e-6), setbacks: over.some(x => !x.projection) ? "bad" : over.some(x => !x.allowed) ? "warn" : "ok" },
  };
}
