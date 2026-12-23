// Compiled programs handed from an embedded terminal to a compu.tr tab (embed.js data-program).
// The frame's own storage is partitioned under the site around it, and the IDE's tab (COOP
// same-origin) cannot keep a link to the frame that opened it, so the frame opens /embed/handoff (a
// compu.tr page with no COOP, a tab of its own) and posts it the bytes; that page keeps them here, in
// compu.tr's own IndexedDB, under a random id, and goes on to the IDE with ?prog=<id>. They are kept
// for a week (the tab may be reloaded), then dropped.
const DB = "computr-handoff", STORE = "programs", WEEK = 7 * 864e5;

// the database; one without its store (made by something else) gets it in a new version
function open(version) {
  return new Promise((resolve, reject) => {
    const r = version ? indexedDB.open(DB, version) : indexedDB.open(DB);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
    r.onsuccess = () => {
      const db = r.result;
      if (db.objectStoreNames.contains(STORE)) { resolve(db); return; }
      const v = db.version + 1;
      db.close();
      open(v).then(resolve, reject);
    };
    r.onerror = () => reject(r.error);
  });
}
function tx(db, mode, f) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode), s = t.objectStore(STORE);
    let out;
    Promise.resolve(f(s)).then((x) => { out = x; });
    t.oncomplete = () => resolve(out);
    t.onerror = t.onabort = () => reject(t.error);
  });
}
const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

// programs: {name: ArrayBuffer}; the id they are kept under
export async function keep(programs) {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
  const db = await open();
  try {
    await tx(db, "readwrite", async (s) => {
      // old ones go
      const keys = await req(s.getAllKeys()), vals = await req(s.getAll());
      keys.forEach((k, i) => { if (!(vals[i]?.time > Date.now() - WEEK)) s.delete(k); });
      s.put({ time: Date.now(), programs }, id);
    });
  } finally { db.close(); }
  return id;
}
// {name: Uint8Array} kept under id, or null
export async function take(id) {
  if (!/^[0-9a-f]{24}$/.test(id || "")) return null;
  const db = await open();
  try {
    const v = await tx(db, "readonly", (s) => req(s.get(id)));
    if (!v || !(v.time > Date.now() - WEEK) || !v.programs) return null;
    const out = {};
    for (const [n, b] of Object.entries(v.programs)) if (b instanceof ArrayBuffer) out[n] = new Uint8Array(b);
    return out;
  } finally { db.close(); }
}

// ---------- programs in a link (#x=...) ----------
// The link itself can carry the programs: a page that sends COOP same-origin (one that isolates its own
// embeds) cuts the frame off from the tab it opens, so /embed/handoff gets nothing from it. The
// format (v1): a 4-byte length (little-endian), the JSON {"v":1,"p":[[name, size], ...]} and the
// programs' bytes one after the other; deflate-raw, then base64url (as share links: files.js).
const MAX_PROGRAMS = 8, MAX_PROGRAM = 64 << 20, MAX_ALL = 128 << 20;
const NAME = /^(?!.*(?:^|\/)\.\.?(?:\/|$))[\w.+-]+(?:\/[\w.+-]+)*$/;
const isWasm = (b) => b.length > 8 && b[0] === 0 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d;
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
// programs: {name: Uint8Array} -> the text after "#x="
export async function packPrograms(programs) {
  const list = Object.entries(programs).slice(0, MAX_PROGRAMS);
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, p: list.map(([n, b]) => [n, b.length]) }));
  const all = new Uint8Array(4 + head.length + list.reduce((s, [, b]) => s + b.length, 0));
  new DataView(all.buffer).setUint32(0, head.length, true);
  all.set(head, 4);
  let at = 4 + head.length;
  for (const [, b] of list) { all.set(b, at); at += b.length; }
  const packed = new Uint8Array(await new Response(new Blob([all]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  return toB64url(packed);
}
// the text after "#x=" -> {name: Uint8Array} (WebAssembly files with a clean name, at most 8), or null
export async function unpackPrograms(text) {
  try {
    // inflated as it comes, and no further than the limit (a small link cannot make a huge thing)
    const reader = new Blob([fromB64url(text)]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    const parts = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_ALL + 65536) { reader.cancel(); return null; }
      parts.push(value);
    }
    const all = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { all.set(p, at); at += p.length; }
    const hl = new DataView(all.buffer).getUint32(0, true);
    if (hl > 65536 || 4 + hl > size) return null;
    const head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + hl)));
    if (!head || head.v !== 1 || !Array.isArray(head.p)) return null;
    const out = {};
    at = 4 + hl;
    for (const [name, len] of head.p.slice(0, MAX_PROGRAMS)) {
      if (!Number.isInteger(len) || len < 0 || at + len > size) return null;
      const b = all.slice(at, at + len);
      at += len;
      if (typeof name === "string" && name.length <= 100 && NAME.test(name) && len <= MAX_PROGRAM && isWasm(b)) out[name] = b;
    }
    return Object.keys(out).length ? out : null;
  } catch { return null; }
}
