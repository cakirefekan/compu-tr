// compu.tr IDE. Java, C, Python and SQL are separate workspaces (?lang=java, c, py, sql), each with its own
// projects, examples, explorer and wizards. Compiling and running is project.js (not changed here).
import * as P from "./project.js";
import { createEditor } from "/runtime/vendor/editor/editor.js";
import { makeZip } from "/runtime/zip.js";
import { makeT as engineT, explainException } from "/runtime/i18n.js";
import { pickUiLang, makeUiT } from "./strings.js";
import { animate } from "./mark.js";
import { startTour, offerTour } from "./tour.js";
import { EXAMPLES, starter } from "./examples.js";
import { outline as outlineOf } from "./outline.js";
import { library, docUrl, typeParts, typeParamParts, modifiers } from "./javalib.js";
import { resolveJava, resolveC, identifierAt } from "./navigate.js";
import { model as umlModel, layout as umlLayout, svg as umlSvg, mermaid as umlMermaid, plantuml as umlPlantuml } from "./uml.js";
import * as Flow from "./flow.js";
import * as Calls from "./calls.js";
import * as Seq from "./seq.js";
import * as F from "./files.js";
import * as S from "./sql-ws.js";
import { pyOutline, resolvePy } from "./python.js";
import { isNotebook, notebookView, notebookOutline, emptyNotebook, shutdownParked } from "./notebook.js";
import { complete as completePy, goto as gotoPy, describe as describePy, source as pySourceOf, PROJECT_ROOT as PY_ROOT } from "/runtime/py-engine.js";
import { wsRing } from "./ws-ring.js";
import { serve as serveOnizle } from "./serve.js";
let ring = null;   // the workspace picker as a 3D ring (ws-ring.js); null until the header is wired

// ---------- helpers ----------
const $ = (id) => document.getElementById(id);
// the brand's mark (the ide.compu.tr triangle): the compu.tr loop on hover or focus (app/mark.js)
{ const b = document.querySelector("header .brand"); animate(b?.querySelector(".cmark"), { hover: b }); }
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids) if (c != null && c !== false) e.append(c);
  return e;
};
const svg = (d) => { const s = document.createElement("span"); s.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`; return s.firstChild; };
const ICON = {
  pen: '<path d="M10.5 3l2.5 2.5L6 12.5H3.5V10z"/>',
  trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>',
  plus: '<path d="M8 3.5v9M3.5 8h9"/>',
  x: '<path d="M4 4l8 8M12 4l-8 8"/>',
  tw: '<path d="M6 4l4 4-4 4"/>',
  folder: '<path d="M2 4.5A1.5 1.5 0 013.5 3H6l1.5 1.5h5A1.5 1.5 0 0114 6v5.5a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 012 11.5v-7z"/>',
  pkg: '<path d="M2.5 5.5L8 2.5l5.5 3v5L8 13.5l-5.5-3zM2.5 5.5L8 8.5l5.5-3M8 8.5v5"/>',
  project: '<path d="M2 4.5A1.5 1.5 0 013.5 3H6l1.5 1.5h5A1.5 1.5 0 0114 6v5.5a1.5 1.5 0 01-1.5 1.5h-9A1.5 1.5 0 012 11.5v-7zM2 7h12"/>',
  dots: '<circle cx="3.5" cy="8" r="1" class="fill"/><circle cx="8" cy="8" r="1" class="fill"/><circle cx="12.5" cy="8" r="1" class="fill"/>',
  run: '<path d="M5 3.5v9l7-4.5z" class="fill"/>',
  err: '<circle cx="8" cy="8" r="5.5"/><path d="M6 6l4 4M10 6l-4 4"/>',
  warn: '<path d="M8 2.5l6 10.5H2zM8 6.5v3M8 11.2v.1"/>',
  dl: '<path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13h10"/>',
  ul: '<path d="M8 10.5v-8M4.5 6L8 2.5 11.5 6M3 13h10"/>',
  link: '<path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.8 2.8 0 014 4L11 8.5M9 11.5l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.5"/>',
  copy: '<rect x="5" y="5" width="8" height="8" rx="1.5"/><path d="M3 10.5V4a1 1 0 011-1h6.5"/>',
};
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const MOD = isMac ? "⌘" : "Ctrl+";
const LIBRARY = { java: "/runtime/vendor/teavm/compile-classlib-teavm.bin", c: "/runtime/vendor/xcc/sysroot.bin" };
// completion offers what the chosen Java version has
const libraryUrls = () => {
  const r = ws === "java" && project ? releaseOf(project) : null;
  return r ? { ...LIBRARY, java: `/runtime/vendor/teavm/compile-classlib-teavm-${r}.bin` } : LIBRARY;
};
const LIMIT_SEC = 60;
const SOURCE_URL = "https://github.com/cakirefekan/compu-tr";
// the code editors' indentation (the status bar's menu): "2" | "4" | "8" spaces, or "tab"
let indent = ["2", "4", "8", "tab"].includes(F.pref.get("indent")) ? F.pref.get("indent") : "4";
const indentStr = () => (indent === "tab" ? "\t" : " ".repeat(+indent));
const LANG_NAME = { java: "Java", c: "C", py: "Python", sql: "SQL" };
// The Java versions the compiler can target: project.js exports JAVA_RELEASES (for example
// [8, 11, 17, 21, 25]) once build/check take {release}. Until then the choice is not shown.
const RELEASES = Array.isArray(P.JAVA_RELEASES) ? P.JAVA_RELEASES.filter(Number.isInteger) : [];
const DEFAULT_RELEASE = RELEASES.length ? RELEASES[RELEASES.length - 1] : null;
const releaseOf = (p) => (RELEASES.includes(p?.javaRelease) ? p.javaRelease : DEFAULT_RELEASE);
const engineOpts = () => (ws === "java" && RELEASES.length ? { release: releaseOf(project) } : undefined);
const narrow = matchMedia("(max-width: 760px)");
const IDENT = /^[A-Za-z_$][\w$]*$/;
const JAVA_WORDS = new Set("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var record yield".split(" "));
const baseName = (p) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
const cmp = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
// a class of the Java library shown read-only (go to definition): tab path "jdk:java/lang/String"
const isLibTab = (p) => typeof p === "string" && p.startsWith("jdk:");
// the project's UML class diagram, a tab of its own
const UML_TAB = "uml:";
// the flowchart of one method (project.flowKey), a tab of its own too
const FLOW_TAB = "flow:";
// the sequence diagram (project.seqKey), the call graph (project.callsKey: "" the whole project,
// else what a method reaches), the package / dependency diagram
const SEQ_TAB = "seq:", CALLS_TAB = "calls:", PKG_TAB = "pkg:";
const VIEW_TABS = {
  [UML_TAB]: { letter: "U", name: "uml_tab" }, [FLOW_TAB]: { letter: "A", name: "flow_tab" },
  [SEQ_TAB]: { letter: "S", name: "seq_tab" }, [CALLS_TAB]: { letter: "Ç", name: "calls_tab" }, [PKG_TAB]: { letter: "P", name: "pkg_tab" },
};
// a Python library's file, read-only (go to definition on numpy.mean): "pylib:" + its path in Python
const isPyLibTab = (p) => typeof p === "string" && p.startsWith("pylib:");
const pyLibName = (p) => p.slice(6).replace(/^\/lib\/python3\.\d+\/site-packages\//, "").replace(/^\/lib\/python\d+\.zip\//, "");
const isViewTab = (p) => isLibTab(p) || isPyLibTab(p) || !!VIEW_TABS[p];
const libTabName = (p) => p.slice(p.lastIndexOf("/") + 1).replace(/\$/g, ".");
const isCode = (p, lang) => (lang === "c" ? /\.[ch]$/.test(p) : lang === "py" ? /\.py$/i.test(p) : lang === "sql" ? /\.sql$/i.test(p) : /\.java$/.test(p));
// the SQL workspace has no main and no compiler of project.js: its runs are app/sql-ws.js's
const isSql = () => ws === "sql";
const isPython = () => ws === "py";
const mainsOf = (files) => (isSql() ? [] : P.mains(ws, files, engineOpts()));
const pickMainOf = (files, active) => (isSql() ? null : P.pickMain(ws, files, active, engineOpts()));

// ---------- state ----------
let ui = pickUiLang();
let t = makeUiT(ui);
let ws = (() => {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "java" || q === "c" || q === "py" || q === "sql") return q;
  return ["c", "py", "sql"].includes(F.pref.get("ws")) ? F.pref.get("ws") : "java";
})();
let project = null;
// the first project is open (the terminal waits for it: a panel left open may start it sooner)
let projectOpened;
const projectReady = new Promise((r) => { projectOpened = r; });
const editors = new Map();   // path -> editor wrapper
const diags = new Map();     // path -> [{line, message, severity}]
let running = null;          // {handle, cancelled, ended, promise}
const compiler = { java: "idle", c: "idle", py: "idle", sql: "idle" };
let selectedDir = null;      // the folder/package the wizards start in
const view = {
  outline: F.pref.get("show-outline", "1") === "1",
  panel: F.pref.get("show-panel", "1") === "1",
  ptab: ["problems", "terminal"].includes(F.pref.get("panel-tab", "console")) ? F.pref.get("panel-tab") : "console",
  mode: F.pref.get("explorer-mode", "pkg") === "dir" ? "dir" : "pkg",
};
const explorerMode = () => (ws === "java" ? view.mode : "dir");

// ---------- appearance: theme, code font, size ----------
const appearance = {
  theme: ["light", "dark"].includes(F.pref.get("theme")) ? F.pref.get("theme") : "system",
  font: F.pref.get("code-font") === "system" ? "system" : "jetbrains",
  size: Math.min(24, Math.max(10, +F.pref.get("code-size", 13) || 13)),
  ligatures: F.pref.get("ligatures") === "1",
};
const CODE_SIZES = [12, 13, 14, 15, 16, 18, 20];
function applyAppearance() {
  const d = document.documentElement;
  if (appearance.theme === "system") delete d.dataset.theme; else d.dataset.theme = appearance.theme;
  if (appearance.font === "system") d.dataset.font = "system"; else delete d.dataset.font;
  if (appearance.ligatures) d.dataset.ligatures = "on"; else delete d.dataset.ligatures;
  d.style.setProperty("--code-size", appearance.size + "px");
  // the editors measure their characters again once the font is there
  const refresh = () => { for (const ed of editors.values()) ed.refresh(); };
  refresh();
  if (document.fonts?.load) document.fonts.load(`${appearance.size}px "JetBrains Mono"`).then(refresh, refresh);
}
function setAppearance(key, value) {
  appearance[key] = value;
  F.pref.set({ theme: "theme", font: "code-font", size: "code-size", ligatures: "ligatures" }[key],
    key === "ligatures" ? (value ? "1" : "0") : String(value));
  applyAppearance();
}

// font, size and ligatures, shown while they are chosen; Cancel puts back the old ones
async function fontDialog() {
  const before = { ...appearance };
  const v = await dialog({
    title: t("font_settings").replace(/\.+$/, ""), ok: t("ok"),
    fields: [
      { name: "font", type: "radio", label: t("code_font"), value: appearance.font, options: [["jetbrains", "JetBrains Mono"], ["system", t("font_system")]] },
      { name: "size", type: "radio", label: t("code_size"), value: String(appearance.size), options: CODE_SIZES.map(z => [String(z), String(z)]) },
      { name: "ligatures", type: "check", label: t("ligatures"), value: appearance.ligatures },
    ],
    extra: el("p", { class: "small", text: t("font_note") }),
    onInput: (x) => {
      Object.assign(appearance, { font: x.font, size: +x.size, ligatures: x.ligatures });
      applyAppearance();
    },
  });
  if (!v) { Object.assign(appearance, before); applyAppearance(); return; }
  for (const k of ["font", "size", "ligatures"]) setAppearance(k, appearance[k]);
}

// ---------- texts ----------
function applyTexts() {
  document.documentElement.lang = ui;
  document.title = `${project ? project.name + " - " : ""}compu.tr ${LANG_NAME[ws]}`;
  for (const e of document.querySelectorAll("[data-i18n]")) e.textContent = t(e.dataset.i18n);
  for (const e of document.querySelectorAll("[data-i18n-title]")) e.title = t(e.dataset.i18nTitle);
  for (const e of document.querySelectorAll("[data-i18n-aria-label]")) e.setAttribute("aria-label", t(e.dataset.i18nAriaLabel));
  $("runBtn").title = t("run_title", { key: isMac ? "⌘+Enter" : "Ctrl+Enter" });
  for (const b of document.querySelectorAll("[data-ui-lang]")) b.setAttribute("aria-pressed", String(b.dataset.uiLang === ui));
  for (const b of document.querySelectorAll("[data-ws]")) { b.setAttribute("aria-checked", String(b.dataset.ws === ws)); b.setAttribute("aria-pressed", String(b.dataset.ws === ws)); }
  document.body.dataset.ws = ws;
  ring?.sync(ws);
  // workspace-specific toolbar
  $("tbNewClass").title = ws === "java" ? t("new_class_t") : isSql() ? t("new_sql_file_t") : isPython() ? t("new_py_file_t") : t("new_c_file_t");
  $("tbNewPackage").title = ws === "java" ? t("new_package_t") : t("new_h_file_t");
  $("tbNewPackage").hidden = isSql() || isPython();
  $("sideNewBtn").title = ws === "java" ? t("new_class_t") : isSql() ? t("new_sql_file_t") : isPython() ? t("new_py_file_t") : t("new_c_file_t");
  $("sideModeBtn").hidden = ws !== "java";
  $("sideModeBtn").title = view.mode === "pkg" ? t("v_mode_dir") : t("v_mode_pkg");
  $("explorerTitle").textContent = explorerMode() === "pkg" ? t("v_explorer") : t("v_project");
  $("sbSpaces").textContent = indent === "tab" ? t("sb_tabs") : t("sb_spaces", { n: indent });
  $("sbSpaces").title = t("sb_indent_title");
  $("sbLang").textContent = ws === "java" && RELEASES.length ? `Java ${releaseOf(project)}` : LANG_NAME[ws];
  // the Java version can be changed here; C has none
  $("sbLang").classList.toggle("static", !(ws === "java" && RELEASES.length));
  $("sbLang").title = ws === "java" && RELEASES.length ? t("sb_java_title") : "";
  $("sbPos").title = t("sb_pos_title");
  $("sbEnc").title = t("sb_enc_title");
  $("javaVerBox").hidden = ws !== "java" || !RELEASES.length;
  // SQL: the database the queries run on, in place of the main class
  $("runTarget").parentElement.hidden = isSql();
  $("sqlDbBox").hidden = !isSql();
  $("tbUml").hidden = isSql() || isPython();
  $("formatBtn").hidden = isSql() || isPython();
  if (isSql()) fillSqlDb();
  updateStdinPlaceholder();
  renderMenubar();
}
function setUiLang(l) {
  if (l === ui) return;
  ui = l; t = makeUiT(ui); F.pref.set("ui-lang", ui);
  // a notebook's kernel waits for the notebook's new view: its variables stay
  for (const ed of editors.values()) { ed.notebook?.park(); ed.destroy(); }
  editors.clear();
  applyTexts(); fillLocales(); renderAll(); refreshStatus(); refreshCompiler();
  if (project?.active) showEditor(project.active);
}

// ---------- toast ----------
let toastTimer = null;
function toast(text, bad = false) {
  const e = $("toast");
  e.textContent = text; e.classList.toggle("bad", bad); e.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { e.hidden = true; }, bad ? 6000 : 3200);
}

// ---------- dialogs ----------
// fields: [{name, label, value, hint, type: "text"|"radio"|"check", options:[[value,label]], mono, readonly}]
function dialog({ title, text, warn, fields = [], ok = t("ok"), danger = false, validate, extra, cancel = true, cancelText = t("cancel"), onInput }) {
  const d = $("dlg"), f = $("dlgForm");
  f.replaceChildren();
  f.append(el("h2", { text: title }));
  if (text) f.append(el("p", { text }));
  if (warn) f.append(el("p", { class: "warn", text: warn }));
  const inputs = {}, rows = {};
  for (const fd of fields) {
    let row;
    if (fd.type === "radio") {
      const box = el("div", { class: "radios", role: "radiogroup", "aria-label": fd.label });
      for (const [v, l] of fd.options) box.append(el("label", {}, Object.assign(el("input", { type: "radio", name: fd.name, value: v }), { checked: v === fd.value }), l));
      row = el("div", { class: "field" }, el("span", { class: "flabel", text: fd.label }), box);
      inputs[fd.name] = () => box.querySelector("input:checked")?.value;
    } else if (fd.type === "check") {
      const cb = Object.assign(el("input", { type: "checkbox", name: fd.name }), { checked: !!fd.value });
      row = el("label", { class: "check" }, cb, el("span", { text: fd.label }));
      inputs[fd.name] = () => cb.checked;
    } else {
      const inp = el("input", { type: "text", name: fd.name, class: fd.mono ? "mono" : "", autocomplete: "off", spellcheck: "false", autocapitalize: "off", readonly: fd.readonly, placeholder: fd.placeholder });
      inp.value = fd.value || "";
      row = el("label", {}, fd.label, inp, fd.hint ? el("span", { class: "hint", text: fd.hint }) : null);
      inputs[fd.name] = () => inp.value;
    }
    rows[fd.name] = row;
    f.append(row);
  }
  if (extra) f.append(extra);
  const err = el("div", { class: "error", "aria-live": "polite" });
  if (validate) f.append(err);
  const okBtn = el("button", { class: "btn " + (danger ? "danger" : "primary"), value: "ok", type: "submit", text: ok });
  f.append(el("div", { class: "buttons" }, cancel ? el("button", { class: "btn plain", value: "cancel", type: "button", text: cancelText, onclick: () => d.close("cancel") }) : null, okBtn));
  const values = () => Object.fromEntries(Object.entries(inputs).map(([k, g]) => [k, g()]));
  if (onInput) { const upd = () => onInput(values(), rows); f.oninput = upd; f.onchange = upd; upd(); }
  else { f.oninput = null; f.onchange = null; }
  return new Promise((resolve) => {
    f.onsubmit = (e) => {
      const v = values();
      const problem = validate ? validate(v) : null;
      if (problem) { e.preventDefault(); err.textContent = problem; return; }
      d._values = v;
    };
    d.onclose = () => { resolve(d.returnValue === "ok" ? (d._values || {}) : null); d._values = null; };
    d.returnValue = "";
    d.showModal();
    const first = f.querySelector("input[type=text]:not([readonly]):not([data-skip])");
    const pick = fields.find(x => x.focus);
    const target = pick ? f.querySelector(`input[name="${pick.name}"]`) : first;
    if (target) {
      target.focus();
      const v = target.value, dot = v.lastIndexOf("."), slash = v.lastIndexOf("/");
      if (pick?.selectAll) target.select();
      else if (target.type === "text") target.setSelectionRange(pick ? v.length : slash + 1, pick ? v.length : dot > slash ? dot : v.length);
    } else okBtn.focus();
  });
}
const confirmBox = (title, text, ok, danger = true) => dialog({ title, text, ok, danger }).then(v => v !== null);

// ---------- popup menus (menu bar, context menus) ----------
// items: {label, act, key, disabled, checked, radio, danger, icon, sub} | "-" | {head}
const pop = $("menuPop");
let popState = null;   // {owner, items}
function openPopup(items, { rect, x, y, owner = null }) {
  pop.replaceChildren();
  for (const it of items) {
    if (it === "-") { pop.append(el("div", { class: "sep", role: "separator" })); continue; }
    if (it.head) { pop.append(el("div", { class: "head", text: it.head })); continue; }
    const mark = it.checked === undefined ? null : it.checked ? (it.radio ? "●" : "✓") : "";
    const b = el("button", { class: "item" + (it.danger ? " danger" : "") + (it.checked ? " on" : ""), role: it.checked === undefined ? "menuitem" : it.radio ? "menuitemradio" : "menuitemcheckbox", "aria-checked": it.checked === undefined ? null : String(!!it.checked), disabled: it.disabled },
      el("span", { class: "mk" }, it.icon ? svg(it.icon) : mark !== null ? el("span", { text: mark }) : null),
      el("span", { class: "lbl" }, it.label, it.sub ? el("span", { class: "sub", text: it.sub }) : null),
      it.badge ? el("span", { class: "badge", text: it.badge }) : null,
      it.key ? el("span", { class: "key", text: it.key }) : null);
    b.addEventListener("click", () => { closePopup(); it.act?.(); });
    pop.append(b);
  }
  pop.hidden = false;
  pop.style.left = "0px"; pop.style.top = "0px";
  const w = pop.offsetWidth, h = pop.offsetHeight, vw = innerWidth, vh = innerHeight;
  let left = rect ? rect.left : x, top = rect ? rect.bottom + 2 : y;
  if (left + w > vw - 6) left = Math.max(6, (rect ? rect.right : vw) - w);
  if (top + h > vh - 6) top = Math.max(6, (rect ? rect.top - h - 2 : vh - h - 6));
  pop.style.left = left + "px"; pop.style.top = top + "px";
  if (popState?.owner && popState.owner !== owner) popState.owner.setAttribute("aria-expanded", "false");
  popState = { owner, items };
  owner?.setAttribute("aria-expanded", "true");
  owner?.classList.add("open");
  pop.querySelector(".item:not(:disabled)")?.focus({ preventScroll: true });
}
function closePopup() {
  if (!popState) return;
  pop.hidden = true;
  popState.owner?.setAttribute("aria-expanded", "false");
  popState.owner?.classList.remove("open");
  popState = null;
}
document.addEventListener("pointerdown", (e) => {
  if (popState && !pop.contains(e.target) && !(popState.owner && popState.owner.contains(e.target))) closePopup();
});
addEventListener("blur", closePopup);
addEventListener("resize", closePopup);
pop.addEventListener("keydown", (e) => {
  const items = [...pop.querySelectorAll(".item:not(:disabled)")], i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  else if (e.key === "Home") { e.preventDefault(); items[0]?.focus(); }
  else if (e.key === "End") { e.preventDefault(); items[items.length - 1]?.focus(); }
  else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); const o = popState?.owner; closePopup(); o?.focus(); }
  else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && popState?.owner?.dataset.menu) {
    e.preventDefault();
    const btns = [...document.querySelectorAll("#menubar [data-menu]")];
    const k = btns.indexOf(popState.owner);
    const next = btns[(k + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
    openMenu(next);
  }
});

// ---------- menu bar ----------
function menus() {
  const java = ws === "java";
  const hasEd = !!editors.get(project?.active)?.view;
  const projects = F.listProjects(ws);
  const file = [
    { label: t("new_project"), act: newProjectDialog },
    "-",
    ...(isSql() ? [{ label: t("new_sql_file"), act: () => newSqlFileDialog() }, { label: t("sql_db_new"), act: () => newDbDialog() }]
      : isPython() ? [{ label: t("new_py_file"), act: () => newPyFileDialog() }, { label: t("new_nb"), act: () => newNotebookDialog() }]
      : [java ? { label: t("new_class"), act: () => newClassDialog() } : { label: t("new_c_file"), act: () => newCFileDialog("c") },
        java ? { label: t("new_package"), act: () => newPackageDialog() } : { label: t("new_h_file"), act: () => newCFileDialog("h") }]),
    { label: t("new_file_m"), act: () => newFileDialog(selectedDirOr()) },
    { label: t("new_folder_m"), act: newFolderDialog },
    "-",
    { head: t("recent") },
    ...projects.slice(0, 8).map(m => ({ label: m.name, checked: m.id === project?.id, radio: true, act: () => { if (m.id !== project.id) { const p = F.loadProject(m.id); if (p) openProject(p); } } })),
    "-",
    { label: t("save"), key: MOD + "S", act: saveNow },
    { label: t("rename_project"), act: renameProjectDialog },
    { label: t("duplicate_project"), act: duplicateProject },
    "-",
    { label: t("export_zip"), icon: ICON.dl, act: exportZip },
    { label: t("import_zip"), icon: ICON.ul, act: () => $("fileInput").click() },
    { label: t("share_m"), icon: ICON.link, act: share },
    "-",
    { label: t("delete_project"), danger: true, act: deleteProjectDialog },
  ];
  const edit = [
    { label: t("undo"), key: MOD + "Z", disabled: !hasEd, act: () => cmKey("z") },
    { label: t("redo"), key: isMac ? "⇧⌘Z" : "Ctrl+Y", disabled: !hasEd, act: () => (isMac ? cmKey("z", { shift: true }) : cmKey("y")) },
    "-",
    { label: t("find"), key: MOD + "F", disabled: !hasEd, act: () => cmKey("f") },
    { label: t("goto_line"), key: isMac ? "⌥⌘G" : "Ctrl+Alt+G", disabled: !hasEd, act: () => cmKey("g", { alt: true }) },
    { label: t("toggle_comment"), key: MOD + "/", disabled: !hasEd, act: () => cmKey("/") },
    { label: t("select_all"), key: MOD + "A", disabled: !hasEd, act: () => cmKey("a") },
    "-",
    { label: t("format"), key: isMac ? "⇧⌥F" : "Shift+Alt+F", disabled: !hasEd || !canFormat(editors.get(project.active)?.lang), act: formatActive },
    "-",
    { label: t("go_def"), key: "F3", disabled: !hasEd, act: () => { const ed = editors.get(project.active); goToDefinition(project.active, ed.view.state.selection.main.head); } },
  ];
  const viewMenu = [
    { label: java ? t("v_explorer") : t("v_files"), checked: !$("ide").classList.contains("no-side"), act: () => toggleSide() },
    { label: t("v_outline"), checked: view.outline, act: () => setOutline(!view.outline) },
    "-",
    ...(isSql() || isPython() ? [] : [{ head: t("diagrams") }, ...diagramItems()]),
    { label: t("v_panel"), checked: view.panel, act: () => setPanel(!view.panel) },
    "-",
    { label: t("v_console"), act: () => showPanelTab("console") },
    { label: t("v_problems"), act: () => showPanelTab("problems") },
    { label: t("v_terminal"), key: "Ctrl+`", act: () => showPanelTab("terminal") },
    { label: t("term_sr"), checked: F.pref.get("term-screen-reader") === "1", act: () => {
      const on = F.pref.get("term-screen-reader") !== "1";
      F.pref.set("term-screen-reader", on ? "1" : "0");
      term?.setScreenReader(on);
    } },
    ...(java ? ["-", { label: t("v_mode_pkg"), radio: true, checked: view.mode === "pkg", act: () => setMode("pkg") }, { label: t("v_mode_dir"), radio: true, checked: view.mode === "dir", act: () => setMode("dir") }] : []),
    "-",
    { head: t("theme") },
    ...[["system", t("theme_system")], ["light", t("theme_light")], ["dark", t("theme_dark")]].map(([v, l]) => ({ label: l, radio: true, checked: appearance.theme === v, act: () => setAppearance("theme", v) })),
    "-",
    { label: t("font_settings"), key: `${appearance.size} px`, act: fontDialog },
  ];
  const ms = project ? mainsOf(project.files).filter(m => !isHidden(m.path)).sort((a, b) => cmp(a.cls, b.cls)) : [];
  const auto = project ? pickMainOf(project.files, project.active) : null;
  const run = [
    { label: t("run"), key: isMac ? "⌘↵" : "Ctrl+Enter", icon: ICON.run, act: () => runProject() },
    { label: t("stop"), disabled: !running, act: stopRun },
    "-",
    ...(isSql() ? [
      { head: t("sql_db") },
      { label: t("sql_db_temp"), radio: true, checked: !project?.sqlDb, act: () => setSqlDb("") },
      ...(project ? S.dbPaths(project) : []).map(p => ({ label: p, radio: true, checked: project?.sqlDb === p, act: () => setSqlDb(p) })),
      { label: t("sql_db_new"), act: () => newDbDialog() },
    ] : [
      { head: t("main_label") },
      { label: auto ? t("run_auto", { name: auto.cls }) : t("run_auto_none"), radio: true, checked: !project?.runTarget, act: () => setRunTarget("") },
      ...ms.map(m => ({ label: m.cls, radio: true, checked: project?.runTarget === m.cls, act: () => setRunTarget(m.cls) })),
    ]),
    "-",
    ...(java && RELEASES.length ? [{ head: t("java_ver") }, ...RELEASES.map(r => ({ label: `Java ${r}`, radio: true, checked: releaseOf(project) === r, act: () => { const s = $("javaVer"); s.value = String(r); s.dispatchEvent(new Event("change")); } })), "-"] : []),
    { label: t("clear_console"), act: clearConsole },
    ...(java ? [{ label: t("locale_m"), act: () => { showPanelTab("console"); $("localeSel").focus(); } }] : []),
  ];
  const examples = EXAMPLES[ws][ui].map(ex => ({ label: ex.title, sub: ex.desc, act: () => openExample(ex) }));
  const help = [
    { label: t("tour"), act: tour },
    { label: t("shortcuts"), act: shortcutsDialog },
    { label: t("about"), act: aboutDialog },
    "-",
    { label: t("licenses"), icon: ICON.link, act: () => licensesDialog() },
    { label: t("source_code"), icon: ICON.link, act: () => window.open(SOURCE_URL, "_blank", "noopener") },
    "-",
    { head: t("ui_lang") },
    { label: "Türkçe", radio: true, checked: ui === "tr", act: () => setUiLang("tr") },
    { label: "English", radio: true, checked: ui === "en", act: () => setUiLang("en") },
  ];
  return [["file", t("m_file"), file], ["edit", t("m_edit"), edit], ["view", t("m_view"), viewMenu], ["run", t("m_run"), run], ["examples", t("examples"), examples], ["help", t("m_help"), help]];
}
function renderMenubar() {
  const bar = $("menubar");
  bar.replaceChildren();
  if (narrow.matches) {
    bar.append(el("button", { class: "mb", "data-menu": "all", "aria-haspopup": "menu", "aria-expanded": "false", role: "menuitem", text: t("m_menu"), onclick: (e) => toggleMenuBtn(e.currentTarget) }));
    return;
  }
  for (const [id, label] of menus()) {
    const b = el("button", { class: "mb", "data-menu": id, "aria-haspopup": "menu", "aria-expanded": "false", role: "menuitem", text: label });
    b.addEventListener("click", () => toggleMenuBtn(b));
    b.addEventListener("pointerenter", () => { if (popState?.owner && popState.owner !== b && popState.owner.dataset.menu) openMenu(b); });
    b.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); openMenu(b); } });
    bar.append(b);
  }
  // the tour: a button of its own in the menu bar
  bar.append(el("button", { class: "mb mb-guide", role: "menuitem", text: t("tour"), onclick: tour }));
}
function toggleMenuBtn(b) { if (popState?.owner === b) closePopup(); else openMenu(b); }
function openMenu(b) {
  const all = menus();
  let items;
  if (b.dataset.menu === "all") {
    items = [];
    for (const [id, label, list] of all) {
      if (items.length) items.push("-");
      items.push({ head: label }, ...list.filter(x => x !== "-" && (!x.head || id === "help")));
    }
  } else items = all.find(m => m[0] === b.dataset.menu)[2];
  openPopup(items, { rect: b.getBoundingClientRect(), owner: b });
}

// synthetic key presses for the editor's own commands (undo, search, comment...)
function cmKey(key, { shift = false, alt = false } = {}) {
  const ed = editors.get(project?.active);
  if (!ed?.view) return;
  ed.view.focus();
  ed.view.contentDOM.dispatchEvent(new KeyboardEvent("keydown", {
    key: shift ? key.toUpperCase() : key, code: /^[a-z]$/.test(key) ? "Key" + key.toUpperCase() : key === "/" ? "Slash" : "",
    shiftKey: shift, altKey: alt, ctrlKey: !isMac, metaKey: isMac, bubbles: true, cancelable: true,
  }));
}

// ---------- projects ----------
// The project as saved, without its time stamp: a save that would change nothing else is left out
// (two tabs of one project would otherwise wake each other up forever through "storage" events).
let savedSnap = "";
const snapOf = (p) => JSON.stringify({ ...p, updated: 0 });
function persist() {
  if (!project) return false;
  F.pref.set("last-" + ws, project.id);
  const snap = snapOf(project);
  if (snap === savedSnap) return true;
  try { F.saveProject(project); savedSnap = snap; return true; }
  catch { toast(t("save_failed"), true); return false; }
}
// what another tab can change that this tab must show: not its open tabs or folds
const contentOf = (p) => JSON.stringify([p.name, p.files, p.dirs, p.javaRelease || null, p.lang]);
let saveTimer = null;
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveTimer = null; persist(); }, 400); }
function flushSave() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; persist(); } }
function saveNow() { clearTimeout(saveTimer); saveTimer = null; if (persist()) toast(t("saved")); }
addEventListener("pagehide", flushSave);
document.addEventListener("visibilitychange", () => { if (document.hidden) flushSave(); });

function uniqueName(base) {
  const names = new Set(F.listProjects(ws).map(p => p.name));
  if (!names.has(base)) return base;
  for (let i = 2; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
}
function openProject(p, { save = true } = {}) {
  flushSave();
  stopRun();
  const other = project?.id !== p.id;
  for (const ed of editors.values()) ed.destroy();
  editors.clear(); diags.clear();
  project = p;
  // a fresh terminal, in the new project's folder of the home (after project is set: homeHost.cwd)
  if (term && other) term.reset();
  project.runTarget ||= "";
  project.hidden = (project.hidden || []).filter(x => project.files[x] !== undefined);
  if (!project.hidden.length) delete project.hidden;
  project.open = project.open.filter(x => (project.files[x] !== undefined && !isHidden(x)) || isViewTab(x));
  if (project.active && ((project.files[project.active] === undefined && !isViewTab(project.active)) || isHidden(project.active))) project.active = project.open[0] || null;
  selectedDir = project.active ? dirName(project.active) : "";
  savedSnap = save ? "" : snapOf(project);
  if (save) persist(); else F.pref.set("last-" + ws, project.id);
  warmCompiler(ws);
  schedulePrebuild();
  renderAll();
  applyTexts();
  fillJavaVersions();
  if (project.active) showEditor(project.active);
  scheduleCheck(project.active, 300);
  scheduleSweep(1500);
  projectOpened();
}
function createProject(name, files, active, hidden = [], access = {}) {
  const p = F.makeProject(uniqueName(name), files, active, ws);
  // hidden files (a shared link's): never the open tab. All of them may be hidden (a terminal's
  // exercise: the student writes the code, the compilers take the hidden files in)
  const h = hidden.filter(x => files[x] !== undefined);
  if (h.length) {
    p.hidden = h;
    // hidden files only some terminal commands may read (wc, grep, ./prog)
    const acc = Object.fromEntries(Object.entries(access || {}).filter(([x, l]) => h.includes(x) && l?.length));
    if (Object.keys(acc).length) p.access = acc;
    const first = Object.keys(files).filter(x => !h.includes(x)).sort()[0] || null;
    if (h.includes(p.active)) { p.active = first; p.open = first ? [first] : []; }
  }
  openProject(p);
  return p;
}
// switches the workspace (Java or C); with open = false the caller opens a project itself
function switchWorkspace(lang, { open = true } = {}) {
  if (lang === ws) return;
  flushSave();
  stopRun();
  ws = lang;
  F.pref.set("ws", ws);
  const u = new URL(location.href);
  u.searchParams.set("lang", ws);
  history.replaceState(null, "", u.pathname + u.search + u.hash);
  clearConsole();
  setStatus(compiler[ws] === "ready" ? "ready" : "loading");
  if (open) openLastProject();
  applyTexts();
  refreshCompiler();
}
function openLastProject() {
  const last = F.pref.get("last-" + ws);
  let p = last && F.loadProject(last);
  if (p && p.lang !== ws) p = null;
  if (!p) { const first = F.listProjects(ws)[0]; p = first && F.loadProject(first.id); }
  if (p) openProject(p, { save: false });
  else { const ex = EXAMPLES[ws][ui][0]; createProject(ex.title, ex.files, ex.active); }
}

async function newProjectDialog() {
  const v = await dialog({
    title: `${t("new_project_title")} (${LANG_NAME[ws]})`, ok: t("create"),
    fields: [{ name: "name", label: t("project_name"), value: uniqueName(t("default_project")) },
      ...(ws === "java" && RELEASES.length ? [{ name: "release", type: "radio", label: t("java_ver"), value: String(F.pref.get("java-release", DEFAULT_RELEASE)), options: RELEASES.map(r => [String(r), `Java ${r}`]) }] : [])],
    validate: (v) => (v.name.trim() ? null : t("err_name_empty")),
  });
  if (!v) return;
  const s = starter(ws, ui);
  const p = createProject(v.name.trim().slice(0, 80), s.files, s.active);
  if (v.release) { p.javaRelease = +v.release; F.pref.set("java-release", v.release); persist(); applyTexts(); fillJavaVersions(); }
}
async function renameProjectDialog() {
  const v = await dialog({ title: t("rename_project").replace(/\.+$/, ""), ok: t("save"), fields: [{ name: "name", label: t("project_name"), value: project.name }], validate: (v) => (v.name.trim() ? null : t("err_name_empty")) });
  if (!v) return;
  project.name = v.name.trim().slice(0, 80); persist(); renderTree(); applyTexts();
}
function duplicateProject() {
  flushSave();
  const p = F.makeProject(uniqueName(t("copy_suffix", { name: project.name })), project.files, project.active, ws);
  p.dirs = [...project.dirs]; p.open = [...project.open]; p.javaRelease = project.javaRelease;
  if (project.hidden?.length) p.hidden = [...project.hidden];
  if (project.access) p.access = { ...project.access };
  openProject(p);
}
async function deleteProjectDialog() {
  if (!(await confirmBox(t("delete_title"), t("delete_project_q", { name: project.name }), t("delete")))) return;
  clearTimeout(saveTimer); saveTimer = null;
  F.deleteProject(project.id);
  project = null;
  openLastProject();
}
function openExample(ex) {
  for (const meta of F.listProjects(ws)) {
    if (meta.name !== ex.title) continue;
    const p = F.loadProject(meta.id);
    if (p && JSON.stringify(p.files) === JSON.stringify(ex.files)) { openProject(p); toast(t("example_opened", { name: ex.title })); return; }
  }
  createProject(ex.title, ex.files, ex.active);
  toast(t("example_opened", { name: ex.title }));
}

// ---------- explorer ----------
const ficon = (path) => {
  const m = /\.(java|c|h|py|ipynb|sql)$/i.exec(path);
  const kind = m ? m[1].toLowerCase() : S.isDbFile(path) ? "db" : "txt";
  return el("span", { class: "ficon " + kind, "aria-hidden": "true", text: { java: "J", c: "C", h: "H", py: "P", ipynb: "N", sql: "S", db: "D" }[kind] || "·" });
};
// Hidden files (project.hidden: a shared link's or an embed's): compiled, run and checked with the
// others, but not shown: no row in the tree, no tab, not in the diagrams or the run list, not in the
// terminal's folder (only its compilers use them).
const isHidden = (path) => !!project?.hidden?.includes(path);
const shownPaths = () => Object.keys(project.files).filter(p => !isHidden(p));
const shownFiles = () => (project.hidden?.length ? Object.fromEntries(Object.entries(project.files).filter(([p]) => !isHidden(p))) : project.files);
function allDirs() {
  const set = new Set(project.dirs);
  for (const p of [...shownPaths(), ...(project.bins ? S.dbPaths(project) : [])]) { const parts = p.split("/"); for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join("/")); }
  return set;
}
const pkgOfDir = (dir) => (dir && dir.split("/").every(s => IDENT.test(s)) ? dir.replace(/\//g, ".") : null);
const hasErr = (path) => (diags.get(path) || []).some(x => x.severity === "error");
const isCollapsed = (key) => project.collapsed.includes(key);
function toggleCollapsed(key, force) {
  const s = new Set(project.collapsed);
  const closed = force !== undefined ? !force : !s.has(key);
  if (closed) s.add(key); else s.delete(key);
  project.collapsed = [...s]; scheduleSave(); renderTree();
}

function treeRow({ kind, key, path, label, depth, open, title }) {
  const isFile = kind === "file";
  const row = el("div", {
    class: `row ${kind}` + (isFile && path === project.active ? " active" : "") + (isFile && hasErr(path) ? " err" : "") + (!isFile && open ? " open" : "") + (!isFile && kind !== "root" && path === selectedDir ? " sel" : ""),
    role: "treeitem", tabindex: "-1", style: `--depth:${depth}`, title: title || path || label, "aria-expanded": isFile ? null : String(!!open),
  },
    el("span", { class: "tw" }, isFile ? null : svg(ICON.tw)),
    isFile ? ficon(path) : el("span", { class: "nico " + kind }, svg(kind === "pkg" ? ICON.pkg : kind === "root" ? ICON.project : ICON.folder)),
    el("span", { class: "name", text: label }),
    isFile && hasErr(path) ? el("span", { class: "emark" }, svg(ICON.err)) : null,
    el("button", { class: "more", tabindex: "-1", title: t("more"), "aria-label": t("more"), onclick: (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); openPopup(contextItems(kind, path), { rect: r }); } }, svg(ICON.dots)));
  row.dataset.kind = kind;
  if (path !== undefined) row.dataset.path = path;
  const act = () => {
    if (isFile) { selectedDir = dirName(path); openFile(path); if (narrow.matches) showSide(false); }
    else { if (kind !== "root") selectedDir = path; toggleCollapsed(key); }
  };
  row.addEventListener("click", act);
  row.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!isFile && kind !== "root") selectedDir = path;
    openPopup(contextItems(kind, path), { x: e.clientX, y: e.clientY });
  });
  row.addEventListener("keydown", (e) => {
    const rows = [...$("tree").querySelectorAll(".row")], i = rows.indexOf(row);
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); rows[i + 1]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); rows[i - 1]?.focus(); }
    else if (e.key === "ArrowRight" && !isFile && !open) { e.preventDefault(); toggleCollapsed(key, true); }
    else if (e.key === "ArrowLeft" && !isFile && open) { e.preventDefault(); toggleCollapsed(key, false); }
    else if (e.key === "F2" && kind !== "root") { e.preventDefault(); kind === "pkg" ? renamePackageDialog(path) : renameDialog(path, !isFile); }
    else if (e.key === "Delete" && kind !== "root") { e.preventDefault(); deleteDialog(path, !isFile); }
    else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) { e.preventDefault(); const r = row.getBoundingClientRect(); openPopup(contextItems(kind, path), { x: r.left + 24, y: r.bottom }); }
  });
  return row;
}
function renderTree() {
  const tree = $("tree");
  const focusedPath = document.activeElement?.closest?.(".row")?.dataset.path;
  tree.replaceChildren();
  const rootOpen = !isCollapsed("@root");
  tree.append(treeRow({ kind: "root", key: "@root", label: project.name, depth: 0, open: rootOpen, title: project.name }));
  if (rootOpen) {
    if (explorerMode() === "pkg") renderPackages(tree); else renderFolders(tree, "", 1);
  }
  scheduleFiles();
  const rows = tree.querySelectorAll(".row");
  const again = [...rows].find(r => r.dataset.path === focusedPath) || [...rows].find(r => r.classList.contains("active")) || rows[0];
  if (again) again.tabIndex = 0;
  if (focusedPath !== undefined && again && tree.contains(document.activeElement) === false && document.activeElement === document.body) again.focus();
}
// ---------- the Files pane: every project of every language ----------
// Apart from the explorer above (the IDE's, for the open project, with its language's ways), the Files pane
// lists every project as a folder with its language's badge. A click shows a project's files; a file
// opens in its own language's IDE (the workspace follows the project); a double click opens a project.
const langBadge = (lang) => ficon("x." + ({ java: "java", c: "c", py: "py", sql: "sql" }[lang] || "txt"));
// which projects (and their folders) are open in the pane: ids and "id:folder", kept as a preference
const filesOpen = new Set((() => { try { return JSON.parse(F.pref.get("files-open", "[]")) || []; } catch { return []; } })());
function toggleFilesOpen(key) {
  if (filesOpen.has(key)) filesOpen.delete(key); else filesOpen.add(key);
  F.pref.set("files-open", JSON.stringify([...filesOpen]));
  renderFiles();
}
// the preview of a project's web pages (/onizle/, app/onizle.js): a page, a data file or a folder of it,
// in a new tab (opened at the click: a plain link, never a pop-up)
function previewUrl(id, path = "") {
  if (id === project.id) flushSave();          // the preview reads what is saved
  const folder = homeLayout().byId.get(id);
  return "/onizle/#" + folder + "/" + path;
}
// "Adresini al": the address a file has in compu.tr (/onizle/<folder>/<path>, app/serve.js): for a page's
// fetch, the terminal's curl and Java programs, in this browser only (no server: the files stay here)
async function addressDialog(id, path = "") {
  if (id === project.id) flushSave();
  const folder = homeLayout().byId.get(id), name = id === project.id ? project.name : F.loadProject(id)?.name || folder;
  const rel = "/onizle/" + folder + "/" + path, url = location.origin + rel;
  const api = /\.json$/i.test(path) ? url.replace(/\.json$/i, "") : url;
  const v = await dialog({
    title: t("addr_title", { name: path ? `${name}/${path}` : name }), ok: t("copy"),
    text: t("addr_text"),
    fields: [{ name: "url", label: t("addr_label"), value: url, readonly: true, mono: true, focus: true }],
    extra: el("div", { class: "addr-uses" },
      el("p", { text: t("addr_uses") }),
      el("pre", { class: "mono", text: [`curl ${rel}`, `HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create("${api}")).build(), BodyHandlers.ofString())`, `fetch("${rel}")`].join("\n") })),
  });
  if (!v) return;
  try { await navigator.clipboard.writeText(url); toast(t("addr_copied")); } catch { toast(t("addr_copy_failed"), true); }
}
const previewable = (f) => /\.(html?|json|txt|csv|md|xml|svg|ya?ml|css|js)$/i.test(f);
// opens a project (its language's workspace first), and a file of it
function openOther(id, path) {
  if (id !== project.id) {
    const p = F.loadProject(id);
    if (!p) return;
    if (p.lang !== ws) switchWorkspace(p.lang, { open: false });
    openProject(p);
  }
  if (path && project.files[path] !== undefined) openFile(path);
  if (narrow.matches && path) showSide(false);
}
function filesRow({ cls, depth, label, icon, title, open, onAct, onOpen, items }) {
  const folder = open !== undefined;
  const row = el("div", { class: `row ${cls}` + (folder && open ? " open" : ""), role: "treeitem", tabindex: "-1", style: `--depth:${depth}`, title: title || label, "aria-expanded": folder ? String(open) : null },
    el("span", { class: "tw" }, folder ? svg(ICON.tw) : null), icon, el("span", { class: "name", text: label }),
    items ? el("button", { class: "more", tabindex: "-1", title: t("more"), "aria-label": t("more"), onclick: (e) => { e.stopPropagation(); openPopup(items(), { rect: e.currentTarget.getBoundingClientRect() }); } }, svg(ICON.dots)) : null);
  row.addEventListener("click", onAct);
  if (onOpen) row.addEventListener("dblclick", onOpen);
  if (items) row.addEventListener("contextmenu", (e) => { e.preventDefault(); openPopup(items(), { x: e.clientX, y: e.clientY }); });
  row.addEventListener("keydown", (e) => {
    const rows = [...$("ftree").querySelectorAll(".row")], i = rows.indexOf(row);
    if (e.key === "Enter") { e.preventDefault(); (onOpen || onAct)(); }
    else if (e.key === " ") { e.preventDefault(); onAct(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); rows[i + 1]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); rows[i - 1]?.focus(); }
    else if (e.key === "ArrowRight" && folder && !open) { e.preventDefault(); onAct(); }
    else if (e.key === "ArrowLeft" && folder && open) { e.preventDefault(); onAct(); }
  });
  return row;
}
// a new folder in a project of the pane: the open one through the IDE's own dialog, another one saved as it is
async function filesNewFolder(id, dir = "") {
  if (id === project.id) { await newFolderDialog(dir); return; }
  const p = F.loadProject(id);
  if (!p) return;
  const taken = (x) => (p.dirs || []).includes(x) || Object.keys(p.files).some(f => f === x || f.startsWith(x + "/"));
  const v = await dialog({
    title: `${t("new_folder_title")} (${p.name})`, ok: t("create"),
    fields: [{ name: "path", label: t("new_folder_label"), value: dir ? dir + "/" : "", mono: true, focus: true }],
    validate: (v) => { const x = v.path.trim(); if (!x) return t("err_name_empty"); if (/\s/.test(x) || !F.cleanPath(x)) return t("err_name_bad"); return taken(F.cleanPath(x)) ? t("err_exists") : null; },
  });
  if (!v) return;
  const path = F.cleanPath(v.path.trim());
  p.dirs = [...(p.dirs || []), path];
  homeSave(p);
  // open the way to it in the pane
  filesOpen.add(id);
  for (let d = path; d; d = dirName(d)) filesOpen.add(id + ":" + d);
  F.pref.set("files-open", JSON.stringify([...filesOpen]));
  renderFiles();                         // (the terminal's home shows it at its next command)
}
// a new file of any kind in a project of the pane: its name and its type (the project's language's sources,
// or txt, json, csv, ... or another extension typed with the name); a project keeps to its language, as in
// the IDE (no .c in a Java project)
const FILE_TYPES = ["txt", "json", "csv", "md", "html", "css", "js", "xml", "yaml"];
const LANG_TYPES = { java: ["java"], c: ["c", "h"], py: ["py", "ipynb"], sql: ["sql"] };
const FOREIGN = { java: /\.([ch]|py)$/i, c: /\.(java|py)$/i, py: /\.(java|[ch])$/i, sql: /\.(java|[ch]|py)$/i };
function starterText(path) {
  const ext = (/\.([^./]+)$/.exec(path)?.[1] || "").toLowerCase(), name = baseName(path).replace(/\.[^.]+$/, "");
  if (ext === "json") return "{\n  \n}\n";
  if (ext === "md") return `# ${name}\n\n`;
  if (ext === "html") return `<!DOCTYPE html>\n<html lang="${ui}">\n<head>\n  <meta charset="utf-8">\n  <title>${name}</title>\n</head>\n<body>\n\n</body>\n</html>\n`;
  if (ext === "sql") return `-- ${name}\n`;
  if (ext === "ipynb") return emptyNotebook();
  return templateFor(path);
}
async function filesNewFile(id, dir = "") {
  const cur = id === project.id, p = cur ? project : F.loadProject(id);
  if (!p) return;
  const lang = p.lang, types = [...(LANG_TYPES[lang] || []), ...FILE_TYPES];
  const pathOf = (v) => {
    const name = v.name.trim().replace(/^\/+/, "");
    if (v.type === "other" || name.toLowerCase().endsWith("." + v.type)) return name;
    return name ? name + "." + v.type : "";
  };
  const v = await dialog({
    title: `${t("new_file_title")} (${p.name})`, ok: t("create"),
    fields: [
      { name: "name", label: t("files_file_name"), value: dir ? dir + "/" : "", mono: true, focus: true },
      { name: "type", type: "radio", label: t("files_file_type"), value: types[0], options: [...types.map(x => [x, "." + x]), ["other", t("files_type_other")]] },
    ],
    validate: (v) => {
      const path = pathOf(v);
      if (!path || path.endsWith("/")) return t("err_name_empty");
      if (/\s/.test(path) || !F.cleanPath(path)) return t("err_name_bad");
      if (v.type === "other" && !/\.[^./]+$/.test(path)) return t("files_type_need");
      if (FOREIGN[lang]?.test(path)) return t("err_lang_" + lang);
      const x = F.cleanPath(path);
      if (p.files[x] !== undefined || (p.dirs || []).includes(x) || Object.keys(p.files).some(f => f.startsWith(x + "/"))) return t("err_exists");
      return null;
    },
  });
  if (!v) return;
  const path = F.cleanPath(pathOf(v)), text = starterText(path);
  filesOpen.add(id);
  for (let d = dirName(path); d; d = dirName(d)) filesOpen.add(id + ":" + d);
  F.pref.set("files-open", JSON.stringify([...filesOpen]));
  if (cur) { addFile(path, text); renderTree(); openFile(path); scheduleMain(); return; }
  p.files[path] = text;
  p.dirs = (p.dirs || []).filter(d => !path.startsWith(d + "/"));
  homeSave(p);
  renderFiles();
}
let filesRaf = 0;
function scheduleFiles() { if (!filesRaf) filesRaf = requestAnimationFrame(() => { filesRaf = 0; renderFiles(); }); }
function renderFiles() {
  const tree = $("ftree");
  if (!tree || !project) return;
  const focused = document.activeElement?.closest?.("#ftree .row")?.dataset.key;
  tree.replaceChildren();
  const metas = F.listProjects().slice();
  if (!metas.some(m => m.id === project.id)) metas.push({ id: project.id, name: project.name, lang: project.lang });
  metas.sort((a, b) => cmp(a.name || "", b.name || ""));
  for (const m of metas) {
    const cur = m.id === project.id, open = filesOpen.has(m.id), lang = cur ? project.lang : m.lang, name = cur ? project.name : m.name;
    const items = () => [{ label: t("files_open_in", { lang: LANG_NAME[lang] || lang }), icon: ICON.project, act: () => openOther(m.id) },
      { label: t("files_preview"), title: t("files_preview_t"), act: () => window.open(previewUrl(m.id), "_blank") },
      { label: t("addr_get"), icon: ICON.link, act: () => addressDialog(m.id) }, "-",
      { label: t("new_file_m"), act: () => filesNewFile(m.id) }, { label: t("new_folder_m"), act: () => filesNewFolder(m.id) }];
    const row = filesRow({ cls: "proj" + (cur ? " current" : ""), depth: 0, label: name, icon: langBadge(lang), title: t("files_proj_t", { name, lang: LANG_NAME[lang] || lang }),
      open, onAct: () => toggleFilesOpen(m.id), onOpen: () => openOther(m.id), items });
    row.dataset.key = m.id;
    tree.append(row);
    if (!open) continue;
    const p = cur ? project : F.loadProject(m.id);
    if (!p) continue;
    const hidden = p.hidden || [], files = Object.keys(p.files).filter(f => !hidden.includes(f)), dbs = S.dbPaths(p);
    const dirs = new Set(p.dirs || []);
    for (const f of [...files, ...dbs]) for (let d = dirName(f); d; d = dirName(d)) dirs.add(d);
    const walk = (prefix, depth) => {
      for (const d of [...dirs].filter(d => dirName(d) === prefix).sort(cmp)) {
        const key = m.id + ":" + d, o = filesOpen.has(key);
        const r = filesRow({ cls: "dir", depth, label: baseName(d), icon: el("span", { class: "nico dir" }, svg(ICON.folder)), title: `${name}/${d}`, open: o, onAct: () => toggleFilesOpen(key),
          items: () => [{ label: t("new_file_m"), act: () => filesNewFile(m.id, d) }, { label: t("new_folder_m"), act: () => filesNewFolder(m.id, d) }] });
        r.dataset.key = key;
        tree.append(r);
        if (o) walk(d, depth + 1);
      }
      for (const f of [...files, ...dbs].filter(f => dirName(f) === prefix).sort(cmp)) {
        const db = S.isDbFile(f);
        const r = filesRow({ cls: "file" + (cur && f === project.active ? " active" : ""), depth, label: baseName(f), icon: ficon(f), title: `${name}/${f}`, onAct: () => openOther(m.id, db ? null : f),
          items: db ? null : () => [{ label: t("open"), act: () => openOther(m.id, f) }, ...(previewable(f) ? [{ label: t("files_preview"), title: t("files_preview_t"), act: () => window.open(previewUrl(m.id, f), "_blank") }] : []),
            { label: t("addr_get"), icon: ICON.link, act: () => addressDialog(m.id, f) }] });
        r.dataset.key = m.id + "/" + f;
        tree.append(r);
      }
    };
    walk("", 1);
  }
  const rows = [...tree.querySelectorAll(".row")];
  const again = rows.find(r => r.dataset.key === focused) || rows[0];
  if (again) { again.tabIndex = 0; if (focused !== undefined && document.activeElement === document.body) again.focus(); }
}
function renderFolders(tree, prefix, depth) {
  const dirs = allDirs(), files = shownPaths();
  for (const d of [...dirs].filter(d => dirName(d) === prefix).sort(cmp)) {
    const open = !isCollapsed(d);
    tree.append(treeRow({ kind: "dir", key: d, path: d, label: baseName(d), depth, open }));
    if (open) renderFolders(tree, d, depth + 1);
  }
  for (const f of files.filter(f => dirName(f) === prefix).sort(cmp)) tree.append(treeRow({ kind: "file", path: f, label: baseName(f), depth }));
  if (project.bins) for (const f of S.dbPaths(project).filter(f => dirName(f) === prefix)) tree.append(dbRow(f, depth));
}
// a database file of the project (SQL): not opened in an editor; a click makes it the one Run uses
function dbRow(path, depth) {
  const size = S.dbBytes(project, path)?.length || 0;
  const items = () => [
    { label: t("sql_db") + ": " + baseName(path), radio: true, checked: project.sqlDb === path, act: () => setSqlDb(path) },
    { label: t("sql_db_temp"), radio: true, checked: !project.sqlDb, act: () => setSqlDb("") },
    "-",
    { label: t("delete"), icon: ICON.trash, danger: true, act: () => deleteDbDialog(path) },
  ];
  const row = el("div", { class: "row file db" + (project.sqlDb === path ? " active" : ""), role: "treeitem", tabindex: "-1", style: `--depth:${depth}`, title: `${path} (${S.sizeText(size, ui)})\n${t("sql_db_file", { name: path })}` },
    el("span", { class: "tw" }), ficon(path), el("span", { class: "name", text: baseName(path) }),
    el("button", { class: "more", tabindex: "-1", title: t("more"), "aria-label": t("more"), onclick: (e) => { e.stopPropagation(); openPopup(items(), { rect: e.currentTarget.getBoundingClientRect() }); } }, svg(ICON.dots)));
  row.dataset.path = path;
  row.addEventListener("click", () => setSqlDb(project.sqlDb === path ? "" : path));
  row.addEventListener("contextmenu", (e) => { e.preventDefault(); openPopup(items(), { x: e.clientX, y: e.clientY }); });
  row.addEventListener("keydown", (e) => {
    const rows = [...$("tree").querySelectorAll(".row")], i = rows.indexOf(row);
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSqlDb(project.sqlDb === path ? "" : path); }
    else if (e.key === "ArrowDown") { e.preventDefault(); rows[i + 1]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); rows[i - 1]?.focus(); }
    else if (e.key === "Delete") { e.preventDefault(); deleteDbDialog(path); }
  });
  return row;
}
// Eclipse-like: every folder with files (or created empty) is a package, listed flat ("com.example")
function renderPackages(tree) {
  const files = shownPaths();
  const pkgDirs = new Set(project.dirs);
  for (const f of files) if (dirName(f)) pkgDirs.add(dirName(f));
  for (const d of [...pkgDirs].sort((a, b) => cmp(a.replace(/\//g, "."), b.replace(/\//g, ".")))) {
    const open = !isCollapsed("pkg:" + d);
    tree.append(treeRow({ kind: "pkg", key: "pkg:" + d, path: d, label: pkgOfDir(d) || d, depth: 1, open }));
    if (open) for (const f of files.filter(f => dirName(f) === d).sort(cmp)) tree.append(treeRow({ kind: "file", path: f, label: baseName(f), depth: 2 }));
  }
  const rootJava = files.filter(f => !dirName(f) && /\.java$/.test(f)).sort(cmp);
  if (rootJava.length) {
    const open = !isCollapsed("pkg:");
    tree.append(treeRow({ kind: "pkg", key: "pkg:", path: "", label: t("default_pkg"), depth: 1, open }));
    if (open) for (const f of rootJava) tree.append(treeRow({ kind: "file", path: f, label: f, depth: 2 }));
  }
  for (const f of files.filter(f => !dirName(f) && !/\.java$/.test(f)).sort(cmp)) tree.append(treeRow({ kind: "file", path: f, label: f, depth: 1 }));
}
function contextItems(kind, path) {
  const java = ws === "java";
  const dir = kind === "file" ? dirName(path) : kind === "root" ? "" : path;
  const creators = java
    ? [{ label: t("new_class"), act: () => newClassDialog(dir) }, { label: t("new_package"), act: () => newPackageDialog(dir) }, { label: t("new_file_m"), act: () => newFileDialog(dir) }]
    : isSql() ? [{ label: t("new_sql_file"), act: () => newSqlFileDialog(dir) }, { label: t("sql_db_new"), act: () => newDbDialog(dir) }, { label: t("new_file_m"), act: () => newFileDialog(dir) }, { label: t("new_folder_m"), act: () => newFolderDialog(dir) }]
    : isPython() ? [{ label: t("new_py_file"), act: () => newPyFileDialog(dir) }, { label: t("new_nb"), act: () => newNotebookDialog(dir) }, { label: t("new_file_m"), act: () => newFileDialog(dir) }, { label: t("new_folder_m"), act: () => newFolderDialog(dir) }]
    : [{ label: t("new_c_file"), act: () => newCFileDialog("c", dir) }, { label: t("new_h_file"), act: () => newCFileDialog("h", dir) }, { label: t("new_file_m"), act: () => newFileDialog(dir) }, { label: t("new_folder_m"), act: () => newFolderDialog(dir) }];
  if (kind === "file") {
    const m = mainsOf(project.files).filter(x => x.path === path);
    return [
      { label: t("open"), act: () => openFile(path) },
      ...m.map(x => ({ label: t("run_this", { name: x.cls }), icon: ICON.run, act: () => runProject(x) })),
      ...(isSql() && S.isSqlFile(path) ? [
        { label: t("run_this", { name: baseName(path) }), icon: ICON.run, act: () => runSql(path) },
        { label: t("sql_setup"), title: t("sql_setup_t"), checked: S.isSetup(project, path), act: () => { S.toggleSetup(project, path); scheduleSave(); renderTree(); } },
      ] : []),
      { label: t("addr_get"), icon: ICON.link, act: () => addressDialog(project.id, path) },
      "-",
      ...creators,
      "-",
      { label: t("rename"), key: "F2", icon: ICON.pen, act: () => renameDialog(path, false) },
      { label: t("delete"), key: isMac ? "⌫" : "Del", icon: ICON.trash, danger: true, act: () => deleteDialog(path, false) },
    ];
  }
  if (kind === "root") {
    return [...creators, "-", { label: t("rename_project"), icon: ICON.pen, act: renameProjectDialog }, { label: t("export_zip"), icon: ICON.dl, act: exportZip }, { label: t("share_m"), icon: ICON.link, act: share }, "-", { label: t("collapse_all"), act: collapseAll }];
  }
  if (kind === "pkg" && path === "") return creators;
  return [
    ...creators,
    "-",
    { label: t("rename"), key: "F2", icon: ICON.pen, act: () => (kind === "pkg" ? renamePackageDialog(path) : renameDialog(path, true)) },
    { label: t("delete"), icon: ICON.trash, danger: true, act: () => deleteDialog(path, true) },
  ];
}
$("tree").addEventListener("contextmenu", (e) => {
  if (e.target.closest(".row")) return;
  e.preventDefault();
  openPopup(contextItems("root"), { x: e.clientX, y: e.clientY });
});
function collapseAll() {
  const keys = explorerMode() === "pkg" ? ["pkg:", ...[...allDirs()].map(d => "pkg:" + d)] : [...allDirs()];
  project.collapsed = [...new Set([...project.collapsed, ...keys])];
  scheduleSave(); renderTree();
}
function setMode(m) { view.mode = m; F.pref.set("explorer-mode", m); applyTexts(); renderTree(); }
function showSide(show) {
  $("side").classList.toggle("show", show);
  $("sideShade").hidden = !show;
  $("filesBtn").setAttribute("aria-expanded", String(show));
}
function toggleSide() {
  if (narrow.matches) { showSide(!$("side").classList.contains("show")); return; }
  $("ide").classList.toggle("no-side");
  editors.get(project?.active)?.refresh();
}
const selectedDirOr = () => (selectedDir ?? (project?.active ? dirName(project.active) : ""));

// ---------- tabs and editors ----------
function renderTabs() {
  const tabs = $("tabs");
  tabs.replaceChildren();
  for (const path of project.open) {
    const tab = el("div", { class: "tab" + (path === project.active ? " active" : "") + (hasErr(path) ? " err" : "") + (isViewTab(path) ? " libtab" : ""), role: "tab", tabindex: "0", title: isLibTab(path) ? path.slice(4).replace(/[/$]/g, ".") : isPyLibTab(path) ? pyLibName(path) : VIEW_TABS[path] ? t(VIEW_TABS[path].name) : path, "aria-selected": String(path === project.active) },
      isLibTab(path) ? el("span", { class: "ficon lib", "aria-hidden": "true", text: "J" }) : isPyLibTab(path) ? el("span", { class: "ficon lib", "aria-hidden": "true", text: "P" }) : VIEW_TABS[path] ? el("span", { class: "ficon lib", "aria-hidden": "true", text: VIEW_TABS[path].letter }) : ficon(path),
      el("span", { class: "name", text: isLibTab(path) ? libTabName(path) + ".class" : isPyLibTab(path) ? pyLibName(path).split("/").slice(/__init__\.pyi?$/.test(path) ? -2 : -1).join("/") : VIEW_TABS[path] ? t(VIEW_TABS[path].name) : baseName(path) }),
      el("button", { class: "x", title: t("close_tab"), "aria-label": t("close_tab"), onclick: (e) => { e.stopPropagation(); closeTab(path); } }, svg(ICON.x)));
    tab.addEventListener("click", () => openFile(path));
    tab.addEventListener("auxclick", (e) => { if (e.button === 1) closeTab(path); });
    tab.addEventListener("keydown", (e) => { if (e.key === "Enter") openFile(path); });
    tab.addEventListener("contextmenu", (e) => { e.preventDefault(); openPopup(contextItems("file", path), { x: e.clientX, y: e.clientY }); });
    tabs.append(tab);
    if (path === project.active) requestAnimationFrame(() => tab.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }
  $("emptyEditor").hidden = !!project.active;
}
// the editor's language: the workspace's sources, else the web's and data files' by their extension (colours,
// completion, Format with Prettier: editor.js WEB, format-web.js), else plain text
const WEB_EXT = { html: "html", htm: "html", css: "css", js: "js", mjs: "js", cjs: "js", ts: "ts", json: "json", md: "md", markdown: "md", xml: "xml", svg: "xml", yaml: "yaml", yml: "yaml" };
const editorLang = (path) => (isCode(path, ws) ? ws : WEB_EXT[(/\.([^./]+)$/.exec(path)?.[1] || "").toLowerCase()] || null);
const WEB_FORMAT = new Set(["html", "css", "js", "json", "md", "yaml"]);

function makeEditor(path) {
  if (isLibTab(path)) return makeClassView(path);
  if (isPyLibTab(path)) return makePyLibView(path);
  if (path === UML_TAB) return makeUmlView();
  if (path === FLOW_TAB) return makeFlowView();
  if (path === SEQ_TAB) return makeSeqView();
  if (path === CALLS_TAB) return makeCallsView();
  if (path === PKG_TAB) return makePkgView();
  if (isPython() && isNotebook(path)) return makeNotebook(path);
  const pane = el("div", { class: "ed-pane" });
  $("editors").append(pane);
  const lang = editorLang(path);
  if (!lang) {
    const ta = el("textarea", { spellcheck: "false", autocapitalize: "off", "aria-label": path });
    ta.value = project.files[path] ?? "";
    ta.addEventListener("input", () => onEdit(path, ta.value));
    ta.addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, indentStr()); } });
    pane.append(ta);
    return {
      pane, lang, view: null, getValue: () => ta.value, focus: () => ta.focus(),
      replaceAll: (text) => { ta.value = text; onEdit(path, text); },
      goto: (line) => { const lines = ta.value.split("\n"); let pos = 0; for (let i = 0; i < Math.min(line - 1, lines.length); i++) pos += lines[i].length + 1; ta.focus(); ta.setSelectionRange(pos, pos); },
      pos: () => { const before = ta.value.slice(0, ta.selectionStart).split("\n"); return { line: before.length, col: before[before.length - 1].length + 1 }; },
      setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh() { },
    };
  }
  const ed = createEditor(pane, {
    doc: project.files[path] ?? "", language: lang,
    getFiles: () => project.files, libraryUrls: libraryUrls(),
    // Python: jedi reads this file and the project's other .py files
    complete: lang === "py" && isPython() ? (text, pos) => completePy({ text, pos, path, files: pySources() }) : undefined,
    hover: lang === "py" && isPython() ? (text, pos) => describePy({ text, pos, path, files: pySources() }) : undefined,
    labels: { syntax: t("syntax"), syntaxSource: t("src_syntax"), compilerSource: t("src_compiler") },
    ariaLabel: `${t("editor_label")}: ${path}`,
    onChange: (text) => onEdit(path, text),
    onFormat: () => formatActive(),
    indent: indent === "tab" ? "tab" : +indent,
  });
  return {
    pane, lang, view: ed.view, getValue: ed.getValue, focus: ed.focus, setIndent: ed.setIndent,
    goto(line) {
      const doc = ed.view.state.doc;
      const ln = doc.line(Math.max(1, Math.min(line, doc.lines)));
      const lead = ln.text.length - ln.text.trimStart().length;
      ed.view.dispatch({ selection: { anchor: ln.from + lead }, scrollIntoView: true });
      ed.view.focus();
    },
    pos() { const s = ed.view.state, head = s.selection.main.head, ln = s.doc.lineAt(head); return { line: ln.number, col: head - ln.from + 1 }; },
    setDiags: (list) => ed.setCompilerDiagnostics(list),
    errorCount: ed.errorCount,
    replaceAll: ed.replaceAll,
    destroy: () => { ed.view.destroy(); pane.remove(); },
    refresh: () => ed.view.requestMeasure(),
  };
}
function showEditor(path) {
  for (const [p, ed] of editors) ed.pane.classList.toggle("active", p === path);
  if (path) {
    let ed = editors.get(path);
    if (!ed) {
      ed = makeEditor(path); editors.set(path, ed);
      if (diags.has(path)) ed.setDiags(diags.get(path));
    }
    ed.pane.classList.add("active");
    ed.refresh();
  }
  renderOutline(); updatePos();
}
function openFile(path, { focus = true } = {}) {
  if ((project.files[path] === undefined && !isViewTab(path)) || isHidden(path)) return;
  if (!project.open.includes(path)) {
    const i = project.open.indexOf(project.active);
    project.open.splice(i < 0 ? project.open.length : i + 1, 0, path);
  }
  const changed = project.active !== path;
  project.active = path;
  scheduleSave();
  renderTabs(); renderTree(); showEditor(path); updateMain();
  if (narrow.matches) setView("code");
  if (focus) editors.get(path)?.focus();
  if (changed && !diags.has(path)) scheduleCheck(path, 200);
}
function closeTab(path) {
  const i = project.open.indexOf(path);
  if (i < 0) return;
  project.open.splice(i, 1);
  const ed = editors.get(path);
  if (ed) { ed.destroy(); editors.delete(path); }
  shutdownParked(project.id + "\n" + path);      // a notebook's kernel that waited for a new view
  if (project.active === path) project.active = project.open[Math.min(i, project.open.length - 1)] || null;
  scheduleSave();
  renderTabs(); renderTree(); showEditor(project.active); updateMain();
}
function onEdit(path, text) {
  project.files[path] = text;
  schedulePrebuild();
  scheduleUml();
  scheduleSave();
  scheduleCheck(path);
  scheduleMain();
  scheduleOutline();
}

// ---------- error marks and the Problems panel ----------
let checkTimer = null;
function scheduleCheck(path, ms = 900) {
  clearTimeout(checkTimer);
  if (!path) return;
  checkTimer = setTimeout(() => runCheck(path).then(() => scheduleSweep()), ms);
}
async function runCheck(path) {
  if (!project || isSql() || !isCode(path, ws) || (ws === "c" && !path.endsWith(".c")) || /module-info\.java$/.test(path)) return;
  const pid = project.id, text = project.files[path];
  let list;
  try { list = await P.check(ws, { ...project.files }, path, engineT(ui), engineOpts()); } catch { return; }
  if (!project || project.id !== pid || project.files[path] !== text) return;
  setDiags(path, list || []);
}
// the other files' errors (a change in one file can break another), one file at a time
let sweepTimer = null, sweepGen = 0;
function scheduleSweep(ms = 2500) {
  clearTimeout(sweepTimer);
  const gen = ++sweepGen;
  sweepTimer = setTimeout(async () => {
    if (!project || isSql()) return;
    const pid = project.id;
    const paths = shownPaths().filter(p => (ws === "c" ? p.endsWith(".c") : isPython() ? isCode(p, ws) : /\.java$/.test(p) && !/module-info\.java$/.test(p)) && p !== project.active).sort(cmp);
    for (const p of paths) {
      if (gen !== sweepGen || running || !project || project.id !== pid) return;
      await runCheck(p);
    }
  }, ms);
}
function setDiags(path, list) {
  const before = hasErr(path);
  diags.set(path, list);
  editors.get(path)?.setDiags(list);
  if (before !== hasErr(path)) { renderTabs(); renderTree(); }
  renderProblems();
}
function renderProblems() {
  const box = $("problems");
  box.replaceChildren();
  let errs = 0, warns = 0;
  const files = [...diags.keys()].filter(p => project.files[p] !== undefined && diags.get(p).length).sort(cmp);
  for (const f of files) {
    const list = [...diags.get(f)].sort((a, b) => a.line - b.line);
    box.append(el("div", { class: "pfile" }, ficon(f), el("span", { text: f }), el("span", { class: "pcount", text: String(list.length) })));
    for (const d of list) {
      const bad = d.severity === "error";
      if (bad) errs++; else warns++;
      const item = el("button", { class: "pitem " + (bad ? "e" : "w"), role: "listitem", title: d.message },
        svg(bad ? ICON.err : ICON.warn), el("span", { class: "pmsg", text: d.message.split("\n")[0] }), el("span", { class: "ploc", text: `${baseName(f)}:${d.line}` }));
      item.addEventListener("click", () => gotoLocation(f, d.line));
      box.append(item);
    }
  }
  if (!files.length) box.append(el("div", { class: "pnone", text: t("problems_none") }));
  $("sbErr").textContent = errs; $("sbWarn").textContent = warns;
  $("sbProblems").classList.toggle("has-err", errs > 0);
  const badge = $("problemsBadge");
  badge.hidden = errs + warns === 0;
  badge.textContent = String(errs + warns);
  badge.classList.toggle("e", errs > 0);
}

// ---------- Java version ----------
function fillJavaVersions() {
  const sel = $("javaVer");
  if (!RELEASES.length || !project) return;
  sel.replaceChildren(...RELEASES.map(r => el("option", { value: String(r), text: `Java ${r}` })));
  sel.value = String(releaseOf(project));
}
$("javaVer").addEventListener("change", (e) => {
  const r = +e.target.value;
  if (!project || !RELEASES.includes(r) || r === releaseOf(project)) return;
  project.javaRelease = r;
  F.pref.set("java-release", String(r));
  persist();
  applyTexts();
  // the old marks were for the other version; editors again for the version's completion
  for (const p of [...diags.keys()]) setDiags(p, []);
  for (const ed of editors.values()) ed.destroy();
  editors.clear();
  showEditor(project.active);
  if (project.runTarget && !mainsOf(project.files).some(m => m.cls === project.runTarget)) project.runTarget = "";
  updateMain();
  scheduleCheck(project.active, 100);
  scheduleSweep(1500);
  toast(t("java_ver_changed", { v: r }));
});

// ---------- the main that runs ----------
let mainTimer = null;
function scheduleMain() { clearTimeout(mainTimer); mainTimer = setTimeout(updateMain, 500); }
function chosenMain() {
  if (!project) return null;
  if (project.runTarget) {
    const m = mainsOf(project.files).find(x => x.cls === project.runTarget);
    if (m) return m;
  }
  return pickMainOf(project.files, project.active);
}
function updateMain() {
  if (!project) return;
  const sel = $("runTarget");
  const ms = mainsOf(project.files).filter(m => !isHidden(m.path)).sort((a, b) => cmp(a.cls, b.cls));
  const auto = pickMainOf(project.files, project.active);
  sel.replaceChildren(el("option", { value: "", text: auto ? t("run_auto", { name: auto.cls }) : t("no_main") }));
  for (const m of ms) sel.append(el("option", { value: m.cls, text: m.cls }));
  sel.value = ms.some(m => m.cls === project.runTarget) ? project.runTarget : "";
}
function setRunTarget(cls) { project.runTarget = cls; scheduleSave(); updateMain(); }
$("runTarget").addEventListener("change", (e) => setRunTarget(e.target.value));

// ---------- SQL: the database a Run uses (app/sql-ws.js) ----------
// project.sqlDb: "" (none: a temporary database, built by the setup files on each Run) or the path of
// one of the project's .db files (project.bins), which keeps what each Run changes
function fillSqlDb() {
  if (!project) return;
  const sel = $("sqlDb"), dbs = S.dbPaths(project);
  if (project.sqlDb && !dbs.includes(project.sqlDb)) delete project.sqlDb;
  sel.replaceChildren(el("option", { value: "", text: t("sql_db_temp") }), ...dbs.map(p => el("option", { value: p, text: p })), el("option", { value: "+new", text: t("sql_db_new") }));
  sel.value = project.sqlDb || "";
}
function setSqlDb(path) {
  if (path) project.sqlDb = path; else delete project.sqlDb;
  scheduleSave(); fillSqlDb(); renderTree();
}
$("sqlDb").addEventListener("change", (e) => { if (e.target.value === "+new") { fillSqlDb(); newDbDialog(); } else setSqlDb(e.target.value); });
async function newSqlFileDialog(dir = selectedDirOr()) {
  const v = await dialog({
    title: t("new_sql_title"), ok: t("create"),
    fields: [{ name: "path", label: t("new_file_label"), value: dir ? dir + "/" : "", hint: t("sql_file_hint"), mono: true, focus: true }],
    validate: (v) => { let p = v.path.trim(); if (!/\.sql$/i.test(p)) p += ".sql"; return nameProblem(p); },
  });
  if (!v) return;
  let path = F.cleanPath(v.path.trim());
  if (!/\.sql$/i.test(path)) path += ".sql";
  addFile(path, `-- ${baseName(path)}\n`);
  renderTree(); openFile(path);
}
// a Jupyter notebook (app/notebook.js): cells, run in an IPython kernel kept while its tab is open
function makeNotebook(path) {
  const pane = el("div", { class: "ed-pane" });
  $("editors").append(pane);
  const of = project;
  const nb = notebookView(pane, {
    path, text: project.files[path] ?? "", t, ui, indent: indent === "tab" ? "tab" : +indent, kernelKey: project.id + "\n" + path,
    onChange: (text) => { if (project === of && project.files[path] !== undefined) onEdit(path, text); },
    getFiles: () => (project === of ? pyFiles() : null),
    // before the kernel has run the cells: jedi, reading the cells above and the project's .py files
    complete: (text, pos) => completePy({ text, pos, path: path.replace(/\.ipynb$/i, ".py"), files: project === of ? pySources() : {} }),
    // what a name is, and where it is defined (jedi, from the code cells above): a library's file opens read-only
    hover: (text, pos) => describePy({ text, pos, path: path.replace(/\.ipynb$/i, ".py"), files: project === of ? pySources() : {} }),
    goto: (text, pos) => gotoPy({ text, pos, path: path.replace(/\.ipynb$/i, ".py"), files: project === of ? pySources() : {} }),
    pyRoot: PY_ROOT, ownPath: path.replace(/\.ipynb$/i, ".py"),
    openTarget: (target) => { if (project === of) openPyTarget(target); },
    onFiles: (changed) => applyPyFiles(of, changed),
    toast,
  });
  return {
    pane, lang: "ipynb", view: null, notebook: nb, getValue: nb.getValue, focus: nb.focus, replaceAll: nb.replaceAll,
    goto: nb.goto, pos: () => null, setDiags() { }, errorCount: () => 0, setIndent: nb.setIndent,
    destroy: nb.destroy, refresh: nb.refresh,
  };
}
const activeNotebook = () => editors.get(project?.active)?.notebook || null;
async function newNotebookDialog(dir = selectedDirOr()) {
  const withExt = (x) => (/\.ipynb$/i.test(x) ? x : x + ".ipynb");
  const v = await dialog({
    title: t("new_nb_title"), ok: t("create"),
    fields: [{ name: "path", label: t("new_file_label"), value: dir ? dir + "/" : "", hint: t("nb_file_hint"), mono: true, focus: true }],
    validate: (v) => { const x = v.path.trim(); return !x || x.endsWith("/") ? t("err_name_empty") : nameProblem(withExt(x)); },
  });
  if (!v) return;
  const path = F.cleanPath(withExt(v.path.trim()));
  addFile(path, emptyNotebook());
  renderTree(); openFile(path);
}
async function newPyFileDialog(dir = selectedDirOr()) {
  const withExt = (x) => (/\.py$/i.test(x) ? x : x + ".py");
  const v = await dialog({
    title: t("new_py_title"), ok: t("create"),
    fields: [{ name: "path", label: t("new_file_label"), value: dir ? dir + "/" : "", hint: t("py_file_hint"), mono: true, focus: true }],
    validate: (v) => { const x = v.path.trim(); return !x || x.endsWith("/") ? t("err_name_empty") : nameProblem(withExt(x)); },
  });
  if (!v) return;
  const path = F.cleanPath(withExt(v.path.trim()));
  addFile(path, "");
  renderTree(); openFile(path); scheduleMain();
}
// a new, empty database file; with the setup files run in it once, when there are any
async function newDbDialog(dir = selectedDirOr()) {
  const setup = S.setupFiles(project);
  const v = await dialog({
    title: t("sql_db_new_title"), ok: t("create"),
    fields: [{ name: "path", label: t("sql_db_name"), value: (dir ? dir + "/" : "") + (ui === "en" ? "school.db" : "okul.db"), hint: t("sql_db_hint"), mono: true, focus: true },
      ...(setup.length ? [{ name: "init", type: "check", label: t("sql_db_init", { files: setup.join(", ") }), value: true }] : [])],
    validate: (v) => {
      let p = v.path.trim(); if (!S.isDbFile(p)) p += ".db";
      if (!p || /\s/.test(p) || !F.cleanPath(p)) return t("err_name_bad");
      return project.bins?.[F.cleanPath(p)] !== undefined || project.files[F.cleanPath(p)] !== undefined ? t("err_exists") : null;
    },
  });
  if (!v) return;
  let path = F.cleanPath(v.path.trim());
  if (!S.isDbFile(path)) path += ".db";
  S.setDb(project, path, new Uint8Array(0));     // SQLite takes an empty file for an empty database
  setSqlDb(path);
  term?.syncBins?.();
  if (v.init && setup.length) await runSql(null, { only: setup });
}
async function deleteDbDialog(path) {
  if (!(await confirmBox(t("delete_title"), t("delete_file_q", { name: path }), t("delete")))) return;
  S.setDb(project, path, null);
  if (project.sqlDb === path) delete project.sqlDb;
  persist(); fillSqlDb(); renderTree();
  term?.syncBins?.();
}
// Run in the SQL workspace: the open .sql file (or its selected part) on the chosen database; each
// statement's result is a table in the console, an error marks its line. opts.only: run these files
// (the setup files into a new database file) instead.
async function runSql(path = project?.active, opts = {}) {
  if (!project) return;
  if (running) { stopRun(); await running?.promise; }
  flushSave();
  clearConsole();
  showPanelTab("console");
  const only = opts.only || null;
  if (!only && (!path || !S.isSqlFile(path) || project.files[path] === undefined)) { printEnd(t("sql_no_file"), true); return; }
  const dbPath = project.sqlDb || "";
  // the text: the selection, when there is one in the file that runs
  let text = only ? null : project.files[path], line = 1, part = false;
  const ed = !only && editors.get(path);
  if (ed?.view && path === project.active) {
    const sel = ed.view.state.selection.main;
    if (!sel.empty) { text = ed.view.state.sliceDoc(sel.from, sel.to); line = ed.view.state.doc.lineAt(sel.from).number; part = true; }
  }
  // a database file: opened as it is (project.js skips the setup files then); a temporary one: built by
  // the setup files first. opts.only (a new database file): those files run in it, as the files
  const setupPaths = only ? [] : dbPath ? [] : S.setupFiles(project).filter(p => p !== path);
  const setup = setupPaths.map(p => ({ path: p, text: project.files[p] }));
  const files = only ? only.map(p => ({ path: p, text: project.files[p] })) : [{ path, text }];
  if (setupPaths.length || only) print(t("sql_setup_ran", { files: (only || setupPaths).join(", ") }) + "\n", "note");
  if (part) print(t("sql_sel") + ": " + path + ":" + line + "\n", "note");
  const me = { handle: null, cancelled: false, ended: false };
  running = me;
  let finish; me.promise = new Promise(r => { finish = r; });
  $("runBtn").disabled = true; $("stopBtn").disabled = false;
  setStatus("running");
  const t0 = performance.now();
  try {
    if (!P.runSql) { printEnd(t("sql_engine_missing"), true); setStatus("failed"); return; }
    const ctl = new AbortController();
    me.handle = { stop: () => { me.cancelled = true; ctl.abort(); }, input() { }, end() { } };
    let res;
    try { res = await P.runSql({ setup, files, db: dbPath ? S.dbBytes(project, dbPath) : null, keep: !!dbPath, timeoutMs: LIMIT_SEC * 1000, maxRows: 1000, signal: ctl.signal }); }
    catch (e) { res = { results: [], error: me.cancelled ? null : { message: String(e?.message || e) }, stopped: me.cancelled }; }
    if (me.cancelled) res.stopped = true;
    // a selection: its lines are the file's from where it starts
    if (part) {
      for (const r of res.results || []) if (r.path === path && r.line) r.line += line - 1;
      if (res.error?.path === path && res.error.line) res.error.line += line - 1;
    }
    for (const p of [...setupPaths, ...files.map(f => f.path)]) if (hasErr(p)) setDiags(p, []);
    out.append(...S.resultNodes(res, { el, t, ui }));
    scrollOut();
    const sec = ((performance.now() - t0) / 1000).toLocaleString(ui, { maximumFractionDigits: 2 });
    // project.js: {stopped, timeout} when the time ran out, {stopped} for Stop (no error line then)
    if (res.timeout) { printEnd(t("end_timeout", { sec: LIMIT_SEC }), true); setStatus("timeout"); }
    else if (res.stopped) { printEnd(t("end_stopped")); setStatus("stopped"); }
    else if (res.error) {
      const e = res.error;
      // no column from SQLite: the line is where the statement's text starts, comments before it
      // included; the mark goes on its first word
      if (e.line > 0 && !e.col && typeof project.files[e.path] === "string") {
        const lines = project.files[e.path].split("\n");
        let n = e.line;
        while (n < lines.length && /^\s*(--.*)?$/.test(lines[n - 1])) n++;
        e.line = n;
      }
      const row = el("span", { class: "diag", "data-fixed": "1" });
      if (e.path && project.files[e.path] !== undefined) {
        row.append(el("a", { class: "loc", href: "#", "data-file": e.path, "data-line": String(e.line || 0), text: e.line ? `${e.path}:${e.line}` : e.path }), ": ");
        if (e.line > 0) { setDiags(e.path, [{ line: e.line, message: e.message, severity: "error" }]); if (!narrow.matches) gotoLocation(e.path, e.line); }
      }
      row.append(el("span", { class: "err", text: e.message }));
      out.append(row); out.append("\n");
      printEnd(t("sql_failed"), true); setStatus("error");
    } else { printEnd(t("sql_done", { n: (res.results || []).length, sec })); setStatus("done"); }
    // the database file keeps what the Run changed (also after an error: what ran before it stays)
    if (dbPath && res.db instanceof Uint8Array) {
      if (!S.setDb(project, dbPath, res.db)) print(t("sql_db_big", { name: dbPath, size: S.sizeText(res.db.length, ui), max: S.sizeText(S.DB_MAX, ui) }) + "\n", "err");
      else { persist(); renderTree(); term?.syncBins?.(); }
    }
  } catch (e) {
    printEnd(String(e?.message || e), true); setStatus("crash");
  } finally {
    if (running === me) running = null;
    $("runBtn").disabled = false; $("stopBtn").disabled = true;
    renderProblems();
    finish();
  }
}

// ---------- file operations ----------
const exists = (path) => project.files[path] !== undefined || allDirs().has(path);
function nameProblem(path, old) {
  if (!path) return t("err_name_empty");
  if (/\s/.test(path) || !F.cleanPath(path)) return t("err_name_bad");
  if (FOREIGN[ws]?.test(path)) return t("err_lang_" + ws);
  if (path !== old && exists(path)) return t("err_exists");
  return null;
}
function templateFor(path) {
  const name = baseName(path).replace(/\.[^.]+$/, "");
  if (/\.java$/.test(path)) {
    const pkg = pkgOfDir(dirName(path));
    return `${pkg ? `package ${pkg};\n\n` : ""}public class ${IDENT.test(name) ? name : "Main"} {\n\n}\n`;
  }
  if (/\.c$/.test(path)) return "#include <stdio.h>\n\n";
  if (/\.h$/.test(path)) {
    const g = name.toUpperCase().replace(/[^A-Z0-9]/g, "_") + "_H";
    return `#ifndef ${g}\n#define ${g}\n\n\n\n#endif\n`;
  }
  return "";
}
function addFile(path, text) {
  project.files[path] = text;
  project.dirs = project.dirs.filter(d => !path.startsWith(d + "/"));
  uncollapse(dirName(path));
  scheduleSave();
}
function uncollapse(dir) {
  const keys = new Set(["@root", "pkg:" + dir]);
  project.collapsed = project.collapsed.filter(c => !(keys.has(c) || dir === c || dir.startsWith(c + "/")));
}
async function newFileDialog(dir = "") {
  const v = await dialog({
    title: t("new_file_title"), ok: t("create"),
    fields: [{ name: "path", label: t("new_file_label"), value: dir ? dir + "/" : "", hint: t(isPython() ? "new_file_hint_py" : "new_file_hint"), mono: true, focus: true }],
    validate: (v) => nameProblem(v.path.trim().replace(/^\/+/, "")),
  });
  if (!v) return;
  const path = F.cleanPath(v.path.trim());
  addFile(path, templateFor(path));
  renderTree(); openFile(path); scheduleMain();
}
function classSource(pkg, name, kind, withMain) {
  const head = pkg ? `package ${pkg};\n\n` : "";
  if (kind === "interface") return `${head}public interface ${name} {\n\n}\n`;
  if (kind === "enum") return `${head}public enum ${name} {\n\n}\n`;
  if (kind === "record") return `${head}public record ${name}() {\n\n}\n`;
  const main = withMain ? "    public static void main(String[] args) {\n        \n    }\n" : "\n";
  return `${head}public class ${name} {\n${main}}\n`;
}
const pkgProblem = (pkg) => (pkg && !pkg.split(".").every(s => IDENT.test(s) && !JAVA_WORDS.has(s)) ? t("err_pkg") : null);
async function newClassDialog(dir = selectedDirOr()) {
  const v = await dialog({
    title: t("new_class_title"), ok: t("create"),
    fields: [
      { name: "pkg", label: t("class_pkg"), value: pkgOfDir(dir) || "", hint: t("class_pkg_hint"), mono: true, placeholder: t("default_pkg") },
      { name: "name", label: t("class_name"), value: "", mono: true, focus: true },
      { name: "kind", type: "radio", label: t("class_kind"), value: "class", options: [["class", t("k_class")], ["interface", t("k_interface")], ["enum", t("k_enum")], ["record", t("k_record")]] },
      { name: "main", type: "check", label: t("with_main"), value: false },
    ],
    onInput: (v, rows) => { rows.main.hidden = v.kind !== "class"; },
    validate: (v) => {
      const name = v.name.trim().replace(/\.java$/, ""), pkg = v.pkg.trim();
      if (!name) return t("err_name_empty");
      if (!IDENT.test(name) || JAVA_WORDS.has(name)) return t("err_ident");
      const pp = pkgProblem(pkg); if (pp) return pp;
      const path = (pkg ? pkg.replace(/\./g, "/") + "/" : "") + name + ".java";
      return exists(path) ? t("err_exists") : null;
    },
  });
  if (!v) return;
  const name = v.name.trim().replace(/\.java$/, ""), pkg = v.pkg.trim();
  const path = (pkg ? pkg.replace(/\./g, "/") + "/" : "") + name + ".java";
  addFile(path, classSource(pkg, name, v.kind, v.kind === "class" && v.main));
  selectedDir = dirName(path);
  renderTree(); openFile(path); scheduleMain();
  if (v.main) {
    const ed = editors.get(path);
    if (ed?.view) { const line = (pkg ? 4 : 2) + 1; ed.goto(line); const s = ed.view.state, ln = s.doc.line(line); ed.view.dispatch({ selection: { anchor: ln.to } }); }
  }
}
async function newPackageDialog(dir = selectedDirOr()) {
  const base = pkgOfDir(dir);
  const v = await dialog({
    title: t("new_package_title"), ok: t("create"),
    fields: [{ name: "pkg", label: t("package_name"), value: base || "", mono: true, focus: true, selectAll: true }],
    validate: (v) => {
      const pkg = v.pkg.trim().replace(/\.$/, "");
      if (!pkg) return t("err_name_empty");
      return pkgProblem(pkg) || (exists(pkg.replace(/\./g, "/")) && !project.dirs.includes(pkg.replace(/\./g, "/")) && Object.keys(project.files).some(f => dirName(f) === pkg.replace(/\./g, "/")) ? t("err_exists") : null);
    },
  });
  if (!v) return;
  const path = v.pkg.trim().replace(/\.$/, "").replace(/\./g, "/");
  if (!project.dirs.includes(path)) project.dirs.push(path);
  selectedDir = path;
  uncollapse(path);
  scheduleSave(); renderTree();
}
async function newCFileDialog(ext, dir = selectedDirOr()) {
  const v = await dialog({
    title: ext === "c" ? t("new_c_title") : t("new_h_title"), ok: t("create"),
    fields: [
      { name: "path", label: t("new_file_label"), value: dir ? dir + "/" : "", hint: ext === "c" ? t("c_file_hint") : t("h_file_hint"), mono: true, focus: true },
      ...(ext === "c" ? [{ name: "header", type: "check", label: t("with_header"), value: false }] : []),
    ],
    validate: (v) => {
      let p = v.path.trim();
      if (!/\.[ch]$/.test(p)) p += "." + ext;
      const pr = nameProblem(p); if (pr) return pr;
      if (v.header && exists(p.replace(/\.c$/, ".h"))) return t("err_exists");
      return null;
    },
  });
  if (!v) return;
  let path = F.cleanPath(v.path.trim());
  if (!/\.[ch]$/.test(path)) path += "." + ext;
  if (v.header) {
    const h = path.replace(/\.c$/, ".h");
    addFile(h, templateFor(h));
    addFile(path, `#include <stdio.h>\n#include "${baseName(h)}"\n\n`);
  } else addFile(path, templateFor(path));
  renderTree(); openFile(path); scheduleMain();
}
async function newFolderDialog(dir = "") {
  const v = await dialog({
    title: t("new_folder_title"), ok: t("create"),
    fields: [{ name: "path", label: t("new_folder_label"), value: dir ? dir + "/" : "", hint: ws === "java" ? t("new_folder_hint") : "", mono: true, focus: true }],
    validate: (v) => nameProblem(v.path.trim()),
  });
  if (!v) return;
  const path = F.cleanPath(v.path.trim());
  project.dirs.push(path);
  selectedDir = path;
  uncollapse(path);
  scheduleSave(); renderTree();
}
// a Java file moved to another folder: its package line follows (when it matched the old folder);
// a renamed Java file: its top-level type of the same name follows
function fixJava(oldPath, newPath, text) {
  if (!/\.java$/.test(oldPath) || !/\.java$/.test(newPath)) return text;
  const oldPkg = pkgOfDir(dirName(oldPath)) || "", newPkg = pkgOfDir(dirName(newPath));
  if (newPkg !== null && oldPkg !== newPkg) {
    const m = /^(\s*)package\s+([\w.]+)\s*;[ \t]*\n?/m.exec(text);
    if (m && m[2] === oldPkg) text = newPkg ? text.replace(m[0], `${m[1]}package ${newPkg};\n`) : text.replace(m[0], m[1]);
    else if (!m && !oldPkg && newPkg) text = `package ${newPkg};\n\n` + text;
  }
  const oldName = baseName(oldPath).replace(/\.java$/, ""), newName = baseName(newPath).replace(/\.java$/, "");
  if (oldName !== newName && IDENT.test(newName)) {
    text = text.replace(new RegExp(`\\b(class|interface|enum|record)(\\s+)${oldName.replace(/\$/g, "\\$")}\\b`), `$1$2${newName}`);
  }
  return text;
}
function movePath(oldPath, newPath) {
  const text = fixJava(oldPath, newPath, project.files[oldPath]);
  delete project.files[oldPath];
  project.files[newPath] = text;
  if (isHidden(oldPath)) project.hidden = project.hidden.map(p => (p === oldPath ? newPath : p));
  if (project.access?.[oldPath]) { project.access[newPath] = project.access[oldPath]; delete project.access[oldPath]; }
  project.open = project.open.map(p => (p === oldPath ? newPath : p));
  if (project.active === oldPath) project.active = newPath;
  const ed = editors.get(oldPath);
  if (ed) { ed.destroy(); editors.delete(oldPath); }
  diags.delete(oldPath);
}
function moveDir(path, np) {
  for (const f of Object.keys(project.files)) if (f.startsWith(path + "/")) movePath(f, np + f.slice(path.length));
  project.dirs = project.dirs.map(d => (d === path || d.startsWith(path + "/") ? np + d.slice(path.length) : d));
  project.collapsed = project.collapsed.filter(d => !(d === path || d.startsWith(path + "/") || d === "pkg:" + path || d.startsWith("pkg:" + path + "/")));
  if (selectedDir === path) selectedDir = np;
}
function afterMove(np) {
  uncollapse(dirName(np));
  persist();
  renderTree(); renderTabs(); showEditor(project.active); updateMain(); renderProblems();
  scheduleCheck(project.active, 200);
}
async function renameDialog(path, isDir) {
  const v = await dialog({
    title: t("rename_title"), ok: t("save"),
    fields: [{ name: "path", label: t("rename_label"), value: path, hint: isDir ? "" : t("rename_hint"), mono: true }],
    validate: (v) => {
      const np = v.path.trim();
      if (isDir && np !== path && np.startsWith(path + "/")) return t("err_name_bad");
      return np === path ? null : nameProblem(np, path);
    },
  });
  if (!v) return;
  const np = F.cleanPath(v.path.trim());
  if (!np || np === path) return;
  if (isDir) moveDir(path, np);
  else { movePath(path, np); project.dirs = project.dirs.filter(d => !np.startsWith(d + "/")); }
  afterMove(np);
}
// a package (only its own files; its subpackages stay)
async function renamePackageDialog(dir) {
  const v = await dialog({
    title: t("rename_title"), ok: t("save"),
    fields: [{ name: "pkg", label: t("package_name"), value: pkgOfDir(dir) || dir.replace(/\//g, "."), mono: true }],
    validate: (v) => {
      const pkg = v.pkg.trim();
      if (!pkg) return t("err_name_empty");
      const pp = pkgProblem(pkg); if (pp) return pp;
      const nd = pkg.replace(/\./g, "/");
      if (nd !== dir && Object.keys(project.files).some(f => dirName(f) === nd)) return t("err_exists");
      return null;
    },
  });
  if (!v) return;
  const nd = v.pkg.trim().replace(/\./g, "/");
  if (nd === dir) return;
  for (const f of Object.keys(project.files)) if (dirName(f) === dir) movePath(f, nd + "/" + baseName(f));
  project.dirs = project.dirs.filter(d => d !== dir);
  if (!Object.keys(project.files).some(f => dirName(f) === nd)) project.dirs.push(nd);
  selectedDir = nd;
  afterMove(nd + "/x");
}
async function deleteDialog(path, isDir) {
  const inside = isDir ? Object.keys(project.files).filter(f => f.startsWith(path + "/")) : [path];
  const q = isDir ? t("delete_folder_q", { name: explorerMode() === "pkg" && pkgOfDir(path) ? pkgOfDir(path) : path, n: inside.length }) : t("delete_file_q", { name: path });
  if (!(await confirmBox(t("delete_title"), q, t("delete")))) return;
  if (project.hidden) project.hidden = project.hidden.filter(f => !inside.includes(f));
  if (project.access) for (const f of inside) delete project.access[f];
  for (const f of inside) {
    delete project.files[f];
    const ed = editors.get(f);
    if (ed) { ed.destroy(); editors.delete(f); }
    diags.delete(f);
  }
  if (isDir) project.dirs = project.dirs.filter(d => !(d === path || d.startsWith(path + "/")));
  else if (dirName(path) && !allDirs().has(dirName(path))) project.dirs.push(dirName(path));   // keep the now empty folder
  if (project.runTarget && !mainsOf(project.files).some(m => m.cls === project.runTarget)) project.runTarget = "";
  const wasActive = inside.includes(project.active);
  project.open = project.open.filter(p => !inside.includes(p));
  if (wasActive) project.active = project.open[0] || null;
  persist();
  renderTree(); renderTabs(); showEditor(project.active); updateMain(); renderProblems();
}

// The zoom a diagram opens with: 100% when it fits in its view, else small enough to fit.
// Done once, the first time its tab is shown (a new tab has no size yet); after that the
// student's own zoom stays.
function firstZoom(canvas, W, H) {
  const f = Math.min((canvas.clientWidth - 24) / W, (canvas.clientHeight - 24) / H);
  return f >= 1 ? 1 : Math.max(0.2, f);
}

// ---------- UML class diagram ----------
let umlTimer = null;
function scheduleUml() {
  clearTimeout(umlTimer);
  umlTimer = setTimeout(() => { if (VIEW_TABS[project?.active]) editors.get(project.active)?.refresh(); }, 600);
}
const download = (blob, name) => {
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
function makeUmlView() {
  const pane = el("div", { class: "ed-pane uml-pane", tabindex: "-1" });
  const canvas = el("div", { class: "uml-canvas" });
  const opts = { members: F.pref.get("uml-members", "1") === "1", library: F.pref.get("uml-library", "1") === "1", uses: F.pref.get("uml-uses", "1") === "1" };
  let zoom = 1, lastKey = "", L = null, mdl = null, svgEl = null, fitted = false;
  const zoomLabel = el("span", { class: "uml-zoom" });
  const toggle = (key, label) => {
    const cb = Object.assign(el("input", { type: "checkbox" }), { checked: opts[key] });
    cb.addEventListener("change", () => { opts[key] = cb.checked; F.pref.set("uml-" + key, cb.checked ? "1" : "0"); render(true); });
    return el("label", { class: "uml-opt" }, cb, label);
  };
  const libToggle = toggle("library", t("uml_library"));
  const fileBase = () => (project.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "project") + "-uml";
  const exportSvg = () => {
    if (!svgEl) return;
    const c = svgEl.cloneNode(true);
    c.setAttribute("width", L.W); c.setAttribute("height", L.H);
    download(new Blob([new XMLSerializer().serializeToString(c)], { type: "image/svg+xml" }), fileBase() + ".svg");
  };
  const exportPng = () => {
    if (!svgEl) return;
    const c = svgEl.cloneNode(true);
    c.setAttribute("width", L.W); c.setAttribute("height", L.H);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const scale = 2, cv = el("canvas");
      cv.width = L.W * scale; cv.height = L.H * scale;
      const ctx = cv.getContext("2d");
      ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b && download(b, fileBase() + ".png"), "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t("uml_export_failed"), true); };
    img.src = url;
  };
  const exportText = () => {
    if (!mdl) return;
    const block = (title, text) => {
      const ta = el("textarea", { class: "uml-text", readonly: true, spellcheck: "false", rows: "8", "aria-label": title });
      ta.value = text;
      const copy = el("button", { class: "btn plain", type: "button", text: t("copy"), onclick: async () => { ta.select(); try { await navigator.clipboard.writeText(text); } catch { document.execCommand("copy"); } toast(t("uml_copied", { what: title })); } });
      return el("div", { class: "uml-textblock" }, el("div", { class: "uml-texthead" }, el("span", { text: title }), copy), ta);
    };
    dialog({ title: t("uml_text_title"), text: t("uml_text_note"), extra: el("div", {}, block("Mermaid", umlMermaid(mdl)), block("PlantUML", umlPlantuml(mdl))), ok: t("close"), cancel: false });
  };
  const btn = (label, title, act) => el("button", { class: "btn sm", type: "button", title, text: label, onclick: act });
  const applyZoom = () => {
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    if (svgEl && L) { svgEl.style.width = Math.round(L.W * zoom) + "px"; svgEl.style.height = Math.round(L.H * zoom) + "px"; }
  };
  const setZoom = (z) => { zoom = Math.min(3, Math.max(0.2, z)); applyZoom(); };
  const fit = () => { if (L) setZoom(Math.min(1.5, (canvas.clientWidth - 24) / L.W, (canvas.clientHeight - 24) / L.H)); };
  const bar = el("div", { class: "uml-bar" },
    el("span", { class: "uml-title", text: t("uml") }),
    toggle("members", t("uml_members")), toggle("uses", t("uml_uses")), libToggle,
    el("span", { class: "grow" }),
    btn("−", t("uml_zoom_out"), () => setZoom(zoom / 1.2)), zoomLabel, btn("+", t("uml_zoom_in"), () => setZoom(zoom * 1.2)),
    btn(t("uml_fit"), t("uml_fit_title"), fit),
    el("span", { class: "tsep" }),
    btn("SVG", t("uml_svg_title"), exportSvg), btn("PNG", t("uml_png_title"), exportPng), btn(t("uml_text"), t("uml_text_title"), exportText));
  pane.append(bar, canvas);
  $("editors").append(pane);

  // a box or a member: its definition in the code
  canvas.addEventListener("click", (e) => {
    const g = e.target.closest?.("g.hit");
    if (!g) return;
    const line = +(e.target.closest("[data-line]")?.dataset.line || g.dataset.line);
    gotoLocation(g.dataset.path, line);
  });
  canvas.addEventListener("wheel", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }, { passive: false });

  const measure = (font) => {
    const ctx = el("canvas").getContext("2d");
    ctx.font = `12px ${font}`;
    return ctx.measureText("MMMMMMMMMM").width / 10 || 7.2;
  };
  function render(force) {
    if (!project) return;
    const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const font = getComputedStyle(canvas).fontFamily;
    const key = JSON.stringify([ws, project.files, opts, dark, font]);
    if (!force && key === lastKey) return;
    lastKey = key;
    libToggle.hidden = ws !== "java";
    mdl = umlModel(shownFiles(), ws);
    const shown = mdl.nodes.filter(n => !n.external);
    if (!shown.length) { svgEl = null; L = null; canvas.replaceChildren(el("div", { class: "cls-note uml-empty", text: t(ws === "c" ? "uml_empty_c" : "uml_empty") })); return; }
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    const colors = { bg: v("--bg"), fg: v("--fg"), muted: v("--muted"), rule: v("--rule"), accent: v("--accent"), box: v("--code-bg") };
    L = umlLayout(mdl, { ...opts, library: ws === "java" && opts.library, charW: measure(font), lineH: 17 });
    canvas.innerHTML = umlSvg(L, { colors, font });
    svgEl = canvas.querySelector("svg");
    applyZoom();
  }
  function autoFit() {
    if (fitted || !svgEl || !L || !canvas.clientWidth) return;
    fitted = true;
    zoom = firstZoom(canvas, L.W, L.H);
    applyZoom();
  }
  render(true);
  return {
    pane, lang: null, view: null, getValue: () => "", focus: () => pane.focus({ preventScroll: true }), goto() { }, pos: () => null,
    setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh: () => { render(false); autoFit(); },
  };
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { for (const k of Object.keys(VIEW_TABS)) editors.get(k)?.refresh(); });

// ---------- flowchart of a method ----------
// opened on the method the cursor is in (else the one shown before, else main)
function openFlow() {
  if (!project) return;
  const list = Flow.methods(shownFiles(), ws);
  const ed = editors.get(project.active);
  const at = ed?.view && project.files[project.active] !== undefined ? Flow.methodAt(list, project.active, ed.view.state.selection.main.head) : null;
  if (at) project.flowKey = at.key;
  else if (!list.some(m => m.key === project.flowKey)) project.flowKey = (list.find(m => m.name === "main") || list[0])?.key || "";
  scheduleSave();
  openFile(FLOW_TAB);
  editors.get(FLOW_TAB)?.refresh(true);
}
function makeFlowView() {
  const pane = el("div", { class: "ed-pane uml-pane", tabindex: "-1" });
  const canvas = el("div", { class: "uml-canvas" });
  const sel = el("select", { class: "flow-method", "aria-label": t("flow_method") });
  const opts = { merge: F.pref.get("flow-merge", "1") === "1" };
  let zoom = 1, lastKey = "", L = null, tree = null, cur = null, svgEl = null, list = [], fitted = false;
  const zoomLabel = el("span", { class: "uml-zoom" });
  const mergeBox = Object.assign(el("input", { type: "checkbox" }), { checked: opts.merge });
  mergeBox.addEventListener("change", () => { opts.merge = mergeBox.checked; F.pref.set("flow-merge", opts.merge ? "1" : "0"); render(true); });
  sel.addEventListener("change", () => { project.flowKey = sel.value; scheduleSave(); render(true); });
  const fileBase = () => (project.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "project") + "-" + (cur?.name || "flow");
  const clone = () => { const c = svgEl.cloneNode(true); c.setAttribute("width", L.W); c.setAttribute("height", L.H); c.removeAttribute("style"); return new XMLSerializer().serializeToString(c); };
  const exportSvg = () => { if (svgEl) download(new Blob([clone()], { type: "image/svg+xml" }), fileBase() + ".svg"); };
  const exportPng = () => {
    if (!svgEl) return;
    const url = URL.createObjectURL(new Blob([clone()], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const cv = el("canvas"); cv.width = L.W * 2; cv.height = L.H * 2;
      const ctx = cv.getContext("2d"); ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b && download(b, fileBase() + ".png"), "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t("uml_export_failed"), true); };
    img.src = url;
  };
  const words = () => ({ name: cur?.label, yes: t("flow_yes"), no: t("flow_no"), start: t("flow_start"), end: t("flow_end") });
  const exportText = () => {
    if (!tree) return;
    const block = (title, text) => {
      const ta = el("textarea", { class: "uml-text", readonly: true, spellcheck: "false", rows: "8", "aria-label": title });
      ta.value = text;
      const copy = el("button", { class: "btn plain", type: "button", text: t("copy"), onclick: async () => { ta.select(); try { await navigator.clipboard.writeText(text); } catch { document.execCommand("copy"); } toast(t("uml_copied", { what: title })); } });
      return el("div", { class: "uml-textblock" }, el("div", { class: "uml-texthead" }, el("span", { text: title }), copy), ta);
    };
    dialog({ title: t("flow_text_title"), text: t("uml_text_note"), extra: el("div", {}, block("Mermaid", Flow.mermaid(tree, words())), block("PlantUML", Flow.plantuml(tree, words()))), ok: t("close"), cancel: false });
  };
  const btn = (label, title, act) => el("button", { class: "btn sm", type: "button", title, text: label, onclick: act });
  const applyZoom = () => {
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    if (svgEl && L) { svgEl.style.width = Math.round(L.W * zoom) + "px"; svgEl.style.height = Math.round(L.H * zoom) + "px"; }
  };
  const setZoom = (z) => { zoom = Math.min(3, Math.max(0.2, z)); applyZoom(); };
  const fit = () => { if (L) setZoom(Math.min(1.5, (canvas.clientWidth - 24) / L.W, (canvas.clientHeight - 24) / L.H)); };
  const bar = el("div", { class: "uml-bar" },
    el("span", { class: "uml-title", text: t("flow_tab") }), sel,
    el("label", { class: "uml-opt" }, mergeBox, t("flow_merge")),
    el("span", { class: "grow" }),
    btn("−", t("uml_zoom_out"), () => setZoom(zoom / 1.2)), zoomLabel, btn("+", t("uml_zoom_in"), () => setZoom(zoom * 1.2)),
    btn(t("uml_fit"), t("uml_fit_title"), fit),
    el("span", { class: "tsep" }),
    btn("SVG", t("uml_svg_title"), exportSvg), btn("PNG", t("uml_png_title"), exportPng), btn(t("uml_text"), t("flow_text_title"), exportText));
  pane.append(bar, canvas);
  $("editors").append(pane);
  // a step: its line in the code; a call of a project method: that method's flowchart
  canvas.addEventListener("click", (e) => {
    const g = e.target.closest?.("g.hit");
    if (!g || !cur) return;
    if (g.dataset.target && !e.altKey) {
      const target = list.find(m => m.name === g.dataset.target && m.cls === cur.cls) || list.find(m => m.name === g.dataset.target);
      if (target) { project.flowKey = target.key; scheduleSave(); render(true); return; }
    }
    const line = +g.dataset.line;
    if (line) gotoLocation(cur.path, line);
  });
  canvas.addEventListener("wheel", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }, { passive: false });
  function render(force) {
    if (!project) return;
    const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const font = getComputedStyle(canvas).fontFamily;
    const key = JSON.stringify([ws, project.files, project.flowKey, opts, dark, font, ui]);
    if (!force && key === lastKey) return;
    lastKey = key;
    list = Flow.methods(shownFiles(), ws);
    sel.replaceChildren(...list.map(m => el("option", { value: m.key, text: m.label })));
    // the method shown: the chosen one, else the same name in the same file/class, else main
    cur = list.find(m => m.key === project.flowKey);
    if (!cur && project.flowKey) { const [p, rest] = project.flowKey.split("#"); const nm = (rest || "").replace(/[(@].*$/, ""); cur = list.find(m => m.path === p && m.name === nm); }
    cur ||= list.find(m => m.name === "main") || list[0] || null;
    if (!cur) { svgEl = null; L = null; tree = null; canvas.replaceChildren(el("div", { class: "cls-note uml-empty", text: t(ws === "c" ? "flow_empty_c" : "flow_empty") })); return; }
    sel.value = cur.key;
    const names = new Set(list.map(m => m.name));
    tree = Flow.parse(project.files[cur.path], ws, cur, names);
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    const colors = { bg: v("--bg"), fg: v("--fg"), muted: v("--muted"), accent: v("--accent"), box: v("--code-bg"), fail: v("--fail"), dec: v("--accent-bg"), io: v("--pass-bg") };
    const ctx = el("canvas").getContext("2d"); ctx.font = `12px ${font}`;
    const charW = ctx.measureText("MMMMMMMMMM").width / 10 || 7.2;
    const endLine = project.files[cur.path].slice(0, cur.close).split("\n").length;
    L = Flow.layout(tree, { charW, lineH: 16, merge: opts.merge, yes: t("flow_yes"), no: t("flow_no"), startLabel: `${t("flow_start")}: ${cur.name}`, endLabel: t("flow_end"), line: cur.line, endLine });
    canvas.innerHTML = Flow.svg(L, { colors, font });
    svgEl = canvas.querySelector("svg");
    applyZoom();
  }
  function autoFit() {
    if (fitted || !svgEl || !L || !canvas.clientWidth) return;
    fitted = true;
    zoom = firstZoom(canvas, L.W, L.H);
    applyZoom();
  }
  render(true);
  return {
    pane, lang: null, view: null, getValue: () => "", focus: () => pane.focus({ preventScroll: true }), goto() { }, pos: () => null,
    setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh: (force) => { render(!!force); autoFit(); },
  };
}

// ---------- more diagrams: sequence, call graph, packages ----------
function diagramItems() {
  return [
    { label: t("uml_tab"), act: () => openFile(UML_TAB) },
    { label: t("flow_open"), act: openFlow },
    { label: t("seq_open"), act: () => openAtCursor(SEQ_TAB, "seqKey") },
    { label: t("calls_tab"), act: () => openFile(CALLS_TAB) },
    { label: t("pkg_tab"), act: () => openFile(PKG_TAB) },
  ];
}
// a diagram of one method, opened on the method the cursor is in (else the one shown before, else main)
function openAtCursor(tab, prop) {
  if (!project) return;
  const list = Flow.methods(shownFiles(), ws);
  const ed = editors.get(project.active);
  const at = ed?.view && project.files[project.active] !== undefined ? Flow.methodAt(list, project.active, ed.view.state.selection.main.head) : null;
  if (at) project[prop] = at.key;
  else if (!list.some(m => m.key === project[prop])) project[prop] = (list.find(m => m.name === "main") || list[0])?.key || "";
  scheduleSave();
  openFile(tab);
  editors.get(tab)?.refresh(true);
}
const diagramColors = () => {
  const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
  return { bg: v("--bg"), fg: v("--fg"), muted: v("--muted"), rule: v("--rule"), accent: v("--accent"), box: v("--code-bg"), fail: v("--fail") };
};
const isDark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
const methodOptions = (list) => list.map(m => el("option", { value: m.key, text: m.label }));
// the analysis of the project (methods, calls), shared by the diagrams until the code changes
let analysisCache = { key: "", value: null };
async function projectAnalysis() {
  let lib = null;
  if (ws === "java") { try { lib = await library(releaseOf(project) || 25); } catch { lib = null; } }
  const key = JSON.stringify([ws, project.files, releaseOf(project)]);
  if (analysisCache.key !== key) analysisCache = { key, value: Calls.analysis(shownFiles(), ws, lib) };
  return analysisCache.value;
}

// One diagram tab: a bar (title, the diagram's own controls, zoom, fit, export) and the drawing.
// spec: {title, controls: () => [elements], keyOf: () => any, build: async () => ({svg, W, H, mermaid, plantuml, name} | {empty}), onClick(event, el)}
function makeGraphView(spec) {
  const pane = el("div", { class: "ed-pane uml-pane", tabindex: "-1" });
  const canvas = el("div", { class: "uml-canvas" });
  let zoom = 1, lastKey = "", res = null, svgEl = null, seq = 0, fitted = false;
  const zoomLabel = el("span", { class: "uml-zoom" });
  const fileBase = () => (project.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "project") + "-" + (res?.name || "diagram");
  const clone = () => { const c = svgEl.cloneNode(true); c.setAttribute("width", res.W); c.setAttribute("height", res.H); c.removeAttribute("style"); return new XMLSerializer().serializeToString(c); };
  const exportSvg = () => { if (svgEl) download(new Blob([clone()], { type: "image/svg+xml" }), fileBase() + ".svg"); };
  const exportPng = () => {
    if (!svgEl) return;
    const url = URL.createObjectURL(new Blob([clone()], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const cv = el("canvas"); cv.width = res.W * 2; cv.height = res.H * 2;
      const ctx = cv.getContext("2d"); ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      cv.toBlob((b) => b && download(b, fileBase() + ".png"), "image/png");
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t("uml_export_failed"), true); };
    img.src = url;
  };
  const exportText = () => {
    if (!res?.mermaid) return;
    const block = (title, text) => {
      const ta = el("textarea", { class: "uml-text", readonly: true, spellcheck: "false", rows: "8", "aria-label": title });
      ta.value = text;
      const copy = el("button", { class: "btn plain", type: "button", text: t("copy"), onclick: async () => { ta.select(); try { await navigator.clipboard.writeText(text); } catch { document.execCommand("copy"); } toast(t("uml_copied", { what: title })); } });
      return el("div", { class: "uml-textblock" }, el("div", { class: "uml-texthead" }, el("span", { text: title }), copy), ta);
    };
    dialog({ title: t("diagram_text_title"), text: t("uml_text_note"), extra: el("div", {}, block("Mermaid", res.mermaid), block("PlantUML", res.plantuml)), ok: t("close"), cancel: false });
  };
  const btn = (label, title, act) => el("button", { class: "btn sm", type: "button", title, text: label, onclick: act });
  const applyZoom = () => {
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    if (svgEl && res) { svgEl.style.width = Math.round(res.W * zoom) + "px"; svgEl.style.height = Math.round(res.H * zoom) + "px"; }
  };
  const setZoom = (z) => { zoom = Math.min(3, Math.max(0.2, z)); applyZoom(); };
  const fit = () => { if (res?.W) setZoom(Math.min(1.5, (canvas.clientWidth - 24) / res.W, (canvas.clientHeight - 24) / res.H)); };
  const controls = el("span", { class: "uml-controls" });
  const bar = el("div", { class: "uml-bar" },
    el("span", { class: "uml-title", text: spec.title() }), controls,
    el("span", { class: "grow" }),
    btn("−", t("uml_zoom_out"), () => setZoom(zoom / 1.2)), zoomLabel, btn("+", t("uml_zoom_in"), () => setZoom(zoom * 1.2)),
    btn(t("uml_fit"), t("uml_fit_title"), fit),
    el("span", { class: "tsep" }),
    btn("SVG", t("uml_svg_title"), exportSvg), btn("PNG", t("uml_png_title"), exportPng), btn(t("uml_text"), t("diagram_text_title"), exportText));
  pane.append(bar, canvas);
  $("editors").append(pane);
  canvas.addEventListener("click", (e) => spec.onClick?.(e));
  canvas.addEventListener("wheel", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }, { passive: false });
  async function render(force) {
    if (!project) return;
    const font = getComputedStyle(canvas).fontFamily;
    const key = JSON.stringify([ws, project.files, isDark(), font, ui, releaseOf(project), spec.keyOf()]);
    if (!force && key === lastKey) return;
    lastKey = key;
    const my = ++seq;
    controls.replaceChildren(...spec.controls());
    const ctx = el("canvas").getContext("2d"); ctx.font = `12px ${font}`;
    const charW = ctx.measureText("MMMMMMMMMM").width / 10 || 7.2;
    let r;
    try { r = await spec.build({ font, charW, colors: diagramColors() }); } catch (e) { r = { empty: String(e?.message || e) }; }
    if (my !== seq) return;
    if (r.empty) { res = null; svgEl = null; canvas.replaceChildren(el("div", { class: "cls-note uml-empty", text: r.empty })); return; }
    res = r;
    canvas.innerHTML = r.svg;
    svgEl = canvas.querySelector("svg");
    // the drawing's own size (it may have room above for a package's tab)
    res.W = +svgEl.getAttribute("width") || r.W; res.H = +svgEl.getAttribute("height") || r.H;
    applyZoom();
    autoFit();
  }
  function autoFit() {
    if (fitted || !svgEl || !res?.W || !canvas.clientWidth) return;
    fitted = true;
    zoom = firstZoom(canvas, res.W, res.H);
    applyZoom();
  }
  render(true);
  return {
    pane, lang: null, view: null, getValue: () => "", focus: () => pane.focus({ preventScroll: true }), goto() { }, pos: () => null,
    setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh: (force) => { render(!!force); autoFit(); },
  };
}
// a click on a drawn element with data-path / data-line: that place in the code
function clickToCode(e) {
  const hit = e.target.closest?.("[data-line]");
  const g = e.target.closest?.("[data-path]");
  if (!g) return;
  const line = +(hit?.dataset.line || g.dataset.line);
  const path = e.target.closest?.("[data-path]")?.dataset.path;
  if (path && project.files[path] !== undefined && line) gotoLocation(path, line);
}
const prefSelect = (pref, def, options, onChange, label) => {
  const sel = el("select", { class: "flow-method", "aria-label": label || "" });
  sel.replaceChildren(...options.map(([v, l]) => el("option", { value: v, text: l })));
  // a stored value that is not one of the choices: the default again
  if (!options.some(([v]) => v === F.pref.get(pref, def))) F.pref.set(pref, def);
  sel.value = F.pref.get(pref, def);
  sel.addEventListener("change", () => { F.pref.set(pref, sel.value); onChange(); });
  return sel;
};
const prefCheck = (pref, def, label, onChange) => {
  const cb = Object.assign(el("input", { type: "checkbox" }), { checked: F.pref.get(pref, def) === "1" });
  cb.addEventListener("change", () => { F.pref.set(pref, cb.checked ? "1" : "0"); onChange(); });
  return el("label", { class: "uml-opt" }, cb, label);
};

function makeSeqView() {
  let view;
  const rerender = () => view.refresh(true);
  view = makeGraphView({
    title: () => t("seq_tab"),
    keyOf: () => [project.seqKey, F.pref.get("seq-depth", "3"), F.pref.get("seq-lib", "one")],
    controls: () => {
      const list = Flow.methods(shownFiles(), ws);
      const sel = el("select", { class: "flow-method", "aria-label": t("flow_method") }, ...methodOptions(list));
      sel.value = project.seqKey;
      sel.addEventListener("change", () => { project.seqKey = sel.value; scheduleSave(); rerender(); });
      return [sel,
        el("label", { class: "uml-opt" }, t("seq_depth"), prefSelect("seq-depth", "3", ["1", "2", "3", "4", "5"].map(v => [v, v]), rerender, t("seq_depth"))),
        el("label", { class: "uml-opt" }, t("seq_lib"), prefSelect("seq-lib", "one", [["one", t("seq_lib_one")], ["separate", t("seq_lib_sep")], ["hide", t("seq_lib_hide")]], rerender, t("seq_lib")))];
    },
    build: async ({ font, charW, colors }) => {
      const A = await projectAnalysis();
      if (!A.methods.length) return { empty: t(ws === "c" ? "flow_empty_c" : "flow_empty") };
      if (!A.methods.some(m => m.key === project.seqKey)) project.seqKey = (A.methods.find(m => m.name === "main") || A.methods[0]).key;
      const S = Seq.sequence(A, project.seqKey, { depth: Math.min(5, Math.max(1, +F.pref.get("seq-depth", "3") || 3)), library: F.pref.get("seq-lib", "one"), labels: { library: t(ws === "c" ? "seq_lib_c" : "seq_lib_java"), else: "else" } });
      if (!S) return { empty: t("flow_empty") };
      S.truncatedLabel = t("seq_truncated");
      const out = Seq.svg(S, { colors, font, charW });
      const m = A.methods.find(x => x.key === project.seqKey);
      return { ...out, mermaid: Seq.mermaid(S), plantuml: Seq.plantuml(S), name: m?.name || "sequence" };
    },
    onClick: clickToCode,
  });
  return view;
}
function makeCallsView() {
  let view;
  const rerender = () => view.refresh(true);
  view = makeGraphView({
    title: () => t("calls_tab"),
    keyOf: () => [project.callsKey || ""],
    controls: () => {
      const list = Flow.methods(shownFiles(), ws);
      const sel = el("select", { class: "flow-method", "aria-label": t("calls_scope") }, el("option", { value: "", text: t("calls_all") }), ...list.map(m => el("option", { value: m.key, text: t("calls_from", { name: m.label }) })));
      sel.value = list.some(m => m.key === project.callsKey) ? project.callsKey : "";
      sel.addEventListener("change", () => { project.callsKey = sel.value; scheduleSave(); rerender(); });
      return [sel, el("span", { class: "uml-legend", text: t("calls_legend") })];
    },
    build: async ({ font, charW, colors }) => {
      const A = await projectAnalysis();
      if (!A.methods.length) return { empty: t(ws === "c" ? "flow_empty_c" : "flow_empty") };
      const scope = A.methods.some(m => m.key === project.callsKey) ? project.callsKey : null;
      const g = Calls.callGraph(A, { scope, labels: { entry: t("calls_entry"), recursion: t("calls_recursion") } });
      const L = umlLayout(g, { members: false, library: true, uses: true, charW, lineH: 17 });
      return { svg: umlSvg(L, { colors, font, labels: { [t("calls_entry")]: t("calls_entry") } }), W: L.W, H: L.H, mermaid: Calls.graphMermaid(g), plantuml: Calls.graphPlantuml(g), name: "calls" };
    },
    onClick: clickToCode,
  });
  return view;
}
function makePkgView() {
  let view;
  const rerender = () => view.refresh(true);
  view = makeGraphView({
    title: () => t("pkg_tab"),
    keyOf: () => [F.pref.get("pkg-lib", "0"), F.pref.get("pkg-members", "1")],
    controls: () => [
      prefCheck("pkg-members", "1", t("pkg_members"), rerender),
      prefCheck("pkg-lib", "0", t(ws === "c" ? "pkg_lib_c" : "pkg_lib"), rerender),
      el("span", { class: "uml-legend", text: t("pkg_legend") })],
    build: async ({ font, charW, colors }) => {
      const A = await projectAnalysis();
      const g = Calls.packages(A, { library: F.pref.get("pkg-lib", "0") === "1", labels: { defaultPkg: t("default_pkg") } });
      if (!g.nodes.length) return { empty: t("uml_empty") };
      const L = umlLayout(g, { members: F.pref.get("pkg-members", "1") === "1", library: true, uses: true, charW, lineH: 17 });
      return { svg: umlSvg(L, { colors, font }), W: L.W, H: L.H, mermaid: Calls.graphMermaid(g), plantuml: Calls.graphPlantuml(g), name: "packages" };
    },
    onClick: clickToCode,
  });
  return view;
}

// ---------- go to definition ----------
// Ctrl/Cmd + click (or F3) on a name: the project's code opens at its declaration; a class of the
// Java library opens as a read-only class view of the chosen version (members, documentation).
const libTargets = new Map();   // class view tab -> the member to show
async function goToDefinition(path, pos) {
  if (!project || isSql() || pos == null || isLibTab(path) || project.files[path] === undefined) return;
  let r = null;
  if (ws === "c") r = resolveC(shownFiles(), path, pos);
  else if (isPython()) {
    // jedi: the project's files and the libraries (numpy, the standard library); else the outline's guess
    const found = await gotoPy({ text: project.files[path], pos, path, files: pySources() }).catch(() => null);
    const target = found?.find((g) => g.path);
    if (target && openPyTarget(target)) return;
    r = resolvePy(shownFiles(), path, pos);
  }
  else {
    let lib = null;
    try { lib = await library(releaseOf(project) || 25); } catch { lib = null; }
    try { r = resolveJava(shownFiles(), path, pos, lib); } catch { r = null; }
  }
  const w = identifierAt(project.files[path], pos);
  if (!r) { if (w) toast(t("def_not_found", { name: w.name })); return; }
  if (r.kind === "source") gotoLocation(r.path, r.line);
  else if (r.kind === "cdoc") window.open(`https://en.cppreference.com/mwiki/index.php?search=${encodeURIComponent(r.name)}`, "_blank", "noopener");
  else if (r.kind === "lib") {
    openLibTab(r.cls, r.member || null);
    if (r.member?.gap) toast(t("gap_member", { name: r.member.name === "<init>" ? libTabName("x/" + r.cls) : r.member.name, v: releaseOf(project) || 25 }));
  }
}
// a place jedi found: a file of the project opens at it; a library's file opens read-only. false: nowhere to go
const pyLibLines = new Map();   // library tab -> the line to show
function openPyTarget(target) {
  const own = PY_ROOT + "/";
  if (target.path.startsWith(own)) {
    const rel = target.path.slice(own.length);
    if (project.files[rel] === undefined) return false;
    gotoLocation(rel, target.line);
    return true;
  }
  const tab = "pylib:" + target.path;
  pyLibLines.set(tab, target.line);
  const ed = editors.get(tab);
  openFile(tab);
  ed?.goto(target.line);
  return true;
}
function makePyLibView(path) {
  const pane = el("div", { class: "ed-pane" });
  $("editors").append(pane);
  const ed = createEditor(pane, { doc: t("py_src_loading"), language: "py", readOnly: true, indent: 4, ariaLabel: pyLibName(path),
    labels: { syntax: t("syntax"), syntaxSource: t("src_syntax"), compilerSource: t("src_compiler") } });
  let loaded = false;
  const goto = (line) => {
    if (!loaded || !(line > 0)) return;
    const doc = ed.view.state.doc, ln = doc.line(Math.max(1, Math.min(line, doc.lines)));
    ed.view.dispatch({ selection: { anchor: ln.from, head: ln.to }, effects: ed.view.constructor.scrollIntoView(ln.from, { y: "center" }) });
  };
  pySourceOf(path.slice(6)).then((text) => {
    ed.setValue(text ?? t("py_src_missing"));
    loaded = text != null;
    goto(pyLibLines.get(path));
  });
  return {
    pane, lang: null, view: ed.view, getValue: () => "", focus: ed.focus, goto, pos: () => null,
    setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh() { },
  };
}
function openLibTab(internal, member) {
  const path = "jdk:" + internal;
  libTargets.set(path, member);
  const ed = editors.get(path);
  openFile(path);
  ed?.highlight?.(member);
}

function makeClassView(path) {
  const pane = el("div", { class: "ed-pane cls-pane", tabindex: "-1" });
  $("editors").append(pane);
  const internal = path.slice(4), release = releaseOf(project) || 25;
  const box = el("div", { class: "cls-view" }, el("div", { class: "cls-note", text: t("cls_loading") }));
  pane.append(box);
  const view = {
    pane, lang: null, view: null, getValue: () => "", focus: () => pane.focus({ preventScroll: true }), goto() { }, pos: () => null,
    setDiags() { }, errorCount: () => 0, destroy: () => pane.remove(), refresh() { },
    highlight(member) {
      for (const r of box.querySelectorAll(".mrow.hit")) r.classList.remove("hit");
      if (!member) { pane.scrollTop = 0; return; }
      const rows = [...box.querySelectorAll(".mrow")];
      const arity = (r) => +r.dataset.arity;
      const row = (member.desc && rows.find(r => r.dataset.name === member.name && r.dataset.desc === member.desc))
        || rows.find(r => r.dataset.name === member.name && r.dataset.kind === (member.call ? "m" : "f") && (member.args === undefined || arity(r) === member.args))
        || rows.find(r => r.dataset.name === member.name);
      if (row) { row.classList.add("hit"); row.scrollIntoView({ block: "center" }); }
    },
  };
  library(release).then((lib) => {
    renderClassView(box, lib, internal, release);
    view.highlight(libTargets.get(path));
  }, (e) => { box.replaceChildren(el("div", { class: "cls-note", text: String(e?.message || e) })); });
  return view;
}

function renderClassView(box, lib, internal, release) {
  box.replaceChildren();
  const dotted = internal.replace(/[/$]/g, ".");
  const c = lib.cls(internal);
  const docLink = (cls, member, label) => el("a", { class: label ? "cls-docs" : "mdoc", href: docUrl(release, cls, member), target: "_blank", rel: "noopener", title: t("doc_open") }, label || "↗");
  if (!c) {
    const pseudo = { name: internal, simple: libTabName(internal) };
    box.append(el("div", { class: "cls-pkg", text: dotted.slice(0, dotted.lastIndexOf(".")) }),
      el("h2", { class: "cls-decl" }, el("span", { class: "cls-name", text: pseudo.simple })),
      el("p", { class: "cls-note", text: lib.isGapClass(internal) ? t("cls_gap_class", { name: dotted, v: release }) : t("cls_missing", { name: dotted, v: release }) }),
      el("div", { class: "cls-meta" }, docLink(pseudo, null, t("cls_docs", { v: release }))));
    return;
  }
  // a type as code: class names that the library has are links to their class view
  const code = (parts) => {
    const out = el("span", { class: "sig" });
    for (const p of parts) {
      if (p.ref && lib.has(p.ref) && p.ref !== internal) {
        const a = el("a", { class: "tref tok-typeName", href: "#", text: p.text, title: p.ref.replace(/[/$]/g, ".") });
        a.addEventListener("click", (e) => { e.preventDefault(); openLibTab(p.ref, null); });
        out.append(a);
      } else out.append(el("span", { class: p.ref ? "tok-typeName" : p.kw ? "tok-keyword" : null, text: p.text }));
    }
    return out;
  };
  const kw = (words) => (words.length ? [{ text: words.join(" ") + " ", kw: true }] : []);
  // the declaration
  const g = c.generic;
  const decl = [...kw([...modifiers(c.flags, { iface: c.isInterface }).filter(m => !(c.isInterface && m === "abstract")), c.kind])];
  const supers = [];
  if (c.kind === "class" || c.kind === "record") {
    const sup = g ? g.superclass : c.superName && { cls: c.superName, args: [] };
    if (sup && sup.cls !== "java/lang/Object" && sup.cls !== "java/lang/Record") supers.push([{ text: "extends ", kw: true }, ...typeParts(sup)]);
  }
  const ifaces = g ? g.interfaces : c.interfaces.map(i => ({ cls: i, args: [] }));
  if (ifaces.length && c.kind !== "@interface") {
    const parts = [{ text: (c.isInterface ? "extends " : "implements "), kw: true }];
    ifaces.forEach((t2, i) => { if (i) parts.push({ text: ", " }); typeParts(t2, parts); });
    supers.push(parts);
  }
  box.append(
    el("div", { class: "cls-pkg", text: c.pkg }),
    el("h2", { class: "cls-decl" }, code(decl), el("span", { class: "cls-name", text: c.simple }), code(typeParamParts(g?.typeParams))),
    ...supers.map(p => el("div", { class: "cls-super" }, code(p))),
    el("div", { class: "cls-meta" }, el("span", { class: "cls-ver", text: `Java ${release}` }), docLink(c, null, t("cls_docs", { v: release }))),
    el("p", { class: "cls-note", text: t("cls_note", { v: release }) }));
  // members
  const memberRow = (m, gap) => {
    const parts = [];
    if (!gap) parts.push(...kw(modifiers(m.flags, { iface: c.isInterface }).filter(w => !(c.isInterface && (w === "abstract" || w === "public")))));
    if (m.kind === "field") parts.push(...typeParts(m.type), { text: " " });
    else {
      if (m.typeParams?.length) parts.push(...typeParamParts(m.typeParams), { text: " " });
      if (!m.ctor) parts.push(...typeParts(m.ret), { text: " " });
    }
    const row = el("div", { class: "mrow" + (gap ? " gap" : ""), "data-name": m.name, "data-desc": m.desc || "", "data-kind": m.kind === "field" ? "f" : "m", "data-arity": String(m.params ? m.params.length : -1) });
    row.append(code(parts), el("span", { class: "mname", text: m.ctor ? c.simple.replace(/^.*\./, "") : m.name }));
    if (m.kind !== "field") {
      const ps = [{ text: "(" }];
      m.params.forEach((p, i) => {
        if (i) ps.push({ text: ", " });
        const tp = typeParts(p);
        if (m.varargs && i === m.params.length - 1 && tp[tp.length - 1]?.text === "[]") tp[tp.length - 1] = { text: "..." };
        ps.push(...tp);
      });
      ps.push({ text: ")" });
      row.append(code(ps));
    }
    row.append(docLink(c, m));
    return row;
  };
  const section = (title, list, gap = false) => {
    if (!list.length) return;
    box.append(el("h3", { class: "cls-sec" + (gap ? " gap" : ""), text: title }));
    if (gap) box.append(el("p", { class: "cls-note", text: t("cls_gaps_note") }));
    for (const m of list) box.append(memberRow(m, gap));
  };
  const byName = (a, b) => a.name.localeCompare(b.name) || (a.params?.length || 0) - (b.params?.length || 0);
  const nested = c.nested.filter(n => lib.has(n));
  if (nested.length) {
    box.append(el("h3", { class: "cls-sec", text: t("cls_nested") }));
    for (const n of nested) box.append(el("div", { class: "mrow" }, code([{ text: n.slice(n.lastIndexOf("/") + 1).replace(/\$/g, "."), ref: n }])));
  }
  section(t("cls_fields"), [...c.fields].sort((a, b) => (b.flags & 8) - (a.flags & 8) || a.name.localeCompare(b.name)));
  section(t("cls_ctors"), c.methods.filter(m => m.ctor && !c.isInterface));
  section(t("cls_methods"), c.methods.filter(m => !m.ctor).sort(byName));
  const gaps = lib.gapMembers(internal);
  section(t("cls_gaps", { v: release, n: gaps.length }), gaps.sort(byName), true);
}

// the underline under a name while Ctrl/Cmd is held, as a link
const linkHint = el("div", { class: "def-hint", hidden: true });
$("editors").append(linkHint);
const modKey = (e) => (isMac ? e.metaKey : e.ctrlKey);
let lastMouse = null;
function hideLinkHint() { linkHint.hidden = true; $("editors").classList.remove("linking"); }
function showLinkHint(e) {
  const ed = editors.get(project?.active);
  if (!e || !modKey(e) || !ed?.view || !(e.target instanceof Element) || !e.target.closest(".cm-content") || project.files[project.active] === undefined) { hideLinkHint(); return; }
  const pos = ed.view.posAtCoords({ x: e.clientX, y: e.clientY });
  const w = pos == null ? null : identifierAt(project.files[project.active], pos);
  if (!w) { hideLinkHint(); return; }
  const a = ed.view.coordsAtPos(w.from), b = ed.view.coordsAtPos(w.to), box = $("editors").getBoundingClientRect();
  if (!a || !b || Math.abs(a.bottom - b.bottom) > 2) { hideLinkHint(); return; }
  Object.assign(linkHint.style, { left: `${a.left - box.left}px`, top: `${a.bottom - box.top - 1}px`, width: `${b.left - a.left}px` });
  linkHint.hidden = false;
  $("editors").classList.add("linking");
}
$("editors").addEventListener("mousemove", (e) => { lastMouse = e; showLinkHint(e); });
$("editors").addEventListener("mouseleave", () => { lastMouse = null; hideLinkHint(); });
addEventListener("keydown", (e) => { if ((e.key === "Meta" || e.key === "Control") && lastMouse) showLinkHint({ clientX: lastMouse.clientX, clientY: lastMouse.clientY, target: lastMouse.target, metaKey: true, ctrlKey: true }); });
addEventListener("keyup", (e) => { if (e.key === "Meta" || e.key === "Control") hideLinkHint(); });
addEventListener("blur", hideLinkHint);
// capture phase: before the editor, which would add a cursor on Ctrl/Cmd + click
$("editors").addEventListener("mousedown", (e) => {
  if (!modKey(e) || e.button !== 0 || e.shiftKey || e.altKey) return;
  const ed = editors.get(project?.active);
  if (!ed?.view || !(e.target instanceof Element) || !e.target.closest(".cm-content")) return;
  const pos = ed.view.posAtCoords({ x: e.clientX, y: e.clientY });
  if (pos == null) return;
  e.preventDefault(); e.stopPropagation();
  hideLinkHint();
  goToDefinition(project.active, pos);
}, true);

// ---------- formatting ----------
const canFormat = (lang) => lang === "java" || lang === "c" || WEB_FORMAT.has(lang);
async function formatActive() {
  const path = project?.active, ed = path && editors.get(path);
  if (!ed || !canFormat(ed.lang) || !ed.replaceAll) return;
  if (ed.errorCount() > 0 && !(await confirmBox(t("format"), t("format_errors"), t("format"), false))) return;
  try {
    const before = ed.getValue();
    // Java and C: clang-format; the web's and data files: Prettier (a file of its own, loaded the first time)
    const formatted = WEB_FORMAT.has(ed.lang)
      ? await (await import("/runtime/vendor/editor/format-web.js")).formatWeb(before, ed.lang)
      : await (await import("/runtime/vendor/editor/format.js")).formatCode(before, ed.lang, baseName(path));
    // both indent by 4 spaces: the chosen indentation instead
    const out = reindent(formatted, 4);
    if (out !== before && project.active === path) ed.replaceAll(out);
  } catch (e) { toast(t("format_failed", { msg: e.message || e }), true); }
}

// ---------- outline ----------
let outlineTimer = null;
function scheduleOutline() { clearTimeout(outlineTimer); outlineTimer = setTimeout(renderOutline, 350); }
const KIND_BADGE = { class: "C", interface: "I", enum: "E", record: "R", struct: "S", "sql-table": "T", "sql-view": "V", "sql-index": "X", "sql-trigger": "G" };
function renderOutline() {
  const box = $("outline");
  if (!view.outline || !project) return;
  box.replaceChildren();
  const path = project.active;
  if (!path) { box.append(el("div", { class: "onone", text: t("outline_nofile") })); return; }
  const nbFile = isPython() && isNotebook(path);
  if (!nbFile && !isCode(path, ws)) { box.append(el("div", { class: "onone", text: isLibTab(path) ? t("outline_lib") : path === UML_TAB ? t("outline_uml") : path === FLOW_TAB ? t("outline_flow") : VIEW_TABS[path] ? t("outline_diagram") : t("outline_none") })); return; }
  let items = [];
  try { items = nbFile ? notebookOutline(project.files[path]) : isSql() ? S.sqlOutline(project.files[path]) : isPython() ? pyOutline(project.files[path]) : outlineOf(project.files[path], ws); } catch { items = []; }
  if (!items.length) { box.append(el("div", { class: "onone", text: t(nbFile ? "outline_nb" : isSql() ? "outline_sql" : "outline_empty") })); return; }
  const walk = (list, depth) => {
    for (const n of list) {
      const isType = !!KIND_BADGE[n.kind];
      const icon = isType ? el("span", { class: "oicon t " + n.kind, text: KIND_BADGE[n.kind] })
        : el("span", { class: `oicon m ${n.kind} v-${n.vis || "public"}` });
      const detail = n.kind === "method" || n.kind === "ctor" || n.kind === "function" ? n.detail : "";
      const ret = n.ret && n.kind !== "ctor" ? ` : ${n.ret}` : "";
      const row = el("button", { class: "orow" + (n.isStatic ? " static" : ""), style: `--depth:${depth}`, title: `${n.name}${detail}${ret}` },
        icon, el("span", { class: "oname", text: n.name }), detail ? el("span", { class: "odetail", text: detail }) : null, ret ? el("span", { class: "oret", text: ret }) : null);
      row.addEventListener("click", () => { editors.get(path)?.goto(n.line); });
      box.append(row);
      if (n.children?.length) walk(n.children, depth + 1);
    }
  };
  walk(items, 0);
}
function setOutline(on) {
  view.outline = on; F.pref.set("show-outline", on ? "1" : "0");
  $("ide").classList.toggle("no-outline", !on);
  $("tbOutline").setAttribute("aria-pressed", String(on));
  renderOutline();
  editors.get(project?.active)?.refresh();
}
$("tbOutline").addEventListener("click", () => setOutline(!view.outline));
$("tbUml").addEventListener("click", () => { const b = $("tbUml"); if (popState?.owner === b) closePopup(); else openPopup(diagramItems(), { rect: b.getBoundingClientRect(), owner: b }); });
$("outlineCloseBtn").addEventListener("click", () => setOutline(false));

// ---------- status bar ----------
function updatePos() {
  const ed = project?.active && editors.get(project.active);
  const p = ed?.pos?.();
  $("sbPos").textContent = p ? t("sb_pos", p) : "";
  $("sbLocale").hidden = ws !== "java";
  $("sbLocale").textContent = ws === "java" ? chosenLocale() : "";
  $("sbLocale").title = t("locale_title");
}
let posQueued = false;
const queuePos = () => { if (posQueued) return; posQueued = true; requestAnimationFrame(() => { posQueued = false; updatePos(); }); };
document.addEventListener("selectionchange", queuePos);
$("editors").addEventListener("keyup", queuePos);
$("editors").addEventListener("pointerup", queuePos);
$("sbProblems").addEventListener("click", () => showPanelTab("problems"));
$("sbLocale").addEventListener("click", () => { showPanelTab("console"); $("localeSel").focus(); });
// Ln/Col: the editor's go-to-line box
$("sbPos").addEventListener("click", () => { if (editors.get(project?.active)?.view) cmKey("g", { alt: true }); });
// Java 25: the project's Java version (as the version box in the toolbar)
$("sbLang").addEventListener("click", () => {
  const b = $("sbLang");
  if (ws !== "java" || !RELEASES.length || !project) return;
  if (popState?.owner === b) { closePopup(); return; }
  const cur = releaseOf(project);
  openPopup(RELEASES.map(r => ({ label: `Java ${r}`, checked: r === cur, radio: true, act: () => { const sel = $("javaVer"); sel.value = String(r); sel.dispatchEvent(new Event("change")); } })), { rect: b.getBoundingClientRect(), owner: b });
});
// Spaces: 4: the editors' indentation, and the active file converted to it
$("sbSpaces").addEventListener("click", () => {
  const b = $("sbSpaces");
  if (popState?.owner === b) { closePopup(); return; }
  const ed = editors.get(project?.active);
  openPopup([{ head: t("indent_head") },
    ...["2", "4", "8"].map(n => ({ label: t("indent_spaces", { n }), checked: indent === n, radio: true, act: () => setIndent(n) })),
    { label: t("indent_tab"), checked: indent === "tab", radio: true, act: () => setIndent("tab") },
    "-",
    { label: t("indent_convert"), disabled: !ed?.replaceAll, act: convertIndent }], { rect: b.getBoundingClientRect(), owner: b });
});
function setIndent(v) {
  indent = v;
  F.pref.set("indent", v);
  for (const ed of editors.values()) ed.setIndent?.(v === "tab" ? "tab" : +v);
  applyTexts();
}
// the indentation a text uses: "tab", or the step of its leading spaces (2, 4 or 8)
function indentOf(text) {
  const leads = text.split("\n").map(l => /^[ \t]*/.exec(l)[0]).filter(x => x && x.length < 80);
  if (leads.some(x => x.startsWith("\t"))) return "tab";
  const sizes = leads.map(x => x.length);
  for (const n of [8, 4, 2]) if (sizes.length && sizes.filter(k => k % n === 0).length >= sizes.length * 0.9) return n;
  return 4;
}
// the text with its indentation (from: "tab" or a number of spaces a level) in the chosen one
function reindent(text, from) {
  const unit = indentStr();
  if ((from === "tab" && indent === "tab") || String(from) === indent) return text;
  return text.split("\n").map((line) => {
    if (from === "tab") { const m = /^\t*/.exec(line)[0]; return m ? unit.repeat(m.length) + line.slice(m.length) : line; }
    const n = /^ */.exec(line)[0].length;
    return n ? unit.repeat(Math.floor(n / from)) + " ".repeat(n % from) + line.slice(n) : line;
  }).join("\n");
}
function convertIndent() {
  const path = project?.active, ed = path && editors.get(path);
  if (!ed?.replaceAll) return;
  const before = ed.getValue(), out = reindent(before, indentOf(before));
  if (out !== before) ed.replaceAll(out);
  toast(t("indent_converted"));
}
// Licenses: the list in the interface's language; a license's text opens in the same window
async function licensesDialog() {
  const { LICENSES } = await import("./licenses.js");
  const L = (x) => (typeof x === "string" ? x : x[ui] || x.tr);
  const box = el("div", { class: "lic" });
  const link = (href, text) => el("a", { href, target: "_blank", rel: "noopener", text });
  function list() {
    const rows = LICENSES.items.map((it) => {
      const name = el("td", {}, L({ tr: it.tr, en: it.en }));
      const more = [it.src ? link(it.src, t("lic_source")) : null, it.notice ? link(it.notice, t("lic_notice")) : null].filter(Boolean);
      if (more.length) name.append(" (", ...more.flatMap((a, i) => (i ? [", ", a] : [a])), ")");
      const lic = it.file ? el("button", { type: "button", class: "linkish", text: L(it.license), onclick: () => text(it) }) : el("span", { text: L(it.license) });
      return el("tr", {}, name, el("td", {}, lic));
    });
    box.replaceChildren(
      ...LICENSES.intro[ui === "en" ? "en" : "tr"].map(p => el("p", { text: p })),
      el("p", {}, link(SOURCE_URL, SOURCE_URL.replace(/^https:\/\//, "")), " · ", link("/licenses/", t("lic_page"))),
      el("table", {}, el("tr", {}, el("th", { text: t("lic_component") }), el("th", { text: t("lic_license") })), ...rows));
  }
  async function text(it) {
    const back = el("button", { type: "button", class: "linkish", text: "← " + t("lic_back"), onclick: list });
    const pre = el("pre", { class: "lic-text", tabindex: "0", text: "…" });
    box.replaceChildren(el("p", {}, back), el("h3", { text: `${L({ tr: it.tr, en: it.en })}: ${L(it.license)}` }), pre);
    back.focus();
    try { const r = await fetch("/licenses/" + it.file); if (!r.ok) throw new Error(); pre.textContent = await r.text(); }
    catch { pre.textContent = t("lic_failed"); }
  }
  list();
  dialog({ title: t("licenses"), extra: box, ok: t("close"), cancel: false });
}
$("sbLicenses").addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // a new tab, as a link
  e.preventDefault();
  licensesDialog();
});
function refreshCompiler() {
  const s = compiler[ws];
  const b = $("sbCompiler");
  b.dataset.s = s === "ready" ? "ready" : s === "failed" ? "error" : "loading";
  $("sbCompilerText").textContent = t((s === "ready" ? "sb_ready" : s === "failed" ? "sb_failed" : "sb_loading") + (isSql() ? "_sql" : isPython() ? "_py" : ""), { lang: LANG_NAME[ws] });
}

// ---------- bottom panel ----------
function showPanelTab(tab) {
  view.ptab = tab; F.pref.set("panel-tab", tab);
  $("panel").dataset.tab = tab;
  for (const b of document.querySelectorAll("[data-ptab]")) b.setAttribute("aria-selected", String(b.dataset.ptab === tab));
  if (!view.panel) setPanel(true);
  if (narrow.matches) setView("output");
  if (tab === "terminal") ensureTerm().then(x => x.focus());
}
for (const b of document.querySelectorAll("[data-ptab]")) b.addEventListener("click", () => showPanelTab(b.dataset.ptab));
function setPanel(on) {
  view.panel = on; F.pref.set("show-panel", on ? "1" : "0");
  $("work").classList.toggle("no-panel", !on);
  editors.get(project?.active)?.refresh();
}
$("panelCloseBtn").addEventListener("click", () => setPanel(false));

// ---------- terminal (terminal.js, loaded when first shown) ----------
let term = null, termLoad = null;
// ?prog=<id>: compiled programs an embedded terminal handed over (embed.js data-program, app/handoff.js),
// put in the terminal's folder; the id stays in the address, so a reload keeps them
let handed = {};
// #x=...: programs an embed carried in its link (app/handoff.js packPrograms; a page with COOP
// same-origin cannot hand them over otherwise). Out of the address at once (it may be hundreds of
// KB), kept as ?prog= ones are, and ?prog=<id> takes its place: a reload works as with those.
const hashPrograms = (async () => {
  const h = new URLSearchParams(location.hash.slice(1));
  const x = h.get("x");
  if (x === null) return;
  h.delete("x");
  history.replaceState(null, "", location.pathname + location.search + (h.toString() ? "#" + h : ""));
  try {
    const H = await import("./handoff.js");
    const progs = await H.unpackPrograms(x);
    if (!progs) return;
    handed = progs;                          // (with no storage, at least in this tab)
    const id = await H.keep(Object.fromEntries(Object.entries(progs).map(([n, b]) => [n, b.buffer])));
    const u = new URL(location.href);
    u.searchParams.set("prog", id);
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  } catch { /* no storage: the programs do not come */ }
})();
const handedReady = (async () => {
  await hashPrograms;
  const id = new URLSearchParams(location.search).get("prog");
  if (!id) { if (term && Object.keys(handed).length) term.reset(); return; }
  try { handed = (await (await import("./handoff.js")).take(id)) || handed; } catch { /* as it is */ }
  if (term && Object.keys(handed).length) term.reset();
})();
// ---------- the terminal's home: every project a folder ----------
// The IDE's terminal sees a home folder ("/", HOME) with every project of every language in it as a
// folder (/cok-sinif, /merhaba-dunya, ...), and starts in the open project's folder: programs written in
// different languages can be joined with pipes and files, as on a computer. What a command changes goes
// back to the project it belongs to (the open one through applyTerminal, the others saved as they are); a
// new folder made at the top is a new project; files right in the home folder are kept on their own
// (F.homeFiles). Hidden files of the other projects stay out of it.
const homeCache = new Map();            // id -> {updated, p}: the other projects, as last read or saved
function homeLayout() {
  // the folder names (F.projectFolders: the same in the preview's addresses)
  const list = F.listProjects();
  const { byFolder, byId } = F.projectFolders(project && !list.some(m => m.id === project.id) ? [...list, { id: project.id, name: project.name }] : list);
  return { byFolder, byId, list };
}
function homeProject(id, meta) {
  if (project && id === project.id) return project;
  const c = homeCache.get(id);
  if (c && (!meta || c.updated === meta.updated)) return c.p;
  const p = F.loadProject(id);
  if (p) homeCache.set(id, { updated: p.updated, p });
  return p;
}
function homeSave(p) {
  try { F.saveProject(p); homeCache.set(p.id, { updated: p.updated, p }); }
  catch { toast(t("save_failed"), true); }
  scheduleFiles();                       // the Files pane shows every project
}
// every project with its folder: [{folder, p}]
function homeAll() {
  const L = homeLayout(), out = [];
  for (const m of L.list) { const p = homeProject(m.id, m); if (p) out.push({ folder: L.byId.get(m.id), p }); }
  if (project && !out.some(x => x.p === project)) out.push({ folder: L.byId.get(project.id), p: project });
  return out;
}
const homeHidden = (p) => (p === project ? [] : p.hidden || []);
// a path of the home: [folder, the path in it] ("" folder: right in the home)
const homeSplit = (path) => { const i = path.indexOf("/"); return i < 0 ? ["", path] : [path.slice(0, i), path.slice(i + 1)]; };
// {path: x} of every project -> {"folder/path": x}, and back
function homeJoin(get) {
  const out = {};
  for (const { folder, p } of homeAll()) { const h = homeHidden(p); for (const [k, v] of Object.entries(get(p) || {})) if (!h.includes(k)) out[folder + "/" + k] = v; }
  return out;
}
function homeGroups(m) {
  const L = homeLayout(), groups = new Map(), root = {};
  for (const [path, v] of Object.entries(m)) {
    const [folder, rest] = homeSplit(path);
    if (!folder) { root[rest] = v; continue; }
    if (!groups.has(folder)) groups.set(folder, {});
    groups.get(folder)[rest] = v;
  }
  return { L, groups, root };
}
const b64 = (b) => { let bin = ""; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(bin); };
const unb64 = (s) => { const bin = atob(s), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
const homeHost = {
  cwd: () => homeLayout().byId.get(project?.id) || "",
  files: () => Object.assign(homeJoin(p => p.files), F.homeFiles.get()),
  dirs: () => {
    const out = [];
    for (const { folder, p } of homeAll()) { out.push(folder); for (const d of p.dirs || []) out.push(folder + "/" + d); }
    return out;
  },
  hidden: () => { const f = homeLayout().byId.get(project.id); return (project.hidden || []).map(x => f + "/" + x); },
  access: () => { const f = homeLayout().byId.get(project.id), out = {}; for (const [k, v] of Object.entries(project.access || {})) out[f + "/" + k] = v; return out; },
  programs: () => { const f = homeLayout().byId.get(project.id), out = {}; for (const [k, v] of Object.entries(handed)) out[f + "/" + k] = v; return out; },
  apply({ set, del, dirs }) {
    const L = homeLayout();
    const cur = L.byId.get(project.id);
    const per = new Map();                 // folder -> {set, del, dirs}
    const g = (f) => { if (!per.has(f)) per.set(f, { set: {}, del: [], dirs: [] }); return per.get(f); };
    const root = F.homeFiles.get();
    let rootChanged = false;
    for (const [path, text] of Object.entries(set)) { const [f, r] = homeSplit(path); if (!f) { root[r] = text; rootChanged = true; } else g(f).set[r] = text; }
    for (const path of del) { const [f, r] = homeSplit(path); if (!f) { if (r in root) { delete root[r]; rootChanged = true; } } else g(f).del.push(r); }
    for (const d of dirs) { const [f, r] = homeSplit(d); g(f || d); if (f && r) g(f).dirs.push(r); }
    if (rootChanged) F.homeFiles.set(root);
    // every project's empty folders are in dirs: one that is not lost them all
    for (const f of L.byFolder.keys()) g(f);
    for (const [f, c] of per) {
      if (f === cur) { applyTerminal(c); continue; }
      const id = L.byFolder.get(f);
      if (!id) {
        // a folder made at the top: a new project (its language: its files', else this workspace's)
        if (!Object.keys(c.set).length && !c.dirs.length && !dirs.includes(f)) continue;
        const files = c.set, lang = F.langOfFiles(files) || ws;
        const np = F.makeProject(f, files, Object.keys(files).sort()[0] || null, lang);
        np.dirs = c.dirs;
        homeSave(np);
        continue;
      }
      const p = homeProject(id);
      if (!p) continue;
      let changed = false;
      for (const [r, text] of Object.entries(c.set)) if (p.files[r] !== text) { p.files[r] = text; changed = true; }
      for (const r of c.del) if (r in p.files) { delete p.files[r]; changed = true; }
      const sorted = (a) => JSON.stringify([...a].sort());
      if (sorted(c.dirs) !== sorted(p.dirs || [])) { p.dirs = c.dirs; changed = true; }
      if (!changed) continue;
      p.open = (p.open || []).filter(x => p.files[x] !== undefined || isViewTab(x));
      if (p.active && p.files[p.active] === undefined && !isViewTab(p.active)) p.active = p.open[0] || null;
      homeSave(p);
    }
  },
  classes: () => homeJoin(p => { const o = {}; for (const [k, v] of Object.entries(p.classes || {})) { try { o[k] = unb64(v); } catch { } } return o; }),
  setClasses(m) {
    const { L, groups } = homeGroups(m);
    for (const { folder, p } of homeAll()) {
      const got = groups.get(folder) || {}, enc = {};
      for (const [k, b] of Object.entries(got)) enc[k] = b64(b);
      if (JSON.stringify(enc) === JSON.stringify(p.classes || {})) continue;
      if (Object.keys(enc).length) p.classes = enc; else delete p.classes;
      if (p === project) scheduleSave(); else homeSave(p);
    }
    void L;
  },
  bins: () => homeJoin(p => Object.fromEntries(S.dbPaths(p).map(x => [x, S.dbBytes(p, x)]))),
  setBins(m) {
    const { groups } = homeGroups(m);
    for (const { folder, p } of homeAll()) {
      const got = groups.get(folder) || {}, keep = {};
      for (const [x, b] of Object.entries(got)) {
        if (!S.setDb({ bins: keep }, x, b)) toast(t("sql_db_big", { name: x, size: S.sizeText(b.length, ui), max: S.sizeText(S.DB_MAX, ui) }), true);
      }
      if (JSON.stringify(keep) === JSON.stringify(p.bins || {})) continue;
      if (Object.keys(keep).length) p.bins = keep; else delete p.bins;
      if (p.sqlDb && !p.bins?.[p.sqlDb]) delete p.sqlDb;
      if (p === project) { scheduleSave(); renderTree(); if (isSql()) fillSqlDb(); } else homeSave(p);
    }
  },
  modes: () => homeJoin(p => p.modes),
  setModes(m) {
    const { groups } = homeGroups(m);
    for (const { folder, p } of homeAll()) {
      const got = groups.get(folder) || {};
      if (JSON.stringify(got) === JSON.stringify(p.modes || {})) continue;
      p.modes = got;
      if (p === project) scheduleSave(); else homeSave(p);
    }
  },
  // open: a file of the open project in the editor; one of another project opens that project first
  openFile(path) {
    const [f, r] = homeSplit(path);
    const L = homeLayout(), id = L.byFolder.get(f);
    if (!id) return;
    if (id === project.id) { openFile(r); return; }
    setTimeout(() => {
      const p = F.loadProject(id);
      if (!p) return;
      if (p.lang !== ws) switchWorkspace(p.lang, { open: false });
      openProject(p);
      if (p.files[r] !== undefined) openFile(r);
    });
  },
};
function ensureTerm() {
  termLoad ||= Promise.all([import("./terminal.js"), projectReady]).then(([M]) => M.ready.then(() => (term = M.createTerminal($("term"), {
    // the home folder of every project (homeHost): the files, folders, class files (kept with each
    // project, base64, out of its files: no tab, not in a share link), database files and chmod bits
    ...homeHost,
    // curl: the preview's addresses (what is saved: the open project first)
    serve: (address, method) => { flushSave(); return serveOnizle(address, method); },
    release: () => releaseOf(project),
    t: (k, v) => t(k, v),
    et: () => engineT(ui),
    explain: (e) => explainException(e, engineT(ui)),
    locale: () => chosenLocale(),
    uiLang: () => ui,
    pref: (k) => F.pref.get(k),
  }))));
  return termLoad;
}
// files that terminal commands made, changed or removed
function applyTerminal({ set, del, dirs }) {
  let any = false;
  for (const [p, text] of Object.entries(set)) {
    project.files[p] = text;
    const ed = editors.get(p);
    if (ed && ed.getValue() !== text) {
      if (ed.replaceAll) ed.replaceAll(text);
      else { ed.destroy(); editors.delete(p); }
    }
    diags.delete(p);
    any = true;
  }
  for (const p of del) {
    delete project.files[p];
    const ed = editors.get(p);
    if (ed) { ed.destroy(); editors.delete(p); }
    diags.delete(p);
    any = true;
  }
  const sorted = (a) => JSON.stringify([...a].sort());
  if (sorted(dirs) !== sorted(project.dirs)) { project.dirs = [...dirs]; any = true; }
  if (!any) return;
  project.open = project.open.filter(x => project.files[x] !== undefined || isViewTab(x));
  if (project.active && project.files[project.active] === undefined && !isViewTab(project.active)) project.active = project.open[0] || null;
  if (project.runTarget && !mainsOf(project.files).some(m => m.cls === project.runTarget)) project.runTarget = "";
  persist();
  renderTree(); renderTabs(); showEditor(project.active); updateMain(); renderProblems();
  scheduleUml(); scheduleOutline();
  if (project.active) scheduleCheck(project.active, 300);
  scheduleSweep(1500);
}

// ---------- console ----------
const out = $("out");
let stick = true;
out.addEventListener("scroll", () => { stick = out.scrollHeight - out.scrollTop - out.clientHeight < 60; });
function scrollOut() { if (stick) out.scrollTop = out.scrollHeight; }
function print(text, cls) {
  const last = out.lastChild;
  if (last && last.nodeType === 1 && last.tagName === "SPAN" && (last.className || "") === (cls || "") && !last.dataset.fixed) last.append(text);
  else { const s = el("span", { class: cls || null }); s.textContent = text; out.append(s); }
  scrollOut();
}
// a library that could not load: no connection (once loaded, the browser keeps it for offline use), or why
const pyLoadFailed = ({ names, offline, message }) => (offline || !navigator.onLine)
  ? t("py_pkg_offline", { names: names.join(", ") }) : t("py_pkg_failed", { names: names.join(", "), msg: message });
// a figure (plt.show()): a picture in the console, shown at its own size, at most the console's width
const consoleUrls = [];
function printImage(png, ratio = 1) {
  ensureNewline();
  const url = URL.createObjectURL(new Blob([png], { type: "image/png" }));
  consoleUrls.push(url);
  const img = el("img", { class: "plot", src: url, alt: t("py_plot") });
  img.addEventListener("load", () => { img.style.width = `${Math.round(img.naturalWidth / ratio)}px`; scrollOut(); });
  out.append(img);
  scrollOut();
}
function printEnd(text, bad) { out.append(el("span", { class: "end" + (bad ? " bad" : ""), "data-fixed": "1", text })); scrollOut(); }
function clearConsole() { out.replaceChildren(); stick = true; for (const u of consoleUrls.splice(0)) URL.revokeObjectURL(u); }
function ensureNewline() { const txt = out.textContent; if (txt && !txt.endsWith("\n")) print("\n"); }

let status = { key: "loading" };
function setStatus(key, vars) { status = { key, vars }; refreshStatus(); }
function refreshStatus() {
  const map = { loading: "st_loading", ready: "st_ready", failed: "st_load_failed", compiling: "st_compiling", running: "st_running", waiting: "st_waiting", error: "st_compile_error", done: "st_done", crash: "st_crash", timeout: "st_timeout", stopped: "st_stopped" };
  $("status").dataset.s = status.key === "failed" ? "error" : status.key;
  $("statusText").textContent = t(map[status.key] || status.key, status.vars);
}
function warmCompiler(lang) {
  if (compiler[lang] !== "idle") { refreshCompiler(); return; }
  compiler[lang] = "loading";
  refreshCompiler();
  if (!running && (status.key === "loading" || status.key === "ready")) setStatus("loading");
  // SQL: project.js's runSql (SQLite in a worker); until a project.js has it, its compiler is "failed"
  (lang === "sql" && !P.runSql ? Promise.reject(new Error(t("sql_engine_missing"))) : P.startCompiler(lang)).then(() => {
    compiler[lang] = "ready";
    keepOffline(lang);
    refreshCompiler();
    // "ready" once the code is built quietly: the compiler's first compilation is the slow one
    const quiet = lang === ws ? prebuild() : Promise.resolve();
    quiet.finally(() => { if (lang === ws && !running && (status.key === "loading" || status.key === "ready")) setStatus("ready"); });
  }, (e) => {
    compiler[lang] = "failed";
    refreshCompiler();
    if (lang === ws && !running) setStatus("failed");
    print(t("load_failed", { lang: LANG_NAME[lang], msg: e?.message || e }) + "\n", "err");
  });
}

const stdin = $("stdin"), stdinBox = stdin.parentElement;
function updateStdinPlaceholder() { stdin.placeholder = running?.handle ? t("stdin_placeholder") : t("stdin_idle"); }
function setInputEnabled(on) {
  stdin.disabled = !on;
  if (!on) { stdinBox.classList.remove("waiting"); stdin.value = ""; }
  updateStdinPlaceholder();
}
function sendLine(text) {
  if (!running?.handle || running.ended) return;
  print(text + "\n", "in");
  running.handle.input(text + "\n");
}
stdin.addEventListener("keydown", (e) => {
  if (!running?.handle) return;
  if (e.key === "Enter") { e.preventDefault(); const v = stdin.value; stdin.value = ""; sendLine(v); }
  else if ((e.key === "d" || e.key === "D") && e.ctrlKey) {
    e.preventDefault();
    if (stdin.value) { const v = stdin.value; stdin.value = ""; print(v, "in"); running.handle.input(v); }
    print("^D\n", "note"); running.ended = true; running.handle.end(); setInputEnabled(false);
  } else if (e.key === "c" && e.ctrlKey && stdin.selectionStart === stdin.selectionEnd) { e.preventDefault(); stopRun(); }
});
stdin.addEventListener("paste", (e) => {
  const text = e.clipboardData?.getData("text") || "";
  if (!text.includes("\n") || !running?.handle) return;
  e.preventDefault();
  const all = (stdin.value.slice(0, stdin.selectionStart) + text + stdin.value.slice(stdin.selectionEnd)).replace(/\r\n?/g, "\n");
  const lines = all.split("\n");
  stdin.value = lines.pop();
  for (const l of lines) sendLine(l);
});
out.addEventListener("click", (e) => {
  const a = e.target.closest("a.loc");
  if (a) { e.preventDefault(); gotoLocation(a.dataset.file, +a.dataset.line); return; }
  if (running?.handle && !stdin.disabled && !getSelection().toString()) stdin.focus();
});
function gotoLocation(file, line) {
  if (project.files[file] === undefined) return;
  openFile(file, { focus: false });
  if (line > 0) editors.get(file)?.goto(line);
}

// ---------- running ----------
function stopRun() {
  activeNotebook()?.interrupt();
  if (!running) return;
  if (running.handle) running.handle.stop();
  else running.cancelled = true;
}
// Before the first run in a workspace, the code is built quietly once the editor is idle: the first
// compilation of a page is the slow one, and the Run button then finds the build done (or under way).
const ran = {};                  // lang -> a run was started
const prebuilt = new Map();      // lang -> {key, promise}: the last build, kept for a Run of the same code
let prebuildTimer = 0;
function buildOnce(lang, files, main, opts) {
  const key = JSON.stringify([lang, ui, files, main, opts]);
  const last = prebuilt.get(lang);
  if (last?.key === key) return last.promise;
  const promise = P.build(lang, files, main, engineT(ui), opts);
  prebuilt.set(lang, { key, promise });
  promise.catch(() => { if (prebuilt.get(lang)?.promise === promise) prebuilt.delete(lang); });
  return promise;
}
function prebuild() {
  if (!project || running || ran[ws] || compiler[ws] !== "ready") return Promise.resolve();
  const main = chosenMain();
  return main ? buildOnce(ws, { ...project.files }, main, engineOpts()).catch(() => { }) : Promise.resolve();
}
function schedulePrebuild(ms = 1500) {
  clearTimeout(prebuildTimer);
  if (!ran[ws]) prebuildTimer = setTimeout(prebuild, ms);
}
async function runProject(override = null) {
  if (!project) return;
  if (isSql()) return runSql();
  // a notebook: Run runs every cell (Ctrl/Cmd+Enter only the one being edited)
  const nb = activeNotebook();
  if (nb) { nb.runAll(); return; }
  if (running) { stopRun(); await running?.promise; }
  flushSave();
  clearTimeout(sweepTimer); sweepGen++;
  const lang = ws, files = { ...project.files }, project_ = project;
  const main = override || chosenMain();
  clearConsole();
  showPanelTab("console");
  if (!Object.keys(files).some(p => isCode(p, lang))) { printEnd(t("no_code"), true); return; }
  if (!main) {
    const only25 = lang === "java" && RELEASES.length && releaseOf(project) < 25 && P.mains("java", files, { release: 25 }).length;
    printEnd(only25 ? t("no_main_old", { v: releaseOf(project) }) : t(lang === "c" ? "no_main_c" : lang === "py" ? "no_code" : "no_main_java"), true);
    return;
  }
  const me = { handle: null, cancelled: false, ended: false };
  running = me;
  let finish; me.promise = new Promise(r => { finish = r; });
  $("runBtn").disabled = true; $("stopBtn").disabled = false;
  setStatus("compiling");
  try {
    let b;
    ran[lang] = true;
    try { b = await buildOnce(lang, files, main, engineOpts()); }
    catch (e) { b = { ok: false, diagnostics: [{ file: null, line: 0, message: t("build_failed", { msg: e?.message || e }) }] }; }
    if (me.cancelled) { setStatus("stopped"); printEnd(t("end_stopped")); return; }
    if (!b.ok) { showBuildErrors(b.diagnostics || []); setStatus("error"); return; }
    for (const p of Object.keys(files)) if (hasErr(p)) setDiags(p, (diags.get(p) || []).filter(d => d.severity !== "error"));
    if ((b.notes || []).includes("module-info")) print(t("note_module_info") + "\n", "note");
    if (!P.interactive()) print(t("no_input") + "\n", "note");
    const t0 = performance.now();
    const h = P.run(lang, b.wasm, {
      limitSec: LIMIT_SEC,
      locale: lang === "java" ? chosenLocale() : undefined,
      ...(lang === "py" ? { files: pyFiles(), onFiles: (changed) => applyPyFiles(project_, changed),
        onPackages: (names) => { ensureNewline(); print(t("py_loading", { names: names.join(", ") }) + "\n", "note"); },
        onPackagesFailed: (f) => { ensureNewline(); print(pyLoadFailed(f) + "\n", "err"); },
        onImage: (png, ratio) => printImage(png, ratio) } : {}),
      onText: (text, kind) => (lang === "py" && kind === "err" ? printPyError(text) : print(text, kind === "err" ? "err" : null)),
      onWaiting: (w) => {
        if (running !== me) return;
        stdinBox.classList.toggle("waiting", w);
        setStatus(w ? "waiting" : "running");
        if (w && !stdin.disabled && document.activeElement !== stdin && !(narrow.matches && $("work").dataset.view !== "output")) stdin.focus({ preventScroll: true });
      },
    });
    me.handle = h;
    setStatus("running");
    setInputEnabled(true);
    $("runBtn").disabled = false;
    const res = await h.promise;
    const sec = ((performance.now() - t0) / 1000).toLocaleString(ui, { maximumFractionDigits: 2 });
    ensureNewline();
    if (res.status === "crash") {
      if (res.error) print((lang === "java" ? `Exception in thread "main" ${res.error}` : String(res.error)) + "\n", "err");
      const hint = lang === "java" ? explainException(res.error, engineT(ui)) : "";
      if (hint) print(t("hint", { text: hint }) + "\n", "note");
      printEnd(res.exitCode !== undefined ? t("end_crash", { code: res.exitCode }) : t("end_crash_nocode"), true);
      setStatus("crash");
    } else if (res.status === "timeout") { printEnd(t("end_timeout", { sec: LIMIT_SEC }), true); setStatus("timeout"); }
    else if (res.status === "stopped") { printEnd(t("end_stopped")); setStatus("stopped"); }
    else {
      const code = res.exitCode ?? 0;
      if (res.missing) print(t("hint", { text: t("py_missing", { name: res.missing }) }) + "\n", "note");
      printEnd(t("end_done", { code, sec }), code !== 0); setStatus("done");
    }
  } finally {
    if (running === me) running = null;
    setInputEnabled(false);
    $("runBtn").disabled = false; $("stopBtn").disabled = true;
    finish();
  }
}
// ---------- Python: the program's files, and its tracebacks ----------
// A program sees the project's files (and .db files) in its working folder, which has the same path as
// in the terminal; what it writes, removes or makes comes back to the project when it waits for input
// and when it ends.
const pyRoot = () => "/" + (homeLayout().byId.get(project.id) || "project");
// the project's .py files, for completion: {path: text}
const pySources = () => Object.fromEntries(Object.entries(project?.files || {}).filter(([p, x]) => /\.py$/i.test(p) && typeof x === "string"));
function pyFiles() {
  const cwd = pyRoot(), enc = new TextEncoder();
  return {
    cwd, dirs: (project.dirs || []).map(d => cwd + "/" + d),
    entries: [...Object.entries(project.files).map(([p, x]) => [cwd + "/" + p, enc.encode(x)]), ...S.dbPaths(project).map(p => [cwd + "/" + p, S.dbBytes(project, p)])],
  };
}
function applyPyFiles(of, changed) {
  if (!project || project !== of) return;             // another project was opened meanwhile
  const root = pyRoot() + "/", set = {}, del = [], dirs = new Set(project.dirs);
  const skipped = [];
  let dbs = false;
  for (const [abs, data] of changed) {
    if (!abs.startsWith(root)) continue;
    const p = abs.slice(root.length);
    if (F.cleanPath(p) !== p) { if (data) skipped.push(p); continue; }
    if (data === "dir") { dirs.add(p); continue; }
    if (S.isDbFile(p)) {
      if (data && data.length > S.DB_MAX) skipped.push(p); else { S.setDb(project, p, data); dbs = true; }
      continue;
    }
    if (data === null) { if (project.files[p] !== undefined) del.push(p); dirs.delete(p); continue; }
    // text files only, of a size this browser can keep
    let text = null;
    if (data.length <= 1 << 20) { try { text = new TextDecoder("utf-8", { fatal: true }).decode(data); } catch { } }
    if (text === null || text.includes("\u0000")) skipped.push(p); else set[p] = text;
  }
  // folders are listed on their own only while they are empty
  const paths = [...Object.keys(project.files).filter(p => !del.includes(p)), ...Object.keys(set)];
  applyTerminal({ set, del, dirs: [...dirs].filter(d => !paths.some(p => p.startsWith(d + "/"))) });
  if (dbs) { persist(); renderTree(); term?.syncBins?.(); }
  if (skipped.length) toast(t("py_not_kept", { files: skipped.slice(0, 5).join(", ") }), true);
}
// a traceback's places in the project's files are links to their lines
function printPyError(text) {
  const root = pyRoot() + "/";
  let at = 0;
  for (const m of text.matchAll(/File "([^"\n]+)", line (\d+)/g)) {
    const p = m[1].startsWith(root) ? m[1].slice(root.length) : null;
    if (!p || project.files[p] === undefined || isHidden(p)) continue;
    if (m.index > at) print(text.slice(at, m.index), "err");
    out.append(el("span", { class: "err", "data-fixed": "1" }, el("a", { class: "loc", href: "#", "data-file": p, "data-line": m[2], text: m[0] })));
    at = m.index + m[0].length;
  }
  if (at < text.length) print(text.slice(at), "err");
}
function showBuildErrors(list) {
  print(t(isPython() ? "py_errors" : "compile_errors", { n: list.length }) + "\n", "err");
  const byFile = new Map();
  for (const d of list) {
    const row = el("span", { class: "diag", "data-fixed": "1" });
    if (d.file) {
      row.append(el("a", { class: "loc", href: "#", "data-file": d.file, "data-line": String(d.line || 0), text: d.line > 0 ? `${d.file}:${d.line}` : d.file }), ": ");
      if (!byFile.has(d.file)) byFile.set(d.file, []);
      if (d.line > 0) byFile.get(d.file).push({ line: d.line, message: d.message, severity: "error" });
    }
    row.append(el("span", { class: "err", text: d.message }));
    out.append(row);
  }
  scrollOut();
  for (const [f, l] of byFile) if (project.files[f] !== undefined) setDiags(f, l);
  const first = list.find(d => d.file && project.files[d.file] !== undefined && d.line > 0);
  if (first && !narrow.matches) gotoLocation(first.file, first.line);
}

// ---------- locale (Java) ----------
const COMMON_LOCALES = ["tr-TR", "en-US", "en-GB", "de-DE", "fr-FR", "es-ES", "it-IT", "nl-NL", "ru-RU", "ar-SA", "ja-JP", "zh-CN"];
let allLocales = [];
function fillLocales() {
  const sel = $("localeSel"), keep = F.pref.get("locale", "");
  let names = null;
  try { names = new Intl.DisplayNames([ui], { type: "language" }); } catch { }
  const label = (tag) => { try { return names ? `${names.of(tag)} (${tag})` : tag; } catch { return tag; } };
  const opt = (v, text) => el("option", { value: v, text });
  sel.replaceChildren(opt("", t("locale_browser", { name: label(P.browserLocale()) })));
  const g1 = el("optgroup", { label: t("locale_common") });
  for (const tag of COMMON_LOCALES) g1.append(opt(tag, label(tag)));
  sel.append(g1);
  if (allLocales.length) {
    const g2 = el("optgroup", { label: t("locale_all") });
    for (const tag of allLocales) g2.append(opt(tag, label(tag)));
    sel.append(g2);
  }
  sel.value = keep;
  if (sel.value !== keep) sel.value = "";
  updatePos();
}
function loadLocaleList() {
  fetch("/runtime/data/locale/index.txt").then(r => (r.ok ? r.text() : "")).then(text => {
    allLocales = text.split("\n").map(s => s.trim()).filter(s => s && s !== "und");
    fillLocales();
  }).catch(() => { });
}
$("localeSel").addEventListener("change", (e) => { F.pref.set("locale", e.target.value); updatePos(); });
const chosenLocale = () => $("localeSel").value || P.browserLocale();

// ---------- share ----------
async function share() {
  flushSave();
  let url, data;
  try {
    data = await F.encodeShare({ name: project.name, files: project.files, active: project.active, lang: ws, release: ws === "java" && RELEASES.length ? releaseOf(project) : null, hidden: project.hidden, access: project.access });
    url = `${location.origin}${location.pathname}?lang=${ws}#p=${data}`;
  } catch (e) { toast(String(e.message || e), true); return; }
  const input = el("input", { type: "text", class: "mono", readonly: true, "aria-label": t("share_title"), "data-skip": "1" });
  input.value = url;
  const copy = el("button", { class: "btn plain", type: "button", text: t("copy"), onclick: async () => {
    input.select();
    try { await navigator.clipboard.writeText(url); } catch { document.execCommand("copy"); }
    toast(t("copied"));
  } });
  const box = el("div", { class: "share-row" }, input, copy);
  // the same project as a runnable editor in another site (/yerlestir/ writes the code to paste)
  const embed = el("p", { class: "share-embed" }, el("a", { href: `/yerlestir/#p=${data}`, target: "_blank", rel: "noopener", text: t("share_embed") }));
  const p = dialog({ title: t("share_title"), text: t("share_text"), warn: url.length > 8000 ? t("share_long", { n: url.length.toLocaleString(ui) }) : null, extra: el("div", {}, box, embed), ok: t("close"), cancel: false });
  input.addEventListener("focus", () => input.select());
  setTimeout(() => { input.focus(); input.select(); }, 0);
  await p;
}
async function openSharedFromHash() {
  const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!m) return false;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    const s = await F.decodeShare(m[1]);
    if (s.lang !== ws) switchWorkspace(s.lang, { open: false });
    const name = s.name || t("default_project");
    for (const meta of F.listProjects(ws)) {
      if (meta.name !== name) continue;
      const p = F.loadProject(meta.id);
      if (p && JSON.stringify(p.files) === JSON.stringify(s.files) && JSON.stringify(p.hidden || []) === JSON.stringify(s.hidden || []) && JSON.stringify(p.access || {}) === JSON.stringify(s.access || {})) { openProject(p); return true; }
    }
    const p = createProject(name, s.files, s.active, s.hidden || [], s.access || {});
    if (s.release && RELEASES.includes(s.release)) { p.javaRelease = s.release; persist(); applyTexts(); fillJavaVersions(); }
    toast(t("shared_opened"));
    return true;
  } catch {
    toast(t("shared_bad"), true);
    return false;
  }
}
// ?name= (an embedded terminal with no files: its title) or ?prog= with no project in the address: a
// new, empty project with that name ("Terminal" without one; "<name> 2" when the name is taken), never
// the reader's last project, which holds their own work. The project of a ?prog= id is remembered, so
// that a reload of the tab opens it again instead of making another.
function openFromEmbed() {
  const q = new URLSearchParams(location.search);
  const prog = q.get("prog"), name = q.get("name");
  if (!prog && name === null) return false;
  const key = prog && /^[0-9a-f]{24}$/.test(prog) ? "prog-project:" + prog : null;
  const known = key && F.pref.get(key);
  const old = known && F.loadProject(known);
  if (old && old.lang === ws) openProject(old);
  else {
    const p = createProject(String(name || "").replace(/\s+/g, " ").trim().slice(0, 80) || "Terminal", {}, null);
    if (key) F.pref.set(key, p.id);
  }
  // the name has done its work (a reload with ?prog= finds the project above; without, it is the last one)
  q.delete("name");
  history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  return true;
}
addEventListener("hashchange", () => { openSharedFromHash().then((shared) => { if (shared) terminalFromQuery(); }); });
// ?panel=terminal&cmd=...: a shared project opened from an embedded terminal (embed/terminal.html)
// comes with its terminal open and the command written at the prompt, not run
function terminalFromQuery() {
  const q = new URLSearchParams(location.search);
  if (q.get("panel") !== "terminal") return;
  const cmd = (q.get("cmd") || "").slice(0, 500);
  q.delete("panel"); q.delete("cmd");
  history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : ""));
  showPanelTab("terminal");
  if (cmd) handedReady.then(ensureTerm).then(x => x.prefill?.(cmd));
}

// ---------- zip ----------
function exportZip() {
  flushSave();
  const folder = project.name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "project";
  const blob = makeZip(Object.keys(project.files).sort().map(p => ({ name: `${folder}/${p}`, text: project.files[p] })));
  const a = el("a", { href: URL.createObjectURL(blob), download: `${folder}.zip` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function importFiles(list) {
  const files = [...list];
  if (!files.length) return;
  const zips = files.filter(f => /\.zip$/i.test(f.name) || f.type === "application/zip");
  const others = files.filter(f => !zips.includes(f));
  for (const z of zips) {
    let entries;
    try { entries = await F.readZip(await z.arrayBuffer()); } catch { toast(t("zip_bad"), true); continue; }
    const { files: got, skipped } = F.filesFromEntries(entries);
    const n = Object.keys(got).length;
    if (!n) { toast(t("zip_none"), true); continue; }
    const lang = F.langOfFiles(got) || ws;
    if (lang !== ws) switchWorkspace(lang, { open: false });
    const name = z.name.replace(/\.zip$/i, "").slice(0, 80) || t("default_project");
    const sorted = Object.keys(got).sort();
    const first = P.mains(lang, got).sort((a, b) => cmp(a.path, b.path))[0]?.path || sorted.find(p => isCode(p, lang)) || sorted[0];
    createProject(name, got, first);
    toast(t("zip_imported", { n }) + (skipped ? " " + t("files_skipped", { n: skipped }) : ""));
  }
  if (others.length) {
    const entries = await Promise.all(others.map(async f => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
    const { files: got, skipped: sk } = F.filesFromEntries(entries);
    let skipped = sk;
    const paths = Object.keys(got).filter(p => {
      const other = !!FOREIGN[ws]?.test(p);
      if (other) skipped++;
      return !other;
    });
    if (!paths.length) { toast(t("zip_none") + (skipped ? " " + t("files_skipped", { n: skipped }) : ""), true); return; }
    let last = null;
    for (const p of paths) {
      let dest = p;
      const pkg = /\.java$/.test(p) && /^\s*package\s+([\w.]+)\s*;/m.exec(got[p]);
      if (pkg && !p.includes("/")) dest = pkg[1].replace(/\./g, "/") + "/" + p;
      addFile(dest, got[p]);
      const ed = editors.get(dest);
      if (ed) { ed.destroy(); editors.delete(dest); }
      last = dest;
    }
    persist(); renderTree();
    if (last) openFile(last);
    scheduleSweep(500);
    toast(t("files_added", { n: paths.length }) + (skipped ? " " + t("files_skipped", { n: skipped }) : ""));
  }
}
$("fileInput").addEventListener("change", (e) => { importFiles(e.target.files); e.target.value = ""; });
let dragDepth = 0;
addEventListener("dragenter", (e) => { if (e.dataTransfer?.types?.includes("Files")) { dragDepth++; $("drop").hidden = false; } });
addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; $("drop").hidden = true; } });
addEventListener("dragover", (e) => { if (e.dataTransfer?.types?.includes("Files")) e.preventDefault(); });
addEventListener("drop", (e) => {
  dragDepth = 0; $("drop").hidden = true;
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault(); importFiles(e.dataTransfer.files);
});

// ---------- help ----------
// the tour of the page (tour.js); offered once, on the first visit
const tourCtx = {
  ui: () => ui, ws: () => ws, narrow: () => narrow.matches, setView, showPanelTab, setPanel, showSide, closePopup,
  run: () => runProject(), panel: () => ({ on: view.panel, tab: view.ptab }),
};
function tour() { closePopup(); startTour(tourCtx); }
function offerTourOnce() {
  if (F.pref.get("tour-offered") || window !== window.top || $("dlg").open) return;
  F.pref.set("tour-offered", "1");
  offerTour(tourCtx, dialog);
}
function shortcutsDialog() {
  const rows = [
    ["sc_run", isMac ? "⌘ Enter" : "Ctrl+Enter"], ["sc_save", MOD + "S"], ["sc_undo", MOD + "Z"], ["sc_redo", isMac ? "⇧⌘Z" : "Ctrl+Y"],
    ["sc_find", MOD + "F"], ["sc_goto", isMac ? "⌥⌘G" : "Ctrl+Alt+G"], ["sc_comment", MOD + "/"], ["sc_format", isMac ? "⇧⌥F" : "Shift+Alt+F"],
    ["sc_godef", `${isMac ? "⌘" : "Ctrl"}+${t("sc_click")}, F3`], ["sc_complete", "Ctrl+Space"], ["sc_eof", "Ctrl+D"], ["sc_rename", "F2"], ["sc_delete", isMac ? "fn ⌫" : "Delete"],
  ];
  const table = el("table", { class: "keys" }, ...rows.map(([k, v]) => el("tr", {}, el("td", { text: t(k) }), el("td", {}, el("kbd", { text: v })))));
  dialog({ title: t("shortcuts"), extra: table, ok: t("close"), cancel: false });
}
function aboutDialog() {
  const links = el("p", { class: "small" },
    el("a", { href: "/licenses/", target: "_blank", rel: "noopener", text: t("licenses"), onclick: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); $("dlg").close(); setTimeout(licensesDialog); } }), " · ",
    el("a", { href: SOURCE_URL, target: "_blank", rel: "noopener", text: t("source_code") }));
  dialog({ title: "compu.tr", text: t("about_text"), extra: el("div", {}, el("p", { class: "small", text: `${t("about_java")} ${t("about_c")} ${t("about_py")}` }), links), ok: t("close"), cancel: false });
}

// ---------- layout ----------
function setView(v) {
  $("work").dataset.view = v;
  for (const b of document.querySelectorAll(".views [data-view]")) b.setAttribute("aria-selected", String(b.dataset.view === v));
  if (v === "code") editors.get(project?.active)?.refresh();
}
for (const b of document.querySelectorAll(".views [data-view]")) b.addEventListener("click", () => setView(b.dataset.view));
narrow.addEventListener("change", () => { showSide(false); setView("code"); renderMenubar(); closePopup(); });

(function splitter() {
  const sp = $("splitter"), con = $("panel"), work = $("work");
  const saved = +F.pref.get("console-h", 0);
  const apply = (h) => {
    const max = work.clientHeight - 140;
    h = Math.max(90, Math.min(h, max > 90 ? max : 90));
    con.style.height = h + "px";
    return h;
  };
  if (saved) requestAnimationFrame(() => apply(saved));
  sp.addEventListener("pointerdown", (e) => {
    e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add("drag");
    const startY = e.clientY, startH = con.getBoundingClientRect().height;
    const move = (ev) => apply(startH + (startY - ev.clientY));
    const up = () => {
      sp.classList.remove("drag"); sp.removeEventListener("pointermove", move); sp.removeEventListener("pointerup", up);
      F.pref.set("console-h", String(Math.round(con.getBoundingClientRect().height)));
      editors.get(project?.active)?.refresh();
    };
    sp.addEventListener("pointermove", move); sp.addEventListener("pointerup", up);
  });
  sp.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const h = apply(con.getBoundingClientRect().height + (e.key === "ArrowUp" ? 24 : -24));
    F.pref.set("console-h", String(Math.round(h)));
  });
  sp.addEventListener("dblclick", () => { con.style.height = ""; F.pref.set("console-h", ""); });
})();

// the splitter between the explorer and the Files pane: the pane's height
(function filesSplitter() {
  const sp = $("sideSplit"), pane = $("filesPane"), side = $("side");
  const apply = (h) => {
    const max = side.clientHeight - 160;
    h = Math.max(80, Math.min(h, max > 80 ? max : 80));
    pane.style.height = h + "px";
    return h;
  };
  const saved = +F.pref.get("files-h", 0);
  if (saved) requestAnimationFrame(() => apply(saved));
  sp.addEventListener("pointerdown", (e) => {
    e.preventDefault(); sp.setPointerCapture(e.pointerId); sp.classList.add("drag");
    const startY = e.clientY, startH = pane.getBoundingClientRect().height;
    const move = (ev) => apply(startH + (startY - ev.clientY));
    const up = () => {
      sp.classList.remove("drag"); sp.removeEventListener("pointermove", move); sp.removeEventListener("pointerup", up);
      F.pref.set("files-h", String(Math.round(pane.getBoundingClientRect().height)));
    };
    sp.addEventListener("pointermove", move); sp.addEventListener("pointerup", up);
  });
  sp.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    F.pref.set("files-h", String(Math.round(apply(pane.getBoundingClientRect().height + (e.key === "ArrowUp" ? 24 : -24)))));
  });
  sp.addEventListener("dblclick", () => { pane.style.height = ""; F.pref.set("files-h", ""); });
})();
// a new project of any language: its workspace first, then the usual dialog
$("filesNewBtn").addEventListener("click", (e) => openPopup([
  ...["java", "c", "py", "sql"].map(l => ({ label: t("files_new_proj", { lang: LANG_NAME[l] }), act: () => { if (l !== ws) switchWorkspace(l); newProjectDialog(); } })),
  "-",
  { label: t("files_new_file", { name: project.name }), act: () => filesNewFile(project.id) },
  { label: t("files_new_folder", { name: project.name }), act: () => filesNewFolder(project.id) },
], { rect: e.currentTarget.getBoundingClientRect() }));
$("filesCollapseBtn").addEventListener("click", () => { filesOpen.clear(); F.pref.set("files-open", "[]"); renderFiles(); });

// ---------- wiring ----------
function renderAll() { renderTree(); renderTabs(); updateMain(); renderProblems(); renderOutline(); updatePos(); $("projectTitle").textContent = project?.name || ""; }

$("runBtn").addEventListener("click", () => runProject());
$("stopBtn").addEventListener("click", stopRun);
$("formatBtn").addEventListener("click", formatActive);
$("clearBtn").addEventListener("click", () => { clearConsole(); if (running?.handle) stdin.focus(); });
$("shareBtn").addEventListener("click", share);
$("tbNewClass").addEventListener("click", () => (ws === "java" ? newClassDialog() : isSql() ? newSqlFileDialog() : isPython() ? newPyFileDialog() : newCFileDialog("c")));
$("tbNewPackage").addEventListener("click", () => (ws === "java" ? newPackageDialog() : newCFileDialog("h")));
$("tbNewFile").addEventListener("click", () => newFileDialog(selectedDirOr()));
$("tbSave").addEventListener("click", saveNow);
$("sideNewBtn").addEventListener("click", () => (ws === "java" ? newClassDialog() : isSql() ? newSqlFileDialog() : isPython() ? newPyFileDialog() : newCFileDialog("c")));
$("sideModeBtn").addEventListener("click", () => setMode(view.mode === "pkg" ? "dir" : "pkg"));
$("sideCollapseBtn").addEventListener("click", collapseAll);
$("filesBtn").addEventListener("click", () => showSide(!$("side").classList.contains("show")));
$("sideShade").addEventListener("click", () => showSide(false));
for (const b of document.querySelectorAll("[data-ui-lang]")) b.addEventListener("click", () => setUiLang(b.dataset.uiLang));
function pickWs(w) { if (w !== ws) { switchWorkspace(w); toast(t("switched_ws", { lang: LANG_NAME[ws] })); } }
for (const b of document.querySelectorAll("[data-ws]")) b.addEventListener("click", () => { if (!ring?.active) pickWs(b.dataset.ws); else ring.click(b); });
ring = wsRing(document.querySelector(".seg.ws"), { pick: pickWs, current: () => ws });
document.fonts?.ready.then(() => ring.remeasure());
// capture phase: before the editor, whose own Mod-Enter inserts a line
addEventListener("keydown", (e) => {
  const mod = isMac ? e.metaKey : e.ctrlKey;
  if (!e.isTrusted) return;
  if (mod && e.key === "Enter" && !$("dlg").open) { e.preventDefault(); e.stopPropagation(); const nb = activeNotebook(); if (nb) nb.runActive(); else runProject(); }
  else if (mod && (e.key === "s" || e.key === "S") && !e.shiftKey) { e.preventDefault(); saveNow(); }
  else if (e.ctrlKey && (e.key === "`" || e.code === "Backquote") && !$("dlg").open) {
    e.preventDefault(); e.stopPropagation();
    if (view.panel && view.ptab === "terminal" && $("term").contains(document.activeElement)) setPanel(false);
    else showPanelTab("terminal");
  }
  else if (e.key === "Escape" && popState) closePopup();
  else if ((e.key === "F3" || e.key === "F12") && !$("dlg").open) {
    const ed = editors.get(project?.active);
    if (ed?.view && ed.pane.contains(document.activeElement)) { e.preventDefault(); e.stopPropagation(); goToDefinition(project.active, ed.view.state.selection.main.head); }
  }
}, true);

// another tab changed this project: take its files when this tab has nothing unsaved
addEventListener("storage", (e) => {
  if (!project || e.key !== "computr:project:" + project.id || saveTimer || running) return;
  const p = F.loadProject(project.id);
  if (!p) return;
  // only when the other tab changed the code, the folders, the name or the Java version
  if (contentOf(p) === contentOf(project)) return;
  const keepOpen = project.open, keepActive = project.active, keepCollapsed = project.collapsed;
  // this tab keeps its own open tabs and folds
  p.open = [...new Set([...keepOpen, ...p.open])].filter(x => p.files[x] !== undefined || isViewTab(x));
  p.active = keepActive && (p.files[keepActive] !== undefined || isViewTab(keepActive)) ? keepActive : p.active;
  p.collapsed = keepCollapsed;
  openProject(p, { save: false });
  savedSnap = snapOf(project);
});

// ---------- start ----------
(function start() {
  applyAppearance();
  const u = new URL(location.href);
  if (u.searchParams.get("lang") !== ws) { u.searchParams.set("lang", ws); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  $("ide").classList.toggle("no-outline", !view.outline);
  $("tbOutline").setAttribute("aria-pressed", String(view.outline));
  $("work").classList.toggle("no-panel", !view.panel);
  // the tab shown before, without opening a panel that was closed
  $("panel").dataset.tab = view.ptab;
  for (const b of document.querySelectorAll("[data-ptab]")) b.setAttribute("aria-selected", String(b.dataset.ptab === view.ptab));
  if (view.ptab === "terminal" && view.panel) ensureTerm();
  applyTexts();
  fillLocales();
  loadLocaleList();
  setView("code");
  setStatus("loading");
  refreshCompiler();
  // no project in the address: an embedded terminal with no files (programs only) gets a new project
  // of its own (openFromEmbed), anything else the last project
  hashPrograms.then(openSharedFromHash).then((shared) => { if (!shared && !openFromEmbed()) openLastProject(); terminalFromQuery(); })
    .finally(() => setTimeout(offerTourOnce, 900));
})();

// ---------- offline copies ----------
// sw.js keeps the site's files in the browser (scripts/build-site.py lists them with their hashes):
// later visits start from local copies and work offline. Not on a development server, where the
// files change without a new list (localStorage computr:sw = "1" turns it on there too).
const swOn = "serviceWorker" in navigator && (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || F.pref.get("sw") === "1");
if (swOn) navigator.serviceWorker.register("/sw.js").catch(() => { });
function keepOffline(lang) {
  if (!swOn) return;
  navigator.serviceWorker.ready.then(reg => reg.active?.postMessage({ precache: ["common", lang] }), () => { });
}
