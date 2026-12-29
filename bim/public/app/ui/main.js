// The tool's shell (p1-spec.md §8): the top bar (project, undo/redo, new/open/save, IFC, levels and grids, the view,
// the language, the licences), the project tree, the tool strip, the plan and the 3D view side by side, the
// properties, the status line. The project is kept in the browser (localStorage, a second after each change) and
// comes back on the next visit; the language is kept too, and switching it keeps the project, the selection, the
// level and the tool.
// P2a (A): views. Open views are tabs over the drawing; a strip under them sets the active view's scale, detail
// level, style, crop and its temporary hide/isolate; the 2D pane draws any 2D view (views/pane.js), the 3D pane the
// chosen 3D view; the tree lists the views; the properties show the active view when nothing is selected.
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import { toJSON, fromJSON, validate } from "../project-file.js";
import { ifc } from "../ifc.js";
import { fileSlug } from "../../core/zip.js";
import { parseLength, show as showLen } from "../../core/units.js";
import { t, say, lang, setLang, LANGS } from "../i18n.js";
import { S, on, load, project, commit, undo, redo, canUndo, canRedo, notify, attempt, select, message, emit, openView, tempOf, replace } from "./state.js";
import { h, $, download, lastDownload } from "./dom.js";
import { createPane } from "../views/pane.js";
import { drawing } from "../views/render.js";
import "../views/refs.js";
import { renderTabs, renderStrip, tempFrame } from "./views.js";
import { renderViewProps, inViewBlock } from "./viewprops.js";
import { openVG, isOpen as vgOpen, refresh as refreshVG } from "./vg.js";
import { openTemplates, isOpen as tplOpen, refresh as refreshTpl } from "./templates.js";
import { openNewPlan, openNewDrafting, openPdf, isOpen as newOpen } from "./newview.js";
import { createView } from "../view3d.js";
import { createTools, TOOLS, toolsFor, typesFor, typeToPlace, modeOf, arcAllowed } from "../tools.js";
import { renderProperties } from "./properties.js";
import { renderBrowser } from "./browser.js";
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
import { SM, RV, TB, INFO, EX, titleGeometry } from "../sheets/index.js";
import { installSheets, paneOptions, sheetProps, sheetSelBlock, escape as sheetEscape, editing as labelEditing, isPlacing, sheetTabName } from "./sheets.js";
import { openNewSheet, openPlaceView, openPlaceSchedule, openProjectInfo, openRevisions, openSheetPdf, isOpen as sheetDlgOpen } from "./sheetdialogs.js";
import { openSheet, activate, deactivate } from "./state.js";

const SAVE = "compu-bim:autosave", LANG = "compu-bim:lang";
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
const plan = createPane($("#plan-svg"));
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
let hintText = "", where = null;
const tools = createTools(plan, { setHint: (text, q) => { hintText = text; where = q; status(); }, openTagAll: () => openTagAll() });
const editType = (typeId) => openTypeEditor(typeId);

function texts() {
  document.title = t("app.title");
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll("[data-t-title]")) { el.title = t(el.dataset.tTitle); el.setAttribute("aria-label", el.title); }
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang()));
}
function toolbar() {
  const p = project(), bar = $("#tools"), eff = S.view && effective(p, S.view);
  const groups = toolsFor(S.sheet && !S.active ? "sheet" : eff ? eff.drawAs : "plan");
  if (!groups.flat().includes(S.tool)) S.tool = "select";
  bar.replaceChildren(...groups.map(g => h("div", { class: "tool-group" }, g.map(id => h("button", { type: "button", class: "tool" + (S.tool === id ? " on" : ""), "data-tool": id, "aria-pressed": String(S.tool === id), onclick: () => tools.setTool(id) }, t("tool." + id))))));
  const opts = $("#tool-options"), T = TOOLS[S.tool], kids = [];
  if (T.modes) kids.push(h("div", { class: "seg" }, T.modes.map(m => h("button", { type: "button", class: modeOf(S.tool) === m ? "on" : "", "data-mode": m, onclick: () => { S.mode[S.tool] = m; tools.cancel(); toolbar(); } }, t("mode." + m)))));
  if (T.cat) {
    const list = typesFor(p, T.cat), cur = typeToPlace(p, T.cat);
    if (list.length) kids.push(h("label", { class: "inline" }, h("span", { class: "quiet" }, t("ui.props.type")),
      h("select", { "data-key": "placeType", onchange: (e) => { S.place[T.cat] = e.target.value; tools.draw(); } }, list.map(x => h("option", { value: x.id, selected: x.id === cur }, fullTypeName(p, x.id))))));
  }
  if (S.tool === "roof") {
    S.roof = S.roof || { slope: 30, overhang: 40 };
    const num = (k, unit) => h("label", { class: "inline" }, h("span", { class: "quiet" }, t(k === "slope" ? "param.slope" : "ui.overhang")),
      h("input", { type: "text", class: "short", "data-key": "roof-" + k, value: String(S.roof[k]).replace(".", lang() === "tr" ? "," : "."), onchange: (e) => { const x = Number(e.target.value.replace(",", ".")); if (Number.isFinite(x)) S.roof[k] = x; } }), h("span", { class: "unit" }, unit));
    kids.push(num("slope", "°"), num("overhang", "cm"));
  }
  // (from walls: the boundary on the walls' outer finish faces, or on their outer core faces)
  if ((S.tool === "roof" || S.tool === "floor") && modeOf(S.tool) === "walls") kids.push(h("label", { class: "inline" },
    h("input", { type: "checkbox", "data-key": "toCore", checked: !!S.toCore, onchange: (e) => { S.toCore = e.target.checked; } }), h("span", {}, t("ui.toCore"))));
  // (a new wall's location line, chosen before drawing; it is the wall's instance parameter afterwards)
  if (S.tool === "wall") kids.push(h("label", { class: "inline" }, h("span", { class: "quiet" }, t("param.locationLine")),
    h("select", { "data-key": "placeLocationLine", onchange: (e) => { S.locationLine = e.target.value; } }, LOCATION_LINES.map(o => h("option", { value: o, selected: (S.locationLine || "wallCenter") === o }, t("choice." + o))))));
  // (the next piece of a line, polygon or railing sketch as a start-end-radius arc)
  if (arcAllowed(S.tool, modeOf(S.tool))) kids.push(h("label", { class: "inline", title: t("ui.arcTitle") },
    h("input", { type: "checkbox", "data-key": "arc", checked: !!S.arc, onchange: (e) => { S.arc = e.target.checked; tools.dropArc(); } }), h("span", {}, t("ui.arc"))));
  if (S.tool === "room") kids.push(h("label", { class: "inline" },
    h("input", { type: "checkbox", "data-key": "roomTag", checked: S.roomTag !== false, onchange: (e) => { S.roomTag = e.target.checked; } }), h("span", {}, t("ui.tagOnPlace"))));
  kids.push(...toolOptions(p));
  if (S.tool !== "select") kids.push(h("span", { class: "grow" }),
    h("button", { type: "button", class: "btn small", "data-act": "finish", onclick: () => tools.finish() }, t("ui.finish")),
    h("button", { type: "button", class: "btn small ghost", "data-act": "cancel-tool", onclick: () => tools.setTool("select") }, t("ui.cancel")));
  opts.replaceChildren(...kids);
}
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
function status() {
  const st = $("#status"), n = S.notice && Date.now() - S.notice.at < 7000 ? S.notice : null, p = project();
  const coords = where ? `x ${(where[0] / 100).toFixed(2)}  y ${(where[1] / 100).toFixed(2)} m` : "";
  st.replaceChildren(...[h("span", { class: "hint" }, hintText), n ? h("span", { class: "notice " + n.kind, role: n.kind === "error" ? "alert" : "status", "data-notice": n.kind }, n.text) : null, h("span", { class: "grow" }), h("span", { class: "coords quiet" }, coords)].filter(Boolean));
  $("#undo").disabled = !canUndo(); $("#redo").disabled = !canRedo();
  $("#project-name").textContent = p.name;
}
let saveTimer = null;
function autosave() {
  clearTimeout(saveTimer);
  // (a project that would not open again is not written over the last one that would: review P1)
  saveTimer = setTimeout(() => {
    const text = toJSON(project()), bad = validate(JSON.parse(text));
    if (bad.length) { notify(t("ui.saveInvalid", { why: bad[0].join(": ") }), "error"); return; }
    if (!store.set(SAVE, text)) notify(t("ui.saveFailed"), "error");
  }, 1000);
}
function render(what = "all") {
  const p = project();
  if (what === "notice") { status(); if (S.notice) setTimeout(status, 7100); return; }
  if (what !== "hint") texts();
  if (what === "all" || what === "load" || what === "tool" || what === "lang") toolbar();
  if (what === "view") toolbar();
  renderBrowser($("#tree"), { editType, openLevels, views: viewActions });
  renderTabs($("#view-tabs"));
  renderStrip($("#view-strip"), { openVG, openTemplates, sheets: sheetDialogs });
  plan.show(p, S.ev, S.sheet && !S.active ? S.sheet : S.view, { sel: S.sel, temp: tempOf(), lang: lang(), ...paneOptions(p) });
  tempFrame($(".plan-pane"));
  const v3 = S.view3d && effective(p, S.view3d);
  if (what === "sel" && view.select) view.select(S.sel); else view.update(p, S.ev, S.level, S.sel, v3, S.temp[S.view3d]);
  $("#view3d-name").textContent = v3 ? v3.name : "";
  $("#view2d-name").textContent = S.sheet && !S.active ? sheetTabName(p, S.sheet) : S.view ? (VM.view(p, S.view) || {}).name || "" : "";
  document.body.dataset.sheet = S.sheet ? (S.active ? "active" : "on") : "";
  const onSheet = S.sheet && !S.active;
  if (S.sel.length) { renderProperties($("#props"), { editType }); const els = S.sel.map(id => M.element(p, id)).filter(Boolean); const sb = sheetSelBlock(els); if (sb) $("#props").append(sb); const a = annotBlock(els); if (a) $("#props").append(a); const b = !onSheet && inViewBlock(); if (b) $("#props").append(b); }
  else if (onSheet) sheetProps($("#props"), sheetDialogs);
  else renderViewProps($("#props"), { openVG, openTemplates });
  if (vgOpen()) refreshVG();
  if (tplOpen()) refreshTpl();
  if (levelsOpen()) refreshLevels();
  refreshSchedule();
  if (what === "lang" && typeEditorOpen()) refreshTypeEditor();
  tools.draw(); status();
  if (what === "all" || what === "load") autosave();
  if (what === "load") plan.fit();
}
on(render);

// ---- the top bar
$("#undo").onclick = () => undo();
$("#redo").onclick = () => redo();
$("#new").onclick = () => { replace(M.createProject({ lang: lang() })); plan.fit(); view.fit(); };
$("#save").onclick = () => { const p = project(); download(fileSlug(p.name, "proje") + ".json", toJSON(p), "application/json"); };
$("#ifc").onclick = () => { const p = project(); try { download(fileSlug(p.name, "proje") + ".ifc", ifc(p, S.ev, { lang: lang() }), "application/x-step"); notify(t("ui.ifcDone")); } catch (e) { notify(message(e), "error"); } };
$("#levels-btn").onclick = () => openLevels();
// the keys the tool answers to (Esc, Shift, Tab, Space, Enter, Delete, undo/redo), listed in a small dialog
const KEYS = ["esc", "shift", "shiftClick", "tab", "space", "enter", "drag", "del", "undo", "note"];
function openKeys() {
  const d = $("#keys");
  d.replaceChildren(h("form", { method: "dialog" }, h("header", {}, h("h2", {}, t("ui.keys.title")), h("button", { class: "btn ghost close", value: "close", "aria-label": t("ui.cancel") }, "×")),
    h("ul", { class: "keys-list" }, KEYS.map(k => h("li", { "data-keyrow": k }, t(`ui.keys.${k}`))))));
  d.showModal();
}
$("#keys-btn").onclick = () => openKeys();
$("#fit").onclick = () => { plan.fit(); view.fit(); };
$("#pdf").onclick = () => (S.sheet ? openSheetPdf() : openPdf());
// P2b: sheets in the top bar
const sheetDialogs = { placeView: openPlaceView, placeSchedule: openPlaceSchedule, projectInfo: openProjectInfo, revisions: openRevisions, sheetPdf: openSheetPdf, newSheet: openNewSheet };
$("#new-sheet").onclick = () => openNewSheet();
$("#revisions-btn").onclick = () => openRevisions();
$("#info-btn").onclick = () => openProjectInfo();
installSheets(plan);
const picker = $("#open-file");
$("#open").onclick = () => picker.click();
async function openText(text) {
  try { const p = fromJSON(text); replace(p); plan.fit(); view.fit(); notify(t("ui.opened", { name: p.name })); }
  catch (e) { notify(message(e), "error"); }
}
picker.onchange = async () => { const f = picker.files[0]; picker.value = ""; if (f) openText(await f.text()); };
window.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
window.addEventListener("drop", async (e) => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); openText(await f.text()); });
for (const b of document.querySelectorAll("[data-lang]")) b.onclick = () => switchLang(b.dataset.lang);
function switchLang(l) { setLang(l); store.set(LANG, l); document.documentElement.lang = l; render("lang"); }
for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => { S.layout = document.body.dataset.view = b.dataset.view; for (const x of document.querySelectorAll("[data-view]")) x.setAttribute("aria-pressed", String(x === b)); };
// the tree's view menu (ui/browser.js)
const viewActions = { open: openView, newPlan: () => openNewPlan(), newDrafting: openNewDrafting, templates: () => openTemplates(), newSheet: () => openNewSheet(),
  openSchedule: (id) => { openSchedule(id); render("view"); }, newSchedule: () => openNewSchedule(() => render("view")), currentSchedule };
S.extentOf = (id) => drawing(project(), S.ev, id).extent;
S.openVGEls = (els) => openVG(els);

// ---- keys
window.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (typeEditorOpen() || levelsOpen() || vgOpen() || tplOpen() || newOpen() || annotOpen() || sheetDlgOpen() || labelEditing()) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === "y" && !typing) { e.preventDefault(); redo(); return; }
  if (typing) return;
  if (e.key === " " && e.target.tagName !== "BUTTON") { if (!e.repeat) { $("#plan-svg").dataset.space = "1"; spaceUsed = false; } e.preventDefault(); return; }
  if (tools.key(e)) { e.preventDefault(); return; }
  if (e.key === "Escape") { if (isPlacing() || sheetEscape()) return; select([]); return; }
  if (mod && e.key.toLowerCase() === "c" && S.sel.length) { e.preventDefault(); tools.setTool("clip"); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && S.sel.length) {
    e.preventDefault();
    // a pinned element: asked first (behaviour-map §23: the program warns), then unpinned and deleted
    const pinned = S.sel.filter(id => M.element(project(), id)?.pinned);
    if (pinned.length && !confirm(t("ui.m.unpinDelete", { n: pinned.length }))) return;
    // (a dimension holding a lock or an EQ: asked first, then removed with its constraints, p2a-spec.md §5.3)
    const how = removeAsk(S.sel); if (!how) return;
    if (attempt(q => M.remove(pinned.length ? { ...q, elements: q.elements.map(x => (pinned.includes(x.id) ? { ...x, pinned: false } : x)) } : q, S.sel, how))) select([]);
  }
});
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
document.documentElement.dataset.ready = "1";
// for the browser checks (bim/tests/bench): the state and the parts, read-only use
window.bimTest = { A, SC, SM, RV, TB, INFO, EX, titleGeometry, openSheet, activate, deactivate, S, M, VM, project, plan, view, tools, select, openView, commit, ev: () => S.ev, lastDownload: () => lastDownload, switchLang, typeName: (id) => fullTypeName(project(), id), say };
