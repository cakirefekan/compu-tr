// The sheet list (p2b-spec.md §2.6; behaviour-map §30): a schedule of category "sheet" whose rows are the sheets with
// Appears in sheet list on, sorted by number when made (our rule). Editing a cell edits the sheet. Registered into
// schedule.js at import.
import * as M from "../model.js";
import * as SC from "../schedule.js";
import * as SM from "./model.js";
import * as RV from "./revisions.js";
import { t } from "../i18n.js";

export const KEYS = ["number", "name", "drawnBy", "checkedBy", "designedBy", "approvedBy", "issueDate", "scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate"];
const RO = new Set(["scale", "currentRevision", "currentRevisionDescription", "currentRevisionDate"]);
export function sheetRow(p, ev, s, lang) {
  const r = RV.currentRevision(p, ev, s.id);
  return { id: s.id, values: { number: s.number, name: s.name, ...Object.fromEntries(SM.VALUE_KEYS.filter(k => k !== "scaleOverride").map(k => [k, s.values[k] || ""])),
    scale: SM.sheetScale(p, ev, s.id, lang), currentRevision: r ? r.number || String(r.seq) : "", currentRevisionDescription: r ? r.description : "", currentRevisionDate: r ? r.date : "" } };
}
SC.registerSource("sheet", {
  fields: (p, lang) => KEYS.map(k => ({ key: k, label: t("tb.f." + k, {}, lang), kind: "text", readOnly: RO.has(k) })),
  rows: (p, ev, lang) => SM.sheets(p).filter(s => s.inList).map(s => sheetRow(p, ev, s, lang)),
  set: (p, ev, ids, key, text) => {
    if (RO.has(key) || key === "count") throw new M.ModelError("READ_ONLY", { param: key });
    if (!KEYS.includes(key)) throw new M.ModelError("UNKNOWN_PARAM", { param: key });
    return ids.reduce((q, id) => SM.setSheet(q, id, { [key]: String(text ?? "") }), p);
  },
  defaults: ["number", "name"], sort: ["number"], name: (lang) => t("sheet.listName", {}, lang),
});
