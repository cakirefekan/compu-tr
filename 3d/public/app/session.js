// 3d.compu.tr: the project this tab has open: opening, saving, two tabs, links (the full tool only; a
// lesson's frame keeps nothing). The store itself is store.js, what the reader sees of this is project.js.
//
// What is open is of one kind:
//   own        kept here, and this tab holds its lock: the only kind that is ever written
//   fresh      a blank page nobody has drawn on yet: nothing is kept of it
//   link       a shared model, only looked at           cut     one that could not be read whole
//   elsewhere  open in another tab                      taken   it was ours, another tab has taken it
// The first change to anything but "own" makes it a project of its own (adopt), so nothing drawn is ever
// lost and nothing that was there is ever replaced. The address says what is open: ?p=<id>, or #x= (a link).
//
// A closing tab: IndexedDB may not finish, so what differs from the last save is also written to
// localStorage at once ("compu3d:pending:<id>") and laid on top at the next start.
import * as SC from "./scene.js";
import { isScale } from "./make.js";
import { partsOf, textOf, diffText, applyDiff, newProjectId } from "./store.js";

const PEND = "compu3d:pending:", OLD = "compu3d:scene", MOVED = "compu3d:moved", PEND_MAX = 4.8e6;   // (letters: a browser keeps about five million; with less room left, the reader is asked)
const SAVE_AFTER = 300, RETRY = 15e3, THUMB_EVERY = 60e3;
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del: (k) => { try { localStorage.removeItem(k); } catch { } } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : setTimeout(f, 0));
const guid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : newProjectId() + newProjectId());

// the scene in a file or a link, or null when it is none: a list "objects", empty or with one thing that can be read
export function sceneIn(j) {
  const s = j && j.scene && typeof j.scene === "object" ? j.scene : j;
  if (!s || typeof s !== "object" || !Array.isArray(s.objects)) return null;
  return !s.objects.length || SC.parseReport(s).read > 0 ? s : null;
}
// a payload whose scene knows its project's name (and has an id for good: the files that go out name things by it)
function named(payload, name, fresh) {
  const s = payload.scene, doc = s.doc && typeof s.doc === "object" ? s.doc : {}, p = doc.project && typeof doc.project === "object" ? doc.project : {};
  return { ...payload, scene: { ...s, doc: { ...doc, project: { ...p, guid: (!fresh && p.guid) || guid(), name } } } };
}
const lessonless = ({ scene }) => ({ scene });

// words: {untitled, mine, copy, shared, newer...}; payload(): what is open, as it is kept; use(payload): show it;
// blank(): a new page's payload; dropLesson(): the task and its tools go
export function createSession({ ed, store, words, payload, use, blank, dropLesson, download, askLost }) {
  const tab = newProjectId(), heard = [], talks = typeof BroadcastChannel === "function" ? new BroadcastChannel("compu3d") : null;
  let cur = { id: "", kind: "fresh", rev: 0, name: "" }, release = null;
  let seq = 0, savedSeq = 0, state = "", at = 0, timer = 0, viewTimer = 0, dirtyAt = 0, running = null;
  let base = null, flight = null, raw = null;   // the pieces of what is stored; of the save on its way
  let healedIn = false, pendSeq = -1, loading = false, thumbAt = 0, home = "", note = null, broken = null, reloading = false;
  const tell = () => heard.forEach(f => { try { f(info()); } catch (e) { console.error(e); } });
  const docProject = () => (ed.scene.doc && ed.scene.doc.project) || {};
  const nameNow = () => { const n = docProject().name; return (typeof n === "string" && n.trim() && n !== cur.notName ? n.trim() : cur.name) || words.untitled; };
  const dirty = () => seq !== savedSeq;
  const info = () => ({ id: cur.id, name: nameNow(), kind: cur.kind, state, at, note, lesson: !!cur.lesson, home, came: cur.came || "", storage: store.kind });
  function setState(s) { state = s; tell(); }
  function say(key, vars) { note = key ? { key, vars } : null; tell(); }
  // the name written into the open scene without a step to undo
  function quietName(name) { ed.scene.doc = { ...(ed.scene.doc || {}), project: SC.docValue("project", { ...docProject(), name }) }; ed.emit("doc", "project"); }

  // ---------- one tab writes ----------
  function lock(id, opt) {
    if (!navigator.locks) return Promise.resolve(() => { });
    return new Promise((done) => {
      navigator.locks.request("compu3d:" + id, opt, (l) => (l ? new Promise(r => done(r)) : done(null))).catch((e) => { if (e && e.name === "AbortError") lost(id); else done(() => { }); });
    });
  }
  // (a page being reloaded lets go of its lock a moment after the new one asks)
  async function hold(id, wait = 0) {
    for (let t = 0; ; t += 80) { const r = await lock(id, { ifAvailable: true }); if (r || t >= wait) return r; await sleep(80); }
  }
  function letGo() { release?.(); release = null; }
  function lost(id) { if (cur.id === id && cur.kind === "own") { release = null; cur.kind = "taken"; clearTimeout(timer); setState(""); } }
  const waits = [];
  const answer = (test, ms) => new Promise(r => { const w = { test, r }; waits.push(w); setTimeout(() => r(null), ms); });
  if (talks) talks.onmessage = async ({ data: m }) => {
    if (!m || m.from === tab) return;
    waits.filter(w => w.test(m)).forEach(w => w.r(m));
    if (m.t === "take" && m.id === cur.id && cur.kind === "own") {
      await flush();
      const ok = !dirty() && cur.id === m.id;
      if (ok) { cur.kind = "taken"; letGo(); setState(""); }
      talks.postMessage({ t: "given", id: m.id, ok, from: tab });
    }
    if (m.t === "rename" && m.id === cur.id && cur.kind === "own") rename(m.name);
    if (m.t === "list") tell();
  };
  const listChanged = () => talks?.postMessage({ t: "list", from: tab });

  // ---------- saving ----------
  // something in the scene has changed (ui.js onChange)
  function touch() {
    if (loading) return;
    if (!dirty()) dirtyAt = Date.now();
    seq++;
    if (cur.kind !== "own") adopt();
    else if (state === "saved") setState("saving");   // (what is drawn now is not kept yet)
    schedule();
  }
  // walls that had lost their openings were cut again as the scene was opened (editor.js healHosts): what this tab
  // keeps is written again, so that the copy stored is healed too (not a step: no undo; a link or another tab's
  // project is only shown)
  function healed() {
    if (loading) { healedIn = true; return; }
    if (cur.kind === "own") touch();
  }
  // a project of its own from here on: the id at once, so that even a tab closed now leaves it to be found
  function adopt() {
    const k = cur.kind, copy = k === "elsewhere" || k === "taken" || k === "cut", was = nameNow(), id = k === "fresh" && cur.id ? cur.id : newProjectId();
    cur = { ...cur, id, kind: "own", rev: 0, came: k === "fresh" ? "" : k, name: copy ? was + " " + words.copy : k === "fresh" ? (docProject().name || words.untitled) : was, notName: copy ? was : undefined };
    base = raw = null; note = null; release = null;
    lock(id, { ifAvailable: true }).then(r => { if (cur.id === id) release = r; else r?.(); });
    opened();
    if (copy) quietName(cur.name);
    if (dirty()) setState("saving"); else tell();
  }
  function opened() { ls.set("compu3d:last", cur.id); ls.set("compu3d:lastat", Date.now()); address("?p=" + cur.id); }
  function schedule(ms = SAVE_AFTER) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // (not under a drag, nor while the finishes are being laid: P3's ed.settling)
      if ((ed.dragging && Date.now() - dirtyAt < 5000) || ed.settling) return schedule();
      idle(() => save());
    }, ms);
  }
  const baseNow = () => { if (!base && raw) { base = partsOf(raw); } raw = null; return base; };
  function save() {
    if (running) return running.then(() => (dirty() && state !== "failed" ? save() : undefined));
    if (cur.kind !== "own" || !dirty()) return Promise.resolve();
    clearTimeout(timer);
    return running = write().finally(() => { running = null; });
  }
  async function write() {
    // (the step's walls cut for their windows first: editor.js cutReady)
    await ed.cutReady?.();
    const c = cur, n = seq; let r;
    if (state !== "failed") setState("saving");
    try {
      const parts = flight = partsOf(payload()), data = { text: textOf(parts), count: parts.ids.length };
      r = c.rev ? await store.save(c.id, data, c.rev, nameNow()) : await store.create(nameNow(), data, { id: c.id });
      // deleted in another tab, while it is still drawn on here: kept again
      if (r.gone) { say("gone"); r = await store.create(nameNow(), data, { id: c.id }); }
      if (r.ok) { base = parts; raw = null; c.rev = r.rev; if (r.name) { if (r.name !== nameNow() && docProject().name) quietName(r.name); c.name = r.name; } }
    } catch (e) { console.warn("save: " + (e && e.message)); r = { error: e }; }
    flight = null;
    if (c !== cur) return;
    if (r.ok) {
      savedSeq = Math.max(savedSeq, n); at = Date.now();
      if (!dirty()) { dropPending(c.id); setState("saved"); } else { dirtyAt = Date.now(); schedule(); }
      thumb(); listChanged();
    } else if (r.conflict) {
      // saved by another tab meanwhile (a browser with no locks): this one goes on as a copy
      letGo(); cur.kind = "elsewhere"; adopt(); say("copied"); schedule(0);
    } else { setState("failed"); clearTimeout(timer); timer = setTimeout(save, RETRY); }
  }
  async function flush() { while (running || (cur.kind === "own" && dirty())) { await save(); if (state === "failed") break; } }
  // the picture in the list: not at every save, it draws the view once more
  function thumb() {
    if (document.hidden || Date.now() - thumbAt < THUMB_EVERY) return;
    thumbAt = Date.now(); const id = cur.id;
    idle(() => { if (cur.id !== id || cur.kind !== "own" || ed.dragging) { thumbAt = 0; return; } try { store.setThumb(id, ed.thumbnail(240)).then(listChanged); } catch { } });
  }
  // only looked at from elsewhere: the view alone is kept, the scene is not written again for it
  function viewTouch() {
    if (loading || cur.kind !== "own") return;
    clearTimeout(viewTimer);
    viewTimer = setTimeout(() => { if (cur.kind === "own" && cur.rev && !dirty() && !running) store.saveView(cur.id, cur.rev, SC.toJSON({ unit: ed.scene.unit, objects: [], view: ed.scene.view }).view || null); }, 500);
  }

  // ---------- a tab that closes ----------
  // -> true when nothing would be lost if the tab went now
  function writePending() {
    if (cur.kind !== "own" || (!dirty() && !flight) || pendSeq === seq) return true;
    try {
      const text = diffText(partsOf(payload()), cur.rev ? [baseNow(), flight] : [], { id: cur.id, name: nameNow(), revs: [cur.rev, cur.rev + 1], at: Date.now() });
      if (text.length > PEND_MAX) return false;
      // (the old version's scene, already a project here, gives up its place)
      if (ls.set(PEND + cur.id, text) || (ls.get(MOVED) && (ls.del(OLD), ls.set(PEND + cur.id, text)))) pendSeq = seq;
    } catch (e) { console.warn("pending: " + e.message); }
    return pendSeq === seq;
  }
  function dropPending(id) { pendSeq = -1; ls.del(PEND + id); }
  // what a closed tab left of a project, laid on it (its lock is held by the caller)
  async function recover(id) {
    let d = null; try { d = JSON.parse(ls.get(PEND + id) || "null"); } catch { }
    if (!d) return;
    const p = await store.load(id).catch(() => undefined);
    if (p === undefined) return;               // (it cannot be read now: the difference waits)
    let r = { ok: true };
    if (p ? d.revs.includes(p.rev) : d.whole) {
      const full = applyDiff(p && p.payload, d);
      if (full) r = p ? await store.save(id, full, p.rev, d.name) : await store.create(d.name, full, { id });
    }
    if (r.ok) ls.del(PEND + id);
  }
  async function recoverAll() {
    const ids = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PEND)) ids.push(k.slice(PEND.length)); } } catch { }
    for (const id of ids) { const r = await lock(id, { ifAvailable: true }); if (r) { try { await recover(id); } finally { r(); } } }
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { writePending(); save(); } else back2(); });
  // (a run of walls still being drawn is kept as Escape keeps it)
  window.addEventListener("pagehide", () => { ed.endRun(); writePending(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
  window.addEventListener("beforeunload", (e) => {
    // a change too large to be put aside at once, or a save that failed: asked first, and the save goes on meanwhile
    const kept = writePending();
    if (reloading && kept) return;
    if ((state === "failed" && dirty()) || !kept) { save(); e.preventDefault(); e.returnValue = ""; }
  });
  // back in a tab whose project the other tab has closed since: it is this one's again
  async function back2() {
    if ((cur.kind !== "elsewhere" && cur.kind !== "taken") || dirty()) return;
    const id = cur.id, r = await lock(id, { ifAvailable: true });
    if (!r) return;
    if (cur.id !== id || cur.kind === "own" || dirty()) { r(); return; }
    await reown(id, r);
  }

  // ---------- opening ----------
  function show(p, c) {
    loading = true; clearTimeout(timer); clearTimeout(viewTimer);
    // one that cannot be shown changes nothing: what was open comes back, and is still the one that is written
    let was = null;
    healedIn = false;
    try { was = payload(); ed.setTool("select"); use(p); }
    catch (e) { try { if (was) use(was); } catch { } if (dirty()) schedule(); throw e; }
    finally { loading = false; }
    cur = { rev: 0, name: "", ...c, lesson: !!(p.task || p.check || p.tools) };
    base = null; raw = null; note = null; savedSeq = seq; pendSeq = -1; thumbAt = 0; at = 0;
    const rep = SC.parseReport(p.scene);
    if (rep.skipped > 0) say("cut", { t: rep.total, r: rep.read });
    else if (rep.v > SC.FORMAT) say("newer");
    return rep;
  }
  // before another project comes: this one is safe, or the reader has it as a file
  async function settle() {
    await flush();
    if (state !== "failed" || !dirty()) return true;
    if (!askLost()) return false;
    await saveFile(); savedSeq = seq; return true;
  }
  // a project of this browser. Opened elsewhere it is only shown
  async function openOwn(id) {
    const r = await hold(id, 500);
    let p;
    try { if (r) await recover(id); p = await store.load(id); } catch (e) { console.warn("open: " + (e && e.message)); r?.(); return "unreadable"; }
    if (!p) { r?.(); return "missing"; }
    let rep;
    try {
      const pl = named(p.payload, p.name); if (p.view) pl.scene = { ...pl.scene, view: p.view };
      rep = show(pl, { id, kind: r ? "own" : "elsewhere", rev: p.rev, name: p.name });
    } catch (e) { console.warn("open: " + (e && e.message)); r?.(); return "unreadable"; }
    letGo();
    // (what was cut off is still in the store: it is not saved over)
    if (r && (rep.skipped > 0 || rep.v > SC.FORMAT)) { cur.kind = "cut"; r(); } else { release = r; raw = p.payload; if (r) idle(() => { if (cur.id === id) baseNow(); }); }
    at = p.updated; opened(); setState(cur.kind === "own" ? "saved" : "");
    if (healedIn && cur.kind === "own") touch();
    return "";
  }
  async function reown(id, r) { r(); const why = await openOwn(id); if (why) say(why); }
  async function open(id) {
    if (id === cur.id && cur.kind === "own") return true;
    if (!await settle()) return false;
    const why = await openOwn(id);
    if (why) { say(why); listChanged(); }
    return !why;
  }
  // a file, an example, a version: a project of its own, at once
  async function openPayload(p, { name, lesson, fresh } = {}) {
    // (a file with a thing larger or farther than anything built is refused whole: its numbers are wrong)
    if (!sceneIn(p) || SC.parseReport(p.scene).far || !await settle()) return false;
    const id = newProjectId(), old = cur.kind === "own" ? cur.id : home;
    try { show(named(lesson ? p : lessonless(p), name || (p.scene.doc && p.scene.doc.project && p.scene.doc.project.name) || words.untitled, fresh), { id, kind: "fresh" }); } catch (e) { console.warn("open: " + (e && e.message)); return false; }
    letGo();
    const said = note; home = old; seq++; adopt(); cur.name = nameNow(); note = said;
    await save(); return true;
  }
  async function create(name, scene) {
    if (!await settle()) return false;
    letGo(); home = "";
    show(scene ? { scene } : blank(), { id: newProjectId(), kind: "fresh", name: name || "" });
    address("?p=" + cur.id, { fresh: true }); setState("");
    if (scene || name) touch();
    return true;
  }
  // a shared model: looked at, not kept, until it is wanted or changed
  async function openLink(p, hash) {
    if (!await settle()) return false;
    const from = cur.kind === "own" ? cur.id : home || ls.get("compu3d:last") || "";
    const d = p.scene && p.scene.doc && p.scene.doc.project;
    try { show({ ...p, scene: p.scene || { objects: [] } }, { id: "", kind: "link", name: (d && d.name) || String(p.title || "").slice(0, 120) || words.shared }); } catch (e) { console.warn("open: " + (e && e.message)); say("broken"); return false; }
    letGo(); home = from;
    if (hash) address("#x=" + hash); setState("");
    return true;
  }
  // back from a link to the project that was there before it
  async function goHome() {
    const list = await store.list().catch(() => []), id = list.some(p => p.id === home) ? home : (list.find(p => p.id !== cur.id) || {}).id;
    if (id) return open(id);
    return create();
  }
  // the project another tab has: that tab saves, stops writing and says so; one that does not answer is put off it
  async function takeOver() {
    const id = cur.id;
    if (cur.kind !== "elsewhere" && cur.kind !== "taken") return;
    let r = await lock(id, { ifAvailable: true });
    if (!r) { const said = answer(x => x.t === "given" && x.id === id, 4000); talks?.postMessage({ t: "take", id, from: tab }); const m = await said; if (m && !m.ok) { say("take_fail"); return; } r = await hold(id, 800) || await lock(id, { steal: true }); }
    if (cur.id !== id || !r) { r?.(); return; }
    await reown(id, r);
  }
  async function openCopy(id = cur.id) {
    const x = await store.load(id).catch(() => null);
    if (!x) { say("unreadable"); return false; }
    return openPayload(x.payload, { name: x.name + " " + words.copy, lesson: true, fresh: true });
  }
  async function openVersion(vid) {
    const v = await store.loadVersion(vid).catch(() => null);
    if (!v) { say("unreadable"); return false; }
    return openPayload(v.payload, { name: nameNow() + " " + words.copy, lesson: true });
  }

  // ---------- a reload of this tab (the language changed: main.js) ----------
  // The project saved first (waited for); what could not be saved is put aside as a closing tab's is, and laid on
  // it again at the start. The lock is let go at once, so that the page that comes takes it back (not "open in
  // another tab"). A save that does not end in a few seconds (a page in the background, its timers held back) is
  // not waited for longer: what it carries is put aside too. -> false when something would be lost: then the page
  // is not reloaded; null when go() says, once the save is done, that it is not wanted any more (the reader picked
  // the language back): nothing is let go
  async function beforeReload(wait = 4000, go = () => true) {
    clearTimeout(viewTimer);
    await Promise.race([flush(), sleep(wait)]);
    if (!go()) return null;
    if (!writePending()) return false;
    reloading = true;
    if (cur.kind === "own") { clearTimeout(timer); letGo(); }
    return true;
  }

  // ---------- the rest of what project.js asks for ----------
  function rename(name, id = cur.id) {
    name = String(name).trim().slice(0, 120); if (!name) return;
    if (id === cur.id && cur.kind !== "elsewhere" && cur.kind !== "taken") { if (name !== nameNow()) { cur.notName = undefined; ed.setDoc("project", { ...docProject(), guid: docProject().guid || guid(), name }); } return; }
    talks?.postMessage({ t: "rename", id, name, from: tab });
    if (id === cur.id) { cur.name = name; quietName(name); }
    return store.rename(id, name).then(() => { listChanged(); tell(); });
  }
  async function duplicate(id) {
    if (id === cur.id) await flush();
    const r = await store.duplicate(id, undefined, (p) => named(p, "", true)); listChanged(); tell(); return r;
  }
  // -> false when it is open in another tab
  async function remove(id) {
    if (id === cur.id && cur.kind === "own") { await flush(); savedSeq = seq; const r = await store.remove(id); if (r.error) return false; dropPending(id); listChanged(); await create(); return true; }
    const r = await lock(id, { ifAvailable: true }); if (!r) return false;
    const x = await store.remove(id); ls.del(PEND + id); r(); listChanged(); tell(); return !x.error;
  }
  // (its walls cut for their windows first: editor.js cutReady)
  async function saveFile() { await ed.cutReady?.(); download(new Blob([JSON.stringify(SC.toJSON(ed.scene), null, 1)], { type: "application/json" })); }
  function address(tail, st = null) {
    const q = new URLSearchParams(location.search); q.delete("p");
    if (tail.startsWith("?p=")) q.set("p", tail.slice(3));
    history.replaceState(st, "", location.pathname + (q.size ? "?" + q : "") + (tail.startsWith("#") ? tail : ""));
  }

  // ---------- the start ----------
  // The one scene of the version before the projects ("compu3d:scene") becomes "Projem". It stays where it was
  // for a while, so that going back to that version loses nothing; changed there since, it comes in again.
  async function moveOld() {
    const text = ls.get(OLD); if (!text) return;
    let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0;
    const mark = text.length.toString(36) + h.toString(36); if (ls.get(MOVED) === mark) return;
    let p = null; try { p = JSON.parse(text); } catch { }
    if (p && p.scene && sceneIn(p) && (p.task || p.scene.objects.length > 1 || (p.scene.objects.length && !isBlank(p.scene)))) {
      // (the id comes from the text: two tabs starting at once make one project)
      const r = await store.create(p.title || words.mine, named(p, p.title || words.mine), { id: "old" + mark });
      if (r.error || (r.ok && !(await store.load("old" + mark).catch(() => null)))) return;
      if (r.ok) ls.set("compu3d:last", "old" + mark);
    }
    ls.set(MOVED, mark);
  }
  const isBlank = (s) => s.objects.length === 1 && isScale(s.objects[0]);
  async function start(link) {
    await moveOld(); await recoverAll();
    if (cur.kind === "own") return;            // (drawn on already, before the store had answered)
    if (link) { if (link.payload && sceneIn(link.payload) && await openLink(link.payload, link.hash)) return; broken = "broken"; }
    const asked = new URLSearchParams(location.search).get("p"), fresh = history.state && history.state.fresh;
    const list = await store.list().catch(() => []);
    // (a browser that crashed forgets which was open, not what was drawn: then the one changed last)
    const last = list[0] && list[0].updated > Number(ls.get("compu3d:lastat") || 0) ? list[0].id : ls.get("compu3d:last");
    let why = "";
    for (const id of fresh && asked ? [asked] : [...new Set([asked, last, ...list.map(p => p.id)])]) {
      if (!id) continue;
      const w = await openOwn(id);
      if (!w) { why = asked && id !== asked && !broken ? "missing" : why === "unreadable" ? why : ""; if (broken || why) say(broken || why); return; }
      if (w === "unreadable") why = w;
    }
    show(blank(), { id: asked && fresh ? asked : newProjectId(), kind: "fresh" });
    if (asked && fresh) address("?p=" + asked, { fresh: true }); else address("");
    if (broken || why || (asked && !fresh)) say(broken || why || "missing"); else tell();
  }

  return {
    start, touch, healed, viewTouch, open, openPayload, openLink, openCopy, openVersion, create, rename, duplicate, remove, saveFile, takeOver, goHome,
    keep() { if (cur.kind !== "own") { seq++; adopt(); return save(); } },
    leaveLesson() { dropLesson(); cur.lesson = false; touch(); tell(); },
    flush, beforeReload, retry: () => save(), dismiss: () => say(null), say,
    list: () => store.list(), versions: (id = cur.id) => (cur.rev || id !== cur.id ? store.versions(id) : Promise.resolve([])),
    onState: (f) => { heard.push(f); f(info()); }, refresh: tell,
    get current() { return info(); }, get dirtyState() { return state; },
  };
}
