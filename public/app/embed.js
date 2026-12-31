// compu.tr embedded editor (/embed/): a small editor with Run and a console, for other sites.
// The project comes from the address (#p=..., the share-link format of files.js) or, when the page
// was made by /embed.js, from the page around it (postMessage). "compu.tr'de aç" opens the files
// as a project in the IDE.
// Hidden files (the page's data-hidden, the link's h): compiled and run, with no tab; compu.tr keeps
// them hidden too.
//  Options in the address: lang=java|c, ui=tr|en, theme=light|dark, release=8|11|17|21|25, explain=1, id=
//  (set by embed.js). Real console input needs a cross-origin isolated page: inside another site
//  Chrome gives it through Document-Isolation-Policy (public/_headers); elsewhere a program that
//  wants input stops, and after each line typed it runs again with all the input so far (with the
//  same Math.random seed and clock), the output already shown left as it is.
// A page with many editors keeps only some loaded (embed.js): the frame tells it when it must stay
// (computr:busy: a program runs), gives its files and the console's text when asked
// (computr:state-request -> computr:state) and, loaded again, gets them back with the project
// (computr:project's state: {files, active, output}).
// One block of the page runs at a time: the frame says when its program runs (computr:running), the
// page locks Run while another block runs (computr:page-busy, app/page-lock.js) and can stop this
// one from afar (computr:stop).
import { createEditor } from "/runtime/vendor/editor/editor.js";
import * as P from "/app/project.js";
import * as F from "/app/files.js";
import { makeUiT } from "/app/strings.js";
import { makeT as engineT, explainException } from "/runtime/i18n.js";
import { makePageLock } from "/app/page-lock.js";
import { stripOpenButton } from "/app/embed-strip.js";
import { animate } from "/app/mark.js";
import { makeAssist } from "/app/embed-assist.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const frameId = q.get("id");
const ui = q.get("ui") === "en" || q.get("ui") === "tr" ? q.get("ui")
  : (navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en";
const uiT = makeUiT(ui);
const E = {
  tr: { output: "Çıktı", open: "{brand}'de aç", open_title: "Bu kodu ide.compu.tr'de açın: kurulum gerektirmeyen, tarayıcıda çalışan Java ve C geliştirme ortamı",
    close: "Konsolu kapat", input: "Program girdisi", input_ph: "Girdiyi yazıp Enter'a basın", compiling: "Derleniyor…", running: "Çalışıyor…", waiting: "Girdi bekleniyor",
    loading: "Yükleniyor…", empty: "Gösterilecek kod yok.", run_title: "Çalıştır (Ctrl+Enter)", files: "Dosyalar", editor: "Kod düzenleyici",
    reset: "Sıfırla", reset_title: "Kodu sayfadaki ilk haline döndürün (bu tarayıcıda saklanan taslak silinir)" },
  en: { output: "Output", open: "Open in {brand}", open_title: "Open this code in ide.compu.tr: a Java and C IDE that runs in your browser, with nothing to install",
    close: "Close the console", input: "Program input", input_ph: "Type input and press Enter", compiling: "Compiling…", running: "Running…", waiting: "Waiting for input",
    loading: "Loading…", empty: "There is no code to show.", run_title: "Run (Ctrl+Enter)", files: "Files", editor: "Code editor",
    reset: "Reset", reset_title: "Bring the code back as the page gave it (the draft kept in this browser is removed)" },
}[ui];
const t = (k, v) => (k in E ? E[k] : uiT(k, v));
const LIMIT_SEC = 30;
const LIBRARY = { java: "/runtime/vendor/teavm/compile-classlib-teavm.bin", c: "/runtime/vendor/xcc/sysroot.bin" };

document.documentElement.lang = ui;
if (frameId) document.body.classList.add("framed");
$("runText").textContent = uiT("run");
$("runBtn").title = t("run_title");
$("consoleTitle").textContent = t("output");
$("closeBtn").setAttribute("aria-label", t("close")); $("closeBtn").title = t("close");
$("stdin").placeholder = t("input_ph"); $("stdin").setAttribute("aria-label", t("input"));
$("tabs").setAttribute("aria-label", t("files"));
$("resetText").textContent = t("reset"); $("resetBtn").title = t("reset_title");
$("openBtn").title = t("open_title");
$("openText").innerHTML = t("open").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))
  .replace("{brand}", '<b>compu<span>.tr</span></b>').replace(/^([^<]+)/, '<span class="long">$1</span>').replace(/(<\/b>)([^<]+)$/, '$1<span class="long">$2</span>');
$("loading").textContent = t("loading");
// the badge's mark: the loop once now, and again on hover or focus (brand/mark.js)
animate($("openBtn").querySelector("svg"), { once: true, hover: $("openBtn") });

let project = null, ed = null;
// the IDE's help while writing: the compiler's marks, go to definition (embed-assist.js); hidden
// files are compiled with the code, never opened
const assist = makeAssist({
  ui, files: () => project.files, hidden: () => project.hidden, release: () => (project.lang === "java" ? project.release || 25 : null),
  active: () => project.active,
  open: (path, line) => {
    if (!(path in project.files) || project.hidden.has(path)) return;
    select(path);
    const doc = ed.view.state.doc, ln = doc.line(Math.max(1, Math.min(line || 1, doc.lines)));
    const lead = ln.text.length - ln.text.trimStart().length;
    ed.view.dispatch({ selection: { anchor: ln.from + lead }, scrollIntoView: true });
    ed.focus();
  },
});
const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };

// ---------- the project ----------
function clean(p) {
  const files = {};
  for (const [path, text] of Object.entries(p.files || {})) { const c = F.cleanPath(path); if (c && typeof text === "string") files[c] = text; }
  const lang = p.lang === "c" || p.lang === "java" ? p.lang : F.langOfFiles(files) || (q.get("lang") === "c" ? "c" : "java");
  const paths = Object.keys(files);
  const release = Number(p.release || q.get("release"));
  // files with no tab; if that would be all of them, none
  let hidden = new Set((Array.isArray(p.hidden) ? p.hidden : []).map(F.cleanPath).filter(x => x && x in files));
  if (hidden.size >= paths.length) hidden = new Set();
  const shown = paths.filter(x => !hidden.has(x));
  return { name: String(p.name || "").slice(0, 80), lang, files, initial: { ...files }, hidden, active: shown.includes(p.active) ? p.active : shown[0], release: P.JAVA_RELEASES.includes(release) ? release : null };
}
const opts = () => (project.lang === "java" && project.release ? { release: project.release } : undefined);
const libraryUrls = () => (project.lang === "java" && project.release ? { ...LIBRARY, java: `/runtime/vendor/teavm/compile-classlib-teavm-${project.release}.bin` } : LIBRARY);

function show(p, saved) {
  project = clean(p);
  // the reader's edits from before the page unloaded this frame (files with a tab only)
  if (saved && typeof saved === "object") {
    for (const [path, text] of Object.entries(saved.files || {})) if (path in project.files && !project.hidden.has(path) && typeof text === "string") project.files[path] = text;
    if (saved.active in project.files && !project.hidden.has(saved.active)) project.active = saved.active;
  }
  // the console as it was: [[class, text], ...]
  if (saved && Array.isArray(saved.output) && saved.output.length) {
    for (const x of saved.output) if (Array.isArray(x) && typeof x[1] === "string") print(x[1], typeof x[0] === "string" ? x[0] : null);
    openConsole(true);
    out.scrollTop = out.scrollHeight;
  }
  if (!project.active) { $("loading").textContent = t("empty"); return; }
  $("ed").textContent = "";
  ed = createEditor($("ed"), {
    doc: project.files[project.active], language: project.lang,
    getFiles: () => project.files, libraryUrls: libraryUrls(),
    labels: { syntax: uiT("syntax"), syntaxSource: uiT("src_syntax"), compilerSource: uiT("src_compiler") },
    ariaLabel: `${t("editor")}: ${project.active}`,
    explain: q.get("explain") === "1" ? ui : null,   // data-explain="true": tooltips that explain every part of the code
    onChange: (text) => { project.files[project.active] = text; linkStale(); assist.edited(project.active); saveDraft(); },
  });
  $("resetBtn").hidden = !changed();
  assist.shown(project.active, ed);
  assist.attach($("ed"), () => ed?.view);
  renderTabs();
  P.startCompiler(project.lang).then(() => { $("runBtn").disabled = false; }, () => { $("runBtn").disabled = false; });
  updateOpenLink();
}
// ---------- the draft and Reset ----------
// The files with a tab as the reader has them: the page (embed.js) keeps them in its browser's
// localStorage a moment after each change, and gives them back when the page opens again. Reset
// brings the page's code back and the draft is forgotten (files: null).
const changed = () => Object.keys(project.files).some(p => !project.hidden.has(p) && project.files[p] !== project.initial[p]);
let draftTimer = 0;
function saveDraft() {
  $("resetBtn").hidden = !changed();
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    const files = {};
    for (const p of Object.keys(project.files)) if (!project.hidden.has(p)) files[p] = project.files[p];
    tell({ type: "computr:draft", files: changed() ? files : null, active: project.active });
  }, 500);
}
$("resetBtn").onclick = () => {
  if (!project || !ed) return;
  for (const p of Object.keys(project.initial)) project.files[p] = project.initial[p];
  ed.setValue(project.files[project.active], project.lang);
  assist.forget();
  assist.shown(project.active, ed);
  clearTimeout(draftTimer);
  tell({ type: "computr:draft", files: null });
  $("resetBtn").hidden = true;
  linkStale();
  ed.focus();
};
function renderTabs() {
  const tabs = $("tabs");
  tabs.textContent = "";
  for (const path of Object.keys(project.files).filter(x => !project.hidden.has(x))) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "tab"; b.setAttribute("role", "tab"); b.textContent = path.slice(path.lastIndexOf("/") + 1); b.title = path;
    b.setAttribute("aria-selected", String(path === project.active));
    b.onclick = () => select(path);
    tabs.append(b);
  }
}
function select(path) {
  if (path === project.active) return;
  project.active = path;
  ed.setValue(project.files[path], project.lang);
  assist.shown(path, ed);
  renderTabs();
  linkStale();
}

async function fromHash() {
  const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!m) return null;
  try { return await F.decodeShare(m[1]); } catch { return null; }
}
let received = false;
addEventListener("message", (e) => {
  if (e.source !== parent || !e.data) return;
  if (e.data.type === "computr:state-request") { answerState(e.data.n); return; }
  if (e.data.type === "computr:page-busy") { lock.set(e.data.other && !session); return; }
  if (e.data.type === "computr:stop") { if (session) session.stop(); return; }
  if (e.data.type !== "computr:project" || project || received) return;
  received = true;
  const saved = e.data.state;
  F.unpackHidden(e.data.project || {}).then((p) => show(p, saved));
});
// the page asks before it unloads this frame: whether it must stay, and the files with a tab
const busy = () => !!session;
const OUTPUT_MAX = 64 << 10;
function answerState(n) {
  const files = {}, output = [];
  if (project) for (const [path, text] of Object.entries(project.files)) if (!project.hidden.has(path)) files[path] = text;
  // the console's text (its last 64 KB), if it is open
  if (!$("console").hidden) {
    let size = 0;
    for (let node = out.lastChild; node && size < OUTPUT_MAX; node = node.previousSibling) {
      const text = node.textContent.slice(-(OUTPUT_MAX - size));
      size += text.length;
      output.unshift([node.nodeType === 1 ? node.className : "", text]);
    }
  }
  tell({ type: "computr:state", n, busy: busy(), files: project ? files : null, active: project ? project.active : null, output });
}
let told = false;
// a program builds or runs here: the page keeps this frame and locks the other blocks' Run
function tellBusy() { const b = busy(); if (b !== told) { told = b; tell({ type: "computr:busy", busy: b }); tell({ type: "computr:running", running: b }); } }
const lock = makePageLock(ui, tell, (on) => lock.mark($("runBtn"), on));
stripOpenButton($("openBtn"), tell);
fromHash().then((p) => {
  if (p) show(p);
  else if (frameId) tell({ type: "computr:ready" });
  else $("loading").textContent = t("empty");
});

// ---------- open in compu.tr ----------
// A plain link kept up to date (the files as they are now): a window opened after an await (the
// link is made with CompressionStream) is a pop-up to Safari, which blocks it. linkGen counts the
// changes, madeGen is the change the link has.
let openUrl = null, linkGen = 0, madeGen = -1, linkTimer = 0;
function linkStale() { linkGen++; clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 200); }
function updateOpenLink() {
  clearTimeout(linkTimer);
  if (!project) return Promise.resolve();
  if (madeGen === linkGen) return Promise.resolve();
  const gen = linkGen;
  return F.encodeShare({ name: project.name, files: project.files, active: project.active, lang: project.lang, release: project.release, hidden: [...project.hidden] }).then((data) => {
    if (gen < madeGen) return;       // a later link is already there
    openUrl = `${location.origin}/?lang=${project.lang}#p=${data}`;
    $("openBtn").href = openUrl;
    madeGen = gen;
  }, () => {});
}
$("openBtn").addEventListener("pointerenter", () => updateOpenLink());
$("openBtn").addEventListener("pointerdown", () => updateOpenLink());
$("openBtn").addEventListener("focus", () => updateOpenLink());
$("openBtn").addEventListener("click", (e) => {
  // the link has the last change: the browser opens it as it is (a new tab, a new window, ...)
  if (!project || madeGen === linkGen) return;
  // a change the link does not have yet (made a moment ago): wait for the link, then open it.
  // Chrome and Firefox allow a window a few seconds after the click; Safari would not, but it
  // almost never gets here, since pointerdown has already started making the link.
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  updateOpenLink().then(() => window.open(openUrl || "/", "_blank", "noopener"));
});

// ---------- console ----------
const out = $("out");
let atLineStart = true;
function print(text, cls) {
  if (!text) return;
  const node = cls ? Object.assign(document.createElement("span"), { className: cls, textContent: text }) : document.createTextNode(text);
  const stick = out.scrollTop + out.clientHeight >= out.scrollHeight - 4;
  out.append(node);
  atLineStart = text.endsWith("\n");
  if (stick) out.scrollTop = out.scrollHeight;
}
function printEnd(text, bad) {
  if (!atLineStart) print("\n");
  print(text, bad ? "end bad" : "end");
}
const setStatus = (text) => { $("status").textContent = text || ""; };
function openConsole(open) {
  $("console").hidden = !open;
  tell({ type: "computr:console", open, live: P.interactive() });
  tellBusy();
}
$("closeBtn").onclick = () => { if (session) session.stop(); openConsole(false); };

// ---------- running ----------
let session = null, lineWaiter = null;
function setRunning(on) {
  $("runBtn").classList.toggle("stop", on);
  $("runBtn").querySelector(".ico").textContent = on ? "■" : "▶";
  $("runText").textContent = uiT(on ? "stop" : "run");
  tellBusy();
}
function showInput(on, waiting) {
  $("stdinBox").hidden = !on;
  $("stdinBox").classList.toggle("waiting", !!waiting);
  if (on && waiting) $("stdin").focus({ preventScroll: true });
}
$("stdinBox").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!session) return;
  const line = $("stdin").value;
  $("stdin").value = "";
  print(line + "\n", "in");
  if (session.handle && session.interactive) session.handle.input(line + "\n");
  else if (lineWaiter) { const w = lineWaiter; lineWaiter = null; w(line); }
});
$("runBtn").onclick = () => { if (session) session.stop(); else if (!lock.locked) start(); };
addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && project && !$("runBtn").disabled) { e.preventDefault(); if (!session && !lock.locked) start(); }
});

async function start() {
  assist.warm();
  const lang = project.lang, files = { ...project.files };
  const me = { handle: null, stopped: false, interactive: P.interactive(),
    stop() { this.stopped = true; this.handle?.stop(); if (lineWaiter) { const w = lineWaiter; lineWaiter = null; w(null); } } };
  session = me;
  setRunning(true);
  out.textContent = ""; atLineStart = true;
  openConsole(true);
  try {
    const main = P.pickMain(lang, files, project.active, opts());
    if (!main) {
      const old = lang === "java" && project.release && project.release < 25 && P.mains("java", files, { release: 25 }).length;
      printEnd(old ? uiT("no_main_old", { v: project.release }) : uiT(lang === "c" ? "no_main_c" : "no_main_java"), true);
      return;
    }
    setStatus(t("compiling"));
    let b;
    try { b = await P.build(lang, files, main, engineT(ui), opts()); }
    catch (e) { b = { ok: false, diagnostics: [{ file: null, line: 0, message: uiT("build_failed", { msg: e?.message || e }) }] }; }
    if (me.stopped) { printEnd(uiT("end_stopped")); return; }
    if (!b.ok) {
      const list = b.diagnostics || [];
      print(uiT("compile_errors", { n: list.length }) + "\n", "err");
      for (const d of list) print(`${d.file ? d.file + ":" : ""}${d.line ? d.line + ": " : d.file ? " " : ""}${d.message}\n`, "err");
      ed.setCompilerDiagnostics(list.filter(d => (d.file || project.active) === project.active && d.line > 0).map(d => ({ line: d.line, message: d.message })));
      setStatus("");
      return;
    }
    ed.setCompilerDiagnostics([]);
    const seed = Math.floor(Math.random() * 2 ** 31), clockBase = Date.now();
    let input = "", shown = 0, res;
    const t0 = performance.now();
    for (;;) {
      let seen = 0;
      setStatus(t("running"));
      showInput(me.interactive, false);
      const h = P.run(lang, b.wasm, {
        limitSec: LIMIT_SEC,
        locale: lang === "java" ? P.browserLocale() : undefined,
        ...(me.interactive ? {} : { stdin: input, replay: true, seed, clockBase }),
        onText: (text, kind) => {
          if (!me.interactive) {        // a run again: what is already on screen is not printed twice
            const skip = Math.max(0, Math.min(text.length, shown - seen));
            seen += text.length;
            if (skip >= text.length) return;
            text = text.slice(skip);
            shown = seen;
          }
          print(text, kind === "err" ? "err" : null);
        },
        onWaiting: (w) => { if (session === me) { showInput(true, w); setStatus(w ? t("waiting") : t("running")); } },
      });
      me.handle = h;
      res = await h.promise;
      me.handle = null;
      if (res.status !== "need-input" || me.stopped) break;
      setStatus(t("waiting"));
      showInput(true, true);
      const line = await new Promise((r) => { lineWaiter = r; });
      if (line === null) { res = { status: "stopped" }; break; }
      input += line + "\n";
    }
    const sec = ((performance.now() - t0) / 1000).toLocaleString(ui, { maximumFractionDigits: 2 });
    if (res.status === "crash") {
      if (res.error) print((lang === "java" ? `Exception in thread "main" ${res.error}` : String(res.error)) + "\n", "err");
      const hint = lang === "java" ? explainException(res.error, engineT(ui)) : "";
      if (hint) print(uiT("hint", { text: hint }) + "\n", "note");
      printEnd(res.exitCode !== undefined ? uiT("end_crash", { code: res.exitCode }) : uiT("end_crash_nocode"), true);
    } else if (res.status === "timeout") printEnd(uiT("end_timeout", { sec: LIMIT_SEC }), true);
    else if (res.status === "stopped" || me.stopped) printEnd(uiT("end_stopped"));
    else { const code = res.exitCode ?? 0; printEnd(uiT("end_done", { code, sec }), code !== 0); }
  } finally {
    if (session === me) session = null;
    lineWaiter = null;
    setRunning(false);
    showInput(false);
    setStatus("");
  }
}
