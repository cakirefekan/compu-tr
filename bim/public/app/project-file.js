// The project file (p1-spec.md §6): the project object as JSON, keys sorted, one space of indent. Derived values
// (areas, volumes, heights worked out) are never stored: evaluate.js makes them again.
//   toJSON(p) -> text; fromJSON(text) -> project (throws FileError NOT_JSON | NOT_OURS | TOO_NEW | INVALID)
//   migrate(obj) -> obj at VERSION; validate(obj) -> [[path, why], ...] (empty: fine)
import { CATEGORIES, layersProblem, formulaProblems } from "./model.js";
import { TEMPLATES, validValue, inRange, KINDS, LAYERED } from "./params.js";

export const VERSION = 1;
export const FORMAT = "compu-bim";
export class FileError extends Error {
  constructor(code, args = {}) { super(code + (args.path ? " at " + args.path + ": " + args.why : "")); this.name = "FileError"; this.code = code; this.key = "err.file." + code; this.args = args; }
}
const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sorted(x[k])])) : x);
export const toJSON = (p) => JSON.stringify(sorted(p), null, 1) + "\n";

// one step per version: MIGRATIONS[n] takes a version n object to n + 1 (none yet)
export const MIGRATIONS = {};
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
  });
  for (const [path, id] of levelRefs) if (els.get(id)?.category !== "level") bad(path, "no such level");
  return out;
}
