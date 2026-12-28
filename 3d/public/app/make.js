// 3d.compu.tr: the plain objects a scene is made of, made in one place: a storey, a column, a plot, a
// grid axis. Pure (no DOM, no scene): the editor's tools and the project set-up (setup.js) both call
// these, so that a building set up at once is the same as one drawn piece by piece. Lengths in cm.
// The caller gives the names (SC.uniqueName) and puts the objects in the scene (ed.addObjects).
import * as M from "../core/mesh.js";
import * as R from "./recipes.js";
import { newId } from "./scene.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;
const none = () => ({ v: [], f: [] });

export function storeyObj({ name, elevation = 0, height = 300 }) {
  const z = r4(elevation);
  return { id: newId(), name, kind: "storey", color: "#9aa1ad", pos: [0, 0, z], rot: [0, 0, 0], mesh: none(), type: newId("t"), parent: "", made: "", elevation: z, height };
}
// x, y: its middle; z: its foot; type: another column's, when it is that one's twin
export function columnObj({ name, x, y, z = 0, height = 300, width = 30, depth = 30, parent = "", type }) {
  const recipe = { type: "column", params: { width, depth, height } };
  return { id: newId(), name, kind: "column", color: "#d9d4cb", pos: [x, y, z].map(r4), rot: [0, 0, 0], mesh: R.make(recipe), type: type || newId("t"), parent, made: "", recipe };
}
// A plot's limits as they are before anyone types them. null in params: not given (never 0): no TAKS, KAKS or
// Hmax yet, the kot taken from the ground, the road's edge not chosen (the first one drawn stands in for it).
// assumed: the setbacks are the regulation's general values, nobody has said yet that they are this plot's.
export const PARCEL = { front: 500, side: 300, rear: 300, taks: null, kaks: null, hmax: null, kot: null, frontEdge: null, assumed: true };
// outline: [[x, y], ...] in the world, either way round; params: what differs from PARCEL, its frontEdge
// (the road's edge) counted along the outline as given. -> null when the outline has no area
export function parcelObj({ name, outline, z = 0, params = {} }) {
  const b = M.bounds(outline.map(p => [p[0], p[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
  let loc = outline.map(p => [r4(p[0] - c[0]), r4(p[1] - c[1])]);
  if (R.polyArea(loc) < 1e-6) return null;
  const n = loc.length, p = { ...PARCEL, ...(["front", "side", "rear"].some(k => params[k] != null) ? { assumed: null } : {}), ...params };
  if (loc.reduce((s, a, i) => { const q = loc[(i + 1) % n]; return s + a[0] * q[1] - q[0] * a[1]; }, 0) < 0) {
    loc = loc.reverse();
    // the same edge, counted from the other end (edge i runs from point i to the next)
    if (params.frontEdge != null) p.frontEdge = ((n - 2 - params.frontEdge) % n + n) % n;
  }
  return { id: newId(), name, kind: "parcel", color: "#c8d8a8", pos: c, rot: [0, 0, 0], mesh: { v: loc.map(([x, y]) => [x, y, 0]), f: [[loc.map((_, i) => i)]] },
    type: newId("t"), parent: "", made: "", recipe: { type: "parcel", params: { outline: loc, ...p } } };
}
// a named grid line (for scene.guides) from p to end; a tape's guide has no name and no end.
// 8 characters: what parse keeps of a name
export const AXIS_NAME = 8;
export function axisGuide({ p, end, name }) {
  const a = [p[0], p[1], p[2] || 0].map(r4), b = [end[0], end[1], end[2] || 0].map(r4);
  return { p: a, d: M.norm(M.sub(b, a)), name: String(name).slice(0, AXIS_NAME), end: b };
}
// The next line's name: numbers and letters each keep to their direction, as the grid that is there has them;
// with none yet, a line along x is numbered and one along y lettered
export function nextAxisName(guides, a, b) {
  const along = (p, q) => Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]), dir = along(a, b), named = (guides || []).filter(g => g.name);
  const same = named.filter(g => along([0, 0], g.d) === dir), across = named.filter(g => along([0, 0], g.d) !== dir), numbers = (l) => /^\d+$/.test(l[0].name);
  const num = same.length ? numbers(same) : across.length ? !numbers(across) : dir, taken = new Set(named.map(g => g.name));
  const letter = (i) => (i >= 26 ? letter(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + i % 26);
  for (let i = same.length; ; i++) { const n = num ? String(i + 1) : letter(i); if (!taken.has(n)) return n; }
}
// The person that shows the scale beside an empty page: 1.75 m, one body turned from a single outline (feet,
// shoulders, neck, head), so that the head never floats over it
const PERSON = [[13, 0], [15, 40], [17, 95], [21.5, 134], [20, 142], [7, 148], [6.5, 152], [10, 157], [11.5, 163], [10, 170], [5.5, 174.5], [2, 175]];
export function personObj({ name, at = [0, 0, 0] }) {
  const n = 16, v = PERSON.flatMap(([r, z]) => Array.from({ length: n }, (_, i) => [r4(r * Math.cos(2 * Math.PI * i / n)), r4(r * Math.sin(2 * Math.PI * i / n)), z])), top = (PERSON.length - 1) * n;
  const f = [[Array.from({ length: n }, (_, i) => n - 1 - i)], [Array.from({ length: n }, (_, i) => top + i)]];
  for (let k = 0; k < PERSON.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; f.push([[a, b, b + n, a + n]]); }
  return { id: newId(), name, kind: "furniture", color: "#9aa1ad", pos: at.map(r4), rot: [0, 0, 0], mesh: { v, f }, type: newId("t"), parent: "", made: "", smooth: 40, data: { scale: true } };
}
// is it that person? (by its name in scenes saved before it had the mark)
export const isScale = (o) => o.kind === "furniture" && !!((o.data && o.data.scale) || /^(İnsan \(ölçek\)|Person \(scale\))$/.test(o.name || ""));
