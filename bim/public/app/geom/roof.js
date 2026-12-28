// Footprint roofs (p1-spec.md §5.3). Each slope-defining edge, moved outwards by its overhang, carries a plane
// through it at the plate height rising inwards at its slope; the roof's top is the lowest of the planes. Convex
// footprints take any pattern of slopes; square-cornered L/T/U/plus footprints with every edge sloping alike go
// through core/roofplan.js. Each cell (where one plane is the top) is pulled down by the layers' depth, measured
// at right angles to the slope. Pure; cm, degrees.
import * as G from "./util.js";
import { squareTo, roofWings, surface, cells as rpCells } from "../../core/roofplan.js";
import { volumeOf } from "./walls.js";
import { holeFits } from "./slabs.js";

const val = (P, q) => P[0] * q[0] + P[1] * q[1] + P[2];
// -> {footprint, planes, cells: [{ring, plane, slope}], form} or {error}
export function roofSurface(edges, z0) {
  const loop = edges.map(e => e.a), foot = G.offsetEdges(loop, edges.map(e => e.overhang || 0));
  const planes = [], slopes = [];
  edges.forEach((e, i) => {
    if (!e.definesSlope) return;
    const a = foot[i], b = foot[(i + 1) % foot.length], u = G.unit(G.sub(b, a)), nin = G.left(u), k = Math.tan(e.slope * Math.PI / 180);
    planes.push([k * nin[0], k * nin[1], z0 - k * G.dot(a, nin)]); slopes.push(e.slope);
  });
  const sloped = edges.filter(e => e.definesSlope).length;
  const form = !sloped ? "flat" : sloped === edges.length ? "hip" : sloped === 1 ? "shed" : edges.length === 4 && sloped === 2 && edges[0].definesSlope === edges[2].definesSlope ? "gable" : "free";
  if (!planes.length) return { footprint: foot, planes: [[0, 0, z0]], cells: [{ ring: foot, plane: [0, 0, z0], slope: 0 }], form, top: () => z0, slopeAt: () => 0 };
  if (G.convex(foot)) {
    const cells = [];
    planes.forEach((P, i) => {
      let ring = foot;
      planes.forEach((Q, j) => { if (j !== i && ring.length >= 3) ring = G.clipHalf(ring, [P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]]); });
      if (ring.length >= 3 && Math.abs(G.area(ring)) > 1e-4) cells.push({ ring: G.ccw(ring), plane: P, slope: slopes[i] });
    });
    const top = (q) => Math.min(...planes.map(P => val(P, q)));
    const slopeAt = (q) => { let best = 0, z = Infinity; planes.forEach((P, i) => { const x = val(P, q); if (x < z) { z = x; best = slopes[i]; } }); return best; };
    return { footprint: foot, planes, cells, form, top, slopeAt };
  }
  // square corners, every edge sloping, all alike: the roof of core/roofplan.js
  const same = edges.every(e => e.definesSlope && Math.abs(e.slope - edges[0].slope) < 1e-9);
  if (!same || !squareTo(foot)) return { error: "ROOF_SHAPE" };
  const k = Math.tan(edges[0].slope * Math.PI / 180), S = surface(roofWings(foot, "hip", k, z0));
  const cells = [];
  for (const r of rects(foot)) for (const c of rpCells(S, r)) if (c.i >= 0 && c.ring.length >= 3 && Math.abs(G.area(c.ring)) > 1e-4) cells.push({ ring: G.ccw(c.ring), plane: S.P[c.i], slope: edges[0].slope });
  return { footprint: foot, planes: S.P, cells, form: "hip", top: (q) => S.z(q), slopeAt: () => edges[0].slope };
}
// a square-cornered outline cut into the grid rectangles that lie inside it
function rects(o) {
  const xs = [...new Set(o.map(q => Math.round(q[0] * 1e4) / 1e4))].sort((a, b) => a - b), ys = [...new Set(o.map(q => Math.round(q[1] * 1e4) / 1e4))].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) if (G.inside([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], o)) out.push([[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]]);
  return out;
}
// a cell with a sloped top pulled down vertically from depth d0 to d1 under its top plane
export function cellMesh(ring, P, d0, d1, holes) {
  const v = [], f = [], loops = [ring, ...holes.map(h => G.ccw(h).reverse())];
  const put = (l, d) => l.map(q => v.push([q[0], q[1], val(P, q) - d]) - 1);
  const hi = loops.map(l => put(l, d0)), lo = loops.map(l => put(l, d1));
  f.push(hi.map(l => l.slice())); f.push(lo.map(l => l.slice().reverse()));
  lo.forEach((l, k) => l.forEach((a, i) => { const b = l[(i + 1) % l.length]; f.push([[a, b, hi[k][(i + 1) % l.length], hi[k][i]]]); }));
  return { v, f };
}
// the roof's bodies: layers (top to bottom) on every cell; shafts as holes in the cells they fall wholly inside
export function roofBody(R, layers, shafts) {
  const T = layers.reduce((s, l) => s + l.thickness, 0), parts = [], misses = new Set();
  let area = 0, volume = 0;
  const zr = R.cells.map(c => c.ring.map(q => val(c.plane, q)));
  const zlo = Math.min(...zr.flat()) - T * 3, zhi = Math.max(...zr.flat());
  for (const c of R.cells) {
    const cos = Math.cos(c.slope * Math.PI / 180), holes = [];
    for (const s of shafts) { if (s.z1 <= zlo || s.z0 >= zhi) continue; if (holeFits(c.ring, s.loop)) holes.push(s.loop); else if (s.loop.some(q => G.inside(q, c.ring))) misses.add(s.id); }
    const net = Math.abs(G.area(c.ring)) - holes.reduce((s, h) => s + Math.abs(G.area(h)), 0);
    area += net / cos;
    let d = 0;
    const cellParts = [];
    for (const l of layers) {
      const dd = l.thickness / cos;
      if (dd > 0) { const mesh = cellMesh(c.ring, c.plane, d, d + dd, holes); const vol = volumeOf(mesh); volume += vol; cellParts.push({ mesh, volume: vol, material: l.material, function: l.function, core: l.core }); }
      d += dd;
    }
    parts.push({ ring: c.ring, plane: c.plane, slope: c.slope, depth: T / cos, holes, layers: cellParts });
  }
  // the underside at a plan point (for walls attached to the roof)
  const under = (q) => R.top(q) - T / Math.cos(R.slopeAt(q) * Math.PI / 180);
  return { cells: parts, area, volume, under, misses: [...misses], thickness: T };
}
