// A schedule on screen (p2a-spec.md §11, B): a panel over the views (it does not block the model, so a row clicked
// selects its elements there): the table with its headings; a writable cell edited in place (Enter writes, Esc
// cancels; a row of several elements, or a type value, asks first with the count); read-only cells greyed; Show in
// model (a plan with the row's elements selected); Properties: Fields (available -> shown, up/down, heading, hidden),
// Filter (up to 8), Sort/Group (up to 4: order, header, footer, blank line), Itemize every instance, Grand totals;
// Export as tab-delimited TXT or CSV. Also the New schedule dialog.
//   openSchedule(id), openNewSchedule(), refresh(), isOpen(), current()
import { h, download } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import { S, project, attempt, notify, select, openView, setLevel, openSheet } from "./state.js";
import { fileSlug } from "../../core/zip.js";
import { t, lang } from "../i18n.js";

const panel = () => document.getElementById("schedule");
let openId = null, propsOn = false;
export const isOpen = () => !!panel() && panel().open;
export const current = () => (isOpen() ? openId : null);
export function openSchedule(id) { openId = id; render(); if (!panel().open) panel().show(); }
export function refresh() { if (isOpen()) render(); }
const close = () => { panel().close(); openId = null; };
const sel = (key, list, cur, on, attrs = {}) => h("select", { "data-key": key, ...attrs, onchange: (e) => on(e.target.value) }, list.map(([v, txt]) => h("option", { value: v, selected: v === cur }, txt)));
function edit(s, row, key, text) {
  const p = project(), n = SC.cellReach(p, row.ids, key);
  if (n > 1 && !confirm(t("ui.sch.editAsk", { n }))) { render(); return; }
  attempt(q => SC.setCell(q, S.ev, s.id, row.ids, key, text));
}
function render() {
  const p = project(), s = SC.schedule(p, openId);
  if (!s) { close(); return; }
  const R = SC.rows(p, S.ev, s.id, { lang: lang() });
  const head = h("header", {},
    h("input", { type: "text", class: "sch-name", "data-key": "sch-name", value: s.name, onchange: (e) => attempt(q => SC.renameSchedule(q, s.id, e.target.value)) }),
    h("span", { class: "quiet" }, t("cat." + s.category)),
    h("button", { type: "button", class: "btn small" + (propsOn ? " on" : ""), "data-act": "sch-props", onclick: () => { propsOn = !propsOn; render(); } }, t("ui.sch.properties")),
    h("button", { type: "button", class: "btn small", "data-act": "sch-show", onclick: () => showInModel() }, t("ui.sch.show")),
    h("button", { type: "button", class: "btn small", "data-act": "sch-txt", onclick: () => exportAs("txt") }, t("ui.sch.exportTxt")),
    h("button", { type: "button", class: "btn small", "data-act": "sch-csv", onclick: () => exportAs("csv") }, t("ui.sch.exportCsv")),
    h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.cancel"), "data-act": "sch-close", onclick: close }, "×"));
  const n = R.head.length;
  const body = R.rows.map((r, ri) => {
    if (r.kind === "blank") return h("tr", { class: "blank" }, h("td", { colspan: n }, " "));
    if (r.kind === "header") return h("tr", { class: "group-head", "data-row": ri }, h("td", { colspan: n }, r.cells[0].text));
    const on = r.ids.length && r.ids.every(id => S.sel.includes(id));
    return h("tr", { class: r.kind + (on ? " on" : ""), "data-row": ri, "data-ids": r.ids.join(" "), onclick: (e) => { if (e.target.tagName === "INPUT") return; if (/^sh\d+$/.test(r.ids[0] || "")) { pickedSheet = r.ids[0]; return; } select(r.ids); } },
      r.cells.map((c, ci) => {
        if (r.kind !== "item" || !c.editable) return h("td", { class: (r.kind === "item" ? "ro" : "") + (typeof c.value === "number" ? " num" : ""), "data-cell": ci }, c.text);
        let was = c.text;
        return h("td", { class: "w", "data-cell": ci }, h("input", { type: "text", value: c.text, "data-sch-cell": `${ri}:${ci}`,
          onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); if (e.target.value !== was) { was = e.target.value; edit(s, r, c.key, e.target.value); } } if (e.key === "Escape") { e.target.value = was; e.target.blur(); } },
          onchange: (e) => { if (e.target.value !== was) { was = e.target.value; edit(s, r, c.key, e.target.value); } } }));
      }));
  });
  const table = h("div", { class: "sch-wrap" }, h("table", { class: "sch", "data-schedule": s.id }, h("thead", {}, h("tr", {}, R.head.map(x => h("th", {}, x)))), h("tbody", {}, body)));
  panel().replaceChildren(h("div", { class: "sch-panel" }, head, propsOn ? propsBlock(p, s) : null, table));
}
function propsBlock(p, s) {
  const F = SC.fieldsOf(p, s.category, lang()), label = (k) => (F.find(f => f.key === k) || { label: k }).label;
  const set = (patch) => attempt(q => SC.setSchedule(q, s.id, patch));
  const fields = s.fields, avail = F.filter(f => !fields.some(x => x.key === f.key));
  const move = (i, d) => { const a = fields.slice(); const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ fields: a }); };
  let pickField = avail[0] ? avail[0].key : "";
  const fieldRows = fields.map((f, i) => h("tr", { "data-field": f.key },
    h("td", {}, label(f.key)),
    h("td", {}, h("input", { type: "text", class: "short", "data-key": "heading-" + f.key, placeholder: label(f.key), value: f.heading || "", onchange: (e) => set({ fields: fields.map((x, j) => (j === i ? { ...x, heading: e.target.value || undefined } : x)) }) })),
    h("td", {}, h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "hidden-" + f.key, checked: !!f.hidden, onchange: (e) => set({ fields: fields.map((x, j) => (j === i ? { ...x, hidden: e.target.checked } : x)) }) }), t("ui.sch.hidden"))),
    h("td", {}, h("button", { type: "button", class: "btn small ghost", "data-act": "field-up", onclick: () => move(i, -1) }, "↑"), h("button", { type: "button", class: "btn small ghost", "data-act": "field-down", onclick: () => move(i, 1) }, "↓"),
      h("button", { type: "button", class: "btn small ghost", "data-act": "field-remove", onclick: () => set({ fields: fields.filter((_, j) => j !== i) }) }, "×"))));
  const fieldsPart = h("section", { class: "sch-part", "data-part": "fields" }, h("h4", {}, t("ui.sch.fields")), h("table", { class: "tpl-table" }, fieldRows),
    h("div", { class: "row" }, sel("sch-add-field", avail.map(f => [f.key, f.label]), pickField, (v) => { pickField = v; }), h("button", { type: "button", class: "btn small", "data-act": "field-add", onclick: () => { if (pickField) set({ fields: [...fields, { key: pickField }] }); } }, t("ui.sch.add"))));
  const keyList = F.map(f => [f.key, f.label]);
  const filters = s.filters.map((f, i) => h("div", { class: "row", "data-filter": i },
    sel("filter-key-" + i, keyList, f.key, (v) => set({ filters: s.filters.map((x, j) => (j === i ? { ...x, key: v } : x)) })),
    sel("filter-op-" + i, SC.OPS.map(o => [o, t("ui.sch.op." + o)]), f.op, (v) => set({ filters: s.filters.map((x, j) => (j === i ? { ...x, op: v } : x)) })),
    h("input", { type: "text", class: "short", "data-key": "filter-value-" + i, value: f.value, onchange: (e) => set({ filters: s.filters.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) }) }),
    h("button", { type: "button", class: "btn small ghost", "data-act": "filter-remove", onclick: () => set({ filters: s.filters.filter((_, j) => j !== i) }) }, "×")));
  const filterPart = h("section", { class: "sch-part", "data-part": "filter" }, h("h4", {}, t("ui.sch.filter")), filters,
    s.filters.length < 8 ? h("button", { type: "button", class: "btn small", "data-act": "filter-add", onclick: () => set({ filters: [...s.filters, { key: fields[0] ? fields[0].key : F[0].key, op: "eq", value: "" }] }) }, t("ui.sch.addFilter")) : h("p", { class: "quiet small" }, t("ui.sch.maxFilters")));
  const sorts = s.sort.map((o, i) => h("div", { class: "row", "data-sort": i },
    h("span", { class: "quiet" }, t(i ? "ui.sch.thenBy" : "ui.sch.sortBy")),
    sel("sort-key-" + i, keyList, o.key, (v) => set({ sort: s.sort.map((x, j) => (j === i ? { ...x, key: v } : x)) })),
    sel("sort-order-" + i, [["asc", t("ui.sch.asc")], ["desc", t("ui.sch.desc")]], o.desc ? "desc" : "asc", (v) => set({ sort: s.sort.map((x, j) => (j === i ? { ...x, desc: v === "desc" } : x)) })),
    ...["header", "footer", "blank"].map(k => h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": `sort-${k}-${i}`, checked: !!o[k], onchange: (e) => set({ sort: s.sort.map((x, j) => (j === i ? { ...x, [k]: e.target.checked } : x)) }) }), t("ui.sch." + k))),
    h("button", { type: "button", class: "btn small ghost", "data-act": "sort-remove", onclick: () => set({ sort: s.sort.filter((_, j) => j !== i) }) }, "×")));
  const sortPart = h("section", { class: "sch-part", "data-part": "sort" }, h("h4", {}, t("ui.sch.sort")), sorts,
    s.sort.length < 4 ? h("button", { type: "button", class: "btn small", "data-act": "sort-add", onclick: () => set({ sort: [...s.sort, { key: fields[0] ? fields[0].key : F[0].key, desc: false, header: false, footer: false, blank: false }] }) }, t("ui.sch.addSort")) : null,
    h("label", { class: "row" }, h("input", { type: "checkbox", "data-key": "sch-itemize", checked: s.itemize, onchange: (e) => set({ itemize: e.target.checked }) }), t("ui.sch.itemize")),
    h("label", { class: "row" }, h("input", { type: "checkbox", "data-key": "sch-totals", checked: s.grandTotals, onchange: (e) => set({ grandTotals: e.target.checked }) }), t("ui.sch.grandTotals")));
  return h("div", { class: "sch-props" }, fieldsPart, filterPart, sortPart);
}
function exportAs(kind) {
  const p = project(), s = SC.schedule(p, openId); if (!s) return;
  const R = SC.rows(p, S.ev, s.id, { lang: lang() });
  const text = SC.toText(R, kind === "csv" ? { delimiter: ",", qualifier: '"' } : { delimiter: "\t", qualifier: '"' });
  download(fileSlug(s.name, "liste") + "." + kind, text, kind === "csv" ? "text/csv" : "text/plain");
  notify(t("ui.sch.exported", { name: s.name }));
}
// a plan that shows the selected rows' elements, with them selected
// (P2b: a sheet list's row picked: Show in model opens the sheet)
let pickedSheet = null;
function showInModel() {
  if (pickedSheet && SC.schedule(project(), openId)?.category === "sheet") { openSheet(pickedSheet); return; }
  const p = project(), ids = S.sel.filter(id => M.element(p, id));
  if (!ids.length) { notify(t("ui.sch.pickRow"), "error"); return; }
  const v = S.ev.values(ids[0]) || {}, lv = v.level || v.baseConstraint || v.baseLevel;
  if (lv) setLevel(lv);
  const plan = lv && VM.views(p).find(x => x.kind === "plan" && x.level === lv && !x.primary);
  if (plan) openView(plan.id);
  select(ids);
}
export function openNewSchedule(onMade) {
  const d = document.getElementById("annot"); let cat = "door", name = "";
  d.replaceChildren(h("form", { method: "dialog", onsubmit: (e) => { e.preventDefault(); const out = attempt(q => SC.addSchedule(q, { category: cat, name: name.trim() || undefined, lang: lang() })); if (out) { d.close(); openSchedule(out[1]); onMade && onMade(out[1]); } } },
    h("header", {}, h("h2", {}, t("ui.sch.newTitle")), h("button", { type: "button", class: "btn ghost close", onclick: () => d.close() }, "×")),
    h("div", { class: "dlg-body" },
      h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.sch.category")), sel("new-sch-cat", SC.CATEGORIES.map(c => [c, t("cat." + c)]), cat, (v) => { cat = v; })),
      h("label", { class: "row" }, h("span", { class: "lbl" }, t("ui.sch.name")), h("input", { type: "text", "data-key": "new-sch-name", placeholder: t("ui.sch.nameAuto"), oninput: (e) => { name = e.target.value; } }))),
    h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn ghost", onclick: () => d.close() }, t("ui.cancel")), h("button", { type: "submit", class: "btn primary", "data-act": "new-sch-ok" }, t("ui.ok")))));
  if (!d.open) d.showModal();
}
