// 3d.compu.tr: a floor plan sheet as vector SVG, drawn the way an architect draws one. The plan is
// cut at a height (1,20 m over the storey's floor by default): what the cut goes through is filled
// dark (poché), what lies below it is drawn in thin lines as seen from above, furniture as its
// outline. Windows and doors get their symbols in the wall, rooms their names and areas, grid lines
// their bubbles; dimension chains run round the building; the sheet has a north arrow, a scale bar
// and a title strip. All sizes on the sheet are millimetres of paper: at 1:100 one metre is 10 mm.
// Lengths in the scene are centimetres, z up (as everywhere in the tool).
//   planSVG(scene, opts) -> an SVG document (a string)
//   sliceMesh(mesh, matrix, z) -> the loops where the plane z cuts the mesh: [[[x, y], ...], ...]
//   svgToDataURL(svg) -> a data: URL (for an <img>, a download link)
// No DOM and no three.js here (scene.js brings its own matrices), so that it runs in node too.
import * as M from "./mesh.js";
import * as SC from "./scene.js";

export const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
// line weights, mm on paper
const LW = { cut: 0.5, below: 0.13, furniture: 0.13, window: 0.18, leaf: 0.25, arc: 0.13, dim: 0.13, tick: 0.35, axis: 0.13, bubble: 0.25, frame: 0.5, strip: 0.35 };
const GUESTS = new Set(["window", "door", "opening"]);
const FEATURE = Math.cos(20 * Math.PI / 180);
const WORDS = {
  tr: { plan: "Planı", whole: "Plan", scale: "Ölçek", paper: "Kağıt", date: "Tarih", north: "K", level: "Kot" },
  en: { plan: "plan", whole: "Plan", scale: "Scale", paper: "Paper", date: "Date", north: "N", level: "Level" },
};

// ---------- small helpers ----------
const els = (m) => (!m ? null : Array.isArray(m) || ArrayBuffer.isView(m) ? m : m.elements || null);
// a point through a 4x4 matrix (three.js order: column after column)
function apply(e, p) {
  if (!e) return [p[0], p[1], p[2]];
  const [x, y, z] = p;
  return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
}
const n3 = (x) => { const r = Math.round(x * 1000) / 1000; return Object.is(r, -0) ? "0" : String(r); };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const area2 = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
// a number with the reader's decimal mark
const dec = (x, d, lang) => { const s = (Math.round(x * 10 ** d) / 10 ** d).toFixed(d); return lang === "en" ? s : s.replace(".", ","); };

// ---------- the cut ----------
// segments of the cut joined into loops; open runs (an open mesh) come back too, marked .open
function chain(segs) {
  const key = (p) => Math.round(p[0] * 1000) + "," + Math.round(p[1] * 1000);
  const S = [], adj = new Map(), at = new Map();
  for (const [a, b] of segs) {
    const ka = key(a), kb = key(b);
    if (ka === kb) continue;
    const i = S.length;
    S.push({ ka, kb });
    at.set(ka, a); at.set(kb, b);
    for (const k of [ka, kb]) { let l = adj.get(k); if (!l) adj.set(k, l = []); l.push(i); }
  }
  const used = new Uint8Array(S.length), out = [];
  const walk = (start) => {
    const keys = [start];
    let cur = start, closed = false;
    for (let guard = 0; guard < S.length + 1; guard++) {
      const i = (adj.get(cur) || []).find(j => !used[j]);
      if (i == null) break;
      used[i] = 1;
      cur = S[i].ka === cur ? S[i].kb : S[i].ka;
      if (cur === start) { closed = true; break; }
      keys.push(cur);
    }
    const pts = simplify(keys.map(k => at.get(k)), closed);
    if (closed && pts.length >= 3) out.push(pts);
    else if (!closed && pts.length >= 2) { pts.open = true; out.push(pts); }
  };
  // open runs from their ends first, then the loops
  for (const [k, l] of adj) if (l.length % 2 && l.some(j => !used[j])) walk(k);
  for (let i = 0; i < S.length; i++) if (!used[i]) walk(S[i].ka);
  return out;
}
// points in the middle of a straight run go (a triangulated face cuts its sides in pieces)
function simplify(p, closed, tol = 1e-4) {
  let pts = p.slice(), changed = true;
  while (changed && pts.length > 2) {
    changed = false;
    const n = pts.length;
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const back = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
      if (L < tol || (Math.abs(cr) <= tol * L && back >= 0)) { pts.splice(i, 1); changed = true; break; }
    }
  }
  return pts;
}
// where the plane z cuts the mesh (seen through matrix, null: as it is): loops [[x, y], ...]
export function sliceMesh(mesh, matrix, z) {
  if (!mesh || !mesh.f || !mesh.f.length) return [];
  const e = els(matrix), W = mesh.v.map(p => apply(e, p));
  let tris;
  try { tris = M.triangulate({ v: W, f: mesh.f }).tris; } catch { return []; }
  // a corner on the plane counts as above it, so that every crossing is made once, the same way
  const up = W.map(p => p[2] >= z), segs = [];
  const at = (i, j) => {
    const a = Math.min(i, j), b = Math.max(i, j), A = W[a], B = W[b], t = (z - A[2]) / (B[2] - A[2]);
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  };
  for (const tr of tris) {
    const pts = [];
    for (let k = 0; k < 3; k++) { const i = tr[k], j = tr[(k + 1) % 3]; if (up[i] !== up[j]) pts.push(at(i, j)); }
    if (pts.length === 2) segs.push(pts);
  }
  return chain(segs);
}

// ---------- what is seen from above ----------
// the edges a drawing shows: where two faces meet at more than 20 degrees, and open edges -> [[a, b], ...] (world)
function featureEdges(W, f) {
  const m = { v: W, f }, normals = f.map((_, fi) => M.faceNormal(m, fi)), out = [];
  for (const e of M.edges(m)) {
    const fs = e.faces;
    if (fs.length === 2 && M.dot(normals[fs[0]], normals[fs[1]]) > FEATURE) continue;
    const a = W[e.a], b = W[e.b];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) continue;
    out.push([a, b]);
  }
  return out;
}
// the faces looking up, which hide what is under them
function upFaces(W, f) {
  const m = { v: W, f }, out = [];
  f.forEach((face, fi) => {
    const n = M.faceNormal(m, fi);
    if (n[2] < 0.05) return;
    const loops = face.map(l => l.map(i => [W[i][0], W[i][1]]));
    const b = M.bounds(face[0].map(i => [W[i][0], W[i][1], 0]));
    out.push({ n, p: W[face[0][0]], loops, lo: b.lo, hi: b.hi });
  });
  return out;
}
const zOn = (F, x, y) => F.p[2] - (F.n[0] * (x - F.p[0]) + F.n[1] * (y - F.p[1])) / F.n[2];
function hidden(faces, p, cutZ) {
  for (const F of faces) {
    if (p[0] < F.lo[0] - 1e-6 || p[0] > F.hi[0] + 1e-6 || p[1] < F.lo[1] - 1e-6 || p[1] > F.hi[1] + 1e-6) continue;
    const z = zOn(F, p[0], p[1]);
    if (!(z > p[2] + 0.5) || (cutZ != null && z > cutZ)) continue;
    if (M.inPoly(p, F.loops[0]) && !F.loops.slice(1).some(h => M.inPoly(p, h))) return true;
  }
  return false;
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- rays for the dimension chains ----------
// the stretches of solid (any object's cut) a ray from p along an axis goes through: [[t0, t1], ...]
function raySpans(groups, p, dir) {
  const all = [];
  for (const loops of groups) {
    const ts = [];
    let inside = false;
    for (const l of loops) {
      if (M.inPoly(p, l)) inside = !inside;
      for (let i = 0; i < l.length; i++) {
        const a = l[i], b = l[(i + 1) % l.length];
        let t;
        if (dir[0] === 0) { if ((a[0] > p[0]) === (b[0] > p[0])) continue; const y = a[1] + (p[0] - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); t = (y - p[1]) * dir[1]; }
        else { if ((a[1] > p[1]) === (b[1] > p[1])) continue; const x = a[0] + (p[1] - a[1]) / (b[1] - a[1]) * (b[0] - a[0]); t = (x - p[0]) * dir[0]; }
        if (t > 0) ts.push(t);
      }
    }
    ts.sort((x, y) => x - y);
    let s = inside ? 0 : null;
    for (const t of ts) { if (s == null) s = t; else { all.push([s, t]); s = null; } }
  }
  all.sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const sp of all) { const l = merged.at(-1); if (l && sp[0] <= l[1] + 0.01) l[1] = Math.max(l[1], sp[1]); else merged.push(sp.slice()); }
  return merged;
}
// how a point of the cut sees the outside on one side: through nothing, or through one wall it is on
function exposure(groups, v, dir) {
  const perp = [dir[1], -dir[0]];
  let best = null;
  for (const off of [-0.5, 0.5]) {
    const p = [v[0] + perp[0] * off + dir[0] * 0.01, v[1] + perp[1] * off + dir[1] * 0.01];
    const s = raySpans(groups, p, dir), r = { n: s.length, start: s[0] ? s[0][0] : 0, len: s[0] ? s[0][1] - s[0][0] : 0 };
    if (!best || r.n < best.n || (r.n === best.n && r.len < best.len)) best = r;
  }
  return best;
}
// a point along the dimension chain once (within half a centimetre)
function uniq(values) {
  const s = values.slice().sort((a, b) => a - b), out = [];
  for (const x of s) if (!out.length || x - out.at(-1) > 0.5) out.push(x);
  return out;
}

// ---------- the sheet ----------
export function planSVG(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang];
  const scale = Math.max(1, Number(opts.scale) || 100), k = 10 / scale;  // mm of paper per cm
  const paperName = PAPERS[opts.paper] ? opts.paper : "A3", [PW, PH] = PAPERS[paperName];
  const objs = (scene && scene.objects) || [], byId = new Map(objs.map(o => [o.id, o]));
  const hiddenIds = opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []);
  const storey = opts.storeyId ? byId.get(opts.storeyId) || null : null;
  const elevOf = (s) => Number(s.elevation ?? s.recipe?.params?.elevation ?? s.pos?.[2] ?? 0) || 0;
  const storeys = objs.filter(o => o.kind === "storey");
  const level = storey ? elevOf(storey) : storeys.length ? Math.min(...storeys.map(elevOf)) : 0;
  const cutZ = Number.isFinite(Number(opts.cutZ)) && opts.cutZ !== null && opts.cutZ !== "" ? Number(opts.cutZ) : level + 120;
  const dimUnit = opts.dimUnit || (scene && (scene.unit === "cm" || scene.unit === "mm") ? "cm" : "m");
  const anc = (o) => SC.ancestors(scene, o);
  const isHidden = (o) => !!o.hidden || hiddenIds.has(o.id) || anc(o).some(a => a.hidden || hiddenIds.has(a.id)) || (o.host && (byId.get(o.host)?.hidden || hiddenIds.has(o.host)));
  const onStorey = (o) => !storey || (SC.storeyOf(scene, o)?.id === storey.id);
  // what each thing is in the drawing
  function role(o) {
    const up = anc(o);
    if (GUESTS.has(o.kind) || up.some(a => GUESTS.has(a.kind))) return "guest";
    if (o.curve || ["room", "parcel", "guide", "terrain"].includes(o.kind)) return "skip";
    if ([o, ...up].some(a => a.kind === "furniture" || a.kind === "plant")) return "furniture";
    return "solid";
  }
  const groupOf = (o) => { const f = [o, ...anc(o)].find(a => a.kind === "furniture" || a.kind === "plant"); return f ? f.id : o.id; };

  // ---- the model: cut, below, above, furniture
  const cut = [], below = [], above = [], furn = [], solidIds = new Set(), occl = new Map(), world = new Map();
  for (const o of objs) {
    if (!o.mesh || !o.mesh.f || !o.mesh.f.length || isHidden(o) || !onStorey(o)) continue;
    const r = role(o);
    if (r === "skip" || r === "guest") continue;
    const e = els(SC.matrixOf(o)), W = o.mesh.v.map(p => apply(e, p));
    world.set(o.id, { o, W, r });
    if (o.mesh.f.length <= 3000) { const g = groupOf(o); if (!occl.has(g)) occl.set(g, []); occl.get(g).push(...upFaces(W, o.mesh.f)); }
    if (r === "solid") solidIds.add(o.id);
  }
  for (const { o, W, r } of world.values()) {
    const faces = occl.get(groupOf(o)) || [], edges = featureEdges(W, o.mesh.f);
    if (r === "furniture") {
      for (const [a, b] of edges) if (!hidden(faces, mid(a, b), null)) furn.push([a, b]);
      continue;
    }
    const loops = sliceMesh({ v: W, f: o.mesh.f }, null, cutZ);
    if (loops.length) cut.push({ id: o.id, kind: o.kind, loops });
    const over = o.kind === "roof" || o.kind === "beam";
    for (const [a, b] of edges) {
      const ua = a[2] > cutZ + 1e-6, ub = b[2] > cutZ + 1e-6;
      let lo = null, hi = null;
      if (!ua && !ub) lo = [a, b];
      else if (ua && ub) hi = [a, b];
      else { const t = (cutZ - a[2]) / (b[2] - a[2]), p = lerp(a, b, t); lo = ua ? [p, b] : [a, p]; hi = ua ? [a, p] : [p, b]; }
      if (lo && Math.hypot(lo[0][0] - lo[1][0], lo[0][1] - lo[1][1]) > 0.05 && !hidden(faces, mid(...lo), cutZ)) below.push(lo);
      if (hi && over && Math.hypot(hi[0][0] - hi[1][0], hi[0][1] - hi[1][1]) > 0.05) above.push(hi);
    }
  }
  // ---- windows, doors, openings in the walls drawn
  const guests = [];
  for (const g of objs) {
    if (!GUESTS.has(g.kind) || isHidden(g)) continue;
    if (!(g.host && solidIds.has(g.host)) && !(!g.host && onStorey(g))) continue;
    const e = els(SC.matrixOf(g)), p = (g.recipe && g.recipe.params) || {};
    // an opening in a slab or a roof (not upright) is seen in its host's own lines
    if (Math.abs(e[10]) < 0.9) continue;
    const poly = g.void && g.void.poly && g.void.poly.length >= 3 ? g.void.poly : [[-(p.width || 100) / 2, 0], [(p.width || 100) / 2, 0], [(p.width || 100) / 2, p.height || 200], [-(p.width || 100) / 2, p.height || 200]];
    const x0 = Math.min(...poly.map(q => q[0])), x1 = Math.max(...poly.map(q => q[0]));
    const zs = poly.map(q => apply(e, [q[0], 0, q[1]])[2]), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const d = (g.void && g.void.depth) || p.depth || 20;
    const L = (x, y) => { const w = apply(e, [x, y, 0]); return [w[0], w[1]]; };
    const type = g.kind === "opening" ? "opening" : (g.recipe && g.recipe.type) === "door" || g.kind === "door" ? "door" : "window";
    guests.push({ g, type, p, x0, x1, d, L, straddle: z0 < cutZ && z1 > cutZ, u: (() => { const a = L(0, 0), b = L(1, 0); return [b[0] - a[0], b[1] - a[1]]; })() });
  }
  // ---- the extent of the drawing (model cm) and where it goes on the paper
  const pts = [];
  for (const c of cut) for (const l of c.loops) pts.push(...l);
  for (const [a, b] of [...below, ...furn]) pts.push(a, b);
  const bld = pts.length ? M.bounds(pts.map(q => [q[0], q[1], 0])) : null;
  const rooms = Array.isArray(opts.rooms) ? opts.rooms.filter(r => r && Array.isArray(r.at)) : [];
  for (const r of rooms) pts.push(r.at);
  const axes = ((scene && scene.guides) || []).filter(g => g && g.name && Array.isArray(g.end) && Array.isArray(g.p));
  for (const a of axes) pts.push(a.p, a.end);
  const B = pts.length ? M.bounds(pts.map(q => [q[0], q[1], 0])) : { lo: [0, 0, 0], hi: [0, 0, 0] };
  const mx = (B.lo[0] + B.hi[0]) / 2, my = (B.lo[1] + B.hi[1]) / 2;
  // the frame: 20 mm on the binding side, 10 mm on the others; the title strip at its foot
  const fx0 = 20, fy0 = 10, fx1 = PW - 10, fy1 = PH - 10, stripH = 16, sy = fy1 - stripH;
  const cx = (fx0 + fx1) / 2, cy = (fy0 + sy) / 2;
  const X = (x) => cx + (x - mx) * k, Y = (y) => cy - (y - my) * k, P = (q) => [X(q[0]), Y(q[1])];

  const out = [];
  const line = (a, b, cls, w, extra = "") => `<line class="${cls}" x1="${n3(a[0])}" y1="${n3(a[1])}" x2="${n3(b[0])}" y2="${n3(b[1])}" stroke-width="${w}"${extra}/>`;
  const text = (x, y, s, size, extra = "") => `<text x="${n3(x)}" y="${n3(y)}" font-size="${size}"${extra}>${esc(s)}</text>`;
  const pathOf = (loops) => loops.map(l => "M" + l.map(q => P(q).map(n3).join(" ")).join(" L") + (l.open ? "" : " Z")).join(" ");

  out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}" font-family="sans-serif" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">`);
  out.push(`<title>${esc(opts.title || T.whole)}</title>`);
  out.push(`<defs><clipPath id="plan-area"><rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${sy - fy0}"/></clipPath></defs>`);
  out.push(`<rect x="0" y="0" width="${PW}" height="${PH}" fill="#fff" stroke="none"/>`);
  out.push(`<g clip-path="url(#plan-area)">`);
  // below the cut, furniture, overhead (dashed)
  if (below.length) out.push(`<g class="below">` + below.map(([a, b]) => line(P(a), P(b), "below", LW.below)).join("") + `</g>`);
  if (furn.length) out.push(`<g class="furniture">` + furn.map(([a, b]) => line(P(a), P(b), "furniture", LW.furniture)).join("") + `</g>`);
  if (above.length) out.push(`<g class="above" stroke-dasharray="1.5 1">` + above.map(([a, b]) => line(P(a), P(b), "above", LW.below)).join("") + `</g>`);
  // the cut: poché
  if (cut.length) {
    out.push(`<g class="cut">`);
    for (const c of cut) {
      const closed = c.loops.filter(l => !l.open), open = c.loops.filter(l => l.open);
      if (closed.length) out.push(`<path class="poche" data-kind="${esc(c.kind)}" d="${pathOf(closed)}" fill="#222" fill-rule="evenodd" stroke-width="${LW.cut}"/>`);
      if (open.length) out.push(`<path class="cut-line" d="${pathOf(open)}" stroke-width="${LW.cut}"/>`);
    }
    out.push(`</g>`);
  }
  // windows, doors, openings: the wall opened (white over the poché), then the symbol
  if (guests.length) {
    out.push(`<g class="openings">`);
    const eps = 0.3 / k;
    for (const G of guests) {
      const { L, x0, x1, d } = G, h = d / 2, poly = (q) => q.map(([x, y]) => P(L(x, y)).map(n3).join(",")).join(" ");
      const seg = (xa, ya, xb, yb, cls, w, extra = "") => line(P(L(xa, ya)), P(L(xb, yb)), cls, w, extra);
      if (G.straddle) {
        out.push(`<polygon class="opening-mask" points="${poly([[x0, -h - eps], [x1, -h - eps], [x1, h + eps], [x0, h + eps]])}" fill="#fff" stroke="none"/>`);
        out.push(seg(x0, -h, x0, h, "jamb", LW.cut), seg(x1, -h, x1, h, "jamb", LW.cut));
      }
      const dash = G.straddle ? "" : ` stroke-dasharray="1.5 1"`;
      if (G.type === "window") {
        // the wall's two faces and the glass between them
        for (const y of [-h, 0, h]) out.push(seg(x0, y, x1, y, "window", LW.window, dash));
      } else if (G.type === "door") {
        const t = G.p.frame > 0 && x1 - x0 > 4 * G.p.frame ? G.p.frame : 0, Lw = x1 - x0 - 2 * t;
        const right = /^r/i.test(String(G.p.hinge || G.p.hand || "")), s = G.p.swing === "out" ? -1 : 1, dir = right ? -1 : 1;
        const xh = right ? x1 - t : x0 + t, yf = s * h, lt = Math.min(4, Lw / 10);
        // the leaf standing open at 90 degrees, and the path of its edge
        out.push(`<polygon class="door-leaf" points="${poly([[xh, yf], [xh + dir * lt, yf], [xh + dir * lt, yf + s * Lw], [xh, yf + s * Lw]])}" fill="#fff" stroke-width="${LW.leaf}"${dash}/>`);
        const C = P(L(xh, yf)), S = P(L(xh + dir * Lw, yf)), E = P(L(xh, yf + s * Lw));
        const sweep = (S[0] - C[0]) * (E[1] - C[1]) - (S[1] - C[1]) * (E[0] - C[0]) > 0 ? 1 : 0, R = Lw * k;
        out.push(`<path class="door-swing" d="M${n3(S[0])} ${n3(S[1])} A${n3(R)} ${n3(R)} 0 0 ${sweep} ${n3(E[0])} ${n3(E[1])}" stroke-width="${LW.arc}"${dash}/>`);
      } else {
        // an opening: its head above the cut, dashed
        for (const y of [-h, h]) out.push(seg(x0, y, x1, y, "opening-head", LW.below, ` stroke-dasharray="1.5 1"`));
      }
    }
    out.push(`</g>`);
  }

  // ---- dimension chains round the building
  const groups = cut.map(c => c.loops.filter(l => !l.open)).filter(g => g.length);
  const nPts = groups.reduce((s, g) => s + g.reduce((a, l) => a + l.length, 0), 0);
  let dimZone = 0;
  const dims = [];
  if (bld && groups.length) {
    const SIDES = [
      { name: "S", dir: [0, -1], along: 0, edge: bld.lo[1] },
      { name: "N", dir: [0, 1], along: 0, edge: bld.hi[1] },
      { name: "W", dir: [-1, 0], along: 1, edge: bld.lo[0] },
      { name: "E", dir: [1, 0], along: 1, edge: bld.hi[0] },
    ];
    for (const side of SIDES) {
      const a = side.along, lo = bld.lo[a], hi = bld.hi[a], outer = [lo, hi], walls = [lo, hi];
      if (nPts <= 4000) {
        for (const g of groups) for (const l of g) for (const v of l) {
          const x = exposure(groups, v, side.dir);
          if (x.n === 0) { outer.push(v[a]); walls.push(v[a]); }
          else if (x.n === 1 && x.start < 1 && x.len <= 60) walls.push(v[a]);
        }
        // the openings on this face
        for (const G of guests) {
          const ux = G.u[0], uy = G.u[1], par = a === 0 ? Math.abs(ux) : Math.abs(uy);
          if (par < 0.9 * Math.hypot(ux, uy)) continue;
          const f1 = G.L(0, -G.d / 2 - 1), f2 = G.L(0, G.d / 2 + 1);
          const face = M.dot([f1[0], f1[1], 0], [...side.dir, 0]) > M.dot([f2[0], f2[1], 0], [...side.dir, 0]) ? f1 : f2;
          if (raySpans(groups, face, side.dir).length) continue;
          outer.push(G.L(G.x0, 0)[a], G.L(G.x1, 0)[a]);
        }
      }
      const c3 = [lo, hi], c2 = uniq(walls), c1 = uniq(outer);
      const chains = [];
      if (c1.length > 2 && c1.join() !== c2.join()) chains.push({ v: c1, cls: "dim-openings" });
      if (c2.length > 2) chains.push({ v: c2, cls: "dim-walls" });
      chains.push({ v: c3, cls: "dim-overall" });
      dims.push({ side, chains });
      dimZone = Math.max(dimZone, 8 + 7 * (chains.length - 1) + 4);
    }
  }
  const fmtLen = (cm) => {
    if (dimUnit === "cm") { const h = Math.round(cm * 2) / 2; return Number.isInteger(h) ? String(h) : Math.floor(h) + "⁵"; }
    return dec(cm / 100, 2, lang);
  };
  if (dims.length) {
    out.push(`<g class="dimensions" stroke="#000">`);
    for (const { side, chains } of dims) {
      const vert = side.along === 1, sgn = side.name === "S" || side.name === "E" ? 1 : -1;
      const base = vert ? X(side.edge) : Y(side.edge);
      // (s, c): along the chain and across it, on paper
      const at = (s, c) => (vert ? [c, s] : [s, c]);
      const along = (v) => (vert ? Y(v) : X(v));
      chains.forEach((ch, i) => {
        const c = base + sgn * (8 + 7 * i), ss = ch.v.map(along), s0 = Math.min(...ss), s1 = Math.max(...ss), fs = 2.2;
        out.push(line(at(s0 - 1.5, c), at(s1 + 1.5, c), ch.cls, LW.dim));
        for (const s of ss) {
          out.push(line(at(s, base + sgn * 2), at(s, c + sgn * 1.5), "dim-ext", LW.dim));
          out.push(line([at(s, c)[0] - 0.9, at(s, c)[1] + 0.9], [at(s, c)[0] + 0.9, at(s, c)[1] - 0.9], "dim-tick", LW.tick));
        }
        const order = ch.v.slice().sort((x, y) => x - y);
        let short = 0;
        for (let j = 0; j + 1 < order.length; j++) {
          const len = order[j + 1] - order[j]; let s = (along(order[j]) + along(order[j + 1])) / 2, label = fmtLen(len);
          const tw = label.length * fs * 0.55, tooShort = Math.abs(along(order[j + 1]) - along(order[j])) < tw + 0.6;
          let lift = 1;
          if (tooShort && (j === 0 || j + 2 === order.length)) {
            // a short end piece: its figure outside the chain, past the end
            const end = j === 0 ? order[0] : order[j + 1], prev = j === 0 ? order[1] : order[j];
            s = along(end) + Math.sign(along(end) - along(prev)) * (1.8 + tw / 2);
          } else if (tooShort) lift += (short++ % 2) * (fs + 0.4);
          if (vert) out.push(`<text class="dim-text" transform="translate(${n3(c - lift)} ${n3(s)}) rotate(-90)" font-size="${fs}" text-anchor="middle" fill="#000" stroke="none">${esc(label)}</text>`);
          else out.push(text(s, c - lift, label, fs, ` class="dim-text" text-anchor="middle" fill="#000" stroke="none"`));
        }
      });
    }
    out.push(`</g>`);
  }

  // ---- grid lines (aks): dash-dot, a bubble with the name at both ends, outside the dimensions
  if (axes.length) {
    const R = 3.5, pad = (dimZone + 3) / k, box = bld ? { lo: [bld.lo[0] - pad, bld.lo[1] - pad], hi: [bld.hi[0] + pad, bld.hi[1] + pad] } : null;
    out.push(`<g class="axes">`);
    for (const a of axes) {
      const d = M.norm([a.end[0] - a.p[0], a.end[1] - a.p[1], 0]);
      if (M.len(d) < 0.5) continue;
      const L = Math.hypot(a.end[0] - a.p[0], a.end[1] - a.p[1]);
      let t0 = 0, t1 = L;
      if (box) {
        // where the line leaves the box round the building and its dimensions
        let lo = -Infinity, hi = Infinity;
        for (const q of [0, 1]) {
          if (Math.abs(d[q]) < 1e-9) { if (a.p[q] < box.lo[q] || a.p[q] > box.hi[q]) { lo = Infinity; } continue; }
          const ta = (box.lo[q] - a.p[q]) / d[q], tb = (box.hi[q] - a.p[q]) / d[q];
          lo = Math.max(lo, Math.min(ta, tb)); hi = Math.min(hi, Math.max(ta, tb));
        }
        if (lo <= hi) { t0 = Math.min(t0, lo); t1 = Math.max(t1, hi); }
      }
      const pt = (t) => P([a.p[0] + d[0] * t, a.p[1] + d[1] * t]);
      const A = pt(t0), Bp = pt(t1), ux = (Bp[0] - A[0]) / (Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1), uy = (Bp[1] - A[1]) / (Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1);
      out.push(line(A, Bp, "axis-line", LW.axis, ` stroke-dasharray="8 1.2 0.6 1.2"`));
      for (const [q, sg] of [[A, -1], [Bp, 1]]) {
        const c = [q[0] + sg * ux * R, q[1] + sg * uy * R];
        out.push(`<circle class="axis-bubble" cx="${n3(c[0])}" cy="${n3(c[1])}" r="${R}" fill="#fff" stroke-width="${LW.bubble}"/>`);
        out.push(text(c[0], c[1] + 1.1, a.name, 3, ` class="axis-name" text-anchor="middle" fill="#000" stroke="none"`));
      }
    }
    out.push(`</g>`);
  }

  // ---- rooms: name and net area
  if (rooms.length) {
    out.push(`<g class="rooms" fill="#000" stroke="none" text-anchor="middle">`);
    for (const r of rooms) {
      const [x, y] = P(r.at);
      if (r.name) out.push(text(x, y - 0.6, r.name, 2.8, ` class="room-name" font-weight="600"`));
      if (Number.isFinite(Number(r.area))) out.push(text(x, y + 3, dec(Number(r.area), 2, lang) + " m²", 2.3, ` class="room-area"`));
    }
    out.push(`</g>`);
  }
  // ---- the storey's level
  {
    const at = rooms[0] ? P(rooms[0].at).map((v, i) => v + (i ? 7.5 : -4)) : bld ? P([(bld.lo[0] + bld.hi[0]) / 2, (bld.lo[1] + bld.hi[1]) / 2]) : [cx, cy];
    const m = level / 100, label = (Math.abs(m) < 0.005 ? "±" : m > 0 ? "+" : "-") + dec(Math.abs(m), 2, lang);
    const [x, y] = at;
    out.push(`<g class="level" stroke-width="${LW.leaf}"><polygon points="${n3(x - 1.4)},${n3(y - 2.4)} ${n3(x + 1.4)},${n3(y - 2.4)} ${n3(x)},${n3(y)}" fill="#000"/>` +
      line([x - 2.2, y], [x + 11, y], "level-line", LW.below) + text(x + 2, y - 0.8, label, 2.3, ` class="level-text" fill="#000" stroke="none"`) + `</g>`);
  }
  out.push(`</g>`);

  // ---- north arrow (north is degrees clockwise from +y), scale bar
  {
    const nx = fx1 - 14, ny = fy0 + 15, R = 7, a = ((scene && Number(scene.north)) || 0) % 360;
    out.push(`<g class="north" transform="translate(${n3(nx)} ${n3(ny)})"><circle r="${R}" stroke-width="${LW.bubble}"/>` +
      `<g transform="rotate(${n3(a)})"><polygon points="0,${-R + 0.8} 2.6,${R - 1.5} 0,${R - 3.5} -2.6,${R - 1.5}" fill="#000" stroke="none"/>` +
      `<text x="0" y="${-R - 1.6}" font-size="3.2" font-weight="700" text-anchor="middle" fill="#000" stroke="none">${T.north}</text></g></g>`);
  }
  {
    const x0 = fx0 + 8, y0 = sy - 9, m = 100 * k, h = 1.6, parts = [];
    // 0-1 m in halves, then metre blocks to 5, black and white in turn
    const blocks = [[0, 0.5], [0.5, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
    blocks.forEach(([a, b], i) => parts.push(`<rect x="${n3(x0 + a * m)}" y="${n3(y0)}" width="${n3((b - a) * m)}" height="${h}" fill="${i % 2 ? "#fff" : "#000"}" stroke-width="${LW.below}"/>`));
    for (const v of [0, 1, 5]) parts.push(text(x0 + v * m, y0 - 1, String(v), 2.2, ` text-anchor="middle" fill="#000" stroke="none"`));
    parts.push(text(x0 + 5 * m + 2.5, y0 + h, "m", 2.2, ` fill="#000" stroke="none"`));
    out.push(`<g class="scale-bar">${parts.join("")}</g>`);
  }

  // ---- frame and title strip
  const now = new Date(), pad2 = (x) => String(x).padStart(2, "0");
  const date = opts.date || (lang === "en" ? `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}` : `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()}`);
  const sub = storey ? `${storey.name} ${T.plan}` : T.whole, cell = 38, cells = [[T.scale, "1:" + n3(scale)], [T.paper, paperName], [T.date, date]];
  out.push(`<g class="frame"><rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" stroke-width="${LW.frame}"/>` + line([fx0, sy], [fx1, sy], "strip", LW.strip) + `</g>`);
  const st = [`<g class="title-strip" fill="#000" stroke="none">`,
    text(fx0 + 4, sy + 7, opts.title || "3d.compu.tr", 4.2, ` class="title" font-weight="700"`),
    text(fx0 + 4, sy + 12.6, sub + "   " + T.level + " " + ((Math.abs(level) < 0.5 ? "±" : level > 0 ? "+" : "-") + dec(Math.abs(level) / 100, 2, lang)), 2.6, ` class="subtitle"`)];
  cells.forEach(([h, v], i) => {
    const x = fx1 - (cells.length - i) * cell;
    st.push(`<line x1="${x}" y1="${sy}" x2="${x}" y2="${fy1}" stroke="#000" stroke-width="${LW.below}"/>`);
    st.push(text(x + 3, sy + 5, h, 2.2, ` class="cell-head"`), text(x + 3, sy + 12, v, 3.6, ` class="cell-value" font-weight="600"`));
  });
  st.push(`</g>`);
  out.push(st.join(""));
  out.push(`</svg>`);
  return out.join("\n");
}

export function svgToDataURL(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
