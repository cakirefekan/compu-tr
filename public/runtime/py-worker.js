// Python in the browser: CPython 3.14 (Pyodide, vendor/pyodide/) in a module worker.
// A worker loads the interpreter, answers syntax checks, and runs one program at most: the page
// (py-engine.js) ends it afterwards, so every program starts in a fresh interpreter.
//   in:  {t: "check", id, path, text}
//        {t: "run", prog, args, files, stdin, stdinBuffer, replay, seed, clockBase, maxChars}   (project.js run)
//          prog:  {mode: "file" | "code" | "module" | "repl", target, text?}
//                 file: a path (from the working folder, or absolute); code: python -c; module: python -m;
//                 repl: the interactive interpreter; text: the program itself (python3 < x.py)
//          files: {cwd, entries: [[absPath, Uint8Array]], dirs: [absPath]}: the program's folder tree
//   out: {t: "py-ready", version} | {t: "py-failed", message} | {t: "py-checked", id, list}
//        {t: "out" | "err", line, partial: true}, {t: "stdin"}, {t: "need-input"},
//        {t: "files", changed: [[absPath, Uint8Array | null | "dir"]]},
//        {t: "exit", line: status, missing?}   (missing: a library this Python does not have)
//        {t: "pkg", names} ... {t: "pkg-done"}: libraries loading before the program starts (numpy, ...)
//        {t: "pkg-failed", names, offline, message}: they could not load (offline: the browser has no
//          connection, and has not kept them from an earlier use); the program runs, and its import fails
//        {t: "image", png, ratio}: a figure plt.show() showed (PNG, drawn at ratio times its size)
// Libraries: Pyodide's packages (about 290: numpy, pandas, scipy, matplotlib, scikit-learn...; its
// pyodide-lock.json lists them; vendor/pyodide/packages/, which scripts/fetch-pyodide.py fills at deploy)
// load when the program, or a module of the project it imports, imports them; each is checked against
// the SHA-256 in the lock file. A file being checked loads its libraries ahead, so
// the next run finds them ready.
import { loadPyodide } from "./vendor/pyodide/pyodide.mjs";
import { stdinReader } from "./stdin-channel.js";

// What runs around the reader's program. Its frames ("<computr>") are left out of tracebacks.
const RUNNER = String.raw`
import sys, os, time, types, builtins, traceback, warnings, asyncio, js

sys.dont_write_bytecode = True
# compu.tr's own files (/.computr: never one of the program's): matplotlib's settings and our backend
os.environ["MPLCONFIGDIR"] = "/.computr/mpl"
os.environ["MPLBACKEND"] = "module://computr_mpl"
sys.path.append("/.computr/py")

# The libraries a program needs: what it imports, and what the project's modules it imports import
# (from the folder of the file and the working folder), as top-level names
def wanted(source, dirs):
    from pyodide.code import find_imports
    names, seen, todo = set(), set(), [source]
    while todo:
        try:
            found = find_imports(todo.pop())
        except Exception:
            continue
        for full in found:
            top = full.partition(".")[0]
            local = next((p for d in dirs for p in (os.path.join(d, top + ".py"), os.path.join(d, top, "__init__.py")) if os.path.isfile(p)), None)
            if local is None:
                names.add(top)
            elif local not in seen:
                seen.add(local)
                try:
                    with open(local, encoding="utf-8", errors="replace") as f:
                        todo.append(f.read())
                except OSError:
                    pass
    return sorted(names)

def check(source, path):
    found = []
    with warnings.catch_warnings(record=True) as seen:
        warnings.simplefilter("always")
        try:
            compile(source, path, "exec", dont_inherit=True)
        except SyntaxError as e:
            found.append([e.lineno or 1, f"{type(e).__name__}: {e.msg}", "error"])
        except (ValueError, RecursionError, MemoryError) as e:
            found.append([1, f"{type(e).__name__}: {e}", "error"])
    for w in seen:
        found.append([w.lineno or 1, f"{w.category.__name__}: {w.message}", "warning"])
    return found

def sleep(seconds, /):
    if hasattr(seconds, "__index__"):
        seconds = seconds.__index__()
    elif not isinstance(seconds, float):
        raise TypeError(f"'{type(seconds).__name__}' object cannot be interpreted as an integer or float")
    if seconds != seconds:
        raise ValueError("Invalid value NaN (not a number)")
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    js.computrSleep(seconds * 1000)

# asyncio on this thread: nothing but timers and callbacks to wait for
class Selector:
    def select(self, timeout=None):
        if timeout is None:
            raise RuntimeError("asyncio: every task is waiting and nothing can wake them")
        if timeout > 0:
            sleep(float(timeout))
        return []
    def close(self):
        pass

class Loop(asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = Selector()
    def _process_events(self, events):
        pass
    def _write_to_self(self):
        pass

def set_up():
    from pyodide import webloop
    time.sleep = sleep
    asyncio.run = webloop._orig_run
    asyncio._set_running_loop(None)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        class Policy(asyncio.DefaultEventLoopPolicy):
            _loop_factory = Loop
            def new_event_loop(self):
                return Loop()
        asyncio.set_event_loop_policy(Policy())
    # a prompt or a line shows as soon as it is printed, as in a console
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    sys.stderr.reconfigure(encoding="utf-8", line_buffering=True)
    sys.stdin.reconfigure(encoding="utf-8")

def own_frames(tb):
    while tb is not None and tb.tb_frame.f_code.co_filename == "<computr>":
        tb = tb.tb_next
    return tb

missing = ""

def report(e):
    global missing
    if isinstance(e, ModuleNotFoundError) and e.name:
        top = e.name.partition(".")[0]
        if top not in sys.modules:
            missing = top
        # Pyodide's own advice (micropip, loadPackage) does not apply here
        if hasattr(e, "_PYODIDE_ADDED_NOTE"):
            e.__notes__ = []
    tb = own_frames(e.__traceback__)
    if sys.excepthook is not sys.__excepthook__:
        sys.excepthook(type(e), e, tb)
        return
    sys.stderr.write("".join(traceback.format_exception(type(e), e, tb)))

def status_of(e):
    if e.code is None:
        return 0
    if isinstance(e.code, int):
        return e.code & 0xFF
    print(e.code, file=sys.stderr)
    return 1

def guarded(action):
    try:
        action()
        return 0
    except SystemExit as e:
        return status_of(e)
    except BaseException as e:
        report(e)
        return 1

def start(mode, target, text, args, cwd, seed):
    set_up()
    os.makedirs(cwd, exist_ok=True)
    os.chdir(cwd)
    main = types.ModuleType("__main__")
    main.__dict__["__builtins__"] = builtins
    sys.modules["__main__"] = main
    if seed is not None:
        import random
        random.seed(seed)

    def file():
        if text is None:
            path = os.path.join(cwd, target)
            try:
                with open(path, "rb") as f:
                    source = f.read()
            except OSError as e:
                print(f"python3: can't open file '{path}': [Errno {e.errno}] {e.strerror}", file=sys.stderr)
                raise SystemExit(2)
            sys.argv = [target, *args]
            sys.path.insert(0, os.path.dirname(path))
            main.__file__ = path
        else:
            path, source = "<stdin>", text
            sys.argv = [target, *args]
            sys.path.insert(0, "")
        exec(compile(source, path, "exec", dont_inherit=True), main.__dict__)

    def code():
        sys.argv = ["-c", *args]
        sys.path.insert(0, "")
        exec(compile(text, "<string>", "exec", dont_inherit=True), main.__dict__)

    def module():
        import runpy
        sys.argv = [target, *args]
        sys.path.insert(0, cwd)
        runpy.run_module(target, run_name="__main__", alter_sys=True)

    def repl():
        import code as c
        sys.argv = [""]
        sys.path.insert(0, "")
        c.interact(f"Python {sys.version.split()[0]} (compu.tr)", local=main.__dict__, exitmsg="")

    status = guarded({"file": file, "code": code, "module": module, "repl": repl}[mode])
    import atexit
    ended = guarded(atexit._run_exitfuncs)
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.flush()
        except Exception:
            pass
    return [status or ended, missing]
`;

// matplotlib's backend: plt.show() draws each open figure and shows it in the console
const BACKEND = String.raw`
"""compu.tr: plt.show() shows each open figure in the console as a picture."""
import io
import js
from pyodide.ffi import to_js
from matplotlib._pylab_helpers import Gcf
from matplotlib.backends.backend_agg import FigureCanvasAgg as FigureCanvas

RATIO = 1.5   # drawn larger, shown at the figure's size: sharp on high-density screens

def show(*args, block=None, **kwargs):
    for manager in Gcf.get_all_fig_managers():
        figure = manager.canvas.figure
        buffer = io.BytesIO()
        figure.savefig(buffer, format="png", dpi=figure.dpi * RATIO)
        js.computrImage(to_js(buffer.getvalue()), RATIO)
    Gcf.destroy_all()
`;

let py = null, api = null, sys0 = null;

// ---------- output ----------
// Each write is shown at once; a program that prints without pause is sent on in larger pieces, and
// past maxChars its output is cut (an endless loop must not fill the page).
const QUIET_WRITES = 2000, EVERY_MS = 50;
const decoders = { out: new TextDecoder(), err: new TextDecoder() };
let pend = [], pendLen = 0, writes = 0, lastPost = 0, chars = 0, maxChars = 200000, cut = false;
function flush() {
  for (const [t, line] of pend) postMessage({ t, line, partial: true });
  pend = []; pendLen = 0; lastPost = performance.now();
}
function emit(t, text) {
  if (!text || cut) return;
  chars += text.length;
  if (chars > maxChars) { cut = true; flush(); postMessage({ t: "out", line: "\n[output truncated]\n", partial: true }); return; }
  const last = pend[pend.length - 1];
  if (last && last[0] === t) last[1] += text; else pend.push([t, text]);
  pendLen += text.length;
  if (++writes <= QUIET_WRITES || pendLen > 1 << 18 || performance.now() - lastPost > EVERY_MS) flush();
}
const writer = (t) => ({ write(bytes) { emit(t, decoders[t].decode(bytes, { stream: true })); return bytes.length; }, isatty: false });

const pauseCell = typeof SharedArrayBuffer === "function" ? new Int32Array(new SharedArrayBuffer(4)) : null;
self.computrImage = (png, ratio) => {
  flush();
  const copy = png.slice();
  postMessage({ t: "image", png: copy, ratio }, [copy.buffer]);
};
self.computrSleep = (ms) => {
  flush();
  if (pauseCell) { Atomics.wait(pauseCell, 0, 0, ms); return; }
  for (const end = performance.now() + ms; performance.now() < end;);
};

// ---------- files ----------
let before = new Map(), beforeDirs = new Set(), tops = new Set();
const join = (dir, name) => (dir === "/" ? "/" + name : dir + "/" + name);
const topOf = (p) => p.split("/")[1] || "";
// every path under dir: visit(path, isDir)
function walk(dir, visit) {
  let names;
  try { names = py.FS.readdir(dir); } catch { return; }
  for (const name of names) {
    if (name === "." || name === "..") continue;
    const p = join(dir, name);
    let mode;
    try { mode = py.FS.lstat(p).mode; } catch { continue; }
    if (py.FS.isDir(mode)) { visit(p, true); walk(p, visit); }
    else if (py.FS.isFile(mode)) visit(p, false);
  }
}
function putFiles(files) {
  for (const d of [files.cwd, ...(files.dirs || [])]) if (d && d !== "/") { py.FS.mkdirTree(d); beforeDirs.add(d); tops.add(topOf(d)); }
  for (const [p, data] of files.entries || []) {
    py.FS.mkdirTree(p.slice(0, p.lastIndexOf("/")) || "/");
    py.FS.writeFile(p, data);
    before.set(p, data); tops.add(topOf(p));
  }
}
const same = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
// what the program changed since the last time: sent when it waits for input and when it ends
function sendFiles() {
  const changed = [], seen = new Set();
  let names = [];
  try { names = py.FS.readdir("/").filter(n => n !== "." && n !== ".."); } catch { }
  const visit = (p, dir) => {
    if (sys0.has(p) || /\/__pycache__(\/|$)/.test(p)) return;
    seen.add(p);
    if (dir) { if (!beforeDirs.has(p)) { beforeDirs.add(p); changed.push([p, "dir"]); } return; }
    let data;
    try { data = py.FS.readFile(p); } catch { return; }
    const old = before.get(p);
    if (old && same(old, data)) return;
    before.set(p, data); changed.push([p, data]);
  };
  for (const n of names) {
    const p = "/" + n;
    if (sys0.has(p) && !tops.has(n)) continue;          // Python's own folders (/lib, /dev, /tmp, ...)
    let mode;
    try { mode = py.FS.lstat(p).mode; } catch { continue; }
    if (py.FS.isDir(mode)) { visit(p, true); walk(p, visit); } else if (py.FS.isFile(mode)) visit(p, false);
  }
  for (const p of [...before.keys()]) if (!seen.has(p)) { before.delete(p); changed.push([p, null]); }
  for (const p of [...beforeDirs].sort().reverse()) if (!seen.has(p) && !sys0.has(p)) { beforeDirs.delete(p); changed.push([p, null]); }
  if (changed.length) postMessage({ t: "files", changed });
}

// ---------- input ----------
function inputFrom({ stdin, stdinBuffer, replay }) {
  let chunk = stdinBuffer ? new Uint8Array(0) : new TextEncoder().encode(stdin || ""), eof = false;
  const reader = stdinBuffer ? stdinReader(stdinBuffer, () => { flush(); sendFiles(); }) : null;
  return {
    read(buffer) {
      if (!chunk.length && !eof) {
        if (reader) chunk = reader.readChunk() || new Uint8Array(0);
        else if (replay) { flush(); postMessage({ t: "need-input" }); }
        if (!chunk.length) eof = true;
      }
      const n = Math.min(buffer.length, chunk.length);
      buffer.set(chunk.subarray(0, n));
      chunk = chunk.subarray(n);
      // end of input holds for this read only: a console can go on after Ctrl+D
      if (!n && reader) eof = false;
      return n;
    },
    isatty: false,
  };
}

// ---------- the interpreter ----------
const ready = (async () => {
  py = await loadPyodide({ indexURL: new URL("./vendor/pyodide/", import.meta.url).href, packageBaseUrl: new URL("./vendor/pyodide/packages/", import.meta.url).href });
  py.FS.mkdirTree("/.computr/py"); py.FS.mkdirTree("/.computr/mpl");
  py.FS.writeFile("/.computr/py/computr_mpl.py", BACKEND);
  api = py.globals.get("dict")();
  py.runPython(RUNNER, { globals: api, filename: "<computr>" });
  sys0 = new Set();
  for (const n of py.FS.readdir("/")) if (n !== "." && n !== "..") sys0.add("/" + n);
  for (const d of ["/lib", "/home", "/tmp"]) walk(d, (p) => sys0.add(p));
  postMessage({ t: "py-ready", version: py.runPython("import sys; sys.version.split()[0]") });
})();
ready.catch((e) => postMessage({ t: "py-failed", message: String(e?.message || e) }));

function check({ id, path, text }) {
  const r = api.get("check")(text, path);
  const list = r.toJs(); r.destroy();
  postMessage({ t: "py-checked", id, list: list.map(([line, message, severity]) => ({ line, message, severity })) });
  // its libraries, ahead of a run (quietly: a failure shows when the program runs)
  load(namesIn(text, []), false).catch(() => { });
}

// ---------- libraries ----------
// import name -> package (the lock file's), and the packages a name needs that are not loaded yet
let byImport = null;
const lock = () => (byImport ??= fetch(new URL("./vendor/pyodide/pyodide-lock.json", import.meta.url)).then(r => r.json()).then((l) => {
  const m = new Map();
  for (const [name, p] of Object.entries(l.packages)) for (const i of p.imports || []) if (!m.has(i)) m.set(i, name);
  return m;
}));
function namesIn(text, dirs) {
  const r = api.get("wanted")(text, py.toPy(dirs));
  const names = r.toJs(); r.destroy();
  return names;
}
let loading = Promise.resolve();
async function load(names, tell) {
  const map = await lock();
  const want = [...new Set(names.map(n => map.get(n)).filter(Boolean))].filter(p => !(p in py.loadedPackages));
  if (!want.length) return;
  if (tell) postMessage({ t: "pkg", names: want });
  const errors = [];
  // one load at a time: a check's preload and a run's load of the same package share it
  // (after a failed one too)
  loading = loading.catch(() => { }).then(() => py.loadPackage(want, { messageCallback: () => { }, errorCallback: (e) => errors.push(e), checkIntegrity: true }));
  try { await loading; } catch (e) { errors.push(String(e?.message || e), String(e?.cause?.message || e?.cause || "")); } finally { if (tell) postMessage({ t: "pkg-done" }); }
  const missing = want.filter(p => !(p in py.loadedPackages));
  // Pyodide's message is a heading ("The following error occurred while loading x:"); its reason follows
  const why = errors.map(x => x.replace(/The following error occurred while loading [^:]*:/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
  if (missing.length) throw Object.assign(new Error([...new Set(why)].join(" ").slice(0, 300) || "its file could not be fetched"), { packages: missing });
}
// the program's libraries: from its own text (python3 -c, python3 < x.py) or file, and the modules it uses
function programNames(prog, cwd) {
  if (prog.mode === "repl") return [];
  if (prog.text !== undefined && prog.mode !== "module") return namesIn(prog.text, [cwd]);
  if (prog.mode === "module") return namesIn(`import ${prog.target}`, [cwd]);
  const path = prog.target.startsWith("/") ? prog.target : cwd + "/" + prog.target;
  let text = "";
  try { text = py.FS.readFile(path, { encoding: "utf8" }); } catch { return []; }
  return namesIn(text, [path.slice(0, path.lastIndexOf("/")) || "/", cwd]);
}
async function run(m) {
  const { prog, args = [], files } = m;
  if (m.maxChars) maxChars = m.maxChars;
  if (m.clockBase) { const t0 = performance.now(); Date.now = () => m.clockBase + (performance.now() - t0); }
  const tree = files || { cwd: "/project", entries: [], dirs: [] };
  putFiles(tree);
  py.setStdout(writer("out")); py.setStderr(writer("err")); py.setStdin(inputFrom(m));
  let failed = [];
  try { await load(programNames(prog, tree.cwd), true); }
  catch (e) {
    failed = e.packages || [];
    postMessage({ t: "pkg-failed", names: failed, offline: self.navigator?.onLine === false, message: String(e?.message || e) });
  }
  try {
    const r = api.get("start")(prog.mode, prog.target || "", prog.text ?? undefined, py.toPy(args), tree.cwd, m.seed ?? undefined);
    let [status, missing] = r.toJs();
    // a library that could not load is not one compu.tr lacks: pkg-failed said why
    if (missing && failed.includes((await lock()).get(missing))) missing = "";
    flush(); sendFiles();
    postMessage({ t: "exit", line: String(status), missing });
  } catch (e) {
    // the interpreter itself stopped (out of memory, too deep a recursion in C)
    flush();
    try { sendFiles(); } catch { }
    postMessage({ t: "exc", line: String(e?.message || e).split("\n")[0] });
  }
}
onmessage = async (ev) => {
  const m = ev.data;
  try { await ready; } catch (e) { if (m.t === "run") postMessage({ t: "exc", line: "Python: " + (e?.message || e) }); return; }
  if (m.t === "check") check(m); else if (m.t === "run") await run(m);
};
