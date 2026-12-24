// 3d.compu.tr: the library. Every item is made here from its sizes (no model files): windows and
// doors that open their wall, furniture, stairs. An item is a group of parts, each a solid with
// its own colour (glass is see-through). Sizes in centimetres; the item stands on its origin,
// x along its width, y its depth (a window or a door: y across the wall, -y looking out), z up.
// make(type, params) -> [{part, mesh, color, opacity?}]
import * as M from "./mesh.js";

const move = (m, d) => ({ v: m.v.map(p => M.add(p, d)), f: m.f });
// a box from its lowest corner and its size
const block = (x, y, z, w, d, h) => move(M.box(w, d, h), [x + w / 2, y + d / 2, z]);
const cyl = (x, y, z, r, h, seg = 16) => move(M.cylinder(r, h, seg), [x, y, z]);
// parts of one colour in one mesh (each a closed solid of its own)
function join(list) {
  const v = [], f = [];
  for (const m of list) { const o = v.length; v.push(...m.v.map(p => p.slice())); f.push(...m.f.map(face => face.map(l => l.map(i => i + o)))); }
  return { v, f };
}
// an outline in the y-z plane (counter-clockwise or not) pulled along x from x0 to x1: a closed solid
function alongX(ring, x0, x1) {
  const v = [...ring.map(([y, z]) => [x0, y, z]), ...ring.map(([y, z]) => [x1, y, z])], k = ring.length;
  const f = [[ring.map((_, i) => i)], [ring.map((_, i) => k + i).reverse()]];
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; f.push([[i, k + i, k + j, j]]); }
  const m = { v, f };
  return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
}
const STONE = "#d9d4cb";
const CERAMIC = "#f5f6f5", WOOD = "#b98a5e", DARK = "#5b4636", WHITE = "#eeeae2", FRAME = "#e9ecef", GLASS = "#9fd0ee", METAL = "#8a8f99", FABRIC = "#6f8fae", GREEN = "#5f9a52";

export const ITEMS = {
  window: {
    kind: "wall", params: { width: 120, height: 120, sill: 90, frame: 6, depth: 20, panes: 2 },
    make({ width: w, height: h, frame: t, depth: d, panes }) {
      const n = Math.max(1, Math.min(6, Math.round(panes))), fd = Math.min(d, 8), y0 = -fd / 2;
      const bars = [block(-w / 2, y0, 0, w, fd, t), block(-w / 2, y0, h - t, w, fd, t), block(-w / 2, y0, t, t, fd, h - 2 * t), block(w / 2 - t, y0, t, t, fd, h - 2 * t)];
      const inner = (w - 2 * t - (n - 1) * t) / n;
      for (let i = 1; i < n; i++) bars.push(block(-w / 2 + t + i * inner + (i - 1) * t, y0, t, t, fd, h - 2 * t));
      return [
        { part: "frame", mesh: join(bars), color: FRAME },
        { part: "glass", mesh: block(-w / 2 + t, -0.4, t, w - 2 * t, 0.8, h - 2 * t), color: GLASS, opacity: 0.35 },
        // the outer sill (denizlik): 3 thick, 4 past the outer face and 3 past each jamb, a drip groove under
        // its nose (1 x 1, 1.5 in from its edge); the inner sill 2 thick, 2 proud of the inner face
        { part: "sill", name: { tr: "Denizlik", en: "Sill" }, mesh: alongX(dripSill(-d / 2 - 4, 0), -w / 2 - 3, w / 2 + 3), color: WHITE },
        { part: "innersill", name: { tr: "İç denizlik", en: "Inner sill" }, mesh: block(-w / 2 - 2, 0, -2, w + 4, d / 2 + 2, 2), color: WHITE },
      ];
    },
  },
  door: {
    // leaf: "single" | "double" (two leaves, each half) | "sliding" (the leaf runs on a rail on the inner face);
    // hinge: the side the (single) leaf hangs on; swing: into the room ("in", the side of +y) or out
    kind: "wall", params: { width: 90, height: 210, frame: 5, depth: 20, leaf: "single", hinge: "left", swing: "in" },
    make({ width: w, height: h, frame: t, depth: d, leaf, hinge }) {
      // the threshold (eşik): a 2 cm stone plate across the wall, between the frames; the leaf clears it
      const TH = 2, fd = Math.min(d, 12), lw = w - 2 * t - 1, lh = h - t - 1 - TH, frame = { part: "frame", mesh: join([block(-w / 2, -fd / 2, h - t, w, fd, t), block(-w / 2, -fd / 2, 0, t, fd, h - t), block(w / 2 - t, -fd / 2, 0, t, fd, h - t)]), color: FRAME };
      const sill = { part: "threshold", name: { tr: "Eşik", en: "Threshold" }, mesh: block(-w / 2 + t, -d / 2, 0, w - 2 * t, d, TH), color: STONE };
      if (leaf === "double") return [frame, sill,
        { part: "leaf", mesh: join([block(-w / 2 + t + 0.5, -2, TH + 0.5, lw / 2 - 0.5, 4, lh), block(0.5, -2, TH + 0.5, lw / 2 - 0.5, 4, lh)]), color: WOOD },
        { part: "handle", mesh: join([cyl(-4, -5, 100, 1.2, 3), cyl(4, -5, 100, 1.2, 3)]), color: METAL }];
      if (leaf === "sliding") {
        // the leaf beside the opening on the inner face, open, on its rail
        const y = d / 2 + 1.5, sx = hinge === "right" ? 1 : -1;
        return [frame, sill,
          { part: "leaf", mesh: block(sx * w / 2 - (sx > 0 ? 0 : lw) + sx * 0, y, 0.5, lw, 4, lh + TH), color: WOOD },
          { part: "rail", mesh: block(-w / 2 - (sx < 0 ? lw : 0), y - 1, h + 2, 2 * w, 6, 4), color: METAL }];
      }
      const hx = hinge === "right" ? -1 : 1;
      return [frame, sill,
        { part: "leaf", mesh: block(-w / 2 + t + 0.5, -2, TH + 0.5, lw, 4, lh), color: WOOD },
        { part: "handle", mesh: join([cyl(hx * (w / 2 - t - 8), -5, 100, 1.2, 3), cyl(hx * (w / 2 - t - 8), 2, 100, 1.2, 3)]), color: METAL }];
    },
  },
  table: {
    kind: "floor", params: { width: 140, depth: 80, height: 75, top: 4 },
    make({ width: w, depth: d, height: h, top }) {
      const leg = 5, i = 6;
      return [
        { part: "top", mesh: block(-w / 2, -d / 2, h - top, w, d, top), color: WOOD },
        { part: "legs", mesh: join([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => block(sx * (w / 2 - i) - leg / 2, sy * (d / 2 - i) - leg / 2, 0, leg, leg, h - top))), color: DARK },
      ];
    },
  },
  chair: {
    kind: "floor", params: { width: 45, depth: 48, height: 85, seat: 45 },
    make({ width: w, depth: d, height: h, seat: s }) {
      const leg = 4, t = 4;
      return [
        { part: "seat", mesh: block(-w / 2, -d / 2, s - t, w, d, t), color: WOOD },
        { part: "legs", mesh: join([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => block(sx * (w / 2 - 3) - leg / 2, sy * (d / 2 - 3) - leg / 2, 0, leg, leg, s - t))), color: DARK },
        { part: "back", mesh: join([block(-w / 2, d / 2 - 3, s, 3, 3, h - s), block(w / 2 - 3, d / 2 - 3, s, 3, 3, h - s), block(-w / 2, d / 2 - 3, h - 14, w, 3, 14)]), color: WOOD },
      ];
    },
  },
  sofa: {
    kind: "floor", params: { width: 200, depth: 90, height: 80, seats: 3 },
    make({ width: w, depth: d, height: h, seats }) {
      const n = Math.max(1, Math.min(5, Math.round(seats))), arm = 18, base = 20, seatH = 42;
      const cw = (w - 2 * arm) / n, cushions = [];
      for (let i = 0; i < n; i++) cushions.push(block(-w / 2 + arm + i * cw + 0.5, -d / 2 + 2, base, cw - 1, d - 22, seatH - base));
      return [
        { part: "base", mesh: join([block(-w / 2, -d / 2, 6, w, d, base - 6), block(-w / 2, d / 2 - 20, base, w, 20, h - base), block(-w / 2, -d / 2, base, arm, d - 20, 62 - base), block(w / 2 - arm, -d / 2, base, arm, d - 20, 62 - base)]), color: FABRIC },
        { part: "cushions", mesh: join(cushions), color: "#7f9fbd" },
        { part: "feet", mesh: join([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => block(sx * (w / 2 - 8) - 2, sy * (d / 2 - 8) - 2, 0, 4, 4, 6))), color: DARK },
      ];
    },
  },
  bed: {
    kind: "floor", params: { width: 160, depth: 205, height: 45 },
    make({ width: w, depth: d, height: h }) {
      const frameH = h - 20;
      return [
        { part: "frame", mesh: join([block(-w / 2, -d / 2, 5, w, d, frameH - 5), block(-w / 2, d / 2 - 6, 5, w, 6, 100)]), color: WOOD },
        { part: "mattress", mesh: block(-w / 2 + 3, -d / 2 + 3, frameH, w - 6, d - 12, 20), color: WHITE },
        { part: "pillows", mesh: join(w > 120 ? [block(-w / 2 + 10, d / 2 - 52, h, w / 2 - 15, 38, 12), block(5, d / 2 - 52, h, w / 2 - 15, 38, 12)] : [block(-w / 2 + 10, d / 2 - 52, h, w - 20, 38, 12)]), color: "#dfe7ef" },
        { part: "feet", mesh: join([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => block(sx * (w / 2 - 6) - 3, sy * (d / 2 - 6) - 3, 0, 6, 6, 5))), color: DARK },
      ];
    },
  },
  wardrobe: {
    kind: "floor", params: { width: 120, depth: 60, height: 210, doors: 2 },
    make({ width: w, depth: d, height: h, doors }) {
      const n = Math.max(1, Math.min(4, Math.round(doors))), dw = w / n, fronts = [], handles = [];
      for (let i = 0; i < n; i++) {
        fronts.push(block(-w / 2 + i * dw + 0.3, -d / 2 - 2, 8, dw - 0.6, 2, h - 9));
        const hx = -w / 2 + i * dw + (i % 2 ? 5 : dw - 5);
        handles.push(block(hx - 0.8, -d / 2 - 4, h / 2 - 15, 1.6, 2, 30));
      }
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 8, w, d, h - 8), block(-w / 2 + 2, -d / 2 + 4, 0, w - 4, d - 4, 8)]), color: WHITE },
        { part: "doors", mesh: join(fronts), color: "#d8d2c6" },
        { part: "handles", mesh: join(handles), color: METAL },
      ];
    },
  },
  shelf: {
    kind: "floor", params: { width: 90, depth: 30, height: 180, shelves: 5 },
    make({ width: w, depth: d, height: h, shelves }) {
      const n = Math.max(2, Math.min(12, Math.round(shelves))), t = 2;
      const boards = [block(-w / 2, -d / 2, 0, t, d, h), block(w / 2 - t, -d / 2, 0, t, d, h), block(-w / 2 + t, d / 2 - 1, 0, w - 2 * t, 1, h)];
      for (let i = 0; i < n; i++) boards.push(block(-w / 2 + t, -d / 2, (i * (h - t)) / (n - 1), w - 2 * t, d - 1, t));
      return [{ part: "body", mesh: join(boards), color: WOOD }];
    },
  },
  counter: {
    kind: "floor", params: { width: 240, depth: 60, height: 90, doors: 4 },
    make({ width: w, depth: d, height: h, doors }) {
      const n = Math.max(1, Math.min(8, Math.round(doors))), dw = w / n, fronts = [], handles = [];
      for (let i = 0; i < n; i++) {
        fronts.push(block(-w / 2 + i * dw + 0.3, -d / 2 - 2, 10, dw - 0.6, 2, h - 14));
        handles.push(block(-w / 2 + i * dw + dw / 2 - 8, -d / 2 - 4, h - 12, 16, 2, 1.5));
      }
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 10, w, d, h - 14), block(-w / 2, -d / 2 + 6, 0, w, d - 6, 10)]), color: WHITE },
        { part: "top", mesh: block(-w / 2, -d / 2 - 3, h - 4, w, d + 3, 4), color: "#4d4f53" },
        { part: "doors", mesh: join(fronts), color: "#c9d3dc" },
        { part: "handles", mesh: join(handles), color: METAL },
      ];
    },
  },
  stairs: {
    // floor to floor of a 3.00 storey: 17 risers of 17.6 (the sized stair in recipes.js works them out)
    kind: "floor", params: { width: 100, rise: 300, run: 28, steps: 17 },
    make({ width: w, rise, run, steps }) {
      const n = Math.max(2, Math.min(60, Math.round(steps)));
      return [{ part: "steps", mesh: solidStairs(w, run, rise / n, n), color: "#c8c2b6" }];
    },
  },
  // ---- wet rooms and the kitchen: the back at +y/2 (against the wall), the front at -y/2
  wc: {
    kind: "floor", params: { width: 38, depth: 70, height: 40 },
    make({ width: w, depth: d, height: h }) {
      const bowl = { v: M.cylinder(w / 2, h - 4, 24).v.map(([x, y, z]) => [x, y * 1.35, z]), f: M.cylinder(w / 2, h - 4, 24).f };
      return [
        { part: "bowl", mesh: join([move(bowl, [0, d / 2 - 18 - w * 0.68, 0]), block(-w / 2 + 2, d / 2 - 20, 0, w - 4, 6, h - 4)]), color: CERAMIC },
        { part: "seat", mesh: move({ v: M.cylinder(w / 2 + 1, 3, 24).v.map(([x, y, z]) => [x, y * 1.35, z]), f: M.cylinder(w / 2 + 1, 3, 24).f }, [0, d / 2 - 18 - w * 0.68, h - 4]), color: WHITE },
        { part: "cistern", mesh: block(-w / 2 - 2, d / 2 - 16, h - 4, w + 4, 16, 38), color: CERAMIC },
      ];
    },
  },
  basin: {
    kind: "floor", params: { width: 55, depth: 45, height: 85 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "basin", mesh: join([block(-w / 2, -d / 2, h - 16, w, d, 4), block(-w / 2, -d / 2, h - 12, w, 4, 12), block(-w / 2, d / 2 - 4, h - 12, w, 4, 12), block(-w / 2, -d / 2 + 4, h - 12, 4, d - 8, 12), block(w / 2 - 4, -d / 2 + 4, h - 12, 4, d - 8, 12)]), color: CERAMIC },
        { part: "pedestal", mesh: cyl(0, d / 2 - 14, 0, 9, h - 16, 16), color: CERAMIC },
        { part: "tap", mesh: join([cyl(0, d / 2 - 6, h, 1.5, 12), block(-1.5, d / 2 - 16, h + 9, 3, 10, 2)]), color: METAL },
      ];
    },
  },
  shower: {
    kind: "floor", params: { width: 90, depth: 90, height: 10 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "tray", mesh: block(-w / 2, -d / 2, 0, w, d, h), color: CERAMIC },
        { part: "glass", mesh: join([block(-w / 2, -d / 2, h, w, 1, 190), block(-w / 2, -d / 2 + 1, h, 1, d - 1, 190)]), color: GLASS, opacity: 0.3 },
        { part: "head", mesh: join([cyl(w / 2 - 15, d / 2 - 5, h, 1.2, 190), cyl(w / 2 - 15, d / 2 - 15, h + 185, 8, 1.5)]), color: METAL },
      ];
    },
  },
  bath: {
    kind: "floor", params: { width: 170, depth: 75, height: 55 },
    make({ width: w, depth: d, height: h }) {
      const r = 7;
      return [{ part: "tub", mesh: join([block(-w / 2, -d / 2, 0, w, d, 10), block(-w / 2, -d / 2, 10, w, r, h - 10), block(-w / 2, d / 2 - r, 10, w, r, h - 10), block(-w / 2, -d / 2 + r, 10, r, d - 2 * r, h - 10), block(w / 2 - r, -d / 2 + r, 10, r, d - 2 * r, h - 10)]), color: CERAMIC },
        { part: "tap", mesh: cyl(w / 2 - 15, d / 2 - 3, h, 1.5, 15), color: METAL }];
    },
  },
  sink: {
    kind: "floor", params: { width: 120, depth: 60, height: 90 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 10, w, d, h - 14), block(-w / 2, -d / 2 + 6, 0, w, d - 6, 10)]), color: WHITE },
        { part: "top", mesh: block(-w / 2, -d / 2 - 3, h - 4, w, d + 3, 4), color: "#4d4f53" },
        { part: "bowls", mesh: join([block(-w / 2 + 8, -d / 2 + 8, h - 0.4, 40, d - 18, 0.6), block(-w / 2 + 52, -d / 2 + 8, h - 0.4, 32, d - 18, 0.6)]), color: METAL },
        { part: "tap", mesh: join([cyl(-w / 2 + 48, d / 2 - 6, h, 1.5, 25), block(-w / 2 + 46.5, d / 2 - 24, h + 22, 3, 18, 2)]), color: METAL },
        { part: "doors", mesh: join([0, 1].map(i => block(-w / 2 + i * w / 2 + 0.3, -d / 2 - 2, 10, w / 2 - 0.6, 2, h - 14))), color: "#c9d3dc" },
      ];
    },
  },
  hob: {
    kind: "floor", params: { width: 60, depth: 60, height: 90 },
    make({ width: w, depth: d, height: h }) {
      const burners = [[-w / 4, -d / 4, 9], [w / 4, -d / 4, 7], [-w / 4, d / 4, 7], [w / 4, d / 4, 9]].map(([x, y, r]) => cyl(x, y, h, r, 1.2, 20));
      return [
        { part: "body", mesh: block(-w / 2, -d / 2, 0, w, d, h - 4), color: "#d9dcdf" },
        { part: "top", mesh: block(-w / 2, -d / 2, h - 4, w, d, 4), color: "#26282b" },
        { part: "burners", mesh: join(burners), color: "#55585c" },
        { part: "oven", mesh: join([block(-w / 2 + 4, -d / 2 - 1.5, 12, w - 8, 1.5, h - 30), block(-w / 2 + 8, -d / 2 - 4, h - 22, w - 16, 2, 2)]), color: "#3b3e42" },
      ];
    },
  },
  plant: {
    kind: "floor", params: { height: 120, pot: 35 },
    make({ height: h, pot: p }) {
      return [
        { part: "pot", mesh: cyl(0, 0, 0, p / 2, p * 0.9, 20), color: "#b5654a" },
        { part: "leaves", mesh: move(M.sphere((h - p) / 2, 16, 8), [0, 0, p * 0.8]), color: GREEN },
      ];
    },
  },
};
// an outer sill's section (y, z): from its nose at y0 to y1, 3 thick under z = 0, a 1 x 1 drip groove
// 1.5 in from the nose
const dripSill = (y0, y1) => [[y0, -3], [y0 + 1.5, -3], [y0 + 1.5, -2], [y0 + 2.5, -2], [y0 + 2.5, -3], [y1, -3], [y1, 0], [y0, 0]];
// one closed solid for a straight stair: its side outline (a saw-tooth) pulled across its width
function solidStairs(w, run, sh, n) {
  const ring = [[0, 0]];
  for (let i = 0; i < n; i++) { ring.push([i * run, (i + 1) * sh]); ring.push([(i + 1) * run, (i + 1) * sh]); }
  ring.push([n * run, 0]);
  // the outline in the y-z plane at x = -w/2, then to +w/2
  const v = [...ring.map(([y, z]) => [-w / 2, y, z]), ...ring.map(([y, z]) => [w / 2, y, z])], k = ring.length;
  const f = [[ring.map((_, i) => i)], [ring.map((_, i) => k + i).reverse()]];
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; f.push([[i, k + i, k + j, j]]); }
  let m = { v, f };
  if (M.volume(m) < 0) m = { v, f: f.map(face => face.map(l => l.slice().reverse())) };
  return m;
}
export const TYPES = Object.keys(ITEMS);
// an item's sizes: its defaults, with the given numbers (> 0) and words (an option such as a door's leaf)
export const paramsOf = (type, params) => {
  const p = { ...(ITEMS[type]?.params || {}) };
  for (const k of Object.keys(p)) {
    if (!params || params[k] == null) continue;
    if (typeof p[k] === "string") { if (typeof params[k] === "string" && params[k]) p[k] = params[k]; }
    else if (Number(params[k]) > 0) p[k] = Number(params[k]);
  }
  return p;
};
export function make(type, params) {
  const item = ITEMS[type];
  if (!item) return [];
  const p = paramsOf(type, params);
  return item.make(p).map(x => ({ ...x, params: p }));
}
export const keyOf = (type, params) => type + ":" + Object.entries(paramsOf(type, params)).map(([k, v]) => k + "=" + (typeof v === "string" ? v : Math.round(v * 1000) / 1000)).join(",");
// a door's options, for the panel
export const DOOR_OPTIONS = { leaf: ["single", "double", "sliding"], hinge: ["left", "right"], swing: ["in", "out"] };
