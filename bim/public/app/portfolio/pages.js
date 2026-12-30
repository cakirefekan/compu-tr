// The portfolio as the pages of one PDF (lesson 25), for core/pdf.js sheetsPdf: A4 pages of text (the cover, each
// project's summary, its schedules, the IFC summary, the check, the history, the reflection), written as SVG in mm
// and wrapped by the widths of the embedded font, and between them each project's sheets and views on their own
// paper as the tool draws them for print, and its 3D pictures on A4 landscape. Pure: pages(doc, fonts) -> [{svg,
// paper, title, no}], the same for the same doc.
import { readFont, textWidth } from "../../core/pdf.js";
import { t } from "../i18n.js";
import { esc, clean, shows, mark, evidenceText, evidenceMark } from "./text.js";

const NS = "http://www.w3.org/2000/svg";
const A4 = [210, 297], M = 16, CW = A4[0] - 2 * M, TOP = 18, BOTTOM = A4[1] - 16;
const SIZE = { h1: 8, h2: 5.6, h3: 3.6, p: 3.4, small: 2.9, table: 2.9 };
const INK = "#24272a", MUTED = "#5d6166", ACCENT = "#24695b", LINE = "#cfcac0";
const r2 = (x) => Math.round(x * 100) / 100;

function flow(F) {
  const pages = []; let items = [], y = TOP, title = "";
  const width = (s, size, bold) => textWidth(bold ? F.bold : F.regular, s, size);
  // lines of at most w: words, and a word longer than the line cut by its letters
  const wrap = (text, size, w, bold) => {
    const out = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      for (let word of para.split(/\s+/).filter(Boolean)) {
        while (width(word, size, bold) > w) { let k = word.length; while (k > 1 && width(word.slice(0, k), size, bold) > w) k--; if (line) { out.push(line); line = ""; } out.push(word.slice(0, k)); word = word.slice(k); }
        const next = line ? line + " " + word : word;
        if (line && width(next, size, bold) > w) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  const lead = (size) => size * 1.38;
  const page = () => { if (items.length) pages.push({ items, title }); items = []; y = TOP; };
  const need = (h) => { if (y + h > BOTTOM && y > TOP) page(); };
  const text = (s, x, yy, size, { bold = false, fill = INK, anchor = "start" } = {}) => items.push(`<text x="${r2(x)}" y="${r2(yy)}" font-size="${size}"${bold ? ' font-weight="bold"' : ""} fill="${fill}"${anchor !== "start" ? ` text-anchor="${anchor}"` : ""}>${esc(s)}</text>`);
  const api = {
    title(s) { title = s; },
    break: page,
    h(level, s) {
      const size = SIZE["h" + level], lines = wrap(s, size, CW, true), before = level === 1 ? 0 : level === 2 ? 4 : 3;
      need(before + lines.length * lead(size) + 3 * lead(SIZE.p)); if (y > TOP) y += before;
      for (const l of lines) { y += lead(size); text(l, M, y - size * 0.3, size, { bold: true, fill: level === 3 ? MUTED : level === 1 ? ACCENT : INK }); }
      if (level === 2) items.push(`<path d="M${M} ${r2(y + 0.8)}H${M + CW}" stroke="${ACCENT}" stroke-width="0.5" fill="none"/>`);
      y += level === 2 ? 2.5 : 1.2;
    },
    p(s, { small = false, bold = false, fill } = {}) {
      const size = small ? SIZE.small : SIZE.p;
      for (const l of wrap(s, size, CW, bold)) { need(lead(size)); y += lead(size); text(l, M, y - size * 0.3, size, { bold, fill: fill || (small ? MUTED : INK) }); }
      y += small ? 1 : 1.8;
    },
    ul(list, marks = null) {
      const size = SIZE.p, ind = 5;
      list.forEach((s, i) => { wrap(s, size, CW - ind).forEach((l, k) => { need(lead(size)); y += lead(size); if (!k) text(marks ? marks[i] : "•", M + 1, y - size * 0.3, size, { fill: MUTED }); text(l, M + ind, y - size * 0.3, size); }); y += 0.6; });
      y += 1.4;
    },
    table(head, rows, { numeric = [] } = {}) {
      const n = Math.max(head.length, ...rows.map(r => r.length)); if (!n) return;
      const size = SIZE.table, pad = 1.2, want = Array.from({ length: n }, (_, i) => Math.max(8, ...[head[i], ...rows.map(r => r[i])].map(c => width(String(c ?? ""), size, true) + 2 * pad)));
      const sum = want.reduce((a, b) => a + b, 0), ws = sum <= CW ? want.map(x => x * CW / sum) : want.map(x => Math.max(10, x) * CW / want.reduce((a, b) => a + Math.max(10, b), 0));
      const row = (cells, bold) => {
        const ls = ws.map((w, i) => wrap(String(cells[i] ?? ""), size, w - 2 * pad, bold)), h = Math.max(...ls.map(l => l.length)) * lead(size) + 1.2;
        need(h); let x = M;
        ls.forEach((lines, i) => { lines.forEach((l, k) => text(l, numeric.includes(i) ? x + ws[i] - pad : x + pad, y + (k + 1) * lead(size) - size * 0.3, size, { bold, anchor: numeric.includes(i) ? "end" : "start" })); x += ws[i]; });
        y += h; items.push(`<path d="M${M} ${r2(y)}H${M + CW}" stroke="${LINE}" stroke-width="${bold ? 0.35 : 0.18}" fill="none"/>`);
      };
      need(3 * lead(size)); row(head, true); for (const r of rows) row(r, false); y += 3;
    },
    pages() { page(); return pages; },
  };
  return api;
}
const a4 = (items) => `<svg xmlns="${NS}" width="${A4[0]}mm" height="${A4[1]}mm" viewBox="0 0 ${A4[0]} ${A4[1]}"><g font-family="Liberation Sans, sans-serif">${items.join("")}</g></svg>`;
// a 3D picture on A4 landscape, fitted under its title
function picturePage(s, L) {
  const W = 297, H = 210, top = 24, box = [M, top, W - 2 * M, H - top - 14], k = Math.min(box[2] / s.w, box[3] / s.h), w = s.w * k, h = s.h * k;
  return `<svg xmlns="${NS}" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><text x="${M}" y="16" font-size="${SIZE.h2}" font-weight="bold" fill="${INK}" font-family="Liberation Sans, sans-serif">${esc(s.name + " · " + t("pf.doc.view3d", {}, L))}</text><image x="${r2(M + (box[2] - w) / 2)}" y="${r2(top + (box[3] - h) / 2)}" width="${r2(w)}" height="${r2(h)}" href="${s.dataUrl}"/></svg>`;
}

export function pages(doc, fonts) {
  const L = doc.lang, T = (k, a) => t(k, a, L), F = { regular: readFont(fonts.regular), bold: readFont(fonts.bold) }, out = [];
  const textPages = (fill) => { const f = flow(F); fill(f); return f.pages(); };
  const push = (svg, paper, title) => out.push({ svg, paper, title });
  // the cover
  for (const pg of textPages(f => {
    f.title(T("pf.cover"));
    f.h(1, T("pf.doc.title"));
    for (const k of ["name", "school", "contact"]) if (doc.personal[k]) f.p(doc.personal[k], { bold: k === "name" });
    f.p(T("pf.doc.date", { date: doc.date }) + (doc.hours ? " · " + T("pf.doc.hours", { hours: doc.hours }) : ""), { small: true });
    f.h(2, T("pf.doc.made")); f.p(T("pf.doc.madeText"));
    f.h(3, T("pf.doc.contents")); f.ul(doc.projects.map(P => T("pf.doc.project", { n: P.n, name: P.name })));
  })) push(a4(pg.items), "A4", pg.title);
  for (const P of doc.projects) {
    for (const pg of textPages(f => {
      f.title(T("pf.doc.project", { n: P.n, name: P.name }));
      f.h(2, T("pf.doc.project", { n: P.n, name: P.name })); f.p(T("pf.doc.shows", { list: shows(P, L) }), { small: true });
      if (P.ifc) {
        const S = P.ifc.summary;
        f.h(3, "IFC"); f.p(T("pf.doc.ifc", { schema: S.schema, entities: S.entities }));
        f.table([T("pf.doc.storey"), T("pf.doc.elevation")], S.storeys.map(s => [s.name, s.elevation == null ? "" : String(s.elevation)]), { numeric: [1] });
        f.table([T("pf.doc.entity"), T("pf.doc.count")], S.counts.map(([e, n]) => [e, String(n)]), { numeric: [1] });
      }
      if (P.check) {
        const bad = P.check.results.filter(r => r.severity !== "ok").length;
        f.h(3, T("pf.doc.check", { brief: P.check.name })); f.p(T("pf.doc.requirements"), { small: true }); f.ul(P.check.requirements);
        f.ul(P.check.results.map(r => r.text), P.check.results.map(mark));
        f.p(P.check.ok && !bad ? T("pf.doc.checkOk") : T("pf.doc.checkNot", { n: bad }), { bold: true });
        if (P.check.evidence) { f.p(T("pf.cap.evidence"), { small: true }); f.ul(P.check.evidence.criteria.map(c => c.name + ": " + evidenceText(c, T)), P.check.evidence.criteria.map(evidenceMark)); }
        for (const n of P.check.notes || []) f.p(n, { small: true });
        if (P.check.kept) f.p(T("pf.cap.keptNote"), { small: true });
        f.p(T("pf.briefNote"), { small: true });
      }
      for (const s of P.schedules) { f.h(3, T("pf.schedules") + ": " + s.name); f.table(s.head, s.rows.filter(r => r.kind !== "blank").map(r => r.cells)); }
      if (P.history) {
        const H = P.history;
        f.h(3, T("pf.doc.history")); f.p(H.undo ? T("pf.doc.undo", { n: H.undo.steps, from: H.undo.from, to: H.undo.to }) : T("pf.doc.undoNone"));
        f.p(T("pf.doc.revisions"), { small: true });
        if (H.revisions.length) f.table([T("pf.doc.no"), T("pf.doc.rdate"), T("pf.doc.desc"), T("pf.doc.issued")], H.revisions.map(r => [r.no, r.date, r.description, r.issued ? T("yes") : T("no")])); else f.p(T("pf.doc.revNone"));
        f.p(T("pf.doc.journal"), { small: true });
        if (H.journal.length) f.table([T("pf.doc.no"), T("pf.doc.rdate"), T("pf.doc.sheet"), T("pf.doc.move"), T("pf.doc.note")], H.journal.map(j => [String(j.seq), j.date, j.number + " - " + j.name, T("st." + j.from) + " → " + T("st." + j.to), j.note])); else f.p(T("pf.doc.journalNone"));
      }
      if (P.reflection) { f.h(3, T("pf.doc.reflection")); f.p(P.reflection); }
      for (const x of P.problems) f.p(x, { small: true });
    })) push(a4(pg.items), "A4", pg.title);
    for (const s of P.sheets) push(s.svg, s.paper, s.number + " - " + s.name);
    for (const v of P.views) push(v.svg, v.paper, v.name);
    for (const s of P.snapshots) push(picturePage(s, L), "A4", s.name);
  }
  // the page numbers at the foot of the text pages ("n / N"); every page is a bookmark
  const N = out.length;
  return out.map((pg, i) => ({ svg: pg.paper === "A4" && !pg.svg.includes("<image") ? pg.svg.replace("</g></svg>", `<text x="${A4[0] - M}" y="${A4[1] - 8}" font-size="${SIZE.small}" fill="${MUTED}" text-anchor="end">${i + 1} / ${N}</text><text x="${M}" y="${A4[1] - 8}" font-size="${SIZE.small}" fill="${MUTED}">${esc(T("pf.doc.made"))}</text></g></svg>`) : pg.svg,
    paper: pg.paper === "A4" ? null : pg.paper, title: clean(pg.title), no: String(i + 1) }));
}
