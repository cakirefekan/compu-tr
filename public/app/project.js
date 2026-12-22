// Building and running a whole project in the browser.
//  Java: every .java file (folders = packages, `package` lines kept) is compiled by javac 25 and
//        TeaVM to WebAssembly; a small launcher in the main class's package starts main with the
//        console input. Java 25 compact source files (`void main() { ... }` with no class) work.
//        module-info.java is shown but not compiled (the in-browser compiler has no module system).
//  C:    every .c file is compiled and linked by xcc (wasm); .h files are there for #include.
import * as J from "/runtime/engine.js";
import * as C from "/runtime/c-engine.js";
import { SIZE, stdinWriter } from "/runtime/stdin-channel.js";

export const LANGS = {
  java: { name: "Java", ext: [".java"], engine: J },
  c: { name: "C", ext: [".c", ".h"], engine: C },
};
// The Java versions a project can be compiled for: javac compiles at that language level and sees
// the library API of that version (compile-worker.js, classlib/tools/ReleaseApi.java). Before 25
// there are no compact source files and main must be public static void main(String[] args).
export const JAVA_RELEASES = [8, 11, 17, 21, 25];
const LATEST = 25;
const releaseOf = (opts) => (JAVA_RELEASES.includes(opts?.release) ? opts.release : LATEST);
// Java 8 is compiled at language level 9 (compile-worker.js): its messages say 8
const releaseText = (message, release) => (release === 8 ? String(message).replace(/-source 9\b/g, "-source 8") : message);
export const langOfPath = (p) => (/\.java$/i.test(p) ? "java" : /\.[ch]$/i.test(p) ? "c" : null);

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
  const diagnostics = C.parseDiagnostics(res.stderr || "", t).filter(d => d.severity === "error")
    .map(d => ({ file: d.file, line: d.line, message: [d.message, ...(d.context || [])].join("\n") }));
  const out = { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics, notes: [] };
  if (out.ok) cCache = { key, res: out };
  return out;
}

// ---------- shared ----------

export function startCompiler(lang) { return LANGS[lang].engine.startCompiler(); }
// opts: {release} for Java (one of JAVA_RELEASES; none is the latest)
export function mains(lang, files, opts) { return lang === "c" ? cMains(files) : javaMains(files, releaseOf(opts)); }
// the main to run: the open file's, else the first (by path)
export function pickMain(lang, files, openPath, opts) {
  const all = mains(lang, files, opts).sort((a, b) => a.path.localeCompare(b.path));
  return all.find(m => m.path === openPath) || all[0] || null;
}
export function build(lang, files, main, t, opts) { return lang === "c" ? buildC(files, t) : buildJava(files, main, releaseOf(opts)); }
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
export function run(lang, wasm, { onText, onWaiting, limitSec = 30, locale, stdin, replay = false, seed, clockBase, args = [] } = {}) {
  const w = new Worker(lang === "c" ? "/runtime/c-run-worker.js" : "/runtime/run-worker.js", { type: "module" });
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
  const promise = new Promise((resolve) => {
    let done = false;
    finish = (r) => { if (done) return; done = true; clearTimeout(timer); waiting = false; w.terminate(); resolve(r); };
    w.onmessage = (ev) => {
      const { t, line, partial } = ev.data;
      if (t === "stdin") { pause(); waiting = true; onWaiting?.(true); deliver(); return; }
      if (t === "need-input") { finish({ status: "need-input" }); return; }
      if (t === "done") { finish(exc ? { status: "crash", error: exc } : { status: "done" }); return; }
      if (t === "exit") { finish(exc ? { status: "crash", error: exc, exitCode: +line } : { status: "done", exitCode: +line }); return; }
      if (t === "exc") { finish({ status: "crash", error: exc || line, trap: ev.data.kind }); return; }
      if (t === "err" && line.startsWith("##RUN-EXC## ")) { exc = line.slice(12); return; }
      onText?.(partial ? line : line + "\n", t === "err" ? "err" : "out");
    };
    w.onerror = (e) => finish({ status: "crash", error: e.message });
  });
  arm();
  const given = buffer ? {} : { replay, seed, clockBase };
  w.postMessage(lang === "c" ? { wasm, args, stdin: buffer ? "" : stdin || "", stdinBuffer: buffer, ...given }
    : { wasm, args, stdinBuffer: buffer, locale: locale || "", ...(buffer ? {} : { stdinText: stdin ?? null }), ...given });
  return {
    promise,
    stop: () => finish({ status: "stopped" }),
    input: (text) => { queued.push(text); deliver(); },
    end: () => { ended = true; deliver(); },
  };
}
export async function check(lang, files, path, t, opts) {
  if (lang === "c") { await C.startCompiler(); return C.diagnose(files, path, t); }
  return checkJava(files, path, releaseOf(opts));
}
