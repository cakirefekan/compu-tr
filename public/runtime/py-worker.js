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
// A worker can instead be a notebook's kernel (py-engine.js kernel()): IPython, kept between cells.
//   in:  {t: "kernel", files, interrupt, stdinBuffer, lang}: start it (interrupt: an Int32Array on a
//          SharedArrayBuffer; the page writes 2 there to interrupt a cell, as SIGINT would)
//        {t: "exec", id, code, cellId, files}: run a cell (files: the project's, written over the old ones)
//   out: {t: "kernel-ready", version} | {t: "kernel-failed", message}
//        {t: "nb-out", id, output}: an output of the cell, as nbformat 4 has it (stream, display_data,
//          update_display_data, execute_result, error, clear_output)
//        {t: "stdin"}, {t: "files", changed}, {t: "pkg" | "pkg-done" | "pkg-failed", id, ...} as above
//        {t: "exec-done", id, ok, count, missing}
// Either one answers completions too (a waiting worker with jedi, a kernel with IPython's completer):
// {t: "complete", ...}, {t: "complete-doc", ...} (see "completion" below). A waiting worker also finds where
// a name is defined and what it is ({t: "goto" | "describe"}), and reads a library's file ({t: "source"}).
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

# ---------- a notebook's kernel: IPython, kept between cells ----------
kernel = None

def kernel_start(cwd, lang):
    global kernel
    set_up()
    os.makedirs(cwd, exist_ok=True)
    os.chdir(cwd)
    sys.path.insert(0, cwd)
    sys.argv = [""]
    os.environ["MPLBACKEND"] = "module://matplotlib_inline.backend_inline"
    os.environ["IPYTHONDIR"] = "/.computr/ipython"
    import json, base64
    import _pyodide._importhook
    from traitlets.config import Config
    from IPython.core.interactiveshell import InteractiveShell
    from IPython.core.displayhook import DisplayHook
    from IPython.core.displaypub import DisplayPublisher
    # Pyodide's advice for a missing module (micropip, loadPackage) does not apply here
    _pyodide._importhook.add_note_to_module_not_found_error = lambda e: None

    def plain(value):
        if isinstance(value, (bytes, bytearray)):
            return base64.b64encode(value).decode()
        return repr(value)

    def post(kind, **fields):
        for stream in (sys.stdout, sys.stderr):
            stream.flush()
        js.computrOutput(kind, json.dumps(fields, default=plain))

    class Hook(DisplayHook):
        def write_output_prompt(self):
            pass
        def write_format_data(self, format_dict, md_dict=None):
            post("execute_result", data=format_dict, metadata=md_dict or {}, execution_count=self.prompt_count)

    class Publisher(DisplayPublisher):
        def publish(self, data, metadata=None, source=None, *, transient=None, update=False, **kwargs):
            post("update_display_data" if update else "display_data", data=data, metadata=metadata or {}, transient=transient or {})
        def clear_output(self, wait=False):
            post("clear_output", wait=wait)

    no_shell = {
        "tr": "compu.tr: ! ile verilen komutlar defterde çalışmaz; Terminal sekmesini kullanın.",
        "en": "compu.tr: ! commands do not run in a notebook; use the Terminal tab.",
    }[lang]
    no_pip = {
        "tr": "compu.tr: pip gerekmez: Pyodide'in paketleri (numpy, pandas, matplotlib...) import edilince kendiliğinden yüklenir.",
        "en": "compu.tr: no pip needed: Pyodide's packages (numpy, pandas, matplotlib...) load by themselves when imported.",
    }[lang]

    class Shell(InteractiveShell):
        displayhook_class = Hook
        display_pub_class = Publisher
        def _showtraceback(self, etype, evalue, stb):
            post("error", ename=etype.__name__, evalue=str(evalue), traceback=list(stb))
        def system_piped(self, cmd):
            print(no_pip if "pip" in cmd.split()[:3] else no_shell, file=sys.stderr)
        system_raw = system = system_piped
        def getoutput(self, cmd, split=True, depth=0):
            self.system_piped(cmd)
            return []

    c = Config()
    c.InlineBackend.figure_formats = {"retina"}
    c.HistoryManager.enabled = False
    kernel = Shell.instance(config=c)
    import IPython
    return IPython.__version__

def kernel_source(code):
    """The cell as Python (its magics turned into calls), to find what it imports."""
    try:
        return kernel.transform_cell(code)
    except Exception:
        return code

# ---------- completion ----------
# A script: jedi reads its text and the project's .py files (/.computr/complete: the page writes them
# there, never a program's folder). A notebook: IPython's completer, which knows the objects the cells
# made (it asks jedi too). Positions are code points. A completion's documentation is asked for when it is
# shown: (token, index) of the last list.
completions_token, completions_last = 0, []

def _remember(items):
    global completions_token, completions_last
    completions_token += 1
    completions_last = items
    return completions_token

def complete_script(source, offset, path, root):
    import jedi
    before = source[:offset]
    line, column = before.count("\n") + 1, offset - (before.rfind("\n") + 1)
    project = jedi.Project(root, added_sys_path=[os.path.dirname(path)])
    script = jedi.Script(source, path=path, project=project, environment=jedi.InterpreterEnvironment())
    found = script.complete(line, column)[:500]
    start = offset - (len(found[0].name) - len(found[0].complete)) if found else offset
    token = _remember([("jedi", c) for c in found])
    return [token, start, [[c.name, c.type, ""] for c in found]]

# Go to definition and what a name is (hover), from jedi: the answers are JSON
def _script(source, path, root):
    import jedi
    project = jedi.Project(root, added_sys_path=[os.path.dirname(path)])
    return jedi.Script(source, path=path, project=project, environment=jedi.InterpreterEnvironment())

def _at(source, offset):
    before = source[:offset]
    return before.count("\n") + 1, offset - (before.rfind("\n") + 1)

def goto_script(source, offset, path, root):
    import json
    script, (line, column) = _script(source, path, root), _at(source, offset)
    found = script.goto(line, column, follow_imports=True, follow_builtin_imports=True)
    if not any(n.module_path for n in found):
        found = script.infer(line, column) or found
    # a function written in C (numpy.array): its stub (.pyi) is what there is to read
    if not any(n.module_path for n in found):
        found = script.goto(line, column, follow_imports=True, prefer_stubs=True) or found
    # else where it is imported from (numpy/__init__.py's line that brings array in)
    if not any(n.module_path for n in found):
        found = script.goto(line, column) or found
    found = [_assigned(script, source, n) for n in found[:5]]
    return json.dumps([{"path": str(n.module_path) if n.module_path else "", "line": n.line or 0, "name": n.name,
                        "full": n.full_name or n.name, "type": n.type} for n in found])

# jedi counts x[k] = v and x.a = v as definitions of x: the assignment of x before it is the one to show
def _assigned(script, source, n):
    import re
    if n.type != "statement" or not n.line or str(n.module_path) != str(script.path):
        return n
    lines = source.splitlines()
    item = lambda d: d.line <= len(lines) and re.match(re.escape(d.name) + r"\s*[\[.]", lines[d.line - 1][d.column:])
    if not item(n):
        return n
    try:
        scope = n.parent().full_name
        earlier = [d for d in script.get_names(all_scopes=True, definitions=True)
                   if d.name == n.name and d.line and d.line <= n.line and d.parent().full_name == scope and not item(d)]
    except Exception:
        return n
    return earlier[-1] if earlier else n

# what a loaded module's object is, read from the object (only modules already imported: nothing runs)
def _live(full_name):
    import inspect
    parts = (full_name or "").split(".")
    for i in range(len(parts) - 1, 0, -1):
        module = sys.modules.get(".".join(parts[:i]))
        if module is None:
            continue
        obj = module
        try:
            for name in parts[i:]:
                obj = inspect.getattr_static(obj, name)
        except AttributeError:
            return ""
        if inspect.ismodule(obj):
            return ""
        doc = (inspect.getdoc(obj) or "").strip()
        # a C function's documentation starts with its signature
        if doc.startswith(parts[-1] + "("):
            head = ""
        else:
            try:
                head = parts[-1] + str(inspect.signature(obj))
            except (TypeError, ValueError):
                head = full_name
        return ((head + "\n\n" if head else "") + doc).strip()[:4000]
    return ""

# a file goto() named: the standard library is in a zip (/lib/python314.zip/json/__init__.py)
def read_source(path):
    if ".zip/" in path:
        import zipfile
        archive, _, inner = path.partition(".zip/")
        with zipfile.ZipFile(archive + ".zip") as z:
            return z.read(inner).decode("utf-8", "replace")
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read()

def describe_script(source, offset, path, root):
    script, (line, column) = _script(source, path, root), _at(source, offset)
    named = script.goto(line, column)
    inferred = script.infer(line, column)
    target = inferred[0] if inferred else (named[0] if named else None)
    # a function written in C (numpy.array) shows as a module: the object itself says what it is
    if target is not None and target.type == "module":
        text = _live(target.full_name)
        if text:
            return text
    if target is None:
        return ""
    a_value = bool(named) and named[0].type in ("statement", "param")
    signatures = target.get_signatures()
    if signatures and not (a_value and target.type == "instance"):
        head = "\n".join(s.to_string() for s in signatures[:3])
    elif a_value:
        kinds = sorted({n.name for n in inferred})
        head = named[0].name + (": " + " | ".join(kinds) if kinds else "")
    elif target.type in ("module", "class"):
        head = f"{target.type} {target.full_name or target.name}"
    else:
        head = target.full_name or target.name
    # a variable: its type is enough (the whole documentation of list or int would be noise)
    doc = "" if a_value else target.docstring(raw=True).strip()
    return (head + ("\n\n" + doc if doc else ""))[:4000]

def kernel_complete(code, offset):
    import re
    from IPython.core.completer import provisionalcompleter, rectify_completions
    with provisionalcompleter():
        found = list(rectify_completions(code, kernel.Completer.completions(code, offset)))[:500]
    start = found[0].start if found else offset
    # what is written before them (np.linalg.), to look a name up for its documentation
    head = re.search(r"[\w.]*$", code[:start]).group()
    token = _remember([("ipython", head + c.text) for c in found])
    return [token, start, [[c.text, c.type or "", c.signature or ""] for c in found]]

def completion_doc(token, index):
    if token != completions_token or not 0 <= index < len(completions_last):
        return ""
    kind, c = completions_last[index]
    try:
        if kind == "jedi":
            return c.docstring()[:6000]
        info = kernel.object_inspect(c)
        if not info.get("found"):
            return ""
        head = info.get("definition") or info.get("init_definition") or ""
        doc = info.get("docstring") or info.get("init_docstring") or info.get("class_docstring") or ""
        import re
        text = re.sub(r"\x1b\[[\d;]*m", "", (head.strip() + "\n\n" + doc.strip()).strip())
        return text[:6000]
    except Exception:
        return ""

def kernel_run(code, cell_id):
    result = kernel.run_cell(code, store_history=True, cell_id=cell_id)
    error = result.error_before_exec or result.error_in_exec
    name = ""
    if isinstance(error, ModuleNotFoundError) and error.name:
        name = error.name.partition(".")[0]
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.flush()
        except Exception:
            pass
    return [bool(result.success), result.execution_count or 0, name]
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
let execId = null;           // the kernel's running cell: its outputs go out as nbformat outputs
function flush() {
  for (const [t, line] of pend) {
    if (execId !== null) postMessage({ t: "nb-out", id: execId, output: { output_type: "stream", name: t === "err" ? "stderr" : "stdout", text: line } });
    else postMessage({ t, line, partial: true });
  }
  pend = []; pendLen = 0; lastPost = performance.now();
}
function emit(t, text) {
  if (!text || cut) return;
  chars += text.length;
  if (chars > maxChars) {
    cut = true; flush();
    const text = "\n[output truncated]\n";
    postMessage(execId !== null ? { t: "nb-out", id: execId, output: { output_type: "stream", name: "stdout", text } } : { t: "out", line: text, partial: true });
    return;
  }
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
self.computrOutput = (kind, json) => {
  flush();
  postMessage({ t: "nb-out", id: execId, output: { output_type: kind, ...JSON.parse(json) } });
};
let interrupt = null;        // a kernel's interrupt buffer: a sleeping cell wakes when the page writes there
self.computrSleep = (ms) => {
  flush();
  if (interrupt) { Atomics.wait(interrupt, 0, 0, ms); return; }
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
  return loadPackages(names.map(n => map.get(n)).filter(Boolean), tell);
}
async function loadPackages(packages, tell) {
  const want = [...new Set(packages)].filter(p => !(p in py.loadedPackages));
  if (!want.length) return;
  if (tell) postMessage({ t: "pkg", names: want, id: execId });
  const errors = [];
  // one load at a time: a check's preload and a run's load of the same package share it
  // (after a failed one too)
  loading = loading.catch(() => { }).then(() => py.loadPackage(want, { messageCallback: () => { }, errorCallback: (e) => errors.push(e), checkIntegrity: true }));
  try { await loading; } catch (e) { errors.push(String(e?.message || e), String(e?.cause?.message || e?.cause || "")); } finally { if (tell) postMessage({ t: "pkg-done", id: execId }); }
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
// ---------- a notebook's kernel ----------
let kernelCwd = "/project";
async function kernelStart(m) {
  const tree = m.files || { cwd: "/project", entries: [], dirs: [] };
  kernelCwd = tree.cwd;
  putFiles(tree);
  interrupt = m.interrupt || null;
  if (interrupt) py.setInterruptBuffer(interrupt);
  py.setStdout(writer("out")); py.setStderr(writer("err")); py.setStdin(inputFrom({ stdinBuffer: m.stdinBuffer }));
  maxChars = 2_000_000;
  try {
    // jedi before IPython: its completer uses jedi only if it finds it when it is imported
    await loadPackages(["ipython", "matplotlib-inline", "jedi"], false);
    const version = api.get("kernel_start")(kernelCwd, m.lang === "en" ? "en" : "tr");
    postMessage({ t: "kernel-ready", version: `Python ${py.runPython("import sys; sys.version.split()[0]")}, IPython ${version}` });
  } catch (e) {
    postMessage({ t: "kernel-failed", message: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
// the project's files as they are now: new and changed ones are written (the program's own stay)
function updateFiles(tree) {
  for (const d of tree.dirs || []) if (!beforeDirs.has(d)) { py.FS.mkdirTree(d); beforeDirs.add(d); }
  for (const [p, data] of tree.entries || []) {
    const old = before.get(p);
    if (old && same(old, data)) continue;
    py.FS.mkdirTree(p.slice(0, p.lastIndexOf("/")) || "/");
    py.FS.writeFile(p, data);
    before.set(p, data);
  }
}
async function kernelExec(m) {
  execId = m.id; chars = 0; cut = false; writes = 0;
  if (m.files) updateFiles(m.files);
  let failed = [];
  try {
    const source = api.get("kernel_source")(m.code);
    await load(namesIn(source, [kernelCwd]), true);
  } catch (e) {
    failed = e.packages || [];
    if (failed.length) postMessage({ t: "pkg-failed", id: m.id, names: failed, offline: self.navigator?.onLine === false, message: String(e?.message || e) });
  }
  try {
    const r = api.get("kernel_run")(m.code, m.cellId || undefined);
    let [ok, count, missing] = r.toJs(); r.destroy();
    if (missing && failed.includes((await lock()).get(missing))) missing = "";
    flush(); sendFiles();
    postMessage({ t: "exec-done", id: m.id, ok, count, missing });
  } catch (e) {
    // the interpreter itself stopped (out of memory, too deep a recursion in C): the kernel is gone
    flush();
    try { sendFiles(); } catch { }
    postMessage({ t: "exc", id: m.id, line: String(e?.message || e).split("\n")[0] });
  } finally {
    execId = null;
    if (interrupt) Atomics.store(interrupt, 0, 0);
  }
}

// ---------- completion ----------
// {t: "complete", id, text, pos, path, files, kernel}: pos and the answer's start are code points
//   files: {path: text} of the project's .py files (a script's; not a kernel's: it has the project)
//   -> {t: "completed", id, token, start, items: [[text, type, detail]]} | {t: "completed", id, error}
// {t: "complete-doc", id, token, index} -> {t: "completed-doc", id, text}
// {t: "warm"}: jedi loads ahead (the editor has asked this tab's Python for completions before)
const COMPLETE_ROOT = "/.computr/complete";
let jedi = null, busy = false, kernelUp = false;
const loadJedi = () => (jedi ??= loadPackages(["jedi"], false).catch((e) => { jedi = null; throw e; }));
const written = new Map();
function writeCompleteFiles(files) {
  for (const [p, text] of Object.entries(files || {})) {
    if (written.get(p) === text) continue;
    const abs = COMPLETE_ROOT + "/" + p;
    py.FS.mkdirTree(abs.slice(0, abs.lastIndexOf("/")));
    py.FS.writeFile(abs, text);
    written.set(p, text);
  }
  for (const p of [...written.keys()]) if (!(p in (files || {}))) { try { py.FS.unlink(COMPLETE_ROOT + "/" + p); } catch { } written.delete(p); }
}
async function complete(m) {
  try {
    let r;
    if (m.kernel) {
      if (!kernelUp) throw new Error("no kernel");
      r = api.get("kernel_complete")(m.text, m.pos);
    } else {
      await loadJedi();
      // what the code imports, so that jedi reads it (quietly: a failure shows when the program runs)
      await load(namesIn(m.text, []), false).catch(() => { });
      // a program took this worker meanwhile: its files and its time are its own
      if (busy) throw new Error("busy");
      writeCompleteFiles(m.files);
      py.FS.mkdirTree(COMPLETE_ROOT);
      r = api.get("complete_script")(m.text, m.pos, COMPLETE_ROOT + "/" + (m.path || "main.py"), COMPLETE_ROOT);
    }
    const [token, start, items] = r.toJs(); r.destroy();
    postMessage({ t: "completed", id: m.id, token, start, items });
  } catch (e) {
    postMessage({ t: "completed", id: m.id, error: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
// {t: "goto" | "describe", id, text, pos, path, files} -> {t: "answered", id, value} (goto: JSON of
//   [{path, line, name, full, type}]; describe: text) | {t: "answered", id, error}
// {t: "source", id, path}: a library's file (its package loads first if it is not here) -> {t: "answered", id, value}
async function jediAsk(m) {
  try {
    await loadJedi();
    await load(namesIn(m.text, []), false).catch(() => { });
    if (busy) throw new Error("busy");
    writeCompleteFiles(m.files);
    py.FS.mkdirTree(COMPLETE_ROOT);
    const value = api.get(m.t === "goto" ? "goto_script" : "describe_script")(m.text, m.pos, COMPLETE_ROOT + "/" + (m.path || "main.py"), COMPLETE_ROOT);
    postMessage({ t: "answered", id: m.id, value });
  } catch (e) {
    postMessage({ t: "answered", id: m.id, error: String(e?.message || e).split("\n").filter(Boolean).slice(-1)[0] || "?" });
  }
}
async function source(m) {
  const read = () => api.get("read_source")(m.path);
  try { postMessage({ t: "answered", id: m.id, value: read() }); return; } catch { }
  try {
    // jedi's own stubs (typeshed), or a package not loaded in this worker yet
    if (/\/site-packages\/jedi\//.test(m.path)) await loadJedi();
    const top = /\/site-packages\/([^/]+)/.exec(m.path)?.[1]?.replace(/\.py$/, "");
    if (top) await load([top], false);
    postMessage({ t: "answered", id: m.id, value: read() });
  } catch (e) {
    postMessage({ t: "answered", id: m.id, error: String(e?.message || e) });
  }
}
function completeDoc(m) {
  let text = "";
  try { text = api.get("completion_doc")(m.token, m.index); } catch { }
  postMessage({ t: "completed-doc", id: m.id, text });
}

onmessage = async (ev) => {
  const m = ev.data;
  if (m.t === "run" || m.t === "kernel") busy = true;
  try { await ready; } catch (e) {
    if (m.t === "run") postMessage({ t: "exc", line: "Python: " + (e?.message || e) });
    if (m.t === "kernel") postMessage({ t: "kernel-failed", message: String(e?.message || e) });
    if (m.t === "complete") postMessage({ t: "completed", id: m.id, error: String(e?.message || e) });
    if (m.t === "goto" || m.t === "describe" || m.t === "source") postMessage({ t: "answered", id: m.id, error: String(e?.message || e) });
    return;
  }
  if (m.t === "check") check(m);
  else if (m.t === "complete") await complete(m);
  else if (m.t === "complete-doc") completeDoc(m);
  else if (m.t === "goto" || m.t === "describe") await jediAsk(m);
  else if (m.t === "source") await source(m);
  else if (m.t === "warm") loadJedi().catch(() => { });
  else if (m.t === "run") await run(m);
  else if (m.t === "kernel") { await kernelStart(m); kernelUp = true; }
  else if (m.t === "exec") await kernelExec(m);
};
