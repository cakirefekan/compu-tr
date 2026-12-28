// compu.tr core: a sloped roof over any house with square corners (an L, a T, a U, a cross), as plain geometry in plan (cm).
// The roof is the highest of its wings: each wing is a rectangle that fits in the outline and cannot grow, with
// slopes up from its sides; every slope is as steep as the others. Where two wings meet at an inner corner the
// surface has a valley (dere). A plane is [a, b, c]: z = a x + b y + c. A wing: {P: planes (the lowest of them
// counts), lim: [[a, b, c]] (it stands only where a x + b y + c <= 0)}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const TOL = 0.5;   // cm: an edge this little off square still counts as square

// the direction the outline is square to: [1, 0] mostly; null: its corners are not square
export function squareTo(o) {
  let best = null;
  o.forEach((a, i) => { const d = sub(o[(i + 1) % o.length], a), l = Math.hypot(...d); if (!best || l > best.l + 1e-6) best = { l, u: [d[0] / l, d[1] / l] }; });
  for (const u of [[1, 0], best.u]) if (o.every((a, i) => { const d = sub(o[(i + 1) % o.length], a); return Math.min(Math.abs(dot(d, u)), Math.abs(d[1] * u[0] - d[0] * u[1])) < TOL; })) return u;
  return null;
}
const convex = (o) => o.every((a, i) => { const u = sub(o[(i + 1) % o.length], a), v = sub(o[(i + 2) % o.length], o[(i + 1) % o.length]); return u[0] * v[1] - u[1] * v[0] > -1e-6; });
// does a roof of this form come out right over the outline (counter-clockwise)? A flat and a shed roof always do
export const roofFits = (o, form) => form !== "gable" && form !== "hip" ? true : !!squareTo(o) || (form === "hip" && convex(o));

const inside = (o, x, y) => { let on = false; o.forEach((a, i) => { const b = o[(i + 1) % o.length]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) on = !on; }); return on; };
// the rectangles inside a square-cornered outline that cannot grow: [{x0, x1, y0, y1}], the largest first
function rects(o) {
  const line = (k) => o.map(q => q[k]).sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > TOL), X = line(0), Y = line(1);
  const has = X.slice(1).map((x, i) => Y.slice(1).map((y, j) => inside(o, (x + X[i]) / 2, (y + Y[j]) / 2)));
  const full = (i0, i1, j0, j1) => { if (i0 < 0 || j0 < 0 || i1 >= X.length || j1 >= Y.length) return false; for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) if (!has[i][j]) return false; return true; };
  const out = [];
  for (let i0 = 0; i0 < X.length - 1; i0++) for (let i1 = i0 + 1; i1 < X.length; i1++) for (let j0 = 0; j0 < Y.length - 1; j0++) for (let j1 = j0 + 1; j1 < Y.length; j1++)
    if (full(i0, i1, j0, j1) && !full(i0 - 1, i1, j0, j1) && !full(i0, i1 + 1, j0, j1) && !full(i0, i1, j0 - 1, j1) && !full(i0, i1, j0, j1 + 1)) out.push({ x0: X[i0], x1: X[i1], y0: Y[j0], y1: Y[j1] });
  return out.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0));
}
// the wings of a roof with slope k (its tangent), its top at t over the eaves. An outline whose corners are not
// square: hipped with a slope from each edge (convex), else the slopes of the box round it
export function roofWings(o, form, k, t) {
  const sq = squareTo(o);
  if (form === "hip" && !sq && convex(o)) return [{ P: o.map((a, i) => { const d = sub(o[(i + 1) % o.length], a), l = Math.hypot(...d), n = [-d[1] / l * k, d[0] / l * k]; return [n[0], n[1], t - dot(n, a)]; }), lim: [] }];
  const u = sq || [1, 0], v = [-u[1], u[0]], O = o.map(q => [dot(q, u), dot(q, v)]);
  const plane = (a, b, c) => [a * u[0] + b * v[0], a * u[1] + b * v[1], c];
  const box = (r) => ({ S: plane(0, k, t - k * r.y0), N: plane(0, -k, t + k * r.y1), W: plane(k, 0, t - k * r.x0), E: plane(-k, 0, t + k * r.x1) });
  const xs = O.map(q => q[0]), ys = O.map(q => q[1]), all = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  if (form !== "gable" && form !== "hip") return [{ P: [form === "shed" ? box(all).S : [0, 0, t]], lim: [] }];
  const list = sq ? rects(O) : [all];
  // a gable stands at a wing's end when that end is a whole side of the house; at another end the wing's roof
  // slopes down (into the wing it runs into)
  const side = (p, q) => O.some((a, i) => { const b = O[(i + 1) % O.length]; return (Math.hypot(...sub(a, p)) < 2 * TOL && Math.hypot(...sub(b, q)) < 2 * TOL) || (Math.hypot(...sub(a, q)) < 2 * TOL && Math.hypot(...sub(b, p)) < 2 * TOL); });
  return list.map(r => {
    const { S, N, W, E } = box(r);
    if (form === "hip") return { P: [S, N, W, E], lim: [] };
    const alongX = r.x1 - r.x0 >= r.y1 - r.y0;
    const lo = list.length === 1 || (alongX ? side([r.x0, r.y0], [r.x0, r.y1]) : side([r.x0, r.y0], [r.x1, r.y0])), hi = list.length === 1 || (alongX ? side([r.x1, r.y0], [r.x1, r.y1]) : side([r.x0, r.y1], [r.x1, r.y1]));
    const lim = list.length === 1 ? [] : [...(lo ? [alongX ? plane(-1, 0, r.x0 - TOL) : plane(0, -1, r.y0 - TOL)] : []), ...(hi ? [alongX ? plane(1, 0, -r.x1 - TOL) : plane(0, 1, -r.y1 - TOL)] : [])];
    return { P: alongX ? [S, N, ...(lo ? [] : [W]), ...(hi ? [] : [E])] : [W, E, ...(lo ? [] : [S]), ...(hi ? [] : [N])], lim };
  });
}

// ---------- reading the surface ----------
const val = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2];
// W: the wings -> {P: the different planes, z(q), on(q): which plane is the top there, creases, alive}
export function surface(W) {
  const P = [], put = (p) => { const i = P.findIndex(x => Math.abs(x[0] - p[0]) < 1e-9 && Math.abs(x[1] - p[1]) < 1e-9 && Math.abs(x[2] - p[2]) < 1e-6); return i >= 0 ? i : P.push(p) - 1; };
  const wings = W.map(w => ({ I: w.P.map(put), lim: w.lim || [] })), lims = wings.flatMap(w => w.lim);
  const top = (q) => {
    let z = -Infinity, i = -1;
    for (const w of wings) {
      if (w.lim.some(l => val(l, q) > 0)) continue;
      let zw = Infinity, iw = -1; for (const m of w.I) { const x = val(P[m], q); if (x < zw) { zw = x; iw = m; } }
      if (zw > z) { z = zw; i = iw; }
    }
    return { z, i };
  };
  const z = (q) => top(q).z, on = (q) => top(q).i, at = (Q, d, t) => [Q[0] + d[0] * t, Q[1] + d[1] * t];
  // along Q + t d, the stretches ok() holds on (asked in the middle between two planes' crossings): [[lo, hi], ...]
  const stretches = (starts, d, i, ok) => {
    const ts = [], cross = (p, r, Q) => { const al = (p[0] - r[0]) * d[0] + (p[1] - r[1]) * d[1]; if (Math.abs(al) > 1e-12) ts.push(-(val(p, Q) - val(r, Q)) / al); };
    for (const Q of starts) { P.forEach((p, m) => { if (m !== i) cross(P[i], p, Q); }); for (const l of lims) cross(l, [0, 0, 0], Q); }
    ts.sort((a, b) => a - b);
    const cut = ts.filter((t, n) => !n || t - ts[n - 1] > 1e-7), out = [];
    for (let n = 0; n <= cut.length; n++) {
      const lo = n ? cut[n - 1] : -Infinity, hi = n < cut.length ? cut[n] : Infinity, mid = lo === -Infinity ? (hi === Infinity ? 0 : hi - 50) : hi === Infinity ? lo + 50 : (lo + hi) / 2;
      if (!ok(mid, hi - lo)) continue;
      if (out.length && out.at(-1)[1] === lo) out.at(-1)[1] = hi; else out.push([lo, hi]);
    }
    return out;
  };
  // the stretches of Q + t d where plane i is the top, hw to either side as well: [{lo, hi, before, by}] (the
  // planes that end it at lo and at hi, -1: none)
  function alive(i, Q, d, hw = 0) {
    const n = [-d[1], d[0]], starts = hw ? [-hw, hw].map(s => at(Q, n, s)) : [Q], is = (q) => Math.abs(z(q) - val(P[i], q)) < 1e-6;
    const next = (t) => { if (!Number.isFinite(t)) return -1; for (const Q0 of starts) { const m = on(at(Q0, d, t)); if (m >= 0 && m !== i && !is(at(Q0, d, t))) return m; } return -1; };
    return stretches(starts, d, i, (t) => starts.every(Q0 => is(at(Q0, d, t)))).map(([lo, hi]) => ({ lo, hi, before: next(lo - 0.01), by: next(hi + 0.01) }));
  }
  // the lines where the surface bends: {i, j, Q, d, lo, hi, kind: "ridge" (two slopes that look away from each
  // other) | "hip" | "valley"}
  const creases = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const A = P[i][0] - P[j][0], B = P[i][1] - P[j][1], C = P[i][2] - P[j][2], l2 = A * A + B * B;
    if (l2 < 1e-12) continue;
    const l = Math.sqrt(l2), Q = [-A * C / l2, -B * C / l2], d = [-B / l, A / l], n = [A / l, B / l];
    const bend = (t, len) => {
      const q = at(Q, d, t), e = Math.min(0.01, len / 10); if (Math.abs(z(q) - val(P[i], q)) > 1e-6) return 0;
      // on the side of n plane i is the higher of the two
      const a = on(at(q, n, e)), b = on(at(q, n, -e));
      return a === j && b === i ? 1 : a === i && b === j ? -1 : 0;
    };
    const opp = Math.abs(P[i][0] + P[j][0]) + Math.abs(P[i][1] + P[j][1]) < 1e-9;
    for (const s of [1, -1]) for (const [lo, hi] of stretches([Q], d, i, (t, len) => bend(t, len) === s)) creases.push({ i, j, Q, d, lo, hi, kind: s < 0 ? "valley" : opp ? "ridge" : "hip" });
  }
  return { P, z, on, alive, creases, at };
}
// A convex piece cut into the parts each plane is the top on -> [{ring, i}]: cut along every line the surface
// bends on, all the way across, so that neighbours share their corners
export function cells(S, ring) {
  let list = [ring];
  const seen = new Set();
  for (const c of S.creases) {
    const n = [-c.d[1], c.d[0]], k0 = dot(n, c.Q), sgn = n[0] > 1e-9 || (Math.abs(n[0]) <= 1e-9 && n[1] > 0) ? 1 : -1, key = [n[0] * sgn, n[1] * sgn, k0 * sgn].map((x, i) => Math.round(x * (i < 2 ? 1e6 : 1e3))).join(",");
    if (seen.has(key)) continue; seen.add(key);
    list = list.flatMap(r => {
      const f = r.map(q => { const x = dot(n, q) - k0; return Math.abs(x) < 1e-7 ? 0 : x; });
      if (f.every(x => x >= 0) || f.every(x => x <= 0)) return [r];
      const a = [], b = [];
      r.forEach((q, i) => { const m = (i + 1) % r.length, w = r[m]; if (f[i] >= 0) a.push(q); if (f[i] <= 0) b.push(q); if (f[i] * f[m] < 0) { const s = f[i] / (f[i] - f[m]), x = [q[0] + (w[0] - q[0]) * s, q[1] + (w[1] - q[1]) * s]; a.push(x); b.push(x); } });
      return [a, b];
    });
  }
  return list.map(r => { const q = [0, 1].map(k => r.reduce((s, a) => s + a[k], 0) / r.length); return { ring: r, i: S.on(q) }; });
}
