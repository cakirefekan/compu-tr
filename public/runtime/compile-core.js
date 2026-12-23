// Compiles Java sources to a WebAssembly module with TeaVM's in-browser javac: the compiler as a
// service, createService(emit) -> {handle(message)}, run in compile-worker.js, or on a page's main
// thread when a worker's stack is too small for it (engine.js: Safari gives workers less stack than
// TeaVM needs for some programs, and fails with "Maximum call stack size exceeded").
// Messages in:  {type:"init", warmUp?} | {type:"compile", id, sources:{path:text}, mainClass, checkOnly?, release?,
//   wantClasses?, classes?}
//   wantClasses: the result also carries the class files javac wrote ({"pkg/Name.class": bytes});
//   classes: class files given as input ({"pkg/Name.class": bytes}): javac compiles the sources
//   against them, and TeaVM takes them with the sources' classes (the terminal's java: a program
//   from the class files its javac wrote).
//   release: the Java version to compile for (8, 11, 17, 21, 25): javac compiles at that language
//   level (-source) and sees the JDK API of that version that the library has
//   (vendor/teavm/compile-classlib-teavm-<release>.bin, made by classlib/tools/ReleaseApi.java:
//   no TeaVM-only classes or members); none is the whole library and the latest language.
// Messages out: {type:"ready", initMs} | {type:"result", id, ok, diagnostics, wasm, classes?, timing}
import { load } from "./vendor/teavm/compiler.wasm-runtime.js";

// file addresses next to this module, the same from a worker or from a page
const here = (path) => new URL(path, import.meta.url).href;

export function createService(emit) {

let compiler = null;
let libraries = null;   // the class library archives, fetched once
let initMs = 0;
let ready = null;
let warmedUp = false;

async function init() {
  const ti = performance.now();
  const teavm = await load(here("vendor/teavm/compiler.wasm"));
  wasmExports = teavm.instance.exports;
  const c = teavm.exports.createCompiler();
  libraries = libraries || Promise.all([
    fetch(here("vendor/teavm/compile-classlib-teavm.bin")).then(r => r.arrayBuffer()),
    fetch(here("vendor/teavm/runtime-classlib-teavm.bin")).then(r => r.arrayBuffer()),
  ]);
  const [sdk, rt] = await libraries;
  c.setSdk(new Int8Array(sdk));
  c.setTeaVMClasslib(new Int8Array(rt));
  compiler = c;
  sdkRelease = null;
  initMs = Math.round(performance.now() - ti);
  emit({ type: "ready", initMs });
}

// A first compilation is about twice as slow as the next ones (TeaVM reads and analyses the class
// library classes a program reaches, and keeps them). So once the compiler is ready, a typical
// program is compiled in the background: console input, collections, streams, formatting, threads
// and the launcher's code. A request that comes before the warm-up has started goes first (the
// page asks for its own program as soon as the compiler is ready), and the warm-up runs after it;
// one that comes during the warm-up waits for it, then runs warm.
const WARM_UP = {
  "Main.java": `import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        List<String> words = new ArrayList<>();
        Map<String, Integer> counts = new HashMap<>();
        while (sc.hasNext()) {
            String w = sc.next().toLowerCase();
            words.add(w);
            counts.merge(w, 1, Integer::sum);
        }
        int n = sc.hasNextInt() ? sc.nextInt() : 0;
        Collections.sort(words);
        System.out.println(String.format("%d words, %.2f", words.size(), 12.5) + Math.max(n, 2));
        System.out.println(words.stream().filter(w -> w.length() > 2).map(String::toUpperCase).collect(Collectors.joining(",")));
        System.out.println(Arrays.toString("a,b".split(",")) + new StringBuilder("x").reverse() + Integer.parseInt("7") + Double.parseDouble("1.5"));
        Thread t = new Thread(() -> System.out.println("thread"));
        t.start();
        t.join();
        for (Thread x : Thread.getAllStackTraces().keySet()) {
            if (x != Thread.currentThread() && !x.isDaemon() && x.isAlive()) x.join();
        }
        System.exit(0);
    }
}
`,
};

const WARM_UP_DELAY = 50;   // ms

async function warmUp() {
  if (warmedUp) return;
  warmedUp = true;
  try {
    await doCompile({ type: "compile", id: 0, sources: WARM_UP, mainClass: "Main", warmUp: true });
  } catch {
    // a failed warm-up only means the first real compilation is cold
  }
}

async function handle(m) {
  if (m.type === "init") {
    ready = ready || init().catch(e => emit({ type: "fatal", message: String(e) }));
    // the warm-up joins the queue a moment after the compiler is ready, behind any request
    // that came by then
    if (m.warmUp !== false) ready.then(() => setTimeout(() => { queue = queue.then(warmUp); }, WARM_UP_DELAY));
    return;
  }
  if (m.type === "compile") {
    // one compilation at a time: generateWebAssembly is async, so queue the requests
    queue = queue.then(() => doCompile(m)).catch((e) => {
      emit({ type: "result", id: m.id, ok: false, wasm: null,
        diagnostics: [{ type: "internal", severity: "error", file: null, line: -1, message: "The compiler failed: " + String(e) }] });
    });
  }
}

let queue = Promise.resolve();

// the compile class library javac sees: the whole one, or the API of one Java version
let sdkRelease = null;            // null: the whole library (what init() set)
const releaseSdks = new Map();    // release -> Promise<ArrayBuffer>
async function useRelease(release) {
  const want = Number.isInteger(release) && release >= 8 ? release : null;
  if (want === sdkRelease) return;
  let bytes;
  if (want === null) bytes = (await libraries)[0];
  else {
    if (!releaseSdks.has(want)) {
      releaseSdks.set(want, fetch(here(`vendor/teavm/compile-classlib-teavm-${want}.bin`)).then(r => {
        if (!r.ok) throw new Error(`no class library for Java ${want} (HTTP ${r.status})`);
        return r.arrayBuffer();
      }));
    }
    try { bytes = await releaseSdks.get(want); } catch (e) { releaseSdks.delete(want); throw e; }
  }
  compiler.setSdk(new Int8Array(bytes));
  // the language level too (javac -source): var, records, switch expressions... of that version
  // (compiler.wasm built with setSourceVersion, see vendor/teavm/NOTICE.txt)
  // Java 8 compiles at level 9: javac's -source 8 has no module system, which this compiler is
  // set up for (it fails inside javac). 8 and 9 differ only in small corners (private interface
  // methods, <> with anonymous classes); project.js says "8" in the messages.
  if (typeof compiler.setSourceVersion === "function") compiler.setSourceVersion(want === null || want >= 25 ? "" : String(Math.max(want, 9)));
  sdkRelease = want;
}
// A compiler failure as text. TeaVM's compiler throws Java exceptions as opaque wrappers: their
// message is read through TeaVM's own exports.
let wasmExports = null;
function describe(e) {
  if (typeof e === "string") return e;
  if (e instanceof Error) {
    let msg = "";
    try { msg = e.message; } catch { /* no message */ }
    return (msg ? msg + "\n" : "") + (e.stack || "");
  }
  const raw = e && typeof e === "object" ? Object.getOwnPropertySymbols(e).find(s => s.description === "javaObject") : null;
  if (raw) {
    let msg = null;
    try {
      const m = wasmExports["teavm.exceptionMessage"](e[raw]);
      if (m != null) msg = wasmExports["teavm.stringToJs"](m);
    } catch { /* no message */ }
    return "Java exception in the compiler" + (msg ? ": " + msg : " (no message)");
  }
  return String(e);
}
// bytes as the compiler takes them (a copy: the caller's buffer may be moved or reused)
const toInt8 = (b) => new Int8Array(b instanceof ArrayBuffer ? b.slice(0) : b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
async function doCompile(m) {
  {
    await (ready = ready || init());
    const diagnostics = [];
    const reg = compiler.onDiagnostic(d => {
      diagnostics.push({ type: d.type, severity: d.severity, file: d.fileName, line: d.lineNumber, message: typeof d.message === "string" ? d.message : describe(d.message) + (d.type ? " (" + d.type + ")" : "") });
    });
    let ok = false, wasm = null, classes = null, step = "";
    const timing = {};
    try {
      step = "library";
      await useRelease(m.release);
      compiler.clearSourceFiles();
      compiler.clearInputClassFiles();
      compiler.clearOutputFiles();
      for (const [name, bytes] of Object.entries(m.classes || {})) compiler.addClassFile(name, toInt8(bytes));
      for (const [path, text] of Object.entries(m.sources)) compiler.addSourceFile(path, text);
      step = "javac";
      const t0 = performance.now();
      ok = compiler.compile();
      timing.javac = Math.round(performance.now() - t0);
      if (ok && m.wantClasses) {
        classes = {};
        for (const name of compiler.listOutputFiles()) {
          const b = compiler.getOutputFile(name);
          classes[String(name).replace(/^\/+/, "")] = new Uint8Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
        }
      }
      if (ok && !m.checkOnly) {
        step = "TeaVM";
        const t1 = performance.now();
        ok = await compiler.generateWebAssembly({ outputName: "app", mainClass: m.mainClass,
          // strict mode: a null dereference is a NullPointerException (and an index out of range
          // an ArrayIndexOutOfBoundsException) as in Java, not a WebAssembly trap
          strictMode: true,
          // no names section: smaller output (40 %); stack traces do not use it
          obfuscated: true, ...(m.options || {}) });
        timing.teavm = Math.round(performance.now() - t1);
        if (ok) wasm = compiler.getWebAssemblyOutputFile("app.wasm");
      }
    } catch (e) {
      diagnostics.push({ type: "internal", severity: "error", file: null, line: -1, message: step + ": " + describe(e) });
      ok = false;
      // after a failure inside it, TeaVM's compiler is left mid-generation: the next compilation
      // starts from a new one
      compiler = null;
      ready = null;
    } finally {
      reg.destroy();
    }
    if (!m.warmUp) emit({ type: "result", id: m.id, ok, diagnostics, wasm, ...(classes ? { classes } : {}), timing });
  }
}

return { handle };
}
