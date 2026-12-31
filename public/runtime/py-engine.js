// Python runs in py-worker.js (CPython 3.14, Pyodide). Starting the interpreter takes about a second,
// so one worker always waits, loaded: it does the syntax checks, the next program takes it (take()),
// and another one loads in its place. A program's worker is ended after it: each run is a new process.
//   startCompiler()          loads Python ahead of the first run
//   check(text, path)        the file's syntax errors and warnings: [{line, message, severity}]
//   take()                   the waiting worker, for project.js run()
//   complete({text, pos, path, files})  completions at pos (jedi, in the waiting worker): see below
//   goto(...), describe(...), source(path)  where a name is defined, what it is, a library's file (jedi)
//   kernel(opts)             a notebook's kernel: IPython, kept between cells (below)
import { SIZE, stdinWriter } from "./stdin-channel.js";

export const LANG_NAME = "Python";

let spare = null, typeWorker = null, mypyLoaded = false, seq = 0;   // spare: {w, ready}; typeWorker: persistent mypy worker
const checks = new Map();    // id -> {msg, resolve, reject}
const mypyAsks = new Map();  // id -> resolve
const lastText = new Map();  // path -> the last check's message: a new worker checks them again, which
                             // loads their libraries ahead of the next run

// ---------- completion ----------
// The page counts in UTF-16 units, Python in code points
const toPoints = (text, pos) => { let n = 0; for (let i = 0; i < pos; i++) { const c = text.charCodeAt(i); if (c < 0xdc00 || c > 0xdfff) n++; } return n; };
const toUnits = (text, points) => { let i = 0; for (let n = 0; i < text.length && n < points; n++) i += text.codePointAt(i) > 0xffff ? 2 : 1; return i; };
const asks = new Map();      // id -> {resolve, w, text}
let warm = false;            // the editor has asked for completions: a new waiting worker loads jedi ahead
// an answer: {start (UTF-16), items: [[text, type, detail]], doc(index) -> Promise<text>}
function answered(m) {
  const a = asks.get(m.id);
  if (!a) return;
  asks.delete(m.id);
  if (m.t === "completed-doc") { a.resolve(m.text || ""); return; }
  if (m.t === "answered") { a.resolve(m.error ? null : m.value); return; }
  if (m.error) { a.resolve(null); return; }
  a.resolve({
    start: toUnits(a.text, m.start), items: m.items,
    doc: (index) => ask(a.w, { t: "complete-doc", token: m.token, index }, null, 4000).then((x) => x || ""),
  });
}
// a question to a worker: its answer, or null when none comes in time
function ask(w, msg, text, ms) {
  const id = ++seq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => { if (asks.delete(id)) resolve(null); }, ms);
    asks.set(id, { w, text, resolve: (x) => { clearTimeout(timer); resolve(x); } });
    w.postMessage({ ...msg, id });
  });
}
// The script's completions at pos (an offset in text), from jedi: what the code, the project's other
// .py files (files: {path: text}, path the file's own) and the libraries loaded so far define.
// null when there are none to give (Python is loading, or busy).
export function complete({ text, pos, path, files }) {
  spare ??= spawn();
  warm = true;
  return ask(spare.w, { t: "complete", text, pos: toPoints(text, pos), path, files }, text, 8000);
}

// Where the name at pos is defined, from jedi: [{path, line, name, full, type}] (path: the worker's;
// the script's own files are under PROJECT_ROOT), or null. A library's file can be read with source(path).
export const PROJECT_ROOT = "/.computr/complete";
export async function goto({ text, pos, path, files }) {
  spare ??= spawn();
  // the reader asked for it: the first one may wait for Python, jedi and the libraries to load (seconds)
  const r = await ask(spare.w, { t: "goto", text, pos: toPoints(text, pos), path, files }, text, 30000);
  try { return r ? JSON.parse(r) : null; } catch { return null; }
}
// What the name at pos is (its signature, or its type, and its documentation), as text; null or "" if nothing
export function describe({ text, pos, path, files }) {
  spare ??= spawn();
  return ask(spare.w, { t: "describe", text, pos: toPoints(text, pos), path, files }, text, 6000);
}
// a library's file, as goto() named it: its text, or null
export function source(path) {
  spare ??= spawn();
  return ask(spare.w, { t: "source", path }, null, 20000);
}

function spawn() {
  const w = new Worker(new URL("./py-worker.js", import.meta.url), { type: "module" });
  const me = { w, ready: null };
  me.ready = new Promise((resolve, reject) => {
    const fail = (message) => {
      reject(new Error(message));
      if (spare !== me) return;
      spare = null; w.terminate();
      for (const [id, c] of checks) { checks.delete(id); c.reject(new Error(message)); }
    };
    w.addEventListener("message", ({ data: m }) => {
      if (m.t === "py-ready") resolve(m.version);
      else if (m.t === "py-failed") fail(m.message);
      else if (m.t === "py-checked") { const c = checks.get(m.id); checks.delete(m.id); c?.resolve({ list: m.list, hasTypes: m.hasTypes }); }
      else if (m.t === "completed" || m.t === "completed-doc" || m.t === "answered") answered(m);
    });
    w.addEventListener("error", (e) => fail(e.message || "Python stopped"));
  });
  me.ready.catch(() => { });
  return me;
}

export function startCompiler() { return (spare ??= spawn()).ready; }

function spawnTypeWorker() {
  const w = new Worker(new URL("./py-worker.js", import.meta.url), { type: "module" });
  const me = { w };
  w.addEventListener("message", ({ data: m }) => {
    if (m.t === "py-mypy") {
      mypyLoaded = true;
      const done = mypyAsks.get(m.id);
      mypyAsks.delete(m.id);
      done?.(Array.isArray(m.list) ? m.list : []);
    } else if (m.t === "py-failed") {
      if (typeWorker === me) typeWorker = null;
      for (const [id, done] of mypyAsks) { mypyAsks.delete(id); done([]); }
      w.terminate();
    }
  });
  w.addEventListener("error", () => {
    if (typeWorker === me) typeWorker = null;
    for (const [id, done] of mypyAsks) { mypyAsks.delete(id); done([]); }
    w.terminate();
  });
  return me;
}

function mypyCheck(path, pyFiles) {
  typeWorker ??= spawnTypeWorker();
  const id = ++seq;
  const timeoutMs = mypyLoaded ? 8000 : 20000;
  return new Promise((resolve) => {
    const timer = setTimeout(() => { if (mypyAsks.delete(id)) resolve([]); }, timeoutMs);
    mypyAsks.set(id, (list) => { clearTimeout(timer); resolve(list); });
    typeWorker.w.postMessage({ t: "mypy", id, path, files: pyFiles });
  });
}

function mergeDiags(base, extra) {
  const out = [...base];
  const seen = new Set(base.map((d) => `${d.line}\0${d.message}`));
  for (const d of extra) {
    const k = `${d.line}\0${d.message}`;
    if (!seen.has(k)) { seen.add(k); out.push(d); }
  }
  return out;
}

export function check(text, path, opts = {}) {
  spare ??= spawn();
  const syntaxOnly = Boolean(opts && opts.syntaxOnly);
  const pyFiles = opts && opts.files
    ? Object.fromEntries(Object.entries(opts.files).filter(([p, v]) => /\.py$/i.test(p) && typeof v === "string"))
    : { [path]: text };
  if (!(path in pyFiles)) pyFiles[path] = text;
  const id = ++seq, msg = { t: "check", id, path, text, files: syntaxOnly ? undefined : pyFiles, syntaxOnly };
  lastText.set(path, msg);
  return new Promise((resolve, reject) => {
    checks.set(id, {
      msg,
      resolve: (res) => {
        const list = Array.isArray(res) ? res : (res?.list || []);
        const hasTypes = !Array.isArray(res) && Boolean(res?.hasTypes);
        if (syntaxOnly || !hasTypes) { resolve(list); return; }
        mypyCheck(path, pyFiles).then((mypyList) => resolve(mergeDiags(list, mypyList)), () => resolve(list));
      },
      reject,
    });
    spare.w.postMessage(msg);
  });
}

export function take() {
  const { w } = spare ??= spawn();
  spare = spawn();
  // checks this worker had not answered go to the next one
  for (const c of checks.values()) spare.w.postMessage(c.msg);
  for (const msg of lastText.values()) if (![...checks.values()].some(c => c.msg === msg)) spare.w.postMessage(msg);
  // completions it had not given are not wanted any more (the editor asks again as the reader types)
  for (const [id, a] of asks) if (a.w === w) { asks.delete(id); a.resolve(null); }
  if (warm) spare.w.postMessage({ t: "warm" });
  return w;
}

// ---------- a notebook's kernel ----------
// kernel({files, lang, onStatus, onFiles}) -> {ready, exec, input, endInput, interrupt, cancelQueue, shutdown}
// IPython in a worker of its own, kept between cells. Cells run one at a time, in the order exec() was
// called. exec(code, {cellId, files, stopOnError, onStart, onOutput, onInput, onPackages, onPackagesFailed}) resolves to
// {status: "ok" | "error" | "aborted" | "dead", count, missing}: onStart() when its turn comes (files()
// gives the project's files then); onOutput(output) gets each nbformat
// output as it comes; onInput() says the cell waits for a line (send it with input(text)).
// interrupt() stops the running cell (KeyboardInterrupt) and drops the ones waiting; shutdown() ends the
// worker. onStatus("starting" | "idle" | "busy" | "dead", detail). complete(text, pos): IPython's completions.
export function kernel({ files, lang, onStatus, onFiles } = {}) {
  const w = take();
  const stop = new Int32Array(new SharedArrayBuffer(4));
  const stdinBuffer = new SharedArrayBuffer(SIZE), writer = stdinWriter(stdinBuffer);
  let dead = false, current = null, waitingInput = false, seq = 0, queue = [], up = false;
  const status = (s, detail) => { try { onStatus?.(s, detail); } catch (e) { console.error(e); } };
  status("starting");
  let readyResolve, readyReject;
  const ready = new Promise((res, rej) => { readyResolve = res; readyReject = rej; });
  ready.catch(() => { });
  const die = (message) => {
    if (dead) return;
    dead = true;
    w.terminate();
    readyReject(new Error(message));
    for (const job of [current, ...queue].filter(Boolean)) job.resolve({ status: "dead", message });
    current = null; queue = [];
    status("dead", message);
  };
  w.addEventListener("message", ({ data: m }) => {
    if (m.t === "kernel-ready") { up = true; readyResolve(m.version); status("idle", m.version); return; }
    if (m.t === "kernel-failed") { die(m.message); return; }
    if (m.t === "files") { onFiles?.(m.changed); return; }
    const job = current;
    if (!job) return;
    if (m.t === "nb-out") job.onOutput?.(m.output);
    else if (m.t === "stdin") { waitingInput = true; job.onInput?.(); }
    else if (m.t === "pkg") job.onPackages?.(m.names);
    else if (m.t === "pkg-failed") job.onPackagesFailed?.(m);
    else if (m.t === "exec-done") { finish({ status: m.ok ? "ok" : "error", count: m.count, missing: m.missing || "" }); }
    else if (m.t === "exc") die(m.line);
  });
  w.addEventListener("error", (e) => die(e.message || "the kernel stopped"));
  w.postMessage({ t: "kernel", files, interrupt: stop, stdinBuffer, lang });

  function finish(result) {
    const job = current;
    current = null; waitingInput = false;
    job?.resolve(result);
    // Run all: a cell that fails stops the ones waiting, before the next one is sent
    if (result.status === "error" && job?.stopOnError) for (const j of queue.splice(0)) j.resolve({ status: "aborted" });
    next();
  }
  function next() {
    if (current || dead || !queue.length) { if (!current && !dead) status("idle"); return; }
    current = queue.shift();
    Atomics.store(stop, 0, 0);
    status("busy");
    try { current.onStart?.(); } catch (e) { console.error(e); }
    w.postMessage({ t: "exec", id: current.id, code: current.code, cellId: current.cellId, files: current.files?.() });
  }
  return {
    ready,
    get dead() { return dead; },
    exec(code, handlers = {}) {
      if (dead) return Promise.resolve({ status: "dead" });
      return new Promise((resolve) => {
        queue.push({ ...handlers, id: ++seq, code, resolve });
        ready.then(next, () => { });
      });
    },
    input(text) { if (!waitingInput) return; waitingInput = false; writer.send(new TextEncoder().encode(text)); },
    // Ctrl+D: end of input for the waiting read
    endInput() { if (!waitingInput) return; waitingInput = false; writer.end(); },
    // the cells waiting their turn do not run (a cell that failed in Run all)
    cancelQueue() { for (const job of queue.splice(0)) job.resolve({ status: "aborted" }); },
    interrupt() {
      this.cancelQueue();
      if (!current) return;
      Atomics.store(stop, 0, 2);
      Atomics.notify(stop, 0);
      // a cell waiting for input gets end of input, then the KeyboardInterrupt
      if (waitingInput) { waitingInput = false; writer.end(); }
    },
    shutdown() { die("shut down"); },
    // the completions IPython gives at pos in a cell's code, from the objects the cells made: as
    // complete() above; null while it starts or runs a cell (it would answer only after the cell)
    complete(text, pos) {
      if (dead || current || queue.length || !up) return Promise.resolve(null);
      return ask(w, { t: "complete", kernel: true, text, pos: toPoints(text, pos) }, text, 4000);
    },
  };
}
