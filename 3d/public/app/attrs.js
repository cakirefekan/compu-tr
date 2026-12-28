// 3d.compu.tr: a group's attributes ("Öznitelikler"), light formulas over them and over its own size (README "Öznitelikler ve hafif formüller").
// Pure: no page, no editor; runs in node. The formula language is compu.tr core's (core/formula.js).
//
// On an object (a group, or a library item whose parts are made from its sizes), o.attrs, never changed in place:
//   {list: [{key, name, kind, value, f?}], drive: {size key: formula}}
//   list   the reader's own attributes: key "a1", "a2"... (formulas name them by it, so a rename breaks nothing), name
//          as the reader wrote it, kind "length" | "number" | "text" | "yesno", value (a length in cm), f: a formula
//          (its stored text, core canonical(): keys, numbers with units) that gives the value
//   drive  a library item's own sizes given by a formula ({shelves: "rounddown(height / a1) + 1"}): the parts are made
//          again from them whenever the item or its attributes change
// The sizes a formula can read: a library item's sizes (width, depth, height, its counts); a plain group's width, depth
// and height (measured, read only). Names are read in Turkish and English, and by key, so a formula written in one
// language reads the same in the other (stored by key, shown in the reader's words).
//   sizesOf(o, measured)       -> [{key, kind, readOnly}]  the sizes of o a formula can read (and drive, unless read only)
//   names(o, sizes, S)         -> Map(name -> key)        every name a formula may use (keys, labels in both languages)
//   compileFor(o, target, text, {S, sizes}) -> {f} | {error}  a formula for a size or an attribute, checked
//   solve(o, measured)         -> {params, values, errors}  every formula worked out, dependencies first
//   show(o, f, labelOf, lang)  -> the shown text of a stored formula
//   fromJSON(j, k) / toJSON(a, k)                         the scene file's form (k: cm per unit of the scene)
import * as F from "../core/formula.js";
import { LIMITS } from "./library.js";

export const KINDS = ["length", "number", "text", "yesno"];
export const MAX = 24;                        // attributes on one thing
const MAX_F = 400, MAX_NAME = 40;
// a library item's sizes that are counts, not lengths
export const COUNTS = new Set(["panes", "seats", "doors", "shelves", "steps"]);
// sizes no formula reads or gives: where a window stands (sill, floor), what follows from its wall, a variant
const NOT = new Set(["sill", "floor", "out", "finish", "seed"]);
const BOX = ["width", "depth", "height"];
const KEY = /^a\d{1,4}$/, SIZE = /^[a-z][A-Za-z]{0,23}$/;
// a name the reader may give: a letter first, then letters, digits, spaces, _ (no word of the language)
const NAME = /^\p{L}[\p{L}\p{N}_ ]*$/u;
const UNIT_WORDS = new Set(["m", "cm", "mm", "deg"]);

// the sizes of o: a library item's numbers, or a group's measured box
export function sizesOf(o) {
  const p = o && o.recipe && o.recipe.params;
  if (p && !o.recipe.params.path && !o.recipe.params.outline) return Object.keys(p).filter(k => typeof p[k] === "number" && !NOT.has(k) && SIZE.test(k)).map(k => ({ key: k, kind: COUNTS.has(k) ? "integer" : "length" }));
  return BOX.map(k => ({ key: k, kind: "length", readOnly: true }));
}
const label = (S, lang, k) => (S && S[lang] && (S[lang]["p_" + k] || S[lang]["sz_" + k])) || "";
// every name a formula may use -> its key
export function names(o, sizes = sizesOf(o), S = null) {
  const m = new Map();
  for (const z of sizes) { m.set(z.key, z.key); for (const l of ["tr", "en"]) { const t = label(S, l, z.key); if (t && !m.has(t)) m.set(t, z.key); } }
  for (const a of listOf(o)) { m.set(a.key, a.key); if (a.name && !m.has(a.name)) m.set(a.name, a.key); }
  // names are one name whatever their case (nameProblem refuses two that differ only in case): "yükseklik" reads
  // as "Yükseklik"
  for (const [n, k] of [...m]) for (const l of ["tr", "en"]) { const low = n.toLocaleLowerCase(l); if (!m.has(low)) m.set(low, k); }
  return m;
}
// the keys whose formula reads key (an attribute that cannot be removed while they do)
export function usersOf(o, key) {
  return defsOf(o, sizesOf(o)).filter(d => d.key !== key && d.deps.has(key)).map(d => d.key);
}
const listOf = (o) => (o && o.attrs && Array.isArray(o.attrs.list) ? o.attrs.list : []);
const driveOf = (o) => (o && o.attrs && o.attrs.drive) || {};
// what kind each key is
function kinds(o, sizes) {
  const m = new Map(sizes.map(z => [z.key, z.kind]));
  for (const a of listOf(o)) m.set(a.key, a.kind === "yesno" ? "yesno" : a.kind);
  return m;
}
// is a name free for a new attribute (or for a, renamed)? -> "" or why not: "empty", "chars", "taken", "word"
export function nameProblem(o, name, S, but = "") {
  const n = String(name || "").trim();
  if (!n) return "empty";
  if (n.length > MAX_NAME || !NAME.test(n)) return "chars";
  if (F.RESERVED.has(n.toLocaleLowerCase("en")) || F.RESERVED.has(n.toLocaleLowerCase("tr"))) return "word";
  // a unit word would be read as the unit after a number ("2 m"), never as the attribute
  if (UNIT_WORDS.has(n.toLocaleLowerCase("en"))) return "word";
  const m = names(o, sizesOf(o), S);
  if (m.has(n) && m.get(n) !== but) return "taken";
  if ([...m.keys()].some(k => k.toLocaleLowerCase("tr") === n.toLocaleLowerCase("tr") && m.get(k) !== but)) return "taken";
  return "";
}
export const nextKey = (o) => "a" + (Math.max(0, ...listOf(o).map(a => Number(a.key.slice(1)) || 0)) + 1);

// a formula for target (a size key or an attribute's key), as the reader wrote it -> {f: stored text} | {error}
export function compileFor(o, target, text, { S = null, sizes = sizesOf(o) } = {}) {
  const ks = kinds(o, sizes), kind = ks.get(target);
  if (!kind) return { error: new F.FormulaError("UNKNOWN_NAME", 0, 0, { name: target }) };
  // a plain group's size is measured from its parts: no formula gives it
  if (sizes.some(z => z.key === target && z.readOnly)) return { error: new F.FormulaError("READ_ONLY", 0, 0, { name: target }) };
  try {
    const c = F.compile(String(text), { names: names(o, sizes, S), kindOf: (k) => ks.get(k), self: target, kind: kind === "integer" ? "number" : kind });
    // a size read only (a group's measured box) or a size driven by itself through others: refused here
    const defs = [...defsOf(o, sizes).filter(d => d.key !== target), { key: target, deps: c.deps }];
    const cyc = F.order(defs).cycles.find(c2 => c2.includes(target));
    if (cyc) return { error: new F.FormulaError("CYCLE", 0, String(text).length, { name: cyc.join(" → ") }) };
    return { f: c.canonical };
  } catch (e) { if (e instanceof F.FormulaError) return { error: e }; throw e; }
}
const parseStored = (f, keys) => F.parse(f, { names: new Map(keys.map(k => [k, k])) });
function defsOf(o, sizes) {
  const keys = [...kinds(o, sizes).keys()], out = [];
  const add = (key, f) => { try { out.push({ key, deps: F.deps(parseStored(f, keys)) }); } catch { out.push({ key, deps: new Set() }); } };
  for (const [k, f] of Object.entries(driveOf(o))) if (sizes.some(z => z.key === k && !z.readOnly)) add(k, f);
  for (const a of listOf(o)) if (a.f) add(a.key, a.f);
  return out;
}

// Every formula of o worked out. measured: a plain group's {width, depth, height} (cm). -> {params: the driven sizes
// whose value differs ({shelves: 6}), values: Map(key -> value) of every size and attribute, errors: Map(key -> FormulaError),
// held: Map(count key -> {got, lo, hi}) for a count the formula put outside the item's limits (it is held to them)}
export function solve(o, measured = {}) {
  const sizes = sizesOf(o), ks = kinds(o, sizes), keys = [...ks.keys()], p = (o.recipe && o.recipe.params) || measured;
  const values = new Map(), errors = new Map(), params = {}, held = new Map();
  for (const z of sizes) values.set(z.key, Number(p[z.key]) || 0);
  for (const a of listOf(o)) values.set(a.key, a.value);
  const defs = defsOf(o, sizes), { order, cycles } = F.order(defs);
  for (const c of cycles) for (const k of c) errors.set(k, new F.FormulaError("CYCLE", 0, 0, { name: c.join(" → ") }));
  const text = new Map([...Object.entries(driveOf(o)), ...listOf(o).filter(a => a.f).map(a => [a.key, a.f])]);
  const scope = (k) => (values.has(k) ? F.valueOf(ks.get(k), values.get(k)) : undefined);
  for (const d of defs) if (!order.includes(d.key) && !errors.has(d.key)) errors.set(d.key, new F.FormulaError("CYCLE", 0, 0, { name: d.key }));
  for (const k of order) {
    const kind = ks.get(k);
    try {
      const ast = parseStored(text.get(k), keys), dim = F.check(ast, { kindOf: (x) => ks.get(x), self: k });
      if (dim !== F.DIM[kind]) throw new F.FormulaError("KIND", ast.pos, ast.len, { want: F.DIM[kind], got: dim });
      let v = F.toKind(kind, F.evaluate(ast, scope));
      // a size stays a size: a count at least 1, a length above 0 (the item's maker keeps its own limits)
      // and a count is held to the limits the item's maker keeps (library.js LIMITS), so the panel, the type and the
      // parts agree; held tells the panel what the formula gave
      if (sizes.some(z => z.key === k)) {
        if (!(v > 0)) throw new F.FormulaError("DOMAIN", 0, 0, { why: "size" });
        const lim = o.recipe && LIMITS[o.recipe.type] && LIMITS[o.recipe.type][k];
        if (lim && (v < lim[0] || v > lim[1])) { held.set(k, { got: v, lo: lim[0], hi: lim[1] }); v = Math.max(lim[0], Math.min(lim[1], v)); }
        if (Math.abs(v - values.get(k)) > 1e-9) params[k] = v;
      }
      values.set(k, v);
    } catch (e) { if (!(e instanceof F.FormulaError)) throw e; errors.set(k, e); }
  }
  return { params, values, errors, held };
}
// a stored formula in the reader's words
export function show(o, f, labelOf = (k) => k, lang = "en") {
  const keys = [...kinds(o, sizesOf(o)).keys()];
  try { return F.display(parseStored(f, keys), labelOf, lang); } catch { return f; }
}
// the label of a key on o, in lang: an attribute's own name, a size's word
export const labelOf = (o, S, lang) => (k) => { const a = listOf(o).find(x => x.key === k); return a ? a.name : label(S, lang, k) || k; };
// o's attributes with one changed: patch {key, name?, kind?, value?, f? (null: none)} or {drive: [key, f or null]}
// or {remove: key}; a new attribute when key is not there -> the new attrs, or null when nothing is left
export function changed(o, patch) {
  let list = listOf(o).map(a => ({ ...a })), drive = { ...driveOf(o) };
  if (patch.remove) { list = list.filter(a => a.key !== patch.remove); }
  else if (patch.drive) { const [k, f] = patch.drive; if (f) drive[k] = f; else delete drive[k]; }
  else {
    let a = list.find(x => x.key === patch.key);
    if (!a) { if (list.length >= MAX) return o.attrs || null; a = { key: patch.key, name: "", kind: "number", value: 0 }; list.push(a); }
    for (const k of ["name", "kind", "value"]) if (patch[k] !== undefined) a[k] = patch[k];
    if (patch.kind && patch.value === undefined) a.value = defaultOf(a.kind);
    if (patch.f === null || (patch.kind && patch.f === undefined)) delete a.f; else if (patch.f !== undefined) a.f = patch.f;
  }
  const out = { ...(list.length ? { list } : {}), ...(Object.keys(drive).length ? { drive } : {}) };
  return Object.keys(out).length ? freeze(out) : null;
}
export const defaultOf = (kind) => (kind === "text" ? "" : kind === "yesno" ? false : 0);
const freeze = (x) => { if (x && typeof x === "object") { Object.freeze(x); Object.values(x).forEach(freeze); } return x; };

// ---------- the scene file ----------
const okValue = (kind, v) => (kind === "text" ? typeof v === "string" : kind === "yesno" ? typeof v === "boolean" : Number.isFinite(v));
// j: the file's attrs; k: cm per unit of the scene (lengths are written in the scene's unit) -> attrs or null
export function fromJSON(j, k = 1) {
  if (!j || typeof j !== "object" || Array.isArray(j)) return null;
  const list = [], seen = new Set();
  for (const a of Array.isArray(j.list) ? j.list.slice(0, MAX) : []) {
    if (!a || typeof a !== "object" || !KEY.test(a.key) || seen.has(a.key) || !KINDS.includes(a.kind)) continue;
    const name = String(a.name || "").trim().slice(0, MAX_NAME);
    if (!NAME.test(name)) continue;
    let value = a.kind === "length" || a.kind === "number" ? Number(a.value) : a.value;
    if (a.kind === "length") value *= k;
    if (a.kind === "text") value = String(value ?? "").slice(0, 200);
    if (!okValue(a.kind, value)) value = defaultOf(a.kind);
    seen.add(a.key);
    list.push({ key: a.key, name, kind: a.kind, value, ...(typeof a.f === "string" && a.f && a.f.length <= MAX_F ? { f: a.f } : {}) });
  }
  const drive = {};
  if (j.drive && typeof j.drive === "object" && !Array.isArray(j.drive)) for (const [s, f] of Object.entries(j.drive).slice(0, 32)) if (SIZE.test(s) && typeof f === "string" && f && f.length <= MAX_F) drive[s] = f;
  const out = { ...(list.length ? { list } : {}), ...(Object.keys(drive).length ? { drive } : {}) };
  return Object.keys(out).length ? freeze(out) : null;
}
const r6 = (x) => Math.round(x * 1e6) / 1e6 || 0;
export function toJSON(a, k = 1) {
  if (!a) return null;
  const out = {};
  if (a.list && a.list.length) out.list = a.list.map(x => ({ key: x.key, name: x.name, kind: x.kind, value: x.kind === "length" ? r6(x.value / k) : x.value, ...(x.f ? { f: x.f } : {}) }));
  if (a.drive && Object.keys(a.drive).length) out.drive = { ...a.drive };
  return Object.keys(out).length ? out : null;
}
