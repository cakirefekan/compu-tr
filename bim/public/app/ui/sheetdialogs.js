// The sheets' dialogs (p2b-spec.md §5–§7, §11), in our own words and layout: New sheet (a title block type or none,
// number, name, and the view to put on it, placed left of the title block's column), Place view (the views that can be placed; those on a sheet and 3D views greyed with the reason),
// Place schedule, Project information, Revisions (the table, numbering by project or by sheet, arc length) and the
// PDF of sheets (check all / none, saved sheet sets, one file or separate files).
import { h, download } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import * as SM from "../sheets/model.js";
import * as RV from "../sheets/revisions.js";
import * as INFO from "../sheets/info.js";
import { sheetsPdfFile, sheetsPdfFiles } from "../sheets/export.js";
import { zip, fileSlug } from "../../core/zip.js";
import { S, project, attempt, notify, message, openSheet } from "./state.js";
import { startPlacing } from "./sheets.js";
import { evaluate } from "../evaluate.js";
import { t, say, lang } from "../i18n.js";

const dlg = () => document.getElementById("sheetdlg");
export const isOpen = () => !!dlg() && dlg().open;
const shell = (title, body, ok, cls = "") => {
  dlg().className = "modal " + cls;
  dlg().replaceChildren(h("form", { method: "dialog", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    h("div", { class: "dlg-body" }, body), h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn", "data-act": "dlg-cancel", onclick: () => dlg().close() }, t(ok ? "ui.cancel" : "ui.close")), ok)));
  if (!dlg().open) dlg().showModal();
};
const row = (label, ctl) => h("label", { class: "row" }, h("span", { class: "lbl" }, label), ctl);
export { shell as dialogShell, row as dialogRow };   // (lesson 17's Sheet states dialog, ui/statesdialog.js)

export function openNewSheet() {
  attempt(q => SM.ensureTitleblocks(q));
  const p = project(), fams = p.families.filter(f => f.category === "titleblock");
  const tbs = fams.flatMap(f => f.types.map(ty => ({ id: ty.id, text: say(f.name) + ": " + say(ty.name), size: M.typeValuesOf(p, ty.id) })));
  const a3 = tbs.find(x => M.type(p, x.id).name === "type.tb.A3") || tbs[0];
  // (the title block: one line each, its paper size in mm; tasarim.md §6.10: the view to put on it, so a sheet with
  // a plan is one dialog)
  const list = h("select", { "data-key": "new-sheet-tb" }, tbs.map(x => h("option", { value: x.id, selected: x === a3 }, `${x.text} · ${x.size.paperW} × ${x.size.paperH} mm`)), h("option", { value: "" }, t("ui.sh.none")));
  const free = VM.views(p).filter(v => SM.placeable(v) && !v.template && !SM.sheetOf(p, v.id));
  const cur = free.find(v => v.id === S.view) || free.find(v => v.kind === "plan");
  const place = h("select", { "data-key": "new-sheet-view" }, h("option", { value: "" }, t("ctx.sh.placeNone")), free.map(v => h("option", { value: v.id, selected: cur && v.id === cur.id }, v.name + " · " + t("ui.v.kind." + v.kind))));
  const num = h("input", { type: "text", "data-key": "new-sheet-number", value: SM.nextNumber(p) }), name = h("input", { type: "text", "data-key": "new-sheet-name", value: cur ? cur.name : t("sheet.unnamed") });
  place.addEventListener("change", () => { const v = free.find(x => x.id === place.value); if (v && (name.value === t("sheet.unnamed") || free.some(x => x.name === name.value))) name.value = v.name; });
  shell(t("ui.sh.newSheet"), [row(t("cat.titleblock"), list), h("p", { class: "note" }, t("ctx.sh.tbNote")), row(t("tb.f.number"), num), row(t("tb.f.name"), name), row(t("ctx.sh.place"), place)],
    h("button", { type: "button", class: "btn primary", "data-act": "new-sheet-ok", onclick: () => {
      const view = place.value;
      const out = attempt(q => {
        let r, id; [r, id] = SM.addSheet(q, { number: num.value, name: name.value, titleblockType: list.value || null, lang: lang() });
        // the view in the drawing area left of the title block's column
        if (view) { const paper = SM.paperOf(r, id); [r] = SM.placeView(r, evaluate(r), { sheet: id, view, at: [Math.round(paper[0] * (list.value ? 0.44 : 0.5)), Math.round(paper[1] * 0.5)] }); }
        return [r, id];
      });
      if (out) { dlg().close(); openSheet(out[1]); }
    } }, t("ui.nv.make")));
}
export function openPlaceView() {
  const p = project();
  const rows = VM.views(p).map(v => {
    const on = SM.sheetOf(p, v.id), why = !SM.placeable(v) ? t("ui.sh.why3d") : on ? t("ui.sh.onSheet", { sheet: SM.sheet(p, on).number }) : "";
    return h("li", {}, h("button", { type: "button", class: "lvl", "data-place-view": v.id, disabled: !!why, onclick: () => { dlg().close(); startPlacing({ view: v.id }); } }, h("span", {}, v.name), h("span", { class: "quiet" }, why || t("ui.v.kind." + v.kind))));
  });
  shell(t("ui.sh.placeView"), [h("p", { class: "quiet" }, t("ui.sh.placeNote")), h("ul", { class: "levels views-list place-list" }, rows)], null);
}
export function openPlaceSchedule() {
  const p = project(), list = SC.schedules(p);
  const on = new Set(SM.schedulesOn(p, S.sheet).map(e => e.geom.schedule));
  shell(t("ui.sh.placeSchedule"), list.length ? h("ul", { class: "levels views-list" }, list.map(x => h("li", {}, h("button", { type: "button", class: "lvl", "data-place-schedule": x.id, disabled: on.has(x.id), onclick: () => { dlg().close(); startPlacing({ schedule: x.id }); } }, h("span", {}, x.name), h("span", { class: "quiet" }, on.has(x.id) ? t("ui.sh.schedHere") : t("cat." + x.category))))))
    : h("p", { class: "quiet" }, t("ui.sh.noSchedules")), null);
}
export function openProjectInfo() {
  const p = project(), I = INFO.info(p), inputs = {};
  const keys = ["projectName", "projectNumber", "clientName", "projectAddress", "projectStatus", "projectIssueDate", "buildingName", "author", "organizationName", "organizationDescription"];
  // (the length unit too: tasarim.md §4, the project's name and unit moved here from the properties)
  const unit = h("select", { "data-key": "info-unit" }, ["m", "cm", "mm"].map(u => h("option", { value: u, selected: p.units.length === u }, u)));
  const rows = keys.map(k => row(t("tb.f." + k), inputs[k] = h("input", { type: "text", "data-key": "info-" + k, value: I[k] || "" })));
  rows.splice(1, 0, row(t("ui.props.unit"), unit));
  shell(t("ui.sh.projectInfo"), [h("p", { class: "quiet" }, t("ui.sh.projectInfoNote")), ...rows],
    h("button", { type: "button", class: "btn primary", "data-act": "info-ok", onclick: () => {
      const patch = {}; for (const k of keys) if (inputs[k].value !== (I[k] || "")) patch[k] = inputs[k].value;
      const u = unit.value;
      if (attempt(q => { const r = Object.keys(patch).length ? INFO.setInfo(q, patch) : q; return u !== r.units.length ? { ...r, units: { ...r.units, length: u } } : r; }) !== null) dlg().close();
    } }, t("ui.sh.ok")));
}
export function openRevisions() {
  const draw = () => {
    const p = project(), rs = RV.revisions(p), st = RV.settings(p), bySheet = st.by === "sheet";
    const put = (id, patch) => { if (attempt(q => RV.setRevision(q, id, patch)) !== null) draw(); else draw(); };
    const head = h("tr", {}, ["ui.sh.r.seq", ...(bySheet ? [] : ["ui.sh.r.number"]), "ui.sh.r.numbering", "ui.sh.r.date", "ui.sh.r.description", "ui.sh.r.issued", "ui.sh.r.issuedTo", "ui.sh.r.issuedBy", "ui.sh.r.show", ""].map(k => h("th", {}, k ? t(k) : "")));
    const body = rs.map((r, i) => {
      const lock = r.issued, txt = (k) => h("td", {}, h("input", { type: "text", "data-key": `rev-${k}-${i}`, value: r[k], disabled: lock, onchange: (e) => put(r.id, { [k]: e.target.value }) }));
      const sel = (k, opts) => h("td", {}, h("select", { "data-key": `rev-${k}-${i}`, disabled: lock, onchange: (e) => put(r.id, { [k]: e.target.value }) }, opts.map(o => h("option", { value: o, selected: r[k] === o }, t("ui.sh.r." + k + "." + o)))));
      return h("tr", { "data-rev-row": r.id, class: lock ? "issued" : "" }, h("td", { class: "num" }, String(i + 1)), bySheet ? null : h("td", { class: "num", "data-rev-number": r.id }, RV.revisionNumber(p, r.id) || "—"),
        sel("numbering", RV.NUMBERINGS), txt("date"), txt("description"),
        h("td", {}, h("input", { type: "checkbox", "data-key": `rev-issued-${i}`, checked: r.issued, onchange: (e) => put(r.id, { issued: e.target.checked }) })),
        txt("issuedTo"), txt("issuedBy"), sel("show", RV.SHOWS),
        h("td", { class: "row-acts" },
          h("button", { type: "button", class: "btn ghost small", "data-act": "rev-up", disabled: i === 0, title: t("ui.sh.r.up"), onclick: () => { attempt(q => RV.moveRevision(q, r.id, -1)); draw(); } }, "↑"),
          h("button", { type: "button", class: "btn ghost small", "data-act": "rev-down", disabled: i === rs.length - 1, title: t("ui.sh.r.down"), onclick: () => { attempt(q => RV.moveRevision(q, r.id, 1)); draw(); } }, "↓"),
          h("button", { type: "button", class: "btn ghost small", "data-act": "rev-delete", title: t("ui.sh.r.delete"), onclick: () => { attempt(q => RV.removeRevision(q, r.id)); draw(); } }, "×")));
    });
    const settings = h("div", { class: "rev-settings" },
      h("span", { class: "quiet" }, t("ui.sh.r.by")),
      h("div", { class: "seg" }, ["project", "sheet"].map(b => h("button", { type: "button", "data-rev-by": b, class: st.by === b ? "on" : "", onclick: () => { attempt(q => RV.setRevisionSettings(q, { by: b })); draw(); } }, t("ui.sh.r.by." + b)))),
      h("label", { class: "inline" }, h("span", { class: "quiet" }, t("ui.sh.r.arc")), h("input", { type: "text", class: "short", "data-key": "rev-arc", value: String(st.arcLength), onchange: (e) => { attempt(q => RV.setRevisionSettings(q, { arcLength: Number(e.target.value.replace(",", ".")) })); draw(); } }), h("span", { class: "unit" }, "mm")));
    shell(t("ui.sh.revisions"), [h("table", { class: "rev-table" }, h("thead", {}, head), h("tbody", {}, body)),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "rev-add", onclick: () => { attempt(q => RV.addRevision(q)); draw(); } }, t("ui.sh.r.add"))), settings,
      h("p", { class: "quiet" }, t("ui.sh.r.note"))], null, "wide");
  };
  draw();
}
export function openSheetPdf() {
  const p = project(), list = SM.sheets(p); let ids = new Set(S.sheet ? [S.sheet] : list.map(x => x.id));
  if (!list.length) { notify(t("ui.sh.noSheets"), "error"); return; }
  const draw = () => {
    const q = project(), sets = q.sheetSets || [];
    const boxes = list.map(x => h("label", { class: "row pdf-row" }, h("input", { type: "checkbox", "data-pdf-sheet": x.id, checked: ids.has(x.id), onchange: (e) => { e.target.checked ? ids.add(x.id) : ids.delete(x.id); } }), h("span", {}, x.number + " - " + x.name)));
    const how = h("div", { class: "seg", "data-key": "pdf-how" }, ["one", "separate"].map(k => h("button", { type: "button", "data-pdf-how": k, class: (S.pdfHow || "one") === k ? "on" : "", onclick: () => { S.pdfHow = k; draw(); } }, t("ui.sh.pdf." + k))));
    const setSel = h("select", { "data-key": "pdf-set", onchange: (e) => { const st = sets.find(x => x.id === e.target.value); if (st) { ids = new Set(st.sheets); draw(); } } }, h("option", { value: "" }, t("ui.sh.pdf.pickSet")), sets.map(x => h("option", { value: x.id }, x.name)));
    shell(t("ui.sh.pdfTitle"), [h("p", { class: "quiet" }, t("ui.sh.pdf.note")),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "pdf-all", onclick: () => { ids = new Set(list.map(x => x.id)); draw(); } }, t("ui.sh.pdf.all")), h("button", { type: "button", class: "btn small", "data-act": "pdf-none", onclick: () => { ids = new Set(); draw(); } }, t("ui.sh.pdf.none"))),
      h("div", { class: "pdf-list" }, boxes),
      h("div", { class: "actions" }, setSel,
        h("button", { type: "button", class: "btn small", "data-act": "pdf-save-set", onclick: () => { const n = prompt(t("ui.sh.pdf.setName"), t("ui.sh.pdf.setDefault")); if (n) { attempt(r => SM.saveSheetSet(r, { name: n, sheets: [...ids] })); draw(); } } }, t("ui.sh.pdf.saveSet")),
        h("button", { type: "button", class: "btn small ghost", "data-act": "pdf-delete-set", disabled: !sets.length, onclick: () => { const st = sets.find(x => x.id === setSel.value) || sets[0]; if (st) { attempt(r => SM.removeSheetSet(r, st.id)); draw(); } } }, t("ui.sh.pdf.deleteSet"))),
      row(t("ui.sh.pdf.how"), how)],
      h("button", { type: "button", class: "btn primary", "data-act": "pdf-sheets-ok", onclick: async () => {
        const chosen = list.filter(x => ids.has(x.id)).map(x => x.id);
        if (!chosen.length) { notify(t("ui.pdf.none"), "error"); return; }
        try {
          const r = project();
          if ((S.pdfHow || "one") === "one") download(fileSlug(r.name, "proje") + "-" + t("ui.sh.pdf.file") + ".pdf", await sheetsPdfFile(r, S.ev, chosen, { lang: lang() }), "application/pdf");
          else download(fileSlug(r.name, "proje") + "-" + t("ui.sh.pdf.file") + ".zip", zip((await sheetsPdfFiles(r, S.ev, chosen, { lang: lang() })).map(f => ({ name: f.name, data: f.bytes }))), "application/zip");
          dlg().close(); notify(t("ui.sh.pdf.done", { n: chosen.length }));
        } catch (e) { notify(message(e), "error"); }
      } }, t("ui.sh.pdf.make")));
  };
  draw();
}
