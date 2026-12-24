// The IDE's SQL workspace (SQLite): which files build the tables, the project's database files, the
// outline of a .sql file, and a run's results drawn as tables. The SQL engine itself (SQLite in
// WebAssembly, in a worker) is the runtime's: project.js runSql.
//
// A project's database is one of:
//   "" (temporary): a new database for each Run, built first by the setup files (kurulum.sql, setup.sql...:
//      project.sqlSetup lists them when the reader chose, else the names say), then the open file;
//   "<path>.db": a database file of the project (project.bins, base64): a Run opens it and keeps
//      what it changed; the terminal's sqlite3 opens the same file.

// a setup file by its name, unless the project lists its own
const SETUP_NAME = /^(kurulum|setup|schema|sema|şema|veri|data|seed|tablolar|tables)[\w-]*\.sql$/i;
const base = (p) => p.slice(p.lastIndexOf("/") + 1);
export const isSqlFile = (p) => /\.sql$/i.test(p);
export const isDbFile = (p) => /\.(db|sqlite3?)$/i.test(p);

export function isSetup(project, path) {
  if (!isSqlFile(path)) return false;
  return Array.isArray(project.sqlSetup) ? project.sqlSetup.includes(path) : SETUP_NAME.test(base(path));
}
// the setup files in the order they run (by name: 01-tablolar.sql before 02-veri.sql)
export function setupFiles(project) {
  return Object.keys(project.files).filter(p => isSetup(project, p))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
}
export function toggleSetup(project, path) {
  const now = setupFiles(project);
  project.sqlSetup = now.includes(path) ? now.filter(p => p !== path) : [...now, path];
}

// ---------- database files (binary, kept with the project as base64) ----------
export const DB_MAX = 4 << 20;          // what localStorage can take beside the rest
const SQLITE_MAGIC = "SQLite format 3\0";
export const isSqlite = (b) => b instanceof Uint8Array && b.length >= 16 && String.fromCharCode(...b.subarray(0, 16)) === SQLITE_MAGIC;
const cache = new Map();                // base64 -> bytes (the same object while unchanged)
export function toB64(b) {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(s) {
  let b = cache.get(s);
  if (b) return b;
  const bin = atob(s);
  b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  if (cache.size > 16) cache.clear();
  cache.set(s, b);
  return b;
}
export const dbPaths = (project) => Object.keys(project.bins || {}).filter(isDbFile).sort();
export function dbBytes(project, path) {
  const s = project.bins?.[path];
  return typeof s === "string" ? fromB64(s) : null;
}
// false when it is too big to keep
export function setDb(project, path, bytes) {
  if (!bytes) { if (project.bins) delete project.bins[path]; if (project.bins && !Object.keys(project.bins).length) delete project.bins; return true; }
  if (bytes.length > DB_MAX) return false;
  const s = toB64(bytes);
  cache.set(s, bytes);
  (project.bins ||= {})[path] = s;
  return true;
}
export const sizeText = (n, ui) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toLocaleString(ui, { maximumFractionDigits: 1 })} KB` : `${(n / 1048576).toLocaleString(ui, { maximumFractionDigits: 1 })} MB`);

// ---------- outline: the tables, views and indexes a .sql file creates ----------
export function sqlOutline(text) {
  const code = text.replace(/--[^\n]*/g, (m) => " ".repeat(m.length)).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const lineAt = (i) => code.slice(0, i).split("\n").length;
  const out = [];
  const re = /\bcreate\s+(?:temp(?:orary)?\s+)?(?:unique\s+)?(table|view|index|trigger)\s+(?:if\s+not\s+exists\s+)?["`[]?(\w+)["`\]]?/gi;
  for (const m of code.matchAll(re)) {
    const kind = m[1].toLowerCase();
    const node = { kind: "sql-" + kind, name: m[2], line: lineAt(m.index), children: [] };
    if (kind === "table") {
      const open = code.indexOf("(", m.index + m[0].length);
      const between = open < 0 ? "" : code.slice(m.index + m[0].length, open);
      if (open >= 0 && /^\s*$/.test(between)) {
        let depth = 0, part = "", start = open + 1;
        const parts = [];
        for (let i = open + 1; i < code.length; i++) {
          const ch = code[i];
          if (ch === "(") depth++;
          else if (ch === ")") { if (!depth) { parts.push([part, start]); break; } depth--; }
          else if (ch === "," && !depth) { parts.push([part, start]); part = ""; start = i + 1; continue; }
          part += ch;
        }
        for (const [x, at] of parts) {
          const w = /^\s*["`[]?(\w+)["`\]]?\s*([A-Za-z]+(?:\s*\([^)]*\))?)?/.exec(x);
          if (!w || /^(primary|foreign|unique|check|constraint)$/i.test(w[1])) continue;
          node.children.push({ kind: "field", name: w[1], ret: w[2] ? w[2].toUpperCase() : "", line: lineAt(at + (x.length - x.trimStart().length)) });
        }
      }
    }
    out.push(node);
  }
  return out;
}

// ---------- results ----------
// a statement as the engine gives it starts with the comments before it: its text and line from its
// first word on (what the result's heading shows, the line an error marks)
const LEAD = /^(?:\s+|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/;
export function trimLead(r) {
  if (!r || typeof r.sql !== "string") return r;
  const lead = LEAD.exec(r.sql)[0];
  if (!lead) return r;
  const lines = (lead.match(/\n/g) || []).length;
  return { ...r, sql: r.sql.slice(lead.length), line: r.line ? r.line + lines : r.line };
}
// res: { results: [{ path, line, sql, columns, rows, changes, truncated, ms }], error }; el: the IDE's
// element maker. One block per statement: a table for those that return rows, a line for the others.
export function resultNodes(res, { el, t, ui, maxCell = 200 }) {
  const nodes = [];
  for (const r0 of res.results || []) {
    const r = trimLead(r0);
    const head = el("div", { class: "sqlhead", "data-fixed": "1" });
    const where = r.path ? el("a", { class: "loc", href: "#", "data-file": r.path, "data-line": String(r.line || 0), text: r.line ? `${r.path}:${r.line}` : r.path }) : null;
    const sqlText = (r.sql || "").replace(/\s+/g, " ").trim();
    head.append(...(where ? [where, " "] : []), el("code", { class: "sqltext", text: sqlText.length > 140 ? sqlText.slice(0, 137) + "..." : sqlText }));
    nodes.push(head);
    if (Array.isArray(r.columns) && r.columns.length) {
      const table = el("table", { class: "sqlres" });
      const tr = el("tr");
      for (const c of r.columns) tr.append(el("th", { text: String(c) }));
      table.append(el("thead", {}, tr));
      const body = el("tbody");
      for (const row of r.rows || []) {
        const line = el("tr");
        for (const v of row) {
          const cell = el("td");
          if (v === null || v === undefined) { cell.className = "null"; cell.textContent = t("sql_null"); }
          // a BLOB (project.js: {blob: the first 64 bytes in hex, size})
          else if (typeof v === "object" && "blob" in v) { cell.className = "blob"; cell.textContent = `BLOB ${sizeText(v.size || 0, ui)}`; cell.title = String(v.blob || ""); }
          else if (v instanceof Uint8Array) { cell.className = "blob"; cell.textContent = `BLOB ${sizeText(v.length, ui)}`; }
          else {
            if (typeof v === "number" || typeof v === "bigint") cell.className = "num";
            const s = String(v);
            cell.textContent = s.length > maxCell ? s.slice(0, maxCell - 1) + "…" : s;
            if (s.length > maxCell) cell.title = s.slice(0, 2000);
          }
          line.append(cell);
        }
        body.append(line);
      }
      table.append(body);
      nodes.push(el("div", { class: "sqlwrap", "data-fixed": "1" }, table));
      const n = r.rows?.length || 0;
      const meta = [n === 1 ? t("sql_row1") : t("sql_rows", { n: n.toLocaleString(ui) })];
      if (r.truncated) meta.push(t("sql_truncated", { n: n.toLocaleString(ui) }));
      nodes.push(el("div", { class: "sqlmeta", "data-fixed": "1", text: meta.join(" ") }));
    } else {
      const n = r.changes || 0;          // the statement's own (project.js: 0 for CREATE, BEGIN...)
      nodes.push(el("div", { class: "sqlmeta", "data-fixed": "1", text: n ? t("sql_changed", { n: n.toLocaleString(ui) }) : t("sql_ok") }));
    }
  }
  return nodes;
}
