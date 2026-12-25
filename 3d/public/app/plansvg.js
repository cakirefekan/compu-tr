// 3d.compu.tr: a floor plan sheet as vector SVG, drawn the way an architect draws one. The plan is
// cut at a height (1,20 m over the storey's floor by default): what the cut goes through is filled
// by its material (poché: concrete black, brick hatched), what lies below it is drawn in medium lines
// as seen from above, furniture as its thin outline, what hangs over the cut (a beam over open space,
// the roof's eave) dashed. Stairs get their plan symbol (treads, the break at the cut, the walking
// line, UP/DOWN, riser numbers), windows and doors their symbols in the wall (a door's frame, its
// single, double or sliding leaf), WCs, basins, showers, baths, sinks and hobs their plan symbols; at
// 1/50 the walls get their finish layers (render, plaster, tiles) round the hatched core; railings
// (handrails, balusters, guards) their thin outline as seen from above; the stair well on the floor above
// a heavy edge (and the diagonal cross over the part of an opening no stair is seen through); lintels,
// rebar, footings and things whose name starts with "__" are never drawn. Rooms get their labels,
// grid lines their bubbles; three dimension chains run round the building and one through each
// room; section lines A-A and B-B; the sheet has a north arrow, a scale bar, a legend, notes and a
// title block. All sizes on the sheet are millimetres of paper: at 1/100 one metre is 10 mm.
// Lengths in the scene are centimetres, z up (as everywhere in the tool).
//   planSVG(scene, opts) -> an SVG document (a string)
//     opts: storeyId, scale, paper, title, date, lang, rooms [{name, area, at, no?, finish?, level?}],
//     hiddenIds, cutZ, dimUnit ("cm" | "m"), sections [{name, a, b, look}], author, sheetNo,
//     onWarn(list): what the drawing found wrong, [{type: "clash", guest, other, guestName, otherName}]
//     stairPlan(params): the plan of a stair (recipes' stairPlan unless given; for tests)
//   sliceMesh(mesh, matrix, z) -> the loops where the plane z cuts the mesh: [[[x, y], ...], ...]
//   svgToDataURL(svg) -> a data: URL (for an <img>, a download link)
// No DOM and no three.js here (scene.js brings its own matrices), so that it runs in node too.
import * as M from "./mesh.js";
import * as SC from "./scene.js";
import { stairPlan } from "./recipes.js";
import { WALL_MATERIALS, FINISHES, listOf } from "./materials.js";

export const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
// line weights, mm on paper (ISO 128 pens): one set for 1/100 (and smaller scales), one for 1/50
const LW100 = { cut: 0.5, cutThin: 0.35, seen: 0.25, furniture: 0.13, above: 0.18, dash: "2 1", window: 0.25, glass: 0.13, leaf: 0.25, arc: 0.13, dim: 0.13, tick: 0.35, axis: 0.18, bubble: 0.25, hatch: 0.1, walk: 0.18, section: 0.7, frame: 0.7, antet: 0.5, inner: 0.18, warn: 0.35, layer: 0.13, core: 0.18 };
const LW50 = { ...LW100, cut: 0.7, cutThin: 0.5, seen: 0.35, furniture: 0.18, above: 0.25, dash: "3 1.5", glass: 0.18, leaf: 0.35, arc: 0.18, dim: 0.18, tick: 0.5, hatch: 0.13 };
const GUESTS = new Set(["window", "door", "opening"]);
// never on a plan: lintels and tie beams (lento, hatıl) sit in the wall, rebar and footings belong to other drawings
// (the finishes, laid as layers, are drawn from the walls' own finish lists at 1/50; never twice)
const NOT_DRAWN = new Set(["lintel", "rebar", "foundation", "layer"]);
// sanitary and kitchen fixtures: drawn as their plan symbols, not as the edges of their parts
const FIXTURES = { wc: [38, 70], basin: [55, 45], shower: [90, 90], bath: [170, 75], sink: [120, 60], hob: [60, 60] };
// the hatch of each wall material (betonarme solid, tuğla single 45°, gazbeton dots, bims and briket crossed)
const HATCH_OF = { gazbeton: "gazbeton", tugla_yatay: "tugla", tugla_dolu: "tugla", bims: "bims", briket: "bims", betonarme: "betonarme" };
const MAT_ORDER = ["tugla", "gazbeton", "bims", "diger", "betonarme"];
const FEATURE = Math.cos(20 * Math.PI / 180);
const WORDS = {
  tr: {
    plan: "PLANI", whole: "PLAN", north: "K", up: "ÇIKIŞ", down: "İNİŞ", eaves: "saçak", scaleShort: "Ö",
    project: "Proje", sheet: "Pafta adı", sheetNo: "Pafta no", scale: "Ölçek", paper: "Kağıt", date: "Tarih", author: "Çizen",
    storey: "Kat / kot", cutAt: "Kesim yüksekliği", tool: "Program", notes: "NOTLAR", legend: "LEJANT",
    dimsCm: "Ölçüler cm, kotlar m'dir.", dimsM: "Ölçüler ve kotlar m'dir.", cutNote: (s) => `Plan, döşemeden ${s} m yükseklikten kesilmiştir.`,
    clashNote: "Kırmızı daire: pencere ya da kapı içinde kalan eleman.",
    mats: { betonarme: "Betonarme", tugla: "Tuğla duvar", gazbeton: "Gazbeton duvar", bims: "Bims / briket duvar", diger: "Diğer kesilen" }, wall: "duvar",
  },
  en: {
    plan: "PLAN", whole: "PLAN", north: "N", up: "UP", down: "DN", eaves: "eaves", scaleShort: "Scale",
    project: "Project", sheet: "Sheet title", sheetNo: "Sheet no", scale: "Scale", paper: "Paper", date: "Date", author: "Drawn by",
    storey: "Storey / level", cutAt: "Cut height", tool: "Software", notes: "NOTES", legend: "LEGEND",
    dimsCm: "Dimensions in cm, levels in m.", dimsM: "Dimensions and levels in m.", cutNote: (s) => `Plan cut at ${s} m above the floor.`,
    clashNote: "Red circle: an element standing inside a window or door.",
    mats: { betonarme: "Reinforced concrete", tugla: "Brick wall", gazbeton: "AAC block wall", bims: "Pumice / concrete block wall", diger: "Other, cut" }, wall: "wall",
  },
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
// a level in metres, signed: ±0,00 +3,00 -0,45 (cm in)
const kot = (cm, lang) => { const m = cm / 100; return (Math.abs(m) < 0.005 ? "±" : m > 0 ? "+" : "-") + dec(Math.abs(m), 2, lang); };
// a white edge round text, so that it reads over lines and hatching
// (a marker here; unhalo() turns it into a white copy under the text, which every viewer draws alike)
const halo = (w = 0.8) => ` data-halo="${w}"`;
const unhalo = (s) => s.replace(/<text([^>]*?) data-halo="([\d.]+)"([^>]*)>([^<]*)<\/text>/g, (m, a, w, b, t) => {
  const at = (a + b).replace(/ stroke="[^"]*"/g, "");
  return `<text${at.replace(/ class="[^"]*"/, "").replace(/ fill="[^"]*"/, "")} class="halo" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round">${t}</text><text${at} stroke="none">${t}</text>`;
});
// an angle (degrees) that keeps text upright along a direction on the paper
const upright = (dx, dy) => { let a = Math.atan2(dy, dx) * 180 / Math.PI; if (a > 90.01) a -= 180; if (a <= -90.01) a += 180; return a; };
const textW = (s, size) => String(s).length * size * 0.56;
// the part of a polygon on the side of a line where f >= 0
function clipHalf(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
const clipBox = (poly, x0, y0, x1, y1) => [(p) => p[0] - x0, (p) => x1 - p[0], (p) => p[1] - y0, (p) => y1 - p[1]].reduce((pl, f) => (pl.length ? clipHalf(pl, f) : pl), poly);
function distSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
// does segment a-b pass through the box [x0, y0, x1, y1]?
function segInBox(a, b, bx) {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - bx[0]], [dx, bx[2] - a[0]], [-dy, a[1] - bx[1]], [dy, bx[3] - a[1]]]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 <= t1;
}
// inside the area of loops read even-odd (an outline with its holes)
const inLoops = (p, loops) => loops.reduce((s, l) => (M.inPoly(p, l) ? !s : s), false);
const box2 = (pts) => { const b = M.bounds(pts.map(q => [q[0], q[1], 0])); return { lo: [b.lo[0], b.lo[1]], hi: [b.hi[0], b.hi[1]] }; };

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
// the stretches of solid a ray from p along an axis goes through, object by object: [{t0, t1, g}]
function rayHits(groups, p, dir) {
  const all = [];
  groups.forEach((G, gi) => {
    const ts = [];
    let inside = false;
    for (const l of G.loops) {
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
    for (const t of ts) { if (s == null) s = t; else { all.push({ t0: s, t1: t, g: gi }); s = null; } }
  });
  return all.sort((x, y) => x.t0 - y.t0);
}
// the same, solid of any object merged: [[t0, t1], ...]
function raySpans(groups, p, dir) {
  const merged = [];
  for (const h of rayHits(groups, p, dir)) { const l = merged.at(-1); if (l && h.t0 <= l[1] + 0.01) l[1] = Math.max(l[1], h.t1); else merged.push([h.t0, h.t1]); }
  return merged;
}
// how a point of the cut sees the outside on one side: through nothing, or through one wall it is on
function exposure(groups, v, dir) {
  const perp = [dir[1], -dir[0]];
  let best = null;
  for (const off of [-0.5, 0.5]) {
    const p = [v[0] + perp[0] * off + dir[0] * 0.01, v[1] + perp[1] * off + dir[1] * 0.01];
    const hits = rayHits(groups, p, dir), s = raySpans(groups, p, dir);
    const r = { n: s.length, start: s[0] ? s[0][0] : 0, len: s[0] ? s[0][1] - s[0][0] : 0, g: hits[0] ? hits[0].g : -1 };
    if (!best || r.n < best.n || (r.n === best.n && r.len < best.len)) best = r;
  }
  return best;
}
// the points of a chain: its two ends, and the points between them that are more than tol from
// the last one kept and from the ends (smaller pieces would be slivers nobody can read)
function snapUniq(values, lo, hi, tol) {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b), out = [lo];
  for (const x of s) {
    if (x - lo < tol || hi - x < tol || x - out.at(-1) < tol) continue;
    out.push(x);
  }
  out.push(hi);
  return out;
}
const sameChain = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.5);

// ---------- sanitary and kitchen fixtures: plan symbols ----------
// in the fixture's own centimetres (x along its width, y its depth, the back against the wall at +y):
// [{t: "rect", x0, y0, x1, y1, r}, {t: "ell", cx, cy, rx, ry}, {t: "circ", cx, cy, r, dot}, {t: "line", a, b}]
function fixtureShapes(type, w, d) {
  const out = [], rect = (x0, y0, x1, y1, r = 0, cls = "") => out.push({ t: "rect", x0, y0, x1, y1, r, cls });
  if (type === "wc") {
    // the cistern against the wall, the bowl (a long oval) in front of it, the seat's opening in the bowl
    rect(-w / 2 - 2, d / 2 - 16, w / 2 + 2, d / 2, 2, "fx-cistern");
    const ry = (w / 2) * 1.35, cy = Math.max(-d / 2 + ry, d / 2 - 18 - w * 0.68);
    out.push({ t: "ell", cx: 0, cy, rx: w / 2, ry, cls: "fx-bowl" }, { t: "ell", cx: 0, cy: cy - ry * 0.12, rx: w / 2 * 0.6, ry: ry * 0.66, cls: "fx-seat" });
  } else if (type === "basin") {
    rect(-w / 2, -d / 2, w / 2, d / 2, 3);
    out.push({ t: "ell", cx: 0, cy: -2, rx: Math.max(5, w / 2 - 7), ry: Math.max(5, d / 2 - 9), cls: "fx-bowl" }, { t: "circ", cx: 0, cy: d / 2 - 5, r: 1.5, dot: true, cls: "fx-tap" });
  } else if (type === "shower") {
    rect(-w / 2, -d / 2, w / 2, d / 2);
    out.push({ t: "line", a: [-w / 2, -d / 2], b: [w / 2, d / 2] }, { t: "line", a: [-w / 2, d / 2], b: [w / 2, -d / 2] }, { t: "circ", cx: 0, cy: 0, r: 4, cls: "fx-drain" });
  } else if (type === "bath") {
    rect(-w / 2, -d / 2, w / 2, d / 2);
    const i = 7, r = Math.min(15, (d - 2 * i) / 2);
    rect(-w / 2 + i, -d / 2 + i, w / 2 - i, d / 2 - i, r, "fx-tub");
    out.push({ t: "circ", cx: w / 2 - i - 10, cy: 0, r: 2.5, cls: "fx-drain" });
  } else if (type === "sink") {
    // the counter top, two bowls, the drainer's ribs, the tap
    rect(-w / 2, -d / 2 - 3, w / 2, d / 2);
    const f = Math.min(1, w / 120), y0 = -d / 2 + 8, y1 = d / 2 - 10;
    rect(-w / 2 + 8 * f, y0, -w / 2 + 48 * f, y1, 4, "fx-bowl");
    rect(-w / 2 + 52 * f, y0, -w / 2 + 84 * f, y1, 4, "fx-bowl");
    const xd = -w / 2 + 88 * f, xe = w / 2 - 6;
    if (xe - xd > 8) {
      out.push({ t: "line", a: [xd, y0], b: [xd, y1], cls: "fx-drainer" });
      for (let j = 1; j <= 4; j++) { const y = y0 + (y1 - y0) * j / 5; out.push({ t: "line", a: [xd + 3, y], b: [xe, y], cls: "fx-rib" }); }
    }
    out.push({ t: "circ", cx: -w / 2 + 50 * f, cy: d / 2 - 5, r: 1.5, dot: true, cls: "fx-tap" });
  } else if (type === "hob") {
    // four burners: two large, two small
    rect(-w / 2, -d / 2, w / 2, d / 2);
    const f = Math.min(w, d) / 60;
    for (const [x, y, r] of [[-w / 4, -d / 4, 9], [w / 4, -d / 4, 7], [-w / 4, d / 4, 7], [w / 4, d / 4, 9]]) out.push({ t: "circ", cx: x, cy: y, r: r * f, cls: "fx-burner" });
  }
  return out;
}
// two lines p + s t and q + u w: where they meet (null: parallel)
function meet(p, t, q, w) {
  const den = t[0] * w[1] - t[1] * w[0];
  if (Math.abs(den) < 1e-9) return null;
  const s = ((q[0] - p[0]) * w[1] - (q[1] - p[1]) * w[0]) / den;
  return [p[0] + t[0] * s, p[1] + t[1] * s];
}
// where segment a-b crosses segment p-q: the parameter along a-b, or null
function crossT(a, b, p, q) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [q[0] - p[0], q[1] - p[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((p[0] - a[0]) * s[1] - (p[1] - a[1]) * s[0]) / den, u = ((p[0] - a[0]) * r[1] - (p[1] - a[1]) * r[0]) / den;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : null;
}
// the parts of segment a-b outside every area (each {loops, lo, hi}, read even-odd): [[t0, t1], ...]
function outside(a, b, areas) {
  const lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1])], hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const near = areas.filter(A => A.lo[0] <= hi[0] + 1e-6 && A.hi[0] >= lo[0] - 1e-6 && A.lo[1] <= hi[1] + 1e-6 && A.hi[1] >= lo[1] - 1e-6);
  const ts = [0, 1];
  for (const A of near) for (const l of A.loops) for (let i = 0; i < l.length; i++) { const t = crossT(a, b, l[i], l[(i + 1) % l.length]); if (t != null) ts.push(t); }
  ts.sort((x, y) => x - y);
  const runs = [];
  for (let i = 0; i + 1 < ts.length; i++) {
    const t0 = ts[i], t1 = ts[i + 1];
    if (t1 - t0 < 1e-7) continue;
    const m = [a[0] + (b[0] - a[0]) * (t0 + t1) / 2, a[1] + (b[1] - a[1]) * (t0 + t1) / 2];
    if (near.some(A => inLoops(m, A.loops))) continue;
    const last = runs.at(-1);
    if (last && Math.abs(last[1] - t0) < 1e-7) last[1] = t1; else runs.push([t0, t1]);
  }
  return runs;
}
const areaOf = (loops) => { const b = box2(loops.flat()); return { loops, lo: b.lo, hi: b.hi }; };

// ---------- the sheet ----------
export function planSVG(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang];
  const scale = Math.max(1, Number(opts.scale) || 100), k = 10 / scale;  // mm of paper per cm
  const LW = scale <= 50 ? LW50 : LW100;
  const paperName = PAPERS[opts.paper] ? opts.paper : "A3", [PW, PH] = PAPERS[paperName];
  const objs = (scene && scene.objects) || [], byId = new Map(objs.map(o => [o.id, o]));
  const hiddenIds = opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []);
  const storey = opts.storeyId ? byId.get(opts.storeyId) || null : null;
  const elevOf = (s) => Number(s.elevation ?? s.recipe?.params?.elevation ?? s.pos?.[2] ?? 0) || 0;
  const storeys = objs.filter(o => o.kind === "storey");
  const level = storey ? elevOf(storey) : storeys.length ? Math.min(...storeys.map(elevOf)) : 0;
  const storeyH = Number(storey?.height ?? storey?.recipe?.params?.height) || 300;
  const cutZ = Number.isFinite(Number(opts.cutZ)) && opts.cutZ !== null && opts.cutZ !== "" ? Number(opts.cutZ) : level + 120;
  // centimetres on plans at 1/200 and larger, metres on site plans
  const dimUnit = opts.dimUnit === "m" || opts.dimUnit === "cm" ? opts.dimUnit : scale <= 200 ? "cm" : "m";
  const anc = (o) => SC.ancestors(scene, o);
  // a name starting with "__" marks a helper (a cutter, a reference) that is never drawn
  const secret = (a) => String(a.name || "").startsWith("__");
  const isHidden = (o) => !!o.hidden || hiddenIds.has(o.id) || secret(o) || anc(o).some(a => a.hidden || hiddenIds.has(a.id) || secret(a)) || (o.host && (byId.get(o.host)?.hidden || hiddenIds.has(o.host)));
  const planOf = typeof opts.stairPlan === "function" ? opts.stairPlan : stairPlan;
  const onStorey = (o) => !storey || (SC.storeyOf(scene, o)?.id === storey.id);
  const isStair = (o) => o.kind === "stairs" || (o.recipe && o.recipe.type === "stairs");
  // a stair drawn from its recipe: a sized one (the library's item with a step count is not)
  const stairRecipe = (o) => o.recipe && o.recipe.type === "stairs" && o.recipe.params && o.recipe.params.steps == null;
  // what each thing is in the drawing
  function role(o) {
    const up = anc(o);
    if (GUESTS.has(o.kind) || up.some(a => GUESTS.has(a.kind))) return "guest";
    if (o.curve || ["room", "parcel", "guide", "terrain"].includes(o.kind)) return "skip";
    if ([o, ...up].some(a => NOT_DRAWN.has(a.kind) || NOT_DRAWN.has(a.recipe?.type))) return "skip";
    if ([o, ...up].some(a => a.kind === "railing")) return "railing";
    if (isStair(o) || up.some(isStair)) return "stair";
    if ([o, ...up].some(a => a.kind === "furniture" || a.kind === "plant")) return "furniture";
    return "solid";
  }
  const isFixture = (a) => a.kind === "furniture" && !!a.recipe && Object.prototype.hasOwnProperty.call(FIXTURES, a.recipe.type);
  const groupOf = (o) => { const f = [o, ...anc(o)].find(a => a.kind === "furniture" || a.kind === "plant"); return f ? f.id : o.id; };
  // what a cut object is made of, and how heavy its outline is
  function matOf(o) {
    const m = String(o.material || o.recipe?.params?.material || "").toLowerCase();
    if (HATCH_OF[m]) return HATCH_OF[m];
    if (/bims|pumice|briket|block/.test(m)) return "bims";
    if (/gaz|aac|ytong/.test(m)) return "gazbeton";
    if (/beton|concrete/.test(m)) return "betonarme";
    if (/tu[gğ]la|brick|masonry/.test(m)) return "tugla";
    const kind = o.kind, type = o.recipe?.type;
    if (["column", "beam", "slab", "foundation"].includes(kind) || ["column", "beam", "slab", "foundation"].includes(type)) return "betonarme";
    if (kind === "wall" || type === "wall") return "tugla";
    return "diger";
  }
  const weightOf = (o) => ((o.kind === "wall" || o.recipe?.type === "wall") && Number(o.recipe?.params?.thickness) > 0 && Number(o.recipe.params.thickness) <= 15 ? LW.cutThin : LW.cut);

  // ---- the model: cut, below, above, furniture, stairs
  const cut = [], below = [], furn = [], solidIds = new Set(), occl = new Map(), world = new Map();
  const beams = [], eaves = [], stairs = [], slabFaces = [], rails = [], floorTops = [], plantParts = new Map();
  for (const o of objs) {
    if (!o.mesh || !o.mesh.f || !o.mesh.f.length || isHidden(o)) continue;
    const r = role(o);
    if (r === "skip" || r === "guest") continue;
    // railings: their outline from above, thin, on the floor they belong to (a stair's on the stair's)
    if (r === "railing") {
      if (onStorey(o) && o.mesh.f.length <= 3000) {
        const root = [o, ...anc(o)].find(a => a.kind === "railing"), e = els(SC.matrixOf(o));
        rails.push({ g: root ? root.id : o.id, W: o.mesh.v.map(p => apply(e, p)), f: o.mesh.f });
      }
      continue;
    }
    // a fixture's parts: its symbol stands for them
    if (r === "furniture" && [o, ...anc(o)].some(isFixture)) continue;
    // a site's temporary guard is not on a drawing
    if ([o, ...anc(o)].some(a => a.part === "tempguard")) continue;
    // a plant: its symbol (the crown's circle, the trunk's dot), drawn once for all its parts
    const plant = [o, ...anc(o)].find(a => a.kind === "plant");
    if (plant) { plantParts.set(plant.id, [...(plantParts.get(plant.id) || []), o]); continue; }
    if (!onStorey(o)) {
      // a stair from the storey below that comes up to this floor: seen through the void
      if (r === "stair" && storey && stairRecipe(o)) {
        const e = els(SC.matrixOf(o)), base = apply(e, [0, 0, 0])[2], top = apply(e, [0, 0, Number(o.recipe.params.rise) || 300])[2];
        if (base < level - 1 && Math.abs(top - level) < 30) stairs.push({ o, mode: "below" });
      }
      continue;
    }
    if (r === "stair" && isStair(o) && stairRecipe(o)) { stairs.push({ o, mode: "here" }); continue; }
    const e = els(SC.matrixOf(o)), W = o.mesh.v.map(p => apply(e, p));
    world.set(o.id, { o, W, r });
    if (o.mesh.f.length <= 3000) {
      const g = groupOf(o), F = upFaces(W, o.mesh.f);
      if (!occl.has(g)) occl.set(g, []); occl.get(g).push(...F);
      if (o.kind === "slab") slabFaces.push(...F);
      // the floor of this storey: its top, for the edges of the stair well
      if (storey && (o.kind === "slab" || o.recipe?.type === "slab")) for (const T of F) if (T.n[2] > 0.99 && Math.abs(T.p[2] - level) < 30) floorTops.push(T.loops);
    }
    if (r === "solid") solidIds.add(o.id);
  }
  // the plants: a circle as wide as the crown (a tree on the site, a shrub, a potted plant on its floor), a small
  // one for the trunk, a cross at its centre; a plant on another storey is left out
  for (const [pid, parts] of plantParts) {
    const pl = byId.get(pid); if (!pl || (SC.storeyOf(scene, pl) && !onStorey(pl))) continue;
    const pts = parts.flatMap(x => { const e = els(SC.matrixOf(x)); return x.mesh.v.map(p => apply(e, p)); }); if (!pts.length) continue;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], R = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    const circ = (rr, n) => { for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; furn.push([[c[0] + rr * Math.cos(a0), c[1] + rr * Math.sin(a0), 0], [c[0] + rr * Math.cos(a1), c[1] + rr * Math.sin(a1), 0]]); } };
    circ(R, 36);
    const trunk = parts.find(x => x.part === "trunk");
    if (trunk && R > 60) circ(Math.min(20, R * 0.08), 12);
    furn.push([[c[0] - R * 0.15, c[1], 0], [c[0] + R * 0.15, c[1], 0]], [[c[0], c[1] - R * 0.15, 0], [c[0], c[1] + R * 0.15, 0]]);
  }
  for (const { o, W, r } of world.values()) {
    const faces = occl.get(groupOf(o)) || [], edges = featureEdges(W, o.mesh.f);
    if (r === "furniture") {
      for (const [a, b] of edges) if (!hidden(faces, mid(a, b), null)) furn.push([a, b]);
      continue;
    }
    // the roof wholly over the cut: only its eave, the outline of its underside (flat or following the
    // pitch): where the faces looking down end, joined into loops, the largest one
    if (o.kind === "roof" && Math.min(...W.map(p => p[2])) > cutZ) {
      const m = { v: W, f: o.mesh.f }, down = o.mesh.f.map((_, fi) => M.faceNormal(m, fi)[2] < -0.05), segs = [];
      for (const e of M.edges(m)) {
        const d = e.faces.map(fi => down[fi]);
        if (d.some(x => x) && (d.length === 1 || d.some(x => !x))) segs.push([[W[e.a][0], W[e.a][1]], [W[e.b][0], W[e.b][1]]]);
      }
      let best = null;
      for (const l of chain(segs)) { if (l.open) continue; const A = Math.abs(area2(l)); if (!best || A > best.A) best = { A, l }; }
      if (best) eaves.push(best.l);
      continue;
    }
    const loops = sliceMesh({ v: W, f: o.mesh.f }, null, cutZ);
    if (loops.length) cut.push({ id: o.id, o, kind: o.kind, loops, mat: matOf(o), lw: weightOf(o) });
    const isBeam = o.kind === "beam" || o.recipe?.type === "beam";
    // a beam or a footing under the floor (a grade beam) is not seen: the floor covers it
    if ((isBeam || o.kind === "foundation") && Math.max(...W.map(p => p[2])) <= level + 1) continue;
    for (const [a, b] of edges) {
      const ua = a[2] > cutZ + 1e-6, ub = b[2] > cutZ + 1e-6;
      let lo = null, hi = null;
      if (!ua && !ub) lo = [a, b];
      else if (ua && ub) hi = [a, b];
      else { const t = (cutZ - a[2]) / (b[2] - a[2]), p = lerp(a, b, t); lo = ua ? [p, b] : [a, p]; hi = ua ? [a, p] : [p, b]; }
      if (lo && Math.hypot(lo[0][0] - lo[1][0], lo[0][1] - lo[1][1]) > 0.05 && !hidden(faces, mid(...lo), cutZ)) below.push(lo);
      if (hi && isBeam && Math.hypot(hi[0][0] - hi[1][0], hi[0][1] - hi[1][1]) > 0.05) beams.push({ seg: hi, w: Number(o.recipe?.params?.width) || 25 });
    }
  }
  // ---- railings: the edges where a face looking up meets one that does not (the outline from above),
  // and open edges (a pane), each left out where the railing's own top hides it (a baluster under the rail)
  const railLines = [];
  {
    const tops = new Map();
    for (const R of rails) { if (!tops.has(R.g)) tops.set(R.g, []); tops.get(R.g).push(...upFaces(R.W, R.f)); }
    for (const R of rails) {
      const m = { v: R.W, f: R.f }, up = R.f.map((_, fi) => M.faceNormal(m, fi)[2] > 0.05);
      for (const e of M.edges(m)) {
        if (e.faces.length === 2 && up[e.faces[0]] === up[e.faces[1]]) continue;
        const a = R.W[e.a], b = R.W[e.b];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05 || hidden(tops.get(R.g), mid(a, b), null)) continue;
        railLines.push([a, b]);
      }
    }
  }
  // ---- windows, doors, openings in the walls drawn
  const guests = [];
  for (const g of objs) {
    if (!GUESTS.has(g.kind) || isHidden(g)) continue;
    if (!(g.host && solidIds.has(g.host)) && !(!g.host && onStorey(g))) continue;
    const e = els(SC.matrixOf(g)), p = (g.recipe && g.recipe.params) || {};
    // an opening in a slab or a roof (not upright) is seen in its host's own lines
    if (e && Math.abs(e[10]) < 0.9) continue;
    const poly = g.void && g.void.poly && g.void.poly.length >= 3 ? g.void.poly : [[-(p.width || 100) / 2, 0], [(p.width || 100) / 2, 0], [(p.width || 100) / 2, p.height || 200], [-(p.width || 100) / 2, p.height || 200]];
    const x0 = Math.min(...poly.map(q => q[0])), x1 = Math.max(...poly.map(q => q[0]));
    const zs = poly.map(q => apply(e, [q[0], 0, q[1]])[2]), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const d = (g.void && g.void.depth) || p.depth || 20;
    const L = (x, y) => { const w = apply(e, [x, y, 0]); return [w[0], w[1]]; };
    const type = g.kind === "opening" ? "opening" : (g.recipe && g.recipe.type) === "door" || g.kind === "door" ? "door" : "window";
    // every opening of the storey is drawn as cut (a high WC window too); in the whole scene, the ones the cut meets
    const asCut = storey ? z1 > level + 5 && z0 < level + storeyH - 5 : z0 < cutZ && z1 > cutZ;
    const O = L(0, 0), U = L(1, 0), V = L(0, 1), u = [U[0] - O[0], U[1] - O[1]], v = [V[0] - O[0], V[1] - O[1]];
    const local = (q) => [((q[0] - O[0]) * u[0] + (q[1] - O[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1]), ((q[0] - O[0]) * v[0] + (q[1] - O[1]) * v[1]) / (v[0] * v[0] + v[1] * v[1])];
    guests.push({ g, type, p, x0, x1, d, L, local, asCut, height: Math.round(z1 - z0), u, host: g.host });
  }
  // ---- clashes: something else cut inside a window or a door (a column in a window): never hidden
  const warnings = [], redraw = new Set(), circles = [];
  for (const G of guests) {
    if (!G.asCut) continue;
    const h = G.d / 2, eps = 0.4 / k;
    for (const c of cut) {
      if (c.id === G.host) continue;
      const closed = c.loops.filter(l => !l.open);
      let touch = 0, core = 0, pts = [];
      for (const l of closed) {
        const depth = closed.filter(m => m !== l && M.inPoly(l[0], m)).length, sg = depth % 2 ? -1 : 1, ll = l.map(G.local);
        const t = clipBox(ll, G.x0 - eps, -h - eps, G.x1 + eps, h + eps);
        if (t.length >= 3) touch += sg * Math.abs(area2(t));
        const cc = clipBox(ll, G.x0 + 1, -h + 0.5, G.x1 - 1, h - 0.5);
        if (cc.length >= 3) { core += sg * Math.abs(area2(cc)); if (sg > 0) pts.push(...cc); }
      }
      if (touch > 0.01) redraw.add(c.id);
      if (core > 2) {
        const b = box2(pts.map(q => G.L(q[0], q[1])));
        circles.push({ at: [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2], r: Math.max(3, Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]) * k / 2 + 1.5) });
        warnings.push({ type: "clash", guest: G.g.id, guestName: G.g.name || G.g.kind, other: c.id, otherName: c.o.name || c.kind });
      }
    }
  }
  // ---- beams: only those over open space (one on a wall belongs to the formwork plan)
  const support = [];
  for (const c of cut) if (c.kind === "wall" || c.kind === "column" || c.o.recipe?.type === "wall") { const l = c.loops.filter(l => !l.open); if (l.length) support.push(l); }
  for (const G of guests) support.push([[G.L(G.x0, -G.d / 2), G.L(G.x1, -G.d / 2), G.L(G.x1, G.d / 2), G.L(G.x0, G.d / 2)]]);
  const onSupport = (q, d) => support.some(ls => inLoops(q, ls) || ls.some(l => l.some((a, i) => distSeg(q, a, l[(i + 1) % l.length]) < d)));
  const above = [];
  for (const { seg: [a, b], w } of beams) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 20)), d = w / 2 + 2;
    let run = null;
    for (let i = 0; i < n; i++) {
      const p0 = lerp(a, b, i / n), p1 = lerp(a, b, (i + 1) / n), free = !onSupport(mid(p0, p1), d);
      if (free) { if (run) run[1] = p1; else run = [p0, p1]; }
      else if (run) { above.push(run); run = null; }
    }
    if (run) above.push(run);
  }
  // a beam's top and bottom edges fall on one line in plan: once
  {
    const seen = new Set(), key = (s) => s.map(q => Math.round(q[0] * 2) + "," + Math.round(q[1] * 2)).sort().join(";");
    for (let i = above.length - 1; i >= 0; i--) { const kk = key(above[i]); if (seen.has(kk)) above.splice(i, 1); else seen.add(kk); }
  }

  // ---- sanitary and kitchen fixtures: where each stands, its symbol
  const fixtures = [];
  for (const o of objs) {
    if (!isFixture(o) || isHidden(o) || !onStorey(o) || anc(o).some(a => NOT_DRAWN.has(a.kind))) continue;
    const [dw, dd] = FIXTURES[o.recipe.type], pr = o.recipe.params || {};
    const w = Number(pr.width) > 0 ? Number(pr.width) : dw, d = Number(pr.depth) > 0 ? Number(pr.depth) : dd;
    const e = els(SC.matrixOf(o)), L = (x, y) => { const q = apply(e, [x, y, 0]); return [q[0], q[1]]; };
    fixtures.push({ o, type: o.recipe.type, w, d, L, shapes: fixtureShapes(o.recipe.type, w, d), corners: [L(-w / 2 - 2, -d / 2 - 3), L(w / 2 + 2, -d / 2 - 3), L(w / 2 + 2, d / 2), L(-w / 2 - 2, d / 2)] });
  }

  // ---- wall layers at 1/50: the finishes on each face of a wall's core (and on the columns beside),
  // thin lines at the layer boundaries, the finished face as the heavy cut line; at 1/100 none
  const layers = { thin: [], face: [], deco: [], used: new Set(), banded: new Map(), reveal: new Map() };
  const isWallObj = (o) => o.kind === "wall" || o.recipe?.type === "wall";
  if (scale <= 50 && cut.length) {
    // every wall drawn from its path: one saved without finishes reads as plastered and painted inside
    const finished = (o) => isWallObj(o) && !!o.recipe?.params && Array.isArray(o.recipe.params.path) && o.recipe.params.path.length >= 2;
    const walls = new Map();
    for (const c of cut) {
      if (!finished(c.o)) continue;
      const p = c.o.recipe.params, e = els(SC.matrixOf(c.o)), drawnPath = Array.isArray(p.path) ? p.path : [];
      const path = !p.closed && Array.isArray(p.joined) && p.joined.length === drawnPath.length ? p.joined : drawnPath;
      const pts = path.map(q => { const w = apply(e, [q[0], q[1], 0]); return [w[0], w[1]]; }), segs = [];
      for (let i = 0; i < (p.closed ? pts.length : pts.length - 1); i++) segs.push([pts[i], pts[(i + 1) % pts.length]]);
      if (segs.length) walls.set(c.id, { c, p, segs });
    }
    const inList = (p) => listOf(p.finishIn != null ? p.finishIn : "kaba,alci,saten,boya").filter(x => x !== "boya");
    const nearestSeg = (W, q, par) => {
      let best = null;
      for (const [a, b] of W.segs) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        if (par && Math.abs(t[0] * par[0] + t[1] * par[1]) < 0.7) continue;
        const dd = distSeg(q, a, b);
        if (!best || dd < best.d) best = { d: dd, a, b, t };
      }
      return best;
    };
    // the finishes on the side of the wall where q is
    const finishAt = (W, q, sg) => {
      const side = (sg.t[0] * (q[1] - sg.a[1]) - sg.t[1] * (q[0] - sg.a[0])) > 0 ? "left" : "right";
      return W.p.outSide && side === W.p.outSide ? listOf(W.p.finishOut).filter(x => x !== "boya") : inList(W.p);
    };
    const cum = (list) => { let a = 0; return list.map(x => (a += FINISHES[x].t)); };
    if (walls.size) {
      const isCol = (o) => o.kind === "column" || o.recipe?.type === "column";
      for (const c of cut) {
        const W = walls.get(c.id);
        if (!W && !isCol(c.o)) continue;
        const closed = c.loops.filter(l => !l.open);
        if (!closed.length) continue;
        const loops = closed.map(l => l.map((a, i) => {
          const b = l[(i + 1) % l.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
          const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          let n = [t[1], -t[0]];
          if (inLoops([m[0] + n[0] * 0.3, m[1] + n[1] * 0.3], closed)) n = [-n[0], -n[1]];
          let list = [];
          if (W) {
            // a face along the wall's path: the finishes of that side; an end (a free end, a reveal): the inner ones
            const sg = nearestSeg(W, m, null);
            list = sg && Math.abs(sg.t[0] * t[0] + sg.t[1] * t[1]) > 0.7 ? finishAt(W, [m[0] + n[0], m[1] + n[1]], sg) : inList(W.p);
          } else {
            // a column takes the finishes of the wall face it is flush with, else the room's
            const q = [m[0] + n[0] * 2, m[1] + n[1] * 2];
            let best = null, any = null;
            for (const Wx of walls.values()) {
              const sg = nearestSeg(Wx, q, t);
              if (sg && sg.d <= 60 && (!best || sg.d < best.sg.d)) best = { Wx, sg };
              const sa = nearestSeg(Wx, q, null);
              if (sa && sa.d <= 150 && (!any || sa.d < any.d)) any = { Wx, d: sa.d };
            }
            list = best ? finishAt(best.Wx, q, best.sg) : any ? inList(any.Wx.p) : [];
          }
          const cs = cum(list);
          return { a, b, t, n, list, cs, total: cs.length ? cs.at(-1) : 0 };
        }));
        if (!loops.some(l => l.some(E => E.total > 0))) continue;
        for (const l of loops) for (const E of l) for (const x of E.list) layers.used.add(x);
        layers.banded.set(c.id, { c, loops, dl: c.lw / 2 / k });
        c.edgeW = LW.core;
      }
    }
    // an offset edge: the edge moved out by dist, its ends where it meets its neighbours moved out too
    const offsetSeg = (l, i, dist, dPrev, dNext) => {
      const E = l[i], P = l[(i - 1 + l.length) % l.length], N = l[(i + 1) % l.length];
      const at = (F, dd) => [F.a[0] + F.n[0] * dd, F.a[1] + F.n[1] * dd];
      const p0 = at(E, dist), lim = 4 * Math.max(dist, dPrev, dNext) + 2;
      let A = meet(at(P, dPrev), P.t, p0, E.t), B = meet(p0, E.t, at(N, dNext), N.t);
      if (!A || Math.hypot(A[0] - E.a[0], A[1] - E.a[1]) > lim) A = p0;
      const p1 = [E.b[0] + E.n[0] * dist, E.b[1] + E.n[1] * dist];
      if (!B || Math.hypot(B[0] - E.b[0], B[1] - E.b[1]) > lim) B = p1;
      return (B[0] - A[0]) * E.t[0] + (B[1] - A[1]) * E.t[1] > 1e-6 ? [A, B] : null;
    };
    // the area a banded object takes up to a boundary (dist of each edge), a little short of it, so
    // that a face flush with it is not taken for inside
    const envCache = new Map();
    const envelope = (id, key, distOf) => {
      const kk = id + ":" + key;
      if (envCache.has(kk)) return envCache.get(kk);
      const B = layers.banded.get(id), ls = [];
      for (const l of B.loops) {
        const D = l.map(E => distOf(E, B) - 0.05), poly = [];
        l.forEach((E, i) => {
          const P = l[(i - 1 + l.length) % l.length], dp = D[(i - 1 + l.length) % l.length];
          const q = meet([P.a[0] + P.n[0] * dp, P.a[1] + P.n[1] * dp], P.t, [E.a[0] + E.n[0] * D[i], E.a[1] + E.n[1] * D[i]], E.t);
          poly.push(q && Math.hypot(q[0] - E.a[0], q[1] - E.a[1]) < 4 * Math.max(Math.abs(D[i]), Math.abs(dp)) + 2 ? q : [E.a[0] + E.n[0] * D[i], E.a[1] + E.n[1] * D[i]]);
        });
        ls.push(poly);
      }
      const A = areaOf(ls);
      envCache.set(kk, A);
      return A;
    };
    // what stops a layer line: other objects (their core, or their layers up to the same boundary), and
    // the windows and doors (the layers turn into their reveals, drawn with them)
    const blockers = [];
    for (const G of guests) {
      if (!G.asCut) continue;
      const h = G.d / 2 + 15;
      blockers.push(areaOf([[G.L(G.x0, -h), G.L(G.x1, -h), G.L(G.x1, h), G.L(G.x0, h)]]));
    }
    const cores = cut.filter(c => !layers.banded.has(c.id)).map(c => c.loops.filter(l => !l.open)).filter(l => l.length).map(areaOf);
    const minGap = 0.15 / k;
    for (const [id, B] of layers.banded) {
      const others = [...layers.banded.keys()].filter(x => x !== id);
      const stops = (key, distOf) => [...cores, ...blockers, ...others.map(o => envelope(o, key, distOf))];
      const emit = (seg, areas, into, extra) => {
        if (!seg) return [];
        const [A, Bp] = seg, runs = outside(A, Bp, areas), pieces = [];
        for (const [t0, t1] of runs) {
          const p = [A[0] + (Bp[0] - A[0]) * t0, A[1] + (Bp[1] - A[1]) * t0], q = [A[0] + (Bp[0] - A[0]) * t1, A[1] + (Bp[1] - A[1]) * t1];
          if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05) continue;
          pieces.push([p, q]);
          if (into) into.push({ a: p, b: q, ...extra });
        }
        return pieces;
      };
      for (const l of B.loops) l.forEach((E, i) => {
        const P = l[(i - 1 + l.length) % l.length], N = l[(i + 1) % l.length];
        // the finished face: heavy, its inner edge on the face
        const fd = (F) => F.total + B.dl;
        emit(offsetSeg(l, i, fd(E), fd(P), fd(N)), stops("face", (F, BB) => F.total + BB.dl), layers.face, { w: B.c.lw });
        // the boundaries between layers, those that do not run into the next one on the paper
        const keep = [];
        let nextAt = E.total;
        for (let j = E.cs.length - 2; j >= 0; j--) if (nextAt - E.cs[j] >= minGap && E.cs[j] * k >= 0.2) { keep.push(j); nextAt = E.cs[j]; }
        const dj = (F, j) => (F.cs.length ? F.cs[Math.min(j, F.cs.length - 1)] : 0);
        for (const j of keep) emit(offsetSeg(l, i, E.cs[j], dj(P, j), dj(N, j)), stops("c" + E.cs[j], (F) => Math.min(E.cs[j], F.total)), layers.thin, {});
        // tiles: short joints across their band; insulation: a zig-zag in its band
        E.list.forEach((key, j) => {
          if (key !== "seramik" && key !== "yalitim") return;
          const c1 = E.cs[j], c0 = j ? E.cs[j - 1] : 0, band = c1 - c0;
          const pieces = emit(offsetSeg(l, i, c1, dj(P, j), dj(N, j)), stops("c" + c1, (F) => Math.min(c1, F.total)), null, {});
          for (const [p, q] of pieces) {
            const L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (s, dd) => [p[0] + E.t[0] * s - E.n[0] * dd, p[1] + E.t[1] * s - E.n[1] * dd];
            if (key === "seramik") {
              const step = FINISHES.seramik.tile ? FINISHES.seramik.tile[0] : 30;
              for (let s0 = Math.min(step / 2, L / 2); s0 < L; s0 += step) layers.deco.push({ a: at(s0, 0), b: at(s0, band) });
            } else {
              const n = Math.max(2, Math.round(L / Math.max(2, band))), pts = [];
              for (let m = 0; m <= n; m++) pts.push(at(L * m / n, m % 2 ? band * 0.9 : band * 0.1));
              for (let m = 0; m + 1 < pts.length; m++) layers.deco.push({ a: pts[m], b: pts[m + 1] });
            }
          }
        });
      });
    }
    // the layers turn into the reveals of a window or an opening; at a door they stop at the frame
    for (const G of guests) {
      const W = walls.get(G.host);
      if (!G.asCut || !W || !layers.banded.has(G.host)) continue;
      const h = G.d / 2, xm = (G.x0 + G.x1) / 2, dl = layers.banded.get(G.host).dl, info = {};
      for (const sgn of [1, -1]) {
        const q = G.L(xm, sgn * (h + 1)), sg = nearestSeg(W, q, null);
        const list = sg ? finishAt(W, q, sg) : inList(W.p), cs = cum(list), T = cs.length ? cs.at(-1) : 0;
        info[sgn] = T;
        const stop = G.type === "window" ? Math.min(G.d, 8) / 2 : 0;
        const keep = [];
        let nextAt = T;
        for (let j = cs.length - 2; j >= 0; j--) if (nextAt - cs[j] >= minGap && cs[j] * k >= 0.2) { keep.push(cs[j]); nextAt = cs[j]; }
        for (const [xj, dir] of [[G.x0, 1], [G.x1, -1]]) {
          if (G.type === "door") { layers.face.push({ a: G.L(xj, sgn * h), b: G.L(xj, sgn * (h + T + 2 * dl)), w: LW.layer }); continue; }
          for (const [cc, into, w] of [...keep.map(x => [x, layers.thin, LW.layer]), [T + dl, layers.face, layers.banded.get(G.host).c.lw]]) {
            const p0 = G.L(xj, sgn * (h + cc)), p1 = G.L(xj + dir * cc, sgn * (h + cc)), p2 = G.L(xj + dir * cc, sgn * stop);
            into.push({ a: p0, b: p1, w }, { a: p1, b: p2, w });
          }
        }
      }
      layers.reveal.set(G.g.id, info);
    }
  }

  // ---- stairs: the plan symbol from the stair's own sizes
  const stairDraw = stairs.map(S => drawStair(S));
  function drawStair({ o, mode }) {
    const sp = planOf(o.recipe.params), e = els(SC.matrixOf(o)), base = apply(e, [0, 0, 0])[2];
    const rel = cutZ - base, W2 = (q) => { const w = apply(e, [q[0], q[1], 0]); return [w[0], w[1]]; };
    // each tread [s0, s1, z, c0, c1], read from the flights' rings (a flight may stand apart from the
    // other: a U stair with a gap between its flights)
    const pcs = (sp.flights || sp.pieces).map(([ring, at, c0, c1]) => {
      const ts = [];
      for (let i = 1; i + 2 < ring.length; i += 2) ts.push([ring[i][0], ring[i + 1][0], ring[i][1], c0, c1]);
      return { ts, c0, c1, xy: (c, s) => { const q = at(s, 0, c); return [q[0], q[1]]; } };
    });
    // a U stair's landing is one plate across both flights (and the gap between them): drawn once, whole
    const isLanding = (t) => Math.abs(t[1] - t[0]) > 1.5 * sp.g;
    if (sp.shape === "U" && pcs.length === 2 && pcs[0].ts.length && pcs[1].ts.length) {
      const l0 = pcs[0].ts.at(-1), l1 = pcs[1].ts[0];
      if (isLanding(l0) && isLanding(l1) && Math.abs(l0[2] - l1[2]) < 0.01) {
        l0[3] = Math.min(pcs[0].c0, pcs[1].c0); l0[4] = Math.max(pcs[0].c1, pcs[1].c1);
        pcs[1].ts.shift();
      }
    }
    // the break: the first riser over the cut, a slanting double line across its flight
    let brk = null, state = mode === "below" ? -1 : rel >= sp.rise - 0.5 ? -1 : rel <= 0 ? 1 : 0;
    if (state === 0) {
      const ri = Math.floor(rel / sp.r + 1e-9) + 1;
      pcs.some((P, pi) => P.ts.some(([a, , z]) => {
        if (Math.round(z / sp.r) !== ri) return false;
        // the slant starts at the first riser over the cut: every tread under the cut is whole
        const ds = 0.5 * (P.c1 - P.c0) * Math.sign(P.ts.at(-1)[1] - P.ts[0][0] || 1);
        brk = { pi, s: a + ds / 2, cm: (P.c0 + P.c1) / 2, cw: P.c1 - P.c0, ds };
        return true;
      }));
      if (!brk) state = -1;
    }
    // < 0: under the cut (seen), > 0: over it
    const side = (pi, c, s) => (state ? state : pi < brk.pi ? -1 : pi > brk.pi ? 1 : (s - (brk.s + (c - brk.cm) / brk.cw * brk.ds)) * Math.sign(brk.ds));
    const seen = [], over = [], keys = new Set();
    pcs.forEach((P, pi) => P.ts.forEach(([a, b, z, ca, cb]) => {
      for (const [c0, s0, c1, s1] of [[ca, a, cb, a], [ca, b, cb, b], [ca, a, ca, b], [cb, a, cb, b]]) {
        const A = P.xy(c0, s0), B = P.xy(c1, s1), key = [A, B].map(q => q.map(v => Math.round(v * 10)).join(",")).sort().join(";");
        if (keys.has(key)) continue;
        keys.add(key);
        const fa = side(pi, c0, s0), fb = side(pi, c1, s1), zz = base + z;
        if (fa <= 0 && fb <= 0) seen.push([A, B, zz]);
        else if (fa >= 0 && fb >= 0) over.push([A, B]);
        else { const t = fa / (fa - fb), Mq = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; if (fa < 0) { seen.push([A, Mq, zz]); over.push([Mq, B]); } else { over.push([A, Mq]); seen.push([Mq, B, zz]); } }
      }
    }));
    const breakLines = [];
    if (brk) {
      const P = pcs[brk.pi], sb = (c) => brk.s + (c - brk.cm) / brk.cw * brk.ds, off = 1.1 / k * Math.sign(brk.ds);
      for (const o2 of [0, off]) breakLines.push([P.xy(P.c0, sb(P.c0) + o2), P.xy(P.c1, sb(P.c1) + o2)]);
    }
    // the walking line, along the middle of the flights, round the landing
    // (the middle of each flight from its own sides: the second flight of a U may stand off by a gap)
    const P0 = pcs[0], P1 = pcs[1], m0 = (P0.c0 + P0.c1) / 2, m1 = P1 ? (P1.c0 + P1.c1) / 2 : 0;
    let path;
    if (sp.shape === "L" && P1) path = [[m0, 0], [m0, m1], [P1.ts.at(-1)[1], m1]];
    else if (sp.shape === "U" && P1) { const m = (P0.ts.at(-1)[0] + P0.ts.at(-1)[1]) / 2; path = [[m0, 0], [m0, m], [m1, m], [m1, P1.ts.at(-1)[1]]]; }
    else path = [[m0, 0], [m0, P0.ts.at(-1)[1]]];
    if (brk) {
      // up to the break
      const [B0, B1] = breakLines[0], bm = [(B0[0] + breakLines[1][0][0]) / 2, (B0[1] + breakLines[1][0][1]) / 2], bn = [(B1[0] + breakLines[1][1][0]) / 2, (B1[1] + breakLines[1][1][1]) / 2];
      const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      for (let i = 0; i + 1 < path.length; i++) {
        const a = path[i], b = path[i + 1], fa = cr(bm, bn, a), fb = cr(bm, bn, b);
        if ((fa > 0) !== (fb > 0)) { const t = fa / (fa - fb); path = [...path.slice(0, i + 1), [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]]; break; }
      }
    }
    if (mode === "below") path = path.slice().reverse();
    // riser numbers on the treads that are seen
    const nums = [];
    pcs.forEach((P, pi) => P.ts.forEach(([a, b, z]) => {
      if (Math.abs(b - a) > 1.5 * sp.g) return;
      const c = P.c0 + 0.2 * (P.c1 - P.c0), s = (a + b) / 2;
      if (side(pi, c, s) < 0) nums.push({ at: W2(P.xy(c, s)), n: Math.round(z / sp.r) });
    }));
    const foot = sp.footprint.map(W2);
    return {
      o, mode, sp, seen: seen.map(([A, B, z]) => [W2(A), W2(B), z]), over: over.map(([A, B]) => [W2(A), W2(B)]),
      breakLines: breakLines.map(l => l.map(W2)), path: path.map(W2), nums, foot,
      label: mode === "below" ? T.down : T.up, note: `${sp.n} × ${dec(sp.r, 1, lang)} / ${dec(sp.g, 0, lang)}`,
    };
  }
  // a stair from below is seen only where the floor above is open (the void)
  for (const S of stairDraw) {
    const keep = [];
    for (const [a, b, z] of S.seen) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 10));
      let run = null;
      for (let i = 0; i < n; i++) {
        const p0 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], p1 = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n];
        const vis = !slabFaces.length || !hidden(slabFaces, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z], cutZ);
        if (vis) { if (run) run[1] = p1; else run = [p0, p1]; } else if (run) { keep.push(run); run = null; }
      }
      if (run) keep.push(run);
    }
    S.seen = keep;
  }
  // ---- the stair well in this floor: its edge heavy (the floor's edges round a stair seen from below,
  // and every hole in it); a cross over the part of a hole no stair is seen through
  const wellEdges = [], wellCross = [], wellHoles = [];
  {
    const fromBelow = stairDraw.filter(S => S.mode === "below").map(S => ({ S, b: box2(S.foot) }));
    const nearStair = (q, pad) => fromBelow.some(({ b }) => q[0] >= b.lo[0] - pad && q[0] <= b.hi[0] + pad && q[1] >= b.lo[1] - pad && q[1] <= b.hi[1] + pad);
    for (const loops of floorTops) loops.forEach((l, li) => {
      for (let i = 0; i < l.length; i++) {
        const a = l[i], b = l[(i + 1) % l.length];
        if (li > 0 || (nearStair(a, 15) && nearStair(b, 15))) wellEdges.push([a, b]);
      }
      if (li === 0) return;
      // a hole: the parts of its box that no stair from below covers get the cross
      const hb = box2(l);
      wellHoles.push({ l, b: hb });
      let free = [[hb.lo, hb.hi]];
      for (const { b } of fromBelow) {
        const next = [];
        for (const [lo, hi] of free) {
          if (b.hi[0] <= lo[0] || b.lo[0] >= hi[0] || b.hi[1] <= lo[1] || b.lo[1] >= hi[1]) { next.push([lo, hi]); continue; }
          // the stair spans the piece one way: what is left of it the other way
          for (const ax of [0, 1]) {
            const o = 1 - ax;
            if (b.lo[o] > lo[o] + 5 || b.hi[o] < hi[o] - 5) continue;
            if (b.lo[ax] > lo[ax]) { const h2 = hi.slice(); h2[ax] = b.lo[ax]; next.push([lo, h2]); }
            if (b.hi[ax] < hi[ax]) { const l2 = lo.slice(); l2[ax] = b.hi[ax]; next.push([l2, hi]); }
            break;
          }
        }
        free = next;
      }
      for (const [lo, hi] of free) {
        if (hi[0] - lo[0] < 20 || hi[1] - lo[1] < 20) continue;
        const c = clipBox(l, lo[0], lo[1], hi[0], hi[1]);
        if (c.length < 3 || Math.abs(area2(c)) < 0.8 * (hi[0] - lo[0]) * (hi[1] - lo[1])) continue;
        wellCross.push([lo, hi], [[lo[0], hi[1]], [hi[0], lo[1]]]);
      }
    });
  }

  // ---- the extent of the drawing (model cm) and where it goes on the paper
  const cutPts = [];
  for (const c of cut) for (const l of c.loops) cutPts.push(...l);
  const drawn = cutPts.slice();
  for (const [a, b] of [...below, ...furn]) drawn.push(a, b);
  for (const S of stairDraw) { drawn.push(...S.foot); }
  for (const [a, b] of railLines) drawn.push(a, b);
  for (const l of eaves) drawn.push(...l);
  for (const F of fixtures) drawn.push(...F.corners);
  for (const G of guests) drawn.push(G.L(G.x0 - 3, -G.d / 2 - 4), G.L(G.x1 + 3, -G.d / 2 - 4));
  const struct = cutPts.length ? box2(cutPts) : drawn.length ? box2(drawn) : null;   // the building, for its overall sizes
  const ext = drawn.length ? box2(drawn) : null;                                       // all that is drawn, for the chains' base
  let rooms = Array.isArray(opts.rooms) ? opts.rooms.filter(r => r && Array.isArray(r.at)) : [];
  const axes = ((scene && scene.guides) || []).filter(g => g && g.name && Array.isArray(g.end) && Array.isArray(g.p));
  const tol = Math.max(5, 1.5 / k);
  const groups = cut.map(c => ({ id: c.id, kind: c.kind, loops: c.loops.filter(l => !l.open) })).filter(g => g.loops.length);
  const nPts = groups.reduce((s, g) => s + g.loops.reduce((a, l) => a + l.length, 0), 0);
  // the walls with their windows and doors shut: for what stays inside a room
  const shut = [...groups, ...guests.map(G => ({ id: G.g.id, kind: "guest", loops: [[G.L(G.x0, -G.d / 2), G.L(G.x1, -G.d / 2), G.L(G.x1, G.d / 2), G.L(G.x0, G.d / 2)]] }))];
  // is a box of text (paper mm, its anchor at q in the model) on free floor: off walls and stairs?
  const reserved = [];   // boxes of text already placed (model: x0, y0, x1, y1)
  const reserve = (q, x0mm, x1mm, y0mm, y1mm) => reserved.push([q[0] + x0mm / k, q[1] - y1mm / k, q[0] + x1mm / k, q[1] - y0mm / k]);
  const inB = (p, b) => p[0] >= b.lo[0] && p[0] <= b.hi[0] && p[1] >= b.lo[1] && p[1] <= b.hi[1];
  const seenBoxes = stairDraw.map(S => (S.mode === "here" && S.seen.length ? box2(S.seen.flat()) : null));
  const inStair = (p) => stairDraw.some(S => M.inPoly(p, S.foot));
  const inSeen = (p) => stairDraw.some((S, i) => M.inPoly(p, S.foot) && (S.mode === "below" || (seenBoxes[i] && inB(p, seenBoxes[i]))));
  // what text over a box would cover: walls (bad), treads that are seen (bad), the rest of a stair (less)
  const boxCost = (q, x0mm, x1mm, y0mm, y1mm) => {
    let c = 0;
    const bx0 = q[0] + x0mm / k, bx1 = q[0] + x1mm / k, by0 = q[1] - y1mm / k, by1 = q[1] - y0mm / k;
    for (const r of reserved) if (bx0 < r[2] && bx1 > r[0] && by0 < r[3] && by1 > r[1]) c += 30;
    for (const G of groups) {
      let net = 0;
      for (const l of G.loops) {
        const t = clipBox(l, bx0, by0, bx1, by1);
        if (t.length >= 3) net += (G.loops.filter(m => m !== l && M.inPoly(l[0], m)).length % 2 ? -1 : 1) * Math.abs(area2(t));
      }
      if (net > 1) c += 30;
    }
    for (const fx of [0, 0.25, 0.5, 0.75, 1]) for (const fy of [0, 0.5, 1]) {
      const p = [q[0] + (x0mm + (x1mm - x0mm) * fx) / k, q[1] - (y0mm + (y1mm - y0mm) * fy) / k];
      if (inSeen(p)) c += 3;
      else if (inStair(p)) c += 1;
    }
    return c;
  };
  const boxFree = (...a) => boxCost(...a) === 0;
  // a stair's UP / DOWN and its note (risers x riser / going): inside the stair (or its well), off
  // the riser numbers, the walls, other text and each other, near the start of the walking line; the
  // note smaller, or left out, where it does not fit
  const stairText = [], stairMarks = [];   // the boxes they take, and the riser numbers' (model: x0, y0, x1, y1), kept clear by the room chains
  const boxAt = (q, wmm, hmm) => [q[0] - wmm / 2 / k, q[1] - hmm / 2 / k, q[0] + wmm / 2 / k, q[1] + hmm / 2 / k];
  const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  for (const S of stairDraw) {
    const fb = box2(S.foot), areas = [S.foot, ...wellHoles.filter(H => H.b.lo[0] < fb.hi[0] && H.b.hi[0] > fb.lo[0] && H.b.lo[1] < fb.hi[1] && H.b.hi[1] > fb.lo[1]).map(H => H.l)];
    const inArea = (q) => areas.some(a => M.inPoly(q, a));
    const walls = groups.filter(G => G.loops.some(l => { const b = box2(l); return b.lo[0] < fb.hi[0] + 50 && b.hi[0] > fb.lo[0] - 50 && b.lo[1] < fb.hi[1] + 50 && b.hi[1] > fb.lo[1] - 50; }));
    const solidIn = (bx) => walls.some(G => {
      let net = 0;
      for (const l of G.loops) { const t = clipBox(l, bx[0], bx[1], bx[2], bx[3]); if (t.length >= 3) net += (G.loops.filter(m => m !== l && M.inPoly(l[0], m)).length % 2 ? -1 : 1) * Math.abs(area2(t)); }
      return net > 1;
    });
    // the riser numbers, the walking line's start and its arrow
    const marks = S.nums.map(nm => boxAt(nm.at, textW(String(nm.n), 1.8) + 0.4, 2.2));
    stairMarks.push(...marks);
    if (S.path.length >= 2) marks.push(boxAt(S.path[0], 1.6, 1.6), boxAt(S.path.at(-1), 3.2, 3.2));
    const step = Math.max(2, 0.8 / k), grid = [];
    for (let x = fb.lo[0] + step / 2; x < fb.hi[0]; x += step) for (let y = fb.lo[1] + step / 2; y < fb.hi[1]; y += step) grid.push([x, y]);
    const place = (wmm, hmm, pref) => {
      let best = null;
      for (const q of grid) {
        const bx = boxAt(q, wmm, hmm), xs = [bx[0], q[0], bx[2]], ys = [bx[1], q[1], bx[3]];
        if (!xs.every(x => ys.every(y => inArea([x, y])))) continue;
        if (marks.some(m => overlaps(m, bx)) || reserved.some(r => overlaps(r, bx)) || solidIn(bx)) continue;
        let c = pref(q);
        // over the walking line or the break, with its white edge, if it must
        for (let i = 0; i + 1 < S.path.length; i++) if (segInBox(S.path[i], S.path[i + 1], bx)) c += 2;
        for (const [a, b] of S.breakLines) if (segInBox(a, b, bx)) c += 1;
        // and on clear floor (a landing) rather than across the treads' lines
        for (const [a, b] of S.seen) if (segInBox(a, b, bx)) c += 0.4;
        for (const [a, b] of S.over) if (segInBox(a, b, bx)) c += 0.2;
        if (!best || c < best.c) best = { c, q, bx };
      }
      if (best) { reserved.push(best.bx); stairText.push(best.bx); }
      return best;
    };
    const dmm = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * k;
    const lw = textW(S.label, 2.2) + 0.6, Lb = S.path.length >= 2 ? place(lw, 2.8, (q) => dmm(q, S.path[0]) * 0.6) : null;
    if (Lb) S.labelAt = Lb.q;
    else if (S.path.length >= 2) {
      // no room inside: in front of its first riser, on free floor
      const p0 = S.path[0], p1 = S.path[1], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, front = [p0[0] - (p1[0] - p0[0]) / L * 2.8 / k, p0[1] - (p1[1] - p0[1]) / L * 2.8 / k];
      if (boxCost(front, -lw / 2, lw / 2, -1.4, 1.4) === 0) { S.labelAt = front; reserve(front, -lw / 2, lw / 2, -1.4, 1.4); stairText.push(reserved.at(-1)); }
    }
    const ctr = [(fb.lo[0] + fb.hi[0]) / 2, (fb.lo[1] + fb.hi[1]) / 2];
    for (const size of [2, 1.6]) {
      const N = place(textW(S.note, size) + 0.6, size + 0.6, (q) => dmm(q, S.labelAt || ctr) * 0.05);
      if (N) { S.noteAt = N.q; S.noteSize = size; break; }
    }
  }
  // a room's label moved off a stair (or a wall), staying in its room
  const labelBox = (r, compact = r.compact) => { const w = Math.max(textW(r.name || "", 3.5), textW("A=00,00 m²", 2.5) + (compact ? 14 : 0), 14) / 2 + 1; return [-w, w, -4.5 - (r.no ? 5 : 0), (compact ? 4.5 : 10.5) + (r.finish ? 2.6 : 0)]; };
  rooms = rooms.map(r => {
    let best = null;
    // the full label (level under it), then a compact one (level beside the area), where there is room
    for (const compact of [false, true]) {
      const bx = labelBox(r, compact), c0 = boxCost(r.at, ...bx) + (compact ? 0.5 : 0);
      if (!best || c0 < best.c) best = { c: c0, at: r.at, compact };
      for (let i = 1; i <= 16; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = [r.at[0] + dx * i * 20, r.at[1] + dy * i * 20], h = raySpans(shut, r.at, [dx, dy]);
        if (h.length && h[0][0] < i * 20 + 5) continue;    // through a wall: another room
        const c = boxCost(q, ...bx) + i * 0.15 + (compact ? 0.5 : 0);
        if (c < best.c) best = { c, at: q, compact };
      }
      if (best.c < 1) break;
    }
    const out = { ...r, at: best.at, compact: best.compact };
    reserve(out.at, ...labelBox(out));
    return out;
  });
  // a room's label that could not get off a stair's text after all: the note gives way
  for (const S of stairDraw) {
    if (!S.noteAt) continue;
    const nb = boxAt(S.noteAt, textW(S.note, S.noteSize) + 0.6, S.noteSize + 0.6);
    if (rooms.some(r => { const b = labelBox(r); return overlaps(nb, [r.at[0] + b[0] / k, r.at[1] - b[3] / k, r.at[0] + b[1] / k, r.at[1] - b[2] / k]); })) S.noteAt = null;
  }

  // ---- dimension chains round the building: openings, walls and structure, overall
  const dims = [];
  let dimZone = 0;
  if (struct && ext && groups.length) {
    const SIDES = [
      { name: "S", dir: [0, -1], along: 0, edge: ext.lo[1] },
      { name: "N", dir: [0, 1], along: 0, edge: ext.hi[1] },
      { name: "W", dir: [-1, 0], along: 1, edge: ext.lo[0] },
      { name: "E", dir: [1, 0], along: 1, edge: ext.hi[0] },
    ];
    for (const side of SIDES) {
      const a = side.along, b = 1 - a, lo = struct.lo[a], hi = struct.hi[a];
      const jambs = [], openings = [], exposed = [], colFaces = [], colRanges = [], junction = new Map(), onFace = new Set();
      if (nPts <= 4000) {
        groups.forEach((g, gi) => {
          for (const l of g.loops) for (const v of l) {
            const x = exposure(groups, v, side.dir);
            if (x.n === 0) exposed.push(v[a]);
            const near = x.n === 0 || (x.n === 1 && x.start < 1 && x.len <= 60);
            if (g.kind === "column") { if (near) onFace.add(gi); }
            else if (x.n === 1 && x.start < 1 && x.len <= 60 && x.g !== gi) { if (!junction.has(gi)) junction.set(gi, []); junction.get(gi).push(v[a]); }
          }
        });
        // column faces on this facade
        for (const gi of onFace) {
          const bb = box2(groups[gi].loops.flat());
          colFaces.push(bb.lo[a], bb.hi[a]); colRanges.push([bb.lo[a] - 1, bb.hi[a] + 1]);
        }
        // where an inner wall meets the facade: its axis, once
        const axesAt = [];
        for (const vals of junction.values()) {
          const s = vals.sort((x, y) => x - y);
          let run = [s[0]];
          const flush = () => { const m = run.reduce((p, q) => p + q, 0) / run.length; if (!colRanges.some(([r0, r1]) => m >= r0 && m <= r1)) axesAt.push(m); };
          for (let i = 1; i < s.length; i++) { if (s[i] - run[0] <= 40) run.push(s[i]); else { flush(); run = [s[i]]; } }
          flush();
        }
        // projections and recesses of the facade, deeper than the tolerance
        const C = snapUniq(exposed, lo, hi, 0.5), depth = (s) => {
          const p = []; p[a] = s; p[b] = side.dir[b] < 0 ? struct.lo[b] - 10 : struct.hi[b] + 10;
          const h = raySpans(groups, p, [-side.dir[0], -side.dir[1]]);
          return h.length ? h[0][0] - 10 : Infinity;
        };
        const ds = C.slice(0, -1).map((x, i) => depth((x + C[i + 1]) / 2));
        const proj = [];
        for (let i = 1; i + 1 < C.length; i++) {
          const l = ds[i - 1], r = ds[i];
          if (l === r) continue;
          if (!Number.isFinite(l) || !Number.isFinite(r) || Math.abs(l - r) > tol) proj.push(C[i]);
        }
        // the openings on this face
        for (const G of guests) {
          const ux = G.u[0], uy = G.u[1], par = a === 0 ? Math.abs(ux) : Math.abs(uy);
          if (par < 0.9 * Math.hypot(ux, uy)) continue;
          const f1 = G.L(0, -G.d / 2 - 1), f2 = G.L(0, G.d / 2 + 1);
          const face = M.dot([f1[0], f1[1], 0], [...side.dir, 0]) > M.dot([f2[0], f2[1], 0], [...side.dir, 0]) ? f1 : f2;
          if (raySpans(groups, face, side.dir).length) continue;
          const j0 = G.L(G.x0, 0)[a], j1 = G.L(G.x1, 0)[a];
          jambs.push(j0, j1); openings.push({ a: Math.min(j0, j1), b: Math.max(j0, j1), h: G.height, type: G.type });
        }
        const c1 = snapUniq(jambs, lo, hi, tol), c2 = snapUniq([...proj, ...colFaces, ...axesAt], lo, hi, tol), c3 = [lo, hi];
        const chains = [];
        if (c1.length > 2) chains.push({ v: c1, cls: "dim-openings", openings });
        if (c2.length > 2 && !sameChain(c1, c2)) chains.push({ v: c2, cls: "dim-walls" });
        chains.push({ v: c3, cls: "dim-overall" });
        dims.push({ side, chains });
        dimZone = Math.max(dimZone, 12 + 7.5 * (chains.length - 1) + 4);
      } else {
        dims.push({ side, chains: [{ v: [lo, hi], cls: "dim-overall" }] });
        dimZone = Math.max(dimZone, 16);
      }
    }
  }

  // ---- section lines: given, or A-A along the stair's first flight and B-B across it
  let sections = Array.isArray(opts.sections) ? opts.sections.filter(s => s && Array.isArray(s.a) && Array.isArray(s.b)) : null;
  if (!sections && struct) {
    const st = stairs[0] || objs.find(o => isStair(o) && stairRecipe(o) && !isHidden(o) && onStorey(o));
    const S0 = st && st.o ? st.o : st;
    if (S0 && stairRecipe(S0)) {
      const sp = planOf(S0.recipe.params), e = els(SC.matrixOf(S0)), W2 = (x, y) => { const w = apply(e, [x, y, 0]); return [w[0], w[1]]; };
      const fb = box2(sp.footprint), cy = (fb.lo[1] + fb.hi[1]) / 2, cx = (fb.lo[0] + fb.hi[0]) / 2;
      const A0 = W2(0, 0), A1 = W2(0, 100), B0 = W2(cx, cy), B1 = W2(cx + 100, cy), X0 = W2(0, 0), X1 = W2(1, 0), Y1 = W2(0, 1);
      const lx = [X1[0] - X0[0], X1[1] - X0[1]], ly = [Y1[0] - X0[0], Y1[1] - X0[1]];
      const ctr = [(struct.lo[0] + struct.hi[0]) / 2, (struct.lo[1] + struct.hi[1]) / 2];
      const toward = (p, d) => ((ctr[0] - p[0]) * d[0] + (ctr[1] - p[1]) * d[1] < -1 ? [-d[0], -d[1]] : d);
      sections = [{ name: "A", a: A0, b: A1, look: lx }, { name: "B", a: B0, b: B1, look: toward(B0, ly) }];
    } else {
      // through the middle, moved off a wall that runs along it
      const ctr = [(struct.lo[0] + struct.hi[0]) / 2, (struct.lo[1] + struct.hi[1]) / 2];
      const along = (p, d) => {
        let n = 0, inside = 0;
        for (let i = 0; i <= 40; i++) {
          const t = i / 40, q = [struct.lo[0] + (struct.hi[0] - struct.lo[0]) * t, struct.lo[1] + (struct.hi[1] - struct.lo[1]) * t];
          const r = d[0] ? [q[0], p[1]] : [p[0], q[1]];
          n++; if (groups.some(g => inLoops(r, g.loops))) inside++;
        }
        return inside / n;
      };
      const pick = (d) => { for (const off of [0, 50, -50, 100, -100]) { const p = d[0] ? [ctr[0], ctr[1] + off] : [ctr[0] + off, ctr[1]]; if (along(p, d) < 0.3) return p; } return ctr; };
      const pa = pick([1, 0]), pb = pick([0, 1]);
      sections = [{ name: "A", a: pa, b: [pa[0] + 100, pa[1]], look: [0, 1] }, { name: "B", a: pb, b: [pb[0], pb[1] + 100], look: [-1, 0] }];
    }
  }
  sections = sections || [];

  // ---- the frame: 20 mm on the binding side, 10 mm on the others; the title block in the bottom right corner
  const fx0 = 20, fy0 = 10, fx1 = PW - 10, fy1 = PH - 10;
  const antW = Math.min(185, fx1 - fx0), antH = 50, notesH = 20, antX = fx1 - antW, antY = fy1 - antH;
  const secPad = dimZone + 3 + (axes.length ? 10 : 0), padAll = (sections.length ? secPad + 17 : dimZone + 4) + 2, titleH = 12;
  const areaB = antY - notesH - 2;
  const cxA = (fx0 + fx1) / 2, cyA = (fy0 + areaB) / 2;
  let mx = 0, my = 0;
  {
    const E = ext || { lo: [0, 0], hi: [0, 0] }, R = rooms.length ? box2(rooms.map(r => r.at)) : E;
    const lo = [Math.min(E.lo[0], R.lo[0]), Math.min(E.lo[1], R.lo[1])], hi = [Math.max(E.hi[0], R.hi[0]), Math.max(E.hi[1], R.hi[1])];
    mx = (lo[0] + hi[0]) / 2; my = (lo[1] + hi[1]) / 2 - titleH / 2 / k;
  }
  const X = (x) => cxA + (x - mx) * k, Y = (y) => cyA - (y - my) * k, P = (q) => [X(q[0]), Y(q[1])];

  const out = [];
  const line = (a, b, cls, w, extra = "") => `<line class="${cls}" x1="${n3(a[0])}" y1="${n3(a[1])}" x2="${n3(b[0])}" y2="${n3(b[1])}" stroke-width="${w}"${extra}/>`;
  const text = (x, y, s, size, extra = "") => `<text x="${n3(x)}" y="${n3(y)}" font-size="${size}"${extra}>${esc(s)}</text>`;
  const textR = (x, y, s, size, ang, extra = "") => `<text transform="translate(${n3(x)} ${n3(y)}) rotate(${n3(ang)})" font-size="${size}"${extra}>${esc(s)}</text>`;
  const pathOf = (loops) => loops.map(l => "M" + l.map(q => P(q).map(n3).join(" ")).join(" L") + (l.open ? "" : " Z")).join(" ");
  const polyline = (pts) => pts.map(q => q.map(n3).join(",")).join(" ");

  const hs = scale <= 50 ? 1.6 : scale <= 100 ? 1.2 : 1.0;   // hatch spacing on paper
  const mats = MAT_ORDER.filter(m => cut.some(c => c.mat === m && c.loops.some(l => !l.open)));
  const hc = scale <= 50 ? 2 : 1.6;   // the cross hatch (bims, briket) a little wider
  const fillOf = (m) => (m === "betonarme" ? "#000" : m === "diger" ? "#555" : `url(#hatch-${m})`);

  out.push(`<?xml version="1.0" encoding="UTF-8"?>`);
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}" font-family="sans-serif" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">`);
  out.push(`<title>${esc(opts.title || T.whole)}</title>`);
  out.push(`<defs><clipPath id="plan-area"><rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${n3(antY - notesH - fy0)}"/><rect x="${fx0}" y="${fy0}" width="${n3(antX - fx0)}" height="${fy1 - fy0}"/></clipPath>` +
    `<pattern id="hatch-tugla" patternUnits="userSpaceOnUse" width="${hs}" height="${hs}" patternTransform="rotate(45)"><rect width="${hs}" height="${hs}" fill="#fff" stroke="none"/><line x1="0" y1="${hs / 2}" x2="${hs}" y2="${hs / 2}" stroke="#000" stroke-width="${LW.hatch}"/></pattern>` +
    `<pattern id="hatch-gazbeton" patternUnits="userSpaceOnUse" width="${hs}" height="${hs}"><rect width="${hs}" height="${hs}" fill="#fff" stroke="none"/><circle cx="${hs / 2}" cy="${hs / 2}" r="0.14" fill="#000" stroke="none"/></pattern>` +
    `<pattern id="hatch-bims" patternUnits="userSpaceOnUse" width="${hc}" height="${hc}" patternTransform="rotate(45)"><rect width="${hc}" height="${hc}" fill="#fff" stroke="none"/><line x1="0" y1="${hc / 2}" x2="${hc}" y2="${hc / 2}" stroke="#000" stroke-width="${LW.hatch}"/><line x1="${hc / 2}" y1="0" x2="${hc / 2}" y2="${hc}" stroke="#000" stroke-width="${LW.hatch}"/></pattern></defs>`);
  out.push(`<rect x="0" y="0" width="${PW}" height="${PH}" fill="#fff" stroke="none"/>`);
  out.push(`<g clip-path="url(#plan-area)">`);
  // below the cut (seen), furniture, overhead (dashed): beams over open space, the eave
  if (below.length) out.push(`<g class="below">` + below.map(([a, b]) => line(P(a), P(b), "below", LW.seen)).join("") + `</g>`);
  if (furn.length) out.push(`<g class="furniture">` + furn.map(([a, b]) => line(P(a), P(b), "furniture", LW.furniture)).join("") + `</g>`);
  if (fixtures.length) {
    // in the fixture's own frame: turned with it, centimetres to paper (y up in the model, down on paper)
    const g = [`<g class="fixtures" stroke-width="${LW.furniture}">`], c = (v) => n3(v * k), cy = (v) => n3(-v * k);
    for (const F of fixtures) {
      const O = P(F.L(0, 0)), U = P(F.L(1, 0)), ang = Math.atan2(U[1] - O[1], U[0] - O[0]) * 180 / Math.PI;
      const parts = F.shapes.map(S => {
        const cls = S.cls ? ` class="${S.cls}"` : "";
        if (S.t === "rect") return `<rect${cls} x="${c(S.x0)}" y="${cy(S.y1)}" width="${c(S.x1 - S.x0)}" height="${c(S.y1 - S.y0)}"${S.r ? ` rx="${c(S.r)}"` : ""} fill="#fff"/>`;
        if (S.t === "ell") return `<ellipse${cls} cx="${c(S.cx)}" cy="${cy(S.cy)}" rx="${c(S.rx)}" ry="${c(S.ry)}"/>`;
        if (S.t === "circ") return `<circle${cls} cx="${c(S.cx)}" cy="${cy(S.cy)}" r="${n3(Math.max(S.r * k, S.dot ? 0.3 : 0.25))}"${S.dot ? ` fill="#000" stroke="none"` : ""}/>`;
        return `<line${cls} x1="${c(S.a[0])}" y1="${cy(S.a[1])}" x2="${c(S.b[0])}" y2="${cy(S.b[1])}"/>`;
      });
      g.push(`<g class="fx-${F.type}" data-id="${esc(F.o.id)}" transform="translate(${n3(O[0])} ${n3(O[1])}) rotate(${n3(ang)})">${parts.join("")}</g>`);
    }
    g.push(`</g>`);
    out.push(g.join(""));
  }
  if (above.length || eaves.length) {
    out.push(`<g class="above" stroke-dasharray="${LW.dash}">` + above.map(([a, b]) => line(P(a), P(b), "above", LW.above)).join(""));
    for (const l of eaves) out.push(`<path class="eave" d="${pathOf([l])}" stroke-width="${LW.above}"/>`);
    out.push(`</g>`);
    // "saçak" once, outside the longest eave edge
    for (const l of eaves.slice(0, 1)) {
      let bi = 0, bl = -1;
      l.forEach((q, i) => { const r = l[(i + 1) % l.length], d = Math.hypot(r[0] - q[0], r[1] - q[1]); if (d > bl) { bl = d; bi = i; } });
      const A = P(l[bi]), B = P(l[(bi + 1) % l.length]), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], c = P(box2(l).lo.map((v, i) => (v + box2(l).hi[i]) / 2));
      let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      if ((m[0] - c[0]) * nx + (m[1] - c[1]) * ny < 0) { nx = -nx; ny = -ny; }
      out.push(textR(m[0] + nx * 2.2, m[1] + ny * 2.2, T.eaves, 2, upright(B[0] - A[0], B[1] - A[1]), ` class="eave-label" dy="0.7" text-anchor="middle" fill="#000" stroke="none"`));
    }
  }
  // the stair well: its edge heavy-ish, the cross over a hole no stair is seen through; railings thin
  if (wellEdges.length || wellCross.length) {
    out.push(`<g class="well">` + wellEdges.map(([a, b]) => line(P(a), P(b), "well-edge", LW.cutThin)).join("") +
      wellCross.map(([a, b]) => line(P(a), P(b), "well-cross", LW.furniture)).join("") + `</g>`);
  }
  if (railLines.length) out.push(`<g class="railing">` + railLines.map(([a, b]) => line(P(a), P(b), "railing", LW.furniture)).join("") + `</g>`);
  // stairs: treads seen below the cut, the rest over it dashed, the break, the walking line
  for (const S of stairDraw) {
    const g = [`<g class="stair" data-mode="${S.mode}">`];
    for (const [a, b] of S.seen) g.push(line(P(a), P(b), "stair-tread", LW.seen));
    if (S.over.length) g.push(`<g stroke-dasharray="${LW.dash}">` + S.over.map(([a, b]) => line(P(a), P(b), "stair-over", LW.above)).join("") + `</g>`);
    for (const [a, b] of S.breakLines) g.push(line(P(a), P(b), "stair-break", LW.seen));
    const pp = S.path.map(P);
    if (pp.length >= 2) {
      g.push(`<polyline class="stair-walk" points="${polyline(pp)}" stroke-width="${LW.walk}"/>`);
      g.push(`<circle class="stair-start" cx="${n3(pp[0][0])}" cy="${n3(pp[0][1])}" r="0.6" fill="#000" stroke="none"/>`);
      const e1 = pp.at(-1), e0 = pp.at(-2), L = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) || 1, ux = (e1[0] - e0[0]) / L, uy = (e1[1] - e0[1]) / L;
      g.push(`<polygon class="stair-arrow" points="${polyline([e1, [e1[0] - ux * 2.5 - uy * 0.6, e1[1] - uy * 2.5 + ux * 0.6], [e1[0] - ux * 2.5 + uy * 0.6, e1[1] - uy * 2.5 - ux * 0.6]])}" fill="#000" stroke="none"/>`);
      // UP / DOWN beside the start, along the flight
      const s0 = pp[0], s1 = pp[1], L1 = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) || 1, vx = (s1[0] - s0[0]) / L1, vy = (s1[1] - s0[1]) / L1;
      const wl = S.sp.w * k, lw = textW(S.label, 2.2), along = Math.min(L1 - 1, lw / 2 + 1.6), off = wl * 0.27;
      if (S.labelAt) { const q = P(S.labelAt); g.push(text(q[0], q[1] + 0.8, S.label, 2.2, ` class="stair-label" text-anchor="middle" font-weight="600" fill="#000"${halo(0.6)}`)); }
      else {
        const tx = s0[0] + vx * along - vy * off, ty = s0[1] + vy * along + vx * off, ang = upright(vx, vy);
        g.push(textR(tx, ty, S.label, 2.2, ang, ` class="stair-label" dy="0.8" text-anchor="middle" font-weight="600" fill="#000"${halo(0.6)}`));
      }
    }
    for (const nm of S.nums) { const q = P(nm.at); g.push(text(q[0], q[1] + 0.65, String(nm.n), 1.8, ` class="stair-no" text-anchor="middle" fill="#000"${halo(0.5)}`)); }
    g.push(`</g>`);
    out.push(g.join(""));
  }
  // the cut: poché by material; outlines of a material first, then its fills, so that pieces of one
  // material join without seams while different materials keep the line between them
  const pocheOf = (list) => {
    const g = [];
    for (const c of list) { const closed = c.loops.filter(l => !l.open); if (closed.length) g.push(`<path class="poche-edge" d="${pathOf(closed)}" stroke-width="${n3(2 * (c.edgeW || c.lw))}"/>`); }
    for (const c of list) {
      const closed = c.loops.filter(l => !l.open), open = c.loops.filter(l => l.open);
      if (closed.length) g.push(`<path class="poche" data-kind="${esc(c.kind)}" data-mat="${c.mat}" d="${pathOf(closed)}" fill="${fillOf(c.mat)}" fill-rule="evenodd" stroke="none"/>`);
      if (open.length) g.push(`<path class="cut-line" d="${pathOf(open)}" stroke-width="${c.lw}"/>`);
    }
    return g.join("");
  };
  if (cut.length) {
    out.push(`<g class="cut">`);
    for (const m of MAT_ORDER) { const list = cut.filter(c => c.mat === m); if (list.length) out.push(pocheOf(list)); }
    out.push(`</g>`);
  }
  // windows, doors, openings: the wall opened (white over the poché), then the symbol
  if (guests.length) {
    out.push(`<g class="openings">`);
    const eps = 0.3 / k;
    for (const G of guests) {
      const { L, x0, x1, d } = G, h = d / 2, poly = (q) => q.map(([x, y]) => P(L(x, y)).map(n3).join(",")).join(" ");
      const seg = (xa, ya, xb, yb, cls, w, extra = "") => line(P(L(xa, ya)), P(L(xb, yb)), cls, w, extra);
      const hostC = cut.find(c => c.id === G.host), hostLw = hostC ? hostC.edgeW || hostC.lw : LW.cut, rev = layers.reveal.get(G.g.id);
      if (G.asCut) {
        out.push(`<polygon class="opening-mask" points="${poly([[x0, -h - eps], [x1, -h - eps], [x1, h + eps], [x0, h + eps]])}" fill="#fff" stroke="none"/>`);
        out.push(seg(x0, -h, x0, h, "jamb", hostLw), seg(x1, -h, x1, h, "jamb", hostLw));
      }
      const dash = G.asCut ? "" : ` stroke-dasharray="${LW.dash}"`;
      if (G.type === "window") {
        // the reveals (both faces of the wall), the frame band, the glass, the outer sill
        const t = Number(G.p.frame) > 0 ? Number(G.p.frame) : 6, fd = Math.min(d, 8);
        // the faces through the opening (at 1/50 the finished faces, the layers turned into the reveal)
        for (const sg of [-1, 1]) { const T = rev ? rev[sg] || 0 : 0; out.push(seg(x0 + T, sg * (h + T), x1 - T, sg * (h + T), "window-face", LW.seen, dash)); }
        for (const y of [-fd / 2, fd / 2]) out.push(seg(x0, y, x1, y, "window", LW.window, dash));
        out.push(seg(x0 + (scale <= 50 ? t : 0), 0, x1 - (scale <= 50 ? t : 0), 0, "window-glass", LW.glass, dash));
        // the outer sill, 4 cm past the outer face (the finished face where the layers are drawn)
        const To = rev ? rev[-1] || 0 : 0, ys = -h - To - (rev ? LW.cut / k : 0);
        out.push(`<polyline class="window-sill" points="${poly([[x0 - 3, ys], [x0 - 3, ys - 4], [x1 + 3, ys - 4], [x1 + 3, ys]])}" stroke-width="${LW.seen}"${dash}/>`);
        if (scale <= 50) {
          // the frame in section at the jambs and the mullions
          const n = Math.max(1, Math.min(6, Math.round(Number(G.p.panes) || 1))), w = x1 - x0, inner = (w - 2 * t - (n - 1) * t) / n;
          const xs = [x0, x1 - t];
          for (let i = 1; i < n; i++) xs.push(x0 + t + i * inner + (i - 1) * t);
          for (const xa of xs) out.push(`<polygon class="window-frame" points="${poly([[xa, -fd / 2], [xa + t, -fd / 2], [xa + t, fd / 2], [xa, fd / 2]])}" fill="#fff" stroke-width="${LW.window}"${dash}/>`);
        }
      } else if (G.type === "door") {
        const t = G.p.frame > 0 && x1 - x0 > 4 * G.p.frame ? Number(G.p.frame) : 0, Lw = x1 - x0 - 2 * t, fd = Math.min(d, 12);
        const right = /^r/i.test(String(G.p.hinge || G.p.hand || "")), s = G.p.swing === "out" ? -1 : 1, leaf = String(G.p.leaf || "single").toLowerCase();
        // the frame (kasa) in section at both jambs
        if (t > 0) for (const xa of [x0, x1 - t]) out.push(`<polygon class="door-frame" points="${poly([[xa, -fd / 2], [xa + t, -fd / 2], [xa + t, fd / 2], [xa, fd / 2]])}" fill="#fff" stroke-width="${LW.window}"${dash}/>`);
        // a leaf standing open at 90 degrees, hinged at xh, opening towards dir, and the path of its edge
        const swing = (xh, dir, len) => {
          const yf = s * h, lt = Math.min(4, len / 10);
          out.push(`<polygon class="door-leaf" points="${poly([[xh, yf], [xh + dir * lt, yf], [xh + dir * lt, yf + s * len], [xh, yf + s * len]])}" fill="#fff" stroke-width="${LW.leaf}"${dash}/>`);
          const C = P(L(xh, yf)), S = P(L(xh + dir * len, yf)), E = P(L(xh, yf + s * len));
          const sweep = (S[0] - C[0]) * (E[1] - C[1]) - (S[1] - C[1]) * (E[0] - C[0]) > 0 ? 1 : 0, R = len * k;
          out.push(`<path class="door-swing" d="M${n3(S[0])} ${n3(S[1])} A${n3(R)} ${n3(R)} 0 0 ${sweep} ${n3(E[0])} ${n3(E[1])}" stroke-width="${LW.arc}"${dash}/>`);
        };
        if (leaf === "double") { swing(x0 + t, 1, Lw / 2); swing(x1 - t, -1, Lw / 2); }
        else if (leaf === "sliding") {
          // the leaf open beside the opening on the inner face (as modelled; at 1/50 off the finished face,
          // clear of the layers), an arrow the way it slides open
          const Tin = rev ? (rev[1] || 0) + LW.cut / k : 0;
          const lw = Math.max(10, Lw - 1), xa = right ? x1 : x0 - lw, ya = h + Tin + 1.5, yb = ya + 4, sx = right ? 1 : -1;
          out.push(`<polygon class="door-slide" points="${poly([[xa, ya], [xa + lw, ya], [xa + lw, yb], [xa, yb]])}" fill="#fff" stroke-width="${LW.leaf}"${dash}/>`);
          const ay = yb + 1.4 / k, A0 = P(L((x0 + x1) / 2, ay)), A1 = P(L(xa + lw / 2, ay));
          const al = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) || 1, ux = (A1[0] - A0[0]) / al, uy = (A1[1] - A0[1]) / al;
          out.push(line(A0, A1, "door-slide-arrow", LW.arc, dash));
          out.push(`<polygon class="door-slide-head" data-dir="${sx}" points="${polyline([A1, [A1[0] - ux * 1.6 - uy * 0.5, A1[1] - uy * 1.6 + ux * 0.5], [A1[0] - ux * 1.6 + uy * 0.5, A1[1] - uy * 1.6 - ux * 0.5]])}" fill="#000" stroke="none"/>`);
        } else swing(right ? x1 - t : x0 + t, right ? -1 : 1, Lw);
      } else {
        // an opening: its head above the cut, dashed
        for (const y of [-h, h]) out.push(seg(x0, y, x1, y, "opening-head", LW.above, ` stroke-dasharray="${LW.dash}"`));
      }
    }
    out.push(`</g>`);
  }
  // the wall layers (1/50): the boundaries thin, the finished faces heavy, tile joints and insulation
  if (layers.face.length || layers.thin.length) {
    const g = [`<g class="layers">`];
    for (const L of layers.thin) g.push(line(P(L.a), P(L.b), "layer", L.w || LW.layer));
    for (const L of layers.deco) g.push(line(P(L.a), P(L.b), "layer-mark", LW.layer));
    for (const L of layers.face) g.push(line(P(L.a), P(L.b), "layer-face", L.w));
    g.push(`</g>`);
    out.push(g.join(""));
  }
  // what stands in an opening is drawn over it, and a clash gets a red circle
  if (redraw.size) {
    out.push(`<g class="cut-over">`);
    for (const m of MAT_ORDER) { const list = cut.filter(c => c.mat === m && redraw.has(c.id)); if (list.length) out.push(pocheOf(list)); }
    out.push(`</g>`);
  }

  // ---- a dimension chain: the line, extension lines, ticks, figures (heights of openings under them)
  const fmtLen = (cm) => {
    if (dimUnit === "cm") { const h = Math.round(cm * 2) / 2; return Number.isInteger(h) ? String(h) : Math.floor(h) + "⁵"; }
    return dec(cm / 100, 2, lang);
  };
  function drawChain({ v, c, vert, cls, ext: e0, sgn, fs = 2.5, openings = [], haloW = 0.6 }) {
    const g = [], along = (x) => (vert ? Y(x) : X(x)), at = (s, cc) => (vert ? [cc, s] : [s, cc]);
    const ss = v.map(along), s0 = Math.min(...ss), s1 = Math.max(...ss);
    g.push(line(at(s0 - 1.5, c), at(s1 + 1.5, c), cls, LW.dim));
    for (const s of ss) {
      if (e0 != null) g.push(line(at(s, e0), at(s, c + sgn * 1.5), "dim-ext", LW.dim));
      const q = at(s, c);
      g.push(line([q[0] - 0.9, q[1] + 0.9], [q[0] + 0.9, q[1] - 0.9], "dim-tick", LW.tick));
    }
    const order = v.slice().sort((x, y) => x - y), H = ` fill="#000"${haloW ? halo(haloW) : ` stroke="none"`}`;
    let short = 0;
    const put = (s, cc, label, size, cl) => g.push(vert
      ? `<text class="${cl}" transform="translate(${n3(cc)} ${n3(s)}) rotate(-90)" font-size="${size}" text-anchor="middle"${H}>${esc(label)}</text>`
      : text(s, cc, label, size, ` class="${cl}" text-anchor="middle"${H}`));
    for (let j = 0; j + 1 < order.length; j++) {
      const len = order[j + 1] - order[j]; let s = (along(order[j]) + along(order[j + 1])) / 2;
      const label = fmtLen(len), tw = textW(label, fs), tooShort = Math.abs(along(order[j + 1]) - along(order[j])) < tw + 0.15;
      let lift = 0.8;
      if (tooShort && (j === 0 || j + 2 === order.length)) {
        // a short end piece: its figure outside the chain, past the end
        const end = j === 0 ? order[0] : order[j + 1], prev = j === 0 ? order[1] : order[j];
        s = along(end) + Math.sign(along(end) - along(prev)) * (1.8 + tw / 2);
      } else if (tooShort) lift += (short++ % 2) * (fs + 0.4);
      put(s, c - lift, label, fs, "dim-text");
      const op = openings.find(o => Math.abs(o.a - order[j]) < tol && Math.abs(o.b - order[j + 1]) < tol);
      if (op && op.h > 0 && !tooShort) put(s, c + 0.8 + fs * 0.85, fmtLen(op.h), fs * 0.85, "dim-height");
    }
    return g.join("");
  }
  if (dims.length) {
    out.push(`<g class="dimensions" stroke="#000">`);
    for (const { side, chains } of dims) {
      const vert = side.along === 1, sgn = side.name === "S" || side.name === "E" ? 1 : -1;
      const base = vert ? X(side.edge) : Y(side.edge);
      chains.forEach((ch, i) => out.push(drawChain({ ...ch, c: base + sgn * (12 + 7.5 * i), vert, ext: base + sgn * 2, sgn })));
    }
    out.push(`</g>`);
  }
  // ---- one chain through each room each way: wall thicknesses and clear sizes
  if (rooms.length && groups.length && nPts <= 4000 && scale <= 200) {
    const done = [], placed = [], g = [`<g class="dim-inner" stroke="#000">`];
    for (const r of rooms) {
      const lab = Math.max(textW(r.name || "", 3.5) * 1.12, 16) / 2;
      for (const vert of [false, true]) {
        const a = vert ? 1 : 0, b = 1 - a, d = vert ? [0, 1] : [1, 0], nd = [-d[0], -d[1]], q = [r.at[0], r.at[1]];
        // the room's clear width across the chain, to keep the chain inside it
        const pd = [d[1], d[0]], fw = raySpans(shut, q, pd)[0], bw = raySpans(shut, q, [-pd[0], -pd[1]])[0];
        const lim0 = bw ? q[b] - bw[0] + 3 / k : -Infinity, lim1 = fw ? q[b] + fw[0] - 3 / k : Infinity;
        // above the label (horizontal chain), left of it (vertical chain)
        const offs = vert ? [-(lab + 5), lab + 5, -(lab + 12), lab + 12] : [7.5, -15, 12, -20];
        let best = null;
        for (const o of offs) {
          const pos = q[b] + o / k;
          if (pos < lim0 - 1e-6 || pos > lim1 + 1e-6) continue;
          const p = []; p[a] = q[a]; p[b] = pos;
          if (shut.some(G => inLoops(p, G.loops))) continue;
          const fwd = raySpans(shut, p, d), bwd = raySpans(shut, p, nd);
          if (!fwd.length || !bwd.length) continue;
          const vals = [...fwd.flatMap(([t0, t1]) => [p[a] + t0, p[a] + t1]), ...bwd.flatMap(([t0, t1]) => [p[a] - t0, p[a] - t1])].sort((x, y) => x - y);
          // not along a wall: a chain that is mostly in solid runs inside one
          const solid = [...fwd, ...bwd].reduce((t, [t0, t1]) => t + t1 - t0, 0) / (vals.at(-1) - vals[0]);
          const v = snapUniq(vals.slice(1, -1), vals[0], vals.at(-1), 5);
          // never through a stair's text: the line, and its figures over it (left of it, upright)
          const band = vert ? [pos - 6.5 / k, vals[0] - 6 / k, pos + 1 / k, vals.at(-1) + 6 / k] : [vals[0] - 6 / k, pos - 1 / k, vals.at(-1) + 6 / k, pos + 6.5 / k];
          if (stairText.some(t => overlaps(t, band))) continue;
          // nor through its riser numbers
          const lineBox = vert ? [pos - 1.2 / k, vals[0], pos + 1.2 / k, vals.at(-1)] : [vals[0], pos - 1.2 / k, vals.at(-1), pos + 1.2 / k];
          if (stairMarks.some(t => overlaps(t, lineBox))) continue;
          // and no figure of it on a stair
          if (v.slice(1).some((x, i) => { const q = []; q[a] = (x + v[i]) / 2; q[b] = pos + (vert ? -1.5 : 1.5) / k; return inStair(q); })) continue;
          // and clear of the text already placed, and of stairs where it can be
          let hitText = 0, hitStair = 0;
          for (let t = 0; t <= 1; t += 0.02) {
            const x = []; x[a] = vals[0] + (vals.at(-1) - vals[0]) * t; x[b] = pos;
            if (reserved.some(rb => x[0] > rb[0] && x[0] < rb[2] && x[1] > rb[1] && x[1] < rb[3])) hitText++;
            if (inStair(x)) hitStair++;
          }
          const score = v.length - (solid > 0.25 ? 100 : 0) - hitText * 2 - hitStair * 0.5;
          if (v.length >= 4 && (!best || score > best.score)) best = { v, pos, score };
        }
        if (!best || best.score < 0) continue;
        const { v, pos } = best;
        const key = (vert ? "v" : "h") + v.map(x => Math.round(x)).join(",");
        if (done.includes(key)) continue;
        // not a second chain right beside one already drawn over the same stretch
        const lo = v[0], hi = v.at(-1);
        if (placed.some(q => q.vert === vert && Math.abs(q.pos - pos) * k < 9 && Math.min(q.hi, hi) - Math.max(q.lo, lo) > 0.5 * (hi - lo))) continue;
        done.push(key); placed.push({ vert, pos, lo, hi });
        g.push(drawChain({ v, c: vert ? X(pos) : Y(pos), vert, cls: "dim-room", ext: null, sgn: 1, fs: 2.2, haloW: 0.7 }));
      }
    }
    g.push(`</g>`);
    if (g.length > 2) out.push(g.join(""));
  }

  // ---- grid lines (aks): dash-dot, a bubble with the name at both ends, outside the dimensions
  if (axes.length) {
    const R = 3.5, pad = (dimZone + 3) / k, box = struct ? { lo: [struct.lo[0] - pad, struct.lo[1] - pad], hi: [struct.hi[0] + pad, struct.hi[1] + pad] } : null;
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

  // ---- section lines: thin dash-dot over the building, heavy ends outside the dimensions, arrows, letters
  if (sections.length && struct) {
    const g = [`<g class="sections">`];
    const boxAt = (padMm) => ({ lo: [struct.lo[0] - padMm / k, struct.lo[1] - padMm / k], hi: [struct.hi[0] + padMm / k, struct.hi[1] + padMm / k] });
    const exits = (p, d, bx) => {
      let lo = -Infinity, hi = Infinity;
      for (const q of [0, 1]) {
        if (Math.abs(d[q]) < 1e-9) { if (p[q] < bx.lo[q] || p[q] > bx.hi[q]) return null; continue; }
        const ta = (bx.lo[q] - p[q]) / d[q], tb = (bx.hi[q] - p[q]) / d[q];
        lo = Math.max(lo, Math.min(ta, tb)); hi = Math.min(hi, Math.max(ta, tb));
      }
      return lo <= hi ? [lo, hi] : null;
    };
    for (const s of sections) {
      const dl = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
      if (dl < 1e-6) continue;
      const d = [(s.b[0] - s.a[0]) / dl, (s.b[1] - s.a[1]) / dl], name = String(s.name || "A");
      let lk = Array.isArray(s.look) ? s.look : [-d[1], d[0]];
      if (typeof s.look === "number") lk = [-d[1] * s.look, d[0] * s.look];
      const ll = Math.hypot(lk[0], lk[1]) || 1;
      lk = [lk[0] / ll, lk[1] / ll];
      const inner = exits(s.a, d, boxAt(2)), outer = exits(s.a, d, boxAt(secPad));
      if (!inner || !outer) continue;
      const at = (t) => P([s.a[0] + d[0] * t, s.a[1] + d[1] * t]);
      g.push(line(at(inner[0]), at(inner[1]), "section-line", LW.axis, ` stroke-dasharray="8 1.2 0.6 1.2"`));
      const lp = [lk[0] * k, -lk[1] * k], lpl = Math.hypot(lp[0], lp[1]) || 1, lx = lp[0] / lpl, ly = lp[1] / lpl;
      for (const [t, sg] of [[outer[0], -1], [outer[1], 1]]) {
        const A = at(t), dp = [d[0] * sg, -d[1] * sg], B = [A[0] + dp[0] * 10, A[1] + dp[1] * 10];
        g.push(line(A, B, "section-end", LW.section));
        // the arrow: from the end of the heavy stroke, towards where the section looks
        const tip = [B[0] + lx * 4, B[1] + ly * 4];
        g.push(line(B, [B[0] + lx * 1.2, B[1] + ly * 1.2], "section-stem", LW.section));
        g.push(`<polygon class="section-arrow" points="${polyline([tip, [B[0] + lx * 1 + dp[0] * 1.1, B[1] + ly * 1 + dp[1] * 1.1], [B[0] + lx * 1 - dp[0] * 1.1, B[1] + ly * 1 - dp[1] * 1.1]])}" fill="#000" stroke="none"/>`);
        const L = [B[0] + dp[0] * 3.2 + lx * 2, B[1] + dp[1] * 3.2 + ly * 2 + 1.8];
        g.push(text(L[0], L[1], name, 5, ` class="section-name" text-anchor="middle" font-weight="700" fill="#000" stroke="none"`));
      }
    }
    g.push(`</g>`);
    out.push(g.join(""));
  }

  // ---- rooms: number, name, net area, finish, level
  const levelMark = (x, y, cm, cls = "level") => `<g class="${cls}" stroke-width="${LW.leaf}"><polygon points="${n3(x - 1.2)},${n3(y - 2.1)} ${n3(x + 1.2)},${n3(y - 2.1)} ${n3(x)},${n3(y)}" fill="#000" stroke="none"/>` +
    line([x - 2, y], [x + 10.5, y], "level-line", LW.furniture) + text(x + 1.8, y - 0.7, kot(cm, lang), 2.5, ` class="level-text" text-anchor="start" fill="#000"${halo(0.6)}`) + `</g>`;
  if (rooms.length) {
    out.push(`<g class="rooms" fill="#000" stroke="none" text-anchor="middle">`);
    for (const r of rooms) {
      const [x, y0] = P(r.at), H = halo(0.8);
      let y = y0 - (r.no ? 4.5 : 0) - 0.5;
      if (r.no) {
        const w = Math.max(6, textW(r.no, 2.2) + 2);
        out.push(`<rect class="room-no-box" x="${n3(x - w / 2)}" y="${n3(y - 7.6)}" width="${n3(w)}" height="4" fill="#fff" stroke="#000" stroke-width="${LW.furniture}"/>` + text(x, y - 4.6, r.no, 2.2, ` class="room-no"`));
      }
      if (r.name) out.push(text(x, y, r.name, 3.5, ` class="room-name" font-weight="600"${H}`));
      y += 3.6;
      const lv = Number.isFinite(Number(r.level)) ? Number(r.level) : level, area = Number.isFinite(Number(r.area)) ? "A=" + dec(Number(r.area), 2, lang) + " m²" : "";
      if (r.compact) {
        // the level beside the area, to fit a tight room
        const aw = area ? textW(area, 2.5) : 0, x0 = x - (aw + 15) / 2;
        if (area) out.push(text(x0 + aw / 2, y, area, 2.5, ` class="room-area"${H}`));
        out.push(levelMark(x0 + aw + 3.5, y + 0.1, lv));
        y += 3;
        if (r.finish) out.push(text(x, y, r.finish, 2, ` class="room-finish"${H}`));
        continue;
      }
      if (area) { out.push(text(x, y, area, 2.5, ` class="room-area"${H}`)); y += 3; }
      if (r.finish) { out.push(text(x, y, r.finish, 2, ` class="room-finish"${H}`)); y += 2.6; }
      out.push(levelMark(x - 4, y + 2.4, lv));
    }
    out.push(`</g>`);
  }
  // ---- stair notes (risers x riser / going), where they were placed, else on the stair
  for (const S of stairDraw) {
    if (!S.noteAt) continue;
    const q = P(S.noteAt), sz = S.noteSize || 2;
    out.push(text(q[0], q[1] + sz * 0.35, S.note, sz, ` class="stair-note" text-anchor="middle" fill="#000"${halo(0.6)}`));
  }
  // ---- clashes, on top of everything
  if (circles.length) out.push(`<g class="clash" stroke="#d00" stroke-width="${LW.warn}">` + circles.map(c => { const q = P(c.at); return `<circle class="clash-mark" cx="${n3(q[0])}" cy="${n3(q[1])}" r="${n3(c.r)}"/>`; }).join("") + `</g>`);
  // ---- the drawing's title under it
  const sheetTitle = storey ? `${String(storey.name || "").toLocaleUpperCase(lang === "tr" ? "tr" : "en")} ${T.plan}`.trim() : T.whole;
  if (struct) {
    const ty = Y(struct.lo[1]) + padAll + 6, tx = X((struct.lo[0] + struct.hi[0]) / 2), tw = textW(sheetTitle, 5) * 1.05, sc = `${T.scaleShort}: 1/${n3(scale)}`;
    out.push(`<g class="drawing-title" fill="#000" stroke="none">` + text(tx - 2, ty, sheetTitle, 5, ` class="drawing-name" text-anchor="middle" font-weight="700"`) +
      line([tx - 2 - tw / 2, ty + 1.4], [tx - 2 + tw / 2, ty + 1.4], "drawing-underline", 0.7, ` stroke="#000"`) +
      text(tx - 2 + tw / 2 + 3, ty, sc, 3, ` class="drawing-scale"`) +
      (storey ? text(tx - 2, ty + 5.5, kot(level, lang), 2.5, ` class="drawing-level" text-anchor="middle"`) : "") + `</g>`);
  }
  out.push(`</g>`);

  // ---- north arrow (north is degrees clockwise from +y), scale bar, legend
  {
    const nx = fx1 - 14, ny = fy0 + 15, R = 7, a = ((scene && Number(scene.north)) || 0) % 360;
    out.push(`<g class="north" transform="translate(${n3(nx)} ${n3(ny)})"><circle r="${R}" stroke-width="${LW.bubble}"/>` +
      `<g transform="rotate(${n3(a)})"><polygon points="0,${-R + 0.8} 2.6,${R - 1.5} 0,${R - 3.5} -2.6,${R - 1.5}" fill="#000" stroke="none"/>` +
      `<text x="0" y="${-R - 1.6}" font-size="3.2" font-weight="700" text-anchor="middle" fill="#000" stroke="none">${T.north}</text></g></g>`);
  }
  {
    const x0 = fx0 + 8, y0 = fy1 - 12, m = 100 * k, h = 1.6, parts = [];
    // 0-1 m in halves, then metre blocks to 5, black and white in turn
    const blocks = [[0, 0.5], [0.5, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
    blocks.forEach(([a, b], i) => parts.push(`<rect x="${n3(x0 + a * m)}" y="${n3(y0)}" width="${n3((b - a) * m)}" height="${h}" fill="${i % 2 ? "#fff" : "#000"}" stroke-width="${LW.furniture}"/>`));
    for (const v of [0, 1, 5]) parts.push(text(x0 + v * m, y0 - 1, String(v), 2.2, ` text-anchor="middle" fill="#000" stroke="none"`));
    parts.push(text(x0 + 5 * m + 2.5, y0 + h, "m", 2.2, ` fill="#000" stroke="none"`));
    out.push(`<g class="scale-bar">${parts.join("")}</g>`);
    // the legend: each cut material (named by the walls' own material where they say it), then the
    // wall layers drawn (1/50); in rows, wrapped before the title block
    const items = [];
    for (const mt of mats.slice().reverse()) {
      const keys = [...new Set(cut.filter(c => c.mat === mt && isWallObj(c.o)).map(c => String(c.o.recipe?.params?.material || "")).filter(x => WALL_MATERIALS[x] && x !== "betonarme"))];
      const named = keys.length && cut.filter(c => c.mat === mt).every(c => isWallObj(c.o) && WALL_MATERIALS[c.o.recipe?.params?.material]);
      const label = mt !== "betonarme" && named ? keys.map(x => WALL_MATERIALS[x][lang]).join(", ") + (keys.length === 1 && !/duvar|wall|tuğla|brick|block|blok/i.test(WALL_MATERIALS[keys[0]][lang]) ? " " + T.wall : "") : T.mats[mt];
      items.push({ label, sw: (x, y) => `<rect class="legend-swatch" data-mat="${mt}" x="${n3(x)}" y="${n3(y)}" width="7" height="4" fill="${fillOf(mt)}" stroke-width="${LW.cut}"/>` });
    }
    for (const key of Object.keys(FINISHES)) {
      if (!layers.used.has(key) || key === "boya") continue;
      const F = FINISHES[key], label = `${lang === "en" ? F.en : F.tr} ${dec(F.t, F.t < 1 ? 1 : 0, lang)} cm`;
      items.push({ label, layer: key, sw: (x, y) => {
        let s2 = `<rect x="${n3(x)}" y="${n3(y)}" width="7" height="4" fill="#fff" stroke-width="${LW.layer}"/><line x1="${n3(x)}" y1="${n3(y + 2)}" x2="${n3(x + 7)}" y2="${n3(y + 2)}" stroke-width="${LW.layer}"/>`;
        if (key === "seramik") for (const xx of [1.5, 3.5, 5.5]) s2 += `<line x1="${n3(x + xx)}" y1="${n3(y)}" x2="${n3(x + xx)}" y2="${n3(y + 2)}" stroke-width="${LW.layer}"/>`;
        if (key === "yalitim") s2 += `<polyline points="${polyline([0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + i, y + (i % 2 ? 0.3 : 1.7)]))}" stroke-width="${LW.layer}"/>`;
        return `<g class="legend-layer" data-layer="${key}">${s2}</g>`;
      } });
    }
    if (items.length) {
      const lx = x0 + 5 * m + 12, right = antX - 4, rows = [[]];
      let cx = lx;
      for (const it of items) {
        const w = 9 + textW(it.label, 2.2) + 6;
        if (cx + w > right && rows.at(-1).length) { rows.push([]); cx = lx; }
        rows.at(-1).push({ ...it, x: cx }); cx += w;
      }
      const top = y0 - 5.5 - Math.max(0, rows.length - 2) * 5.2, lg = [`<g class="legend">`, text(lx, top, T.legend, 2.2, ` font-weight="700" fill="#000" stroke="none"`)];
      rows.forEach((row, ri) => {
        const ry = top + 3.1 + ri * 5.2;
        for (const it of row) { lg.push(it.sw(it.x, ry)); lg.push(text(it.x + 9, ry + 3.3, it.label, 2.2, ` class="legend-text" fill="#000" stroke="none"`)); }
      });
      lg.push(`</g>`);
      out.push(lg.join(""));
    }
  }

  // ---- notes, frame, title block (antet)
  {
    const notes = [dimUnit === "cm" ? T.dimsCm : T.dimsM, T.cutNote(dec((cutZ - level) / 100, 2, lang))];
    if (circles.length) notes.push(T.clashNote);
    const ny = antY - notesH, g = [`<g class="notes" fill="#000" stroke="none">`, text(antX + 3, ny + 4.5, T.notes, 2.5, ` font-weight="700"`)];
    notes.forEach((s, i) => g.push(text(antX + 3, ny + 9 + i * 3.6, `${i + 1}. ${s}`, 2.2, ` class="note"`)));
    g.push(`</g>`);
    out.push(g.join(""));
  }
  const now = new Date(), pad2 = (x) => String(x).padStart(2, "0");
  const date = opts.date || (lang === "en" ? `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}` : `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()}`);
  out.push(`<g class="frame"><rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" stroke-width="${LW.frame}"/></g>`);
  {
    // rows of cells: [caption, value, width share, big]
    const rows = [
      { h: 13, cells: [[T.project, opts.title || "", 1, true]] },
      { h: 13, cells: [[T.sheet, sheetTitle, 0.68, true], [T.sheetNo, opts.sheetNo || "", 0.32, true]] },
      { h: 12, cells: [[T.scale, "1/" + n3(scale), 0.2], [T.paper, paperName, 0.16], [T.date, date, 0.24], [T.author, opts.author || "", 0.4]] },
      { h: 12, cells: [[T.storey, storey ? `${storey.name}  ${kot(level, lang)}` : "", 0.42], [T.cutAt, "+" + dec((cutZ - level) / 100, 2, lang) + " m", 0.26], [T.tool, "3d.compu.tr", 0.32]] },
    ];
    const g = [`<g class="antet" fill="#000" stroke="none">`, `<rect x="${n3(antX)}" y="${n3(antY)}" width="${n3(antW)}" height="${antH}" fill="#fff" stroke="#000" stroke-width="${LW.antet}"/>`];
    let y = antY;
    rows.forEach((row, ri) => {
      if (ri) g.push(`<line x1="${n3(antX)}" y1="${n3(y)}" x2="${n3(fx1)}" y2="${n3(y)}" stroke="#000" stroke-width="${LW.inner}"/>`);
      let x = antX;
      row.cells.forEach(([cap, val, share, big], ci) => {
        const w = antW * share;
        if (ci) g.push(`<line x1="${n3(x)}" y1="${n3(y)}" x2="${n3(x)}" y2="${n3(y + row.h)}" stroke="#000" stroke-width="${LW.inner}"/>`);
        g.push(text(x + 2, y + 3.2, cap, 2, ` class="antet-cap"`));
        if (val) g.push(text(x + 2, y + row.h - 2.6, val, big ? 4 : 3, ` class="antet-value"${big ? ` font-weight="700"` : ""}`));
        x += w;
      });
      y += row.h;
    });
    g.push(`</g>`);
    out.push(g.join(""));
  }
  out.push(`</svg>`);
  if (typeof opts.onWarn === "function") opts.onWarn(warnings);
  return unhalo(out.join("\n"));
}

export function svgToDataURL(svg) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
