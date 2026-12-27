// 3d.compu.tr: the building as an IFC4 file, for ArchiCAD and the BIM coordinator. A pure text writer (no
// DOM, no dependency; runs in node).
//   await ifc(scene, {ids, lang, date, marks, title, tick}) -> the file's text
//     ids    the objects to write (exchange.js outgoing); without it all of them
//     floor  Map(id -> storey id) for what stands on a storey without saying so (outgoing: the coats of a facade)
//     marks  Map(id -> "P1", "Z01"), the lists' own numbers; tick(0..1): awaited now and then, may throw to stop
// Tree: IfcProject > IfcSite > IfcBuilding > IfcBuildingStorey; things of no storey stand in the building, site
// works in the site. A library item (a window with its frame, glass and sills) is one element of several bodies.
// Straight pieces (walls, slabs, columns, beams, footings, rooms) are an outline pulled up; a wall is whole and
// its windows and doors are openings in it that they fill, so that the program that reads it can move them. What
// is not straight, or whose sum does not come out (wall less openings must be the volume of the tool's own
// wall), goes as triangles. Things of one shape (twins, and those that came to be the same) share one type and one map.
// The view in the header is the Design Transfer View: the Reference View does not allow openings cut by the reader.
// GlobalIds are not stored: they are made from the project's guid and the object's id, which files and undo keep.
// The same thing has the same GlobalId in every export; a coat laid again is a new thing.
// Lengths in metres, z up. Text other than ASCII as \X2\....\X0\.
import { Matrix4, Vector3 } from "../vendor/three/three.module.js";
import * as M from "./mesh.js";
import * as R from "./recipes.js";
import { matrixOf, worldPoints } from "./scene.js";
import { classify } from "./classify.js";
import { label } from "./kinds.js";
import { roomClear, roomTable } from "./areas.js";
import { WALL_MATERIALS, FINISHES, listOf } from "./materials.js";

// ---------- ids ----------
const B64 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
// 128 bits of a text (cyrb128, by bryc, public domain), as IFC writes a GUID: 22 characters, the first of 2 bits
export function globalId(text) {
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < text.length; i++) { const k = text.charCodeAt(i); a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233); c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179); }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233); c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
  a ^= b ^ c ^ d; b ^= a; c ^= a; d ^= a;
  // marked as a name-based UUID (version 8, RFC 9562), so that it is a UUID to those who check
  b = (b & 0xffff0fff) | 0x8000; c = (c & 0x3fffffff) | 0x80000000;
  let n = [a, b, c, d].reduce((s, x) => (s << 32n) | BigInt(x >>> 0), 0n), out = "";
  for (let i = 0; i < 22; i++) { out = B64[Number(n & 63n)] + out; n >>= 6n; }
  return out;
}

// ---------- values as STEP writes them ----------
export function stepText(s) {
  let out = "", run = "";
  const shut = () => { if (run) { out += "\\X2\\" + run + "\\X0\\"; run = ""; } };
  // (a letter beyond 16 bits, a picture sign, is not for a drawing office: a question mark)
  for (const ch of String(s ?? "")) { const c = ch.codePointAt(0); if (c > 0xffff) { shut(); out += "?"; } else if (c > 126) run += c.toString(16).toUpperCase().padStart(4, "0"); else { shut(); out += c < 32 ? " " : ch === "'" ? "''" : ch === "\\" ? "\\\\" : ch; } }
  shut(); return "'" + out + "'";
}
const T = (s) => (s == null || s === "" ? "$" : stepText(String(s).slice(0, 255)));
const N = (x) => { const r = Math.round(x * 1e6) / 1e6 || 0, s = String(r); return /e/.test(s) ? s.replace(/^(-?\d+)e/, "$1.E").replace("e", "E") : s.includes(".") ? s : s + "."; };
const L = (list) => "(" + list.join(",") + ")";
const m = (cm) => cm / 100;

// ---------- a straight piece: its outline and height ----------
const area2 = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
// mesh (a thing's own coordinates) -> {outer, holes, z, h} (cm; outer turns left, holes right) or null when it is
// anything but one outline pulled straight up
export function prism(mesh) {
  if (!mesh.f.length || mesh.v.length > 400) return null;
  const b = M.bounds(mesh.v), z = b.lo[2], h = b.hi[2] - z, tol = 1e-3 * Math.max(1, h);
  if (h < 0.01 || mesh.v.some(p => Math.abs(p[2] - z) > tol && Math.abs(p[2] - b.hi[2]) > tol)) return null;
  // the faces it stands on; the edges two of them share fall out
  const next = new Map(), key = (i) => Math.round(mesh.v[i][0] * 1e3) + "," + Math.round(mesh.v[i][1] * 1e3), at = new Map();
  for (let i = 0; i < mesh.f.length; i++) {
    const n = M.faceNormal(mesh, i); if (Math.abs(n[2]) > 1e-3 && Math.abs(n[2]) < 0.999) return null;
    if (n[2] < -0.999) for (const l of mesh.f[i]) l.forEach((x, j) => { const a = key(x), c = key(l[(j + 1) % l.length]); at.set(a, mesh.v[x]); if (a === c) return; const back = next.get(c); if (back && back.has(a)) back.delete(a); else { if (!next.has(a)) next.set(a, new Set()); next.get(a).add(c); } });
  }
  const loops = [];
  for (const [s, set] of next) while (set.size) {
    const l = []; let p = s;
    do { l.push(p); const go = next.get(p); if (!go || go.size !== 1) return null; const q = [...go][0]; go.delete(q); p = q; } while (p !== s && l.length < 1000);
    loops.push(tidy(l.map(k => [at.get(k)[0], at.get(k)[1]]).reverse()));
  }
  const outer = loops.filter(l => area2(l) > 0), holes = loops.filter(l => area2(l) < 0);
  if (outer.length !== 1 || loops.some(l => l.length < 3)) return null;
  const A = loops.reduce((s, l) => s + area2(l), 0), V = M.volume(mesh);
  return Math.abs(A * h - V) < 1e-3 * Math.abs(V) ? { outer: outer[0], holes, z, h, area: A } : null;
}
function tidy(l) { const out = l.slice(); for (let i = 0; i < out.length && out.length > 3;) { const p = out[(i + out.length - 1) % out.length], q = out[(i + 1) % out.length], a = out[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (Math.abs((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / d < 1e-3) out.splice(i, 1); else i++; } return out; }

// ---------- what a thing is called ----------
const LAYER_TYPE = { wallplaster: "CLADDING", render: "CLADDING", tiles: "CLADDING", plinth: "CLADDING", plaster: "CEILING", screed: "FLOORING", floor: "FLOORING", tread: "FLOORING", skirting: "SKIRTINGBOARD", xps: "INSULATION", insulation: "INSULATION", membrane: "MEMBRANE", wetproof: "MEMBRANE", dampproof: "MEMBRANE", boarding: "ROOFING", ridgecap: "ROOFING", soffit: "CLADDING" };
const MEMBER_TYPE = { rafters: "RAFTER", purlins: "PURLIN", ridge: "PURLIN", posts: "POST", wallplate: "PLATE", soleplates: "PLATE", fascia: "MEMBER" };
const RAIL_TYPE = { handrail: "HANDRAIL", guard: "GUARDRAIL", glass: "GUARDRAIL" };
const STAIR_TYPE = { straight: "STRAIGHT_RUN_STAIR", U: "HALF_TURN_STAIR", L: "QUARTER_TURN_STAIR", spiral: "SPIRAL_STAIR" };
// -> [entity, predefined type]; the entity of its type is the same name with TYPE
function classOf(o, c, ctx) {
  const part = o.part || "";
  if (o.kind === "terrain") return ["IFCGEOGRAPHICELEMENT", "TERRAIN"];
  if (o.kind === "plant") return c.storeyId ? ["IFCFURNITURE", "USERDEFINED"] : ["IFCGEOGRAPHICELEMENT", "USERDEFINED"];
  if (c.cat === "site") return ["IFCBUILDINGELEMENTPROXY", "USERDEFINED"];
  if (c.cat === "furniture") return ["IFCFURNITURE", { table: "TABLE", coffeetable: "TABLE", chair: "CHAIR", sofa: "SOFA", bed: "BED", desk: "DESK", shelf: "SHELF" }[o.recipe?.type] || "USERDEFINED"];
  switch (o.kind) {
    case "wall": return ["IFCWALL", ctx.straightWall ? "SOLIDWALL" : "NOTDEFINED"];
    case "slab": return ["IFCSLAB", ctx.slabs.get(o.id) || "FLOOR"];
    case "column": return ["IFCCOLUMN", "COLUMN"];
    case "beam": return ["IFCBEAM", "BEAM"];
    case "lintel": return ["IFCBEAM", "LINTEL"];
    case "foundation": return ["IFCFOOTING", o.recipe?.type === "beam" ? "FOOTING_BEAM" : "PAD_FOOTING"];
    case "stairs": return ["IFCSTAIR", STAIR_TYPE[o.recipe?.params?.shape || (o.recipe ? "straight" : "")] || "NOTDEFINED"];
    case "railing": return ["IFCRAILING", RAIL_TYPE[part] || "NOTDEFINED"];
    case "roof": return ["IFCROOF", { hip: "HIP_ROOF", gable: "GABLE_ROOF", flat: "FLAT_ROOF", shed: "SHED_ROOF" }[o.recipe?.params?.form] || "NOTDEFINED"];
    case "roofpart": return part === "gablewall" ? ["IFCWALL", "SOLIDWALL"] : part === "gutter" || part === "downpipe" ? ["IFCPIPESEGMENT", part === "gutter" ? "GUTTER" : "RIGIDSEGMENT"] : LAYER_TYPE[part] ? ["IFCCOVERING", LAYER_TYPE[part]] : ["IFCMEMBER", MEMBER_TYPE[part] || "MEMBER"];
    case "layer": return ["IFCCOVERING", LAYER_TYPE[part] || "USERDEFINED"];
    case "window": return ["IFCWINDOW", "WINDOW"];
    case "door": return ["IFCDOOR", "DOOR"];
    case "rebar": return ["IFCREINFORCINGBAR", "MAIN"];
    default: return ["IFCBUILDINGELEMENTPROXY", "USERDEFINED"];
  }
}
const TIMBER = new Set(["rafters", "purlins", "ridge", "posts", "wallplate", "soleplates", "fascia", "boarding", "soffit"]);
const SAY = {
  tr: { site: "Arazi", building: "Bina", project: "Adsız proje", concrete: "Betonarme", timber: "Ahşap", glass: "Cam", cover: "Çatı örtüsü", opening: "Boşluk", doorH: "Bitmiş döşemeden yükseklik {a} cm, duvar boşluğu {b} cm", left: "sol", right: "sağ", double: "çift kanatlı", sliding: "sürme" },
  en: { site: "Site", building: "Building", project: "Untitled project", concrete: "Reinforced concrete", timber: "Timber", glass: "Glass", cover: "Roof covering", opening: "Opening", doorH: "Height from the finished floor {a} cm, opening in the wall {b} cm", left: "left", right: "right", double: "double", sliding: "sliding" },
};
const FLIP = new Matrix4().makeRotationZ(Math.PI);

export async function ifc(scene, { ids = null, lang = "tr", date = new Date(), marks = null, floor = null, title = "", tick = null } = {}) {
  const W = SAY[lang === "en" ? "en" : "tr"], ui = lang === "en" ? "en" : "tr", cls = classify(scene), by = new Map(scene.objects.map(o => [o.id, o])), go = (o) => !ids || ids.has(o.id);
  const pr = scene.doc?.project && typeof scene.doc.project === "object" ? scene.doc.project : {}, storeys = scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
  const parcel = scene.objects.find(o => o.kind === "parcel" && !o.hidden);
  // (a scene of before the projects had a guid: its first storey stands for one)
  const seed = typeof pr.guid === "string" && pr.guid ? pr.guid : (storeys[0] || parcel || {}).id || "";
  const used = new Set(), gid = (key) => { let g = globalId(seed + "/" + key); for (let i = 2; used.has(g); i++) g = globalId(seed + "/" + key + "/" + i); used.add(g); return "'" + g + "'"; };
  const lines = []; const E = (s) => { lines.push("#" + (lines.length + 1) + "=" + s + ";"); return "#" + lines.length; };
  const cache = new Map(), once = (s) => { let r = cache.get(s); if (!r) cache.set(s, r = E(s)); return r; };

  // ---- places
  const pt = (p) => once("IFCCARTESIANPOINT(" + L(p.map(N)) + ")"), dir = (d) => once("IFCDIRECTION(" + L(d.map(N)) + ")");
  const O3 = pt([0, 0, 0]), WORLD = once(`IFCAXIS2PLACEMENT3D(${O3},$,$)`);
  function axes(mx) {
    const e = mx.elements, z = [e[8], e[9], e[10]], x = [e[0], e[1], e[2]], plain = Math.abs(z[2] - 1) < 1e-9 && Math.abs(x[0] - 1) < 1e-9;
    return once(`IFCAXIS2PLACEMENT3D(${pt([m(e[12]), m(e[13]), m(e[14])])},${plain ? "$,$" : dir(z) + "," + dir(x)})`);
  }
  // a place in another: {id, mx (to the world, cm)}
  const put = (mx, rel) => ({ mx, id: E(`IFCLOCALPLACEMENT(${rel ? rel.id : "$"},${axes(rel ? rel.mx.clone().invert().multiply(mx) : mx)})`) });
  const moved = (x, y, z) => new Matrix4().setPosition(x, y, z);

  // ---- the project
  const nr = (Number(scene.north) || 0) * Math.PI / 180;
  const model = E(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,${WORLD},${dir([Math.sin(nr), Math.cos(nr)])})`);
  const body = E(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${model},$,.MODEL_VIEW.,$)`);
  const units = E("IFCUNITASSIGNMENT(" + L([["LENGTHUNIT", "METRE"], ["AREAUNIT", "SQUARE_METRE"], ["VOLUMEUNIT", "CUBIC_METRE"], ["PLANEANGLEUNIT", "RADIAN"]].map(([u, n]) => E(`IFCSIUNIT(*,.${u}.,$,.${n}.)`))) + ")");
  const name = pr.name || title || W.project;
  const project = E(`IFCPROJECT(${gid("project")},$,${T(name)},$,$,${T(name)},${T(pr.stage)},(${model}),${units})`);
  const where = [pr.address, pr.mahalle].filter(Boolean), address = where.length || pr.ilce || pr.il ? E(`IFCPOSTALADDRESS($,$,$,$,${where.length ? L(where.map(T)) : "$"},$,${T(pr.ilce)},${T(pr.il)},$,${T("Türkiye")})`) : "$";
  const title_ = [pr.ada, pr.parsel].filter(Boolean).join("/");
  const sitePlace = put(new Matrix4(), null), housePlace = put(new Matrix4(), sitePlace);
  const site = E(`IFCSITE(${gid("site")},$,${T(parcel ? parcel.name : W.site)},$,$,${sitePlace.id},$,$,.ELEMENT.,$,$,$,${T(title_)},${address})`);
  const house = E(`IFCBUILDING(${gid("building")},$,${T(pr.name || W.building)},$,$,${housePlace.id},$,$,.ELEMENT.,$,$,${address})`);
  const agg = (key, whole, parts) => { if (parts.length) E(`IFCRELAGGREGATES(${gid(key + ":parts")},$,$,$,${whole},${L(parts)})`); };
  agg("project", project, [site]); agg("site", site, [house]);
  const floors = new Map();
  for (const s of storeys) {
    if (!go(s)) continue;
    const place = put(moved(0, 0, s.elevation || 0), housePlace);
    floors.set(s.id, { place, holds: [], rooms: [], id: E(`IFCBUILDINGSTOREY(${gid(s.id)},$,${T(s.name)},$,$,${place.id},$,$,.ELEMENT.,${N(m(s.elevation || 0))})`) });
  }
  agg("building", house, [...floors.values()].map(f => f.id));
  const HOUSE = { place: housePlace, id: house, holds: [], rooms: [] }, SITE = { place: sitePlace, id: site, holds: [], rooms: [] };

  // ---- bodies
  const styles = new Map();
  function style(color, opacity) {
    const see = opacity != null && opacity < 1 ? opacity : 1, key = color + see;
    if (!styles.has(key)) { const c = [1, 3, 5].map(i => N(parseInt(String(color).slice(i, i + 2), 16) / 255 || 0)); styles.set(key, E(`IFCSURFACESTYLE(${T(see < 1 ? W.glass : color)},.BOTH.,(${E(`IFCSURFACESTYLERENDERING(${E(`IFCCOLOURRGB($,${c.join(",")})`)},${N(1 - see)},$,$,$,$,$,$,.NOTDEFINED.)`)}))`)); }
    return styles.get(key);
  }
  const p2 = (p) => once("IFCCARTESIANPOINT(" + L([N(m(p[0])), N(m(p[1]))]) + ")");
  const ring = (l) => E(`IFCPOLYLINE(${L([...l, l[0]].map(p2))})`);
  function extrude(P, at = null, up = [0, 0, 1]) {
    const b = M.bounds(P.outer.map(p => [p[0], p[1], 0])), rect = !P.holes.length && P.outer.length === 4 && P.outer.every(p => [0, 1].every(k => Math.min(Math.abs(p[k] - b.lo[k]), Math.abs(p[k] - b.hi[k])) < 1e-3));
    const prof = rect ? E(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${once(`IFCAXIS2PLACEMENT2D(${p2([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2])},$)`)},${N(m(b.hi[0] - b.lo[0]))},${N(m(b.hi[1] - b.lo[1]))})`)
      : P.holes.length ? E(`IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,$,${ring(P.outer)},${L(P.holes.map(ring))})`) : E(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${ring(P.outer)})`);
    return E(`IFCEXTRUDEDAREASOLID(${prof},${at || (P.z ? once(`IFCAXIS2PLACEMENT3D(${pt([0, 0, m(P.z)])},$,$)`) : WORLD)},${dir(up)},${N(m(P.h))})`);
  }
  function faces(mesh) {
    const { tris } = M.triangulate(mesh); if (!tris.length) return null;
    return E(`IFCTRIANGULATEDFACESET(${E(`IFCCARTESIANPOINTLIST3D(${L(mesh.v.map(p => L(p.map(x => N(m(x))))))})`)},$,${M.isClosed(mesh) ? ".T." : ".F."},${L(tris.map(t => L(t.map(i => i + 1))))},$)`);
  }
  const V = new Vector3(), through = (mx, mesh) => ({ v: mesh.v.map(p => V.set(p[0], p[1], p[2]).applyMatrix4(mx).toArray()), f: mesh.f });

  // ---- what is written: each thing with its pieces
  const pieces = new Map(), guests = new Map();
  for (const o of scene.objects) { const c = cls.get(o.id); if (c.part && go(o) && o.mesh.f.length) pieces.set(c.owner, [...(pieces.get(c.owner) || []), o]); if (o.host && o.void && !o.hidden) guests.set(o.host, [...(guests.get(o.host) || []), o]); }
  const things = scene.objects.filter(o => { const c = cls.get(o.id); return !c.part && !["storey", "building", "parcel", "guide", "underlay", "room", "opening"].includes(o.kind) && ((go(o) && o.mesh.f.length) || pieces.has(o.id)); });
  // the ground slab, the slab the roof stands on
  const slabs = new Map(), top = new Map(); for (const o of things) if (o.kind === "slab" && floors.size && cls.get(o.id).cat !== "site") top.set(o.id, M.bounds(worldPoints(o)).hi[2]);
  if (top.size) { const lo = storeys[0].elevation || 0, last = storeys.at(-1), hi = (last.elevation || 0) + (last.height || 300); for (const [id, z] of top) if (z < lo + 50) slabs.set(id, "BASESLAB"); else if (z > hi - 50) slabs.set(id, "ROOF"); }
  // a wall's outline when it is straight and what is left after its openings is the tool's own wall
  function straight(o) {
    const own = guests.get(o.id) || [], whole = o.kind === "wall" && R.isSized(o.recipe) ? R.make(o.recipe) : o.mesh, P = prism(whole); if (!P || !own.length) return P;
    const t = o.recipe?.params?.thickness; if (!t) return null;
    const open = own.reduce((s, g) => s + Math.abs(area2(g.void.poly)) * Math.min(t, g.void.depth), 0), V0 = M.volume(o.mesh);
    return Math.abs(P.area * P.h - open - V0) < 0.005 * V0 ? P : null;
  }
  // the shape of a thing in its own coordinates: [{make(), color, opacity}], and a word for what it is, to find twins
  function shapeOf(o, mx) {
    const inv = mx.clone().invert(), parts = pieces.get(o.id) || [], out = [], key = [];
    for (const x of [...(o.mesh.f.length && go(o) ? [o] : []), ...parts]) {
      const Mx = matrixOf(x), rel = inv.clone().multiply(Mx), same = rel.elements.every((e, i) => Math.abs(e - (i % 5 ? 0 : 1)) < 1e-9), mesh = same ? x.mesh : through(rel, x.mesh);
      const P = x === o && !parts.length ? straight(o) : null;
      out.push({ P, mesh, color: x.color, opacity: x.opacity });
      let h = 0; const roll = (s) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; };
      for (const p of mesh.v) roll(p.map(q => Math.round(q * 100) || 0).join(",") + ";"); for (const f of mesh.f) roll(f.join("/"));
      key.push([mesh.v.length, mesh.f.length, h, x.color, x.opacity ?? 1].join(":"));
    }
    return { items: out, key: key.join("|") };
  }
  function representation(items) {
    const ids_ = [], kinds = new Set();
    for (const it of items) { const id = it.P ? extrude(it.P) : faces(it.mesh); if (!id) continue; kinds.add(it.P ? "SweptSolid" : "Tessellation"); ids_.push(id); E(`IFCSTYLEDITEM(${id},(${style(it.color, it.opacity)}),$)`); }
    return ids_.length ? E(`IFCSHAPEREPRESENTATION(${body},'Body','${kinds.size > 1 ? "SolidModel" : [...kinds][0]}',${L(ids_)})`) : null;
  }
  const shape = (rep) => E(`IFCPRODUCTDEFINITIONSHAPE($,$,(${rep}))`);

  const list = []; let n = 0, last = Date.now();
  const wait = async (k) => { if (tick && (Date.now() - last > 30 || !(n % 200))) { await tick(k); last = Date.now(); } n++; };
  for (const [i, o] of things.entries()) {
    await wait(0.4 * i / things.length);
    const c = cls.get(o.id), p = o.recipe?.params || {};
    // a door that opens towards its own -y is turned: IFC names left and right looking along +y, the way it opens
    const turn = o.kind === "door" && p.swing === "out" && p.leaf !== "sliding", mx = turn ? matrixOf(o).multiply(FLIP) : matrixOf(o);
    list.push({ o, c, p, turn, mx, ...shapeOf(o, mx) });
  }
  const twins = new Map(); for (const t of list) { t.twin = t.o.kind + "|" + t.key; twins.set(t.twin, (twins.get(t.twin) || 0) + 1); }
  const types = new Map(), materials = new Map(), placeOf = new Map(), idOf = new Map(), roofs = new Map(), roofParts = new Map();
  for (const t of list) if (t.o.kind === "roofpart") { const r = by.get(t.o.parent); if (r?.kind === "roof" && list.some(x => x.o === r)) roofParts.set(r.id, (roofParts.get(r.id) || 0) + 1); }
  const short = (x) => String(Math.round(x * 10) / 10).replace(".", lang === "en" ? "." : ",");
  const matName = (k) => WALL_MATERIALS[k]?.[ui];
  // the type's name: a wall by what it is made of, a column by its section, the rest by its first one's name
  function typeOf(t) {
    const { o, p } = t;
    if (o.kind === "wall" && t.c.cat !== "site" && R.isSized(o.recipe)) return ["wall:" + [p.material, p.thickness, p.finishIn, p.finishOut].join(":"), `${matName(p.material) || label("wall", ui)} ${short(p.thickness || 20)} cm`, null];
    if (twins.get(t.twin) < 2 && o.kind !== "window" && o.kind !== "door") return null;
    const size = !(p.width > 0) ? "" : o.kind === "column" && p.height ? ` ${p.round ? "Ø" + short(p.width) : short(p.width) + " x " + short(p.depth || p.width)}, h ${short(p.height)} cm` : o.kind === "window" || o.kind === "door" ? ` ${short(p.width)} x ${short(p.height - (o.kind === "door" ? Number(p.floor) || 0 : 0))} cm` : "";
    const hand = o.kind === "door" ? ", " + (p.leaf === "double" ? W.double : p.leaf === "sliding" ? W.sliding : (p.hinge === "right") !== !!t.turn ? W.right : W.left) : "";
    return [t.twin, size ? label(o.kind, ui) + size + hand : o.name.replace(/ \d+$/, ""), t];
  }
  const one = (what) => ["one:" + what, () => once(`IFCMATERIAL(${T(what)},$,$)`)];
  function materialOf(t) {
    const { o, p, c } = t;
    if (o.kind === "wall" && WALL_MATERIALS[p.material]) {
      // from outside in: the coats of the outer face, the core, those of the inner one (the last coat is the face)
      const layer = (n, th) => E(`IFCMATERIALLAYER(${once(`IFCMATERIAL(${T(n)},$,$)`)},${N(m(th))},$,${T(n)},$,$,$)`), coat = (k) => layer(FINISHES[k][ui], FINISHES[k].t);
      return ["wall:" + [p.material, p.thickness, p.finishIn, p.finishOut].join(":"), () => E(`IFCMATERIALLAYERSET(${L([...listOf(p.finishOut).reverse().map(coat), layer(matName(p.material), p.thickness), ...listOf(p.finishIn).map(coat)])},${T(`${matName(p.material)} ${short(p.thickness)} cm`)},$)`)];
    }
    if (["column", "beam", "slab", "foundation", "lintel", "stairs"].includes(o.kind) && c.cat !== "site") return one(W.concrete);
    if (o.kind === "layer") return one(o.name.split(" - ")[0]);
    if (o.kind === "roofpart" && TIMBER.has(o.part)) return one(W.timber);
    return null;
  }
  const holder = (o, c) => (c.cat === "site" ? SITE : floors.get(c.storeyId || floor?.get(o.id)) || HOUSE);
  function element(t, home, whole, k = "") {
    const { o, p, c } = t, [ent, pre] = k ? ["IFCCOVERING", "ROOFING"] : classOf(o, c, { slabs, straightWall: t.items[0]?.P }), place = put(t.mx, whole ? placeOf.get(whole) : home.place);
    const ty = k ? null : typeOf(t); let rep = "$", type = null;
    if (ty) {
      const id = ty[0] + "|" + ent; type = types.get(id);
      if (!type) types.set(id, type = { ent, pre, name: ty[1], key: id, t, map: null, of: [] });
      if (ty[2] && twins.get(t.twin) > 1 && !guests.has(o.id)) {
        if (!type.map) { const r = representation(t.items); if (r) type.map = E(`IFCREPRESENTATIONMAP(${WORLD},${r})`); }
        if (type.map) rep = shape(E(`IFCSHAPEREPRESENTATION(${body},'Body','MappedRepresentation',(${E(`IFCMAPPEDITEM(${type.map},${once(`IFCCARTESIANTRANSFORMATIONOPERATOR3D($,$,${O3},1.,$)`)})`)}))`));
      }
    }
    const roofed = !k && o.kind === "roof" && roofParts.has(o.id);          // its parts are its shape
    if (rep === "$" && !roofed) { const r = representation(t.items); if (r) rep = shape(r); }
    // (a door's body goes down to the slab: its height over the finished floor, the one of the plan and the list, is said with it)
    const under = ent === "IFCDOOR" ? Number(p.floor) || 0 : 0, note = under > 0 ? T(W.doorH.replace("{a}", short(p.height - under)).replace("{b}", short(p.height))) : "$";
    const head = `${gid(o.id + k)},$,${T(k ? W.cover : o.name)},${note},${T(label(o.kind, ui))},${place.id},${rep},${T(marks?.get(o.id) || o.data?.mark)}`;
    const vals = ent === "IFCDOOR" ? [N(m(p.height || 0)), N(m(p.width || 0)), ".DOOR.", "." + swingOf(t) + ".", "$"] : ent === "IFCWINDOW" ? [N(m(p.height || 0)), N(m(p.width || 0)), ".WINDOW.", "." + panesOf(p) + ".", "$"]
      : ent === "IFCREINFORCINGBAR" ? ["$", "$", "$", "$", "." + pre + ".", "$"] : ["." + pre + "."];
    if ((ent === "IFCDOOR" || ent === "IFCWINDOW") && !(p.width > 0)) vals[0] = vals[1] = "$";
    const id = E(`${ent}(${head},${vals.join(",")})`);
    if (type) type.of.push(id);
    const mt = k ? one(W.cover) : materialOf(t); if (mt) { if (!materials.has(mt[0])) materials.set(mt[0], { make: mt[1], of: [] }); materials.get(mt[0]).of.push(id); }
    if (!k) { placeOf.set(o.id, place); idOf.set(o.id, id); }
    if (roofed) roofs.set(o.id, { id, parts: [] });
    if (whole) roofs.get(whole).parts.push(id); else home.holds.push(id);
    return id;
  }
  // hinge "left" hangs on -x; turned round, on the other hand
  const swingOf = ({ p, turn }) => (p.leaf === "double" ? "DOUBLE_DOOR_SINGLE_SWING" : p.leaf === "sliding" ? (p.hinge === "right" ? "SLIDING_TO_RIGHT" : "SLIDING_TO_LEFT") : (p.hinge === "right") !== !!turn ? "SINGLE_SWING_RIGHT" : "SINGLE_SWING_LEFT");
  const panesOf = (p) => ({ 1: "SINGLE_PANEL", 2: "DOUBLE_PANEL_VERTICAL", 3: "TRIPLE_PANEL_VERTICAL" }[Math.round(p.panes || 1)] || "NOTDEFINED");

  // ---- hosts first (what fills an opening is placed in it), then what sits in them, the roof's members last
  const rank = (t) => (t.o.kind === "roofpart" ? 2 : t.o.host && by.get(t.o.host) ? 1 : 0), order = [0, 1, 2].flatMap(r => list.filter(t => rank(t) === r));
  for (const [i, t] of order.entries()) {
    const { o, c } = t; await wait(0.4 + 0.6 * i / order.length);
    const home = holder(o, c), host = o.host && idOf.has(o.host) ? o.host : "", roof = o.kind === "roofpart" && roofs.has(o.parent) ? o.parent : "";
    let hole = null;
    if (host && o.void) { hole = opening(o, host, t.mx); const keep = home.place; home.place = hole.place; element(t, home, ""); home.place = keep; } else element(t, home, roof);
    if (hole) E(`IFCRELFILLSELEMENT(${gid(o.id + ":fills")},$,$,$,${hole.id},${idOf.get(o.id)})`);
    if (o.kind === "roof" && roofs.has(o.id) && t.items.length) element(t, home, o.id, ":cover");
  }
  // openings with nothing in them (a niche, a window not placed yet at this phase)
  for (const [host, gs] of guests) if (idOf.has(host)) for (const g of gs) if (!idOf.has(g.id)) opening(g, host, matrixOf(g));
  function opening(g, host, mx) {
    // a hair deeper than the wall on both faces: no skin is left where two planes fall together
    const d = g.void.depth + 2, poly = area2(g.void.poly) < 0 ? g.void.poly.slice().reverse() : g.void.poly, turned = mx.elements[0] * matrixOf(g).elements[0] + mx.elements[1] * matrixOf(g).elements[1] + mx.elements[2] * matrixOf(g).elements[2] < 0;
    // the outline lies upright: its x is the opening's (the other way when the door is turned), its y up, pulled along -y
    const flat = turned ? poly.map(([x, z]) => [-x, z]).reverse() : poly, at = once(`IFCAXIS2PLACEMENT3D(${pt([0, m(d / 2), 0])},${dir([0, -1, 0])},${dir([1, 0, 0])})`);
    const place = put(mx, placeOf.get(host)), rep = shape(E(`IFCSHAPEREPRESENTATION(${body},'Body','SweptSolid',(${extrude({ outer: flat, holes: [], z: 0, h: d }, at)}))`));
    const id = E(`IFCOPENINGELEMENT(${gid(g.id + ":void")},$,${T(g.kind === "opening" ? g.name : W.opening)},$,$,${place.id},${rep},$,.OPENING.)`);
    E(`IFCRELVOIDSELEMENT(${gid(g.id + ":voids")},$,$,$,${idOf.get(host)},${id})`);
    return { id, place };
  }
  for (const [id, r] of roofs) agg(id, r.id, r.parts);

  // ---- rooms, with their measures
  const measured = (key, of, set, qs) => E(`IFCRELDEFINESBYPROPERTIES(${gid(key + ":rel")},$,$,$,(${of}),${E(`IFCELEMENTQUANTITY(${gid(key + ":qto")},$,'${set}',$,$,${L(qs.map(([k, nm, v]) => E(`IFCQUANTITY${k}('${nm}',$,$,${N(v)},$)`)))})`)})`);
  // (the room list's own figures: from the finished floor to the finished ceiling; the body stands between them too)
  const listed = new Map(roomTable(scene).rows.map(r => [r.id, r]));
  for (const o of scene.objects) {
    if (o.kind !== "room" || !go(o) || !o.mesh.f.length) continue;
    const home = floors.get(cls.get(o.id).storeyId) || HOUSE, whole = prism(o.mesh), clear = roomClear(scene, o), net = whole && !(o.rot[0] || o.rot[1]) && clear.height > 1, P = net ? { ...whole, z: whole.z + clear.lo - clear.base, h: clear.height } : whole, rep = P ? extrude(P) : faces(o.mesh); if (!rep) continue;
    const { area: A, height: h, volume: vol } = listed.get(o.id), mark = marks?.get(o.id) || o.data?.mark;
    const place = put(matrixOf(o), home.place), id = E(`IFCSPACE(${gid(o.id)},$,${T(mark || o.name)},$,$,${place.id},${shape(E(`IFCSHAPEREPRESENTATION(${body},'Body','${P ? "SweptSolid" : "Tessellation"}',(${rep}))`))},${T(o.name)},.ELEMENT.,.INTERNAL.,$)`);
    home.rooms.push(id);
    measured(o.id, id, "Qto_SpaceBaseQuantities", [["LENGTH", "Height", m(h)], ["AREA", "NetFloorArea", A / 1e4], ["VOLUME", "NetVolume", vol / 1e6]]);
  }
  for (const [key, f] of [...floors, ["building", HOUSE]]) { if (f.rooms.length) agg(key + ":rooms", f.id, f.rooms); }
  if (parcel?.recipe?.params?.outline) measured("site", site, "Qto_SiteBaseQuantities", [["AREA", "GrossArea", Math.abs(area2(parcel.recipe.params.outline)) / 1e4]]);
  for (const [key, f] of [...floors, ["building", HOUSE], ["site", SITE]]) if (f.holds.length) E(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${gid(key + ":holds")},$,$,$,${L(f.holds)},${f.id})`);

  // ---- types and materials
  const made = [];
  for (const ty of types.values()) {
    const p = ty.t.p, name_ = ty.ent + (ty.ent.endsWith("TYPE") ? "" : "TYPE");
    const tail = ty.ent === "IFCDOOR" ? `.DOOR.,.${swingOf(ty.t)}.,$,$` : ty.ent === "IFCWINDOW" ? `.WINDOW.,.${panesOf(p)}.,$,$` : ty.ent === "IFCFURNITURE" ? `.NOTDEFINED.,.${ty.pre}.` : ty.ent === "IFCREINFORCINGBAR" ? "." + ty.pre + ".,$,$,$,$,$,$" : "." + ty.pre + ".";
    ty.id = E(`${name_}(${gid("type:" + ty.key)},$,${T(ty.name)},$,$,$,${ty.map ? `(${ty.map})` : "$"},$,${T(label(ty.t.o.kind, ui))},${tail})`); made.push(ty.id);
    E(`IFCRELDEFINESBYTYPE(${gid("typed:" + ty.key)},$,$,$,${L(ty.of)},${ty.id})`);
  }
  if (made.length) E(`IFCRELDECLARES(${gid("types")},$,$,$,${project},${L(made)})`);
  for (const [key, x] of materials) E(`IFCRELASSOCIATESMATERIAL(${gid("material:" + key)},$,$,$,${L(x.of)},${x.make()})`);
  if (tick) await tick(1);

  const who = [pr.architect || pr.drawnBy || ""], stamp = date.toISOString().slice(0, 19);
  return ["ISO-10303-21;", "HEADER;", "FILE_DESCRIPTION(('ViewDefinition [DesignTransferView_V1.0]'),'2;1');",
    `FILE_NAME(${stepText(name + ".ifc")},'${stamp}',(${who.map(stepText)}),(''),'3d.compu.tr','3d.compu.tr','');`, "FILE_SCHEMA(('IFC4'));", "ENDSEC;", "DATA;", ...lines, "ENDSEC;", "END-ISO-10303-21;", ""].join("\r\n");
}
