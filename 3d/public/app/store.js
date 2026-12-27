// 3d.compu.tr: the projects kept in this browser. No DOM here: which project a tab has open, when it is
// saved and what the reader sees of it is session.js.
//   projects {id, name, created, updated, count, thumb, rev, view}
//   scenes   {id, blob}                                      the payload {scene, task, ...} as JSON, gzipped
//   versions {id, project, rev, at, kept, reason, count, blob}   how it was: every ten minutes of change, KEEP of them
//            (at: when that state was saved, kept: when it was put by)
// IndexedDB; without it localStorage (small, but it lasts); without either nothing lasts, and a save says so.
// rev goes up by one at each save. A save names the rev it knows: one made meanwhile elsewhere is never
// overwritten, it answers {conflict}. Every write is one transaction: all of it or nothing.
//   -> {ok, rev} | {conflict} (saved elsewhere) | {gone} (deleted elsewhere) | {error}
export const KEEP = 20, EVERY = 10 * 60e3;
const TABLES = ["projects", "scenes", "versions"], OPEN_WAIT = 8000;
export const newProjectId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- the payload as text ----------
const zips = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";
async function zip(text) {
  if (!zips()) return text;
  return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
}
async function unzip(blob) {
  if (typeof blob === "string") return blob;
  return new Response(new Blob([blob]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
// A payload in pieces, each already JSON: one thing's text is made once, both for the save and for telling
// what has changed since the last one.
export function partsOf(payload) {
  const { scene, ...outer } = payload, { objects, defs, ...rest } = scene;
  return { ids: objects.map(o => o.id), objs: new Map(objects.map(o => [o.id, JSON.stringify(o)])), defs: new Map(Object.entries(defs || {}).map(([k, m]) => [k, JSON.stringify(m)])), scene: JSON.stringify(rest), outer: JSON.stringify(outer) };
}
const joined = (a, b) => (a === "{}" ? "{" + b + "}" : a.slice(0, -1) + "," + b + "}");
export function textOf(p) {
  const defs = [...p.defs].map(([k, s]) => JSON.stringify(k) + ":" + s).join(",");
  return joined(p.outer, '"scene":' + joined(p.scene, '"objects":[' + p.ids.map(id => p.objs.get(id)).join(",") + "]" + (defs ? ',"defs":{' + defs + "}" : "")));
}
// What a closing tab leaves (localStorage: written at once, but small): the things that differ from any of
// bases, and the order of all. bases: what is stored, and what is on its way there; so the difference is
// right on top of either. With no base it is the whole project.
export function diffText(p, bases, head) {
  const from = bases.filter(Boolean), other = (kind, k, s) => !from.length || from.some(b => b[kind].get(k) !== s);
  const objs = p.ids.filter(id => other("objs", id, p.objs.get(id))).map(id => p.objs.get(id));
  const defs = [...p.defs].filter(([k, s]) => other("defs", k, s)).map(([k, s]) => JSON.stringify(k) + ":" + s);
  return joined(JSON.stringify({ ...head, whole: !from.length, order: p.ids, defOrder: [...p.defs.keys()] }), `"outer":${p.outer},"rest":${p.scene},"objects":[${objs.join(",")}],"defs":{${defs.join(",")}}`);
}
// the difference d on top of the payload -> the project as the tab left it; null when it does not fit
export function applyDiff(payload, d) {
  const was = d.whole ? {} : (payload && payload.scene) || null;
  if (!was || !Array.isArray(d.order) || !Array.isArray(d.objects)) return null;
  const objs = new Map((was.objects || []).map(o => [o.id, o])); d.objects.forEach(o => objs.set(o.id, o));
  const defs = { ...(was.defs || {}), ...(d.defs || {}) };
  if (!d.order.every(id => objs.has(id)) || !(d.defOrder || []).every(k => k in defs)) return null;
  return { ...d.outer, scene: { ...d.rest, objects: d.order.map(id => objs.get(id)), ...(d.defOrder && d.defOrder.length ? { defs: Object.fromEntries(d.defOrder.map(k => [k, defs[k]])) } : {}) } };
}

// ---------- where it is kept: tx(mode, f({get, put, del, all})), one transaction each ----------
const asked = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function idbBackend(idb) {
  let opening = null;
  function open() {
    return opening ||= new Promise((ok, no) => {
      const r = idb.open("compu3d", 1);
      r.onupgradeneeded = () => { for (const n of TABLES) if (!r.result.objectStoreNames.contains(n)) { const t = r.result.createObjectStore(n, { keyPath: "id" }); if (n === "versions") t.createIndex("project", "project"); } };
      r.onsuccess = () => { const db = r.result; db.onclose = () => { opening = null; }; db.onversionchange = () => { db.close(); opening = null; }; ok(db); };
      r.onerror = () => { opening = null; no(r.error); };
    });
  }
  return {
    kind: "idb", open,
    async tx(mode, f) {
      const db = await open();
      let t;
      // (strict: on the disk, not only on its way there, when a save says it is done)
      try { t = db.transaction(TABLES, mode, mode === "readwrite" ? { durability: "strict" } : undefined); } catch (e) { opening = null; throw e; }
      const done = new Promise((ok, no) => { t.oncomplete = () => ok(); t.onabort = () => no(t.error || new Error("abort")); });
      done.catch(() => { });
      let out;
      try {
        out = await f({ get: (n, id) => asked(t.objectStore(n).get(id)), put: (n, x) => asked(t.objectStore(n).put(x)), del: (n, id) => asked(t.objectStore(n).delete(id)),
          all: (n, project) => asked(project ? t.objectStore(n).index("project").getAll(project) : t.objectStore(n).getAll()) });
      } catch (e) { try { t.abort(); } catch { } throw e; }
      await done;
      return out;
    },
  };
}
// one after another, written together at the end; put back when a write fails (kv: localStorage's four)
function kvBackend(kv, kind) {
  const P = "compu3d:db:", key = (n, id) => P + n + ":" + id;
  let last = Promise.resolve();
  const run = async (f) => {
    const wrote = new Map(), read = (k) => { const s = wrote.has(k) ? wrote.get(k) : kv.getItem(k); return s == null ? undefined : JSON.parse(s); };
    const out = await f({
      get: async (n, id) => read(key(n, id)), put: async (n, x) => { wrote.set(key(n, x.id), JSON.stringify(x)); }, del: async (n, id) => { wrote.set(key(n, id), null); },
      all: async (n, project) => { const ks = new Set(wrote.keys()); for (let i = 0; i < kv.length; i++) ks.add(kv.key(i)); return [...ks].filter(k => k.startsWith(P + n + ":")).map(read).filter(x => x && (!project || x.project === project)); },
    });
    const was = new Map([...wrote.keys()].map(k => [k, kv.getItem(k)]));
    const lay = (m) => { for (const [k, s] of m) if (s == null) kv.removeItem(k); for (const [k, s] of m) if (s != null) kv.setItem(k, s); };
    try { lay(wrote); } catch (e) { for (const k of was.keys()) kv.removeItem(k); try { lay(was); } catch { } throw e; }
    return out;
  };
  return { kind, open: async () => { }, tx: (mode, f) => { const p = last.then(() => run(f)); last = p.catch(() => { }); return p; } };
}
// for the tests, and for a browser that lets nothing be kept (write: false, every save fails)
export function memoryKV(write = true) {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { if (!write) throw new Error("no storage"); m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
}
async function pickBackend() {
  try {
    const b = idbBackend(globalThis.indexedDB);
    await Promise.race([b.open(), new Promise((_, no) => setTimeout(() => no(new Error("slow")), OPEN_WAIT))]);
    return b;
  } catch (e) { console.warn("store: no IndexedDB (" + (e && e.message) + ")"); }
  try { const l = globalThis.localStorage; l.setItem("compu3d:try", "1"); l.removeItem("compu3d:try"); return kvBackend(l, "local"); } catch { }
  return kvBackend(memoryKV(false), "none");
}

// ---------- the store ----------
// kv: instead of the browser's (tests); now: the clock (tests)
export async function openStore({ kv, now = Date.now } = {}) {
  const back = kv ? kvBackend(kv, "local") : await pickBackend(), { tx } = back;
  const packed = async (x) => {
    const text = typeof x.text === "string" ? x.text : JSON.stringify(x);
    return { blob: back.kind === "idb" ? await zip(text) : text, count: x.count ?? (x.scene && Array.isArray(x.scene.objects) ? x.scene.objects.length : 0) };
  };
  const freeName = (name, list) => { const taken = new Set(list.map(p => p.name)); if (!taken.has(name)) return name; for (let i = 2; ; i++) if (!taken.has(name + " " + i)) return name + " " + i; };
  const full = (e) => /quota/i.test((e && e.name) + " " + (e && e.message));
  // a write that fails answers {error}; with no room left the older versions give way first, then it is tried again
  async function write(f, id) {
    try { return await tx("readwrite", f); } catch (e) {
      if (id && full(e)) try { await tx("readwrite", (t) => prune(t, id, 2)); return await tx("readwrite", f); } catch (e2) { e = e2; }
      console.warn("store: " + (e && e.message)); return { error: e || new Error("store") };
    }
  }
  async function prune(t, id, keep = KEEP) { for (const v of (await t.all("versions", id)).sort(newest).slice(keep)) await t.del("versions", v.id); }
  // (by rev, not by date: a clock set back does not shuffle them)
  const newest = (a, b) => b.rev - a.rev || b.at - a.at;
  async function keepVersion(t, p, blob, reason) {
    await t.put("versions", { id: p.id + ":" + p.rev, project: p.id, rev: p.rev, at: p.updated, reason, count: p.count, blob, kept: now() });
    await prune(t, p.id);
  }
  const api = {
    kind: back.kind,
    // the last changed first
    async list() { return (await tx("readonly", (t) => t.all("projects"))).sort((a, b) => b.updated - a.updated); },
    // payload: the object, or {text, count} already written out. The name is made free ("Ev 2")
    async create(name, payload, { id = newProjectId(), view } = {}) {
      const { blob, count } = await packed(payload);
      return write(async (t) => {
        const had = await t.get("projects", id); if (had) return { conflict: true, rev: had.rev };
        const p = { id, name: freeName(name, await t.all("projects")), created: now(), updated: now(), count, thumb: "", rev: 1, view: view || null };
        await t.put("projects", p); await t.put("scenes", { id, blob });
        return { ok: true, id, name: p.name, rev: 1 };
      });
    },
    // -> {payload, ...the project} | null (not there). Throws when it cannot be read
    async load(id) {
      const got = await tx("readonly", async (t) => { const p = await t.get("projects", id), s = await t.get("scenes", id); return p && s ? { ...p, blob: s.blob } : null; });
      if (!got) return null;
      const { blob, ...p } = got;
      return { ...p, payload: JSON.parse(await unzip(blob)) };
    },
    // the first save after ten quiet minutes, or in ten minutes of work, puts by what was there
    async save(id, payload, rev, name) {
      const { blob, count } = await packed(payload);
      return write(async (t) => {
        const p = await t.get("projects", id), old = p && await t.get("scenes", id);
        if (!p) return { gone: true };
        if (p.rev !== rev) return { conflict: true, rev: p.rev };
        const v = (await t.all("versions", id)).sort(newest)[0];
        if (old && p.count > 1 && (!v || Math.abs(now() - v.kept) >= EVERY)) await keepVersion(t, p, old.blob, "auto");
        await t.put("scenes", { id, blob });
        await t.put("projects", { ...p, ...(name ? { name } : {}), count, updated: now(), rev: rev + 1, view: null });
        return { ok: true, rev: rev + 1 };
      }, id);
    },
    // small changes of the project's row; its rev stays (the scene is the same)
    patch: (id, rev, ch) => write(async (t) => { const p = await t.get("projects", id); if (!p) return { gone: true }; if (rev != null && p.rev !== rev) return { conflict: true, rev: p.rev }; await t.put("projects", { ...p, ...ch }); return { ok: true, rev: p.rev }; }),
    saveView: (id, rev, view) => api.patch(id, rev, { view }),
    setThumb: (id, thumb) => api.patch(id, null, { thumb }),
    rename: (id, name) => api.patch(id, null, { name }),
    async duplicate(id, name, change = (p) => p) {
      const x = await api.load(id); if (!x) return { gone: true };
      const r = await api.create(name || x.name, change(x.payload), { view: x.view });
      if (r.ok && x.thumb) await api.setThumb(r.id, x.thumb);
      return r;
    },
    remove: (id) => write(async (t) => { await t.del("projects", id); await t.del("scenes", id); for (const v of await t.all("versions", id)) await t.del("versions", v.id); return { ok: true }; }),
    async versions(id) { return (await tx("readonly", (t) => t.all("versions", id))).sort(newest).map(({ blob, ...v }) => v); },
    addVersion: (id, reason) => write(async (t) => { const p = await t.get("projects", id), s = await t.get("scenes", id); if (!p || !s) return { gone: true }; await keepVersion(t, p, s.blob, reason); return { ok: true }; }),
    async loadVersion(vid) { const v = await tx("readonly", (t) => t.get("versions", vid)); return v ? { ...v, blob: undefined, payload: JSON.parse(await unzip(v.blob)) } : null; },
    // as it was then; what is there now is put by first
    restoreVersion: (id, vid) => write(async (t) => {
      const p = await t.get("projects", id), s = await t.get("scenes", id), v = await t.get("versions", vid);
      if (!p || !s || !v || v.project !== id) return { gone: true };
      await keepVersion(t, p, s.blob, "restore");
      await t.put("scenes", { id, blob: v.blob }); await t.put("projects", { ...p, count: v.count, updated: now(), rev: p.rev + 1, view: null });
      return { ok: true, rev: p.rev + 1 };
    }),
  };
  return api;
}
// the store at once, each call waiting until it is open (the page does not: a browser may take its time)
export function lateStore(opt) {
  let kind = ""; const open = openStore(opt).then(s => { kind = s.kind; return s; });
  return new Proxy({}, { get: (_, k) => (k === "kind" ? kind : (...a) => open.then(s => s[k](...a))) });
}
