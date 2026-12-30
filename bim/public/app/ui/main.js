// The tool's shell (p1-spec.md §8; the layout of tasarim.md): the top bar (the project name and its File menu, the
// save state, undo/redo, the works, the command search, Help, the language, the panel), the left rail, the view
// tabs over the drawing with the view chip, Fit and the 3D window, the slot under the drawing (the tool's options;
// the selection bar), the right panel (Properties | Project), the status line with the length field. The project is
// kept in the browser (localStorage, a second after each change) and comes back on the next visit; the language is
// kept too, and switching it keeps the project, the selection, the level and the tool.
// P2a (A): views. Open views are tabs over the drawing; the view chip's box sets the active view's scale, detail
// level, style, crop and its temporary hide/isolate; the 2D pane draws any 2D view (views/pane.js); a 3D view's tab
// fills the drawing area with the 3D view, and the 3D window shows it small beside a 2D view (one WebGL view, moved
// between the two places and drawn only while it is seen); the properties show the active view when nothing is
// selected. The menus, All tools, the command search, the start card and the tour: ui/shell.js; the command list:
// ui/commands.js.
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import { toJSON, fromJSON, validate } from "../project-file.js";
import { ifc } from "../ifc.js";
import { fileSlug } from "../../core/zip.js";
import { parseLength, show as showLen } from "../../core/units.js";
import { t, say, lang, setLang, LANGS } from "../i18n.js";
import { S, on, load, project, commit, undo, redo, canUndo, canRedo, notify, attempt, select, message, emit, openView, closeView, tempOf, setTemp, replace } from "./state.js";
import { h, $, $$, download, lastDownload } from "./dom.js";
import { createPane } from "../views/pane.js";
import { drawing } from "../views/render.js";
import "../views/refs.js";
import { renderTabs, renderStrip, tempFrame, viewChipLabel } from "./views.js";
import { renderViewProps, inViewBlock } from "./viewprops.js";
import { openVG, isOpen as vgOpen, refresh as refreshVG } from "./vg.js";
import { openTemplates, isOpen as tplOpen, refresh as refreshTpl } from "./templates.js";
import { openNewPlan, openNewDrafting, openPdf, isOpen as newOpen } from "./newview.js";
import { createView } from "../view3d.js";
import { createTools, TOOLS, toolsFor, typesFor, typeToPlace, modeOf, arcAllowed } from "../tools.js";
import { renderProperties, openGroup, typeLabel } from "./properties.js";
import { renderBrowser, openSection } from "./browser.js";
import { openTypeEditor, isOpen as typeEditorOpen, refresh as refreshTypeEditor } from "./typeeditor.js";
import { openLevels, isOpen as levelsOpen, refresh as refreshLevels } from "./levels.js";
import { fullTypeName } from "./fields.js";
import { LOCATION_LINES } from "../params.js";
// P2a annotation (B): the annotation kernel (its drawers and the constraint solver register at import), the
// annotation blocks and dialogs, the schedule panel
import * as A from "../annot/model.js";
import { annotBlock, openTagAll, openTagEdit, removeAsk, isOpen as annotOpen } from "./annotprops.js";
import { openSchedule, openNewSchedule, refresh as refreshSchedule, current as currentSchedule } from "./schedule.js";
import * as SC from "../schedule.js";
// P2b: sheets (their modules register the revision cloud, the sheet list and a viewport's reshaping at import), the
// sheet in the pane, its strip, properties and dialogs
import { SM, RV, TB, INFO, EX, ST as STATES, titleGeometry } from "../sheets/index.js";
import { installSheets, paneOptions, sheetProps, sheetSelBlock, escape as sheetEscape, editing as labelEditing, isPlacing, sheetTabName, activeBar } from "./sheets.js";
import { openNewSheet, openPlaceView, openPlaceSchedule, openProjectInfo, openRevisions, openSheetPdf, isOpen as sheetDlgOpen } from "./sheetdialogs.js";
import { openStates } from "./statesdialog.js";
import { openCapstone } from "./capstone.js";
import { openSheet, activate, deactivate } from "./state.js";
// the shell (tasarim.md)
import { installShell, renderShell, updateSlot, renderHooks, keyHooks, openPop, closePops, anyPop, setWork, openAll, closeAll, openPalette, closePalette, paletteOpen, openCard, closeCard, cardOpen, firstVisit, startTour, tourOpen, endTour, toast, railItems, setPanel, narrow, CARD, termsHref } from "./shell.js";
import { register, provide, run, RAIL, commands } from "./commands.js";
import { sampleHouse } from "./sample.js";
import { installSelbar, LETTERS } from "./selbar.js";
// lesson 16: the IFC inspector (read-only; its own dialog and 3D view)
import { openIfcView, openThisProject, chooseFile as chooseIfc, installIfcView, isOpen as ifcViewOpen, refresh as refreshIfcView, current as ifcViewCurrent } from "./ifcview.js";
// lesson 25: the portfolio (its own dialog; made on this computer, nothing sent)
import { openPortfolio, isOpen as portfolioOpen, current as portfolioCurrent, addText as portfolioAdd, make as portfolioMake } from "./portfolio.js";

const SAVE = "compu-bim:autosave", LANG = "compu-bim:lang";
// every key the tool writes, for "Delete saved work" (the pilot form keeps its own draft and its own delete button)
const STORED = [SAVE, SAVE + ":unreadable", LANG, CARD];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };

// ---- the language
const asked = new URLSearchParams(location.search).get("lang");
setLang(LANGS.includes(asked) ? asked : store.get(LANG) || "tr");
document.documentElement.lang = lang();

// ---- the project: the one kept, or a new one
// (a kept project that cannot be read is not dropped: it is copied apart before the new project's autosave writes
// over SAVE, and the student is told; review P1)
let first, unreadable = false;
try { const kept = store.get(SAVE); first = kept ? fromJSON(kept) : null; }
catch { first = null; unreadable = true; const kept = store.get(SAVE); if (kept) store.set(SAVE + ":unreadable", kept); }
load(first || M.createProject({ lang: lang() }));

// ---- the parts
const plan = createPane($("#plan-svg"), { inset: 62 });   // (the slot under the drawing: ui/shell.js updateSlot)
plan.on("dblpick", (id) => { if (VM.view(project(), id)) openView(id); });
// (B) a double click on a tag opens its values. (Counted on pointerdown: the first click selects the tag and draws
// the view again, so the browser's own dblclick never reaches the redrawn tag.)
let lastDown = { id: null, at: 0 };
$("#plan-svg").addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || S.tool !== "select") return;
  const g = document.elementsFromPoint(e.clientX, e.clientY).map(n => n.closest && n.closest("#plan-svg .pl-content [data-id]")).find(Boolean), id = g && g.dataset.id;
  const now = performance.now(), twice = id && id === lastDown.id && now - lastDown.at < 450;
  lastDown = { id, at: twice ? 0 : now };
  if (twice && M.element(project(), id)?.category === "tag") setTimeout(() => openTagEdit(id));
}, true);
const view = createView($("#view3d"), { onPick: (id, add) => { if (!id) { if (!add) select([]); return; } select(add ? (S.sel.includes(id) ? S.sel.filter(x => x !== id) : [...S.sel, id]) : [id]); },
  onCamera: (eye) => { const v = S.view3d && VM.view(project(), S.view3d); if (v && v.camera) attempt(q => VM.setView(q, v.id, { camera: { ...v.camera, eye } })); },
  onBox: (box3d) => { const v = S.view3d && VM.view(project(), S.view3d); if (v && v.box3d) attempt(q => VM.setView(q, v.id, { box3d: { ...v.box3d, lo: box3d.lo, hi: box3d.hi } })); } });
let hintText = "", where = null, lessonStep = "";
const tools = createTools(plan, { setHint: (text, q) => { hintText = text; where = q; status(); }, openTagAll: () => openTagAll() });
const editType = (typeId) => openTypeEditor(typeId);

// ---- what the active tab is
const onSheet = () => !!(S.sheet && !S.active);
const drawAs = () => (S.is3d ? "3d" : onSheet() ? "sheet" : (S.view && effective(project(), S.view) || {}).drawAs || "plan");
const offered = () => (S.is3d ? new Set(["select"]) : new Set(toolsFor(drawAs()).flat()));
const tabKey = () => (S.is3d ? S.view3d : S.sheet ? S.sheet + ":" + (S.active || "") : S.view);
let lastTab = null, lastSel = "";

function texts() {
  document.title = t("app.title");
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll("[data-t-title]")) { el.title = t(el.dataset.tTitle); el.setAttribute("aria-label", el.title); }
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang()));
  for (const a of document.querySelectorAll("[data-terms]")) a.href = termsHref();
  $("#lang-btn").textContent = lang().toUpperCase();
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $("#search-kbd").textContent = "⌘K";
}
// the tool's options, in the slot under the drawing (tasarim.md §2): its name, the type to place, its drawing style, the
// values used often; "More ▾" (#menu-opt) with the rare ones (the location line, the arc, the core faces) and whatever
// the bar has no room for (ui/shell.js foldBar: [data-fold], the lowest number first); "Enter finish · Esc leave"
function toolbar() {
  const p = project();
  if (!offered().has(S.tool)) S.tool = "select";
  const opts = $("#tool-options"), menu = $("#menu-opt"), T = TOOLS[S.tool], kids = [], rare = [];
  const fold = (n, el) => { if (el) el.dataset.fold = n; return el; };
  if (S.tool !== "select") kids.push(fold(20, h("span", { class: "nm" }, t("tool." + S.tool))));
  if (T.cat) {
    const list = typesFor(p, T.cat), cur = typeToPlace(p, T.cat), fams = new Set(list.map(x => x.family.id));
    // (the type's own name; the family's too where the list holds several families)
    if (list.length) kids.push(fold(60, h("select", { "data-key": "placeType", "aria-label": t("ui.props.type"), title: t("ui.props.type"), onchange: (e) => { S.place[T.cat] = e.target.value; tools.draw(); } },
      list.map(x => h("option", { value: x.id, selected: x.id === cur }, fams.size > 1 ? fullTypeName(p, x.id) : typeLabel(M.type(p, x.id)))))));
  }
  if (T.modes) kids.push(fold(50, h("div", { class: "seg", role: "group", "aria-label": t("shell.opt.mode") }, T.modes.map(m => h("button", { type: "button", class: modeOf(S.tool) === m ? "on" : "", "aria-pressed": String(modeOf(S.tool) === m), "data-mode": m, onclick: () => { S.mode[S.tool] = m; tools.cancel(); toolbar(); } }, t("mode." + m))))));
  if (S.tool === "roof") {
    S.roof = S.roof || { slope: 30, overhang: 40 };
    const num = (k, unit) => h("label", { class: "inline" }, h("span", { class: "quiet" }, t(k === "slope" ? "param.slope" : "ui.overhang")),
      h("input", { type: "text", class: "short", "data-key": "roof-" + k, value: String(S.roof[k]).replace(".", lang() === "tr" ? "," : "."), onchange: (e) => { const x = Number(e.target.value.replace(",", ".")); if (Number.isFinite(x)) S.roof[k] = x; } }), h("span", { class: "unit" }, unit));
    kids.push(fold(40, num("slope", "°")), fold(41, num("overhang", "cm")));
  }
  if (S.tool === "room") kids.push(fold(45, h("label", { class: "inline" },
    h("input", { type: "checkbox", "data-key": "roomTag", checked: S.roomTag !== false, onchange: (e) => { S.roomTag = e.target.checked; } }), h("span", {}, t("ui.tagOnPlace")))));
  toolOptions(p).forEach((el, i) => kids.push(fold(30 + i / 100, el)));
  // the rare ones, in More: (from walls) the boundary on the walls' outer finish faces or their core faces; a new
  // wall's location line (its instance parameter afterwards); the next piece of a sketch as a start-end-radius arc
  const mrow = (label, ctl, sub) => h("label", { class: "mi opt-row" }, h("span", {}, label, sub ? h("small", {}, sub) : null), ctl);
  if (S.tool === "wall") rare.push(mrow(t("param.locationLine"),
    h("select", { "data-key": "placeLocationLine", onchange: (e) => { S.locationLine = e.target.value; } }, LOCATION_LINES.map(o => h("option", { value: o, selected: (S.locationLine || "wallCenter") === o }, t("choice." + o)))), t("shell.opt.locationSub")));
  if (arcAllowed(S.tool, modeOf(S.tool))) rare.push(mrow(t("ui.arc"),
    h("input", { type: "checkbox", "data-key": "arc", title: t("ui.arcTitle"), checked: !!S.arc, onchange: (e) => { S.arc = e.target.checked; tools.dropArc(); } }), t("shell.opt.arcSub")));
  if ((S.tool === "roof" || S.tool === "floor") && modeOf(S.tool) === "walls") rare.push(mrow(t("ui.toCore"),
    h("input", { type: "checkbox", "data-key": "toCore", checked: !!S.toCore, onchange: (e) => { S.toCore = e.target.checked; } })));
  if (S.tool !== "select") {
    kids.push(h("button", { type: "button", class: "b", id: "opt-more", "data-pop": "menu-opt", "data-fold-more": "", "data-keep": rare.length ? "" : null, "aria-haspopup": "menu", "aria-expanded": String(!menu.hidden), title: t("shell.opt.moreTitle"),
      onclick: (e) => { if (!menu.hidden) closePops(); else openPop("menu-opt", e.currentTarget); } }, t("ctx.sel.more") + " ▾"));
    kids.push(fold(10, h("span", { class: "q keys" },
      h("button", { type: "button", class: "lk", "data-act": "finish", title: t("ui.finish") + " (Enter)", onclick: () => tools.finish() }, h("kbd", {}, "Enter"), " ", t("shell.opt.finish")), " · ",
      h("button", { type: "button", class: "lk", "data-act": "cancel-tool", title: t("shell.opt.dropTitle") + " (Esc)", onclick: () => tools.setTool("select") }, h("kbd", {}, "Esc"), " ", t("shell.opt.drop")))));
  }
  opts.replaceChildren(...kids);
  menu.replaceChildren(h("div", { class: "fold-zone" }), rare.length ? h("hr", { class: "fold-hr", hidden: true }) : null, ...rare);
  if (S.tool === "select" && !menu.hidden) closePops();
  slot();
}
const slot = () => updateSlot();
// the modify and view tools' options in the strip (p2a-spec.md §11): distances, counts, copy, gap, factor, paste
function toolOptions(p) {
  const o = S.opts = S.opts || { dist: 200, copy: false, chain: false, mirrorCopy: true, gap: 2, count: 3, moveTo: "second", angle: 360, factor: 2, pasteLevels: [], pasteViews: [], lock: false };
  const dec = (x) => String(x).replace(".", lang() === "tr" ? "," : ".");
  // (a length in the project's unit, as the properties take it)
  const num = (k, word, unit) => { const len = unit === "len", U = p.units.length;
    return h("label", { class: "inline" }, h("span", { class: "quiet" }, t(word)),
      h("input", { type: "text", class: "short", "data-key": "opt-" + k, value: len ? showLen(o[k], U, lang()) : dec(o[k]), onchange: (e) => { const x = len ? parseLength(e.target.value, U) : Number(e.target.value.replace(",", ".")); if (Number.isFinite(x)) o[k] = x; else notify(t("ui.badValue", { what: t(word) }), "error"); } }), unit ? h("span", { class: "unit" }, len ? U : unit) : null); };
  const box = (k, word) => h("label", { class: "inline" }, h("input", { type: "checkbox", "data-key": "opt-" + k, checked: !!o[k], onchange: (e) => { o[k] = e.target.checked; } }), h("span", {}, t(word)));
  const out = [];
  switch (S.tool) {
    case "offset": out.push(num("dist", "ui.o.dist", "len"), box("copy", "ui.o.copy"), box("chain", "ui.o.chain")); break;
    case "align": out.push(box("lock", "ui.o.lock")); break;
    case "mirror": out.push(box("mirrorCopy", "ui.o.copy")); break;
    case "move": out.push(box("disjoin", "ui.o.disjoin")); break;
    case "splitgap": out.push(num("gap", "ui.o.gap", "len")); break;
    case "array": out.push(num("count", "ui.o.count"), h("div", { class: "seg" }, ["second", "last"].map(m => h("button", { type: "button", class: o.moveTo === m ? "on" : "", "data-moveto": m, onclick: () => { o.moveTo = m; toolbar(); } }, t("ui.o.moveTo." + m)))));
      if (modeOf("array") === "radial") out.push(num("angle", "ui.o.angle", "°")); break;
    case "scale": out.push(num("factor", "ui.o.factor")); break;
    default: out.push(...tools.annotOptions(p));
    case "callout": if (modeOf("callout") === "reference") {
      const targets = VM.views(p).filter(v => v.kind === "drafting" || (v.subtype === "detail" && (v.kind === "section" || v.kind === "callout")));
      if (!targets.some(v => v.id === S.refTarget)) S.refTarget = targets[0] ? targets[0].id : null;
      out.push(h("label", { class: "inline" }, h("span", { class: "quiet" }, t("ui.o.target")), h("select", { "data-key": "opt-refTarget", onchange: (e) => { S.refTarget = e.target.value; } }, targets.map(v => h("option", { value: v.id, selected: v.id === S.refTarget }, v.name)))));
    } break;
    case "paste": {
      const mode = modeOf("paste");
      if (mode === "levels") out.push(h("span", { class: "inline" }, M.levels(p).map(l => h("label", { class: "inline" }, h("input", { type: "checkbox", "data-paste-level": l.id, checked: o.pasteLevels.includes(l.id), onchange: (e) => { o.pasteLevels = e.target.checked ? [...o.pasteLevels, l.id] : o.pasteLevels.filter(x => x !== l.id); } }), say(l.values.name)))));
      if (mode === "pickedLevel") out.push(h("select", { "data-key": "opt-pasteLevel", onchange: (e) => { o.pasteLevel = e.target.value; } }, M.levels(p).map(l => h("option", { value: l.id, selected: l.id === (o.pasteLevel || S.level) }, say(l.values.name)))));
      if (mode === "views") { const as = S.view && effective(p, S.view).drawAs; out.push(h("span", { class: "inline" }, VM.views(p).filter(v => VM.canAnnotate(v) && !v.primary && v.id !== S.view && effective(p, v.id).drawAs === as).map(v => h("label", { class: "inline" }, h("input", { type: "checkbox", "data-paste-view": v.id, checked: o.pasteViews.includes(v.id), onchange: (e) => { o.pasteViews = e.target.checked ? [...o.pasteViews, v.id] : o.pasteViews.filter(x => x !== v.id); } }), v.name)))); }
      out.push(h("button", { type: "button", class: "btn small primary", "data-act": "paste", onclick: () => tools.paste(mode) }, t("ui.o.paste")));
      break;
    }
  }
  return out;
}
// the status line: the next step, a notice, the length field (while drawing: what was typed; Enter takes it),
// where the cursor is. Built once; status() changes its words only (it runs on every pointer move).
const ST = (() => {
  const hint = h("span", { class: "hint" }), notice = h("span", { class: "notice", hidden: true }), coords = h("span", { class: "coords quiet" });
  const len = h("input", { type: "text", id: "len", "data-key": "length", autocomplete: "off", inputmode: "decimal" });
  len.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { len.value = ""; len.blur(); return; }
    if (e.key !== "Enter") return;
    e.preventDefault();
    const v = len.value.trim(); len.value = "";
    if (!tools.state().pts.length) { notify(t("shell.len.title")); return; }
    for (const ch of v) tools.key({ key: ch, preventDefault() { } });
    tools.key({ key: "Enter", preventDefault() { } });
    $("#plan-svg").focus({ preventScroll: true });
  });
  const box = h("label", { class: "lenbox", title: t("shell.len.title") }, h("span", { "data-t": "shell.len" }), len);
  $("#status").replaceChildren(hint, notice, box, coords);
  return { hint, notice, coords, len, box };
})();
// (a cursor coordinate in metres, in the language's own number format; no "-0,00")
const NF = {}, metres = (cm) => { const l = lang(), f = NF[l] || (NF[l] = new Intl.NumberFormat(l === "tr" ? "tr-TR" : "en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })), x = Math.round(cm) / 100; return f.format(x === 0 ? 0 : x); };
function status() {
  const n = S.notice && Date.now() - S.notice.at < 7000 ? S.notice : null, p = project();
  ST.hint.textContent = lessonStep ? t(lessonStep) : hintText;
  ST.notice.hidden = !n;
  if (n) { ST.notice.textContent = n.text; ST.notice.className = "notice " + n.kind; ST.notice.setAttribute("role", n.kind === "error" ? "alert" : "status"); ST.notice.dataset.notice = n.kind; }
  else delete ST.notice.dataset.notice;
  ST.coords.textContent = where ? `x ${metres(where[0])}  y ${metres(where[1])} m` : "";
  if (document.activeElement !== ST.len) { const typed = tools.state().typed; if (ST.len.value !== typed) ST.len.value = typed; }
  ST.len.placeholder = t("shell.len.ph");
  $("#undo").disabled = !canUndo(); $("#redo").disabled = !canRedo();
  $("#project-name").textContent = p.name || t("project.untitled");
}
// the save state in the top bar: saving…, saved, not saved
function saved(state) {
  const el = $("#saved"); el.dataset.state = state;
  $("#saved-text").textContent = t(state === "busy" ? "shell.saving" : state === "bad" ? "shell.notSaved" : state === "gone" ? "shell.store.gone" : "shell.saved");
  el.title = t("shell.saved.title");
}
let saveTimer = null, holdSave = false;
function autosave() {
  if (holdSave) return;
  clearTimeout(saveTimer); saved("busy");
  saveTimer = setTimeout(saveNow, 1000);
}
function saveNow() {
  saveTimer = null;
  // (a project that would not open again is not written over the last one that would: review P1)
  const text = toJSON(project()), bad = validate(JSON.parse(text));
  if (bad.length) { saved("bad"); notify(t("ui.saveInvalid", { why: bad[0].join(": ") }), "error"); return; }
  if (!store.set(SAVE, text)) { saved("bad"); notify(t("ui.saveFailed"), "error"); return; }
  saved("ok");
}
// (leaving the page within that second, by the terms or licences link say, still keeps the last change)
addEventListener("pagehide", () => { if (saveTimer !== null) { clearTimeout(saveTimer); saveNow(); } });
// Delete saved work: asked first; the open project gives way to an empty one (no undo back to it) and nothing is
// written again until the next change
function clearStored() {
  if (!confirm(t("shell.store.ask"))) return;
  closeCard();
  clearTimeout(saveTimer); saveTimer = null;
  holdSave = true;
  S.clip = null; load(M.createProject({ lang: lang() }));
  holdSave = false;
  for (const k of STORED) try { localStorage.removeItem(k); } catch { /* storage off: nothing was kept */ }
  saved("gone");
  notify(t("shell.store.done"));
}
// ---- the 3D view: in the drawing area while a 3D tab is active, else in the 3D window when it is open, else not drawn
S.pip = false;
let stale3d = true, fit3d = false;
function place3d() {
  const pip = S.pip && !S.is3d && !onSheet(), where3d = S.is3d ? $("#canvas") : pip ? $("#pip-body") : $("#canvas");
  const el = $("#view3d");
  if (el.parentElement !== where3d) where3d.append(el);
  $("#pip").hidden = !pip;
  $("#pip-btn").hidden = S.is3d || onSheet() || !S.view3d;
  $("#pip-btn").setAttribute("aria-pressed", String(pip));
  $("#app").classList.toggle("is3d", !!S.is3d);
  $("#app").classList.toggle("pip-on", pip);
  return S.is3d || pip;
}
function draw3d(what) {
  const p = project(), shown = place3d(), v3 = S.view3d && effective(p, S.view3d);
  $("#view3d-name").textContent = v3 ? v3.name : "";
  if (!shown) { stale3d = true; return; }
  if (what === "sel" && view.select && !stale3d) view.select(S.sel);
  else { view.update(p, S.ev, S.level, S.sel, v3, S.temp[S.view3d]); stale3d = false; }
  if (fit3d) { fit3d = false; requestAnimationFrame(() => view.fit()); }
}
const fitAll = () => { if (S.is3d) view.fit(); else { plan.fit(); fit3d = true; draw3d("view"); } };
function render(what = "all") {
  const p = project();
  if (what === "notice") { status(); if (S.notice) setTimeout(status, 7100); return; }
  if (what !== "hint") texts();
  // (a sheet's tab brings the Sheets work; leaving it brings Model back)
  const key = tabKey();
  if (key !== lastTab) { lastTab = key; if (onSheet()) S.work = "pafta"; else if (S.work === "pafta") S.work = "model"; }
  // (a new selection shows its values: the panel turns to Properties)
  const selKey = S.sel.join(",");
  if (selKey !== lastSel) { lastSel = selKey; if (S.sel.length && !$("#tree").hidden) setPanel("props", { open: false }); }
  if (what === "all" || what === "load" || what === "tool" || what === "lang" || what === "view") toolbar();
  renderShell();
  // (the parts that plug in, the selection bar among them, then the slot settled before the pane is framed: the slot
  // takes height from the drawing, and a frame read while it was about to come back stays wrong)
  for (const fn of renderHooks) fn(what);
  slot();
  renderBrowser($("#tree"), { editType, openLevels, views: viewActions });
  renderTabs($("#view-tabs"));
  renderChip();
  plan.show(p, S.ev, onSheet() ? S.sheet : S.view, { sel: S.sel, temp: tempOf(), lang: lang(), ...paneOptions(p) });
  tempFrame($("#canvas"));
  draw3d(what);
  document.body.dataset.sheet = $("#app").dataset.sheet = S.sheet ? (S.active ? "active" : "on") : "";
  if (S.sel.length) { renderProperties($("#props"), { editType }); const els = S.sel.map(id => M.element(p, id)).filter(Boolean); const sb = sheetSelBlock(els); if (sb) $("#props").append(sb); const a = annotBlock(els); if (a) $("#props").append(a); const b = !onSheet() && inViewBlock(); if (b) $("#props").append(b); }
  else if (onSheet()) sheetProps($("#props"), sheetDialogs);
  else renderViewProps($("#props"), { openVG, openTemplates });
  if (vgOpen()) refreshVG();
  if (tplOpen()) refreshTpl();
  if (levelsOpen()) refreshLevels();
  refreshSchedule();
  if (what === "lang" && typeEditorOpen()) refreshTypeEditor();
  tools.draw(); status(); slot();
  if (what === "all" || what === "load") autosave();
  if (what === "all" && lessonStep) { lessonStep = ""; status(); }
  if (what === "load") { plan.fit(); fit3d = true; }
}
// the view chip: "Level 0 · 1:100 ▾" (a sheet: "A101 · A3 landscape"); its box: the view's often used settings and
// the advanced ones
function renderChip() {
  const L = viewChipLabel();
  $("#view2d-name").textContent = L.name; $("#view-chip-sub").textContent = L.sub ? " · " + L.sub : "";
  renderStrip($("#view-strip"), { openVG, openTemplates, sheets: sheetDialogs, all: allSettings });
  // (P2b) a view on a sheet being edited in place: said beside the chip, with the button that ends it
  activeBar($("#active-slot"));
}
// All view settings in the panel, open at one of its blocks (the view, its range, its underlay; a 3D view)
function allSettings(block = "view") {
  openGroup(S.is3d || block === "view3d" ? "view-3d" : "view-all"); select([]); setPanel("props");
  requestAnimationFrame(() => $(`#props [data-block="${block}"]`)?.scrollIntoView({ block: "start" }));
}
on(render);

// ---- the commands (ui/commands.js): every tool, every menu item; the rail, All tools and the search run them
const sheetDialogs = { placeView: openPlaceView, placeSchedule: openPlaceSchedule, projectInfo: openProjectInfo, revisions: openRevisions, sheetPdf: openSheetPdf, newSheet: openNewSheet, states: openStates };
const TOOL_GROUP = {
  model: ["select", "wall", "door", "window", "floor", "roof", "room", "section", "dim", "opening", "shaft", "ceiling", "stair", "ramp", "railing", "column", "grid", "component", "separation"],
  mod: ["move", "copy", "rotate", "mirror", "align", "trim", "split", "offset", "splitgap", "array", "scale", "pin", "clip", "paste"],
  views: ["elevation", "callout", "camera"],
  not: ["roomtag", "tag", "text", "leader", "dline", "region", "tagall", "witness", "masking", "detailcomp", "insulation", "modeltext"],
  sheet: ["revcloud"],
};
const ADV = new Set(["shaft", "separation", "splitgap", "array", "scale", "pin", "clip", "paste", "offset", "witness", "masking", "detailcomp", "insulation", "modeltext", "callout", "camera", "elevation"]);
function useTool(id) {
  if (!offered().has(id)) { toast(t("shell.notHere", { tool: t("tool." + id) })); return; }
  if (!RAIL[S.work].includes(id)) { const w = ["model", "not"].find(x => RAIL[x].includes(id)); if (w && !onSheet()) S.work = w; }
  tools.setTool(id);
}
const railKey = (id) => { const r = railItems().find(x => x.tool === id || (x.cmd && x.cmd.id === id)); return r ? r.key : ""; };
// (a modify tool's letter, as in the selection bar; a renamed tool's former name: All tools says it, the search finds it)
const letterOf = (id) => (LETTERS[lang()] || LETTERS.en)[id] || "";
const FORMER = { component: "shell.old.component", separation: "shell.old.separation", leader: "shell.old.leader", masking: "shell.old.masking" };
for (const [group, ids] of Object.entries(TOOL_GROUP)) for (const id of ids) {
  if (!TOOLS[id]) continue;
  register({ id: "tool." + id, group, tool: id, label: "tool." + id, desc: "tip." + id, adv: ADV.has(id), run: () => useTool(id), get key() { return railKey(id) || (group === "mod" ? letterOf(id) : ""); }, ...(FORMER[id] ? { old: [FORMER[id]], former: FORMER[id] } : {}) });
}
register({ id: "mod.delete", group: "mod", label: "ui.act.delete", desc: "shell.d.delete", key: "Delete", run: () => deleteSel(), enabled: () => S.sel.length > 0 });
const C = (id, group, label, run, more = {}) => register({ id, group, label, run, ...more });
const sheetOn = () => onSheet();
const hasSheets = () => SM.sheets(project()).length > 0;
// file
C("file.new", "file", "shell.file.new", () => { replace(M.createProject({ lang: lang() })); fitAll(); }, { desc: "shell.d.file.new", where: "shell.where.file", old: ["ui.new"] });
C("file.open", "file", "shell.file.open", () => $("#open-file").click(), { desc: "shell.d.file.open", where: "shell.where.file", key: "Ctrl O", old: ["ui.open"] });
C("file.save", "file", "shell.file.save", () => { const p = project(); download(fileSlug(p.name, "proje") + ".json", toJSON(p), "application/json"); }, { desc: "shell.d.file.save", where: "shell.where.file", key: "Ctrl S", old: ["ui.save"] });
C("file.sheetPdf", "file", "shell.file.sheetPdf", () => openSheetPdf(), { desc: "shell.d.sheetPdf", where: "shell.where.file", key: "Ctrl P", rail: "shell.cmd.sheetPdf", old: ["ui.pdf", "ui.sh.pdf", "shell.cmd.sheetPdf"], enabled: hasSheets });
C("file.viewPdf", "file", "shell.file.viewPdf", () => openPdf(), { desc: "shell.d.viewPdf", where: "shell.where.file", old: ["ui.pdf"] });
C("file.ifc", "file", "ui.ifc", () => { const p = project(); try { download(fileSlug(p.name, "proje") + ".ifc", ifc(p, S.ev, { lang: lang() }), "application/x-step"); notify(t("ui.ifcDone")); } catch (e) { notify(message(e), "error"); } }, { desc: "shell.d.file.ifc", where: "shell.where.file" });
C("file.inspectIfc", "file", "ifcv.cmd", () => { openIfcView(); chooseIfc(); }, { desc: "ifcv.cmd.desc", where: "shell.where.file", old: ["shell.file.inspectIfc", "IFC aç", "IFC görüntüle", "open IFC", "IFC viewer"] });
C("file.inspectThisIfc", "file", "ifcv.cmd.this", () => openThisProject(), { desc: "ifcv.cmd.thisDesc", where: "shell.where.file", adv: true });
C("file.portfolio", "file", "pf.cmd", () => openPortfolio(), { desc: "pf.cmd.desc", where: "shell.where.file", old: ["portfolyo", "portfolio", "sunum", "presentation", "özgeçmiş", "CV"] });
C("file.info", "file", "shell.file.info", () => openProjectInfo(), { desc: "shell.d.file.info", where: "shell.where.file", old: ["ui.sh.projectInfo"] });
C("file.levels", "file", "shell.file.levels", () => openLevels(), { desc: "shell.d.file.levels", where: "shell.where.file", old: ["ui.levelsGrids"] });
C("file.revisions", "file", "shell.file.revisions", () => openRevisions(), { desc: "shell.d.file.revisions", where: "shell.where.file", old: ["ui.sh.revisions"] });
C("file.clearStored", "file", "shell.store.clear", () => clearStored(), { desc: "shell.d.store.clear", where: "shell.where.file", old: ["gizlilik", "privacy", "localStorage"] });
C("file.lang", "file", "shell.file.lang", () => switchLang(lang() === "tr" ? "en" : "tr"), { desc: "shell.d.file.lang", where: "shell.where.top", old: ["language", "dil"] });
// views
const dupView = () => { const out = attempt(q => VM.duplicateView(q, S.view, "plain")); if (out) openView(out[1]); };
C("views.newPlan", "views", "shell.views.newPlan", () => openNewPlan("plan"), { desc: "shell.d.views.newPlan", where: "shell.where.views", old: ["ui.tree.newPlan"] });
C("views.newCeiling", "views", "shell.views.newCeiling", () => openNewPlan("ceiling"), { desc: "shell.d.views.newCeiling", where: "shell.where.views", adv: true });
C("views.newDrafting", "views", "shell.views.newDrafting", () => openNewDrafting(), { desc: "shell.d.views.newDrafting", where: "shell.where.views", adv: true, old: ["ui.tree.newDrafting"] });
C("views.new3d", "views", "shell.views.new3d", () => { const out = attempt(q => VM.add3D(q, { lang: lang() })); if (out) { openView(out[1]); fit3d = true; } }, { where: "shell.where.views", desc: "shell.d.new3d" });
C("views.dup", "views", "shell.views.dup", dupView, { desc: "shell.d.dup", where: "shell.where.tab", adv: true, enabled: () => !S.is3d && !onSheet() && !!S.view });
C("views.fit", "views", "ui.fit", () => fitAll(), { where: "shell.where.chip", key: "F", desc: "shell.d.fit" });
C("views.pip", "views", "shell.pip", () => togglePip(), { desc: "shell.d.pip", where: "shell.where.canvas", old: ["ui.view.both", "ui.view.3d"], enabled: () => !S.is3d && !onSheet() && !!S.view3d });
// view settings (the view chip)
const chip = () => openPop("pop-view", $("#view-chip"));
C("vset.chip", "vset", "shell.cmd.scaleDetail", chip, { desc: "shell.d.chip", where: "shell.where.chip", old: ["ui.v.scale", "ui.v.detail", "ui.v.style"] });
C("vset.temp", "vset", "shell.cmd.temp", chip, { desc: "shell.d.vset.temp", where: "shell.where.chip", old: ["ui.v.temp"], enabled: () => !S.is3d && !onSheet() });
C("vset.reveal", "vset", "shell.cmd.reveal", () => { const T = tempOf() || {}; setTemp(S.view, { ...T, reveal: !T.reveal }); }, { desc: "shell.d.vset.reveal", where: "shell.where.chip", old: ["ui.v.reveal"], enabled: () => !S.is3d && !onSheet() });
C("vset.vg", "vset", "shell.chip.vg", () => openVG(), { desc: "shell.d.vset.vg", where: "shell.where.chip", adv: true, old: ["shell.old.vg", "görünürlük"], former: "shell.old.vg", enabled: () => !S.is3d && !onSheet() });
C("vset.templates", "vset", "shell.cmd.templates", () => openTemplates(), { desc: "shell.d.vset.templates", where: "shell.where.chip", adv: true });
C("vset.all", "vset", "shell.chip.all", () => allSettings(S.is3d ? "view3d" : "view"), { desc: "shell.d.all", where: "shell.where.chip", adv: true, old: ["ui.v.range", "ui.v.underlay", "ui.v.box"] });
// notes, schedules, sheets
C("list.new", "list", "shell.cmd.newSchedule", () => openNewSchedule(() => render("view")), { desc: "shell.d.list.new", where: "shell.where.tree", old: ["ui.tree.newSchedule"] });
C("list.sheetList", "list", "shell.cmd.sheetList", () => { const out = attempt(q => SC.addSchedule(q, { category: "sheet" })); if (out) openSchedule(out[1]); }, { desc: "shell.d.list.sheetList", where: "shell.where.tree", adv: true, old: ["ui.tree.newSheetList"] });
C("sheet.new", "sheet", "shell.cmd.sheetNew", () => openNewSheet(), { desc: "shell.d.sheetNew", old: ["ui.sh.newSheetBtn"] });
C("sheet.placeView", "sheet", "shell.cmd.placeView", () => (sheetOn() ? openPlaceView() : toast(t("shell.noSheet"))), { desc: "shell.d.placeView", old: ["ui.sh.placeView"], enabled: sheetOn });
C("sheet.placeSchedule", "sheet", "shell.cmd.placeSchedule", () => (sheetOn() ? openPlaceSchedule() : toast(t("shell.noSheet"))), { desc: "shell.d.placeSchedule", old: ["ui.sh.placeSchedule"], enabled: sheetOn });
C("sheet.info", "sheet", "shell.cmd.info", () => openProjectInfo(), { desc: "shell.d.info", old: ["ui.sh.projectInfo"] });
C("sheet.revisions", "sheet", "shell.file.revisions", () => openRevisions(), { desc: "shell.d.sheet.revisions", where: "shell.where.file", adv: true, hiddenInAll: false });
// (lesson 17: each sheet's information container state and the journal of moves)
C("sheet.states", "sheet", "shell.cmd.states", () => openStates(), { desc: "shell.d.states", adv: true, old: ["WIP", "CDE", "ortak veri ortamı", "common data environment", "arşiv", "archive", "st.published", "st.shared"], enabled: hasSheets });
C("sheet.activate", "sheet", "shell.cmd.activate", () => { const one = S.sel.length === 1 ? M.element(project(), S.sel[0]) : null; if (one && one.category === "viewport") activate(one.id); }, { desc: "shell.d.sheet.activate", adv: true, old: ["shell.old.activate", "etkinleştir"], former: "shell.old.activate", enabled: () => sheetOn() && S.sel.length === 1 && M.element(project(), S.sel[0])?.category === "viewport" });
// families and types
const typeOfSel = () => { const p = project(), e = S.sel.length === 1 ? M.element(p, S.sel[0]) : null; return e && e.type ? e.type : (p.families.find(f => f.category === "wall")?.types[0] || {}).id; };
const tree = (sel, section) => { if (section) openSection(section); setPanel("tree"); render("view"); requestAnimationFrame(() => $(sel)?.scrollIntoView({ block: "start" })); };
C("fam.editType", "fam", "shell.cmd.editType", () => { const ty = typeOfSel(); if (ty) editType(ty); }, { desc: "shell.d.editType", where: "shell.where.props", adv: true, old: ["ui.props.editType"] });
C("fam.families", "fam", "shell.cmd.families", () => tree("#tree .cats", "families"), { desc: "shell.d.fam.families", where: "shell.where.tree", adv: true });
C("fam.library", "fam", "shell.cmd.library", () => tree("#tree .lib", "families"), { desc: "shell.d.fam.library", where: "shell.where.tree", adv: true, old: ["ui.tree.library", "kitaplık"] });
C("fam.materials", "fam", "shell.cmd.materials", () => tree("#tree .mats", "materials"), { desc: "shell.d.fam.materials", where: "shell.where.tree", adv: true });
// help
C("help.keys", "help", "shell.help.keys", () => openKeys(), { desc: "shell.d.keys", where: "shell.where.help", key: "?", old: ["ui.keys", "tuşlar"] });
C("help.search", "help", "shell.search", () => openPalette(), { where: "shell.where.top", key: "Ctrl K", hiddenInAll: true });
C("help.tour", "help", "shell.help.tour", () => startTour(), { where: "shell.where.help", desc: "shell.d.tour" });
C("help.lessons", "help", "shell.help.lessons", () => openLessons(), { where: "shell.where.help", desc: "shell.d.lessons" });
// (lesson 18: the open project against a capstone brief's requirement list)
C("help.capstone", "help", "shell.cmd.capstone", () => openCapstone(), { where: "shell.where.help", desc: "shell.d.capstone", old: ["bitirme", "capstone", "brif", "brief", "rubrik", "rubric", "teslim", "deliverable", "kanıt", "evidence"] });
C("help.card", "help", "shell.help.card", () => openCard(), { where: "shell.where.help", desc: "shell.d.card" });
C("help.licences", "help", "ui.licences", () => { location.href = "/licenses/"; }, { desc: "shell.d.help.licences", where: "shell.where.help" });
C("help.terms", "help", "shell.terms", () => { location.href = termsHref(); }, { desc: "shell.d.terms", where: "shell.where.help", old: ["gizlilik", "privacy", "KVKK"] });
// (lesson 01: its project, then its first step in the status line until the project changes; review P15)
C("help.lesson01", "help", "shell.card.l01", () => { const q = M.createProject({ name: t("shell.l01.name"), lang: lang() }); replace({ ...q, units: { ...q.units, length: "cm" } }); fitAll(); notify(t("shell.l01.done")); lessonStep = "shell.l01.step"; status(); openLevels(); }, { where: "shell.where.help", desc: "shell.card.l01.sub" });
C("help.blank", "help", "shell.card.blank", () => { replace(M.createProject({ lang: lang() })); fitAll(); useTool("wall"); }, { where: "shell.where.help", desc: "shell.card.blank.sub", hiddenInAll: true });
// the sample: a new project like New project (the views start again)
C("help.sample", "help", "shell.help.sample", () => { try { replace(sampleHouse(lang())); fitAll(); toast(t("shell.sample.done")); } catch (e) { notify(message(e), "error"); } }, { where: "shell.where.help", desc: "shell.d.sample" });
// the open views and sheets, by name, in the search
provide(() => { const p = project();
  return [...VM.views(p).filter(v => !v.template).map(v => ({ id: "open." + v.id, group: "views", dynamic: true, label: () => t("shell.open", { name: v.name }), where: "shell.where.tree", run: () => openView(v.id) })),
    ...SM.sheets(p).map(sh => ({ id: "open." + sh.id, group: "sheet", dynamic: true, label: () => t("shell.openSheet", { name: sh.number + " - " + sh.name }), where: "shell.where.tree", run: () => openSheet(sh.id) }))]; });

// ---- the shell
// (the panel and the project tree follow: the 3D view's settings show only while it is seen)
function togglePip() { S.pip = !S.pip; if (S.pip) fit3d = stale3d; render("view"); }
// ＋ View: open (the views by kind, the sheets) and new
function fillViewsMenu(menu) {
  const p = project(), cur = S.is3d ? S.view3d : S.sheet || S.view;
  const item = (label, fn, attrs = {}) => h("button", { type: "button", class: "mi" + (attrs.on ? " on" : ""), role: "menuitem", ...attrs, on: null, onclick: () => { closePops(); fn(); } }, h("span", {}, label));
  const kids = [h("div", { class: "mh" }, t("shell.views.open"))];
  for (const v of VM.views(p).filter(x => !x.template && !x.primary)) kids.push(item(v.name, () => openView(v.id), { "data-open-view": v.id, on: v.id === cur }));
  const shs = SM.sheets(p);
  if (shs.length) { kids.push(h("div", { class: "mh" }, t("shell.views.sheets"))); for (const sh of shs) kids.push(item(sh.number + " - " + sh.name, () => openSheet(sh.id), { "data-open-sheet": sh.id, on: sh.id === cur })); }
  kids.push(h("hr"), h("div", { class: "mh" }, t("shell.views.new")));
  for (const [id, key] of [["views.newPlan", "shell.views.newPlan"], ["views.newCeiling", "shell.views.newCeiling"], ["views.newDrafting", "shell.views.newDrafting"], ["views.new3d", "shell.views.new3d"], ["list.new", "shell.views.newSchedule"], ["sheet.new", "shell.views.newSheet"]])
    kids.push(item(t(key), () => run(id), { "data-cmd": id }));
  if (!S.is3d && !onSheet() && S.view) kids.push(h("hr"), item(t("shell.views.dup"), dupView, { "data-cmd": "views.dup" }));
  kids.push(h("hr"), item(t("shell.views.more"), () => openAll(), { "data-act": "views-more" }));
  menu.replaceChildren(...kids);
}
installSelbar({ offered, useTool, deleteSel: () => deleteSel() });
installShell({ tools, useTool, offered, drawAs, render: (w) => emit(w), fillViewsMenu,
  followWork: (w) => {
    if (w === "pafta" && !onSheet()) { const p = project(), open = S.open.filter(id => SM.sheet(p, id)), sh = open.at(-1) || (SM.sheets(p)[0] || {}).id; if (sh) openSheet(sh); }
    else if (w !== "pafta" && onSheet()) openView(S.view);
  } });

// ---- the top bar, the drawing's chips
$("#undo").onclick = () => undo();
$("#redo").onclick = () => redo();
$("#lang-btn").onclick = () => run("file.lang");
$("#fit").onclick = () => fitAll();
$("#pip-btn").onclick = () => togglePip();
$("#pip-close").onclick = () => { S.pip = false; render("view"); };
$("#pip-big").onclick = () => { S.pip = false; if (S.view3d) openView(S.view3d); };
// the keys the tool answers to, listed in a small dialog (Help › Shortcuts, ?)
const KEYS = ["esc", "shift", "shiftClick", "tab", "space", "enter", "drag", "del", "undo", "note"];
const SHELL_KEYS = ["digits", "search", "help", "fit", "file"];
function openKeys() {
  const d = $("#keys");
  d.replaceChildren(h("form", { method: "dialog" }, h("header", {}, h("h2", {}, t("ui.keys.title")), h("button", { class: "btn ghost close", value: "close", "aria-label": t("ui.cancel") }, "×")),
    h("ul", { class: "keys-list" }, h("li", { class: "kh" }, t("shell.keys.h.tools")), SHELL_KEYS.map(k => h("li", { "data-keyrow": k }, t(`shell.keys.${k}`))),
      h("li", { class: "kh" }, t("shell.keys.h.draw")), KEYS.map(k => h("li", { "data-keyrow": k }, t(`ui.keys.${k}`))))));
  d.showModal();
}
// the lessons, by number and title; the check page for the lesson files
function openLessons() {
  const d = $("#lessons"), nums = ["01", "02", "03", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "25"];
  d.replaceChildren(h("form", { method: "dialog" }, h("header", {}, h("h2", {}, t("shell.lessons.title")), h("button", { class: "btn ghost close", value: "close", "aria-label": t("ui.close") }, "×")),
    h("ol", { class: "lesson-list" }, nums.map(n => h("li", { value: Number(n), "data-lesson": n }, t("shell.lesson." + n)))),
    h("footer", {}, h("span", { class: "quiet" }, t("shell.lessons.note")), h("a", { href: "./app/check/", "data-act": "lesson-check" }, t("shell.lessons.check")))));
  d.showModal();
}
installSheets(plan);
const picker = $("#open-file");
async function openText(text) {
  try { const p = fromJSON(text); replace(p); fitAll(); notify(t("ui.opened", { name: p.name })); }
  catch (e) { notify(message(e), "error"); }
}
picker.onchange = async () => { const f = picker.files[0]; picker.value = ""; if (f) openText(await f.text()); };
window.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
// (an IFC file dropped on the tool opens in the inspector; a project file opens as the project)
window.addEventListener("drop", async (e) => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); const text = await f.text(); if (/\.ifc$/i.test(f.name) || /^\s*ISO-10303-21/.test(text)) openIfcView({ text, name: f.name }); else openText(text); });
installIfcView();
for (const b of document.querySelectorAll("[data-lang]")) b.onclick = () => switchLang(b.dataset.lang);
function switchLang(l) { setLang(l); store.set(LANG, l); document.documentElement.lang = l; render("lang"); refreshIfcView(); }
// the tree's view menu (ui/browser.js)
const viewActions = { info: () => run("file.info"), open: openView, newPlan: () => openNewPlan(), newDrafting: openNewDrafting, templates: () => openTemplates(), newSheet: () => openNewSheet(),
  openSchedule: (id) => { openSchedule(id); render("view"); }, newSchedule: () => openNewSchedule(() => render("view")), currentSchedule };
S.extentOf = (id) => drawing(project(), S.ev, id).extent;
S.openVGEls = (els) => openVG(els);

// ---- keys
const dialogOpen = () => typeEditorOpen() || levelsOpen() || vgOpen() || tplOpen() || newOpen() || annotOpen() || sheetDlgOpen() || labelEditing() || $("#keys").open || $("#lessons").open || ifcViewOpen() || portfolioOpen();
window.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (dialogOpen()) return;
  const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
  // the shell's own: the search, the menus and boxes, the card, the tour
  if (mod && k === "k") { e.preventDefault(); paletteOpen() ? closePalette() : openPalette(); return; }
  if (paletteOpen()) return;
  if (e.key === "Escape" && (anyPop() || !$("#allsheet").hidden || cardOpen() || tourOpen())) { e.preventDefault(); closePops(undefined, { focus: true }); closeAll(); if (cardOpen()) closeCard(); if (tourOpen()) endTour(); return; }
  if (mod && !e.shiftKey && !e.altKey && (k === "s" || k === "o" || k === "p")) { e.preventDefault(); run(k === "s" ? "file.save" : k === "o" ? "file.open" : hasSheets() ? "file.sheetPdf" : "file.viewPdf"); return; }
  if (mod && k === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === "y" && !typing) { e.preventDefault(); redo(); return; }
  if (typing) return;
  if (!$("#allsheet").hidden) return;
  if (e.key === " " && e.target.tagName !== "BUTTON") { if (!e.repeat) { $("#plan-svg").dataset.space = "1"; spaceUsed = false; } e.preventDefault(); return; }
  if (tools.key(e)) { e.preventDefault(); return; }
  if (keyHooks.some(fn => fn(e))) { e.preventDefault(); return; }
  // (not drawing: a digit picks the rail's tool, 0 opens All; while drawing the digits went to the length above)
  if (!mod && !e.altKey && /^[0-9]$/.test(e.key)) {
    e.preventDefault();
    if (e.key === "0") { openAll(); return; }
    const r = railItems().find(x => x.key === e.key);
    if (r) { if (r.tool) useTool(r.tool); else run(r.cmd); }
    return;
  }
  if (!mod && !e.altKey && e.key === "?") { e.preventDefault(); openKeys(); return; }
  if (!mod && !e.altKey && k === "f") { e.preventDefault(); fitAll(); return; }
  if (e.key === "Escape") { if (isPlacing() || sheetEscape()) return; select([]); return; }
  if (mod && k === "c" && S.sel.length) { e.preventDefault(); tools.setTool("clip"); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && S.sel.length) { e.preventDefault(); deleteSel(); }
});
// the selection deleted (the Delete key, the selection bar's Delete)
function deleteSel() {
  if (!S.sel.length) return;
  // a pinned element: asked first (behaviour-map §23: the tool warns), then unpinned and deleted
  const pinned = S.sel.filter(id => M.element(project(), id)?.pinned);
  if (pinned.length && !confirm(t("ui.m.unpinDelete", { n: pinned.length }))) return;
  // (a dimension holding a lock or an EQ: asked first, then removed with its constraints, p2a-spec.md §5.3)
  const how = removeAsk(S.sel); if (!how) return;
  if (attempt(q => M.remove(pinned.length ? { ...q, elements: q.elements.map(x => (pinned.includes(x.id) ? { ...x, pinned: false } : x)) } : q, S.sel, how))) select([]);
}
let spaceUsed = false;
$("#plan-svg").addEventListener("pointerdown", () => { if ($("#plan-svg").dataset.space) spaceUsed = true; }, true);
window.addEventListener("keyup", (e) => {
  if (e.key !== " " || !$("#plan-svg").dataset.space) return;
  delete $("#plan-svg").dataset.space;
  if (spaceUsed || typeEditorOpen() || levelsOpen() || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return;
  // (P2b) while a revision cloud is sketched, Space flips its arcs (behaviour-map §31)
  if (S.tool === "revcloud") { S.cloudFlip = !S.cloudFlip; notify(t(S.cloudFlip ? "ui.sh.flipOn" : "ui.sh.flipOff")); return; }
  // a tap: flip the selected element (a wall about its location line; a door or window: its facing)
  const one = S.sel.length === 1 ? M.element(project(), S.sel[0]) : null;
  if (one && one.category === "wall") attempt(q => M.flip(q, one.id));
  else if (one && (one.category === "door" || one.category === "window")) attempt(q => M.flip(q, one.id, "facing"));
});


render("load");
if (unreadable) notify(t("ui.keptUnreadable"), "error");
// the start card on the first visit (an empty project only: a kept project opens as it was)
if (firstVisit() && project().elements.every(e => e.category === "level")) openCard();
document.documentElement.dataset.ready = "1";
// for the browser checks (bim/tests/bench): the state and the parts, read-only use
window.bimTest = { ifcView: { open: openIfcView, current: ifcViewCurrent, openThisProject, isOpen: ifcViewOpen }, portfolio: { open: openPortfolio, isOpen: portfolioOpen, current: portfolioCurrent, add: portfolioAdd, make: portfolioMake }, A, SC, SM, RV, TB, INFO, EX, ST: STATES, titleGeometry, openSheet, activate, deactivate, S, M, VM, project, plan, view, tools, select, openView, commit, ev: () => S.ev, lastDownload: () => lastDownload, switchLang, typeName: (id) => fullTypeName(project(), id), say, run, setWork, commands };
