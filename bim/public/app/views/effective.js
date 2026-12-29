// A view's effective properties and what it shows of each element (p2a-spec.md §3.4). Pure.
//   effective(p, viewId, temp?) -> Eff: the view with its assigned template's included values (assign and template
//     edits write them into the view, so they are already there), a dependent's primary values (all but its name and
//     crop), an elevation's automatic heights, and: drawAs, controlled (Set of fields), dependent, annotHost, level.
//     temp (session state, never saved): {props} applies temporary view properties on top (behaviour-map §17).
//   visibility(p, ev, eff, el, temp?) -> {visible, halftone, proj, cut, fill, transparency, detail, hiddenBy, revealed}
//     element override > category override (the template's when it includes them: already in the view) > defaults;
//     temp: {hide: {cats, els}, isolate: {cats, els}, reveal}; reveal shows what overrides hid, in colour, and puts
//     everything else in halftone (behaviour-map §17). An annotation whose host is not visible is not visible (§15).
import * as VM from "./model.js";
import * as M from "../model.js";

export const ANNOTATION = new Set(["text", "tag", "dimension", "detailline", "region", "detail", "insulation"]);
// (P2b) sheet categories: title blocks, viewports and placed schedules live on sheets (geom.sheet), never in a view;
// revision clouds are annotations of a view or of a sheet
export const SHEET_CATS = new Set(["titleblock", "viewport", "schedview"]);
ANNOTATION.add("revcloud"); for (const c of SHEET_CATS) ANNOTATION.add(c);
export const DETAIL_ITEMS = new Set(["detailline", "region", "detail", "insulation"]);
export const isAnnotation = (el) => ANNOTATION.has(el.category);
export function effective(p, viewId, temp) {
  const v = VM.view(p, viewId); if (!v) return null;
  const src = VM.source(p, v);
  const e = { ...src, id: v.id, name: v.name, kind: v.kind, subtype: v.subtype, crop: v.crop, primary: v.primary, refCallouts: v.refCallouts || [] };
  if (!v.primary) delete e.primary;
  e.dependent = !!v.primary;
  e.annotHost = VM.annotHost(p, viewId);
  e.drawAs = VM.drawAsOf(p, v);
  e.controlled = VM.controlledFields(p, v);
  e.overrides = src.overrides || { cat: {}, el: {} };
  if (e.section && e.section.auto) { const [lo, hi] = VM.levelZs(p); e.section = { ...e.section, z0: lo - 100, z1: hi + 400 }; }
  if (temp && temp.props) for (const [k, x] of Object.entries(temp.props)) if (x !== undefined && !["id", "kind", "primary", "parent"].includes(k)) e[k] = x;
  return e;
}
const merged = (a, b) => (a || b ? { ...(a || {}), ...(b || {}) } : undefined);
export function visibility(p, ev, eff, el, temp, depth = 0) {
  const co = eff.overrides.cat[el.category] || {}, eo = eff.overrides.el[el.id] || {};
  const annot = ANNOTATION.has(el.category);
  let hiddenBy = null;
  if (eo.visible === false) hiddenBy = "element";
  else if (co.visible === false && eo.visible !== true) hiddenBy = "category";
  else if (!annot && eff.display === "none" && el.category !== "grid" && el.category !== "level") hiddenBy = "display";
  let tempHidden = false;
  if (temp) {
    const h = temp.hide || {}, iso = temp.isolate || {};
    const hostId = el.geom && el.geom.host && el.geom.t !== undefined ? el.geom.host : null;
    if ((h.cats && h.cats.includes(el.category)) || (h.els && (h.els.includes(el.id) || (hostId && h.els.includes(hostId))))) tempHidden = true;
    const isoOn = (iso.cats && iso.cats.length) || (iso.els && iso.els.length);
    if (isoOn && !((iso.cats || []).includes(el.category) || (iso.els || []).includes(el.id) || (hostId && (iso.els || []).includes(hostId)))) tempHidden = true;
  }
  let hostHidden = false;
  if (annot && el.geom && el.geom.host && depth < 3) {
    const h = M.element(p, el.geom.host);
    if (!h) hostHidden = true;
    else { const hv = visibility(p, ev, eff, h, temp && { ...temp, reveal: false }, depth + 1); if (!hv.visible) hostHidden = true; }
  }
  const reveal = !!(temp && temp.reveal);
  let visible = !hiddenBy && !tempHidden && !hostHidden, halftone = !!(eo.halftone ?? co.halftone ?? false), revealed = false;
  if (!annot && eff.display === "halftone") halftone = true;
  if (reveal) {
    if (hiddenBy && !tempHidden) { visible = !hostHidden; halftone = false; revealed = true; }
    else halftone = true;
  }
  return {
    visible, halftone, revealed, hiddenBy: hiddenBy || (tempHidden ? "temporary" : hostHidden ? "host" : null),
    proj: merged(co.proj, eo.proj), cut: merged(co.cut, eo.cut), fill: merged(co.fill, eo.fill),
    transparency: eo.transparency ?? co.transparency ?? 0, detail: annot ? null : co.detail || eo.detail || null,
  };
}
