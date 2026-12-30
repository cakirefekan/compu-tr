// The project file (p1-spec.md §6): the project object as JSON, keys sorted, one space of indent. Derived values
// (areas, volumes, heights worked out) are never stored: evaluate.js makes them again.
//   toJSON(p) -> text; fromJSON(text) -> project (throws FileError NOT_JSON | NOT_OURS | TOO_NEW | INVALID)
//   migrate(obj) -> obj at VERSION; validate(obj) -> [[path, why], ...] (empty: fine)
// Version 2 (P2a, p2a-spec.md §10): views, view templates, schedules and constraints; room tags are elements; doors
// and windows carry marks. A version-1 file is migrated (MIGRATIONS[1]), then validated.
// Version 3 (P2b, p2b-spec.md §10; lesson 17 adds two optional parts, a sheet's state and the journal): sheets, project information, revisions and their settings, saved sheet sets; title
// blocks, viewports, placed schedules and revision clouds are elements. A version-2 file gets them empty (one
// revision); a version-1 file goes through both steps.
import * as M from "./model.js";
import { CATEGORIES, layersProblem, formulaProblems } from "./model.js";
import { TEMPLATES, validValue, inRange, KINDS, LAYERED } from "./params.js";
import * as VM from "./views/model.js";
import * as ST from "./sheets/states.js";
import { evaluate } from "./evaluate.js";

export const VERSION = 3;
export const FORMAT = "compu-bim";
export class FileError extends Error {
  constructor(code, args = {}) { super(code + (args.path ? " at " + args.path + ": " + args.why : "")); this.name = "FileError"; this.code = code; this.key = "err.file." + code; this.args = args; }
}
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sorted(x[k])])) : x);
export const toJSON = (p) => JSON.stringify(sorted(p), null, 1) + "\n";

// one step per version: MIGRATIONS[n] takes a version n object to n + 1
export const MIGRATIONS = {
  // 1 -> 2 (p2a-spec.md §10): views for every level that makes plans, four elevations round the model (+3 m), the
  // default 3D view; a room tag in its level's floor plan for each room whose tag was on (the room's tag parameter
  // goes); doors and windows without a mark get the next numbers of their category, in element order
  1: (o) => {
    let p = { ...o, views: [], templates: [], schedules: [], constraints: [] };
    if (!Array.isArray(p.elements) || !Array.isArray(p.families)) return { ...p, version: 2 };
    const tagOn = new Map();
    for (const e of p.elements) if (e.category === "room" && e.values) tagOn.set(e.id, e.values.tag !== false);
    p = { ...p,
      families: p.families.map(f => (f.template === "room" && Array.isArray(f.params) ? { ...f, params: f.params.filter(d => d.key !== "tag"), types: (f.types || []).map(ty => (ty.values && "tag" in ty.values ? { ...ty, values: strip(ty.values, "tag") } : ty)) } : f)),
      elements: p.elements.map(e => (e.category === "room" && e.values && "tag" in e.values ? { ...e, values: strip(e.values, "tag") } : e)) };
    try {
      for (const l of M.levels(p)) if (l.values.makePlan !== false) p = VM.levelViews(p, l.id);
      const box = VM.modelBox(p, evaluate(p));
      p = VM.fourElevations(p, box ? box.lo : [0, 0], box ? box.hi : [1000, 1000]);
      [p] = VM.add3D(p);
      // (the door, window and room tags a new project loads, so that a migrated file tags as a new one does)
      for (const lib of ["tag.door", "tag.window", "tag.room"]) if (!p.families.some(f => f.libraryId === lib)) [p] = M.loadFamily(p, lib);
      for (const r of p.elements.filter(e => e.category === "room")) {
        if (!tagOn.get(r.id)) continue;
        const plan = VM.views(p).find(v => v.kind === "plan" && v.level === r.values.level && !v.primary);
        if (plan && r.geom && Array.isArray(r.geom.point)) [p] = VM.placeTag(p, { view: plan.id, host: r.id, at: r.geom.point });
      }
    } catch (e) { if (!(e instanceof M.ModelError)) throw e; }   // a broken file: validate() says what is wrong
    for (const cat of ["door", "window"]) {
      const used = new Set(p.elements.filter(e => e.category === cat && e.values && e.values.mark).map(e => String(e.values.mark)));
      let n = 0;
      p = { ...p, elements: p.elements.map(e => {
        if (e.category !== cat || !e.values || e.values.mark) return e;
        do n++; while (used.has(String(n)));
        used.add(String(n));
        return { ...e, values: { ...e.values, mark: String(n) } };
      }) };
    }
    return { ...p, version: 2 };
  },
};
MIGRATIONS[2] = (o) => M.withSheetData({ ...o, next: Number.isInteger(o.next) ? o.next : 1 });
const strip = (o, key) => { const c = { ...o }; delete c[key]; return c; };
export function migrate(obj) {
  let o = obj;
  while (o.version < VERSION) { const step = MIGRATIONS[o.version]; if (!step) throw new FileError("INVALID", { path: "version", why: "no migration from " + o.version }); o = step(o); }
  return o;
}
export function fromJSON(text) {
  let o; try { o = JSON.parse(text); } catch { throw new FileError("NOT_JSON"); }
  if (!o || typeof o !== "object" || o.format !== FORMAT) throw new FileError("NOT_OURS");
  if (!Number.isInteger(o.version) || o.version < 1) throw new FileError("INVALID", { path: "version", why: "not a version" });
  if (o.version > VERSION) throw new FileError("TOO_NEW", { version: o.version });
  o = migrate(o);
  const bad = validate(o);
  if (bad.length) throw new FileError("INVALID", { path: bad[0][0], why: bad[0][1], all: bad });
  return o;
}

const isPt = (a) => Array.isArray(a) && a.length === 2 && a.every(Number.isFinite);
export function validate(o) {
  const out = [], bad = (path, why) => out.push([path, why]);
  if (typeof o.guid !== "string" || !o.guid) bad("guid", "missing");
  if (typeof o.name !== "string") bad("name", "not text");
  if (!o.units || !["m", "cm", "mm"].includes(o.units.length)) bad("units.length", "unknown unit");
  if (!Number.isInteger(o.next) || o.next < 1) bad("next", "not a counter");
  for (const k of ["materials", "families", "elements"]) if (!Array.isArray(o[k])) { bad(k, "not a list"); return out; }
  const ids = new Set(), seen = (path, id) => { if (typeof id !== "string" || !id) bad(path, "no id"); else if (ids.has(id)) bad(path, "id used twice: " + id); else ids.add(id); const n = Number(String(id).slice(1)); if (Number.isInteger(n) && n >= o.next) bad(path, "id beyond next: " + id); };
  const mats = new Set(), levelRefs = [];
  o.materials.forEach((m, i) => { seen(`materials[${i}].id`, m.id); mats.add(m.id); if (typeof m.name !== "string" || !m.name) bad(`materials[${i}].name`, "missing"); if (!/^#[0-9a-f]{6}$/i.test(m.color || "")) bad(`materials[${i}].color`, "not a colour"); });
  const fams = new Map(), types = new Map();
  o.families.forEach((f, i) => {
    const at = `families[${i}]`; seen(at + ".id", f.id); fams.set(f.id, f);
    if (!CATEGORIES.includes(f.category)) bad(at + ".category", "unknown: " + f.category);
    if (f.kind !== "system" && f.kind !== "loadable") bad(at + ".kind", "unknown");
    if (!TEMPLATES.includes(f.template)) bad(at + ".template", "unknown: " + f.template);
    if (!Array.isArray(f.params)) { bad(at + ".params", "not a list"); return; }
    const keys = new Set();
    f.params.forEach((d, j) => { if (!d || typeof d.key !== "string" || keys.has(d.key)) bad(`${at}.params[${j}].key`, "missing or twice"); keys.add(d.key); if (!KINDS.includes(d.kind)) bad(`${at}.params[${j}].kind`, "unknown"); if (d.scope !== "type" && d.scope !== "instance") bad(`${at}.params[${j}].scope`, "unknown"); });
    // every formula as the model would have taken it (one it would refuse is never run silently)
    if (f.params.every(d => d && typeof d.key === "string")) {
      f.params.forEach((d, j) => { if (d.formula !== undefined && typeof d.formula !== "string") bad(`${at}.params[${j}].formula`, "not text"); });
      if (f.params.every(d => d.formula === undefined || typeof d.formula === "string")) for (const [k, e] of formulaProblems(f)) bad(`${at}.params[${f.params.findIndex(d => d.key === k)}].formula`, "formula: " + e.code);
    }
    if (!Array.isArray(f.types) || !f.types.length) { bad(at + ".types", "none"); return; }
    f.types.forEach((ty, j) => {
      const tat = `${at}.types[${j}]`; seen(tat + ".id", ty.id); types.set(ty.id, f);
      if (typeof ty.name !== "string" || !ty.name) bad(tat + ".name", "missing");
      values(tat + ".values", f, ty.values, "type");
      if (LAYERED.has(f.template)) { const why = layersProblem(o, ty.layers); if (why) bad(tat + ".layers", why); }
    });
  });
  function values(path, f, v, scope) {
    if (!v || typeof v !== "object") { bad(path, "not an object"); return; }
    for (const [k, x] of Object.entries(v)) {
      const d = f.params?.find(q => q.key === k);
      if (!d) { bad(path + "." + k, "unknown parameter"); continue; }
      if (d.scope !== scope) bad(path + "." + k, "wrong scope");
      if (!validValue(d, x)) bad(path + "." + k, "wrong kind");
      else if (!inRange(d, x)) bad(path + "." + k, "out of range");
      if (d.kind === "material" && x !== null && !mats.has(x)) bad(path + "." + k, "no such material");
      if (d.kind === "level" && x !== null) levelRefs.push([path + "." + k, x]);
    }
  }
  const els = new Map();
  o.elements.forEach((e, i) => { seen(`elements[${i}].id`, e.id); els.set(e.id, e); });
  o.elements.forEach((e, i) => {
    const at = `elements[${i}]`, f = fams.get(e.family);
    if (!f) { bad(at + ".family", "no such family"); return; }
    if (f.category !== e.category) bad(at + ".category", "not the family's");
    if (types.get(e.type) !== f) bad(at + ".type", "not a type of its family");
    values(at + ".values", f, e.values, "instance");
    const g = e.geom; if (!g || typeof g !== "object") { bad(at + ".geom", "missing"); return; }
    if (["wall", "stair", "ramp", "separation", "grid"].includes(e.category) && (!isPt(g.a) || !isPt(g.b))) bad(at + ".geom", "needs a and b");
    if (g.loop && !(Array.isArray(g.loop) && g.loop.length >= 3 && g.loop.every(isPt))) bad(at + ".geom.loop", "not a loop");
    if (["floor", "ceiling"].includes(e.category) && !g.loop) bad(at + ".geom.loop", "missing");
    if (e.category === "roof" && !(Array.isArray(g.edges) && g.edges.length >= 3 && g.edges.every(x => isPt(x.a) && isPt(x.b)))) bad(at + ".geom.edges", "not edges");
    if (["column", "component"].includes(e.category) && !isPt(g.at)) bad(at + ".geom.at", "missing");
    if (e.category === "room" && !isPt(g.point)) bad(at + ".geom.point", "missing");
    if (g.host !== undefined) { const h = els.get(g.host); if (!h) bad(at + ".geom.host", "no such element"); else if (g.t !== undefined && h.category !== "wall") bad(at + ".geom.host", "not a wall"); }
    for (const k of ["attachTop", "attachBase"]) if (g[k] !== undefined && !els.has(g[k])) bad(at + ".geom." + k, "no such element");
    if (g.bulge !== undefined && (e.category !== "wall" || !Number.isFinite(g.bulge))) bad(at + ".geom.bulge", "not a wall's arc");
    if (g.attachTopAlso !== undefined) { if (!Array.isArray(g.attachTopAlso) || !g.attachTop) bad(at + ".geom.attachTopAlso", "not a list after attachTop"); else g.attachTopAlso.forEach((x, i) => { if (!els.has(x)) bad(at + ".geom.attachTopAlso." + i, "no such element"); }); }
  });
  for (const [path, id] of levelRefs) if (els.get(id)?.category !== "level") bad(path, "no such level");
  if (o.version >= 2) validateViews(o, els, bad, seen);
  if (o.version >= 3) validateSheets(o, els, bad, seen);
  return out;
}
// P2a (p2a-spec.md §10): views, templates, schedules, annotation elements, constraints
const SCHEDULE_CATS = ["door", "window", "room", "wall", "floor", "ceiling", "roof", "column", "component", "stair", "ramp", "railing", "sheet"];
function validateViews(o, els, bad, seen) {
  for (const k of ["views", "templates", "schedules", "constraints"]) if (!Array.isArray(o[k])) { bad(k, "not a list"); return; }
  const views = new Map(), tpls = new Map();
  o.views.forEach((v, i) => { seen(`views[${i}].id`, v && v.id); if (v) views.set(v.id, v); });
  o.templates.forEach((tp, i) => { seen(`templates[${i}].id`, tp && tp.id); if (tp) tpls.set(tp.id, tp); });
  const level = (id) => els.get(id)?.category === "level";
  o.views.forEach((v, i) => {
    const at = `views[${i}]`;
    if (!v || typeof v !== "object") { bad(at, "not an object"); return; }
    if (!VM.KINDS.includes(v.kind)) { bad(at + ".kind", "unknown: " + v.kind); return; }
    if (!VM.SUBTYPES[v.kind].includes(v.subtype)) bad(at + ".subtype", "unknown: " + v.subtype);
    if (typeof v.name !== "string" || !v.name.trim()) bad(at + ".name", "missing");
    if (v.primary !== undefined) { const pv = views.get(v.primary); if (!pv || pv.primary) bad(at + ".primary", "no such primary view"); if (!v.crop || !v.crop.box && v.crop.box !== null) bad(at + ".crop", "missing"); return; }
    if (!Number.isInteger(v.scale) || v.scale < 1 || v.scale > 5000) bad(at + ".scale", "not a scale");
    if (!VM.DETAILS.includes(v.detail)) bad(at + ".detail", "unknown");
    if (!VM.STYLES.includes(v.style)) bad(at + ".style", "unknown");
    if (!VM.DISPLAYS.includes(v.display)) bad(at + ".display", "unknown");
    if ((v.kind === "plan" || v.kind === "ceiling") && !level(v.level)) bad(at + ".level", "no such level");
    if (v.kind === "callout" && !views.has(v.parent)) bad(at + ".parent", "no such view");
    if (v.template !== null && v.template !== undefined && !tpls.has(v.template)) bad(at + ".template", "no such template");
    if (v.range) {
      const r = v.range;
      if (["top", "cut", "bottom", "depth"].some(k => !r[k] || !Number.isFinite(r[k].offset) || (r[k].level !== null && !level(r[k].level)))) bad(at + ".range", "not a range");
      else if (level(v.level) || v.kind === "callout") { const why = VM.rangeProblem(o, v.level, v.kind === "ceiling" ? "ceiling" : "plan", r); if (why) bad(at + ".range", "not in order: " + why.a + " " + why.b); }
    }
    if (v.section) { const s = v.section; if (!isPt(s.a) || !isPt(s.b) || !(s.far > 0) || (s.look !== 1 && s.look !== -1) || (!s.auto && !(s.z1 > s.z0))) bad(at + ".section", "not a section line"); }
    if (!v.crop || typeof v.crop !== "object" || (v.crop.box !== null && !VM.isBox(v.crop.box))) bad(at + ".crop", "not a crop");
    if (v.box3d && (!Array.isArray(v.box3d.lo) || !Array.isArray(v.box3d.hi) || v.box3d.lo.some((q, k) => !(v.box3d.hi[k] > q)))) bad(at + ".box3d", "not a box");
    if (!v.overrides || typeof v.overrides.cat !== "object" || typeof v.overrides.el !== "object") bad(at + ".overrides", "missing");
    for (const [j, rc] of (v.refCallouts || []).entries()) if (!views.has(rc.target) || !VM.isBox(rc.box)) bad(`${at}.refCallouts[${j}]`, "no such view or not a box");
  });
  o.templates.forEach((tp, i) => {
    const at = `templates[${i}]`;
    if (!tp || !VM.TEMPLATE_FOR.includes(tp.for)) { bad(at + ".for", "unknown"); return; }
    for (const k of ["include", "values"]) if (!tp[k] || typeof tp[k] !== "object" || Object.keys(tp[k]).some(x => !VM.TEMPLATE_KEYS.includes(x))) bad(at + "." + k, "unknown keys");
  });
  o.schedules.forEach((s, i) => {
    const at = `schedules[${i}]`;
    seen(at + ".id", s && s.id);
    if (!s || !SCHEDULE_CATS.includes(s.category)) { bad(at + ".category", "unknown"); return; }
    if (!Array.isArray(s.fields) || s.fields.some(f => !f || typeof f.key !== "string")) bad(at + ".fields", "not fields");
    if (!Array.isArray(s.filters) || s.filters.length > 8) bad(at + ".filters", "more than 8 or not a list");
    if (!Array.isArray(s.sort) || s.sort.length > 4) bad(at + ".sort", "more than 4 or not a list");
  });
  o.elements.forEach((e, i) => {
    const g = e.geom; if (!g || g.view === undefined) return;
    const v = views.get(g.view);
    if (!v || !VM.canAnnotate(v) || v.primary) bad(`elements[${i}].geom.view`, "no view that takes annotations");
    if (e.category === "tag" && !els.has(g.host)) bad(`elements[${i}].geom.host`, "no such element");
    for (const [j, r] of (g.refs || []).entries()) if (!r || !els.has(r.el)) bad(`elements[${i}].geom.refs[${j}]`, "no such element");
  });
  o.constraints.forEach((c, i) => {
    const at = `constraints[${i}]`;
    seen(at + ".id", c && c.id);
    if (!c || !["lock", "eq", "align"].includes(c.kind)) { bad(at + ".kind", "unknown"); return; }
    if (c.dim !== undefined && els.get(c.dim)?.category !== "dimension") bad(at + ".dim", "no such dimension");
    for (const [j, r] of (c.refs || []).entries()) if (!r || !els.has(r.el)) bad(`${at}.refs[${j}]`, "no such element");
  });
}

// P2b (p2b-spec.md §10): sheets, project information, revisions, sheet sets, and the sheet elements' references
const SHEET_VALUES = ["drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scaleOverride"];
const PLACEABLE = ["plan", "ceiling", "section", "elevation", "callout", "drafting"];
function validateSheets(o, els, bad, seen) {
  for (const k of ["sheets", "revisions", "sheetSets"]) if (!Array.isArray(o[k])) { bad(k, "not a list"); return; }
  if (!o.info || typeof o.info !== "object") bad("info", "missing");
  else for (const [k, x] of Object.entries(o.info)) { if (!M.INFO_KEYS.includes(k)) bad("info." + k, "unknown"); else if (typeof x !== "string") bad("info." + k, "not text"); }
  const rs = o.revisionSettings;
  if (!rs || !["project", "sheet"].includes(rs.by) || !(Number.isFinite(rs.arcLength) && rs.arcLength >= 1 && rs.arcLength <= 50)) bad("revisionSettings", "not settings");
  const revs = new Set();
  if (!o.revisions.length) bad("revisions", "none (one at least)");
  o.revisions.forEach((r, i) => {
    const at = `revisions[${i}]`; seen(at + ".id", r && r.id); if (!r) return; revs.add(r.id);
    if (!["numeric", "alpha", "none"].includes(r.numbering) || !["cloudtag", "tag", "none"].includes(r.show) || typeof r.issued !== "boolean" || ["date", "description", "issuedTo", "issuedBy"].some(k => typeof r[k] !== "string")) bad(at, "not a revision");
    for (const k of Object.keys(r)) if (!["id", "numbering", "show", "issued", "date", "description", "issuedTo", "issuedBy"].includes(k)) bad(at + "." + k, "unknown");
  });
  const sheets = new Set(), numbers = new Set();
  o.sheets.forEach((s, i) => {
    const at = `sheets[${i}]`;
    if (!s || typeof s.id !== "string" || !/^sh\d+$/.test(s.id)) { bad(at + ".id", "not a sheet id"); return; }
    seen(at + ".id", s.id); sheets.add(s.id);
    if (typeof s.number !== "string" || !s.number.trim()) bad(at + ".number", "missing"); else if (numbers.has(s.number)) bad(at + ".number", "used twice: " + s.number); else numbers.add(s.number);
    if (typeof s.name !== "string" || !s.name.trim()) bad(at + ".name", "missing");
    if (!s.values || typeof s.values !== "object" || Object.entries(s.values).some(([k, x]) => !SHEET_VALUES.includes(k) || typeof x !== "string")) bad(at + ".values", "not sheet values");
    if (typeof s.inList !== "boolean") bad(at + ".inList", "not yes/no");
    if (!Array.isArray(s.revisions) || s.revisions.some(r => !revs.has(r))) bad(at + ".revisions", "no such revision");
    if (s.state !== undefined && !["wip", "shared", "published"].includes(s.state)) bad(at + ".state", "not a state");
    if (s.paper !== null && !(Array.isArray(s.paper) && s.paper.length === 2 && s.paper.every(x => Number.isFinite(x) && x > 0))) bad(at + ".paper", "not a paper");
  });
  // (lesson 17: the journal of sheet state moves, sheets/states.js; optional, oldest first, numbered 1, 2, 3 …)
  if (o.journal !== undefined) {
    if (!Array.isArray(o.journal)) bad("journal", "not a list");
    else o.journal.forEach((j, i) => {
      // (as moveSheet writes them: a real date, a move the rules allow, a note of 1 to NOTE_MAX characters)
      const ok = j && j.seq === i + 1 && typeof j.sheet === "string" && typeof j.number === "string" && typeof j.name === "string" && ST.STATES.includes(j.from) && (ST.MOVES[j.to] ? ST.MOVES[j.from].includes(j.to) : false) && ST.isDate(j.date) && typeof j.note === "string" && j.note.trim() === j.note && j.note.length > 0 && j.note.length <= ST.NOTE_MAX;
      if (!ok) bad(`journal[${i}]`, "not a journal entry");
      else for (const k of Object.keys(j)) if (!["seq", "sheet", "number", "name", "from", "to", "date", "note"].includes(k)) bad(`journal[${i}].${k}`, "unknown");
    });
  }
  o.sheetSets.forEach((x, i) => { seen(`sheetSets[${i}].id`, x && x.id); if (!x || typeof x.name !== "string" || !Array.isArray(x.sheets) || x.sheets.some(s => !sheets.has(s))) bad(`sheetSets[${i}]`, "not a sheet set"); });
  const views = new Map((o.views || []).map(v => [v.id, v])), tbs = new Set(), placed = new Set(), schedules = new Set((o.schedules || []).map(s => s.id));
  o.elements.forEach((e, i) => {
    const g = e.geom || {}, at = `elements[${i}].geom`;
    if (g.sheet !== undefined && !sheets.has(g.sheet)) bad(at + ".sheet", "no such sheet");
    if (["titleblock", "viewport", "schedview"].includes(e.category) && !sheets.has(g.sheet)) bad(at + ".sheet", "missing");
    if (e.category === "titleblock") { if (tbs.has(g.sheet)) bad(at + ".sheet", "a second title block"); tbs.add(g.sheet); }
    if (e.category === "viewport") {
      const v = views.get(g.placed);
      if (!v || !PLACEABLE.includes(v.kind)) bad(at + ".placed", "no view that can be placed");
      else if (placed.has(g.placed)) bad(at + ".placed", "a view on a sheet twice"); else placed.add(g.placed);
      if (!isPt(g.at) || !isPt(g.titleAt) || !(Number.isFinite(g.titleLen) && g.titleLen >= 0)) bad(at, "not a viewport");
    }
    if (e.category === "schedview" && (!schedules.has(g.schedule) || !isPt(g.at))) bad(at + ".schedule", "no such schedule");
    if (e.category === "revcloud") {
      if (!revs.has(e.values && e.values.revision)) bad(`elements[${i}].values.revision`, "no such revision");
      if (!Array.isArray(g.loops) || !g.loops.length || g.loops.some(l => !Array.isArray(l) || l.length < 3 || !l.every(isPt))) bad(at + ".loops", "not loops");
      if (g.view === undefined && g.sheet === undefined) bad(at, "no view or sheet");
    }
    if (e.category === "tag" && g.sheet !== undefined && !els.has(g.host)) bad(at + ".host", "no such element");
  });
}
