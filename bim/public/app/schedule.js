// Schedules (p2a-spec.md §2.4, §7; behaviour-map §21): a table of the elements of one category, computed from the
// project every time it is read (never stored), so it follows every change. Pure.
//   addSchedule(p, {category, name?, fields?}) -> [p, id];  setSchedule(p, id, patch) -> p
//   removeSchedule(p, id) -> p;  renameSchedule(p, id, name) -> p;  schedule(p, id); schedules(p)
//   fieldsOf(p, category, lang) -> [{key, label, scope, kind, readOnly}]   the category's parameters, then Family,
//     Type, Family and Type, Level, Count
//   rows(p, ev, id, {lang}) -> {head: [label], keys, rows: [{kind: "header" | "item" | "footer" | "blank" | "total",
//     cells: [{text, value, key, editable}], ids}]}
//   setCell(p, ev, id, rowIds, key, text) -> p   instance parameter: on every element of the row; type parameter: on
//     the row's types (every element of a type changes, behaviour-map §21); read-only: READ_ONLY
//   toText(rowsResult, {delimiter, qualifier, headers}) -> string   delimited text, one header row
// Rules: filters all hold (at most 8), compare the field's value (lengths cm, areas cm²; text case sensitive; a filter
// may use a hidden field); sort by up to 4 keys (text in natural order, numbers by value), each with a header, a footer
// (title, count, totals of lengths, areas, volumes and counts) and a blank line; itemize off collapses the rows that
// agree on every sort key (no sort key: one row); a collapsed cell shows a value only where all its elements agree,
// else "—" (our rule, as the properties panel); grand totals last.
import * as M from "./model.js";
import { defsFor, formatValue, parseValue } from "./params.js";
import { byLibId, LOADABLE, SYSTEM } from "./library.js";
import { t, say } from "./i18n.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
export const CATEGORIES = ["door", "window", "room", "wall", "floor", "ceiling", "roof", "column", "component", "stair", "ramp", "railing", "sheet"];
// (P2b, p2b-spec.md §2.6) a category whose rows are not elements (the sheet list): registerSource(category, {fields(p,
// lang) -> [{key, label, kind, readOnly}], rows(p, ev, lang) -> [{id, values}], set(p, ev, ids, key, text) -> p,
// sort: [keys]}) (sheets/list.js registers "sheet")
const SOURCES = new Map();
export function registerSource(category, src) { SOURCES.set(category, src); }
export const sourceOf = (category) => SOURCES.get(category) || null;
export const OPS = ["eq", "ne", "gt", "lt", "contains", "begins"];
export const PSEUDO = ["family", "type", "familyType", "level", "count"];
const MAX_FILTERS = 8, MAX_SORT = 4, MIXED = "—";
const list = (p) => p.schedules || [];
export const schedules = (p) => list(p);
export const schedule = (p, id) => list(p).find(s => s.id === id);
const DEFAULT_FIELDS = { door: ["mark", "familyType", "width", "height", "level"], window: ["mark", "familyType", "width", "height", "level"], room: ["number", "name", "area", "level"] };

// the parameter definitions of a category: those of its families in the project, else of the library's templates
function defsOf(p, category) {
  const out = new Map();
  const fams = p.families.filter(f => f.category === category);
  const add = (d) => { if (!out.has(d.key)) out.set(d.key, d); };
  for (const f of fams) for (const d of f.params) add(d);
  if (!fams.length) for (const f of [...SYSTEM, ...LOADABLE]) if (f.category === category) for (const d of defsFor(f.template)) add(d);
  return out;
}
const levelKey = (d) => d.has("level") ? "level" : d.has("baseConstraint") ? "baseConstraint" : d.has("baseLevel") ? "baseLevel" : null;
export function fieldsOf(p, category, lang) {
  const src = SOURCES.get(category);
  if (src) return [...src.fields(p, lang).map(f => ({ ...f, scope: "instance" })), { key: "count", label: t("ui.sch.f.count", {}, lang), scope: "pseudo", kind: "integer", readOnly: true }];
  const defs = defsOf(p, category), out = [];
  for (const d of defs.values()) if (d.kind !== "level") out.push({ key: d.key, label: d.builtin ? t("param." + d.key, {}, lang) : d.name, scope: d.scope, kind: d.kind, readOnly: !!(d.readOnly || d.formula) });
  for (const k of PSEUDO) out.push({ key: k, label: t("ui.sch.f." + k, {}, lang), scope: "pseudo", kind: k === "count" ? "integer" : k === "level" ? "level" : "text", readOnly: true });
  return out;
}
const keyOk = (p, category, key) => fieldsOf(p, category).some(f => f.key === key);
function freeName(p, base, except) { const taken = new Set(list(p).filter(s => s.id !== except).map(s => s.name)); if (!taken.has(base)) return base; for (let n = 2; ; n++) { const s = `${base} (${n})`; if (!taken.has(s)) return s; } }
function check(p, s) {
  if (!CATEGORIES.includes(s.category)) fail("KIND", { param: "category" });
  if (!String(s.name || "").trim()) fail("NAME_EMPTY");
  if (list(p).some(x => x.id !== s.id && x.name === s.name)) fail("NAME_TAKEN", { name: s.name });
  if (!Array.isArray(s.fields) || s.fields.some(f => !f || !keyOk(p, s.category, f.key))) fail("UNKNOWN_FIELD", { key: (s.fields || []).find(f => !f || !keyOk(p, s.category, f.key))?.key ?? "" });
  if (new Set(s.fields.map(f => f.key)).size !== s.fields.length) fail("FIELD_TWICE");
  if (!Array.isArray(s.filters) || s.filters.length > MAX_FILTERS) fail("TOO_MANY_FILTERS");
  for (const f of s.filters) if (!f || !keyOk(p, s.category, f.key) || !OPS.includes(f.op) || typeof f.value !== "string") fail("BAD_FILTER", { key: f ? f.key : "" });
  if (!Array.isArray(s.sort) || s.sort.length > MAX_SORT) fail("TOO_MANY_SORTS");
  for (const o of s.sort) if (!o || !keyOk(p, s.category, o.key)) fail("UNKNOWN_FIELD", { key: o ? o.key : "" });
  return s;
}
export function addSchedule(p, { category, name, fields, lang } = {}) {
  if (!CATEGORIES.includes(category)) fail("KIND", { param: "category" });
  const keys = fields || DEFAULT_FIELDS[category] || (SOURCES.get(category) && SOURCES.get(category).defaults) || ["familyType", "level", "count"];
  const src = SOURCES.get(category);
  const s = { name: name ? String(name).trim() : freeName(p, src && src.name ? src.name(lang) : t("sch.default", { cat: t("cat." + category, {}, lang) }, lang)), category, fields: keys.map(k => (typeof k === "string" ? { key: k } : { ...k })), filters: [], sort: src && src.sort ? src.sort.map(key => ({ key, desc: false, header: false, footer: false, blank: false })) : [], itemize: true, grandTotals: false };
  let id; [p, id] = take(p, "s");
  check(p, { ...s, id });
  return [{ ...p, schedules: [...list(p), { id, ...s }] }, id];
}
export function setSchedule(p, id, patch = {}) {
  const s = schedule(p, id); if (!s) fail("NO_SCHEDULE", { id });
  const next = { ...s };
  for (const k of ["name", "fields", "filters", "sort", "itemize", "grandTotals"]) if (patch[k] !== undefined) next[k] = JSON.parse(JSON.stringify(patch[k]));
  if (typeof next.itemize !== "boolean" || typeof next.grandTotals !== "boolean") fail("KIND", { param: "itemize" });
  next.sort = next.sort.map(o => ({ key: o.key, desc: !!o.desc, header: !!o.header, footer: !!o.footer, blank: !!o.blank }));
  check(p, next);
  return { ...p, schedules: list(p).map(x => (x.id === id ? next : x)) };
}
export const renameSchedule = (p, id, name) => setSchedule(p, id, { name: String(name ?? "").trim() });
// (P2b) a removed schedule takes its placed schedules on sheets with it, as removeView takes its viewports (review P1)
export function removeSchedule(p, id) {
  if (!schedule(p, id)) fail("NO_SCHEDULE", { id });
  return { ...p, schedules: list(p).filter(s => s.id !== id), elements: p.elements.filter(e => !(e.category === "schedview" && e.geom && e.geom.schedule === id)) };
}

// ---------- the rows ----------
const NUMERIC = new Set(["length", "area", "volume", "angle", "number", "integer"]);
const TOTALS = new Set(["length", "area", "volume"]);
const coll = new Intl.Collator("tr", { numeric: true, sensitivity: "variant" });
export function rows(p, ev, id, { lang } = {}) {
  const s = schedule(p, id); if (!s) fail("NO_SCHEDULE", { id });
  const src = SOURCES.get(s.category), srcRows = src ? new Map(src.rows(p, ev, lang).map(r => [r.id, r])) : null;
  const defs = src ? new Map(fieldsOf(p, s.category, lang).map(f => [f.key, { key: f.key, kind: f.kind, readOnly: f.readOnly }])) : defsOf(p, s.category), F = new Map(fieldsOf(p, s.category, lang).map(f => [f.key, f])), lk = src ? null : levelKey(defs);
  const unit = p.units.length;
  const raw = (e, k) => {
    if (srcRows) return k === "count" ? 1 : srcRows.get(e.id).values[k] ?? "";
    const v = ev.values(e.id) || {}, fam = M.familyOf(p, e), ty = M.typeOf(p, e);
    switch (k) {
      case "family": return fam ? say(fam.name, lang) : "";
      case "type": return ty ? say(ty.name, lang) : "";
      case "familyType": return (fam ? say(fam.name, lang) : "") + ": " + (ty ? say(ty.name, lang) : "");
      case "level": return lk ? v[lk] ?? null : null;
      case "count": return 1;
    }
    return v[k];
  };
  const defOf = (k) => (srcRows ? defs.get(k) || { kind: "text" } : PSEUDO.includes(k) ? (k === "level" ? { kind: "level" } : k === "count" ? { kind: "integer" } : { kind: "text" }) : defs.get(k));
  const text = (k, x) => (x === MIXED ? MIXED : x === undefined || x === null ? "" : formatValue(defOf(k) || { kind: "text" }, x, { unit, lang, nameOf: (lid) => (lid ? M.nameOf(p, lid, lang) : ""), word: (w) => t(w, {}, lang) }));
  const keys = [...new Set([...s.fields.map(f => f.key), ...s.filters.map(f => f.key), ...s.sort.map(o => o.key)])];
  let items = (srcRows ? [...srcRows.values()] : M.elementsOf(p, s.category)).map(e => ({ ids: [e.id], raw: Object.fromEntries(keys.map(k => [k, raw(e, k)])) }));
  // filters: numbers by value (typed in the project's units), the rest by the text shown, case sensitive
  for (const f of s.filters) {
    const d = defOf(f.key) || { kind: "text" }, num = NUMERIC.has(d.kind), want = num ? parseValue(d, f.value, { unit }) : f.value;
    items = items.filter(it => {
      const x = it.raw[f.key];
      if (num) { if (want === undefined || typeof x !== "number") return f.op === "ne"; const e = 1e-6;
        return f.op === "eq" ? Math.abs(x - want) < e : f.op === "ne" ? Math.abs(x - want) >= e : f.op === "gt" ? x > want + e : f.op === "lt" ? x < want - e : f.op === "contains" ? text(f.key, x).includes(f.value) : text(f.key, x).startsWith(f.value); }
      const s1 = text(f.key, x);
      return f.op === "eq" ? s1 === want : f.op === "ne" ? s1 !== want : f.op === "gt" ? coll.compare(s1, want) > 0 : f.op === "lt" ? coll.compare(s1, want) < 0 : f.op === "contains" ? s1.includes(want) : s1.startsWith(want);
    });
  }
  const cmp = (a, b, k) => { const x = a.raw[k], y = b.raw[k]; if (typeof x === "number" && typeof y === "number") return x - y; return coll.compare(text(k, x), text(k, y)); };
  items.sort((a, b) => { for (const o of s.sort) { const c = cmp(a, b, o.key); if (c) return o.desc ? -c : c; } return 0; });
  const sameSort = (a, b, upTo = s.sort.length) => s.sort.slice(0, upTo).every(o => cmp(a, b, o.key) === 0);
  if (!s.itemize) {
    const out = [];
    for (const it of items) {
      const last = out.at(-1);
      if (last && sameSort(last, it)) { last.ids.push(...it.ids); for (const k of keys) if (k === "count") last.raw.count += 1; else if (JSON.stringify(last.raw[k]) !== JSON.stringify(it.raw[k])) last.raw[k] = MIXED; }
      else out.push({ ids: it.ids.slice(), raw: { ...it.raw } });
    }
    items = out;
  }
  const shown = s.fields.filter(f => !f.hidden);
  const editable = (k, ids) => { if (srcRows) return !!defs.get(k) && !defs.get(k).readOnly && ids.length === 1; if (PSEUDO.includes(k)) return false; return ids.every(eid => { const d = M.defOf(M.familyOf(p, M.element(p, eid)), k); return d && !d.readOnly && !d.formula; }); };
  // (O-T, behaviour-map §34 U64) a redundant room's area cell says so (its area is another room's, counted once)
  const redundant = (it, k) => s.category === "room" && k === "area" && it.ids.length === 1 && (ev.values(it.ids[0]) || {}).redundant === true;
  const itemRow = (it) => ({ kind: "item", ids: it.ids, cells: shown.map(f => ({ key: f.key, value: it.raw[f.key], text: redundant(it, f.key) ? t("ui.redundantRoom", {}, lang) : text(f.key, it.raw[f.key]), editable: editable(f.key, it.ids) })) });
  const sums = (group) => {
    const ids = group.flatMap(g => g.ids);
    return shown.map(f => {
      if (f.key === "count") return group.reduce((n, g) => n + (typeof g.raw.count === "number" ? g.raw.count : g.ids.length), 0);
      const d = defOf(f.key); if (!d || !TOTALS.has(d.kind)) return null;
      return ids.reduce((n, eid) => n + (Number((ev.values(eid) || {})[f.key]) || 0), 0);
    });
  };
  const totalRow = (kind, group, title) => {
    const sm = sums(group);
    return { kind, ids: group.flatMap(g => g.ids), cells: shown.map((f, i) => ({ key: f.key, value: sm[i], text: sm[i] !== null ? text(f.key, sm[i]) : i === 0 ? title : "", editable: false })) };
  };
  const out = [];
  const emit = (group, level) => {
    if (level >= s.sort.length) { for (const it of group) out.push(itemRow(it)); return; }
    const o = s.sort[level];
    for (let i = 0; i < group.length;) {
      let j = i + 1; while (j < group.length && sameSort(group[i], group[j], level + 1)) j++;
      const part = group.slice(i, j), title = text(o.key, part[0].raw[o.key]);
      if (o.header) out.push({ kind: "header", ids: part.flatMap(g => g.ids), cells: [{ key: o.key, value: part[0].raw[o.key], text: title, editable: false }] });
      emit(part, level + 1);
      if (o.footer) out.push(totalRow("footer", part, title));
      if (o.blank) out.push({ kind: "blank", ids: [], cells: [] });
      i = j;
    }
  };
  emit(items, 0);
  if (s.grandTotals) out.push(totalRow("total", items, t("ui.sch.grandTotal", {}, lang)));
  return { name: s.name, head: shown.map(f => f.heading || (F.get(f.key) || { label: f.key }).label), keys: shown.map(f => f.key), rows: out };
}
export function setCell(p, ev, id, rowIds, key, text) {
  const s = schedule(p, id); if (!s) fail("NO_SCHEDULE", { id });
  if (!rowIds || !rowIds.length) fail("NOTHING");
  if (SOURCES.has(s.category)) return SOURCES.get(s.category).set(p, ev, rowIds, key, text);
  if (PSEUDO.includes(key)) fail("READ_ONLY", { param: key });
  const els = rowIds.map(eid => { const e = M.element(p, eid); if (!e) fail("NO_ELEMENT", { id: eid }); return e; });
  const def = M.defOf(M.familyOf(p, els[0]), key); if (!def) fail("UNKNOWN_PARAM", { param: key });
  if (def.readOnly || def.formula) fail("READ_ONLY", { param: key });
  const v = parseValue(def, text, { unit: p.units.length }); if (v === undefined) fail("KIND", { param: key, kind: def.kind });
  if (def.scope === "type") return [...new Set(els.map(e => e.type))].reduce((q, ty) => M.setTypeParam(q, ty, key, v), p);
  return els.reduce((q, e) => M.setParam(q, e.id, key, v), p);
}
// how many elements a cell's edit reaches (a type parameter: every element of the row's types)
export function cellReach(p, rowIds, key) {
  const e = M.element(p, rowIds[0]), def = e && M.defOf(M.familyOf(p, e), key);
  if (def && def.scope === "type") return new Set(rowIds.map(x => M.element(p, x).type)).size && [...new Set(rowIds.map(x => M.element(p, x).type))].reduce((n, ty) => n + M.instancesOf(p, ty).length, 0);
  return rowIds.length;
}
export function toText(R, { delimiter = "\t", qualifier = '"', headers = "one" } = {}) {
  const q = (s) => (qualifier ? qualifier + String(s).split(qualifier).join(qualifier + qualifier) + qualifier : String(s));
  const lines = [];
  if (headers === "one") lines.push(R.head.map(q).join(delimiter));
  for (const r of R.rows) lines.push(r.kind === "blank" ? "" : r.cells.map(c => q(c.text)).join(delimiter));
  return lines.join("\r\n") + "\r\n";
}
void byLibId;
