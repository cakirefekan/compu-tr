// 3d.compu.tr: a scene is {unit, objects: [object, ...]}; an object is
// {id, name, color, pos: [x, y, z], rot: [x, y, z] (degrees, applied X then Y then Z), mesh, made, comp}.
// Inside the tool lengths are centimetres; unit ("m" | "cm" | "mm") is how the reader sees them and
// the unit of the numbers in the page's and the link's JSON.
// The mesh is in the object's own coordinates (for a new shape: standing on its origin), so that
// position says where the object stands. Scale is never kept: a resize changes the mesh itself,
// so that a distance typed in a tool is the same in the object and in the world.
// comp: a component. Objects with the same comp share one mesh: change one, all change (a window
// used twenty times). The JSON keeps the shared mesh once, in "defs".
// The format in pages and links (parse / toJSON):
//   {"unit": "m", "objects": [{"name": "Kutu", "box": [w, d, h], "at": [x, y, z], "rot": [0, 0, 45], "color": "#d33"},
//                {"name": "Boru", "cylinder": [r, h], "seg": 32}, {"sphere": r}, {"plane": [w, d]},
//                {"name": "Parça", "mesh": {"v": [[x, y, z], ...], "f": [[0, 1, 2, 3], ...]}},
//                {"name": "Pencere 2", "comp": "pencere", "at": [3, 0, 1]}],
//    "defs": {"pencere": {"v": [...], "f": [...]}}}
// A curve: {"name": "Yol", "curve": {"type": "smooth", "pts": [[x, y, z], ...], "closed": false, "seg": 8}}
// (types: poly, smooth, control; curve.js). Its mesh has edges and no faces.
import { Euler, Matrix4, Vector3 } from "../vendor/three/three.module.js";
import * as M from "../core/mesh.js";
import { UNITS, unitOf } from "../core/units.js";
import * as C from "../core/curve.js";
import { KINDS, kindOf, LIB_KIND } from "./kinds.js";
import { readable } from "./recipes.js";
import * as A from "./attrs.js";

export const COLORS = ["#4f7cff", "#e5533d", "#2fae6a", "#f2a516", "#9a5cf5", "#1fb5c9", "#e04f9a", "#8a8f99"];
export const MAX_OBJECTS = 5000;
export const FAR = 1e7;                    // nothing stands farther than 100 km from the origin (cm)
// library sizes that are counts, not lengths (they are not scaled by the unit)
// sizes that are not lengths: counts, ratios (a plot's TAKS and KAKS), angles (a roof's pitch), an edge's number
export const COUNTS = ["panes", "seats", "doors", "shelves", "steps", "taks", "kaks", "pitch", "frontEdge", "risers"];
// a recipe's sizes in another unit: lengths and points scaled, counts and yes/no kept
export function scaleParams(p, f, round) {
  // null is a size left open on purpose (a plot with no Hmax, a level that follows the ground): never 0
  const one = (x) => (round ? Math.round(x * f * 1e6) / 1e6 || 0 : x * f);
  // points, rings of points, lists of rings (a room's holes): every number in them
  const deep = (a) => a.map(q => (Array.isArray(q) ? deep(q) : one(Number(q))));
  return Object.fromEntries(Object.entries(p || {}).map(([a, b]) => [a,
    b == null ? null : typeof b === "boolean" || typeof b === "string" || COUNTS.includes(a) ? b
      : Array.isArray(b) ? deep(b)
      : one(Number(b))]));
}
let nextId = 1;
export const newId = (p = "o") => p + (nextId++) + Math.random().toString(36).slice(2, 6);

export function matrixOf(o) {
  const m = new Matrix4().makeRotationFromEuler(new Euler(...o.rot.map(d => d * Math.PI / 180), "XYZ"));
  m.setPosition(o.pos[0], o.pos[1], o.pos[2]);
  return m;
}
// the object's points in the world
export function worldPoints(o) {
  const m = matrixOf(o), v = new Vector3();
  return o.mesh.v.map(p => v.set(p[0], p[1], p[2]).applyMatrix4(m).toArray());
}
export const worldMesh = (o) => ({ v: worldPoints(o), f: o.mesh.f });
// a world mesh back into the object's own coordinates
export function toLocal(o, mesh) {
  const inv = matrixOf(o).invert(), v = new Vector3();
  return { v: mesh.v.map(p => v.set(p[0], p[1], p[2]).applyMatrix4(inv).toArray()), f: mesh.f };
}
export function worldBounds(objs) {
  return M.bounds(objs.flatMap(worldPoints));
}

const num = (x, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);
const vec = (a, d) => (Array.isArray(a) && a.length === 3 ? a.map(x => num(x)) : d.slice());
const pos = (x, d = 1) => Math.max(1e-6, num(x, d));
function shapeOf(j, k) {
  const seg = Math.max(3, Math.min(128, Math.round(num(j.seg, 32))));
  if (j.box) { const [w, d, h] = vec(j.box, [1, 1, 1]); return M.box(pos(w) * k, pos(d) * k, pos(h) * k); }
  if (j.cylinder) { const [r, h] = Array.isArray(j.cylinder) ? j.cylinder : [j.cylinder, 1]; return M.cylinder(pos(r) * k, pos(h) * k, seg); }
  if (j.sphere) return M.sphere(pos(Array.isArray(j.sphere) ? j.sphere[0] : j.sphere) * k, seg, Math.max(4, Math.round(seg / 2)));
  if (j.plane) { const [w, d] = Array.isArray(j.plane) ? j.plane : [j.plane, j.plane]; return M.plane(pos(w) * k, pos(d) * k); }
  if (j.mesh) return scaleMesh(M.fromJSON(j.mesh), k);
  return null;
}
// a number out of all measure anywhere in sizes (scaled already): such a thing cannot be drawn
const beyond = (x) => (typeof x === "number" ? !(Math.abs(x) <= FAR) : Array.isArray(x) ? x.some(beyond) : !!x && typeof x === "object" && Object.values(x).some(beyond));
const scaleMesh = (m, k) => (m && k !== 1 ? { v: m.v.map(p => p.map(x => x * k)), f: m.f, ...(m.e ? { e: m.e } : {}) } : m);
// a page's or a link's scene -> {unit, objects}; what cannot be read is left out.
// The object model (one tree, one type each, hosts):
//   kind   what it is (kinds.js); a container (assembly, storey, building) has no shape of its own
//   parent the object it belongs to ("" for the top); one tree, no cycles
//   type   what it is identical to: objects of one type share one shape (twins); a copy is a twin
//   host   for a window, a door or an opening: the wall it sits in; its void opens the wall
//   void   {poly: [[x, z], ...], depth}: the guest's hole, in its own coordinates (x along, z up)
//   cut    on a host: the holes cut in it now, so that they can be healed when a guest moves
//   recipe {type, params}: a library item's maker and sizes (on its container)
//   attrs  {list, drive}: a group's attributes and formulas (attrs.js; on a container or a library item)
// Older scenes: "comp" is the type, "group" becomes an assembly with the grouped objects as parts.
//
// Two open places for what the tool keeps beside the shapes, plain JSON. Lengths in both are always
// centimetres, whatever the scene's unit (parse and toJSON do not scale them).
//   scene.doc  one key per module, which alone writes it (ed.setDoc) and checks what it reads:
//     project   {guid, name, owner, address, il, ilce, mahalle, ada, parsel, architect, drawnBy, stage, date, revision}  (project.js)
//     views     [saved view, ...]  (views.js)          sections  [{id, name, p, n}, ...], sheets {prefix, list}  (sheets.js)
//     lists     {marks, next}  (schedule.js)           audit     {lift, accepted: [{rule, id, note}]}  (audit.js)
//   o.data     a thing's own facts (ed.setData): site true | false, use, emsal, mark (a room's number)
// What is in scene.doc is read only (frozen): the steps of the history share it. To change a key, copy it,
// change the copy and give it to ed.setDoc.
// A key too large is left out by itself, so that one module cannot take the others' data with it.
export const DOC_LIMITS = { project: 2e4, sections: 2e5, lists: 2e5, audit: 2e5, sheets: 4e5, views: 1e6 };
const DOC_OTHER = 2e5, DATA_LIMIT = 4000;     // characters of JSON: a key not named above; an object's data
// keys that are no step to undo (a saved view, the marks given): an undo leaves them as they are now
export const DOC_QUIET = ["views", "lists"];
// what says which thing this is: a copy does not take it along (two rooms would both be Z01)
export const DATA_OWN = ["mark"];
const DOC_KEY = /^[a-z][A-Za-z0-9]{0,23}$/;
const plain = (x) => { try { const s = JSON.stringify(x); return s == null || s === "null" ? null : s; } catch { return null; } };
const frozen = (x) => { if (x && typeof x === "object" && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(frozen); } return x; };
// a key's value as plain JSON (its own copy, frozen), or null when it is too large or no JSON
export function docValue(key, value) { const s = DOC_KEY.test(key) ? plain(value) : null; return s && s.length <= (DOC_LIMITS[key] || DOC_OTHER) ? frozen(JSON.parse(s)) : null; }
export function dataValue(x) { if (!x || typeof x !== "object" || Array.isArray(x)) return null; const s = plain(x); return s && s.length > 2 && s.length <= DATA_LIMIT ? JSON.parse(s) : null; }
function docBag(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const out = {};
  for (const [k, v] of Object.entries(d)) { const x = docValue(k, v); if (x != null) out[k] = x; else if (v != null) console.warn("scene.doc." + k + ": left out (too large or not JSON)"); }
  return Object.keys(out).length ? out : null;
}
// to: a scene from the history, from: the one it replaces: the quiet keys stay as they are now
export function keepQuiet(to, from) {
  const doc = { ...(to.doc || {}) };
  for (const k of DOC_QUIET) { if (from.doc && from.doc[k] != null) doc[k] = from.doc[k]; else delete doc[k]; }
  if (Object.keys(doc).length) to.doc = doc; else delete to.doc;
  return to;
}
const ID = /^[A-Za-z0-9_-]{1,40}$/;
// The format's version, written first in every file. 2: doc and data, null for a size left open; 3: a group's
// attributes and formulas (attrs). A scene with no attributes is still written as 2, byte for byte what it was, so
// that a reader of version 2 opens it; every older version is read as it always was.
export const FORMAT = 3;
const versionOf = (scene) => (scene.objects.some(o => o.attrs) ? 3 : 2);
// what parse made of j: {total, read, skipped, far, v}. An empty thing (a name and a place, no shape) is nothing
// lost; far: how many of the skipped ones are larger or farther than anything built (FAR)
const reports = new WeakMap();
export function parseReport(j) {
  if (!j || typeof j !== "object") return { total: 0, read: 0, skipped: 0, v: 1 };
  if (!reports.has(j)) parse(j);
  return reports.get(j);
}
const SHAPED = ["box", "cylinder", "sphere", "plane", "mesh", "curve"];
export function parse(j, names = {}) {
  const unit = unitOf(j && j.unit), k = UNITS[unit];
  const out = { unit, objects: [] };
  // north: where north is, degrees clockwise from the +y axis seen from above (0: +y is north; none: nobody has said)
  if (j && j.north != null && j.north !== "" && Number.isFinite(Number(j.north))) out.north = ((Number(j.north) % 360) + 360) % 360;
  { const d = docBag(j && j.doc); if (d) out.doc = d; }
  // how the scene was last looked at: the view's name and a section plane (n: the side taken away)
  if (j && j.view && typeof j.view === "object") {
    const v = {}, sc = j.view.section;
    if (typeof j.view.name === "string" && /^[a-z]{2,12}$/.test(j.view.name)) v.name = j.view.name;
    if (sc && Array.isArray(sc.n) && Array.isArray(sc.p) && sc.n.length >= 3 && sc.p.length >= 3) {
      const n = M.norm(sc.n.slice(0, 3).map(Number)), p = sc.p.slice(0, 3).map(x => Number(x) * k);
      if (n.every(Number.isFinite) && M.len(n) > 0.5 && p.every(Number.isFinite) && !beyond(p)) v.section = { n, p };
    }
    if (v.name || v.section) out.view = v;
  }
  // guide lines (the tape's dashed lines): a point and a direction each, in the scene's unit
  if (j && Array.isArray(j.guides)) out.guides = j.guides.slice(0, 500).map(g => g && Array.isArray(g.p) && Array.isArray(g.d) ? { p: g.p.slice(0, 3).map(x => Number(x) * k), d: M.norm(g.d.slice(0, 3).map(Number)),
    // a grid axis (aks) has a name and an end; a tape guide has neither
    ...(typeof g.name === "string" && g.name ? { name: g.name.slice(0, 8) } : {}), ...(Array.isArray(g.end) && g.end.slice(0, 3).map(Number).every(Number.isFinite) ? { end: g.end.slice(0, 3).map(x => Number(x) * k) } : {}) } : null).filter(g => g && g.p.every(Number.isFinite) && g.d.every(Number.isFinite) && M.len(g.d) > 0.5 && !beyond(g.p));
  const list = Array.isArray(j) ? j : j && Array.isArray(j.objects) ? j.objects : [];
  const defs = {};
  if (j && j.defs && typeof j.defs === "object") for (const [id, m] of Object.entries(j.defs)) { const mm = scaleMesh(M.fromJSON(m), k); if (mm) defs[id] = mm; }
  const ids = new Map(), used = new Set();
  const lib = (o) => (o.lib && typeof o.lib.type === "string" ? o.lib : o.recipe && typeof o.recipe.type === "string" ? o.recipe : null);
  const params = (p) => scaleParams(p, k);
  // a thing others hang on (a library item's parts, a tree's trunk and crown) has no shape of its own
  const parents = new Set(list.map(x => x && typeof x.parent === "string" ? x.parent : "").filter(Boolean));
  let empty = 0, far = 0;
  list.slice(0, MAX_OBJECTS).forEach((o, i) => {
    if (!o || typeof o !== "object") return;
    const kind = kindOf(o.kind || (o.curve ? "guide" : ""));
    const container = !!KINDS[kind].container;
    const type = typeof o.type === "string" && o.type ? o.type.slice(0, 200) : typeof o.comp === "string" && o.comp ? o.comp.slice(0, 200) : "";
    let curve = o.curve ? C.fromJSON(o.curve) : null;
    if (curve) curve = { ...curve, pts: curve.pts.map(p => p.map(x => x * k)) };
    const voidOf = o.void && Array.isArray(o.void.poly) && o.void.poly.length >= 3 ? { poly: o.void.poly.map(p => [Number(p[0]) * k, Number(p[1]) * k]), depth: Number(o.void.depth) * k || 20 } : null;
    let mesh = curve ? C.toMesh(curve) : type && defs[type] && !(o.box || o.cylinder || o.sphere || o.plane || o.mesh) ? M.clone(defs[type]) : shapeOf(o, k);
    if (!mesh && (container || voidOf || parents.has(o.id))) mesh = { v: [], f: [] };
    if (!mesh || (!mesh.f.length && !(mesh.e && mesh.e.length) && !curve && !container && !voidOf && !parents.has(o.id))) { if (typeof o.id === "string" && o.name && !SHAPED.some(k => o[k])) empty++; return; }
    if (beyond(vec(o.at || o.pos, [0, 0, 0]).map(x => x * k)) || mesh.v.some(beyond) || beyond((lib(o) && params(lib(o).params)) || 0) || (kind === "storey" && beyond([Number(o.elevation || 0) * k, Number(o.height || 3) * k]))) { far++; return; }
    if (type && !defs[type] && mesh.f.length) defs[type] = M.clone(mesh);
    const shape = o.box ? "box" : o.cylinder ? "cylinder" : o.sphere ? "sphere" : o.plane ? "plane" : curve ? "curve" : kind;
    const id = typeof o.id === "string" && ID.test(o.id) && !used.has(o.id) ? o.id : newId();
    used.add(id);
    if (typeof o.id === "string") ids.set(o.id, id);
    const L = lib(o), data = dataValue(o.data);
    out.objects.push({
      id, kind,
      name: String(o.name || uniqueName(out.objects, names[shape] || names[kind] || "Nesne")).slice(0, 60),
      color: /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color.toLowerCase() : COLORS[i % COLORS.length],
      pos: vec(o.at || o.pos, [0, 0, 0]).map(x => x * k),
      rot: vec(o.rot, [0, 0, 0]),
      mesh,
      type: curve ? newId("t") : type || newId("t"),
      parent: typeof o.parent === "string" ? o.parent : "",
      made: typeof o.made === "string" ? o.made : "",
      ...(Number.isFinite(Number(o.smooth)) ? { smooth: Math.max(0, Math.min(90, Number(o.smooth))) } : {}),
      ...(o.softFlat ? { softFlat: true } : {}),
      ...(o.hidden ? { hidden: true } : {}),
      ...(typeof o.group === "string" && o.group ? { group_: o.group.slice(0, 40) } : {}),
      ...(L ? { lib_: { type: L.type, params: params(L.params), part: String((o.lib && o.lib.part) || o.part || "") } } : {}),
      ...(o.part ? { part: String(o.part) } : {}),
      ...(Number(o.opacity) > 0 && Number(o.opacity) < 1 ? { opacity: Number(o.opacity) } : {}),
      // an underlay's picture (a scanned plan, a site map): a data URL of an image, kept as it is
      ...(typeof o.image === "string" && /^data:image\/(png|jpeg|webp);base64,/.test(o.image) && o.image.length < 6e6 ? { image: o.image } : {}),
      ...(o.locked ? { locked: true } : {}),
      ...(data ? { data } : {}),
      ...((() => { const a = container || L ? A.fromJSON(o.attrs, k) : null; return a ? { attrs: a } : {}; })()),
      ...(Array.isArray(o.seed) && o.seed.length === 2 && o.seed.every(x => Number.isFinite(Number(x))) ? { seed: o.seed.map(x => Number(x) * k) } : {}),
      ...(curve ? { curve } : {}),
      ...(typeof o.host === "string" ? { host: o.host } : {}),
      ...(voidOf ? { void: voidOf } : {}),
      ...(Array.isArray(o.cut) ? { cut: o.cut.map(c => ({ guest: String(c.guest || ""), key: String(c.key || ""), hole: scaleMesh(M.fromJSON(c.hole), k) })).filter(c => c.hole) } : {}),
      ...(o.wasSized && typeof o.wasSized.type === "string" && o.wasSized.params ? { wasSized: { type: o.wasSized.type, params: params(o.wasSized.params) } } : {}),
      ...(kind === "storey" ? { elevation: Number(o.elevation || 0) * k, height: Number(o.height || 3 / (k / 100)) * k } : {}),
    });
  });
  if (j && typeof j === "object") reports.set(j, { total: list.length, read: out.objects.length, skipped: list.length - out.objects.length - empty, ...(far ? { far } : {}), v: Number(j.v) || 1 });
  // references by the scene's own ids
  const has = new Set(out.objects.map(o => o.id));
  for (const o of out.objects) {
    if (o.parent) o.parent = ids.get(o.parent) || (has.has(o.parent) ? o.parent : "");
    if (o.host) { o.host = ids.get(o.host) || (has.has(o.host) ? o.host : ""); if (!o.host) delete o.host; }
    if (o.cut) for (const c of o.cut) c.guest = ids.get(c.guest) || c.guest;
  }
  // older scenes: a group is an assembly; a library item's sizes go on it
  const groups = new Map();
  for (const o of [...out.objects]) {
    if (!o.group_) continue;
    let g = groups.get(o.group_);
    if (!g) {
      const L = o.lib_, kind = L ? LIB_KIND[L.type] || "assembly" : "assembly";
      g = { id: newId(), kind, name: L ? (names["lib_" + L.type] || o.name) : uniqueName(out.objects, names.assembly || "Takım"), color: o.color, pos: o.pos.slice(), rot: o.rot.slice(),
        mesh: { v: [], f: [] }, type: L ? "lib:" + L.type + ":" + JSON.stringify(L.params) : newId("t"), parent: o.parent, made: "", ...(L ? { recipe: { type: L.type, params: { ...L.params } } } : {}) };
      groups.set(o.group_, g);
      out.objects.push(g);
    }
    o.parent = g.id;
    if (o.lib_ && o.lib_.part) o.part = o.lib_.part;
    delete o.group_;
  }
  for (const o of out.objects) {
    if (o.lib_ && !o.recipe && KINDS[o.kind].container) o.recipe = { type: o.lib_.type, params: o.lib_.params };
    else if (o.lib_ && !o.parent) o.recipe = { type: o.lib_.type, params: o.lib_.params };
    delete o.lib_;
    // a container's own recipe, written in the scene's unit
    const src = list.find(x => x && (ids.get(x.id) === o.id));
    if (src && src.recipe && !o.recipe) o.recipe = { type: src.recipe.type, params: params(src.recipe.params) };
    // sizes that make nothing: the shape stays, as a free one
    if (o.recipe && !readable(o.recipe)) delete o.recipe;
    if (o.wasSized && !readable(o.wasSized)) delete o.wasSized;
  }
  return out;
}
export function toJSON(scene) {
  const unit = unitOf(scene.unit), k = UNITS[unit], r = (x) => r6(x / k), defs = {};
  const count = new Map();
  for (const o of scene.objects) count.set(o.type, (count.get(o.type) || 0) + 1);
  const objects = scene.objects.map(o => {
    const j = { id: o.id, name: o.name };
    if (o.kind && o.kind !== "shape") j.kind = o.kind;
    if (o.parent) j.parent = o.parent;
    j.color = o.color; j.at = o.pos.map(r);
    if (o.curve) j.curve = C.toJSON(o.curve, k);
    else if (o.mesh.f.length || (o.mesh.e && o.mesh.e.length)) {
      if (count.get(o.type) > 1) {
        // twins share one shape; one whose shape differs (a wall cut by its own window) keeps its own
        const mine = meshJSON(o.mesh, k);
        if (!defs[o.type]) defs[o.type] = mine;
        j.type = o.type;
        if (JSON.stringify(defs[o.type]) !== JSON.stringify(mine)) j.mesh = mine;
      }
      else j.mesh = meshJSON(o.mesh, k);
    } else if (count.get(o.type) > 1) j.type = o.type;
    if (o.rot.some(x => x)) j.rot = o.rot.map(r6);
    if (o.made) j.made = o.made;
    if (o.smooth != null && o.smooth !== 22) j.smooth = o.smooth;
    if (o.softFlat) j.softFlat = true;
    if (o.hidden) j.hidden = true;
    if (o.part) j.part = o.part;
    if (o.recipe) j.recipe = { type: o.recipe.type, params: scaleParams(o.recipe.params, 1 / k, true) };
    if (o.wasSized) j.wasSized = { type: o.wasSized.type, params: scaleParams(o.wasSized.params, 1 / k, true) };
    if (o.opacity != null && o.opacity < 1) j.opacity = o.opacity;
    if (o.image) j.image = o.image;
    if (o.locked) j.locked = true;
    if (o.data) { const d = dataValue(o.data); if (d) j.data = d; }
    if (o.attrs) { const a = A.toJSON(o.attrs, k); if (a) j.attrs = a; }
    if (o.seed) j.seed = o.seed.map(r);
    if (o.host) j.host = o.host;
    if (o.void) j.void = { poly: o.void.poly.map(p => p.map(r)), depth: r(o.void.depth) };
    if (o.cut && o.cut.length) j.cut = o.cut.map(c => ({ guest: c.guest, key: c.key, hole: meshJSON(c.hole, k) }));
    if (o.kind === "storey") { j.elevation = r(o.elevation || 0); j.height = r(o.height || 300); }
    return j;
  });
  const out = { v: versionOf(scene), unit, objects };
  if (scene.north != null) out.north = scene.north;
  { const d = docBag(scene.doc); if (d) out.doc = d; }
  if (scene.view && (scene.view.name || scene.view.section)) out.view = { ...(scene.view.name ? { name: scene.view.name } : {}), ...(scene.view.section ? { section: { n: scene.view.section.n.map(r6), p: scene.view.section.p.map(r) } } : {}) };
  if (scene.guides && scene.guides.length) out.guides = scene.guides.map(g => ({ p: g.p.map(r), d: g.d.map(r6), ...(g.name ? { name: g.name } : {}), ...(g.end ? { end: g.end.map(r) } : {}) }));
  if (Object.keys(defs).length) out.defs = defs;
  return out;
}
// for a link or a page's frame: the saved views without their little pictures (they make a link too long)
export function toLinkJSON(scene) {
  const j = toJSON(scene);
  if (j.doc && Array.isArray(j.doc.views)) j.doc.views = j.doc.views.map(v => { if (!v || typeof v !== "object") return v; const { thumb, ...rest } = v; return rest; });
  return j;
}
const meshJSON = (m, k) => M.toJSON(k === 1 ? m : { v: m.v.map(p => p.map(x => x / k)), f: m.f, ...(m.e ? { e: m.e } : {}) });
const r6 = (x) => Math.round(x * 1e6) / 1e6 || 0;

// ---------- the tree ----------
export const childrenOf = (scene, id) => scene.objects.filter(o => (o.parent || "") === (id || ""));
// every object under this one (its parts, their parts...), not itself
export function descendants(scene, id) {
  const out = [], seen = new Set([id]);
  const walk = (pid) => { for (const o of scene.objects) if (o.parent === pid && !seen.has(o.id)) { seen.add(o.id); out.push(o); walk(o.id); } };
  walk(id);
  return out;
}
// an object by its id: where it stood last time is looked at first (a scene's list is asked thousands of times
// an edit; an object found elsewhere, or a list changed in place, is found by going through it)
const places = new WeakMap();
export function byId(scene, id) {
  if (!id) return undefined;
  const list = scene.objects;
  let at = places.get(list);
  if (!at || at.n !== list.length) { at = { n: list.length, m: new Map(list.map((o, i) => [o.id, i]).reverse()) }; places.set(list, at); }
  const i = at.m.get(id), o = i === undefined ? undefined : list[i];
  if (o && o.id === id) return o;
  const k = list.findIndex(x => x.id === id);
  if (k < 0) return undefined;
  at.m.set(id, k);
  return list[k];
}
// the object with everything that goes with it: its parts and its guests (and theirs)
export function withAll(scene, ids) {
  const out = new Set(), add = (id) => {
    if (out.has(id)) return;
    out.add(id);
    for (const o of scene.objects) if (o.parent === id || o.host === id) add(o.id);
  };
  ids.forEach(add);
  return scene.objects.filter(o => out.has(o.id));
}
export function ancestors(scene, o) {
  const out = [];
  let p = o && o.parent, g = 0;
  while (p && g++ < 100) { const x = byId(scene, p); if (!x) break; out.push(x); p = x.parent; }
  return out;
}
// the points an object takes up in the world: its own shape's, or its parts' when it has none
export function pointsOf(scene, o) {
  return withAll(scene, [o.id]).filter(x => !x.host || x.id === o.id || x.parent).flatMap(x => (x.mesh.v.length && !(x.void && !x.mesh.f.length) ? worldPoints(x) : []));
}
// the storey an object is on (its nearest storey above it in the tree)
export const storeyOf = (scene, o) => ancestors(scene, o).find(a => a.kind === "storey") || null;
export function uniqueName(objects, base) {
  const taken = new Set(objects.map(o => o.name));
  if (!taken.has(base)) return base;
  const stem = base.replace(/ \d+$/, "");
  for (let i = 2; ; i++) if (!taken.has(stem + " " + i)) return stem + " " + i;
}
// (the mesh is the same one, not a copy: a scene's meshes are never changed in place, an edit gives the object
// a new one; so an undo step weighs only what it changed, and an unchanged thing is known by its mesh)
export function cloneObject(o) {
  const c = { ...o, pos: o.pos.slice(), rot: o.rot.slice() };
  if (o.recipe) c.recipe = { ...o.recipe, params: { ...o.recipe.params } };
  if (o.wasSized) c.wasSized = { ...o.wasSized, params: { ...o.wasSized.params } };
  if (o.curve) c.curve = C.clone(o.curve);
  if (o.void) c.void = { poly: o.void.poly.map(p => p.slice()), depth: o.void.depth };
  if (o.seed) c.seed = o.seed.slice();
  if (o.data) c.data = structuredClone(o.data);
  if (o.cut) c.cut = o.cut.map(x => ({ ...x }));
  return c;
}
export function cloneScene(s) {
  const c = { unit: unitOf(s.unit) };
  if (s.doc) c.doc = { ...s.doc };
  if (s.north != null) c.north = s.north;
  if (s.view) {
    c.view = {};
    if (s.view.name) c.view.name = s.view.name;
    if (s.view.section) c.view.section = { n: s.view.section.n.slice(), p: s.view.section.p.slice() };
  }
  if (s.guides && s.guides.length) c.guides = s.guides.map(g => ({ p: g.p.slice(), d: g.d.slice(), ...(g.name ? { name: g.name } : {}), ...(g.end ? { end: g.end.slice() } : {}) }));
  c.objects = s.objects.map(cloneObject);
  return c;
}
