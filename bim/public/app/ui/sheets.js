// Sheets in the interface (p2b-spec.md §5, §7; behaviour-map §25–§29): the sheet in the 2D pane, its strip of commands,
// its properties (the sheet; a viewport; a revision cloud; a title block), placing a view (from the list or dragged
// from the tree, then a click), a viewport's handles (its crop's corners and edges, a move handle in the middle, the
// title and the extension line's end), a title block's label edited in place (double click), a viewport activated by
// a double click inside it and deactivated by a double click outside (or Esc).
//   installSheets(plan, {tools}) once; sheetStrip(root, dialogs); sheetProps(root, dialogs) (nothing selected);
//   sheetSelBlock(els) (a viewport, cloud or title block selected); paneOptions() for plan.show; startPlacing(what)
import { h, s } from "./dom.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as X from "../modify.js";
import * as SM from "../sheets/model.js";
import * as RV from "../sheets/revisions.js";
import * as TB from "../sheets/titleblock.js";
import * as INFO from "../sheets/info.js";
import * as ST from "../sheets/states.js";
import { sheetDrawing, sheetUnderlay, titleGeometry } from "../sheets/render.js";
import { S, project, attempt, notify, select, emit, openView, openSheet, activate, deactivate } from "./state.js";
import { registerHandles } from "../tools.js";
const SCALES = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];   // (as ui/views.js)
import { ring } from "../views/pane.js";
import { t, say, lang } from "../i18n.js";
import { termHint } from "../terms.js";
import { grp } from "./properties.js";

let pane = null, placing = null, hover = null, editor = null;
const onSheet = () => !!(S.sheet && !S.active);
const mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
export const isPlacing = () => !!placing;

// ---------- what the pane shows ----------
export function paneOptions(p) {
  if (onSheet()) return { key: S.sheet, drawing: () => sheetDrawing(p, S.ev, S.sheet, { lang: lang(), sel: S.sel }) };
  if (S.sheet && S.active) return { key: "act:" + S.active, under: () => sheetUnderlay(p, S.ev, S.sheet, S.active, { lang: lang() }) };
  return {};
}
// the zoom of an activated view continues the sheet's (the view's cm drawn where the paper's mm were)
export function activateKeepingZoom(vpId) {
  const p = project(), vp = M.element(p, vpId); if (!vp) return;
  const z = pane.view, k = 10 / (VM.view(p, vp.geom.placed).scale || 100), a = vp.geom.at;
  pane.setZoom("act:" + vpId, { cx: (z.cx - a[0]) / k, cy: (z.cy - a[1]) / k, k: z.k * k });
  activate(vpId);
}

// ---------- handles of a selected viewport ----------
registerHandles((el) => {
  if (!onSheet() || el.category !== "viewport" || el.geom.sheet !== S.sheet) return null;
  const p = project(), ev = S.ev, b = SM.viewportBox(p, ev, el.id), c = mid(b), out = [];
  const corner = (i, j) => ({ q: [b[i], b[j]], ref: [b[2 - i], b[4 - j]], shape: (q) => ({ box: [i === 0 ? q[0] : b[0], j === 1 ? q[1] : b[1], i === 2 ? q[0] : b[2], j === 3 ? q[1] : b[3]] }) });
  out.push(corner(0, 1), corner(2, 1), corner(2, 3), corner(0, 3));
  out.push({ q: [c[0], b[1]], mid: true, shape: (q) => ({ box: [b[0], q[1], b[2], b[3]] }) }, { q: [b[2], c[1]], mid: true, shape: (q) => ({ box: [b[0], b[1], q[0], b[3]] }) },
    { q: [c[0], b[3]], mid: true, shape: (q) => ({ box: [b[0], b[1], b[2], q[1]] }) }, { q: [b[0], c[1]], mid: true, shape: (q) => ({ box: [q[0], b[1], b[2], b[3]] }) });
  // the move handle in the middle (a drag moves the viewport; the model goes with it)
  out.push({ q: c, mid: true, move: true, shape: (q) => ({ at: [el.geom.at[0] + q[0] - c[0], el.geom.at[1] + q[1] - c[1]] }) });
  if (SM.titleShown(p, el.id)) {
    const T = titleGeometry(p, ev, el.id);
    out.push({ q: T.anchor, title: true, shape: (q) => ({ titleAt: [Math.round((q[0] - b[0]) * 10) / 10, Math.round((q[1] - b[1]) * 10) / 10] }) });
    if (T.line) out.push({ q: T.end, mid: true, line: true, shape: (q) => ({ titleLen: Math.max(2, Math.round((q[0] - T.anchor[0] - 5) * 10) / 10) }) });
  }
  return out;
});

// ---------- placing a view or a schedule: the box follows the cursor, a click places it ----------
export function startPlacing(what) {
  if (!S.sheet) return;
  if (S.active) deactivate();
  placing = what; notify(t(what.view ? "ui.sh.placeHint" : "ui.sh.placeSchedHint")); emit("tool");
}
function placingBox(p, q) {
  if (placing.view) { const b = SM.localBox(p, S.ev, placing.view), k = 10 / VM.view(p, placing.view).scale, w = (b[2] - b[0]) * k, hh = (b[3] - b[1]) * k; return [q[0] - w / 2, q[1] - hh / 2, q[0] + w / 2, q[1] + hh / 2]; }
  return [q[0], q[1] - 20, q[0] + 60, q[1]];
}
function place(q) {
  const what = placing; placing = null; hover = null; pane.preview([]);
  if (what.view) attempt(r => SM.placeView(r, S.ev, { sheet: S.sheet, view: what.view, at: [Math.round(q[0]), Math.round(q[1])] }), (out) => ({ select: [out[1]] }));
  else attempt(r => SM.placeSchedule(r, { sheet: S.sheet, schedule: what.schedule, at: [Math.round(q[0]), Math.round(q[1])] }), (out) => ({ select: [out[1]] }));
}
function previewPlacing() {
  if (!placing || !hover) { if (pane) pane.preview([]); return; }
  const b = placingBox(project(), hover);
  pane.preview([s("path", { d: ring([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]), class: "sketch", "data-preview": "place" })]);
}

// ---------- a title block's label edited where it is ----------
function editLabel(hit) {
  closeEditor();
  const p = project(), cur = INFO.labelValue(p, S.ev, S.sheet, hit, lang());
  if (hit.readOnly) { notify(t("ui.sh.labelRO", { what: t("tb.f." + hit.key) })); return; }
  const a = pane.toScreen([hit.box[0], hit.box[3]]), b = pane.toScreen([hit.box[2], hit.box[1]]);
  const input = h("input", { type: "text", class: "label-editor", "data-key": "label-" + hit.scope + "-" + hit.key, value: cur, title: t("tb.f." + hit.key),
    style: `left:${a.x}px;top:${a.y}px;width:${Math.max(80, b.x - a.x)}px;height:${Math.max(20, b.y - a.y)}px`,
    onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); const v = input.value; closeEditor(); attempt(q => INFO.setLabel(q, S.sheet, hit, v)); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeEditor(); } } });
  const tip = hit.scope === "project" ? h("span", { class: "label-tip", style: `left:${a.x}px;top:${b.y + 2}px` }, t("ui.sh.onEverySheet")) : null;
  editor = { input, tip }; document.body.append(input); if (tip) document.body.append(tip);
  setTimeout(() => { input.focus(); input.select(); });
  input.addEventListener("blur", () => setTimeout(closeEditor, 0));
}
function closeEditor() { if (!editor) return; editor.input.remove(); if (editor.tip) editor.tip.remove(); editor = null; }
export const editing = () => !!editor;

// ---------- the pane's events on a sheet ----------
export function installSheets(plan) {
  pane = plan;
  const svg = plan.svg;
  let last = { at: 0, x: 0, y: 0 };
  svg.addEventListener("pointermove", (e) => { if (!placing) return; hover = plan.toView(e.clientX, e.clientY); previewPlacing(); });
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !S.sheet || svg.dataset.space) return;
    const q = plan.toView(e.clientX, e.clientY);
    if (placing && onSheet()) { e.stopImmediatePropagation(); place(q); return; }
    if (S.tool !== "select") return;
    // a click on the empty part of a viewport's box picks the viewport (the last placed on top)
    const hitEl = e.target.closest && e.target.closest("[data-id]"), hitId = hitEl ? hitEl.dataset.id : null, onHandle = e.target.closest && e.target.closest("[data-handle]");
    if (onSheet() && !onHandle && !(e.shiftKey || e.metaKey || e.ctrlKey)) {
      const p0 = project(), hitCat = hitId && M.element(p0, hitId)?.category;
      if (!hitId || hitCat === "viewport") { const vp0 = SM.viewportAt(p0, S.ev, S.sheet, q); if (vp0 && vp0 !== hitId) { e.stopImmediatePropagation(); select([vp0]); } }
    }
    // a double click (counted on pointerdown: the first click draws the sheet again)
    const now = performance.now(), twice = now - last.at < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6;
    last = twice ? { at: 0, x: 0, y: 0 } : { at: now, x: e.clientX, y: e.clientY };
    if (!twice) return;
    const p = project();
    if (S.active) {
      const b = SM.viewportBox(p, S.ev, S.active), m = M.element(p, S.active), k = 10 / VM.view(p, m.geom.placed).scale, at = m.geom.at, x = [at[0] + q[0] * k, at[1] + q[1] * k];
      if (x[0] < b[0] || x[0] > b[2] || x[1] < b[1] || x[1] > b[3]) { e.stopImmediatePropagation(); deactivate(); }
      return;
    }
    const lab = TB.labelAt(p, S.sheet, q);
    const vp = SM.viewportAt(p, S.ev, S.sheet, q);
    if (vp) { e.stopImmediatePropagation(); activateKeepingZoom(vp); return; }
    if (lab) { e.stopImmediatePropagation(); setTimeout(() => editLabel(lab)); }
  }, true);
  // a view dragged from the project tree onto the open sheet
  svg.addEventListener("dragover", (e) => { if (onSheet() && [...(e.dataTransfer?.types || [])].includes("text/x-bim-view")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  svg.addEventListener("drop", (e) => {
    const id = e.dataTransfer && e.dataTransfer.getData("text/x-bim-view"); if (!id || !onSheet()) return;
    e.preventDefault(); e.stopPropagation();
    const q = plan.toView(e.clientX, e.clientY);
    attempt(r => SM.placeView(r, S.ev, { sheet: S.sheet, view: id, at: [Math.round(q[0]), Math.round(q[1])] }), (out) => ({ select: [out[1]] }));
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && placing) { placing = null; hover = null; previewPlacing(); e.stopImmediatePropagation(); emit("tool"); } }, true);
}
// Esc with nothing running while a view is active: deactivate (our addition, behaviour-map §29)
export function escape() { if (S.active && S.tool === "select" && !S.sel.length) { deactivate(); return true; } return false; }

// ---------- the strip ----------
const btn = (act, word, fn, extra = {}) => h("button", { type: "button", class: "btn small" + (extra.on ? " on" : ""), "data-act": act, disabled: extra.disabled, title: extra.title, onclick: fn }, t(word));
// while a view on a sheet is edited in place: its name and "Finish editing", beside the view chip (always seen)
export function activeBar(root) {
  const p = project(), v = S.sheet && S.active && VM.view(p, S.view);
  root.hidden = !v;
  if (!v) { if (root.childElementCount) root.replaceChildren(); return; }
  root.replaceChildren(h("span", { class: "active-label", "data-active": S.active }, t("ui.sh.activeLabel", { view: v.name })), h("button", { type: "button", class: "chip pri", "data-act": "deactivate", title: "Esc", onclick: () => deactivate() }, t("ui.sh.deactivate")));
}
export function sheetStrip(root, D) {
  const p = project(), sh = SM.sheet(p, S.sheet); if (!sh) { root.replaceChildren(); return; }
  const one = S.sel.length === 1 ? M.element(p, S.sel[0]) : null;
  root.replaceChildren(...[
    btn("place-view", "ui.sh.placeView", () => D.placeView()), btn("place-schedule", "ui.sh.placeSchedule", () => D.placeSchedule()),
    SM.titleblockOf(p, S.sheet) ? null : btn("place-titleblock", "ui.sh.placeTitleblock", () => { const out = attempt(q => { let ty; [q, ty] = SM.titleblockType(q, "type.tb.A3"); return SM.placeTitleblock(q, S.sheet, ty); }); void out; }),
    btn("activate", "ui.sh.activate", () => activateKeepingZoom(one.id), { disabled: !(one && one.category === "viewport") }),
    h("span", { class: "grow" }),
    btn("project-info", "ui.sh.projectInfo", () => D.projectInfo()), btn("revisions", "ui.sh.revisions", () => D.revisions()), btn("sheet-pdf", "ui.sh.pdf", () => D.sheetPdf())].filter(Boolean));
}

// ---------- the properties: the sheet (nothing selected) ----------
const row = (label, ctl, key) => h("label", { class: "row", "data-key": key }, h("span", { class: "lbl" }, label), ctl);
const text = (key, value, on, ro) => h("input", { type: "text", "data-key": key, value: value ?? "", readOnly: !!ro, disabled: !!ro, onchange: (e) => on(e.target.value) });
export function sheetProps(root, D) {
  const p = project(), sh = SM.sheet(p, S.sheet); if (!sh) { root.replaceChildren(); return; }
  const set = (patch) => attempt(q => SM.setSheet(q, sh.id, patch));
  // (tasarim.md §2: a lead line; the sheet's number, name and paper; Title block information…, Download PDF; the
  // title block's other values and the revisions on the sheet in closed groups)
  const kids = [h("p", { class: "lead" }, t("ctx.sh.lead")), h("h3", { class: "cap", title: termHint("cat.sheet") || null }, t("cat.sheet") + " " + sh.number)];
  kids.push(row(t("tb.f.number"), text("sheet-number", sh.number, (v) => set({ number: v })), "sheet-number"), row(t("tb.f.name"), text("sheet-name", sh.name, (v) => set({ name: v })), "sheet-name"));
  // the title block: a type of the loaded title block families, or none
  const fams = p.families.filter(f => f.category === "titleblock"), tb = SM.titleblockOf(p, sh.id);
  kids.push(row(t("cat.titleblock"), h("select", { "data-key": "sheet-titleblock", onchange: (e) => attempt(q => SM.setTitleblock(q, sh.id, e.target.value || null)) },
    h("option", { value: "", selected: !tb }, t("ui.sh.none")), fams.flatMap(f => f.types.map(ty => h("option", { value: ty.id, selected: tb && tb.type === ty.id }, say(f.name) + ": " + say(ty.name))))), "sheet-titleblock"));
  kids.push(h("div", { class: "actions sheet-acts" }, btn("project-info-props", "shell.cmd.info", () => D.projectInfo()), h("button", { type: "button", class: "btn primary", "data-act": "sheet-pdf-props", onclick: () => D.sheetPdf() }, t("shell.cmd.sheetPdf"))));
  // (lesson 17: the sheet's information container state, read only here; moves in the Sheet states dialog)
  const st = ST.stateOf(p, sh.id);
  kids.push(row(t("ui.st.inProps"), h("span", { class: "st-chip st-" + st, "data-key": "sheet-state-value" }, t("st." + st)), "sheet-state"),
    h("div", { class: "actions" }, btn("sheet-states-props", "ui.st.open", () => D.states())));
  const vals = [];
  for (const k of ["drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate"]) vals.push(row(t("tb.f." + k), text("sheet-" + k, sh.values[k], (v) => set({ [k]: v })), "sheet-" + k));
  vals.push(row(t("tb.f.scale"), text("sheet-scale", SM.sheetScale(p, S.ev, sh.id), () => {}, true), "sheet-scale"),
    row(t("ui.sh.scaleOverride"), text("sheet-scaleOverride", sh.values.scaleOverride, (v) => set({ scaleOverride: v })), "sheet-scaleOverride"));
  const cr = RV.currentRevision(p, S.ev, sh.id);
  vals.push(row(t("tb.f.currentRevision"), text("sheet-currentRevision", cr ? cr.number || String(cr.seq) : "", () => {}, true), "sheet-currentRevision"));
  vals.push(row(t("ui.sh.inList"), h("input", { type: "checkbox", "data-key": "sheet-inList", checked: sh.inList, onchange: (e) => set({ inList: e.target.checked }) }), "sheet-inList"));
  kids.push(grp("sheet-values", t("ctx.sh.values"), t("ctx.sh.valuesSub"), vals));
  // revisions on the sheet: those of its clouds ticked and greyed (behaviour-map §31)
  const auto = new Set(RV.sheetRevisions(p, S.ev, sh.id).filter(r => r.auto).map(r => r.id)), rs = RV.revisions(p);
  kids.push(h("div", { "data-block": "sheet-revisions" }, grp("sheet-revs", t("ui.sh.revisionsOnSheet"), String(rs.length),
    rs.map(r => h("label", { class: "row check-row" }, h("input", { type: "checkbox", "data-rev": r.id, checked: auto.has(r.id) || sh.revisions.includes(r.id), disabled: auto.has(r.id),
      onchange: (e) => set({ revisions: e.target.checked ? [...sh.revisions, r.id] : sh.revisions.filter(x => x !== r.id) }) }),
    h("span", {}, `${RV.sequenceOf(p, r.id)} · ${RV.revisionNumber(p, r.id) || "—"} · ${r.description || t("ui.sh.noDescription")}${r.date ? " · " + r.date : ""}`))))));
  root.replaceChildren(...kids);
}

// ---------- the properties of a selected viewport, cloud or title block (after the element's own) ----------
export function sheetSelBlock(els) {
  const p = project();
  if (els.length !== 1) return null;
  const e = els[0];
  if (e.category === "viewport") {
    const v = VM.view(p, e.geom.placed), b = SM.viewportBox(p, S.ev, e.id), pinned = !!e.pinned;
    const sc = VM.source(p, v).scale, opts = SCALES.includes(sc) ? SCALES : [...SCALES, sc].sort((x, y) => x - y);
    const mm = (k, val, on) => h("input", { type: "text", class: "short", "data-key": k, value: String(Math.round(val * 10) / 10).replace(".", lang() === "tr" ? "," : "."), onchange: (ev) => { const x = Number(ev.target.value.replace(",", ".")); if (Number.isFinite(x) && x > 0) on(x); else notify(t("ui.badValue", { what: t("ui.sh.cropW") }), "error"); } });
    return h("section", { class: "block", "data-block": "viewport" }, h("h3", { title: termHint("cat.viewport") || null }, t("ui.sh.viewOnSheet")),
      row(t("ui.v.name"), text("vp-view-name", v.name, (x) => attempt(q => VM.renameView(q, v.id, x))), "vp-view-name"),
      row(t("ui.sh.titleOnSheet"), text("vp-title-on-sheet", v.titleOnSheet || "", (x) => attempt(q => SM.setTitleOnSheet(q, v.id, x))), "vp-title-on-sheet"),
      row(t("param.detailNumber"), text("vp-detail", e.values.detailNumber, (x) => attempt(q => SM.setDetailNumber(q, e.id, x))), "vp-detail"),
      row(t("ui.v.scale"), h("select", { "data-key": "vp-scale", disabled: VM.controlledFields(p, v).has("scale"), onchange: (ev) => attempt(q => SM.setViewScaleOnSheet(q, S.ev, e.id, Number(ev.target.value))) }, opts.map(x => h("option", { value: x, selected: x === sc }, "1:" + x))), "vp-scale"),
      row(t("ui.sh.cropW"), h("span", {}, mm("vp-crop-w", b[2] - b[0], (x) => attempt(q => SM.setViewportCropSize(q, S.ev, e.id, { w: x }))), " mm"), "vp-crop-w"),
      row(t("ui.sh.cropH"), h("span", {}, mm("vp-crop-h", b[3] - b[1], (x) => attempt(q => SM.setViewportCropSize(q, S.ev, e.id, { h: x }))), " mm"), "vp-crop-h"),
      h("div", { class: "actions" },
        btn("vp-activate", "ui.sh.activate", () => activateKeepingZoom(e.id)),
        btn("vp-open-view", "ui.sh.openView", () => openView(v.id)),
        btn("vp-pin", pinned ? "ui.v.unpin" : "ui.v.pin", () => attempt(q => (pinned ? X.unpin(q, [e.id]) : X.pin(q, [e.id]))), { on: pinned })));
  }
  if (e.category === "revcloud") {
    const r = RV.revision(p, e.values.revision), locked = !!(r && r.issued);
    return h("section", { class: "block", "data-block": "revcloud" }, h("h3", { title: termHint("cat.revcloud") || null }, t("cat.revcloud")),
      row(t("param.revision"), h("select", { "data-key": "cloud-revision", disabled: locked, onchange: (ev) => attempt(q => RV.setCloudRevision(q, e.id, ev.target.value)) },
        RV.revisions(p).map(x => h("option", { value: x.id, selected: x.id === e.values.revision, disabled: x.issued && x.id !== e.values.revision }, `${RV.sequenceOf(p, x.id)} · ${RV.revisionNumber(p, x.id) || "—"} ${x.description || ""}`))), "cloud-revision"),
      locked ? h("p", { class: "quiet" }, t("err.model.ISSUED_LOCKED")) : null);
  }
  if (e.category === "titleblock") return h("p", { class: "quiet", "data-block": "titleblock" }, t("ui.sh.tbHint"));
  return null;
}
// a tab's words for a sheet
export const sheetTabName = (p, id) => { const sh = SM.sheet(p, id); return sh ? sh.number + " - " + sh.name : ""; };
void select; void openSheet;
