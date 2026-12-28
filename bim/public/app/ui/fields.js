// Values shown and typed: one field per parameter kind, in the project's unit and the interface's language
// (decimal comma in Turkish fields; formulas keep a decimal point, p1-spec.md §3.1).
import { h } from "./dom.js";
import * as M from "../model.js";
import { formatValue, parseValue } from "../params.js";
import { parse, display } from "../formula.js";
import { t, say, label, lang } from "../i18n.js";

export const labelOf = (def) => (def.builtin ? label(def.key) : def.name || def.key);
export const famName = (f) => say(f.name);
export const typeName = (ty) => say(ty.name);
export const fullTypeName = (p, typeId) => { const ty = M.type(p, typeId), f = M.familyOf(p, ty); return f ? famName(f) + ": " + typeName(ty) : ""; };
export const unitWord = (def, p) => (def.kind === "length" ? p.units.length : "");
export function show(p, def, v) {
  return formatValue(def, v, { unit: p.units.length, lang: lang(), nameOf: (id) => (id ? M.nameOf(p, id, lang()) : "—"), word: (k) => t(k) });
}
// a value to read (not to type): lengths with their unit
export const showU = (p, def, v) => { const x = show(p, def, v); return def.kind === "length" && x !== "" ? x + " " + p.units.length : x; };
// a formula's text in the language (the stored form uses keys)
export function formulaText(fam, def) {
  if (!def.formula) return "";
  try {
    const by = new Map(fam.params.map(d => [d.key, d]));
    return display(parse(def.formula, { names: new Map(fam.params.map(d => [d.key, d.key])) }), (k) => (by.get(k) ? labelOf(by.get(k)) : k), lang());
  } catch { return def.formula; }
}
// the field for a value: onSet(value) is called with a stored value, onBad() when the text cannot be read
export function field(p, def, v, { onSet, onBad, readOnly, mixed, nullable } = {}) {
  const ro = readOnly || def.readOnly;
  const attrs = { "data-key": def.key, disabled: ro, title: ro ? t("ui.readOnly") : null };
  if (def.kind === "yesno") return h("input", { ...attrs, type: "checkbox", checked: !!v && !mixed, onchange: (e) => onSet(e.target.checked) });
  const options = (list) => h("select", { ...attrs, onchange: (e) => onSet(e.target.value === "" ? null : e.target.value) },
    mixed ? h("option", { value: "", selected: true, disabled: true }, "—") : null,
    list.map(([val, text]) => h("option", { value: val ?? "", selected: !mixed && (val ?? null) === (v ?? null) }, text)));
  if (def.kind === "choice") return options(def.options.map(o => [o, t("choice." + o)]));
  if (def.kind === "level") return options([...(def.nullable || v === null ? [[null, t("ui.none")]] : []), ...M.levels(p).map(l => [l.id, say(l.values.name)])]);
  if (def.kind === "material") return options([[null, t("ui.none")], ...p.materials.map(m => [m.id, say(m.name)])]);
  const text = mixed ? "" : def.kind === "length" ? show(p, def, v) : def.kind === "area" || def.kind === "volume" || def.kind === "angle" ? show(p, def, v).replace(/\s*(m²|m³|°)$/, "") : v === null || v === undefined ? "" : def.kind === "number" ? show(p, def, v) : String(v);
  const input = h("input", { ...attrs, type: "text", value: text, placeholder: mixed ? "—" : "", spellcheck: "false",
    onchange: (e) => { const x = parseValue(def, e.target.value, { unit: p.units.length }); if (x === undefined) { onBad && onBad(); e.target.value = text; } else onSet(x); },
    onkeydown: (e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") { e.target.value = text; e.target.blur(); } } });
  const unit = def.kind === "length" ? p.units.length : def.kind === "area" ? "m²" : def.kind === "volume" ? "m³" : def.kind === "angle" ? "°" : "";
  return unit ? h("span", { class: "with-unit" }, input, h("span", { class: "unit" }, unit)) : input;
}
