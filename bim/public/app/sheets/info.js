// Project information and the values a title block's labels show (p2b-spec.md §2.4, §3.3; behaviour-map §26). Pure.
//   FIELDS = {sheet: [...], project: [...]}; READ_ONLY; info(p); setInfo(p, patch)
//   labelValue(p, ev, sheetId, {scope, key}, lang) -> string;  setLabel(p, sheetId, {scope, key}, text) -> p
// A sheet field is the sheet's own (number, name, the people, its issue date; scale and current revision are worked
// out); a project field is one value for the whole project, so every sheet shows the same (Project name is the
// project's name).
import * as M from "../model.js";
import * as SM from "./model.js";
import * as RV from "./revisions.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
export const FIELDS = {
  sheet: ["number", "name", "drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate"],
  project: ["projectName", "projectNumber", "clientName", "projectAddress", "projectStatus", "projectIssueDate", "organizationName", "organizationDescription", "buildingName", "author"],
};
export const READ_ONLY = new Set(["scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate"]);
export const info = (p) => ({ ...Object.fromEntries(M.INFO_KEYS.map(k => [k, ""])), ...(p.info || {}), projectName: p.name });
export function setInfo(p, patch = {}) {
  let out = { ...p, info: { ...Object.fromEntries(M.INFO_KEYS.map(k => [k, ""])), ...(p.info || {}) } };
  for (const [k, x] of Object.entries(patch)) {
    if (typeof x !== "string") fail("KIND", { param: k, kind: "text" });
    if (k === "projectName") { const s = x.trim(); if (!s) fail("NAME_EMPTY"); out = { ...out, name: s }; }
    else if (M.INFO_KEYS.includes(k)) out = { ...out, info: { ...out.info, [k]: x } };
    else fail("UNKNOWN_PARAM", { param: k });
  }
  return out;
}
export function labelValue(p, ev, sheetId, { scope, key }, lang) {
  if (scope === "project") return info(p)[key] ?? "";
  const s = SM.sheet(p, sheetId); if (!s) return "";
  switch (key) {
    case "number": return s.number;
    case "name": return s.name;
    case "scale": return SM.sheetScale(p, ev, sheetId, lang);
    case "currentRevision": { const r = RV.currentRevision(p, ev, sheetId); return r ? r.number || String(r.seq) : ""; }
    case "currentRevisionDescription": { const r = RV.currentRevision(p, ev, sheetId); return r ? r.description : ""; }
    case "currentRevisionDate": { const r = RV.currentRevision(p, ev, sheetId); return r ? r.date : ""; }
  }
  return s.values[key] ?? "";
}
export function setLabel(p, sheetId, { scope, key }, text) {
  if (scope === "project") return setInfo(p, { [key]: String(text ?? "") });
  if (READ_ONLY.has(key)) fail("READ_ONLY", { param: key });
  if (!FIELDS.sheet.includes(key)) fail("UNKNOWN_PARAM", { param: key });
  return SM.setSheet(p, sheetId, { [key]: String(text ?? "") });
}
