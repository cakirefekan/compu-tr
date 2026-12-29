// Sheets as PDF (p2b-spec.md §6; behaviour-map §32): one file with a page per sheet, or one file per sheet; each page is
// its sheet's paper (the title block's size), 1 mm on paper = 1 mm in the file (true scale); crop boundaries and
// screen-only marks are never printed. Through core/pdf.js sheetsPdf, unchanged.
//   sheetPages(p, ev, ids, {lang}) -> [{svg, paper, size, title, no}]
//   sheetsPdfFile(p, ev, ids, {lang, date, fonts}) -> Promise<Uint8Array>
//   sheetsPdfFiles(p, ev, ids, opts) -> Promise<[{name, bytes}]>;  sheetFileName(p, id) -> "<number>-<name>.pdf"
import { sheetsPdf } from "../../core/pdf.js";
import { sheetSvgString } from "../views/svg.js";
import { sheetDrawing } from "./render.js";
import * as SM from "./model.js";
import * as M from "../model.js";

export function sheetPages(p, ev, ids, { lang = "tr" } = {}) {
  if (!Array.isArray(ids) || !ids.length) throw new M.ModelError("NO_SHEET", { id: "" });
  return ids.map(id => {
    const s = SM.sheet(p, id); if (!s) throw new M.ModelError("NO_SHEET", { id });
    const d = sheetDrawing(p, ev, id, { lang, forExport: true }), [W, H] = d.paper;
    const { svg, paper, size } = sheetSvgString(d, { W, H });
    return { svg, paper, size, title: s.name, no: s.number };
  });
}
const meta = (p, lang, date, fonts) => ({ title: p.name, lang, date, fonts, creator: "bim.compu.tr", producer: "bim.compu.tr" });
export const sheetsPdfFile = (p, ev, ids, { lang = "tr", date = new Date(), fonts } = {}) => sheetsPdf(sheetPages(p, ev, ids, { lang }), meta(p, lang, date, fonts));
export async function sheetsPdfFiles(p, ev, ids, { lang = "tr", date = new Date(), fonts } = {}) {
  const out = [];
  for (const id of ids) out.push({ name: sheetFileName(p, id), bytes: await sheetsPdf(sheetPages(p, ev, [id], { lang }), meta(p, lang, date, fonts)) });
  return out;
}
// "<number>-<name>.pdf" (the hyphen as behaviour-map §32 quotes); characters a file name may not hold become "_"
export function sheetFileName(p, id) {
  const s = SM.sheet(p, id); if (!s) throw new M.ModelError("NO_SHEET", { id });
  return `${s.number}-${s.name}`.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim() + ".pdf";
}
