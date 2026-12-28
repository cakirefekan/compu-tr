// compu.tr core: reading a 2D AutoCAD plan (ASCII DXF, R12 to 2018) so that its lines can become walls.
// readDXF(text) -> { unit, guessed, scale, layers, polylines, bounds, skipped }: every curve flattened
// to a polyline of [x, y] in centimetres (z is dropped), blocks expanded, loose LINEs joined into
// chains. Arcs, circles, ellipses and bulges are cut so that a chord strays at most ~1 cm from the
// curve. Text, dimensions, hatches and 3D faces are only counted. It never throws: on odd input it
// returns what it could read. No state, no DOM.

// $INSUNITS -> [name, cm per unit]; 0 or missing is unitless
const INSUNITS = { 1: ["in", 2.54], 2: ["ft", 30.48], 3: ["mi", 160934.4], 4: ["mm", 0.1], 5: ["cm", 1], 6: ["m", 100],
  7: ["km", 1e5], 8: ["uin", 2.54e-6], 9: ["mil", 2.54e-3], 10: ["yd", 91.44], 11: ["A", 1e-8], 12: ["nm", 1e-7],
  13: ["um", 1e-4], 14: ["dm", 10] };
const BY_NAME = Object.fromEntries(Object.values(INSUNITS));
const MAX_ENTS = 200000, MAX_DEPTH = 8, TAU = Math.PI * 2;
// what we draw; anything else with a 0 code is counted in skipped
const DRAWN = new Set(["LINE", "LWPOLYLINE", "POLYLINE", "ARC", "CIRCLE", "ELLIPSE", "SPLINE", "INSERT"]);

// ---------- reading group codes ----------
// the file as [code, value] pairs; a line that is not a code is dropped to find the pairs again
function pairs(text) {
  const lines = text.split(/\r\n|\r|\n/), out = [];
  for (let i = 0; i + 1 < lines.length; ) {
    const c = lines[i].trim();
    if (!/^-?\d{1,4}$/.test(c)) { i++; continue; }
    out.push([+c, lines[i + 1].trim()]);
    i += 2;
  }
  return out;
}
// the records of each section: {type, g: [[code, value], ...]}; the header's $INSUNITS.
// A file with no SECTION at all is read as bare entities.
function sections(P) {
  const sec = { ENTITIES: [], BLOCKS: [], TABLES: [] };
  let name = "ENTITIES", cur = null, opening = false, hvar = "", insunits = 0;
  for (const [code, v] of P) {
    if (code === 0) {
      cur = null;
      if (v === "SECTION") { opening = true; name = ""; continue; }
      if (v === "ENDSEC") { name = ""; continue; }
      if (v === "EOF") break;
      if (sec[name]) sec[name].push(cur = { type: v.toUpperCase(), g: [] });
    } else if (opening && code === 2) { name = v.toUpperCase(); opening = false; }
    else if (cur) { if (code !== 999) cur.g.push([code, v]); }
    else if (name === "HEADER") {
      if (code === 9) hvar = v.toUpperCase();
      else if (hvar === "$INSUNITS" && code === 70) insunits = parseInt(v, 10) || 0;
    }
  }
  return { sec, insunits };
}
const num = (g, code, def = 0) => { for (const [c, v] of g) if (c === code) { const x = parseFloat(v); return Number.isFinite(x) ? x : def; } return def; };
const str = (g, code, def = "") => { for (const [c, v] of g) if (c === code) return v; return def; };
const all = (g, code) => g.filter(([c]) => c === code).map(([, v]) => parseFloat(v) || 0);
// paired x/y codes in order (10/20 control points, 11/21 fit points)
function xyList(g, cx) {
  const out = [];
  for (const [c, v] of g) {
    if (c === cx) out.push([parseFloat(v) || 0, 0]);
    else if (c === cx + 10 && out.length) out[out.length - 1][1] = parseFloat(v) || 0;
  }
  return out;
}
// entities with POLYLINE's VERTEX records gathered under it (until SEQEND)
function gather(recs) {
  const out = [];
  let poly = null;
  for (const r of recs) {
    if (r.type === "VERTEX" && poly) { poly.verts.push(r); continue; }
    if (r.type === "SEQEND") { poly = null; continue; }
    poly = null;
    if (r.type === "POLYLINE") { r.verts = []; poly = r; }
    out.push(r);
  }
  return out;
}
// the LAYER table: name -> {off}; frozen (70 & 1) or a negative colour (62) counts as off
function layerTable(recs) {
  const T = new Map();
  for (const r of recs) if (r.type === "LAYER") {
    const name = str(r.g, 2);
    if (name) T.set(name, { off: (num(r.g, 70) & 1) === 1 || num(r.g, 62, 7) < 0 });
  }
  return T;
}
// BLOCKS: name -> {base, ents}
function blockTable(recs) {
  const B = new Map();
  let cur = null;
  for (const r of recs) {
    if (r.type === "BLOCK") { cur = { name: str(r.g, 2), base: [num(r.g, 10), num(r.g, 20)], recs: [] }; continue; }
    if (r.type === "ENDBLK") { if (cur && cur.name) B.set(cur.name, { base: cur.base, ents: gather(cur.recs) }); cur = null; continue; }
    if (cur) cur.recs.push(r);
  }
  return B;
}

// ---------- 2D affine maps: [a, b, c, d, e, f] takes (x, y) to (a x + c y + e, b x + d y + f) ----------
const ID = [1, 0, 0, 1, 0, 0];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
// A after B
const compose = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const MIRROR = [-1, 0, 0, 1, 0, 0];
// an entity drawn with its extrusion along -Z (a mirrored arc, a flipped block) has its x reversed
const ocs = (g) => (num(g, 230, 1) < 0 ? MIRROR : ID);

// ---------- curves to points ----------
// pieces for a sweep on radius r so that the chord strays at most tol; a full turn 8..128
function pieces(r, sweep, tol, full) {
  const s = Math.abs(sweep);
  const step = r > tol ? 2 * Math.acos(1 - tol / r) : Math.PI / 2;
  let n = Math.ceil(s / Math.max(step, 1e-6));
  n = Math.max(n, Math.ceil(8 * s / TAU), full ? 8 : 1);
  return Math.min(n, 128);
}
function arcPts(cx, cy, r, a0, sweep, tol, full) {
  const n = pieces(r, sweep, tol, full), out = [];
  for (let i = 0; i <= (full ? n - 1 : n); i++) {
    const a = a0 + sweep * i / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}
// the arc a bulge (tan of a quarter of the included angle; > 0 counter-clockwise) puts between p and q,
// without p, with q
function bulgePts(p, q, b, tol) {
  const dx = q[0] - p[0], dy = q[1] - p[1], c = Math.hypot(dx, dy);
  if (!c || Math.abs(b) < 1e-9) return [q];
  const th = 4 * Math.atan(b), r = Math.abs(c / (2 * Math.sin(th / 2)));
  const d = (c / 2) / Math.tan(th / 2), cx = (p[0] + q[0]) / 2 - dy / c * d, cy = (p[1] + q[1]) / 2 + dx / c * d;
  const pts = arcPts(cx, cy, r, Math.atan2(p[1] - cy, p[0] - cx), th, tol, false);
  pts[pts.length - 1] = q.slice();
  return pts.slice(1);
}
// vertices [x, y, bulge] -> points; a closed ring's last bulge runs back to the start
function bulged(vs, closed, tol) {
  if (!vs.length) return [];
  const out = [[vs[0][0], vs[0][1]]];
  const n = closed ? vs.length : vs.length - 1;
  for (let i = 0; i < n; i++) {
    const a = vs[i], b = vs[(i + 1) % vs.length];
    out.push(...bulgePts([a[0], a[1]], [b[0], b[1]], a[2] || 0, tol));
  }
  if (closed && out.length > 1) out.pop();
  return out;
}
// a B-spline from its control points and knots (weights if rational), sampled; null if the knots do not fit
function bspline(ctrl, knots, w, p, closed) {
  const n = ctrl.length;
  if (p < 1 || n <= p || knots.length !== n + p + 1) return null;
  const t0 = knots[p], t1 = knots[n];
  if (!(t1 > t0)) return null;
  const W = w.length === n ? w : null, m = Math.min(2000, Math.max(n, (n - p) * 8 * Math.max(1, p - 1)));
  const out = [];
  for (let i = 0; i <= m; i++) {
    const u = t0 + (t1 - t0) * i / m;
    let s = p;
    while (s < n - 1 && knots[s + 1] <= u) s++;
    const d = [];
    for (let j = 0; j <= p; j++) { const c = ctrl[s - p + j], wt = W ? W[s - p + j] || 1 : 1; d.push([c[0] * wt, c[1] * wt, wt]); }
    for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) {
      const lo = knots[s - p + j], hi = knots[s + 1 + j - r], al = hi > lo ? (u - lo) / (hi - lo) : 0;
      d[j] = [0, 1, 2].map(k => (1 - al) * d[j - 1][k] + al * d[j][k]);
    }
    const h = d[p][2] || 1;
    out.push([d[p][0] / h, d[p][1] / h]);
  }
  if (closed && out.length > 2) out.pop();
  return out;
}

// ---------- entities to raw paths (drawing units, world plan) ----------
// st: {blocks, layers, tol, out, skipped, ents, segs}; xf: {m, s (largest scale so far)}; lay: the layer
// that entities on "0" take inside a block
function draw(st, e, xf, depth, lay) {
  if (++st.ents > MAX_ENTS) { st.truncated = true; return; }
  const g = e.g, type = e.type;
  if (num(g, 67) === 1) { st.skipped.PAPERSPACE = (st.skipped.PAPERSPACE || 0) + 1; return; }
  if (!DRAWN.has(type)) { st.skipped[type] = (st.skipped[type] || 0) + 1; return; }
  let layer = str(g, 8, "0");
  if (layer === "0" && lay) layer = lay;
  const tol = st.tol / xf.s;
  const emit = (pts, closed, m = xf.m) => {
    if (pts.length < 2) return;
    st.out.push({ layer, type, pts: pts.map(p => apply(m, p)), closed: !!closed });
  };
  switch (type) {
    case "LINE": {
      const a = apply(xf.m, [num(g, 10), num(g, 20)]), b = apply(xf.m, [num(g, 11), num(g, 21)]);
      st.segs.push({ layer, a, b });
      return;
    }
    case "LWPOLYLINE": {
      const vs = [];
      for (const [c, v] of g) {
        if (c === 10) vs.push([parseFloat(v) || 0, 0, 0]);
        else if (c === 20 && vs.length) vs[vs.length - 1][1] = parseFloat(v) || 0;
        else if (c === 42 && vs.length) vs[vs.length - 1][2] = parseFloat(v) || 0;
      }
      const closed = (num(g, 70) & 1) === 1;
      return emit(bulged(vs, closed, tol), closed, compose(xf.m, ocs(g)));
    }
    case "POLYLINE": {
      const f = num(g, 70);
      if (f & (16 | 64)) { st.skipped.PMESH = (st.skipped.PMESH || 0) + 1; return; }
      // skip the frame of a spline-fit polyline (16) and polyface face records (128)
      const vs = (e.verts || []).filter(v => !(num(v.g, 70) & (16 | 128))).map(v => [num(v.g, 10), num(v.g, 20), num(v.g, 42)]);
      const closed = (f & 1) === 1;
      return emit(bulged(vs, closed, tol), closed, f & 8 ? xf.m : compose(xf.m, ocs(g)));
    }
    case "CIRCLE": case "ARC": {
      const r = Math.abs(num(g, 40));
      if (!r) return;
      const full = type === "CIRCLE";
      let a0 = 0, sw = TAU;
      if (!full) {
        a0 = num(g, 50) * Math.PI / 180;
        sw = ((num(g, 51) * Math.PI / 180 - a0) % TAU + TAU) % TAU || TAU;
      }
      return emit(arcPts(num(g, 10), num(g, 20), r, a0, sw, tol, full), full, compose(xf.m, ocs(g)));
    }
    case "ELLIPSE": {
      const cx = num(g, 10), cy = num(g, 20), mx = num(g, 11), my = num(g, 21), k = num(g, 40, 1);
      const R = Math.hypot(mx, my);
      if (!R) return;
      const sgn = num(g, 230, 1) < 0 ? -1 : 1, nx = -my * k * sgn, ny = mx * k * sgn;
      const t0 = num(g, 41, 0);
      let sw = num(g, 42, TAU) - t0;
      sw = ((sw % TAU) + TAU) % TAU;
      const full = sw < 1e-9 || Math.abs(sw - TAU) < 1e-9;
      if (full) sw = TAU;
      const n = pieces(R * Math.max(1, k), sw, tol, full), pts = [];
      for (let i = 0; i <= (full ? n - 1 : n); i++) {
        const t = t0 + sw * i / n, c = Math.cos(t), s = Math.sin(t);
        pts.push([cx + c * mx + s * nx, cy + c * my + s * ny]);
      }
      return emit(pts, full);
    }
    case "SPLINE": {
      const closed = (num(g, 70) & 1) === 1, fit = xyList(g, 11);
      let pts = fit.length >= 2 ? fit : null;
      if (!pts) {
        const ctrl = xyList(g, 10);
        pts = bspline(ctrl, all(g, 40), all(g, 41), num(g, 71, 3), closed) || ctrl;
      }
      return emit(pts, closed);
    }
    case "INSERT": {
      const blk = st.blocks.get(str(g, 2));
      if (!blk) { st.skipped.INSERT = (st.skipped.INSERT || 0) + 1; return; }
      if (depth >= MAX_DEPTH) { st.skipped.DEEP = (st.skipped.DEEP || 0) + 1; return; }
      const sx = num(g, 41, 1) || 1, sy = num(g, 42, 1) || 1, r = num(g, 50) * Math.PI / 180;
      const cs = Math.cos(r), sn = Math.sin(r), ix = num(g, 10), iy = num(g, 20);
      const cols = Math.max(1, Math.min(1000, num(g, 70, 1) | 0)), rows = Math.max(1, Math.min(1000, num(g, 71, 1) | 0));
      const dc = num(g, 44), dr = num(g, 45), [bx, by] = blk.base;
      const a = cs * sx, b = sn * sx, c = -sn * sy, d = cs * sy, base = compose(xf.m, ocs(g));
      const s = xf.s * Math.max(Math.abs(sx), Math.abs(sy));
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        // MINSERT: the copies step along the block's turned axes
        const px = ix + cs * col * dc - sn * row * dr, py = iy + sn * col * dc + cs * row * dr;
        const m = compose(base, [a, b, c, d, px - (a * bx + c * by), py - (b * bx + d * by)]);
        for (const child of blk.ents) {
          if (st.ents > MAX_ENTS) { st.truncated = true; return; }
          draw(st, child, { m, s }, depth + 1, layer);
        }
      }
      return;
    }
  }
}

// ---------- joining LINEs ----------
// segments of one layer (cm) -> chains; a chain stops where three or more lines meet, and is closed
// if it comes back to its start
function join(segs, tol) {
  const nodes = [], grid = new Map(), key = (i, j) => i + "," + j;
  const node = ([x, y]) => {
    const i = Math.floor(x / tol), j = Math.floor(y / tol);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      for (const k of grid.get(key(i + di, j + dj)) || []) if (Math.hypot(nodes[k].p[0] - x, nodes[k].p[1] - y) <= tol) return k;
    }
    const k = nodes.length;
    nodes.push({ p: [x, y], e: [] });
    const gk = key(i, j);
    if (!grid.has(gk)) grid.set(gk, []);
    grid.get(gk).push(k);
    return k;
  };
  const edges = [], seen = new Set();
  for (const s of segs) {
    const u = node(s.a), v = node(s.b), k = u < v ? u + "-" + v : v + "-" + u;
    if (u === v || seen.has(k)) continue;
    seen.add(k);
    nodes[u].e.push(edges.length); nodes[v].e.push(edges.length);
    edges.push([u, v]);
  }
  const used = new Uint8Array(edges.length), out = [];
  const walk = (start, e0) => {
    const ids = [start];
    let cur = start, e = e0;
    while (e >= 0) {
      used[e] = 1;
      cur = edges[e][0] === cur ? edges[e][1] : edges[e][0];
      ids.push(cur);
      if (nodes[cur].e.length !== 2) break;
      e = nodes[cur].e.find(x => !used[x]) ?? -1;
    }
    const closed = ids.length > 3 && ids[0] === ids[ids.length - 1];
    if (closed) ids.pop();
    out.push({ pts: ids.map(i => nodes[i].p.slice()), closed });
  };
  nodes.forEach((n, i) => { if (n.e.length !== 2) for (const e of n.e) if (!used[e]) walk(i, e); });
  edges.forEach((ed, e) => { if (!used[e]) walk(ed[0], e); });
  return out;
}

// drop repeated points; a ring drawn back to its start is closed
function tidy(p, tol) {
  const pts = [];
  for (const q of p.pts) { const l = pts[pts.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-6) pts.push(q); }
  let closed = p.closed;
  if (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) <= tol) { pts.pop(); closed = true; }
  if (closed && pts.length < 3) closed = false;
  return { ...p, pts, closed };
}
function boxOf(lists) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const pts of lists) for (const [x, y] of pts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x0 <= x1 ? { min: [x0, y0], max: [x1, y1] } : null;
}

// text -> { unit, guessed, scale, layers: [{name, count, off?}], polylines: [{layer, type, pts, closed, off?}],
//   bounds: {min, max}, skipped: {TYPE: n}, truncated? }; lengths in cm.
// opts: unit ("mm"|"cm"|"m"|"in"|"ft") forces the drawing's unit; tol: chord deviation in cm (1);
// join: how close LINE ends must be to join, in cm (0.1)
export function readDXF(text, opts = {}) {
  const res = { unit: null, guessed: false, scale: 1, layers: [], polylines: [], bounds: { min: [0, 0], max: [0, 0] }, skipped: {} };
  try {
    const src = typeof text === "string" ? text : String(text ?? "");
    if (src.startsWith("AutoCAD Binary DXF")) { res.error = "binary"; return res; }
    const { sec, insunits } = sections(pairs(src));
    const layers = layerTable(sec.TABLES), blocks = blockTable(sec.BLOCKS), ents = gather(sec.ENTITIES);
    const tolCm = opts.tol > 0 ? opts.tol : 1, joinCm = opts.join > 0 ? opts.join : 0.1;
    const run = (scale) => {
      const st = { blocks, out: [], segs: [], skipped: {}, ents: 0, tol: tolCm / scale };
      for (const e of ents) { if (st.ents > MAX_ENTS) { st.truncated = true; break; } draw(st, e, { m: ID, s: 1 }, 0, ""); }
      return st;
    };
    // the unit: forced, from the header, or guessed from the size of a building plan
    let unit = null, scale = 1, st = null;
    const forced = String(opts.unit || "").toLowerCase();
    if (BY_NAME[forced]) [unit, scale] = [forced, BY_NAME[forced]];
    else if (INSUNITS[insunits]) [unit, scale] = INSUNITS[insunits];
    else {
      st = run(1);
      const box = boxOf([...st.out.map(p => p.pts), ...st.segs.map(s => [s.a, s.b])]);
      if (box) {
        const ext = Math.max(box.max[0] - box.min[0], box.max[1] - box.min[1]);
        [unit, scale] = ext <= 300 ? ["m", 100] : ext <= 30000 ? ["cm", 1] : ["mm", 0.1];
        res.guessed = true;
        if (scale !== 1) st = null;
      }
    }
    if (!st) st = run(scale);
    res.unit = unit; res.scale = scale; res.skipped = st.skipped;
    if (st.truncated) res.truncated = true;
    const sc = (p) => [p[0] * scale, p[1] * scale];
    // the loose LINEs of each layer, joined
    const byLayer = new Map();
    for (const s of st.segs) {
      if (!byLayer.has(s.layer)) byLayer.set(s.layer, []);
      byLayer.get(s.layer).push({ a: sc(s.a), b: sc(s.b) });
    }
    const polys = st.out.map(p => ({ layer: p.layer, type: p.type, pts: p.pts.map(sc), closed: p.closed }));
    for (const [layer, segs] of byLayer) for (const c of join(segs, joinCm)) polys.push({ layer, type: "LINE", pts: c.pts, closed: c.closed });
    const count = new Map();
    for (const p0 of polys) {
      const p = tidy(p0, joinCm);
      if (p.pts.length < 2 || p.pts.some(q => !Number.isFinite(q[0]) || !Number.isFinite(q[1]))) continue;
      if (layers.get(p.layer)?.off) p.off = true;
      res.polylines.push(p);
      count.set(p.layer, (count.get(p.layer) || 0) + 1);
    }
    res.layers = [...count].map(([name, n]) => ({ name, count: n, ...(layers.get(name)?.off ? { off: true } : {}) }))
      .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
    res.bounds = boxOf(res.polylines.map(p => p.pts)) || res.bounds;
  } catch (err) {
    res.error = String(err && err.message || err);
  }
  return res;
}

// one line for the reader: "3 katman, 214 çizgi, birim: m (tahmin)"
export function dxfSummary(result, lang = "tr") {
  const r = result || {}, L = (r.layers || []).length, N = (r.polylines || []).length, tr = lang === "tr";
  if (!N) return tr ? "Okunabilir çizgi bulunamadı" : "No readable lines found";
  const unit = r.unit ? r.unit + (r.guessed ? (tr ? " (tahmin)" : " (guessed)") : "") : (tr ? "yok" : "none");
  return tr ? `${L} katman, ${N} çizgi, birim: ${unit}`
    : `${L} layer${L === 1 ? "" : "s"}, ${N} line${N === 1 ? "" : "s"}, unit: ${unit}`;
}
