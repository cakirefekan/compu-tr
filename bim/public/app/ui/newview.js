// New views and the PDF export (p2a-spec.md §11): a new floor or ceiling plan of a level, a new drafting view, and
// the PDF of the active 2D view or of the views ticked in a list (views/export.js; 3D views are not written).
import { h, download } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { viewsPdf } from "../views/export.js";
import { S, project, attempt, openView, notify, message } from "./state.js";
import { t, say, lang } from "../i18n.js";
import { fileSlug } from "../../core/zip.js";

const dlg = () => document.getElementById("newview");
export const isOpen = () => dlg().open;
// (the fields in the dialog's padded body; a value the tool refuses is said in the dialog too, not only behind it)
const err = () => dlg().querySelector(".dlg-err");
const tryMake = (fn) => { const out = attempt(fn), e = err(); if (e) { e.hidden = !!out; e.textContent = out ? "" : (S.notice && S.notice.text) || ""; } return out; };
const scaleBox = (sc) => h("span", { class: "with-unit" }, h("span", { class: "unit" }, "1:"), sc);
const shell = (title, body, ok) => {
  dlg().replaceChildren(h("form", { method: "dialog", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    h("div", { class: "dlg-body" }, body, h("p", { class: "dlg-err", role: "alert", hidden: true })), h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn", onclick: () => dlg().close() }, t("ui.cancel")), ok)));
  if (!dlg().open) dlg().showModal();
};
export function openNewPlan(kind = "plan") {
  const p = project(), lv = h("select", { "data-key": "new-level" }, M.levels(p).map(l => h("option", { value: l.id, selected: l.id === S.level }, say(l.values.name))));
  const k = h("select", { "data-key": "new-kind" }, [["plan", t("ui.v.kind.plan")], ["ceiling", t("ui.v.kind.ceiling")]].map(([v, x]) => h("option", { value: v, selected: v === kind }, x)));
  const sc = h("input", { type: "text", class: "short", "data-key": "new-scale", value: "100" });
  shell(t("ui.nv.plan"), [h("label", { class: "row" }, h("span", { class: "lbl" }, t("cat.level")), lv), h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.nv.kind")), k), h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.v.scale")), scaleBox(sc))],
    h("button", { type: "button", class: "btn primary", "data-act": "new-plan-ok", onclick: () => { const out = tryMake(q => VM.addPlan(q, { level: lv.value, kind: k.value, scale: Number(sc.value) })); if (out) { dlg().close(); openView(out[1]); } } }, t("ui.nv.make")));
}
export function openNewDrafting() {
  const name = h("input", { type: "text", "data-key": "new-name", value: "" }), sc = h("input", { type: "text", class: "short", "data-key": "new-scale", value: "10" });
  shell(t("ui.nv.drafting"), [h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.v.name")), name), h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.v.scale")), scaleBox(sc))],
    h("button", { type: "button", class: "btn primary", "data-act": "new-drafting-ok", onclick: () => { const out = tryMake(q => VM.addDrafting(q, { name: name.value, scale: Number(sc.value) })); if (out) { dlg().close(); openView(out[1]); } } }, t("ui.nv.make")));
  setTimeout(() => name.focus());
}
export function openPdf() {
  const p = project(), list = VM.views(p).filter(v => v.kind !== "3d");
  const boxes = list.map(v => h("label", { class: "row pdf-row" }, h("input", { type: "checkbox", "data-pdf": v.id, checked: v.id === S.view }), h("span", {}, v.name)));
  shell(t("ui.pdf.title"), [h("p", { class: "quiet" }, t("ui.pdf.note")), h("div", { class: "pdf-list" }, boxes)],
    h("button", { type: "button", class: "btn primary", "data-act": "pdf-ok", onclick: async () => {
      const ids = list.filter((v, i) => boxes[i].querySelector("input").checked).map(v => v.id);
      if (!ids.length) { notify(t("ui.pdf.none"), "error"); const e = err(); if (e) { e.hidden = false; e.textContent = t("ui.pdf.none"); } return; }
      try {
        const bytes = await viewsPdf(project(), S.ev, ids, { lang: lang() });
        download(fileSlug(p.name, "proje") + ".pdf", bytes, "application/pdf");
        dlg().close(); notify(t("ui.pdf.done", { n: ids.length }));
      } catch (e) { notify(message(e), "error"); }
    } }, t("ui.pdf.make")));
}
