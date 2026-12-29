// Revisions, revision clouds and their tags (p2b-spec.md §2.5, §3.5; behaviour-map §31). Pure.
//   revisions(p), revision(p, id), addRevision(p, patch?) -> [p, id], setRevision(p, id, patch), moveRevision(p, id,
//   -1 | +1), removeRevision(p, id), setRevisionSettings(p, {by, arcLength}), sequenceOf(p, id), revisionNumber(p, id)
//   sheetRevisions(p, ev, sheetId) -> [{id, seq, number, description, date, auto}], currentRevision(p, ev, sheetId)
//   addCloud(p, {view | sheet, loops, flip, revision}) -> [p, id], setCloudRevision(p, id, revisionId), cloudsOf(p, revId)
//   addSheetTag(p, {sheet, host, at}) -> [p, id]   (a revision tag on a sheet, for a cloud on that sheet)
// Rules: the Sequence is the order (always at least one revision); a numeric revision's number is its rank among the
// numeric ones (1, 2, …), an alphanumeric one's among the alphanumeric ones (A … Z, AA, AB, …), "none" has none
// (our reading where behaviour-map §31 is UNVERIFIED). An issued revision is locked (ISSUED_LOCKED) except for being
// un-issued, keeps its number (a reorder, delete or numbering change that would renumber it is refused), cannot be given to a cloud (REVISION_ISSUED) and its clouds cannot be edited, moved or deleted
// (ISSUED_LOCKED). A new cloud takes the last revision in the sequence that is not issued (ALL_ISSUED if none).
import * as M from "../model.js";
import * as G from "../geom/util.js";
import * as VM from "../views/model.js";
import * as SM from "./model.js";
import { registerDerived } from "../evaluate.js";
import { registerAnnot, annotDrawer, INK } from "../views/render.js";
import { cloudPath } from "./clouds.js";
import "../annot/model.js";   // (the tag drawer is registered before it is wrapped below)

const fail = (code, args) => { throw new M.ModelError(code, args); };
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const list = (p) => p.revisions || [];
export const NUMBERINGS = ["numeric", "alpha", "none"];
export const SHOWS = ["cloudtag", "tag", "none"];
const TEXT = ["date", "description", "issuedTo", "issuedBy"];
export const revisions = (p) => list(p);
export const revision = (p, id) => list(p).find(r => r.id === id) || null;
export const settings = (p) => p.revisionSettings || { by: "project", arcLength: 6 };
export const sequenceOf = (p, id) => list(p).findIndex(r => r.id === id) + 1;
function check(r) {
  if (!NUMBERINGS.includes(r.numbering)) fail("KIND", { param: "numbering", kind: "choice" });
  if (!SHOWS.includes(r.show)) fail("KIND", { param: "show", kind: "choice" });
  for (const k of TEXT) if (typeof r[k] !== "string") fail("KIND", { param: k, kind: "text" });
  if (typeof r.issued !== "boolean") fail("KIND", { param: "issued", kind: "yesno" });
  return r;
}
const pick = (patch) => { const out = {}; for (const [k, x] of Object.entries(patch || {})) { if (![...TEXT, "numbering", "show", "issued"].includes(k)) fail("UNKNOWN_PARAM", { param: k }); out[k] = x; } return out; };
export function addRevision(p, patch = {}) {
  const r = check({ ...M.revisionDefaults(), ...pick(patch) });
  let id; [p, id] = take(p, "r");
  return [{ ...p, revisions: [...list(p), { id, ...r }] }, id];
}
// an issued revision keeps its number: a change that would renumber one is refused (ISSUED_LOCKED; our rule, what the
// other program does here is UNVERIFIED, behaviour-map §31; review P5)
const keepIssued = (prev, next) => {
  for (const r of list(prev)) if (r.issued && revision(next, r.id)?.issued && revisionNumber(next, r.id) !== revisionNumber(prev, r.id)) fail("ISSUED_LOCKED");
  return next;
};
export function setRevision(p, id, patch = {}) {
  const r = revision(p, id); if (!r) fail("NO_REVISION", { id });
  const x = pick(patch);
  if (r.issued && !(Object.keys(x).length === 1 && x.issued === false)) { if (Object.keys(x).every(k => x[k] === r[k])) return p; fail("ISSUED_LOCKED"); }
  const next = { ...p, revisions: list(p).map(q => (q.id === id ? check({ ...q, ...x }) : q)) };
  return keepIssued(p, next);
}
export function moveRevision(p, id, dir) {
  const i = list(p).findIndex(r => r.id === id); if (i < 0) fail("NO_REVISION", { id });
  const j = i + (dir < 0 ? -1 : 1); if (j < 0 || j >= list(p).length) return p;
  const out = list(p).slice(); [out[i], out[j]] = [out[j], out[i]];
  return keepIssued(p, { ...p, revisions: out });
}
export const cloudsOf = (p, revId) => p.elements.filter(e => e.category === "revcloud" && e.values.revision === revId);
export function removeRevision(p, id) {
  const r = revision(p, id); if (!r) fail("NO_REVISION", { id });
  if (r.issued) fail("REVISION_ISSUED");
  if (list(p).length <= 1) fail("LAST_REVISION");
  const gone = new Set(cloudsOf(p, id).map(e => e.id));
  for (const e of p.elements) if (e.geom && e.geom.host && gone.has(e.geom.host)) gone.add(e.id);
  return keepIssued(p, { ...p, revisions: list(p).filter(q => q.id !== id), elements: p.elements.filter(e => !gone.has(e.id)),
    sheets: (p.sheets || []).map(s => (s.revisions.includes(id) ? { ...s, revisions: s.revisions.filter(x => x !== id) } : s)) });
}
export function setRevisionSettings(p, patch = {}) {
  const s = { ...settings(p) };
  for (const [k, x] of Object.entries(patch)) {
    if (k === "by") { if (x !== "project" && x !== "sheet") fail("KIND", { param: "by", kind: "choice" }); s.by = x; }
    else if (k === "arcLength") { if (!(Number.isFinite(x) && x >= 1 && x <= 50)) fail("RANGE", { param: "arcLength", range: "1–50" }); s.arcLength = x; }
    else fail("UNKNOWN_PARAM", { param: k });
  }
  return { ...p, revisionSettings: s };
}
const alpha = (n) => { let s = ""; for (n = n - 1; n >= 0; n = Math.floor(n / 26) - 1) s = String.fromCharCode(65 + (n % 26)) + s; return s; };
export function revisionNumber(p, id) {
  const r = revision(p, id); if (!r || r.numbering === "none") return "";
  const rank = list(p).slice(0, list(p).indexOf(r) + 1).filter(q => q.numbering === r.numbering).length;
  return r.numbering === "alpha" ? alpha(rank) : String(rank);
}

// ---------- the revisions of a sheet ----------
const loopsBox = (loops) => { const pts = loops.flat(); return [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))]; };
const meets = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
// the clouds a sheet shows: its own, and those in its placed views inside the viewport box
export function cloudsOnSheet(p, ev, sheetId) {
  const out = p.elements.filter(e => e.category === "revcloud" && e.geom.sheet === sheetId);
  for (const vp of SM.viewportsOf(p, sheetId)) {
    const host = VM.annotHost(p, vp.geom.placed), box = SM.localBox(p, ev, vp.geom.placed);
    for (const e of p.elements) if (e.category === "revcloud" && e.geom.view === host && meets(loopsBox(e.geom.loops), box)) out.push(e);
  }
  return out;
}
export function sheetRevisions(p, ev, sheetId) {
  const s = SM.sheet(p, sheetId); if (!s) fail("NO_SHEET", { id: sheetId });
  const auto = new Set(cloudsOnSheet(p, ev, sheetId).map(e => e.values.revision));
  const out = list(p).filter(r => auto.has(r.id) || s.revisions.includes(r.id));
  const by = settings(p).by;
  return out.map((r, i) => ({ id: r.id, seq: sequenceOf(p, r.id), number: by === "sheet" ? String(i + 1) : revisionNumber(p, r.id), description: r.description, date: r.date, issuedTo: r.issuedTo, issuedBy: r.issuedBy, auto: auto.has(r.id) }));
}
export function currentRevision(p, ev, sheetId) { const l = sheetRevisions(p, ev, sheetId); return l.length ? l.at(-1) : null; }
// a cloud's number as a sheet shows it: per project, or its revision's place among the sheet's revisions
export function numberOnSheet(p, ev, sheetId, revId) {
  if (settings(p).by !== "sheet") return revisionNumber(p, revId);
  const r = sheetRevisions(p, ev, sheetId).find(x => x.id === revId); return r ? r.number : "";
}

// ---------- clouds ----------
export function defaultRevision(p) {
  const open = list(p).filter(r => !r.issued); if (!open.length) fail("ALL_ISSUED");
  return open.at(-1).id;
}
function checkLoops(loops) {
  if (!Array.isArray(loops) || !loops.length) fail("NO_POINT");
  return loops.map(l => { const why = Array.isArray(l) && l.length >= 3 ? G.loopProblem(l) : "SKETCH_OPEN"; if (why) fail(why); return G.ccw(l.map(q => [q[0], q[1]])); });
}
export function addCloud(p, { view, sheet, loops, flip = false, revision: revId, values = {} } = {}) {
  let geom;
  if (sheet !== undefined) { if (!SM.sheet(p, sheet)) fail("NO_SHEET", { id: sheet }); geom = { sheet }; }
  else {
    const v = VM.view(p, view); if (!v) fail("NO_VIEW", { id: view });
    if (v.kind === "3d") fail("NO_3D");
    geom = { view: VM.annotHost(p, view) };
  }
  const rid = revId === undefined || revId === null ? defaultRevision(p) : revId, r = revision(p, rid);
  if (!r) fail("NO_REVISION", { id: rid });
  if (r.issued) fail("REVISION_ISSUED");
  let fid; [p, fid] = M.ensureFamily(p, "sys.revcloud"); [p] = M.ensureFamily(p, "tag.revcloud");
  return M.addElement(p, { type: M.family(p, fid).types[0].id, category: "revcloud", values: { mark: "", comments: "", ...values, revision: rid }, geom: { ...geom, loops: checkLoops(loops), flip: !!flip } });
}
const locked = (p, e) => e && e.category === "revcloud" && !!revision(p, e.values.revision)?.issued;
export function setCloudRevision(p, id, revId) {
  const e = M.element(p, id); if (!e || e.category !== "revcloud") fail("NO_ELEMENT", { id });
  if (locked(p, e)) fail("ISSUED_LOCKED");
  const r = revision(p, revId); if (!r) fail("NO_REVISION", { id: revId });
  if (r.issued) fail("REVISION_ISSUED");
  return { ...p, elements: p.elements.map(x => (x.id === id ? { ...x, values: { ...x.values, revision: revId } } : x)) };
}
// a revision tag on a sheet, for a cloud drawn on that sheet
export function addSheetTag(p, { sheet, host, at } = {}) {
  if (!SM.sheet(p, sheet)) fail("NO_SHEET", { id: sheet });
  const h = M.element(p, host); if (!h || h.category !== "revcloud" || h.geom.sheet !== sheet) fail("NO_TAG_FAMILY", { cat: h ? h.category : "?" });
  let fid; [p, fid] = M.ensureFamily(p, "tag.revcloud");
  return M.addElement(p, { type: M.family(p, fid).types[0].id, category: "tag", geom: { sheet, host, at: [at[0], at[1]] } });
}
// (the locks of issued revisions, for every edit of the model)
M.registerReshape("revcloud", (p, el, sh) => { if (locked(p, el)) fail("ISSUED_LOCKED"); return { ...p, elements: p.elements.map(x => (x.id === el.id ? { ...el, geom: { ...el.geom, loops: checkLoops(sh.loops || (sh.loop ? [sh.loop, ...el.geom.loops.slice(1)] : null)) } } : x)) }; });
M.registerAfterMove((p, prev) => { for (const e of prev.elements) if (locked(prev, e) && M.element(p, e.id) !== e) fail("ISSUED_LOCKED"); return p; });
M.registerBeforeRemove((p, ids) => { for (const id of ids) if (locked(p, M.element(p, id))) fail("ISSUED_LOCKED"); });
// a cloud's worked-out values (the revision's number per project, date and issue)
registerDerived("revcloud", (p, e) => { const r = revision(p, e.values.revision); return { revisionNumber: r ? revisionNumber(p, r.id) : "", revisionDate: r ? r.date : "", issuedTo: r ? r.issuedTo : "", issuedBy: r ? r.issuedBy : "" }; });

// ---------- drawing ----------
// a cloud as items in its view's (or the sheet's) units; Show "tag" leaves only a thin outline on screen, "none" nothing
export function cloudItems(p, el, unitsPerMm) {
  const r = revision(p, el.values.revision), show = r ? r.show : "cloudtag";
  if (show === "none") return [];
  const tv = M.typeValuesOf(p, el.type), arc = settings(p).arcLength * unitsPerMm;
  const d = el.geom.loops.map(l => cloudPath(l, arc, el.geom.flip)).join("");
  if (show === "tag") return [{ el: el.id, layer: "anno", d, stroke: "#9aa0a6", w: 1, dash: "dot", cls: "revcloud ghost", screenOnly: true }];
  return [{ el: el.id, layer: "anno", d, stroke: tv.color || INK, w: tv.weight || 4, cls: "revcloud" }];
}
registerAnnot("revcloud", (p, ev, eff, el, ctx) => cloudItems(p, el, ctx.mm(1)));
const tagDrawer = annotDrawer("tag");
registerAnnot("tag", (p, ev, eff, el, ctx) => {
  const h = M.element(p, el.geom.host);
  if (h && h.category === "revcloud" && (revision(p, h.values.revision)?.show === "none")) return [];
  return tagDrawer ? tagDrawer(p, ev, eff, el, ctx) : [];
});
