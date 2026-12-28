// 3d.compu.tr: elevations and sections as line drawings (vector SVG), from the model. Pure: runs in node too.
//   elevationSVG(scene, {dir: "N" | "S" | "E" | "W", scale, paper, lang, ...})   what one sees standing on that side
//   sectionSVG(scene, {section: {name, p: [x, y], n: [x, y]}, scale, paper, ...})  n: the side taken away (scene.doc.sections)
//     both: hiddenIds, trees (their outline), marks Map(id -> "P1"), sheetNo, sheetTitle, date, author, revision,
//     onWarn(list) ({type: "fit", suggest}); a section also: furniture (true)
//   elevationSVG.steps(scene, opts), sectionSVG.steps(...)   the same as a generator that yields often, for paced()
//   paced(steps, {signal, onProgress})   runs one without holding the page: a break every 30 ms -> Promise of the svg
//   sight(things, view)   the engine: which edges are seen. The things' faces go into a depth buffer (a cell is
//     0,1 mm of paper), every edge of theirs is walked along it, and the runs that lie in front are kept. No line
//     between two pieces that lie in one plane with one finish: they read as one surface, as they are built.
// All positions are (s, t, d): s to the right on the paper, t up, d towards the reader. Centimetres.
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import { classify } from "./classify.js";
import { sliceMesh, worldOf, storeysOf, elevationOf, finishedLevel, roomsOf, gridAxes, buildingBox, kot, dec, halo, unhalo, inLoops, box2 } from "./plansvg.js";
import { roomClear } from "./areas.js";
import { frame, area, suggestFit, paperOf, n3, text, textW, esc } from "./sheetframe.js";

const WORDS = {
  tr: { N: "KUZEY CEPHESİ", S: "GÜNEY CEPHESİ", E: "DOĞU CEPHESİ", W: "BATI CEPHESİ", section: "{n}-{n} KESİTİ", sc: "Ö", fin: "İ.K.", str: "K.K.", eave: "Saçak", ridge: "Mahya", top: "Üst", ground: "Zemin", found: "Temel", h: "h", legend: "LEJANT",
    notes: ["Ölçüler cm, kotlar m'dir."], elev: "Kotlar ±0,00'a göredir; zemin çizgisi cephenin 1 m önündendir.", sec: "İ.K.: ince (bitmiş) kot, K.K.: kaba (taşıyıcı) kot.",
    mats: { betonarme: "Betonarme", tugla: "Tuğla duvar", gazbeton: "Gazbeton duvar", bims: "Bims / briket duvar", yalitim: "Isı yalıtımı", sap: "Şap ve kaplama", grobeton: "Grobeton", blokaj: "Blokaj", ahsap: "Ahşap", toprak: "Toprak" } },
  en: { N: "NORTH ELEVATION", S: "SOUTH ELEVATION", E: "EAST ELEVATION", W: "WEST ELEVATION", section: "SECTION {n}-{n}", sc: "Scale", fin: "FFL", str: "SSL", eave: "Eaves", ridge: "Ridge", top: "Top", ground: "Ground", found: "Footing", h: "h", legend: "LEGEND",
    notes: ["Dimensions in cm, levels in m."], elev: "Levels from ±0.00; the ground line runs 1 m in front of the wall.", sec: "FFL: finished floor level, SSL: structural slab level.",
    mats: { betonarme: "Reinforced concrete", tugla: "Brick wall", gazbeton: "AAC block wall", bims: "Pumice / concrete block wall", yalitim: "Insulation", sap: "Screed and floor finish", grobeton: "Lean concrete", blokaj: "Hardcore", ahsap: "Timber", toprak: "Earth" } },
};
// pens, mm: what is cut, the outline against the sky, what is seen, its detail
const PENS100 = { cut: 0.5, thin: 0.25, outline: 0.35, seen: 0.25, detail: 0.13, ground: 0.7, dim: 0.13, tick: 0.35, axis: 0.18 };
const PENS50 = { cut: 0.7, thin: 0.35, outline: 0.5, seen: 0.35, detail: 0.18, ground: 1, dim: 0.18, tick: 0.5, axis: 0.18 };
const FEATURE = Math.cos(20 * Math.PI / 180), BACK = -1e9;

// ---------- the engine ----------
const turn = (view, W) => { const { h, v, n } = view; return W.map(p => [p[0] * h[0] + p[1] * h[1] + p[2] * h[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2], p[0] * n[0] + p[1] * n[1] + p[2] * n[2]]); };
// things: [{W (world points), f, finish, pen: "seen" | "detail", lines (false: hides, is not drawn), solid (false: is drawn, hides nothing)}]
// view: {h, v, n (unit, right-handed), at (what lies nearer than this d is taken away; Infinity: nothing), cell (cm)}
// cuts: [{loops: [[s, t], ...]}] what the plane goes through: filled, hides all behind it.   floor(s): under it nothing is seen
// -> {segs: [{a, b, pen}], box, zAt(s, t), sameAt}
export function* sight(things, view, { cuts = [], floor = null } = {}) {
  const at = view.at ?? Infinity, c = view.cell || 1, T = [], lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const o of things) {
    const P = turn(view, o.W);
    let any = false;
    for (const p of P) if (p[2] <= at + 1e-6) { any = true; for (const k of [0, 1]) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; } }
    if (any || P.some(p => p[2] > at) && P.some(p => p[2] < at)) T.push({ o, P });
  }
  for (const q of cuts) for (const l of q.loops) for (const p of l) for (const k of [0, 1]) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  if (!(lo[0] < hi[0])) return { segs: [], box: null, zAt: () => BACK, planeAt: () => 0 };
  // (a drawing larger than this many cells gets coarser ones, not more memory)
  const s0 = lo[0] - 3 * c, t0 = lo[1] - 3 * c, cc = Math.max(c, Math.sqrt((hi[0] - lo[0] + 6 * c) * (hi[1] - lo[1] + 6 * c) / 1.6e7));
  const nx = Math.ceil((hi[0] - s0) / cc) + 4, ny = Math.ceil((hi[1] - t0) / cc) + 4, Z = new Float32Array(nx * ny).fill(BACK), ID = new Int32Array(nx * ny), planes = [null], finishes = new Map();
  const finishOf = (x) => { if (!finishes.has(x)) finishes.set(x, finishes.size); return finishes.get(x); };
  // a plane d = d0 + gs s + gt t over a triangle, cell by cell
  const paint = (A, B, C, id, dOf) => {
    const y0 = Math.max(0, Math.ceil((Math.min(A[1], B[1], C[1]) - t0) / cc - 0.5)), y1 = Math.min(ny - 1, Math.floor((Math.max(A[1], B[1], C[1]) - t0) / cc - 0.5));
    for (let y = y0; y <= y1; y++) {
      const t = t0 + (y + 0.5) * cc; let a = Infinity, b = -Infinity;
      for (const [p, q] of [[A, B], [B, C], [C, A]]) { if ((p[1] <= t) === (q[1] <= t)) continue; const s = p[0] + (t - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); if (s < a) a = s; if (s > b) b = s; }
      if (a > b) continue;
      const x0 = Math.max(0, Math.ceil((a - s0) / cc - 0.5)), x1 = Math.min(nx - 1, Math.floor((b - s0) / cc - 0.5));
      for (let x = x0, i = y * nx + x0; x <= x1; x++, i++) { const d = dOf(s0 + (x + 0.5) * cc, t); if (d > Z[i] && d <= at + 1e-6) { Z[i] = d; ID[i] = id; } }
    }
  };
  let done = 0; const total = things.length * 2 + 1;
  for (const { o, P } of T) {
    yield (++done) / total;
    if (o.solid === false) continue;
    const m = { v: P, f: o.f }, { tris, triFace } = M.triangulate(m), fin = finishOf(o.finish), idOf = new Map();
    let k = 0;
    for (const [i, tr] of tris.entries()) {
      if (++k % 4000 === 0) yield done / total;
      const [A, B, C] = tr.map(x => P[x]), n = M.norm(M.cross(M.sub(B, A), M.sub(C, A)));
      if (Math.abs(n[2]) < 1e-3) continue;
      let id = idOf.get(triFace[i]);
      if (!id) { id = planes.length; planes.push([...(n[2] < 0 ? M.mul(n, -1) : n), M.dot(n, A) * Math.sign(n[2]), fin]); idOf.set(triFace[i], id); }
      const gs = -n[0] / n[2], gt = -n[1] / n[2], d0 = A[2] - gs * A[0] - gt * A[1];
      paint(A, B, C, id, (s, t) => d0 + gs * s + gt * t);
    }
  }
  // the cut faces lie in the plane itself; under the ground nothing is seen
  const cutId = planes.length; planes.push([0, 0, 1, at, -1]);
  for (const q of cuts) {
    const ls = q.loops, b = box2(ls.flat()), y0 = Math.max(0, Math.ceil((b.lo[1] - t0) / cc - 0.5)), y1 = Math.min(ny - 1, Math.floor((b.hi[1] - t0) / cc - 0.5));
    for (let y = y0; y <= y1; y++) {
      const t = t0 + (y + 0.5) * cc, xs = [];
      for (const l of ls) for (let i = 0; i < l.length; i++) { const p = l[i], r = l[(i + 1) % l.length]; if ((p[1] <= t) !== (r[1] <= t)) xs.push(p[0] + (t - p[1]) / (r[1] - p[1]) * (r[0] - p[0])); }
      xs.sort((a, b2) => a - b2);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] - s0) / cc - 0.5)); x <= Math.min(nx - 1, Math.floor((xs[i + 1] - s0) / cc - 0.5)); x++) { Z[y * nx + x] = at; ID[y * nx + x] = cutId; }
    }
  }
  if (floor) {
    const id = planes.length; planes.push([0, 0, 1, 1e8, -2]);
    for (let x = 0; x < nx; x++) { const top = floor(s0 + (x + 0.5) * cc); for (let y = 0; y < ny && t0 + (y + 0.5) * cc < top; y++) if (ID[y * nx + x] !== cutId) { Z[y * nx + x] = 1e8; ID[y * nx + x] = id; } }
  }
  const cell = (s, t) => { const x = Math.floor((s - s0) / cc), y = Math.floor((t - t0) / cc); return x < 0 || y < 0 || x >= nx || y >= ny ? -1 : y * nx + x; };
  const same = (i, j) => { if (i === j) return i !== 0; const a = planes[i], b = planes[j]; return !!a && !!b && a[4] === b[4] && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.9995 && Math.abs(a[3] - b[3]) < 0.6; };
  const segs = [];
  for (const { o, P } of T) {
    yield (++done) / total;
    if (o.lines === false) continue;
    const m = { v: P, f: o.f }, N = o.f.map((_, fi) => M.faceNormal(m, fi)); let k = 0;
    for (const e of M.edges(m)) {
      if (++k % 1500 === 0) yield done / total;
      const f = e.faces;
      // a corner (over 20 degrees), an open edge, or where a round body turns away from the eye
      if (f.length === 2) { const a = N[f[0]], b = N[f[1]]; if (M.dot(a, b) > FEATURE && !(Math.abs(a[2]) > 1e-3 && Math.abs(b[2]) > 1e-3 && a[2] * b[2] < 0)) continue; }
      let A = P[e.a], B = P[e.b];
      if (A[2] > at + 1e-6 && B[2] > at + 1e-6) continue;
      if (A[2] > at + 1e-6 || B[2] > at + 1e-6) { const t = (at - A[2]) / (B[2] - A[2]), q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, at]; if (A[2] > at) A = q; else B = q; }
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.6 * cc) continue;
      // how much nearer the surface beside the edge may lie: as much as its own faces rise over a cell
      let steep = 0; for (const fi of f) { const n = N[fi]; if (Math.abs(n[2]) > 0.05) steep = Math.max(steep, Math.min(4, Math.hypot(n[0], n[1]) / Math.abs(n[2]))); }
      const eps = 0.45 + cc * steep, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, px = -uy * 0.9 * cc, py = ux * 0.9 * cc, n = Math.max(1, Math.round(L / cc));
      let run = null, pen = "", gap = 0;
      const flush = () => { if (run && (run[1] - run[0] >= Math.min(1.5 * cc, 0.6 * L))) segs.push({ a: [A[0] + ux * run[0], A[1] + uy * run[0]], b: [A[0] + ux * run[1], A[1] + uy * run[1]], pen }); run = null; };
      for (let i = 0; i < n; i++) {
        const w = (i + 0.5) / n, s = A[0] + (B[0] - A[0]) * w, t = A[1] + (B[1] - A[1]) * w, d = A[2] + (B[2] - A[2]) * w;
        const i1 = cell(s + px, t + py), i2 = cell(s - px, t - py), z1 = i1 < 0 ? BACK : Z[i1], z2 = i2 < 0 ? BACK : Z[i2];
        const seen = (z1 <= d + eps || z2 <= d + eps) && !(i1 >= 0 && i2 >= 0 && same(ID[i1], ID[i2]));
        // against the sky the outline is heavier; a bar with sky on both its sides (a baluster) stays thin
        let pn = seen ? o.pen || "seen" : "";
        if (seen && (z1 === BACK || z2 === BACK)) { const w2 = (z1 === BACK ? -1 : 1) * 9 / cc, j = cell(s + px * w2, t + py * w2); pn = z1 === BACK && z2 === BACK || j < 0 || Z[j] === BACK ? pn : "outline"; }
        if (seen && run && pn === pen) { run[1] = (i + 1) / n * L; gap = 0; }
        else if (seen) { flush(); run = [i / n * L, (i + 1) / n * L]; pen = pn; gap = 0; }
        else if (run && ++gap > 1) flush();
      }
      flush();
    }
  }
  return { segs: joined(segs, view.fine || 0), box: { lo, hi }, zAt: (s, t) => { const i = cell(s, t); return i < 0 ? BACK : Z[i]; }, cutAt: (s, t) => { const i = cell(s, t); return i >= 0 && ID[i] === cutId; } };
}
// pieces of one line drawn once: runs that lie on each other joined, the heavier pen kept
const HEAVY = { detail: 0, seen: 1, outline: 2 };
// (two lines closer than `fine` that run side by side, a slim bar's two edges, are drawn as one in the middle)
function joined(segs, fine) {
  const lines = new Map(), out = [];
  for (const g of segs) {
    let dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1]; const L = Math.hypot(dx, dy); dx /= L; dy /= L;
    if (dx < -1e-9 || (Math.abs(dx) <= 1e-9 && dy < 0)) { dx = -dx; dy = -dy; }
    const off = g.a[0] * -dy + g.a[1] * dx, r = [g.a[0] * dx + g.a[1] * dy, g.b[0] * dx + g.b[1] * dy].sort((a, b) => a - b), ang = Math.round(Math.atan2(dy, dx) * 400);
    let home = null;
    // (the neighbouring buckets too: an offset may fall on either side of a bucket's edge)
    for (const o2 of [0, -1, 1]) { const x = lines.get(ang + ":" + (Math.round(off * 2) + o2)); if (x && Math.abs(x.off - off) < 0.35) { home = x; break; } }
    if (!home) lines.set(ang + ":" + Math.round(off * 2), home = { d: [dx, dy], off, runs: [] });
    home.runs.push({ r, pen: g.pen });
  }
  for (const { d, off, runs } of lines.values()) {
    // each stretch between two ends takes the heaviest pen over it
    const xs = [...new Set(runs.flatMap(x => x.r.map(v => Math.round(v * 20) / 20)))].sort((a, b) => a - b); let cur = null;
    const sorted = runs.sort((a, b) => a.r[0] - b.r[0]);
    for (let i = 0; i + 1 < xs.length; i++) {
      const m = (xs[i] + xs[i + 1]) / 2; let pen = "";
      for (const x of sorted) { if (x.r[0] > m) break; if (x.r[1] > m && (!pen || HEAVY[x.pen] > HEAVY[pen])) pen = x.pen; }
      if (pen && cur && cur.pen === pen && xs[i] - cur.r[1] < 0.06) cur.r[1] = xs[i + 1];
      else if (pen) { cur = { r: [xs[i], xs[i + 1]], pen }; out.push({ line: [d, off], ...cur, r: cur.r }); }
    }
  }
  if (fine) {
    const by = new Map(), at = (g) => Math.round(Math.atan2(g.line[0][1], g.line[0][0]) * 400);
    for (const g of out) { const key = at(g) + ":" + Math.round(g.r[0] / 6); if (!by.has(key)) by.set(key, []); by.get(key).push(g); }
    for (const l of by.values()) {
      l.sort((a, b) => a.line[1] - b.line[1]);
      for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; if (b.line[1] - a.line[1] > fine || Math.abs(a.r[0] - b.r[0]) > 3 || Math.abs(a.r[1] - b.r[1]) > 3 || a.r[1] - a.r[0] < 3 * fine) continue; a.line = [a.line[0], (a.line[1] + b.line[1]) / 2]; if (HEAVY[b.pen] > HEAVY[a.pen]) a.pen = b.pen; b.drop = true; i++; }
    }
  }
  return out.filter(g => !g.drop).map(({ line: [d, off], r, pen }) => ({ a: [d[0] * r[0] - d[1] * off, d[1] * r[0] + d[0] * off], b: [d[0] * r[1] - d[1] * off, d[1] * r[1] + d[0] * off], pen }));
}

// ---------- which things, how each is drawn ----------
const NEVER = new Set(["room", "parcel", "guide", "underlay", "terrain", "storey", "building", "rebar"]);
// parts a coat or a roof hides from outside, and small parts: thin lines
const ROOF_INSIDE = new Set(["insulation", "wallplate", "ridge", "purlins", "soleplates", "posts", "rafters", "boarding"]);
const COAT_OUT = new Set(["render", "plinth"]);
const DETAIL = new Set(["openings", "furniture", "stairs"]);
const nearBox = (W, b, pad) => { const q = M.bounds(W); return [0, 1].every(k => q.lo[k] >= b.lo[k] - pad && q.hi[k] <= b.hi[k] + pad); };
// everything of the building that is not hidden, in world points: [{o, W, f, cat, finish, pen, solid}]
export function* model(scene, opts, section) {
  const C = classify(scene), by = new Map(scene.objects.map(o => [o.id, o])), hid = opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []);
  const off = (o) => { for (let p = o, i = 0; p && i < 100; p = by.get(p.parent), i++) if (p.hidden || hid.has(p.id) || String(p.name || "").startsWith("__")) return true; return !!(o.host && by.get(o.host)?.hidden); };
  const hasStorey = scene.objects.some(o => o.kind === "storey"), b = buildingBox(scene), out = [];
  for (const o of scene.objects) {
    if (NEVER.has(o.kind) || o.curve || !o.mesh?.f.length || off(o)) continue;
    const c = C.get(o.id), owner = by.get(c.owner) || o;
    if (c.temporary || owner.kind === "plant" || owner.kind === "rebar") continue;
    if (!section && (o.kind === "foundation" || o.kind === "lintel" || c.cat === "furniture" || (o.kind === "roofpart" && ROOF_INSIDE.has(o.part)) || (o.kind === "layer" && !COAT_OUT.has(o.part)))) continue;
    if (section && c.cat === "furniture" && opts.furniture === false) continue;
    const W = worldOf(o);
    // of the site only what belongs to the house: its steps, its pavement, its canopy
    if (hasStorey && c.cat === "site" && !(b && nearBox(W, b, 300))) continue;
    if (o.kind === "shape" && flat(W)) continue;
    const thing = { o, W, f: o.mesh.f, cat: c.cat, owner,
      // structure and walls take one finish over them; anything else is a thing of its own
      finish: ["structure", "walls"].includes(c.cat) || COAT_OUT.has(o.part) ? "w" + (o.part === "plinth" ? "p" : o.kind === "layer" ? o.color || "" : "") : owner.id + (o.part || "") + (o.color || ""),
      pen: DETAIL.has(c.cat) && o.kind !== "stairs" || (o.kind === "roofpart" && o.part !== "gablewall") || c.cat === "site" || o.part === "skirting" ? "detail" : "seen",
      // one sees through a glass balustrade, a shower screen
      solid: !(o.part === "glass" && owner.kind !== "window" && owner.kind !== "door") && !(o.kind === "railing" && o.part === "glass") && !/cam/i.test(o.kind === "shape" && o.part === "fitting" ? o.name : "") };
    out.push(thing);
    if (out.length % 60 === 0) yield 0;
  }
  return out;
}
const flat = (W) => { const b = M.bounds(W); return b.hi[2] - b.lo[2] < 0.01; };
// the ground's height over a point: the terrain's, else the plot's, else ±0,00
export function groundOf(scene, isHidden = (o) => o.hidden) {
  const tris = [];
  for (const o of scene.objects) if (o.kind === "terrain" && !isHidden(o) && o.mesh?.f.length) {
    const W = worldOf(o), m = { v: W, f: o.mesh.f }, t = M.triangulate(m);
    t.tris.forEach((tr, i) => { if (M.faceNormal(m, t.triFace[i])[2] > 0.05) tris.push(tr.map(k => W[k])); });
  }
  const plot = scene.objects.find(o => o.kind === "parcel" && !isHidden(o) && o.mesh?.v.length), sts = storeysOf(scene), low = sts.length ? elevationOf(sts[0]) : null;
  const flatZ = tris.length ? null : plot ? worldOf(plot)[0][2] : low == null ? (buildingBox(scene)?.lo[2] ?? 0) : low <= 0 ? 0 : low;
  // the triangles in a grid of 2 m, so that a profile does not walk all of them for each point
  const G = 200, grid = new Map();
  for (const t of tris) { const b = M.bounds(t); for (let x = Math.floor(b.lo[0] / G); x <= Math.floor(b.hi[0] / G); x++) for (let y = Math.floor(b.lo[1] / G); y <= Math.floor(b.hi[1] / G); y++) { const k = x + "," + y; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } }
  const f = (x, y) => {
    if (!tris.length) return flatZ;
    let z = null;
    for (const [a, b, c] of grid.get(Math.floor(x / G) + "," + Math.floor(y / G)) || []) {
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const q = u * a[2] + v * b[2] + (1 - u - v) * c[2]; if (z == null || q > z) z = q;
    }
    return z;
  };
  f.terrain = tris.length > 0;
  return f;
}
// which way each elevation looks: north is degrees clockwise from +y. An elevation is drawn square to a façade and
// named after the side it faces most: with north turned 30 degrees the south elevation is no slanted view
export function facing(scene, dir) {
  const k = { N: 0, E: 1, S: 2, W: 3 }[dir] ?? 2, north = Number(scene?.north) || 0, turn90 = facadeTurn(scene), a = (turn90 + Math.round((north - turn90) / 90 - 1e-6) * 90 + k * 90) * Math.PI / 180, r = (x) => Math.round(x * 1e9) / 1e9 || 0;
  return [r(Math.sin(a)), r(Math.cos(a)), 0];
}
// how far the walls stand turned from the model's own directions, 0 to 90: the direction most of their length has
const turns = new WeakMap();
function facadeTurn(scene) {
  const key = scene?.objects; if (!key) return 0; if (turns.has(key)) return turns.get(key);
  const h = new Map();
  for (const o of key) if (o.kind === "wall" && !o.hidden && o.mesh?.v.length && !/bah.e|garden/i.test(o.name || "")) {
    const W = worldOf(o); for (const f of o.mesh.f) for (const l of f) l.forEach((i, q) => { const A = W[i], B = W[l[(q + 1) % l.length]], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 20 || Math.abs(A[2] - B[2]) > 1) return; const t = ((-Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI) % 90 + 90) % 90, b = Math.round(t * 2) / 2 % 90, e = h.get(b) || [0, 0]; h.set(b, [e[0] + L, e[1] + L * (t > 89.75 ? t - 90 : t)]); });
  }
  const best = [...h.values()].sort((a, b) => b[0] - a[0])[0], t = best ? best[1] / best[0] : 0, out = Math.abs(t) < 0.02 ? 0 : t; turns.set(key, out); return out;
}
const viewTo = (n) => ({ n, v: [0, 0, 1], h: M.norm(M.cross([0, 0, 1], n)) });

// ---------- the levels both kinds of sheet name ----------
function levelsOf(scene, T, things, section) {
  const out = [], add = (z, label, kind) => { if (Number.isFinite(z) && !out.some(l => Math.abs(l.z - z) < 1 && (l.kind === kind || kind === "top"))) out.push({ z, label, kind }); };
  const sts = storeysOf(scene), roofs = things.filter(t => t.o.kind === "roof");
  for (const st of sts) { const E = elevationOf(st), F = finishedLevel(scene, st); add(F, F === E ? "" : T.fin, "fin"); if (F !== E && section) add(E, T.str, "str"); }
  if (sts.length) { const st = sts.at(-1), top = elevationOf(st) + (Number(st.height ?? st.recipe?.params?.height) || 300); if (section && things.some(t => ["slab", "beam"].includes(t.o.kind) && Math.abs(M.bounds(t.W).hi[2] - top) < 5)) add(top, T.str, "str"); }
  for (const r of roofs) { const b = M.bounds(r.W); if (b.hi[2] - b.lo[2] > 60) add(b.lo[2], T.eave, "eave"); add(b.hi[2], b.hi[2] - b.lo[2] > 60 ? T.ridge : T.top, "ridge"); }
  if (!roofs.length && things.length) { const main = things.filter(t => ["structure", "walls", "other"].includes(t.cat)); add(M.maxOf((main.length ? main : things).flatMap(t => t.W.map(p => p[2]))), T.top, "top"); }
  return out;
}

// ---------- a sheet round what is seen ----------
export function pieces(S, k, scale) {
  const { X, Y } = S, L = scale <= 50 ? PENS50 : PENS100;
  const line = (a, b, cls, w, extra = "") => `<line class="${cls}" x1="${n3(a[0])}" y1="${n3(a[1])}" x2="${n3(b[0])}" y2="${n3(b[1])}" stroke-width="${w}"${extra}/>`;
  const seen = (segs) => ["detail", "seen", "outline"].map(pen => { const l = segs.filter(g => g.pen === pen); return l.length ? `<path class="${pen}" d="${l.map(g => `M${n3(X(g.a[0]))} ${n3(Y(g.a[1]))}L${n3(X(g.b[0]))} ${n3(Y(g.b[1]))}`).join("")}" stroke-width="${L[pen]}"/>` : ""; }).join("");
  return { L, line, seen };
}
// labels in a column that would lie on each other move apart, each still pointing at its own level
function spread(items, gap) {
  const l = items.slice().sort((a, b) => a.y - b.y); l.forEach(x => { x.at = x.y; });
  for (let it = 0; it < 60; it++) { let moved = false; for (let i = 1; i < l.length; i++) { const need = gap(l[i - 1], l[i]) - (l[i].at - l[i - 1].at); if (need > 0.01) { l[i - 1].at -= need / 2; l[i].at += need / 2; moved = true; } } if (!moved) break; }
  return l;
}
// levels on the left, the upright chain on the right, the grid with its bubbles underneath, the title
function dress({ scene, T, lang, k, scale, S, P, levels, box, ground, axes, title, chain, out, bottom }) {
  const { X, Y } = S, { L, line } = P, xl = X(box.lo[0]) - 9, xr = X(box.hi[0]) + 12;
  // ---- level marks: the triangle on the level, its line, the figure over it (a structural level under its line)
  const marks = spread(levels.filter(l => l.kind !== "ground").map(l => ({ ...l, y: Y(l.z) })), (a, b) => (a.kind !== "str" && b.kind === "str" ? 0.2 : b.kind === "str" ? 3.4 : a.kind === "str" ? 6.8 : 3.6));
  const g = [`<g class="levels" fill="#000" stroke="none">`];
  for (const m of marks) {
    const bent = Math.abs(m.at - m.y) > 0.05, below = m.kind === "str", x0 = xl - 26, label = (m.label ? m.label + " " : "") + kot(m.z, lang);
    g.push(`<path class="level-line" d="M${n3(xl)} ${n3(m.y)}L${n3(xl - 3)} ${n3(m.y)}${bent ? `L${n3(xl - 6)} ${n3(m.at)}` : ""}L${n3(x0)} ${n3(m.at)}" fill="none" stroke="#000" stroke-width="${L.detail}"/>`);
    if (!below) g.push(`<polygon class="level-mark" points="${n3(xl - 1.2)},${n3(m.y - 2.1)} ${n3(xl + 1.2)},${n3(m.y - 2.1)} ${n3(xl)},${n3(m.y)}"/>`);
    g.push(text(x0, below ? m.at + 2.6 : m.at - 0.8, label, below ? 2.2 : 2.5, ` class="level-text"${halo(0.6)}`));
  }
  // the ground beside the house, where it is
  for (const q of ground) { const x = X(q.s), y = Y(q.z); g.push(`<polygon class="level-mark" points="${n3(x - 1.2)},${n3(y - 2.1)} ${n3(x + 1.2)},${n3(y - 2.1)} ${n3(x)},${n3(y)}"/>`, text(x, y - 2.8, kot(q.z, lang), 2.2, ` class="level-text" text-anchor="middle"${halo(0.6)}`)); }
  out.push(g.join("") + `</g>`);
  // ---- the upright chain: from the ground up, level by level, then the whole height
  const d = [`<g class="dimensions">`], cm = (x) => String(Math.round(x)),
    // (a level as it is written beside the chain, so that the chain is the difference of the two figures)
    said = (z) => Math.sign(z) * Math.round(Number(dec(Math.abs(z) / 100, 2, "en")) * 100);
  const upright = (zs, x, cls, from) => {
    const ys = zs.map(Y); d.push(line([x, ys[0] + 1.5], [x, ys.at(-1) - 1.5], cls, L.dim));
    ys.forEach((y, i) => { d.push(line([from, y], [x + 1.5, y], "dim-ext", L.dim), line([x - 0.9, y + 0.9], [x + 0.9, y - 0.9], "dim-tick", L.tick)); if (!i) return;
      const len = said(zs[i]) - said(zs[i - 1]), h = ys[i - 1] - y, w = textW(cm(len), 2.5), out2 = h < w + 0.2, last = i === ys.length - 1;
      const yy = !out2 ? (y + ys[i - 1]) / 2 : i === 1 ? ys[0] + 1.8 + w / 2 : last ? y - 1.8 - w / 2 : (y + ys[i - 1]) / 2, xx = out2 && i !== 1 && !last ? x - 3.4 : x - 0.8;
      d.push(`<text class="dim-text" transform="translate(${n3(xx)} ${n3(yy)}) rotate(-90)" font-size="2.5" text-anchor="middle" fill="#000"${halo(0.6)}>${cm(len)}</text>`); });
  };
  if (chain.length > 1) { const x = xr + 4; if (chain.length > 2) upright(chain, x, "dim-levels", xr - 3); upright([chain[0], chain.at(-1)], x + (chain.length > 2 ? 7.5 : 0), "dim-overall", chain.length > 2 ? x + 1.5 : xr - 3); }
  // ---- the grid lines: their distances, their bubbles in one row under the drawing
  if (axes.length) {
    const yb = Y(bottom) + 7, R = 3.5, xs = axes.map(a => X(a.s)), a = [`<g class="axes">`];
    axes.forEach((ax, i) => { a.push(line([xs[i], yb + 6], [xs[i], ax.top != null ? Y(ax.top) : Y(ax.from)], "axis-line", L.axis, ` stroke-dasharray="8 1.2 0.6 1.2"`), `<circle class="axis-bubble" cx="${n3(xs[i])}" cy="${n3(yb + 6 + R)}" r="${R}" fill="#fff" stroke-width="0.25"/>`, text(xs[i], yb + 7.1 + R, ax.name, 3, ` class="axis-name" text-anchor="middle" fill="#000" stroke="none"`)); });
    out.push(a.join("") + `</g>`);
    if (axes.length > 1) {
      d.push(line([xs[0] - 1.5, yb], [xs.at(-1) + 1.5, yb], "dim-walls", L.dim));
      xs.forEach((x, i) => { d.push(line([x - 0.9, yb + 0.9], [x + 0.9, yb - 0.9], "dim-tick", L.tick)); if (i) d.push(text((x + xs[i - 1]) / 2, yb - 0.8, cm(Math.round(axes[i].s) - Math.round(axes[i - 1].s)), 2.5, ` class="dim-text" text-anchor="middle" fill="#000"${halo(0.6)}`)); });
    }
  }
  out.push(d.join("") + `</g>`);
  // ---- its name under it
  const ty = Y(bottom) + (axes.length ? 28 : 12), tx = (X(box.lo[0]) + X(box.hi[0])) / 2, tw = textW(title, 5) * 1.1;
  out.push(`<g class="drawing-title" fill="#000" stroke="none">` + text(tx - 2, ty, title, 5, ` class="drawing-name" text-anchor="middle" font-weight="700"`) + line([tx - 2 - tw / 2, ty + 1.4], [tx - 2 + tw / 2, ty + 1.4], "drawing-underline", 0.7, ` stroke="#000"`) + text(tx + 1 + tw / 2, ty, `${T.sc}: 1/${n3(scale)}`, 3, ` class="drawing-scale"`) + `</g>`);
}
// where the drawing stands on its paper; pads: mm left, right, above, below the box (all a sheet adds round it)
const PAD = { l: 36.5, r: 26, t: 6 };
function place(box, paper, scale, below) {
  const A = area(paper), size = (sc) => [(box.hi[0] - box.lo[0]) * 10 / sc + PAD.l + PAD.r, (box.hi[1] - box.lo[1]) * 10 / sc + PAD.t + below], k = 10 / scale, [w, h] = size(scale);
  const x0 = (A.x0 + A.x1 - w) / 2 + PAD.l, y1 = (A.y0 + A.y1 + h) / 2 - below;
  return { k, X: (s) => x0 + (s - box.lo[0]) * k, Y: (t) => y1 - (t - box.lo[1]) * k, fit: suggestFit(size, scale, paper) };
}
// the grid lines a sheet shows: those that run towards the reader (an elevation) or cross the cut, left to right
function axesOn(scene, view, at) {
  const out = [];
  for (const a of gridAxes(scene)) {
    const [p, q] = turn(view, [[...a.p.slice(0, 2), 0], [...a.end.slice(0, 2), 0]]), dd = q[2] - p[2];
    if (Math.abs(dd) < 1e-6 || Math.abs(q[0] - p[0]) > Math.abs(dd)) continue;
    const s = p[0] + (q[0] - p[0]) * ((at ?? p[2]) - p[2]) / dd;
    if (Math.abs(q[0] - p[0]) > 1 && at == null) continue;
    out.push({ name: a.name, s });
  }
  return out.sort((x, y) => x.s - y.s).filter((x, i, l) => !i || x.s - l[i - 1].s > 1);
}
// trees and bushes: their crowns' outline only, behind and beside the house
function treeOutlines(scene, view, hid, box) {
  const by = new Map(), out = [];
  for (const o of scene.objects) { const pl = o.kind === "plant" ? o : SC.ancestors(scene, o).find(a => a.kind === "plant"); if (!pl || !o.mesh?.v.length || pl.hidden || hid(pl) || SC.storeyOf(scene, pl)) continue; by.set(pl.id, [...(by.get(pl.id) || []), ...turn(view, worldOf(o))]); }
  for (const P of by.values()) {
    const h = hull(P.map(p => [p[0], p[1]])), b = box2(h); if (b.lo[0] < box.lo[0] - 1 || b.hi[0] > box.hi[0] + 1) continue;
    out.push({ loop: h, d: M.maxOf(P.map(p => p[2])) });
  }
  return out;
}
export function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
const finish = (F, out) => F.head + "\n" + unhalo(out.join("\n")) + "\n" + F.foot;
export const markText = (S, marks, things, view, sees) => {
  if (!(marks instanceof Map)) return "";
  const out = [], done = new Set();
  for (const t of things) {
    const m = marks.get(t.owner.id); if (!m || done.has(t.owner.id)) continue;
    const P = things.filter(x => x.owner === t.owner).flatMap(x => turn(view, x.W)), b = M.bounds(P), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2]; done.add(t.owner.id);
    // (its middle behind a railing or a tree: another place in it that is seen, the upper part first)
    const w = b.hi[0] - b.lo[0], h = b.hi[1] - b.lo[1], at = w > 20 && [[0, 0], [0, 0.2], [0, 0.3], [-0.22, 0], [0.22, 0], [-0.22, 0.25], [0.22, 0.25], [0, -0.25], [-0.22, -0.25], [0.22, -0.25]].map(([i, j]) => [c[0] + i * w, c[1] + j * h]).find(q => [[0, 0], [-10, 0], [10, 0], [0, 8], [0, -8]].every(([i, j]) => sees([q[0] + i, q[1] + j], b)));
    if (at) out.push(text(S.X(at[0]), S.Y(at[1]) + 0.9, m, 2.5, ` class="opening-mark" text-anchor="middle" font-weight="600" fill="#000"${halo(0.8)}`));
  }
  return out.join("");
};

// ---------- the elevation ----------
function* elevation(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang], scale = Math.max(1, Number(opts.scale) || 100), paper = paperOf(opts.paper), dir = ["N", "S", "E", "W"].includes(opts.dir) ? opts.dir : "S";
  const view = { ...viewTo(facing(scene, dir)), cell: Math.min(2, scale / 100), fine: 0.032 * scale }, hid = opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []);
  const things = yield* model(scene, opts, false), title = T[dir], out = [];
  if (!things.length) { const F = frame({ paper, kind: "elevation", lang, project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale } }); opts.onWarn?.([{ type: "empty" }]); return finish(F, [""]); }
  // the ground a metre in front of the wall that stands nearest the reader
  const g = groundOf(scene, (o) => o.hidden || hid.has(o.id)), b = buildingBox(scene) || M.bounds(things.flatMap(t => t.W)), corners = [0, 1, 2, 3].map(i => [i & 1 ? b.hi[0] : b.lo[0], i & 2 ? b.hi[1] : b.lo[1], 0]), dFront = M.maxOf(turn(view, corners).map(p => p[2])) + 100;
  const groundAt = (s) => { const x = view.h[0] * s + view.n[0] * dFront, y = view.h[1] * s + view.n[1] * dFront; return g(x, y); };
  const sBox = turn(view, corners).map(p => p[0]), gz = groundAt((M.minOf(sBox) + M.maxOf(sBox)) / 2) ?? 0, floor = (s) => groundAt(s) ?? gz;
  const R = yield* sight(things, view, { floor });
  const box = { lo: [Infinity, Infinity], hi: [-Infinity, -Infinity] };
  for (const q of R.segs) for (const p of [q.a, q.b]) for (const i of [0, 1]) { box.lo[i] = Math.min(box.lo[i], p[i]); box.hi[i] = Math.max(box.hi[i], p[i]); }
  if (!R.segs.length) { box.lo = R.box.lo; box.hi = R.box.hi; }
  // the ground line runs on a little to both sides
  const kk = 10 / scale, over = 8 / kk, prof = []; for (let i = 0, n = 60; i <= n; i++) { const s = box.lo[0] - over + (box.hi[0] - box.lo[0] + 2 * over) * i / n; prof.push([s, floor(s)]); }
  box.lo[1] = Math.min(...prof.map(p => p[1]));
  const axes = axesOn(scene, view), S = place(box, paper, scale, axes.length ? 32 : 16), P = pieces(S, S.k, scale), { L } = P;
  axes.forEach(a => { a.from = floor(a.s); });
  if (opts.trees) {
    const tb = { lo: [box.lo[0] - over, 0], hi: [box.hi[0] + over, 0] };
    for (const t of treeOutlines(scene, view, (o) => hid.has(o.id), tb)) out.push(`<path class="plant" d="M${t.loop.map(p => `${n3(S.X(p[0]))} ${n3(Math.min(S.Y(p[1]), S.Y(floor(p[0]))))}`).join("L")}Z" stroke-width="${L.detail}"/>`);
  }
  out.push(P.seen(R.segs), `<path class="ground" d="M${prof.map(p => `${n3(S.X(p[0]))} ${n3(S.Y(p[1]))}`).join("L")}" stroke-width="${L.ground}"/>`);
  out.push(markText(S, opts.marks, things, view, (c, q) => { const z = R.zAt(c[0], c[1]); return z > BACK && z < 1e7 && z <= q.hi[2] + 5 && z >= q.lo[2] - 5; }));
  const levels = levelsOf(scene, T, things, false).filter(l => l.z > box.lo[1] - 1), ends = [box.lo[0] - over * 0.6, box.hi[0] + over * 0.6].map(s => ({ s, z: floor(s) }));
  // (from the ground written beside it)
  const chain = [ends[1].z, ...levels.map(l => l.z)].sort((x, y) => x - y).filter((z, i, l) => !i || z - l[i - 1] > 12);
  dress({ scene, T, lang, k: S.k, scale, S, P, levels, box, ground: ends, axes, title, chain, out, bottom: box.lo[1] });
  opts.onWarn?.(S.fit ? [{ type: "fit", suggest: S.fit }] : []);
  const F = frame({ paper, kind: "elevation", lang, title: opts.title || scene?.doc?.project?.name || "", k: S.k, ox: S.X(0), oy: S.Y(0), project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale, date: opts.date, author: opts.author, revision: opts.revision }, notes: [...T.notes, T.elev] });
  return finish(F, [`<g clip-path="url(#plan-area)">`, ...out, `</g>`]);
}

// ---------- the section ----------
// what each cut thing is filled with, and in which order (the last lies on top): soil under all, concrete over all
const ORDER = ["toprak", "blokaj", "grobeton", "sap", "yalitim", "siva", "cati", "ahsap", "diger", "tugla", "gazbeton", "bims", "betonarme"];
const LAYER_MAT = { screed: "sap", floor: "sap", tread: "sap", grobeton: "grobeton", blokaj: "blokaj", xps: "yalitim", render: "siva", wallplaster: "siva", plaster: "siva", tiles: "siva", plinth: "siva" };
const WALL_MAT = { gazbeton: "gazbeton", tugla_yatay: "tugla", tugla_dolu: "tugla", bims: "bims", briket: "bims", betonarme: "betonarme" };
function cutMat(t) {
  const { o, cat, owner } = t;
  if (o.kind === "layer") return LAYER_MAT[o.part] || "";
  if (cat === "furniture" || cat === "openings" || owner.kind === "railing" || o.kind === "railing") return "open";
  if (o.kind === "wall") return WALL_MAT[o.recipe?.params?.material] || (o.recipe?.type === "wall" ? "gazbeton" : "diger");
  if (["column", "beam", "slab", "foundation", "stairs", "lintel"].includes(o.kind)) return "betonarme";
  if (o.kind === "roofpart") return o.part === "gablewall" ? "gazbeton" : o.part === "insulation" ? "yalitim" : ["gutter", "downpipe", "ridgecap"].includes(o.part) ? "cati" : "ahsap";
  if (o.kind === "roof") return "cati";
  if (cat === "site") return "betonarme";
  return "diger";
}
export const sectionTitle = (name, lang = "tr") => WORDS[lang === "en" ? "en" : "tr"].section.replaceAll("{n}", name);
export const elevationTitle = (dir, lang = "tr") => WORDS[lang === "en" ? "en" : "tr"][dir];
function hatches(scale, w) {
  const s = scale <= 50 ? 1.6 : scale <= 100 ? 1.2 : 1, c = scale <= 50 ? 2 : 1.6, bg = (a, b = a) => `<rect width="${a}" height="${b}" fill="#fff" stroke="none"/>`, ln = (x1, y1, x2, y2) => `<line x1="${n3(x1)}" y1="${n3(y1)}" x2="${n3(x2)}" y2="${n3(y2)}" stroke="#000" stroke-width="${w}"/>`, dot = (x, y, r) => `<circle cx="${n3(x)}" cy="${n3(y)}" r="${r}" fill="#000" stroke="none"/>`;
  const pat = (id, a, b, body, rot = 0) => `<pattern id="hatch-${id}" patternUnits="userSpaceOnUse" width="${a}" height="${b}"${rot ? ` patternTransform="rotate(${rot})"` : ""}>${bg(a, b)}${body}</pattern>`;
  return pat("tugla", s, s, ln(0, s / 2, s, s / 2), 45) + pat("gazbeton", s, s, dot(s / 2, s / 2, 0.14)) + pat("bims", c, c, ln(0, c / 2, c, c / 2) + ln(c / 2, 0, c / 2, c), 45) +
    pat("yalitim", 1.2, 1.2, ln(0, 1.2, 0.6, 0) + ln(0.6, 0, 1.2, 1.2)) + pat("sap", 0.9, 0.9, dot(0.25, 0.25, 0.09) + dot(0.7, 0.7, 0.09)) +
    pat("grobeton", 2.4, 2.4, dot(0.5, 0.6, 0.12) + dot(1.7, 1.9, 0.12) + `<path d="M1.4 0.5l0.5 0l-0.25 0.45Z" stroke="#000" stroke-width="${w}"/>`) + pat("blokaj", 1.6, 1.6, `<circle cx="0.5" cy="0.55" r="0.42" stroke="#000" stroke-width="${w}"/><circle cx="1.25" cy="1.2" r="0.32" stroke="#000" stroke-width="${w}"/>`) +
    // earth: short strokes in threes, each group turned against the next
    pat("toprak", 6, 6, [0, 0.7, 1.4].map(d => ln(0.4 + d, 2.6, 2 + d, 1) + ln(3.4, 3.8 + d, 5, 5.4 + d - 0.0)).join(""));
}
const FILL = { betonarme: "#000", diger: "#555", siva: "#fff", cati: "#fff", ahsap: "#fff" };
const fillOf = (m) => FILL[m] || `url(#hatch-${m})`;
function* section(scene, opts = {}) {
  const lang = opts.lang === "en" ? "en" : "tr", T = WORDS[lang], scale = Math.max(1, Number(opts.scale) || 100), paper = paperOf(opts.paper), sec = opts.section || {}, L2 = Math.hypot(...(sec.n || [0, -1]));
  const n = [sec.n ? sec.n[0] / L2 : 0, sec.n ? sec.n[1] / L2 : -1, 0], p = sec.p || [0, 0], at = p[0] * n[0] + p[1] * n[1], view = { ...viewTo(n), at, cell: Math.min(2, scale / 100), fine: 0.032 * scale };
  const name = String(sec.name || "A"), title = sectionTitle(name, lang), hid = opts.hiddenIds instanceof Set ? opts.hiddenIds : new Set(opts.hiddenIds || []), out = [];
  const all = yield* model(scene, opts, true), fine = scale <= 50;
  // ---- what the plane goes through
  const cuts = [], things = [];
  let j = 0;
  for (const t of all) {
    if (++j % 40 === 0) yield 0;
    const P = turn(view, t.W), b = M.bounds(P);
    if (b.lo[2] >= at - 1e-6) continue;
    const mat = b.hi[2] > at + 1e-6 ? cutMat(t) : "";
    if (mat) {
      const loops = sliceMesh({ v: P, f: t.f }, null, at).filter(l => !l.open);
      if (loops.length) cuts.push({ t, mat, loops });
    }
    // (a lintel is in its wall: only its own cut is drawn)
    if (t.o.kind !== "lintel") things.push(t);
  }
  const building = cuts.filter(c => !["open"].includes(c.mat) && c.t.cat !== "site");
  if (!all.length || !building.length && !things.length) { opts.onWarn?.([{ type: "empty" }]); const F = frame({ paper, kind: "section", lang, project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale } }); return finish(F, [""]); }
  // ---- the ground on the cut: outside it is the terrain; under the house the fill starts beneath the lowest floor
  const g = groundOf(scene, (o) => o.hidden || hid.has(o.id)), at3 = (s) => [view.h[0] * s + n[0] * at, view.h[1] * s + n[1] * at], bb = buildingBox(scene, new Set(["structure", "walls", "stairs"])), sB = bb ? turn(view, [0, 1, 2, 3].map(i => [i & 1 ? bb.hi[0] : bb.lo[0], i & 2 ? bb.hi[1] : bb.lo[1], 0])).map(q => q[0]) : [0, 100];
  const sLo = M.minOf(sB), sHi = M.maxOf(sB), base = g(...at3((sLo + sHi) / 2)) ?? 0, terrain = (s) => g(...at3(s)) ?? base;
  const floors = cuts.filter(c => c.t.o.kind === "slab" || (c.t.o.kind === "layer" && ["screed", "floor", "grobeton", "blokaj", "xps"].includes(c.t.o.part)));
  const spanAt = (loops, s) => { const z = []; for (const l of loops) l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if ((a[0] <= s) !== (b[0] <= s)) z.push(a[1] + (s - a[0]) / (b[0] - a[0]) * (b[1] - a[1])); }); return z.sort((x, y) => x - y); };
  // the lowest floor over a place (a footing's lean concrete is no floor: it lies under one)
  const under = (s) => { let z = Infinity; for (const c of floors) { if (c.t.o.part === "grobeton" && !c.t.o.parent) continue; const q = spanAt(c.loops, s); if (q.length) z = Math.min(z, q[0]); } return z; };
  const earthTop = (s) => { const t = terrain(s), u = s > sLo && s < sHi ? under(s) : Infinity; return Math.min(t, u < t + 60 ? u : t); };
  const R = yield* sight(things, view, { cuts, floor: (s) => (s > sLo + 1 && s < sHi - 1 ? -Infinity : terrain(s)) });
  const box = { lo: [Infinity, Infinity], hi: [-Infinity, -Infinity] }, grow = (q) => { for (const i of [0, 1]) { box.lo[i] = Math.min(box.lo[i], q[i]); box.hi[i] = Math.max(box.hi[i], q[i]); } };
  for (const q of R.segs) { grow(q.a); grow(q.b); } for (const c of building) for (const l of c.loops) l.forEach(grow);
  const kk = 10 / scale, over = 8 / kk, low = Math.min(box.lo[1], terrain(box.lo[0] - over), terrain(box.hi[0] + over)), earthLo = low - 4 / kk;
  box.lo[1] = earthLo;
  const axes = axesOn(scene, view, at), S = place(box, paper, scale, axes.length ? 32 : 16), P = pieces(S, S.k, scale), { L } = P, { X, Y } = S;
  axes.forEach(a => { a.top = box.hi[1] + 3 / kk; });
  const d = (loops) => loops.map(l => "M" + l.map(q => `${n3(X(q[0]))} ${n3(Y(q[1]))}`).join("L") + "Z").join("");
  // ---- behind the cut, then the earth, then the cut itself, one material after the other
  out.push(P.seen(R.segs));
  const step = 5, tops = [], line = []; for (let s = box.lo[0] - over; s <= box.hi[0] + over + 0.01; s += step) tops.push([s, earthTop(s)]);
  const thinned = tops.filter((q, i) => !i || i === tops.length - 1 || Math.abs((tops[i - 1][1] + tops[i + 1][1]) / 2 - q[1]) > 0.05);
  out.push(`<path class="earth" data-mat="toprak" d="${d([[...thinned, [box.hi[0] + over, earthLo], [box.lo[0] - over, earthLo]]])}" fill="url(#hatch-toprak)" stroke="none"/>`);
  for (const side of [tops.filter(q => q[0] <= sLo), tops.filter(q => q[0] >= sHi)]) if (side.length > 1) line.push(side.map(q => [q[0], terrain(q[0])]));
  const used = new Set(["toprak"]), body = [`<g class="cut" stroke-linejoin="miter">`];
  // (the line stands outside the fill: beside solid black a hair is enough, or a 12 cm slab would read as 20)
  const penOf = (m, t) => (["betonarme", "diger"].includes(m) ? 0.1 : ["tugla", "gazbeton", "bims"].includes(m) ? L.cut * 0.7 : m === "cati" && t.o.kind === "roof" ? L.outline : m === "siva" ? L.detail : L.axis);
  for (const m of ORDER) {
    const list = cuts.filter(c => c.mat === m && (fine || m !== "siva" || c.t.o.part === "plinth")); if (!list.length) continue;
    if (WORDS.tr.mats[m]) used.add(m);
    // outlines first, then the fills: pieces of one material read as one body, as they are cast or laid
    for (const c of list) body.push(`<path class="poche-edge" d="${d(c.loops)}" stroke-width="${n3(2 * penOf(m, c.t))}"/>`);
    for (const c of list) body.push(`<path class="poche" data-kind="${esc(c.t.o.kind)}" data-mat="${m}" d="${d(c.loops)}" fill="${fillOf(m)}" fill-rule="evenodd" stroke="none"/>`);
  }
  // doors, windows, furniture the plane goes through: their own profile, open
  for (const c of cuts) if (c.mat === "open") body.push(`<path class="cut-line" d="${d(c.loops)}" fill="#fff" fill-rule="evenodd" stroke-width="${c.t.cat === "furniture" ? L.detail : L.thin}"/>`);
  out.push(body.join("") + `</g>`, line.map(l => `<path class="ground" d="M${l.map(q => `${n3(X(q[0]))} ${n3(Y(q[1]))}`).join("L")}" stroke-width="${L.ground}"/>`).join(""));
  // ---- the rooms cut, by name, with their clear height
  const names = [];
  for (const st of storeysOf(scene)) for (const r of roomsOf(scene, st.id, (o) => o.hidden || hid.has(o.id))) {
    // where the cut runs through the room: the longest stretch
    const xs = []; for (const l of r.loops) l.forEach((a, i) => { const b = l[(i + 1) % l.length], da = a[0] * n[0] + a[1] * n[1] - at, db = b[0] * n[0] + b[1] * n[1] - at; if ((da < 0) !== (db < 0)) { const t = da / (da - db); xs.push((a[0] + (b[0] - a[0]) * t) * view.h[0] + (a[1] + (b[1] - a[1]) * t) * view.h[1]); } });
    xs.sort((a, b) => a - b); let best = null; for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
    if (!best || best[1] - best[0] < 40) continue;
    const F = finishedLevel(scene, st), H = (Number(st.height ?? st.recipe?.params?.height) || 300) + 5, hs = []; let s = (best[0] + best[1]) / 2, h = 0;
    // the height most of the room has on the cut; beside a stairwell that is the storey's, not the shaft's
    for (const q of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) { const x = best[0] + (best[1] - best[0]) * q; let z = F + 2; while (z < F + 1000 && !R.cutAt(x, z)) z += 1; if (z < F + 1000 && z > F + 150) hs.push({ x, h: z - F }); }
    const votes = (q) => hs.filter(o => Math.abs(o.h - q.h) < 4).length + (q.h < H ? 10 : 0), win = hs.slice().sort((a, b) => votes(b) - votes(a))[0];
    if (win) { h = win.h; if (h < H) s = win.x; }
    // (what is written is the room's own clear height, the room list's: the cut may run through a stair or a beam)
    const ro = scene.objects.find(o => o.id === r.id), clear = h ? roomClear(scene, ro).height : 0;
    names.push({ s, z: F + Math.min(h || 250, H) * 0.58, name: r.name, h: clear, w: (best[1] - best[0]) * kk });
  }
  out.push(`<g class="rooms" fill="#000" stroke="none" text-anchor="middle">` + names.map(r => { const f = Math.max(0.6, Math.min(1, (r.w - 1) / Math.max(textW(r.name, 3.2) * 1.08, 10))); const w = Math.max(textW(r.name, 3.2 * f) * 1.08, r.h ? 12 * f : 0) + 1; return `<rect class="room-back" x="${n3(X(r.s) - w / 2)}" y="${n3(Y(r.z) - 3 * f)}" width="${n3(w)}" height="${n3((r.h ? 7.4 : 4) * f)}" fill="#fff"/>` + text(X(r.s), Y(r.z), r.name, 3.2 * f, ` class="room-name" font-weight="600"${halo(0.8)}`) + (r.h ? text(X(r.s), Y(r.z) + 3.4 * f, `${T.h} = ${dec(r.h / 100, 2, lang)}`, 2.4 * f, ` class="room-height"${halo(0.8)}`) : ""); }).join("") + `</g>`);
  const levels = levelsOf(scene, T, all, true), fnd = cuts.filter(c => c.t.o.kind === "foundation"); if (fnd.length) levels.push({ z: M.minOf(fnd.flatMap(c => c.loops.flat().map(q => q[1]))), label: T.found, kind: "found" });
  const ends = [box.lo[0] - over * 0.6, box.hi[0] + over * 0.6].map(s => ({ s, z: terrain(s) })), top = levels.filter(l => l.kind !== "str").map(l => l.z), gz = terrain(box.hi[0] + over);
  const chain = [...top, gz].sort((x, y) => x - y).filter((z, i, l) => !i || z - l[i - 1] > 12);
  dress({ scene, T, lang, k: S.k, scale, S, P, levels, box, ground: ends, axes, title, chain, out, bottom: box.lo[1] });
  opts.onWarn?.(S.fit ? [{ type: "fit", suggest: S.fit }] : []);
  const legend = ORDER.slice().reverse().filter(m => used.has(m)).map(m => ({ label: T.mats[m], sw: (x, y) => `<rect class="legend-swatch" data-mat="${m}" x="${n3(x)}" y="${n3(y)}" width="7" height="4" fill="${fillOf(m)}" stroke-width="0.25"/>` }));
  const F = frame({ paper, kind: "section", lang, defs: hatches(scale, scale <= 50 ? 0.13 : 0.1), title: opts.title || scene?.doc?.project?.name || "", k: S.k, ox: X(0), oy: Y(0), project: scene?.doc?.project, sheet: { title: opts.sheetTitle || title, no: opts.sheetNo, scale, date: opts.date, author: opts.author, revision: opts.revision }, notes: [...T.notes, T.sec], legend });
  return finish(F, [`<g clip-path="url(#plan-area)">`, ...out, `</g>`]);
}

// ---------- all at once, or a little at a time ----------
export const run = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
export const elevationSVG = Object.assign((scene, opts) => run(elevation(scene, opts)), { steps: elevation });
export const sectionSVG = Object.assign((scene, opts) => run(section(scene, opts)), { steps: section });
// a break for the page, by a message: a timer waits a whole second in a tab that is behind another (the PDF's own window)
export const breath = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
export async function paced(it, { signal, onProgress, slice = 30 } = {}) {
  for (let t = performance.now(), r = it.next(); ; r = it.next()) {
    if (r.done) return r.value;
    if (performance.now() - t < slice) continue;
    onProgress?.(r.value);
    await breath();
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    t = performance.now();
  }
}
