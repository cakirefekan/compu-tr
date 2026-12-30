// 3d.compu.tr: the page. At / the full tool (its projects are kept in this browser: session.js, store.js; a
// link with #x= brings a scene, a lesson's task too). At /embed/ the frame that embed.js puts in other sites:
// it gets its scene and task from the page around it (postMessage), says when the task is done,
// and gives its scene back when the page unloads it (at most a few frames stay loaded).
// Frame messages, all with the frame's id:
//   frame -> page: compu3d:ready, compu3d:check {ok, scene (when ok)}, compu3d:busy {busy}, compu3d:state {n, state, thumb},
//                  compu3d:lost (its 3D view's drawing context was taken and has not come back: the page puts it away)
//   page -> frame: compu3d:project {project: {scene, task, check, title, tools}, state?}, compu3d:state-request {n},
//                  compu3d:carry {scene} (the reader's scene from an earlier step: taken while this one is untouched),
//                  compu3d:release (the frame is being put away: its 3D view lets the graphics card's memory go now)
import { createUI, localStore } from "./ui.js";
import * as SC from "./scene.js";
import { pack, unpack } from "./link.js";
import { personObj } from "./make.js";
import { download } from "./export.js";
import * as KP from "./keep.js";
import * as M from "../core/mesh.js";
import * as I from "./i18n-live.js";

const q = new URLSearchParams(location.search);
const embed = location.pathname.startsWith("/embed");
const frameId = q.get("id");
const pick = (x) => (x === "tr" || x === "en" ? x : null);
// (let: the language changes in place, i18n-live.js; ui follows it before anything is drawn again)
let ui = pick(q.get("ui")) || (!embed && pick(localStore("lang"))) || ((navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en");
document.documentElement.lang = ui;
I.initLang(ui);
I.onLangChange((v) => { ui = v; }, { order: I.ORDER.state });
// the reader's place before this tab was reloaded for another language (keep.js); never in a frame in a page
const tabStore = (() => { try { return embed ? null : sessionStorage; } catch { return null; } })();
const kept = tabStore ? KP.take(tabStore) : null;
if (kept) { document.documentElement.classList.add("c3-restoring"); setTimeout(() => document.documentElement.classList.remove("c3-restoring"), 8000); }

function applyTheme(v) {
  const want = v === "light" || v === "dark" ? v : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = want;
  app?.ed.setTheme(want === "dark");
}
let app = null;
applyTheme(pick2(q.get("theme")) || (!embed && localStore("theme")) || "auto");
function pick2(x) { return x === "light" || x === "dark" ? x : null; }
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => applyTheme(pick2(q.get("theme")) || (!embed && localStore("theme")) || "auto"));

// (a frame in a page keeps nothing: it does not load what keeps projects)
const [SS, ST] = embed ? [] : await Promise.all([import("./session.js"), import("./store.js")]);
let session = null;
let project = { scene: null, start: null, task: "", check: "", title: "", tools: null, nav: "" };
let checks = 0;
const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };

app = createUI(document.getElementById("app"), {
  ui, embed,
  get title() { return session ? session.current.name : project.title; },
  onChange: (why) => { changed(why); },
  // a task done: the scene goes with it, for the page's next step (embed.js data-from)
  // (the scene as the step left it: its walls cut for their windows, editor.js cutReady; a later result goes in its place)
  onCheck: (ok) => { const n = ++checks; if (!ok) tell({ type: "compu3d:check", ok }); else app.ed.cutReady().then(() => { if (n === checks) tell({ type: "compu3d:check", ok, scene: SC.toJSON(app.ed.scene) }); }); },
  onShare: share,
  onTheme: (v) => applyTheme(v),
  onLang: (v, back) => switchLang(v, back),
});
applyTheme(pick2(q.get("theme")) || (!embed && localStore("theme")) || "auto");
const ed = app.ed;
// local testing only: the page's scripts can reach the editor
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.compu3dTest = { app, ed, I, lastLang: null };
const names = app.shapeNames();

// ---------- after a change: save, check, the link ----------
let linkTimer = 0;
function changed(why) {
  if (!app) return;
  app.runChecks();
  if (why === "scene") session?.touch();
  else if (why === "healed") session?.healed();
  if (embed && (why === "scene" || why === "export" || why === "healed")) { clearTimeout(linkTimer); linkTimer = setTimeout(updateLink, 250); }
}
// (light: for a link)
function payload(light) {
  const p = { scene: light ? SC.toLinkJSON(ed.scene) : SC.toJSON(ed.scene) };
  // a lesson opened elsewhere keeps where its task starts ("Baştan al")
  if (project.task && project.start) p.start = project.start;
  if (project.task) p.task = project.task;
  if (project.check) p.check = project.check;
  if (project.title) p.title = project.title;
  if (project.tools) p.tools = project.tools;
  if (project.nav) p.nav = project.nav;
  return p;
}
async function updateLink() {
  try { app.setOpenLink(location.origin + "/#x=" + await pack(payload(true))); } catch { }
}
// a link longer than this is cut short by mail and chat programs: then the file is the way
const LINK_MAX = 8000;
async function share() {
  const url = location.origin + "/#x=" + await pack(payload(true)), about = Object.keys((ed.scene.doc && ed.scene.doc.project) || {}).some(k => k !== "guid" && k !== "name");
  if (url.length > LINK_MAX) { app.ctx.shareBox ? app.ctx.shareBox("big") : app.toast(ui === "tr" ? "Bu proje bağlantıya sığmayacak kadar büyük; dosyasını indirip gönderin." : "This project is too large for a link; download its file and send that.", true); return; }
  const said = ui === "tr" ? "Bağlantı kopyalandı." + (about ? " Proje bilgilerini de taşır." : "") : "Link copied." + (about ? " It carries the project information too." : "");
  try { await navigator.clipboard.writeText(url); app.toast(said); }
  catch { app.ctx.shareBox?.("copy", url); }
}

// ---------- another language: changed in place, nothing reloaded (i18n-live.js) ----------
// The choice is kept; a ?ui= in the address would win over it at the next start: the address is changed to it. The
// words on the page are put in again and every part draws itself again, all it holds staying as it is (a video or a
// PDF being made goes on, in the language it was begun in). The time it took is kept for the checks (lastLang).
// Every module follows a change (docs/live-language.md); one that does not yet (I.pending(), a module of features.js
// without `live`) is named in the console and keeps its old words until it is drawn again: the page is not reloaded.
let lastLang = null;
function liveLang(v) {
  localStore("lang", v);
  if (q.has("ui")) { const u = new URL(location.href); u.searchParams.set("ui", v); history.replaceState(history.state, "", u); }
  lastLang = { ...I.setLang(v, { root: document.getElementById("app") }), lang: v, at: Date.now() };
  if (window.compu3dTest) window.compu3dTest.lastLang = lastLang;
}
// The reload, kept only for a 3D view that was lost (again), never for a language: the project is saved first
// (waited for), or put aside as a closing tab's is; the lock is let go for the page that comes. Nothing would be lost, or the reader says to: else the menu goes back.
const sigOf = (j) => { const t = JSON.stringify(j.objects); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return t.length.toString(36) + h.toString(36); };
let switching = false, wanted = "";
// again: the same language, the page reloaded with the reader's place kept all the same (a 3D view that was lost)
async function switchLang(v, back, again = false) {
  // (another pick while the project is being saved: the last one wins, read when the save is done; the language
  // this page has: no reload at all)
  if (switching) { wanted = v; return; }
  if (v === ui && !again) { back(); return; }
  if (!again) { const w = I.pending(); if (w.length) console.warn("language: not yet in place: " + w.join(", ")); liveLang(v); return; }
  if (embed || !session) { localStore("lang", v); location.reload(); return; }
  switching = true; wanted = v;
  let go = true;
  try {
    ed.endRun();
    const r = await session.beforeReload(4000, () => again || wanted !== ui);
    if (r === null) { go = false; localStore("lang", ui); return; }
    if (!r) { go = false; back(); app.toast(ui === "tr" ? "Son değişiklikler kaydedilemedi; sayfa yenilenmedi. Projeyi dosya olarak indirip yeniden deneyin." : "The last changes could not be saved, so the page was not reloaded. Download the project as a file and try again.", true); return; }
    v = wanted;
    localStore("lang", v);
    const cur = session.current;
    // (the editor's own steps, by what differs from the scene that is open; the scene as it is saved is the one
    // opened again: its sign tells the new page that the steps are of it)
    if (tabStore) KP.put(tabStore, { project: { id: cur.id, kind: cur.kind }, lang: v, state: { ...app.keepState(), sig: sigOf(SC.toJSON(ed.scene)), ...(again ? { again: true } : {}) }, history: ed.historyScenes(Infinity), scene: ed.scene }, { pack: { meshOut: M.toJSON } });
    if (q.has("ui")) { const u = new URL(location.href); u.searchParams.set("ui", v); history.replaceState(history.state, "", u); }
  } catch (e) { console.warn("language: " + (e && e.message)); }
  finally { switching = false; if (go) location.reload(); }
}
// after the start: the project is the same one (and the steps are of it): all comes back as it was. Fewer undo
// steps than there were (the record's bound, or a scene that is not the same): the reader is told
async function restoreKept() {
  if (!kept) return;
  try {
    await app.ctx.loading?.catch(() => { });
    if (!KP.belongs(kept, session.current)) return;
    const st = kept.state;
    let n = 0;
    if (st.history && st.sig === sigOf(SC.toJSON(ed.scene))) {
      const h = KP.unpackHistory(st.history, ed.scene, { meshIn: M.fromJSON, clone: SC.cloneObject });
      if (h) { ed.setHistoryScenes(h); n = h.undo.length; }
    }
    document.documentElement.classList.remove("c3-restoring");
    app.restoreState(st);
    const had = st.had && Number.isFinite(st.had.undo) ? st.had.undo : 0;
    // (st.again: the page was reloaded for its 3D view, not for another language)
    const over = st.again ? (ui === "tr" ? "yeniden yüklemeden" : "the reload") : (ui === "tr" ? "dil değişikliğinden" : "the language change");
    if (had > n) app.toast(n ? (ui === "tr" ? `Geri alma geçmişinin yalnızca son ${n} adımı ${over} sonra kaldı (önceden ${had}).` : `Only the last ${n} undo steps were kept over ${over} (there were ${had}).`)
      : (ui === "tr" ? `Geri alma geçmişi ${over} sonra kalmadı.` : `The undo history could not be kept over ${over}.`), { tone: "warn", ms: 6000 });
  } catch (e) { console.warn("restore: " + (e && e.message)); }
  finally { document.documentElement.classList.remove("c3-restoring"); }
}

// ---------- a project (from a link, from the page, from this browser) ----------
function use(p, state) {
  project = { scene: p.scene || { objects: [] }, start: p.start || p.scene || { objects: [] }, task: String(p.task || "").slice(0, 2000), check: String(p.check || "").slice(0, 4000),
    title: String(p.title || "").slice(0, 120), nav: p.nav === "cad" || p.nav === "easy" ? p.nav : "", tools: Array.isArray(p.tools) ? p.tools.map(String) : typeof p.tools === "string" && p.tools.trim() ? p.tools.trim().split(/[\s,]+/) : null };
  const scene = SC.parse(state && state.scene ? state.scene : project.scene, names);
  // (what was looked at and downloaded in the project before does not count for this one's checks)
  if (!embed) { ed.exported.clear(); ed.views.clear(); }
  ed.load(scene);
  // a frame put away and back: its last steps can still be undone
  if (state && state.history) ed.setHistory(state.history, names);
  if (state) {
    (state.views || []).forEach(v => ed.views.add(v));
    (state.exported || []).forEach(v => ed.exported.add(v));
  }
  app.limitTools(project.tools, !!(project.task || project.check));
  if (project.nav) ed.setNav(project.nav);
  const startScene = SC.parse(project.start, names);
  app.setTask(project.task, project.check, startScene.unit);
  app.setStart(project.task || project.check ? startScene : null);
  // (what was selected when the frame was put away: a check may ask for it)
  if (state && Array.isArray(state.selected)) { const there = state.selected.filter(id => ed.scene.objects.some(o => o.id === id)); if (there.length) ed.select(there); }
  if (state && state.checked) { app.checked = true; app.runChecks(); }
  // as it was last looked at (its view and section), or in perspective
  ed.showSaved();
  if (!embed) { ed.views.clear(); ed.views.add(ed.view); }
  else updateLink();
}

// a new scene: metres, and a person to show the scale (an architect's site, not a 2 cm box)
const STARTER = () => ({ unit: "m", objects: [SC.toJSON({ unit: "m", objects: [personObj({ name: ui === "tr" ? "İnsan (ölçek)" : "Person (scale)", at: [-100, -100, 0] })] }).objects[0]] });
async function start() {
  const hash = linkIn(location.hash), p = hash && await unpack(hash);
  if (embed) {
    if (p) { use(p); return; }
    // the page sends the project (embed.js); a frame put in a page by hand shows the starter scene
    use({ scene: STARTER() });
    tell({ type: "compu3d:ready" });
    return;
  }
  await session.start(hash ? { payload: p, hash } : null);
  await restoreKept();
}
const linkIn = (h) => (h.match(/^#x=([A-Za-z0-9_-]+)/) || [])[1] || "";
if (!embed) {
  session = app.ctx.project = SS.createSession({
    ed, store: ST.lateStore(), payload, use, blank: () => ({ scene: STARTER() }),
    // (read when used: the language now)
    words: { get untitled() { return ui === "tr" ? "Adsız proje" : "Untitled project"; }, get mine() { return ui === "tr" ? "Projem" : "My project"; }, get copy() { return ui === "tr" ? "(kopya)" : "(copy)"; }, get shared() { return ui === "tr" ? "Paylaşılan model" : "Shared model"; } },
    dropLesson() { project = { ...project, task: "", check: "", title: "", tools: null, nav: "", start: null }; app.limitTools(null); app.setTask("", "", null); app.setStart(null); },
    download: (blob) => download(blob, app.ctx.fileBase() + ".json"),
    askLost: () => confirm(ui === "tr" ? "Bu projedeki son değişiklikler kaydedilemedi. Dosya olarak indirilip devam edilsin mi?" : "The last changes of this project could not be saved. Download them as a file and go on?"),
  });
  ed.on("section", session.viewTouch); ed.on("view", session.viewTouch);
  // a link pasted into the address of an open tab
  window.addEventListener("hashchange", async () => { const h = linkIn(location.hash); if (!h) return; const p = await unpack(h); if (p) session.openLink(p, h); else { session.say("broken"); } });
}

// The 3D view's drawing context taken by the browser (the computer short of memory): three.js asks for it back and the
// view is drawn again when it comes (editor.js "gl"). If it has not come back after a while: a frame asks its page to
// put it away (embed.js keeps the reader's work and shows the frame's picture; it comes back fresh when loaded again),
// the full tool offers to reload the page with the reader's place and steps kept (as a language change does). Never a
// dead view without a word.
let glWait = 0, glSaid = false;
ed.on("gl", ({ lost }) => {
  clearTimeout(glWait);
  if (!lost) { if (glSaid) app.toast(() => (ui === "tr" ? "3B görünüm geri geldi." : "The 3D view is back."), { tone: "ok" }); glSaid = false; return; }
  glWait = setTimeout(() => {
    if (!ed.glLost) return;
    if (embed) { tell({ type: "compu3d:lost" }); return; }
    glSaid = true;
    app.toast(() => (ui === "tr" ? "Tarayıcı 3B görünümü durdurdu (bilgisayarın belleği azalmış olabilir). Projeniz yerinde." : "The browser stopped the 3D view (the computer may be short of memory). Your project is safe."),
      { tone: "warn", ms: 600000, action: { label: () => (ui === "tr" ? "Görünümü yeniden yükle" : "Reload the view"), run: () => switchLang(ui, () => { }, true) } });
  }, embed ? 2000 : 3000);
});
// a frame removed from its page: its view goes at once too (if the page did not ask first)
if (embed) window.addEventListener("pagehide", (e) => { if (!e.persisted) ed.release(); });

window.addEventListener("message", (e) => {
  if (!embed || e.source !== parent || !e.data || typeof e.data !== "object") return;
  const d = e.data;
  if (d.type === "compu3d:release") { ed.release(); return; }
  if (d.type === "compu3d:project" && d.project) use(d.project, d.state || null);
  // an earlier step's scene: this step starts from it, if the reader has not changed anything here yet
  else if (d.type === "compu3d:carry" && d.scene && typeof d.scene === "object") {
    if (ed.historyJSON().undo.length) return;
    use({ ...project, scene: d.scene, start: d.scene });
  }
  else if (d.type === "compu3d:state-request") {
    if (ed.dragging) { tell({ type: "compu3d:state", n: d.n, busy: true }); return; }
    // (its walls cut first: editor.js cutReady)
    ed.cutReady().then(() => giveState(d));
  }
});
function giveState(d) {
  let thumb = null;
  // (a view whose context is lost draws nothing: the page keeps the picture it had)
  try { if (!ed.glLost) thumb = ed.thumbnail(); } catch { }
  tell({ type: "compu3d:state", n: d.n, thumb, state: { scene: SC.toLinkJSON(ed.scene), history: ed.historyJSON(), views: [...ed.views], exported: [...ed.exported], selected: ed.mode === "object" ? ed.selection.map(x => x.id) : [], checked: app.checked } });
}
start();
