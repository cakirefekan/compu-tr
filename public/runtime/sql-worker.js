// SQL in the browser: SQLite 3 (the official WebAssembly build, vendor/sqlite/) in a module worker.
// One message runs one project: the setup files build a fresh in-memory database (or a saved .db
// is opened instead), then the files' statements run one by one, each with its own result: a table
// for a statement that returns rows, the number of changed rows for the others. On an error the
// run stops there, as the sqlite3 shell does, and the error says the file, line and column.
//   in:  {id, setup: [{path, text}], files: [{path, text}], db: Uint8Array|null, keep, maxRows}
//   out: {id, ok: true, results: [...], error: null|{path, line, col, message}, db: Uint8Array|null}
//        {id, ok: false, message}   (the worker itself failed, e.g. the wasm did not load)
import sqlite3InitModule from "./vendor/sqlite/sqlite3.mjs";

let ready = null;   // Promise<sqlite3>
// the databases live in memory: no OPFS or browser-storage file systems (they would look for a
// helper worker that is not served and log on every start); no warnings either: a failed
// statement comes back as the run's error, the console need not repeat it
globalThis.sqlite3ApiConfig = { warn: () => {}, disable: { vfs: { opfs: true, "opfs-wl": true, "opfs-vfs": true, kvvfs: true } } };
const init = () => (ready ??= sqlite3InitModule({ print: () => {}, printErr: () => {} }));

// The statements of a text, with where each starts: SQLite decides where a statement ends
// (sqlite3_complete knows strings, comments and CREATE TRIGGER ... END), so it is asked only at
// a ";". The text after the last ";" is a statement too when it is not empty.
function statements(sqlite3, text) {
  const out = [];
  let start = 0;
  for (let i = text.indexOf(";"); i >= 0; i = text.indexOf(";", i + 1)) {
    const part = text.slice(start, i + 1);
    if (sqlite3.capi.sqlite3_complete(part)) { out.push({ sql: part, at: start }); start = i + 1; }
  }
  if (text.slice(start).trim()) out.push({ sql: text.slice(start), at: start });
  return out;
}
// a statement that is only blanks and comments prepares to nothing
const isEmpty = (sql) => !sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/;/g, "").trim();

function lineCol(text, offset) {
  const before = text.slice(0, offset);
  const line = before.split("\n").length;
  return { line, col: offset - before.lastIndexOf("\n") };
}
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
// values as JSON can carry them: a BLOB as its first 64 bytes in hex and its size, a big
// integer (outside JavaScript's safe range) as text
const value = (v) => (v instanceof Uint8Array ? { blob: hex(v.subarray(0, 64)), size: v.length } : typeof v === "bigint" ? String(v) : v);
// raw: values as they come (a BLOB as a Uint8Array, a big integer as a BigInt): structured clone
// carries both to the page (the IDE's results table)
const rawValue = (v) => (v instanceof Uint8Array ? v.slice() : v);
let toValue = value;

function runFile(sqlite3, db, file, maxRows, out) {
  // a selection run: its text starts on file.line of the file (1-based)
  const shift = Math.max(0, (file.line | 0) - 1);
  for (const st of statements(sqlite3, file.text)) {
    if (isEmpty(st.sql)) continue;
    // the statement's own first line: past the blanks and comments before it
    const lead = /^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/.exec(st.sql)[0].length;
    const pos = lineCol(file.text, st.at + lead);
    const t0 = performance.now();
    const before = sqlite3.capi.sqlite3_total_changes(db.pointer);
    let stmt = null;
    try {
      stmt = db.prepare(st.sql);
      const columns = stmt.columnCount ? stmt.getColumnNames([]) : [];
      const rows = [];
      let truncated = false;
      while (stmt.step()) {
        if (rows.length >= maxRows) { truncated = true; continue; }
        rows.push(stmt.get([]).map(toValue));
      }
      out.push({ path: file.path, line: pos.line + shift, sql: st.sql.slice(lead).trim(), columns, rows, truncated,
        // rows this statement changed: 0 when nothing changed (sqlite3_changes alone would repeat
        // the last INSERT's count after a CREATE INDEX or a COMMIT), else its own count, without
        // the rows its triggers changed
        changes: !columns.length && sqlite3.capi.sqlite3_total_changes(db.pointer) > before ? sqlite3.capi.sqlite3_changes(db.pointer) : 0, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      // where in the statement SQLite stopped, when it knows (-1 when it does not)
      const off = db.pointer ? sqlite3.capi.sqlite3_error_offset(db.pointer) : -1;
      const at = off >= 0 ? lineCol(file.text, st.at + off) : pos;
      return { path: file.path, line: at.line + shift, col: off >= 0 ? at.col : 0, message: String(e.message || e).replace(/^SQLITE_\w+:\s*(sqlite3 result code \d+:\s*)?/, "") };
    } finally {
      stmt?.finalize();
    }
  }
  return null;
}

function openDb(sqlite3, bytes) {
  const db = new sqlite3.oo1.DB(":memory:", "c");
  if (bytes && bytes.length) {
    // the saved database, copied into SQLite's memory and owned by it from then on
    const p = sqlite3.wasm.allocFromTypedArray(bytes);
    const { capi } = sqlite3;
    const rc = capi.sqlite3_deserialize(db.pointer, "main", p, bytes.length, bytes.length,
      capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_RESIZEABLE);
    if (rc) { db.close(); throw new Error("Not a SQLite database (or a damaged one)."); }
  }
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

self.onmessage = async (ev) => {
  const { id, setup = [], files = [], db: bytes = null, keep = false, maxRows = 1000, warm = false, raw = false } = ev.data || {};
  toValue = raw ? rawValue : value;
  let sqlite3, db;
  try { sqlite3 = await init(); } catch (e) { self.postMessage({ id, ok: false, message: "SQLite could not be loaded: " + (e.message || e) }); return; }
  if (warm) { self.postMessage({ id, ok: true, warm: true, version: sqlite3.version.libVersion }); return; }
  const results = [];
  let error = null;
  try {
    db = openDb(sqlite3, bytes);
    if (!(bytes && bytes.length)) for (const f of setup) { error = runFile(sqlite3, db, f, maxRows, []); if (error) break; }
    if (!error) for (const f of files) { error = runFile(sqlite3, db, f, maxRows, results); if (error) break; }
    const saved = keep ? sqlite3.capi.sqlite3_js_db_export(db.pointer) : null;
    self.postMessage({ id, ok: true, results, error, db: saved }, saved ? [saved.buffer] : []);
  } catch (e) {
    self.postMessage({ id, ok: true, results, error: { path: "", line: 0, col: 0, message: String(e.message || e) }, db: null });
  } finally {
    try { db?.close(); } catch { }
  }
};
