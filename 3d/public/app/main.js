// 3d.compu.tr: the page. At / the full tool (its projects are kept in this browser: session.js, store.js; a
// link with #x= brings a scene, a lesson's task too). At /embed/ the frame that embed.js puts in other sites:
// it gets its scene and task from the page around it (postMessage), says when the task is done,
// and gives its scene back when the page unloads it (at most a few frames stay loaded).
// Frame messages, all with the frame's id:
//   frame -> page: compu3d:ready, compu3d:check {ok, scene (when ok)}, compu3d:busy {busy}, compu3d:state {n, state, thumb}
//   page -> frame: compu3d:project {project: {scene, task, check, title, tools}, state?}, compu3d:state-request {n},
//                  compu3d:carry {scene} (the reader's scene from an earlier step: taken while this one is untouched)
import { createUI, localStore } from "./ui.js";
import * as SC from "./scene.js";
import { pack, unpack } from "./link.js";
import { personObj } from "./make.js";
import { download } from "./export.js";

const q = new URLSearchParams(location.search);
const embed = location.pathname.startsWith("/embed");
const frameId = q.get("id");
const pick = (x) => (x === "tr" || x === "en" ? x : null);
const ui = pick(q.get("ui")) || (!embed && pick(localStore("lang"))) || ((navigator.languages || [navigator.language || "tr"]).some(l => /^tr\b/i.test(l)) ? "tr" : "en");
document.documentElement.lang = ui;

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
const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };

app = createUI(document.getElementById("app"), {
  ui, embed,
  get title() { return session ? session.current.name : project.title; },
  onChange: (why) => { changed(why); },
  // a task done: the scene goes with it, for the page's next step (embed.js data-from)
  onCheck: (ok) => tell(ok ? { type: "compu3d:check", ok, scene: SC.toJSON(app.ed.scene) } : { type: "compu3d:check", ok }),
  onShare: share,
  onTheme: (v) => applyTheme(v),
  onLang: () => location.reload(),
});
applyTheme(pick2(q.get("theme")) || (!embed && localStore("theme")) || "auto");
const ed = app.ed;
// local testing only: the page's scripts can reach the editor
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.compu3dTest = { app, ed };
const names = app.shapeNames();

// ---------- after a change: save, check, the link ----------
let linkTimer = 0;
function changed(why) {
  if (!app) return;
  app.runChecks();
  if (why === "scene") session?.touch();
  if (embed && (why === "scene" || why === "export")) { clearTimeout(linkTimer); linkTimer = setTimeout(updateLink, 250); }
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
}
const linkIn = (h) => (h.match(/^#x=([A-Za-z0-9_-]+)/) || [])[1] || "";
if (!embed) {
  session = app.ctx.project = SS.createSession({
    ed, store: ST.lateStore(), payload, use, blank: () => ({ scene: STARTER() }),
    words: ui === "tr" ? { untitled: "Adsız proje", mine: "Projem", copy: "(kopya)", shared: "Paylaşılan model" } : { untitled: "Untitled project", mine: "My project", copy: "(copy)", shared: "Shared model" },
    dropLesson() { project = { ...project, task: "", check: "", title: "", tools: null, nav: "", start: null }; app.limitTools(null); app.setTask("", "", null); app.setStart(null); },
    download: (blob) => download(blob, app.ctx.fileBase() + ".json"),
    askLost: () => confirm(ui === "tr" ? "Bu projedeki son değişiklikler kaydedilemedi. Dosya olarak indirilip devam edilsin mi?" : "The last changes of this project could not be saved. Download them as a file and go on?"),
  });
  ed.on("section", session.viewTouch); ed.on("view", session.viewTouch);
  // a link pasted into the address of an open tab
  window.addEventListener("hashchange", async () => { const h = linkIn(location.hash); if (!h) return; const p = await unpack(h); if (p) session.openLink(p, h); else { session.say("broken"); } });
}

window.addEventListener("message", (e) => {
  if (!embed || e.source !== parent || !e.data || typeof e.data !== "object") return;
  const d = e.data;
  if (d.type === "compu3d:project" && d.project) use(d.project, d.state || null);
  // an earlier step's scene: this step starts from it, if the reader has not changed anything here yet
  else if (d.type === "compu3d:carry" && d.scene && typeof d.scene === "object") {
    if (ed.historyJSON().undo.length) return;
    use({ ...project, scene: d.scene, start: d.scene });
  }
  else if (d.type === "compu3d:state-request") {
    if (ed.dragging) { tell({ type: "compu3d:state", n: d.n, busy: true }); return; }
    let thumb = null;
    try { thumb = ed.thumbnail(); } catch { }
    tell({ type: "compu3d:state", n: d.n, thumb, state: { scene: SC.toLinkJSON(ed.scene), history: ed.historyJSON(), views: [...ed.views], exported: [...ed.exported], selected: ed.mode === "object" ? ed.selection.map(x => x.id) : [], checked: app.checked } });
  }
});
start();
