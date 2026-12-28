// Parameter values of types and instances: stored values over the definitions' defaults, the kernel's derived
// type values (a layered type's total thickness) and the family's formulas, evaluated in dependency order.
// Pure; results are cached per (family, type) and per (family, type, element) object, which edits replace.
//   namesOf(family)                 -> Map(name -> key): keys, built-in labels in TR and EN, user names
//   typeValues(family, type)        -> {values: {key: v}, issues: [{key, args}]}
//   instanceValues(family, type, el)-> {values: {key: v} (type values included), issues}
import { DIM, LAYERED, inRange, rangeText } from "./params.js";
import { parse, evaluate, deps, order, toKind, FormulaError } from "./formula.js";
import { label, LANGS } from "./i18n.js";

const NAMES = new WeakMap();
export function namesOf(fam) {
  let m = NAMES.get(fam); if (m) return m;
  m = new Map();
  for (const d of fam.params) {
    m.set(d.key, d.key);
    if (d.builtin) for (const l of LANGS) { const s = label(d.key, l); if (s && !s.startsWith("param.")) m.set(s, d.key); }
    else if (d.name) m.set(d.name, d.key);
  }
  NAMES.set(fam, m); return m;
}
// the family's formulas, parsed once: {asts: Map(key -> ast), type: keys in order, instance: keys in order, cycles}
const PLAN = new WeakMap();
export function planOf(fam) {
  let pl = PLAN.get(fam); if (pl) return pl;
  const keys = new Map(fam.params.map(d => [d.key, d.key])), asts = new Map(), bad = [];
  // (a formula that cannot be read, or that names a worked-out value, is not run: its parameter keeps its stored
  // value and carries an issue; the model refuses both, so they come only from a file written elsewhere)
  const derived = new Set(fam.params.filter(d => d.readOnly).map(d => d.key));
  for (const d of fam.params) if (d.formula) {
    try { const ast = parse(d.formula, { names: keys }); if ([...deps(ast)].some(k => derived.has(k))) bad.push(d.key); else asts.set(d.key, ast); }
    catch (e) { if (!(e instanceof FormulaError)) throw e; bad.push(d.key); }
  }
  const defs = [...asts].map(([key, ast]) => ({ key, deps: deps(ast) })), o = order(defs);
  const scopeOf = new Map(fam.params.map(d => [d.key, d.scope]));
  pl = { asts, type: o.order.filter(k => scopeOf.get(k) === "type"), instance: o.order.filter(k => scopeOf.get(k) === "instance"), cycles: o.cycles, bad };
  PLAN.set(fam, pl); return pl;
}

function run(fam, keys, values, issues) {
  const pl = planOf(fam), kind = new Map(fam.params.map(d => [d.key, d.kind])), def = new Map(fam.params.map(d => [d.key, d]));
  const scope = (k) => (values[k] === undefined || values[k] === null ? undefined : { v: values[k], dim: DIM[kind.get(k)] });
  for (const k of keys) {
    try {
      const x = toKind(kind.get(k), evaluate(pl.asts.get(k), scope));
      if (inRange(def.get(k), x)) values[k] = x;
      else { values[k] = def.get(k).default; issues.push({ severity: "error", key: "issue.FORMULA_RANGE", args: { param: k, range: rangeText(def.get(k)) } }); }
    }
    catch (e) { if (!(e instanceof FormulaError)) throw e; values[k] = def.get(k).default; issues.push({ severity: "warning", key: "issue.FORMULA_DOMAIN", args: { param: k, why: e.args.why || e.code } }); }
  }
  const scopeOf = keys === pl.type ? "type" : "instance";
  // (cycles once, with the type's values: an element's issues start from its type's)
  if (scopeOf === "type") for (const c of pl.cycles) issues.push({ severity: "error", key: "issue.FORMULA_CYCLE", args: { path: c.join(" → ") } });
  for (const k of pl.bad) if (def.get(k).scope === scopeOf) issues.push({ severity: "error", key: "issue.FORMULA_BAD", args: { param: k } });
}

const TYPES = new WeakMap();
export function typeValues(fam, type) {
  let byFam = TYPES.get(type); if (byFam && byFam.fam === fam) return byFam.out;
  const values = {}, issues = [];
  for (const d of fam.params) if (d.scope === "type") values[d.key] = type.values && d.key in type.values ? type.values[d.key] : d.default;
  if (LAYERED.has(fam.template) && type.layers) {
    const total = type.layers.reduce((s, l) => s + l.thickness, 0);
    if (fam.template === "wall") values.width = total; else values.thickness = total;
  }
  run(fam, planOf(fam).type, values, issues);
  const out = { values, issues };
  TYPES.set(type, { fam, out }); return out;
}
const INST = new WeakMap();
export function instanceValues(fam, type, el) {
  const hit = INST.get(el); if (hit && hit.fam === fam && hit.type === type) return hit.out;
  const tv = typeValues(fam, type), values = { ...tv.values }, issues = [...tv.issues];
  for (const d of fam.params) if (d.scope === "instance") values[d.key] = el.values && d.key in el.values ? el.values[d.key] : d.default;
  run(fam, planOf(fam).instance, values, issues);
  const out = { values, issues };
  INST.set(el, { fam, type, out }); return out;
}
