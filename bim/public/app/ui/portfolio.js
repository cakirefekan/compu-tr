// The Portfolio dialog (File › Portfolio; lesson 25): the project in this browser and projects added from files; for
// each, what it shows (sheets, their PDF, views, schedules, the IFC and its summary, the capstone brief's check, the
// change history, a short reflection); the cover's optional fields; then one offline HTML file, a PDF and, if asked,
// a zip of the open files, made here by portfolio/index.js and downloaded from buttons. Privacy by default: nothing is
// sent anywhere; the personal fields start empty, are kept only while the page is open (never in the browser's
// storage) and one button clears them; the title blocks' people fields are emptied unless the student unticks it.
// A 3D view's picture is drawn here (a WebGL view of its own, off screen) and given to the builder as a JPEG.
import { h } from "./dom.js";
import { download } from "./dom.js";
import { project, notify, S } from "./state.js";
import { fromJSON } from "../project-file.js";
import { evaluate } from "../evaluate.js";
import * as M from "../model.js";
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import { SM } from "../sheets/index.js";
import { effective } from "../views/effective.js";
import { createView } from "../view3d.js";
import { buildPortfolio, peopleIn, BRIEFS, LIMIT } from "../portfolio/index.js";
import { sizeText } from "../portfolio/text.js";
import { lastChecked } from "./capstone.js";
import { t, say, lang } from "../i18n.js";

const dlg = () => document.getElementById("portfolio");
export const isOpen = () => !!dlg() && dlg().open;
// (this page's memory only: the choices, the files added, the cover's fields; the result of the last build)
const st = { files: [], choice: new Map(), currentGuid: null, personal: { name: "", school: "", contact: "" }, hours: "", strip: true, zip: false, result: null, busy: false };
let last = null;   // the last portfolio made: {html, pdf, zip, …}, for the download buttons
const SHOWN = ["plan", "ceiling", "section", "elevation", "callout", "drafting", "3d"];
// a project checked in the Capstone check dialog (lesson 18) starts with that brief, so its report is in the portfolio
const briefOf = (p) => { const c = lastChecked(); return c && c.guid === p.guid && BRIEFS.some(b => b.id === c.brief) ? c.brief : ""; };
function defaults(p) {
  const views = VM.views(p).filter(v => !v.template && SHOWN.includes(v.kind));
  return { on: true, sheets: new Set(SM.sheets(p).map(s => s.id)), sheetPdf: true, views: new Set(views.filter(v => v.kind === "plan" || v.kind === "section" || v.kind === "3d").map(v => v.id)),
    schedules: new Set(SC.schedules(p).map(s => s.id)), ifc: true, brief: briefOf(p), history: true, reflection: "" };
}
// the entries: the browser's project first (the one being edited, read when the dialog draws), then the files. The
// current project's choices belong to that project: when another project is opened (another GUID) they start again
// from its defaults, and the reflection written for the other project is not carried over
const entries = () => {
  const p = project();
  if (st.currentGuid !== p.guid) { st.choice.delete("current"); st.currentGuid = p.guid; }
  return [{ key: "current", project: p, label: t("pf.current"), current: true }, ...st.files];
};
const choiceOf = (e) => {
  if (!st.choice.has(e.key)) st.choice.set(e.key, defaults(e.project));
  const c = st.choice.get(e.key);
  if (!c.brief && !c.briefSet) c.brief = briefOf(e.project);   // (a check run after the dialog first drew, until a brief is picked here)
  return c;
};
// one action clears every personal field: the cover's fields, the people-field box ticked again, and the files made
// before (they may hold what was typed): their buttons go and nothing of them is kept in the page
export function clearPersonal() { st.personal = { name: "", school: "", contact: "" }; st.strip = true; st.result = null; last = null; }

function checkbox(attrs, on, label, onchange) {
  return h("label", { class: "row pdf-row" }, h("input", { type: "checkbox", ...attrs, checked: on, onchange: (e) => onchange(e.target.checked) }), h("span", {}, label));
}
const toggle = (set, id) => (on) => { if (on) set.add(id); else set.delete(id); };
function entryBlock(e) {
  const p = e.project, c = choiceOf(e), k = e.key, views = VM.views(p).filter(v => !v.template && SHOWN.includes(v.kind)), sheets = SM.sheets(p), scheds = SC.schedules(p);
  const group = (title, kids) => (kids.length ? h("div", { class: "pf-group" }, h("h4", {}, title), kids) : null);
  return h("section", { class: "pf-entry", "data-pf-entry": k },
    h("div", { class: "pf-head" }, checkbox({ "data-pf": "on", "data-entry": k }, c.on, h("b", {}, p.name), (on) => { c.on = on; draw(); }), h("span", { class: "quiet" }, e.label),
      e.current ? null : h("button", { type: "button", class: "btn small ghost", "data-act": "pf-remove", "data-entry": k, onclick: () => { st.files = st.files.filter(x => x.key !== k); st.choice.delete(k); draw(); } }, t("pf.remove"))),
    c.on ? h("div", { class: "pf-body" },
      group(t("pf.sheets"), [...sheets.map(s => checkbox({ "data-pf-sheet": s.id, "data-entry": k }, c.sheets.has(s.id), s.number + " - " + s.name, toggle(c.sheets, s.id))),
        ...(sheets.length ? [checkbox({ "data-pf": "sheetPdf", "data-entry": k }, c.sheetPdf, t("pf.sheetPdf"), (on) => { c.sheetPdf = on; })] : [])]),
      group(t("pf.views"), [...views.map(v => checkbox({ "data-pf-view": v.id, "data-entry": k }, c.views.has(v.id), v.name + (v.kind === "3d" ? " (" + t("pf.picture") + ")" : ""), toggle(c.views, v.id))),
        ...(views.some(v => v.kind === "3d") ? [h("p", { class: "note" }, t("pf.view3dNote"))] : [])]),
      group(t("pf.schedules"), scheds.map(s => checkbox({ "data-pf-schedule": s.id, "data-entry": k }, c.schedules.has(s.id), say(s.name), toggle(c.schedules, s.id)))),
      group(t("pf.more"), [checkbox({ "data-pf": "ifc", "data-entry": k }, c.ifc, t("pf.ifc"), (on) => { c.ifc = on; }),
        checkbox({ "data-pf": "history", "data-entry": k }, c.history, t("pf.history"), (on) => { c.history = on; })]),
      h("label", { class: "row" }, h("span", { class: "lbl" }, t("pf.brief")), h("select", { "data-pf": "brief", "data-entry": k, onchange: (ev) => { c.brief = ev.target.value; c.briefSet = true; } },
        h("option", { value: "" }, t("pf.briefNone")), BRIEFS.map(b => h("option", { value: b.id, selected: c.brief === b.id }, t(b.name))))),
      h("p", { class: "note" }, t("pf.briefNote")),
      h("label", { class: "pf-refl" }, h("span", { class: "lbl" }, t("pf.reflection")), h("textarea", { rows: 3, "data-pf": "reflection", "data-entry": k, placeholder: t("pf.reflectionPh"), oninput: (ev) => { c.reflection = ev.target.value; } }, c.reflection))) : null);
}
function pick() {
  const input = h("input", { type: "file", accept: ".json,application/json", multiple: true, hidden: true, "data-pf": "file" });
  input.onchange = async () => { for (const f of input.files) await addText(await f.text(), f.name); input.remove(); };
  document.body.append(input); input.click();
}
// a project file read in the page (also the browser checks' way in): added to the list, or said why not
export async function addText(text, name = "") {
  try { const p = fromJSON(text); const key = "file" + (st.files.length ? Math.max(...st.files.map(x => +x.key.slice(4))) + 1 : 1); st.files.push({ key, project: p, label: name || p.name }); }
  catch { notify(t("pf.notOurs", { name: name || "?" }), "error"); }
  if (isOpen()) draw();
}
function draw() {
  const list = entries(), people = list.filter(e => choiceOf(e).on).reduce((n, e) => n + peopleIn(e.project).length, 0);
  const field = (k) => h("label", { class: "row" }, h("span", { class: "lbl" }, t("pf." + k)), h("input", { type: "text", "data-pf-personal": k, value: st.personal[k], autocomplete: "off", oninput: (ev) => { st.personal[k] = ev.target.value; } }));
  const R = st.result, body = [h("p", { class: "quiet" }, t("pf.intro")),
    h("h3", { class: "cap" }, t("pf.projects")), ...list.map(entryBlock),
    h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "pf-add", onclick: pick }, t("pf.fromFile")), h("span", { class: "note" }, t("pf.fromFileNote"))),
    h("h3", { class: "cap" }, t("pf.cover")),
    h("label", { class: "row" }, h("span", { class: "lbl" }, t("pf.hours")), h("input", { type: "text", class: "short", "data-pf": "hours", value: st.hours, oninput: (ev) => { st.hours = ev.target.value; } })),
    h("h4", {}, t("pf.personal")), field("name"), field("school"), field("contact"),
    h("div", { class: "actions" }, h("button", { type: "button", class: "btn small", "data-act": "pf-clear", onclick: () => { clearPersonal(); draw(); notify(t("pf.cleared")); } }, t("pf.clearPersonal"))),
    checkbox({ "data-pf": "strip" }, st.strip, t("pf.strip"), (on) => { st.strip = on; draw(); }),
    people ? h("p", { class: "note", "data-pf-people": String(people) }, t("pf.stripFound", { n: people })) : null,
    h("p", { class: "note pf-privacy" }, t("pf.privacy")),
    checkbox({ "data-pf": "zip" }, st.zip, t("pf.withZip"), (on) => { st.zip = on; }),
    R ? h("div", { class: "pf-result", "data-pf-result": "" }, R.files.map(f => h("button", { type: "button", class: "btn small", "data-pf-download": f.name.split(".").pop(), onclick: () => save(f.name) }, t("pf.doc.download") + ": " + f.name + " (" + sizeText(f.size, lang()) + ")")),
      R.over.map(f => h("p", { class: "note pf-over", "data-pf-over": f.name }, t("pf.tooBig", { file: f.name, size: sizeText(f.size, lang()) })))) : null];
  dlg().className = "modal wide";
  dlg().replaceChildren(h("form", { method: "dialog", onsubmit: (e) => e.preventDefault() },
    h("header", {}, h("h2", {}, t("pf.title")), h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => dlg().close() }, "×")),
    h("div", { class: "dlg-body pf-body-all" }, body),
    h("footer", {}, h("span", { class: "grow" }), h("button", { type: "button", class: "btn", "data-act": "pf-cancel", onclick: () => dlg().close() }, t("ui.close")),
      h("button", { type: "button", class: "btn primary", "data-act": "pf-make", disabled: st.busy, onclick: () => make() }, st.busy ? t("pf.making") : t("pf.make")))));
  if (!dlg().open) dlg().showModal();
}
export function openPortfolio() { st.result = null; draw(); }

// a 3D view's picture: the view drawn off screen at a fixed size, read back as JPEG; null where WebGL is missing
export function snapshot(p, ev, viewId, { w = 1200, hgt = 750 } = {}) {
  const el = h("div", { style: `position:fixed;left:-${w + 100}px;top:0;width:${w}px;height:${hgt}px;pointer-events:none`, "aria-hidden": "true" });
  document.body.append(el);
  try {
    const v = createView(el, {}); if (!v.ok) return null;
    const eff = effective(p, viewId); v.update(p, ev, M.levels(p)[0]?.id ?? null, [], eff, null);
    if (!eff.camera) v.fit();
    v.render();
    const url = v.renderer.domElement.toDataURL("image/jpeg", 0.86);
    v.renderer.dispose(); v.renderer.forceContextLoss?.();
    return /^data:image\/jpeg;base64,/.test(url) ? { dataUrl: url, w, h: hgt } : null;
  } catch { return null; } finally { el.remove(); }
}
function save(name) {
  if (!last) return;
  const ext = name.split(".").pop();
  download(name, ext === "html" ? last.html : ext === "pdf" ? last.pdf : last.zip, ext === "html" ? "text/html" : ext === "pdf" ? "application/pdf" : "application/zip");
}
export async function make({ date = new Date() } = {}) {
  const chosen = entries().filter(e => choiceOf(e).on);
  if (!chosen.length) { notify(t("pf.needProject"), "error"); return null; }
  st.busy = true; draw();
  try {
    const list = chosen.map(e => {
      const c = choiceOf(e), p = e.project, ev = e.current ? S.ev : evaluate(p), ids = [...c.views].filter(id => VM.view(p, id));
      const snaps = ids.filter(id => VM.view(p, id).kind === "3d").map(id => { const s = snapshot(p, ev, id); return { view: id, name: VM.view(p, id).name, ...(s || { dataUrl: "" }) }; });
      return { project: p, sheets: [...c.sheets], sheetPdf: c.sheetPdf, views: ids.filter(id => VM.view(p, id).kind !== "3d"), snapshots: snaps, schedules: [...c.schedules], ifc: c.ifc, brief: c.brief || null, history: c.history,
        undo: e.current ? S.h.past.map(q => ({ at: q.modified || "", n: q.elements.length })) : null, reflection: c.reflection };
    });
    last = await buildPortfolio({ entries: list, lang: lang(), date, personal: st.personal, hours: st.hours, stripPeople: st.strip, zip: st.zip });
    st.result = { files: last.files, over: last.over };
    notify(t("pf.done", { files: last.files.map(f => f.name + " (" + sizeText(f.size, lang()) + ")").join(", ") }), last.over.length ? "error" : "info");
    return last;
  } catch (e) {
    last = null; st.result = null;
    notify(e && e.code === "PF_TOO_BIG" ? t("pf.tooBigStop", { size: sizeText(e.size, lang()) }) : String(e && e.message || e), "error");
    return null;
  }
  finally { st.busy = false; if (isOpen()) draw(); }
}
export const current = () => last;
export { LIMIT };
