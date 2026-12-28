// Walls as a network: which walls follow when others move, and where their ends go. A wall moved (by a
// drag or a typed move) takes the walls that met it along: an end that sat on one of its ends (an L) moves
// with it; an end that sat on its axis (a T) runs along itself to the axis where it is now. Only walls that
// can touch it follow: of the same storey, standing beside it, and not locked. A wall turned among walls that
// stay runs on (or back) along its new line to meet them again, so the rooms on both sides stay closed. A wall that
// runs on in one line past the moved one is not pulled crooked: it stays where it is (apart: how many did).
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import * as R from "./recipes.js";
import * as P2 from "../core/plan2d.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;
const planXY = (m, q) => { const e = m.elements; return [e[0] * q[0] + e[4] * q[1] + e[12], e[1] * q[0] + e[5] * q[1] + e[13]]; };
function axisOf(o) {
  const Mw = SC.matrixOf(o), p = o.recipe.params, P = p.path.map(q => planXY(Mw, q));
  return { P, segs: P.slice(0, p.closed ? P.length : P.length - 1).map((a, i) => [a, P[(i + 1) % P.length]]) };
}
// the storey a wall belongs to, and how high it reaches: walls of two storeys never meet
const levelOf = (scene, o) => ({ st: (SC.storeyOf(scene, o) || {}).id || "", z0: o.pos[2], z1: o.pos[2] + (o.recipe.params.height || 0) });
const beside = (a, b) => a.st === b.st && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 1;

// before, now: the scenes. off(o): this wall stays as it is (hidden); locked(o): it may not change.
// -> {moved: [{o, d, turned, old, now, at}], grew: [{o, path}] (turned walls, longer or shorter), follow: [{o, path}], held: how many locked walls would have followed, apart}
export function followers(before, now, { off = () => false, locked = () => false } = {}) {
  const was = new Map(before.objects.filter(o => o.kind === "wall").map(o => [o.id, o]));
  const moved = [], grew = [], follow = [];
  let held = 0, apart = 0;
  for (const o of now.objects) {
    const b = was.get(o.id);
    if (o.kind !== "wall" || !b || !R.isSized(o.recipe) || !R.isSized(b.recipe)) continue;
    if (JSON.stringify(o.recipe.params.path) !== JSON.stringify(b.recipe.params.path) || o.rot[0] !== b.rot[0] || o.rot[1] !== b.rot[1]) continue;
    const d = M.sub(o.pos, b.pos), turned = Math.abs(o.rot[2] - b.rot[2]) > 1e-6;
    if (Math.hypot(d[0], d[1]) < 1e-6 && !turned) continue;
    moved.push({ o, d, turned, old: axisOf(b), now: axisOf(o), at: levelOf(before, b) });
  }
  if (!moved.length) return { moved, grew, follow, held, apart };
  const ids = new Set(moved.map(m => m.o.id));
  const stays = moved.some(m => m.turned) ? now.objects.filter(n => n.kind === "wall" && R.isSized(n.recipe) && !off(n) && !ids.has(n.id)).map(o => ({ o, at: levelOf(now, o), ...axisOf(o) })) : [];
  for (const m of moved) {
    if (!m.turned || m.o.recipe.params.closed || m.now.P.length < 2) continue;
    const P = m.now.P, Mi = SC.matrixOf(m.o).invert(), path = m.o.recipe.params.path.map(q => q.slice()), long = Math.max(100, m.now.segs.reduce((s, [a, b]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0));
    let met = false;
    for (const k of [0, P.length - 1]) for (const n of stays) {
      if (!beside(m.at, n.at)) continue;
      const seg = n.segs.find(([a, b]) => P2.pointSegDist(m.old.P[k], a, b) < Math.max(...R.wallSides(n.o.recipe.params)) + 1); if (!seg) continue;
      const x = P2.lineX(P[k === 0 ? 1 : k - 1], P[k], seg[0], seg[1]); if (!x || Math.hypot(x[0] - P[k][0], x[1] - P[k][1]) > long / 2) continue;
      path[k] = planXY(Mi, x).map(r4); met = true; break;
    }
    if (!met) continue;
    grew.push({ o: m.o, path }); m.now = axisOf({ ...m.o, recipe: { ...m.o.recipe, params: { ...m.o.recipe.params, path } } });
  }
  // does another wall run on in one line from n's end E (P: the point before it), past the turned wall?
  const runsOn = (n, at, E, P) => stays.some(q => q.o !== n && !q.o.recipe.params.closed && beside(at, q.at) && [[q.P[0], q.P[1]], [q.P.at(-1), q.P.at(-2)]].some(([a, b]) => {
    const L = Math.hypot(P[0] - E[0], P[1] - E[1]) || 1, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return Math.hypot(a[0] - E[0], a[1] - E[1]) < 35 && ((b[0] - a[0]) * (P[0] - E[0]) + (b[1] - a[1]) * (P[1] - E[1])) / l / L < -0.98;
  }));
  // does the moved wall leave its end in the line of the wall that ends there (E, the point before it P)?
  const inLine = (m, end, E, P) => { const O = m.old.P, q = O[end === 0 ? 1 : end - 1], L = Math.hypot(P[0] - E[0], P[1] - E[1]) || 1, l = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1; return (end === 0 || end === O.length - 1) && ((q[0] - E[0]) * (P[0] - E[0]) + (q[1] - E[1]) * (P[1] - E[1])) / l / L < -0.98; };
  const offLine = (d, E, P) => { const L = Math.hypot(P[0] - E[0], P[1] - E[1]) || 1; return Math.abs(d[0] * (P[1] - E[1]) - d[1] * (P[0] - E[0])) / L; };
  for (const n of now.objects) {
    if (n.kind !== "wall" || ids.has(n.id) || !R.isSized(n.recipe) || n.recipe.params.closed || off(n)) continue;
    const at = levelOf(now, n), near = moved.filter(m => beside(m.at, at));
    if (!near.length) continue;
    const path = n.recipe.params.path.map(q => q.slice()), Mw = SC.matrixOf(n), Mi = SC.matrixOf(n).invert();
    const W = (q) => planXY(Mw, q), Lc = (q) => planXY(Mi, q).map(r4);
    let changed = false;
    for (const k of [0, path.length - 1]) {
      const E = W(path[k]), P = W(path[k === 0 ? 1 : k - 1]);
      for (const m of near) {
        const end = m.old.P.findIndex(q => Math.hypot(q[0] - E[0], q[1] - E[1]) < 1);
        // (one of two that run on in one line past the turned wall: that line stays whole, the turned one meets it where it does)
        if (m.turned && runsOn(n, at, E, P)) continue;
        // (in one line with the wall moved out of that line: it stays straight, and stays)
        if (end >= 0 && !m.turned && inLine(m, end, E, P) && offLine(m.d, E, P) > 0.5) { apart++; break; }
        if (end >= 0 && !m.o.recipe.params.closed && (end === 0 || end === m.old.P.length - 1)) { path[k] = Lc(m.turned ? m.now.P[end] : [E[0] + m.d[0], E[1] + m.d[1]]); changed = true; break; }
        // in the moved wall's band (an end the join stops at its face, or one drawn onto its axis)
        const band = Math.max(...R.wallSides(m.o.recipe.params)) + 1;
        const on = m.old.segs.findIndex(([a, b]) => P2.pointSegDist(E, a, b) < band);
        if (on < 0) continue;
        const [a, b] = m.now.segs[on], x = P2.lineX(P, E, a, b);
        if (x) { path[k] = Lc(x); changed = true; }
        break;
      }
    }
    if (!changed) continue;
    if (locked(n)) held++;
    else follow.push({ o: n, path });
  }
  return { moved, grew, follow, held, apart };
}
