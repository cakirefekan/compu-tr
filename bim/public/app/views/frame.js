// The coordinate frame of a view (p2a-spec.md §2.1.1): model [x, y, z] <-> view [u, v] and the depth d into the view.
//   frameOf(p, viewOrEff) -> {drawAs, origin, u, v, w, toView(xyz) -> [u, v, d], toModel([u, v], d = 0), level, z}
// plan: u = +x, v = +y, w = +z (the viewer looks down), d = zcut - z. Ceiling plan: drawn in the plan's layout (our
// rule: not mirrored), w = -z, d = z - zcut. Section and elevation: origin = a at z 0, v = +z, u along the line so
// that the looked-at side is beyond (d > 0) and the frame stays right-handed (u = b - a for look 1, a - b for look -1:
// the drawing is never mirrored, our rule); drafting and 3D: the identity frame (no model is drawn through it).
import { effective } from "./effective.js";
import { rangeOf } from "./range.js";

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function make(drawAs, origin, u, v, w, extra = {}) {
  return {
    drawAs, origin, u, v, w, ...extra,
    toView: (q) => { const r = [q[0] - origin[0], q[1] - origin[1], (q[2] || 0) - origin[2]]; return [dot(r, u), dot(r, v), -dot(r, w)]; },
    toModel: (q, d = 0) => [0, 1, 2].map(i => origin[i] + q[0] * u[i] + q[1] * v[i] - d * w[i]),
  };
}
export function frameOf(p, x) {
  const eff = x && x.drawAs ? x : effective(p, x.id);
  const as = eff.drawAs;
  if (as === "plan" || as === "ceiling") {
    const R = rangeOf(p, eff);
    return make(as, [0, 0, R.cut], [1, 0, 0], [0, 1, 0], as === "ceiling" ? [0, 0, -1] : [0, 0, 1], { level: eff.level, z: R.cut, range: R });
  }
  if ((as === "section" || as === "elevation") && eff.section) {
    const { a, b, look } = eff.section, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, s = look < 0 ? -1 : 1;
    const u = [s * dx / L, s * dy / L, 0], w = [u[1], -u[0], 0];
    return make(as, [a[0], a[1], 0], u, [0, 0, 1], w, { length: L, ends: [0, s * L] });
  }
  return make(as === "3d" ? "3d" : "drafting", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
}
