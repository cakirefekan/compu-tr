// Views, view templates and per-view overrides (p2a-spec.md §2.1, §2.2, §3). Pure, like model.js: every operation
// returns a new project; a refusal throws ModelError and changes nothing. Views are not elements: they live in
// project.views (ids "v<n>" from the project counter), templates in project.templates.
//   reading:  views(p), view(p, id), annotHost(p, viewId), canAnnotate(view), template(p, id), templates(p)
//   making:   addPlan, addSection, addElevation, addCallout, addRefCallout, addDrafting, add3D, duplicateView
//   editing:  setView, renameView, removeView, setRange, fitElevations, growElevations
//   templates: addTemplate, setTemplate, renameTemplate, applyTemplate, assignTemplate, removeTemplate
//   overrides: setOverride, hide, unhide, halftone, applyTemp
//   for model.js: levelViews (a level's two plans), dropLevel (a level removed), initialViews (a new project)
//   placeTag: a minimal tag element (the migration's room tags and the room tool; annot/model.js addTag is B's)
import * as M from "../model.js";
import * as G from "../geom/util.js";
import { t, lang as uiLang } from "../i18n.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
export const KINDS = ["plan", "ceiling", "section", "elevation", "callout", "drafting", "3d"];
export const SUBTYPES = { plan: ["floor"], ceiling: ["ceiling"], section: ["building", "wall", "detail"], elevation: ["exterior", "interior"], callout: ["detail", "view"], drafting: ["drafting"], "3d": ["default", "camera"] };
export const DETAILS = ["coarse", "medium", "fine"];
export const STYLES = ["wireframe", "hidden", "shaded", "consistent"];
export const DISPLAYS = ["normal", "halftone", "none"];
export const FAR_CLIPS = ["clip", "clipLine", "none"];
export const DASHES = ["solid", "dash", "dot"];
export const TEMPLATE_KEYS = ["scale", "detail", "display", "style", "range", "underlayOrient", "farClip", "catOverrides"];
export const TEMPLATE_FOR = ["plan", "ceiling", "section", "elevation", "3d"];
// the view field a template property controls (setView's patch keys)
export const FIELD_OF = { scale: "scale", detail: "detail", display: "display", style: "style", range: "range", underlayOrient: "underlay", farClip: "farClip", catOverrides: "overrides" };
const ORDER = Object.fromEntries(KINDS.map((k, i) => [k, i]));

// ---------- reading ----------
const list = (p) => p.views || [];
export const view = (p, id) => list(p).find(v => v.id === id);
export function views(p) {
  return list(p).slice().sort((a, b) => (ORDER[a.kind] - ORDER[b.kind]) || String(a.name).localeCompare(String(b.name), "tr", { numeric: true }));
}
export const templates = (p) => p.templates || [];
export const template = (p, id) => templates(p).find(x => x.id === id);
export const canAnnotate = (v) => !!v && v.kind !== "3d";
export function annotHost(p, viewId) { const v = view(p, viewId); if (!v || v.kind === "3d") return null; return v.primary || v.id; }
// the view whose properties a view uses: a dependent's primary, else the view itself
export const source = (p, v) => (v && v.primary ? view(p, v.primary) || v : v);
// what a view draws as: a callout as its parent's kind (through callouts of callouts)
export function drawAsOf(p, v) {
  let x = source(p, v), guard = 0;
  while (x && x.kind === "callout" && guard++ < 20) x = source(p, view(p, x.parent));
  return x ? (x.kind === "callout" ? "plan" : x.kind) : "plan";
}
export const levelOfView = (p, v) => source(p, v)?.level ?? null;

// ---------- small helpers ----------
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const putView = (p, v) => ({ ...p, views: list(p).map(x => (x.id === v.id ? v : x)) });
const isPt = (a) => Array.isArray(a) && a.length >= 2 && Number.isFinite(a[0]) && Number.isFinite(a[1]);
const isPt3 = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
export const isBox = (b) => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[2] > b[0] && b[3] > b[1];
export const detailFor = (scale) => (scale >= 200 ? "coarse" : scale >= 50 ? "medium" : "fine");   // our rule (behaviour-map §12)
const L = (lang) => lang || uiLang();
function freeName(p, base, except) {
  const taken = new Set(list(p).filter(v => v.id !== except).map(v => v.name));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) { const s = `${base} (${n})`; if (!taken.has(s)) return s; }
}
function numbered(p, word) {
  const taken = new Set(list(p).map(v => v.name));
  for (let n = 1; ; n++) { const s = `${word} ${n}`; if (!taken.has(s)) return s; }
}
function checkName(p, name, except) {
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (list(p).some(v => v.id !== except && v.name === s)) fail("NAME_TAKEN", { name: s });
  return s;
}
const ownLevel = (p, levelId) => { const l = M.element(p, levelId); if (!l || l.category !== "level") fail("NO_LEVEL", { id: levelId }); return l; };
const levelAbove = (p, levelId) => { const z = M.elevationOf(p, levelId); return M.levels(p).find(l => l.values.elevation > z + 1e-9) || null; };
const base = (kind, subtype, name, scale) => ({ kind, subtype, name, scale, detail: detailFor(scale), style: "hidden", display: "normal", template: null, overrides: { cat: {}, el: {} }, refCallouts: [] });
function insert(p, v) { let id; [p, id] = take(p, "v"); return [{ ...p, views: [...list(p), { id, ...v }] }, id]; }
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// ---------- making views ----------
export function defaultRange(p, levelId, kind = "plan") {
  const up = levelAbove(p, levelId), top = up ? { level: up.id, offset: 0 } : { level: null, offset: 300 };
  if (kind === "ceiling") return { top, cut: { level: null, offset: 120 }, bottom: { level: null, offset: 0 }, depth: { ...top } };
  return { top, cut: { level: null, offset: 120 }, bottom: { level: null, offset: 0 }, depth: { level: null, offset: 0 } };
}
export function addPlan(p, { level, kind = "plan", scale = 100, name, lang } = {}) {
  const l = ownLevel(p, level);
  if (kind !== "plan" && kind !== "ceiling") fail("VIEW_KIND", { kind });
  checkScale(scale);
  const word = kind === "ceiling" ? `${l.values.name} ${t("view.ceilingSuffix", {}, L(lang))}` : String(l.values.name);
  const s = name === undefined ? freeName(p, word) : checkName(p, name);
  return insert(p, { ...base(kind, kind === "plan" ? "floor" : "ceiling", s, scale), level, range: defaultRange(p, level, kind), underlay: { base: null, top: null, orient: kind === "ceiling" ? "up" : "down" },
    crop: { on: false, visible: false, annotation: false, box: null, pad: 10 } });
}
export const levelZs = (p) => { const ls = M.levels(p); return ls.length ? [ls[0].values.elevation, ls.at(-1).values.elevation] : [0, 300]; };
export function addSection(p, { a, b, look = 1, z0, z1, far = 1000, subtype = "building", scale = 100, name, lang } = {}) {
  if (!isPt(a) || !isPt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
  if (!SUBTYPES.section.includes(subtype)) fail("VIEW_KIND", { kind: subtype });
  checkScale(scale);
  if (!(far > 0)) fail("VIEW_FIELD", { field: "far" });
  const [lo, hi] = levelZs(p), Z0 = Number.isFinite(z0) ? z0 : lo - 100, Z1 = Number.isFinite(z1) ? z1 : hi + 400;
  if (!(Z1 > Z0)) fail("RANGE_ORDER", { a: "z1", b: "z0" });
  const s = name === undefined ? numbered(p, t(subtype === "detail" ? "view.detailWord" : "view.sectionWord", {}, L(lang))) : checkName(p, name);
  const v = { ...base("section", subtype, s, subtype === "detail" ? Math.min(scale, 20) : scale), section: { a: [a[0], a[1]], b: [b[0], b[1]], look: look < 0 ? -1 : 1, z0: Z0, z1: Z1, far }, farClip: "clipLine",
    crop: { on: true, visible: true, annotation: subtype === "detail", box: null, pad: 10 } };
  v.detail = detailFor(v.scale);
  return insert(p, v);
}
// the line of an elevation marker at `at` looking towards `dir` (degrees in plan): a → b with the looked-at side on its left
export function elevationLine(at, dir, width) {
  const r = dir * Math.PI / 180, perp = [Math.sin(r), -Math.cos(r)];
  return { a: G.sub(at, G.mul(perp, width / 2)), b: G.add(at, G.mul(perp, width / 2)) };
}
export function addElevation(p, { at, dir = 90, width = 1200, far = 2000, subtype = "exterior", scale = 100, name, lang } = {}) {
  if (!isPt(at) || !(width >= 1)) fail("TOO_SHORT");
  if (!SUBTYPES.elevation.includes(subtype)) fail("VIEW_KIND", { kind: subtype });
  checkScale(scale);
  if (!(far > 0)) fail("VIEW_FIELD", { field: "far" });
  const { a, b } = elevationLine(at, dir, width), s = name === undefined ? numbered(p, t("view.elevationWord", {}, L(lang))) : checkName(p, name);
  return insert(p, { ...base("elevation", subtype, s, scale), section: { a, b, look: 1, z0: null, z1: null, far, auto: true, at: [at[0], at[1]], dir }, farClip: "clipLine",
    crop: { on: true, visible: true, annotation: false, box: null, pad: 10 } });
}
export function addCallout(p, parentId, { box, subtype = "detail", scale, name, lang } = {}) {
  const par = view(p, parentId); if (!par) fail("NO_VIEW", { id: parentId });
  if (!["plan", "ceiling", "section", "elevation", "callout"].includes(par.kind)) fail("VIEW_KIND", { kind: par.kind });
  if (!SUBTYPES.callout.includes(subtype)) fail("VIEW_KIND", { kind: subtype });
  if (!isBox(box)) fail("VIEW_FIELD", { field: "box" });
  const src = source(p, par);
  const sc = scale ?? (subtype === "detail" ? 20 : Math.max(1, Math.round(src.scale / 2)));
  checkScale(sc);
  const s = name === undefined ? numbered(p, t(subtype === "detail" ? "view.detailWord" : "view.calloutWord", {}, L(lang))) : checkName(p, name);
  const v = { ...base("callout", subtype, s, sc), parent: parentId, crop: { on: true, visible: true, annotation: true, box: box.slice(), pad: 10 } };
  for (const k of ["level", "range", "underlay", "section", "farClip"]) if (src[k] !== undefined) v[k] = clone(src[k]);
  if (v.section && v.section.auto) { const [lo, hi] = levelZs(p); v.section = { ...v.section, auto: false, z0: lo - 100, z1: hi + 400 }; }
  return insert(p, v);
}
// a reference callout in a view, pointing to a detail section, a detail callout or a drafting view (behaviour-map §13)
export function addRefCallout(p, parentId, { box, target } = {}) {
  const par = view(p, parentId); if (!par) fail("NO_VIEW", { id: parentId });
  const tv = view(p, target); if (!tv) fail("NO_VIEW", { id: target });
  if (!(tv.kind === "drafting" || (tv.kind === "section" && tv.subtype === "detail") || (tv.kind === "callout" && tv.subtype === "detail"))) fail("REF_TARGET", { kind: tv.kind });
  if (!isBox(box)) fail("VIEW_FIELD", { field: "box" });
  return putView(p, { ...par, refCallouts: [...(par.refCallouts || []), { box: box.slice(), target }] });
}
export function addDrafting(p, { name, scale = 10 } = {}) {
  checkScale(scale);
  const s = checkName(p, name);
  return insert(p, { ...base("drafting", "drafting", s, scale), crop: { on: false, visible: false, annotation: false, box: null, pad: 10 } });
}
const BOX3D = () => ({ on: false, lo: [-500, -500, -100], hi: [1500, 1500, 1000] });
// no camera: the default 3D view, one per project (made again if missing); a camera: a new camera view
export function add3D(p, { camera, name, lang } = {}) {
  if (!camera) {
    const had = list(p).find(v => v.kind === "3d" && v.subtype === "default"); if (had) return [p, had.id];
    return insert(p, { ...base("3d", "default", name === undefined ? freeName(p, t("view.3dDefault", {}, L(lang))) : checkName(p, name), 100), style: "shaded", box3d: BOX3D(),
      crop: { on: false, visible: false, annotation: false, box: null, pad: 10 } });
  }
  checkCamera(camera);
  const s = name === undefined ? numbered(p, t("view.3dDefault", {}, L(lang))) : checkName(p, name);
  return insert(p, { ...base("3d", "camera", s, 100), style: "shaded", camera: { eye: camera.eye.slice(), target: camera.target.slice(), persp: camera.persp !== false, fov: camera.fov || 50 },
    box3d: BOX3D(), crop: { on: false, visible: false, annotation: false, box: null, pad: 10 } });
}
// a level's floor and ceiling plans (addLevel with Make plan view; the ceiling plan is our rule, behaviour-map §12)
export function levelViews(p, levelId, { lang } = {}) {
  if (list(p).some(v => v.kind === "plan" && v.level === levelId && !v.primary)) return p;
  [p] = addPlan(p, { level: levelId, kind: "plan", lang });
  [p] = addPlan(p, { level: levelId, kind: "ceiling", lang });
  return p;
}
// a level's own plans removed (Make plan view turned off afterwards: our rule)
export function dropLevelViews(p, levelId) {
  for (const v of list(p).filter(x => x.level === levelId && !x.primary && (x.kind === "plan" || x.kind === "ceiling"))) if (view(p, v.id)) p = removeView(p, v.id);
  return p;
}
const FOUR = [["north", -90], ["south", 90], ["east", 180], ["west", 0]];
function fourSpots(lo, hi) {
  const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], m = 300, wx = hi[0] - lo[0] + 2 * m, wy = hi[1] - lo[1] + 2 * m, far = Math.max(wx, wy) + m;
  return { "-90": { at: [c[0], hi[1] + m], width: wx, far }, 90: { at: [c[0], lo[1] - m], width: wx, far }, 180: { at: [hi[0] + m, c[1]], width: wy, far }, 0: { at: [lo[0] - m, c[1]], width: wy, far } };
}
// the four elevations around a box [lo, hi] (+3 m), facing it (behaviour-map §13: four in the default template)
export function fourElevations(p, lo, hi, { lang } = {}) {
  const s = fourSpots(lo, hi), l = L(lang);
  // (section.fit: one of these four, never edited since; fitElevations and growElevations move only these)
  for (const [k, dir] of FOUR) { let id; [p, id] = addElevation(p, { ...s[dir], dir, name: freeName(p, t("view.elev." + k, {}, l)), lang }); const v = view(p, id); p = putView(p, { ...v, section: { ...v.section, fit: true } }); }
  return p;
}
export function initialViews(p, { lang } = {}) { p = fourElevations(p, [0, 0], [1000, 1000], { lang }); return add3D(p, { lang })[0]; }
// "Fit elevations": the four first elevations, never edited, moved round the model (our helper)
export function modelBox(p, ev) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const e of p.elements) { const g = ev.geom(e.id); if (g.bbox) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.bbox.lo[k]); hi[k] = Math.max(hi[k], g.bbox.hi[k]); } }
  return lo[0] === Infinity ? null : { lo, hi };
}
export function fitElevations(p, ev) {
  const b = modelBox(p, ev); if (!b) return p;
  const s = fourSpots(b.lo, b.hi);
  for (const v of list(p).filter(v => v.kind === "elevation" && v.section.fit && s[String(v.section.dir)])) {
    const x = s[String(v.section.dir)], { a, b: bb } = elevationLine(x.at, v.section.dir, x.width);
    p = putView(p, { ...v, section: { ...v.section, a, b: bb, at: x.at, far: x.far } });
  }
  return p;
}
// the automatic elevations (never edited) moved round the model when the model reaches past them, so that they keep
// seeing all of it (our rule, review P9); otherwise p itself. The interface runs it after every change.
export function growElevations(p, ev) {
  const auto = list(p).filter(v => v.kind === "elevation" && v.section.fit && v.section.at);
  if (auto.length !== 4) return p;
  const b = modelBox(p, ev); if (!b) return p;
  const by = Object.fromEntries(auto.map(v => [String(v.section.dir), v.section.at]));
  if (!by["-90"] || !by["90"] || !by["180"] || !by["0"]) return p;
  const m = 100, inside = b.lo[0] >= by["0"][0] + m && b.hi[0] <= by["180"][0] - m && b.lo[1] >= by["90"][1] + m && b.hi[1] <= by["-90"][1] - m;
  return inside ? p : fitElevations(p, ev);
}

// ---------- editing ----------
function checkScale(s) { if (!Number.isInteger(s) || s < 1 || s > 5000) fail("VIEW_FIELD", { field: "scale" }); }
function checkCamera(c) { if (!c || !isPt3(c.eye) || !isPt3(c.target) || Math.hypot(c.eye[0] - c.target[0], c.eye[1] - c.target[1], c.eye[2] - c.target[2]) < 1e-6) fail("VIEW_FIELD", { field: "camera" }); }
export function checkOvr(o) {
  if (o === null) return;
  if (!o || typeof o !== "object") fail("VIEW_FIELD", { field: "override" });
  const line = (l) => { if (l === undefined) return; if (!l || typeof l !== "object") fail("VIEW_FIELD", { field: "override" }); if (l.color !== undefined && !/^#[0-9a-f]{6}$/i.test(l.color)) fail("VIEW_FIELD", { field: "color" }); if (l.weight !== undefined && !(Number.isInteger(l.weight) && l.weight >= 1 && l.weight <= 8)) fail("VIEW_FIELD", { field: "weight" }); if (l.dash !== undefined && !DASHES.includes(l.dash)) fail("VIEW_FIELD", { field: "dash" }); };
  for (const k of ["visible", "halftone"]) if (o[k] !== undefined && typeof o[k] !== "boolean") fail("VIEW_FIELD", { field: k });
  line(o.proj); line(o.cut);
  if (o.fill !== undefined && (!o.fill || (o.fill.color !== undefined && !/^#[0-9a-f]{6}$/i.test(o.fill.color)))) fail("VIEW_FIELD", { field: "fill" });
  if (o.transparency !== undefined && !(Number.isFinite(o.transparency) && o.transparency >= 0 && o.transparency <= 100)) fail("VIEW_FIELD", { field: "transparency" });
  if (o.detail !== undefined && !DETAILS.includes(o.detail)) fail("VIEW_FIELD", { field: "detail" });
}
const planeZ = (p, levelId, pl) => (pl.level ? M.elevationOf(p, pl.level) : M.elevationOf(p, levelId)) + pl.offset;
// null when the range is in order (plans: top >= cut >= bottom >= depth; ceiling plans: depth >= top >= cut >= bottom)
export function rangeProblem(p, levelId, kind, r) {
  for (const k of ["top", "cut", "bottom", "depth"]) {
    const x = r && r[k]; if (!x || !Number.isFinite(x.offset) || (x.level !== null && M.element(p, x.level)?.category !== "level")) return { a: k, b: k };
  }
  const z = (k) => planeZ(p, levelId, r[k]), eps = 1e-6;
  const order = kind === "ceiling" ? [["depth", "top"], ["top", "cut"], ["cut", "bottom"]] : [["top", "cut"], ["cut", "bottom"], ["bottom", "depth"]];
  for (const [a, b] of order) if (z(a) < z(b) - eps) return { a, b };
  return null;
}
const rangeKind = (p, v) => (drawAsOf(p, v) === "ceiling" ? "ceiling" : "plan");
function checkField(p, v, k, x) {
  switch (k) {
    case "scale": checkScale(x); break;
    case "detail": if (!DETAILS.includes(x)) fail("VIEW_FIELD", { field: k }); break;
    case "style": if (!STYLES.includes(x)) fail("VIEW_FIELD", { field: k }); break;
    case "display": if (!DISPLAYS.includes(x)) fail("VIEW_FIELD", { field: k }); break;
    case "farClip": if (!FAR_CLIPS.includes(x)) fail("VIEW_FIELD", { field: k }); break;
    case "range": { if (!v.range) fail("VIEW_FIELD", { field: k }); const why = rangeProblem(p, levelOfView(p, v), rangeKind(p, v), x); if (why) fail("RANGE_ORDER", why); break; }
    case "underlay": if (!v.underlay || !x || !["up", "down"].includes(x.orient) || [x.base, x.top].some(l => l !== null && l !== undefined && M.element(p, l)?.category !== "level")) fail("VIEW_FIELD", { field: k }); break;
    case "section": if (!v.section || !x || !isPt(x.a) || !isPt(x.b) || G.dist(x.a, x.b) < 1 || (x.look !== 1 && x.look !== -1) || !(x.far > 0) || (!x.auto && !(x.z1 > x.z0))) fail("VIEW_FIELD", { field: k }); break;
    case "crop": if (!x || typeof x.on !== "boolean" || typeof x.visible !== "boolean" || typeof x.annotation !== "boolean" || (x.box !== null && !isBox(x.box)) || !(x.pad >= 0)) fail("VIEW_FIELD", { field: k }); break;
    case "box3d": if (v.kind !== "3d" || !x || typeof x.on !== "boolean" || !isPt3(x.lo) || !isPt3(x.hi) || x.lo.some((q, i) => !(x.hi[i] > q))) fail("VIEW_FIELD", { field: k }); break;
    case "camera": if (v.kind !== "3d") fail("VIEW_FIELD", { field: k }); if (x !== null) checkCamera(x); break;
    case "overrides": if (!x || typeof x.cat !== "object" || typeof x.el !== "object") fail("VIEW_FIELD", { field: k }); for (const o of [...Object.values(x.cat), ...Object.values(x.el)]) checkOvr(o); break;
    case "template": if (x !== null && !template(p, x)) fail("NO_TEMPLATE", { id: x }); break;
    case "level": ownLevel(p, x); break;
    case "subtype": if (!SUBTYPES[v.kind].includes(x)) fail("VIEW_FIELD", { field: k }); break;
    default: fail("VIEW_FIELD", { field: k });
  }
}
// the fields an assigned template controls in a view
export function controlledFields(p, v) {
  const src = source(p, v), tp = src && src.template && template(p, src.template), out = new Set();
  if (tp) for (const k of TEMPLATE_KEYS) if (tp.include[k]) out.add(FIELD_OF[k]);
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function setView(p, id, patch = {}) {
  const v = view(p, id); if (!v) fail("NO_VIEW", { id });
  const ctl = controlledFields(p, v), next = { ...v };
  for (const [k, x] of Object.entries(patch)) {
    if (k === "id" || k === "kind" || k === "primary" || k === "parent") fail("VIEW_FIELD", { field: k });
    if (v.primary && k !== "name" && k !== "crop" && k !== "titleOnSheet") fail("DEPENDENT", { field: k });
    // (P2b: the title a view shows on a sheet; "" = its name, behaviour-map §28)
    if (k === "titleOnSheet") { if (typeof x !== "string") fail("VIEW_FIELD", { field: k }); if (x.trim()) next.titleOnSheet = x.trim(); else delete next.titleOnSheet; continue; }
    if (k === "template" && x !== v.template) { p = assignTemplate(p, [id], x); Object.assign(next, view(p, id)); continue; }
    // a controlled field may be written only with the value it has (an underlay's levels stay the view's own)
    if (ctl.has(k)) {
      const okUnder = k === "underlay" && x && next.underlay && x.orient === next.underlay.orient;
      const okOvr = k === "overrides" && x && same(x.cat, next.overrides.cat);
      if (!okUnder && !okOvr && !same(x, next[k])) fail("CONTROLLED", { field: k });
    }
    if (k === "name") { next.name = checkName(p, x, id); continue; }
    checkField(p, next, k, x);
    next[k] = clone(x);
    if (k === "section" && v.kind === "elevation" && x.auto === undefined) next.section.auto = false;
    if (k === "section") delete next.section.fit;   // (an edited elevation stays where it is put)
  }
  return putView(p, next);
}
export const renameView = (p, id, name) => setView(p, id, { name });
export const setRange = (p, id, range) => setView(p, id, { range });
// a view removed with its callouts (as quoted), its dependents, its annotations, reference callouts pointing to it,
// and the constraints of removed dimensions
export function removeView(p, id) {
  const v = view(p, id); if (!v) fail("NO_VIEW", { id });
  const gone = new Set([id]);
  for (let grew = true; grew;) { grew = false; for (const x of list(p)) if (!gone.has(x.id) && ((x.parent && gone.has(x.parent)) || (x.primary && gone.has(x.primary)))) { gone.add(x.id); grew = true; } }
  // (P2b: a removed view's viewport goes too; the sheet stays)
  const dead = new Set(p.elements.filter(e => e.geom && ((e.geom.view && gone.has(e.geom.view)) || (e.geom.placed && gone.has(e.geom.placed)))).map(e => e.id));
  M.checkRemovable(p, [...dead]);   // (P2b: an issued revision's cloud is locked, as for the Delete key: review P6)
  const views_ = list(p).filter(x => !gone.has(x.id)).map(x => (x.refCallouts && x.refCallouts.some(r => gone.has(r.target)) ? { ...x, refCallouts: x.refCallouts.filter(r => !gone.has(r.target)) } : x));
  const constraints = (p.constraints || []).filter(c => !gone.has(c.view) && !(c.dim && dead.has(c.dim)));
  return { ...p, views: views_, elements: p.elements.filter(e => !dead.has(e.id)), constraints };
}
// a level removed: its plans go; ranges and underlays that named it keep their height (our rule)
export function dropLevel(p, levelId, z = M.elevationOf(p, levelId)) {
  p = dropLevelViews(p, levelId);
  const fix = (v) => {
    let out = v;
    if (v.range && Object.values(v.range).some(pl => pl.level === levelId)) {
      const own = v.level ? M.elevationOf(p, v.level) : 0;
      out = { ...out, range: Object.fromEntries(Object.entries(v.range).map(([k, pl]) => [k, pl.level === levelId ? { level: null, offset: z + pl.offset - own } : pl])) };
    }
    if (v.underlay && (v.underlay.base === levelId || v.underlay.top === levelId)) out = { ...out, underlay: { ...v.underlay, base: v.underlay.base === levelId ? null : v.underlay.base, top: v.underlay.top === levelId ? null : v.underlay.top } };
    if (out.kind === "callout" && out.level === levelId) out = { ...out, level: M.levels(p).find(l => l.id !== levelId)?.id ?? null };
    return out;
  };
  const tpl = (tp) => (tp.values.range && Object.values(tp.values.range).some(pl => pl.level === levelId) ? { ...tp, values: { ...tp.values, range: Object.fromEntries(Object.entries(tp.values.range).map(([k, pl]) => [k, pl.level === levelId ? { level: null, offset: pl.offset } : pl])) } } : tp);
  return { ...p, views: list(p).map(fix), templates: templates(p).map(tpl) };
}

// ---------- duplicating (behaviour-map §16) ----------
export function duplicateView(p, id, mode = "plain") {
  const v = view(p, id); if (!v) fail("NO_VIEW", { id });
  if (!["plain", "detailing", "dependent"].includes(mode)) fail("VIEW_FIELD", { field: "mode" });
  if (mode === "dependent") {
    if (v.primary) fail("DEPENDENT_OF_DEPENDENT");
    if (v.kind === "drafting" || v.kind === "3d") fail("VIEW_KIND", { kind: v.kind });
    const crop = { ...clone(v.crop), on: true, visible: true, annotation: true };
    return insert(p, { kind: v.kind, subtype: v.subtype, name: freeName(p, v.name + " - 1"), crop, primary: id, overrides: { cat: {}, el: {} }, refCallouts: [], template: null });
  }
  const src = v.primary ? { ...view(p, v.primary), name: v.name, crop: v.crop } : v;
  const copy = clone(src); delete copy.id; delete copy.primary;
  copy.name = freeName(p, v.name); copy.refCallouts = [];
  if (copy.section) delete copy.section.fit;   // (a duplicate is not one of the four that follow the model)
  if (copy.kind === "3d" && copy.subtype === "default") { copy.subtype = "camera"; copy.camera = copy.camera || null; }
  let nid; [p, nid] = insert(p, copy);
  if (mode === "detailing") p = copyAnnotations(p, annotHost(p, id), nid);
  return [p, nid];
}
// every annotation element owned by a view copied into another (new ids), with the constraints of copied dimensions
export function copyAnnotations(p, fromView, toView, filter = () => true) {
  const own = p.elements.filter(e => e.geom && e.geom.view === fromView && filter(e)), map = new Map();
  for (const e of own) { let nid; [p, nid] = take(p, "e"); map.set(e.id, nid); }
  const made = own.map(e => ({ ...clone(e), id: map.get(e.id), geom: { ...clone(e.geom), view: toView } }));
  const cs = [];
  for (const c of p.constraints || []) if (c.dim && map.has(c.dim)) { let cid; [p, cid] = take(p, "c"); cs.push({ ...clone(c), id: cid, dim: map.get(c.dim), view: toView, refs: (c.refs || []).map(r => (map.has(r.el) ? { ...r, el: map.get(r.el) } : r)) }); }
  return { ...p, elements: [...p.elements, ...made], constraints: [...(p.constraints || []), ...cs] };
}

// ---------- templates (behaviour-map §17) ----------
export const valuesFromView = (v) => ({ scale: v.scale, detail: v.detail, display: v.display, style: v.style, range: clone(v.range ?? null), underlayOrient: v.underlay ? v.underlay.orient : "down", farClip: v.farClip ?? "clipLine", catOverrides: clone(v.overrides.cat) });
export function addTemplate(p, { name, for: kind, from } = {}) {
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (templates(p).some(x => x.name === s)) fail("NAME_TAKEN", { name: s });
  let values, k = kind;
  if (from) {
    const v = view(p, from); if (!v) fail("NO_VIEW", { id: from });
    if (v.kind === "drafting") fail("TEMPLATE_FOR", { kind: v.kind });
    const src = source(p, v); values = valuesFromView(src); k = k || drawAsOf(p, src);
  }
  if (!TEMPLATE_FOR.includes(k)) fail("TEMPLATE_FOR", { kind: k });
  values = values || { scale: 100, detail: "medium", display: "normal", style: "hidden", range: null, underlayOrient: k === "ceiling" ? "up" : "down", farClip: "clipLine", catOverrides: {} };
  const planLike = k === "plan" || k === "ceiling", cut = k === "section" || k === "elevation";
  const include = { scale: true, detail: true, display: true, style: true, range: planLike && values.range !== null, underlayOrient: planLike, farClip: cut, catOverrides: true };
  let id; [p, id] = take(p, "v");
  return [{ ...p, templates: [...templates(p), { id, name: s, for: k, include, values }] }, id];
}
export function setTemplate(p, id, patch = {}) {
  const tp = template(p, id); if (!tp) fail("NO_TEMPLATE", { id });
  const next = { ...tp, include: { ...tp.include }, values: { ...tp.values } };
  if (patch.name !== undefined) { const s = String(patch.name).trim(); if (!s) fail("NAME_EMPTY"); if (templates(p).some(x => x.id !== id && x.name === s)) fail("NAME_TAKEN", { name: s }); next.name = s; }
  for (const [k, b] of Object.entries(patch.include || {})) { if (!TEMPLATE_KEYS.includes(k) || typeof b !== "boolean") fail("VIEW_FIELD", { field: k }); next.include[k] = b; }
  for (const [k, x] of Object.entries(patch.values || {})) {
    if (!TEMPLATE_KEYS.includes(k)) fail("VIEW_FIELD", { field: k });
    if (k === "scale") checkScale(x); else if (k === "detail" && !DETAILS.includes(x)) fail("VIEW_FIELD", { field: k });
    else if (k === "style" && !STYLES.includes(x)) fail("VIEW_FIELD", { field: k }); else if (k === "display" && !DISPLAYS.includes(x)) fail("VIEW_FIELD", { field: k });
    else if (k === "farClip" && !FAR_CLIPS.includes(x)) fail("VIEW_FIELD", { field: k }); else if (k === "underlayOrient" && !["up", "down"].includes(x)) fail("VIEW_FIELD", { field: k });
    else if (k === "catOverrides") { if (!x || typeof x !== "object") fail("VIEW_FIELD", { field: k }); Object.values(x).forEach(checkOvr); }
    next.values[k] = clone(x);
  }
  p = { ...p, templates: templates(p).map(x => (x.id === id ? next : x)) };
  // linked views take the change at once (behaviour-map §17: "automatically applied to any linked views")
  for (const v of list(p).filter(v => v.template === id)) {
    if (next.include.range && next.values.range && v.range) { const why = rangeProblem(p, levelOfView(p, v), rangeKind(p, v), next.values.range); if (why) fail("RANGE_ORDER", why); }
    p = putView(p, withValues(p, v, next));
  }
  return p;
}
export const renameTemplate = (p, id, name) => setTemplate(p, id, { name });
// the included values written into a view's own fields
function withValues(p, v, tp) {
  const out = { ...v }, inc = tp.include, val = tp.values;
  if (inc.scale) out.scale = val.scale;
  if (inc.detail) out.detail = val.detail;
  if (inc.display) out.display = val.display;
  if (inc.style) out.style = val.style;
  if (inc.range && val.range && v.range && !rangeProblem(p, levelOfView(p, v), rangeKind(p, v), val.range)) out.range = clone(val.range);
  if (inc.underlayOrient && v.underlay) out.underlay = { ...v.underlay, orient: val.underlayOrient };
  if (inc.farClip && v.farClip !== undefined) out.farClip = val.farClip;
  if (inc.catOverrides) out.overrides = { ...v.overrides, cat: clone(val.catOverrides) };
  return out;
}
const templOk = (p, v, tp) => { if (v.primary) fail("DEPENDENT", { field: "template" }); if (v.kind === "drafting") fail("TEMPLATE_FOR", { kind: v.kind }); };
// applying copies the included values once, with no link (behaviour-map §17)
export function applyTemplate(p, viewId, templateId) {
  const v = view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  const tp = template(p, templateId); if (!tp) fail("NO_TEMPLATE", { id: templateId });
  templOk(p, v, tp);
  return putView(p, withValues(p, v, tp));
}
// assigning links the template: its included fields are controlled (read-only) in the views until it is taken off
export function assignTemplate(p, viewIds, templateId) {
  const tp = templateId === null ? null : template(p, templateId); if (templateId !== null && !tp) fail("NO_TEMPLATE", { id: templateId });
  for (const id of [].concat(viewIds)) {
    const v = view(p, id); if (!v) fail("NO_VIEW", { id });
    templOk(p, v, tp);
    p = putView(p, tp ? { ...withValues(p, v, tp), template: templateId } : { ...v, template: null });
  }
  return p;
}
// a template removed: the views it was assigned to keep its values as their own (our rule)
export function removeTemplate(p, id) {
  const tp = template(p, id); if (!tp) fail("NO_TEMPLATE", { id });
  return { ...p, templates: templates(p).filter(x => x.id !== id), views: list(p).map(v => (v.template === id ? { ...withValues(p, v, tp), template: null } : v)) };
}

// ---------- overrides and hiding (behaviour-map §17) ----------
export function setOverride(p, viewId, which, ovr) {
  const v = view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  if (v.primary) fail("DEPENDENT", { field: "overrides" });
  checkOvr(ovr);
  const key = which.cat ? "cat" : "el", name = which.cat || which.el;
  if (!name) fail("VIEW_FIELD", { field: "override" });
  if (key === "cat" && controlledFields(p, v).has("overrides")) fail("CONTROLLED", { field: "overrides" });
  if (key === "el" && !M.element(p, name)) fail("NO_ELEMENT", { id: name });
  const map = { ...v.overrides[key] };
  if (ovr === null) delete map[name]; else map[name] = clone(ovr);
  return putView(p, { ...v, overrides: { ...v.overrides, [key]: map } });
}
// merged into the existing override (null fields removed); an override left empty goes
export function mergeOverride(p, viewId, which, part) {
  const v = view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  const key = which.cat ? "cat" : "el", name = which.cat || which.el, cur = { ...(v.overrides[key][name] || {}) };
  for (const [k, x] of Object.entries(part)) { if (x === null || x === undefined) delete cur[k]; else cur[k] = x; }
  return setOverride(p, viewId, which, Object.keys(cur).length ? cur : null);
}
export function hide(p, viewId, { cats = [], els = [] } = {}) {
  for (const c of cats) p = mergeOverride(p, viewId, { cat: c }, { visible: false });
  for (const e of els) p = mergeOverride(p, viewId, { el: e }, { visible: false });
  return p;
}
export function unhide(p, viewId, { cats = [], els = [] } = {}) {
  for (const c of cats) p = mergeOverride(p, viewId, { cat: c }, { visible: null });
  for (const e of els) p = mergeOverride(p, viewId, { el: e }, { visible: null });
  return p;
}
export const halftone = (p, viewId, els, on = true) => els.reduce((q, e) => mergeOverride(q, viewId, { el: e }, { halftone: on ? true : null }), p);
// temporary hide / isolate made permanent (behaviour-map §17: Apply Hide/Isolate to View)
export function applyTemp(p, viewId, temp = {}) {
  const v = view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  const hideCats = [...(temp.hide?.cats || [])], hideEls = [...(temp.hide?.els || [])];
  const iso = temp.isolate || {};
  if ((iso.cats && iso.cats.length) || (iso.els && iso.els.length)) {
    const keepC = new Set(iso.cats || []), keepE = new Set(iso.els || []);
    for (const e of p.elements) if (e.category !== "level" && !keepC.has(e.category) && !keepE.has(e.id) && !(e.geom?.host && keepE.has(e.geom.host))) hideEls.push(e.id);
  }
  return hide(p, viewId, { cats: [...new Set(hideCats)], els: [...new Set(hideEls)] });
}

// ---------- a minimal tag element (engineer B's annot/model.js addTag takes over) ----------
export const TAG_LIBS = { room: "tag.room", door: "tag.door", window: "tag.window" };
export function placeTag(p, { view: viewId, host, at } = {}) {
  const v = view(p, viewId); if (!canAnnotate(v)) fail("CANNOT_ANNOTATE", { id: viewId });
  const h = M.element(p, host); if (!h) fail("NO_ELEMENT", { id: host });
  const lib = TAG_LIBS[h.category]; if (!lib) fail("NO_TAG_FAMILY", { cat: h.category });
  let fid; [p, fid] = M.loadFamily(p, lib);
  const fam = M.family(p, fid);
  let id; [p, id] = take(p, "e");
  const q = isPt(at) ? [at[0], at[1]] : (h.geom.point || h.geom.at || [0, 0]).slice(0, 2);
  return [{ ...p, elements: [...p.elements, { id, category: "tag", family: fid, type: fam.types[0].id, values: {}, geom: { view: annotHost(p, viewId), host, at: q } }] }, id];
}
export const tagsOf = (p, hostId, viewId) => p.elements.filter(e => e.category === "tag" && e.geom.host === hostId && (viewId === undefined || e.geom.view === viewId));
