// Annotation blocks in the properties panel and the small dialogs of the annotation tools (p2a-spec.md §11, B):
//   annotBlock(els) -> a block for one selected annotation: a note's words (several lines), box width and leaders; a
//     tag's values, written into its host (a type value asks first, naming how many elements change); a dimension's
//     segments (the value typed with the element that moves chosen, a lock per segment), EQ and its witness lines
//   openTagAll()            the Tag all dialog: categories (a category without a loaded tag family is offered to load),
//                           all in the view or only the selected, leader and its length, orientation
//   openTagEdit(tagId)      the values of a tag, edited in a dialog (a double click on a tag)
//   removeAsk(ids) -> options for model.js remove (asks before removing a dimension that holds a lock or an EQ)
import { h } from "./dom.js";
import * as M from "../model.js";
import * as A from "../annot/model.js";
import { S, project, attempt, notify, select } from "./state.js";
import { describe as describeRef } from "../views/refs.js";
import { t, say, lang } from "../i18n.js";
import { termHint } from "../terms.js";
import { show, parseLength } from "../../core/units.js";
import { TAG_LIBS } from "../library.js";

const dlg = () => document.getElementById("annot");
export const isOpen = () => !!dlg() && dlg().open;
export function removeAsk(ids) {
  const p = project(), held = (p.constraints || []).some(c => c.dim && ids.includes(c.dim));
  if (!held) return {};
  return confirm(t("ui.a.unconstrainAsk")) ? { unconstrain: true } : null;
}
const row = (label, ...kids) => h("div", { class: "row" }, h("span", { class: "lbl" }, label), ...kids);
function setValue(tagId, key, text) {
  const p = project(), n = A.tagReach(p, tagId, key);
  if (n > 1 && !confirm(t("ui.a.typeAsk", { n }))) return false;
  return !!attempt(q => A.setTagValue(q, S.ev, tagId, key, text), { select: S.sel });
}
const tagValue = (p, tag, key) => {
  const host = M.element(p, tag.geom.host); if (!host) return "";
  if (key === "type") { const ty = M.typeOf(p, host); return ty ? say(ty.name) : ""; }
  const v = (S.ev.values(host.id) || {})[key]; return v === undefined || v === null ? "" : say(String(v));
};
const keysOf = (p, tag) => { const host = M.element(p, tag.geom.host); return host && host.category === "room" ? ["name", "number"] : A.labelKeys(p, tag); };
export function annotBlock(els) {
  if (els.length !== 1) return null;
  const p = project(), el = els[0], kids = [];
  if (el.category === "text") {
    const v = S.ev.values(el.id) || {};
    kids.push(row(t("param.text"), h("textarea", { rows: 3, "data-key": "note-text", value: v.text || "", onchange: (e) => attempt(q => M.setParam(q, el.id, "text", e.target.value)) })));
    kids.push(row(t("ui.a.boxWidth"), h("input", { type: "text", class: "short", "data-key": "note-width", value: String(el.geom.width || 0).replace(".", lang() === "tr" ? "," : "."), onchange: (e) => { const x = Number(e.target.value.replace(",", ".")); if (Number.isFinite(x) && x >= 0) attempt(q => A.setTextBox(q, el.id, { width: x })); else notify(t("ui.badValue", { what: t("ui.a.boxWidth") }), "error"); } }), h("span", { class: "unit" }, "mm")));
    (el.geom.leaders || []).forEach((L, i) => kids.push(row(t("ui.a.leaderN", { n: i + 1 }), h("span", { class: "quiet" }, t("ui.a.opt.leader." + L.kind)),
      h("button", { type: "button", class: "btn small ghost", "data-act": "remove-leader", onclick: () => attempt(q => A.removeLeader(q, el.id, i)) }, t("ui.a.remove")))));
    kids.push(h("p", { class: "quiet small" }, t("ui.a.fontNote")));
  }
  if (el.category === "tag") {
    const host = M.element(p, el.geom.host);
    kids.push(row(t("ui.a.host"), h("span", {}, host ? t("cat." + host.category) + " " + (host.values.mark || host.values.number || host.id) : "—")));
    for (const k of keysOf(p, el)) kids.push(row(k === "type" ? t("ui.a.typeName") : t("param." + k), h("input", { type: "text", "data-key": "tag-" + k, value: tagValue(p, el, k), onchange: (e) => setValue(el.id, k, e.target.value) })));
  }
  if (el.category === "dimension") {
    const g = el.geom, vals = A.dimValues(p, S.ev, el.id), U = p.units.length, lin = g.kind === "aligned" || g.kind === "linear";
    kids.push(row(t("ui.a.dimKind"), h("span", {}, t("mode." + g.kind))));
    vals.forEach((x, i) => {
      if (!lin) { kids.push(row(t("ui.a.value"), h("span", { "data-dim-value": i }, A.dimText(p, S.ev, el.id, x, lang())))); return; }
      const a = g.refs[i], b = g.refs[i + 1], locked = (g.locks || [])[i];
      const mover = h("select", { "data-key": "dim-move-" + i }, [b, a].map(r => h("option", { value: r.el }, describeRef(p, r, lang()))));
      // (a segment: its value and the lock on one line, the element that moves under it)
      kids.push(h("div", { class: "dim-seg", "data-seg": i },
        h("span", { class: "lbl" }, t("ui.a.segment", { n: i + 1 })),
        h("input", { type: "text", class: "short", "data-key": "dim-value-" + i, value: show(x, U, lang()), disabled: locked || g.eq,
          onchange: (e) => { const v = parseLength(e.target.value, U); if (!(v > 0)) { notify(t("ui.badValue", { what: t("ui.a.value") }), "error"); return; } attempt(q => A.setDimensionValue(q, S.ev, el.id, i, v, mover.value), { select: [el.id] }); } }),
        h("span", { class: "unit" }, U),
        h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "dim-lock-" + i, checked: !!locked, onchange: (e) => attempt(q => A.setLock(q, S.ev, el.id, i, e.target.checked), { select: [el.id] }) }), t("ui.a.lock")),
        h("label", { class: "mover" }, h("span", { class: "quiet" }, t("ui.a.mover")), mover)));
    });
    if (lin) kids.push(row(t("ui.a.eq"), h("input", { type: "checkbox", "data-key": "dim-eq", checked: !!g.eq, disabled: g.refs.length < 3, onchange: (e) => attempt(q => A.setEq(q, S.ev, el.id, e.target.checked), { select: [el.id] }) })));
    kids.push(h("h4", {}, t("ui.a.witnesses")));
    g.refs.forEach((r, i) => kids.push(h("div", { class: "witness", "data-witness": i }, h("span", { class: "n" }, String(i + 1)), h("span", { class: "quiet", title: describeRef(p, r, lang()) }, describeRef(p, r, lang())),
      h("button", { type: "button", class: "btn small ghost", "data-act": "cycle-witness", title: t("ui.a.cycleWitnessHint"), onclick: () => attempt(q => A.cycleWitness(q, S.ev, el.id, i), { select: [el.id] }) }, t("ui.a.cycleWitness")),
      h("button", { type: "button", class: "btn small ghost", "data-act": "remove-witness", onclick: () => attempt(q => A.removeWitness(q, el.id, i), { select: [el.id] }) }, t("ui.a.remove")))));
    if (g.textOff) kids.push(h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "reset-dim-text", onclick: () => attempt(q => A.resetDimText(q, el.id), { select: [el.id] }) }, t("ui.a.resetDimText"))));
  }
  if (!kids.length) return null;
  return h("section", { class: "block annot-block", "data-block": "annot" }, h("h3", { title: termHint("cat." + el.category) || null }, t("ui.a.block." + el.category)), kids);
}

// ---- dialogs
function show_(title, body, onOk) {
  const d = dlg();
  d.replaceChildren(h("form", { method: "dialog", onsubmit: (e) => { e.preventDefault(); if (onOk() !== false) d.close(); } },
    h("header", {}, h("h2", {}, title), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.cancel"), onclick: () => d.close() }, "×")),
    h("div", { class: "dlg-body" }, body),
    h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn ghost", onclick: () => d.close() }, t("ui.cancel")), h("button", { type: "submit", class: "btn primary", "data-act": "annot-ok" }, t("ui.ok")))));
  if (!d.open) d.showModal();
}
export function openTagAll() {
  const p = project(), st = S.tagAll = S.tagAll || { cats: ["door", "window", "room"], only: false, leader: false, length: 12, orientation: "horizontal" };
  const body = h("div", { class: "tagall" },
    h("h4", {}, t("ui.a.categories")),
    ...A.TAGGABLE.map(c => {
      const loaded = !!A.tagFamily(p, c);
      return h("label", { class: "row" }, h("input", { type: "checkbox", "data-tagall-cat": c, checked: loaded && st.cats.includes(c), disabled: !loaded, onchange: (e) => { st.cats = e.target.checked ? [...st.cats, c] : st.cats.filter(x => x !== c); } }),
        h("span", {}, t("cat." + c)), loaded ? null : h("button", { type: "button", class: "btn small ghost", "data-load-tag": c, onclick: () => { if (attempt(q => M.loadFamily(q, TAG_LIBS[c]))) { st.cats = [...st.cats, c]; openTagAll(); } } }, t("ui.a.loadTag")));
    }),
    h("label", { class: "row" }, h("input", { type: "checkbox", "data-key": "tagall-only", checked: st.only, disabled: !S.sel.length, onchange: (e) => { st.only = e.target.checked; } }), h("span", {}, t("ui.a.onlySelected", { n: S.sel.length }))),
    h("label", { class: "row" }, h("input", { type: "checkbox", "data-key": "tagall-leader", checked: st.leader, onchange: (e) => { st.leader = e.target.checked; } }), h("span", {}, t("ui.a.tagLeader")),
      h("input", { type: "text", class: "short", "data-key": "tagall-length", value: String(st.length), onchange: (e) => { const x = Number(e.target.value.replace(",", ".")); if (x >= 0) st.length = x; } }), h("span", { class: "unit" }, "mm")),
    h("label", { class: "row" }, h("span", { class: "lbl" }, t("param.orientation")), h("select", { "data-key": "tagall-orientation", onchange: (e) => { st.orientation = e.target.value; } }, ["horizontal", "vertical"].map(o => h("option", { value: o, selected: st.orientation === o }, t("choice." + o))))));
  show_(t("ui.a.tagAllTitle"), body, () => {
    const cats = st.cats.filter(c => A.tagFamily(project(), c));
    if (!cats.length) { notify(t("ui.a.noCats"), "error"); return false; }
    const only = st.only && S.sel.length ? S.sel.slice() : undefined;
    const out = attempt(q => A.tagAll(q, S.ev, { view: S.view, categories: cats, only, leader: st.leader, length: st.length, orientation: st.orientation }), (r) => ({ select: r[1] }));
    if (out) notify(t("ui.a.tagged", { n: out[1].length }));
    return true;
  });
}
export function openTagEdit(tagId) {
  const p = project(), tag = M.element(p, tagId); if (!tag || tag.category !== "tag") return;
  const keys = keysOf(p, tag), inputs = {};
  const body = h("div", {}, keys.map(k => h("label", { class: "row" }, h("span", { class: "lbl" }, k === "type" ? t("ui.a.typeName") : t("param." + k)), inputs[k] = h("input", { type: "text", "data-tag-edit": k, value: tagValue(p, tag, k) }))));
  show_(t("ui.a.tagEditTitle"), body, () => {
    for (const k of keys) if (inputs[k].value !== tagValue(project(), tag, k) && !setValue(tagId, k, inputs[k].value)) return false;
    select([tagId]);
    return true;
  });
  setTimeout(() => { const first = inputs[keys[0]]; if (first) { first.focus(); first.select(); } });
}
