// Visibility and graphics of the active view (p2a-spec.md §11, behaviour-map §17): one table of model categories and
// one of annotation categories, each row: visible, halftone, projection line (colour, weight, pattern), cut line,
// fill colour, transparency, detail level (model categories only), and Reset. Rows a template controls are read-only
// with the template's name. Opened for selected elements, the same row sets those elements' own overrides.
import { h } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective, ANNOTATION, SHEET_CATS } from "../views/effective.js";
import { S, project, attempt } from "./state.js";
import { t } from "../i18n.js";

const dlg = () => document.getElementById("vg");
let els = null;   // element mode: the elements whose overrides are edited
export function openVG(list = null) { els = list && list.length ? list.slice() : null; render(); if (!dlg().open) dlg().showModal(); }
export const isOpen = () => dlg().open;
export function refresh() { if (dlg().open) render(); }
const MODEL = M.CATEGORIES.filter(c => c !== "level" && !ANNOTATION.has(c));
const ANNOT = ["tag", ...[...ANNOTATION].filter(c => c !== "tag" && !SHEET_CATS.has(c))];
function render() {
  const p = project(); if (!S.view || !VM.view(p, S.view)) { dlg().close(); return; }
  const e = effective(p, S.view), host = e.dependent ? e.annotHost : S.view, v = VM.view(p, host);
  const tpl = e.controlled.has("overrides") ? VM.template(p, VM.view(p, host).template) : null;
  const write = (which, part) => attempt(q => VM.mergeOverride(q, host, which, part));
  const rowOf = (which, label, cur, model, ro) => {
    const line = (k) => {
      const o = cur[k] || {};
      return [h("input", { type: "color", "data-vg": k + "-color", value: o.color || "#2b2f33", disabled: ro, onchange: (ev) => write(which, { [k]: { ...o, color: ev.target.value } }) }),
        h("select", { "data-vg": k + "-weight", disabled: ro, onchange: (ev) => write(which, { [k]: { ...o, weight: ev.target.value ? Number(ev.target.value) : undefined } }) }, h("option", { value: "" }, "—"), [1, 2, 3, 4, 5, 6, 7, 8].map(n => h("option", { value: n, selected: o.weight === n }, String(n)))),
        h("select", { "data-vg": k + "-dash", disabled: ro, onchange: (ev) => write(which, { [k]: { ...o, dash: ev.target.value || undefined } }) }, h("option", { value: "" }, "—"), VM.DASHES.map(d => h("option", { value: d, selected: o.dash === d }, t("ui.vg.dash." + d))))];
    };
    return h("tr", { "data-vg-row": which.cat || which.el },
      h("th", {}, label),
      h("td", {}, h("input", { type: "checkbox", "data-vg": "visible", checked: cur.visible !== false, disabled: ro, onchange: (ev) => write(which, { visible: ev.target.checked ? null : false }) })),
      h("td", {}, h("input", { type: "checkbox", "data-vg": "halftone", checked: !!cur.halftone, disabled: ro, onchange: (ev) => write(which, { halftone: ev.target.checked || null }) })),
      h("td", { class: "line" }, line("proj")), h("td", { class: "line" }, model ? line("cut") : null),
      h("td", {}, h("input", { type: "color", "data-vg": "fill", value: cur.fill?.color || "#ffffff", disabled: ro, onchange: (ev) => write(which, { fill: { color: ev.target.value } }) })),
      h("td", {}, h("input", { type: "text", class: "short", "data-vg": "transparency", value: String(cur.transparency ?? 0), disabled: ro, onchange: (ev) => { const n = Number(ev.target.value); if (n >= 0 && n <= 100) write(which, { transparency: n || null }); } })),
      h("td", {}, model ? h("select", { "data-vg": "detail", disabled: ro, onchange: (ev) => write(which, { detail: ev.target.value || null }) }, h("option", { value: "" }, t("ui.vg.byView")), VM.DETAILS.map(d => h("option", { value: d, selected: cur.detail === d }, t("ui.v.detail." + d)))) : null),
      h("td", {}, h("button", { type: "button", class: "btn small ghost", "data-vg": "reset", disabled: ro || !Object.keys(cur).length, onclick: () => attempt(q => VM.setOverride(q, host, which, null)) }, t("ui.vg.reset"))));
  };
  const head = h("tr", {}, [t("ui.vg.category"), t("ui.vg.visible"), t("ui.vg.halftone"), t("ui.vg.proj"), t("ui.vg.cut"), t("ui.vg.fill"), t("ui.vg.transparency"), t("ui.vg.detail"), ""].map(x => h("th", {}, x)));
  const body = [];
  if (els) {
    body.push(h("p", { class: "quiet" }, t("ui.vg.elements", { n: els.length })));
    body.push(h("table", { class: "vg-table" }, head, els.filter(id => M.element(p, id)).map(id => rowOf({ el: id }, t("cat." + M.element(p, id).category) + " " + id, v.overrides.el[id] || {}, !ANNOTATION.has(M.element(p, id).category), false))));
  } else {
    if (tpl) body.push(h("p", { class: "quiet", "data-vg-template": tpl.id }, t("ui.vg.controlled", { name: tpl.name })));
    body.push(h("h3", {}, t("ui.vg.model")), h("table", { class: "vg-table" }, head, MODEL.map(c => rowOf({ cat: c }, t("cat." + c), v.overrides.cat[c] || {}, true, !!tpl))));
    body.push(h("h3", {}, t("ui.vg.annotation")), h("table", { class: "vg-table" }, head.cloneNode(true), ANNOT.filter(c => M.CATEGORIES.includes(c)).map(c => rowOf({ cat: c }, t("cat." + c), v.overrides.cat[c] || {}, false, !!tpl))));
  }
  dlg().replaceChildren(h("form", { method: "dialog", onsubmit: (ev) => ev.preventDefault() },
    h("header", {}, h("h2", {}, t("ui.vg.title", { name: VM.view(p, S.view).name })), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    body, h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn primary", onclick: () => dlg().close() }, t("ui.close")))));
}
