// The tool's shell (p1-spec.md §8): the top bar (project, undo/redo, new/open/save, IFC, levels and grids, the view,
// the language, the licences), the project tree, the tool strip, the plan and the 3D view side by side, the
// properties, the status line. The project is kept in the browser (localStorage, a second after each change) and
// comes back on the next visit; the language is kept too, and switching it keeps the project, the selection, the
// level and the tool.
import * as M from "../model.js";
import { toJSON, fromJSON } from "../project-file.js";
import { ifc } from "../ifc.js";
import { fileSlug } from "../../core/zip.js";
import { t, say, lang, setLang, LANGS } from "../i18n.js";
import { S, on, load, project, commit, undo, redo, canUndo, canRedo, notify, attempt, select, message, emit } from "./state.js";
import { h, $, download, lastDownload } from "./dom.js";
import { createPlan } from "../plan.js";
import { createView } from "../view3d.js";
import { createTools, TOOLS, GROUPS, typesFor, typeToPlace, modeOf, arcAllowed } from "../tools.js";
import { renderProperties } from "./properties.js";
import { renderBrowser } from "./browser.js";
import { openTypeEditor, isOpen as typeEditorOpen, refresh as refreshTypeEditor } from "./typeeditor.js";
import { openLevels, isOpen as levelsOpen, refresh as refreshLevels } from "./levels.js";
import { fullTypeName } from "./fields.js";
import { LOCATION_LINES } from "../params.js";

const SAVE = "compu-bim:autosave", LANG = "compu-bim:lang";
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } } };

// ---- the language
const asked = new URLSearchParams(location.search).get("lang");
setLang(LANGS.includes(asked) ? asked : store.get(LANG) || "tr");
document.documentElement.lang = lang();

// ---- the project: the one kept, or a new one
let first;
try { const kept = store.get(SAVE); first = kept ? fromJSON(kept) : null; } catch { first = null; }
load(first || M.createProject({ lang: lang() }));

// ---- the parts
const plan = createPlan($("#plan-svg"));
const view = createView($("#view3d"), { onPick: (id, add) => { if (!id) { if (!add) select([]); return; } select(add ? (S.sel.includes(id) ? S.sel.filter(x => x !== id) : [...S.sel, id]) : [id]); } });
let hintText = "", where = null;
const tools = createTools(plan, { setHint: (text, q) => { hintText = text; where = q; status(); } });
const editType = (typeId) => openTypeEditor(typeId);

function texts() {
  document.title = t("app.title");
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll("[data-t-title]")) { el.title = t(el.dataset.tTitle); el.setAttribute("aria-label", el.title); }
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang()));
}
function toolbar() {
  const p = project(), bar = $("#tools");
  bar.replaceChildren(...GROUPS.map(g => h("div", { class: "tool-group" }, g.map(id => h("button", { type: "button", class: "tool" + (S.tool === id ? " on" : ""), "data-tool": id, "aria-pressed": String(S.tool === id), onclick: () => tools.setTool(id) }, t("tool." + id))))));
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
  if (S.tool !== "select") kids.push(h("span", { class: "grow" }),
    h("button", { type: "button", class: "btn small", "data-act": "finish", onclick: () => tools.finish() }, t("ui.finish")),
    h("button", { type: "button", class: "btn small ghost", "data-act": "cancel-tool", onclick: () => tools.setTool("select") }, t("ui.cancel")));
  opts.replaceChildren(...kids);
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
  saveTimer = setTimeout(() => { if (!store.set(SAVE, toJSON(project()))) notify(t("ui.saveFailed"), "error"); }, 1000);
}
function render(what = "all") {
  const p = project();
  if (what === "notice") { status(); if (S.notice) setTimeout(status, 7100); return; }
  if (what !== "hint") texts();
  if (what === "all" || what === "load" || what === "tool" || what === "lang") toolbar();
  renderBrowser($("#tree"), { editType, openLevels });
  plan.render(p, S.ev, S.level, S.sel);
  if (what === "sel") view.select ? view.select(S.sel) : view.update(p, S.ev, S.level, S.sel); else view.update(p, S.ev, S.level, S.sel);
  renderProperties($("#props"), { editType });
  if (levelsOpen()) refreshLevels();
  if (what === "lang" && typeEditorOpen()) refreshTypeEditor();
  tools.draw(); status();
  if (what === "all" || what === "load") autosave();
  if (what === "load") plan.fit(p, S.ev, S.level);
}
on(render);

// ---- the top bar
$("#undo").onclick = () => undo();
$("#redo").onclick = () => redo();
$("#new").onclick = () => { commit(M.createProject({ lang: lang() }), { select: [] }); S.level = M.levels(project())[0].id; emit(); plan.fit(project(), S.ev, S.level); view.fit(); };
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
$("#fit").onclick = () => { plan.fit(project(), S.ev, S.level); view.fit(); };
const picker = $("#open-file");
$("#open").onclick = () => picker.click();
async function openText(text) {
  try { const p = fromJSON(text); commit(p, { select: [] }); S.level = M.levels(p)[0].id; emit(); plan.fit(p, S.ev, S.level); view.fit(); notify(t("ui.opened", { name: p.name })); }
  catch (e) { notify(message(e), "error"); }
}
picker.onchange = async () => { const f = picker.files[0]; picker.value = ""; if (f) openText(await f.text()); };
window.addEventListener("dragover", (e) => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
window.addEventListener("drop", async (e) => { const f = e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); openText(await f.text()); });
for (const b of document.querySelectorAll("[data-lang]")) b.onclick = () => switchLang(b.dataset.lang);
function switchLang(l) { setLang(l); store.set(LANG, l); document.documentElement.lang = l; render("lang"); }
for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => { document.body.dataset.view = b.dataset.view; for (const x of document.querySelectorAll("[data-view]")) x.setAttribute("aria-pressed", String(x === b)); };

// ---- keys
window.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable;
  if (typeEditorOpen() || levelsOpen()) return;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === "y" && !typing) { e.preventDefault(); redo(); return; }
  if (typing) return;
  if (e.key === " " && e.target.tagName !== "BUTTON") { if (!e.repeat) { $("#plan-svg").dataset.space = "1"; spaceUsed = false; } e.preventDefault(); return; }
  if (tools.key(e)) { e.preventDefault(); return; }
  if (e.key === "Escape") { select([]); return; }
  if ((e.key === "Delete" || e.key === "Backspace") && S.sel.length) { e.preventDefault(); if (attempt(q => M.remove(q, S.sel))) select([]); }
});
let spaceUsed = false;
$("#plan-svg").addEventListener("pointerdown", () => { if ($("#plan-svg").dataset.space) spaceUsed = true; }, true);
window.addEventListener("keyup", (e) => {
  if (e.key !== " " || !$("#plan-svg").dataset.space) return;
  delete $("#plan-svg").dataset.space;
  if (spaceUsed || typeEditorOpen() || levelsOpen() || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return;
  // a tap: flip the selected element (a wall about its location line; a door or window: its facing)
  const one = S.sel.length === 1 ? M.element(project(), S.sel[0]) : null;
  if (one && one.category === "wall") attempt(q => M.flip(q, one.id));
  else if (one && (one.category === "door" || one.category === "window")) attempt(q => M.flip(q, one.id, "facing"));
});

render("load");
document.documentElement.dataset.ready = "1";
// for the browser checks (bim/tests/bench): the state and the parts, read-only use
window.bimTest = { S, M, project, plan, view, tools, select, ev: () => S.ev, lastDownload: () => lastDownload, switchLang, typeName: (id) => fullTypeName(project(), id), say };
