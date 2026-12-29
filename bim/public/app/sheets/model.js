// Sheets, their title blocks, viewports and placed schedules (p2b-spec.md §2.1–§2.3, §3.1, §3.2; behaviour-map
// §25–§28). Pure, like model.js: every operation returns a new project; a refusal throws ModelError and changes
// nothing. Sheets are not views and not elements: they live in project.sheets (ids "sh<n>"). Title blocks, viewports
// and placed schedules are elements whose geom names their sheet (geom.sheet), so that selection, Delete, Pin, undo,
// the type selector and the type editor work for them as for every element.
//   sheets:     addSheet, setSheet, removeSheet, nextNumber, sheets, sheet, sheetOf, sheetScale, paperOf, ensureTitleblocks,
//               titleblockOf, setTitleblock, placeTitleblock, viewportsOf, schedulesOn
//   viewports:  placeView, placeSchedule, moveViewport, setViewportCrop, setViewportCropSize, setViewScaleOnSheet,
//               setTitle, setTitleOnSheet, viewportBox, viewportAt, localBox, placeable, titleOf, titleShown
//   sheet sets: saveSheetSet, removeSheetSet
// A viewport's geom: {sheet, placed: viewId, at: [x, y] (where the view's origin u = v = 0 lies on the paper, mm),
// titleAt: [dx, dy] (the title's upper left from the viewport box's lower left, mm), titleLen (mm; 0: the title's
// width)}. Paper: mm, origin at the lower left, y up. x = at.x + u * 10 / scale (u in cm).
import * as M from "../model.js";
import * as VM from "../views/model.js";
import { effective } from "../views/effective.js";
import { drawing } from "../views/render.js";
import { evaluate } from "../evaluate.js";
import { t, lang as uiLang } from "../i18n.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const list = (p) => p.sheets || [];
const nat = new Intl.Collator("tr", { numeric: true });
const isPt = (a) => Array.isArray(a) && a.length >= 2 && Number.isFinite(a[0]) && Number.isFinite(a[1]);
const putEl = (p, el) => ({ ...p, elements: p.elements.map(e => (e.id === el.id ? el : e)) });
export const PLACEABLE = ["plan", "ceiling", "section", "elevation", "callout", "drafting"];
export const VALUE_KEYS = ["drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scaleOverride"];
export const NO_TB_PAPER = [420, 297];   // a sheet without a title block: A3 landscape (our rule)
export const isSheetId = (id) => typeof id === "string" && /^sh\d+$/.test(id);

// ---------- reading ----------
export const sheet = (p, id) => list(p).find(s => s.id === id) || null;
export const sheets = (p) => list(p).slice().sort((a, b) => nat.compare(a.number, b.number));
const onSheet = (p, id, cat) => p.elements.filter(e => e.category === cat && e.geom && e.geom.sheet === id);
export const titleblockOf = (p, id) => onSheet(p, id, "titleblock")[0] || null;
export const viewportsOf = (p, id) => onSheet(p, id, "viewport");
export const schedulesOn = (p, id) => onSheet(p, id, "schedview");
export const viewportOfView = (p, viewId) => p.elements.find(e => e.category === "viewport" && e.geom && e.geom.placed === viewId) || null;
export function sheetOf(p, viewId) { const vp = viewportOfView(p, viewId); return vp ? vp.geom.sheet : null; }
export function paperOf(p, id) {
  const s = sheet(p, id); if (!s) fail("NO_SHEET", { id });
  const tb = titleblockOf(p, id);
  if (tb) { const v = M.typeValuesOf(p, tb.type); return [v.paperW, v.paperH]; }
  return (s.paper || NO_TB_PAPER).slice();
}
const scaleText = (n) => "1 : " + n;
// the sheet's Scale: one scale "1 : n", several "As indicated", none "" (behaviour-map §25); an override wins
export function sheetScale(p, ev, id, lang = uiLang()) {
  const s = sheet(p, id); if (!s) fail("NO_SHEET", { id });
  if (s.values.scaleOverride) return s.values.scaleOverride;
  const scales = [...new Set(viewportsOf(p, id).map(vp => effective(p, vp.geom.placed)?.scale).filter(Boolean))];
  return !scales.length ? "" : scales.length === 1 ? scaleText(scales[0]) : t("sheet.asIndicated", {}, lang);
}
export function nextNumber(p) {
  const all = list(p), taken = new Set(all.map(s => s.number));
  // (from the highest number that ends in digits, in natural order, not the last made: review P7; none: A101)
  const numbered = all.map(s => s.number).filter(x => /\d\D*$/.test(x)).sort(nat.compare);
  let n = numbered.length ? numbered.at(-1) : null;
  const bump = (x) => { const m = /^(.*?)(\d+)(\D*)$/.exec(x); return m ? m[1] + String(Number(m[2]) + 1).padStart(m[2].length, "0") + m[3] : x + "-1"; };
  if (!n) n = "A101"; else n = bump(n);
  while (taken.has(n)) n = bump(n);
  return n;
}

// ---------- sheets ----------
function checkNumber(p, number, except) {
  const s = String(number ?? "").trim(); if (!s) fail("SHEET_NUMBER_EMPTY");
  if (list(p).some(x => x.id !== except && x.number === s)) fail("SHEET_NUMBER_TAKEN", { number: s });
  return s;
}
// the title block families of the library loaded (both on first use)
export function ensureTitleblocks(p) {
  for (const lib of ["titleblock.std", "titleblock.plain"]) [p] = M.ensureFamily(p, lib);
  return p;
}
// a title block type of the library by its type name ("type.tb.A3"), loaded as needed: [p, typeId]
export function titleblockType(p, name = "type.tb.A3", libId = "titleblock.std") {
  let fid; [p, fid] = M.ensureFamily(p, libId);
  const ty = M.family(p, fid).types.find(x => x.name === name) || M.family(p, fid).types[0];
  return [p, ty.id];
}
export function addSheet(p, { number, name, titleblockType: tb = null, lang = uiLang() } = {}) {
  const num = number === undefined || number === null ? nextNumber(p) : checkNumber(p, number);
  const nm = name === undefined || name === null ? t("sheet.unnamed", {}, lang) : String(name).trim();
  if (!nm) fail("SHEET_NAME_EMPTY");
  if (tb !== null && M.familyOf(p, M.type(p, tb) || { id: tb })?.category !== "titleblock") fail("NO_TYPE", { id: tb });
  let id; [p, id] = take(p, "sh");
  const s = { id, number: num, name: nm, values: Object.fromEntries(VALUE_KEYS.map(k => [k, ""])), inList: true, revisions: [], paper: tb ? null : NO_TB_PAPER.slice() };
  p = { ...p, sheets: [...list(p), s] };
  if (tb) [p] = placeTitleblock(p, id, tb);
  return [p, id];
}
export function setSheet(p, id, patch = {}) {
  const s = sheet(p, id); if (!s) fail("NO_SHEET", { id });
  const next = { ...s, values: { ...s.values } };
  for (const [k, x] of Object.entries(patch)) {
    if (k === "number") next.number = checkNumber(p, x, id);
    else if (k === "name") { const v = String(x ?? "").trim(); if (!v) fail("SHEET_NAME_EMPTY"); next.name = v; }
    else if (k === "values") for (const [vk, vx] of Object.entries(x || {})) { if (!VALUE_KEYS.includes(vk)) fail("UNKNOWN_PARAM", { param: vk }); if (typeof vx !== "string") fail("KIND", { param: vk, kind: "text" }); next.values[vk] = vx; }
    else if (VALUE_KEYS.includes(k)) { if (typeof x !== "string") fail("KIND", { param: k, kind: "text" }); next.values[k] = x; }
    else if (k === "inList") { if (typeof x !== "boolean") fail("KIND", { param: k, kind: "yesno" }); next.inList = x; }
    else if (k === "revisions") { if (!Array.isArray(x) || x.some(r => !(p.revisions || []).some(q => q.id === r))) fail("NO_REVISION", { id: String(x) }); next.revisions = [...new Set(x)]; }
    else if (k === "paper") { if (!(Array.isArray(x) && x.length === 2 && x.every(v => Number.isFinite(v) && v > 0))) fail("KIND", { param: "paper", kind: "length" }); next.paper = x.slice(); }
    else fail("UNKNOWN_PARAM", { param: k });
  }
  return { ...p, sheets: list(p).map(x => (x.id === id ? next : x)) };
}
// a sheet removed with its title block, viewports, placed schedules and its own clouds and tags (views stay)
export function removeSheet(p, id) {
  if (!sheet(p, id)) fail("NO_SHEET", { id });
  const gone = new Set(p.elements.filter(e => e.geom && e.geom.sheet === id).map(e => e.id));
  for (const e of p.elements) if (e.geom && e.geom.host && gone.has(e.geom.host)) gone.add(e.id);
  M.checkRemovable(p, [...gone]);   // (an issued revision's cloud is locked, as for the Delete key: review P6)
  return { ...p, sheets: list(p).filter(s => s.id !== id), elements: p.elements.filter(e => !gone.has(e.id)),
    sheetSets: (p.sheetSets || []).map(x => ({ ...x, sheets: x.sheets.filter(s => s !== id) })) };
}
// the title block of a sheet: placed (TITLEBLOCK_TAKEN when it has one), changed (the type selector; another family:
// replaced in place), removed (null: the viewports and schedules stay, behaviour-map §26)
export function placeTitleblock(p, sheetId, typeId) {
  if (!sheet(p, sheetId)) fail("NO_SHEET", { id: sheetId });
  if (titleblockOf(p, sheetId)) fail("TITLEBLOCK_TAKEN");
  return M.addElement(p, { type: typeId, category: "titleblock", geom: { sheet: sheetId, at: [0, 0] } });
}
export function setTitleblock(p, sheetId, typeId) {
  if (!sheet(p, sheetId)) fail("NO_SHEET", { id: sheetId });
  const tb = titleblockOf(p, sheetId);
  if (typeId === null) { if (!tb) return p; const paper = paperOf(p, sheetId); p = { ...p, elements: p.elements.filter(e => e.id !== tb.id) }; return { ...p, sheets: list(p).map(s => (s.id === sheetId ? { ...s, paper } : s)) }; }
  if (!tb) return placeTitleblock(p, sheetId, typeId)[0];
  const ty = M.type(p, typeId), fam = ty && M.familyOf(p, ty); if (!fam || fam.category !== "titleblock") fail("NO_TYPE", { id: typeId });
  if (fam.id === tb.family) return M.changeType(p, tb.id, typeId);
  return putEl(p, { ...tb, family: fam.id, type: typeId });
}

// ---------- viewports ----------
export const placeable = (v) => !!v && PLACEABLE.includes(v.kind);
const BOX = new WeakMap();
// the box a view takes on a sheet, in its own coordinates (cm): the annotation crop when on, else the model crop when
// on, else the drawing's extent (behaviour-map §28; P2a toSvgString's rule)
export function localBox(p, ev, viewId) {
  let m = BOX.get(p); if (!m) { m = new Map(); BOX.set(p, m); }
  if (m.has(viewId)) return m.get(viewId);
  const e = effective(p, viewId); if (!e) fail("NO_VIEW", { id: viewId });
  let b;
  if (e.crop && e.crop.on && e.crop.box) {
    b = e.crop.box.slice();
    if (e.crop.annotation) { const g = (e.crop.pad || 0) * e.scale / 10; b = [b[0] - g, b[1] - g, b[2] + g, b[3] + g]; }
  } else b = drawing(p, ev, viewId, { forSheet: true, forExport: true }).extent.slice();
  m.set(viewId, b); return b;
}
const vpOf = (p, id) => { const e = M.element(p, id); if (!e || e.category !== "viewport") fail("NO_ELEMENT", { id }); return e; };
const kOf = (p, vp) => 10 / effective(p, vp.geom.placed).scale;
export function viewportBox(p, ev, id) {
  const vp = vpOf(p, id), b = localBox(p, ev, vp.geom.placed), k = kOf(p, vp), a = vp.geom.at;
  return [a[0] + b[0] * k, a[1] + b[1] * k, a[0] + b[2] * k, a[1] + b[3] * k];
}
// the viewport under a paper point (the last placed on top); null when none
export function viewportAt(p, ev, sheetId, q, { all = false } = {}) {
  const hits = viewportsOf(p, sheetId).filter(vp => { const b = viewportBox(p, ev, vp.id); return q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]; }).reverse().map(vp => vp.id);
  return all ? hits : hits[0] || null;
}
function freeDetail(p, sheetId) { const used = new Set(viewportsOf(p, sheetId).map(vp => String(vp.values.detailNumber))); let n = 1; while (used.has(String(n))) n++; return String(n); }
export function placeView(p, ev, { sheet: sheetId, view: viewId, at = null, type } = {}) {
  const s = sheet(p, sheetId); if (!s) fail("NO_SHEET", { id: sheetId });
  const v = VM.view(p, viewId); if (!v) fail("NO_VIEW", { id: viewId });
  if (!placeable(v)) fail("VIEW_KIND", { kind: v.kind });
  const was = viewportOfView(p, viewId);
  if (was) fail("VIEW_ON_SHEET", { sheet: sheet(p, was.geom.sheet)?.number || "?" });
  let fid; [p, fid] = M.ensureFamily(p, "sys.viewport");
  const ty = type || M.family(p, fid).types[0].id;
  const paper = paperOf(p, sheetId), c = isPt(at) ? at : [paper[0] / 2, paper[1] / 2];
  const b = localBox(p, ev, viewId), k = 10 / effective(p, viewId).scale;
  const origin = [c[0] - (b[0] + b[2]) / 2 * k, c[1] - (b[1] + b[3]) / 2 * k];
  return M.addElement(p, { type: ty, category: "viewport", values: { detailNumber: freeDetail(p, sheetId) }, geom: { sheet: sheetId, placed: viewId, at: origin, titleAt: [0, -3], titleLen: 0 } });
}
// a detail number typed on a viewport: unique on its sheet (DETAIL_TAKEN, our rule)
export function setDetailNumber(p, id, text) {
  const vp = vpOf(p, id), s = String(text ?? "").trim(); if (!s) fail("DETAIL_EMPTY");
  if (viewportsOf(p, vp.geom.sheet).some(x => x.id !== id && String(x.values.detailNumber) === s)) fail("DETAIL_TAKEN", { number: s });
  return putEl(p, { ...vp, values: { ...vp.values, detailNumber: s } });
}
export function placeSchedule(p, { sheet: sheetId, schedule, at = null } = {}) {
  if (!sheet(p, sheetId)) fail("NO_SHEET", { id: sheetId });
  if (!(p.schedules || []).some(s => s.id === schedule)) fail("NO_SCHEDULE", { id: schedule });
  if (schedulesOn(p, sheetId).some(e => e.geom.schedule === schedule)) fail("SCHEDULE_TWICE");
  let fid; [p, fid] = M.ensureFamily(p, "sys.schedview");
  const paper = paperOf(p, sheetId), q = isPt(at) ? [at[0], at[1]] : [20, paper[1] - 20];
  return M.addElement(p, { type: M.family(p, fid).types[0].id, category: "schedview", geom: { sheet: sheetId, schedule, at: q } });
}
export const moveViewport = (p, id, d) => M.move(p, [id], d);
// the view's crop set from a box on the paper (behaviour-map §28: resizing the viewport is resizing the view's crop);
// the crop turns on; with the annotation crop on, the box is the annotation crop (its gap kept); the model stays where
// it is on the paper (geom.at unchanged)
export function setViewportCrop(p, ev, id, box) {
  const vp = vpOf(p, id), vid = vp.geom.placed, v = VM.view(p, vid), e = effective(p, vid), k = 10 / e.scale, a = vp.geom.at;
  if (!(Array.isArray(box) && box.length === 4 && box.every(Number.isFinite))) fail("KIND", { param: "crop", kind: "length" });
  const lo = [Math.min(box[0], box[2]), Math.min(box[1], box[3])], hi = [Math.max(box[0], box[2]), Math.max(box[1], box[3])];
  const pad = v.crop.annotation ? (v.crop.pad || 0) : 0;
  if (hi[0] - lo[0] - 2 * pad < 1 || hi[1] - lo[1] - 2 * pad < 1) fail("CROP_SMALL");
  const local = [(lo[0] + pad - a[0]) / k, (lo[1] + pad - a[1]) / k, (hi[0] - pad - a[0]) / k, (hi[1] - pad - a[1]) / k].map(x => Math.round(x * 1000) / 1000);
  return VM.setView(p, vid, { crop: { ...v.crop, on: true, box: local } });
}
// the crop's width and height typed in paper mm, about the box's centre
export function setViewportCropSize(p, ev, id, { w, h } = {}) {
  const b = viewportBox(p, ev, id), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  const W = w ?? b[2] - b[0], H = h ?? b[3] - b[1];
  if (!(W > 0 && H > 0)) fail("CROP_SMALL");
  return setViewportCrop(p, ev, id, [c[0] - W / 2, c[1] - H / 2, c[0] + W / 2, c[1] + H / 2]);
}
// the view's scale changed from the sheet: the viewport box keeps its centre on the paper (our rule)
export function setViewScaleOnSheet(p, ev, id, scale) {
  const vp = vpOf(p, id), b = viewportBox(p, ev, id), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], v = VM.view(p, vp.geom.placed);
  p = VM.setView(p, v.primary || v.id, { scale });
  const lb = localBox(p, ev, v.id), k = 10 / effective(p, v.id).scale;
  return putEl(p, { ...M.element(p, id), geom: { ...vp.geom, at: [c[0] - (lb[0] + lb[2]) / 2 * k, c[1] - (lb[1] + lb[3]) / 2 * k] } });
}
export function setTitle(p, id, { titleAt, titleLen } = {}) {
  const vp = vpOf(p, id), g = { ...vp.geom };
  if (titleAt !== undefined) { if (!isPt(titleAt)) fail("NO_POINT"); g.titleAt = [titleAt[0], titleAt[1]]; }
  if (titleLen !== undefined) { if (!(Number.isFinite(titleLen) && titleLen >= 0)) fail("KIND", { param: "titleLen", kind: "length" }); g.titleLen = titleLen; }
  return putEl(p, { ...vp, geom: g });
}
export const setTitleOnSheet = (p, viewId, text) => VM.setView(p, viewId, { titleOnSheet: String(text ?? "") });
// the words a viewport's title shows: Title on sheet, else the view's name (behaviour-map §28)
export function titleOf(p, viewId) { const v = VM.view(p, viewId); return v ? v.titleOnSheet || v.name : ""; }
// does the viewport show a title? (its type: Title none, Show title never / multiple with one viewport on the sheet)
export function titleShown(p, id) {
  const vp = vpOf(p, id), tv = M.typeValuesOf(p, vp.type);
  if (tv.title === "none" || tv.showTitle === "never") return false;
  if (tv.showTitle === "multiple") return viewportsOf(p, vp.geom.sheet).length > 1;
  return true;
}

// ---------- sheet sets (the PDF dialog's saved sets, behaviour-map §32) ----------
export function saveSheetSet(p, { name, sheets: ids } = {}) {
  const nm = String(name ?? "").trim(); if (!nm) fail("NAME_EMPTY");
  if (!Array.isArray(ids) || ids.some(id => !sheet(p, id))) fail("NO_SHEET", { id: String(ids) });
  const had = (p.sheetSets || []).find(x => x.name === nm);
  if (had) return [{ ...p, sheetSets: p.sheetSets.map(x => (x.id === had.id ? { ...x, sheets: ids.slice() } : x)) }, had.id];
  let id; [p, id] = take(p, "ss");
  return [{ ...p, sheetSets: [...(p.sheetSets || []), { id, name: nm, sheets: ids.slice() }] }, id];
}
export function removeSheetSet(p, id) {
  if (!(p.sheetSets || []).some(x => x.id === id)) fail("NO_SHEET_SET", { id });
  return { ...p, sheetSets: p.sheetSets.filter(x => x.id !== id) };
}

// ---------- a viewport reshaped by its handles (ui/sheets.js): {box} resizes the view's crop, {at} moves it,
// {titleAt} moves the title, {titleLen} sets the extension line's length ----------
M.registerReshape("viewport", (p, el, sh) => {
  if (sh.box) return setViewportCrop(p, evaluate(p), el.id, sh.box);
  if (sh.at) { if (!isPt(sh.at)) fail("NO_POINT"); return putEl(p, { ...el, geom: { ...el.geom, at: [sh.at[0], sh.at[1]] } }); }
  return setTitle(p, el.id, { titleAt: sh.titleAt, titleLen: sh.titleLen });
});
