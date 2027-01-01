// compu.tr embedded terminal (/embed/terminal.html): the IDE's terminal (terminal.js) over files
// that a page gives it, for other sites: a shell, coreutils, sed / awk / grep / find, gcc, with
// pipes, jobs and signals (the kernel, docs/kernel.md). The files stay in this frame's memory;
// "Sıfırla" brings them back as they were, "compu.tr'de aç" opens them as a project in the IDE,
// with its terminal open.
// The project comes from the address (#p=..., the share-link format of files.js) or, when the page
// was made by /embed.js (data-mode="terminal"), from the page around it (postMessage).
//  Options in the address: ui=tr|en, theme=light|dark, cmd= (a command written at the prompt, not
//  run), ai=1 (the computrai command on; off by default), id= (set by embed.js).
// With code among the files (.c, .h, .sh, .java, .py), an editor stands above the terminal (unless the
// page says editor: false) and Run types its command into the terminal: the page's run, else
// "gcc <the tab's program and the .c files with no main> -o <name> && ./<name>", "python3 <the
// program: the tab's, or the file with if __name__ == "__main__">", or "sh <script>".
// hidden: files with no tab and not in the terminal's folder (helpers, a test's main): only gcc,
// javac, java and python3 (import) take them in, so Run's command does not name them.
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
import { makeAssist } from "/app/embed-assist.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const frameId = q.get("id");
const ui = q.get("ui") === "en" || q.get("ui") === "tr" ? q.get("ui")
  : (navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en";
const uiT = makeUiT(ui);
const E = {
  tr: { task: "Görev", right: "✓ Doğru!", expect_show: "Beklenen sonuç", expect_file: "{name} dosyası:", step_title: "Terminalde çalıştır: {cmd}", title: "Terminal", run_title: "Terminalde çalıştır (Ctrl+Enter): {cmd}", editor: "Kod düzenleyici", reset: "Sıfırla", reset_title: "Dosyaları ve terminali ilk hallerine döndürün",
    todo_btn: "TODO", todo_title: "Sonraki TODO satırına git",
    matched: "{k} / {n} satır eşleşti", diff_exp: "beklenen", diff_got: "sizinki", diff_missing: "(çıktı yok)",
    open: "{brand}'de aç", open_title: "Bu dosyaları ide.compu.tr'de terminaliyle açın: kurulum gerektirmeyen, tarayıcıda çalışan geliştirme ortamı",
    loading: "Yükleniyor…", welcome: "compu.tr terminali. Komutlar için help yazın.", files: "Dosyalar: {list}",
    programs: "Programlar: {list}", program_missing: "{name} programı yüklenemedi.",
    off: "Bu tarayıcı, terminali başka bir sitenin içinde çalıştıramıyor. compu.tr'de açabilirsiniz:",
    frame: "Terminal",
    list: "Dosyalar", list_title: "Dosya listesini gösterin ya da gizleyin", list_label: "Terminalin klasöründeki dosyalar (yalnızca görüntüleme)",
    list_empty: "Klasör boş", list_program: "çalıştırılabilir dosya", list_binary: "metin olmayan dosya" },
  en: { task: "Task", right: "✓ Correct!", expect_show: "Expected result", expect_file: "File {name}:", step_title: "Run in the terminal: {cmd}", title: "Terminal", run_title: "Run in the terminal (Ctrl+Enter): {cmd}", editor: "Code editor", reset: "Reset", reset_title: "Bring the files and the terminal back as they were",
    todo_btn: "TODO", todo_title: "Jump to next TODO line",
    matched: "{k} / {n} lines matched", diff_exp: "expected", diff_got: "yours", diff_missing: "(no output)",
    open: "Open in {brand}", open_title: "Open these files in ide.compu.tr with its terminal: an IDE that runs in your browser, with nothing to install",
    loading: "Loading…", welcome: "compu.tr terminal. Type help for the commands.", files: "Files: {list}",
    programs: "Programs: {list}", program_missing: "The program {name} could not be loaded.",
    off: "This browser cannot run the terminal inside another site. You can open it in compu.tr:",
    frame: "Terminal",
    list: "Files", list_title: "Show or hide the file list", list_label: "The files in the terminal's folder (view only)",
    list_empty: "The folder is empty", list_program: "executable file", list_binary: "not a text file" },
}[ui];
const t = (k, v) => (k in E ? E[k].replace(/\{(\w+)\}/g, (m, n) => (v && n in v ? v[n] : m)) : uiT(k, v));

document.documentElement.lang = ui;
if (frameId) document.body.classList.add("framed");
$("titleText").textContent = t("title");
if ($("todoText")) $("todoText").textContent = t("todo_btn");
if ($("todoBtn")) $("todoBtn").title = t("todo_title");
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
  const lang = p.lang === "java" || p.lang === "c" || p.lang === "py" ? p.lang : F.langOfFiles(files) || (progs.length && progs.every(b => wasmKind(b) === "java") ? "java" : "c");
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
    release: P.JAVA_RELEASES.includes(Number(p.release)) ? Number(p.release) : null,
    fileList: p.fileList !== false && q.get("files") !== "0" };
}
const fresh = () => ({ files: { ...start.files }, dirs: [], modes: {} });
const isSource = (path) => /\.(c|h|sh|java|py)$/i.test(path);
// the files the code editor (CodeMirror) shows, and its language for one
const CODE = /\.(c|h|java|py)$/i;
const codeLang = (path) => (/\.java$/i.test(path) ? "java" : /\.py$/i.test(path) ? "py" : "c");
// a Python file that runs as the program: if __name__ == "__main__"
const pyMain = (text) => /^if\s+__name__\s*==\s*["']__main__["']\s*:/m.test(text);
const quote = (x) => (/^[\w./+-]+$/.test(x) ? x : `'${x.replace(/'/g, "'\\''")}'`);
const hasMain = (text) => /\bmain\s*\(/.test(text);
// what Run types: the page's own command, else the script in the editor, else a C program built
// and run (the tab's, or the first with a main), else a script
function runCommand() {
  if (start.run) return start.run;
  if (/\.sh$/i.test(active || "") && active in state.files) return `sh ${quote(active)}`;
  // Python: the tab's file if it is the program, else the one that is (if __name__ == "__main__"),
  // else the tab's
  const pys = Object.keys(state.files).filter(f => /\.py$/i.test(f) && !start.hidden.has(f)).sort();
  if (pys.length && (/\.py$/i.test(active || "") || !Object.keys(state.files).some(f => /\.c$/i.test(f) && !start.hidden.has(f)))) {
    const tab = pys.includes(active) ? active : null;
    const main = tab && pyMain(state.files[tab]) ? tab : pys.find(f => pyMain(state.files[f])) || tab || pys[0];
    return `python3 ${quote(main)}`;
  }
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
    // the reader had worked here (a draft, or before the frame was unloaded): files carried in later
    // (data-from) do not replace theirs
    if (saved.touched) touched = true;
  }
  updateOpenLink();
  showTask();
  if (start.editor) showCode(Boolean(saved));
  showList();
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
      // a command changed the code (sed -i, rm, cp): the compiler's marks are checked again
      if (start.editor && [...Object.keys(set), ...del].some(f => CODE.test(f))) assist.forget();
      // a command changed or removed the file in the editor (sed -i, rm): the editor follows
      const shown = Object.keys(start.files).filter(f => f in state.files && !start.hidden.has(f));
      if (start.editor && (active in set || del.includes(active))) openTab(active in state.files ? active : shown.find(isSource) || shown[0] || null);
      else if (start.editor && del.length) renderTabs();
      clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 300);
      scheduleList();
      if ([...Object.keys(set), ...del].some(f => f in start.files && !start.hidden.has(f))) saveDraft();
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
    onStart: () => { assist.warm(); if (!used) { used = true; tell({ type: "computr:busy", busy: true }); } },
    onRun: (on) => { running = on; tell({ type: "computr:running", running: on }); if (on) lock.set(false); },
    onCommand: (r) => check(r.output, r.line),
    // inside someone else's page: smaller limits than the IDE's (a fork bomb stays small)
    limits: { procs: 32, totalBytes: 512 << 20 },
  });
  if (start.cmd) term.prefill(start.cmd);
  if (lock.locked) term.setLocked(true);
  renderList();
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
  $("filesBtn").hidden = true; $("flist").hidden = true;   // no terminal, no files of its own
  updateOpenLink();
}

$("resetBtn").onclick = () => {
  if (!term) return;
  state = fresh();
  clearTimeout(draftTimer); tell({ type: "computr:draft", files: null });   // the draft is forgotten
  updateOpenLink();
  assist.forget();
  if (start.editor) openTab(start.active);
  solved = false; setCheck();
  clearDiff();
  term.reset();
  if (start.cmd) term.prefill(start.cmd);
  listSeen = null; renderList();
  term.focus();
};

// ---------- the code above the terminal ----------
let active = null;          // the file in the editor
let cm = null;              // the code editor (CodeMirror), made for the first .c / .h / .java / .py tab
let todoCursor = -1;
let autoJumpedTodo = false;
function findTodos(text) {
  const out = [];
  const lines = String(text || "").split("\n");
  for (let i = 0; i < lines.length; i++) if (/(?:#|\/\/)\s*TODO\b/i.test(lines[i])) out.push(i + 1);
  return out;
}
function updateTodoBtn() {
  const btn = $("todoBtn"), txt = $("todoText");
  if (!btn || !txt) return;
  const text = active ? (state?.files?.[active] ?? "") : "";
  const list = findTodos(text);
  btn.hidden = !list.length;
  txt.textContent = list.length > 1 ? `${t("todo_btn")} (${list.length})` : t("todo_btn");
}
function jumpTodo(cycle = false) {
  if (!active) return;
  const text = state?.files?.[active] ?? "";
  const list = findTodos(text);
  if (!list.length) return;
  todoCursor = cycle ? (todoCursor + 1) % list.length : 0;
  const lineNo = list[todoCursor];
  if (cm && !$("ed").hidden && cm.view) {
    const doc = cm.view.state.doc;
    if (lineNo <= doc.lines) {
      const ln = doc.line(lineNo);
      cm.view.dispatch({ selection: { anchor: ln.from }, scrollIntoView: true });
      cm.focus();
    }
  } else if (!$("txt").hidden) {
    const ta = $("txt"), lines = ta.value.split("\n");
    const pos = lines.slice(0, lineNo - 1).reduce((s, l) => s + l.length + 1, 0);
    ta.focus();
    ta.setSelectionRange(pos, pos);
    ta.scrollTop = Math.max(0, (lineNo - 4) * 19);
  }
}
async function jumpTodoIndex(index = 0) {
  let target = active && findTodos(state?.files?.[active] ?? "").length ? active : null;
  if (!target && state?.files) {
    for (const f of Object.keys(state.files)) {
      if (start?.hidden?.has(f)) continue;
      if (findTodos(state.files[f]).length) { target = f; break; }
    }
  }
  if (!target) return;
  if (target !== active) {
    await openTab(target, false);
    updateOpenLink();
  }
  const text = state?.files?.[active] ?? "";
  const list = findTodos(text);
  if (!list.length) return;
  todoCursor = Math.max(0, Math.min(Number(index) || 0, list.length - 1));
  const lineNo = list[todoCursor];
  if (cm && !$("ed").hidden && cm.view) {
    const doc = cm.view.state.doc;
    if (lineNo <= doc.lines) {
      const ln = doc.line(lineNo);
      cm.view.dispatch({ selection: { anchor: ln.from, head: ln.to }, scrollIntoView: true });
      cm.focus();
    }
  } else if (!$("txt").hidden) {
    const ta = $("txt"), lines = ta.value.split("\n");
    const startPos = lines.slice(0, lineNo - 1).reduce((s, l) => s + l.length + 1, 0);
    const endPos = startPos + (lines[lineNo - 1] || "").length;
    ta.focus();
    ta.setSelectionRange(startPos, endPos);
    ta.scrollTop = Math.max(0, (lineNo - 4) * 19);
  }
}
if ($("todoBtn")) $("todoBtn").onclick = () => jumpTodo(true);

// draggable horizontal split between code editor and terminal
const SPLIT_KEY = "computr:term-h";
function clampTermH(px) { return Math.round(Math.max(90, Math.min(Math.max(180, innerHeight - 180), px))); }
function applyTermH(px, save = false) {
  const h = clampTermH(px);
  document.documentElement.style.setProperty("--term-h", h + "px");
  if (save) try { localStorage.setItem(SPLIT_KEY, String(h)); } catch { }
  window.dispatchEvent(new Event("resize"));
}
function initSplit() {
  const bar = $("splitH");
  if (!bar) return;
  bar.hidden = false;
  try { const saved = Number(localStorage.getItem(SPLIT_KEY)); if (saved >= 90) applyTermH(saved, false); } catch { }
  if (bar.dataset.wired) return;
  bar.dataset.wired = "1";
  let startY = 0, startH = 230, dragging = false;
  bar.addEventListener("pointerdown", (e) => {
    dragging = true; startY = e.clientY; startH = $("termWrap").getBoundingClientRect().height;
    bar.classList.add("dragging"); document.body.classList.add("dragging-split");
    bar.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  bar.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    applyTermH(startH + (startY - e.clientY), false);
  });
  const end = () => {
    if (!dragging) return;
    dragging = false; bar.classList.remove("dragging"); document.body.classList.remove("dragging-split");
    applyTermH($("termWrap").getBoundingClientRect().height, true);
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
  bar.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      applyTermH($("termWrap").getBoundingClientRect().height + (e.key === "ArrowUp" ? 24 : -24), true);
    }
  });
}

function showCode(hasSaved = false) {
  document.body.classList.add("with-code");
  $("code").hidden = false; $("title").hidden = true; $("tabs").hidden = false;
  $("tabs").setAttribute("aria-label", t("editor"));
  $("runText").textContent = uiT("run");
  initSplit();
  openTab(active, !hasSaved);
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
async function openTab(path, maybeJumpTodo = false) {
  active = path;
  todoCursor = -1;
  renderTabs();
  if (!path) { $("ed").hidden = true; $("txt").hidden = true; updateTodoBtn(); return; }
  const text = state.files[path] ?? "";
  if (CODE.test(path)) {
    const language = codeLang(path);
    if (!cm) {
      const { createEditor } = await import("/runtime/vendor/editor/editor.js");
      if (active !== path) return;
      $("ed").textContent = "";
      cm = createEditor($("ed"), {
        doc: text, language, getFiles: () => state.files,
        libraryUrls: { c: "/runtime/vendor/xcc/sysroot.bin", java: "/runtime/vendor/teavm/compile-classlib-teavm.bin" },
        labels: { syntax: uiT("syntax"), syntaxSource: uiT("src_syntax"), compilerSource: uiT("src_compiler") },
        ariaLabel: t("editor"),
        // the IDE's help: jedi for Python, the compiler's marks, go to definition (embed-assist.js)
        complete: assist.complete, hover: assist.hover,
        onChange: (value) => { if (active && CODE.test(active)) { state.files[active] = value; edited(); assist.edited(active); } },
      });
      assist.attach($("ed"), () => cm?.view);
    } else if (cm.getValue() !== text) cm.setValue(text, language);
    assist.shown(path, cm);
    $("ed").hidden = false; $("txt").hidden = true;
  } else {
    if ($("txt").value !== text) $("txt").value = text;
    $("txt").hidden = false; $("ed").hidden = true;
  }
  updateTodoBtn();
  if (maybeJumpTodo && !autoJumpedTodo && findTodos(text).length) {
    autoJumpedTodo = true;
    requestAnimationFrame(() => jumpTodo(false));
  }
}
$("txt").addEventListener("input", () => { if (active) { state.files[active] = $("txt").value; edited(); } });
$("txt").addEventListener("keydown", (e) => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); document.execCommand("insertText", false, "    "); } });
// the IDE's help while writing; hidden files are read (imports, headers), never opened
const assist = makeAssist({
  ui, files: () => state.files, hidden: () => start.hidden, release: () => start.release || 25, active: () => active,
  open: async (path, line) => {
    if (path !== active) { await openTab(path); updateOpenLink(); }
    if (!cm || active !== path) return;
    const doc = cm.view.state.doc, ln = doc.line(Math.max(1, Math.min(line || 1, doc.lines)));
    const lead = ln.text.length - ln.text.trimStart().length;
    cm.view.dispatch({ selection: { anchor: ln.from + lead }, scrollIntoView: true });
    cm.focus();
  },
});
let touched = false;          // the reader has edited a file here (or run a command: used)
function edited() {
  touched = true;
  updateTodoBtn();
  saveDraft();
  clearTimeout(linkTimer); linkTimer = setTimeout(updateOpenLink, 500);
  scheduleList(400);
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

// ---------- the file list: what ls -R would show, read only ----------
// A column at the terminal's right (a strip above it in a narrow frame) with every file and folder
// of the terminal's folder and its size, the terminal's own files too (gcc's program); kept up to
// date after each command; the names are not links: cat and ls are for that. Hidden files are not
// in it, nor dot files (as ls). "Dosyalar" in the bar folds it away. fileList: false (embed.js
// data-files="false", files=0 in the address): no list.
let listOpen = true, listTimer = 0;
let listSeen = null;        // path -> what it was at the last render (a new or changed one is marked)
function showList() {
  if (!start.fileList) return;
  $("filesBtn").hidden = false;
  $("filesText").textContent = t("list");
  $("filesBtn").title = t("list_title");
  $("fhead").textContent = t("list");
  $("flist").setAttribute("aria-label", t("list_label"));
  $("flist").hidden = !listOpen;
}
$("filesBtn").onclick = () => {
  listOpen = !listOpen;
  $("flist").hidden = !listOpen;
  $("filesBtn").setAttribute("aria-expanded", String(listOpen));
};
const scheduleList = (ms = 60) => { clearTimeout(listTimer); listTimer = setTimeout(renderList, ms); };
const sizeText = (n) => (n < 1024 ? `${n} B` : n < 1 << 20 ? `${(n / 1024).toLocaleString(ui, { maximumFractionDigits: 1 })} KB` : `${(n / 1048576).toLocaleString(ui, { maximumFractionDigits: 1 })} MB`);
function renderList() {
  if (!term || !start?.fileList || !term.listing) return;
  const { files, dirs } = term.listing();
  const dot = (path) => path.split("/").some(x => x.startsWith("."));
  const entries = new Map();     // path -> {dir, size, exe}
  for (const d of dirs) if (!dot(d)) entries.set(d, { dir: true });
  for (const f of files) if (!dot(f.path)) entries.set(f.path, { dir: false, size: f.size, exe: f.exe });
  // folders first at each level, then the files, by name
  const key = (path) => path.split("/").map((x, i, all) => (i < all.length - 1 || entries.get(path).dir ? "0" : "1") + x).join("\0");
  const paths = [...entries.keys()].sort((a, b) => (key(a) < key(b) ? -1 : 1));
  const seen = new Map(), fresh = [];
  const box = $("fitems");
  box.textContent = "";
  for (const path of paths) {
    const e = entries.get(path), slash = path.lastIndexOf("/");
    const text = !e.dir && typeof state.files[path] === "string" ? state.files[path] : null;
    const sig = e.dir ? "d" : text !== null ? "t" + text : "b" + e.size;
    seen.set(path, sig);
    const li = document.createElement("li");
    li.className = e.dir ? "dir" : e.exe ? "exe" : "";
    if (e.dir && paths.some(x => x.startsWith(path + "/"))) li.classList.add("parent");
    const depth = path.split("/").length - 1;
    if (depth) li.style.setProperty("--depth", String(depth));
    const n = document.createElement("span");
    n.className = "n";
    if (slash > 0) { const pre = document.createElement("span"); pre.className = "pre"; pre.textContent = path.slice(0, slash + 1); n.append(pre); }
    n.append(path.slice(slash + 1) + (e.dir ? "/" : e.exe ? "*" : ""));
    li.append(n);
    if (!e.dir) { const sz = document.createElement("span"); sz.className = "s"; sz.textContent = sizeText(e.size); li.append(sz); }
    // the first lines of a text file on hover (cat shows it all)
    li.title = e.dir ? path + "/" : text !== null
      ? path + "\n\n" + text.split("\n").slice(0, 6).map(l => (l.length > 80 ? l.slice(0, 79) + "…" : l)).join("\n") + (text.split("\n").length > 6 ? "\n…" : "")
      : `${path} (${t(e.exe ? "list_program" : "list_binary")})`;
    if (listSeen && listSeen.get(path) !== sig) { li.classList.add("new"); fresh.push(li); }
    box.append(li);
  }
  if (!paths.length) { const li = document.createElement("li"); li.className = "empty"; li.textContent = t("list_empty"); box.append(li); }
  listSeen = seen;
  const count = files.filter(f => !dot(f.path)).length;
  $("fcount").textContent = String(count);
  if (fresh.length) {
    // into view inside the list only (scrollIntoView would scroll the page around the frame too)
    const r = fresh[0].getBoundingClientRect(), bx = box.getBoundingClientRect();
    if (r.top < bx.top || r.bottom > bx.bottom) box.scrollTop += r.top - bx.top - 8;
    if (r.left < bx.left || r.right > bx.right) box.scrollLeft += r.left - bx.left - 8;
    requestAnimationFrame(() => requestAnimationFrame(() => { for (const li of fresh) li.classList.add("fade"); }));
  }
}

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
  if (solved) $("check").classList.remove("miss");
}
function clearDiff() {
  const box = $("diff");
  if (!box) return;
  box.hidden = true;
  box.textContent = "";
  $("check").classList.remove("miss");
  if (!solved) $("check").textContent = "";
}
// skip diff noise for inspection-only commands unless the exercise itself runs them
function isInspectCmd(line) {
  const cmd = String(line || "").trim();
  if (!cmd) return true;
  const own = String(start?.cmd || start?.run || "").trim();
  const m = /^(\w+)/.exec(cmd);
  if (m && own && new RegExp("^" + m[1] + "\\b", "i").test(own)) return false;
  return /^(ls|ll|cat|head|tail|pwd|cd|clear|help|which|wc|stat|file|grep)\b/i.test(cmd) || /^echo\s*$/i.test(cmd);
}
function showDiff(expText, gotText) {
  const box = $("diff");
  if (!box) return;
  const expLines = plain(expText).split("\n");
  const gotPlain = plain(gotText);
  const gotLines = gotPlain ? gotPlain.split("\n") : [];
  let matched = 0;
  box.textContent = "";
  for (let i = 0; i < expLines.length; i++) {
    const exp = expLines[i], got = i < gotLines.length ? gotLines[i] : null;
    if (got === exp) {
      matched++;
      const row = document.createElement("div");
      row.className = "d-ok";
      row.textContent = "✓ " + exp;
      box.append(row);
    } else {
      const row = document.createElement("div");
      row.className = "d-bad";
      const s1 = document.createElement("span"), c1 = document.createElement("code");
      s1.textContent = `✗ ${t("diff_exp")}: `; c1.textContent = exp; s1.append(c1);
      const s2 = document.createElement("span"), c2 = document.createElement("code");
      s2.textContent = `   ${t("diff_got")}: `; c2.textContent = got !== null ? got : t("diff_missing");
      if (got === null) c2.className = "d-miss-lbl";
      s2.append(c2);
      row.append(s1, s2);
      box.append(row);
    }
  }
  for (let i = expLines.length; i < Math.min(gotLines.length, expLines.length + 3); i++) {
    const row = document.createElement("div"), c = document.createElement("code");
    row.className = "d-extra"; row.textContent = "+ "; c.textContent = gotLines[i]; row.append(c);
    box.append(row);
  }
  $("check").textContent = "✗ " + t("matched", { k: matched, n: expLines.length });
  $("check").classList.remove("ok");
  $("check").classList.add("miss");
  box.hidden = false;
}
// skip diff noise for auxiliary step buttons (e.g. python3 kontrol.py)
function isAuxStepCmd(line) {
  const c = plain(line || "");
  const own = plain(start?.run || start?.cmd || "");
  if (!c || (own && c === own)) return false;
  return Array.isArray(start?.steps) && start.steps.some((st) => plain(st.cmd || "") === c);
}
function pythonErrorHint(errLine, isEn) {
  if (/KeyError:/.test(errLine)) return isEn ? "Key not in dict — check membership (in) or .get() before indexing/popping." : "Anahtar sözlükte yok — erişmeden/silmeden önce in veya .get() ile kontrol edin.";
  if (/IndexError:/.test(errLine)) return isEn ? "List index out of bounds — check loop range or % frames wraparound." : "Liste indeksi sınır dışı — döngü aralığını veya % frames dairesel dönüşü kontrol edin.";
  if (/UnboundLocalError:/.test(errLine)) return isEn ? "Variable read before assignment in this function." : "Değişken bu işlev içinde değer atanmadan okunmuş.";
  if (/NameError:/.test(errLine)) return isEn ? "Undefined variable name — check spelling." : "Tanımsız değişken adı — yazımını kontrol edin.";
  if (/ZeroDivisionError:/.test(errLine)) return isEn ? "Division by zero — guard empty list lengths before dividing." : "Sıfıra bölme — bölmeden önce liste uzunluğunun sıfır olmadığını denetleyin.";
  if (/SyntaxError:|IndentationError:/.test(errLine)) return isEn ? "Syntax or indentation error — check colons, parentheses, and 4-space indents." : "Sözdizimi veya girinti hatası — iki nokta, parantez ve 4 boşluklu girintileri kontrol edin.";
  return "";
}
function isPyTraceback(text) {
  return /Traceback \(most recent call last\):/.test(text) ||
    /^(SyntaxError|IndentationError|NameError|TypeError|KeyError|IndexError|ValueError|ZeroDivisionError|UnboundLocalError):/m.test(plain(text));
}
function showPyError(gotText) {
  const box = $("diff");
  if (!box) return;
  const lines = plain(gotText).split("\n").filter(Boolean);
  const errLine = lines[lines.length - 1] || "Error";
  const isEn = document.documentElement.lang === "en";
  const hint = pythonErrorHint(errLine, isEn);
  box.textContent = "";
  const r1 = document.createElement("div"); r1.className = "d-bad";
  const c1 = document.createElement("code"); c1.textContent = errLine;
  r1.append(document.createTextNode("✗ "), c1);
  box.append(r1);
  if (hint) {
    const r2 = document.createElement("div"); r2.className = "d-extra";
    r2.textContent = "💡 " + hint;
    box.append(r2);
  }
  $("check").textContent = "✗ " + (isEn ? "Runtime error" : "Çalıştırma hatası");
  $("check").classList.remove("ok");
  $("check").classList.add("miss");
  box.hidden = false;
}
// the same text, as a reader would see it: no colours, no spaces at the ends of lines, no empty
// lines at the start or the end
const plain = (x) => x.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r/g, "").split("\n").map(l => l.trim()).join("\n").replace(/^\n+|\n+$/g, "");
function check(output, line) {
  if (solved || !start || (start.expect === null && !start.expectFile)) return;
  if (isAuxStepCmd(line)) { clearDiff(); return; }
  let ok = true;
  if (start.expect !== null) ok = output !== null && plain(output) === plain(start.expect);
  if (ok && start.expectFile) { const f = state.files[start.expectFile.name]; ok = f !== undefined && plain(f) === plain(start.expectFile.text); }
  if (!ok) {
    if (start.expect !== null && output !== null && line && !isInspectCmd(line)) {
      if (isPyTraceback(output)) showPyError(output);
      else showDiff(start.expect, output);
      tell({ type: "computr:check", ok: false });
    }
    return;
  }
  solved = true;
  clearDiff();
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
  if (e.data.type === "computr:symbols") { assist.setSymbols(e.data.map); return; }
  if (e.data.type === "computr:jump-todo") { jumpTodoIndex(e.data.index); return; }
  if (e.data.type === "computr:theme") {
    const th = e.data.theme;
    if (th === "light" || th === "dark") document.documentElement.dataset.theme = th;
    else delete document.documentElement.dataset.theme;
    return;
  }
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
// the draft: the page's files with a tab as the reader has them, kept by the page (embed.js) in its
// browser's localStorage a moment after each change; files: null once they are as the page gave them
let draftTimer = 0;
function saveDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    const files = {};
    let changed = false;
    for (const path of Object.keys(start.files)) {
      if (start.hidden.has(path) || !(path in state.files)) continue;
      files[path] = state.files[path];
      if (state.files[path] !== start.files[path]) changed = true;
    }
    tell({ type: "computr:draft", files: changed ? files : null, active });
  }, 500);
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
  assist.forget();
  if (start.editor) openTab(active in state.files ? active : start.active);
  updateOpenLink();
  if (term) { term.reset(); if (start.cmd) term.prefill(start.cmd); listSeen = null; renderList(); }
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
