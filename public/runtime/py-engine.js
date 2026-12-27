// Python runs in py-worker.js (CPython 3.14, Pyodide). Starting the interpreter takes about a second,
// so one worker always waits, loaded: it does the syntax checks, the next program takes it (take()),
// and another one loads in its place. A program's worker is ended after it: each run is a new process.
//   startCompiler()          loads Python ahead of the first run
//   check(text, path)        the file's syntax errors and warnings: [{line, message, severity}]
//   take()                   the waiting worker, for project.js run()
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
