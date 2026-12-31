// Building and running a whole project in the browser.
//  Java: every .java file (folders = packages, `package` lines kept) is compiled by javac 25 and
//        TeaVM to WebAssembly; a small launcher in the main class's package starts main with the
//        console input. Java 25 compact source files (`void main() { ... }` with no class) work.
//        module-info.java is shown but not compiled (the in-browser compiler has no module system).
//  Python: CPython 3.14 (Pyodide) runs the files as they are; building one is a syntax check.
//  C:    every .c file is compiled and linked by xcc (wasm); .h files are there for #include.
import * as J from "/runtime/engine.js";
import * as C from "/runtime/c-engine.js";
import * as S from "/runtime/sql-engine.js";
import * as Py from "/runtime/py-engine.js";
import { pyMains, pickPyMain } from "./python.js";
import { SIZE, stdinWriter } from "/runtime/stdin-channel.js";

export const LANGS = {
  java: { name: "Java", ext: [".java"], engine: J },
  c: { name: "C", ext: [".c", ".h"], engine: C },
  py: { name: "Python", ext: [".py"], engine: Py },
};
// The Java versions a project can be compiled for: javac compiles at that language level and sees
// the library API of that version (compile-worker.js, classlib/tools/ReleaseApi.java). Before 25
// there are no compact source files and main must be public static void main(String[] args).
export const JAVA_RELEASES = [8, 11, 17, 21, 25];
const LATEST = 25;
const releaseOf = (opts) => (JAVA_RELEASES.includes(opts?.release) ? opts.release : LATEST);
// Java 8 is compiled at language level 9 (compile-worker.js): its messages say 8
const releaseText = (message, release) => (release === 8 ? String(message).replace(/-source 9\b/g, "-source 8") : message);
export const langOfPath = (p) => (/\.java$/i.test(p) ? "java" : /\.[ch]$/i.test(p) ? "c" : /\.py$/i.test(p) ? "py" : null);

const stem = (path) => path.slice(path.lastIndexOf("/") + 1).replace(/\.[^.]+$/, "");
const masked = (code) => J.codeMask(code || "");

// ---------- Java ----------

const MAIN_RE = /(\bstatic\s+)?(?:\b(?:public|protected|private|final|synchronized)\s+)*\bvoid\s+main\s*\(\s*((?:final\s+)?String\s*(?:\[\s*\]|\.\.\.)\s*[\w$]+)?\s*\)/;
// the main's modifiers before `static` are outside MAIN_RE's match ("public static void main")
const isPublicMain = (text, m) => /\bpublic\b/.test(m[0]) || /\bpublic\s+(?:(?:final|synchronized|strictfp)\s+)*$/.test(text.slice(Math.max(0, m.index - 60), m.index));
const packageOf = (code) => (/^\s*package\s+([\w.]+)\s*;/m.exec(masked(code)) || [])[1] || "";
// A compact source file (Java 25): no class around the code.
const isCompact = (code) => J.topLevelTypes(code).length === 0 && MAIN_RE.test(masked(code));

// Compact files become ordinary classes without moving any line, so error lines stay right.
const IMPLICIT_IMPORTS = "import java.util.*; import java.util.function.*; import java.util.stream.*; import java.io.*; import java.math.*; ";
function wrapCompact(path, code) {
  const lines = code.split("\n");
  let first = masked(code).split("\n").findIndex(l => l.trim() && !/^\s*import\s/.test(l));
  if (first < 0) first = 0;
  lines[first] = `final class ${stem(path)} { ` + lines[first];
  lines[0] = IMPLICIT_IMPORTS + lines[0];
  return lines.join("\n") + "\n}\n";
}

// Classes with a main method: [{path, cls (qualified), pkg, simple, isStatic, withArgs, compact}]
// Before Java 25 only `public static void main(String[] args)` in a class starts a program.
export function javaMains(files, release = LATEST) {
  const all = allJavaMains(files);
  return release >= 25 ? all : all.filter(m => !m.compact && m.isStatic && m.withArgs && m.isPublic);
}
function allJavaMains(files) {
  const out = [];
  for (const [path, code] of Object.entries(files)) {
    if (!/\.java$/.test(path) || /module-info\.java$/.test(path)) continue;
    const pkg = packageOf(code);
    if (isCompact(code)) {
      const mk = masked(code), m = MAIN_RE.exec(mk);
      out.push({ path, pkg, simple: stem(path), cls: (pkg ? pkg + "." : "") + stem(path), isStatic: !!m[1], withArgs: !!m[2], isPublic: isPublicMain(mk, m), compact: true });
      continue;
    }
    const mk = masked(code);
    for (const t of J.topLevelTypes(code)) {
      const body = mk.slice(t.start, t.end), m = MAIN_RE.exec(body);
      if (m) out.push({ path, pkg, simple: t.name, cls: (pkg ? pkg + "." : "") + t.name, isStatic: !!m[1], withArgs: !!m[2], isPublic: isPublicMain(body, m), compact: false });
    }
  }
  return out;
}

// Sources javac gets: module-info left out, compact files wrapped (Java 25); before 25 a compact
// file is an error, as on that JDK.
function javaSources(files, release = LATEST) {
  const sources = {}, notes = [], errors = [];
  for (const [path, code] of Object.entries(files)) {
    if (!/\.java$/.test(path)) continue;
    if (/module-info\.java$/.test(path)) { notes.push("module-info"); continue; }
    if (isCompact(code)) {
      sources[path] = wrapCompact(path, code);
      if (release < 25) {
        const line = masked(code).split("\n").findIndex(l => l.trim() && !/^\s*import\s/.test(l)) + 1;
        errors.push({ file: path, line: line || 1, severity: "error",
          message: `compact source files are not supported in Java ${release}\n  (use Java 25 or later, or put the code in a class with public static void main(String[] args))` });
      }
    } else sources[path] = code;
  }
  return { sources, notes, errors };
}

const LAUNCHER = "ComputrRun";
// The launcher ends the program as a JVM does: after main, it waits for every non-daemon thread,
// then exits (daemon threads, such as idle pool workers, do not keep it alive). An exception out of
// main is reported (##RUN-EXC##, shown by the page) and the exit status is 1.
function launcher(main) {
  const call = `${main.isStatic ? main.simple : `new ${main.simple}()`}.main(${main.withArgs ? "args" : ""})`;
  return `${main.pkg ? `package ${main.pkg};\n` : ""}public class ${LAUNCHER} {
    public static void main(String[] args) throws Exception {
        int status = 0;
        try {
            ${call};
        } catch (Throwable e) {
            System.out.flush();
            System.err.println("##RUN-EXC## " + e);
            status = 1;
        }
        for (;;) {
            Thread next = null;
            for (Thread t : Thread.getAllStackTraces().keySet()) {
                if (t != Thread.currentThread() && !t.isDaemon() && t.isAlive()) {
                    next = t;
                    break;
                }
            }
            if (next == null) {
                break;
            }
            next.join();
        }
        System.out.flush();
        System.exit(status);
    }
}
`;
}

let javaCache = { key: "", res: null };
async function buildJava(files, main, release = LATEST) {
  await J.startCompiler();
  const { sources, notes, errors } = javaSources(files, release);
  if (errors.length) return { ok: false, wasm: null, diagnostics: errors.map(({ file, line, message }) => ({ file, line, message })), notes };
  const lp = (main.pkg ? main.pkg.replace(/\./g, "/") + "/" : "") + LAUNCHER + ".java";
  sources[lp] = launcher(main);
  const key = release + "\n" + JSON.stringify(sources);
  if (javaCache.key === key) return javaCache.res;
  const res = await J.compileJava(sources, (main.pkg ? main.pkg + "." : "") + LAUNCHER, false, release);
  const diagnostics = (res.diagnostics || []).filter(d => d.severity === "error")
    .map(d => ({ file: d.file === lp ? null : d.file, line: d.line, message: releaseText(d.message, release) }));
  const out = { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics, notes };
  if (out.ok) javaCache = { key, res: out };
  return out;
}

// ---------- class files (the terminal's javac and java) ----------
// javac(files, opts): the real class files javac writes for the project's Java sources, one for
// each class (nested ones too: Outer$Inner.class). -> {ok, diagnostics: [{file, line, message,
// severity}], classes: {"pkg/Name.class": Uint8Array}, notes}
export async function javac(files, opts) {
  const release = releaseOf(opts);
  await J.startCompiler();
  const { sources, notes, errors } = javaSources(files, release);
  if (errors.length) return { ok: false, diagnostics: errors, classes: {}, notes };
  const res = await J.compileJava(sources, null, true, release, { wantClasses: true });
  const diagnostics = (res.diagnostics || []).map(d => ({ file: d.file, line: d.line, severity: d.severity === "error" ? "error" : "warning", message: releaseText(d.message, release) }));
  return { ok: !!res.ok, diagnostics, classes: res.ok ? res.classes || {} : {}, notes };
}

// The main method of a class file: {simple, pkg, cls, isStatic, withArgs, isPublic} or null.
// Reads the constant pool and the methods (JVMS 4.1, 4.4, 4.6): main(String[]) or main(), the
// static one first, as the JVM looks for it.
export function classFileMain(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 10 || d.getUint32(0) !== 0xCAFEBABE) return null;
  const n = d.getUint16(8), utf = [], cls = [];
  let p = 10;
  for (let i = 1; i < n; i++) {
    const tag = bytes[p];
    if (tag === 1) { const len = d.getUint16(p + 1); utf[i] = new TextDecoder().decode(bytes.subarray(p + 3, p + 3 + len)); p += 3 + len; }
    else if (tag === 7) { cls[i] = d.getUint16(p + 1); p += 3; }
    else if (tag === 5 || tag === 6) { p += 9; i++; }          // long, double: two entries
    else if (tag === 3 || tag === 4 || tag === 9 || tag === 10 || tag === 11 || tag === 12 || tag === 17 || tag === 18) p += 5;
    else if (tag === 8 || tag === 16 || tag === 19 || tag === 20) p += 3;
    else if (tag === 15) p += 4;
    else return null;
  }
  const self = utf[cls[d.getUint16(p + 2)]] || "";
  p += 6;
  p += 2 + 2 * d.getUint16(p);                                 // interfaces
  const skipMembers = (withMain) => {
    const count = d.getUint16(p); p += 2;
    const found = [];
    for (let i = 0; i < count; i++) {
      const flags = d.getUint16(p), name = utf[d.getUint16(p + 2)], desc = utf[d.getUint16(p + 4)];
      let ac = d.getUint16(p + 6); p += 8;
      while (ac--) p += 6 + d.getUint32(p + 2);
      if (withMain && name === "main" && (desc === "([Ljava/lang/String;)V" || desc === "()V"))
        found.push({ isStatic: !!(flags & 0x0008), withArgs: desc !== "()V", isPublic: !!(flags & 0x0001) });
    }
    return found;
  };
  skipMembers(false);                                          // fields
  const mains = skipMembers(true);
  const m = mains.find(x => x.isStatic && x.withArgs) || mains.find(x => x.isStatic) || mains.find(x => x.withArgs) || mains[0];
  if (!m) return null;
  const slash = self.lastIndexOf("/");
  const pkg = slash < 0 ? "" : self.slice(0, slash).replace(/\//g, ".");
  const simple = self.slice(slash + 1);
  return { ...m, pkg, simple, cls: (pkg ? pkg + "." : "") + simple };
}

// buildClasses(classes, cls, opts): the program that starts at class cls (qualified name), from
// class files ({"pkg/Name.class": bytes}, what javac() gave): TeaVM compiles them as they are, so
// the program is what javac compiled, whatever the sources are now (as on a JVM).
// -> {ok, wasm, diagnostics, noClass?, noMain?}
export async function buildClasses(classes, cls, opts) {
  const release = releaseOf(opts);
  const bytes = classes[cls.replace(/\./g, "/") + ".class"];
  if (!bytes) return { ok: false, wasm: null, diagnostics: [], noClass: true };
  const main = classFileMain(bytes);
  // before Java 25 only public static void main(String[]) starts a program
  if (!main || (release < 25 && !(main.isStatic && main.withArgs && main.isPublic))) return { ok: false, wasm: null, diagnostics: [], noMain: true };
  await J.startCompiler();
  const lp = (main.pkg ? main.pkg.replace(/\./g, "/") + "/" : "") + LAUNCHER + ".java";
  const res = await J.compileJava({ [lp]: launcher(main) }, (main.pkg ? main.pkg + "." : "") + LAUNCHER, false, release, { classes });
  const diagnostics = (res.diagnostics || []).filter(d => d.severity === "error")
    .map(d => ({ file: d.file === lp ? null : d.file, line: d.line, message: releaseText(d.message, release) }));
  return { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics };
}

// errors in one file while typing (javac only)
async function checkJava(files, path, release = LATEST) {
  await J.startCompiler();
  const { sources, errors } = javaSources(files, release);
  if (!sources[path]) return [];
  const res = await J.compileJava(sources, null, true, release);
  return [...errors.filter(d => d.file === path), ...(res.diagnostics || []).filter(d => d.file === path && d.line > 0 && !/duplicate class/i.test(d.message))]
    .map(d => ({ line: d.line, message: releaseText(d.message, release), severity: d.severity === "error" ? "error" : "warning" }));
}

// ---------- C ----------

export function cMains(files) {
  const out = [];
  for (const [path, code] of Object.entries(files)) if (/\.c$/.test(path) && /\b(?:int|void)\s+main\s*\(/.test(masked(code))) out.push({ path, cls: path });
  return out;
}
let cCache = { key: "", res: null };
async function buildC(files, t) {
  await C.startCompiler();
  const sources = {};
  for (const [p, code] of Object.entries(files)) if (/\.[ch]$/.test(p)) sources[p] = code;
  const inputs = Object.keys(sources).filter(p => p.endsWith(".c"));
  const key = JSON.stringify(sources);
  if (cCache.key === key) return cCache.res;
  const res = await C.compileC(sources, inputs);
  const diagnostics = C.parseDiagnostics(res.stderr || "", t, sources).filter(d => d.severity === "error")
    .map(d => ({ file: d.file, line: d.line, message: [d.message, ...(d.context || [])].join("\n") }));
  const out = { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics, notes: [] };
  if (out.ok) cCache = { key, res: out };
  return out;
}

// ---------- Python ----------
// The program is the file itself: {mode: "file", target} (py-worker.js), run in the project's files
// (run()'s files). Only the main file is checked first; an error in an imported one shows when the
// import runs, as in any Python.
async function buildPy(files, main) {
  const diagnostics = (await Py.check(files[main.path], main.path, { syntaxOnly: true })).filter(d => d.severity === "error")
    .map(d => ({ file: main.path, line: d.line, message: d.message }));
  return { ok: !diagnostics.length, wasm: { mode: "file", target: main.path }, diagnostics, notes: [] };
}

// ---------- shared ----------

export function startCompiler(lang) { return lang === "sql" ? S.start() : LANGS[lang].engine.startCompiler(); }

// ---------- SQL ----------
// SQLite 3 in a worker (/runtime/sql-worker.js). Not in LANGS: SQL is not compiled, and its project
// holds .sql files and, when the reader keeps one, a .db file.
//   runSql({ setup: [{path, text}], files: [{path, text}], db: Uint8Array|null, keep, timeoutMs, maxRows, signal })
//   -> { results: [{ path, line, sql, columns, rows, truncated, changes, ms }],
//        error: null | { path, line, col, message }, db: Uint8Array|null (when keep), stopped? }
// With no db, a fresh in-memory database runs the setup files first (schema, data); with a db, that
// database is opened and the setup files are skipped. The files' statements run in order, one result
// each; an error stops the run there (the results before it stay). Values: numbers, text, null; a
// BLOB as {blob: hex of its first 64 bytes, size}; an integer past 2^53 as text. rows stop at maxRows
// (truncated: true). signal (an AbortSignal) and timeoutMs end the worker; the next run starts a new one.
export const runSql = (opts) => S.run(opts);
// opts: {release} for Java (one of JAVA_RELEASES; none is the latest)
export function mains(lang, files, opts) { return lang === "c" ? cMains(files) : lang === "py" ? pyMains(files) : javaMains(files, releaseOf(opts)); }
// the main to run: the open file's, else the first (by path)
export function pickMain(lang, files, openPath, opts) {
  if (lang === "py") return pickPyMain(files, openPath);
  const all = mains(lang, files, opts).sort((a, b) => a.path.localeCompare(b.path));
  return all.find(m => m.path === openPath) || all[0] || null;
}
export function build(lang, files, main, t, opts) { return lang === "c" ? buildC(files, t) : lang === "py" ? buildPy(files, main) : buildJava(files, main, releaseOf(opts)); }
// Real console input needs a SharedArrayBuffer, which the browser gives only to a cross-origin
// isolated page (COOP + COEP headers, see public/_headers).
export const interactive = () => typeof SharedArrayBuffer === "function" && self.crossOriginIsolated === true;

// The locale a JVM on this computer would start with: the browser's language, with its likely
// region where it gives none ("tr" -> "tr-TR"), as a BCP 47 tag.
export function browserLocale() {
  const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en-US"]);
  const withRegion = langs.find(l => /-[A-Za-z]{2}$|-\d{3}$/.test(l));
  let tag = withRegion || langs[0];
  try {
    const l = new Intl.Locale(tag).maximize();
    tag = l.region ? `${l.language}-${l.region}` : l.language;
  } catch { /* keep it */ }
  return tag;
}

// Runs a program. onText(text, "out" | "err") gets its output as it is printed; onWaiting(bool)
// says whether it is waiting for input. Returns {promise, stop(), input(text), end()}: input()
// sends typed text (queued if the program is not reading yet), end() is end of input (Ctrl+D).
// locale: the program's default locale (a tag such as "tr-TR"; see browserLocale()); none keeps
// en-GB.
// The time limit counts only the time the program runs, not the time it waits for input.
// Where there is no console channel (a page that is not cross-origin isolated), stdin is the input
// given; with replay, a program that wants more ends with {status: "need-input"}, and the page runs
// it again with the longer input (seed and clockBase keep Math.random and the clock the same).
// args: the program's command-line arguments (String[] args, argv after the program's name).
// ai: false where the page has computrai off (an embed without data-ai): HttpClient finds nothing at
// compu.tr AI's address either (app/ai/http.js), so an exercise stays no answer machine.
// Python (lang "py"): wasm is what to run ({mode, target, text}, see py-worker.js); maxChars: how much
// it may print; onPackages(names): libraries loading before it starts; onImage(png, ratio): a figure
// plt.show() showed, a PNG drawn at ratio times the size it is shown at; onPackagesFailed({names,
// offline, message}): they could not load (offline: no connection, and not kept from an earlier use). A result's missing names a library the program imports and this Python does not have.
// files (Java, Python): {cwd: "/okul", entries: [[absPath, Uint8Array]], dirs: [absPath]}: the program's file
// system (java.io.File, FileReader, java.nio.file.Files; the fs-files classlib module), a copy the
// program reads and writes while it runs. What it changes comes to onFiles(changed) as it closes or
// flushes a stream and when it ends: changed is [[absPath, Uint8Array | null | "dir"]] (null: removed,
// "dir": a folder made). The result also has changed: all of them, the last state of each path (a
// stopped or timed-out program: what it had closed or flushed). Without files the program has an
// empty in-memory file system.
export function run(lang, wasm, { onText, onWaiting, limitSec = 30, locale, stdin, replay = false, seed, clockBase, args = [], ai = true, files = null, onFiles, maxChars, onPackages, onPackagesFailed, onImage } = {}) {
  const w = lang === "py" ? Py.take() : new Worker(lang === "c" ? "/runtime/c-run-worker.js" : "/runtime/run-worker.js", { type: "module" });
  const buffer = interactive() && !replay ? new SharedArrayBuffer(SIZE) : null;
  const writer = buffer ? stdinWriter(buffer) : null;
  let finish, timer, waiting = false, ended = false, exc = null, queued = [];
  let left = limitSec * 1000, since = 0;
  const arm = () => { since = performance.now(); timer = setTimeout(() => finish({ status: "timeout" }), Math.max(0, left)); };
  const pause = () => { clearTimeout(timer); left -= performance.now() - since; };
  const deliver = () => {
    if (!waiting) return;
    if (queued.length) {
      const text = queued.join(""); queued = [];
      waiting = false; onWaiting?.(false); arm();
      writer.send(new TextEncoder().encode(text));
    } else if (ended) {
      waiting = false; onWaiting?.(false); arm();
      writer.end();
    }
  };
  // HttpClient.send (java.net.http, runtime/run-worker.js): the page answers (app/ai/http.js); the
  // time limit does not count the wait, as for input
  const httpStop = new AbortController();
  const fsChanged = new Map();   // files: what the program changed, the last state of each path
  const http = async (req, buffer) => {
    pause();
    let r;
    try { r = await (await import("/app/ai/http.js")).handle(req, httpStop.signal, { ai }); }
    catch (e) { r = { status: -3, text: "compu.tr: " + (e?.message || e) }; }
    if (httpStop.signal.aborted) return;
    const ctrl = new Int32Array(buffer, 0, 3), bytes = new Uint8Array(buffer, 12);
    let data = new TextEncoder().encode(r.text || "");
    if (data.length > bytes.length) { r = { status: -3 }; data = new TextEncoder().encode("compu.tr: the response is too large (more than 4 MB)"); }
    bytes.set(data); ctrl[1] = data.length; ctrl[2] = r.status;
    Atomics.store(ctrl, 0, 1); Atomics.notify(ctrl, 0);
    arm();
  };
  const promise = new Promise((resolve) => {
    let done = false;
    finish = (r) => { if (done) return; done = true; clearTimeout(timer); waiting = false; httpStop.abort(); w.terminate(); if (files) r.changed = [...fsChanged]; resolve(r); };
    w.onmessage = (ev) => {
      const { t, line, partial } = ev.data;
      if (t.startsWith("py-")) return;                 // py-engine.js's
      // Python: libraries loading (their time is not the program's), a figure from plt.show()
      if (t === "pkg") { pause(); onPackages?.(ev.data.names); return; }
      if (t === "pkg-done") { arm(); return; }
      if (t === "pkg-failed") { onPackagesFailed?.(ev.data); return; }
      if (t === "image") { onImage?.(ev.data.png, ev.data.ratio || 1); return; }
      if (t === "stdin") { pause(); waiting = true; onWaiting?.(true); deliver(); return; }
      if (t === "http") { http(ev.data.req, ev.data.buffer); return; }
      if (t === "files") { for (const [p, d] of ev.data.changed) fsChanged.set(p, d); onFiles?.(ev.data.changed); return; }
      if (t === "need-input") { finish({ status: "need-input" }); return; }
      if (t === "done") { finish(exc ? { status: "crash", error: exc } : { status: "done" }); return; }
      if (t === "exit") { finish(exc ? { status: "crash", error: exc, exitCode: +line } : { status: "done", exitCode: +line, ...(ev.data.missing ? { missing: ev.data.missing } : {}) }); return; }
      if (t === "exc") { finish({ status: "crash", error: exc || line, trap: ev.data.kind }); return; }
      if (t === "err" && line.startsWith("##RUN-EXC## ")) { exc = line.slice(12); return; }
      onText?.(partial ? line : line + "\n", t === "err" ? "err" : "out");
    };
    w.onerror = (e) => finish({ status: "crash", error: e.message });
  });
  arm();
  const given = buffer ? {} : { replay, seed, clockBase };
  if (lang === "py") w.postMessage({ t: "run", prog: wasm, args, files, maxChars, stdinBuffer: buffer, stdin: stdin || "", ...given });
  else w.postMessage(lang === "c" ? { wasm, args, stdin: buffer ? "" : stdin || "", stdinBuffer: buffer, ...given }
    : { wasm, args, stdinBuffer: buffer, locale: locale || "", ...(buffer ? {} : { stdinText: stdin ?? null }), ...given, files: lang === "c" ? null : files });
  return {
    promise,
    stop: () => finish({ status: "stopped" }),
    input: (text) => { queued.push(text); deliver(); },
    end: () => { ended = true; deliver(); },
  };
}
export async function check(lang, files, path, t, opts) {
  if (lang === "c") { await C.startCompiler(); return C.diagnose(files, path, t); }
  if (lang === "py") return Py.check(files[path] || "", path, { files });
  return checkJava(files, path, releaseOf(opts));
}
