// The interface's state: the project's history (undo/redo over immutable projects), its evaluation, the level whose
// plan is shown, the selection and the tool. Every change goes through commit(); listeners draw again.
import * as M from "../model.js";
import * as H from "../history.js";
import { evaluate } from "../evaluate.js";
import { t, say, label } from "../i18n.js";
import { FormulaError } from "../formula.js";

export const S = { h: null, ev: null, level: null, sel: [], tool: "select", mode: {}, place: {}, notice: null, view: "both" };
const listeners = new Set();
export const on = (fn) => listeners.add(fn);
export const project = () => S.h.present;
export function emit(what = "all") { for (const fn of listeners) fn(what); }

// a new project, an opened one, or the one kept from the last visit
export function load(p) {
  S.h = H.start(p); S.ev = evaluate(p); S.sel = [];
  const ls = M.levels(p).filter(l => l.values.makePlan !== false);
  S.level = (ls[0] || M.levels(p)[0]).id;
  emit("load");
}
function settle() {
  const p = project();
  S.ev = evaluate(p, S.ev);
  S.sel = S.sel.filter(id => M.element(p, id));
  if (!M.element(p, S.level)) S.level = M.levels(p)[0].id;
}
export function commit(p, { select } = {}) {
  if (p === project()) return false;
  S.h = H.push(S.h, { ...p, modified: new Date().toISOString() });
  if (select) S.sel = select;
  settle(); S.notice = null; emit(); return true;
}
export function undo() { if (!H.canUndo(S.h)) return; S.h = H.undo(S.h); settle(); emit(); }
export function redo() { if (!H.canRedo(S.h)) return; S.h = H.redo(S.h); settle(); emit(); }
export const canUndo = () => H.canUndo(S.h);
export const canRedo = () => H.canRedo(S.h);
export function select(ids) { S.sel = [...new Set(ids)]; emit("sel"); }
export function setLevel(id) { S.level = id; emit("level"); }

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
