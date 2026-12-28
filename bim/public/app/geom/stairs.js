// Straight stairs, ramps and railings (p1-spec.md §5.6). Pure; cm.
import * as G from "./util.js";

// a stair from its run's centre line a -> b, the heights z0 (base) and z1 (top), and its values
// -> {risers, riser, treads, run, landing: [x0, x1] | null, solids, pitch: [[x, z]], frame, issues, outline}
export function stair(a, b, z0, z1, v) {
  const h = z1 - z0, issues = [];
  if (!(h > 0)) return { error: "STAIR_HEIGHT" };
  const N = Number.isInteger(v.desiredRisers) && v.desiredRisers > 1 ? v.desiredRisers : Math.max(2, Math.ceil(h / v.maxRiserHeight - 1e-9));
  const r = h / N, d = v.actualTreadDepth, treads = N - 1, w = v.width;
  const m = Number.isInteger(v.landingAfter) && v.landingAfter > 0 && v.landingAfter < N - 1 ? v.landingAfter : 0;
  const run = treads * d + (m ? w : 0);
  if (r > v.maxRiserHeight + 1e-9) issues.push({ severity: "warning", key: "issue.STAIR_RISER", args: { riser: r, max: v.maxRiserHeight } });
  if (d < v.minTreadDepth - 1e-9) issues.push({ severity: "warning", key: "issue.STAIR_TREAD", args: { tread: d, min: v.minTreadDepth } });
  if (G.dist(a, b) < run - 0.5) issues.push({ severity: "warning", key: "issue.STAIR_SHORT", args: { run, drawn: G.dist(a, b) } });
  const u = G.unit(G.sub(b, a)), n = G.left(u), at = (x, y) => G.add(G.add(a, G.mul(u, x)), G.mul(n, y));
  // tread k (1..N-1) at height k r; the landing lengthens tread m by the stair's width
  const steps = [];
  let x = 0;
  for (let k = 1; k <= treads; k++) { const l = d + (k === m ? w : 0); steps.push({ x0: x, x1: x + l, z: z0 + k * r }); x += l; }
  const solids = steps.map(s => ({ mesh: G.blockMesh(at(s.x0, -w / 2), at(s.x1, -w / 2), at(s.x0, w / 2), at(s.x1, w / 2), z0, z0, s.z, s.z), part: "tread", material: v.material }));
  // the line the nosings follow (flat over the landing)
  const pitch = [[0, z0]];
  if (m) { const L = steps[m - 1]; pitch.push([L.x0 + d, L.z], [L.x1, L.z]); }
  pitch.push([run, z1]);
  return { risers: N, riser: r, treads, run, landing: m ? [steps[m - 1].x0 + d, steps[m - 1].x1] : null, solids, pitch, frame: { a, u, n, w, at }, issues, outline: [at(0, -w / 2), at(run, -w / 2), at(run, w / 2), at(0, w / 2)], z0, z1 };
}
// a straight ramp: a sloped plate of the type's thickness over the drawn run
export function ramp(a, b, z0, z1, v) {
  const h = z1 - z0; if (!(h > 0)) return { error: "RAMP_HEIGHT" };
  const run = G.dist(a, b), slope = h / run, issues = [];
  if (slope > 1 / v.maxSlopeInverse + 1e-9) issues.push({ severity: "error", key: "issue.RAMP_SLOPE", args: { slope: "1/" + Math.round(1 / slope * 10) / 10, max: "1/" + v.maxSlopeInverse } });
  if (h > v.maxInclineLength + 1e-9) issues.push({ severity: "warning", key: "issue.RAMP_LANDING", args: { rise: h, max: v.maxInclineLength } });
  const u = G.unit(G.sub(b, a)), n = G.left(u), w = v.width, at = (x, y) => G.add(G.add(a, G.mul(u, x)), G.mul(n, y)), t = v.thickness;
  const mesh = G.blockMesh(at(0, -w / 2), at(run, -w / 2), at(0, w / 2), at(run, w / 2), z0 - t, z1 - t, z0, z1);
  return { slope, run, solids: [{ mesh, part: "body", material: v.material }], pitch: [[0, z0], [run, z1]], frame: { a, u, n, w, at }, issues, outline: [at(0, -w / 2), at(run, -w / 2), at(run, w / 2), at(0, w / 2)], z0, z1 };
}
// a railing along a 3D path [[x, y, z], ...] (z: the walking line): a top rail at its height and posts
export function railing(path, v) {
  const H = v.railingHeight, s = v.railDiameter, solids = [];
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i];
    solids.push({ mesh: G.barMesh([p[0], p[1], p[2] + H - s / 2], [q[0], q[1], q[2] + H - s / 2], s), part: "rail", material: v.material });
  }
  // posts every balusterSpacing along the plan length, and at both ends
  const lens = [0]; for (let i = 1; i < path.length; i++) lens.push(lens[i - 1] + G.dist(path[i - 1], path[i]));
  const total = lens.at(-1), step = v.balusterSpacing > 1 ? v.balusterSpacing : total, count = Math.max(1, Math.round(total / step));
  for (let k = 0; k <= count; k++) {
    const x = total * k / count; let i = 1; while (i < lens.length - 1 && lens[i] < x) i++;
    const f = (x - lens[i - 1]) / ((lens[i] - lens[i - 1]) || 1), p = path[i - 1], q = path[i], at = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];
    solids.push({ mesh: G.barMesh(at, [at[0], at[1], at[2] + H - s], Math.max(1, s * 0.5)), part: "post", material: v.material });
  }
  return { solids, path, length: total };
}
// the path of a railing on a stair's or ramp's side, 5 cm in, following its pitch line
export function sidePath(run, side) {
  const { at, w } = run.frame, y = (side === "left" ? 1 : -1) * (w / 2 - 5);
  return run.pitch.map(([x, z]) => [...at(x, y), z]);
}
