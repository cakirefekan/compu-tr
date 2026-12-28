// node 3d/tests/ifc.test.mjs: the IFC file, read back by a strict reader of its own: the text of a STEP file, every
// reference, how many attributes each entity has and which words it may say (IFC4 ADD2 TC1), unique GlobalIds, the
// tree of storeys, and the volume of a wall from its outline and openings against the tool's own wall
import { ifc, globalId, stepText, prism } from "../public/app/ifc.js";
import { outgoing } from "../public/app/exchange.js";
import * as M from "../public/core/mesh.js";
import * as R from "../public/app/recipes.js";
import * as SC from "../public/app/scene.js";
import { classify } from "../public/app/classify.js";
import { roomTable, roomClear } from "../public/app/areas.js";
import { house } from "./house.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const near = (a, b, e, m = "") => assert.ok(Math.abs(a - b) < e, m + " " + a + " != " + b);

// attributes of each entity in IFC4 (all levels of the class together)
const COUNT = { IFCPROJECT: 9, IFCSITE: 14, IFCBUILDING: 12, IFCBUILDINGSTOREY: 10, IFCSPACE: 11, IFCWALL: 9, IFCSLAB: 9, IFCCOLUMN: 9, IFCBEAM: 9, IFCFOOTING: 9, IFCSTAIR: 9, IFCRAILING: 9, IFCROOF: 9, IFCMEMBER: 9, IFCCOVERING: 9, IFCPIPESEGMENT: 9, IFCFURNITURE: 9, IFCGEOGRAPHICELEMENT: 9, IFCBUILDINGELEMENTPROXY: 9, IFCOPENINGELEMENT: 9,
  IFCWINDOW: 13, IFCDOOR: 13, IFCREINFORCINGBAR: 14, IFCWALLTYPE: 10, IFCSLABTYPE: 10, IFCCOLUMNTYPE: 10, IFCBEAMTYPE: 10, IFCFOOTINGTYPE: 10, IFCSTAIRTYPE: 10, IFCRAILINGTYPE: 10, IFCROOFTYPE: 10, IFCMEMBERTYPE: 10, IFCCOVERINGTYPE: 10, IFCPIPESEGMENTTYPE: 10, IFCGEOGRAPHICELEMENTTYPE: 10, IFCBUILDINGELEMENTPROXYTYPE: 10, IFCFURNITURETYPE: 11, IFCWINDOWTYPE: 13, IFCDOORTYPE: 13, IFCREINFORCINGBARTYPE: 16,
  IFCRELAGGREGATES: 6, IFCRELCONTAINEDINSPATIALSTRUCTURE: 6, IFCRELVOIDSELEMENT: 6, IFCRELFILLSELEMENT: 6, IFCRELDEFINESBYTYPE: 6, IFCRELDEFINESBYPROPERTIES: 6, IFCRELASSOCIATESMATERIAL: 6, IFCRELDECLARES: 6, IFCELEMENTQUANTITY: 6, IFCQUANTITYLENGTH: 5, IFCQUANTITYAREA: 5, IFCQUANTITYVOLUME: 5,
  IFCCARTESIANPOINT: 1, IFCDIRECTION: 1, IFCAXIS2PLACEMENT3D: 3, IFCAXIS2PLACEMENT2D: 2, IFCLOCALPLACEMENT: 2, IFCGEOMETRICREPRESENTATIONCONTEXT: 6, IFCGEOMETRICREPRESENTATIONSUBCONTEXT: 10, IFCSIUNIT: 4, IFCUNITASSIGNMENT: 1, IFCPOSTALADDRESS: 10, IFCCOLOURRGB: 4, IFCSURFACESTYLERENDERING: 9, IFCSURFACESTYLE: 3, IFCSTYLEDITEM: 3,
  IFCPOLYLINE: 1, IFCRECTANGLEPROFILEDEF: 5, IFCARBITRARYCLOSEDPROFILEDEF: 3, IFCARBITRARYPROFILEDEFWITHVOIDS: 4, IFCEXTRUDEDAREASOLID: 4, IFCCARTESIANPOINTLIST3D: 1, IFCTRIANGULATEDFACESET: 5, IFCSHAPEREPRESENTATION: 4, IFCPRODUCTDEFINITIONSHAPE: 3, IFCREPRESENTATIONMAP: 2, IFCMAPPEDITEM: 2, IFCCARTESIANTRANSFORMATIONOPERATOR3D: 5, IFCMATERIAL: 3, IFCMATERIALLAYER: 7, IFCMATERIALLAYERSET: 3 };
// the last word a thing may say of itself (PredefinedType), as far as it is used here
const WORD = { IFCWALL: "SOLIDWALL NOTDEFINED", IFCSLAB: "FLOOR ROOF BASESLAB", IFCCOLUMN: "COLUMN", IFCBEAM: "BEAM LINTEL", IFCFOOTING: "FOOTING_BEAM PAD_FOOTING", IFCRAILING: "HANDRAIL GUARDRAIL NOTDEFINED", IFCMEMBER: "RAFTER PURLIN POST PLATE MEMBER", IFCROOF: "HIP_ROOF GABLE_ROOF FLAT_ROOF SHED_ROOF NOTDEFINED",
  IFCCOVERING: "CEILING FLOORING CLADDING ROOFING SKIRTINGBOARD INSULATION MEMBRANE USERDEFINED", IFCFURNITURE: "CHAIR TABLE DESK BED SHELF SOFA USERDEFINED", IFCSTAIR: "STRAIGHT_RUN_STAIR QUARTER_TURN_STAIR HALF_TURN_STAIR SPIRAL_STAIR NOTDEFINED", IFCGEOGRAPHICELEMENT: "TERRAIN USERDEFINED", IFCBUILDINGELEMENTPROXY: "USERDEFINED", IFCPIPESEGMENT: "GUTTER RIGIDSEGMENT", IFCOPENINGELEMENT: "OPENING" };
// a list of STEP values: numbers, "strings", refs {ref}, enums ".X.", $ and * as null, lists
function values(s) {
  let i = 0;
  const list = () => {
    const out = [];
    for (;;) {
      const c = s[i];
      if (c === ")") { i++; return out; } if (c === ",") { i++; continue; }
      if (c === "(") { i++; out.push(list()); continue; }
      if (c === "'") { let t = ""; for (i++; ; i++) { assert.ok(i < s.length, "a text that ends"); if (s[i] === "'") { if (s[i + 1] === "'") { t += "'"; i++; } else break; } else t += s[i]; } i++; out.push(t); continue; }
      const m = /^(#\d+|\.[A-Z0-9_]+\.|\$|\*|-?\d+\.\d*(E-?\d+)?|\d+)/.exec(s.slice(i, i + 60)); assert.ok(m, "a value: " + s.slice(i, i + 40)); i += m[0].length;
      out.push(m[0][0] === "#" ? { ref: +m[0].slice(1) } : m[0] === "$" || m[0] === "*" ? null : m[0][0] === "." ? m[0] : Number(m[0]));
    }
  };
  assert.equal(s[i++], "("); const out = list(); assert.equal(i, s.length, "nothing after it"); return out;
}
function strict(text) {
  assert.match(text, /^[\x0a\x0d\x20-\x7e]*$/, "ASCII only");
  const l = text.split("\r\n"); assert.equal(l[0], "ISO-10303-21;"); assert.deepEqual(l.slice(-3), ["ENDSEC;", "END-ISO-10303-21;", ""]); assert.ok(l.includes("FILE_SCHEMA(('IFC4'));"));
  const E = new Map();
  for (const x of l.slice(l.indexOf("DATA;") + 1, -3)) { const m = /^#(\d+)=(\w+)(\(.*\));$/.exec(x); assert.ok(m, x.slice(0, 80)); assert.ok(!E.has(+m[1])); E.set(+m[1], { id: +m[1], t: m[2], a: values(m[3]) }); }
  const guids = [], refs = (a, f) => a.forEach(v => (Array.isArray(v) ? refs(v, f) : v && v.ref && f(v.ref)));
  for (const e of E.values()) {
    assert.ok(COUNT[e.t], "an entity of IFC4: " + e.t); assert.equal(e.a.length, COUNT[e.t], e.t + ": its attributes");
    refs(e.a, r => { assert.ok(E.has(r), e.t + " points to #" + r); assert.ok(r < e.id, "only backwards"); });
    if (/^IFC(REL|PROJECT|SITE|BUILDING$|ELEMENTQ)|TYPE$/.test(e.t) || COUNT[e.t] >= 9 && typeof e.a[0] === "string" && !/SUBCONTEXT|RENDER|POSTAL/.test(e.t)) guids.push(e.a[0]);
    if (WORD[e.t]) assert.ok(WORD[e.t].split(" ").includes(e.a[8]?.slice(1, -1)), e.t + " " + e.a[8]);
    if (/USERDEFINED/.test(e.a[8] || "") && WORD[e.t]) assert.ok(e.a[4], "a user's own type has a name");
  }
  for (const g of guids) assert.match(g, /^[0-3][0-9A-Za-z_$]{21}$/); assert.equal(new Set(guids).size, guids.length, "every GlobalId once");
  const all = (t) => [...E.values()].filter(e => e.t === t), get = (r) => E.get(r.ref);
  // each product stands in one place: contained in a storey, or a part of something
  const up = new Map(); for (const r of all("IFCRELCONTAINEDINSPATIALSTRUCTURE")) for (const x of r.a[4]) { assert.ok(!up.has(x.ref), "contained once"); up.set(x.ref, r.a[5].ref); } for (const r of all("IFCRELAGGREGATES")) for (const x of r.a[5]) { assert.ok(!up.has(x.ref), "one whole"); up.set(x.ref, r.a[4].ref); }
  for (const e of E.values()) if (e.a.length >= 9 && e.a[5]?.ref && get(e.a[5])?.t === "IFCLOCALPLACEMENT" && e.t !== "IFCOPENINGELEMENT") assert.ok(up.has(e.id), e.t + " has its place in the tree");
  return { E, all, get, up };
}
const says = (s) => s.replace(/\\X2\\([0-9A-F]+)\\X0\\/g, (m, h) => h.match(/.{4}/g).map(x => String.fromCharCode(parseInt(x, 16))).join("")).replace(/\\\\/g, "\\");

// ---- small things
assert.equal(globalId("x"), globalId("x")); assert.equal(new Set(Array.from({ length: 20000 }, (_, i) => globalId("o" + i))).size, 20000);
assert.equal(stepText("Işık'ın \\ Evi"), "'I\\X2\\015F0131\\X0\\k''\\X2\\0131\\X0\\n \\\\ Evi'"); assert.equal(stepText("a\nb"), "'a b'");
{
  const P = prism(M.box(200, 100, 300)); assert.deepEqual([P.outer.length, P.h, P.area], [4, 300, 20000]);
  assert.equal(prism(M.sphere(50)), null); const roof = R.make({ type: "roof", params: { outline: [[0, 0], [500, 0], [500, 400], [0, 400]], pitch: 30, form: "gable", overhang: 0, thickness: 10 } }); assert.equal(prism(roof), null);
  const ring = prism(R.make({ type: "wall", params: { path: [[0, 0], [500, 0], [500, 400], [0, 400]], closed: true, thickness: 20, height: 250 } })); assert.equal(ring.holes.length, 1); near(ring.area, 1800 * 20, 1);
}
// ---- the house
const scene = await house(), text = await ifc(scene, { date: new Date(0) }), S = strict(text);
assert.equal(S.all("IFCBUILDINGSTOREY").length, 1); assert.equal(S.all("IFCWALL").length, 1); assert.equal(S.all("IFCOPENINGELEMENT").length, 2); assert.equal(S.all("IFCRELFILLSELEMENT").length, 2);
const sizeOf = (e) => e.a.slice(8, 10); assert.deepEqual(sizeOf(S.all("IFCDOOR")[0]), [2.1, 0.9]); assert.deepEqual(sizeOf(S.all("IFCWINDOW")[0]), [1.2, 1.2]);
assert.equal(S.all("IFCDOOR")[0].a[11], ".SINGLE_SWING_LEFT.");
assert.equal(says(S.all("IFCWALL")[0].a[2]), "Dış duvar"); assert.equal(says(S.all("IFCSPACE")[0].a[7]), "Çalışma Odası");
// a window is one element: frame, glass, two sills, the glass see-through
{ const w = S.all("IFCWINDOW")[0], rep = S.get(S.get(w.a[6]).a[2][0]); assert.equal(rep.a[3].length, 4); assert.ok(S.all("IFCSURFACESTYLERENDERING").some(r => r.a[1] > 0.5), "glass"); }
// the world's matrix of a placement, a solid's volume
const mat = (e) => { const p = S.get(e.a[0]).a[0], z = e.a[1] ? S.get(e.a[1]).a[0] : [0, 0, 1], x = e.a[2] ? S.get(e.a[2]).a[0] : [1, 0, 0]; return { p, x, y: M.cross(z, x), z }; };
const to = (m, q) => [0, 1, 2].map(k => m.p[k] + m.x[k] * q[0] + m.y[k] * q[1] + m.z[k] * q[2]);
const world = (S, pl, q) => { for (let e = pl; e; e = e.a[0] && S.get(e.a[0])) q = to(matIn(S, S.get(e.a[1])), q); return q; };
const matIn = (S, e) => { const p = S.get(e.a[0]).a[0], z = e.a[1] ? S.get(e.a[1]).a[0] : [0, 0, 1], x = e.a[2] ? S.get(e.a[2]).a[0] : [1, 0, 0]; return { p, x, y: M.cross(z, x), z }; };
const ringOf = (S, pr) => pr.t === "IFCRECTANGLEPROFILEDEF" ? (() => { const c = S.get(S.get(pr.a[2]).a[0]).a[0], [w, h] = [pr.a[3] / 2, pr.a[4] / 2]; return [[[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h]]]; })() : [pr.a[2], ...(pr.a[3] || [])].map(r => S.get(r).a[0].slice(0, -1).map(p => S.get(p).a[0]));
const areaOf = (l) => Math.abs(l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
const solidOf = (S, e) => { const it = S.get(S.get(S.get(e.a[6]).a[2][0]).a[3][0]); return it.t === "IFCEXTRUDEDAREASOLID" ? it : null; };
function wallVolume(S, w, thick) {
  const s = solidOf(S, w); if (!s) return null;
  const [o, ...h] = ringOf(S, S.get(s.a[0])).map(areaOf); let v = (o - h.reduce((a, b) => a + b, 0)) * s.a[3];
  for (const r of S.all("IFCRELVOIDSELEMENT")) if (r.a[4].ref === w.id) { const os = solidOf(S, S.get(r.a[5])); v -= areaOf(ringOf(S, S.get(os.a[0]))[0]) * Math.min(thick, os.a[3]); }
  return v;
}
{ const w = scene.objects.find(o => o.kind === "wall"), v = wallVolume(S, S.all("IFCWALL")[0], 0.25); assert.ok(v, "an outline pulled up, not triangles"); near(v, M.volume(w.mesh) / 1e6, 0.005 * v); near(v, (2 * (10 + 7.5) * 0.25) * 2.8 - 0.25 * (1.44 + 1.89), 1e-3, "by hand"); }
// the door's opening goes through the wall it stands in, in the world
{ const op = S.all("IFCOPENINGELEMENT").find(o => S.all("IFCRELFILLSELEMENT").some(r => r.a[4].ref === o.id && S.get(r.a[5]).t === "IFCDOOR")), s = solidOf(S, op), at = matIn(S, S.get(s.a[1]));
  const pts = ringOf(S, S.get(s.a[0]))[0].flatMap(p => [0, s.a[3]].map(z => world(S, S.get(op.a[5]), to(at, [p[0], p[1], z])))), b = M.bounds(pts); near(b.lo[0], 9.74, 1e-6); near(b.hi[0], 10.01, 1e-6); near(b.lo[1], 3.55, 1e-6); near(b.hi[1], 4.45, 1e-6); near(b.lo[2], 0, 1e-6); near(b.hi[2], 2.1, 1e-6); }
// layers of the wall, the room's measures
{ const set = S.all("IFCMATERIALLAYERSET")[0]; assert.deepEqual(set.a[0].map(r => says(S.get(r).a[3])), ["Boya", "İnce sıva", "Isı yalıtımı (mantolama, EPS)", "Yatay delikli tuğla", "Kaba sıva", "Boya"]); const q = S.all("IFCQUANTITYAREA").find(x => x.a[0] === "NetFloorArea"); near(q.a[3], 71.25, 1e-6); near(S.all("IFCQUANTITYLENGTH")[0].a[3], 2.8, 1e-9); }
// a door that opens outwards names its hand as seen the way it opens
{ const s2 = await house(), d = s2.objects.find(o => o.kind === "door"); d.recipe.params.swing = "out"; const D = strict(await ifc(s2)); assert.equal(D.all("IFCDOOR")[0].a[11], ".SINGLE_SWING_RIGHT."); const op = D.all("IFCOPENINGELEMENT").length; assert.equal(op, 2); }
// the same ids again, also after something else was added; another project has others
const idsOf = (t) => new Set(t.match(/'[0-3][0-9A-Za-z_$]{21}'/g));
{ assert.equal(await ifc(scene, { date: new Date(0) }), text, "the same file twice"); const more = { ...scene, objects: [...scene.objects, { ...scene.objects[2], id: "new1", name: "Kolon S2", pos: [600, 400, 0] }] }, b = idsOf(await ifc(more)); const lost = [...idsOf(text)].filter(g => !b.has(g)); assert.ok(lost.length <= 0, "the ids of what did not change stay: " + lost);
  const other = idsOf(await ifc({ ...scene, doc: { project: { guid: "p-2", name: "O'Neil \"Köşk\" (A;B)", ada: "12", parsel: "3", il: "Muğla" } } })); assert.ok([...idsOf(text)].every(g => !other.has(g))); }
strict(await ifc({ ...scene, doc: { project: { guid: "p-2", name: "O'Neil \"Köşk\" (A;B)", ada: "12", parsel: "3", il: "Muğla" } } }));
// ---- the odd scenes: empty, no storeys, a window without a wall, a free wall
strict(await ifc({ unit: "m", objects: [] }));
{ const win = scene.objects.filter(o => o.kind === "window" || scene.objects.some(p => p.id === o.parent && p.kind === "window")).map(o => ({ ...o, host: undefined, parent: o.parent.startsWith("window") ? o.parent : "" })), free = { ...scene.objects[1], recipe: undefined, cut: undefined, parent: "", host: undefined };
  const S2 = strict(await ifc({ unit: "m", north: 30, objects: [...win, free] })); assert.equal(S2.all("IFCWINDOW").length, 1); assert.equal(S2.all("IFCOPENINGELEMENT").length, 0); assert.equal(S2.up.get(S2.all("IFCWINDOW")[0].id), S2.all("IFCBUILDING")[0].id, "the building holds it"); assert.equal(solidOf(S2, S2.all("IFCWALL")[0]), null);
  const n = S2.get(S2.all("IFCGEOMETRICREPRESENTATIONCONTEXT")[0].a[5]).a[0]; near(n[0], 0.5, 1e-6); near(n[1], Math.sqrt(3) / 2, 1e-6); }
// ---- the example
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url))), {}), out = outgoing(ex), t0 = performance.now(), big = await ifc(ex, { ids: out.ids }), took = performance.now() - t0, X = strict(big), cls = classify(ex);
assert.equal(X.all("IFCBUILDINGSTOREY").length, 2); assert.deepEqual(X.all("IFCBUILDINGSTOREY").map(e => e.a[9]), [0, 3]);
assert.equal(X.all("IFCDOOR").length, 7); assert.equal(X.all("IFCWINDOW").length, 14); assert.equal(X.all("IFCRELFILLSELEMENT").length, 21, "every door and window fills an opening"); assert.equal(X.all("IFCSPACE").length, 8);
near(X.all("IFCQUANTITYAREA").filter(q => q.a[0] === "NetFloorArea").reduce((s, q) => s + q.a[3], 0), 131.59, 0.01, "the room list's total");
// a room's height and volume are the room list's (clear, floor finish to ceiling), and its body has them
{ const T = roomTable(ex); near(X.all("IFCQUANTITYVOLUME").filter(q => q.a[0] === "NetVolume").reduce((s, q) => s + q.a[3], 0), T.total.volume / 1e6, 1e-3); for (const q of X.all("IFCQUANTITYLENGTH").filter(q => q.a[0] === "Height")) near(q.a[3], 2.76, 1e-6); near(T.rows.find(r => r.name === "Salon").volume / 1e6, 117.335, 0.01); }
assert.equal(X.all("IFCREINFORCINGBAR").length, 0); assert.ok(!/iskelesi|dikmeleri|Ge\\X2\\00E7/.test(big), "no scaffold, props or guards");
assert.equal(X.all("IFCWALL").length, ex.objects.filter(o => o.kind === "wall" && cls.get(o.id).cat === "walls").length); assert.equal(X.all("IFCROOF").length, 1); assert.ok(X.all("IFCMEMBER").length >= 7);
assert.deepEqual([...new Set(X.all("IFCSLAB").map(e => e.a[8]))].sort(), [".BASESLAB.", ".FLOOR.", ".ROOF."]);
// each wall's volume, extrusion less openings; at most a few that are not straight go as triangles
{ let solid = 0, n = 0; const walls = ex.objects.filter(o => o.kind === "wall" && cls.get(o.id).cat === "walls"), seed = ex.doc?.project?.guid || "stg";
  for (const o of walls) { n++; const e = X.all("IFCWALL").find(x => x.a[0] === globalId(seed + "/" + o.id)); assert.ok(e, o.name); const v = wallVolume(X, e, o.recipe?.params.thickness / 100); if (v == null) continue; solid++; near(v, M.volume(o.mesh) / 1e6, 0.005 * v, o.name); } assert.ok(solid / n > 0.9, solid + " of " + n + " walls are outlines"); }
// every element stands where the tool has it: its box in the world, through placements, maps and solids
{
  const seed = "stg", pts = (it, S) => it.t === "IFCMAPPEDITEM" ? S.get(S.get(it.a[0]).a[1]).a[3].flatMap(r => pts(S.get(r), S)) : it.t === "IFCTRIANGULATEDFACESET" ? S.get(it.a[0]).a[0] : ringOf(S, S.get(it.a[0]))[0].flatMap(p => [0, it.a[3]].map(z => to(matIn(S, S.get(it.a[1])), [p[0], p[1], z])));
  let n = 0; for (const o of ex.objects) { if (cls.get(o.id).part || !out.ids.has(o.id) || o.kind === "storey" || o.kind === "roof") continue;
    const e = [...X.E.values()].find(x => x.a[0] === globalId(seed + "/" + o.id)); assert.ok(e, o.name + " is in the file");
    const own = ex.objects.filter(x => (x === o || (cls.get(x.id).part && cls.get(x.id).owner === o.id)) && x.mesh.f.length).flatMap(SC.worldPoints), a = M.bounds(own), b = M.bounds(X.get(X.get(e.a[6]).a[2][0]).a[3].flatMap(r => pts(X.get(r), X)).map(q => world(X, X.get(e.a[5]), q)));
    if (o.kind === "room") { const c = roomClear(ex, o); a.lo[2] = c.lo; a.hi[2] = c.hi; }
    const guest = o.kind === "wall"; for (const k of [0, 1, 2]) { near(b.lo[k], a.lo[k] / 100, guest ? 0.6 : 2e-4, o.name); near(b.hi[k], a.hi[k] / 100, guest ? 0.6 : 2e-4, o.name); } n++; }
  assert.ok(n > 250, n + " things");
}
// twins share a shape; the options
assert.ok(X.all("IFCMAPPEDITEM").length > 30 && X.all("IFCREPRESENTATIONMAP").length < X.all("IFCMAPPEDITEM").length / 2);
{ const all = outgoing(ex, { rebar: true, furniture: false, site: false }), Y = strict(await ifc(ex, { ids: all.ids, lang: "en" })); assert.ok(Y.all("IFCREINFORCINGBAR").length > 0); assert.equal(Y.all("IFCFURNITURE").length, 0); assert.equal(Y.all("IFCGEOGRAPHICELEMENT").length, 0); }
// stopped half way: an error, no text
await assert.rejects(ifc(ex, { tick: (k) => { if (k > 0.5) throw new Error("stop"); } }), /stop/);
assert.ok(took < 4000, "in time: " + took); console.log("ifc ok", Math.round(took) + " ms", Math.round(big.length / 1024) + " kB");
if (process.env.OUT) (await import("node:fs")).writeFileSync(process.env.OUT, big);
