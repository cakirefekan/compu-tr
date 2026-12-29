// The project as an IFC4 file (p1-spec.md §7, ifc-map.md). A pure text writer; runs in node.
//   ifc(p, ev, {date, lang}) -> the file's text (STEP, IFC4, Design Transfer View)
// Tree: IfcProject > IfcSite > IfcBuilding > IfcBuildingStorey (levels that are building storeys); rooms are
// IfcSpaces aggregated into their storey. Each kernel type with instances is one IFC type object (IfcRelDefinesByType),
// named "Family: Type". Layered types carry an IfcMaterialLayerSet; their walls, floors and ceilings an
// IfcMaterialLayerSetUsage. Doors, windows and wall openings are IfcOpeningElements voiding the wall (written uncut),
// filled by the door or window; a shaft voids each slab, covering or roof plane it crosses with its own opening.
// Standard properties go in the Pset_*Common sets listed in ifc-map.md, on the type or on the occurrence by the
// parameter's scope; our other parameters in "compu_Parameters". GlobalIds come from the project's guid and the id,
// so an element keeps its GlobalId from one export to the next. Lengths in metres, angles in radians.
import { globalId, stepText, stepOpt as T, stepNum as N, stepList as L } from "../core/ifcstep.js";
import * as Mesh from "../core/mesh.js";
import * as Mo from "./model.js";
import * as G from "./geom/util.js";
import { body as wallBody } from "./geom/walls.js";
import { cellMesh } from "./geom/roof.js";
import { t, say, label } from "./i18n.js";
import { FURNITURE } from "./library.js";

const m = (cm) => cm / 100;
const RAD = Math.PI / 180;
const LAYER_NAME = { structure: "Structure", substrate: "Substrate", thermal: "Thermal", finish1: "Finish 1", finish2: "Finish 2", membrane: "Membrane" };
// the standard property sets: their names and the kernel parameters they take (ifc-map.md §5)
const STANDARD = new Set(["fireRating", "structural", "accessible"]);
const ENTITY = { wall: "IFCWALL", floor: "IFCSLAB", ceiling: "IFCCOVERING", roof: "IFCROOF", door: "IFCDOOR", window: "IFCWINDOW", column: "IFCCOLUMN", component: "IFCFURNITURE", stair: "IFCSTAIR", ramp: "IFCRAMP", railing: "IFCRAILING" };
const PREDEF = { wall: "STANDARD", floor: "FLOOR", ceiling: "CEILING", column: "COLUMN", stair: "STRAIGHT_RUN_STAIR", ramp: "STRAIGHT_RUN_RAMP", railing: "GUARDRAIL" };
const ROOF_FORM = { flat: "FLAT_ROOF", shed: "SHED_ROOF", hip: "HIP_ROOF", gable: "GABLE_ROOF", free: "FREEFORM" };

export function ifc(p, ev, { date = new Date(), lang = "tr" } = {}) {
  const lines = [], E = (s) => { lines.push("#" + (lines.length + 1) + "=" + s + ";"); return "#" + lines.length; };
  const cache = new Map(), once = (s) => { let r = cache.get(s); if (!r) cache.set(s, r = E(s)); return r; };
  const used = new Set(), gid = (key) => { let g = globalId(p.guid + ":" + key); for (let i = 2; used.has(g); i++) g = globalId(p.guid + ":" + key + ":" + i); used.add(g); return "'" + g + "'"; };
  const name = (x) => say(x, lang), pname = (key, fam) => { const d = Mo.defOf(fam, key); return d && !d.builtin ? d.name : label(key, "en"); };  // (the same names in every export language)

  // ---- places and shapes
  const pt3 = (q) => once("IFCCARTESIANPOINT(" + L(q.map(x => N(m(x)))) + ")"), pt2 = (q) => once("IFCCARTESIANPOINT(" + L([N(m(q[0])), N(m(q[1]))]) + ")");
  const dir = (d) => once("IFCDIRECTION(" + L(d.map(N)) + ")");
  const WORLD = once(`IFCAXIS2PLACEMENT3D(${pt3([0, 0, 0])},$,$)`);
  const axes = (o, x) => (o[0] || o[1] || o[2] || x ? once(`IFCAXIS2PLACEMENT3D(${pt3(o)},${x ? dir([0, 0, 1]) + "," + dir([x[0], x[1], 0]) : "$,$"})`) : WORLD);
  const place = (rel, o = [0, 0, 0], x = null) => E(`IFCLOCALPLACEMENT(${rel || "$"},${axes(o, x)})`);
  const ctx = E(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,${WORLD},${dir([0, 1])})`);
  const bodyCtx = E(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,${ctx},$,.MODEL_VIEW.,$)`);
  const axisCtx = E(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Axis','Model',*,*,*,*,${ctx},$,.GRAPH_VIEW.,$)`);
  const poly = (l, close = true) => E(`IFCPOLYLINE(${L((close ? [...l, l[0]] : l).map(pt2))})`);
  const profile = (outer, holes = []) => (holes.length ? E(`IFCARBITRARYPROFILEDEFWITHVOIDS(.AREA.,$,${poly(G.ccw(outer))},${L(holes.map(h => poly(G.ccw(h).reverse())))})`) : E(`IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,${poly(G.ccw(outer))})`));
  const extrusion = (outer, holes, z, h, down = false) => E(`IFCEXTRUDEDAREASOLID(${profile(outer, holes)},${axes([0, 0, z])},${dir([0, 0, down ? -1 : 1])},${N(m(h))})`);
  const faceSet = (mesh) => { const { tris } = Mesh.triangulate(mesh); if (!tris.length) return null; return E(`IFCTRIANGULATEDFACESET(${E(`IFCCARTESIANPOINTLIST3D(${L(mesh.v.map(q => L(q.map(x => N(m(x))))))})`)},$,$,${L(tris.map(tr => L(tr.map(i => i + 1))))},$)`); };
  const shape = (items, kind) => E(`IFCPRODUCTDEFINITIONSHAPE($,$,(${E(`IFCSHAPEREPRESENTATION(${bodyCtx},'Body','${kind}',${L(items)})`)}))`);
  const shapeAxis = (items, kind, axis) => E(`IFCPRODUCTDEFINITIONSHAPE($,$,${L([E(`IFCSHAPEREPRESENTATION(${axisCtx},'Axis','Curve2D',(${axis}))`), E(`IFCSHAPEREPRESENTATION(${bodyCtx},'Body','${kind}',${L(items)})`)])})`);
  const meshShape = (meshes) => { const ids = meshes.map(faceSet).filter(Boolean); return ids.length ? shape(ids, "Tessellation") : "$"; };
  // a mesh moved into a frame: origin o (cm, world), x axis along u (plan), z from z0
  const toLocal = (mesh, o, u) => ({ v: mesh.v.map(q => { const d = [q[0] - o[0], q[1] - o[1]]; return [d[0] * u[0] + d[1] * u[1], -d[0] * u[1] + d[1] * u[0], q[2] - o[2]]; }), f: mesh.f });
  const local2 = (q, o, u) => { const d = [q[0] - o[0], q[1] - o[1]]; return [d[0] * u[0] + d[1] * u[1], -d[0] * u[1] + d[1] * u[0]]; };

  // ---- properties
  const single = (n, v, desc) => E(`IFCPROPERTYSINGLEVALUE(${stepText(n)},${desc ? T(desc) : "$"},${v},$)`);
  const pset = (key, setName, props) => (props.length ? E(`IFCPROPERTYSET(${gid(key)},$,${stepText(setName)},$,${L(props)})`) : null);
  const defines = (key, objs, ps) => { if (ps) E(`IFCRELDEFINESBYPROPERTIES(${gid(key + ":rel")},$,$,$,${L(objs)},${ps})`); };
  const B = (x) => `IFCBOOLEAN(${x ? ".T." : ".F."})`, ID = (s) => `IFCIDENTIFIER(${stepText(s)})`, LB = (s) => `IFCLABEL(${stepText(s)})`;
  const LEN = (cm) => `IFCLENGTHMEASURE(${N(m(cm))})`, PLEN = (cm) => `IFCPOSITIVELENGTHMEASURE(${N(m(cm))})`;
  const ANG = (deg) => `IFCPLANEANGLEMEASURE(${N(deg * RAD)})`, CNT = (n) => `IFCCOUNTMEASURE(${N(n)})`;
  function valueOf(def, v) {
    if (v === null || v === undefined) return null;
    switch (def.kind) {
      case "length": return LEN(v);
      case "area": return `IFCAREAMEASURE(${N(v / 1e4)})`;
      case "volume": return `IFCVOLUMEMEASURE(${N(v / 1e6)})`;
      case "angle": return ANG(v);
      case "number": return `IFCREAL(${N(v)})`;
      case "integer": return `IFCINTEGER(${Math.round(v)})`;
      case "yesno": return B(v);
      case "text": return v === "" ? null : `IFCTEXT(${stepText(v)})`;
      case "material": { const mt = Mo.material(p, v); return mt ? LB(name(mt.name)) : null; }
      case "level": { const l = Mo.element(p, v); return l ? LB(l.values.name) : null; }
      case "choice": return LB(v);
    }
    return null;
  }
  // our own parameters of one scope: those that have no standard property
  function ours(fam, values, scope) {
    const out = [];
    for (const d of fam.params) {
      if (d.scope !== scope || STANDARD.has(d.key) || d.kind === "level" && scope === "type") continue;
      const v = valueOf(d, values[d.key]); if (v) out.push(single(pname(d.key, fam), v, d.formula || null));
    }
    return out;
  }

  // ---- the project
  const units = E("IFCUNITASSIGNMENT(" + L([["LENGTHUNIT", "METRE"], ["AREAUNIT", "SQUARE_METRE"], ["VOLUMEUNIT", "CUBIC_METRE"], ["PLANEANGLEUNIT", "RADIAN"]].map(([u, n]) => E(`IFCSIUNIT(*,.${u}.,$,.${n}.)`))) + ")");
  const pName = p.name || t("project.untitled", {}, lang);
  const project = E(`IFCPROJECT(${gid("project")},$,${T(pName)},$,$,${T(pName)},$,(${ctx}),${units})`);
  const sitePlace = place(null), housePlace = place(sitePlace);
  const site = E(`IFCSITE(${gid("site")},$,${T(t("ifc.site", {}, lang))},$,$,${sitePlace},$,$,.ELEMENT.,$,$,$,$,$)`);
  const house = E(`IFCBUILDING(${gid("building")},$,${T(t("ifc.building", {}, lang))},$,$,${housePlace},$,$,.ELEMENT.,$,$,$)`);
  const agg = (key, whole, parts) => { if (parts.length) E(`IFCRELAGGREGATES(${gid(key + ":parts")},$,$,$,${whole},${L(parts)})`); };
  agg("project", project, [site]); agg("site", site, [house]);
  const levels = Mo.levels(p), storeys = levels.filter(l => ev.values(l.id).buildingStory);
  const floors = new Map();
  for (const l of storeys) {
    const v = ev.values(l.id), pl = place(housePlace, [0, 0, v.elevation]);
    const id = E(`IFCBUILDINGSTOREY(${gid(l.id)},$,${T(v.name)},$,$,${pl},$,$,.ELEMENT.,${N(m(v.elevation))})`);
    floors.set(l.id, { id, place: pl, z: v.elevation, holds: [], spaces: [] });
    defines(l.id + ":pset", [id], pset(l.id + ":pset", "Pset_BuildingStoreyCommon", [single("Reference", ID(v.name)), single("AboveGround", `IFCLOGICAL(${v.elevation >= 0 ? ".T." : ".F."})`)]));
  }
  agg("building", house, [...floors.values()].map(f => f.id));
  const HOUSE = { id: house, place: housePlace, z: 0, holds: [], spaces: [] };
  // the storey an element on this level stands in: the level itself, else the storey at or below it
  const storeyOf = (levelId) => { if (floors.has(levelId)) return floors.get(levelId); const z = Mo.elevationOf(p, levelId); const below = storeys.filter(s => ev.values(s.id).elevation <= z + 1e-9); const s = below.at(-1) || storeys[0]; return s ? floors.get(s.id) : HOUSE; };

  // ---- types, materials
  const types = new Map(), mats = new Map(), assoc = new Map();
  const ifcMaterial = (id) => { if (!mats.has(id)) { const mt = Mo.material(p, id); mats.set(id, E(`IFCMATERIAL(${T(mt ? name(mt.name) : id)},$,$)`)); } return mats.get(id); };
  const associate = (key, obj, matRef) => { if (!assoc.has(key)) assoc.set(key, { mat: matRef, of: [] }); assoc.get(key).of.push(obj); };
  const layerSets = new Map();
  function layerSet(ty, fam) {
    if (!layerSets.has(ty.id)) layerSets.set(ty.id, E(`IFCMATERIALLAYERSET(${L(ty.layers.map(l => E(`IFCMATERIALLAYER(${ifcMaterial(l.material)},${N(m(l.thickness))},$,${stepText(LAYER_NAME[l.function])},$,${stepText(l.function)},$)`)))},${T(name(fam.name) + ": " + name(ty.name))},$)`));
    return layerSets.get(ty.id);
  }
  // the type object of an element (made the first time), with its standard and our own properties
  function typeObject(e, extra = {}) {
    const fam = Mo.familyOf(p, e), ty = Mo.typeOf(p, e);
    if (types.has(ty.id)) { types.get(ty.id).of.push(extra.occ); return types.get(ty.id); }
    const tv = ev.typeValues(ty.id), ref = name(fam.name) + ": " + name(ty.name), std = [single("Reference", ID(name(ty.name)))];
    const cat = e.category;
    if (cat === "wall") std.push(single("IsExternal", B(tv.function === "exterior")), single("LoadBearing", B(!!tv.structural)));
    if (cat === "floor") std.push(single("IsExternal", B(false)), single("LoadBearing", B(!!tv.structural)));
    if (cat === "roof") std.push(single("IsExternal", B(true)));
    if (cat === "ceiling") std.push(single("IsExternal", B(false)));
    if (cat === "railing") std.push(single("Height", PLEN(tv.railingHeight)), single("Diameter", PLEN(tv.railDiameter)));
    if (["wall", "floor", "roof", "ceiling", "door", "window"].includes(cat) && tv.fireRating) std.push(single("FireRating", LB(tv.fireRating)));
    if (cat === "door") std.push(single("HandicapAccessible", B(!!tv.accessible)));
    const setName = { wall: "Pset_WallCommon", floor: "Pset_SlabCommon", roof: "Pset_RoofCommon", ceiling: "Pset_CoveringCommon", door: "Pset_DoorCommon", window: "Pset_WindowCommon", stair: "Pset_StairCommon", ramp: "Pset_RampCommon", railing: "Pset_RailingCommon" }[cat];
    const sets = [setName ? pset("type:" + ty.id + ":std", setName, std) : null, pset("type:" + ty.id + ":ours", "compu_Parameters", ours(fam, tv, "type"))].filter(Boolean);
    const ent = ENTITY[cat] + "TYPE", head = `${gid("type:" + ty.id)},$,${T(ref)},$,$,${sets.length ? L(sets) : "$"},$,$,${T(name(fam.name))}`;
    const tail = cat === "door" ? ".DOOR.,.NOTDEFINED.,$,$" : cat === "window" ? ".WINDOW.,.SINGLE_PANEL.,$,$" : cat === "component" ? `.NOTDEFINED.,.${FURNITURE[fam.template] || "NOTDEFINED"}.` : cat === "roof" ? ".NOTDEFINED." : "." + PREDEF[cat] + ".";
    const id = E(`${ent}(${head},${tail})`), rec = { id, of: [extra.occ] };
    types.set(ty.id, rec);
    if (ty.layers) associate("type:" + ty.id, id, layerSet(ty, fam));
    else { const mk = tv.material || tv.frameMaterial; if (mk) associate("type:" + ty.id, id, ifcMaterial(mk)); }
    return rec;
  }
  const occurrence = (e, ent, home, pl, rep, tail) => {
    const fam = Mo.familyOf(p, e), v = ev.values(e.id);
    const id = E(`${ent}(${gid(e.id)},$,${T(name(fam.name) + ": " + name(Mo.typeOf(p, e).name))},${T(v.comments)},${T(name(Mo.typeOf(p, e).name))},${pl},${rep},${T(v.mark)},${tail})`);
    home.holds.push(id);
    typeObject(e, { occ: id });
    // a material parameter its family made an instance parameter: the material goes on the occurrence
    for (const d of fam.params) if (d.kind === "material" && d.scope === "instance" && (d.key === "material" || d.key === "frameMaterial") && v[d.key]) { associate("occ:" + e.id, id, ifcMaterial(v[d.key])); break; }
    defines(e.id + ":ours", [id], pset(e.id + ":ours", "compu_Parameters", ours(fam, v, "instance")));
    return id;
  };
  const occPset = (e, id, setName, props) => defines(e.id + ":std", [id], pset(e.id + ":std", setName, props));
  const opening = (key, hostId, pl, solid, nm) => {
    const id = E(`IFCOPENINGELEMENT(${gid(key)},$,${T(nm || t("ifc.opening", {}, lang))},$,$,${pl},${shape([solid], "SweptSolid")},$,.OPENING.)`);
    E(`IFCRELVOIDSELEMENT(${gid(key + ":voids")},$,$,$,${hostId},${id})`);
    return id;
  };
  const shafts = p.elements.filter(e => e.category === "opening" && !e.geom.host).map(e => ({ e, g: ev.geom(e.id) }));
  const shaftsThrough = (z0, z1, loop) => shafts.filter(s => s.g.z1 > z0 + 1e-9 && s.g.z0 < z1 - 1e-9 && s.e.geom.loop.every(q => G.inside(q, loop)));

  // ---- walls and what they host
  const wallIds = new Map(), wallPlace = new Map();
  // the circle in the wall's own frame (x along the tangent at a, no RefDirection: the circle's u runs counter-
  // clockwise, IfcAxis2Placement2D's default axes and IfcCircle's C + R((cos u)x + (sin u)y)); trimmed by the two
  // end points, with SenseAgreement .T. for a counter-clockwise arc and .F. for a clockwise one
  function arcAxis(F, whole) {
    const A = F.arc, c = local2(A.c, whole, F.u), b = local2(F.loc(F.L), whole, F.u);
    const circle = E(`IFCCIRCLE(${E(`IFCAXIS2PLACEMENT2D(${pt2(c)},$)`)},${N(m(A.R))})`);
    return E(`IFCTRIMMEDCURVE(${circle},(${pt2([0, 0])}),(${pt2(b)}),${A.dir > 0 ? ".T." : ".F."},.CARTESIAN.)`);
  }
  for (const e of Mo.elementsOf(p, "wall")) {
    const g = ev.geom(e.id), v = ev.values(e.id); if (!g.body) continue;
    const home = storeyOf(v.baseConstraint), F = g.frame, o = [F.a[0], F.a[1], g.zb - home.z], pl = place(home.place, o, F.u);
    const whole = [F.a[0], F.a[1], g.zb], outline = g.plan.outline.map(q => local2(q, whole, F.u));
    let rep;
    // (O-T, behaviour-map §34 T4) an arc wall's axis is one IfcTrimmedCurve on an IfcCircle, its tangent at the start
    // along the wall's x axis (the IfcWall page, ifc-map.md §9); its body's profile follows the arcs in pieces
    if (g.flat) rep = shapeAxis([extrusion(outline, [], 0, g.zmax - g.zb)], "SweptSolid", F.arc ? arcAxis(F, whole) : poly([[0, 0], [F.L, 0]], false));
    else { const un = wallBody(F, g.layers, g.ends, { zb: g.zb, top: g.top }, []); const ids = un.layers.map(l => faceSet(toLocal(l.mesh, whole, F.u))).filter(Boolean); rep = E(`IFCPRODUCTDEFINITIONSHAPE($,$,(${E(`IFCSHAPEREPRESENTATION(${bodyCtx},'Body','Tessellation',${L(ids)})`)}))`); }
    const id = occurrence(e, "IFCWALL", home, pl, rep, ".STANDARD.");
    wallIds.set(e.id, id); wallPlace.set(e.id, { pl, whole, F });
    // the layers from the outer face inwards: along local +y when the outer face is on -y (flipped), else along -y
    const sense = e.geom.flip ? "POSITIVE" : "NEGATIVE", off = e.geom.flip ? -F.e : F.e;
    associate("usage:" + e.id, id, E(`IFCMATERIALLAYERSETUSAGE(${layerSet(Mo.typeOf(p, e), Mo.familyOf(p, e))},.AXIS2.,.${sense}.,${N(m(off))},$)`));
  }
  for (const e of p.elements.filter(x => x.geom && x.geom.host && x.geom.t !== undefined)) {
    const g = ev.geom(e.id), w = wallPlace.get(e.geom.host), v = ev.values(e.id); if (!w || !g.cuts.length) continue;
    const c = g.cuts[0], F = w.F, hostFlip = Mo.element(p, e.geom.host).geom.flip ? -1 : 1;
    // the opening: the cut's box, a hair deeper than the wall on both faces
    const y0 = hostFlip * (F.e + 1), y1 = hostFlip * (F.e - F.W - 1);
    let solid;
    if (F.arc) {
      // (in an arc wall: a straight box at the cut's middle, turned along the arc's tangent there)
      const tm = (c.t0 + c.t1) / 2, q = local2(F.loc(tm), w.whole, F.u), tg = local2(G.add(w.whole, F.uAt(tm)), w.whole, F.u);
      const prof = E(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${once(`IFCAXIS2PLACEMENT2D(${pt2([0, (y0 + y1) / 2])},$)`)},${N(m(c.t1 - c.t0))},${N(m(Math.abs(y1 - y0)))})`);
      solid = E(`IFCEXTRUDEDAREASOLID(${prof},${axes([q[0], q[1], c.z0 - w.whole[2]], tg)},${dir([0, 0, 1])},${N(m(c.z1 - c.z0))})`);
    } else {
      const prof = E(`IFCRECTANGLEPROFILEDEF(.AREA.,$,${once(`IFCAXIS2PLACEMENT2D(${pt2([(c.t0 + c.t1) / 2, (y0 + y1) / 2])},$)`)},${N(m(c.t1 - c.t0))},${N(m(Math.abs(y1 - y0)))})`);
      solid = E(`IFCEXTRUDEDAREASOLID(${prof},${axes([0, 0, c.z0 - w.whole[2]])},${dir([0, 0, 1])},${N(m(c.z1 - c.z0))})`);
    }
    const opl = place(w.pl), hole = opening(e.id + ":void", wallIds.get(e.geom.host), opl, solid);
    if (e.category === "opening") continue;
    const home = storeyOf(v.level), pl = place(opl), rep = meshShape(g.solids.map(s => toLocal(s.mesh, w.whole, F.u)));
    const ent = e.category === "door" ? "IFCDOOR" : "IFCWINDOW", tail = `${N(m(v.height))},${N(m(v.width))},.${e.category === "door" ? "DOOR" : "WINDOW"}.,${e.category === "door" ? "$" : ".SINGLE_PANEL."},$`;
    const id = occurrence(e, ent, home, pl, rep, tail);
    E(`IFCRELFILLSELEMENT(${gid(e.id + ":fills")},$,$,$,${hole},${id})`);
    const hostType = ev.typeValues(Mo.element(p, e.geom.host).type);
    occPset(e, id, e.category === "door" ? "Pset_DoorCommon" : "Pset_WindowCommon", [single("IsExternal", B(hostType.function === "exterior"))]);
  }
  // ---- floors and ceilings
  const coverings = [];
  for (const e of [...Mo.elementsOf(p, "floor"), ...Mo.elementsOf(p, "ceiling")]) {
    const g = ev.geom(e.id), v = ev.values(e.id), home = storeyOf(v.level), T_ = g.z1 - g.z0, isFloor = e.category === "floor";
    const pl = place(home.place, [0, 0, (isFloor ? g.z1 : g.z0) - home.z]);
    const rep = shape([extrusion(e.geom.loop, [], 0, T_, isFloor)], "SweptSolid");
    const id = occurrence(e, isFloor ? "IFCSLAB" : "IFCCOVERING", home, pl, rep, isFloor ? ".FLOOR." : ".CEILING.");
    associate("usage:" + e.id, id, E(`IFCMATERIALLAYERSETUSAGE(${layerSet(Mo.typeOf(p, e), Mo.familyOf(p, e))},.AXIS3.,.NEGATIVE.,${N(m(isFloor ? 0 : T_))},$)`));
    for (const s of shaftsThrough(g.z0, g.z1, e.geom.loop)) opening(s.e.id + ":" + e.id, id, place(pl), E(`IFCEXTRUDEDAREASOLID(${profile(s.e.geom.loop)},${axes([0, 0, isFloor ? 1 : -1])},${dir([0, 0, isFloor ? -1 : 1])},${N(m(T_ + 2))})`), name(Mo.familyOf(p, s.e).name));
    if (!isFloor) coverings.push({ e, id, level: v.level });
  }
  // ---- roofs: the roof and one slab per plane
  for (const e of Mo.elementsOf(p, "roof")) {
    const g = ev.geom(e.id), v = ev.values(e.id); if (!g.roof) continue;
    const home = storeyOf(v.baseLevel), pl = place(home.place);
    const id = occurrence(e, "IFCROOF", home, pl, "$", "." + ROOF_FORM[g.roof.form] + ".");
    const parts = [], down = [0, 0, home.z];
    g.roof.body.cells.forEach((c, i) => {
      const key = e.id + ":plane" + i, spl = place(pl), mesh = cellMesh(c.ring, c.plane, 0, c.depth, []);
      const sid = E(`IFCSLAB(${gid(key)},$,${T(name(Mo.familyOf(p, e).name) + " " + (i + 1))},$,$,${spl},${meshShape([toLocal(mesh, down, [1, 0])])},$,.ROOF.)`);
      parts.push(sid);
      defines(key + ":std", [sid], pset(key + ":std", "Pset_SlabCommon", [single("PitchAngle", ANG(c.slope))]));
      for (const s of shafts) { if (!c.holes.some(h => h === s.e.geom.loop)) continue; const z0 = Math.min(...c.ring.map(q => c.plane[0] * q[0] + c.plane[1] * q[1] + c.plane[2])) - c.depth - 1, z1 = Math.max(...c.ring.map(q => c.plane[0] * q[0] + c.plane[1] * q[1] + c.plane[2])) + 1; opening(s.e.id + ":" + key, sid, place(spl), E(`IFCEXTRUDEDAREASOLID(${profile(s.e.geom.loop)},${axes([0, 0, z0 - home.z])},${dir([0, 0, 1])},${N(m(z1 - z0))})`), name(Mo.familyOf(p, s.e).name)); }
    });
    agg(e.id, id, parts);
  }
  // ---- columns, components, stairs, ramps, railings
  for (const e of Mo.elementsOf(p, "column")) {
    const g = ev.geom(e.id), v = ev.values(e.id); if (!g.solids.length) continue;
    const home = storeyOf(v.baseLevel), pl = place(home.place, [0, 0, g.z0 - home.z]);
    occurrence(e, "IFCCOLUMN", home, pl, shape([extrusion(g.plan.outline, [], 0, g.z1 - g.z0)], "SweptSolid"), ".COLUMN.");
  }
  for (const e of Mo.elementsOf(p, "component")) {
    const g = ev.geom(e.id), v = ev.values(e.id), home = storeyOf(v.level), pl = place(home.place);
    occurrence(e, "IFCFURNITURE", home, pl, meshShape(g.solids.map(s => toLocal(s.mesh, [0, 0, home.z], [1, 0]))), "." + (FURNITURE[Mo.familyOf(p, e).template] || "NOTDEFINED") + ".");
  }
  for (const e of [...Mo.elementsOf(p, "stair"), ...Mo.elementsOf(p, "ramp")]) {
    const g = ev.geom(e.id), v = ev.values(e.id); if (!g.run) continue;
    const home = storeyOf(v.baseLevel), pl = place(home.place), stair = e.category === "stair";
    const id = occurrence(e, stair ? "IFCSTAIR" : "IFCRAMP", home, pl, meshShape(g.solids.map(s => toLocal(s.mesh, [0, 0, home.z], [1, 0]))), stair ? ".STRAIGHT_RUN_STAIR." : ".STRAIGHT_RUN_RAMP.");
    if (stair) occPset(e, id, "Pset_StairCommon", [single("NumberOfRiser", CNT(g.run.risers)), single("NumberOfTreads", CNT(g.run.treads)), single("RiserHeight", PLEN(g.run.riser)), single("TreadLength", PLEN(v.actualTreadDepth))]);
    else occPset(e, id, "Pset_RampCommon", []); // (RequiredSlope is a requirement, not the ramp's actual slope: not written)
  }
  for (const e of Mo.elementsOf(p, "railing")) {
    const g = ev.geom(e.id), v = ev.values(e.id); if (!g.solids.length) continue;
    const home = storeyOf(v.level), pl = place(home.place);
    occurrence(e, "IFCRAILING", home, pl, meshShape(g.solids.map(s => toLocal(s.mesh, [0, 0, home.z], [1, 0]))), ".GUARDRAIL.");
  }
  // ---- rooms
  const spaceOf = new Map();
  for (const e of Mo.elementsOf(p, "room")) {
    const r = ev.room(e.id), v = ev.values(e.id), home = storeyOf(v.level), pl = place(home.place, [0, 0, r.z0 - home.z]);
    const rep = r.loop && r.z1 > r.z0 ? shape([extrusion(r.loop, r.holes, 0, r.z1 - r.z0)], "SweptSolid") : "$";
    const id = E(`IFCSPACE(${gid(e.id)},$,${T(v.number)},$,$,${pl},${rep},${T(v.name)},.ELEMENT.,.INTERNAL.,$)`);
    home.spaces.push(id); spaceOf.set(e.id, { id, r, level: v.level });
    defines(e.id + ":std", [id], pset(e.id + ":std", "Pset_SpaceCommon", [single("Reference", ID(v.number)), single("IsExternal", B(false))] /* (NetPlannedArea is a programme area; the measured one is Qto_SpaceBaseQuantities.NetFloorArea) */));
    defines(e.id + ":ours", [id], pset(e.id + ":ours", "compu_Parameters", ours(Mo.familyOf(p, e), v, "instance")));
    if (r.enclosed && !r.redundant) {   // (a redundant room's area is the other room's: not written twice)
      const q = (k, n, x) => E(`IFCQUANTITY${k}('${n}',$,$,${N(x)},$)`);
      E(`IFCRELDEFINESBYPROPERTIES(${gid(e.id + ":qto:rel")},$,$,$,(${id}),${E(`IFCELEMENTQUANTITY(${gid(e.id + ":qto")},$,'Qto_SpaceBaseQuantities',$,$,${L([q("LENGTH", "Height", m(r.z1 - r.z0)), q("AREA", "NetFloorArea", r.area / 1e4), q("VOLUME", "NetVolume", r.volume / 1e6), q("LENGTH", "NetPerimeter", m(r.perimeter))])})`)})`);
    }
  }
  for (const c of coverings) {
    const mid = [0, 1].map(k => c.e.geom.loop.reduce((s, q) => s + q[k], 0) / c.e.geom.loop.length);
    const hits = [...spaceOf.values()].filter(s => s.level === c.level && s.r.loop && G.inside(mid, s.r.loop));
    if (hits.length === 1) E(`IFCRELCOVERSSPACES(${gid(c.e.id + ":covers")},$,$,$,${hits[0].id},(${c.id}))`);
  }
  // ---- grids: one IfcGrid when there are lines both ways (both lists are required)
  const grids = Mo.elementsOf(p, "grid"), U = [], Vx = [];
  for (const e of grids) { const d = G.sub(e.geom.b, e.geom.a); (Math.abs(d[0]) >= Math.abs(d[1]) ? U : Vx).push(E(`IFCGRIDAXIS(${T(e.values.name)},${poly([e.geom.a, e.geom.b], false)},.T.)`)); }
  if (U.length && Vx.length) {
    const low = storeys.length ? floors.get(storeys[0].id) : HOUSE;
    low.holds.push(E(`IFCGRID(${gid("grid")},$,${T(t("ifc.grid", {}, lang))},$,$,${place(low.place)},$,${L(U)},${L(Vx)},$,$)`));
  }

  // ---- relationships
  for (const [key, f] of [...floors, ["building", HOUSE]]) {
    if (f.spaces.length) agg(key + ":spaces", f.id, f.spaces);
    if (f.holds.length) E(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${gid(key + ":holds")},$,$,$,${L(f.holds)},${f.id})`);
  }
  for (const [tid, x] of types) E(`IFCRELDEFINESBYTYPE(${gid("typed:" + tid)},$,$,$,${L(x.of)},${x.id})`);
  if (types.size) E(`IFCRELDECLARES(${gid("types")},$,$,$,${project},${L([...types.values()].map(x => x.id))})`);
  for (const [key, a] of assoc) E(`IFCRELASSOCIATESMATERIAL(${gid("material:" + key)},$,$,$,${L(a.of)},${a.mat})`);

  const stamp = date.toISOString().slice(0, 19);
  return ["ISO-10303-21;", "HEADER;", "FILE_DESCRIPTION(('ViewDefinition [DesignTransferView_V1.0]'),'2;1');",
    `FILE_NAME(${stepText(pName + ".ifc")},'${stamp}',(''),(''),'bim.compu.tr','bim.compu.tr','');`, "FILE_SCHEMA(('IFC4'));", "ENDSEC;", "DATA;", ...lines, "ENDSEC;", "END-ISO-10303-21;", ""].join("\r\n");
}
