// The project and every edit of it (p1-spec.md §2, §4, §5). Pure: a project is never changed; every operation
// returns a new project in which untouched elements, types and families are the same objects (structural sharing).
// An operation that creates something returns [project, id]. Invalid input throws ModelError {code, key, args} and
// changes nothing. Lengths cm, angles degrees, z up.
import { defsFor, validValue, inRange, rangeText, LAYERED, LAYER_FUNCTIONS, USER_KINDS, GROUPS, DIM, defaultOf } from "./params.js";
import { SYSTEM, LOADABLE, MATERIALS, byLibId, ANNOT_SYSTEM, SHEET_SYSTEM } from "./library.js";
import { compile, order, deps as depsOf, parse, FormulaError, RESERVED } from "./formula.js";
import { t, say, LANGS } from "./i18n.js";
import { namesOf, typeValues, instanceValues, planOf } from "./resolve.js";
import * as G from "./geom/util.js";
import { pathOf, arcOf, sweepOk } from "./geom/arc.js";
import * as VM from "./views/model.js";
export { VM };

export class ModelError extends Error {
  constructor(code, args = {}) { super(code + (Object.keys(args).length ? " " + JSON.stringify(args) : "")); this.name = "ModelError"; this.code = code; this.key = "err.model." + code; this.args = args; }
}
const fail = (code, args) => { throw new ModelError(code, args); };
export const CATEGORIES = ["wall", "floor", "roof", "ceiling", "door", "window", "opening", "column", "component", "stair", "ramp", "railing", "room", "separation", "level", "grid", "tag",
  // P2a (B): annotation categories (view-owned) and model text (p2a-spec.md §2.3)
  "text", "dimension", "detailline", "region", "detail", "insulation", "modeltext",
  // P2b: sheet categories (p2b-spec.md §2.2): a sheet's title block, viewports and placed schedules; revision clouds
  "titleblock", "viewport", "schedview", "revcloud"];
const HOSTED = new Set(["door", "window"]);
const isHosted = (el) => HOSTED.has(el.category) || (el.category === "opening" && el.geom && el.geom.host);

// ---------- reading ----------
const INDEX = new WeakMap();
function index(p) {
  let x = INDEX.get(p); if (x) return x;
  x = { el: new Map(), fam: new Map(), type: new Map(), mat: new Map() };
  for (const e of p.elements) x.el.set(e.id, e);
  for (const f of p.families) { x.fam.set(f.id, f); for (const ty of f.types) x.type.set(ty.id, { type: ty, fam: f }); }
  for (const m of p.materials) x.mat.set(m.id, m);
  INDEX.set(p, x); return x;
}
export function get(p, id) { const x = index(p); return x.el.get(id) || x.fam.get(id) || x.type.get(id)?.type || x.mat.get(id) || null; }
export const element = (p, id) => index(p).el.get(id) || null;
export const family = (p, id) => index(p).fam.get(id) || null;
export const type = (p, id) => index(p).type.get(id)?.type || null;
export const material = (p, id) => index(p).mat.get(id) || null;
export const elementsOf = (p, category) => p.elements.filter(e => e.category === category);
export function familyOf(p, x) { if (!x) return null; if (x.family) return family(p, x.family); return index(p).type.get(x.id)?.fam || null; }
export const typeOf = (p, el) => type(p, el.type);
export const instancesOf = (p, typeId) => p.elements.filter(e => e.type === typeId);
export const levels = (p) => elementsOf(p, "level").slice().sort((a, b) => a.values.elevation - b.values.elevation);
export const defOf = (fam, key) => fam.params.find(d => d.key === key) || null;
// every value of an element (type, instance, formulas); derived geometry values come from evaluate.js
export function valuesOf(p, el) { const f = familyOf(p, el); return instanceValues(f, typeOf(p, el), el).values; }
export function typeValuesOf(p, typeId) { const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId }); return typeValues(x.fam, x.type).values; }
// the elements hosted by an element (doors, windows, openings in a wall; railings on a stair or ramp)
export const hostedBy = (p, id) => p.elements.filter(e => e.geom && e.geom.host === id);
export const elevationOf = (p, levelId) => { const l = element(p, levelId); return l ? l.values.elevation : 0; };
// a name shown in the language (built-in names are strings.js keys)
export const nameOf = (p, id, lang) => { const x = get(p, id); return x ? say(x.values ? x.values.name : x.name, lang) : ""; };

// ---------- writing (structural sharing) ----------
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const putElement = (p, el) => ({ ...p, elements: p.elements.map(e => (e.id === el.id ? el : e)) });
const putFamily = (p, fam) => ({ ...p, families: p.families.map(f => (f.id === fam.id ? fam : f)) });
function putType(p, ty) { const fam = index(p).type.get(ty.id).fam; return putFamily(p, { ...fam, types: fam.types.map(x => (x.id === ty.id ? ty : x)) }); }
const putMany = (p, list) => { const by = new Map(list.map(e => [e.id, e])); return { ...p, elements: p.elements.map(e => by.get(e.id) || e) }; };

// ---------- creating a project ----------
function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));
}
// a library family into the project, with new ids; its materials (library keys) become the project's
function install(p, lib) {
  let id; [p, id] = take(p, "f");
  const matId = (key) => { if (!key) return null; const m = p.materials.find(x => x.libKey === key); if (m) return m.id; const lm = MATERIALS.find(x => x.key === key); let mid; [p, mid] = take(p, "m"); p = { ...p, materials: [...p.materials, { id: mid, name: lm ? lm.name : key, color: lm ? lm.color : "#cccccc", libKey: key }] }; return mid; };
  const params = defsFor(lib.template), types = [];
  for (const ty of lib.types) {
    let tid; [p, tid] = take(p, "t");
    const values = {};
    for (const [k, v] of Object.entries(ty.values || {})) { const d = params.find(x => x.key === k); values[k] = d && d.kind === "material" ? matId(v) : v; }
    const out = { id: tid, name: ty.name, values };
    if (ty.layers) out.layers = ty.layers.map(l => ({ ...l, material: matId(l.material) }));
    types.push(out);
  }
  const fam = { id, category: lib.category, kind: lib.kind, name: lib.name, template: lib.template, params, types, libraryId: lib.libId };
  if (lib.label) fam.label = lib.label.slice();
  return [{ ...p, families: [...p.families, fam] }, id];
}
export function createProject({ name = "", lang = "tr", guid = uuid(), date = new Date() } = {}) {
  const when = date.toISOString();
  let p = { format: "compu-bim", version: 3, guid, name: name || t("project.untitled", {}, lang), created: when, modified: when, units: { length: "m", digits: 2 }, materials: [], families: [], elements: [], next: 1,
    views: [], templates: [], schedules: [], constraints: [] };
  for (const m of MATERIALS) { let id; [p, id] = take(p, "m"); p = { ...p, materials: [...p.materials, { id, name: m.name, color: m.color, libKey: m.key }] }; }
  for (const lib of SYSTEM) if (!ANNOT_SYSTEM.includes(lib.libId) && !SHEET_SYSTEM.includes(lib.libId)) [p] = install(p, lib);
  for (const lib of ["door.single", "window.fixed"]) [p] = loadFamily(p, lib);
  [p] = addLevel(p, { name: t("level.default", { n: 0 }, lang), elevation: 0, lang, views: false });
  [p] = addLevel(p, { name: t("level.default", { n: 1 }, lang), elevation: 300, lang, views: false });
  // P2a: each level's floor and ceiling plans (made after both levels, so the lower one's range reaches the upper),
  // the four elevations and the default 3D view
  for (const l of levels(p)) p = VM.levelViews(p, l.id, { lang });
  p = VM.initialViews(p, { lang });
  // P2a (B): the annotation families and the door, window and room tags (our rule, p2a-spec.md §2.3), installed last
  // so that the ids of everything above stay as P1 and engineer A made them
  for (const lib of ANNOT_SYSTEM) [p] = ensureFamily(p, lib);
  for (const lib of ["tag.door", "tag.window", "tag.room"]) [p] = loadFamily(p, lib);
  // P2b (p2b-spec.md §2.8): no sheets yet, empty project information, the one revision every project has
  return withSheetData(p);
}
// the P2b parts of a project (a new one, or one migrated from version 2): sheets, project information, revisions
// (one, the "existing (default) revision row", behaviour-map §31), the revision settings and saved sheet sets
export const INFO_KEYS = ["organizationName", "organizationDescription", "buildingName", "author", "projectIssueDate", "projectStatus", "clientName", "projectAddress", "projectNumber"];
export const revisionDefaults = () => ({ numbering: "numeric", date: "", description: "", issuedTo: "", issuedBy: "", issued: false, show: "cloudtag" });
// The default revision's id is "r0", outside the counter (ids taken from it start at 1): so a new project's counter,
// and with it the id and IFC GlobalId of every element made later, stay as they were before P2b.
export const DEFAULT_REVISION_ID = "r0";
export function withSheetData(p) {
  return { ...p, version: 3, sheets: [], info: Object.fromEntries(INFO_KEYS.map(k => [k, ""])), revisions: [{ id: DEFAULT_REVISION_ID, ...revisionDefaults() }], revisionSettings: { by: "project", arcLength: 6 }, sheetSets: [] };
}
// a family of the library in the project: loaded (loadable) or installed (a system family a project made before it
// lacks, P2a): [p, familyId]
export function ensureFamily(p, libId) {
  const had = p.families.find(f => f.libraryId === libId); if (had) return [p, had.id];
  const lib = byLibId(libId); if (!lib) fail("NO_LIBRARY", { id: libId });
  return install(p, lib);
}
// an element of any category placed with a type, its values checked as placing checks them (P2a, B: annotations)
export function addElement(p, { type: typeId, category, values = {}, geom = {} } = {}) {
  const x = typeFor(p, typeId, [category]);
  return place(p, x, category, values, geom);
}
const systemFamily = (p, template) => p.families.find(f => f.kind === "system" && f.template === template);
const firstType = (p, template) => systemFamily(p, template).types[0].id;

// ---------- values ----------
// is v right for the parameter def of element el (or of a type when el is null)? throws ModelError
function checkValue(p, fam, def, v, el) {
  if (!validValue(def, v)) fail("KIND", { param: def.key, kind: def.kind });
  if (!inRange(def, v)) fail("RANGE", { param: def.key, range: rangeText(def) });
  if (def.kind === "level" && v !== null && element(p, v)?.category !== "level") fail("NO_LEVEL", { param: def.key, id: v });
  if (def.kind === "material" && v !== null && !material(p, v)) fail("NO_MATERIAL", { param: def.key, id: v });
  if (el && def.key === "number" && el.category === "room" && elementsOf(p, "room").some(r => r.id !== el.id && r.values.number === v)) fail("NUMBER_TAKEN", { number: v });
  if (el && def.key === "name" && (el.category === "grid" || el.category === "level")) {
    if (!String(v).trim()) fail("NAME_EMPTY");
    if (elementsOf(p, el.category).some(x => x.id !== el.id && x.values.name === v)) fail("NAME_TAKEN", { name: v });
  }
}
function checkValues(p, fam, values, el, scope = "instance") {
  for (const [k, v] of Object.entries(values || {})) {
    const def = defOf(fam, k); if (!def) fail("UNKNOWN_PARAM", { param: k });
    if (def.scope !== scope) fail("SCOPE", { param: k });
    if (def.formula) fail("FORMULA_DRIVEN", { param: k });
    checkValue(p, fam, def, v, el);
  }
}
export function setParam(p, elId, key, v) {
  const el = element(p, elId); if (!el) fail("NO_ELEMENT", { id: elId });
  const fam = familyOf(p, el), def = defOf(fam, key);
  if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.scope !== "instance") fail("SCOPE", { param: key });
  if (def.readOnly) fail("READ_ONLY", { param: key });
  if (def.formula) fail("FORMULA_DRIVEN", { param: key });
  if (el.category === "wall" && key === "unconnectedHeight" && el.values.topConstraint) fail("READ_ONLY", { param: key });
  checkValue(p, fam, def, v, el);
  let geom = el.geom;
  // the roof's slope sets every slope-defining edge (behaviour-map.md §4, roof)
  if (el.category === "roof" && key === "slope") geom = { ...geom, edges: geom.edges.map(e => (e.definesSlope ? { ...e, slope: v } : e)) };
  p = putElement(p, { ...el, values: { ...el.values, [key]: v }, geom });
  // P2a: a level's Make plan view turned on makes its floor and ceiling plans, turned off removes them (our rule)
  if (el.category === "level" && key === "makePlan" && v !== el.values.makePlan) p = v ? VM.levelViews(p, el.id) : VM.dropLevelViews(p, el.id);
  return p;
}
export function setTypeParam(p, typeId, key, v) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  const def = defOf(x.fam, key);
  if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.scope !== "type") fail("SCOPE", { param: key });
  if (def.readOnly) fail("READ_ONLY", { param: key });
  if (def.formula) fail("FORMULA_DRIVEN", { param: key });
  checkValue(p, x.fam, def, v, null);
  return insertsFit(putType(p, { ...x.type, values: { ...x.type.values, [key]: v } }), typeId);
}
// a type change that leaves one of its doors, windows or openings wider than its wall is refused (our rule, as when one
// is placed: review P11)
function insertsFit(p, typeId) {
  for (const e of p.elements) {
    if (e.type !== typeId || !e.geom || !e.geom.host || e.geom.t === undefined || e.geom.view) continue;
    const w = element(p, e.geom.host); if (!w || !w.geom.a) continue;
    const L = wallLength(w), width = insertWidth(p, e);
    if (width > L + 1e-9) fail("WALL_TOO_SHORT", { length: L, width });
  }
  return p;
}
// wall/floor/ceiling/roof layers (behaviour-map.md §7): null when right, else the error code
export function layersProblem(p, layers) {
  if (!Array.isArray(layers) || !layers.length) return "LAYERS_NO_CORE";
  for (const l of layers) {
    if (!l || !LAYER_FUNCTIONS.includes(l.function)) return "LAYERS_FUNCTION";
    if (!material(p, l.material)) return "LAYERS_MATERIAL";
    if (typeof l.thickness !== "number" || !Number.isFinite(l.thickness) || l.thickness < 0) return "LAYERS_THIN";
    if (l.function === "membrane" ? l.thickness !== 0 : l.thickness < 0.4) return l.function === "membrane" ? "LAYERS_MEMBRANE" : "LAYERS_THIN";
  }
  const core = layers.map((l, i) => (l.core ? i : -1)).filter(i => i >= 0);
  if (!core.length) return "LAYERS_NO_CORE";
  if (core.at(-1) - core[0] + 1 !== core.length) return "LAYERS_CORE_SPLIT";
  if (core.some(i => !(layers[i].thickness > 0))) return "LAYERS_CORE_ZERO";
  // from the core outwards to each face the function may not come before the one nearer the core
  const rank = (l) => LAYER_FUNCTIONS.indexOf(l.function);
  for (const side of [layers.slice(0, core[0]).reverse(), layers.slice(core.at(-1) + 1)]) {
    let lo = Math.max(...core.map(i => rank(layers[i])).filter(r => r < 5), 0);
    for (const l of side) { if (l.function === "membrane") continue; if (rank(l) < lo) return "LAYERS_ORDER"; lo = rank(l); }
  }
  return null;
}
export function setLayers(p, typeId, layers) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  if (!LAYERED.has(x.fam.template)) fail("NO_LAYERS");
  const why = layersProblem(p, layers); if (why) fail(why);
  return putType(p, { ...x.type, layers: layers.map(l => ({ function: l.function, material: l.material, thickness: l.thickness, core: !!l.core })) });
}

// ---------- formulas and family parameters ----------
// (a formula may not use a value the kernel works out from the geometry: those are known only after the formulas)
export function formulaCtx(fam, def) {
  const by = new Map(fam.params.map(d => [d.key, d]));
  return { names: namesOf(fam), kindOf: (k) => by.get(k)?.kind, scopeOf: (k) => by.get(k)?.scope, derived: (k) => !!by.get(k)?.readOnly, scope: def.scope, self: def.key, kind: def.kind };
}
// every formula of a family checked as setFormula checks it: [[key, FormulaError]] (empty: fine)
export function formulaProblems(fam) {
  const out = [], ok = [];
  for (const d of fam.params) {
    if (!d.formula) continue;
    try { if (!DIM[d.kind]) throw new FormulaError("KIND", 0, 0, { kind: d.kind }); const c = compile(String(d.formula), formulaCtx(fam, d)); ok.push({ key: d.key, deps: c.deps }); }
    catch (e) { if (!(e instanceof FormulaError)) throw e; out.push([d.key, e]); }
  }
  for (const c of order(ok).cycles) out.push([c[0], new FormulaError("CYCLE", 0, 0, { path: c.join(" → "), cycle: c })]);
  return out;
}
export function setFormula(p, famId, key, text) {
  const fam = family(p, famId); if (!fam) fail("NO_FAMILY", { id: famId });
  if (fam.kind !== "loadable") fail("SYSTEM_FAMILY");
  const def = defOf(fam, key); if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.readOnly || !DIM[def.kind] || (def.builtin && !def.formulaOk)) fail("NO_FORMULA", { param: key });
  let next;
  if (text === null || String(text).trim() === "") { next = { ...def }; delete next.formula; }
  else {
    const c = compile(String(text), formulaCtx(fam, def));
    const defs = fam.params.filter(d => d.formula && d.key !== key).map(d => ({ key: d.key, deps: depsOf(parse(d.formula, { names: new Map(fam.params.map(x => [x.key, x.key])) })) }));
    defs.push({ key, deps: c.deps });
    const { cycles } = order(defs);
    if (cycles.length) throw new FormulaError("CYCLE", 0, String(text).length, { path: cycles[0].join(" → "), cycle: cycles[0] });
    next = { ...def, formula: c.canonical };
  }
  return putFamily(p, { ...fam, params: fam.params.map(d => (d.key === key ? next : d)) });
}
// the unit words of formulas ("2 m" is always two metres, never 2 times a parameter called m)
const UNIT_WORDS = new Set(["m", "cm", "mm", "deg"]);
// a name a user parameter may have: not empty, no operator signs, not a function or a yes/no word, not starting with a digit
export function paramNameProblem(fam, name) {
  const s = String(name ?? "").trim();
  if (!s) return "NAME_EMPTY";
  if (/[+\-*/^(),;<>="!°]/.test(s) || /^\d/.test(s) || RESERVED.has(s.toLocaleLowerCase("en")) || UNIT_WORDS.has(s.toLocaleLowerCase("en"))) return "NAME_INVALID";
  if (namesOf(fam).has(s)) return "NAME_TAKEN";
  return null;
}
export function addParamDef(p, famId, { name, kind, scope = "type", group = "other", formula = null, default: dflt } = {}) {
  const fam = family(p, famId); if (!fam) fail("NO_FAMILY", { id: famId });
  if (fam.kind !== "loadable") fail("SYSTEM_FAMILY");
  const s = String(name ?? "").trim(), why = paramNameProblem(fam, s); if (why) fail(why, { name: s });
  if (!USER_KINDS.includes(kind)) fail("KIND", { kind });
  if (scope !== "type" && scope !== "instance") fail("SCOPE", { scope });
  if (!GROUPS.includes(group)) fail("GROUP", { group });
  const def = { key: s, name: s, kind, scope, group, default: dflt === undefined ? defaultOf(kind) : dflt };
  if (!validValue({ ...def, nullable: kind === "material" }, def.default)) fail("KIND", { param: s, kind });
  if (kind === "material" && def.default !== null && !material(p, def.default)) fail("NO_MATERIAL", { id: def.default });
  p = putFamily(p, { ...fam, params: [...fam.params, def] });
  return formula ? setFormula(p, famId, s, formula) : p;
}
export function removeParamDef(p, famId, key) {
  const fam = family(p, famId); if (!fam) fail("NO_FAMILY", { id: famId });
  const def = defOf(fam, key); if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.builtin) fail("BUILTIN", { param: key });
  const pl = planOf(fam), users = [...pl.asts].filter(([k, ast]) => k !== key && depsOf(ast).has(key)).map(([k]) => k);
  if (users.length) fail("IN_USE", { list: users });
  const strip = (o) => { if (!o || !(key in o)) return o; const c = { ...o }; delete c[key]; return c; };
  p = putFamily(p, { ...fam, params: fam.params.filter(d => d.key !== key), types: fam.types.map(ty => (ty.values && key in ty.values ? { ...ty, values: strip(ty.values) } : ty)) });
  return putMany(p, instancesOfFamily(p, famId).filter(e => key in e.values).map(e => ({ ...e, values: strip(e.values) })));
}
const instancesOfFamily = (p, famId) => p.elements.filter(e => e.family === famId);

// ---------- types and families ----------
// a type's name is unique in its family, as shown in either language
function typeNameTaken(fam, name, except) {
  const s = String(name).trim();
  return fam.types.some(ty => ty.id !== except && (ty.name === s || LANGS.some(l => say(ty.name, l) === s)));
}
export function duplicateType(p, typeId, name) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (typeNameTaken(x.fam, s)) fail("NAME_TAKEN", { name: s });
  let id; [p, id] = take(p, "t");
  const copy = { id, name: s, values: { ...x.type.values } };
  if (x.type.layers) copy.layers = x.type.layers.map(l => ({ ...l }));
  const fam = family(p, x.fam.id), at = fam.types.findIndex(ty => ty.id === typeId);
  return [putFamily(p, { ...fam, types: [...fam.types.slice(0, at + 1), copy, ...fam.types.slice(at + 1)] }), id];
}
export function renameType(p, typeId, name) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (typeNameTaken(x.fam, s, typeId)) fail("NAME_TAKEN", { name: s });
  return putType(p, { ...x.type, name: s });
}
export function deleteType(p, typeId) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  const n = instancesOf(p, typeId).length; if (n) fail("IN_USE", { count: n });
  if (x.fam.types.length === 1) fail("LAST_TYPE");
  return putFamily(p, { ...x.fam, types: x.fam.types.filter(ty => ty.id !== typeId) });
}
export function changeType(p, elId, typeId) {
  const el = element(p, elId); if (!el) fail("NO_ELEMENT", { id: elId });
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  const from = familyOf(p, el);
  if (x.fam.id !== from.id && !(from.kind === "system" && x.fam.kind === "system" && x.fam.category === from.category && x.fam.template === from.template)) fail("WRONG_FAMILY");
  return putElement(p, { ...el, family: x.fam.id, type: typeId });
}
export function loadFamily(p, libId) {
  const had = p.families.find(f => f.libraryId === libId); if (had) return [p, had.id];
  const lib = byLibId(libId); if (!lib || lib.kind !== "loadable") fail("NO_LIBRARY", { id: libId });
  return install(p, lib);
}
export const library = () => LOADABLE.map(f => ({ libId: f.libId, category: f.category, name: f.name, types: f.types.map(t => t.name) }));
export function addMaterial(p, { name, color = "#cccccc" } = {}) {
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (p.materials.some(m => m.name === s || LANGS.some(l => say(m.name, l) === s))) fail("NAME_TAKEN", { name: s });
  if (!/^#[0-9a-f]{6}$/i.test(color)) fail("KIND", { param: "color" });
  let id; [p, id] = take(p, "m");
  return [{ ...p, materials: [...p.materials, { id, name: s, color }] }, id];
}

// a project material renamed, or duplicated under a new name with the same colour (the recommended way to make a
// material is to duplicate a similar one: lessons/07-rooms-materials/sources.md A56). Names unique in either language.
const materialNameTaken = (p, s, except) => p.materials.some(m => m.id !== except && (m.name === s || LANGS.some(l => say(m.name, l) === s)));
export function renameMaterial(p, id, name) {
  const m = material(p, id); if (!m) fail("NO_MATERIAL", { id });
  const s = String(name ?? "").trim(); if (!s) fail("NAME_EMPTY");
  if (materialNameTaken(p, s, id)) fail("NAME_TAKEN", { name: s });
  return { ...p, materials: p.materials.map(x => (x.id === id ? { ...x, name: s } : x)) };
}
export function duplicateMaterial(p, id, name) {
  const m = material(p, id); if (!m) fail("NO_MATERIAL", { id });
  return addMaterial(p, { name, color: m.color });
}
export function setMaterialColor(p, id, color) {
  const m = material(p, id); if (!m) fail("NO_MATERIAL", { id });
  if (!/^#[0-9a-f]{6}$/i.test(color)) fail("KIND", { param: "color" });
  return { ...p, materials: p.materials.map(x => (x.id === id ? { ...x, color } : x)) };
}
// a material parameter of a loadable family made an instance or a type parameter: the family's author
// chooses "Instance or Type" for a material parameter (lessons/07-rooms-materials/sources.md A55). The values move
// with it: to instance, every element takes its type's value; to type, every type takes the value of its first
// element (or keeps the default).
export function setParamScope(p, famId, key, scope) {
  const fam = family(p, famId); if (!fam) fail("NO_FAMILY", { id: famId });
  if (fam.kind !== "loadable") fail("SYSTEM_FAMILY");
  const def = defOf(fam, key); if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.kind !== "material") fail("KIND", { param: key, kind: def.kind });
  if (scope !== "type" && scope !== "instance") fail("SCOPE", { scope });
  if (def.scope === scope) return p;
  const els = instancesOfFamily(p, famId), strip = (o) => { if (!o || !(key in o)) return o; const c = { ...o }; delete c[key]; return c; };
  const params = fam.params.map(d => (d.key === key ? { ...d, scope } : d));
  if (scope === "instance") {
    const typeVal = new Map(fam.types.map(ty => [ty.id, ty.values && key in ty.values ? ty.values[key] : def.default]));
    p = putFamily(p, { ...fam, params, types: fam.types.map(ty => ({ ...ty, values: strip(ty.values) || {} })) });
    return putMany(p, els.map(e => ({ ...e, values: { ...e.values, [key]: typeVal.get(e.type) ?? null } })));
  }
  const first = new Map(); for (const e of els) if (!first.has(e.type) && e.values[key] != null) first.set(e.type, e.values[key]);
  p = putFamily(p, { ...fam, params, types: fam.types.map(ty => (first.has(ty.id) ? { ...ty, values: { ...ty.values, [key]: first.get(ty.id) } } : ty)) });
  return putMany(p, els.filter(e => key in e.values).map(e => ({ ...e, values: strip(e.values) })));
}

// ---------- levels and grids ----------
// the name after this one: 1 -> 2, A -> B, A1 -> A2, Z -> AA
export function nextName(s) {
  const m = /^(.*?)(\d+)$/.exec(s);
  if (m) { const n = String(Number(m[2]) + 1); return m[1] + (m[2].length > n.length ? n.padStart(m[2].length, "0") : n); }
  const c = /^(.*?)([A-Za-z])$/.exec(s);
  if (c) { const ch = c[2]; if (ch === "Z" || ch === "z") return c[1] + (ch === "Z" ? "AA" : "aa"); return c[1] + String.fromCharCode(ch.charCodeAt(0) + 1); }
  return s + " 2";
}
const freeName = (taken, s) => { while (taken.has(s)) s = nextName(s); return s; };
export function addLevel(p, { name, elevation = 0, buildingStory = true, makePlan = true, computationHeight = 0, lang, views = true } = {}) {
  const fam = systemFamily(p, "level"), taken = new Set(elementsOf(p, "level").map(l => l.values.name));
  const ls = levels(p), s = name === undefined ? freeName(taken, ls.length ? nextName(ls.at(-1).values.name) : "0") : String(name).trim();
  if (!s) fail("NAME_EMPTY");
  if (taken.has(s)) fail("NAME_TAKEN", { name: s });
  const values = { name: s, elevation, buildingStory, makePlan, computationHeight };
  checkValues(p, fam, values, null);
  let id; [p, id] = take(p, "e");
  p = { ...p, elements: [...p.elements, { id, category: "level", family: fam.id, type: fam.types[0].id, values, geom: {} }] };
  // P2a: a level with Make plan view gets its floor and ceiling plans (p2a-spec.md §3.1)
  if (makePlan && views) p = VM.levelViews(p, id, { lang });
  return [p, id];
}
// the elements that name a level in one of their level parameters
export function dependants(p, levelId) {
  return p.elements.filter(e => {
    if (e.id === levelId) return false;
    const fam = familyOf(p, e);
    return fam.params.some(d => d.kind === "level" && e.values[d.key] === levelId);
  }).map(e => e.id);
}
export function removeLevel(p, id) {
  const l = element(p, id); if (!l || l.category !== "level") fail("NO_LEVEL", { id });
  if (elementsOf(p, "level").length === 1) fail("LAST_LEVEL");
  const list = dependants(p, id); if (list.length) fail("IN_USE", { list });
  // P2a: its plans (and their annotations) go with it
  return VM.dropLevel({ ...p, elements: p.elements.filter(e => e.id !== id) }, id, l.values.elevation);
}
export function addGrid(p, { a, b, name } = {}) {
  if (!pt(a) || !pt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
  const grids = elementsOf(p, "grid"), taken = new Set(grids.map(g => g.values.name));
  const s = name === undefined ? freeName(taken, grids.length ? nextName(grids.at(-1).values.name) : "1") : String(name).trim();
  if (!s) fail("NAME_EMPTY");
  if (taken.has(s)) fail("NAME_TAKEN", { name: s });
  const fam = systemFamily(p, "grid");
  let id; [p, id] = take(p, "e");
  return [{ ...p, elements: [...p.elements, { id, category: "grid", family: fam.id, type: fam.types[0].id, values: { name: s }, geom: { a: a.slice(), b: b.slice() } }] }, id];
}

// ---------- placing ----------
const pt = (a) => Array.isArray(a) && a.length >= 2 && Number.isFinite(a[0]) && Number.isFinite(a[1]);
function typeFor(p, typeId, cats) {
  const x = index(p).type.get(typeId); if (!x) fail("NO_TYPE", { id: typeId });
  if (!cats.includes(x.fam.category)) fail("TYPE_CATEGORY", { want: cats.join("|"), got: x.fam.category });
  return x;
}
function levelFor(p, id) { const ls = levels(p); if (id === undefined || id === null) return ls[0].id; if (element(p, id)?.category !== "level") fail("NO_LEVEL", { id }); return id; }
const above = (p, levelId) => levels(p).find(l => l.values.elevation > elevationOf(p, levelId) + 1e-9) || null;
function place(p, x, category, values, geom) {
  checkValues(p, x.fam, values, null);
  let id; [p, id] = take(p, "e");
  return [{ ...p, elements: [...p.elements, { id, category, family: x.fam.id, type: x.type.id, values, geom }] }, id];
}
function sketch(loop) { const why = G.loopProblem(loop); if (why) fail(why); return G.ccw(loop.map(q => [q[0], q[1]])); }
// (O-T, behaviour-map §34 T4) bulge: a true arc wall (geom/arc.js), the signed distance from the chord's middle to the
// arc's middle, positive on the left of a → b; 0 or absent: straight
export function addWall(p, { type: ty = firstType(p, "wall"), a, b, level, values = {}, bulge = 0 } = {}) {
  const x = typeFor(p, ty, ["wall"]);
  if (!pt(a) || !pt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
  if (!Number.isFinite(bulge)) fail("KIND", { param: "bulge" });
  if (!sweepOk(a, b, bulge)) fail("ARC_SWEEP");
  return place(p, x, "wall", { baseConstraint: levelFor(p, level), ...values }, { a: [a[0], a[1]], b: [b[0], b[1]], flip: false, ...(Math.abs(bulge) >= 0.01 ? { bulge } : {}) });
}
// a wall's length along its location line (an arc's length for an arc wall); a door's t slid by d in the plan
export const wallLength = (w) => pathOf(w.geom).L;
const slideT = (w, t, d) => { if (!w.geom.bulge) return t + G.dot(d, G.unit(G.sub(w.geom.b, w.geom.a))); const P = pathOf(w.geom); return P.nearest(G.add(P.at(t), d)).t; };
export function addFloor(p, { type: ty = firstType(p, "floor"), loop, level, values = {} } = {}) {
  const x = typeFor(p, ty, ["floor"]);
  return place(p, x, "floor", { level: levelFor(p, level), ...values }, { loop: sketch(loop) });
}
export function addCeiling(p, { type: ty = firstType(p, "ceiling"), loop, level, values = {} } = {}) {
  const x = typeFor(p, ty, ["ceiling"]);
  return place(p, x, "ceiling", { level: levelFor(p, level), ...values }, { loop: sketch(loop) });
}
// a loop's edges for a footprint roof, each defining a slope (or not) with an overhang
export const edgesFromLoop = (loop, { definesSlope = true, slope = 30, overhang = 0 } = {}) => loop.map((a, i) => ({ a: a.slice(), b: loop[(i + 1) % loop.length].slice(), definesSlope, slope, overhang }));
export function addRoof(p, { type: ty = firstType(p, "roof"), edges, level, values = {} } = {}) {
  const x = typeFor(p, ty, ["roof"]);
  const list = roofEdges(edges), slope = values.slope ?? (list.find(e => e.definesSlope)?.slope ?? 30);
  return place(p, x, "roof", { baseLevel: levelFor(p, level), ...values, slope }, { edges: list });
}
// a footprint's edges checked and turned counter-clockwise; each slope in [0°, 90°)
function roofEdges(edges) {
  if (!Array.isArray(edges) || edges.length < 3) fail("SKETCH_OPEN");
  edges.forEach((e, i) => { if (!pt(e.a) || !pt(e.b) || G.dist(e.b, edges[(i + 1) % edges.length].a) > 0.5) fail("SKETCH_OPEN"); });
  const loop = edges.map(e => e.a), why = G.loopProblem(loop); if (why) fail(why);
  let list = edges.map(e => ({ a: [e.a[0], e.a[1]], b: [e.b[0], e.b[1]], definesSlope: !!e.definesSlope, slope: Number.isFinite(e.slope) ? e.slope : 30, overhang: Number.isFinite(e.overhang) ? e.overhang : 0 }));
  for (const e of list) if (!(e.slope >= 0 && e.slope < 90)) fail("RANGE", { param: "slope", range: "≥ 0, < 90" });
  if (G.area(loop) < 0) list = list.reverse().map(e => ({ ...e, a: e.b, b: e.a }));
  return list;
}
// the edges of a roof over picked walls (the walls' outer finish faces, or their outer core faces with extendToCore)
export function roofFromWalls(p, ev, { wallIds, overhang = 0, slope = 30, extendToCore = false } = {}) {
  const walls = (wallIds || []).map(id => element(p, id)); if (walls.length < 3 || walls.some(w => !w || w.category !== "wall")) fail("SKETCH_OPEN");
  if (walls.some(w => w.geom.bulge)) fail("ARC_WALL");   // (a roof's edges are straight)
  // the walls in a chain, each one's line along the face that looks out
  const chain = [walls[0]], left_ = walls.slice(1), near = (q, w) => G.dist(q, w.geom.a) < 1 || G.dist(q, w.geom.b) < 1;
  let end = walls[0].geom.b;
  while (left_.length) { const i = left_.findIndex(w => near(end, w)); if (i < 0) fail("SKETCH_OPEN"); const w = left_.splice(i, 1)[0]; chain.push(w); end = G.dist(end, w.geom.a) < 1 ? w.geom.b : w.geom.a; }
  const faces = chain.map(w => ev.faces(w.id));
  const lines = faces.map(f => (extendToCore ? f.coreExt : f.ext));
  // the loop's own turn: walls drawn either way round; the outer side is where the faces point away from the middle
  const n = lines.length, pts = lines.map((L, i) => { const P = lines[(i + n - 1) % n]; return G.lineX(P[0], G.sub(P[1], P[0]), L[0], G.sub(L[1], L[0])) || L[0]; });
  return edgesFromLoop(G.ccw(pts), { definesSlope: true, slope, overhang });
}
function hostFor(p, host) { const w = element(p, host); if (!w || w.category !== "wall") fail("NO_HOST", { id: host }); return w; }
function clampT(w, width, t) {
  const L = wallLength(w);
  if (width > L + 1e-9) fail("WALL_TOO_SHORT", { length: L, width });
  return Math.min(Math.max(Number.isFinite(t) ? t : L / 2, width / 2), L - width / 2);
}
function addInsert(p, cat, { type: ty, host, t: at, values = {} }) {
  const x = typeFor(p, ty, [cat]), w = hostFor(p, host);
  const width = values.width ?? typeValues(x.fam, x.type).values.width;
  // P2a (B): a new door or window takes the next unused number of its category as its mark (behaviour-map §19)
  const mark = values.mark === undefined ? nextMark(p, cat) : values.mark;
  return place(p, x, cat, { ...values, mark }, { host, t: clampT(w, width, at) });
}
// the next unused integer mark of a category: one more than the highest mark that is an integer
export function nextMark(p, cat, also = []) {
  const ns = [...elementsOf(p, cat).map(e => e.values.mark), ...also].map(Number).filter(n => Number.isInteger(n) && n >= 0);
  return String(ns.length ? Math.max(...ns) + 1 : 1);
}
export const addDoor = (p, o = {}) => addInsert(p, "door", o);
export const addWindow = (p, o = {}) => addInsert(p, "window", o);
export function addWallOpening(p, { host, t: at, values = {} } = {}) {
  const fam = systemFamily(p, "opening.wall"), x = { fam, type: fam.types[0] }, w = hostFor(p, host);
  const width = values.width ?? defOf(fam, "width").default;
  return place(p, x, "opening", { ...values }, { host, t: clampT(w, width, at) });
}
export function addShaft(p, { loop, values = {} } = {}) {
  const fam = systemFamily(p, "opening.shaft"), ls = levels(p);
  return place(p, { fam, type: fam.types[0] }, "opening", { baseConstraint: ls[0].id, topConstraint: ls.at(-1).id, ...values }, { loop: sketch(loop) });
}
function baseTop(p, level, values, keys = ["baseLevel", "topLevel", "topOffset"]) {
  const base = levelFor(p, level ?? values[keys[0]]), up = above(p, base);
  return { [keys[0]]: base, [keys[1]]: up ? up.id : base, ...(up ? {} : { [keys[2]]: 300 }) };
}
export function addColumn(p, { type: ty, at, level, values = {} } = {}) {
  const x = typeFor(p, ty, ["column"]); if (!pt(at)) fail("NO_POINT");
  return place(p, x, "column", { ...baseTop(p, level, values), ...values }, { at: [at[0], at[1]] });
}
export function addComponent(p, { type: ty, at, level, values = {} } = {}) {
  const x = typeFor(p, ty, ["component"]); if (!pt(at)) fail("NO_POINT");
  return place(p, x, "component", { level: levelFor(p, level), ...values }, { at: [at[0], at[1]] });
}
function addRun(p, cat, { type: ty = firstType(p, cat === "stair" ? "stair.straight" : "ramp.straight"), a, b, level, values = {} }) {
  const x = typeFor(p, ty, [cat]);
  if (!pt(a) || !pt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
  const base = levelFor(p, level ?? values.baseLevel), up = above(p, base);
  if (!up && !values.topLevel) fail("NO_LEVEL_ABOVE");
  return place(p, x, cat, { baseLevel: base, topLevel: up ? up.id : values.topLevel, ...values }, { a: [a[0], a[1]], b: [b[0], b[1]] });
}
export const addStair = (p, o = {}) => addRun(p, "stair", o);
export const addRamp = (p, o = {}) => addRun(p, "ramp", o);
export function addRailing(p, { type: ty = firstType(p, "railing.simple"), path, level, host, side = "right", values = {} } = {}) {
  const x = typeFor(p, ty, ["railing"]);
  if (host !== undefined) {
    const h = element(p, host); if (!h || (h.category !== "stair" && h.category !== "ramp")) fail("NO_HOST", { id: host });
    if (side !== "left" && side !== "right") fail("KIND", { param: "side" });
    return place(p, x, "railing", { level: h.values.baseLevel, ...values }, { host, side });
  }
  if (!Array.isArray(path) || path.length < 2 || !path.every(pt) || path.some((q, i) => i && G.dist(q, path[i - 1]) < 0.1)) fail("SKETCH_OPEN");
  return place(p, x, "railing", { level: levelFor(p, level), ...values }, { path: path.map(q => [q[0], q[1]]) });
}
// the next free room number: one more than the highest number that is a number
function nextNumber(p) { const ns = elementsOf(p, "room").map(r => Number(r.values.number)).filter(Number.isInteger); return String(ns.length ? Math.max(...ns) + 1 : 1); }
export function addRoom(p, { point, level, values = {} } = {}) {
  const fam = systemFamily(p, "room"); if (!pt(point)) fail("NO_POINT");
  const lv = levelFor(p, level), up = above(p, lv);
  const v = { level: lv, upperLimit: up ? up.id : lv, limitOffset: up ? 0 : 300, name: t("room.default"), number: nextNumber(p), ...values };
  if (elementsOf(p, "room").some(r => r.values.number === v.number)) fail("NUMBER_TAKEN", { number: v.number });
  const x = { fam, type: fam.types[0] };
  // (level is read-only afterwards; set here once)
  const { level: l0, ...rest } = v; checkValues(p, fam, rest, null);
  let id; [p, id] = take(p, "e");
  return [{ ...p, elements: [...p.elements, { id, category: "room", family: fam.id, type: x.type.id, values: { level: l0, ...rest }, geom: { point: [point[0], point[1]] } }] }, id];
}
export function addSeparation(p, { a, b, level } = {}) {
  const fam = systemFamily(p, "separation"); if (!pt(a) || !pt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
  return place(p, { fam, type: fam.types[0] }, "separation", { level: levelFor(p, level) }, { a: [a[0], a[1]], b: [b[0], b[1]] });
}

// ---------- editing ----------
function moveGeom(el, f, deg = 0) {
  const g = el.geom, out = { ...g };
  for (const k of ["a", "b", "at", "point"]) if (g[k]) out[k] = f(g[k]);
  if (g.loop) out.loop = g.loop.map(f);
  if (g.path) out.path = g.path.map(f);
  if (g.edges) out.edges = g.edges.map(e => ({ ...e, a: f(e.a), b: f(e.b) }));
  // P2a (B): annotation points (region loops, arc centres, leaders, a tag's elbow and free end)
  if (g.loops) out.loops = g.loops.map(l => l.map(f));
  if (g.c) out.c = f(g.c);
  for (const k of ["elbow", "end"]) if (g[k]) out[k] = f(g[k]);
  if (g.leaders) out.leaders = g.leaders.map(L => ({ ...L, pts: L.pts.map(f) }));
  return out;
}
const TURNS = new Set(["column", "component", "text", "detail", "modeltext"]);
const turned = (el, deg) => (deg && TURNS.has(el.category) && !(el.category === "detail" && el.geom.a) ? { ...el.values, rotation: (((el.values.rotation || 0) + deg) % 360 + 360) % 360 } : el.values);
// a selection with what goes with it: hosted elements of walls, railings of stairs and ramps
// (tags: annotations hosted by an element go with it when it is deleted, not when it is copied)
function withGuests(p, ids, tags = true) { const s = new Set(ids); for (const e of p.elements) if (e.geom?.host && s.has(e.geom.host) && (tags || !e.geom.view)) s.add(e.id); return s; }
function insertWidth(p, el) { const v = valuesOf(p, el); return v.width || 0; }
// a parameter set from the interface: a level's elevation is a move, so it ends through afterMove like the other moves
// (the constraint solver keeps a locked dimension to the level; the builders' notes, §15/§16)
export function setParamMoving(p, elId, key, v) {
  const q = setParam(p, elId, key, v), el = element(p, elId);
  return el && el.category === "level" && key === "elevation" && v !== el.values.elevation ? afterMove(q, p) : q;
}
// ---------- P2a: pins and the hook after a move (p2a-spec.md §2.6, §5.3, §6) ----------
// a pinned element refuses move, rotate, reshape and delete (behaviour-map §23); a column that moves with its grids and
// anything a level's elevation carries still move
export const isPinned = (el) => !!(el && el.pinned);
export function refusePinned(p, ids) {
  for (const id of ids) { const el = element(p, id); if (isPinned(el)) fail("PINNED", { list: [id] }); }
}
// what runs after every move of elements (engineer B's annot/constraints.js enforce registers here); each hook takes
// (p, prev) and returns p, or throws a ModelError to refuse the move
const AFTER = [];
export function registerAfterMove(fn) { if (!AFTER.includes(fn)) AFTER.push(fn); }
export function afterMove(p, prev) { for (const fn of AFTER) p = fn(p, prev); return p; }
export function move(p, ids, d) { refusePinned(p, ids); return afterMove(followGrids(p, moveOnly(p, ids, d), ids), p); }
// a move without the hooks (P2a, B: the constraint solver moves elements with it)
export const shift = (p, ids, d) => followGrids(p, moveOnly(p, ids, d), ids);
function moveOnly(p, ids, d) {
  const sel = new Set(ids), out = [];
  for (const id of sel) {
    const el = element(p, id); if (!el) fail("NO_ELEMENT", { id });
    if (el.category === "level") continue;
    if (el.geom.host && el.geom.t !== undefined) {
      if (sel.has(el.geom.host)) continue;                 // it goes with its wall
      const w = element(p, el.geom.host);
      out.push({ ...el, geom: { ...el.geom, t: clampT(w, insertWidth(p, el), slideT(w, el.geom.t, d)) } });
      continue;
    }
    if (el.geom.host && !el.geom.view) continue;           // a railing on a stair follows it (a tag moves itself)
    out.push({ ...el, geom: moveGeom(el, q => G.add(q, d)) });
  }
  return putMany(p, out);
}
export function rotate(p, ids, center, deg) { refusePinned(p, ids); return afterMove(followGrids(p, rotateOnly(p, ids, center, deg), ids), p); }
function rotateOnly(p, ids, center, deg) {
  const out = [];
  for (const id of new Set(ids)) {
    const el = element(p, id); if (!el) fail("NO_ELEMENT", { id });
    if (el.category === "level" || (el.geom.host && !el.geom.view)) continue;  // hosted elements turn with their host
    out.push({ ...el, values: turned(el, deg), geom: moveGeom(el, q => G.rot(q, center, deg)) });
  }
  return putMany(p, out);
}
// (P2b) the parts of a sheet that are never copied (review P2): a viewport would show its view twice (one view, one
// sheet), a title block would make a second one on its sheet, a placed schedule twice on one sheet is refused
export const SHEET_PARTS = new Set(["viewport", "titleblock", "schedview"]);
export function copy(p, ids, d) {
  if (ids.some(id => SHEET_PARTS.has(element(p, id)?.category))) fail("SHEET_PART_COPY");
  const all = withGuests(p, ids, false), map = new Map(), made = [];
  for (const id of all) if (element(p, id)?.category !== "level") { let nid; [p, nid] = take(p, "e"); map.set(id, nid); }
  const rooms = new Set(elementsOf(p, "room").map(r => r.values.number)), grids = new Set(elementsOf(p, "grid").map(g => g.values.name));
  for (const [id, nid] of map) {
    const el = element(p, id); let values = { ...el.values }, geom;
    if (el.geom.host && el.geom.t !== undefined && !map.has(el.geom.host)) { const w = element(p, el.geom.host); geom = { ...el.geom, t: clampT(w, insertWidth(p, el), slideT(w, el.geom.t, d)) }; }
    else if (el.geom.host && !el.geom.view) geom = { ...el.geom, host: map.get(el.geom.host) ?? el.geom.host };
    else geom = moveGeom(el, q => G.add(q, d));
    for (const k of ["attachTop", "attachBase"]) if (geom[k] && map.has(geom[k])) geom[k] = map.get(geom[k]);
    if (geom.attachTopAlso) geom.attachTopAlso = geom.attachTopAlso.map(x => map.get(x) ?? x);
    if (el.category === "room") { let n = String(values.number); n = /\d$/.test(n) ? n : n + "1"; while (rooms.has(n)) n = nextName(n); rooms.add(n); values.number = n; }
    if (el.category === "grid") { const n = freeName(grids, nextName(values.name)); grids.add(n); values.name = n; }
    // (a copied door or window takes the next number, behaviour-map §19; other marks are emptied)
    if ((el.category === "door" || el.category === "window") && values.mark !== undefined) values.mark = nextMark(p, el.category, made.filter(m => m.category === el.category).map(m => m.values.mark));
    else if (values.mark) values.mark = "";
    // (a copied dimension carries no constraint, so it shows no lock or EQ: our rule, review P5)
    if (el.category === "dimension") geom = unlockedDim(geom);
    const made1 = { ...el, id: nid, values, geom }; delete made1.pinned;   // (a copy is not pinned)
    made.push(made1);
  }
  return [{ ...p, elements: [...p.elements, ...made] }, ids.map(id => map.get(id)).filter(Boolean)];
}
export const unlockedDim = (g) => ({ ...g, locks: (g.locks || []).map(() => false), eq: false });
// (P2b) checks before a removal (sheets/revisions.js: a revision cloud of an issued revision is locked): fn(p, ids)
const BEFORE_REMOVE = [];
export function registerBeforeRemove(fn) { if (!BEFORE_REMOVE.includes(fn)) BEFORE_REMOVE.push(fn); }
// the same checks for removals that take elements with them (a sheet, a view: review P6)
export function checkRemovable(p, ids) { for (const fn of BEFORE_REMOVE) fn(p, ids); }
export function remove(p, ids, { unconstrain = false } = {}) {
  refusePinned(p, ids);
  for (const fn of BEFORE_REMOVE) fn(p, ids);
  const all = withGuests(p, ids);
  // P2a (B, p2a-spec.md §5.3): a dimension that carries a lock or an equality is removed only with its constraints
  // (unconstrain); dimensions lose the witness lines of removed elements and go when fewer than they need are left;
  // constraints naming a removed element go
  const cs = p.constraints || [];
  if (!unconstrain) { const held = [...all].filter(id => cs.some(c => c.dim === id)); if (held.length) fail("CONSTRAINED", { list: held }); }
  for (let grew = true; grew;) {
    grew = false;
    for (const e of p.elements) {
      if (e.category !== "dimension" || all.has(e.id)) continue;
      const left = e.geom.refs.filter(r => !all.has(r.el)).length, need = e.geom.kind === "radial" || e.geom.kind === "diameter" ? 1 : 2;
      if (left < need) { all.add(e.id); grew = true; }
    }
  }
  for (const id of all) {
    const el = element(p, id); if (!el) fail("NO_ELEMENT", { id });
    if (el.category === "level") {
      if (elementsOf(p, "level").filter(l => !all.has(l.id)).length === 0) fail("LAST_LEVEL");
      const left_ = dependants(p, id).filter(x => !all.has(x)); if (left_.length) fail("IN_USE", { list: left_ });
    }
  }
  const release = (e) => {
    if (e.category !== "wall" || !(topHosts(e).some(x => all.has(x)) || (e.geom.attachBase && all.has(e.geom.attachBase)))) return e;
    const g = { ...e.geom }, rest = topHosts(e).filter(x => !all.has(x)); delete g.attachTop; delete g.attachTopAlso;
    if (rest.length) g.attachTop = rest[0]; if (rest.length > 1) g.attachTopAlso = rest.slice(1);
    if (all.has(g.attachBase)) delete g.attachBase; return { ...e, geom: g };
  };
  const trim = (e) => {
    if (e.category !== "dimension" || !e.geom.refs.some(r => all.has(r.el))) return e;
    const keep = e.geom.refs.map((r, i) => !all.has(r.el));
    return { ...e, geom: { ...e.geom, refs: e.geom.refs.filter((_, i) => keep[i]), locks: (e.geom.locks || []).filter((_, i) => keep[i] && keep[i + 1]) } };
  };
  const constraints = cs.filter(c => !(c.dim && all.has(c.dim)) && !(c.refs || []).some(r => all.has(r.el)));
  // (an EQ whose constraint went with a removed reference is shown no more)
  const eqLeft = (e) => (e.category === "dimension" && e.geom.eq && !constraints.some(c => c.dim === e.id && c.kind === "eq") ? { ...e, geom: { ...e.geom, eq: false } } : e);
  return { ...p, elements: p.elements.filter(e => !all.has(e.id)).map(release).map(trim).map(eqLeft), constraints };
}
export function flip(p, id, which) {
  const el = element(p, id); if (!el) fail("NO_ELEMENT", { id });
  if (el.category === "wall") return putElement(p, { ...el, geom: { ...el.geom, flip: !el.geom.flip } });
  if (el.category === "door" || el.category === "window") {
    const key = which === "hand" ? "flipHand" : "flipFacing";
    if (!defOf(familyOf(p, el), key)) fail("UNKNOWN_PARAM", { param: key });
    return putElement(p, { ...el, values: { ...el.values, [key]: !valuesOf(p, el)[key] } });
  }
  fail("NO_FLIP");
}
export function pickNewHost(p, id, wallId, at) {
  const el = element(p, id); if (!el || el.geom.t === undefined) fail("NO_ELEMENT", { id });
  const w = hostFor(p, wallId);
  return putElement(p, { ...el, geom: { ...el.geom, host: wallId, t: clampT(w, insertWidth(p, el), at) } });
}
// (O-T, behaviour-map §34 U49) a wall's top may attach to several floors, ceilings and roofs: {add: true} adds the
// host to those it has (geom.attachTop the first, geom.attachTopAlso the others); where they overlap the wall the
// top follows the lowest of them, elsewhere its own top constraint ("only the overlapped part will attach"). The
// base takes one floor. detach(p, w, which) detaches them all; with a host id, that one only.
export const topHosts = (w) => (w.geom.attachTop ? [w.geom.attachTop, ...(w.geom.attachTopAlso || [])] : []);
export function attach(p, wallId, which, hostId, { add = false } = {}) {
  const w = element(p, wallId); if (!w || w.category !== "wall") fail("NO_ELEMENT", { id: wallId });
  const h = element(p, hostId), ok = which === "top" ? ["floor", "roof", "ceiling"] : ["floor"];
  if (which !== "top" && which !== "base") fail("KIND", { param: "which" });
  if (!h || !ok.includes(h.category)) fail("ATTACH_HOST", { id: hostId });
  if (which === "top" && add && w.geom.attachTop) {
    const list = topHosts(w); if (list.includes(hostId)) return p;
    return putElement(p, { ...w, geom: { ...w.geom, attachTopAlso: [...(w.geom.attachTopAlso || []), hostId] } });
  }
  const g = { ...w.geom, [which === "top" ? "attachTop" : "attachBase"]: hostId }; if (which === "top") delete g.attachTopAlso;
  return putElement(p, { ...w, geom: g });
}
export function detach(p, wallId, which, hostId) {
  const w = element(p, wallId); if (!w || w.category !== "wall") fail("NO_ELEMENT", { id: wallId });
  const g = { ...w.geom };
  if (which === "top" && hostId !== undefined) {
    const rest = topHosts(w).filter(x => x !== hostId); delete g.attachTop; delete g.attachTopAlso;
    if (rest.length) g.attachTop = rest[0]; if (rest.length > 1) g.attachTopAlso = rest.slice(1);
    return putElement(p, { ...w, geom: g });
  }
  delete g[which === "top" ? "attachTop" : "attachBase"]; if (which === "top") delete g.attachTopAlso;
  return putElement(p, { ...w, geom: g });
}
export const isHostedElement = isHosted;

// Moves With Grids (the verified behaviour, lessons/05-columns-edit/sources.md A42): after an
// edit from prev to next, a column with the parameter on that stood on grid lines which changed is put back on them:
// on two crossing grids, at their new crossing; on one grid, at the same place along it. Columns the edit itself
// moved (ids) are left where it put them.
const ON_GRID = 0.5;
function followGrids(prev, next, ids = []) {
  const moved = new Set(ids), changed = elementsOf(prev, "grid").filter(g => { const n = element(next, g.id); return n && (G.dist(n.geom.a, g.geom.a) > 1e-9 || G.dist(n.geom.b, g.geom.b) > 1e-9); });
  if (!changed.length) return next;
  const grids = elementsOf(prev, "grid").filter(g => element(next, g.id)), out = [];
  for (const c of elementsOf(next, "column")) {
    if (moved.has(c.id) || valuesOf(next, c).movesWithGrids === false) continue;
    const old = element(prev, c.id); if (!old || old.geom.at !== c.geom.at) continue;
    const at = c.geom.at, on = grids.filter(g => lineDist(at, g.geom.a, g.geom.b) < ON_GRID);
    if (!on.some(g => changed.includes(g))) continue;
    let q = null;
    const two = on.length >= 2 && on.slice(1).find(g => Math.abs(G.crs(G.unit(G.sub(g.geom.b, g.geom.a)), G.unit(G.sub(on[0].geom.b, on[0].geom.a)))) > 1e-6);
    if (two) { const A = element(next, on[0].id).geom, B = element(next, two.id).geom; q = G.lineX(A.a, G.sub(A.b, A.a), B.a, G.sub(B.b, B.a)); }
    else { const g = on.find(x => changed.includes(x)), n = element(next, g.id).geom, L = G.dist(g.geom.a, g.geom.b), s = G.dot(G.sub(at, g.geom.a), G.unit(G.sub(g.geom.b, g.geom.a))) / L; q = G.lerp(n.a, n.b, s); }
    if (q && pt(q)) out.push({ ...c, geom: { ...c.geom, at: [q[0], q[1]] } });
  }
  return out.length ? putMany(next, out) : next;
}
const lineDist = (q, a, b) => Math.abs(G.crs(G.unit(G.sub(b, a)), G.sub(q, a)));

// ---------- changing a shape after placing ----------
// one edge of a footprint roof: whether it defines a slope, its slope, its overhang (behaviour-map.md §4, roof).
// The roof's Slope parameter then shows the first slope-defining edge's slope.
export function setRoofEdge(p, id, i, change = {}) {
  const el = element(p, id); if (!el || el.category !== "roof") fail("NO_ELEMENT", { id });
  const e = el.geom.edges[i]; if (!e) fail("NO_EDGE", { i });
  const next = { ...e };
  if (change.definesSlope !== undefined) next.definesSlope = !!change.definesSlope;
  if (change.slope !== undefined) { if (!(Number.isFinite(change.slope) && change.slope >= 0 && change.slope < 90)) fail("RANGE", { param: "slope", range: "≥ 0, < 90" }); next.slope = change.slope; }
  if (change.overhang !== undefined) { if (!Number.isFinite(change.overhang)) fail("KIND", { param: "overhang" }); next.overhang = change.overhang; }
  const edges = el.geom.edges.map((x, j) => (j === i ? next : x)), first = edges.find(x => x.definesSlope);
  return putElement(p, { ...el, values: first ? { ...el.values, slope: first.slope } : el.values, geom: { ...el.geom, edges } });
}
// ---------- O-T: straight pieces made one arc wall (behaviour-map §34 T4) ----------
// Before the tool kept arcs, the Arc box drew a curved wall as a chain of short straight walls; a file from then
// opens as it was. joinArc makes such a chain one true arc wall: the walls end to end in an open chain, of one type
// with the same instance values, every corner on one circle (to ARC_TOL cm) and turning one way. The first wall
// keeps its id and becomes the arc; the doors and windows of the others move onto it, where they were in the plan;
// the others are deleted (a dimension to them loses that reference).
const ARC_TOL = 0.5;
export function joinArc(p, ids) {
  const walls = [...new Set(ids)].map(id => element(p, id));
  if (walls.length < 2 || walls.some(w => !w || w.category !== "wall")) fail("ARC_JOIN_CHAIN");
  refusePinned(p, walls.map(w => w.id));
  if (walls.some(w => w.type !== walls[0].type || JSON.stringify({ ...w.values, mark: "" }) !== JSON.stringify({ ...walls[0].values, mark: "" }) || w.geom.bulge || !!w.geom.flip !== !!walls[0].geom.flip)) fail("ARC_JOIN_MIXED");
  // the chain, from the end that meets no other wall of the set
  const meets = (q, w) => G.dist(q, w.geom.a) < 1 || G.dist(q, w.geom.b) < 1, ends = walls.filter(w => !walls.some(o => o !== w && meets(w.geom.a, o)));
  if (ends.length !== 1) fail("ARC_JOIN_CHAIN");
  const cur = ends[0];
  const chain = [cur], pts = [cur.geom.a, cur.geom.b], rev = [false];
  while (chain.length < walls.length) {
    const q = pts.at(-1), nx = walls.filter(w => !chain.includes(w) && meets(q, w));
    if (nx.length !== 1) fail("ARC_JOIN_CHAIN");
    const w = nx[0], back = G.dist(q, w.geom.b) < 1; chain.push(w); rev.push(back); pts.push(back ? w.geom.a : w.geom.b);
  }
  // (one direction for the walls: a piece drawn the other way round would turn its outer face in)
  if (rev.some(r => r !== rev[0])) fail("ARC_JOIN_MIXED");
  const first = pts[0], last = pts.at(-1), midPt = pts[Math.floor(pts.length / 2)];
  const bulge = bulgeOf(first, last, midPt), A = bulge === null ? null : arcOf(first, last, bulge);
  if (!A || pts.some(q => Math.abs(G.dist(q, A.c) - A.R) > ARC_TOL)) fail("ARC_JOIN_CIRCLE");
  if (!sweepOk(first, last, bulge)) fail("ARC_SWEEP");
  // (the corners in order round the circle, one way)
  const ang = pts.map(q => { let k = (Math.atan2(q[1] - A.c[1], q[0] - A.c[0]) - A.th0) * A.dir; k = ((k % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return k; });
  ang[ang.length - 1] = A.sweep;
  if (ang.some((k, i) => i && k <= ang[i - 1] + 1e-9)) fail("ARC_JOIN_CIRCLE");
  const keep = chain[0], prev = p;
  // the doors and windows: their plan places now, then onto the arc
  const arcWall = { ...keep, geom: { ...keep.geom, a: [first[0], first[1]], b: [last[0], last[1]], bulge } }, P = pathOf(arcWall.geom), guests = [];
  for (const w of chain) for (const h of hostedBy(p, w.id).filter(x => x.geom.t !== undefined)) guests.push({ ...h, geom: { ...h.geom, host: keep.id, t: P.nearest(pathOf(w.geom).at(h.geom.t)).t } });
  p = putMany(p, [arcWall, ...guests]);
  p = remove(p, chain.slice(1).map(w => w.id), { unconstrain: true });
  return afterMove(p, prev);
}
function bulgeOf(a, b, q) {
  const d = G.dist(a, b); if (d < 1) return null;
  const s = G.crs(G.sub(b, a), G.sub(q, a)); if (Math.abs(s) / d < 1e-6) return null;
  const ax = a[0], ay = a[1], bx = b[0], by = b[1], cx = q[0], cy = q[1], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
  const c = [(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D], R = G.dist(c, a);
  const k = G.dot(G.sub(c, G.lerp(a, b, 0.5)), G.left(G.unit(G.sub(b, a))));
  return s > 0 ? k + R : k - R;
}
// ---------- O-T: walls that keep their joins when they move (behaviour-map §34 U30) ----------
// A wall dragged in the plan whose end is joined to a wall that is not selected moves only at right angles to itself
// ("movement is constrained to a direction perpendicular to the selected wall", the help page §34 cites), so that
// the join holds: each joined end slides along the other wall's line and an end-joined (L) wall's end follows it;
// free (Shift held) lifts the limit: the wall moves as dragged and the L-joined ends follow it (our rule).
// moveJoined is the Move tool without Disjoin: the moved walls' unselected neighbours keep their joins in the same
// way (an L-joined end goes with the moved end, a T-joined end stretches along its own line to the moved wall).
const JOIN_TOL = 1;
function wallJoins(p, w, skip) {
  const out = [];
  for (const o of elementsOf(p, "wall")) {
    if (o.id === w.id || skip.has(o.id)) continue;
    for (const [mine, E] of [["a", w.geom.a], ["b", w.geom.b]]) {
      if (G.dist(E, o.geom.a) < JOIN_TOL) out.push({ kind: "L", mine, other: o, end: "a" });
      else if (G.dist(E, o.geom.b) < JOIN_TOL) out.push({ kind: "L", mine, other: o, end: "b" });
      else if (pathOf(o.geom).nearest(E).d < JOIN_TOL) out.push({ kind: "T", mine, other: o });
    }
    // (the other wall's end on this wall's middle: it is joined to this one)
    const mine = pathOf(w.geom);
    for (const end of ["a", "b"]) { const P = o.geom[end]; if (G.dist(P, w.geom.a) >= JOIN_TOL && G.dist(P, w.geom.b) >= JOIN_TOL && mine.nearest(P).d < JOIN_TOL) out.push({ kind: "onMe", other: o, end }); }
  }
  return out;
}
// a wall whose ends become a1 and b1. A straight wall's doors and windows are kept where they are in the plan. An arc
// wall keeps its turn (its bulge grows or shrinks with the chord, so the new arc is the old one moved, turned and
// scaled) and its doors and windows keep their share of its length: a move carries them along (our rule)
function wallTo(p, w, a1, b1) {
  if (G.dist(a1, b1) < 1) fail("TOO_SHORT");
  const g = w.geom, a0 = g.a, geom = { ...g, a: [a1[0], a1[1]], b: [b1[0], b1[1]] };
  if (g.bulge) geom.bulge = g.bulge * G.dist(a1, b1) / G.dist(a0, g.b);
  const nw = { ...w, geom }, hosted = hostedBy(p, w.id).filter(h => h.geom.t !== undefined);
  let tOf;
  if (g.bulge) { const k = pathOf(geom).L / pathOf(g).L; tOf = (t) => t * k; }
  else { const u0 = G.unit(G.sub(g.b, a0)), u1 = G.unit(G.sub(b1, a1)); tOf = (t) => G.dot(G.sub(G.add(a0, G.mul(u0, t)), a1), u1); }
  const guests = hosted.map(h => ({ ...h, geom: { ...h.geom, t: clampT(nw, insertWidth(p, h), tOf(h.geom.t)) } }));
  return putMany(p, [nw, ...guests]);
}
const lineCross = (p0, d0, p1, d1) => { const x = G.lineX(p0, d0, p1, d1); return x && x.every(Number.isFinite) ? x : null; };
export function dragWall(p, id, d, { free = false } = {}) {
  const w = element(p, id); if (!w || w.category !== "wall") fail("NO_ELEMENT", { id });
  if (!pt(d)) fail("NO_POINT");
  const J = wallJoins(p, w, new Set([id])), ends = J.filter(j => j.kind !== "onMe");
  refusePinned(p, [id, ...ends.map(j => j.other.id)]);
  const u = G.unit(G.sub(w.geom.b, w.geom.a)), n = G.left(u);
  if (w.geom.bulge) free = true;   // (an arc wall has no one direction across it: it moves as dragged, our rule)
  const dd = ends.length && !free ? G.mul(n, G.dot(d, n)) : d;
  if (G.len(dd) < 1e-9) return p;
  let a1 = G.add(w.geom.a, dd), b1 = G.add(w.geom.b, dd);
  const prev = p, follow = [];
  for (const j of ends) {
    const E1 = j.mine === "a" ? a1 : b1, od = G.sub(j.other.geom.b, j.other.geom.a);
    // (held: the end slides along the other wall's line; free: it goes where it is dragged)
    const x = !free && Math.abs(G.crs(u, G.unit(od))) > 1e-6 ? lineCross(E1, u, j.other.geom.a, od) : null, at = x || E1;
    if (j.mine === "a") a1 = at; else b1 = at;
    if (j.kind === "L") follow.push([j.other.id, j.end, at]);
  }
  p = wallTo(p, w, a1, b1);
  for (const [oid, end, at] of follow) { const o = element(p, oid); p = wallTo(p, o, end === "a" ? at : o.geom.a, end === "b" ? at : o.geom.b); }
  return afterMove(followGrids(prev, p), prev);
}
export function moveJoined(p, ids, d) {
  const prev = p, sel = new Set(ids), before = new Map(ids.map(i => [i, element(p, i)]).filter(x => x[1] && x[1].category === "wall"));
  // the neighbours to keep, found before the move
  const keep = [];
  // (a pinned neighbour stays where it is and its join is not kept: the move goes ahead as a plain move would, our
  // rule; dragging one wall by its control still refuses a pinned neighbour, since the drag is limited by the join)
  for (const w of before.values()) for (const j of wallJoins(p, w, sel)) if (!isPinned(j.other)) keep.push({ ...j, w });
  p = move(p, ids, d);
  for (const k of keep) {
    const o = element(p, k.other.id), w1 = element(p, k.w.id); if (!o || !w1) continue;
    if (k.kind === "L") { const E = G.add(k.w.geom[k.mine], d); p = wallTo(p, o, k.end === "a" ? E : o.geom.a, k.end === "b" ? E : o.geom.b); }
    else if (k.kind === "onMe") {
      // (the other wall's end on the moved wall: it stretches along its own line to the moved wall's line)
      const P1 = pathOf(w1.geom), near = P1.nearest(G.add(o.geom[k.end], d)), od = G.sub(o.geom.b, o.geom.a), x = lineCross(o.geom[k.end], od, near.q, P1.u(near.t));
      if (x) p = wallTo(p, o, k.end === "a" ? x : o.geom.a, k.end === "b" ? x : o.geom.b);
    }
  }
  return afterMove(p, prev);
}
// a placed element's shape given again, checked as when it was placed; what it hosts stays on it:
//   wall, stair, ramp, separation, grid: {a, b}; floor, ceiling, shaft: {loop}; roof: {edges} (or {loop}: the
//   loop's points with the old edges' settings where the count is the same); sketched railing: {path};
//   column, component: {at}; room: {point}; door, window, wall opening: {t} (centre from the wall's start)
// Columns whose "Moves With Grids" is on follow the grids they stand on (followGrids).
export function reshape(p, id, shape = {}) { refusePinned(p, [id]); return afterMove(followGrids(p, reshapeOne(p, id, shape)), p); }
// P2a (B): how an annotation category takes a new shape (annot/model.js registers text, tags, dimensions, detail
// items): fn(p, el, shape) -> p
const RESHAPE = new Map();
export function registerReshape(category, fn) { RESHAPE.set(category, fn); }
function reshapeOne(p, id, shape = {}) {
  const el = element(p, id); if (!el) fail("NO_ELEMENT", { id });
  const g = el.geom, c = el.category;
  if (RESHAPE.has(c)) return RESHAPE.get(c)(p, el, shape);
  if (["wall", "stair", "ramp", "separation", "grid"].includes(c)) {
    const a = shape.a ?? g.a, b = shape.b ?? g.b;
    if (!pt(a) || !pt(b) || G.dist(a, b) < 1) fail("TOO_SHORT");
    const out = { ...el, geom: { ...g, a: [a[0], a[1]], b: [b[0], b[1]] } };
    // (a wall's arc: shape.bulge, 0 makes it straight)
    if (c === "wall" && shape.bulge !== undefined) { if (!Number.isFinite(shape.bulge)) fail("KIND", { param: "bulge" }); if (Math.abs(shape.bulge) >= 0.01) out.geom.bulge = shape.bulge; else delete out.geom.bulge; }
    // (an end dragged towards the other keeps the bulge: the arc turns more, up to MAX_SWEEP)
    if (c === "wall" && out.geom.bulge && !sweepOk(out.geom.a, out.geom.b, out.geom.bulge)) fail("ARC_SWEEP");
    if (c !== "wall") return putElement(p, out);
    p = putElement(p, out);
    return putMany(p, hostedBy(p, id).filter(h => h.geom.t !== undefined).map(h => ({ ...h, geom: { ...h.geom, t: clampT(out, insertWidth(p, h), h.geom.t) } })));
  }
  if (c === "floor" || c === "ceiling" || (c === "opening" && g.loop)) return putElement(p, { ...el, geom: { ...g, loop: sketch(shape.loop) } });
  if (c === "roof") {
    let edges = shape.edges;
    if (!edges && shape.loop) {
      const loop = shape.loop, same = loop.length === g.edges.length;
      edges = loop.map((a, i) => ({ ...(same ? g.edges[i] : { definesSlope: true, slope: el.values.slope ?? 30, overhang: g.edges[0]?.overhang ?? 0 }), a, b: loop[(i + 1) % loop.length] }));
    }
    const list = roofEdges(edges), first = list.find(x => x.definesSlope);
    return putElement(p, { ...el, values: first ? { ...el.values, slope: first.slope } : el.values, geom: { ...g, edges: list } });
  }
  if (c === "railing" && !g.host) {
    const path = shape.path;
    if (!Array.isArray(path) || path.length < 2 || !path.every(pt) || path.some((q, i) => i && G.dist(q, path[i - 1]) < 0.1)) fail("SKETCH_OPEN");
    return putElement(p, { ...el, geom: { ...g, path: path.map(q => [q[0], q[1]]) } });
  }
  // a door, window or wall opening: its centre's distance from the wall's start, along the wall (kept inside it)
  if (g.host && g.t !== undefined) {
    if (!Number.isFinite(shape.t)) fail("KIND", { param: "t" });
    const w = element(p, g.host), L = wallLength(w), wd = insertWidth(p, el);
    if (shape.t < wd / 2 - 1e-9 || shape.t > L - wd / 2 + 1e-9) fail("RANGE", { param: "t", range: "≥ " + wd / 2 + ", ≤ " + Math.round((L - wd / 2) * 100) / 100 });
    return putElement(p, { ...el, geom: { ...g, t: shape.t } });
  }
  if (c === "column" || c === "component") { if (!pt(shape.at)) fail("NO_POINT"); return putElement(p, { ...el, geom: { ...g, at: [shape.at[0], shape.at[1]] } }); }
  if (c === "room") { if (!pt(shape.point)) fail("NO_POINT"); return putElement(p, { ...el, geom: { ...g, point: [shape.point[0], shape.point[1]] } }); }
  fail("NO_RESHAPE");
}
// the closed loop of room-bounding walls around a point on a level, for a ceiling placed automatically
// walls only: a room separation line does not stop an automatic ceiling (sources: lesson 02 A3)
export function autoCeilingLoop(p, ev, { level, point } = {}) { const r = ev.wallBoundaryAt(level, point); return r ? r.loop.map(q => q.slice()) : null; }
