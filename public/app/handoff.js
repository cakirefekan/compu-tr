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
