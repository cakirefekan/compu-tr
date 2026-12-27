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
// (computr:check {ok: true, files}: the files without the hidden ones, for the page's next step).
// computr:carry {files}: an earlier step's files (embed.js data-from); taken while the reader has
// neither edited a file nor run a command here, and they become what Reset brings back.
// programs: compiled programs the page gives with the project (embed.js data-program: {name:
// ArrayBuffer | null}), put in the terminal's folder as executable files: a Java one (TeaVM) runs on
// the page engine, a C one (WASI) in the kernel. Not project files: no tab, not in the link to
// compu.tr; Reset puts them back. One that could not be fetched (null) is named in the first lines.
// "Open in compu.tr" (and, where the browser cannot isolate this frame, "Open the terminal in
// compu.tr") takes them along: packed in the link (#x=, app/handoff.js), or through /embed/handoff
// when they are too big for a link; the new tab's terminal has them.
// A page with many blocks keeps only some loaded (embed.js): it asks for the files with a tab
// (computr:state-request -> computr:state) before it unloads this frame and gives them back with the
// project (computr:project's state), over the page's own files (Reset still brings those back). What
// the terminal shows and runs cannot come back, so once a command has run here the frame stays
// (computr:busy).
// One block of the page runs at a time: the frame says when a compiler, Java or a program runs here
// (computr:running; ls, cat and the other tools do not count), the page locks Run, the steps and the
// terminal's input while another block runs (computr:page-busy, app/page-lock.js) and can stop what
// runs here from afar (computr:stop).
// The kernel needs a cross-origin isolated page (SharedArrayBuffer). Inside another site Chrome
// gives it through Document-Isolation-Policy (public/_headers); where the browser does not, the
// frame offers to open the terminal in compu.tr instead.
import * as P from "/app/project.js";
import * as F from "/app/files.js";
import { makeUiT } from "/app/strings.js";
import { makeT as engineT, explainException } from "/runtime/i18n.js";
import { wasmKind } from "/app/wasm-kind.js";
import { makePageLock } from "/app/page-lock.js";
import { stripOpenButton } from "/app/embed-strip.js";
import { packPrograms } from "/app/handoff.js";
import { animate } from "/app/mark.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const frameId = q.get("id");
const ui = q.get("ui") === "en" || q.get("ui") === "tr" ? q.get("ui")
  : (navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en";
const uiT = makeUiT(ui);
const E = {
  tr: { task: "Görev", right: "✓ Doğru!", expect_show: "Beklenen sonuç", expect_file: "{name} dosyası:", step_title: "Terminalde çalıştır: {cmd}", title: "Terminal", run_title: "Terminalde çalıştır (Ctrl+Enter): {cmd}", editor: "Kod düzenleyici", reset: "Sıfırla", reset_title: "Dosyaları ve terminali ilk hallerine döndürün",
    open: "{brand}'de aç", open_title: "Bu dosyaları ide.compu.tr'de terminaliyle açın: kurulum gerektirmeyen, tarayıcıda çalışan geliştirme ortamı",
    loading: "Yükleniyor…", welcome: "compu.tr terminali. Komutlar için help yazın.", files: "Dosyalar: {list}",
    programs: "Programlar: {list}", program_missing: "{name} programı yüklenemedi.",
    off: "Bu tarayıcı, terminali başka bir sitenin içinde çalıştıramıyor. compu.tr'de açabilirsiniz:",
    frame: "Terminal" },
  en: { task: "Task", right: "✓ Correct!", expect_show: "Expected result", expect_file: "File {name}:", step_title: "Run in the terminal: {cmd}", title: "Terminal", run_title: "Run in the terminal (Ctrl+Enter): {cmd}", editor: "Code editor", reset: "Reset", reset_title: "Bring the files and the terminal back as they were",
    open: "Open in {brand}", open_title: "Open these files in ide.compu.tr with its terminal: an IDE that runs in your browser, with nothing to install",
    loading: "Loading…", welcome: "compu.tr terminal. Type help for the commands.", files: "Files: {list}",
    programs: "Programs: {list}", program_missing: "The program {name} could not be loaded.",
    off: "This browser cannot run the terminal inside another site. You can open it in compu.tr:",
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
// the badge's mark: the loop once now, and again on hover or focus (brand/mark.js)
animate($("openBtn").querySelector("svg"), { once: true, hover: $("openBtn") });

const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };
let start = null;          // the project as the page gave it
let programs = {}, missing = [];   // the page's programs: path -> bytes; the names it could not fetch
let state = null;          // {files, dirs, modes}: what the terminal has made of it
let term = null;

// ---------- the project ----------
function clean(p) {
  const files = {};
  for (const [path, text] of Object.entries(p.files || {})) { const c = F.cleanPath(path); if (c && typeof text === "string") files[c] = text; }
  // no language given: the files', else the programs' (all Java: java), else c
  const progs = Object.values(programs);
  const lang = p.lang === "java" || p.lang === "c" ? p.lang : F.langOfFiles(files) || (progs.length && progs.every(b => wasmKind(b) === "java") ? "java" : "c");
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

// the page's programs: WebAssembly files with a clean name, at most 64 MB each
function takePrograms(given) {
  programs = {}; missing = [];
  if (!given || typeof given !== "object") return;
  for (const [name, buf] of Object.entries(given).slice(0, 8)) {
    const path = F.cleanPath(name);
    if (!path) continue;
    const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : null;
    if (b && b.length > 8 && b.length <= 64 << 20 && b[0] === 0 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d) programs[path] = b;
    else missing.push(path);
  }
}

async function show(p, saved) {
  start = clean(p);
  // a page file with a program's name: the file wins
  for (const x of Object.keys(programs)) if (x in start.files) delete programs[x];
  state = fresh();
  active = start.active;
  // the reader's edits from before the page unloaded this frame (files with a tab only)
  if (saved && typeof saved === "object") {
    for (const [path, text] of Object.entries(saved.files || {})) if (path in state.files && !start.hidden.has(path) && typeof text === "string") state.files[path] = text;
    if (saved.active in state.files && !start.hidden.has(saved.active)) active = saved.active;
  }
  updateOpenLink();
  showTask();
  if (start.editor) showCode();
  if (!P.interactive()) { offline(); return; }
  const M = await import("/app/terminal.js");
  await M.ready;
  const names = Object.keys(start.files).filter(x => !start.hidden.has(x)).sort();
  const progs = Object.keys(programs).sort();
  const welcome = t("welcome") + (names.length ? "\n" + t("files", { list: names.slice(0, 8).join(", ") + (names.length > 8 ? ", …" : "") }) : "")
    + (progs.length ? "\n" + t("programs", { list: progs.join(", ") }) : "")
    + missing.map(n => "\n" + t("program_missing", { name: n })).join("");
  term = M.createTerminal($("term"), {
    files: () => state.files,
    dirs: () => state.dirs,
    hidden: () => [...start.hidden],
    access: () => start.access,
    programs: () => programs,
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
    onStart: () => { if (!used) { used = true; tell({ type: "computr:busy", busy: true }); } },
    onRun: (on) => { running = on; tell({ type: "computr:running", running: on }); if (on) lock.set(false); },
    onCommand: (r) => check(r.output),
    // inside someone else's page: smaller limits than the IDE's (a fork bomb stays small)
    limits: { procs: 32, totalBytes: 512 << 20 },
  });
  if (start.cmd) term.prefill(start.cmd);
  if (lock.locked) term.setLocked(true);
  $("resetBtn").disabled = false;
  if (start.editor && (start.run || runCommand())) { $("runBtn").hidden = false; $("runBtn").disabled = false; }
}
// the browser does not isolate this frame: the terminal opens in ide.compu.tr, where it can run
function offline() {
  const box = document.createElement("div");
  box.className = "term-off";
  const p = document.createElement("p");
  p.textContent = t("off");
  // the same "compu.tr'de aç" badge as the bar's
  const go = $("openBtn").cloneNode(true);
  go.removeAttribute("id"); go.querySelector("#openText")?.removeAttribute("id");
  go.classList.add("go");
  // its mark as still (the bar's may be in the middle of its loop), then a loop of its own
  go.querySelector("[data-still]")?.style.removeProperty("display");
  go.querySelector("[data-morph]")?.style.setProperty("display", "none");
  animate(go.querySelector("svg"), { once: true, hover: go });
  go.addEventListener("click", handOff);
  go.addEventListener("auxclick", handOff);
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
let touched = false;          // the reader has edited a file here (or run a command: used)
function edited() {
  touched = true;
  clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 500);
  $("runBtn").title = t("run_title", { cmd: runCommand() });
}
async function runIt() {
  if (!term || $("runBtn").hidden || lock.locked) return;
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
    b.onclick = async () => { if (!term || lock.locked) return; term.focus(); await term.run(st.cmd); };
    lock.mark(b, lock.locked);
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
  // the files as the reader has them (not the hidden ones): the page's next step may start with them
  tell({ type: "computr:check", ok: true, files: visibleFiles() });
}

async function fromHash() {
  const m = /^#p=([A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!m) return null;
  try { return await F.decodeShare(m[1]); } catch { return null; }
}
let received = false, used = false;   // used: a command has run (what it showed cannot come back)
let running = false;                 // a compiler, Java or a program runs here
// while another block of the page runs: Run, the steps and the terminal's input are locked
const lock = makePageLock(ui, tell, (on) => {
  lock.mark($("runBtn"), on);
  for (const b of document.querySelectorAll("#steps .step")) lock.mark(b, on);
  term?.setLocked(on);
});
stripOpenButton($("openBtn"), tell);
addEventListener("message", (e) => {
  if (e.source !== parent || !e.data) return;
  if (e.data.type === "computr:state-request") { answerState(e.data.n); return; }
  if (e.data.type === "computr:page-busy") { lock.set(e.data.other && !running); return; }
  if (e.data.type === "computr:stop") { term?.stop(); return; }
  if (e.data.type === "computr:carry") { takeCarried(e.data.files); return; }
  if (e.data.type !== "computr:project" || start || received) return;
  received = true;
  takePrograms(e.data.programs);
  const saved = e.data.state;
  F.unpackHidden(e.data.project || {}).then((p) => show(p, saved));
});
// the page asks before it unloads this frame: whether it must stay, and the files with a tab
function answerState(n) {
  tell({ type: "computr:state", n, busy: used, files: start ? visibleFiles() : null, active: start ? active : null, touched: touched || used });
}
function visibleFiles() {
  const files = {};
  for (const [path, text] of Object.entries(state.files)) if (!start.hidden.has(path)) files[path] = text;
  return files;
}
// an earlier step's files (embed.js data-from): this terminal starts with them, if the reader has not
// worked here yet; they become what Reset brings back
function takeCarried(files) {
  if (!start || touched || used || !files || typeof files !== "object") return;
  for (const [path, text] of Object.entries(files)) {
    const c = F.cleanPath(path);
    if (c && typeof text === "string" && !start.hidden.has(c)) start.files[c] = text;
  }
  state = fresh();
  if (start.editor) openTab(active in state.files ? active : start.active);
  updateOpenLink();
  if (term) { term.reset(); if (start.cmd) term.prefill(start.cmd); }
}
fromHash().then((p) => {
  if (p) show(p);
  else if (frameId) tell({ type: "computr:ready" });
  else show({});           // an empty terminal
});

// ---------- open in compu.tr ----------
// The links are plain links kept up to date (the files as the terminal left them): a link opened
// after an await would be a pop-up to the browser.
let linkTimer = 0;
// the programs packed for the link: made once, when they come (the first click already has them)
const MAX_LINK = 1.5e6;
let packed = null;
function packedLink() {
  if (!Object.keys(programs).length) return Promise.resolve(null);
  return (packed ||= packPrograms(programs).catch(() => null));
}
async function updateOpenLink() {
  if (!start) return;
  try {
    // no files (a terminal with programs only): no project in the link, the terminal opens over the reader's own
    const data = Object.keys(state.files).length ? await F.encodeShare({ name: start.name, files: state.files, active: active in state.files ? active : Object.keys(state.files)[0], lang: start.lang, release: start.release, hidden: [...start.hidden], access: start.access }) : null;
    // a command that would run a program the page could not give is not written there
    const cmd = missing.length ? (start.editor ? runCommand() : "") : start.cmd || (start.editor ? runCommand() : "");
    // no files: the block's title goes along, and compu.tr opens a new project with it (never the
    // reader's last project: their own work)
    const named = data ? "" : "&name=" + encodeURIComponent(start.name || "Terminal");
    const base = `${location.origin}/?lang=${start.lang}&panel=terminal${named}${cmd ? "&cmd=" + encodeURIComponent(cmd) : ""}`;
    // the page's programs in the link itself (#x=, app/handoff.js), so that it is a plain link that
    // works from any page, one with COOP same-origin too; a link too long for that goes without them
    // and handOff carries them
    const x = await packedLink();
    const hash = [data ? "p=" + data : "", x && base.length + x.length < MAX_LINK ? "x=" + x : ""].filter(Boolean).join("&");
    const url = base + (hash ? "#" + hash : "");
    $("openBtn").href = url;
    const go = document.querySelector(".term-off .go");
    if (go) go.href = url;
  } catch { /* the link stays as it was */ }
}
$("openBtn").addEventListener("pointerenter", updateOpenLink);
$("openBtn").addEventListener("click", handOff);
$("openBtn").addEventListener("auxclick", handOff);
// The page's programs go in the link itself (#x=, above): a plain link, whatever the page around
// sends (COOP same-origin too), and the browser's "open in new tab" menu carries them as well.
// Only when they are not in it (too big for a link, or still being packed) does a click go through
// /embed/handoff: a compu.tr tab with no COOP that asks this frame for them, keeps them and opens the
// link with ?prog=<id>. A page with COOP same-origin cuts that tab off from this frame: it then opens
// the link as it is (?to=), without the programs.
function handOff(e) {
  if (!Object.keys(programs).length) return;
  if (e.type === "auxclick" ? e.button !== 1 : e.button !== 0) return;
  const url = e.currentTarget.href;
  if (/[#&]x=/.test(url)) return;          // the link has them
  const w = window.open("/embed/handoff?to=" + encodeURIComponent(url), "_blank");
  e.preventDefault();
  if (!w) { window.open(url, "_blank", "noopener"); return; }
  const answer = (m) => {
    if (m.source !== w || m.origin !== location.origin || m.data?.type !== "computr:handoff-ready") return;
    removeEventListener("message", answer);
    const copy = {};
    for (const [n, b] of Object.entries(programs)) copy[n] = b.slice().buffer;
    w.postMessage({ type: "computr:handoff", url, programs: copy }, location.origin, Object.values(copy));
  };
  addEventListener("message", answer);
}
$("openBtn").addEventListener("focus", updateOpenLink);
