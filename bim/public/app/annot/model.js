// Annotation elements (p2a-spec.md §2.3, §5): text notes, model text, tags, dimensions with their locks and
// equalities, witness lines, detail lines, filled and masking regions, detail components, insulation. Pure, like
// model.js: every operation returns a new project (or [project, id]); a refusal throws ModelError and changes nothing.
// Annotations are elements of their own categories that belong to a view (geom.view: the view, or a dependent's
// primary); their points are in that view's coordinates (in plans: model x, y). Model text is a model element on a
// level. Paper sizes (text, ticks) are mm, at the view's scale 1:s they are mm·s/10 cm.
//   text:   addText, setTextBox, addLeader, removeLeader, addModelText
//   tags:   tagFamily, addTag, tagAll, tagRoom, tagLines, tagText, setTagValue, labelPoint
//   dims:   addDimension, dimValues, setDimensionValue, setLock, setEq, addWitness, removeWitness, moveWitness, dimText
//   detail: addDetailLine, addRegion, addDetail, addInsulation
import * as M from "../model.js";
import * as G from "../geom/util.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import { frameOf } from "../views/frame.js";
import { drawing } from "../views/render.js";
import { registerLinear } from "../modify.js";
import { TAG_LIBS, byLibId } from "../library.js";
import { parseValue, formatValue } from "../params.js";
import { labelSpot } from "../../core/plan2d.js";
import { readable } from "./text.js";
import { show } from "../../core/units.js";
import { t, say } from "../i18n.js";
import { resolver, measure, axisFor, same } from "./dims.js";
import { addConstraint, moveAlong, MOVABLE } from "./constraints.js";
import "./constraints.js";
import "./draw.js";   // (the drawers register into views/render.js; draw.js reads this module only when drawing)

const fail = (code, args) => { throw new M.ModelError(code, args); };
const isPt = (a) => Array.isArray(a) && a.length >= 2 && Number.isFinite(a[0]) && Number.isFinite(a[1]);
const pt = (a) => [a[0], a[1]];
const clone = (x) => JSON.parse(JSON.stringify(x));
const putEl = (p, el) => ({ ...p, elements: p.elements.map(e => (e.id === el.id ? el : e)) });
const elOf = (p, id, cat) => { const e = M.element(p, id); if (!e || (cat && !(Array.isArray(cat) ? cat : [cat]).includes(e.category))) fail("NO_ELEMENT", { id }); return e; };

// the view an annotation goes to (a dependent's annotations are stored in its primary, p2a-spec.md §3.8)
export function hostView(p, viewId) {
  const v = VM.view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  if (!VM.canAnnotate(v)) fail("CANNOT_ANNOTATE", { id: viewId });
  return VM.annotHost(p, viewId);
}
// the type to place: the one given (of the category), else the first type of the library family (installed when a
// project made before it lacks it)
function typeFor(p, typeId, category, libId) {
  if (typeId) { const ty = M.type(p, typeId), f = ty && M.familyOf(p, ty); if (!ty || f.category !== category) fail("TYPE_CATEGORY", { want: category, got: f ? f.category : "?" }); return [p, typeId]; }
  let fid; [p, fid] = M.ensureFamily(p, libId);
  return [p, M.family(p, fid).types[0].id];
}
const place = (p, typeId, category, values, geom) => M.addElement(p, { type: typeId, category, values, geom });

// ---------- text (3.1) ----------
const LEADER_KINDS = ["one", "two"], SIDES = ["left", "right"], ATTACH = ["top", "middle", "bottom"];
export function addText(p, { view, type, at, text = "", width = 0, values = {} } = {}) {
  const host = hostView(p, view); if (!isPt(at)) fail("NO_POINT");
  if (!(width >= 0)) fail("RANGE", { param: "width", range: "≥ 0" });
  let ty; [p, ty] = typeFor(p, type, "text", "sys.text");
  return place(p, ty, "text", { text: String(text), ...values }, { view: host, at: pt(at), width, leaders: [] });
}
// the text's box moved, made wider or narrower (a width on a note that did not wrap makes it wrap, behaviour-map
// §18), or turned
export function setTextBox(p, id, { at, width, rotation } = {}) {
  const el = elOf(p, id, "text"); let g = el.geom, values = el.values;
  M.refusePinned(p, [id]);
  if (at !== undefined) { if (!isPt(at)) fail("NO_POINT"); g = { ...g, at: pt(at) }; }
  if (width !== undefined) { if (!(Number.isFinite(width) && width >= 0)) fail("RANGE", { param: "width", range: "≥ 0" }); g = { ...g, width }; }
  if (rotation !== undefined) { if (!Number.isFinite(rotation)) fail("KIND", { param: "rotation", kind: "angle" }); values = { ...values, rotation: ((rotation % 360) + 360) % 360 }; }
  return putEl(p, { ...el, geom: g, values });
}
export function addLeader(p, id, { kind = "one", side = "left", attach = "middle", pts } = {}) {
  const el = elOf(p, id, "text");
  if (!LEADER_KINDS.includes(kind) || !SIDES.includes(side) || !ATTACH.includes(attach)) fail("KIND", { param: "leader" });
  const need = kind === "one" ? 1 : 2;
  if (!Array.isArray(pts) || pts.length !== need || !pts.every(isPt)) fail("LEADER_POINTS", { n: need });
  return putEl(p, { ...el, geom: { ...el.geom, leaders: [...(el.geom.leaders || []), { kind, side, attach, pts: pts.map(pt) }] } });
}
export function removeLeader(p, id, i) {
  const el = elOf(p, id, "text"), L = el.geom.leaders || [];
  if (!L[i]) fail("NO_LEADER", { i });
  return putEl(p, { ...el, geom: { ...el.geom, leaders: L.filter((_, j) => j !== i) } });
}
export function addModelText(p, { type, level, at, text = "", values = {} } = {}) {
  if (!isPt(at)) fail("NO_POINT");
  if (!M.element(p, level) || M.element(p, level).category !== "level") fail("NO_LEVEL", { id: level });
  let ty; [p, ty] = typeFor(p, type, "modeltext", "sys.modeltext");
  return place(p, ty, "modeltext", { text: String(text), level, ...values }, { at: pt(at) });
}

// ---------- tags (3.2) ----------
export const TAGGABLE = Object.keys(TAG_LIBS);
// the loaded tag family of a category (behaviour-map §19: tags are loaded first), or null
export function tagFamily(p, category) { const lib = TAG_LIBS[category]; return lib ? p.families.find(f => f.libraryId === lib) || null : null; }
// where a tag of an element goes in a view (view coordinates): a room's label point inside its loop; a door or
// window: the opening's centre moved out of the wall; a wall: its location line's middle; a column or component: its
// centre. In sections and elevations, the element's middle seen in the view.
export function labelPoint(p, ev, viewId, host, { centre = false } = {}) {
  const el = elOf(p, host), eff = effective(p, viewId), g = ev.geom(host), plan = eff.drawAs === "plan" || eff.drawAs === "ceiling";
  let q = null, z = 0;
  if (el.category === "room") { const r = ev.room(host); q = r && r.loop ? labelSpot([r.loop, ...(r.holes || [])]).p : el.geom.point; z = (g.z0 || 0) + 120; }
  else if ((el.category === "door" || el.category === "window") && g.frame && g.cuts[0]) {
    // (in a plan, out of the wall on the side its outer face looks to, 5 mm on paper beyond it)
    const F = g.frame, k = g.cuts[0];
    q = F.at((k.t0 + k.t1) / 2, plan && !centre ? -eff.scale * 0.5 : F.W / 2); z = (k.z0 + k.z1) / 2;
  } else if (el.category === "wall") { q = g.frame && g.frame.arc ? g.frame.loc(g.frame.L / 2) : G.lerp(el.geom.a, el.geom.b, 0.5); z = ((g.zb || 0) + (g.zmax || 0)) / 2; }
  else if (el.geom.at) { q = el.geom.at; z = ((g.z0 || 0) + (g.z1 || g.z0 || 0)) / 2; }
  else if (el.geom.point) q = el.geom.point;
  if (!q) fail("NO_POINT");
  if (plan || eff.drawAs === "drafting") return pt(q);
  const v = frameOf(p, eff).toView([q[0], q[1], z]); return [v[0], v[1]];
}
const ORIENT = ["horizontal", "vertical"];
export function addTag(p, ev, { view, host, type, at, values = {}, elbow, end } = {}) {
  const hv = hostView(p, view), h = elOf(p, host);
  if (!TAGGABLE.includes(h.category)) fail("NO_TAG_FAMILY", { cat: h.category });
  let ty = type;
  if (ty) { const f = M.familyOf(p, M.type(p, ty) || { id: ty }); if (!f || f.category !== "tag" || f.libraryId !== TAG_LIBS[h.category]) fail("TYPE_CATEGORY", { want: "tag", got: f ? f.category : "?" }); }
  else { const f = tagFamily(p, h.category); if (!f) fail("NO_TAG_FAMILY", { cat: h.category }); ty = f.types[0].id; }
  if (values.orientation !== undefined && !ORIENT.includes(values.orientation)) fail("KIND", { param: "orientation" });
  const q = isPt(at) ? pt(at) : labelPoint(p, ev, view, host);
  const geom = { view: hv, host, at: q };
  if (isPt(elbow)) geom.elbow = pt(elbow);
  if (isPt(end)) geom.end = pt(end);
  return place(p, ty, "tag", { ...values }, geom);
}
// Tag all not tagged (behaviour-map §19): every element of the categories drawn in the view (or only those of `only`)
// that has no tag in it, at its label point; with a leader the tag sits `length` mm above (our rule)
export function tagAll(p, ev, { view, categories = [], only, leader = false, length = 12, orientation = "horizontal" } = {}) {
  const hv = hostView(p, view), d = drawing(p, ev, view, {});
  for (const c of categories) if (!tagFamily(p, c)) fail("NO_TAG_FAMILY", { cat: c });
  const shown = new Set(d.items.filter(it => it.el && it.layer !== "marker" && it.layer !== "underlay").map(it => it.el));
  const pick = only ? new Set(only) : null, ids = [];
  const tagged = new Set(p.elements.filter(e => e.category === "tag" && e.geom.view === hv).map(e => e.geom.host));
  const off = (length || 0) * effective(p, view).scale / 10;
  for (const e of p.elements) {
    if (!categories.includes(e.category) || tagged.has(e.id) || !shown.has(e.id) || (pick && !pick.has(e.id))) continue;
    const q = labelPoint(p, ev, view, e.id), at = leader ? [q[0], q[1] + off] : q;
    let id; [p, id] = addTag(p, ev, { view, host: e.id, at, values: { orientation, leader: !!leader } });
    ids.push(id);
  }
  return [p, ids];
}
// a room tag placed by clicking in the room (behaviour-map §19: several rooms there, only one is tagged)
export function tagRoom(p, ev, { view, point, type } = {}) {
  const eff = effective(p, view); if (!eff) fail("NO_VIEW", { id: view });
  if (!isPt(point)) fail("NO_POINT");
  const room = M.elementsOf(p, "room").find(r => (ev.values(r.id) || {}).level === eff.level && ev.room(r.id) && ev.room(r.id).loop && G.inside(point, ev.room(r.id).loop));
  if (!room) fail("NO_ROOM");
  return addTag(p, ev, { view, host: room.id, type, at: point });
}
// the label keys a tag shows, from its family ("type": the host's type name)
export const labelKeys = (p, tag) => { const f = M.familyOf(p, tag); return (f && f.label) || ["mark"]; };
// what a tag shows, line by line: a room tag its name and number (and its area when the type shows it); others their
// label keys
export function tagLines(p, ev, tagId, lang) {
  const tag = elOf(p, tagId, "tag"), host = M.element(p, tag.geom.host); if (!host) return [];
  const v = ev.values(host.id) || {}, tv = ev.values(tagId) || {}, keys = labelKeys(p, tag);
  const word = (k) => {
    if (k === "type") { const ty = M.typeOf(p, host); return ty ? say(ty.name, lang) : ""; }
    const x = v[k]; return x === undefined || x === null ? "" : say(String(x), lang);
  };
  if (host.category === "room") {
    // (name and number on one line, as P1's room label showed them; the area below)
    const out = [[say(v.name, lang) || "", String(v.number ?? "")].filter(s => s !== "").join(" ")].filter(Boolean);
    if (tv.showArea) { const r = ev.room(host.id); out.push(r && r.redundant ? t("ui.redundantRoom", {}, lang) : r && r.enclosed ? show(r.area / 1e4, "cm", lang, 2) + " m²" : t("ui.notEnclosed", {}, lang)); }
    return out.length ? out : ["?"];
  }
  const s = keys.map(word).join(" ").trim();
  return [s || "?"];
}
export const tagText = (p, ev, tagId, lang) => tagLines(p, ev, tagId, lang).join("\n");
// a value typed into a tag writes the host's parameter: an instance parameter on the element, a type parameter on its
// type (every element of the type changes, the interface says how many first); "type" renames the host's type
export function setTagValue(p, ev, tagId, key, text) {
  const tag = elOf(p, tagId, "tag"), host = elOf(p, tag.geom.host);
  if (key === "type") return M.renameType(p, host.type, text);
  const fam = M.familyOf(p, host), def = M.defOf(fam, key); if (!def) fail("UNKNOWN_PARAM", { param: key });
  const v = parseValue(def, text, { unit: p.units.length }); if (v === undefined) fail("KIND", { param: key, kind: def.kind });
  return def.scope === "type" ? M.setTypeParam(p, host.type, key, v) : M.setParam(p, host.id, key, v);
}
// how many elements a tag's value reaches (a type parameter: every element of the host's type)
export function tagReach(p, tagId, key) {
  const tag = elOf(p, tagId, "tag"), host = elOf(p, tag.geom.host), def = M.defOf(M.familyOf(p, host), key);
  return key === "type" || (def && def.scope === "type") ? M.instancesOf(p, host.type).length : 1;
}

// ---------- dimensions (3.3) ----------
export const DIM_KINDS = ["aligned", "linear", "angular", "radial", "diameter"];
const sortByPlace = (refs, s) => refs.map((r, i) => [r, s[i]]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
// a dimension's locks: per segment, whether a lock constraint holds its two references
function locksOf(p, dim) { const cs = (p.constraints || []).filter(c => c.dim === dim.id && c.kind === "lock"); return dim.geom.refs.slice(1).map((r, i) => cs.some(c => same(c.refs[0], dim.geom.refs[i]) && same(c.refs[1], r))); }
const withLocks = (p, dim) => ({ ...dim, geom: { ...dim.geom, locks: locksOf(p, dim), eq: (p.constraints || []).some(c => c.dim === dim.id && c.kind === "eq") } });
export function addDimension(p, ev, { view, kind = "aligned", refs = [], at, axis, type } = {}) {
  const hv = hostView(p, view);
  if (!DIM_KINDS.includes(kind)) fail("KIND", { param: "kind" });
  if (!isPt(at)) fail("NO_POINT");
  const need = kind === "radial" || kind === "diameter" ? 1 : 2;
  if (!Array.isArray(refs) || refs.length < need || (kind === "angular" && refs.length !== 2) || (need === 1 && refs.length !== 1)) fail("DIM_REFS", { n: need });
  const R = resolver(p, ev, view), geos = refs.map(R);
  if (geos.some(x => !x)) fail("NO_REF");
  if (need === 1 && !geos[0].arc) fail("DIM_ARC");
  if (kind === "angular" && !(geos[0].line && geos[1].line)) fail("DIM_LINES");
  if ((kind === "aligned" || kind === "linear") && geos.some(x => x.arc)) fail("DIM_NOT_ARC");   // (an arc: radial or diameter)
  let ty; [p, ty] = typeFor(p, type, "dimension", "sys.dimension");
  const geom = { view: hv, kind, refs: refs.map(r => clone(r)), at: pt(at), eq: false, locks: [] };
  if (kind === "linear") geom.axis = axis === "h" || axis === "v" ? axis : axisFor(geos, at);
  const probe = { geom: { ...geom, view } }, r = measure(p, ev, probe, R);
  if (!r.ok) fail(r.parallel === false ? "NOT_PARALLEL" : kind === "angular" ? "NOT_PARALLEL" : "NO_REF");
  if (kind === "aligned" || kind === "linear") {
    geom.refs = sortByPlace(geom.refs, r.s);
    const s = r.s.slice().sort((a, b) => a - b);
    if (s.some((x, i) => i && x - s[i - 1] < 1e-6)) fail("DIM_ZERO");
  }
  geom.locks = geom.refs.slice(1).map(() => false);
  return place(p, ty, "dimension", {}, geom);
}
export function dimValues(p, ev, dimId) {
  const d = elOf(p, dimId, "dimension"), r = measure(p, ev, d, resolver(p, ev, d.geom.view));
  return r.ok ? r.values.map(v => Math.abs(v)) : [];
}
// a dimension's value as text in its type's units (lengths) or degrees (angular)
export function dimText(p, ev, dimId, value, lang) {
  const d = elOf(p, dimId, "dimension"), tv = ev.typeValues(d.type) || {};
  if (d.geom.kind === "angular") return (Math.round(value * 10 ** (tv.digits ?? 0)) / 10 ** (tv.digits ?? 0)).toLocaleString(lang === "tr" ? "tr" : "en") + "°";
  const unit = !tv.unit || tv.unit === "project" ? p.units.length : tv.unit;
  const s = show(Math.abs(value), unit, lang, tv.unit === "project" || !tv.unit ? (tv.digits || undefined) : tv.digits);
  return (d.geom.kind === "radial" ? "R " : d.geom.kind === "diameter" ? "⌀ " : "") + s;
}
// a segment's value typed: the selected referenced element moves along the dimension (behaviour-map §20); refused
// when the segment is locked (LOCKED) or the element is not one of the segment's two references (NOT_REFERENCED);
// constraints then hold through model.js afterMove
export function setDimensionValue(p, ev, dimId, seg, value, movingEl) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (!(Number.isFinite(value) && value > 0)) fail("RANGE", { param: "value", range: "> 0" });
  if (g.kind !== "aligned" && g.kind !== "linear") fail("DIM_KIND");
  if (locksOf(p, d)[seg]) fail("LOCKED");
  const a = g.refs[seg], b = g.refs[seg + 1]; if (!a || !b) fail("NO_SEGMENT", { i: seg });
  if (movingEl !== a.el && movingEl !== b.el) fail("NOT_REFERENCED");
  const R = resolver(p, ev, g.view), r = measure(p, ev, d, R); if (!r.ok) fail("NO_REF");
  const cur = r.values[seg], sign = Math.sign(cur) || 1, want = sign * value, delta = movingEl === b.el ? want - cur : cur - want;
  if (Math.abs(delta) < 1e-9) return p;
  const el = elOf(p, movingEl); M.refusePinned(p, [movingEl]);
  if (!MOVABLE.has(el.category)) fail("NOT_MOVABLE");
  const prev = p, q = moveAlong(p, g.view, movingEl, r.m, delta);
  if (!q) fail("NOT_MOVABLE");
  return M.afterMove(q, prev);
}
// a segment locked at its present value, or unlocked
export function setLock(p, ev, dimId, seg, on) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (g.kind !== "aligned" && g.kind !== "linear") fail("DIM_KIND");
  if (!g.refs[seg + 1]) fail("NO_SEGMENT", { i: seg });
  const had = (p.constraints || []).find(c => c.dim === dimId && c.kind === "lock" && same(c.refs[0], g.refs[seg]) && same(c.refs[1], g.refs[seg + 1]));
  if (on && !had) { const r = measure(p, ev, d); if (!r.ok) fail("NO_REF"); [p] = addConstraint(p, { kind: "lock", refs: [g.refs[seg], g.refs[seg + 1]], view: g.view, dim: dimId, seg, value: r.values[seg] }); }
  if (!on && had) p = { ...p, constraints: p.constraints.filter(c => c !== had) };
  return putEl(p, withLocks(p, M.element(p, dimId)));
}
// EQ: the string's references kept evenly spaced (at once: the inner ones move between the first and the last)
export function setEq(p, ev, dimId, on) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (g.kind !== "aligned" && g.kind !== "linear") fail("DIM_KIND");
  if (on && g.refs.length < 3) fail("EQ_REFS");
  const had = (p.constraints || []).find(c => c.dim === dimId && c.kind === "eq");
  if (!on) { if (had) p = { ...p, constraints: p.constraints.filter(c => c !== had) }; return putEl(p, withLocks(p, M.element(p, dimId))); }
  if (had) return p;
  const prev = p;
  [p] = addConstraint(p, { kind: "eq", refs: g.refs, view: g.view, dim: dimId });
  p = putEl(p, withLocks(p, M.element(p, dimId)));
  // the inner references move (the first and the last stay): enforce runs as if the ends had just moved
  const ends = new Set([g.refs[0].el, g.refs.at(-1).el]);
  const shifted = { ...prev, constraints: p.constraints, elements: prev.elements.map(e => (ends.has(e.id) ? { ...e } : e)) };
  const q = M.afterMove(p, shifted);
  return q;
}
function syncRefs(p, dimId, refs) {
  const d = M.element(p, dimId), old = d.geom.refs;
  // constraints follow: locks keep their pairs when both are still neighbours, the EQ takes the new list
  const keep = (c) => c.dim !== dimId || c.kind === "eq" || refs.some((r, i) => i && same(refs[i - 1], c.refs[0]) && same(r, c.refs[1]));
  let cs = (p.constraints || []).filter(keep).map(c => (c.dim === dimId && c.kind === "eq" ? { ...c, refs: refs.map(clone) } : c));
  if (refs.length < 3) cs = cs.filter(c => !(c.dim === dimId && c.kind === "eq"));
  p = { ...p, constraints: cs };
  void old;
  // (texts moved away keep their offsets while the string has as many segments; otherwise they go back in place)
  const geom = { ...d.geom, refs }; if (geom.textOff && refs.length !== old.length) delete geom.textOff;
  return putEl(p, withLocks(p, { ...d, geom }));
}
// witness lines (behaviour-map §20): one added at a new reference (in its place along the string), one deleted (a
// dimension left with fewer than two references goes), one moved to another reference
export function addWitness(p, ev, dimId, ref) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (g.kind !== "aligned" && g.kind !== "linear") fail("DIM_KIND");
  if (g.refs.some(r => same(r, ref))) fail("REF_TAKEN");
  const refs = [...g.refs, clone(ref)], probe = { ...d, geom: { ...g, refs } }, r = measure(p, ev, probe);
  if (!r.ok) fail(r.parallel === false ? "NOT_PARALLEL" : "NO_REF");
  return syncRefs(p, dimId, sortByPlace(refs, r.s));
}
export function removeWitness(p, dimId, i) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (!g.refs[i]) fail("NO_REF");
  const refs = g.refs.filter((_, j) => j !== i);
  if (refs.length < (g.kind === "radial" || g.kind === "diameter" ? 1 : 2)) return M.remove(p, [dimId], { unconstrain: true });
  return syncRefs(p, dimId, refs);
}
export function moveWitness(p, ev, dimId, i, ref) {
  const d = elOf(p, dimId, "dimension"), g = d.geom;
  if (!g.refs[i]) fail("NO_REF");
  if (g.refs.some((r, j) => j !== i && same(r, ref))) fail("REF_TAKEN");
  const refs = g.refs.map((r, j) => (j === i ? clone(ref) : r)), probe = { ...d, geom: { ...g, refs } }, r = measure(p, ev, probe);
  if (!r.ok) fail(r.parallel === false ? "NOT_PARALLEL" : "NO_REF");
  return syncRefs(p, dimId, g.kind === "aligned" || g.kind === "linear" ? sortByPlace(refs, r.s) : refs);
}

// (O-T, behaviour-map §34 U21) a click on a witness line's control: a wall reference steps from the centre line to
// the interior face to the exterior face and back ("toggles the reference point among the centerline, the interior
// face, and the exterior face", the help page behaviour-map §34 cites). Other references
// have nothing to step to (NO_CYCLE). The dimension keeps its place; the string is sorted again.
export const WITNESS_CYCLE = [{ kind: "center" }, { kind: "face", side: "int" }, { kind: "face", side: "ext" }];
export function cycleWitness(p, ev, dimId, i) {
  const d = elOf(p, dimId, "dimension"), g = d.geom, r = g.refs[i];
  if (!r) fail("NO_REF");
  const el = M.element(p, r.el);
  const k = WITNESS_CYCLE.findIndex(c => c.kind === r.kind && (c.side ?? null) === (r.side ?? null));
  if (!el || el.category !== "wall" || k < 0) fail("NO_CYCLE");
  // (the next one the string takes: a reference already in the string is stepped over)
  for (let step = 1; step < WITNESS_CYCLE.length; step++) {
    const c = WITNESS_CYCLE[(k + step) % WITNESS_CYCLE.length], ref = { el: r.el, ...c };
    if (g.refs.some((x, j) => j !== i && same(x, ref))) continue;
    try { return moveWitness(p, ev, dimId, i, ref); } catch (e) { if (e.code !== "REF_TAKEN" && e.code !== "DIM_ZERO") throw e; }
  }
  fail("NO_CYCLE");
}
// (O-T, §34 T1) a segment's value text dragged away from its place, and every text of the string put back ("Reset
// Dimension Text Position"): geom.textOff[i] is the text's offset in the view (cm), null where it is in its place
export function moveDimText(p, dimId, seg, off) {
  const d = elOf(p, dimId, "dimension"), g = d.geom, n = g.kind === "aligned" || g.kind === "linear" ? g.refs.length - 1 : 1;
  if (!Number.isInteger(seg) || seg < 0 || seg >= n) fail("NO_SEGMENT", { i: seg });
  if (!isPt(off)) fail("NO_POINT");
  const list = Array.from({ length: n }, (_, j) => (g.textOff && g.textOff[j]) || null);
  list[seg] = Math.hypot(off[0], off[1]) < 1e-6 ? null : pt(off);
  const geom = { ...g, textOff: list }; if (list.every(x => !x)) delete geom.textOff;
  return putEl(p, { ...d, geom });
}
export function resetDimText(p, dimId) {
  const d = elOf(p, dimId, "dimension"); if (!d.geom.textOff) return p;
  const geom = { ...d.geom }; delete geom.textOff; return putEl(p, { ...d, geom });
}
// where a segment's text sits (view cm) before its own offset; mm: a paper millimetre in view cm
export function dimTextPlace(r, i, mm) {
  if (r.kind === "radial" || r.kind === "diameter") return G.add(G.lerp(r.c, r.tip, 0.55), G.mul(G.left(r.u), mm(0.8)));
  if (r.kind === "angular") return null;
  const ang = readable(Math.atan2(r.m[1], r.m[0]) * 180 / Math.PI, true), up = G.left([Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)]);
  return G.add(G.lerp(r.feet[i], r.feet[i + 1], 0.5), G.mul(up, mm(0.6)));
}

// ---------- detail items (3.5) ----------
export function addDetailLine(p, { view, type, a, b, c, r, a0 = 0, a1 = 360 } = {}) {
  const hv = hostView(p, view);
  let ty; [p, ty] = typeFor(p, type, "detailline", "sys.detailline");
  if (isPt(c)) {
    if (!(r > 0)) fail("RANGE", { param: "r", range: "> 0" });
    if (!(Number.isFinite(a0) && Number.isFinite(a1)) || Math.abs(a1 - a0) < 1e-6) fail("TOO_SHORT");
    return place(p, ty, "detailline", {}, { view: hv, c: pt(c), r, a0, a1 });
  }
  if (!isPt(a) || !isPt(b) || G.dist(a, b) < 0.1) fail("TOO_SHORT");
  return place(p, ty, "detailline", {}, { view: hv, a: pt(a), b: pt(b) });
}
// a filled (or masking) region: closed simple loops, the first outer, the others holes inside it (P1's sketch codes)
export function checkLoops(loops) {
  if (!Array.isArray(loops) || !loops.length) fail("SKETCH_OPEN");
  const out = loops.map(l => { if (!Array.isArray(l) || !l.every(isPt)) fail("SKETCH_OPEN"); const why = G.loopProblem(l); if (why) fail(why); return G.ccw(l.map(pt)); });
  for (const h of out.slice(1)) if (!h.every(q => G.inside(q, out[0]))) fail("SKETCH_HOLE_OUTSIDE");
  return [out[0], ...out.slice(1).map(h => h.slice().reverse())];
}
export function addRegion(p, { view, type, loops, masking = false } = {}) {
  const hv = hostView(p, view);
  let ty; [p, ty] = typeFor(p, type, "region", masking ? "sys.masking" : "sys.region");
  return place(p, ty, "region", {}, { view: hv, loops: checkLoops(loops) });
}
// a detail component: point-based ({at, rotation}) or line-based ({a, b}) as its family is (the library's shape)
export function addDetail(p, { view, type, at, rotation = 0, a, b } = {}) {
  const hv = hostView(p, view), ty = M.type(p, type), fam = ty && M.familyOf(p, ty);
  if (!ty || fam.category !== "detail") fail("TYPE_CATEGORY", { want: "detail", got: fam ? fam.category : "?" });
  if (fam.template === "detail.line") { if (!isPt(a) || !isPt(b) || G.dist(a, b) < 0.1) fail("TOO_SHORT"); return place(p, type, "detail", {}, { view: hv, a: pt(a), b: pt(b) }); }
  if (!isPt(at)) fail("NO_POINT");
  return place(p, type, "detail", { rotation }, { view: hv, at: pt(at) });
}
export const shapeOf = (p, el) => { const f = M.familyOf(p, el), lib = f && byLibId(f.libraryId); return (lib && lib.shape) || [[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]]]; };
export function addInsulation(p, { view, type, a, b, width, bulge } = {}) {
  const hv = hostView(p, view);
  if (!isPt(a) || !isPt(b) || G.dist(a, b) < 0.1) fail("TOO_SHORT");
  let ty; [p, ty] = typeFor(p, type, "insulation", "sys.insulation");
  const values = {}; if (width !== undefined) values.width = width; if (bulge !== undefined) values.bulge = bulge;
  return place(p, ty, "insulation", values, { view: hv, a: pt(a), b: pt(b) });
}

// ---------- shapes changed after placing (model.js reshape), linear detail items for the modify tools ----------
const reshapeAt = (p, el, sh) => { if (!isPt(sh.at)) fail("NO_POINT"); return putEl(p, { ...el, geom: { ...el.geom, at: pt(sh.at) } }); };
M.registerReshape("text", (p, el, sh) => setTextBox(p, el.id, sh));
M.registerReshape("tag", (p, el, sh) => { const g = { ...el.geom }; for (const k of ["at", "elbow", "end"]) if (sh[k] !== undefined) { if (!isPt(sh[k])) fail("NO_POINT"); g[k] = pt(sh[k]); } return putEl(p, { ...el, geom: g }); });
M.registerReshape("dimension", (p, el, sh) => (sh.textOff ? moveDimText(p, el.id, sh.textOff.i, sh.textOff.off) : reshapeAt(p, el, sh)));
M.registerReshape("modeltext", reshapeAt);
M.registerReshape("detailline", (p, el, sh) => {
  if (el.geom.c) { const c = sh.c ?? el.geom.c, r = sh.r ?? el.geom.r; if (!isPt(c) || !(r > 0)) fail("TOO_SHORT"); return putEl(p, { ...el, geom: { ...el.geom, c: pt(c), r } }); }
  const a = sh.a ?? el.geom.a, b = sh.b ?? el.geom.b; if (!isPt(a) || !isPt(b) || G.dist(a, b) < 0.1) fail("TOO_SHORT");
  return putEl(p, { ...el, geom: { ...el.geom, a: pt(a), b: pt(b) } });
});
const reshapeAB = (p, el, sh) => { if (el.geom.at) return reshapeAt(p, el, sh); const a = sh.a ?? el.geom.a, b = sh.b ?? el.geom.b; if (!isPt(a) || !isPt(b) || G.dist(a, b) < 0.1) fail("TOO_SHORT"); return putEl(p, { ...el, geom: { ...el.geom, a: pt(a), b: pt(b) } }); };
M.registerReshape("insulation", reshapeAB);
M.registerReshape("detail", reshapeAB);
M.registerReshape("region", (p, el, sh) => putEl(p, { ...el, geom: { ...el.geom, loops: checkLoops(sh.loops || (sh.loop ? [sh.loop, ...el.geom.loops.slice(1)] : null)) } }));
const ab = { get: (e) => (e.geom.a && e.geom.b ? [e.geom.a, e.geom.b] : null), set: (p, e, [a, b]) => M.reshape(p, e.id, { a, b }), space: "view" };
registerLinear("detailline", ab);
registerLinear("insulation", ab);
export { formatValue };
// (for the tools: a reference's geometry in a view, a dimension's geometry, whether two references are one)
export const resolveRef = (p, ev, viewId, ref) => resolver(p, ev, viewId)(ref);
export const measureDim = (p, ev, dim) => measure(p, ev, dim);
export const sameRef = same;
// a constraint added as it is (for tests and the paste of constraints): p
export const addConstraintTo = (p, c) => addConstraint(p, c)[0];
