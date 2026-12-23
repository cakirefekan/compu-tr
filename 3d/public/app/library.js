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
const WOOD = "#b98a5e", DARK = "#5b4636", WHITE = "#eeeae2", FRAME = "#e9ecef", GLASS = "#9fd0ee", METAL = "#8a8f99", FABRIC = "#6f8fae", GREEN = "#5f9a52";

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
        { part: "sill", mesh: block(-w / 2 - 3, -d / 2 - 4, -3, w + 6, d / 2 + 4, 3), color: WHITE },
      ];
    },
  },
  door: {
    kind: "wall", params: { width: 90, height: 210, frame: 5, depth: 20 },
    make({ width: w, height: h, frame: t, depth: d }) {
      const fd = Math.min(d, 12);
      return [
        { part: "frame", mesh: join([block(-w / 2, -fd / 2, h - t, w, fd, t), block(-w / 2, -fd / 2, 0, t, fd, h - t), block(w / 2 - t, -fd / 2, 0, t, fd, h - t)]), color: FRAME },
        { part: "leaf", mesh: block(-w / 2 + t + 0.5, -2, 0.5, w - 2 * t - 1, 4, h - t - 1), color: WOOD },
        { part: "handle", mesh: join([cyl(w / 2 - t - 8, -5, 100, 1.2, 3), cyl(w / 2 - t - 8, 2, 100, 1.2, 3)].map(m => m)), color: METAL },
      ];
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
    kind: "floor", params: { width: 100, rise: 280, run: 28, steps: 16 },
    make({ width: w, rise, run, steps }) {
      const n = Math.max(2, Math.min(60, Math.round(steps))), sh = rise / n, treads = [];
      for (let i = 0; i < n; i++) treads.push(block(-w / 2, i * run, 0, w, run, sh * (i + 1)));
      return [{ part: "steps", mesh: solidStairs(w, run, sh, n), color: "#c8c2b6" }];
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
export function make(type, params) {
  const item = ITEMS[type];
  if (!item) return [];
  const p = { ...item.params };
  for (const k of Object.keys(p)) if (params && Number.isFinite(Number(params[k])) && Number(params[k]) > 0) p[k] = Number(params[k]);
  return item.make(p).map(x => ({ ...x, params: p }));
}
export const paramsOf = (type, params) => { const p = { ...(ITEMS[type]?.params || {}) }; for (const k of Object.keys(p)) if (params && Number(params[k]) > 0) p[k] = Number(params[k]); return p; };
export const keyOf = (type, params) => type + ":" + Object.entries(paramsOf(type, params)).map(([k, v]) => k + "=" + Math.round(v * 1000) / 1000).join(",");
