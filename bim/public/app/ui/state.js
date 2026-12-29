// The interface's state: the project's history (undo/redo over immutable projects), its evaluation, the level whose
// plan is shown, the selection and the tool. Every change goes through commit(); listeners draw again.
// P2a (p2a-spec.md §8.5): S.view is the active 2D view, S.view3d the 3D view in the 3D pane, S.open the open view
// tabs, S.temp[viewId] the session's temporary hide/isolate, reveal and view properties (never saved), S.clip the
// clipboard. S.level follows the active view (a plan's level).
// The shell (ui/shell.js): S.is3d is true while a 3D view's tab is the active one (S.view3d fills the drawing area; S.view
// stays the last 2D view, the one the 3D window sits beside); S.work is the work chosen in the top bar (model, not,
// pafta).
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import * as H from "../history.js";
import { evaluate } from "../evaluate.js";
import { t, say, label } from "../i18n.js";
import { FormulaError } from "../formula.js";

// P2b (p2b-spec.md §8.5): S.sheet is the sheet of the active tab (null when a view's tab is active); S.active the
// activated viewport (null when none): while one is active S.view is its view, so P2a's tools work on it unchanged;
// S.open holds view ids and sheet ids ("sh…").
export const S = { h: null, ev: null, level: null, sel: [], tool: "select", mode: {}, place: {}, notice: null, view: null, view3d: null, is3d: false, work: "model", open: [], temp: {}, clip: null, sheet: null, active: null };
const isSheet = (p, id) => typeof id === "string" && /^sh\d+$/.test(id) && (p.sheets || []).some(x => x.id === id);
const vpLive = (p, id) => { const e = M.element(p, id); return e && e.category === "viewport" && e.geom.sheet === S.sheet ? e : null; };
const listeners = new Set();
export const on = (fn) => listeners.add(fn);
export const project = () => S.h.present;
export function emit(what = "all") { for (const fn of listeners) fn(what); }

// a new project, an opened one, or the one kept from the last visit
export function load(p) {
  S.h = H.start(p); S.ev = evaluate(p); S.sel = []; S.temp = {}; S.open = []; S.view = null; S.view3d = null; S.is3d = false; S.sheet = null; S.active = null;
  const ls = M.levels(p).filter(l => l.values.makePlan !== false);
  S.level = (ls[0] || M.levels(p)[0]).id;
  settleViews(p);
  emit("load");
}
function settle() {
  const p = project();
  S.ev = evaluate(p, S.ev);
  S.sel = S.sel.filter(id => M.element(p, id));
  if (!M.element(p, S.level)) S.level = M.levels(p)[0].id;
  settleViews(p);
}
// the open views that still exist; an active 2D view (a plan of S.level when there is one) and a 3D view
function settleViews(p) {
  S.open = S.open.filter(id => VM.view(p, id) || isSheet(p, id));
  if (S.sheet && !isSheet(p, S.sheet)) { S.sheet = null; S.active = null; }
  if (S.active && !vpLive(p, S.active)) S.active = null;
  if (S.active) S.view = vpLive(p, S.active).geom.placed;
  for (const id of Object.keys(S.temp)) if (!VM.view(p, id)) delete S.temp[id];
  if (!VM.view(p, S.view) || VM.view(p, S.view).kind === "3d") S.view = (VM.views(p).find(v => v.kind === "plan" && v.level === S.level && !v.primary) || VM.views(p).find(v => v.kind !== "3d") || {}).id || null;
  if (!VM.view(p, S.view3d)) { S.view3d = (VM.views(p).find(v => v.kind === "3d") || {}).id || null; S.is3d = false; }
  if (S.is3d && (!S.view3d || !S.open.includes(S.view3d))) S.is3d = false;
  if (S.view && !S.open.includes(S.view) && !S.sheet && !S.is3d) S.open.push(S.view);
  syncLevel(p);
}
function syncLevel(p) { const e = S.view && effective(p, S.view); if (e && e.level && M.element(p, e.level)) S.level = e.level; }
// a new or opened project as one step of undo: the session's view state starts again (behaviour-map §17)
export function replace(p) {
  S.temp = {}; S.open = []; S.view = null; S.view3d = null; S.is3d = false; S.sheet = null; S.active = null;
  const ls = M.levels(p).filter(l => l.values.makePlan !== false); S.level = (ls[0] || M.levels(p)[0]).id;
  return commit(p, { select: [] }) || (settleViews(p), emit(), true);
}
// a view opened in a tab and made active (a 3D view fills the drawing area; the 2D view stays S.view)
export function openView(id) {
  const p = project(), v = VM.view(p, id); if (!v) return;
  if (v.kind === "3d") { S.view3d = id; S.is3d = true; S.sheet = null; S.active = null; if (!S.open.includes(id)) S.open.push(id); emit("view"); return; }
  S.sheet = null; S.active = null; S.is3d = false;
  S.view = id; if (!S.open.includes(id)) S.open.push(id);
  syncLevel(p); S.sel = []; emit("view");
}
export function closeView(id) {
  S.open = S.open.filter(x => x !== id);
  const p = project();
  if (S.sheet === id || (S.is3d && S.view3d === id) || (!S.sheet && !S.is3d && S.view === id)) {
    S.sheet = null; S.active = null; S.is3d = false;
    const last = S.open.at(-1), lv = last && VM.view(p, last);
    if (last && isSheet(p, last)) S.sheet = last; else if (lv && lv.kind === "3d") { S.view3d = last; S.is3d = true; } else S.view = last || null;
    settleViews(p);
  }
  emit("view");
}
// (P2b) a sheet opened in a tab; a viewport activated (its view edited in place, the rest of the sheet halftone) and
// deactivated (behaviour-map §29)
export function openSheet(id) {
  const p = project(); if (!isSheet(p, id)) return;
  S.sheet = id; S.active = null; S.is3d = false; if (!S.open.includes(id)) S.open.push(id);
  S.sel = []; S.tool = "select"; emit("view");
}
export function activate(vpId) {
  const p = project(), vp = M.element(p, vpId); if (!vp || vp.category !== "viewport") return;
  if (S.sheet !== vp.geom.sheet) openSheet(vp.geom.sheet);
  S.active = vpId; S.view = vp.geom.placed; S.sel = []; S.tool = "select"; syncLevel(p); emit("view");
}
export function deactivate() { if (!S.active) return; const was = S.active; S.active = null; S.sel = [was]; S.tool = "select"; emit("view"); }
// the session's temporary state of a view: {hide: {cats, els}, isolate: {cats, els}, reveal, props}
export const tempOf = (id = S.view) => S.temp[id] || null;
export function setTemp(id, t) { if (t && (t.hide?.cats?.length || t.hide?.els?.length || t.isolate?.cats?.length || t.isolate?.els?.length || t.reveal || t.tempMode || (t.props && Object.keys(t.props).length))) S.temp[id] = t; else delete S.temp[id]; emit("view"); }
export function commit(p, { select } = {}) {
  if (p === project()) return false;
  S.h = H.push(S.h, { ...p, modified: new Date().toISOString() });
  if (select) S.sel = select;
  settle();
  // (the automatic elevations keep the whole model in sight: part of the same step of undo)
  const grown = VM.growElevations(project(), S.ev);
  if (grown !== project()) { S.h = { ...S.h, present: grown }; settle(); } S.notice = null; emit(); return true;
}
export function undo() { if (!H.canUndo(S.h)) return; S.h = H.undo(S.h); settle(); emit(); }
export function redo() { if (!H.canRedo(S.h)) return; S.h = H.redo(S.h); settle(); emit(); }
export const canUndo = () => H.canUndo(S.h);
export const canRedo = () => H.canRedo(S.h);
export function select(ids) { S.sel = [...new Set(ids)]; emit("sel"); }
// a level chosen: its floor plan opens (P1's level list in the tree)
export function setLevel(id) {
  const p = project(), v = VM.views(p).find(x => x.kind === "plan" && x.level === id && !x.primary);
  S.level = id; if (v) { openView(v.id); return; } emit("level");
}

// a message for an error of the kernel, in the language
export function message(e, p = project()) {
  if (e instanceof FormulaError) return formulaMessage(e);
  if (e && e.key && e.name === "ModelError") {
    const a = { ...e.args };
    if (Array.isArray(a.list)) a.list = a.list.map(id => describe(p, id)).join(", ");
    else a.list = a.list ?? "";
    a.count = a.count !== undefined ? t("ui.count", { n: a.count }) : "";
    if (a.param) a.param = label(a.param);
    return t(e.key, a);
  }
  if (e && e.key) return t(e.key, e.args || {});
  console.error(e);
  return t("ui.failed", { why: String(e && e.message || e) });
}
export function formulaMessage(e) {
  const a = { ...e.args };
  if (a.name && a.name !== String(a.name).trim()) a.name = String(a.name).trim();
  if (e.code === "UNITS") a.hint = a.hint ? t("ui.formula.didYouMean", { hint: a.hint }) : "";
  let s = t(e.key, a);
  if (e.code === "KIND" && e.args.hint) s += t("ui.formula.didYouMean", { hint: e.args.hint });
  if (e.code === "SYNTAX" && e.args.hint && e.args.hint !== "empty" && e.args.hint !== "end") s += t("ui.formula.expected", { what: e.args.hint });
  return s;
}
// "Duvar e12" for an id, a parameter label for a key
export function describe(p, id) {
  const el = M.element(p, id);
  if (el) return t("cat." + el.category) + (el.values.name ? " " + say(el.values.name) : el.values.mark ? " " + el.values.mark : " " + el.id);
  const x = M.get(p, id); if (x) return say(x.name);
  return t("param." + id) !== "param." + id ? label(id) : String(id);
}
// runs an edit; a refusal of the kernel becomes a notice (nothing changes)
export function attempt(fn, opts) {
  try { const out = fn(project()); const p = Array.isArray(out) ? out[0] : out; commit(p, typeof opts === "function" ? opts(out) : opts); return out; }
  catch (e) { notify(message(e), "error"); return null; }
}
export function notify(text, kind = "info") { S.notice = { text, kind, at: Date.now() }; emit("notice"); }
