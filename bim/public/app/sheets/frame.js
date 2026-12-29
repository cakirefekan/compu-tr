// A viewport's transform (p2b-spec.md §2, §3.2): a view's [u, v] (cm) <-> the sheet's [x, y] (paper mm).
//   toSheet(p, vpId, [u, v]) -> [x, y];  toView(p, vpId, [x, y]) -> [u, v];  scaleOf(p, vpId) -> the view's scale
//   mapper(p, vpId) -> {k, at, f([u, v]) -> [x, y], inv([x, y]) -> [u, v]}
import * as M from "../model.js";
import { effective } from "../views/effective.js";

export function mapper(p, vpId) {
  const vp = M.element(p, vpId); if (!vp || vp.category !== "viewport") throw new M.ModelError("NO_ELEMENT", { id: vpId });
  const k = 10 / effective(p, vp.geom.placed).scale, a = vp.geom.at;
  return { k, at: a, f: (q) => [a[0] + q[0] * k, a[1] + q[1] * k], inv: (q) => [(q[0] - a[0]) / k, (q[1] - a[1]) / k] };
}
export const toSheet = (p, vpId, q) => mapper(p, vpId).f(q);
export const toView = (p, vpId, q) => mapper(p, vpId).inv(q);
export const scaleOf = (p, vpId) => 10 / mapper(p, vpId).k;
