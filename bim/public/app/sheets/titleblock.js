// Our title block (p2b-spec.md §4.2; behaviour-map §26): its layout per paper as data (boxes in paper mm, origin at the
// lower left, y up), the label under a point, and the items the sheet drawing shows. Our own design, calm and
// minimal: one border line at the type's margin (20 mm on the left, for binding), an information column along the
// right edge (a band along the bottom on a portrait sheet) divided by thin lines into, top to bottom: the revision
// table (newest at the bottom), the organisation, the project, the sheet's people, the sheet name and number.
//   layout(typeValues, libId) -> {border, fields: [{scope, key, box, size, bold, caption}], revisionTable: {box, rows,
//     cols: [{key, x0, x1}]} | null, lines: [[x0, y0, x1, y1]], logo: box | null}
//   labelAt(p, sheetId, [x, y]) -> {scope, key, box} | null;  titleblockItems(p, ev, sheetId, {lang, forExport})
import * as M from "../model.js";
import * as SM from "./model.js";
import * as RV from "./revisions.js";
import { labelValue, READ_ONLY } from "./info.js";
import { layout as textLayout } from "../annot/text.js";
import { rectPath, line, INK } from "../views/render.js";
import { t } from "../i18n.js";

const CAP = 1.8, VAL = 2.5, GREY = "#8a8f94", FAINT = "#c3c7cb";
const S = (key, size = VAL, bold = false) => ({ scope: "sheet", key, size, bold });
const P = (key, size = VAL, bold = false) => ({ scope: "project", key, size, bold });
// the blocks, top to bottom: each a list of rows; a row is a list of fields side by side, with its height in mm
const BLOCKS = {
  org: [[P("organizationName", 3, true)], [P("organizationDescription")]],
  project: [[P("projectName", 3.5, true)], [P("projectNumber"), P("projectStatus")], [P("clientName")], [P("projectAddress")], [P("buildingName"), P("projectIssueDate")], [P("author")]],
  people: [[S("drawnBy"), S("checkedBy")], [S("designedBy"), S("approvedBy")], [S("issueDate"), S("scale")]],
  name: [[S("name", 3.5, true)]],
  number: [[S("number", 7, true)]],
};
const rowH = (row) => Math.max(...row.map(f => f.size)) * 1.2 + CAP + 2.2;
const blockH = (b) => BLOCKS[b].reduce((s, r) => s + rowH(r), 0) + (b === "name" ? 5 : 1.5);
function stack(x0, x1, yTop, names, out) {
  let y = yTop;
  for (const b of names) {
    const top = y;
    for (const row of BLOCKS[b]) {
      const h = rowH(row), w = (x1 - x0) / row.length;
      row.forEach((f, i) => out.fields.push({ ...f, box: [x0 + i * w, y - h, x0 + (i + 1) * w, y], caption: "tb.f." + f.key }));
      y -= h;
    }
    if (b === "name") { const last = out.fields.at(-1); last.box = [last.box[0], last.box[1] - 5, last.box[2], last.box[3]]; y -= 5; } else y -= 1.5;
    void top; out.lines.push([x0, y, x1, y]);
  }
  return y;
}
const revH = (rows) => (rows ? 5 + rows * 5 : 0);
export function layout(tv, libId = "titleblock.std") {
  const W = tv.paperW, H = tv.paperH, m = tv.margin ?? 10, left = Math.max(m, 20);
  const border = [left, m, W - m, H - m], out = { border, fields: [], revisionTable: null, lines: [], logo: null };
  if (libId === "titleblock.plain") return out;
  const rows = tv.revisionRows ?? 6;
  if (H > W) {
    // a portrait sheet: a band along the bottom, three columns (revisions and organisation; project; people, name,
    // number)
    const bandTop = m + 55, cw = (W - m - left) / 3, xs = [left, left + cw, left + 2 * cw, W - m];
    out.lines.push([left, bandTop, W - m, bandTop], [xs[1], m, xs[1], bandTop], [xs[2], m, xs[2], bandTop]);
    let y = bandTop;
    if (rows) { const r = Math.min(rows, 3); out.revisionTable = { box: [xs[0], y - revH(r), xs[1], y], rows: r }; y -= revH(r); out.lines.push([xs[0], y, xs[1], y]); }
    stack(xs[0], xs[1], y, ["org"], out);
    stack(xs[1], xs[2], bandTop, ["project"], out);
    stack(xs[2], xs[3], bandTop, ["people", "name", "number"], out);
    out.lines = out.lines.filter(l => l[1] > m + 0.01 || l[3] > m + 0.01);
  } else {
    const cw = W >= 841 ? 75 : W >= 420 ? 65 : 55, x0 = W - m - cw, x1 = W - m;
    out.lines.push([x0, m, x0, H - m]);
    let y = H - m;
    if (rows) { out.revisionTable = { box: [x0, y - revH(rows), x1, y], rows }; y -= revH(rows); out.lines.push([x0, y, x1, y]); }
    stack(x0, x1, y, ["org", "project", "people"], out);
    // the sheet name and number at the bottom of the column
    const nb = blockH("number"), nmb = blockH("name");
    out.lines.push([x0, m + nb, x1, m + nb], [x0, m + nb + nmb, x1, m + nb + nmb]);
    stack(x0, x1, m + nb + nmb, ["name", "number"], out);
    out.lines = out.lines.filter(l => !(Math.abs(l[1] - m) < 0.01 && Math.abs(l[3] - m) < 0.01));
  }
  if (out.revisionTable) { const b = out.revisionTable.box; out.revisionTable.cols = [{ key: "number", x0: b[0], x1: b[0] + 9 }, { key: "description", x0: b[0] + 9, x1: b[2] - 18 }, { key: "date", x0: b[2] - 18, x1: b[2] }]; }
  return out;
}
const tbLayout = (p, tb) => layout(M.typeValuesOf(p, tb.type), M.familyOf(p, tb).libraryId);
export function labelAt(p, sheetId, q) {
  const tb = SM.titleblockOf(p, sheetId); if (!tb) return null;
  const f = tbLayout(p, tb).fields.find(x => q[0] >= x.box[0] && q[0] <= x.box[2] && q[1] >= x.box[1] && q[1] <= x.box[3]);
  return f ? { scope: f.scope, key: f.key, box: f.box.slice(), readOnly: f.scope === "sheet" && READ_ONLY.has(f.key) } : null;
}
// the title block's items (layer "tb", el: the title block element): the border, our lines, captions and values, the
// revision table. An empty value draws nothing in a PDF and its caption faintly on screen.
export function titleblockItems(p, ev, sheetId, { lang, forExport = false } = {}) {
  const tb = SM.titleblockOf(p, sheetId); if (!tb) return [];
  const L = tbLayout(p, tb), tv = M.typeValuesOf(p, tb.type), out = [], el = tb.id;
  const txt = (at, s, size, extra = {}) => ({ el, layer: "tb", text: { at, lines: [s], size, anchor: "start", valign: "top", ...extra.text }, stroke: extra.stroke || INK, cls: extra.cls || "tb-text", ...(extra.screenOnly ? { screenOnly: true } : {}), ...(extra.field ? { field: extra.field } : {}) });
  out.push({ el, layer: "tb", d: rectPath(L.border), stroke: INK, w: 5, cls: "tb-border" });
  if (L.lines.length) out.push({ el, layer: "tb", d: L.lines.map(l => line([[l[0], l[1]], [l[2], l[3]]])).join(""), stroke: INK, w: 2, cls: "tb-line" });
  for (const f of L.fields) {
    const v = labelValue(p, ev, sheetId, f, lang), b = f.box, key = f.scope + "." + f.key;
    out.push(txt([b[0] + 1.5, b[3] - 1], t(f.caption, {}, lang), CAP, { stroke: v ? GREY : FAINT, cls: "tb-caption", screenOnly: !v, field: key }));
    if (!v) continue;
    const T = textLayout(v, { size: f.size, bold: f.bold, width: b[2] - b[0] - 3 });
    out.push({ el, layer: "tb", text: { at: [b[0] + 1.5, b[3] - 1 - CAP * 1.2 - 0.6], lines: T.lines.slice(0, f.key === "name" ? 3 : 2), size: f.size, bold: f.bold, anchor: "start", valign: "top" }, stroke: INK, cls: "tb-value", field: key });
  }
  if (tv.logoText && L.fields.length) { const b = L.fields.find(f => f.key === "organizationName").box; out.push(txt([b[2] - 1.5, b[3] - 1], tv.logoText, 3, { text: { anchor: "end", bold: true }, cls: "tb-logo" })); }
  const R = L.revisionTable;
  if (R) {
    const b = R.box, head = { number: "tb.rev.no", description: "tb.rev.description", date: "tb.rev.date" };
    out.push({ el, layer: "tb", d: R.cols.slice(1).map(c => line([[c.x0, b[1]], [c.x0, b[3]]])).join("") + line([[b[0], b[3] - 5], [b[2], b[3] - 5]]), stroke: INK, w: 1, cls: "tb-revtable" });
    for (const c of R.cols) out.push(txt([c.x0 + 1, b[3] - 1.2], t(head[c.key], {}, lang), CAP, { stroke: GREY, cls: "tb-caption" }));
    const revs = RV.sheetRevisions(p, ev, sheetId).slice(-R.rows);
    // (newest at the bottom: the rows fill upwards from the table's last row)
    revs.forEach((r, i) => {
      const y = b[1] + (revs.length - i) * 5 - 1.2;
      for (const c of R.cols) { const s = c.key === "number" ? (r.number || String(r.seq)) : r[c.key]; if (s) out.push({ el, layer: "tb", text: { at: [c.x0 + 1, y], lines: [textLayout(s, { size: 2.2, width: c.x1 - c.x0 - 2 }).lines[0]], size: 2.2, anchor: "start", valign: "top" }, stroke: INK, cls: "tb-rev", rev: r.id }); }
      if (i) out.push({ el, layer: "tb", d: line([[b[0], y + 1.2], [b[2], y + 1.2]]), stroke: FAINT, w: 1, cls: "tb-revrow" });
    });
  }
  void forExport;
  return out;
}
