// The IDE's terminal: a shell (shell.js) over the project's files. Commands are uutils coreutils
// compiled to WASI (vendor/coreutils), run in a worker (term-worker.js, wasi.js), the shell's own
// commands (cd, export, grep, ...), and javac / java / gcc / ./program on top of the engine
// (project.js build(), check(), run()).
//
// The file system is the project's: "/" is its folder. Text files that commands create or change
// become project files; other files (compiled programs, .class files, binary output) stay in the
// terminal until the page is closed.
//
// The screen is xterm.js (vendor/xterm); the line being typed is edited here (history, Tab
// completion, pasted lines, Ctrl+C / Ctrl+D), for the shell and for a running program's input.
//
// host: {files(), dirs(), apply({set, del, dirs}), release(), t(key, vars) (the page's texts),
//        et() (the engine's texts), explain(exception) (a hint), locale(), uiLang(), openFile(path),
//        pref(key)}
import * as P from "./project.js";
import { parse, expand, segmentRegExp, splitSegments, SyntaxError as ShellSyntax } from "./shell.js";
import { norm, parentOf } from "./wasi.js";
import { outline } from "./outline.js";
import { stdinWriter, SIZE } from "/runtime/stdin-channel.js";
import { Terminal } from "./vendor/xterm/xterm.mjs";
import { FitAddon } from "./vendor/xterm/addon-fit.mjs";
import { Unicode11Addon } from "./vendor/xterm/addon-unicode11.mjs";

// xterm's style sheet, before the first terminal is made (createTerminal waits for this)
export const ready = new Promise((resolve) => {
  const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/app/vendor/xterm/xterm.css" });
  link.onload = link.onerror = () => resolve();
  document.head.append(link);
});

const COREUTILS = ["base64", "basename", "cat", "comm", "cp", "cut", "date", "dirname", "echo", "expand", "expr", "factor", "false",
  "fmt", "fold", "head", "join", "ls", "mkdir", "mv", "nl", "numfmt", "od", "paste", "printenv", "printf", "realpath", "rm", "rmdir",
  "seq", "shuf", "sleep", "sort", "split", "tac", "tail", "tee", "test", "touch", "tr", "true", "tsort", "unexpand", "uniq", "wc", "yes"];
const BUILTINS = ["cd", "pwd", "export", "unset", "env", "clear", "history", "help", "exit", "which", "type", "grep", "sh", "bash", "source", "open", "["];
const COMPILERS = ["javac", "java", "gcc", "cc", "clang"];
// commands whose arguments are text, not file names (their "/..." stays as it is)
const TEXT_ARGS = new Set(["echo", "printf", "expr", "seq", "factor", "yes", "true", "false", "sleep", "numfmt", "basename", "dirname", "printenv", "date"]);
const ALL_COMMANDS = [...new Set([...BUILTINS, ...COMPILERS, ...COREUTILS])].sort();
const PIPE_CAP = 32 << 20;           // bytes a pipe or a redirection takes from one command
const enc = new TextEncoder();
const CLASS_MAGIC = [0xca, 0xfe, 0xba, 0xbe];
const isWasm = (d) => d && d.length > 8 && d[0] === 0 && d[1] === 0x61 && d[2] === 0x73 && d[3] === 0x6d;
const isClass = (d) => d && d.length > 4 && CLASS_MAGIC.every((b, i) => d[i] === b);
const strictDec = new TextDecoder("utf-8", { fatal: true });
// the text of a file the project can keep (UTF-8, no NUL), else null
const textOf = (data, nul = false) => {
  if (!nul && data.includes(0)) return null;
  try { return strictDec.decode(data); } catch { return null; }
};
const MAX_TEXT = 1 << 20;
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
}            // a bigger file stays in the terminal (the browser's storage is small)

export function createTerminal(root, host) {
  const t = host.t;
  if (!P.interactive()) {
    root.replaceChildren(el("div", { class: "cls-note term-off", text: t("term_unavailable") }));
    return { focus() { }, reset() { }, refresh() { }, setScreenReader() { } };
  }
  // ---------- state ----------
  let cwd = "/", status = 0, oldCwd = "/";
  const vars = new Map();
  const resetVars = () => {
    vars.clear();
    for (const [k, v] of Object.entries({ HOME: "/", USER: "computr", LOGNAME: "computr", HOSTNAME: "computr", SHELL: "/bin/sh", PATH: "/usr/bin:/bin",
      TERM: "xterm-256color", LANG: host.uiLang() === "tr" ? "tr_TR.UTF-8" : "en_US.UTF-8" })) vars.set(k, v);
  };
  resetVars();
  let history = [];
  try { history = JSON.parse(localStorage.getItem("computr:term-history") || "[]"); } catch { history = []; }
  let hpos = history.length, draft = "";
  // the file system: {files: Map<path, {data, mtime}>, dirs: Map<path, mtime>}
  let fs = { files: new Map(), dirs: new Map([["/", Date.now()]]) };
  const known = new Map();      // path -> the project text it was made from
  const knownData = new Map();  // path -> the bytes made from that text (unchanged while the same object)
  const classes = new Map();    // .class id -> {files, release}
  let running = null;           // {cancel(), input?: {send(text), end()}}
  let coreutils = null;         // Promise<WebAssembly.Module>
  let worker = null;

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
  function write(text, cls = "") {
    if (!text) return;
    last = text[text.length - 1];
    xt.write(SGR[cls] ? `\x1b[${SGR[cls]}m${text}\x1b[0m` : text);
  }
  const println = (s = "", cls = "") => write(s + "\n", cls);
  const atLineStart = () => last === "\n";
  function clear() { hideInput(); xt.write("\x1b[2J\x1b[3J\x1b[H"); last = "\n"; }
  // program output: bytes as they come (xterm decodes UTF-8 across chunks); done() once drawn
  const ttyOut = { tty: true, write: (b, done) => outBytes(b, "", done) };
  const ttyErr = { tty: true, write: (b, done) => outBytes(b, "31", done) };
  function outBytes(b, sgr, done) {
    if (!b.length) { done?.(); return; }
    const editing = ed.anchor && running?.input;
    if (editing) hideInput();
    last = String.fromCharCode(b[b.length - 1]);
    if (sgr) xt.write(`\x1b[${sgr}m`);
    xt.write(b, sgr ? undefined : done);
    if (sgr) xt.write("\x1b[39m", done);
    if (editing) startEdit();
  }
  const prompt = () => `computr:${cwd}$ `;
  function showPrompt() {
    unanchor();
    // a program's output that did not end its line
    xt.write("", () => {
      if (xt.buffer.active.cursorX !== 0) xt.write("\r\n");
      xt.write(`\x1b[1;32m${prompt()}\x1b[0m`);
      last = " ";
      startEdit();
    });
  }
  const columns = () => xt.cols;
  function setWaiting(on) { box.classList.toggle("waiting", on); }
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
  const proj = (abs) => abs.slice(1);
  function syncIn() {
    const files = host.files(), now = Date.now();
    const keep = new Map();
    for (const [p, text] of Object.entries(files)) {
      const abs = "/" + p, old = fs.files.get(abs);
      if (old && known.get(abs) === text) { keep.set(abs, old); continue; }
      const data = enc.encode(text);
      keep.set(abs, { data, mtime: now });
      known.set(abs, text); knownData.set(abs, data);
    }
    // the terminal's own files (programs, binary output) stay
    for (const [abs, f] of fs.files) if (!keep.has(abs) && !known.has(abs)) keep.set(abs, f);
    for (const abs of [...known.keys()]) if (files[proj(abs)] === undefined) { known.delete(abs); knownData.delete(abs); keep.delete(abs); }
    const dirs = new Map([["/", fs.dirs.get("/") || now]]);
    const addDir = (d) => { for (let x = d; x !== "/"; x = parentOf(x)) if (!dirs.has(x)) dirs.set(x, fs.dirs.get(x) || now); };
    for (const abs of keep.keys()) addDir(parentOf(abs));
    for (const d of host.dirs()) addDir("/" + d);
    fs = { files: keep, dirs };
    if (!fs.dirs.has(cwd)) cwd = "/";
  }
  function syncOut() {
    const set = {}, del = [], big = [];
    const files = host.files();
    const forget = (abs) => { known.delete(abs); knownData.delete(abs); };
    for (const [abs, f] of fs.files) {
      if (knownData.get(abs) === f.data && files[proj(abs)] === known.get(abs)) continue;   // not touched
      const was = known.has(abs);
      if (!was && (isWasm(f.data) || isClass(f.data))) continue;
      const text = textOf(f.data, was);
      if (text === null || f.data.length > MAX_TEXT) {     // binary or too big: the terminal keeps it
        if (text !== null) big.push(proj(abs));
        if (was) { forget(abs); del.push(proj(abs)); }
        continue;
      }
      known.set(abs, text); knownData.set(abs, f.data);
      if (files[proj(abs)] !== text) set[proj(abs)] = text;
    }
    for (const abs of [...known.keys()]) if (!fs.files.has(abs)) { forget(abs); if (files[proj(abs)] !== undefined) del.push(proj(abs)); }
    // folders with no project file in them are the project's empty folders (the deepest ones)
    const used = new Set();
    for (const abs of known.keys()) for (let d = parentOf(abs); d !== "/"; d = parentOf(d)) used.add(d);
    const empty = [...fs.dirs.keys()].filter(d => d !== "/" && !used.has(d));
    const dirs = empty.filter(d => !empty.some(x => x.startsWith(d + "/"))).map(proj);
    host.apply({ set, del, dirs });
    for (const p of big) println(t("term_big", { name: p, size: (fs.files.get("/" + p).data.length / 1048576).toFixed(1) }), "note");
  }
  const abs = (p) => norm(p.startsWith("/") ? p : cwd + "/" + p);
  const rel = (a) => {
    if (cwd === "/") return a.slice(1);
    return a.startsWith(cwd + "/") ? a.slice(cwd.length + 1) : a;
  };
  const isDir = (a) => fs.dirs.has(a);
  const fileData = (a) => fs.files.get(a)?.data;
  function writeFile(a, data) {
    fs.files.set(a, { data, mtime: Date.now() });
    for (let d = parentOf(a); !fs.dirs.has(d); d = parentOf(d)) fs.dirs.set(d, Date.now());
  }
  const list = (dir) => {
    const pre = dir === "/" ? "/" : dir + "/", out = [];
    for (const d of fs.dirs.keys()) if (d !== dir && d.startsWith(pre) && !d.slice(pre.length).includes("/")) out.push([d.slice(pre.length), true]);
    for (const p of fs.files.keys()) if (p.startsWith(pre) && !p.slice(pre.length).includes("/")) out.push([p.slice(pre.length), false]);
    return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  };
  function glob(parts) {
    const segs = splitSegments(parts);
    const absolute = !parts[0].q && parts[0].t.startsWith("/");
    let found = [absolute ? "/" : cwd];
    let names = [absolute ? "/" : ""];
    for (const seg of segs) {
      if (!seg.length) continue;
      const text = seg.map(p => p.t).join("");
      const wild = seg.some(p => !p.q && /[*?[]/.test(p.t));
      const next = [], nextNames = [];
      found.forEach((dir, i) => {
        const base = names[i];
        const join = (n) => (base === "" ? n : base.endsWith("/") ? base + n : base + "/" + n);
        if (!wild) {
          const a = norm(dir + "/" + text);
          if (isDir(a) || fs.files.has(a) || text === "." || text === "..") { next.push(a); nextNames.push(join(text)); }
          return;
        }
        const re = segmentRegExp(seg);
        for (const [n] of list(dir)) {
          if (n.startsWith(".") && !text.startsWith(".")) continue;
          if (re.test(n)) { next.push(norm(dir + "/" + n)); nextNames.push(join(n)); }
        }
      });
      found = next; names = nextNames;
    }
    return names.sort();
  }

  // ---------- running ----------
  async function runLine(text, { positional = ["sh"] } = {}) {
    let parsed;
    try { parsed = parse(text); }
    catch (e) {
      if (e instanceof ShellSyntax) { println(t("term_syntax", { tok: e.message }), "err"); status = 2; return; }
      throw e;
    }
    for (const { op, pipeline } of parsed) {
      if (op === "&&" && status !== 0) continue;
      if (op === "||" && status === 0) continue;
      status = await runPipeline(pipeline, positional);
      if (status === 130 && interrupted) break;
    }
  }
  let interrupted = false;
  async function runPipeline(cmds, positional) {
    let stdin = "tty", code = 0;
    for (let i = 0; i < cmds.length; i++) {
      const last = i === cmds.length - 1;
      const pipe = last ? null : collector();
      code = await runCommand(cmds[i], { stdin, out: pipe || ttyOut, err: ttyErr, positional });
      if (interrupted) return 130;
      stdin = pipe ? pipe.bytes() : "tty";
    }
    return code;
  }
  function collector(cap = PIPE_CAP) {
    const parts = [];
    let n = 0;
    return {
      tty: false, cap,
      write(b, done) { if (n < cap) { const c = b.slice(0, cap - n); parts.push(c); n += c.length; } done?.(); },
      bytes() { const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all; },
    };
  }
  const opts = () => ({ vars: (k) => vars.get(k), glob, status });
  async function runCommand(cmd, io) {
    const ex = { ...opts(), positional: io.positional };
    // NAME=value alone: a shell variable
    const assigns = cmd.assigns.map(([k, w]) => [k, expand(w, { ...ex, glob: () => [] }).join(" ")]);
    let argv = [];
    for (const w of cmd.words) argv.push(...expand(w, ex));
    const env = new Map(vars);
    for (const [k, v] of assigns) env.set(k, v);
    // redirections
    let { stdin, out, err } = io;
    const after = [];
    for (const r of cmd.redirs) {
      if (r.op === ">&") {
        const to = r.target === 2 ? err : out;
        if (r.fd === 1) out = to; else if (r.fd === 2) err = to;
        continue;
      }
      const name = expand(r.target, ex);
      if (name.length !== 1) { println(t("term_ambiguous"), "err"); return 1; }
      const a = abs(name[0]);
      if (r.op === "<") {
        const d = fileData(a);
        if (!d) { println(`sh: ${name[0]}: ${isDir(a) ? t("term_is_dir") : t("term_no_file")}`, "err"); return 1; }
        stdin = d;
        continue;
      }
      if (isDir(a)) { println(`sh: ${name[0]}: ${t("term_is_dir")}`, "err"); return 1; }
      if (!isDir(parentOf(a))) { println(`sh: ${name[0]}: ${t("term_no_file")}`, "err"); return 1; }
      const append = r.op === ">>";
      const sink = collector();
      if (!append) writeFile(a, new Uint8Array(0));
      after.push(() => {
        const old = append ? fileData(a) || new Uint8Array(0) : new Uint8Array(0), add = sink.bytes();
        const all = new Uint8Array(old.length + add.length); all.set(old); all.set(add, old.length);
        writeFile(a, all);
      });
      if (r.fd === "&") { out = sink; err = sink; }
      else if (r.fd === 1) out = sink;
      else if (r.fd === 2) err = sink;
    }
    let code = 0;
    if (argv.length) code = await exec(argv, { stdin, out, err, env, positional: io.positional });
    else for (const [k, v] of assigns) vars.set(k, v);
    for (const f of after) f();
    return code;
  }
  const say = (io, s) => io.out.write(enc.encode(s));
  const sayErr = (io, s) => io.err.write(enc.encode(s));
  async function exec(argv, io) {
    const [name, ...args] = argv;
    if (BUILTINS.includes(name) && builtins[name]) return builtins[name](args, io, name);
    if (name === "javac") return javac(args, io);
    if (name === "java") return java(args, io);
    if (name === "gcc" || name === "cc" || name === "clang") return gcc(args, io, name);
    if (name.includes("/")) {
      const a = abs(name), d = fileData(a);
      if (!d) { sayErr(io, `sh: ${name}: ${isDir(a) ? t("term_is_dir") : t("term_no_file")}\n`); return isDir(a) ? 126 : 127; }
      if (isWasm(d)) return runWasm(await compileWasm(d), [name, ...args], io);
      const text = textOf(d);
      if (text !== null) return script(text, [name, ...args], io);
      sayErr(io, `sh: ${name}: ${t("term_cannot_exec")}\n`);
      return 126;
    }
    if (COREUTILS.includes(name)) {
      // as with the usual "alias ls='ls --color=auto'"
      const extra = name === "ls" && io.out.tty ? ["--color=auto"] : [];
      return runWasm(await loadCoreutils(), [name, ...extra, ...(TEXT_ARGS.has(name) ? args : name === "test" ? testArgs(args) : args.map(toRelative))], io);
    }
    if (fileData(abs(name)) && isWasm(fileData(abs(name)))) sayErr(io, `sh: ${name}: ${t("term_not_found")}\n${t("term_try_dot", { name })}\n`);
    else sayErr(io, `sh: ${name}: ${t("term_not_found")}\n`);
    return 127;
  }
  // wasi-libc takes the leading "/" off every path, so the commands would open "/a.txt" in the
  // working folder: a path from the root goes to them as one from the working folder ("../a.txt")
  function toRelative(arg) {
    if (!arg.startsWith("/") || cwd === "/") return arg;
    const to = norm(arg).split("/").filter(Boolean), from = cwd.split("/").filter(Boolean);
    let i = 0;
    while (i < to.length && i < from.length && to[i] === from[i]) i++;
    const r = [...Array(from.length - i).fill(".."), ...to.slice(i)].join("/") || ".";
    return r + (arg.length > 1 && arg.endsWith("/") ? "/" : "");
  }
  // test / [: only the operand of a file test (-e /a.txt) is a file name
  const testArgs = (args) => args.map((a, i) => (i > 0 && /^-[bcdefghkLprsSuwxGO]$/.test(args[i - 1]) ? toRelative(a) : a));
  function loadCoreutils() {
    coreutils ||= WebAssembly.compileStreaming(fetch("/app/vendor/coreutils/coreutils.wasm")).catch((e) => { coreutils = null; throw e; });
    return coreutils;
  }
  const wasmCache = new WeakMap();
  async function compileWasm(d) {
    if (!wasmCache.has(d)) wasmCache.set(d, await WebAssembly.compile(d));
    return wasmCache.get(d);
  }
  function tz() {
    const off = -new Date().getTimezoneOffset(), s = off >= 0 ? "+" : "-", a = Math.abs(off);
    const hh = String(Math.floor(a / 60)).padStart(2, "0"), mm = a % 60 ? String(a % 60).padStart(2, "0") : "";
    return `<${s}${hh}${mm}>${off > 0 ? "-" : "+"}${Math.floor(a / 60)}${mm ? ":" + mm : ""}`;
  }
  // one WASI program in the worker
  function runWasm(module, argv, io) {
    return new Promise((resolve) => {
      if (!worker) worker = new Worker("/app/term-worker.js", { type: "module" });
      const w = worker;
      const tty = io.stdin === "tty";
      const buffer = tty ? new SharedArrayBuffer(SIZE) : null;
      const credit = new SharedArrayBuffer(4), lag = new Int32Array(credit);
      const writer = buffer ? stdinWriter(buffer) : null;
      let waiting = false, queued = [], ended = false, done = false;
      const deliver = () => {
        if (!waiting) return;
        if (queued.length) { const s = queued.join(""); queued = []; waiting = false; setWaiting(false); writer.send(enc.encode(s)); }
        else if (ended) { waiting = false; setWaiting(false); writer.end(); }
      };
      const finish = (code) => {
        if (done) return;
        done = true; running = null; setWaiting(false);
        // typed ahead and not read by the program: the shell gets it, as with a real terminal
        if (code !== 130) inbox = queued.join("") + ed.buf + inbox;
        dropInput(); resolve(code);
      };
      running = {
        cancel: () => { w.terminate(); if (worker === w) worker = null; finish(130); },
        input: tty ? { send: (s) => { queued.push(s); deliver(); }, end: () => { ended = true; deliver(); } } : null,
      };
      if (tty) startEdit();
      w.onmessage = (ev) => {
        const m = ev.data;
        if (m.t === "out") {
          const n = m.bytes.length;
          (m.fd === 2 ? io.err : io.out).write(m.bytes, () => { Atomics.sub(lag, 0, n); Atomics.notify(lag, 0); });
        }
        else if (m.t === "stdin") { waiting = true; setWaiting(true); deliver(); }
        else if (m.t === "exit") {
          fs = m.fs;
          if (m.trap) sayErr(io, (atLineStart() || !io.err.tty ? "" : "\n") + t("term_trap_" + (m.trap in TRAPS ? m.trap : "other"), { msg: m.error || "" }) + "\n");
          finish(m.code);
        }
      };
      w.onerror = (e) => { sayErr(io, String(e.message || e) + "\n"); w.terminate(); if (worker === w) worker = null; finish(126); };
      const env = { ...Object.fromEntries(io.env), PWD: cwd, OLDPWD: oldCwd, COLUMNS: String(columns()), LINES: String(xt.rows), TZ: tz() };
      w.postMessage({ module, args: argv, env: Object.fromEntries(Object.entries(env).map(([k, v]) => [k, String(v)])), cwd, fs,
        stdin: tty ? "tty" : io.stdin instanceof Uint8Array ? io.stdin : null, stdinBuffer: buffer, ttyOut: io.out.tty, ttyErr: io.err.tty,
        cap: io.out.tty ? Infinity : io.out.cap || PIPE_CAP, credit });
    });
  }
  const TRAPS = { oob: 1, div0: 1, stack: 1, unreachable: 1, other: 1 };
  async function script(text, positional, io) {
    let code = 0;
    const lines = text.replace(/^#!.*\n/, "").split("\n");
    // a line ending with \ goes on
    const joined = [];
    for (const l of lines) { if (joined.length && joined[joined.length - 1].endsWith("\\")) joined[joined.length - 1] = joined[joined.length - 1].slice(0, -1) + l; else joined.push(l); }
    for (const l of joined) {
      if (!l.trim()) continue;
      let parsed;
      try { parsed = parse(l); }
      catch (e) { if (e instanceof ShellSyntax) { sayErr(io, `${positional[0]}: ${t("term_syntax", { tok: e.message })}\n`); return 2; } throw e; }
      for (const { op, pipeline } of parsed) {
        if (op === "&&" && status !== 0) continue;
        if (op === "||" && status === 0) continue;
        status = code = await runPipelineIO(pipeline, positional, io);
        if (interrupted) return 130;
      }
    }
    return code;
  }
  async function runPipelineIO(cmds, positional, io) {
    let stdin = io.stdin, code = 0;
    for (let i = 0; i < cmds.length; i++) {
      const last = i === cmds.length - 1;
      const pipe = last ? null : collector();
      code = await runCommand(cmds[i], { stdin, out: pipe || io.out, err: io.err, positional });
      if (interrupted) return 130;
      stdin = pipe ? pipe.bytes() : io.stdin;
    }
    return code;
  }

  // ---------- the shell's own commands ----------
  const builtins = {
    cd(args, io) {
      let to = args[0] ?? vars.get("HOME") ?? "/";
      if (to === "-") { to = oldCwd; say(io, to + "\n"); }
      const a = abs(to);
      if (!isDir(a)) { sayErr(io, `cd: ${to}: ${fs.files.has(a) ? t("term_not_dir") : t("term_no_file")}\n`); return 1; }
      oldCwd = cwd; cwd = a;
      return 0;
    },
    pwd(_a, io) { say(io, cwd + "\n"); return 0; },
    export(args, io) {
      if (!args.length) { for (const [k, v] of vars) say(io, `export ${k}="${v}"\n`); return 0; }
      for (const a of args) { const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=(.*))?$/s.exec(a); if (!m) { sayErr(io, `export: ${a}: ${t("term_bad_name")}\n`); return 1; } if (m[2] !== undefined) vars.set(m[1], m[2]); }
      return 0;
    },
    unset(args) { for (const a of args) vars.delete(a); return 0; },
    async env(args, io) {
      const env = new Map(io.env);
      let i = 0;
      for (; i < args.length; i++) { const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(args[i]); if (!m) break; env.set(m[1], m[2]); }
      if (i >= args.length) { for (const [k, v] of env) say(io, `${k}=${v}\n`); return 0; }
      return exec(args.slice(i), { ...io, env });
    },
    clear() { clear(); return 0; },
    history(args, io) {
      if (args[0] === "-c") { history = []; saveHistory(); return 0; }
      history.forEach((h, i) => say(io, `${String(i + 1).padStart(5)}  ${h}\n`));
      return 0;
    },
    help(_a, io) { say(io, t("term_help") + "\n"); return 0; },
    exit() { restart(); return 0; },
    which(args, io) {
      let code = 0;
      for (const a of args) {
        if (BUILTINS.includes(a)) say(io, `${a}: ${t("term_builtin")}\n`);
        else if (COMPILERS.includes(a)) say(io, `/usr/bin/${a}\n`);
        else if (COREUTILS.includes(a)) say(io, `/bin/${a}\n`);
        else { code = 1; }
      }
      return code;
    },
    type(args, io) { return builtins.which(args, io); },
    "["(args, io) { return runWasm_test(args, io); },
    async sh(args, io, name) {
      if (!args.length) { sayErr(io, `${name}: ${t("term_sh_file")}\n`); return 2; }
      const d = fileData(abs(args[0]));
      const text = d && textOf(d);
      if (text == null) { sayErr(io, `${name}: ${args[0]}: ${t("term_no_file")}\n`); return 127; }
      return script(text, args, io);
    },
    bash(args, io) { return builtins.sh(args, io, "bash"); },
    source(args, io) { return builtins.sh(args, io, "source"); },
    open(args, io) {
      let code = 0;
      for (const a of args) {
        const p = abs(a);
        if (known.has(p) && host.files()[proj(p)] !== undefined) host.openFile(proj(p));
        else { sayErr(io, `open: ${a}: ${fs.files.has(p) ? t("term_not_text") : t("term_no_file")}\n`); code = 1; }
      }
      return code;
    },
    grep(args, io) { return grep(args, io); },
  };
  async function runWasm_test(args, io) {
    if (args[args.length - 1] !== "]") { sayErr(io, "[: missing ']'\n"); return 2; }
    return runWasm(await loadCoreutils(), ["test", ...testArgs(args.slice(0, -1))], io);
  }

  // grep: the shell's own (coreutils has none); patterns are JavaScript regular expressions
  function grep(args, io) {
    const o = { i: false, v: false, n: false, c: false, l: false, r: false, w: false, F: false, o: false, h: null, q: false };
    let pattern = null, k = 0;
    const files = [];
    for (; k < args.length; k++) {
      const a = args[k];
      if (a === "--") { k++; break; }
      if (a === "-e") { pattern = args[++k]; continue; }
      if (/^--color/.test(a)) continue;
      if (a.startsWith("-") && a.length > 1 && !/^-\d/.test(a)) {
        for (const f of a.slice(1)) {
          if (f === "R") o.r = true; else if (f === "H") o.h = true; else if (f === "h") o.h = false; else if (f === "E" || f === "P" || f === "G") continue;
          else if (f in o) o[f] = true; else { sayErr(io, `grep: -${f}: ${t("term_bad_option")}\n`); return 2; }
        }
        continue;
      }
      if (pattern === null) pattern = a; else files.push(a);
    }
    for (; k < args.length; k++) if (pattern === null) pattern = args[k]; else files.push(args[k]);
    if (pattern === null) { sayErr(io, `${t("term_grep_usage")}\n`); return 2; }
    let src = o.F ? pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : pattern.replace(/\\([<>])/g, "\\b");
    if (o.w) src = `\\b(?:${src})\\b`;
    let re;
    try { re = new RegExp(src, o.i ? "gi" : "g"); } catch (e) { sayErr(io, `grep: ${e.message}\n`); return 2; }
    const inputs = [];
    let bad = false;
    const addFile = (a, shownName) => {
      if (isDir(a)) {
        if (!o.r) { sayErr(io, `grep: ${shownName}: ${t("term_is_dir")}\n`); bad = true; return; }
        for (const [n] of list(a)) addFile(norm(a + "/" + n), shownName.replace(/\/$/, "") + "/" + n);
        return;
      }
      const d = fileData(a);
      if (!d) { sayErr(io, `grep: ${shownName}: ${t("term_no_file")}\n`); bad = true; return; }
      const text = textOf(d);
      if (text !== null) inputs.push([shownName, text]);
    };
    if (!files.length && o.r) files.push(".");
    if (files.length) for (const f of files) addFile(abs(f), f === "." && o.r ? "." : f);
    else inputs.push(["(standard input)", io.stdin instanceof Uint8Array ? new TextDecoder().decode(io.stdin) : ""]);
    if (!files.length && io.stdin === "tty") { sayErr(io, `grep: ${t("term_grep_tty")}\n`); return 2; }
    const prefix = o.h ?? (inputs.length > 1 || o.r);
    const color = io.out.tty;
    let any = false;
    for (const [name, text] of inputs) {
      const lines = text.split("\n");
      if (lines[lines.length - 1] === "") lines.pop();
      let count = 0;
      for (let n = 0; n < lines.length; n++) {
        re.lastIndex = 0;
        const hit = re.test(lines[n]);
        if (hit === o.v) continue;
        count++; any = true;
        if (o.q) return 0;
        if (o.c || o.l) continue;
        const head = (prefix ? (color ? `\x1b[35m${name}\x1b[0m:` : `${name}:`) : "") + (o.n ? (color ? `\x1b[32m${n + 1}\x1b[0m:` : `${n + 1}:`) : "");
        if (o.o && !o.v) { for (const m of lines[n].matchAll(re)) if (m[0]) say(io, head + (color ? `\x1b[1;31m${m[0]}\x1b[0m` : m[0]) + "\n"); continue; }
        say(io, head + (color && !o.v ? lines[n].replace(re, (m) => (m ? `\x1b[1;31m${m}\x1b[0m` : m)) : lines[n]) + "\n");
      }
      if (o.c) say(io, (prefix ? `${name}:` : "") + count + "\n");
      if (o.l && count) say(io, name + "\n");
    }
    return bad ? 2 : any ? 0 : 1;
  }

  // ---------- Java ----------
  const javaFiles = () => {
    const out = {};
    for (const [a, f] of fs.files) if (a.endsWith(".java") && known.has(a)) out[proj(a)] = textOf(f.data) ?? "";
    return out;
  };
  const releaseArg = (args, i) => { const n = parseInt(args[i + 1], 10); return P.JAVA_RELEASES.includes(n) ? n : null; };
  async function javac(args, io) {
    let release = host.release(), outDir = null;
    const sources = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "-version" || a === "--version") { say(io, `javac ${release}\n`); return 0; }
      if (a === "--release" || a === "-source" || a === "--source" || a === "-target") {
        const r = releaseArg(args, i);
        if (r === null) { sayErr(io, `javac: ${t("term_javac_release", { list: P.JAVA_RELEASES.join(", ") })}\n`); return 2; }
        if (a !== "-target") release = r;
        i++; continue;
      }
      if (a === "-d") { outDir = args[++i]; continue; }
      if (a === "-cp" || a === "-classpath" || a === "--class-path" || a === "-sourcepath" || a === "-encoding") { i++; continue; }
      if (a.startsWith("-")) continue;   // -g, -Xlint, -nowarn, ...
      sources.push(a);
    }
    if (!sources.length) { sayErr(io, `${t("term_javac_usage")}\n`); return 2; }
    const files = javaFiles();
    const paths = [];
    for (const s of sources) {
      const a = abs(s);
      if (!s.endsWith(".java")) { sayErr(io, `error: ${t("term_javac_ext", { name: s })}\n`); return 2; }
      if (!fs.files.has(a)) { sayErr(io, `error: ${t("term_javac_nofile", { name: s })}\n`); return 2; }
      paths.push(proj(a));
    }
    if (outDir !== null && !isDir(abs(outDir))) { sayErr(io, `error: ${t("term_javac_nodir", { name: outDir })}\n`); return 2; }
    const ropts = P.JAVA_RELEASES.length ? { release } : undefined;
    let errors = 0, warnings = 0;
    const cancel = guard();
    for (const p of paths) {
      const list = await cancel.wait(P.check("java", files, p, host.et(), ropts));
      if (cancel.done) return 130;
      for (const d of list.sort((a, b) => a.line - b.line)) {
        const err = d.severity === "error";
        if (err) errors++; else warnings++;
        sayErr(io, `${rel("/" + p)}:${d.line}: ${err ? "error" : "warning"}: ${d.message}\n`);
      }
    }
    cancel.end();
    if (errors || warnings) sayErr(io, [errors ? `${errors} error${errors > 1 ? "s" : ""}` : "", warnings ? `${warnings} warning${warnings > 1 ? "s" : ""}` : ""].filter(Boolean).join("\n") + "\n");
    if (errors) return 1;
    // a .class file for each top-level type, next to its source or in its package under -d
    const id = Math.random().toString(36).slice(2);
    classes.set(id, { files, release });
    for (const p of paths) {
      const code = files[p];
      const pkg = /^\s*package\s+([\w.]+)\s*;/m.exec(code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""))?.[1] || "";
      const dir = outDir !== null ? norm(abs(outDir) + "/" + pkg.replace(/\./g, "/")) : parentOf("/" + p);
      const types = outline(code, "java").filter(n => /^(class|interface|enum|record|annotation)$/.test(n.kind));
      for (const ty of types) {
        const data = new Uint8Array([...CLASS_MAGIC, ...enc.encode(`\ncomputr ${id} ${pkg ? pkg + "." : ""}${ty.name}\n`)]);
        writeFile(norm(dir + "/" + ty.name + ".class"), data);
      }
    }
    return 0;
  }
  // Ctrl+C while waiting for the engine (a compile): the command ends at once
  const CANCEL = Symbol("cancel");
  function guard() {
    let stop;
    const stopped = new Promise((r) => { stop = r; });
    const g = {
      done: false,
      wait: (p) => Promise.race([p, stopped]),
      end: () => { if (running === mark) running = null; },
    };
    const mark = { cancel: () => { g.done = true; running = null; stop(CANCEL); } };
    running = mark;
    return g;
  }
  async function java(args, io) {
    let cp = ".", release = host.release(), i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === "-version" || a === "--version" || a === "-showversion") {
        say(io, `openjdk ${release} (compu.tr: TeaVM, WebAssembly)\n`);
        if (a !== "-showversion") return 0;
        continue;
      }
      if (a === "-cp" || a === "-classpath" || a === "--class-path") { cp = args[++i] ?? "."; continue; }
      if (a === "--source" || a === "--release") { const r = releaseArg(args, i); if (r) release = r; i++; continue; }
      if (a.startsWith("-")) continue;   // -D..., -ea, -Xmx...
      break;
    }
    const target = args[i], progArgs = args.slice(i + 1);
    if (!target) { sayErr(io, `${t("term_java_usage")}\n`); return 1; }
    let files, main;
    if (target.endsWith(".java")) {
      // source-file mode (java Main.java): compiles and runs the file
      const a = abs(target);
      if (!fs.files.has(a)) { sayErr(io, `error: ${t("term_javac_nofile", { name: target })}\n`); return 1; }
      files = javaFiles();
      main = P.mains("java", files, { release }).find(m => m.path === proj(a));
      if (!main) { sayErr(io, `error: ${t("term_java_nomain_src", { name: target })}\n`); return 1; }
    } else {
      const cls = target.replace(/\//g, ".");
      const file = norm(abs(cp) + "/" + cls.replace(/\./g, "/") + ".class");
      const d = fileData(file);
      const id = d && isClass(d) ? new TextDecoder().decode(d.subarray(4)).split(" ")[1] : null;
      const entry = id && classes.get(id);
      if (!entry) { sayErr(io, `Error: Could not find or load main class ${target}\nCaused by: java.lang.ClassNotFoundException: ${cls}\n`); return 1; }
      files = entry.files; release = entry.release;
      main = P.mains("java", files, { release }).find(m => m.cls === cls);
      if (!main) {
        sayErr(io, `Error: Main method not found in class ${cls}, please define the main method as:\n   public static void main(String[] args)\n`);
        return 1;
      }
    }
    const g = guard();
    const b = await g.wait(P.build("java", files, main, host.et(), P.JAVA_RELEASES.length ? { release } : undefined));
    if (g.done) return 130;
    g.end();
    if (!b.ok) {
      for (const d of b.diagnostics) sayErr(io, `${d.file ? rel("/" + d.file) + ":" + (d.line || 0) + ": " : ""}error: ${d.message}\n`);
      return 1;
    }
    return runEngine("java", b.wasm, progArgs, io);
  }
  // a program through project.js run() (Java)
  function runEngine(lang, wasm, args, io) {
    return new Promise((resolve) => {
      let done = false;
      const h = P.run(lang, wasm, {
        args, limitSec: 86400, locale: host.locale(),
        onText: (text, kind) => (kind === "err" ? io.err : io.out).write(enc.encode(text)),
        onWaiting: (on) => setWaiting(on),
      });
      const finish = (code) => {
        if (done) return;
        done = true; running = null; setWaiting(false);
        if (code !== 130) inbox = ed.buf + inbox;
        dropInput(); resolve(code);
      };
      running = {
        cancel: () => { h.stop(); finish(130); },
        input: io.stdin === "tty" ? { send: (s) => h.input(s), end: () => h.end() } : null,
      };
      if (io.stdin === "tty") startEdit();
      if (io.stdin !== "tty") {
        if (io.stdin instanceof Uint8Array && io.stdin.length) h.input(new TextDecoder().decode(io.stdin));
        h.end();
      }
      h.promise.then((r) => {
        if (r.status === "crash") {
          const e = String(r.error || "");
          sayErr(io, (atLineStart() || !io.err.tty ? "" : "\n") + (r.trap ? t("term_trap_" + (r.trap in TRAPS ? r.trap : "other"), { msg: e }) : `Exception in thread "main" ${e}`) + "\n");
          const hint = !r.trap && io.err.tty ? host.explain(e) : "";
          if (hint) write(hint + "\n", "note");
          finish(r.exitCode || 1);
        } else if (r.status === "stopped") finish(130);
        else finish(r.exitCode ?? 0);
      });
    });
  }

  // ---------- C ----------
  async function gcc(args, io, name) {
    let output = "a.out";
    const sources = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "--version" || a === "-v") { say(io, `${name} (compu.tr: xcc, WebAssembly)\n`); return 0; }
      if (a === "-o") { output = args[++i]; if (!output) { sayErr(io, `${name}: error: ${t("term_gcc_o")}\n`); return 1; } continue; }
      if (a === "-c" || a === "-S" || a === "-E") { sayErr(io, `${name}: ${t("term_gcc_only_link", { opt: a })}\n`); return 1; }
      if (a.startsWith("-o")) { output = a.slice(2); continue; }
      if (a.startsWith("-")) continue;   // -Wall, -std=c11, -O2, -lm, -g, ...
      sources.push(a);
    }
    if (!sources.length) { sayErr(io, `${name}: fatal error: ${t("term_gcc_noinput")}\ncompilation terminated.\n`); return 1; }
    const files = {};
    for (const [a, f] of fs.files) if (a.endsWith(".h") && known.has(a)) files[proj(a)] = textOf(f.data) ?? "";
    for (const s of sources) {
      const a = abs(s), d = fileData(a);
      if (!d) { sayErr(io, `${name}: error: ${s}: ${t("term_no_file")}\n`); return 1; }
      if (!a.endsWith(".c")) { sayErr(io, `${name}: ${t("term_gcc_only_c", { name: s })}\n`); return 1; }
      files[proj(a)] = textOf(d) ?? "";
    }
    const g = guard();
    const b = await g.wait(P.build("c", files, null, host.et()));
    if (g.done) return 130;
    g.end();
    if (!b.ok) {
      for (const d of b.diagnostics) sayErr(io, `${d.file ? rel("/" + d.file) + ":" + (d.line || 0) + ": " : ""}error: ${d.message}\n`);
      return 1;
    }
    const out = abs(output);
    if (isDir(out)) { sayErr(io, `${name}: error: ${output}: ${t("term_is_dir")}\n`); return 1; }
    writeFile(out, new Uint8Array(b.wasm));
    return 0;
  }

  // ---------- the line being typed (the shell's, or a running program's input) ----------
  // xterm only draws; the line is edited here: ed.buf with the cursor at ed.pos, drawn from ed.anchor
  // (the screen cell where it starts: after the prompt, or after a program's own prompt).
  const ed = { buf: "", pos: 0, anchor: null, cur: null };
  let editGen = 0;
  // the line is not on the screen any more; a startEdit() still waiting for the screen is dropped
  function unanchor() { ed.anchor = null; editGen++; }
  let inbox = "";                      // typed or pasted input not taken yet (typeahead)
  let busy = false;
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
  // a program ended: what was typed for it and not sent goes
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
    const gen = editGen;
    xt.write("", () => {
      if (gen !== editGen) return;     // drawn again since (a prompt, another program)
      const b = xt.buffer.active;
      ed.anchor = { row: b.baseY + b.cursorY, col: b.cursorX };
      ed.cur = ed.anchor;
      render();
      pump();
    });
  }
  const accepting = () => !!ed.anchor && (!busy || !!running?.input);
  function onInput(data) {
    if (data === "\x03") { interrupt(); return; }
    inbox += data;
    pump();
  }
  xt.onData(onInput);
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
      // a line for the running program
      const text = takeLine();
      running?.input?.send(text + "\n");
      startEdit();
      return;
    }
    submit(takeLine());
  }
  function ctrlD() {
    if (!busy || !running?.input) return;
    const text = ed.buf;
    ed.pos = ed.buf.length; render();
    ed.buf = ""; ed.pos = 0;
    if (text) running.input.send(text);
    running.input.end();
    startEdit();
  }
  function interrupt() {
    inbox = "";
    if (busy) {
      hideInput(); ed.buf = ""; ed.pos = 0; unanchor();
      xt.write("^C\r\n"); last = "\n";
      interrupted = true;
      running?.cancel();
      return;
    }
    ed.pos = ed.buf.length; render();
    xt.write("^C\r\n"); last = "\n";
    ed.buf = ""; ed.pos = 0;
    status = 130; hpos = history.length;
    showPrompt();
  }
  const saveHistory = () => { try { localStorage.setItem("computr:term-history", JSON.stringify(history.slice(-200))); } catch { /* full */ } };
  async function submit(text) {
    if (!text.trim()) { showPrompt(); return; }
    if (history[history.length - 1] !== text) { history.push(text); saveHistory(); }
    hpos = history.length; draft = "";
    busy = true; interrupted = false;
    try {
      syncIn();
      await runLine(text);
    } catch (e) {
      println(String(e && e.message || e), "err");
      status = 1;
    } finally {
      busy = false; running = null; interrupted = false;
      setWaiting(false);
      hideInput(); ed.buf = ""; ed.pos = 0; unanchor();
      xt.write("\x1b[0m");
      try { syncOut(); } catch (e) { println(String(e && e.message || e), "err"); }
      showPrompt();
    }
  }
  function complete() {
    const v = ed.buf, caret = ed.pos;
    const before = v.slice(0, caret);
    const word = /(\S*)$/.exec(before)[1];
    const first = !before.slice(0, before.length - word.length).trim();
    let cands;
    if (first && !word.includes("/")) cands = ALL_COMMANDS.filter(c => c.startsWith(word)).map(c => [c, false]);
    else {
      syncIn();
      const slash = word.lastIndexOf("/");
      const dirPart = word.slice(0, slash + 1), base = word.slice(slash + 1);
      const dir = abs(dirPart || ".");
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
    let s = "";
    names.forEach((n, i) => { s += n + " ".repeat(w - width(n)); if ((i + 1) % per === 0) s += "\n"; });
    write(s.trimEnd() + "\n");
    ed.buf = keep.buf; ed.pos = keep.pos;
    showPromptKeep();
  }
  // the prompt again with the line typed so far
  function showPromptKeep() {
    const keep = { buf: ed.buf, pos: ed.pos };
    showPrompt();
    ed.buf = keep.buf; ed.pos = keep.pos;
  }
  function restart() {
    cwd = "/"; oldCwd = "/"; status = 0; resetVars();
    clear();
    println(t("term_welcome"), "note");
    showPrompt();
  }
  // another project: its files only
  function reset() {
    if (running) { interrupted = true; running.cancel(); }
    if (worker) { worker.terminate(); worker = null; }
    fs = { files: new Map(), dirs: new Map([["/", Date.now()]]) };
    known.clear(); knownData.clear(); classes.clear();
    inbox = ""; ed.buf = ""; ed.pos = 0;
    restart();
  }

  println(t("term_welcome"), "note");
  showPrompt();
  refit();
  return {
    focus: () => xt.focus(),
    // another project: a new session
    reset,
    refresh: () => { applyLook(); refit(); },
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
