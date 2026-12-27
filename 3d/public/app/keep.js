// 3d.compu.tr: what the full tool keeps over a reload of its own (the language changed: the words are read once, at
// the start). The reader's place goes into one small record in this tab's sessionStorage just before the reload and
// comes back after it, once the project is open again; only a short flash remains. A frame in another page
// (/embed/) has its language from that page and never reads or writes this.
//   put(storage, {project, lang, state, history, scene}, {now, max})
//                                        -> {ok, size, undo, redo}: the record written (the undo and redo steps kept)
//   take(storage, {now, maxAge})         -> the record, or null (none, another version, too old, broken); it is gone after
//   belongs(record, current)             -> is it the open project's? ({id, kind} of session.current)
//   packHistory(h, scene, o) / unpackHistory(p, scene, o)
//                                        the editor's steps (ed.historyScenes) by what differs from the scene that is
//                                        open: the project is saved before the reload and opened again after it, so a
//                                        thing as it is now is named by its id alone; any other is kept once
// The record: {v, at, project: {id, kind}, lang, state: {...}}; state is what ui.js gives (the view, the selection,
// the tool, the panel...), history ({heads, things, meshes, images, undo, redo}) and had ({undo, redo}: the steps
// there were, for the reader to be told when fewer came back). Anything in it that is not there any more is passed over.
export const KEY = "compu3d:keep", VERSION = 2;
export const MAX = 1.5e6;        // letters: the record stays well under what a tab's sessionStorage holds
export const MAX_AGE = 30e3;     // ms: a reload, a large project read again; an older record is not this reload's
export const STEPS = 50;         // undo (and redo) steps at most

// The steps' scenes share almost every thing, with each other and with the scene that is open (a house of a few
// thousand things, of which one step changes a wall). The steps are the editor's own scenes (ed.historyScenes), not
// the saved form: nothing is turned into a file and read back again, step by step (that took seconds for 50 steps of
// a large house). A step is the list of its pieces, in their order: the scene's own fields first (a place in
// heads), then its things; a thing is its id when it is the same as in the open scene (a string), else a place in
// things, where each other thing is kept once. A shape (a mesh) is kept once, in meshes, however many things and
// steps have it (the editor never changes a mesh in place: the same mesh is the same shape); so is a picture.
//   packHistory(h, scene, {meshOut})            meshOut(mesh) -> a plain value (main.js: the mesh's JSON)
//   unpackHistory(p, scene, {meshIn, clone})    meshIn(value) -> a mesh or null (checked); clone(thing) -> its copy
const same = (m) => m;
export function packHistory(h, scene = null, { meshOut = same } = {}) {
  const heads = [], things = [], meshes = [], images = [];
  const headAt = new Map(), thingAt = new Map(), meshAt = new Map(), imageAt = new Map(), imageKey = new Map(), seen = new WeakMap();
  let n = 0;
  const imageId = (x) => { let i = imageKey.get(x); if (i == null) { i = imageKey.size; imageKey.set(x, i); } return i; };
  const pool = (list, at, x, k) => { let i = at.get(k); if (i == null) { i = list.length; list.push(x); at.set(k, i); } return i; };
  // a thing's key: its shape (by which mesh it is), its picture, the rest of its fields as they are written
  const keyOf = (o) => { let m = seen.get(o.mesh); if (m == null) { m = n++; seen.set(o.mesh, m); } const { mesh, image, ...rest } = o; return m + "|" + (image ? imageId(image) : "") + "|" + JSON.stringify(rest); };
  const now = new Map();
  for (const o of scene?.objects || []) if (o && typeof o.id === "string" && o.mesh) now.set(o.id, keyOf(o));
  const thing = (o) => {
    const k = keyOf(o);
    if (now.get(o.id) === k) return o.id;
    let i = thingAt.get(k);
    if (i == null) {
      const { mesh, image, ...rest } = o, m = pool(meshes, meshAt, null, mesh);
      if (meshes[m] === null) meshes[m] = meshOut(mesh);
      i = things.length; things.push({ o: rest, m, ...(image ? { i: pool(images, imageAt, image, image) } : {}) }); thingAt.set(k, i);
    }
    return i;
  };
  const one = (s) => { const { objects = [], ...rest } = s || {}; return [pool(heads, headAt, rest, JSON.stringify(rest)), ...objects.map(thing)]; };
  const undo = (h?.undo || []).map(one), redo = (h?.redo || []).map(one);
  return { heads, things, meshes, images, undo, redo };
}
const copy = (x) => (typeof structuredClone === "function" ? structuredClone(x) : JSON.parse(JSON.stringify(x)));
const v3 = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
export function unpackHistory(p, scene = null, { meshIn = same, clone = (o) => ({ ...o, pos: o.pos.slice(), rot: o.rot.slice() }) } = {}) {
  if (!p || !Array.isArray(p.heads) || !Array.isArray(p.things) || !Array.isArray(p.meshes)) return null;
  const now = new Map((scene?.objects || []).filter(o => o && typeof o.id === "string").map(o => [o.id, o]));
  const images = Array.isArray(p.images) ? p.images : [];
  // each kept thing made once (its shape read once, and shared by all the things that have it); a broken one is null
  const meshes = new Map(), made = new Map();
  const meshOf = (i) => { if (!meshes.has(i)) { let m = null; try { m = Number.isInteger(i) && i >= 0 && i < p.meshes.length ? meshIn(p.meshes[i]) : null; } catch { m = null; } meshes.set(i, m); } return meshes.get(i); };
  const thingAt = (i) => {
    if (made.has(i)) return made.get(i);
    let o = null;
    const t = Number.isInteger(i) && i >= 0 && i < p.things.length ? p.things[i] : null, x = t && t.o;
    if (x && typeof x === "object" && typeof x.id === "string" && typeof x.kind === "string" && v3(x.pos) && v3(x.rot)) {
      const mesh = meshOf(t.m), image = t.i == null ? undefined : images[t.i];
      if (mesh && (t.i == null || typeof image === "string")) o = { ...copy(x), mesh, ...(image ? { image } : {}) };
    }
    made.set(i, o);
    return o;
  };
  const head = (i) => (Number.isInteger(i) && i >= 0 && i < p.heads.length && p.heads[i] && typeof p.heads[i] === "object" ? p.heads[i] : null);
  // (a step with a piece that is not there is left out whole; each step's things its own copies)
  const one = (l) => {
    if (!Array.isArray(l) || !l.length || !head(l[0])) return null;
    const objects = [];
    for (const i of l.slice(1)) { const o = typeof i === "string" ? now.get(i) : thingAt(i); if (!o) return null; objects.push(clone(o)); }
    return { ...copy(head(l[0])), objects };
  };
  const list = (x) => (Array.isArray(x) ? x.map(one).filter(Boolean) : []);
  return { undo: list(p.undo), redo: list(p.redo) };
}

// the record, with as many of the last steps as fit (both lists end with the step nearest to now, as the editor's
// stacks): the redo steps go first, then the oldest undo steps; the most that fit is looked for by halves.
// Too large even with none, or the storage refuses it: nothing is written (the reload loses only what it lost before)
export function put(storage, { project, lang, state, history, scene = null }, { now = Date.now(), max = MAX, pack = {} } = {}) {
  const had = { undo: history?.undo?.length || 0, redo: history?.redo?.length || 0 };
  const U = Math.min(STEPS, had.undo), R = Math.min(STEPS, had.redo);
  // k steps kept: the undo steps first (the nearest), then the redo steps
  const text = (k) => {
    const u = Math.min(U, k), r = Math.max(0, k - U);
    try {
      const h = u || r ? packHistory({ undo: history.undo.slice(history.undo.length - u), redo: history.redo.slice(history.redo.length - r) }, scene, pack) : null;
      return { u, r, t: JSON.stringify({ v: VERSION, at: now, project, lang, state: { ...state, history: h, had } }) };
    } catch { return { u, r, t: null }; }
  };
  const fits = (x) => x.t && x.t.length <= max;
  let best = text(U + R);
  if (!fits(best)) {
    let lo = 0, hi = U + R - 1; best = null;
    while (lo <= hi) { const k = (lo + hi) >> 1, x = text(k); if (fits(x)) { best = x; lo = k + 1; } else hi = k - 1; }
  }
  while (best && fits(best)) {
    try { storage.setItem(KEY, best.t); return { ok: true, size: best.t.length, undo: best.u, redo: best.r }; } catch { /* full: fewer steps */ }
    const k = best.u + best.r;
    best = k ? text(Math.floor(k / 2)) : null;
  }
  try { storage.removeItem(KEY); } catch { /* none */ }
  return { ok: false, size: best && best.t ? best.t.length : 0, undo: 0, redo: 0 };
}

export function take(storage, { now = Date.now(), maxAge = MAX_AGE } = {}) {
  let text = null;
  try { text = storage.getItem(KEY); storage.removeItem(KEY); } catch { return null; }
  if (!text) return null;
  let d = null; try { d = JSON.parse(text); } catch { return null; }
  if (!d || typeof d !== "object" || d.v !== VERSION || !Number.isFinite(d.at) || now - d.at > maxAge || d.at - now > 5e3) return null;
  if (!d.project || typeof d.project !== "object" || !d.state || typeof d.state !== "object") return null;
  return d;
}

// a project kept here by its id; a blank page nobody drew on and a shared link (#x=, still in the address) have none
// that lasts: they are the same kind again
export function belongs(d, cur) {
  if (!d || !cur) return false;
  const k = d.project.kind;
  if (k === "fresh" || k === "link") return cur.kind === k;
  return !!d.project.id && d.project.id === cur.id;
}
