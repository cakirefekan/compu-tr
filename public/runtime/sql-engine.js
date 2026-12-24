// SQL runs in sql-worker.js (SQLite 3, WebAssembly). One worker serves the page; a run that goes
// over its time or is stopped ends that worker, and the next run starts a fresh one.
//   start()                 load SQLite ahead of the first run (the IDE calls it when an SQL
//                           project opens: P.startCompiler("sql"))
//   run(opts) -> Promise    see project.js runSql
export const LANG_NAME = "SQL";

let worker = null, warm = null, seq = 0;
const pending = new Map();   // id -> {resolve}

function spawn() {
  const w = new Worker(new URL("./sql-worker.js", import.meta.url), { type: "module" });
  w.onmessage = (ev) => {
    const p = pending.get(ev.data?.id);
    if (p) { pending.delete(ev.data.id); p.resolve(ev.data); }
  };
  w.onerror = (ev) => {
    for (const [id, p] of pending) p.resolve({ id, ok: false, message: ev.message || "The SQL worker failed." });
    pending.clear();
    if (worker === w) { worker = null; warm = null; }
  };
  return w;
}
const ask = (msg, transfer = []) => new Promise((resolve) => {
  worker ??= spawn();
  const id = ++seq;
  pending.set(id, { resolve });
  worker.postMessage({ ...msg, id }, transfer);
});
// ends the worker (a run that does not stop on its own, or the reader pressed Stop)
function kill(reason) {
  if (!worker) return;
  worker.terminate();
  worker = null; warm = null;
  for (const [id, p] of pending) p.resolve({ id, ok: false, stopped: true, message: reason });
  pending.clear();
}

export function start() {
  return (warm ??= ask({ warm: true }).then((r) => {
    if (!r.ok) { warm = null; throw new Error(r.message); }
    return r.version;
  }));
}

export async function run({ setup = [], files = [], db = null, keep = false, timeoutMs = 10000, maxRows = 1000, signal, raw = false } = {}) {
  if (signal?.aborted) return { results: [], error: { path: "", line: 0, col: 0, message: "Stopped." }, db: null, stopped: true };
  const copy = db ? new Uint8Array(db) : null;   // the caller keeps its own bytes
  const onAbort = () => kill("Stopped.");
  signal?.addEventListener("abort", onAbort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; kill(`Stopped after ${Math.round(timeoutMs / 1000)} s: the statements took too long.`); }, timeoutMs);
  try {
    const r = await ask({ setup, files, db: copy, keep, maxRows, raw }, copy ? [copy.buffer] : []);
    if (!r.ok) return { results: [], error: { path: "", line: 0, col: 0, message: r.message }, db: null, stopped: !!r.stopped, timeout: timedOut };
    return { results: r.results, error: r.error, db: r.db || null };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
