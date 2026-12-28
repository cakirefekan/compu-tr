// 3d.compu.tr: the two sheets seen from straight above, as line drawings (vector SVG). Pure: runs in node too.
//   siteSVG(scene, {scale, paper, lang, imar, hiddenIds, trees, sheetNo, sheetTitle, date, author, revision, onWarn})
//     Vaziyet planı: the plot with its edges measured, the setback line, the building with its roof, paths, garden walls,
//     trees, the ground's contours and levels, how far the building stands from each edge, the area table.
//     imar: the answer of areas.js imar(scene) (it needs its WebAssembly loaded, so the caller asks); null: no areas
//   roofSVG(scene, {...})   Çatı planı: the roof's edges, each slope's fall with its arrow, gutters, downpipes, the walls
//     under it, the eaves measured, the levels. A flat roof says so.
//   siteSVG.steps, roofSVG.steps   the same as generators, for paced() of elevsvg.js
import * as M from "../core/mesh.js";
import { classify } from "./classify.js";
import { sight, groundOf, hull, model, run, pieces } from "./elevsvg.js";
import { parcelOutline, buildable, isReady, wallsOutline, coverOutline } from "./areas.js";
import { worldOf, storeysOf, buildingBox, plantSymbol, gridAxes, kot, dec, halo, unhalo, inLoops, clipSeg, elevationOf } from "./plansvg.js";
import { frame, area, suggestFit, paperOf, n3, text, textW } from "./sheetframe.js";

const WORDS = {
  tr: { site: "VAZİYET PLANI", roof: "ÇATI PLANI", sc: "Ö", storeys: (n, b) => (b ? "BODRUM + " : "") + n + " KATLI", building: "YAPI", areas: "ALAN HESABI", plot: "Parsel alanı", footprint: "Taban alanı", gross: "Toplam inşaat alanı", mayFoot: "İzin verilen taban alanı", mayFloor: "İzin verilen emsal alanı", brut: "Brüt · {s}", taks: "TAKS", kaks: "KAKS (emsal)", height: "Yükseklik", max: "en çok", set: "Çekmeler (ön / yan / arka)", ridge: "Mahya", eave: "Saçak", flat: "Düz çatı", pipe: "YİO",
    siteNotes: (d) => ["Ölçüler m, kotlar m'dir; ±0,00 zemin kat kaba kotudur.", "Yapının uzaklıkları duvarının dış yüzündendir.", ...(d ? [`Eş yükselti eğrileri ${d} m aralıklıdır.`] : [])], roofNotes: ["Ölçüler cm, kotlar m'dir.", "Ok suyun aktığı yöndür, yüzde çatının eğimidir.", "YİO: yağmur iniş borusu. Kesik çizgi: alttaki duvarın dış yüzü."],
    lg: { plot: "Parsel sınırı", set: "Yapı yaklaşma sınırı", wall: "Çatı altındaki duvar", contour: "Eş yükselti eğrisi" } },
  en: { site: "SITE PLAN", roof: "ROOF PLAN", sc: "Scale", storeys: (n, b) => n + (n === 1 ? " STOREY" : " STOREYS") + (b ? " + BASEMENT" : ""), building: "BUILDING", areas: "AREAS", plot: "Plot area", footprint: "Footprint", gross: "Gross floor area", mayFoot: "Allowed footprint", mayFloor: "Allowed floor area", brut: "Gross · {s}", taks: "Site coverage", kaks: "Floor area ratio", height: "Height", max: "max", set: "Setbacks (front / side / rear)", ridge: "Ridge", eave: "Eaves", flat: "Flat roof", pipe: "RWP",
    siteNotes: (d) => ["Dimensions and levels in m; ±0.00 is the ground floor slab.", "The building's distances are from the outer face of its wall.", ...(d ? [`Contours every ${d} m.`] : [])], roofNotes: ["Dimensions in cm, levels in m.", "An arrow points where the water runs, the percentage is the roof's fall.", "RWP: rainwater pipe. Dashed: the outer face of the wall below."],
    lg: { plot: "Plot boundary", set: "Building line (setbacks)", wall: "Wall under the roof", contour: "Contour" } },
};
const TOP = { h: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
const hidOf = (opts) => (opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []));
const ring = (l) => l.map((p, i) => [p, l[(i + 1) % l.length]]);
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; };
// readable along a line: never upside down, an upright one from the right
const angleOf = (dx, dy) => { let a = -Math.atan2(dy, dx) * 180 / Math.PI; if (a > 89.99) a -= 180; else if (a < -90.01) a += 180; return a; };
const along = (x, y, a, s, size, cls, extra = "") => `<text class="${cls}" transform="translate(${n3(x)} ${n3(y)}) rotate(${n3(a)})" font-size="${size}" text-anchor="middle" fill="#000"${extra}${halo(0.7)}>${s}</text>`;
// the walls' outer face from above, as loops: the storey's walls and columns with what they close in. (Without the
// geometry engine, areas.js ready(), only the hull of them can be said: a notch is lost)
function footprint(scene, st, hid) {
  const C = classify(scene), pts = [];
  for (const o of scene.objects) if ((o.kind === "wall" || o.kind === "column") && o.mesh?.v.length && !o.hidden && !hid.has(o.id) && C.get(o.id).cat !== "site" && (!st || C.get(o.id).storeyId === st.id)) for (const p of worldOf(o)) pts.push([p[0], p[1]]);
  if (pts.length > 2) {
    if (isReady()) { const l = wallsOutline(scene, st ? st.id : "", (o) => o.hidden || hid.has(o.id) || C.get(o.id).cat === "site"); if (l.length) return l; }
    return [hull(pts)];
  }
  const b = buildingBox(scene); return b ? [[[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]]] : [];
}
// a place well inside the loops for a label of w x h (cm): the middle when it is in, else the widest place
function placeIn(loops, w, h) {
  const b = M.bounds(loops.flat().map(p => [p[0], p[1], 0])), mid = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2]; let best = null;
  const holds = (c) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].filter(([i, j]) => inLoops([c[0] + i * w / 2, c[1] + j * h / 2], loops)).length;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const q = [b.lo[0] + (b.hi[0] - b.lo[0]) * i / 20, b.lo[1] + (b.hi[1] - b.lo[1]) * j / 20], s = holds(q) * 1e6 - Math.hypot(q[0] - mid[0], q[1] - mid[1]); if (!best || s > best.s) best = { s, q }; }
  return holds(mid) === 9 ? mid : best.q;
}
const titleUnder = (T, title, scale, x, y) => { const tw = textW(title, 5) * 1.1; return `<g class="drawing-title" fill="#000" stroke="none">` + text(x, y, title, 5, ` class="drawing-name" text-anchor="middle" font-weight="700"`) + `<line class="drawing-underline" x1="${n3(x - tw / 2)}" y1="${n3(y + 1.4)}" x2="${n3(x + tw / 2)}" y2="${n3(y + 1.4)}" stroke="#000" stroke-width="0.7"/>` + text(x + 3 + tw / 2, y, `${T.sc}: 1/${n3(scale)}`, 3, ` class="drawing-scale"`) + `</g>`; };
function place(box, paper, scale, pad) {
  const A = area(paper), size = (sc) => [(box[2] - box[0]) * 10 / sc + pad.l + pad.r, (box[3] - box[1]) * 10 / sc + pad.t + pad.b], k = 10 / scale, [w, h] = size(scale), x0 = (A.x0 + A.x1 - w) / 2 + pad.l, y1 = (A.y0 + A.y1 + h) / 2 - pad.b;
  return { k, X: (x) => x0 + (x - box[0]) * k, Y: (y) => y1 - (y - box[1]) * k, fit: suggestFit(size, scale, paper) };
}
const pathOf = (S, segs) => segs.map(([a, b]) => `M${n3(S.X(a[0]))} ${n3(S.Y(a[1]))}L${n3(S.X(b[0]))} ${n3(S.Y(b[1]))}`).join("");
const closed = (S, l) => "M" + l.map(p => `${n3(S.X(p[0]))} ${n3(S.Y(p[1]))}`).join("L") + "Z";
const swatch = (body) => (x, y) => `<g transform="translate(${n3(x)} ${n3(y + 2)})">${body}</g>`;

// ---------- the ground's contours: the terrain's triangles cut at whole steps ----------
function contours(scene, hid, step) {
  const by = new Map();
  for (const o of scene.objects) if (o.kind === "terrain" && !o.hidden && !hid.has(o.id) && o.mesh?.f.length) {
    const W = worldOf(o), m = { v: W, f: o.mesh.f }, t = M.triangulate(m);
    t.tris.forEach((tr, i) => {
      if (M.faceNormal(m, t.triFace[i])[2] < 0.05) return;
      const P = tr.map(k => W[k]), lo = Math.min(P[0][2], P[1][2], P[2][2]), hi = Math.max(P[0][2], P[1][2], P[2][2]);
      for (let n = Math.ceil((lo + 1e-4) / step); n * step < hi; n++) {
        // (a hair over the step, so that a flat corner at that very height gives no stray dashes)
        const z = n * step + 1e-3, q = [];
        for (const [a, b] of [[P[0], P[1]], [P[1], P[2]], [P[2], P[0]]]) if ((a[2] > z) !== (b[2] > z)) { const u = (z - a[2]) / (b[2] - a[2]); q.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
        if (q.length === 2) { if (!by.has(n)) by.set(n, []); by.get(n).push(q); }
      }
    });
  }
  return by;
}

// ---------- the site plan ----------
function* site(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang], scale = Math.max(1, Number(opts.scale) || 200), paper = paperOf(opts.paper), hid = hidOf(opts), out = [], title = T.site, C = classify(scene);
  const plot = scene.objects.find(o => o.kind === "parcel" && !o.hidden && !hid.has(o.id)), P = plot ? parcelOutline(plot) : null, line = P?.pts.length >= 3 ? P.pts : null, sts = storeysOf(scene), loops = footprint(scene, sts.find(s => elevationOf(s) >= -1) || sts[0], hid), foot = loops.flat();
  const every = yield* model(scene, opts, true), mine = every.filter(t => t.cat !== "site" && t.cat !== "furniture" && t.o.kind !== "foundation");
  // what stands on the plot beside the house: paths, garden walls, steps
  const by = new Map(scene.objects.map(o => [o.id, o])), off = (o) => { for (let p = o; p; p = by.get(p.parent)) if (p.hidden || hid.has(p.id)) return true; return false; };
  const things = mine.slice(), siteThings = [];
  for (const o of scene.objects) {
    const c = C.get(o.id), owner = by.get(c.owner) || o; if (c.cat !== "site" || c.temporary || ["terrain", "parcel", "plant", "guide"].includes(o.kind) || owner.kind === "plant" || o.curve || !o.mesh?.f.length || off(o)) continue;
    const W = worldOf(o), b = M.bounds(W); if (b.hi[2] - b.lo[2] < 0.01 && o.mesh.f.length < 1) continue;
    const gz = P ? P.level : 0; if (b.hi[2] < gz - 100 && o.mesh.f.length < 400 && line && !inLoops([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2], [line]) && b.hi[2] < gz - 300) continue;
    siteThings.push({ o, W, f: o.mesh.f, cat: "site", owner, finish: o.kind === "wall" ? "garden" : owner.id, pen: "detail" });
  }
  // a garden wall under its own coping, a footing under it: only what is seen from above shows, so all go in
  things.push(...siteThings);
  const pts = [...(line || []), ...foot, ...(mine.length ? mine.flatMap(t => { const b = M.bounds(t.W); return [b.lo, b.hi]; }) : [])];
  if (!pts.length) { opts.onWarn?.([{ type: "empty" }]); const F = frame({ paper, kind: "site", lang, project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale }, north: Number(scene?.north) || 0 }); return F.head + "\n" + F.foot; }
  const b0 = M.bounds(pts.map(p => [p[0], p[1], 0])), pad = line ? 300 : 100, box = [b0.lo[0] - pad, b0.lo[1] - pad, b0.hi[0] + pad, b0.hi[1] + pad], S = place(box, paper, scale, { l: 4, r: 4, t: 4, b: 14 }), { k, X, Y } = S, L = pieces(S, k, scale).L;
  const clip = (a, b) => { const c = clipSeg(a, b, box); return c && (Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) > 1 ? [c] : null) || []; };
  yield 0.1;
  // ---- the ground: a contour each half metre (a metre where it is steep), every line named once
  const g = groundOf(scene, (o) => o.hidden || hid.has(o.id)); let step = 50, by2 = contours(scene, hid, step);
  if (by2.size > 14) by2 = contours(scene, hid, step = by2.size > 28 ? 200 : 100);
  // (not under the house: the ground there is dug)
  const onHouse = (q) => foot.length > 2 && inLoops(q, loops);
  const cont = [], names = [];
  for (const [n, segs] of by2) {
    const l = segs.flatMap(([a, b]) => clip(a, b)).filter(([a, b]) => !onHouse([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])); if (!l.length) continue; cont.push(...l);
    // its height, where the line comes nearest the sheet's left edge
    const best = l.reduce((m, q) => (Math.min(q[0][0], q[1][0]) < Math.min(m[0][0], m[1][0]) ? q : m)), x = X(Math.min(best[0][0], best[1][0])) + 7, y = Y((best[0][1] + best[1][1]) / 2);
    if (names.every(q => Math.abs(q[1] - y) > 3)) names.push([x, y, kot(n * step, lang)]);
  }
  if (cont.length) out.push(`<g class="contours"><path class="contour" d="${pathOf(S, cont)}" stroke-width="0.1" stroke-dasharray="1.6 0.8"/>${names.map(([x, y, s]) => text(x, y + 0.7, s, 1.8, ` class="level-text" fill="#000" text-anchor="middle"${halo(0.7)}`)).join("")}</g>`);
  // ---- everything that stands on it, seen from above
  const R = yield* sight(things, { ...TOP, cell: Math.max(1.5, scale / 100), fine: 0.03 * scale }), own = [], rest = [];
  const hb = mine.length ? M.bounds(mine.flatMap(t => { const b = M.bounds(t.W); return [b.lo, b.hi]; })) : null;
  for (const s of R.segs) for (const [a, b] of clip(s.a, s.b)) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; (hb && m[0] >= hb.lo[0] - 1 && m[0] <= hb.hi[0] + 1 && m[1] >= hb.lo[1] - 1 && m[1] <= hb.hi[1] + 1 && mine.some(t => t.b ? inBox(m, t.b) : inBox(m, t.b = M.bounds(t.W))) ? own : rest).push({ a, b }); }
  if (rest.length) out.push(`<path class="site" d="${pathOf(S, rest.map(s => [s.a, s.b]))}" stroke-width="${L.detail}"/>`);
  if (own.length) out.push(`<path class="seen" d="${pathOf(S, own.map(s => [s.a, s.b]))}" stroke-width="${L.detail}"/>`);
  // the building itself, the darkest thing on the sheet: the walls' outer face
  const roofs = mine.filter(t => t.o.kind === "roof" || t.o.kind === "slab"), rim = !roofs.length ? loops : isReady() ? coverOutline(roofs.map(t => t.o)) : [hull(roofs.flatMap(t => t.W.map(p => [p[0], p[1]])))];
  if (rim.length) out.push(`<path class="outline" d="${rim.map(l => closed(S, l)).join("")}" stroke-width="0.35"/>`);
  if (foot.length > 2) out.push(`<path class="building" d="${loops.map(l => closed(S, l)).join("")}" stroke-width="0.6"/>`);
  // ---- trees, bushes, hedges
  if (opts.trees !== false) {
    const parts = new Map(); for (const o of scene.objects) if (o.mesh?.v.length && !off(o)) { const pl = by.get(C.get(o.id).owner); if (pl?.kind === "plant" && C.get(pl.id).cat === "site") parts.set(pl, [...(parts.get(pl) || []), o]); }
    const l = []; for (const [pl, ps] of parts) l.push(...plantSymbol(pl, ps).flatMap(([a, b]) => clip(a, b))); if (l.length) out.push(`<path class="plant" d="${pathOf(S, l)}" stroke-width="0.13"/>`);
  }
  // ---- the plot, its setback line, its edges' lengths, the building's distance from each
  const imar = opts.imar || null, D = [`<g class="dimensions">`];
  if (line) {
    const pr = plot.recipe?.params || {}, bl = buildable(line, pr), c = [line.reduce((s, p) => s + p[0], 0) / line.length, line.reduce((s, p) => s + p[1], 0) / line.length];
    if (bl.pts.length > 2 && (pr.front || pr.side || pr.rear)) out.push(`<path class="setback" d="${closed(S, bl.pts)}" stroke-width="0.25" stroke-dasharray="3 1.2"/>`);
    out.push(`<path class="parcel" d="${closed(S, line)}" stroke-width="0.6" stroke-dasharray="7 1.2 1 1.2 1 1.2"/>`);
    for (const [a, b] of ring(line)) {
      const [ux, uy, len] = unit(a, b); let nx = -uy, ny = ux; if ((c[0] - a[0]) * nx + (c[1] - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
      if (len * k > 12) { const m = [(a[0] + b[0]) / 2 - nx * 2.6 / k, (a[1] + b[1]) / 2 - ny * 2.6 / k], w = angleOf(ux, uy); D.push(along(X(m[0]), Y(m[1]) + (Math.abs(w) < 45 ? 0.9 : 0), w, dec(len / 100, 2, lang), 2.5, "dim-text", ` font-weight="600"`)); }
      if (foot.length < 3) continue;
      // the corner nearest this edge, square to it; along the edge a little inside the house, so that no line stands on its corner
      const ds = foot.map(p => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny), d = Math.min(...ds), close = foot.filter((p, i) => ds[i] < d + 5), ts = close.map(p => (p[0] - a[0]) * ux + (p[1] - a[1]) * uy), t = (Math.min(...ts) + Math.max(...ts)) / 2 + (Math.max(...ts) - Math.min(...ts)) * 0.32;
      if (d <= 5 || t < 0 || t > len) continue;
      const p = [a[0] + ux * t, a[1] + uy * t], q = [p[0] + nx * d, p[1] + ny * d], A = [X(p[0]), Y(p[1])], B = [X(q[0]), Y(q[1])];
      D.push(`<line class="dim-overall" x1="${n3(A[0])}" y1="${n3(A[1])}" x2="${n3(B[0])}" y2="${n3(B[1])}" stroke-width="0.13"/>`, ...[A, B].map(e => `<line class="dim-tick" x1="${n3(e[0] - 0.9)}" y1="${n3(e[1] + 0.9)}" x2="${n3(e[0] + 0.9)}" y2="${n3(e[1] - 0.9)}" stroke-width="0.35"/>`));
      // the figure stands beside its line, left of it or over it
      const w = angleOf(nx, ny), o = w * Math.PI / 180, mx = (A[0] + B[0]) / 2 + Math.sin(o) * 0.8, my = (A[1] + B[1]) / 2 - Math.cos(o) * 0.8; D.push(along(mx, my, w, dec(d / 100, 2, lang), 2.5, "dim-text"));
    }
    // the ground's height at each corner of the plot
    const lv = []; for (const p of line) { const z = g(p[0] + (c[0] - p[0]) * 0.002, p[1] + (c[1] - p[1]) * 0.002); if (z == null) continue; const ux = Math.sign(c[0] - p[0]) || 1, uy = Math.sign(c[1] - p[1]) || 1, x = X(p[0]) + ux * 9, y = Y(p[1]) - uy * 5; lv.push(`<polygon class="level-mark" points="${n3(x - 1)},${n3(y - 1.8)} ${n3(x + 1)},${n3(y - 1.8)} ${n3(x)},${n3(y)}"/>`, text(x, y - 2.5, kot(z, lang), 2, ` class="level-text" text-anchor="middle"${halo(0.7)}`)); }
    out.push(`<g class="levels" fill="#000" stroke="none">${lv.join("")}</g>`);
  }
  out.push(D.join("") + `</g>`);
  // ---- the building's name: how many storeys, its level, its height
  if (foot.length > 2) {
    const top = M.maxOf((roofs.some(t => t.o.kind === "roof") ? roofs : mine).map(t => M.bounds(t.W).hi[2])), lines = [[sts.length ? T.storeys(sts.filter(s => elevationOf(s) >= -1).length || sts.length, sts.some(s => elevationOf(s) < -1)) : T.building, 3], [kot(sts.length ? elevationOf(sts.find(s => elevationOf(s) >= -1) || sts[0]) : 0, lang), 2.5], [`${T.ridge} ${kot(top, lang)}`, 2.2]], w = Math.max(...lines.map(([s, z]) => textW(s, z) * 1.1)) + 2, at = placeIn(loops, w / k, 12.4 / k), cx = X(at[0]), cy = Y(at[1]);
    out.push(`<g class="labels" fill="#000" stroke="none" text-anchor="middle"><rect class="room-back" x="${n3(cx - w / 2)}" y="${n3(cy - 6.4)}" width="${n3(w)}" height="12.4" fill="#fff"/>` + lines.map(([s, z], i) => text(cx, cy - 3 + i * 3.9, s, z, ` class="${i ? "level-text" : "room-name"}"${i ? "" : ` font-weight="700"`}`)).join("") + `</g>`);
  }
  out.push(titleUnder(T, title, scale, (X(box[0]) + X(box[2])) / 2, Y(box[1]) + 9));
  // ---- the area table, in the free corner left of the title block
  let table = "";
  if (imar && plot) {
    const m2 = (x) => dec(x / 1e4, 2, lang) + " m²", lim = (x, d) => (x == null ? "" : ` (${T.max} ${dec(x, d, lang)})`), pr = plot.recipe?.params || {}, may = (k) => (imar.limits[k] != null ? [[k === "taks" ? T.mayFoot : T.mayFloor, m2(imar.limits[k] * imar.parcelArea)]] : []), per = (imar.all || []).filter(x => x.area > 1).map(x => [T.brut.replace("{s}", x.name), m2(x.area)]),
      rows = [[T.plot, m2(imar.parcelArea)], [T.footprint, m2(imar.footprint)], ...may("taks"), ...(per.length > 1 ? per : []), [T.gross, m2(imar.storeys.reduce((s, x) => s + x.area, 0))], ...may("kaks"), [T.taks, dec(imar.taks, 2, lang) + lim(imar.limits.taks, 2)], [T.kaks, dec(imar.kaks, 2, lang) + lim(imar.limits.kaks, 2)], [T.height, dec((imar.heightSlab ?? imar.height) / 100, 2, lang) + " m" + (imar.limits.hmax ? ` (${T.max} ${dec(imar.limits.hmax / 100, 2, lang)})` : "")], [T.set, [pr.front, pr.side, pr.rear].map(x => dec((Number(x) || 0) / 100, 2, lang)).join(" / ")]];
    // (more rows than the seven it was drawn for: closer together, in the same height)
    const A = area(paper), x = A.x0 + 6, y = A.y1 + 5, w = 72, h = rows.length > 7 ? Math.max(3.3, 32.2 / rows.length) : 4.6, ts = h < 4 ? 2 : 2.2; table = `<g class="table" fill="#000" stroke="none">` + text(x, y, T.areas, 2.5, ` class="table-head" font-weight="700"`) + rows.map(([a, b], i) => text(x + 1, y + 1.6 + (i + 0.74) * h, a, ts, ` class="table-cell"`) + text(x + w - 1, y + 1.6 + (i + 0.74) * h, b, ts, ` class="table-cell" text-anchor="end"`)).join("") + Array.from({ length: rows.length + 1 }, (_, i) => `<line class="table-line" x1="${x}" y1="${n3(y + 1.6 + i * h)}" x2="${x + w}" y2="${n3(y + 1.6 + i * h)}" stroke="#000" stroke-width="0.13"/>`).join("") + `</g>`;
  }
  opts.onWarn?.(S.fit ? [{ type: "fit", suggest: S.fit }] : []);
  const legend = line ? [{ label: T.lg.plot, sw: swatch(`<path class="legend-swatch" d="M0 0L7 0" stroke-width="0.6" stroke-dasharray="3 0.8 0.6 0.8"/>`) }, { label: T.lg.set, sw: swatch(`<path class="legend-swatch" d="M0 0L7 0" stroke-width="0.25" stroke-dasharray="2 1"/>`) }, ...(cont.length ? [{ label: T.lg.contour, sw: swatch(`<path class="legend-swatch" d="M0 0L7 0" stroke-width="0.13" stroke-dasharray="1.6 0.8"/>`) }] : [])] : [];
  const F = frame({ paper, kind: "site", lang, title: opts.title || scene?.doc?.project?.name || "", k, ox: X(0), oy: Y(0), project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale, date: opts.date, author: opts.author, revision: opts.revision }, north: Number(scene?.north) || 0, notes: T.siteNotes(cont.length ? dec(step / 100, step % 100 ? 1 : 0, lang) : ""), legend });
  return F.head + `\n<g clip-path="url(#plan-area)">` + unhalo(out.join("\n")) + `</g>\n` + table + F.foot;
}
const inBox = (p, b) => p[0] >= b.lo[0] - 1 && p[0] <= b.hi[0] + 1 && p[1] >= b.lo[1] - 1 && p[1] <= b.hi[1] + 1;

// ---------- the roof plan ----------
function* roof(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang], scale = Math.max(1, Number(opts.scale) || 100), paper = paperOf(opts.paper), hid = hidOf(opts), out = [], title = T.roof;
  const all = yield* model(scene, opts, true), roofs = all.filter(t => t.o.kind === "roof"), sts = storeysOf(scene);
  // no roof: the top storey's slab is what lies on top
  const covers = roofs.length ? roofs : all.filter(t => t.o.kind === "slab").sort((a, b) => M.bounds(b.W).hi[2] - M.bounds(a.W).hi[2]).slice(0, 1), gutters = all.filter(t => t.o.part === "gutter"), pipes = all.filter(t => t.o.part === "downpipe");
  if (!covers.length) { opts.onWarn?.([{ type: "empty" }]); const F = frame({ paper, kind: "roof", lang, project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale }, north: Number(scene?.north) || 0 }); return F.head + "\n" + F.foot; }
  const loops = footprint(scene, sts.at(-1), hid), foot = loops.flat(), bw = foot.length ? M.bounds(foot.map(p => [p[0], p[1], 0])) : null, br = M.bounds(covers.flatMap(t => t.W)), bg = M.bounds([...covers, ...gutters].flatMap(t => t.W)), box = [bg.lo[0], bg.lo[1], bg.hi[0], bg.hi[1]];
  const S = place(box, paper, scale, { l: 24, r: 22, t: 24, b: 32 }), { k, X, Y } = S, L = pieces(S, k, scale).L;
  const R = yield* sight([...covers.map(t => ({ ...t, pen: "seen" })), ...gutters.map(t => ({ ...t, pen: "detail" })), ...all.filter(t => /chimney|baca/i.test(t.o.part + " " + t.o.name)).map(t => ({ ...t, pen: "seen" }))], { ...TOP, cell: Math.max(0.5, scale / 100), fine: 0 });
  // ---- the grid, behind everything
  const ax = [`<g class="axes">`], RB = 3.5;
  for (const a of gridAxes(scene)) {
    const up = Math.abs(a.end[0] - a.p[0]) < 1, flat = Math.abs(a.end[1] - a.p[1]) < 1; if (!up && !flat) continue;
    const s = up ? X(a.p[0]) : Y(a.p[1]), p = up ? [s, Y(box[1]) + 2, s, Y(box[3]) - 13] : [X(box[2]) + 2, s, X(box[0]) - 13, s], c = up ? [s, p[3] - RB] : [p[2] - RB, s];
    ax.push(`<line class="axis-line" x1="${n3(p[0])}" y1="${n3(p[1])}" x2="${n3(p[2])}" y2="${n3(p[3])}" stroke-width="${L.axis}" stroke-dasharray="8 1.2 0.6 1.2"/><circle class="axis-bubble" cx="${n3(c[0])}" cy="${n3(c[1])}" r="${RB}" stroke-width="0.25" fill="#fff"/>` + text(c[0], c[1] + 1.1, a.name, 3, ` class="axis-name" text-anchor="middle" fill="#000" stroke="none"`));
  }
  out.push(ax.join("") + `</g>`, pieces(S, k, scale).seen(R.segs));
  if (foot.length > 2 && roofs.length) out.push(`<path class="below" d="${loops.map(l => closed(S, l)).join("")}" stroke-width="${L.detail}" stroke-dasharray="2 1"/>`);
  // ---- each slope: which way the water runs, how steep
  const sl = [`<g class="slopes">`], lab = [];
  for (const t of covers) {
    const m = { v: t.W, f: t.f }, flat = [];
    // coplanar faces of one slope count as one: their weighted middle
    const planes = [];
    t.f.forEach((f, fi) => { const n = M.faceNormal(m, fi), A = M.faceArea(m, fi); if (n[2] < 0.15 || A < 2e3) return; if (n[2] > 0.9999) { flat.push(fi); return; } const c = middle(f.map(l => l.map(i => t.W[i]))), q = planes.find(x => M.dot(x.n, n) > 0.9995); if (q) { if (A > q.A) q.c = c, q.f = fi; q.A += A; } else planes.push({ n, A, c, f: fi }); });
    for (const { n, c, A } of planes) {
      if (A < 1e4) continue;
      const h = Math.hypot(n[0], n[1]), d = [n[0] / h, n[1] / h], pc = Math.round(h / n[2] * 100), l = 7, cx = X(c[0]), cy = Y(c[1]), a = [cx - d[0] * l, cy + d[1] * l], b = [cx + d[0] * l, cy - d[1] * l], w = angleOf(d[0], d[1]), o = w * Math.PI / 180;
      sl.push(`<path class="slope" d="M${n3(a[0])} ${n3(a[1])}L${n3(b[0])} ${n3(b[1])}" stroke-width="0.25"/><polygon class="slope" points="${n3(b[0])},${n3(b[1])} ${n3(b[0] - d[0] * 2.4 - d[1] * 0.8)},${n3(b[1] + d[1] * 2.4 - d[0] * 0.8)} ${n3(b[0] - d[0] * 2.4 + d[1] * 0.8)},${n3(b[1] + d[1] * 2.4 + d[0] * 0.8)}" fill="#000" stroke="none"/>`, along(cx + Math.sin(o) * 1, cy - Math.cos(o) * 1, w, lang === "tr" ? "%" + pc : pc + "%", 2.8, "slope-text", ` font-weight="600"`));
    }
    const b = M.bounds(t.W);
    if (!planes.length) lab.push(text(X((b.lo[0] + b.hi[0]) / 2), Y((b.lo[1] + b.hi[1]) / 2), T.flat, 3, ` class="room-name" font-weight="600" text-anchor="middle"${halo(0.8)}`) + text(X((b.lo[0] + b.hi[0]) / 2), Y((b.lo[1] + b.hi[1]) / 2) + 4, kot(b.hi[2], lang), 2.5, ` class="level-text" text-anchor="middle"${halo(0.8)}`));
    else {
      // the ridge's height at its middle, the eaves' at the lower left corner
      const top = t.W.filter(p => p[2] > b.hi[2] - 0.5), tx = top.reduce((s, p) => s + p[0], 0) / top.length, ty = top.reduce((s, p) => s + p[1], 0) / top.length;
      lab.push(text(X(tx), Y(ty) - 1.2, `${T.ridge} ${kot(b.hi[2], lang)}`, 2.5, ` class="level-text" text-anchor="middle"${halo(0.8)}`), text(X(b.lo[0]) + 12, Y(b.lo[1]) - 2, `${T.eave} ${kot(b.lo[2], lang)}`, 2.2, ` class="level-text"${halo(0.8)}`));
    }
  }
  out.push(sl.join("") + `</g>`);
  // ---- downpipes: where each goes down the wall
  const pp = [];
  for (const t of pipes) {
    // (one mesh may hold several pipes: its pieces, by what is joined)
    for (const piece of islands(t.W, t.f)) { const zs = piece.map(p => p[2]), lo = Math.min(...zs), foot2 = piece.filter(p => p[2] < lo + 30), b = M.bounds(foot2); if (Math.max(...zs) - lo < 100) continue; const c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2], d = Math.min(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]); if (!pp.some(q => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 15)) pp.push({ c, d }); }
  }
  const mid = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
  for (const { c, d } of pp) { const x = X(c[0]), y = Y(c[1]), r = Math.max(0.9, d / 2 * k), right = c[0] > mid[0], up = c[1] > mid[1]; out.push(`<circle class="pipe" cx="${n3(x)}" cy="${n3(y)}" r="${n3(r)}" fill="#fff" stroke-width="0.35"/><line class="pipe" x1="${n3(x - r)}" y1="${n3(y)}" x2="${n3(x + r)}" y2="${n3(y)}" stroke-width="0.13"/>`); lab.push(text(x + (right ? -2 : 2), y + (up ? 3.4 : -2), `${T.pipe} Ø${Math.round(d)}`, 2, ` class="slope-text" text-anchor="${right ? "end" : "start"}"${halo(0.8)}`)); }
  out.push(`<g class="labels" fill="#000" stroke="none">${lab.join("")}</g>`);
  // ---- the eaves and the whole, under and right of it
  const dims = [`<g class="dimensions">`], cm = (x) => String(Math.round(x)), tick = (x, y) => `<line class="dim-tick" x1="${n3(x - 0.9)}" y1="${n3(y + 0.9)}" x2="${n3(x + 0.9)}" y2="${n3(y - 0.9)}" stroke-width="0.35"/>`;
  for (const ax2 of [0, 1]) {
    const vs = [br.lo[ax2], ...(bw && roofs.length ? [bw.lo[ax2], bw.hi[ax2]] : []), br.hi[ax2]].map(Math.round).filter((v, i, l) => !i || v - l[i - 1] > 2); if (vs.some((v, i) => i && v < vs[i - 1])) continue;
    const at = ax2 ? X(box[2]) + 8 : Y(box[1]) + 8;
    [vs, [vs[0], vs.at(-1)]].forEach((l, row) => {
      if (row && vs.length < 3) return; const q = at + row * 7;
      const pos = (v) => (ax2 ? [q, Y(v)] : [X(v), q]), a = pos(l[0]), b = pos(l.at(-1)), cls = row ? "dim-overall" : "dim-walls";
      dims.push(`<line class="${cls}" x1="${n3(a[0] - (ax2 ? 0 : 1.5))}" y1="${n3(a[1] + (ax2 ? 1.5 : 0))}" x2="${n3(b[0] + (ax2 ? 0 : 1.5))}" y2="${n3(b[1] - (ax2 ? 1.5 : 0))}" stroke-width="${L.dim}"/>`);
      l.forEach((v, i) => { const p = pos(v); dims.push(tick(...p), ax2 ? `<line class="dim-ext" x1="${n3(q - 5)}" y1="${n3(p[1])}" x2="${n3(q + 1)}" y2="${n3(p[1])}" stroke-width="${L.dim}"/>` : `<line class="dim-ext" x1="${n3(p[0])}" y1="${n3(q - 5)}" x2="${n3(p[0])}" y2="${n3(q + 1)}" stroke-width="${L.dim}"/>`); if (!i) return; const o = pos(l[i - 1]), m = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2], s = cm(v - l[i - 1]); dims.push(ax2 ? along(m[0] - 0.8, m[1], -90, s, 2.5, "dim-text") : text(m[0], m[1] - 0.8, s, 2.5, ` class="dim-text" text-anchor="middle" fill="#000"${halo(0.6)}`)); });
    });
  }
  out.push(dims.join("") + `</g>`, titleUnder(T, title, scale, (X(box[0]) + X(box[2])) / 2, Y(box[1]) + 26));
  opts.onWarn?.(S.fit ? [{ type: "fit", suggest: S.fit }] : []);
  const F = frame({ paper, kind: "roof", lang, title: opts.title || scene?.doc?.project?.name || "", k, ox: X(0), oy: Y(0), project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale, date: opts.date, author: opts.author, revision: opts.revision }, north: Number(scene?.north) || 0, notes: T.roofNotes });
  return F.head + `\n<g clip-path="url(#plan-area)">` + unhalo(out.join("\n")) + `</g>\n` + F.foot;
}
// the middle of a face, by area (its corners' mean would lean to where they crowd)
function middle(loops) { let A = 0, x = 0, y = 0; for (const l of loops) l.forEach((p, i) => { const q = l[(i + 1) % l.length], w = p[0] * q[1] - q[0] * p[1]; A += w; x += (p[0] + q[0]) * w; y += (p[1] + q[1]) * w; }); return Math.abs(A) > 1e-6 ? [x / (3 * A), y / (3 * A)] : loops[0][0]; }
function islands(W, faces) {
  const root = W.map((_, i) => i), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, by = new Map();
  for (const f of faces) for (const l of f) for (const i of l) root[find(i)] = find(f[0][0]);
  W.forEach((p, i) => { const r = find(i); if (!by.has(r)) by.set(r, []); by.get(r).push(p); });
  return [...by.values()];
}

export const siteSVG = Object.assign((scene, opts) => run(site(scene, opts)), { steps: site });
export const roofSVG = Object.assign((scene, opts) => run(roof(scene, opts)), { steps: roof });
export const siteTitle = (lang = "tr") => WORDS[lang === "en" ? "en" : "tr"].site;
export const roofTitle = (lang = "tr") => WORDS[lang === "en" ? "en" : "tr"].roof;
