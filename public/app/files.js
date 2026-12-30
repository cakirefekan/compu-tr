// Projects kept in this browser (localStorage), share links (the project's files compressed into
// the URL's #fragment, which never reaches a server) and zip import.

// ---------- storage ----------
// computr:projects  [{id, name, updated}]        the list, newest first
// computr:project:<id>  {id, name, files, dirs, open, active, collapsed, created, updated}
// computr:<pref>  the page's settings (pref below)

const INDEX = "computr:projects", KEY = (id) => "computr:project:" + id;

// The keys were "compu:..." before: move what this browser saved under them (once; index.html does
// the same before the page is drawn).
export function moveOldKeys() {
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith("compu:")) continue;
      const nk = "computr:" + k.slice(6);
      if (localStorage.getItem(nk) === null) localStorage.setItem(nk, localStorage.getItem(k));
      localStorage.removeItem(k);
    }
  } catch { /* storage unavailable or full */ }
}
moveOldKeys();

const read = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};

// the language of a project: its own, else what its files are
export const langOfFiles = (files) => {
  const paths = Object.keys(files || {});
  if (paths.some(p => /\.java$/i.test(p))) return "java";
  if (paths.some(p => /\.[ch]$/i.test(p))) return "c";
  if (paths.some(p => /\.py$/i.test(p))) return "py";
  if (paths.some(p => /\.sql$/i.test(p))) return "sql";
  return null;
};
const allProjects = () => read(INDEX, []).filter(p => p && p.id).sort((a, b) => b.updated - a.updated);
// the projects of one language (Java and C are separate workspaces)
export function listProjects(lang) {
  const list = allProjects();
  if (!lang) return list;
  return list.filter(m => (m.lang || (loadProject(m.id)?.lang)) === lang);
}
export const loadProject = (id) => {
  const p = read(KEY(id), null);
  if (!p || typeof p.files !== "object") return null;
  p.dirs ||= []; p.open ||= []; p.collapsed ||= [];
  p.lang ||= langOfFiles(p.files) || "java";
  return p;
};
// throws if the browser refuses (storage full or blocked)
export function saveProject(p) {
  p.updated = Date.now();
  localStorage.setItem(KEY(p.id), JSON.stringify(p));
  const list = allProjects().filter(x => x.id !== p.id);
  list.unshift({ id: p.id, name: p.name, lang: p.lang, updated: p.updated });
  localStorage.setItem(INDEX, JSON.stringify(list));
}
export function deleteProject(id) {
  try {
    localStorage.removeItem(KEY(id));
    localStorage.setItem(INDEX, JSON.stringify(allProjects().filter(x => x.id !== id)));
  } catch { }
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function makeProject(name, files, active, lang) {
  const paths = Object.keys(files).sort();
  const first = active && files[active] !== undefined ? active : paths[0] || null;
  return { id: newId(), name, lang: lang || langOfFiles(files) || "java", files: { ...files }, dirs: [], open: first ? [first] : [], active: first, collapsed: [], runTarget: "", created: Date.now(), updated: Date.now() };
}

// every project's folder name in the IDE terminal's home and in the preview's addresses (/onizle/<folder>/):
// the name in plain letters (Çok Sınıf: cok-sinif); the oldest project keeps a name, later ones with the
// same get -2, -3, ...  list: [{id, name}] (default: every project). Returns {byId, byFolder} (Maps).
const foldAscii = (s) => s.replace(/[çÇ]/g, "c").replace(/[ğĞ]/g, "g").replace(/[ıİ]/g, "i").replace(/[öÖ]/g, "o").replace(/[şŞ]/g, "s").replace(/[üÜ]/g, "u")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const folderOf = (name) => foldAscii(String(name || "")).toLowerCase().replace(/[\s/\\]+/g, "-").replace(/[^a-z0-9._-]/g, "").replace(/^[.-]+|-+$/g, "") || "proje";
export function projectFolders(list = allProjects()) {
  const byFolder = new Map(), byId = new Map();
  for (const m of [...list].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    let f = folderOf(m.name);
    for (let i = 2, base = f; byFolder.has(f); i++) f = `${base}-${i}`;
    byFolder.set(f, m.id); byId.set(m.id, f);
  }
  return { byId, byFolder };
}
// the files right in the IDE terminal's home folder (not in a project's folder): path -> text
export const homeFiles = {
  get: () => { const v = read("computr:home-files", {}); return v && typeof v === "object" ? v : {}; },
  set: (m) => { try { if (Object.keys(m).length) localStorage.setItem("computr:home-files", JSON.stringify(m)); else localStorage.removeItem("computr:home-files"); } catch { } },
};
export const pref = {
  get: (k, d = null) => { try { return localStorage.getItem("computr:" + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("computr:" + k, v); } catch { } },
};

// ---------- share links ----------

function toB64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(text) {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// {name, files, active} -> the text after "#p="
// hidden (optional): files an embed compiles and runs but shows no tab for (the student's own file
// stays in view; helper classes or a test's main stay out of it). The IDE shows them all.
// access (optional): {path: [patterns]} for hidden files that only some commands may read in a
// terminal ("wc", "grep", "./*": the kernel's access, docs/kernel.md); x in the link.
export const cleanAccess = (access, files) => {
  const out = {};
  for (const [p, list] of Object.entries(access || {})) {
    const c = cleanPath(p), pats = (Array.isArray(list) ? list : String(list || "").split(/[\s,]+/)).map(String).filter(x => /^[\w.*\/+-]{1,60}$/.test(x)).slice(0, 20);
    if (c && c in files && pats.length) out[c] = pats;
  }
  return out;
};
export async function encodeShare({ name, files, active, lang, release, hidden, access }) {
  const h = (hidden || []).filter(p => p in files);
  const x = cleanAccess(access, files);
  const json = JSON.stringify({ v: 1, n: name, l: lang, f: files, a: active, ...(release ? { r: release } : {}), ...(h.length ? { h } : {}), ...(Object.keys(x).length ? { x } : {}) });
  return toB64url(await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw")));
}
// An embed's hidden files packed into one attribute (data-hidden-pack, made by /yerlestir/): the
// share-link format of those files, so that the page's source shows no code. The project p gets
// them as hidden files (a file in view with the same path wins). Not a secret: it decodes.
export async function packHidden(files, access) {
  return Object.keys(files).length ? encodeShare({ name: "", files, active: "", lang: langOfFiles(files) || "java", hidden: Object.keys(files), access }) : "";
}
export async function unpackHidden(p) {
  if (!p || typeof p.hiddenPack !== "string" || !p.hiddenPack) return p;
  try {
    const s = await decodeShare(p.hiddenPack.trim());
    const files = { ...s.files, ...(p.files || {}) };
    const hidden = [...new Set([...(Array.isArray(p.hidden) ? p.hidden : []), ...Object.keys(s.files).filter(x => !(p.files && x in p.files))])];
    const access = { ...(s.access || {}), ...(p.access || {}) };
    return { ...p, files, hidden, access, active: p.active || Object.keys(p.files || {})[0] };
  } catch { return p; }
}
export async function decodeShare(text) {
  const bytes = await pipe(fromB64url(text), new DecompressionStream("deflate-raw"));
  const o = JSON.parse(new TextDecoder().decode(bytes));
  if (!o || o.v !== 1 || typeof o.f !== "object") throw new Error("bad link");
  const files = {};
  for (const [p, t] of Object.entries(o.f)) {
    const clean = cleanPath(p);
    if (clean && typeof t === "string") files[clean] = t;
  }
  if (!Object.keys(files).length) throw new Error("empty");
  const lang = ["java", "c", "py", "sql"].includes(o.l) ? o.l : langOfFiles(files) || "java";
  const hidden = Array.isArray(o.h) ? o.h.map(cleanPath).filter(p => p && p in files) : [];
  const access = cleanAccess(o.x && typeof o.x === "object" ? o.x : {}, files);
  for (const p of Object.keys(access)) if (!hidden.includes(p)) delete access[p];   // only hidden files are restricted
  return { name: String(o.n || "").slice(0, 80), files, active: o.a, lang, release: Number.isInteger(o.r) ? o.r : null, hidden, access };
}

// ---------- paths ----------

// a project path such as com/example/Main.java, or null if it cannot be one
export function cleanPath(p) {
  const s = String(p || "").replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "").trim();
  if (!s || s.length > 200) return null;
  const parts = s.split("/");
  if (parts.some(x => !x || x === "." || x === ".." || /[\u0000-\u001f<>:"|?*]/.test(x) || x !== x.trim())) return null;
  return s;
}

// ---------- zip import ----------

// The entries of a zip file: [{name, bytes}] (stored and deflated entries; folders left out).
export async function readZip(buffer) {
  const bytes = new Uint8Array(buffer), dv = new DataView(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("not a zip file");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const utf8 = new TextDecoder("utf-8"), out = [];
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("bad central directory");
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), size = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = utf8.decode(bytes.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/") || size > 4 << 20) { if (!name.endsWith("/")) out.push({ name, bytes: null }); continue; }
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const raw = bytes.subarray(start, start + csize);
    let data = null;
    if (method === 0) data = raw;
    else if (method === 8) { try { data = await pipe(raw, new DecompressionStream("deflate-raw")); } catch { data = null; } }
    out.push({ name, bytes: data });
  }
  return out;
}

const SKIP_DIR = /^(?:\..*|__MACOSX|__pycache__|venv|bin|out|target|build|node_modules)$/;
const SKIP_EXT = /\.(?:class|jar|war|o|obj|a|so|dll|exe|wasm|zip|gz|png|jpe?g|gif|bmp|ico|pdf|docx?|xlsx?|pptx?|pyc)$/i;
const MAX_FILE = 512 * 1024, MAX_FILES = 300;
const MAX_NOTEBOOK = 2 * 1024 * 1024;   // a Jupyter notebook keeps its outputs (figures) in the file

// [{name, bytes}] -> {files: {path: text}, skipped}: text files only, the build output and IDE
// settings left out, the common top folder and an Eclipse/Maven source folder (src/,
// src/main/java/) taken away so that folders are the Java packages.
export function filesFromEntries(entries) {
  const dec = new TextDecoder("utf-8", { fatal: true });
  let skipped = 0;
  const kept = [];
  for (const e of entries) {
    const path = cleanPath(e.name);
    const parts = path ? path.split("/") : [];
    if (!path || !e.bytes || e.bytes.length > (/\.ipynb$/i.test(path) ? MAX_NOTEBOOK : MAX_FILE) || parts.slice(0, -1).some(d => SKIP_DIR.test(d)) || /^\./.test(parts[parts.length - 1]) || SKIP_EXT.test(path)) { skipped++; continue; }
    let text;
    try { text = dec.decode(e.bytes); } catch { skipped++; continue; }
    if (text.includes("\u0000")) { skipped++; continue; }
    kept.push([path, text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")]);
  }
  if (kept.length > MAX_FILES) { skipped += kept.length - MAX_FILES; kept.length = MAX_FILES; }
  let paths = kept.map(k => k[0]);
  const dir = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "");
  // Java: the folder above the packages, from each file's package line (a project folder, src/,
  // src/main/java/...), taken away when every Java file agrees on it
  const prefixes = new Set();
  kept.forEach(([path, text]) => {
    if (!/\.java$/i.test(path)) return;
    const m = /^\s*package\s+([\w.]+)\s*;/m.exec(text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));
    const want = m ? m[1].replace(/\./g, "/") + "/" : "";
    const d = dir(path);
    prefixes.add(d.endsWith(want) ? d.slice(0, d.length - want.length) : null);
  });
  let prefix = prefixes.size === 1 ? [...prefixes][0] : null;
  if (prefix === null && !prefixes.size) {
    // no Java: one top folder around everything (the zip of a project folder), then src/
    const first = paths[0]?.split("/")[0];
    if (first && paths.every(p => p.startsWith(first + "/"))) paths = paths.map(p => p.slice(first.length + 1));
    const code = paths.filter(p => /\.[ch]$/i.test(p));
    prefix = code.length && code.every(p => p.startsWith("src/")) ? "src/" : "";
  }
  if (prefix) paths = paths.map(p => (p.startsWith(prefix) ? p.slice(prefix.length) : p));
  const files = {};
  kept.forEach(([, text], i) => { files[paths[i]] = text; });
  return { files, skipped };
}
