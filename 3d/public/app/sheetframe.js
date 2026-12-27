// 3d.compu.tr: the sheet every drawing goes on: the paper, its frame, the title block (antet), the notes,
// the scale bar, the legend's place, and what size of drawing fits. Pure: no DOM, no scene. Everything
// here is in millimetres of paper; a drawing sits in area(paper) and brings its own scale.
//   PAPERS, SCALES          the papers (landscape, mm) and the scales a sheet is offered in (1/50 ... 1/500)
//   area(paper)             {x0, y0, x1, y1}: where a drawing may stand (over the notes and the title block)
//   suggestFit(size, scale, paper)   size(scale) -> [w, h] mm of a drawing with its margins; null when it fits,
//                           else {scale, paper}: the scale that fits this paper, the paper that fits this scale (null: none)
//   frame({...})            -> {head, foot}: the document before and after the drawing's own groups
//     paper, kind ("plan" | "section" | "elevation" | "site" | "roof" | "table" | "view"), lang, title (the document's), defs
//     k, ox, oy             mm of paper per cm of the model, and where the model's origin lies on the paper: on the svg
//                           root as data-k, data-ox, data-oy, so that a drawing can be read back at its real size (DXF)
//     project               scene.doc.project (all of it may be missing: an empty field prints empty)
//     sheet {title, no, scale, date, revision}     north (degrees clockwise from up; null: no arrow)
//     notes [text]          legend [{label, sw(x, y) -> svg, w}]      scaleBar (false: none)
//   ROLES                   what each class of line is, for programs that read the sheets: class -> role
export const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
export const SCALES = [50, 100, 200, 500];
// 20 mm on the binding side, 10 mm on the others (the sheet is folded to A4 and filed on its left edge)
const BIND = 20, EDGE = 10, ANTET = [185, 50], NOTES = 20;
export const ROLES = {
  poche: "cut", "poche-edge": "cut", "cut-line": "cut", "well-edge": "cut", "layer-face": "wall", layer: "wall", "layer-mark": "wall", jamb: "wall",
  below: "seen", above: "seen", eave: "seen", seen: "seen", detail: "seen", outline: "seen", pipe: "seen", site: "seen", entrance: "seen", railing: "railing", "well-cross": "stair",
  window: "window", "window-face": "window", "window-glass": "window", "window-sill": "window", "window-frame": "window", "opening-head": "window",
  "door-frame": "door", "door-leaf": "door", "door-swing": "door", "door-slide": "door", "door-slide-arrow": "door", "door-slide-head": "door",
  "stair-tread": "stair", "stair-over": "stair", "stair-break": "stair", "stair-walk": "stair", "stair-start": "stair", "stair-arrow": "stair", "stair-label": "text", "stair-no": "text", "stair-note": "text",
  furniture: "furniture", plant: "furniture", "fx-cistern": "furniture", "fx-bowl": "furniture", "fx-seat": "furniture", "fx-tap": "furniture", "fx-drain": "furniture", "fx-tub": "furniture", "fx-drainer": "furniture", "fx-rib": "furniture", "fx-burner": "furniture",
  "dim-openings": "dim", "dim-walls": "dim", "dim-overall": "dim", "dim-room": "dim", "dim-levels": "dim", "dim-ext": "dim", "dim-tick": "dim", "dim-text": "dim", "dim-height": "dim",
  "axis-line": "axis", "axis-bubble": "axis", "axis-name": "axis", "section-line": "axis", "section-end": "axis", "section-stem": "axis", "section-arrow": "axis", "section-name": "axis",
  "room-name": "text", "room-area": "text", "room-finish": "text", "room-no": "text", "room-no-box": "text", "room-height": "text", "eave-label": "text", "opening-mark": "text",
  "level-line": "level", "level-text": "level", "level-mark": "level", ground: "level", earth: "hatch",
  parcel: "plot", setback: "setback", building: "cut", contour: "seen", ridge: "seen", slope: "text", "slope-text": "text", "drawing-name": "text", "drawing-scale": "text", "drawing-level": "text", "drawing-underline": "text",
  "clash-mark": "text", "antet-cap": "frame", "antet-value": "frame", note: "frame", "legend-text": "frame", "legend-swatch": "frame", "table-line": "frame", "table-cell": "frame", "table-head": "frame",
};
const WORDS = {
  tr: { north: "K", project: "Proje", owner: "Mal sahibi", plot: "Ada / Parsel", address: "Adres", architect: "Mimar", drawn: "Çizen", stage: "Aşama", sheet: "Pafta adı", no: "Pafta no", scale: "Ölçek", paper: "Kağıt", date: "Tarih", revision: "Revizyon", stages: { avan: "Avan", ruhsat: "Ruhsat", uygulama: "Uygulama" }, tool: "Program", notes: "NOTLAR", legend: "LEJANT" },
  en: { north: "N", project: "Project", owner: "Client", plot: "Block / Plot", address: "Address", architect: "Architect", drawn: "Drawn by", stage: "Stage", sheet: "Sheet title", no: "Sheet no", scale: "Scale", paper: "Paper", date: "Date", revision: "Revision", stages: { avan: "Concept", ruhsat: "Permit", uygulama: "Construction" }, tool: "Software", notes: "NOTES", legend: "LEGEND" },
};
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const n3 = (x) => { const r = Math.round(x * 1000) / 1000; return Object.is(r, -0) ? "0" : String(r); };
export const textW = (s, size) => String(s).length * size * 0.56;
export const text = (x, y, s, size, extra = "") => `<text x="${n3(x)}" y="${n3(y)}" font-size="${n3(size)}"${extra}>${esc(s)}</text>`;
// a text no wider than w: smaller down to min, then cut short
export function fitText(s, w, size, min = 1.8, bold = false) {
  const f = bold ? 1.12 : 1; s = String(s);
  const sz = Math.max(min, Math.min(size, w / Math.max(1e-6, textW(s, 1) * f)));
  if (textW(s, sz) * f <= w + 1e-6) return [s, sz];
  return [s.slice(0, Math.max(1, Math.floor(w / (0.56 * f * sz)) - 1)) + "…", sz];
}
export const paperOf = (p) => (PAPERS[p] ? p : "A3");
export function area(paper) { const [W, H] = PAPERS[paperOf(paper)]; return { x0: BIND, y0: EDGE, x1: W - EDGE, y1: H - EDGE - ANTET[1] - NOTES }; }
export function fitsIn([w, h], paper) { const a = area(paper); return w <= a.x1 - a.x0 + 0.01 && h <= a.y1 - a.y0 + 0.01; }
export function suggestFit(size, scale, paper) {
  if (fitsIn(size(scale), paper)) return null;
  const names = Object.keys(PAPERS);
  return { scale: SCALES.find(s => s > scale && fitsIn(size(s), paper)) || null, paper: names.slice(names.indexOf(paper) + 1).find(p => fitsIn(size(scale), p)) || null };
}
// the largest scale that fits the paper; none does: the smallest
export const bestScale = (size, paper) => SCALES.find(s => fitsIn(size(s), paper)) || SCALES.at(-1);
export function today(lang) { const d = new Date(), p = (x) => String(x).padStart(2, "0"); return [p(d.getDate()), p(d.getMonth() + 1), d.getFullYear()].join(lang === "en" ? "/" : "."); }

export function frame({ paper = "A3", kind = "plan", lang = "tr", title = "", defs = "", k = 0, ox = 0, oy = 0, project = null, sheet = {}, north = null, notes = [], legend = [], scaleBar = true } = {}) {
  const T = WORDS[lang === "en" ? "en" : "tr"], name = paperOf(paper), [W, H] = PAPERS[name], pr = project && typeof project === "object" ? project : {};
  const x0 = BIND, y0 = EDGE, x1 = W - EDGE, y1 = H - EDGE, aw = Math.min(ANTET[0], x1 - x0), ax = x1 - aw, ay = y1 - ANTET[1], ny = ay - NOTES;
  const head = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" data-kind="${kind}" data-k="${+k.toFixed(8)}" data-ox="${n3(ox)}" data-oy="${n3(oy)}" font-family="Helvetica, Arial, sans-serif" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">
<title>${esc(title || sheet.title || "")}</title>
<defs><clipPath id="plan-area"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${n3(ny - y0)}"/><rect x="${x0}" y="${y0}" width="${n3(ax - x0)}" height="${y1 - y0}"/></clipPath>${defs}</defs>
<rect x="0" y="0" width="${W}" height="${H}" fill="#fff" stroke="none"/>`;
  const out = [];
  // north at the right end of the notes, where no drawing comes (degrees clockwise from up)
  if (north != null) {
    const R = 6.5;
    out.push(`<g class="north" transform="translate(${n3(x1 - R - 3)} ${n3(ny + 12)})"><circle r="${R}" stroke-width="0.25"/><g transform="rotate(${n3(((Number(north) || 0) % 360 + 360) % 360)})"><polygon points="0,${-R + 0.8} 2.4,${R - 1.5} 0,${R - 3.5} -2.4,${R - 1.5}" fill="#000" stroke="none"/><text x="0" y="${-R - 1.2}" font-size="3" font-weight="700" text-anchor="middle" fill="#000" stroke="none">${T.north}</text></g></g>`);
  }
  // the scale bar: the first metre in halves, then whole ones (2 m and 5 m steps at the small scales)
  let lx = x0 + 6;
  if (scaleBar && k > 0) {
    const u = k >= 0.099 ? 1 : k >= 0.049 ? 2 : 5, m = 100 * k * u, bx = x0 + 8, by = y1 - 10, h = 1.6, parts = [];
    [[0, 0.5], [0.5, 1], [1, 2], [2, 3], [3, 4], [4, 5]].forEach(([a, b], i) => parts.push(`<rect x="${n3(bx + a * m)}" y="${n3(by)}" width="${n3((b - a) * m)}" height="${h}" fill="${i % 2 ? "#fff" : "#000"}" stroke-width="0.13"/>`));
    for (const v of [0, 1, 5]) parts.push(text(bx + v * m, by - 1, String(v * u), 2.2, ` text-anchor="middle" fill="#000" stroke="none"`));
    parts.push(text(bx + 5 * m + 2.5, by + h, "m", 2.2, ` fill="#000" stroke="none"`));
    out.push(`<g class="scale-bar">${parts.join("")}</g>`);
    lx = bx + 5 * m + 10;
  }
  if (legend.length) {
    // in rows, wrapped before the title block, standing on the scale bar's line; where the bar leaves no
    // room beside it (A4, 1/50), over it
    const beside = ax - 4 - lx >= 60, left = beside ? lx : x0 + 8, right = ax - 4, rows = [[]];
    let cx = left;
    for (const it of legend) {
      const w = 9 + textW(it.label, 2.2) + 5;
      if (cx + w > right && rows.at(-1).length) { rows.push([]); cx = left; }
      rows.at(-1).push({ ...it, x: cx }); cx += w;
    }
    const top = y1 - 9 - (rows.length - 1) * 5.4 - 5.2 - (beside ? 0 : 9), lg = [`<g class="legend">`, text(left, top, T.legend, 2.2, ` font-weight="700" fill="#000" stroke="none"`)];
    rows.forEach((row, ri) => { const ry = top + 2.2 + ri * 5.4; for (const it of row) { lg.push(it.sw(it.x, ry)); lg.push(text(it.x + 9, ry + 2.8, it.label, 2.2, ` class="legend-text" fill="#000" stroke="none"`)); } });
    out.push(lg.join("") + `</g>`);
  }
  if (notes.length) {
    out.push(`<g class="notes" fill="#000" stroke="none">` + text(ax + 2, ny + 4.5, T.notes, 2.5, ` font-weight="700"`) +
      notes.slice(0, 4).map((s, i) => { const [t, z] = fitText(`${i + 1}. ${s}`, aw - (north != null ? 22 : 4), 2.2); return text(ax + 2, ny + 8.6 + i * 3.4, t, z, ` class="note"`); }).join("") + `</g>`);
  }
  out.push(`<g class="frame"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" stroke-width="0.7"/></g>`);
  // the title block, rows of cells: [caption, value, share of the width, large]
  const v = (key) => (pr[key] == null ? "" : String(pr[key]).trim()), join = (a, sep) => a.filter(Boolean).join(sep);
  const rows = [
    [11, [[T.project, title || v("name"), 0.6, true], [T.owner, v("owner"), 0.4]]],
    [9, [[T.address, join([v("address"), v("mahalle"), join([v("ilce"), v("il")], " / ")], ", "), 0.6], [T.plot, v("ada") || v("parsel") ? `${v("ada") || "-"} / ${v("parsel") || "-"}` : "", 0.4]]],
    [9, [[T.architect, v("architect"), 0.4], [T.drawn, sheet.author || v("drawnBy"), 0.32], [T.stage, T.stages[v("stage")] || v("stage"), 0.28]]],
    [12, [[T.sheet, sheet.title || "", 0.72, true], [T.no, sheet.no || "", 0.28, true]]],
    [9, [[T.scale, sheet.scale ? "1/" + n3(sheet.scale) : "", 0.16], [T.paper, name, 0.14], [T.date, sheet.date || v("date") || today(lang), 0.24], [T.revision, sheet.revision || v("revision"), 0.2], [T.tool, "3d.compu.tr", 0.26]]],
  ];
  const g = [`<g class="antet" fill="#000" stroke="none">`, `<rect x="${n3(ax)}" y="${n3(ay)}" width="${n3(aw)}" height="${ANTET[1]}" fill="#fff" stroke="#000" stroke-width="0.5"/>`];
  let y = ay;
  rows.forEach(([h, cells], ri) => {
    if (ri) g.push(`<line x1="${n3(ax)}" y1="${n3(y)}" x2="${n3(x1)}" y2="${n3(y)}" stroke="#000" stroke-width="0.18"/>`);
    let x = ax;
    cells.forEach(([cap, val, share, big], ci) => {
      const w = aw * share;
      if (ci) g.push(`<line x1="${n3(x)}" y1="${n3(y)}" x2="${n3(x)}" y2="${n3(y + h)}" stroke="#000" stroke-width="0.18"/>`);
      g.push(text(x + 2, y + 3, cap, 1.8, ` class="antet-cap"`));
      if (val) { const [t, z] = fitText(val, w - 4, big ? 4 : 2.8, 1.8, big); g.push(text(x + 2, y + h - 2, t, z, ` class="antet-value"${big ? ` font-weight="700"` : ""}`)); }
      x += w;
    });
    y += h;
  });
  out.push(g.join("") + `</g>`);
  return { head, foot: out.join("\n") + "\n</svg>" };
}
