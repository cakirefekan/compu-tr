// 3d.compu.tr: the page. At / the full tool (the scene is kept in this browser; a link with #x=
// brings a scene, a lesson's task too). At /embed/ the frame that embed.js puts in other sites:
// it gets its scene and task from the page around it (postMessage), says when the task is done,
// and gives its scene back when the page unloads it (at most a few frames stay loaded).
// Frame messages, all with the frame's id:
//   frame -> page: compu3d:ready, compu3d:check {ok, scene (when ok)}, compu3d:busy {busy}, compu3d:state {n, state, thumb}
//   page -> frame: compu3d:project {project: {scene, task, check, title, tools}, state?}, compu3d:state-request {n},
//                  compu3d:carry {scene} (the reader's scene from an earlier step: taken while this one is untouched)
import { createUI, localStore } from "./ui.js";
import * as SC from "./scene.js";
import * as M from "./mesh.js";
import { pack, unpack } from "./link.js";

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

let project = { scene: null, start: null, task: "", check: "", title: "", tools: null, nav: "" };
const tell = (msg) => { if (frameId && parent !== window) parent.postMessage({ ...msg, id: frameId }, "*"); };

app = createUI(document.getElementById("app"), {
  ui, embed,
  get title() { return project.title; },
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
let saveTimer = 0, linkTimer = 0;
function changed(why) {
  if (!app) return;
  app.runChecks();
  if (why !== "scene" && why !== "export") return;
  if (!embed) { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
  else { clearTimeout(linkTimer); linkTimer = setTimeout(updateLink, 250); }
}
// the view and the section are kept with the scene: a change of either is saved too
let readyToKeepView = false;
const keepView = () => { if (!embed && readyToKeepView) { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); } };
ed.on("section", keepView); ed.on("view", keepView);
function payload() {
  const p = { scene: SC.toJSON(ed.scene) };
  // a lesson opened elsewhere keeps where its task starts ("Baştan al")
  if (project.task && project.start) p.start = project.start;
  if (project.task) p.task = project.task;
  if (project.check) p.check = project.check;
  if (project.title) p.title = project.title;
  if (project.tools) p.tools = project.tools;
  if (project.nav) p.nav = project.nav;
  return p;
}
function save() {
  try { localStorage.setItem("compu3d:scene", JSON.stringify(payload())); } catch { }
}
async function updateLink() {
  try { app.setOpenLink(location.origin + "/#x=" + await pack(payload())); } catch { }
}
async function share() {
  const url = location.origin + "/#x=" + await pack(payload());
  try { await navigator.clipboard.writeText(url); app.toast(ui === "tr" ? "Bağlantı kopyalandı." : "Link copied."); }
  catch { history.replaceState(null, "", url); app.toast(ui === "tr" ? "Bağlantı kopyalanamadı; adres çubuğundan kopyalayın." : "Could not copy the link; copy it from the address bar.", true); }
}

// ---------- a project (from a link, from the page, from this browser) ----------
function use(p, state) {
  project = { scene: p.scene || { objects: [] }, start: p.start || p.scene || { objects: [] }, task: String(p.task || "").slice(0, 2000), check: String(p.check || "").slice(0, 4000),
    title: String(p.title || "").slice(0, 120), nav: p.nav === "cad" || p.nav === "easy" ? p.nav : "", tools: Array.isArray(p.tools) ? p.tools.map(String) : typeof p.tools === "string" && p.tools.trim() ? p.tools.trim().split(/[\s,]+/) : null };
  const scene = SC.parse(state && state.scene ? state.scene : project.scene, names);
  ed.load(scene);
  // a frame put away and back: its last steps can still be undone
  if (state && state.history) ed.setHistory(state.history, names);
  if (state) {
    (state.views || []).forEach(v => ed.views.add(v));
    (state.exported || []).forEach(v => ed.exported.add(v));
  }
  app.limitTools(project.tools);
  if (project.nav) ed.setNav(project.nav);
  const startScene = SC.parse(project.start, names);
  app.setTask(project.task, project.check, startScene.unit);
  app.setStart(project.task || project.check ? startScene : null);
  if (state && state.checked) { app.checked = true; app.runChecks(); }
  // as it was last looked at (its view and section), or in perspective
  ed.showSaved();
  readyToKeepView = true;
  if (project.title && !embed) document.title = project.title + " · 3d.compu.tr";
  if (embed) updateLink();
}

// a new scene: metres, and a person to show the scale (an architect's site, not a 2 cm box)
const STARTER = (() => {
  const body = M.cylinder(0.2, 1.45, 16), head = M.sphere(0.12, 16, 8);
  const v = [...body.v, ...head.v.map(p => [p[0], p[1], p[2] + 1.6])], f = [...body.f, ...head.f.map(face => face.map(l => l.map(i => i + body.v.length)))];
  return { unit: "m", objects: [{ name: ui === "tr" ? "İnsan (ölçek)" : "Person (scale)", kind: "furniture", color: "#9aa1ad", at: [-1, -1, 0], mesh: M.toJSON({ v, f }) }] };
})();
async function start() {
  const hash = location.hash.match(/^#x=([A-Za-z0-9_-]+)/);
  if (hash) {
    const p = await unpack(hash[1]);
    if (p) {
      use(p);
      if (!embed) { history.replaceState(null, "", location.pathname + location.search); save(); }
      return;
    }
  }
  if (embed) {
    // the page sends the project (embed.js); a frame put in a page by hand shows the starter scene
    use({ scene: STARTER });
    tell({ type: "compu3d:ready" });
    return;
  }
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem("compu3d:scene") || "null"); } catch { }
  use(kept && kept.scene ? kept : { scene: STARTER });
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
    tell({ type: "compu3d:state", n: d.n, thumb, state: { scene: SC.toJSON(ed.scene), history: ed.historyJSON(), views: [...ed.views], exported: [...ed.exported], checked: app.checked } });
  }
});
start();
