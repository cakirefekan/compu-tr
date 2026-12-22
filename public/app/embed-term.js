// compu.tr embedded terminal (/embed/terminal.html): the IDE's terminal (terminal.js) over files
// that a page gives it, for other sites: a shell, coreutils, sed / awk / grep / find, gcc, with
// pipes, jobs and signals (the kernel, docs/kernel.md). The files stay in this frame's memory;
// "Sıfırla" brings them back as they were, "compu.tr'de aç" opens them as a project in the IDE,
// with its terminal open.
// The project comes from the address (#p=..., the share-link format of files.js) or, when the page
// was made by /embed.js (data-mode="terminal"), from the page around it (postMessage).
//  Options in the address: ui=tr|en, theme=light|dark, cmd= (a command written at the prompt, not
//  run), ai=1 (the computrai command on; off by default), id= (set by embed.js).
// With code among the files (.c, .h, .sh, .java), an editor stands above the terminal (unless the
// page says editor: false) and Run types its command into the terminal: the page's run, else
// "gcc <the tab's program and the .c files with no main> -o <name> && ./<name>", or "sh <script>".
// hidden: files with no tab and not in the terminal's folder (helpers, a test's main): only gcc,
// javac and java take them in, so Run's command does not name them.
// An exercise: task (its text), steps ([{label, cmd}]: buttons that run a command), expect (the
// output a command line should print) and expectFile ({name, text}: what a file should hold). After
// each command the result is checked; once it is right, the frame says so and tells the page
// (computr:check {ok: true}).
// The kernel needs a cross-origin isolated page (SharedArrayBuffer). Inside another site Chrome
// gives it through Document-Isolation-Policy (public/_headers); where the browser does not, the
// frame offers to open the terminal in compu.tr instead.
import * as P from "/app/project.js";
import * as F from "/app/files.js";
import { makeUiT } from "/app/strings.js";
import { makeT as engineT, explainException } from "/runtime/i18n.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const frameId = q.get("id");
const ui = q.get("ui") === "en" || q.get("ui") === "tr" ? q.get("ui")
  : (navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en";
const uiT = makeUiT(ui);
const E = {
  tr: { task: "Görev", right: "✓ Doğru!", expect_show: "Beklenen sonuç", expect_file: "{name} dosyası:", step_title: "Terminalde çalıştır: {cmd}", title: "Terminal", run_title: "Terminalde çalıştır (Ctrl+Enter): {cmd}", editor: "Kod düzenleyici", reset: "Sıfırla", reset_title: "Dosyaları ve terminali ilk hallerine döndürün",
    open: "{brand}'de aç", open_title: "Bu dosyaları compu.tr'de terminaliyle açın: kurulum gerektirmeyen, tarayıcıda çalışan geliştirme ortamı",
    loading: "Yükleniyor…", welcome: "compu.tr terminali. Komutlar için help yazın.", files: "Dosyalar: {list}",
    off: "Bu tarayıcı, terminali başka bir sitenin içinde çalıştıramıyor.", off_go: "Terminali compu.tr'de açın",
    frame: "Terminal" },
  en: { task: "Task", right: "✓ Correct!", expect_show: "Expected result", expect_file: "File {name}:", step_title: "Run in the terminal: {cmd}", title: "Terminal", run_title: "Run in the terminal (Ctrl+Enter): {cmd}", editor: "Code editor", reset: "Reset", reset_title: "Bring the files and the terminal back as they were",
    open: "Open in {brand}", open_title: "Open these files in compu.tr with its terminal: an IDE that runs in your browser, with nothing to install",
    loading: "Loading…", welcome: "compu.tr terminal. Type help for the commands.", files: "Files: {list}",
    off: "This browser cannot run the terminal inside another site.", off_go: "Open the terminal in compu.tr",
    frame: "Terminal" },
}[ui];
const t = (k, v) => (k in E ? E[k].replace(/\{(\w+)\}/g, (m, n) => (v && n in v ? v[n] : m)) : uiT(k, v));

document.documentElement.lang = ui;
if (frameId) document.body.classList.add("framed");
$("titleText").textContent = t("title");
$("resetText").textContent = t("reset"); $("resetBtn").title = t("reset_title");
$("openBtn").title = t("open_title");
$("openText").innerHTML = E.open.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))
  .replace("{brand}", '<b>compu<span>.tr</span></b>').replace(/^([^<]+)/, '<span class="long">$1</span>').replace(/(<\/b>)([^<]+)$/, '$1<span class="long">$2</span>');
$("loading").textContent = t("loading");

const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };
let start = null;          // the project as the page gave it
let state = null;          // {files, dirs, modes}: what the terminal has made of it
let term = null;

// ---------- the project ----------
function clean(p) {
  const files = {};
  for (const [path, text] of Object.entries(p.files || {})) { const c = F.cleanPath(path); if (c && typeof text === "string") files[c] = text; }
  const lang = p.lang === "java" || p.lang === "c" ? p.lang : F.langOfFiles(files) || "c";
  const line = (x) => String(x || "").replace(/[\r\n]+/g, " ").slice(0, 500);
  const all = Object.keys(files);
  let hidden = new Set((Array.isArray(p.hidden) ? p.hidden : []).map(F.cleanPath).filter(x => x && x in files));
  // a terminal may hide every file (the reader writes the code; gcc links the hidden files in)
  const paths = all.filter(x => !hidden.has(x));       // the files with a tab
  // hidden files that some commands may read (wc, grep, ./prog): in the kernel with that access
  const access = F.cleanAccess(p.access, files);
  for (const x of Object.keys(access)) if (!hidden.has(x)) delete access[x];
  const editor = p.editor !== false && paths.some(isSource);
  const active = paths.includes(p.active) && isSource(p.active) ? p.active : paths.find(isSource) || paths[0] || null;
  const text = (x, max) => (typeof x === "string" ? x.slice(0, max) : null);
  const steps = (Array.isArray(p.steps) ? p.steps : []).slice(0, 12).map(st => ({ label: line(st?.label).slice(0, 80), cmd: line(st?.cmd) })).filter(st => st.cmd);
  const ef = p.expectFile && F.cleanPath(p.expectFile.name) && typeof p.expectFile.text === "string" ? { name: F.cleanPath(p.expectFile.name), text: p.expectFile.text.slice(0, 20000) } : null;
  return { name: String(p.name || "").slice(0, 80), lang, files, hidden, access, ai: p.ai === true || q.get("ai") === "1", cmd: line(p.cmd || q.get("cmd")), run: line(p.run), editor, active,
    task: text(p.task, 600), steps, expect: text(p.expect, 20000), expectFile: ef,
    release: P.JAVA_RELEASES.includes(Number(p.release)) ? Number(p.release) : null };
}
const fresh = () => ({ files: { ...start.files }, dirs: [], modes: {} });
const isSource = (path) => /\.(c|h|sh|java)$/i.test(path);
const quote = (x) => (/^[\w./+-]+$/.test(x) ? x : `'${x.replace(/'/g, "'\\''")}'`);
const hasMain = (text) => /\bmain\s*\(/.test(text);
// what Run types: the page's own command, else the script in the editor, else a C program built
// and run (the tab's, or the first with a main), else a script
function runCommand() {
  if (start.run) return start.run;
  if (/\.sh$/i.test(active || "") && active in state.files) return `sh ${quote(active)}`;
  // the files in view (gcc takes the hidden ones in itself: helpers, or a test's main)
  const files = state.files, cs = Object.keys(files).filter(f => /\.c$/i.test(f) && !start.hidden.has(f)).sort();
  if (cs.length) {
    const mains = cs.filter(f => hasMain(files[f]));
    const main = mains.includes(active) ? active : mains[0] || (cs.includes(active) ? active : cs[0]);
    const prog = main.replace(/^.*\//, "").replace(/\.c$/i, "") || "prog";
    const srcs = mains.length ? cs.filter(f => f === main || !hasMain(files[f])) : cs;
    return `gcc ${srcs.map(quote).join(" ")} -o ${quote(prog)} && ./${quote(prog)}`;
  }
  const sh = /\.sh$/i.test(active || "") ? active : Object.keys(files).sort().find(f => /\.sh$/i.test(f));
  return sh ? `sh ${quote(sh)}` : "";
}

async function show(p) {
  start = clean(p);
  state = fresh();
  active = start.active;
  updateOpenLink();
  showTask();
  if (start.editor) showCode();
  if (!P.interactive()) { offline(); return; }
  const M = await import("/app/terminal.js");
  await M.ready;
  const names = Object.keys(start.files).filter(x => !start.hidden.has(x)).sort();
  const welcome = t("welcome") + (names.length ? "\n" + t("files", { list: names.slice(0, 8).join(", ") + (names.length > 8 ? ", …" : "") }) : "");
  term = M.createTerminal($("term"), {
    files: () => state.files,
    dirs: () => state.dirs,
    hidden: () => [...start.hidden],
    access: () => start.access,
    ai: start.ai,
    apply: ({ set, del, dirs }) => {
      for (const [path, text] of Object.entries(set)) state.files[path] = text;
      for (const path of del) delete state.files[path];
      state.dirs = [...dirs];
      // a command changed or removed the file in the editor (sed -i, rm): the editor follows
      const shown = Object.keys(start.files).filter(f => f in state.files && !start.hidden.has(f));
      if (start.editor && (active in set || del.includes(active))) openTab(active in state.files ? active : shown.find(isSource) || shown[0] || null);
      else if (start.editor && del.length) renderTabs();
      clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 300);
    },
    release: () => start.release || 25,
    t: (k, v) => uiT(k, v),
    et: () => engineT(ui),
    explain: (e) => explainException(e, engineT(ui)),
    locale: () => P.browserLocale(),
    uiLang: () => ui,
    pref: () => null,
    modes: () => state.modes,
    setModes: (m) => { state.modes = m; },
    history: false,
    welcome,
    onCommand: (r) => check(r.output),
    // inside someone else's page: smaller limits than the IDE's (a fork bomb stays small)
    limits: { procs: 32, totalBytes: 512 << 20 },
  });
  if (start.cmd) term.prefill(start.cmd);
  $("resetBtn").disabled = false;
  if (start.editor && (start.run || runCommand())) { $("runBtn").hidden = false; $("runBtn").disabled = false; }
}
// the browser does not isolate this frame: the terminal opens in compu.tr, where it can run
function offline() {
  const box = document.createElement("div");
  box.className = "term-off";
  const p = document.createElement("p");
  p.textContent = t("off");
  const go = document.createElement("a");
  go.className = "go"; go.target = "_blank"; go.rel = "noopener"; go.href = "/";
  go.textContent = t("off_go");
  box.append(p, go);
  $("term").replaceChildren(box);
  $("resetBtn").hidden = true;
  updateOpenLink();
}

$("resetBtn").onclick = () => {
  if (!term) return;
  state = fresh();
  updateOpenLink();
  if (start.editor) openTab(start.active);
  solved = false; setCheck();
  term.reset();
  if (start.cmd) term.prefill(start.cmd);
  term.focus();
};

// ---------- the code above the terminal ----------
let active = null;          // the file in the editor
let cm = null;              // the code editor (CodeMirror), made for the first .c / .h / .java tab
function showCode() {
  document.body.classList.add("with-code");
  $("code").hidden = false; $("title").hidden = true; $("tabs").hidden = false;
  $("tabs").setAttribute("aria-label", t("editor"));
  $("runText").textContent = uiT("run");
  openTab(active);
}
function renderTabs() {
  const tabs = $("tabs");
  tabs.textContent = "";
  // the page's files that are still there (what commands make stays in the terminal: ls, cat)
  for (const path of Object.keys(start.files).filter(f => f in state.files && !start.hidden.has(f))) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "tab"; b.setAttribute("role", "tab"); b.textContent = path.slice(path.lastIndexOf("/") + 1); b.title = path;
    b.setAttribute("aria-selected", String(path === active));
    b.onclick = () => { if (path !== active) { openTab(path); updateOpenLink(); } };
    tabs.append(b);
  }
  $("runBtn").title = t("run_title", { cmd: runCommand() });
}
async function openTab(path) {
  active = path;
  renderTabs();
  if (!path) { $("ed").hidden = true; $("txt").hidden = true; return; }
  const text = state.files[path] ?? "";
  if (/\.(c|h|java)$/i.test(path)) {
    const language = /\.java$/i.test(path) ? "java" : "c";
    if (!cm) {
      const { createEditor } = await import("/runtime/vendor/editor/editor.js");
      if (active !== path) return;
      $("ed").textContent = "";
      cm = createEditor($("ed"), {
        doc: text, language, getFiles: () => state.files,
        libraryUrls: { c: "/runtime/vendor/xcc/sysroot.bin", java: "/runtime/vendor/teavm/compile-classlib-teavm.bin" },
        labels: { syntax: uiT("syntax"), syntaxSource: uiT("src_syntax"), compilerSource: uiT("src_compiler") },
        ariaLabel: t("editor"),
        onChange: (value) => { if (active && /\.(c|h|java)$/i.test(active)) { state.files[active] = value; edited(); } },
      });
    } else if (cm.getValue() !== text) cm.setValue(text, language);
    $("ed").hidden = false; $("txt").hidden = true;
  } else {
    if ($("txt").value !== text) $("txt").value = text;
    $("txt").hidden = false; $("ed").hidden = true;
  }
}
$("txt").addEventListener("input", () => { if (active) { state.files[active] = $("txt").value; edited(); } });
$("txt").addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, "    "); } });
function edited() {
  clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 500);
  $("runBtn").title = t("run_title", { cmd: runCommand() });
}
async function runIt() {
  if (!term || $("runBtn").hidden) return;
  const cmd = runCommand();
  if (!cmd) return;
  term.focus();
  await term.run(cmd);
}
$("runBtn").onclick = runIt;
addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !$("runBtn").hidden) { e.preventDefault(); runIt(); }
});

// ---------- an exercise: task, steps, check ----------
let solved = false;
function showTask() {
  const any = start.task || start.steps.length || start.expect !== null || start.expectFile;
  $("task").hidden = !any;
  if (!any) return;
  $("taskText").hidden = !start.task;
  $("taskText").textContent = start.task ? `${t("task")}: ${start.task}` : "";
  const box = $("steps");
  box.textContent = "";
  for (const st of start.steps) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "step"; b.title = t("step_title", { cmd: st.cmd });
    const ico = document.createElement("span"); ico.className = "ico"; ico.setAttribute("aria-hidden", "true"); ico.textContent = "▶";
    b.append(ico, st.label || st.cmd);
    b.onclick = async () => { if (!term) return; term.focus(); await term.run(st.cmd); };
    box.append(b);
  }
  const hasExpect = start.expect !== null || start.expectFile;
  $("expectBtn").hidden = !hasExpect;
  $("expectBtn").textContent = t("expect_show");
  $("expect").textContent = [start.expect !== null ? start.expect.replace(/\n+$/, "") : null,
    start.expectFile ? `${t("expect_file", { name: start.expectFile.name })}\n${start.expectFile.text.replace(/\n+$/, "")}` : null].filter(x => x !== null).join("\n\n");
  setCheck();
}
$("expectBtn").onclick = () => {
  const open = $("expect").hidden;
  $("expect").hidden = !open;
  $("expectBtn").setAttribute("aria-expanded", String(open));
  // the frame's height stays; the terminal gives the room
};
function setCheck() {
  $("check").textContent = solved ? t("right") : "";
  $("check").classList.toggle("ok", solved);
}
// the same text, as a reader would see it: no colours, no spaces at the ends of lines, no empty
// lines at the start or the end
const plain = (x) => x.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r/g, "").split("\n").map(l => l.trim()).join("\n").replace(/^\n+|\n+$/g, "");
function check(output) {
  if (solved || !start || (start.expect === null && !start.expectFile)) return;
  let ok = true;
  if (start.expect !== null) ok = output !== null && plain(output) === plain(start.expect);
  if (ok && start.expectFile) { const f = state.files[start.expectFile.name]; ok = f !== undefined && plain(f) === plain(start.expectFile.text); }
  if (!ok) return;
  solved = true;
  setCheck();
  tell({ type: "computr:check", ok: true });
}

async function fromHash() {
  const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!m) return null;
  try { return await F.decodeShare(m[1]); } catch { return null; }
}
let received = false;
addEventListener("message", (e) => {
  if (e.source !== parent || !e.data || e.data.type !== "computr:project" || start || received) return;
  received = true;
  F.unpackHidden(e.data.project || {}).then(show);
});
fromHash().then((p) => {
  if (p) show(p);
  else if (frameId) tell({ type: "computr:ready" });
  else show({});           // an empty terminal
});

// ---------- open in compu.tr ----------
// The links are plain links kept up to date (the files as the terminal left them): a link opened
// after an await would be a pop-up to the browser.
let linkTimer = 0;
async function updateOpenLink() {
  if (!start) return;
  try {
    const data = await F.encodeShare({ name: start.name, files: state.files, active: active in state.files ? active : Object.keys(state.files)[0], lang: start.lang, release: start.release, hidden: [...start.hidden], access: start.access });
    const cmd = start.cmd || (start.editor ? runCommand() : "");
    const url = `${location.origin}/?lang=${start.lang}&panel=terminal${cmd ? "&cmd=" + encodeURIComponent(cmd) : ""}#p=${data}`;
    $("openBtn").href = url;
    const go = document.querySelector(".term-off .go");
    if (go) go.href = url;
  } catch { /* the link stays as it was */ }
}
$("openBtn").addEventListener("pointerenter", updateOpenLink);
$("openBtn").addEventListener("focus", updateOpenLink);
