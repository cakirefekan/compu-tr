// Straight layered walls (p1-spec.md §5.1): the location line and its six positions, flip, L and T joins, the
// elevation profile (base, top, attached top/base), hosted cuts as rectangles of that profile, and the bodies of
// the layers as blocks (so that a wall's volume is the full volume less its openings, exactly). Pure; cm.
import * as G from "./util.js";
import { pathOf } from "./arc.js";
// (O-T, behaviour-map §34 T4) a wall whose geom.bulge is set is a true arc (geom/arc.js): its frame's at(t, s) lies on
// the circle of radius R ± (e - s), t being the length along the location line from a; the joins cut each end
// along the end's tangent; the body is built from blocks of at most ARC_STEP degrees; its plan outlines follow the
// arcs as points at those steps; faces.arcs gives the faces as arcs (centre, radius, angles in degrees)

// where the location line sits, measured from the outer finish face (0) towards the inner one (W)
export function lineOffset(layers, where) {
  const W = layers.reduce((s, l) => s + l.thickness, 0);
  let c0 = 0, c1 = 0, s = 0, seen = false;
  for (const l of layers) { if (l.core && !seen) { c0 = s; seen = true; } s += l.thickness; if (l.core) c1 = s; }
  switch (where) {
    case "coreCenter": return (c0 + c1) / 2;
    case "finishExterior": return 0;
    case "finishInterior": return W;
    case "coreExterior": return c0;
    case "coreInterior": return c1;
    default: return W / 2;
  }
}
// a wall's frame: the point at (t along the line from a, s across from the outer face) is a + u t + nx (e - s)
export const ARC_STEP = 3;
export function frame(el, layers, values) {
  const a = el.geom.a, b = el.geom.b, d = G.sub(b, a), P = pathOf(el.geom), flip = el.geom.flip ? -1 : 1;
  const W = layers.reduce((s, l) => s + l.thickness, 0), e = lineOffset(layers, values.locationLine);
  const cuts = []; let s = 0; for (const l of layers) { cuts.push(s); s += l.thickness; } cuts.push(W);
  let c0 = 0, c1 = 0, seen = false; s = 0; for (const l of layers) { if (l.core && !seen) { c0 = s; seen = true; } s += l.thickness; if (l.core) c1 = s; }
  const base = { id: el.id, a, b, W, e, cuts, core: [c0, c1], near: P.nearest };
  if (!P.arc) {
    const L = G.len(d), u = G.unit(d), n = G.left(u), nx = G.mul(n, flip);
    const at = (t, s_) => G.add(G.add(a, G.mul(u, t)), G.mul(nx, e - s_)), line = (s_) => ({ p: at(0, s_), d: u });
    return { ...base, L, u, n, nx, at, line, arc: null, loc: (t) => G.add(a, G.mul(u, t)), uAt: () => u, nxAt: () => nx, lineAt: (t, s_) => line(s_), steps: () => [] };
  }
  const A = P.arc, L = A.L, u = P.u(0), n = G.left(u), nx = G.mul(n, flip), nxAt = (t) => G.mul(G.left(P.u(t)), flip);
  const at = (t, s_) => G.add(P.at(t), G.mul(nxAt(t), e - s_)), lineAt = (t, s_) => ({ p: at(t, s_), d: P.u(t) });
  // (the radius of face s, and where a line meets it near the face's point at t: as t along the location line)
  const radius = (s_) => G.dist(at(0, s_), A.c);
  const tOn = (s_, cut, tNear) => {
    const Rs = radius(s_), f = G.sub(cut.p, A.c), dd = G.dot(cut.d, cut.d), bb = 2 * G.dot(f, cut.d), cc = G.dot(f, f) - Rs * Rs, disc = bb * bb - 4 * dd * cc;
    if (disc < 0) return null;
    const ref = at(tNear, s_), xs = [(-bb - Math.sqrt(disc)) / (2 * dd), (-bb + Math.sqrt(disc)) / (2 * dd)].map(k => G.add(cut.p, G.mul(cut.d, k)));
    const x = G.dist(xs[0], ref) <= G.dist(xs[1], ref) ? xs[0] : xs[1];
    let k = (Math.atan2(x[1] - A.c[1], x[0] - A.c[0]) - A.th0) * A.dir - tNear / A.R; k = Math.atan2(Math.sin(k), Math.cos(k));
    return tNear + k * A.R;
  };
  const nSteps = Math.max(2, Math.ceil(A.sweep * 180 / Math.PI / ARC_STEP)), steps = () => Array.from({ length: nSteps - 1 }, (_, i) => L * (i + 1) / nSteps);
  return { ...base, L, u, n, nx, at, line: (s_) => lineAt(0, s_), arc: A, loc: P.at, uAt: P.u, nxAt, lineAt, tOn, radius, steps };
}

// ---------- joins ----------
// for each wall, the line each end is cut along: {start, end} each {p, d} or null (square end), and info issues
export function joins(frames, tol = 1) {
  const out = new Map(frames.map(f => [f.id, { start: null, end: null }])), issues = [];
  for (const A of frames) for (const which of ["start", "end"]) {
    const tA = which === "start" ? 0 : A.L, E = which === "start" ? A.a : A.b, dA = which === "start" ? A.uAt(0) : G.mul(A.uAt(A.L), -1);
    const Ls = [], Ts = [];
    for (const B of frames) {
      if (B === A) continue;
      if (G.dist(E, B.a) < tol || G.dist(E, B.b) < tol) Ls.push(B);
      else if (B.near(E).d < tol) Ts.push(B);
    }
    if (Ls.length + Ts.length > 1) { issues.push({ id: A.id, severity: "info", key: "issue.WALL_JOIN_MANY", args: {} }); continue; }
    if (Ls.length === 1) {
      const B = Ls[0], atA = G.dist(E, B.a) < tol, tB = atA ? 0 : B.L, dB = atA ? B.uAt(0) : G.mul(B.uAt(B.L), -1);
      if (Math.abs(G.crs(dA, dB)) < 1e-6) continue;          // in line: square ends meet
      // the faces on the outside of the corner meet at one point, those on the inside at another: the cut joins them
      // (an arc's faces by their tangents at that end)
      const faces = (F, t, other) => { const extOut = G.dot(F.nxAt(t), other) < 0; return { out: F.lineAt(t, extOut ? 0 : F.W), in: F.lineAt(t, extOut ? F.W : 0) }; };
      const fa = faces(A, tA, dB), fb = faces(B, tB, dA);
      const xo = G.lineX(fa.out.p, fa.out.d, fb.out.p, fb.out.d), xi = G.lineX(fa.in.p, fa.in.d, fb.in.p, fb.in.d);
      if (!xo || !xi || G.dist(xo, xi) < 1e-6) continue;
      out.get(A.id)[which] = { p: xo, d: G.unit(G.sub(xi, xo)) };
    } else if (Ts.length === 1) {
      // the end stops at the other wall's face on its own side
      const B = Ts[0], tb = B.near(E).t, face = B.lineAt(tb, G.dot(B.nxAt(tb), dA) > 0 ? 0 : B.W);
      out.get(A.id)[which] = face;
    }
  }
  return { ends: out, issues };
}
// along face s, where the wall starts and ends (t), given its cut ends
export function faceSpan(F, ends, s) {
  if (F.arc) { const one = (cut, tN) => { if (!cut) return tN; const x = F.tOn(s, cut, tN); return x === null ? tN : x; }; return [one(ends.start, 0), one(ends.end, F.L)]; }
  const L = F.line(s), at = (cut, dflt) => { if (!cut) return dflt; const x = G.lineX(L.p, L.d, cut.p, cut.d); return x ? G.dot(G.sub(x, L.p), F.u) : dflt; };
  return [at(ends.start, 0), at(ends.end, F.L)];
}

// ---------- the body ----------
// prof: {zb (number), top: [[t, z], ...] samples over 0..L}; holes: [{t0, t1, z0, z1}]
// -> {layers: [{mesh, volume, material, function, core}], volume, area (elevation area less openings, cm²),
//     outline (plan quad), coreOutline, faces: {ext, int, coreExt, coreInt}, layerOutlines}
export function body(F, layers, ends, prof, holes) {
  const zt = (t) => { const s = prof.top; if (t <= s[0][0]) return s[0][1]; for (let i = 1; i < s.length; i++) if (t <= s[i][0]) { const [t0, z0] = s[i - 1], [t1, z1] = s[i]; return t1 - t0 < 1e-9 ? z1 : z0 + (z1 - z0) * (t - t0) / (t1 - t0); } return s.at(-1)[1]; };
  const spans = F.cuts.map(s => faceSpan(F, ends, s));
  const splits = [...new Set([0, F.L, ...F.steps(), ...prof.top.map(q => q[0]), ...holes.flatMap(h => [h.t0, h.t1])].map(x => Math.round(Math.min(F.L, Math.max(0, x)) * 1e6) / 1e6))].sort((x, y) => x - y);
  const out = layers.map(l => ({ blocks: [], volume: 0, material: l.material, function: l.function, core: l.core }));
  let area = 0;
  for (let j = 0; j + 1 < splits.length; j++) {
    const t0 = splits[j], t1 = splits[j + 1]; if (t1 - t0 < 1e-7) continue;
    const mid = (t0 + t1) / 2, zt0 = zt(t0), zt1 = zt(t1);
    // the z-ranges of this stretch that are wall: from the base to the top, less the openings over it
    let pieces = [[prof.zb, prof.zb, zt0, zt1]];
    for (const h of holes) {
      if (h.t0 > mid || h.t1 < mid) continue;
      pieces = pieces.flatMap(([b0, b1, u0, u1]) => {
        const res = [];
        if (h.z0 > Math.min(b0, b1) + 1e-9) res.push([b0, b1, Math.min(u0, h.z0), Math.min(u1, h.z0)]);
        if (h.z1 < Math.max(u0, u1) - 1e-9) res.push([Math.max(b0, h.z1), Math.max(b1, h.z1), u0, u1]);
        return res;
      });
    }
    pieces = pieces.filter(([b0, b1, u0, u1]) => u0 - b0 > 1e-7 || u1 - b1 > 1e-7).map(([b0, b1, u0, u1]) => [b0, b1, Math.max(u0, b0), Math.max(u1, b1)]);
    for (const [b0, b1, u0, u1] of pieces) area += ((u0 - b0) + (u1 - b1)) / 2 * (t1 - t0);
    layers.forEach((l, i) => {
      const sA = F.cuts[i], sB = F.cuts[i + 1]; if (sB - sA < 1e-9) return;
      const tt = (span, x, first, last) => (first ? span[0] : last ? span[1] : Math.min(span[1], Math.max(span[0], x)));
      const A0 = tt(spans[i], t0, j === 0, false), A1 = tt(spans[i], t1, false, j + 2 === splits.length), B0 = tt(spans[i + 1], t0, j === 0, false), B1 = tt(spans[i + 1], t1, false, j + 2 === splits.length);
      if (A1 - A0 < 1e-7 && B1 - B0 < 1e-7) return;
      for (const [b0, b1, u0, u1] of pieces) {
        const m = G.blockMesh(F.at(A0, sA), F.at(A1, sA), F.at(B0, sB), F.at(B1, sB), b0, b1, u0, u1);
        out[i].blocks.push(m); out[i].volume += volumeOf(m);
      }
    });
  }
  // (an arc's face as its points at the steps inside the span)
  const edge = (s_, sp) => [F.at(sp[0], s_), ...F.steps().filter(t => t > sp[0] + 1e-6 && t < sp[1] - 1e-6).map(t => F.at(t, s_)), F.at(sp[1], s_)];
  const quad = (s0, s1, sp0, sp1) => (F.arc ? [...edge(s0, sp0), ...edge(s1, sp1).reverse()] : [F.at(sp0[0], s0), F.at(sp0[1], s0), F.at(sp1[1], s1), F.at(sp1[0], s1)]);
  const ci = F.cuts.indexOf(F.core[0]), cj = F.cuts.lastIndexOf(F.core[1]);
  const lay = out.map(l => ({ mesh: G.joinMeshes(l.blocks), volume: l.volume, material: l.material, function: l.function, core: l.core }));
  return {
    layers: lay, volume: lay.reduce((s, l) => s + l.volume, 0), area,
    outline: G.ccw(quad(0, F.W, spans[0], spans.at(-1))),
    coreOutline: G.ccw(quad(F.core[0], F.core[1], spans[ci], spans[cj])),
    layerOutlines: layers.map((l, i) => G.ccw(quad(F.cuts[i], F.cuts[i + 1], spans[i], spans[i + 1]))),
    faces: { ext: [F.at(spans[0][0], 0), F.at(spans[0][1], 0)], int: [F.at(spans.at(-1)[0], F.W), F.at(spans.at(-1)[1], F.W)], coreExt: [F.at(spans[ci][0], F.core[0]), F.at(spans[ci][1], F.core[0])], coreInt: [F.at(spans[cj][0], F.core[1]), F.at(spans[cj][1], F.core[1])],
      ...(F.arc ? { polys: { ext: edge(0, spans[0]), int: edge(F.W, spans.at(-1)), coreExt: edge(F.core[0], spans[ci]), coreInt: edge(F.core[1], spans[cj]) },
        arcs: Object.fromEntries([["ext", 0, spans[0]], ["int", F.W, spans.at(-1)], ["coreExt", F.core[0], spans[ci]], ["coreInt", F.core[1], spans[cj]], ["center", F.W / 2, [Math.max(spans[0][0], spans.at(-1)[0]), Math.min(spans[0][1], spans.at(-1)[1])]], ["axis", F.e, [0, F.L]]].map(([k, s_, sp]) => {
          const ang = (t) => { const q = F.at(t, s_); return Math.atan2(q[1] - F.arc.c[1], q[0] - F.arc.c[0]) * 180 / Math.PI; }, a0 = ang(sp[0]), a1 = ang(sp[1]);
          return [k, { c: F.arc.c, r: F.radius(s_), a0: F.arc.dir > 0 ? a0 : a1, a1: F.arc.dir > 0 ? a1 : a0 }];
        })) } : {}) },
    spans,
  };
}
// the volume of a closed mesh whose faces are flat loops (holes turned the other way): no triangles needed
export function volumeOf(m) {
  let s = 0;
  for (const face of m.f) for (const l of face) { const o = m.v[l[0]]; for (let i = 1; i + 1 < l.length; i++) { const b = m.v[l[i]], c = m.v[l[i + 1]]; s += o[0] * (b[1] * c[2] - b[2] * c[1]) - o[1] * (b[0] * c[2] - b[2] * c[0]) + o[2] * (b[0] * c[1] - b[1] * c[0]); } }
  return s / 6;
}
