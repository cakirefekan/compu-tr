// The level and grid manager (p1-spec.md §8): every level with its name, elevation, whether it is a building storey
// and has a plan; add one, delete one (refused, with what depends on it, while anything is constrained to it); the
// grid lines with their names. Each change is one step of undo.
import { h } from "./dom.js";
import * as M from "../model.js";
import { S, project, attempt, emit } from "./state.js";
import { t, say } from "../i18n.js";
import { field } from "./fields.js";

const dlg = () => document.getElementById("levels");
let err = null;
export function openLevels() { err = null; render(); const d = dlg(); if (!d.open) d.showModal(); }
export const isOpen = () => dlg().open;
export function refresh() { if (dlg().open) render(); }
function render() {
  const p = project(), fam = M.family(p, M.levels(p)[0].family), def = (k) => M.defOf(fam, k);
  const set = (id, k, v) => attempt(q => M.setParamMoving(q, id, k, v));
  const rows = M.levels(p).map(l => h("tr", { "data-level": l.id },
    h("td", {}, field(p, def("name"), l.values.name, { onSet: (v) => set(l.id, "name", v) })),
    h("td", {}, field(p, def("elevation"), l.values.elevation, { onSet: (v) => set(l.id, "elevation", v) })),
    h("td", { class: "c" }, field(p, def("buildingStory"), l.values.buildingStory, { onSet: (v) => set(l.id, "buildingStory", v) })),
    h("td", { class: "c" }, field(p, def("makePlan"), l.values.makePlan, { onSet: (v) => set(l.id, "makePlan", v) })),
    h("td", {}, h("button", { type: "button", class: "btn ghost", "data-act": "delete-level", title: t("ui.act.delete"), onclick: () => { const before = project(); attempt(q => M.removeLevel(q, l.id)); if (project() === before) { err = S.notice && S.notice.text; render(); } } }, "−"))));
  const grids = M.elementsOf(p, "grid"), gfam = grids[0] && M.familyOf(p, grids[0]);
  const top = M.levels(p).at(-1);
  dlg().replaceChildren(h("form", { method: "dialog", class: "lv", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, t("ui.lv.title")), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    h("h3", {}, t("ui.lv.levels")),
    h("table", { class: "lv-table" }, h("tr", {}, [t("param.name"), t("param.elevation"), t("param.buildingStory"), t("param.makePlan"), ""].map(x => h("th", {}, x))), rows),
    err ? h("p", { class: "error", "data-error": "levels" }, err) : null,
    h("button", { type: "button", class: "btn", "data-act": "add-level", onclick: () => { err = null; attempt(q => M.addLevel(q, { elevation: (top ? top.values.elevation : 0) + 300 })); render(); } }, t("ui.lv.add")),
    h("h3", {}, t("ui.lv.grids")),
    grids.length ? h("table", { class: "lv-table" }, h("tr", {}, [t("param.name"), t("param.bubbleStart"), t("param.bubbleEnd")].map(x => h("th", {}, x))),
      grids.map(g => h("tr", { "data-grid": g.id },
        h("td", {}, field(p, M.defOf(gfam, "name"), g.values.name, { onSet: (v) => set(g.id, "name", v) })),
        h("td", { class: "c" }, field(p, M.defOf(gfam, "bubbleStart"), !!g.values.bubbleStart, { onSet: (v) => set(g.id, "bubbleStart", v) })),
        h("td", { class: "c" }, field(p, M.defOf(gfam, "bubbleEnd"), g.values.bubbleEnd !== false, { onSet: (v) => set(g.id, "bubbleEnd", v) })))))
      : h("p", { class: "quiet" }, t("ui.lv.noGrids")),
    h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn primary", onclick: () => dlg().close() }, t("ui.close")))));
}
