// The IDE's terminal: a POSIX shell (shell.js reads it, sh-run.js runs it) over the project's files.
// Programs run in the kernel (kernel/, docs/kernel.md): uutils coreutils and the other tools
// (vendor/coreutils, vendor/tools) and the students' compiled C programs, as processes with pipes,
// process groups and signals. javac / java / gcc run on the page, on top of the engine (project.js).
//
// The file system is the project's: "/" is its folder. Text files that commands create or change
// become project files; other files (compiled programs, .class files, binary output) stay in the
// terminal until the page is closed.
//
// The screen is xterm.js (vendor/xterm); the line being typed is edited here (history, Tab
// completion, pasted lines, Ctrl+C / Ctrl+D / Ctrl+Z), for the shell and for a program's input.
//
// host: {files(), dirs(), apply({set, del, dirs}), release(), t(key, vars) (the page's texts),
//        et() (the engine's texts), explain(exception) (a hint), locale(), uiLang(), openFile(path),
//        pref(key), modes(), setModes(m), history (false: the commands typed are not kept),
//        hidden() (project files kept out of the terminal's folder: only gcc / javac / java use
//        them), access() ({path: [patterns]}: hidden files that only those commands or programs
//        may read, put in the kernel with that access and never in the page's copy), ai (false: the computrai command is off), welcome (the first line; null: none), onStart(line) (a command line starts), onRun(on) (a compiler, Java,
//        computrai or a program of the folder runs: true at the first, false when none is left), onCommand({line, output, status}) (after each command
//        line: what it wrote to the screen, escapes included), limits (the kernel's: {procs, pagesPerProc, totalBytes}),
//        programs() ({path: Uint8Array}: compiled programs put in the terminal's folder at the start
//        and on reset, never project files: an embed's data-program), classes() ({path: Uint8Array}:
//        the class files javac wrote here before, put back at the start and on reset) and
//        setClasses({path: Uint8Array}) (they changed: the IDE keeps them with the project) and
//        cwd() (the folder the shell starts in, "" for "/": the IDE's home folder has every project in
//        it and starts in the open one's) and serve(address, method) (the preview's server, app/serve.js:
//        curl answers /onizle/... with it; without it there is no curl, as in an embed, whose terminal
//        must not read the visitor's projects)}. openFile, cwd and serve may be missing.
import * as P from "./project.js";
import { parse, ParseError } from "./shell.js";
import { Shell, ExitSignal, Interrupted, ShellError, BUILTIN_NAMES } from "./sh-run.js";
import { EPIPE, readAll } from "./sh-streams.js";
import { Kernel, WIFEXITED, WEXITSTATUS, WTERMSIG, WIFSTOPPED, WSTOPSIG } from "./kernel/client.js";
import { norm, parentOf } from "./kernel/vfs.js";
import { touchKeys } from "./term-keys.js";
import { wasmKind } from "./wasm-kind.js";
import { outline } from "./outline.js";
import { Terminal } from "./vendor/xterm/xterm.mjs";
import { FitAddon } from "./vendor/xterm/addon-fit.mjs";
import { Unicode11Addon } from "./vendor/xterm/addon-unicode11.mjs";

// xterm's style sheet, before the first terminal is made (createTerminal waits for this)
export const ready = new Promise((resolve) => {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/app/vendor/xterm/xterm.css" });
  link.onload = link.onerror = () => resolve();
  document.head.append(link);
});

const COREUTILS = ["sleep", "base64", "basename", "cat", "comm", "cp", "cut", "date", "dirname", "expand", "expr", "factor",
  "fmt", "fold", "head", "join", "ls", "mkdir", "mv", "nl", "numfmt", "od", "paste", "printenv", "realpath", "rm", "rmdir",
  "seq", "shuf", "sort", "split", "tac", "tail", "tee", "touch", "tr", "tsort", "unexpand", "uniq", "wc", "yes"];
const COMPILERS = ["javac", "java", "gcc", "cc", "clang", "python3", "python"];
// small language models in the browser (app/ai/): run on the page, loaded when first used
const PAGE_COMMANDS = ["computrai"];
// the other tools (vendor/tools, scripts/build-tools.sh): name -> [wasm file, words before the arguments]
const TOOLS = {
  sed: ["sed", []], find: ["find", []], awk: ["awk", []], grep: ["grep", []], egrep: ["grep", ["-E"]], fgrep: ["grep", ["-F"]],
  diff: ["diffutils", ["diff"]], cmp: ["diffutils", ["cmp"]],
  // the SQLite shell (scripts/build-sqlite.sh): sqlite3 okul.db, the project's .db files (host.bins)
  sqlite3: ["sqlite3", []],
};
// tools whose arguments are mostly patterns or programs: a "/..." is a path only when it exists
const PATTERN_ARGS = new Set(["sed", "awk", "grep", "egrep", "fgrep", "sqlite3"]);
// commands whose arguments are text, not file names (their "/..." stays as it is)
const TEXT_ARGS = new Set(["expr", "seq", "factor", "yes", "numfmt", "basename", "dirname", "printenv", "date"]);
const enc = new TextEncoder(), dec = new TextDecoder();
const strictDec = new TextDecoder("utf-8", { fatal: true });   // textOf: null for what is not UTF-8
const CLASS_MAGIC = [0xca, 0xfe, 0xba, 0xbe];
const isWasm = (d) => d && d.length > 8 && d[0] === 0 && d[1] === 0x61 && d[2] === 0x73 && d[3] === 0x6d;
const isClass = (d) => d && d.length > 4 && CLASS_MAGIC.every((b, i) => d[i] === b);
// an SQLite database file (the SQL workspace's .db files: host.bins): its name, and its bytes (an empty
// file is an empty database to SQLite)
const DB_NAME = /\.(db|sqlite3?)$/i;
const SQLITE_MAGIC = [...new TextEncoder().encode("SQLite format 3"), 0];
const isDb = (a, d) => DB_NAME.test(a) && d && (d.length === 0 || (d.length >= 16 && SQLITE_MAGIC.every((b, i) => d[i] === b)));
// the text of a file the project can keep (UTF-8, no NUL), else null
const textOf = (data, nul = false) => {
  if (!nul && data.includes(0)) return null;
  try { return strictDec.decode(data); } catch { return null; }
};
const MAX_TEXT = 1 << 20;            // a bigger file stays in the terminal (the browser's storage is small)
const TRAPS = { oob: 1, div0: 1, stack: 1, unreachable: 1, other: 1 };
// columns a text takes on the screen (as Unicode 11 counts them, near enough: wide East Asian
// characters and emoji 2, combining marks 0)
function width(s) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c < 32 || (c >= 0x7f && c < 0xa0)) continue;
    if ((c >= 0x300 && c <= 0x36f) || (c >= 0x1ab0 && c <= 0x1aff) || (c >= 0x20d0 && c <= 0x20ff) || (c >= 0xfe00 && c <= 0xfe0f) || (c >= 0xfe20 && c <= 0xfe2f) || c === 0x200b || c === 0x200c || c === 0x200d) continue;
    w += (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf && c !== 0x303f) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) ||
      (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1f64f) ||
      (c >= 0x1f900 && c <= 0x1f9ff) || (c >= 0x1f680 && c <= 0x1f6ff) || (c >= 0x20000 && c <= 0x3fffd) ? 2 : 1;
  }
  return w;
}

export function createTerminal(root, host) {
  const t = host.t;
  if (!P.interactive()) {
    root.replaceChildren(el("div", { class: "cls-note term-off", text: t("term_unavailable") }));
    return { focus() { }, reset() { }, refresh() { }, setScreenReader() { } };
  }
  // ---------- state ----------
  const welcome = host.welcome === undefined ? t("term_welcome") : host.welcome;
  let history = [];
  const keepHistory = host.history !== false;
  if (keepHistory) try { history = JSON.parse(localStorage.getItem("computr:term-history") || "[]"); } catch { history = []; }
  let hpos = history.length, draft = "";
  // the file system: {files: Map<path, {data, mtime}>, dirs: Map<path, mtime>}
  let fs = { files: new Map(), dirs: new Map([["/", Date.now()]]) };
  const known = new Map();      // path -> the project text it was made from
  const knownData = new Map();  // path -> the bytes made from that text (unchanged while the same object)
  let coreutils = null;         // Promise<WebAssembly.Module>

  // ---------- screen: xterm.js ----------
  const box = el("div", { class: "term-x" });
  root.replaceChildren(box);
  const xt = new Terminal({
    allowProposedApi: true,            // the Unicode 11 widths
    convertEol: true,                  // "\n" from programs starts a new line
    scrollback: 5000,
    cursorBlink: true,
    fontFamily: look().font, fontSize: look().size, lineHeight: 1.15,
    theme: look().theme,
    screenReaderMode: host.pref("term-screen-reader") === "1",
    rightClickSelectsWord: true,
  });
  const fit = new FitAddon();
  xt.loadAddon(fit);
  xt.loadAddon(new Unicode11Addon());
  xt.unicode.activeVersion = "11";
  xt.open(box);
  let last = "\n";                     // the last character written (for the line a message starts on)
  const SGR = { err: "31", note: "2", prompt: "1;32" };
  // what a command line wrote to the screen, for host.onCommand (an embed's exercise check)
  let capture = null;
  const capDec = new TextDecoder();
  function write(text, cls = "") {
    if (!text) return;
    if (capture) capture.push(text);
    last = text[text.length - 1];
    xt.write(SGR[cls] ? `\x1b[${SGR[cls]}m${text}\x1b[0m` : text);
  }
  const println = (s = "", cls = "") => write(s + "\n", cls);
  function clear() { hideInput(); xt.write("\x1b[2J\x1b[3J\x1b[H"); last = "\n"; }
  // output to the screen: resolves once xterm has drawn it (so a fast program waits for the screen)
  const ttyOut = { tty: true, write: (b) => outBytes(b, "") };
  const ttyErr = { tty: true, write: (b) => outBytes(b, "31") };
  function outBytes(b, sgr) {
    if (typeof b === "string") b = enc.encode(b);
    if (!b.length) return undefined;
    if (capture) capture.push(capDec.decode(b, { stream: true }));
    // a line being typed for a program: output goes before it, the line is drawn again after
    const editing = busy && (ed.anchor || editPending);
    if (editing) hideInput();
    last = String.fromCharCode(b[b.length - 1]);
    const p = new Promise((resolve) => {
      if (sgr) xt.write(`\x1b[${sgr}m`);
      xt.write(b, sgr ? undefined : resolve);
      if (sgr) xt.write("\x1b[39m", resolve);
    });
    if (editing) startEdit();
    return p;
  }
  let ps2 = false;                     // a command goes on: the "> " prompt
  const prompt = () => (ps2 ? "> " : `computr:${sh.cwd}$ `);
  // the prompt is drawn once xterm has drawn what came before; a newer showPrompt (a reset right after
  // the start: the programs or the project came) drops the older one, so the line has one prompt
  let promptGen = 0;
  function showPrompt() {
    unanchor();
    const gen = ++promptGen;
    // a program's output that did not end its line
    xt.write("", () => {
      if (gen !== promptGen) return;
      if (xt.buffer.active.cursorX !== 0) xt.write("\r\n");
      // jobs that ended or stopped in the background
      if (!ps2 && notices.length) {
        for (const job of notices.splice(0)) {
          if (!jobs.includes(job)) continue;
          const { cur, prev } = marks();
          xt.write(jobLine(job, job === cur ? "+" : job === prev ? "-" : " ").replace(/ &\n$/, "\n"));
          if (job.state === "done") removeJob(job);
        }
      }
      xt.write(`\x1b[1;32m${prompt()}\x1b[0m`);
      last = " ";
      startEdit();
    });
  }
  const columns = () => xt.cols;
  // the IDE's theme and code font
  function look() {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    const dark = document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const ansi = dark
      ? ["#5f5f62", v("--fail"), v("--pass"), v("--warn"), v("--accent"), "#d49cff", "#6fd3cf", "#d8d8d4", "#8a8a8e", "#ffb3ab", "#8ee0ad", "#ffd08a", "#b5ccff", "#e6c2ff", "#9be8e4", "#ffffff"]
      : ["#131313", v("--fail"), v("--pass"), v("--warn"), v("--accent"), "#8e2a9c", "#0f7c78", "#6b6b68", "#5f5f5c", "#d8392f", "#23944c", "#a86a00", "#3a5fe0", "#a83bb8", "#159892", "#3b3b3a"];
    const names = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
    const theme = { background: v("--code-bg"), foreground: v("--fg"), cursor: v("--accent"), cursorAccent: v("--code-bg"),
      selectionBackground: v("--accent-line"), selectionInactiveBackground: v("--hover") };
    names.forEach((n, i) => { theme[n] = ansi[i]; theme["bright" + n[0].toUpperCase() + n.slice(1)] = ansi[i + 8]; });
    return { font: v("--code-font") || "monospace", size: parseFloat(v("--code-size")) || 13, theme };
  }
  function applyLook() {
    const l = look();
    xt.options.theme = l.theme;
    if (xt.options.fontFamily !== l.font || xt.options.fontSize !== l.size) { xt.options.fontFamily = l.font; xt.options.fontSize = l.size; refit(); }
  }
  new MutationObserver(applyLook).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-font", "style"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyLook);
  // the terminal follows the panel's size; the line being typed is drawn again after the reflow
  function refit() {
    if (!box.offsetWidth || !box.offsetHeight) return;
    const editing = !!ed.anchor;
    if (editing) { hideInput(); unanchor(); }
    xt.write("", () => {
      try { fit.fit(); } catch { /* not shown yet */ }
      if (editing) startEdit();
    });
  }
  new ResizeObserver(() => refit()).observe(box);
  document.fonts?.ready.then(() => { xt.options.fontFamily = look().font; refit(); });

  // ---------- the project's files ----------
  const proj = (a) => a.slice(1);
  // hidden files (an exercise's helpers or tests): not in the terminal's folder (ls, cat, find and
  // the programs do not see them); the compilers take them in (hiddenSources)
  const hiddenList = () => host.hidden?.() || [];
  function shownFiles() {
    const all = host.files(), h = hiddenList();
    if (!h.length) return all;
    const out = {};
    for (const [p, text] of Object.entries(all)) if (!h.includes(p)) out[p] = text;
    return out;
  }
  // the hidden files with these extensions: path -> text
  const hiddenSources = (re) => { const all = host.files(), out = {}; for (const p of hiddenList()) if (re.test(p) && typeof all[p] === "string") out[p] = all[p]; return out; };
  // hidden files some commands may read (wc, grep, ./prog): in the kernel with their access, never
  // in the page's copy; the shell does not open them (a program started with one does)
  let restrictedKnown = new Map();     // "/path" -> what was sent (text and access)
  const restrictedOf = () => { const acc = host.access?.() || {}, h = hiddenList(); return Object.keys(acc).filter(p => h.includes(p) && acc[p]?.length); };
  const isRestricted = (a) => restrictedKnown.has(a) || restrictedOf().includes(proj(a));
  function syncRestricted() {
    if (!k) return;
    const all = host.files(), acc = host.access?.() || {}, want = new Map();
    for (const p of restrictedOf()) if (typeof all[p] === "string") want.set("/" + p, { text: all[p], access: acc[p] });
    for (const [a, w] of want) {
      const key = w.access.join(" ") + "\n" + w.text;
      if (restrictedKnown.get(a) === key) continue;
      if (parentOf(a) !== "/") k.mkdir(parentOf(a));
      k.setFile(a, enc.encode(w.text), { access: w.access });
      restrictedKnown.set(a, key);
    }
    for (const a of [...restrictedKnown.keys()]) if (!want.has(a)) { k.setFile(a, null); restrictedKnown.delete(a); }
  }
  function syncIn() {
    syncRestricted();
    const files = shownFiles(), now = Date.now();
    const keep = new Map();
    for (const [p, text] of Object.entries(files)) {
      const a = "/" + p, old = fs.files.get(a);
      if (old && known.get(a) === text) { keep.set(a, old); continue; }
      const data = enc.encode(text);
      keep.set(a, { data, mtime: now });
      known.set(a, text); knownData.set(a, data);
      pageWrites++; k?.setFile(a, data);   // the editor changed it: the kernel's copy too
    }
    // the terminal's own files (programs, binary output) stay
    for (const [a, f] of fs.files) if (!keep.has(a) && !known.has(a)) keep.set(a, f);
    for (const a of [...known.keys()]) if (files[proj(a)] === undefined) { known.delete(a); knownData.delete(a); keep.delete(a); k?.setFile(a, null); }
    const dirs = new Map([["/", fs.dirs.get("/") || now]]);
    const addDir = (d) => { for (let x = d; x !== "/"; x = parentOf(x)) if (!dirs.has(x)) dirs.set(x, fs.dirs.get(x) || now); };
    for (const a of keep.keys()) addDir(parentOf(a));
    for (const d of host.dirs()) addDir("/" + d);
    // the project's folders in the kernel: new ones made, ones deleted in the editor removed
    for (const d of dirs.keys()) if (d !== "/" && !fs.dirs.has(d)) k?.mkdir(d);
    for (const d of knownDirs) if (!dirs.has(d)) { k?.remove(d); pageWrites++; }
    knownDirs = new Set([...dirs.keys()].filter(d => d !== "/"));
    fs.files = keep; fs.dirs = dirs;
    syncBins();                           // a Run of the SQL workspace changed a database file
    if (!fs.dirs.has(sh.cwd)) sh.cwd = "/";
  }
  function syncOut() {
    const set = {}, del = [], big = [];
    const files = host.files(), hidden = hiddenList();
    const forget = (a) => { known.delete(a); knownData.delete(a); };
    for (const [a, f] of fs.files) {
      if (hidden.includes(proj(a))) continue;      // a file made here with a hidden file's name stays here
      if (knownData.get(a) === f.data && files[proj(a)] === known.get(a)) continue;   // not touched
      const was = known.has(a);
      if (!was && (isWasm(f.data) || isClass(f.data) || isDb(a, f.data))) continue;
      const text = textOf(f.data, was);
      if (text === null || f.data.length > MAX_TEXT) {     // binary or too big: the terminal keeps it
        if (text !== null && !bigShown.has(a)) { big.push(proj(a)); bigShown.add(a); }
        if (was) { forget(a); del.push(proj(a)); }
        continue;
      }
      known.set(a, text); knownData.set(a, f.data);
      if (files[proj(a)] !== text) set[proj(a)] = text;
    }
    for (const a of [...known.keys()]) if (!fs.files.has(a)) { forget(a); if (files[proj(a)] !== undefined) del.push(proj(a)); }
    // folders with no project file in them are the project's empty folders (the deepest ones)
    const used = new Set();
    for (const a of known.keys()) for (let d = parentOf(a); d !== "/"; d = parentOf(d)) used.add(d);
    // a folder of class files (javac -d bin) is build output, not an empty folder of the project
    for (const [a, f] of fs.files) if (a.endsWith(".class") && !known.has(a) && isClass(f.data)) for (let d = parentOf(a); d !== "/"; d = parentOf(d)) used.add(d);
    // and a folder with a database file in it is the project's too (host.bins keeps the file)
    for (const [a, f] of fs.files) if (!known.has(a) && isDb(a, f.data)) for (let d = parentOf(a); d !== "/"; d = parentOf(d)) used.add(d);
    const empty = [...fs.dirs.keys()].filter(d => d !== "/" && !used.has(d));
    const dirs = empty.filter(d => !empty.some(x => x.startsWith(d + "/"))).map(proj);
    host.apply({ set, del, dirs });
    saveClasses();
    saveBins();
    for (const p of big) println(t("term_big", { name: p, size: (fs.files.get("/" + p).data.length / 1048576).toFixed(1) }), "note");
  }
  const bigShown = new Set();
  // the host's compiled programs (an embed's data-program): files of the terminal, not of the
  // project (no tab, not in a share link), executable; Reset brings them back
  // and the class files javac wrote here before (host.classes: the IDE keeps them with the project,
  // out of its files: no tab, not in a share link)
  function installPrograms() {
    const now = Date.now();
    const put = (p, data) => {
      const a = "/" + p;
      fs.files.set(a, { data, mtime: now });
      for (let d = parentOf(a); !fs.dirs.has(d); d = parentOf(d)) fs.dirs.set(d, now);
    };
    for (const [p, data] of Object.entries(host.programs?.() || {})) if (data instanceof Uint8Array && isWasm(data)) put(p, data);
    installBins();
    savedClasses = new Map();
    for (const [p, data] of Object.entries(host.classes?.() || {})) {
      if (!(data instanceof Uint8Array) || !isClass(data) || !p.endsWith(".class") || fs.files.has("/" + p)) continue;
      put(p, data);
      savedClasses.set("/" + p, data);
    }
  }
  // the project's database files (host.bins: the SQL workspace's .db files): in the folder like the
  // project's files; what sqlite3 (or rm, mv, cp) changes goes back with host.setBins
  let savedBins = new Map();          // "/path" -> bytes, as the host has them
  function installBins() {
    savedBins = new Map();
    const now = Date.now();
    for (const [p, data] of Object.entries(host.bins?.() || {})) {
      if (!isDb(p, data)) continue;
      const a = "/" + p;
      fs.files.set(a, { data, mtime: now });
      for (let d = parentOf(a); !fs.dirs.has(d); d = parentOf(d)) fs.dirs.set(d, now);
      savedBins.set(a, data);
    }
  }
  // the host changed them (a Run of the SQL workspace, a new or deleted .db file): the folder follows
  function syncBins() {
    if (!host.bins) return;
    const want = host.bins() || {}, now = Date.now();
    for (const [p, data] of Object.entries(want)) {
      const a = "/" + p;
      if (!isDb(p, data) || savedBins.get(a) === data) continue;
      fs.files.set(a, { data, mtime: now });
      for (let d = parentOf(a); d !== "/"; d = parentOf(d)) { if (!fs.dirs.has(d)) { fs.dirs.set(d, now); k?.mkdir(d); } }
      pageWrites++; k?.setFile(a, data);
      savedBins.set(a, data);
    }
    for (const a of [...savedBins.keys()]) {
      if (want[proj(a)] !== undefined) continue;
      savedBins.delete(a);
      if (fs.files.has(a)) { fs.files.delete(a); pageWrites++; k?.setFile(a, null); }
    }
  }
  function saveBins() {
    if (!host.setBins) return;
    const now = new Map();
    for (const [a, f] of fs.files) if (!known.has(a) && isDb(a, f.data)) now.set(a, f.data);
    let same = now.size === savedBins.size;
    if (same) for (const [a, d] of now) {
      const o = savedBins.get(a);
      if (!o || o.length !== d.length || (o !== d && !o.every((x, i) => x === d[i]))) { same = false; break; }
    }
    if (same) return;
    savedBins = now;
    const out = {};
    for (const [a, d] of now) out[proj(a)] = d;
    try { host.setBins(out); } catch (e) { console.error(e); }
  }
  // the class files of the folder changed (javac, rm, mv): the host keeps them (host.setClasses)
  let savedClasses = new Map();       // "/path" -> bytes, as the host has them
  function saveClasses() {
    if (!host.setClasses) return;
    const now = new Map();
    for (const [a, f] of fs.files) if (a.endsWith(".class") && !known.has(a) && isClass(f.data)) now.set(a, f.data);
    let same = now.size === savedClasses.size;
    if (same) for (const [a, d] of now) {
      const o = savedClasses.get(a);
      if (!o || o.length !== d.length || (o !== d && !o.every((x, i) => x === d[i]))) { same = false; break; }
    }
    if (same) return;
    savedClasses = now;
    const out = {};
    for (const [a, d] of now) out[proj(a)] = d;
    try { host.setClasses(out); } catch (e) { console.error(e); }
  }
  let knownDirs = new Set();          // the project's folders at the last sync
  const isDir = (a) => fs.dirs.has(a);
  const fileData = (a) => fs.files.get(a)?.data ?? null;
  function writeFile(a, data, append = false) {
    const old = fs.files.get(a);
    if (append && old) {
      const all = new Uint8Array(old.data.length + data.length);
      all.set(old.data); all.set(data, old.data.length);
      data = all;
    }
    fs.files.set(a, { data, mtime: Date.now() });
    for (let d = parentOf(a); !fs.dirs.has(d); d = parentOf(d)) fs.dirs.set(d, Date.now());
    pageWrites++;
    k?.setFile(a, data);
  }
  const list = (dir) => {
    const pre = dir === "/" ? "/" : dir + "/", out = [];
    for (const d of fs.dirs.keys()) if (d !== dir && d.startsWith(pre) && !d.slice(pre.length).includes("/")) out.push([d.slice(pre.length), true]);
    for (const p of fs.files.keys()) if (p.startsWith(pre) && !p.slice(pre.length).includes("/")) out.push([p.slice(pre.length), false]);
    return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  };
  // permission bits (chmod), kept with the project: 644 for text, 755 for programs and folders
  const modes = new Map(Object.entries(host.modes?.() || {}).map(([k, v]) => ["/" + k, v]));
  const modeOf = (a) => modes.get(a) ?? (isDir(a) ? 0o755 : (isWasm(fileData(a)) ? 0o755 : 0o644));
  function setMode(a, m) {
    modes.set(a, m & 0o7777);
    host.setModes?.(Object.fromEntries([...modes].filter(([k]) => fs.files.has(k) || fs.dirs.has(k)).map(([k, v]) => [proj(k), v])));
  }
  const sysFs = {
    abs: (p, cwd) => norm(p.startsWith("/") ? p : cwd + "/" + p),
    restricted: (a) => isRestricted(a),
    mode: modeOf, setMode,
    parent: parentOf,
    isDir, isFile: (a) => fs.files.has(a),
    read: fileData,
    write: (a, data, append) => writeFile(a, data, append),
    list, mtime: (a) => fs.files.get(a)?.mtime ?? fs.dirs.get(a) ?? null,
    size: (a) => fs.files.get(a)?.data.length ?? 0,
    executable: (a) => (modeOf(a) & 0o111) !== 0,
  };

  // ---------- the terminal as a file: /dev/tty ----------
  // The shell's own reads (read, a page builtin) take a line here: readFor(job) gives the next line
  // typed (Enter), or what was typed before Ctrl+D; null at Ctrl+D on an empty line; PARKED when the
  // job was stopped meanwhile. Programs in the kernel read the kernel's tty, which gets the lines the
  // editor sends there (k.input / k.eof).
  const PARKED = Symbol("parked");
  let reader = null;                   // {resolve, job}: the shell's read waiting for a line
  const ttyBack = [];
  const ttyIn = {
    readFor(job) {
      if (ttyBack.length) return Promise.resolve(ttyBack.shift());
      return new Promise((resolve) => { reader = { resolve, job }; startEdit(); });
    },
    unread(b) { if (b && b.length) ttyBack.unshift(b); },
    // the reader ended: a line still being typed goes back to the shell
    cancelFor(job, value = null) {
      if (!reader || (job && reader.job !== job)) return;
      const r = reader; reader = null;
      inbox = ed.buf + inbox;
      dropInput();
      r.resolve(value);
    },
  };
  // a job's terminal input: a job in the background that reads it stops (SIGTTIN), as with bash
  function jobTty(job) {
    return {
      tty: true, kernelTty: true,
      async read() {
        for (;;) {
          while (fgJob !== job) {
            if (job.state === "done") return null;
            if (job.state === "running") stopJob(job, SIG.TTIN);
            await new Promise((r) => job.contWaiters.push(r));
          }
          const b = await ttyIn.readFor(job);
          if (b !== PARKED) return b;
        }
      },
      unread: (b) => ttyIn.unread(b),
      cancel: () => ttyIn.cancelFor(job),
    };
  }

  // ---------- the kernel (kernel/, docs/kernel.md): programs, pipes, process groups, signals ----------
  // The page shell is pid 1. The file system lives in the kernel; fs here is its mirror, which the
  // shell reads (globs, tests, redirections) and the project sync uses: refreshed after each program
  // and when the kernel reports changes; the shell's own writes go to both.
  let k = null, kernelReady = null, registered = new Set(), pageWrites = 0, refreshTimer = 0;
  const crashes = new Map();           // pid -> the error text of a trap (a crash)
  function startKernel() {
    k = new Kernel({
      onTty: (b) => { outBytes(b, ""); },
      onChanged: () => { clearTimeout(refreshTimer); refreshTimer = setTimeout(() => refreshFs().then(() => { if (!busy) { try { syncOut(); } catch { /* next command */ } } }), 80); },
      onExit: (pid, status, error) => { if (error) crashes.set(pid, error); reapSoon(); },
      onContinued: (pid) => { const job = jobOfPid(pid); if (job) resumePage(job); },
      onPageSignal: (pid, sig) => pageSignal(pid, sig),
      // a signal to the shell itself (kill 1): the interactive shell ignores all but SIGKILL
      onSignal: (sig) => { if (sig === SIG.KILL) setTimeout(() => { println(sigText(sig), "err"); restart(); }); },
    });
    registered = new Set();
    restrictedKnown = new Map();
    // limits: the host's (an embed in another site asks for smaller ones), else the kernel's own
    kernelReady = k.init(fs, {}, host.limits ? { limits: host.limits } : {});
    // while the terminal waits for its first command, the commands it runs most (coreutils) are
    // loaded and compiled quietly, so that the first one does not wait for them
    const mine = k;
    setTimeout(() => { if (k === mine) kernelReady.then(() => register("coreutils")).catch(() => { }); }, 300);
  }
  // the shell's own processes in the kernel (page processes): a "( ... ) &" job, a script. pid ->
  // {job, ctl}. A signal to one is for the shell's interpreter running it.
  const pageProcs = new Map();
  function pageSignal(pid, sig) {
    const rec = pageProcs.get(pid);
    if (!rec) return;
    const { job, ctl } = rec;
    const kind = sigKind(sig);
    if (kind === "term") {
      if (sig === SIG.KILL) ctl.cancelled = new Interrupted(sig);
      else ctl.signal = sig;
      for (const kid of [...ctl.kids]) kid.cancel(sig);
      if (job) { job.lastSignal = sig; ttyIn.cancelFor(job); if (job.state === "stopped") resumePage(job); }
    } else if (kind === "stop" && job) pausePage(job, sig);
    else if (kind === "cont" && job) resumePage(job);
  }
  // a page process for the shell s: its own group (pgid 0) or the group of its job
  async function pageProcess(s, argv, job, { lead = false } = {}) {
    await kernelReady;
    const pp = await k.pageProcess({ argv, pgid: lead ? 0 : job?.pgid ?? 0, ppid: s.pid > 1 ? s.pid : undefined, cwd: s.cwd,
      foreground: !!job && !job.pgid && fgJob === job });
    if (job) { if (!job.pgid) job.pgid = pp.pgid; job.all.add(pp.pid); }
    parentOfPage.set(pp.pid, s.pid > 1 ? s.pid : 0);
    return pp.pid;
  }
  // a page process ends; its parent (the shell, or the page process that started it) collects it
  const parentOfPage = new Map();
  function endPage(pid, code, signal = 0) {
    k.pageExit(pid, code, signal);
    pageProcs.delete(pid);
    k.wait(pid, 0, parentOfPage.get(pid) || 0);
    parentOfPage.delete(pid);
  }
  // pid 1 is the shell, so it is also init: the children it was given (their parent ended before
  // them) are collected when they end, so that no zombie is left in ps
  const waiting = new Set();           // pids that runKernel waits for itself
  let reapTimer = 0;
  function reapSoon() {
    clearTimeout(reapTimer);
    const mine = k;
    reapTimer = setTimeout(async () => {
      if (k !== mine) return;
      for (const p of k.ps ? await k.ps() : []) {
        if (p.state === "zombie" && p.ppid === 1 && !waiting.has(p.pid) && !pageProcs.has(p.pid) && !parentOfPage.has(p.pid)) k.wait(p.pid);
      }
    }, 60);
  }
  async function refreshFs() {
    for (;;) {
      const before = pageWrites;
      const r = await k.request({ t: "fs", op: "snapshot" });
      if (before !== pageWrites) continue;   // the shell wrote meanwhile: ask again
      if (r.fs) {
        for (const [a, f] of r.fs.files) if (f && f.access) r.fs.files.delete(a);
        fs.files = r.fs.files; fs.dirs = r.fs.dirs;
      }
      return;
    }
  }
  // the commands the kernel runs by name (also for a C program's execvp)
  const KERNEL_COREUTILS = ["cat", "cp", "echo", "head", "tail", "ls", "mkdir", "mv", "rm", "rmdir", "sort", "uniq", "wc", "tr", "cut", "touch", "seq",
    "tee", "basename", "dirname", "printf", "true", "false", "test", "date", "sleep", "nl", "tac", "paste", "expr", "fold", "od", "yes", "comm", "join",
    "expand", "unexpand", "fmt", "factor", "shuf", "split", "base64", "printenv", "realpath", "tsort", "numfmt"];
  async function register(file) {
    if (registered.has(file)) return;
    if (file === "coreutils") {
      const m = await loadCoreutils();
      if (!registered.has(file)) k.addBuiltins(Object.fromEntries(KERNEL_COREUTILS.map(n => [n, m])));
    } else {
      const m = await loadTool(file);
      if (!registered.has(file)) k.addBuiltins(file === "grep" ? { grep: m, egrep: m, fgrep: m } : { [file]: m });
    }
    registered.add(file);
  }

  // ---------- the shell ----------
  const sys = {
    fs: sysFs,
    // help: the web line only where curl is (the IDE's terminal)
    t: (k, v) => (k === "term_help" && host.serve ? t(k, v) + "\n" + t("term_help_web") : t(k, v)),
    tty: { in: { tty: true, kernelTty: true, read: () => ttyIn.readFor(fgJob), unread: (b) => ttyIn.unread(b) }, out: ttyOut, err: ttyErr },
    external,
    pipe: () => newPipe(),
    noBuiltins: new Set(["sleep"]),
    has: (n) => COREUTILS.includes(n) || COMPILERS.includes(n) || n in TOOLS || PAGE_COMMANDS.includes(n) || (n === "curl" && !!host.serve),
    pathOf: (n) => (COMPILERS.includes(n) || PAGE_COMMANDS.includes(n) || n === "curl" ? "/usr/bin/" : "/bin/") + n,
    isatty: (fd) => fd <= 2,
    history: async (args, io, s) => {
      if (args[0] === "-c") { history = []; saveHistory(); return 0; }
      const n = args.length && /^\d+$/.test(args[0]) ? +args[0] : history.length;
      const from = history.length - Math.min(n, history.length);
      await s.out(io, history.slice(from).map((h, i) => `${String(from + i + 1).padStart(5)}  ${h}\n`).join(""));
      return 0;
    },
    jobs: { background },
    spawnScript: async (s, argv) => {
      const job = s.ctl.job;
      const pid = await pageProcess(s, argv, job);
      pageProcs.set(pid, { job, ctl: s.ctl });
      return { pid, end: (code) => endPage(pid, code ?? 0) };
    },
    builtins: {
      jobs: (args, io, s) => jobsBuiltin(args, io, s),
      fg: (args, io, s) => fgBuiltin(args, io, s),
      bg: (args, io, s) => bgBuiltin(args, io, s),
      wait: (args, io, s) => waitBuiltin(args, io, s),
      kill: (args, io, s) => killBuiltin(args, io, s),
      disown: (args, io, s) => disownBuiltin(args, io, s),
      ps: (args, io, s) => psBuiltin(args, io, s),
      open: async (args, io, s) => {
        let code = 0;
        for (const a of args) {
          const p = sysFs.abs(a, s.cwd);
          if (!host.openFile) { await s.err(io, `open: ${t("term_no_editor")}\n`); return 1; }
          if (known.has(p) && host.files()[proj(p)] !== undefined) host.openFile(proj(p));
          else { await s.err(io, `open: ${a}: ${fs.files.has(p) ? t("term_not_text") : t("term_no_file")}\n`); code = 1; }
        }
        return code;
      },
    },
  };
  let sh;
  function newShell() {
    sh = new Shell(sys, { name: "sh", pid: 1 });
    sh.ppid = 0;
    sh.interactive = true;
    for (const [k2, v] of Object.entries({ HOME: "/", USER: "computr", LOGNAME: "computr", HOSTNAME: "computr", SHELL: "/bin/sh", PATH: "/usr/bin:/bin",
      TERM: "xterm-256color", LANG: host.uiLang() === "tr" ? "tr_TR.UTF-8" : "en_US.UTF-8" })) sh.setVar(k2, v, { exported: true });
    sh.setVar("IFS", " \t\n");
    sh.setVar("PS1", "computr:\\w$ ");
    sh.setVar("OPTIND", "1");
  }

  // ---------- jobs: kernel process groups, with the shell's numbers and notices ----------
  // A job is a command line or a "cmd &". Its programs run in the kernel in one process group
  // (job.pgid: the first program's pid); the shell's own part (builtins, loops, functions) runs on
  // the page and pauses or ends with it (ctl: sh-run.js).
  const SIG = { HUP: 1, INT: 2, QUIT: 3, KILL: 9, USR1: 10, SEGV: 11, USR2: 12, PIPE: 13, ALRM: 14, TERM: 15, CHLD: 17, CONT: 18, STOP: 19, TSTP: 20, TTIN: 21, TTOU: 22 };
  const SIG_NAMES = Object.fromEntries(Object.entries(SIG).map(([n, v]) => [v, n]));
  const sigNum = (x) => { const s2 = String(x).toUpperCase().replace(/^SIG/, ""); if (/^\d+$/.test(s2)) return +s2 <= 64 ? +s2 : null; return SIG[s2] ?? null; };
  const sigKind = (sig) => ([SIG.STOP, SIG.TSTP, SIG.TTIN, SIG.TTOU].includes(sig) ? "stop" : sig === SIG.CONT ? "cont" : [SIG.CHLD, 23, 28].includes(sig) ? "ignore" : sig === 0 ? "none" : "term");
  const jobs = [];                     // jobs with a number: in the background or stopped
  let fgJob = null;                    // the job that has the terminal (Ctrl+C, Ctrl+Z, its reads)
  const notices = [];                  // "[1]+  Done   sleep 3", shown before the next prompt
  const scriptJobs = [];               // background jobs of scripts (no number; wait finds them)
  const STOPPED = Symbol("stopped");
  // the folder the shell starts in (host.cwd): the open project's, in the IDE's home folder
  const startCwd = () => { const c = host.cwd?.(); if (c) sh.cwd = "/" + c; };
  newShell();
  startCwd();
  installPrograms();
  startKernel();
  const newCtl = () => ({ cancelled: null, signal: null, paused: null, resume: null, kids: new Set() });
  function makeJob(text, ctl) {
    const job = { id: 0, text, ctl, bg: false, state: "running", status: null, sig: null, pgid: null, pids: new Set(), all: new Set(),
      promise: null, spawned: null, stopWaiters: [], contWaiters: [], touched: Date.now() };
    ctl.job = job;
    return job;
  }
  const jobOfPid = (pid) => jobs.concat(scriptJobs, fgJob ? [fgJob] : []).find(j => j.state !== "done" && (j.pgid === pid || j.all.has(pid))) || null;
  // the page's part of a job stops (its programs were stopped by the kernel, or are being)
  function pausePage(job, sig) {
    if (job.state !== "running") return false;
    job.state = "stopped"; job.sig = sig; job.touched = Date.now();
    const ctl = job.ctl;
    if (!ctl.paused) ctl.paused = new Promise((r) => { ctl.resume = r; });
    for (const kid of ctl.kids) kid.stop();
    // a read of the terminal it was doing waits until it is in the foreground again
    ttyIn.cancelFor(job, PARKED);
    for (const w of job.stopWaiters.splice(0)) w();
    if (job.bg) { addJob(job); notices.push(job); }
    return true;
  }
  function resumePage(job) {
    if (job.state !== "stopped") return;
    job.state = "running"; job.sig = null; job.touched = Date.now();
    const ctl = job.ctl, r = ctl.resume;
    ctl.paused = null; ctl.resume = null;
    r?.();
    for (const kid of ctl.kids) kid.cont();
    for (const w of job.contWaiters.splice(0)) w();
  }
  // the job has processes in the kernel (programs, or the shell's own page processes): a signal to
  // the job goes to them, and they decide what it does (a program may ignore or handle it); the
  // kernel then reports the stop or the end. Otherwise it is only the shell's own work in pid 1.
  const hasProcs = (job) => !!job.pgid && (job.pids.size > 0 || [...pageProcs.keys()].some(p => job.all.has(p)));
  function stopJob(job, sig = SIG.TSTP) {
    if (job.state !== "running") return;
    if (hasProcs(job)) k.kill(-job.pgid, sig);   // stopped when the kernel says so (runKernel, onPageSignal)
    else pausePage(job, sig);
  }
  function contJob(job) {
    if (job.state !== "stopped") return;
    resumePage(job);
    if (job.pgid) k.kill(-job.pgid, SIG.CONT);
  }
  // a signal that ends: the programs get it from the kernel; the shell running the job takes it at
  // its next step (a trap of the script, or the end)
  function killJob(job, sig) {
    if (job.state === "done") return;
    const ctl = job.ctl;
    // work run by the page itself (a Java program) does not handle signals: it ends
    for (const kid of [...ctl.kids]) kid.cancel(sig);
    if (hasProcs(job)) {
      k.kill(-job.pgid, sig);
      if (job.state === "stopped" && sig !== SIG.KILL) contJob(job);   // so that it gets it, as bash does
      return;
    }
    if (sig === SIG.KILL) ctl.cancelled = new Interrupted(sig);
    else ctl.signal = sig;
    ttyIn.cancelFor(job);
    if (job.state === "stopped") contJob(job);
  }
  function jobSignal(job, sig) {
    const kind = sigKind(sig);
    if (kind === "term") killJob(job, sig);
    else if (kind === "stop") stopJob(job, sig);
    else if (kind === "cont") contJob(job);
  }
  function addJob(job) {
    if (job.id) return;
    job.id = jobs.length ? Math.max(...jobs.map(j => j.id)) + 1 : 1;
    jobs.push(job);
  }
  function removeJob(job) {
    const i = jobs.indexOf(job);
    if (i >= 0) jobs.splice(i, 1);
  }
  // + the current job (the last stopped, else the last started), - the one before
  function marks() {
    const list = [...jobs].sort((a, b) => (b.state === "stopped") - (a.state === "stopped") || b.touched - a.touched);
    return { cur: list[0] || null, prev: list[1] || null };
  }
  const sigText = (sig) => ({ 1: "Hangup", 2: "Interrupt", 3: "Quit", 4: "Illegal instruction", 6: "Aborted", 8: "Floating point exception", 9: "Killed", 11: "Segmentation fault", 13: "Broken pipe", 14: "Alarm clock", 15: "Terminated", 10: "User defined signal 1", 12: "User defined signal 2" })[sig] || `Signal ${sig}`;
  function stateText(job) {
    if (job.state === "running") return "Running";
    if (job.state === "stopped") return job.sig === SIG.TTIN ? "Stopped (tty input)" : job.sig === SIG.STOP ? "Stopped (signal)" : "Stopped";
    if (job.status > 128 && job.killedBy) return sigText(job.status - 128);
    return job.status ? `Exit ${job.status}` : "Done";
  }
  function jobLine(job, mark, { pid = false } = {}) {
    const st = stateText(job);
    return `[${job.id}]${mark} ${pid && job.pgid ? String(job.pgid).padStart(6) + " " : " "}${st.padEnd(24)}${job.text}${job.state === "running" ? " &" : ""}\n`;
  }
  // a job runs: fn() -> status; errors end it
  function runJob(job, fn, onError) {
    job.promise = (async () => {
      let code;
      try { code = await fn(); }
      catch (e) {
        if (e instanceof Interrupted) { code = 128 + e.sig; job.killedBy = e.sig; }
        else if (e instanceof EPIPE) code = 141;
        else if (onError) code = await onError(e);
        else if (e instanceof ExitSignal) code = e.code;
        else if (e instanceof ShellError || e instanceof ParseError) { println(`sh: ${e.message}`, "err"); code = e instanceof ParseError ? 2 : 1; }
        else { println(String(e && e.message || e), "err"); console.error(e); code = 1; }
      }
      if (code > 128 && job.lastSignal === code - 128) job.killedBy = code - 128;
      job.state = "done"; job.status = code; job.touched = Date.now();
      job.spawned?.(null);
      if (job.leader) endPage(job.leader, job.killedBy ? 0 : code, job.killedBy || 0);
      for (const w of job.contWaiters.splice(0)) w();
      if (job.bg && job.id) {
        notices.push(job);
        if (!busy) { refreshFs().then(() => { try { syncOut(); } catch { /* next command */ } }); }
      }
      return code;
    })();
    return job.promise;
  }
  // the job has the terminal until it ends or stops; returns its status (128 + signal when stopped)
  async function foreground(job) {
    const before = fgJob;
    fgJob = job;
    job.bg = false;
    if (job.pgid) k.fg(job.pgid);
    // fg of a program that reads the terminal: what is typed goes to it again
    if (ttyReading() && !ed.anchor) startEdit();
    const stopped = new Promise((r) => job.stopWaiters.push(() => r(STOPPED)));
    const r = await Promise.race([job.promise, stopped]);
    fgJob = before;
    k.fg(before?.pgid || 1);
    if (r === STOPPED) {
      addJob(job);
      const { cur } = marks();
      write(`\n[${job.id}]${cur === job ? "+" : "-"}  ${stateText(job).padEnd(24)}${job.text}\n`);
      return 128 + (job.sig || SIG.TSTP);
    }
    if (job.id) removeJob(job);
    return r;
  }
  // cmd & : a job of its own, in its own process group
  async function background(s, node, io) {
    const c = s.clone();
    c.ctl = newCtl();
    const job = makeJob(node.text || "", c.ctl);
    job.bg = true;
    const bio = { ...io };
    if (bio[0]?.kernelTty) bio[0] = jobTty(job);
    const spawned = new Promise((r) => { job.spawned = r; });
    const body = node.type === "andor" ? { type: "group", body: { type: "list", items: [{ node, bg: false }] }, redirs: [] } : node;
    // $!: a single program is the job's process (it leads the group); a job of the shell's own
    // commands (a loop, ( ... ), a function) is a page process that leads it, and its programs join
    const first = node.type === "simple" && node.words.length ? node.words[0].map(p => p.v ?? "").join("") : null;
    const program = first && !s.funcs.has(first) && (!BUILTIN_NAMES.includes(first) || sys.noBuiltins.has(first));
    if (!program) {
      // the shell's own jobs are processes too: bounded as the kernel bounds programs
      if (pageProcs.size >= (host.limits?.procs || 64)) { await s.err(io, `sh: fork: ${t("term_eagain")}\n`); return 1; }
      job.leader = await pageProcess(s, [first || "sh"], job, { lead: true });
      c.pid = job.leader;
      pageProcs.set(job.leader, { job, ctl: c.ctl });
    }
    runJob(job, () => c.execIsolated(body, bio));
    const pid = program ? await spawned : job.leader;
    s.lastBg = pid ?? "";
    if (s.interactive) { addJob(job); write(`[${job.id}] ${pid ?? ""}\n`); }
    else { scriptJobs.push(job); for (let i = scriptJobs.length - 1; i >= 0; i--) if (scriptJobs[i].state === "done" && scriptJobs[i].reaped) scriptJobs.splice(i, 1); }
    return 0;
  }
  // %1 %% %+ %- %name %?text, or a pid
  function findJob(spec) {
    const { cur, prev } = marks();
    if (spec === undefined || spec === "%%" || spec === "%+" || spec === "%") return cur;
    if (spec === "%-") return prev;
    if (/^%\d+$/.test(spec)) return jobs.find(j => j.id === +spec.slice(1)) || null;
    if (spec.startsWith("%?")) return jobs.find(j => j.text.includes(spec.slice(2))) || null;
    if (spec.startsWith("%")) return jobs.find(j => j.text.startsWith(spec.slice(1))) || null;
    if (/^\d+$/.test(spec)) return jobs.concat(scriptJobs).find(j => j.pgid === +spec || j.all.has(+spec)) || null;
    return null;
  }
  async function jobsBuiltin(args, io, s) {
    const l = args.includes("-l"), p = args.includes("-p"), r = args.includes("-r"), st = args.includes("-s");
    const specs = args.filter(a => !a.startsWith("-"));
    const { cur, prev } = marks();
    let list = specs.length ? specs.map(x => findJob(x)).filter(Boolean) : [...jobs];
    if (r) list = list.filter(j => j.state === "running");
    if (st) list = list.filter(j => j.state === "stopped");
    let out = "";
    for (const j of list.sort((a, b) => a.id - b.id)) {
      if (p) { out += (j.pgid ?? "") + "\n"; continue; }
      out += jobLine(j, j === cur ? "+" : j === prev ? "-" : " ", { pid: l });
      if (j.state === "done") { removeJob(j); const i = notices.indexOf(j); if (i >= 0) notices.splice(i, 1); }
    }
    await s.out(io, out);
    return 0;
  }
  async function fgBuiltin(args, io, s) {
    const job = findJob(args[0]);
    if (!job) { await s.err(io, `fg: ${args[0] ?? "current"}: no such job\n`); return 1; }
    await s.out(io, job.text + "\n");
    const i = notices.indexOf(job); if (i >= 0) notices.splice(i, 1);
    contJob(job);
    return foreground(job);
  }
  async function bgBuiltin(args, io, s) {
    const list = args.length ? args.map(a => findJob(a)) : [findJob(undefined)];
    let code = 0;
    for (const job of list) {
      if (!job) { await s.err(io, `bg: ${args[0] ?? "current"}: no such job\n`); code = 1; continue; }
      if (job.state === "running") { await s.err(io, `bg: job ${job.id} already in background\n`); continue; }
      job.bg = true;
      contJob(job);
      const { cur } = marks();
      await s.out(io, `[${job.id}]${cur === job ? "+" : "-"} ${job.text} &\n`);
    }
    return code;
  }
  async function waitBuiltin(args, io, s) {
    const specs = args.filter(a => a !== "-n");
    let targets;
    if (specs.length) {
      targets = [];
      for (const a of specs) {
        const job = findJob(a);
        if (!job) { await s.err(io, `wait: ${a.startsWith("%") ? a + ": no such job" : "pid " + a + " is not a child of this shell"}\n`); targets.push(null); continue; }
        targets.push(job);
      }
    } else targets = (s.interactive ? jobs : scriptJobs).filter(j => j.state !== "done");
    let code = 0;
    try {
      if (args.includes("-n") && targets.filter(Boolean).length) code = await cancellable(s, Promise.race(targets.filter(Boolean).map(j => j.promise)));
      else for (const job of targets) {
        if (!job) { code = 127; continue; }
        code = await cancellable(s, job.promise);
        job.reaped = true;
        if (job.id) { const i = notices.indexOf(job); if (i >= 0) notices.splice(i, 1); removeJob(job); }
      }
    } catch (e) {
      if (!(e instanceof Interrupted)) throw e;
      await s.gate();              // a trap for the signal, or the end
      return 128 + (e.sig || 2);
    }
    return code;
  }
  async function killBuiltin(args, io, s) {
    if (!args.length) { await s.err(io, "kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n"); return 2; }
    if (args[0] === "-l" || args[0] === "-L") {
      if (args[1] !== undefined) {
        const n = /^\d+$/.test(args[1]) ? (+args[1] > 128 ? +args[1] - 128 : +args[1]) : sigNum(args[1]);
        if (n === null || !SIG_NAMES[n]) { await s.err(io, `kill: ${args[1]}: invalid signal specification\n`); return 1; }
        await s.out(io, (/^\d+$/.test(args[1]) ? SIG_NAMES[n] : String(n)) + "\n");
        return 0;
      }
      let out = "";
      Object.entries(SIG).forEach(([name, v], i) => { out += `${String(v).padStart(2)}) SIG${name}`.padEnd(16) + ((i + 1) % 5 === 0 ? "\n" : ""); });
      await s.out(io, out.trimEnd() + "\n");
      return 0;
    }
    let sig = SIG.TERM, i = 0;
    if (args[0] === "-s" || args[0] === "-n") { sig = sigNum(args[1]); i = 2; }
    else if (/^-[A-Za-z0-9]+$/.test(args[0]) && args[0] !== "--") { sig = sigNum(args[0].slice(1)); i = 1; }
    if (args[i] === "--") i++;
    if (sig === null) { await s.err(io, `kill: ${args[i - 1]}: invalid signal specification\n`); return 1; }
    let code = 0;
    for (const tg of args.slice(i)) {
      if (tg.startsWith("%")) {
        const job = findJob(tg);
        if (!job) { await s.err(io, `kill: ${tg}: no such job\n`); code = 1; continue; }
        if (sig !== 0) { job.lastSignal = sig; jobSignal(job, sig); }
        continue;
      }
      if (!/^-?\d+$/.test(tg)) { await s.err(io, `kill: ${tg}: arguments must be process or job IDs\n`); code = 1; continue; }
      const n = +tg;
      // the shell itself: a script takes it at its next step (its trap, or the end); the
      // interactive shell ignores all but SIGKILL
      if (n === 1) { if (sig === SIG.KILL) setTimeout(() => { println(sigText(sig), "err"); restart(); }); continue; }
      // a job's group (-pgid, or its leader's pid when the job is the shell's own work): the whole job
      const job = n < 0 ? jobs.concat(scriptJobs).find(j => j.pgid === -n && j.state !== "done") : null;
      if (job) { if (sig !== 0) { job.lastSignal = sig; jobSignal(job, sig); } continue; }
      const own = jobOfPid(n);
      if (own && sig !== 0) own.lastSignal = sig;
      const r = await k.kill(n, sig);
      if (r.error) { await s.err(io, `kill: (${tg}) - No such process\n`); code = 1; continue; }
      // a stop or continue of one program: its job's page part follows
      if (own && sigKind(sig) === "stop") pausePage(own, sig);
      if (own && sigKind(sig) === "cont") resumePage(own);
    }
    return code;
  }
  async function disownBuiltin(args, io, s) {
    const list = args.includes("-a") ? [...jobs] : [findJob(args.filter(a => !a.startsWith("-"))[0])];
    for (const j of list) { if (!j) { await s.err(io, "disown: current: no such job\n"); return 1; } removeJob(j); }
    return 0;
  }
  // ps: the kernel's processes and the shell (pid 1)
  async function psBuiltin(args, io, s) {
    await kernelReady;
    const flags = args.join(" ");
    const all = /(^|\s)(-[a-zA-Z]*[eA][a-zA-Z]*|a?x|aux|ax)(\s|$)/.test(flags);
    const full = /-[a-zA-Z]*f/.test(flags), long = /-[a-zA-Z]*l/.test(flags), bsd = /(^|\s)[aux]+(\s|$)/.test(flags) && flags.includes("u");
    const jobsFmt = /-[a-zA-Z]*j/.test(flags) || /(^|\s)j(\s|$)/.test(flags);
    const oi = args.indexOf("-o");
    const custom = oi >= 0 ? args[oi + 1]?.split(/[,\s]+/).filter(Boolean) : null;
    void all;
    const kps = await k.ps();
    const list = [{ pid: 1, ppid: 0, pgid: 1, state: "run", argv: ["-sh"], shell: true }, ...kps].sort((a, b) => a.pid - b.pid);
    const fgPgid = fgJob?.pgid;
    const stat = (p) => (p.state === "zombie" ? "Z" : p.state === "stop" ? "T" : p.shell ? "S" : "R") + (p.shell ? "s" : "") + (fgPgid && p.pgid === fgPgid && p.state === "run" ? "+" : "");
    const name = (p) => baseName(p.argv?.[0] || "?");
    const cmd = (p) => (p.argv || []).join(" ");
    const cols = {
      pid: ["PID", 7, p => p.pid], ppid: ["PPID", 7, p => p.ppid], pgid: ["PGID", 7, p => p.pgid], sid: ["SID", 7, () => 1],
      stat: ["STAT", 4, stat], s: ["S", 1, p => stat(p)[0]], state: ["S", 1, p => stat(p)[0]], tty: ["TTY", 8, () => "pts/0"],
      time: ["TIME", 8, () => "00:00:00"], comm: ["COMMAND", 0, name], cmd: ["CMD", 0, cmd], args: ["COMMAND", 0, cmd],
      user: ["USER", 8, () => "computr"], uid: ["UID", 5, () => "1000"], ni: ["NI", 3, () => "0"], pri: ["PRI", 3, () => "80"],
    };
    let fmt;
    if (custom) fmt = custom.map(c2 => cols[c2.toLowerCase()] || [c2.toUpperCase(), 6, () => "-"]);
    else if (bsd) fmt = [["USER", -9, () => "computr"], cols.pid, ["%CPU", 4, () => "0.0"], ["%MEM", 4, () => "0.1"], ["TTY", -8, () => "pts/0"], ["STAT", -4, stat], ["TIME", 5, () => "0:00"], ["COMMAND", 0, cmd]];
    else if (jobsFmt) fmt = [cols.pid, cols.pgid, cols.sid, ["TTY", -8, () => "pts/0"], cols.time, ["CMD", 0, name]];
    else if (long) fmt = [["F", 1, () => "0"], cols.s, cols.uid, cols.pid, cols.ppid, ["C", 2, () => "0"], cols.pri, cols.ni, ["TTY", -8, () => "pts/0"], cols.time, ["CMD", 0, name]];
    else if (full) fmt = [["UID", -8, () => "computr"], cols.pid, cols.ppid, ["C", 2, () => "0"], ["TTY", -8, () => "pts/0"], cols.time, ["CMD", 0, cmd]];
    else fmt = [cols.pid, ["TTY", -8, () => "pts/0"], cols.time, ["CMD", 0, name]];
    const cell = ([, w], v) => { v = String(v); return w === 0 ? v : w < 0 ? v.padEnd(-w) : v.padStart(w); };
    let out = fmt.map(c2 => cell(c2, c2[0])).join(" ").trimEnd() + "\n";
    for (const p of list) out += fmt.map(c2 => cell(c2, c2[2](p))).join(" ").trimEnd() + "\n";
    await s.out(io, out);
    return 0;
  }
  const baseName = (x) => x.slice(x.lastIndexOf("/") + 1) || x;

  // ---------- programs ----------
  // the program named argv[0], or null when there is none
  // compilers, Java, computrai and the programs in the folder are "runs" for host.onRun (an embed:
  // one block of a page runs at a time); the coreutils and the text tools are not
  let runs = 0;
  function counted(p) {
    if (++runs === 1) try { host.onRun?.(true); } catch (e) { console.error(e); }
    const end = () => { if (--runs === 0) try { host.onRun?.(false); } catch (e) { console.error(e); } };
    p.then(end, end);
    return p;
  }
  function external(argv, io, s, env) {
    const name = argv[0], args = argv.slice(1);
    if (name === "javac") return counted(javac(args, io, s));
    if (name === "java") return counted(java(args, io, s));
    if (name === "python3" || name === "python") return counted(python(args, io, s));
    if (name === "gcc" || name === "cc" || name === "clang") return counted(gcc(args, io, s, name));
    if (name === "computrai") return counted(computrai(args, io, s));
    if (name === "curl" && host.serve) return counted(curl(args, io, s));
    if (name.includes("/")) {
      const a = sysFs.abs(name, s.cwd), d = fileData(a);
      if (!d) return (async () => { await s.err(io, `sh: ${name}: ${isDir(a) ? t("term_is_dir") : t("term_no_file")}\n`); return isDir(a) ? 126 : 127; })();
      if (!(modeOf(a) & 0o111)) return (async () => { await s.err(io, `sh: ${name}: ${t("term_perm")}\n`); return 126; })();
      // a Java program (a page's compiled exercise) runs on the page engine, as java runs it
      if (isWasm(d)) return counted(wasmKind(d) === "java" ? runEngine("java", d, args, io, s) : runKernel(argv, io, s, env));
      return (async () => { await s.err(io, `sh: ${name}: ${t("term_cannot_exec")}\n`); return 126; })();
    }
    if (COREUTILS.includes(name)) {
      const rel = TEXT_ARGS.has(name) ? args : args.map(x => toRelative(x, s.cwd));
      // ls -l: the permission bits and owner WASI does not give, from here
      if (name === "ls" && args.some(a => /^-[a-zA-Z]*[lgno]/.test(a))) {
        const lio = { ...io, 1: lsLong(io[1], s, args) };
        return runKernel([name, ...(io[1]?.tty ? ["--color=always"] : []), ...rel], lio, s, env).finally(() => lio[1].flush());
      }
      // as with the usual "alias ls='ls --color=auto'"
      return runKernel([name, ...(name === "ls" && io[1]?.tty ? ["--color=auto"] : []), ...rel], io, s, env);
    }
    if (name in TOOLS) {
      const [file, pre] = TOOLS[name];
      if (name === "find" && args.some(a => /^-(exec|execdir|ok|okdir)$/.test(a))) return findExec(args, io, s, env);
      const rel = PATTERN_ARGS.has(name) ? args.map(x => (x.startsWith("/") && (isDir(norm(x)) || fs.files.has(norm(x))) ? toRelative(x, s.cwd) : x)) : args.map(x => toRelative(x, s.cwd));
      return register(file).then(() => runKernel([file === "diffutils" ? "diffutils" : file, ...pre, ...rel], io, s, env));
    }
    if (fileData(sysFs.abs(name, s.cwd)) && isWasm(fileData(sysFs.abs(name, s.cwd)))) {
      return (async () => { await s.err(io, `sh: ${name}: ${t("term_not_found")}\n${t("term_try_dot", { name })}\n`); return 127; })();
    }
    return null;
  }
  // wasi-libc takes the leading "/" off every path, so the commands would open "/a.txt" in the
  // working folder: a path from the root goes to them as one from the working folder ("../a.txt")
  function toRelative(arg, cwd) {
    if (!arg.startsWith("/") || cwd === "/") return arg;
    const to = norm(arg).split("/").filter(Boolean), from = cwd.split("/").filter(Boolean);
    let i = 0;
    while (i < to.length && i < from.length && to[i] === from[i]) i++;
    const r = [...Array(from.length - i).fill(".."), ...to.slice(i)].join("/") || ".";
    return r + (arg.length > 1 && arg.endsWith("/") ? "/" : "");
  }
  const tools = new Map();
  function loadTool(file) {
    if (!tools.has(file)) tools.set(file, WebAssembly.compileStreaming(fetch(`/app/vendor/tools/${file}.wasm`)).catch((e) => { tools.delete(file); throw e; }));
    return tools.get(file);
  }
  // a pipe between two commands of a pipeline: a kernel pipe. The page holds both ends until it
  // knows which commands are programs: a program takes its end and the page lets go of its own;
  // the shell's own commands write with writePipe and read everything with readPipe.
  async function newPipe() {
    await kernelReady;
    const id = await k.pipe({ read: true, write: true });
    let w = true, r = true, readDone = false;
    const back = [];
    const closeW = () => { if (w) { w = false; k.closePipe(id, "w"); } };
    const closeR = () => { if (r) { r = false; k.closePipe(id, "r"); } };
    return {
      sink: {
        write: (b) => { if (w) k.writePipe(id, typeof b === "string" ? enc.encode(b) : b.slice()); },
        close: closeW,
        kernel: () => ({ spec: { pipe: id, end: "w" }, id }),
      },
      source: {
        read: async () => {
          if (back.length) return back.shift();
          if (readDone || !r) return null;
          readDone = true;
          const b = await k.readPipe(id);
          r = false;
          return b.length ? b : null;
        },
        unread: (b) => { if (b && b.length) back.unshift(b); },
        close: closeR,
        // once the page has read from it (a read builtin before a program in a group: { read a; cat; }), what
        // it holds back goes to the program through the page (runKernel's feed), not the drained pipe
        kernel: () => (back.length || readDone ? null : { spec: { pipe: id, end: "r" }, id }),
      },
    };
  }
  // a program in the kernel; its input and output are the shell's streams
  async function runKernel(argv, io, s, env) {
    await kernelReady;
    await register("coreutils");          // also what a C program's execvp finds by name
    const job = s.ctl.job;
    const fds = [], release = [], feeds = [], drains = [];
    for (let fd = 0; fd < 3; fd++) {
      const st = io[fd];
      if (!st) { fds.push(null); continue; }
      if (st === ttyOut || st === ttyErr || st.kernelTty) { fds.push("tty"); continue; }
      // a pipe of the shell: the program gets its own end. The page keeps its end until the pipeline's
      // stage is over (sh-run.js closes it then), so that what follows the program in a group, a loop or
      // a function ({ cat a; echo end; } | wc, { cat a; cat b; } | sort) still writes to it, or reads
      const x = st.kernel?.();
      if (x) { fds.push(x.spec); release.push(x.id); continue; }
      if (st.file) { fds.push({ path: st.file, mode: fd === 0 ? "r" : "a" }); continue; }
      // the shell's own streams (a here-document, $(...), a builtin's output or input): a pipe the page holds
      const id = await k.pipe(fd === 0 ? { write: true } : { read: true });
      release.push(id);
      fds.push({ pipe: id, end: fd === 0 ? "r" : "w" });
      if (fd === 0) feeds.push(async () => {
        for (;;) {
          const b = await st.read();
          if (b === null || b === undefined) break;
          k.writePipe(id, b.slice ? b.slice() : b);
        }
        k.closePipe(id, "w");
      });
      else drains.push(() => k.readPipe(id).then((b) => (b.length ? st.write(b) : undefined)));
    }
    const allEnv = { ...env, PWD: s.cwd, COLUMNS: String(columns()), LINES: String(xt.rows), TZ: tz() };
    let pid;
    try {
      pid = await k.spawn({ argv, env: Object.fromEntries(Object.entries(allEnv).map(([a, b]) => [a, String(b)])), cwd: s.cwd, fds, pgid: job?.pgid ?? 0,
        ppid: s.pid > 1 ? s.pid : undefined,
        // a foreground job's first program: its group has the terminal before it starts
        foreground: !!job && !job.pgid && fgJob === job, releasePipes: release });
    } catch (e) {
      for (const id of release) { k.closePipe(id, "w"); k.closePipe(id, "r"); }
      // 6 (EAGAIN): the kernel's limit of processes
      if (e.errno === 6) { await s.err(io, `sh: fork: ${t("term_eagain")}\n`); return 1; }
      // a redirection the kernel could not open (a file this program may not read, ...): its name
      if (e.fd !== undefined && e.fd !== null) {
        let name = String(e.message || "").split(": ")[0];
        if (name.startsWith("/")) name = relTo(name, s.cwd);       // as it was typed
        await s.err(io, `sh: ${name}: ${e.errno === 44 ? t("term_no_file") : e.errno === 2 || e.errno === 63 ? t("term_denied") : String(e.message || "").split(": ").slice(1).join(": ")}\n`);
        return 1;
      }
      await s.err(io, `sh: ${argv[0]}: ${e.errno === 45 ? t("term_cannot_exec") : t("term_not_found")}\n`);
      return e.errno === 45 ? 126 : 127;
    }
    waiting.add(pid);
    if (job) {
      job.pids.add(pid); job.all.add(pid);
      if (!job.pgid) job.pgid = pid;
      job.spawned?.(pid); job.spawned = null;
      if (job.state === "stopped") k.kill(-job.pgid, SIG.STOP);
    }
    const fed = Promise.all(feeds.map(f => f()));
    const drained = Promise.all(drains.map(f => f()));
    // the line typed while it runs goes to its input
    const reads = fds[0] === "tty";
    if (reads) {
      if (job) job.ttyReads = (job.ttyReads || 0) + 1; else ttyReaders++;
      if (ttyReading()) { if (!ed.anchor) startEdit(); else pump(); }
    }
    let code;
    for (;;) {
      const r = await k.wait(pid, 0, s.pid > 1 ? s.pid : 0);
      if (r.error) { code = 1; break; }
      // WUNTRACED: a stop comes back too; the job's page part follows it
      if (WIFSTOPPED(r.status)) { if (job) pausePage(job, WSTOPSIG(r.status)); continue; }
      if (WIFEXITED(r.status)) code = WEXITSTATUS(r.status);
      else {
        const sig = WTERMSIG(r.status);
        code = 128 + sig;
        if (job) job.lastSignal = sig;
        // as bash: when a foreground program dies of Ctrl+C (or Ctrl+backslash), the rest of the line does
        // not run. A program that handled the signal and exited does not stop it.
        if (job && fgJob === job && (sig === SIG.INT || sig === SIG.QUIT) && !pageProcs.has(s.pid) && !s.ctl.signal) s.ctl.signal = sig;
        const err = io[2] || ttyErr;
        const crash = crashes.get(pid);
        crashes.delete(pid);
        if (crash || [SIG.SEGV, 8, 4, 6, 7].includes(sig)) {
          const kind = trapKind(crash || "") || (sig === SIG.SEGV ? "oob" : sig === 8 ? "div0" : "other");
          await err.write(enc.encode((last === "\n" || !err.tty ? "" : "\n") + t("term_trap_" + kind, { msg: crash || sigText(sig) }) + "\n"));
        } else if (err.tty && fgJob === job && sig !== SIG.INT && sig !== SIG.PIPE) await err.write(enc.encode(sigText(sig) + "\n"));
      }
      break;
    }
    job?.pids.delete(pid);
    waiting.delete(pid);
    if (reads) {
      if (job) job.ttyReads--; else ttyReaders--;
      // lines typed for it that it did not read: the shell takes them, as after a real terminal's program
      if (fgJob === job && !ttyReading()) { const left = await k.takeInput(); if (left?.length) inbox = dec.decode(left) + inbox; }
    }
    await fed.catch(() => { });
    await drained;
    await refreshFs();
    return code;
  }
  function trapKind(m) {
    if (/out of bounds/i.test(m)) return "oob";
    if (/divide by zero|division by zero|integer overflow/i.test(m)) return "div0";
    if (/call stack|stack overflow|too much recursion/i.test(m)) return "stack";
    if (/unreachable/i.test(m)) return "unreachable";
    return m ? "other" : "";
  }
  // find ... -exec cmd {} \; / + : find prints the paths, the shell runs the commands
  async function findExec(args, io, s, env) {
    const k2 = args.findIndex(a => /^-(exec|execdir|ok|okdir)$/.test(a));
    const before = args.slice(0, k2), actions = [];
    let i = k2;
    while (i < args.length && /^-(exec|execdir|ok|okdir)$/.test(args[i])) {
      const kind = args[i++], cmd = [];
      while (i < args.length && args[i] !== ";" && args[i] !== "+") cmd.push(args[i++]);
      if (i >= args.length) { await s.err(io, `find: missing argument to \`${kind}'\n`); return 1; }
      actions.push({ cmd, batch: args[i++] === "+", dir: kind.endsWith("dir") });
    }
    if (i < args.length) { await s.err(io, `find: ${t("term_find_exec")}\n`); return 1; }
    const chunks = [];
    const sink = { write(b) { chunks.push(b); } };
    await register("find");
    const code = await runKernel(["find", ...before.map(x => toRelative(x, s.cwd)), "-print0"], { ...io, 1: sink }, s, env);
    const all = dec.decode(new Uint8Array(chunks.reduce((a, b) => [...a, ...b], [])));
    const paths = all.split("\0").filter(Boolean);
    let status = code;
    for (const act of actions) {
      const run = async (lst) => {
        const argv = act.batch ? act.cmd.flatMap(w => (w === "{}" ? lst : [w])) : act.cmd.map(w => w.split("{}").join(lst[0]));
        const sub = act.dir ? Object.assign(Object.create(s), { cwd: norm(s.cwd + "/" + parentOf("/" + lst[0]).slice(1)) }) : s;
        const c = await sub.execArgv(act.dir ? argv.map(w => (w === lst[0] ? "./" + baseName(w) : w)) : argv, io);
        if (c !== 0) status = 1;
      };
      if (act.batch) { if (paths.length) await run(paths); }
      else for (const p of paths) await run([p]);
    }
    return status;
  }
  // ls -l through a sink that puts in the real permission bits and the owner
  function lsLong(out, s, args) {
    let buf = "", dir = s.cwd;
    const dirs = args.filter(a => !a.startsWith("-"));
    if (dirs.length === 1 && isDir(sysFs.abs(dirs[0], s.cwd))) dir = sysFs.abs(dirs[0], s.cwd);
    const fix = (line) => {
      const head = /^(.*):$/.exec(line);
      if (head && !line.startsWith("-") && !line.startsWith("d")) { dir = sysFs.abs(head[1], s.cwd); return line; }
      const m = /^([-dlcbps])([rwx-]{9})(\s+\d+\s+)(\S+)(\s+)(\S+)(.*?\d\d:\d\d|.*?\s\d{4})(\s)(.*)$/.exec(line);
      if (!m) return line;
      const name = m[9].replace(/\x1b\[[0-9;]*m/g, "").replace(/ -> .*$/, "");
      const a = name.startsWith("/") ? norm(name) : sysFs.abs(name, dirs.length === 1 && !isDir(sysFs.abs(dirs[0], s.cwd)) ? s.cwd : dir);
      if (!fs.files.has(a) && !isDir(a)) return m[1] + m[2] + m[3] + "computr" + m[5] + "computr" + m[7] + m[8] + m[9];
      const md = modeOf(a);
      const bits = [6, 3, 0].map(sh => ((md >> sh) & 4 ? "r" : "-") + ((md >> sh) & 2 ? "w" : "-") + ((md >> sh) & 1 ? "x" : "-")).join("");
      // every line changes the same way, so the columns stay aligned
      return m[1] + bits + m[3] + "computr" + m[5] + "computr" + m[7] + m[8] + m[9];
    };
    return {
      tty: out?.tty,
      write(b) {
        buf += dec.decode(b, { stream: true });
        const k = buf.lastIndexOf("\n");
        if (k < 0) return undefined;
        const done = buf.slice(0, k + 1).split("\n").map(fix).join("\n");
        buf = buf.slice(k + 1);
        return out?.write(enc.encode(done));
      },
      flush() { if (buf) { const r = out?.write(enc.encode(fix(buf))); buf = ""; return r; } return undefined; },
    };
  }
  function loadCoreutils() {
    coreutils ||= WebAssembly.compileStreaming(fetch("/app/vendor/coreutils/coreutils.wasm")).catch((e) => { coreutils = null; throw e; });
    return coreutils;
  }
  function tz() {
    const off = -new Date().getTimezoneOffset(), sign = off >= 0 ? "+" : "-", a = Math.abs(off);
    const hh = String(Math.floor(a / 60)).padStart(2, "0"), mm = a % 60 ? String(a % 60).padStart(2, "0") : "";
    return `<${sign}${hh}${mm}>${off > 0 ? "-" : "+"}${Math.floor(a / 60)}${mm ? ":" + mm : ""}`;
  }
  // ---------- Java ----------
  // the Java sources as the folder has them now (a file made in this command line too): path -> text
  const sourceText = (a) => { const d = fileData(a); return d ? textOf(d, true) : null; };
  const javaPackage = (code) => /^\s*package\s+([\w.]+)\s*;/m.exec(code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""))?.[1] || "";
  // what javac compiles: the files named, the ones they may use that it finds as a JDK does (under a
  // source root, in the folder of their package: root/app/Helper.java for package app) and the
  // project's hidden sources (an exercise's helpers). -> {files, dirs: {package: folder}}
  function javaSourceSet(named, roots) {
    const files = { ...hiddenSources(/\.java$/) }, dirs = {};
    for (const a of named) {
      const text = sourceText(a) ?? "";
      files[proj(a)] = text;
      const pkg = javaPackage(text);
      if (!(pkg in dirs)) dirs[pkg] = parentOf(a);
    }
    for (const root of roots) {
      const pre = root === "/" ? "/" : root + "/";
      for (const a of fs.files.keys()) {
        if (!a.endsWith(".java") || !a.startsWith(pre) || proj(a) in files) continue;
        const text = sourceText(a);
        if (text === null) continue;
        const pkg = javaPackage(text), dir = parentOf(a);
        if (dir !== norm(pre + pkg.replace(/\./g, "/"))) continue;
        files[proj(a)] = text;
        if (!(pkg in dirs)) dirs[pkg] = dir;
      }
    }
    return { files, dirs };
  }
  // the source root of a file in its package (src/app/X.java of package app: /src)
  function rootOf(a, code) {
    let dir = parentOf(a);
    for (const part of javaPackage(code).split(".").filter(Boolean).reverse()) {
      if (baseName(dir) !== part) return parentOf(a);
      dir = parentOf(dir);
    }
    return dir;
  }
  // the class a class file holds ("app/Helper"), from its constant pool (JVMS 4.1, 4.4)
  function classNameOf(b) {
    if (!isClass(b) || b.length < 10) return null;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), utf = [], cls = [];
    const n = v.getUint16(8);
    let p = 10;
    try {
      for (let i = 1; i < n; i++) {
        const tag = b[p];
        if (tag === 1) { const len = v.getUint16(p + 1); utf[i] = dec.decode(b.subarray(p + 3, p + 3 + len)); p += 3 + len; }
        else if (tag === 7) { cls[i] = v.getUint16(p + 1); p += 3; }
        else if (tag === 5 || tag === 6) { p += 9; i++; }
        else if ([3, 4, 9, 10, 11, 12, 17, 18].includes(tag)) p += 5;
        else if ([8, 16, 19, 20].includes(tag)) p += 3;
        else if (tag === 15) p += 4;
        else return null;
      }
      return utf[cls[v.getUint16(p + 2)]] || null;
    } catch { return null; }
  }
  // the class files under the class path's folders: {"app/Helper.class": bytes} (the first folder
  // that has a class wins; a file not where its package says is not on the path, as on a JVM)
  function classPath(cp, cwd) {
    const out = {};
    for (const entry of String(cp).split(":")) {
      const root = norm(sysFs.abs(entry || ".", cwd)), pre = root === "/" ? "/" : root + "/";
      for (const [a, f] of fs.files) {
        if (!a.endsWith(".class") || !a.startsWith(pre)) continue;
        const rel = a.slice(pre.length);
        if (rel in out || classNameOf(f.data) + ".class" !== rel) continue;
        out[rel] = f.data;
      }
    }
    return out;
  }
  const releaseArg = (args, i) => { const n = parseInt(args[i + 1], 10); return P.JAVA_RELEASES.includes(n) ? n : null; };
  const relTo = (a, cwd) => (cwd === "/" ? a.slice(1) : a.startsWith(cwd + "/") ? a.slice(cwd.length + 1) : a);
  // Ctrl+C while waiting for the engine (a compile): the command ends at once
  function cancellable(s, promise) {
    return new Promise((resolve, reject) => {
      const kid = { cancel: (sig = SIG.INT) => { s.ctl.kids.delete(kid); reject(new Interrupted(sig)); }, stop() { }, cont() { } };
      s.ctl.kids.add(kid);
      promise.then((v) => { s.ctl.kids.delete(kid); resolve(v); }, (e) => { s.ctl.kids.delete(kid); reject(e); });
    });
  }
  // computrai: the host may keep it off (an embed whose author did not turn it on: an exercise
  // page is not a place for an answer machine)
  // curl: the preview's addresses (/onizle/<project>/<path>, app/serve.js), from the projects in this
  // browser: a json file as an API (curl /onizle/okul/api/ogrenciler | java Main). No network: other
  // addresses are refused. -o file, -i / -I (headers), -f (exit 22 on an error status), -X method, -s.
  const HTTP_TEXT = { 200: "OK", 404: "Not Found", 405: "Method Not Allowed" };
  async function curl(args, io, s) {
    const say = (x) => s.out(io, x), sayErr = (x) => s.err(io, x);
    let method = null, out = null, include = false, head = false, fail = false, silent = false, showErr = false, url = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "--help" || a === "-h") { await say(t("term_curl_help") + "\n"); return 0; }
      if (a === "-X" || a === "--request") { method = String(args[++i] || "").toUpperCase(); continue; }
      if (/^-X./.test(a)) { method = a.slice(2).toUpperCase(); continue; }
      if (a === "-o" || a === "--output") { out = args[++i]; if (!out) { await sayErr(`curl: ${t("term_curl_opt", { opt: a })}\n`); return 2; } continue; }
      if (a === "-i" || a === "--include") { include = true; continue; }
      if (a === "-I" || a === "--head") { head = true; continue; }
      if (a === "-f" || a === "--fail") { fail = true; continue; }
      if (a === "-d" || a === "--data" || a === "-H" || a === "--header") { i++; if (a === "-d" || a === "--data") method ||= "POST"; continue; }
      if (a === "--silent") { silent = true; continue; }
      if (a === "--show-error") { showErr = true; continue; }
      if (a === "--location") continue;
      if (/^-[sSLfik]+$/.test(a)) { silent ||= a.includes("s"); showErr ||= a.includes("S"); fail ||= a.includes("f"); include ||= a.includes("i"); continue; }
      if (a.startsWith("-")) { await sayErr(`curl: ${t("term_curl_opt", { opt: a })}\n`); return 2; }
      url = a;
    }
    if (!url) { await sayErr(`curl: ${t("term_curl_nourl")}\n`); return 2; }
    let path = null;
    if (url === "/onizle" || url.startsWith("/onizle/")) path = url;
    else if (url.startsWith("onizle/")) path = "/" + url;
    else {
      try {
        const u = new URL(url);
        if (/^https?:$/.test(u.protocol) && (["localhost", "127.0.0.1"].includes(u.hostname) || u.host === location.host) && u.pathname.startsWith("/onizle/")) path = u.pathname + u.search;
      } catch { }
    }
    if (!path) { await sayErr(`curl: (7) ${t("term_curl_only", { url })}\n`); return 7; }
    const r = host.serve(path, head ? "GET" : method || "GET");
    if (fail && r.status >= 400) { if (!silent || showErr) await sayErr(`curl: (22) ${t("term_curl_status", { status: r.status })}\n`); return 22; }
    const body = enc.encode(r.text);
    const hdr = include || head ? `HTTP/1.1 ${r.status} ${HTTP_TEXT[r.status] || ""}\r\ncontent-type: ${r.ctype}\r\ncontent-length: ${body.length}\r\n\r\n` : "";
    if (out) {
      const a = sysFs.abs(out, s.cwd);
      if (isDir(a)) { await sayErr(`curl: (23) ${out}: ${t("term_is_dir")}\n`); return 23; }
      writeFile(a, head ? new Uint8Array(0) : body);
      if (hdr) await say(hdr);
      return 0;
    }
    await say(hdr + (head ? "" : r.text));
    return 0;
  }
  async function computrai(args, io, s) {
    if (host.ai === false) { await s.err(io, `computrai: ${t("term_ai_off")}\n`); return 1; }
    const M = await import("./ai/command.js");
    return M.computrai(args, io, s, { lang: host.uiLang?.() === "en" ? "en" : "tr" });
  }
  async function javac(args, io, s) {
    const say = (x) => s.out(io, x), sayErr = (x) => s.err(io, x);
    let release = host.release(), outDir = null, sourcePath = null, classPathArg = null;
    const sources = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "-version" || a === "--version") { await say(`javac ${release}\n`); return 0; }
      if (a === "--release" || a === "-source" || a === "--source" || a === "-target") {
        const r = releaseArg(args, i);
        if (r === null) { await sayErr(`javac: ${t("term_javac_release", { list: P.JAVA_RELEASES.join(", ") })}\n`); return 2; }
        if (a !== "-target") release = r;
        i++; continue;
      }
      if (a === "-d") { outDir = args[++i]; continue; }
      if (a === "-sourcepath" || a === "--source-path") { sourcePath = args[++i] ?? null; continue; }
      if (a === "-cp" || a === "-classpath" || a === "--class-path") { classPathArg = args[++i] ?? null; continue; }
      if (a === "-encoding") { i++; continue; }
      if (a.startsWith("-")) continue;   // -g, -Xlint, -nowarn, ...
      sources.push(a);
    }
    if (!sources.length) { await sayErr(`${t("term_javac_usage")}\n`); return 2; }
    const named = [];
    for (const src of sources) {
      const a = sysFs.abs(src, s.cwd);
      if (!src.endsWith(".java")) { await sayErr(`error: ${t("term_javac_ext", { name: src })}\n`); return 2; }
      if (!fs.files.has(a)) { await sayErr(`error: ${t("term_javac_nofile", { name: src })}\n`); return 2; }
      named.push(a);
    }
    const out = outDir !== null ? norm(sysFs.abs(outDir, s.cwd)) : null;
    // -d: the folder is made (with its parents) as a JDK makes it; a file in its way is an error
    if (out !== null && !isDir(out)) {
      const missing = [];
      for (let d = out; d !== "/" && !isDir(d); d = parentOf(d)) {
        if (fs.files.has(d)) { await sayErr(`error: ${outDir}: ${t("term_not_dir")}\n`); return 2; }
        missing.unshift(d);
      }
      for (const d of missing) { fs.dirs.set(d, Date.now()); pageWrites++; k?.mkdir(d); }
    }
    // the other sources it may use: under -sourcepath, else under the class path (".": here)
    // (and, friendlier than a JDK, each named file's own source root: javac src/Main.java finds src/app/)
    const roots = (sourcePath ?? classPathArg ?? ".").split(":").map(x => norm(sysFs.abs(x || ".", s.cwd)));
    for (const a of named) { const r = rootOf(a, sourceText(a) ?? ""); if (!roots.includes(r)) roots.push(r); }
    const { files, dirs } = javaSourceSet(named, roots);
    const r = await cancellable(s, P.javac(files, P.JAVA_RELEASES.length ? { release } : undefined));
    let errors = 0, warnings = 0;
    for (const d of r.diagnostics) {
      const bad = d.severity === "error";
      if (bad) errors++; else warnings++;
      await sayErr(`${d.file ? relTo("/" + d.file, s.cwd) + ":" + (d.line || 0) + ": " : ""}${bad ? "error" : "warning"}: ${d.message}\n`);
    }
    if (errors || warnings) await sayErr([errors ? `${errors} error${errors > 1 ? "s" : ""}` : "", warnings ? `${warnings} warning${warnings > 1 ? "s" : ""}` : ""].filter(Boolean).join("\n") + "\n");
    if (!r.ok) return 1;
    // the class files: in their package's folder under -d, else next to their sources. A hidden
    // source's classes are not written (an exercise's test stays out of the folder).
    const hiddenTypes = new Set();
    for (const [p, code] of Object.entries(hiddenSources(/\.java$/))) {
      const pkg = javaPackage(code).replace(/\./g, "/");
      for (const ty of outline(code, "java")) if (/^(class|interface|enum|record|annotation)$/.test(ty.kind)) hiddenTypes.add((pkg ? pkg + "/" : "") + ty.name);
    }
    for (const [name, bytes] of Object.entries(r.classes)) {
      const slash = name.lastIndexOf("/"), pkgPath = slash < 0 ? "" : name.slice(0, slash), file = name.slice(slash + 1);
      if (hiddenTypes.has((pkgPath ? pkgPath + "/" : "") + file.replace(/\$.*$|\.class$/g, ""))) continue;
      const dir = out !== null ? norm(out + "/" + pkgPath) : dirs[pkgPath.replace(/\//g, ".")] ?? norm(s.cwd + "/" + pkgPath);
      writeFile(norm(dir + "/" + file), bytes);
    }
    return 0;
  }
  async function java(args, io, s) {
    const say = (x) => s.out(io, x), sayErr = (x) => s.err(io, x);
    let cp = ".", release = host.release(), i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === "-version" || a === "--version" || a === "-showversion") {
        await say(`openjdk ${release} (compu.tr: TeaVM, WebAssembly)\n`);
        if (a !== "-showversion") return 0;
        continue;
      }
      if (a === "-cp" || a === "-classpath" || a === "--class-path") { cp = args[++i] ?? "."; continue; }
      if (a === "--source" || a === "--release") { const r = releaseArg(args, i); if (r) release = r; i++; continue; }
      if (a.startsWith("-")) continue;   // -D..., -ea, -Xmx...
      break;
    }
    const target = args[i], progArgs = args.slice(i + 1);
    if (!target) { await sayErr(`${t("term_java_usage")}\n`); return 1; }
    const ropts = P.JAVA_RELEASES.length ? { release } : undefined;
    const notFound = async (cls) => { await sayErr(`Error: Could not find or load main class ${target}\nCaused by: java.lang.ClassNotFoundException: ${cls}\n`); return 1; };
    let b;
    if (target.endsWith(".java")) {
      // source-file mode (java Main.java): compiles the file (and what it uses from its source root) and runs it
      const a = sysFs.abs(target, s.cwd);
      if (!fs.files.has(a)) { await sayErr(`error: ${t("term_javac_nofile", { name: target })}\n`); return 1; }
      const { files } = javaSourceSet([a], [rootOf(a, sourceText(a) ?? "")]);
      const main = P.mains("java", files, { release }).find(m => m.path === proj(a));
      if (!main) { await sayErr(`error: ${t("term_java_nomain_src", { name: target })}\n`); return 1; }
      b = await cancellable(s, P.build("java", files, main, host.et(), ropts));
    } else {
      // a class from the class files on the class path, as javac left them (not the sources now)
      const cls = target.replace(/\//g, ".");
      const classes = classPath(cp, s.cwd);
      if (!(cls.replace(/\./g, "/") + ".class" in classes)) {
        // a hidden class with a main (an exercise's test): it runs with the project's sources
        const { files } = javaSourceSet([], ["/"]);
        const hm = P.mains("java", files, { release }).find(m => m.cls === cls && hiddenList().includes(m.path));
        if (!hm) return notFound(cls);
        b = await cancellable(s, P.build("java", files, hm, host.et(), ropts));
      } else {
        b = await cancellable(s, P.buildClasses(classes, cls, ropts));
        if (b.noClass) return notFound(cls);
        if (b.noMain) { await sayErr(`Error: Main method not found in class ${cls}, please define the main method as:\n   public static void main(String[] args)\n`); return 1; }
      }
    }
    if (!b.ok) {
      for (const d of b.diagnostics) await sayErr(`${d.file ? relTo("/" + d.file, s.cwd) + ":" + (d.line || 0) + ": " : ""}error: ${d.message}\n`);
      return 1;
    }
    return runEngine("java", b.wasm, progArgs, io, s);
  }
  // a program through project.js run() (Java)
  // A Java program's files (java.io, java.nio: P.run's files and onFiles, live): the tree the shell sees
  // (hidden and restricted files are not in it), without class files and compiled programs, database
  // files up to JAVA_DB_CAP in all. What it writes, removes or makes comes back here and goes to the
  // projects with the line's other changes; a write to a hidden or restricted file is dropped.
  const JAVA_DB_CAP = 8 << 20;
  // withHidden: Python's, with the hidden .py files too (an exercise's helpers or tests: importable,
  // as gcc and javac take the hidden sources in; ls and cat still do not see them)
  function javaFiles(cwd, withHidden = false) {
    const entries = [];
    if (withHidden) for (const [p, text] of Object.entries(hiddenSources(/\.py$/i))) if (!fs.files.has("/" + p)) entries.push(["/" + p, enc.encode(text)]);
    let db = 0;
    for (const [a, f] of fs.files) {
      if (isClass(f.data) || isWasm(f.data)) continue;
      if (isDb(a, f.data)) { if (db + f.data.length > JAVA_DB_CAP) continue; db += f.data.length; }
      entries.push([a, f.data]);
    }
    return { cwd, entries, dirs: [...fs.dirs.keys()].filter(d => d !== "/") };
  }
  function makeDirs(a) {
    const missing = [];
    for (let d = a; d !== "/" && !fs.dirs.has(d); d = parentOf(d)) missing.unshift(d);
    for (const d of missing) { fs.dirs.set(d, Date.now()); pageWrites++; k?.mkdir(d); }
  }
  function applyJavaFiles(changed) {
    const hidden = hiddenList();
    for (const [p0, v] of changed || []) {
      const a = norm(String(p0));
      if (a === "/" || isRestricted(a) || hidden.includes(proj(a))) continue;
      if (v === "dir") { if (!fs.files.has(a)) makeDirs(a); continue; }
      if (v === null) {
        if (fs.files.has(a)) { fs.files.delete(a); pageWrites++; k?.setFile(a, null); }
        else if (fs.dirs.has(a) && ![...fs.files.keys(), ...fs.dirs.keys()].some(x => x.startsWith(a + "/"))) { fs.dirs.delete(a); pageWrites++; k?.remove(a); }
        continue;
      }
      if (v instanceof Uint8Array && !fs.dirs.has(a)) { makeDirs(parentOf(a)); writeFile(a, v); }
    }
  }
  // python3 [file | -c code | -m module | -] [args]: CPython (runtime/py-worker.js), with the files the
  // shell sees, as a Java program has them. No file and a terminal: the interactive interpreter.
  async function python(args, io, s) {
    let i = 0;
    for (; i < args.length && args[i].startsWith("-") && args[i] !== "-"; i++) {
      const a = args[i];
      if (a === "-V" || a === "--version") { await s.out(io, `Python ${await cancellable(s, P.startCompiler("py"))}\n`); return 0; }
      if (a === "-h" || a === "--help") { await s.out(io, "usage: python3 [-c cmd | -m mod | file | -] [arg] ...\n"); return 0; }
      if (a.startsWith("-c") || a.startsWith("-m")) {
        const joined = a.length > 2, x = joined ? a.slice(2) : args[i + 1], rest = args.slice(i + (joined ? 1 : 2));
        if (x === undefined) { await s.err(io, `Argument expected for the ${a} option\nusage: python3 [-c cmd | -m mod | file | -] [arg] ...\n`); return 2; }
        return runEngine("py", a[1] === "c" ? { mode: "code", text: x } : { mode: "module", target: x }, rest, io, s);
      }
      // -u, -B, -q, ...: nothing to do here
      if (!/^-[uBqEsIOb]+$/.test(a)) { await s.err(io, `unknown option ${a}\nusage: python3 [-c cmd | -m mod | file | -] [arg] ...\n`); return 2; }
    }
    if (args[i] === undefined || args[i] === "-") {
      if (!io[0] || io[0].tty) return runEngine("py", { mode: "repl" }, args.slice(i + 1), io, s);
      const text = dec.decode(await readAll(io[0]));
      return runEngine("py", { mode: "file", target: args[i] ?? "", text }, args.slice(i + 1), { ...io, 0: null }, s);
    }
    return runEngine("py", { mode: "file", target: args[i] }, args.slice(i + 1), io, s);
  }
  function runEngine(lang, wasm, args, io, s) {
    return new Promise((resolve) => {
      let done = false;
      const out = io[1] || { write() { } }, err = io[2] || { write() { } };
      let chain = Promise.resolve();
      // a Java program cannot be paused: while its job is stopped, its output waits and it gets no input
      let held = null, feeding = false, told = false;
      const emit = (text, kind) => { chain = chain.then(() => (kind === "err" ? err : out).write(enc.encode(text))).catch(() => { h.stop(); }); };
      const h = P.run(lang, wasm, {
        // ai: false (an embed whose author did not turn computrai on): no HttpClient to compu.tr AI either
        args, limitSec: 86400, locale: host.locale(), ai: host.ai !== false,
        ...(lang === "java" || lang === "py" ? { files: javaFiles(s.cwd, lang === "py"), onFiles: applyJavaFiles } : {}),
        ...(lang === "py" ? { maxChars: 20_000_000,
          // libraries loading; a figure cannot show in a terminal: said once, where the reader sees it
          onPackages: (names) => { if (err.tty) emit(t("py_loading", { names: names.join(", ") }) + "\n", "err"); },
          onPackagesFailed: ({ names, offline, message }) => emit(((offline || !navigator.onLine)
            ? t("py_pkg_offline", { names: names.join(", ") }) : t("py_pkg_failed", { names: names.join(", "), msg: message })) + "\n", "err"),
          onImage: () => { if (!told) { told = true; emit(t("py_term_plot") + "\n", "err"); } } } : {}),
        onText: (text, kind) => { if (held) held.push([text, kind]); else emit(text, kind); },
        // input: one read of the program's stdin each time it waits for some
        onWaiting: (on) => { if (on && !feeding) feed(); },
      });
      const kid = {
        cancel: (sig = SIG.INT) => { h.stop(); finish(128 + sig, sig); },
        stop: () => { held ||= []; },
        cont: () => { const list = held || []; held = null; for (const [x, k] of list) emit(x, k); },
      };
      s.ctl.kids.add(kid);
      const finish = (code, sig = null) => {
        if (done) return;
        done = true;
        s.ctl.kids.delete(kid);
        if (feeding) io[0]?.cancel?.();
        chain.then(() => resolve(code), () => resolve(code));
      };
      async function feed() {
        const src = io[0];
        if (!src) { h.end(); return; }
        feeding = true;
        const b = await src.read();
        feeding = false;
        if (done) return;
        if (b === null) h.end(); else h.input(dec.decode(b));
      }
      h.promise.then(async (r) => {
        if (r.status === "crash") {
          const e = String(r.error || "");
          await chain;
          await err.write(enc.encode((last === "\n" || !err.tty ? "" : "\n") + (r.trap ? t("term_trap_" + (r.trap in TRAPS ? r.trap : "other"), { msg: e }) : lang === "py" ? e : `Exception in thread "main" ${e}`) + "\n"));
          const hint = !r.trap && err.tty ? host.explain(e) : "";
          if (hint) write(hint + "\n", "note");
          finish(r.exitCode || 1);
        } else if (r.status === "stopped") { if (!done) finish(130); }
        else {
          if (r.missing && err.tty) { await chain; write(t("py_missing", { name: r.missing }) + "\n", "note"); }
          finish(r.exitCode ?? 0);
        }
      });
    });
  }

  // ---------- C ----------
  async function gcc(args, io, s, name) {
    const say = (x) => s.out(io, x), sayErr = (x) => s.err(io, x);
    let output = "a.out";
    const sources = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "--version" || a === "-v") { await say(`${name} (compu.tr: xcc, WebAssembly)\n`); return 0; }
      if (a === "-o") { output = args[++i]; if (!output) { await sayErr(`${name}: error: ${t("term_gcc_o")}\n`); return 1; } continue; }
      if (a === "-c" || a === "-S" || a === "-E") { await sayErr(`${name}: ${t("term_gcc_only_link", { opt: a })}\n`); return 1; }
      if (a.startsWith("-o")) { output = a.slice(2); continue; }
      if (a.startsWith("-")) continue;   // -Wall, -std=c11, -O2, -lm, -g, ...
      sources.push(a);
    }
    if (!sources.length) { await sayErr(`${name}: fatal error: ${t("term_gcc_noinput")}\ncompilation terminated.\n`); return 1; }
    const files = { ...hiddenSources(/\.h$/) };
    for (const [a, f] of fs.files) if (a.endsWith(".h") && known.has(a)) files[proj(a)] = textOf(f.data, true) ?? "";
    for (const src of sources) {
      const a = sysFs.abs(src, s.cwd), d = fileData(a);
      if (!d) { await sayErr(`${name}: error: ${src}: ${t("term_no_file")}\n`); return 1; }
      if (!a.endsWith(".c")) { await sayErr(`${name}: ${t("term_gcc_only_c", { name: src })}\n`); return 1; }
      files[proj(a)] = textOf(d, true) ?? "";
    }
    // hidden .c files are linked in: those with no main always (helpers), one with a main when the
    // named sources have none (an exercise's test of the student's functions)
    const hasMain = (text) => /\bmain\s*\(/.test(text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));
    const named = Object.keys(files).filter(p => p.endsWith(".c"));
    const mainNamed = named.some(p => hasMain(files[p]));
    let mainAdded = false;
    for (const [p, text] of Object.entries(hiddenSources(/\.c$/))) {
      if (p in files) continue;
      if (!hasMain(text)) files[p] = text;
      else if (!mainNamed && !mainAdded) { files[p] = text; mainAdded = true; }
    }
    const b = await cancellable(s, P.build("c", files, null, host.et()));
    if (!b.ok) {
      for (const d of b.diagnostics) await sayErr(`${d.file ? relTo("/" + d.file, s.cwd) + ":" + (d.line || 0) + ": " : ""}error: ${d.message}\n`);
      return 1;
    }
    const out = sysFs.abs(output, s.cwd);
    if (isRestricted(out)) { await sayErr(`${name}: error: ${output}: ${t("term_denied")}\n`); return 1; }
    if (isDir(out)) { await sayErr(`${name}: error: ${output}: ${t("term_is_dir")}\n`); return 1; }
    writeFile(out, new Uint8Array(b.wasm));
    setMode(out, 0o755);
    return 0;
  }

  // ---------- the line being typed (the shell's, or a program's input) ----------
  // xterm only draws; the line is edited here: ed.buf with the cursor at ed.pos, drawn from ed.anchor
  // (the screen cell where it starts: after the prompt, or after a program's own prompt).
  const ed = { buf: "", pos: 0, anchor: null, cur: null };
  let editGen = 0;
  // the line is not on the screen any more; a startEdit() still waiting for the screen is dropped
  function unanchor() { ed.anchor = null; editGen++; editPending = false; }
  // a startEdit() waits for the screen: output that comes meanwhile goes before the line too (and
  // the line is placed again after it), or the place it was given would be stale
  let editPending = false;
  let inbox = "";                      // typed or pasted input not taken yet (typeahead)
  let busy = false;                    // a command line is running
  let pending = "";                    // the lines of a command that goes on (if ... without fi)
  let ttyReaders = 0;                  // programs outside a job with the terminal as input
  // a program of the foreground job has the terminal as its input (job.ttyReads counts them)
  const ttyReading = () => fgJob ? (fgJob.ttyReads || 0) > 0 : ttyReaders > 0;
  const moveTo = (from, to) => {
    const dr = to.row - from.row;
    return (dr < 0 ? `\x1b[${-dr}A` : dr > 0 ? `\x1b[${dr}B` : "") + "\r" + (to.col ? `\x1b[${to.col}C` : "");
  };
  const at = (off) => ({ row: ed.anchor.row + Math.floor(off / xt.cols), col: off % xt.cols });
  function render() {
    if (!ed.anchor) return;
    const A = ed.anchor, end = A.col + width(ed.buf);
    let seq = moveTo(ed.cur, A) + "\x1b[J" + ed.buf;
    // a line that ends right at the edge: xterm keeps the cursor there until the next character
    if (ed.buf && end % xt.cols === 0) seq += " \b";
    const target = at(A.col + width(ed.buf.slice(0, ed.pos)));
    seq += moveTo(at(end), target);
    ed.cur = target;
    xt.write(seq);
  }
  function dropInput() { hideInput(); ed.buf = ""; ed.pos = 0; unanchor(); }
  // takes the typed line off the screen (the cursor goes back to where it started)
  function hideInput() {
    if (!ed.anchor) return;
    xt.write(moveTo(ed.cur, ed.anchor) + "\x1b[J");
    ed.cur = ed.anchor;
  }
  // the line starts where the cursor is once everything written so far is drawn
  function startEdit() {
    unanchor();
    editPending = true;
    const gen = editGen;
    xt.write("", () => {
      if (gen !== editGen) return;     // drawn again since (a prompt, another program)
      editPending = false;
      const b = xt.buffer.active;
      ed.anchor = { row: b.baseY + b.cursorY, col: b.cursorX };
      ed.cur = ed.anchor;
      render();
      pump();
    });
  }
  // while a command runs, what is typed goes to its input: the shell's read, or a program in the
  // foreground that has the terminal as its input; otherwise it waits for the next prompt
  const accepting = () => !!ed.anchor && (!busy || !!reader || ttyReading());
  let locked = false;      // setLocked: keys other than Ctrl+C are not taken (another block of the page runs)
  function onInput(data) {
    if (data === "\x03") { interrupt(); return; }
    if (locked) { xt.write("\x07"); return; }
    if (data === "\x1a") { suspend(); return; }
    inbox += data;
    pump();
  }
  xt.onData(onInput);
  // a phone or tablet: arrows, Tab, Ctrl-C/D, copy and paste above the on-screen keyboard
  touchKeys(xt, onInput, t);
  // copy and paste keys: Ctrl+C copies when text is selected; Ctrl+V / Ctrl+Shift+V paste
  xt.attachCustomKeyEventHandler((e) => {
    if (e.type !== "keydown") return true;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === "c" && xt.hasSelection()) { navigator.clipboard?.writeText(xt.getSelection()); xt.clearSelection(); e.preventDefault(); return false; }
    if (e.ctrlKey && e.shiftKey && k === "c") return false;
    if (mod && k === "v") return false;          // the browser's paste event
    if (e.ctrlKey && k === "`") return false;    // the IDE's Ctrl+`
    if (e.metaKey && !e.ctrlKey && !e.altKey) return false;   // Cmd+S, Cmd+Enter, ...: the page's
    // Ctrl+letter from a keyboard event with no key code (some virtual keyboards): xterm needs one
    if (e.ctrlKey && !e.altKey && !e.metaKey && !e.keyCode && /^[a-z]$/.test(k)) { e.preventDefault(); onInput(String.fromCharCode(k.charCodeAt(0) - 96)); return false; }
    return true;
  });
  function pump() {
    while (inbox && accepting()) {
      const m = /^(?:\x1b\[[0-9;]*[A-Za-z~]|\x1bO[A-Za-z]|\x1b.?|[^\x00-\x1f\x7f\x1b]+|[\s\S])/.exec(inbox);
      inbox = inbox.slice(m[0].length);
      key(m[0]);
    }
  }
  const prevLen = (s, i) => (i >= 2 && /[\uDC00-\uDFFF]/.test(s[i - 1]) && /[\uD800-\uDBFF]/.test(s[i - 2]) ? 2 : i > 0 ? 1 : 0);
  const nextLen = (s, i) => (i < s.length - 1 && /[\uD800-\uDBFF]/.test(s[i]) ? 2 : i < s.length ? 1 : 0);
  function setLine(buf, pos = buf.length) { ed.buf = buf; ed.pos = pos; render(); }
  function key(k) {
    const { buf, pos } = ed;
    const shell = !busy;
    switch (k) {
      case "\r": case "\n": enter(); return;
      case "\x7f": case "\b": { const n = prevLen(buf, pos); if (n) setLine(buf.slice(0, pos - n) + buf.slice(pos), pos - n); return; }
      case "\x1b[3~": { const n = nextLen(buf, pos); if (n) setLine(buf.slice(0, pos) + buf.slice(pos + n), pos); return; }
      case "\x1b[D": case "\x02": setLine(buf, pos - prevLen(buf, pos)); return;
      case "\x1b[C": case "\x06": setLine(buf, pos + nextLen(buf, pos)); return;
      case "\x1b[H": case "\x1bOH": case "\x1b[1~": case "\x01": setLine(buf, 0); return;
      case "\x1b[F": case "\x1bOF": case "\x1b[4~": case "\x05": setLine(buf, buf.length); return;
      case "\x1b[1;5D": case "\x1b[1;3D": case "\x1bb": { const m = /\S+\s*$/.exec(buf.slice(0, pos)); setLine(buf, m ? m.index : 0); return; }
      case "\x1b[1;5C": case "\x1b[1;3C": case "\x1bf": { const m = /^\s*\S+/.exec(buf.slice(pos)); setLine(buf, m ? pos + m[0].length : buf.length); return; }
      case "\x15": setLine(buf.slice(pos), 0); return;                         // Ctrl+U
      case "\x0b": setLine(buf.slice(0, pos), pos); return;                    // Ctrl+K
      case "\x17": { const m = /\S+\s*$/.exec(buf.slice(0, pos)); const i = m ? m.index : 0; setLine(buf.slice(0, i) + buf.slice(pos), i); return; }
      case "\x0c": clear(); if (shell) showPrompt(); else startEdit(); return;   // Ctrl+L
      case "\x04": ctrlD(); return;
      case "\t": if (shell) complete(); return;
      case "\x1b[A": case "\x1b[B": if (shell) recall(k === "\x1b[A" ? -1 : 1); return;
    }
    if (/^[^\x00-\x1f\x7f\x1b]/.test(k)) setLine(buf.slice(0, pos) + k + buf.slice(pos), pos + k.length);
  }
  function recall(d) {
    if (hpos === history.length) draft = ed.buf;
    hpos = Math.max(0, Math.min(history.length, hpos + d));
    setLine(hpos === history.length ? draft : history[hpos]);
  }
  // the typed line ends: the cursor goes after it, to a new line
  function takeLine() {
    const text = ed.buf;
    ed.pos = ed.buf.length; render();
    xt.write("\r\n"); last = "\n";
    ed.buf = ""; ed.pos = 0; unanchor();
    return text;
  }
  function enter() {
    if (busy) {
      // a line for the command that reads the terminal: the shell's read, or a program in the kernel
      const text = takeLine();
      const r = reader; reader = null;
      if (r) r.resolve(enc.encode(text + "\n"));
      else { k.input(enc.encode(text + "\n")); startEdit(); }
      return;
    }
    submit(takeLine());
  }
  function ctrlD() {
    if (!busy) {
      // an empty line at the prompt: bash would end the shell; here it says how
      if (!ed.buf && !pending) { takeLine(); println(t("term_ctrl_d"), "note"); showPrompt(); }
      return;
    }
    const text = ed.buf;
    ed.pos = ed.buf.length; render();
    ed.buf = ""; ed.pos = 0;
    // what was typed goes without a newline; on an empty line, the end of input
    const r = reader; reader = null;
    unanchor();
    if (r) r.resolve(text ? enc.encode(text) : null);
    else { if (text) k.input(enc.encode(text)); else k.eof(); startEdit(); }
  }
  function interrupt() {
    inbox = "";
    if (busy) {
      hideInput(); ed.buf = ""; ed.pos = 0; unanchor();
      xt.write("^C\r\n"); last = "\n";
      cancelLine();
      // the terminal's input not read yet is thrown away (as a tty does on ^C); a program that
      // handled the signal goes on reading
      k?.takeInput().catch(() => { });
      if (ttyReading() || reader) startEdit();
      return;
    }
    ed.pos = ed.buf.length; render();
    xt.write("^C\r\n"); last = "\n";
    ed.buf = ""; ed.pos = 0;
    pending = ""; ps2 = false;
    sh.status = 130; hpos = history.length;
    showPrompt();
  }
  // Ctrl+C: the job in the foreground gets SIGINT
  function cancelLine() {
    if (fgJob) killJob(fgJob, SIG.INT);
  }
  // Ctrl+Z: the job in the foreground stops (SIGTSTP); the prompt comes back
  function suspend() {
    if (!busy || !fgJob) { xt.write("\x07"); return; }
    inbox = "";
    hideInput(); ed.buf = ""; ed.pos = 0; unanchor();
    xt.write("^Z"); last = "Z";
    stopJob(fgJob, SIG.TSTP);
    // a program that ignores SIGTSTP goes on in the foreground; if it stops, the prompt comes back
    if (ttyReading() || reader) startEdit();
  }
  const saveHistory = () => { if (keepHistory) try { localStorage.setItem("computr:term-history", JSON.stringify(history.slice(-500))); } catch { /* full */ } };
  async function submit(line) {
    const text = pending ? pending + "\n" + line : line;
    if (line.trim() && history[history.length - 1] !== line) { history.push(line); saveHistory(); }
    hpos = history.length; draft = "";
    if (!text.trim()) { pending = ""; ps2 = false; showPrompt(); return; }
    // a command that goes on: if, for, a quote, a here-document, a line ending with | or \
    try { parse(text); }
    catch (e) {
      if (e instanceof ParseError && e.incomplete) { pending = text; ps2 = true; showPrompt(); return; }
    }
    pending = ""; ps2 = false;
    busy = true;
    if (host.onStart) try { host.onStart(text); } catch (e) { console.error(e); }
    if (host.onCommand) capture = [];
    // the line runs as a job of the shell (Ctrl+Z can stop it); its own view of the shell, so that a
    // stopped line does not take the shell's next commands with it
    const ctl = newCtl();
    const lineSh = Object.create(sh);
    lineSh.ctl = ctl;
    const job = makeJob(text.replace(/\s*\n\s*/g, "; "), ctl, sh.pid);
    let stoppedOnce = false, exitCode = null;
    try {
      syncIn();
      runJob(job, () => lineSh.run(text, { 0: jobTty(job), 1: ttyOut, 2: ttyErr }), async (e) => {
        if (e instanceof ExitSignal && !stoppedOnce) { exitCode = e.code; return e.code; }
        if (e instanceof ExitSignal) return e.code;
        if (e instanceof ParseError) { println(`sh: ${e.message}`, "err"); return 2; }
        if (e instanceof ShellError) { println(`sh: ${e.message}`, "err"); return 1; }
        println(String(e && e.message || e), "err"); console.error(e); return 1;
      });
      const code = await foreground(job);
      if (job.state === "stopped") stoppedOnce = true;
      else {
        // the line ended: what it changed in the shell stays
        for (const k of ["cwd", "status", "positional", "lastBg", "persistFds"]) if (Object.prototype.hasOwnProperty.call(lineSh, k)) sh[k] = lineSh[k];
        sh.status = code;
      }
      if (exitCode !== null && !stoppedOnce) {
        sh.status = exitCode;
        await sh.runExitTrap({ 0: ttyIn, 1: ttyOut, 2: ttyErr }, exitCode);
        println("exit");
        const cwd = sh.cwd;
        newShell();
        sh.cwd = cwd;
      }
    } catch (e) {
      println(String(e && e.message || e), "err"); sh.status = 1; console.error(e);
    } finally {
      busy = false;
      reader = null;
      hideInput(); ed.buf = ""; ed.pos = 0; unanchor();
      xt.write("\x1b[0m");
      try { syncOut(); } catch (e) { println(String(e && e.message || e), "err"); }
      const output = capture ? capture.join("") + capDec.decode() : null;
      capture = null;
      if (host.onCommand) try { host.onCommand({ line: text, output, status: sh.status }); } catch (e) { console.error(e); }
      showPrompt();
    }
  }
  function complete() {
    const v = ed.buf, caret = ed.pos;
    const before = v.slice(0, caret);
    const word = /(\S*)$/.exec(before)[1];
    const first = !before.slice(0, before.length - word.length).trim() || /[;&|(]\s*$/.test(before.slice(0, before.length - word.length));
    let cands;
    if (first && !word.includes("/")) {
      const all = [...new Set([...BUILTIN_NAMES, ...COMPILERS, ...COREUTILS, ...Object.keys(TOOLS), ...(host.ai === false ? [] : PAGE_COMMANDS), ...(host.serve ? ["curl"] : []), ...sh.funcs.keys(), ...sh.aliases.keys()])].sort();
      cands = all.filter(c => c.startsWith(word)).map(c => [c, false]);
    } else if (word.startsWith("$")) {
      const names = [...sh.vars.keys()].filter(n => ("$" + n).startsWith(word)).sort();
      cands = names.map(n => ["$" + n, false]);
    } else {
      syncIn();
      const slash = word.lastIndexOf("/");
      const dirPart = word.slice(0, slash + 1), base = word.slice(slash + 1);
      const dir = sysFs.abs(dirPart || ".", sh.cwd);
      if (!isDir(dir)) return;
      cands = list(dir).filter(([n]) => n.startsWith(base) && (base.startsWith(".") || !n.startsWith("."))).map(([n, d]) => [dirPart + n, d]);
    }
    if (!cands.length) { xt.write("\x07"); return; }
    const common = cands.reduce((a, [c]) => { let i = 0; while (i < a.length && a[i] === c[i]) i++; return a.slice(0, i); }, cands[0][0]);
    let add = common.slice(word.length);
    if (cands.length === 1) add += cands[0][1] ? "/" : " ";
    if (add) { setLine(before + add + v.slice(caret), caret + add.length); return; }
    // several: list them under the line, then the prompt and the same line again
    const keep = { buf: ed.buf, pos: ed.pos };
    takeLine();
    const names = cands.map(([c, d]) => c.slice(c.lastIndexOf("/", c.length - 2) + 1) + (d ? "/" : ""));
    const w = Math.max(...names.map(n => width(n))) + 2, per = Math.max(1, Math.floor(columns() / w));
    let out = "";
    names.forEach((n, i) => { out += n + " ".repeat(w - width(n)); if ((i + 1) % per === 0) out += "\n"; });
    write(out.trimEnd() + "\n");
    ed.buf = keep.buf; ed.pos = keep.pos;
    showPrompt();
    ed.buf = keep.buf; ed.pos = keep.pos;
  }
  function restart() {
    newShell();
    startCwd();
    clear();
    if (welcome) println(welcome, "note");
    showPrompt();
  }
  // another project: its files only
  function reset() {
    if (busy) cancelLine();
    for (const j of [...jobs]) { killJob(j, SIG.KILL); removeJob(j); }
    notices.length = 0;
    // a new kernel for the other project's files
    k.terminate();
    fs.files = new Map(); fs.dirs = new Map([["/", Date.now()]]);
    installPrograms();
    startKernel();
    known.clear(); knownData.clear();
    modes.clear();
    for (const [k, v] of Object.entries(host.modes?.() || {})) modes.set("/" + k, v);
    inbox = ""; ed.buf = ""; ed.pos = 0; pending = ""; ps2 = false;
    restart();
  }

  if (welcome) println(welcome, "note");
  showPrompt();
  refit();
  // a command written at the prompt, not run: the reader presses Enter (or changes it first)
  function prefill(text) {
    text = String(text || "").replace(/[\r\n]+/g, " ");
    const go = (n) => {
      if (busy) return;
      if (!ed.anchor) { if (n < 100) setTimeout(() => go(n + 1), 30); return; }
      ed.buf = text; ed.pos = text.length; render();
    };
    go(0);
  }
  // a command run as if typed at the prompt and Enter pressed (an embed's Run button). What runs is
  // sent Ctrl+C first; false when it does not end (a program that ignores SIGINT).
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  async function run(text) {
    text = String(text || "").replace(/[\r\n]+/g, " ");
    if (locked) return false;
    if (busy) {
      interrupt();
      for (let i = 0; busy && i < 100; i++) await pause(20);
      if (busy) return false;
    }
    if (pending) interrupt();             // a command that went on (if ... without fi): dropped
    for (let i = 0; (!ed.anchor || busy) && i < 100; i++) await pause(20);
    if (busy || !ed.anchor) return false;
    ed.buf = text; ed.pos = text.length; render();
    enter();
    return true;
  }
  // everything that runs ends (an embed's page pressed Stop): the line in the foreground and the jobs
  function stop() {
    for (const j of [...jobs]) killJob(j, SIG.KILL);
    if (fgJob) killJob(fgJob, SIG.KILL);
  }
  return {
    prefill,
    run,
    stop,
    setLocked: (on) => { locked = !!on; if (locked) inbox = ""; },
    busy: () => busy,
    focus: () => xt.focus(),
    // another project: a new session
    reset,
    // the project's database files changed outside (app/ide.js: a Run of the SQL workspace)
    syncBins: () => { if (!busy) syncBins(); },
    refresh: () => { applyLook(); refit(); },
    // what ls -R would show from "/" (an embed's file list): {files: [{path, size, exe}], dirs: [path]},
    // the terminal's own files too (programs, gcc's output), never the hidden or restricted ones
    listing: () => {
      if (!busy) try { syncIn(); } catch { /* the last mirror */ }
      const files = [...fs.files].filter(([a]) => !isRestricted(a)).map(([a, f]) => ({ path: proj(a), size: f.data.length, exe: (modeOf(a) & 0o111) !== 0 }));
      return { files, dirs: [...fs.dirs.keys()].filter(d => d !== "/").map(proj) };
    },
    setScreenReader: (on) => { xt.options.screenReaderMode = !!on; },
  };
}

function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}
