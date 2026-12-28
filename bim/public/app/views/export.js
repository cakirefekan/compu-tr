// Views as a PDF (p2a-spec.md §4.7): one page per view, each on the smallest landscape paper that fits it at its
// scale (svg.js toSvgString), through core/pdf.js sheetsPdf (lines keep their mm widths, text stays text in the
// embedded Liberation Sans). 3D views are not written (OUT in P2a): VIEW_KIND.
//   viewsPdf(p, ev, viewIds, {lang, date, fonts}) -> Promise<Uint8Array>
//   viewSheets(p, ev, viewIds, {lang}) -> [{svg, paper, title, no}]   (what goes to sheetsPdf; tests read it)
import { sheetsPdf } from "../../core/pdf.js";
import { drawing } from "./render.js";
import { toSvgString } from "./svg.js";
import * as VM from "./model.js";
import { ModelError } from "../model.js";
import { t } from "../i18n.js";

export function viewSheets(p, ev, viewIds, { lang = "tr" } = {}) {
  return viewIds.map((id, i) => {
    const v = VM.view(p, id); if (!v) throw new ModelError("NO_VIEW", { id });
    if (v.kind === "3d") throw new ModelError("VIEW_KIND", { kind: v.kind });
    const d = drawing(p, ev, id, { lang, forExport: true });
    const { svg, paper } = toSvgString(d, { title: v.name, lang, scaleWord: t("ui.view.scaleWord", {}, lang) });
    return { svg, paper, title: v.name, no: String(i + 1) };
  });
}
export async function viewsPdf(p, ev, viewIds, { lang = "tr", date = new Date(), fonts } = {}) {
  return sheetsPdf(viewSheets(p, ev, viewIds, { lang }), { title: p.name, lang, date, fonts, creator: "bim.compu.tr", producer: "bim.compu.tr" });
}
