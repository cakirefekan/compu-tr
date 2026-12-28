// 3d.compu.tr: what every object belongs to, read once for the tree's categories, hiding by category,
// schedules, quantities, checks and exports. Pure (no DOM, no three.js scene), derived: nothing is stored.
//   classify(scene) -> Map(id -> {cat, storeyId, owner, under, part, temporary})
//     cat        one of CATS (what the thing is part of: a window's glass is "openings")
//     storeyId   the storey it stands on ("" for none)
//     owner      the id of the thing a reader would name ("Pencere 3" for its glass, itself for a wall)
//     under      the id of the row it folds beneath in the tree ("" for none): a piece its owner, a window
//                its wall, a lintel its wall, starter bars the column they stand in, a rafter its roof
//     part       true for a piece of an owner
//     temporary  scaffolds, props, guards of the building site: never on a sheet, a list or an export
// About 1 ms for 700 objects: call it afresh after a change rather than keep its answer.
// o.data.site (true / false) decides whether a thing is site works (a garden wall, a road). When it says
// nothing, on a scene with storeys: a loose wall, slab, shape or railing on no storey is; so is part
// "sitework" anywhere; an entrance canopy (part "canopy") is not, it is the building's.
import * as M from "../core/mesh.js";
import { worldPoints } from "./scene.js";
import { KINDS, kindOf } from "./kinds.js";

export const CATS = {
  structure: { tr: "Taşıyıcı", en: "Structure" }, walls: { tr: "Duvarlar", en: "Walls" },
  openings: { tr: "Kapı ve pencereler", en: "Doors and windows" }, stairs: { tr: "Merdiven ve korkuluk", en: "Stairs and railings" },
  roof: { tr: "Çatı", en: "Roof" }, rooms: { tr: "Mahaller", en: "Rooms" }, finishes: { tr: "Sıva ve kaplama", en: "Finishes" },
  furniture: { tr: "Mobilya", en: "Furniture" }, site: { tr: "Arazi ve çevre", en: "Site" }, temporary: { tr: "Geçici işler", en: "Temporary works" },
  drawing: { tr: "Çizim ve altlık", en: "Drawings and underlays" }, other: { tr: "Diğer", en: "Other" },
};
const BY_KIND = { column: "structure", beam: "structure", foundation: "structure", rebar: "structure", lintel: "structure", slab: "structure",
  wall: "walls", window: "openings", door: "openings", opening: "openings", stairs: "stairs", railing: "stairs", roof: "roof", roofpart: "roof",
  room: "rooms", layer: "finishes", furniture: "furniture", plant: "site", terrain: "site", parcel: "site", guide: "drawing", underlay: "drawing" };
const TEMPORARY = new Set(["scaffold", "props", "tempguard"]);
// what a piece's own name says, whatever its kind: a shower's glass is a plain shape on its storey
const BY_PART = { fitting: "furniture", canopy: "roof", sitework: "site" };
const SITE_LOOSE = new Set(["wall", "slab", "shape", "railing"]);

export function classify(scene) {
  const by = new Map(scene.objects.map(o => [o.id, o])), hasStorey = scene.objects.some(o => o.kind === "storey"), out = new Map();
  let cols = null;     // the columns' footprints: read only when there are starter bars
  for (const o of scene.objects) {
    const up = upOf(by, o), chain = [o, ...up], st = up.find(x => x.kind === "storey"), storeyId = st ? st.id : "", mum = up[0];
    // the thing a reader names: a library item's pieces belong to it
    const lib = up.filter(x => !["storey", "building"].includes(x.kind) && !(x.kind === "assembly" && !x.recipe)).filter(x => o.kind === "shape" || x.kind === o.kind).pop();
    const owner = lib || o, kind = kindOf(owner.kind), part = owner !== o;
    const temporary = chain.some(x => TEMPORARY.has(x.part));
    const forced = chain.map(x => x.data && x.data.site).find(x => typeof x === "boolean");
    const named = chain.map(x => BY_PART[x.part]).find(Boolean), own = BY_KIND[kind] || "other";
    let cat = named || own;
    if (cat === "site" && kind === "plant" && st) cat = "furniture";   // a potted plant indoors
    if (hasStorey && !st && SITE_LOOSE.has(kind) && !named) cat = "site";
    if (forced === false && cat === "site") cat = own; else if (forced === true) cat = "site";
    if (temporary) cat = "temporary";
    if (KINDS[kind].container && kind !== "assembly") cat = "other";
    let under = part ? owner.id : o.host && by.has(o.host) ? o.host : mum && (o.kind === "lintel" || o.kind === "roofpart") && !KINDS[kindOf(mum.kind)].container ? mum.id : "";
    if (!under && o.kind === "rebar") under = columnAt(cols ||= columnsOf(scene, by), storeyId, middle(o.mesh.v.length ? worldPoints(o) : [o.pos]));
    out.set(o.id, { cat, storeyId, owner: owner.id, under, part, temporary });
  }
  return out;
}
function upOf(by, o) { const up = []; for (let p = by.get(o.parent); p && up.length < 100; p = by.get(p.parent)) up.push(p); return up; }
const middle = (pts) => { const b = M.bounds(pts); return [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2]; };
// starter bars know only their storey: the column on it whose footprint holds their middle is theirs
const columnsOf = (scene, by) => scene.objects.filter(c => c.kind === "column" && c.mesh.v.length).map(c => { const b = M.bounds(worldPoints(c)); return { id: c.id, storeyId: (upOf(by, c).find(x => x.kind === "storey") || {}).id || "", b, m: middle([b.lo, b.hi]) }; });
function columnAt(cols, storeyId, q) {
  let best = "", d = Infinity;
  for (const c of cols) {
    if (c.storeyId !== storeyId || [0, 1].some(k => q[k] < c.b.lo[k] - 1 || q[k] > c.b.hi[k] + 1)) continue;
    const e = Math.hypot(q[0] - c.m[0], q[1] - c.m[1]); if (e < d) { d = e; best = c.id; }
  }
  return best;
}
