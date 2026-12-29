// The type editor (p1-spec.md §8), a modal over a draft of the project: the family's types (duplicate, rename,
// delete), the chosen type's parameters, a layered type's layers (function, material, thickness, core; added,
// removed, moved; checked as they are typed, with a section drawing), and for a loadable family its parameters:
// user parameters added or removed, formulas entered on them and on the driving built-ins, a formula's error
// marked where it is. Nothing reaches the project until Apply, which is one step of undo; the footer says how many
// elements will change. Duplicating gives the new type to the selected elements of this family (as the other
// program does, behaviour-map §34 U41); the checkbox in the footer, ticked then, can be cleared to keep their type.
import { h, s } from "./dom.js";
import * as M from "../model.js";
import { GROUPS, LAYERED, LAYER_FUNCTIONS, USER_KINDS, DIM } from "../params.js";
import { FormulaError } from "../formula.js";
import { S, project, commit, message, formulaMessage } from "./state.js";
import { t, say } from "../i18n.js";
import { field, show, showU, labelOf, famName, typeName, formulaText } from "./fields.js";

let st = null;
const dlg = () => document.getElementById("type-editor");
export function openTypeEditor(typeId) {
  const p = project(), fam = M.familyOf(p, M.type(p, typeId));
  st = { orig: p, draft: p, famId: fam.id, typeId, tab: "type", useNew: false, lastNew: null, err: null, ferr: {}, layers: null, layerErr: null, naming: null, nameText: "", add: { name: "", kind: "length", scope: "type", group: "other", formula: "" } };
  render(); const d = dlg(); if (!d.open) d.showModal();
}
export const isOpen = () => !!(st && dlg().open);
export const refresh = () => render();
function close() { st = null; dlg().close(); }
function tryDraft(fn) {
  try { const out = fn(st.draft); st.draft = Array.isArray(out) ? out[0] : out; st.err = null; render(); return out; }
  catch (e) { st.err = message(e, st.draft); render(); return null; }
}
function changedCount() {
  const a = M.family(st.orig, st.famId), b = M.family(st.draft, st.famId);
  if (!a || !b || a === b) return 0;
  if (a.params !== b.params) return M.elementsOf(st.draft, a.category).filter(e => e.family === st.famId).length;
  const old = new Map(a.types.map(ty => [ty.id, ty]));
  return b.types.filter(ty => old.has(ty.id) && old.get(ty.id) !== ty).reduce((n, ty) => n + M.instancesOf(st.draft, ty.id).length, 0);
}
function render() {
  const d = dlg(); if (!st) return;
  const p = st.draft, fam = M.family(p, st.famId), ty = M.type(p, st.typeId) || fam.types[0];
  st.typeId = ty.id;
  const tabs = [["type", t("ui.te.tabType")]];
  if (LAYERED.has(fam.template)) tabs.push(["layers", t("ui.layers")]);
  if (fam.kind === "loadable") tabs.push(["family", t("ui.te.tabFamily")]);
  if (!tabs.some(x => x[0] === st.tab)) st.tab = "type";
  const body = st.tab === "layers" ? layersTab(p, fam, ty) : st.tab === "family" ? familyTab(p, fam) : typeTab(p, fam, ty);
  const n = changedCount();
  d.replaceChildren(h("form", { method: "dialog", class: "te", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, t("ui.te.title")), h("span", { class: "quiet" }, famName(fam) + " · " + t("cat." + fam.category) + " · " + t("familyKind." + fam.kind)),
      h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.cancel"), onclick: close }, "×")),
    h("div", { class: "te-main" },
      h("aside", { class: "te-types" }, h("h3", {}, t("ui.te.types")),
        h("ul", {}, fam.types.map(x => h("li", {}, h("button", { type: "button", class: "type-item" + (x.id === ty.id ? " on" : ""), "data-type": x.id, onclick: () => { st.typeId = x.id; st.layers = null; st.layerErr = null; st.naming = null; render(); } },
          typeName(x), h("span", { class: "count" }, String(M.instancesOf(p, x.id).length)))))),
        naming(p, ty)),
      h("section", { class: "te-body" },
        h("nav", { class: "tabs" }, tabs.map(([k, l]) => h("button", { type: "button", class: "tab" + (st.tab === k ? " on" : ""), "data-tab": k, onclick: () => { st.tab = k; render(); } }, l))),
        st.err ? h("p", { class: "error", "data-error": "te" }, st.err) : null,
        body)),
    h("footer", {},
      h("span", { class: "quiet", "data-changes": n }, t("ui.te.willChange", { n })),
      st.lastNew ? h("label", { class: "check" }, h("input", { type: "checkbox", "data-key": "useNew", checked: st.useNew, onchange: (e) => { st.useNew = e.target.checked; } }), t("ui.te.useNew")) : null,
      h("span", { class: "grow" }),
      h("button", { type: "button", class: "btn", "data-act": "cancel", onclick: close }, t("ui.cancel")),
      h("button", { type: "button", class: "btn primary", "data-act": "apply", onclick: apply }, t("ui.apply")))));
}
function apply() {
  let p = st.draft;
  try {
    if (st.useNew && st.lastNew) for (const id of S.sel) { const el = M.element(p, id); if (el && el.family === st.famId) p = M.changeType(p, id, st.lastNew); }
  } catch (e) { st.err = message(e, p); render(); return; }
  close(); commit(p);
}
// duplicate / rename / delete
function naming(p, ty) {
  const box = h("div", { class: "te-naming" });
  if (st.naming) {
    const input = h("input", { type: "text", value: st.nameText, "data-key": "typeName", oninput: (e) => { st.nameText = e.target.value; } });
    const ok = () => {
      if (st.naming === "dup") { const out = tryDraft(q => M.duplicateType(q, st.typeId, st.nameText)); if (out) { st.typeId = out[1]; st.lastNew = out[1]; st.useNew = S.sel.some(id => { const el = M.element(st.draft, id); return !!el && el.family === st.famId; }); st.naming = null; st.layers = null; render(); } }
      else if (tryDraft(q => M.renameType(q, st.typeId, st.nameText))) { st.naming = null; render(); }
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ok(); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); st.naming = null; render(); } });
    box.append(h("label", { class: "stack" }, t(st.naming === "dup" ? "ui.te.newName" : "ui.te.rename"), input),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn primary", "data-act": "name-ok", onclick: ok }, t("ui.ok")), h("button", { type: "button", class: "btn", onclick: () => { st.naming = null; render(); } }, t("ui.cancel"))));
    setTimeout(() => input.focus(), 0);
  } else box.append(h("div", { class: "actions" },
    h("button", { type: "button", class: "btn", "data-act": "duplicate", onclick: () => { st.naming = "dup"; st.nameText = M.nextName(typeName(ty)); render(); } }, t("ui.te.duplicate")),
    h("button", { type: "button", class: "btn", "data-act": "rename", onclick: () => { st.naming = "rename"; st.nameText = typeName(ty); render(); } }, t("ui.te.renameBtn")),
    h("button", { type: "button", class: "btn danger", "data-act": "delete-type", onclick: () => tryDraft(q => M.deleteType(q, st.typeId)) }, t("ui.act.delete"))));
  return box;
}
function typeTab(p, fam, ty) {
  const tv = M.typeValuesOf(p, ty.id), out = h("div", { class: "te-params" });
  const defs = fam.params.filter(d => d.scope === "type");
  if (!defs.length) out.append(h("p", { class: "quiet" }, t("ui.te.noTypeParams")));
  for (const g of GROUPS) {
    const ds = defs.filter(d => d.group === g); if (!ds.length) continue;
    out.append(h("h4", {}, t("group." + g)));
    for (const d of ds) {
      const ro = d.readOnly || !!d.formula;
      out.append(h("label", { class: "row" + (ro ? " ro" : "") + (d.formula ? " formula" : ""), "data-key": d.key }, h("span", { class: "lbl" }, labelOf(d)),
        ro ? h("span", { class: "val", title: d.formula ? t("ui.props.formula", { f: formulaText(fam, d) }) : t("ui.readOnly") }, d.formula ? h("b", { class: "fx" }, "ƒ ") : null, showU(p, d, tv[d.key]))
          : field(p, d, tv[d.key], { onSet: (v) => tryDraft(q => M.setTypeParam(q, ty.id, d.key, v)), onBad: () => { st.err = t("ui.badValue", { what: labelOf(d) }); render(); } })));
    }
  }
  return out;
}
// ---- layers
function layersTab(p, fam, ty) {
  if (!st.layers) st.layers = (ty.layers || []).map(l => ({ ...l }));
  const L = st.layers, set = () => {
    const why = M.layersProblem(st.draft, L);
    if (why) { st.layerErr = t("err.model." + why); render(); return; }
    st.layerErr = null; tryDraft(q => M.setLayers(q, ty.id, L));
  };
  const total = L.reduce((a, l) => a + (Number(l.thickness) || 0), 0);
  const rows = L.map((l, i) => h("tr", { "data-layer": i, class: l.core ? "core" : "" },
    h("td", { class: "num" }, String(i + 1)),
    h("td", {}, h("select", { "data-key": "function", onchange: (e) => { l.function = e.target.value; set(); } }, LAYER_FUNCTIONS.map(f => h("option", { value: f, selected: f === l.function }, t("layer." + f))))),
    h("td", {}, h("select", { "data-key": "material", onchange: (e) => { l.material = e.target.value; set(); } }, p.materials.map(m => h("option", { value: m.id, selected: m.id === l.material }, say(m.name))))),
    h("td", {}, field(p, { key: "thickness", kind: "length" }, l.thickness, { onSet: (v) => { l.thickness = v; set(); }, onBad: () => { st.layerErr = t("ui.badValue", { what: t("param.thickness") }); render(); } })),
    h("td", {}, h("input", { type: "checkbox", "data-key": "core", checked: l.core, title: t("ui.te.core"), onchange: (e) => { l.core = e.target.checked; set(); } })),
    h("td", { class: "tools" },
      h("button", { type: "button", class: "btn ghost", title: t("ui.te.up"), disabled: i === 0, onclick: () => { [L[i - 1], L[i]] = [L[i], L[i - 1]]; set(); } }, "↑"),
      h("button", { type: "button", class: "btn ghost", title: t("ui.te.down"), disabled: i === L.length - 1, onclick: () => { [L[i + 1], L[i]] = [L[i], L[i + 1]]; set(); } }, "↓"),
      h("button", { type: "button", class: "btn ghost", title: t("ui.te.removeLayer"), "data-act": "remove-layer", onclick: () => { L.splice(i, 1); set(); } }, "−"))));
  return h("div", { class: "te-layers" },
    h("p", { class: "quiet" }, t(fam.template === "wall" ? "ui.te.layersWall" : "ui.te.layersSlab")),
    h("table", { class: "layers" }, h("tr", {}, ["#", t("ui.te.function"), t("kind.material"), t("param.thickness"), t("ui.te.core"), ""].map(x => h("th", {}, x))), rows,
      h("tr", { class: "total" }, h("td", {}), h("td", { colspan: 2 }, t("ui.te.total")), h("td", { class: "num", "data-total": total }, show(p, { kind: "length" }, total) + " " + p.units.length), h("td", { colspan: 2 }))),
    st.layerErr ? h("p", { class: "error", "data-error": "layers" }, st.layerErr) : null,
    h("button", { type: "button", class: "btn", "data-act": "add-layer", onclick: () => { L.push({ function: "finish1", material: p.materials[0].id, thickness: 1, core: false }); set(); } }, t("ui.te.addLayer")),
    section(p, L));
}
function section(p, L) {
  const total = L.reduce((a, l) => a + Math.max(0, Number(l.thickness) || 0), 0) || 1, W = 360, H = 70, kids = [];
  let x = 0;
  for (const l of L) {
    const w = Math.max(0, l.thickness) / total * W, m = M.material(p, l.material);
    kids.push(s("rect", { x, y: 0, width: Math.max(w, l.function === "membrane" ? 1.5 : 0), height: H, fill: m ? m.color : "#ccc", class: l.core ? "core" : "" }));
    x += w;
  }
  const c = L.map((l, i) => (l.core ? i : -1)).filter(i => i >= 0);
  if (c.length) { let a = 0, b = 0; L.forEach((l, i) => { if (i < c[0]) a += Math.max(0, l.thickness); if (i <= c.at(-1)) b += Math.max(0, l.thickness); }); kids.push(s("rect", { x: a / total * W, y: 0.5, width: (b - a) / total * W, height: H - 1, class: "core-box" })); }
  return h("figure", { class: "section" }, s("svg", { viewBox: `-2 -2 ${W + 4} ${H + 4}`, width: W + 4, height: H + 4 }, kids), h("figcaption", { class: "quiet" }, t("ui.te.sectionNote")));
}
// ---- family parameters and formulas
function familyTab(p, fam) {
  const out = h("div", { class: "te-family" });
  out.append(h("p", { class: "quiet" }, t("ui.te.formulaNote")));
  const rows = [];
  for (const d of fam.params) {
    if (d.key === "mark" || d.key === "comments") continue;
    const can = !d.readOnly && DIM[d.kind] && (!d.builtin || d.formulaOk);
    const fe = st.ferr[d.key];
    const input = can ? h("input", { type: "text", class: "formula-input" + (fe ? " bad" : ""), "data-formula": d.key, spellcheck: "false", value: fe ? fe.text : formulaText(fam, d), placeholder: t("ui.te.noFormula"),
      onchange: (e) => setFormula(d.key, e.target.value), onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } } }) : h("span", { class: "quiet" }, d.readOnly ? t("ui.te.workedOut") : "—");
    rows.push(h("tr", { "data-param": d.key, class: d.builtin ? "builtin" : "user" },
      h("td", {}, labelOf(d)), h("td", {}, t("kind." + d.kind)), h("td", {}, scopeCell(fam, d)), h("td", { class: "fcell" }, input, fe ? errorLine(fe) : null),
      h("td", {}, d.builtin ? "" : h("button", { type: "button", class: "btn ghost", "data-act": "remove-param", title: t("ui.te.removeParam"), onclick: () => tryDraft(q => M.removeParamDef(q, fam.id, d.key)) }, "−"))));
  }
  out.append(h("table", { class: "params" }, h("tr", {}, [t("ui.te.param"), t("ui.te.kind"), t("ui.te.scope"), t("ui.te.formula"), ""].map(x => h("th", {}, x))), rows));
  // a new user parameter
  const a = st.add, fe = st.ferr.__new;
  out.append(h("h4", {}, t("ui.te.addParam")), h("div", { class: "add-param" },
    h("label", { class: "stack" }, t("param.name"), h("input", { type: "text", "data-key": "newName", value: a.name, oninput: (e) => { a.name = e.target.value; } })),
    h("label", { class: "stack" }, t("ui.te.kind"), h("select", { "data-key": "newKind", onchange: (e) => { a.kind = e.target.value; } }, USER_KINDS.map(k => h("option", { value: k, selected: k === a.kind }, t("kind." + k))))),
    h("label", { class: "stack" }, t("ui.te.scope"), h("select", { "data-key": "newScope", onchange: (e) => { a.scope = e.target.value; } }, ["type", "instance"].map(k => h("option", { value: k, selected: k === a.scope }, t("scope." + k))))),
    h("label", { class: "stack" }, t("ui.te.group"), h("select", { "data-key": "newGroup", onchange: (e) => { a.group = e.target.value; } }, GROUPS.map(k => h("option", { value: k, selected: k === a.group }, t("group." + k))))),
    h("label", { class: "stack wide" }, t("ui.te.formula"), h("input", { type: "text", class: "formula-input" + (fe ? " bad" : ""), "data-key": "newFormula", spellcheck: "false", value: a.formula, oninput: (e) => { a.formula = e.target.value; } }), fe ? errorLine(fe) : null),
    h("button", { type: "button", class: "btn", "data-act": "add-param", onclick: () => {
      try { st.draft = M.addParamDef(st.draft, fam.id, { name: a.name, kind: a.kind, scope: a.scope, group: a.group, formula: a.formula.trim() || null }); st.ferr.__new = null; st.err = null; st.add = { name: "", kind: a.kind, scope: a.scope, group: a.group, formula: "" }; }
      catch (e) { if (e instanceof FormulaError) st.ferr.__new = { msg: formulaMessage(e), text: a.formula, pos: e.pos, len: e.len }; else st.err = message(e, st.draft); }
      render();
    } }, t("ui.te.addParamBtn"))));
  return out;
}
// a loadable family's material parameter: its author chooses type or instance (model.js setParamScope)
function scopeCell(fam, d) {
  if (d.kind !== "material" || fam.kind !== "loadable") return t("scope." + d.scope);
  return h("select", { "data-scope": d.key, title: t("ui.te.scopeNote"), onchange: (e) => tryDraft(q => M.setParamScope(q, fam.id, d.key, e.target.value)) },
    ["type", "instance"].map(k => h("option", { value: k, selected: k === d.scope }, t("scope." + k))));
}
function setFormula(key, text) {
  try { st.draft = M.setFormula(st.draft, st.famId, key, text.trim() ? text : null); delete st.ferr[key]; st.err = null; }
  catch (e) { if (e instanceof FormulaError) st.ferr[key] = { msg: formulaMessage(e), text, pos: e.pos, len: e.len }; else st.err = message(e, st.draft); }
  render();
}
// the message, and the formula with the place of the error marked
function errorLine(fe) {
  const a = Math.max(0, Math.min(fe.pos, fe.text.length)), b = Math.max(a + 1, Math.min(fe.text.length, a + (fe.len || 1)));
  return h("div", { class: "formula-error", "data-error": "formula" }, h("div", {}, fe.msg),
    h("code", {}, fe.text.slice(0, a), h("mark", {}, fe.text.slice(a, b) || " "), fe.text.slice(b)));
}
