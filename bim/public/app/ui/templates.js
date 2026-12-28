// View templates (p2a-spec.md §11, behaviour-map §17): the list; a new one from the active view; duplicate, rename,
// delete; the editor with one row per property and its Include box; apply to or assign to the active view.
import { h } from "./dom.js";
import * as VM from "../views/model.js";
import { S, project, attempt, notify } from "./state.js";
import { t } from "../i18n.js";

const dlg = () => document.getElementById("templates");
let chosen = null;
export function openTemplates() { render(); if (!dlg().open) dlg().showModal(); }
export const isOpen = () => dlg().open;
export function refresh() { if (dlg().open) render(); }
const sel = (key, list, cur, on) => h("select", { "data-key": key, onchange: (e) => on(e.target.value) }, list.map(([v, txt]) => h("option", { value: v, selected: v === cur }, txt)));
function render() {
  const p = project(), list = VM.templates(p);
  if (!list.some(x => x.id === chosen)) chosen = list[0] ? list[0].id : null;
  const tp = chosen && VM.template(p, chosen);
  const set = (patch) => attempt(q => VM.setTemplate(q, chosen, patch));
  const left = h("ul", { class: "tpl-list" }, list.map(x => h("li", {}, h("button", { type: "button", class: "type-name" + (x.id === chosen ? " on" : ""), "data-tpl": x.id, onclick: () => { chosen = x.id; render(); } }, x.name, h("span", { class: "count" }, t("ui.tpl.for." + x.for))))));
  const fromView = () => { if (!S.view) return; const v = VM.view(p, S.view); const n = prompt(t("ui.v.templateName"), v.name); if (!n) return; const out = attempt(q => VM.addTemplate(q, { name: n, from: S.view })); if (out) { chosen = out[1]; render(); } };
  const rows = [];
  if (tp) {
    const r = (k, ctl) => h("tr", { "data-tpl-row": k }, h("th", {}, t("ui.tpl.key." + k)),
      h("td", { class: "c" }, h("input", { type: "checkbox", "data-include": k, checked: !!tp.include[k], onchange: (e) => set({ include: { [k]: e.target.checked } }) })), h("td", {}, ctl));
    rows.push(r("scale", h("input", { type: "text", class: "short", "data-tpl-value": "scale", value: String(tp.values.scale), onchange: (e) => { const n = Number(e.target.value); if (Number.isInteger(n)) set({ values: { scale: n } }); else notify(t("ui.badValue", { what: t("ui.v.scale") }), "error"); } })));
    rows.push(r("detail", sel("tpl-detail", VM.DETAILS.map(d => [d, t("ui.v.detail." + d)]), tp.values.detail, (x) => set({ values: { detail: x } }))));
    rows.push(r("display", sel("tpl-display", VM.DISPLAYS.map(d => [d, t("ui.v.display." + d)]), tp.values.display, (x) => set({ values: { display: x } }))));
    rows.push(r("style", sel("tpl-style", VM.STYLES.map(d => [d, t("ui.v.style." + d)]), tp.values.style, (x) => set({ values: { style: x } }))));
    if (tp.for === "plan" || tp.for === "ceiling") {
      rows.push(r("range", h("span", { class: "quiet" }, tp.values.range ? t("ui.tpl.rangeFrom") : t("ui.none"))));
      rows.push(r("underlayOrient", sel("tpl-underlay", [["down", t("ui.v.underlay.down")], ["up", t("ui.v.underlay.up")]], tp.values.underlayOrient, (x) => set({ values: { underlayOrient: x } }))));
    }
    if (tp.for === "section" || tp.for === "elevation") rows.push(r("farClip", sel("tpl-farclip", VM.FAR_CLIPS.map(d => [d, t("ui.v.farClip." + d)]), tp.values.farClip, (x) => set({ values: { farClip: x } }))));
    rows.push(r("catOverrides", h("span", { class: "quiet" }, t("ui.tpl.overrides", { n: Object.keys(tp.values.catOverrides || {}).length }))));
  }
  const users = tp ? p.views.filter(v => v.template === tp.id).map(v => v.name) : [];
  dlg().replaceChildren(h("form", { method: "dialog", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, t("ui.tpl.title")), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    h("div", { class: "tpl" }, h("div", {}, left,
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn small", "data-act": "tpl-new", onclick: fromView }, t("ui.tpl.fromView")),
        tp ? h("button", { type: "button", class: "btn small", "data-act": "tpl-rename", onclick: () => { const n = prompt(t("ui.tpl.rename"), tp.name); if (n) attempt(q => VM.renameTemplate(q, tp.id, n)); } }, t("ui.tpl.renameBtn")) : null,
        tp ? h("button", { type: "button", class: "btn small", "data-act": "tpl-dup", onclick: () => { const n = prompt(t("ui.tpl.rename"), tp.name + " 2"); if (!n) return; const out = attempt(q => { let [r, id] = VM.addTemplate(q, { name: n, for: tp.for }); r = VM.setTemplate(r, id, { include: tp.include, values: tp.values }); return [r, id]; }); if (out) { chosen = out[1]; render(); } } }, t("ui.tpl.dup")) : null,
        tp ? h("button", { type: "button", class: "btn small danger", "data-act": "tpl-delete", onclick: () => attempt(q => VM.removeTemplate(q, tp.id)) }, t("ui.tpl.delete")) : null)),
      tp ? h("div", {}, h("h3", {}, tp.name), h("table", { class: "tpl-table" }, h("tr", {}, [t("ui.tpl.property"), t("ui.tpl.include"), t("ui.tpl.value")].map(x => h("th", {}, x))), rows),
        h("p", { class: "quiet", "data-tpl-users": users.length }, users.length ? t("ui.tpl.users", { list: users.join(", ") }) : t("ui.tpl.noUsers")),
        S.view ? h("div", { class: "actions" },
          h("button", { type: "button", class: "btn small", "data-act": "tpl-apply", onclick: () => attempt(q => VM.applyTemplate(q, S.view, tp.id)) }, t("ui.tpl.apply")),
          h("button", { type: "button", class: "btn small primary", "data-act": "tpl-assign", onclick: () => attempt(q => VM.assignTemplate(q, [S.view], tp.id)) }, t("ui.tpl.assign"))) : null)
        : h("p", { class: "quiet" }, t("ui.tpl.none"))),
    h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn primary", onclick: () => dlg().close() }, t("ui.close")))));
}
