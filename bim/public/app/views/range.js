// A plan's view range in absolute heights and how an element is drawn in it (p2a-spec.md §3.3, behaviour-map §12).
//   rangeOf(p, eff) -> {top, cut, bottom, depth, up, z}  absolute z (cm); up: a ceiling plan (it looks up)
//   extentOf(p, ev, el) -> [z0, z1] | null              the element's vertical extent
//   classify(p, ev, eff, el, R?) -> "cut" | "proj" | "beyond" | null
// The tool's rule (behaviour-map §12): what the cut plane passes through is cut, except walls under 2 m, which are projection; between
// Bottom and the cut (a ceiling plan: the cut and Top) projection; in the view depth beyond; floors, stairs and ramps
// wholly below Bottom but within 122 cm of it are projection (the adjusted range). Grids and levels are datums.
import * as M from "../model.js";

export const WALL_NOT_CUT = 200, ADJUSTED = 122;
const EPS = 0.01;
export function rangeOf(p, eff) {
  const lv = eff.level, z = lv ? M.elevationOf(p, lv) : 0, r = eff.range;
  const at = (pl) => (pl.level ? M.elevationOf(p, pl.level) : z) + pl.offset;
  if (!r) return { top: z + 300, cut: z + 120, bottom: z, depth: z, up: eff.drawAs === "ceiling", z };
  return { top: at(r.top), cut: at(r.cut), bottom: at(r.bottom), depth: at(r.depth), up: eff.drawAs === "ceiling", z };
}
export function extentOf(p, ev, el) {
  const g = ev.geom(el.id), v = ev.values(el.id) || {};
  switch (el.category) {
    case "wall": return g.zb !== undefined && g.zmax !== undefined ? [g.zb, g.zmax] : null;
    case "floor": case "ceiling": case "column": case "stair": case "ramp": case "room": return g.z0 !== undefined && g.z1 !== undefined ? [g.z0, g.z1] : null;
    case "opening": if (el.geom.loop) return [g.z0, g.z1]; break;
    case "separation": case "modeltext": { const z = M.elevationOf(p, v.level); return [z, z]; }
  }
  if (g.bbox) return [g.bbox.lo[2], g.bbox.hi[2]];
  if (el.geom && el.geom.host) { const h = M.element(p, el.geom.host); return h ? extentOf(p, ev, h) : null; }
  return null;
}
const FLOORLIKE = new Set(["floor", "stair", "ramp"]);
export function classify(p, ev, eff, el, R = rangeOf(p, eff)) {
  if (el.category === "grid" || el.category === "level") return "datum";
  const x = extentOf(p, ev, el); if (!x) return null;
  const [z0, z1] = x;
  const cutThrough = z0 <= R.cut + EPS && z1 > R.cut + EPS;
  if (cutThrough) return el.category === "wall" && z1 - z0 < WALL_NOT_CUT ? "proj" : "cut";
  if (R.up) {
    if (z0 >= R.cut - EPS && z0 <= R.top + EPS) return "proj";
    if (z0 > R.top + EPS && z0 <= R.depth + EPS) return "beyond";
    return null;
  }
  if (z1 <= R.cut + EPS && (z1 > R.bottom + EPS || (z1 >= R.bottom - EPS && (el.category === "floor" || z0 >= R.bottom - EPS)))) return "proj";
  if (z1 <= R.bottom + EPS && z1 > R.depth + EPS && R.depth < R.bottom - EPS) return "beyond";
  if (FLOORLIKE.has(el.category) && z1 <= R.bottom + EPS && z1 >= R.bottom - ADJUSTED - EPS) return "proj";
  return null;
}
