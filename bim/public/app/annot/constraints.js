// Constraints of dimensions and alignments, and the small solver that keeps them (p2a-spec.md §2.5, §5.3; our
// design: behaviour-map §20 quotes only the outcome). Pure.
//   Constraint = {id, kind: "lock" | "eq" | "align", refs, view, dim?, seg?, value?}
//   enforce(p, prev) -> p   after a move: the elements that moved (compared with prev) are held; for every constraint
//     that no longer holds, a referenced element that did not move (and is not pinned) is moved along the
//     constraint's measuring direction until it holds (lock: the locked distance; align: 0; eq: the inner references
//     spaced evenly between the first and the last, or the whole string moved with an inner one that moved). An
//     element that would have to move twice, a constraint no free element can satisfy, or more than 200 visits:
//     ModelError CONSTRAINT_CONFLICT (the edit is refused, nothing changes). Registered as model.js's afterMove hook.
//   addConstraint(p, c) -> [p, id];  removeConstraint(p, id) -> p;  holds(p, ev, c) -> bool
//   moveAlong(p, viewId, elId, m, d) -> p   an element moved by d cm along the view direction m (no hooks)
import * as M from "../model.js";
import * as G from "../geom/util.js";
import { evaluate } from "../evaluate.js";
import { effective } from "../views/effective.js";
import { frameOf } from "../views/frame.js";
import { resolver, measure, directionOf } from "./dims.js";

const fail = (code, args) => { throw new M.ModelError(code, args); };
const take = (p, prefix) => [{ ...p, next: p.next + 1 }, prefix + p.next];
const EPS = 0.01, VISITS = 200;
export const MOVABLE = new Set(["wall", "grid", "column", "component", "separation", "detailline", "detail", "text", "door", "window", "level", "insulation", "modeltext"]);

export function addConstraint(p, c) {
  if (!c || !["lock", "eq", "align"].includes(c.kind)) fail("KIND", { param: "kind" });
  let id; [p, id] = take(p, "c");
  return [{ ...p, constraints: [...(p.constraints || []), { ...JSON.parse(JSON.stringify(c)), id }] }, id];
}
export function removeConstraint(p, id) {
  if (!(p.constraints || []).some(c => c.id === id)) fail("NO_CONSTRAINT", { id });
  return { ...p, constraints: p.constraints.filter(c => c.id !== id) };
}
// where each reference of a constraint lies along its measuring direction: {m, s: [...]} or null (a reference gone)
export function placesOf(p, ev, c) {
  const R = resolver(p, ev, c.view), geos = c.refs.map(R);
  if (geos.some(x => !x)) return null;
  let m;
  const dim = c.dim && M.element(p, c.dim);
  if (dim) { const r = measure(p, ev, dim, R); if (!r.ok || !r.m) return null; m = r.m; }
  else { if (!geos.some(x => x.line)) return null; m = directionOf("aligned", geos); }
  const pt = (x) => x.point || x.line[0];
  return { m, s: geos.map(x => G.dot(pt(x), m)) };
}
// what is wrong with a constraint now: 0 when it holds
function residual(c, s) {
  if (c.kind === "lock") return (s[1] - s[0]) - c.value;
  if (c.kind === "align") return s[1] - s[0];
  const n = s.length - 1; let worst = 0;
  for (let i = 1; i < n; i++) { const want = s[0] + (s[n] - s[0]) * i / n; if (Math.abs(s[i] - want) > Math.abs(worst)) worst = s[i] - want; }
  return worst;
}
export function holds(p, ev, c) { const x = placesOf(p, ev, c); return !x || Math.abs(residual(c, x.s)) <= EPS; }
// an element moved by d along m (view coordinates) without the hooks: in plans and drafting views (and any element
// that belongs to a view) m is a direction in the plan; in sections and elevations the horizontal part moves along
// the view's u axis in plan and the vertical part moves a level's elevation
export function moveAlong(p, viewId, elId, m, d) {
  const el = M.element(p, elId), eff = effective(p, viewId);
  if (!el || !eff) return null;
  if (el.category === "level") {
    if (eff.drawAs !== "section" && eff.drawAs !== "elevation" || Math.abs(m[0]) > 1e-6) return null;
    return M.setParam(p, elId, "elevation", el.values.elevation + m[1] * d);
  }
  if (eff.drawAs === "section" || eff.drawAs === "elevation") {
    if (el.geom && el.geom.view) return M.shift(p, [elId], G.mul(m, d));
    if (Math.abs(m[1]) > 1e-6) return null;
    const u = frameOf(p, eff).u; return M.shift(p, [elId], [u[0] * m[0] * d, u[1] * m[0] * d]);
  }
  return M.shift(p, [elId], G.mul(m, d));
}
export function enforce(p, prev) {
  const cs = p.constraints || [];
  if (!cs.length || p === prev) return p;
  const before = new Map(prev.elements.map(e => [e.id, e]));
  const fixed = new Set(p.elements.filter(e => before.get(e.id) !== e).map(e => e.id));
  if (!fixed.size) return p;
  let ev = evaluate(p), visits = 0;
  const conflict = (c) => fail("CONSTRAINT_CONFLICT", { list: [...new Set(c.refs.map(r => r.el))] });
  const free = (id) => { const e = M.element(p, id); return !!e && !fixed.has(id) && !M.isPinned(e) && MOVABLE.has(e.category); };
  const shiftEl = (c, id, m, d) => {
    const q = moveAlong(p, c.view, id, m, d); if (!q) return false;
    p = q; fixed.add(id); ev = evaluate(p, ev); return true;
  };
  for (let again = true; again;) {
    again = false;
    for (const c of p.constraints || []) {
      if (!c.refs.every(r => M.element(p, r.el))) continue;
      const x = placesOf(p, ev, c); if (!x) continue;
      const err = residual(c, x.s); if (Math.abs(err) <= EPS) continue;
      if (++visits > VISITS) conflict(c);
      const ids = c.refs.map(r => r.el);
      if (c.kind === "lock" || c.kind === "align") {
        if (ids[0] === ids[1]) conflict(c);
        // (the second reference moves when both are free: a dimension's value typed moves the element it names)
        if (free(ids[1])) { if (!shiftEl(c, ids[1], x.m, -err)) conflict(c); }
        else if (free(ids[0])) { if (!shiftEl(c, ids[0], x.m, err)) conflict(c); }
        else conflict(c);
      } else {
        const n = x.s.length - 1, want = (i, s0, sn) => s0 + (sn - s0) * i / n;
        const stuck = [];
        for (let i = 1; i < n; i++) if (Math.abs(x.s[i] - want(i, x.s[0], x.s[n])) > EPS && !free(ids[i])) stuck.push(i);
        if (stuck.length) {
          // an inner reference that moved carries the string with it: the ends move by what it is off
          const i = stuck[0], d = x.s[i] - want(i, x.s[0], x.s[n]);
          if (!free(ids[0]) || !free(ids[n]) || ids[0] === ids[n]) conflict(c);
          const m = x.m;
          if (!shiftEl(c, ids[0], m, d) || !shiftEl(c, ids[n], m, d)) conflict(c);
        }
        // the inner references that may move, spaced evenly between the ends
        const done = new Set();
        for (let i = 1; i < n; i++) {
          if (done.has(ids[i]) || !free(ids[i])) continue;
          const y = placesOf(p, ev, c); if (!y) break;
          const d = want(i, y.s[0], y.s[n]) - y.s[i]; if (Math.abs(d) <= EPS) continue;
          if (!shiftEl(c, ids[i], y.m, d)) conflict(c);
          done.add(ids[i]);
        }
      }
      const y = placesOf(p, ev, c);
      if (y && Math.abs(residual(c, y.s)) > Math.max(EPS, Math.abs(err) * 0.5)) conflict(c);
      again = true;
    }
  }
  return p;
}
M.registerAfterMove(enforce);
