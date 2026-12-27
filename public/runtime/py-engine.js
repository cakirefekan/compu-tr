// Python runs in py-worker.js (CPython 3.14, Pyodide). Starting the interpreter takes about a second,
// so one worker always waits, loaded: it does the syntax checks, the next program takes it (take()),
// and another one loads in its place. A program's worker is ended after it: each run is a new process.
//   startCompiler()          loads Python ahead of the first run
//   check(text, path)        the file's syntax errors and warnings: [{line, message, severity}]
//   take()                   the waiting worker, for project.js run()
//   kernel(opts)             a notebook's kernel: IPython, kept between cells (below)
import { SIZE, stdinWriter } from "./stdin-channel.js";

export const LANG_NAME = "Python";

let spare = null, seq = 0;   // spare: {w, ready: Promise<version>}
const checks = new Map();    // id -> {msg, resolve, reject}
const lastText = new Map();  // path -> the last check's message: a new worker checks them again, which
                             // loads their libraries ahead of the next run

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
      else if (m.t === "py-checked") { const c = checks.get(m.id); checks.delete(m.id); c?.resolve(m.list); }
    });
    w.addEventListener("error", (e) => fail(e.message || "Python stopped"));
  });
  me.ready.catch(() => { });
  return me;
}

export function startCompiler() { return (spare ??= spawn()).ready; }

export function check(text, path) {
  spare ??= spawn();
  const id = ++seq, msg = { t: "check", id, path, text };
  lastText.set(path, msg);
  return new Promise((resolve, reject) => { checks.set(id, { msg, resolve, reject }); spare.w.postMessage(msg); });
}

export function take() {
  const { w } = spare ??= spawn();
  spare = spawn();
  // checks this worker had not answered go to the next one
  for (const c of checks.values()) spare.w.postMessage(c.msg);
  for (const msg of lastText.values()) if (![...checks.values()].some(c => c.msg === msg)) spare.w.postMessage(msg);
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
// worker. onStatus("starting" | "idle" | "busy" | "dead", detail).
export function kernel({ files, lang, onStatus, onFiles } = {}) {
  const w = take();
  const stop = new Int32Array(new SharedArrayBuffer(4));
  const stdinBuffer = new SharedArrayBuffer(SIZE), writer = stdinWriter(stdinBuffer);
  let dead = false, current = null, waitingInput = false, seq = 0, queue = [];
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
    if (m.t === "kernel-ready") { readyResolve(m.version); status("idle", m.version); return; }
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
  };
}
