// 3d.compu.tr: the library. Every item is made here from its sizes (no model files): windows and
// doors that open their wall, furniture, stairs. An item is a group of parts, each a solid with
// its own colour (glass is see-through). Sizes in centimetres; the item stands on its origin,
// x along its width, y its depth (a window or a door: y across the wall, -y looking out), z up.
// make(type, params) -> [{part, mesh, color, opacity?, smooth?}] (smooth: the part's softening angle)
import * as M from "../core/mesh.js";

// the library's items under their headings (strings.js: libg_..., lib_...)
export const LIB_GROUPS = [["openings", ["window", "door"]], ["wet", ["wc", "basin", "mirror", "shower", "bath", "washer"]], ["kitchen", ["counter", "sink", "dishwasher", "hob", "hood", "wallcab", "fridge"]],
  ["living", ["table", "chair", "sofa", "coffeetable", "tvunit", "rug", "shelf", "shoecab", "radiator"]], ["sleep", ["bed", "nightstand", "wardrobe", "desk"]], ["light", ["ceilinglight", "pendant"]], ["plants", ["plant", "shrub", "tree"]], ["stairs", ["stairs"]]];
// Sizes that follow from what the item stands in are not asked of the reader: out (the facade's coats on the
// window's wall), floor (the screed and the finish a door's threshold stands on), finish (the plaster its frame covers)
const DERIVED = new Set(["out", "floor", "finish"]);
export const shownSizes = (params) => Object.keys(params).filter(k => !DERIVED.has(k) && (typeof params[k] !== "string" || DOOR_OPTIONS[k]));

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
// ---------- plants: soft masses of foliage on a trunk that runs up into them ----------
// a ball of foliage: an icosahedron split twice (smooth, no facet lines), its radius varied a little
// at every corner (seeded, so twins match), stretched to rx, ry, rz and set at c
function foliage(c, rx, ry, rz, rnd) {
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(q => M.norm(q));
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < 2; k++) {
    const mid = new Map(), m = (a, b) => { const key = a < b ? a + "_" + b : b + "_" + a; if (!mid.has(key)) { v.push(M.norm(M.mul(M.add(v[a], v[b]), 0.5))); mid.set(key, v.length - 1); } return mid.get(key); };
    f = f.flatMap(([a, b, c2]) => { const ab = m(a, b), bc = m(b, c2), ca = m(c2, a); return [[a, ab, ca], [b, bc, ab], [c2, ca, bc], [ab, bc, ca]]; });
  }
  v = v.map(q => { const j = 1 + (rnd() - 0.5) * 0.08; return [c[0] + q[0] * rx * j, c[1] + q[1] * ry * j, c[2] + q[2] * rz * j]; });
  return { v, f: f.map(tr => [tr]) };
}
// a tapered round bar from a (radius ra) to b (radius rb), n sides: a trunk, a branch
function bar(a, b, ra, rb, n = 8) {
  const d = M.norm(M.sub(b, a)), [u, w] = M.basis(d), v = [];
  for (const [p, r] of [[a, ra], [b, rb]]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; v.push(M.add(p, M.add(M.mul(u, r * Math.cos(t)), M.mul(w, r * Math.sin(t))))); }
  const f = [[[...Array(n).keys()].reverse()], [[...Array(n).keys()].map(i => n + i)]];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
  const m = { v, f };
  return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
}
// a worktop (w wide, d deep, its top at h, 4 thick, 3 proud at the front) with rectangular holes in it
// ([x0, x1, y0, y1], side by side along x): boxes round them
function topWithHoles(w, d, h, holes) {
  const y0 = -d / 2 - 3, y1 = d / 2, out = [], xs = holes.slice().sort((a, b) => a[0] - b[0]);
  let x = -w / 2;
  for (const [a0, a1, b0, b1] of xs) {
    if (a0 > x) out.push(block(x, y0, h - 4, a0 - x, y1 - y0, 4));
    out.push(block(a0, y0, h - 4, a1 - a0, b0 - y0, 4), block(a0, b1, h - 4, a1 - a0, y1 - b1, 4));
    x = a1;
  }
  if (w / 2 > x) out.push(block(x, y0, h - 4, w / 2 - x, y1 - y0, 4));
  return out;
}
// a long leaf: a thin, pointed mass from base along dir, len long, w wide (a house plant's)
function leaf(base, dir, len, w, rnd) {
  const m = foliage([0, 0, 0], w, w * 0.22, len / 2, rnd), d = M.norm(dir), [u, v] = M.basis(d);
  return { v: m.v.map(([x, y, z]) => { const k = 1 - Math.pow(Math.abs(z) / (len / 2), 3) * 0.6; return M.add(M.add(base, M.mul(d, z + len / 2)), M.add(M.mul(u, x * k), M.mul(v, y * k))); }), f: m.f };
}
// a conifer's tier: a cone of branches, base radius r at zb, h high, its underside lifted to a shallow
// point (so it reads as drooping branches, not a plate), its rim a little uneven
function tier(zb, r, h, n, rnd) {
  const v = [[0, 0, zb + h], [0, 0, zb + h * 0.28]];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, rr = r * (0.9 + rnd() * 0.18); v.push([rr * Math.cos(t), rr * Math.sin(t), zb + (rnd() - 0.5) * h * 0.08]); }
  const f = [];
  for (let i = 0; i < n; i++) { const a = 2 + i, b = 2 + ((i + 1) % n); f.push([[0, a, b]], [[1, b, a]]); }
  const m = { v, f };
  return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
}
// a crown made as wide as asked (D, both ways, about the trunk's axis) and its top at h: its masses
// and the limbs that carry them (moved with them), in place
function fit(masses, limbs, D, h) {
  const b = M.bounds(masses.flatMap(m => m.v)), cx = (b.lo[0] + b.hi[0]) / 2, cy = (b.lo[1] + b.hi[1]) / 2;
  const kx = D / Math.max(1, b.hi[0] - b.lo[0]), ky = D / Math.max(1, b.hi[1] - b.lo[1]), dz = h - b.hi[2];
  const to = ([x, y, z]) => [(x - cx) * kx, (y - cy) * ky, z + dz];
  for (const m of masses) m.v = m.v.map(to);
  // a limb's start stays on the trunk; its end goes with the crown
  for (const m of limbs) { const n = m.v.length / 2; m.v = m.v.map((q, i) => i < n ? q : to(q)); }
}
// numbers from a seed (the same sizes give the same tree)
function seeded(seed) { let a = Math.round(seed * 1000) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const LEAF = "#5d8c45", LEAF_LIGHT = "#7aa65a", BARK = "#6e5039", CONIFER = "#3d6447", CONIFER_LIGHT = "#4c7652";
const STONE = "#d9d4cb";
const CERAMIC = "#f5f6f5", WOOD = "#b98a5e", DARK = "#5b4636", WHITE = "#eeeae2", FRAME = "#e9ecef", GLASS = "#9fd0ee", METAL = "#8a8f99", FABRIC = "#6f8fae", GREEN = "#5f9a52";

// the counts an item's maker keeps between limits (a formula's result is held to them too, attrs.js solve)
export const LIMITS = { window: { panes: [1, 6] }, sofa: { seats: [1, 5] }, wardrobe: { doors: [1, 4] }, shelf: { shelves: [2, 12] }, counter: { doors: [1, 8] }, stairs: { steps: [2, 60] }, wallcab: { doors: [1, 6] } };
const lim = (type, key, v) => { const [lo, hi] = LIMITS[type][key]; return Math.max(lo, Math.min(hi, Math.round(v))); };
export const ITEMS = {
  window: {
    // sill: from the finished floor; floor: how much higher that is than the storey's level (0 until it is laid)
    kind: "wall", params: { width: 120, height: 120, sill: 90, frame: 6, depth: 20, panes: 2, out: 0, floor: 0 },
    make({ width: w, height: h, frame: t, depth: d, panes, out = 0 }) {
      const n = lim("window", "panes", panes), fd = Math.min(d, 8), y0 = -fd / 2;
      const bars = [block(-w / 2, y0, 0, w, fd, t), block(-w / 2, y0, h - t, w, fd, t), block(-w / 2, y0, t, t, fd, h - 2 * t), block(w / 2 - t, y0, t, t, fd, h - 2 * t)];
      const inner = (w - 2 * t - (n - 1) * t) / n;
      for (let i = 1; i < n; i++) bars.push(block(-w / 2 + t + i * inner + (i - 1) * t, y0, t, t, fd, h - 2 * t));
      return [
        { part: "frame", mesh: join(bars), color: FRAME },
        { part: "glass", mesh: block(-w / 2 + t, -0.4, t, w - 2 * t, 0.8, h - 2 * t), color: GLASS, opacity: 0.35 },
        // the outer sill (denizlik): 3 thick, 4 past the facade's finished face (out: the coats on the wall's
        // outer face: a render, an insulation), 10 past the bare face at least, and 3 past each jamb, a drip
        // groove under its nose (1 x 1, 1.5 in from its edge); the inner sill 2 thick, 5 proud of the inner
        // face (2 past the plaster)
        { part: "sill", name: { tr: "Denizlik", en: "Sill" }, mesh: alongX(dripSill(-d / 2 - Math.max(10, out + 4), 0), -w / 2 - 3, w / 2 + 3), color: WHITE },
        { part: "innersill", name: { tr: "İç denizlik", en: "Inner sill" }, mesh: block(-w / 2 - 2, 0, -2, w + 4, d / 2 + 5, 2), color: WHITE },
      ];
    },
  },
  door: {
    // leaf: "single" | "double" (two leaves, each half) | "sliding" (the leaf runs on a rail on the inner face);
    // hinge: the side the (single) leaf hangs on; swing: into the room ("in", the side of +y) or out
    // floor: how much higher the finished floor is than the opening's bottom (the slab): the threshold
    // and the frame stand on the finished floor, the screed runs under them through the opening
    // finish: the plaster's thickness on each face: the frame (kasa) is as deep as the wall and its plaster,
    // the architraves (pervaz, 7 x 1.5) cover its joint with the plaster on both faces
    kind: "wall", params: { width: 90, height: 210, frame: 5, depth: 20, leaf: "single", hinge: "left", swing: "in", floor: 0, finish: 3 },
    make({ width: w, height: h, frame: t, depth: d, leaf, hinge, floor, finish }) {
      // the threshold (eşik): a 2 cm stone plate across the wall, between the frames, its top the finished
      // floor (on the slab when no floor is laid); the leaf clears it; handles 100 over the floor
      const TH = 2, F = Math.max(0, Math.min(30, floor || 0)), z0 = Math.max(0, F - TH), fn = Math.max(0, Math.min(10, finish ?? 3)), fd = d + 2 * fn, lw = w - 2 * t - 1, lh = h - t - 1 - Math.max(F, TH), lz = Math.max(F, TH) + 0.5, hz = Math.max(F, 0) + 100;
      const frame = { part: "frame", mesh: join([block(-w / 2, -fd / 2, h - t, w, fd, t), block(-w / 2, -fd / 2, z0, t, fd, h - t - z0), block(w / 2 - t, -fd / 2, z0, t, fd, h - t - z0)]), color: FRAME };
      const AW = 7, AT = 1.5, arch = [];
      for (const sy of [-1, 1]) {
        const y = sy > 0 ? fd / 2 : -fd / 2 - AT;
        arch.push(block(-w / 2 - AW + 1, y, F, AW, AT, h - F + AW - 1), block(w / 2 - 1, y, F, AW, AT, h - F + AW - 1), block(-w / 2 + 1, y, h - 1, w - 2, AT, AW));
      }
      const architrave = { part: "architrave", name: { tr: "Pervaz", en: "Architrave" }, mesh: join(arch), color: FRAME };
      const sill = { part: "threshold", name: { tr: "Eşik", en: "Threshold" }, mesh: block(-w / 2 + t, -d / 2, z0, w - 2 * t, d, TH), color: STONE };
      if (leaf === "double") return [frame, architrave, sill,
        { part: "leaf", mesh: join([block(-w / 2 + t + 0.5, -2, lz, lw / 2 - 0.5, 4, lh), block(0.5, -2, lz, lw / 2 - 0.5, 4, lh)]), color: WOOD },
        { part: "handle", mesh: join([cyl(-4, -5, hz, 1.2, 3), cyl(4, -5, hz, 1.2, 3)]), color: METAL }];
      if (leaf === "sliding") {
        // the leaf beside the opening on the inner face, open, on its rail, as wide as the opening
        const y = d / 2 + 4, sx = hinge === "right" ? 1 : -1, sw = w + 4;   // clear of the wall's plaster
        return [frame, architrave, sill,
          { part: "leaf", mesh: block(sx > 0 ? w / 2 - 2 : -w / 2 - sw + 2, y, F + 0.5, sw, 4, h + 1 - F), color: WOOD },
          { part: "rail", mesh: block(-w / 2 - (sx < 0 ? sw : 0), y - 1, h + 2, w + sw, 6, 4), color: METAL }];
      }
      // a lever handle on each face away from the hinge: a rose on the leaf, a stem out of it and the lever
      // turned in toward the leaf's middle
      const hx = hinge === "right" ? -1 : 1, x = hx * (w / 2 - t - 8), lev = (sy) => {
        const f = sy > 0 ? 2 : -2, out = (a, b) => (sy > 0 ? [f + a, b - a] : [f - b, b - a]);
        const [r0, rd] = out(0, 1), [s0, sd] = out(1, 5), [l0, ld] = out(5, 7);
        return [block(x - 2, r0, hz - 4, 4, rd, 8), block(x - 1, s0, hz - 1, 2, sd, 2), block(hx > 0 ? x - 12 : x, l0, hz - 1, 13, ld, 2)];
      };
      return [frame, architrave, sill,
        { part: "leaf", mesh: block(-w / 2 + t + 0.5, -2, lz, lw, 4, lh), color: WOOD },
        { part: "handle", mesh: join([...lev(-1), ...lev(1)]), color: METAL }];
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
      const n = lim("sofa", "seats", seats), arm = 18, base = 20, seatH = 42;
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
      const n = lim("wardrobe", "doors", doors), dw = w / n, fronts = [], handles = [];
      for (let i = 0; i < n; i++) {
        fronts.push(block(-w / 2 + i * dw + 0.3, -d / 2 - 2.2, 8, dw - 0.6, 2, h - 9));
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
      const n = lim("shelf", "shelves", shelves), t = 2;
      const boards = [block(-w / 2, -d / 2, 0, t, d, h), block(w / 2 - t, -d / 2, 0, t, d, h), block(-w / 2 + t, d / 2 - 1, 0, w - 2 * t, 1, h)];
      for (let i = 0; i < n; i++) boards.push(block(-w / 2 + t, -d / 2, (i * (h - t)) / (n - 1), w - 2 * t, d - 1, t));
      return [{ part: "body", mesh: join(boards), color: WOOD }];
    },
  },
  counter: {
    kind: "floor", params: { width: 240, depth: 60, height: 90, doors: 4 },
    make({ width: w, depth: d, height: h, doors }) {
      const n = lim("counter", "doors", doors), dw = w / n, fronts = [], handles = [];
      for (let i = 0; i < n; i++) {
        fronts.push(block(-w / 2 + i * dw + 0.3, -d / 2 - 2.2, 10, dw - 0.6, 2, h - 14));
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
      const n = lim("stairs", "steps", steps);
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
      const holes = [[-w / 2 + 8, -w / 2 + 48, -d / 2 + 8, d / 2 - 10], [-w / 2 + 52, -w / 2 + 84, -d / 2 + 8, d / 2 - 10]];
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 10, w, d, h - 14), block(-w / 2, -d / 2 + 6, 0, w, d - 6, 10)]), color: WHITE },
        // the worktop with the two bowls let into it (each an open box 16 deep under its hole)
        { part: "top", mesh: join(topWithHoles(w, d, h, holes)), color: "#4d4f53" },
        { part: "bowls", mesh: join(holes.flatMap(([x0, x1, y0, y1]) => [block(x0, y0, h - 20, x1 - x0, y1 - y0, 1), block(x0, y0, h - 19, 1, y1 - y0, 15), block(x1 - 1, y0, h - 19, 1, y1 - y0, 15), block(x0 + 1, y0, h - 19, x1 - x0 - 2, 1, 15), block(x0 + 1, y1 - 1, h - 19, x1 - x0 - 2, 1, 15)])), color: METAL },
        { part: "tap", mesh: join([cyl(-w / 2 + 48, d / 2 - 6, h, 1.5, 17), block(-w / 2 + 46.5, d / 2 - 22, h + 14, 3, 16, 2)]), color: METAL },
        { part: "doors", mesh: join([0, 1].map(i => block(-w / 2 + i * w / 2 + 0.3, -d / 2 - 2.2, 10, w / 2 - 0.6, 2, h - 14))), color: "#c9d3dc" },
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
  // ---- more of the kitchen, the bedroom, the living room and the entrance (the back at +y/2, against the wall)
  fridge: {
    // hinge: the side its doors hang on, seen from the front ("left": the handles on the right)
    kind: "floor", params: { width: 60, depth: 65, height: 185, hinge: "left" },
    make({ width: w, depth: d, height: h, hinge = "left" }) {
      const split = Math.round(h * 0.62), hx = hinge === "right" ? -w / 2 + 4 : w / 2 - 6;
      return [
        { part: "body", mesh: block(-w / 2, -d / 2 + 2, 0, w, d - 2, h), color: "#e4e7ea" },
        { part: "doors", mesh: join([block(-w / 2 + 0.3, -d / 2, 2, w - 0.6, 2, split - 2.5), block(-w / 2 + 0.3, -d / 2, split + 0.5, w - 0.6, 2, h - split - 1)]), color: "#eef0f2" },
        { part: "handles", mesh: join([block(hx, -d / 2 - 3, split - 45, 2, 3, 35), block(hx, -d / 2 - 3, split + 8, 2, 3, 30)]), color: METAL },
      ];
    },
  },
  wallcab: {
    // hung on the wall: its bottom 145 over the floor (55 over a 90 worktop), 35 deep
    kind: "floor", params: { width: 120, depth: 35, height: 70, doors: 2, at: 145 },
    make({ width: w, depth: d, height: h, doors, at }) {
      const n = lim("wallcab", "doors", doors), dw = w / n, z = at;
      return [
        { part: "body", mesh: block(-w / 2, -d / 2 + 2, z, w, d - 2, h), color: WHITE },
        { part: "doors", mesh: join(Array.from({ length: n }, (_, i) => block(-w / 2 + i * dw + 0.3, -d / 2, z + 0.3, dw - 0.6, 2, h - 0.6))), color: "#c9d3dc" },
        { part: "handles", mesh: join(Array.from({ length: n }, (_, i) => block(-w / 2 + i * dw + dw / 2 - 8, -d / 2 - 2, z + 4, 16, 2, 1.5))), color: METAL },
      ];
    },
  },
  hood: {
    // over the hob: its bottom 65 over the hob (155 over the floor), a chimney up to the ceiling's line
    kind: "floor", params: { width: 60, depth: 50, height: 95, at: 155 },
    make({ width: w, depth: d, height: h, at }) {
      return [
        { part: "body", mesh: block(-w / 2, -d / 2, at, w, d, 12), color: "#b9bec4" },
        { part: "chimney", mesh: block(-14, d / 2 - 26, at + 12, 28, 24, Math.max(10, h - 12)), color: "#b9bec4" },
      ];
    },
  },
  nightstand: {
    kind: "floor", params: { width: 45, depth: 40, height: 50 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2 + 2, 8, w, d - 2, h - 8), block(-w / 2 + 3, -d / 2 + 5, 0, w - 6, d - 8, 8)]), color: WOOD },
        { part: "drawers", mesh: join([block(-w / 2 + 0.5, -d / 2, 9, w - 1, 2, (h - 10) / 2 - 0.5), block(-w / 2 + 0.5, -d / 2, 9 + (h - 10) / 2 + 0.5, w - 1, 2, (h - 10) / 2 - 0.5)]), color: "#c9a27a" },
      ];
    },
  },
  desk: {
    kind: "floor", params: { width: 120, depth: 60, height: 75 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "top", mesh: block(-w / 2, -d / 2, h - 3, w, d, 3), color: WOOD },
        { part: "drawers", mesh: block(w / 2 - 42, -d / 2 + 2, 2, 40, d - 4, h - 5), color: WHITE },
        { part: "legs", mesh: join([block(-w / 2 + 2, -d / 2 + 2, 0, 4, 4, h - 3), block(-w / 2 + 2, d / 2 - 6, 0, 4, 4, h - 3)]), color: DARK },
      ];
    },
  },
  coffeetable: {
    kind: "floor", params: { width: 100, depth: 55, height: 42 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "top", mesh: block(-w / 2, -d / 2, h - 3, w, d, 3), color: WOOD },
        { part: "legs", mesh: join([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => block(sx * (w / 2 - 6) - 2, sy * (d / 2 - 6) - 2, 0, 4, 4, h - 3))), color: DARK },
        { part: "shelf", mesh: block(-w / 2 + 6, -d / 2 + 6, 10, w - 12, d - 12, 1.5), color: WOOD },
      ];
    },
  },
  tvunit: {
    // a low unit against the wall, a screen standing on it
    kind: "floor", params: { width: 160, depth: 40, height: 45, screen: 125 },
    make({ width: w, depth: d, height: h, screen }) {
      const sw = Math.min(screen, w - 10), sh = sw * 9 / 16;
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 6, w, d, h - 6), block(-w / 2 + 4, -d / 2 + 4, 0, w - 8, d - 8, 6)]), color: WHITE },
        { part: "doors", mesh: join([0, 1, 2].map(i => block(-w / 2 + i * w / 3 + 0.3, -d / 2 - 2, 7, w / 3 - 0.6, 2, h - 8))), color: "#8c735c" },
        { part: "screen", mesh: join([block(-sw / 2, d / 2 - 12, h + 8, sw, 3, sh), block(-15, d / 2 - 20, h, 30, 16, 1.5), block(-3, d / 2 - 12, h, 6, 3, 8)]), color: "#1f2124" },
      ];
    },
  },
  shoecab: {
    // the entrance's shoe cabinet (ayakkabılık), a seat on it, coat hooks over it on the wall
    kind: "floor", params: { width: 100, depth: 35, height: 100 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2 + 2, 8, w, d - 2, h - 8), block(-w / 2 + 3, -d / 2 + 5, 0, w - 6, d - 8, 8)]), color: WHITE },
        { part: "doors", mesh: join([0, 1].map(i => block(-w / 2 + i * w / 2 + 0.3, -d / 2, 9, w / 2 - 0.6, 2, h - 10))), color: "#c9b79f" },
        { part: "hooks", mesh: join([block(-w / 2, d / 2 - 2, h + 60, w, 2, 10), ...[-0.35, 0, 0.35].map(k => block(k * w - 1.5, d / 2 - 8, h + 62, 3, 6, 3))]), color: WOOD },
      ];
    },
  },
  // ---- the bathroom's and the rooms' fittings: hung on a wall (their origin on the floor under them)
  mirror: {
    // a mirror over a basin: its bottom 110 over the floor, a shelf under it
    kind: "floor", params: { width: 60, height: 80, at: 110 },
    make({ width: w, height: h, at }) {
      return [
        { part: "frame", mesh: block(-w / 2, -1.5, at, w, 1.5, h), color: "#c9ccd0" },
        { part: "glass", mesh: block(-w / 2 + 2, -2, at + 2, w - 4, 0.6, h - 4), color: "#c7dbe6" },
        { part: "shelf", mesh: block(-w / 2, -13, at - 4, w, 12, 2), color: WHITE },
      ];
    },
  },
  washer: {
    kind: "floor", params: { width: 60, depth: 60, height: 85 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "body", mesh: block(-w / 2, -d / 2 + 1, 0, w, d - 1, h), color: "#eef0f2" },
        { part: "doors", mesh: move({ v: M.cylinder(w * 0.28, 2, 24).v.map(([x, y, z]) => [x, z, y]), f: M.cylinder(w * 0.28, 2, 24).f.map(f => f.map(l => l.slice().reverse())) }, [0, -d / 2 - 1, h * 0.45]), color: "#9fb2c0" },
        { part: "top", mesh: block(-w / 2 + 3, -d / 2 - 0.5, h - 12, w * 0.45, 1, 8), color: "#c9ccd0" },
      ];
    },
  },
  radiator: {
    // a panel radiator under a window: 10 over the floor, 60 high, its valves at the ends
    kind: "floor", params: { width: 100, height: 60, depth: 10, at: 10, form: "panel" },
    make({ width: w, height: h, depth: d, at, form }) {
      if (form === "towel") {
        // a towel radiator (havlupan): two uprights, round bars every 6 between them
        const bars = [];
        for (let z = at + 4; z < at + h - 2; z += 6) bars.push(block(-w / 2 + 3, -1.2, z, w - 6, 2.4, 2.4));
        return [
          { part: "body", mesh: join([block(-w / 2, -2, at, 3, 4, h), block(w / 2 - 3, -2, at, 3, 4, h), ...bars]), color: "#f2f2ef" },
          { part: "handles", mesh: join([block(-w / 2, -2, 0, 3, 3, at), block(w / 2 - 3, -2, 0, 3, 3, at)]), color: METAL },
        ];
      }
      const fins = [];
      for (let x = -w / 2 + 2; x < w / 2 - 2; x += 5) fins.push(block(x, -d / 2 - 0.4, at + 4, 1.2, 0.4, h - 8));
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, at, w, d, h), ...fins]), color: "#c9d5df" },
        { part: "handles", mesh: join([block(-w / 2 - 4, -2, at - 6, 3, 3, 8), block(w / 2 + 1, -2, at - 6, 3, 3, 8), block(-w / 2 - 4, -2, 0, 3, 3, at - 6), block(w / 2 + 1, -2, 0, 3, 3, at - 6)]), color: METAL },
      ];
    },
  },
  ceilinglight: {
    // a flat light on the ceiling: its origin on the floor, its face at the ceiling's height less 2
    kind: "floor", params: { width: 40, height: 270 },
    make({ width: w, height: h }) {
      return [{ part: "body", mesh: cyl(0, 0, h - 8, w / 2, 6, 24), color: "#f7f5ee" }, { part: "top", mesh: cyl(0, 0, h - 2, w / 2 * 0.4, 2, 16), color: "#c9ccd0" }];
    },
  },
  pendant: {
    // a pendant over a table: hung 75 over it (the shade's bottom 150 over the floor) from the ceiling
    kind: "floor", params: { width: 40, height: 270, at: 150 },
    make({ width: w, height: h, at }) {
      const sh = M.cylinder(w / 2, 22, 24), shade = { v: sh.v.map(([x, y, z]) => { const k = 0.35 + 0.65 * (1 - z / 22); return [x * k, y * k, z + at]; }), f: sh.f };
      return [
        { part: "body", mesh: shade, color: "#3b3e42" },
        { part: "top", mesh: join([cyl(0, 0, at + 22, 0.5, h - at - 24, 6), cyl(0, 0, h - 2, 6, 2, 16)]), color: "#2a2c30" },
      ];
    },
  },
  shrub: {
    // a shrub (form: ball) or a clipped hedge (form: hedge, as long as its width), soft, on the ground
    kind: "floor", params: { width: 80, height: 90, form: "ball", seed: 0 },
    make({ width: w, height: h, form, seed }) {
      const rnd = seeded(w * 3 + h * 7 + (seed || 0) * 11), dark = [], light = [];
      if (form === "hedge") {
        // a clipped hedge: one boxy mass 50 thick, its top softened by a row of overlapping rounded masses
        const n = Math.max(1, Math.round(w / 35)), dx = w / n;
        dark.push(block(-w / 2, -25, 0, w, 50, h - 12));
        for (let i = 0; i < n; i++) dark.push(foliage([-w / 2 + dx * (i + 0.5), 0, h - 14], dx * 0.75, 27, 14, rnd));
      } else {
        dark.push(foliage([0, 0, h * 0.5], w / 2, w / 2, h / 2, rnd));
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(), r = w * 0.22; light.push(foliage([Math.cos(a) * r, Math.sin(a) * r, h * (0.45 + rnd() * 0.2)], w * 0.28, w * 0.28, h * 0.3, rnd)); }
      }
      return [{ part: "crown", mesh: join(dark), color: form === "hedge" ? "#4f7f3e" : LEAF, smooth: 80 }, ...(light.length ? [{ part: "crown_light", mesh: join(light), color: LEAF_LIGHT, smooth: 80 }] : [])];
    },
  },
  dishwasher: {
    // under the worktop: its front panel, a control strip, the worktop over it
    kind: "floor", params: { width: 60, depth: 60, height: 90 },
    make({ width: w, depth: d, height: h }) {
      return [
        { part: "body", mesh: join([block(-w / 2, -d / 2, 10, w, d, h - 14), block(-w / 2, -d / 2 + 6, 0, w, d - 6, 10)]), color: WHITE },
        { part: "top", mesh: block(-w / 2, -d / 2 - 3, h - 4, w, d + 3, 4), color: "#4d4f53" },
        { part: "doors", mesh: block(-w / 2 + 0.3, -d / 2 - 2.2, 10, w - 0.6, 2, h - 22), color: "#e4e7ea" },
        { part: "handles", mesh: block(-w / 2 + 0.3, -d / 2 - 2.6, h - 12, w - 0.6, 2.4, 7), color: "#3b3e42" },
      ];
    },
  },
  rug: {
    kind: "floor", params: { width: 200, depth: 140, height: 1 },
    make({ width: w, depth: d, height: h }) {
      return [{ part: "body", mesh: block(-w / 2, -d / 2, 0.2, w, d, h), color: "#9a7f6b" }, { part: "top", mesh: block(-w / 2 + 8, -d / 2 + 8, 0.25, w - 16, d - 16, h + 0.1), color: "#c4ad92" }];
    },
  },
  plant: {
    kind: "floor", params: { height: 120, pot: 35 },
    // a tapered pot with a rim and its soil; out of the soil a few stems, each with long leaves leaning out
    // and up (seeded by the sizes: twins match)
    make({ height: h, pot: p }) {
      const ph = p * 0.85, rnd = seeded(h * 3 + p), rt = p / 2, rb = p * 0.36;
      const shell = M.cylinder(rt, ph, 20), pot = { v: shell.v.map(([x, y, z]) => { const k = (rb + (rt - rb) * (z / ph)) / rt; return [x * k, y * k, z]; }), f: shell.f };
      const z0 = ph - 2, top = Math.max(z0 + 15, h), reach = top - z0, dark = [], light = [], stems = [];
      const n = 11;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + rnd() * 0.5, lean = 0.25 + (i / n) * 0.7 + rnd() * 0.15, len = reach * (0.55 + (1 - i / n) * 0.4 + rnd() * 0.1);
        const base = [Math.cos(a) * rt * 0.25, Math.sin(a) * rt * 0.25, z0], dir = M.norm([Math.cos(a) * lean, Math.sin(a) * lean, 1]);
        const mid = M.add(base, M.mul(dir, len * 0.45));
        stems.push(bar(base, mid, 0.7, 0.45, 5));
        (i % 3 ? dark : light).push(leaf(mid, M.norm(M.add(dir, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0])), len * 0.6, Math.max(3, len * 0.13), rnd));
      }
      return [
        { part: "pot", mesh: join([pot, cyl(0, 0, ph - 3, rt + 1, 3, 20)]), color: "#b5654a" },
        { part: "soil", mesh: cyl(0, 0, ph - 4, rt - 1, 3.5, 20), color: "#5a4330" },
        { part: "trunk", mesh: join(stems), color: "#6f8f4a" },
        { part: "leaves", mesh: join(dark), color: "#4f8a3f", smooth: 80 },
        { part: "crown_light", mesh: join(light), color: "#73a55a", smooth: 80 },
      ];
    },
  },
  // a tree: a trunk tapering up into the crown, limbs splitting off it at different heights. Forms:
  // round (a broadleaf, its crown clusters of soft masses round the limbs' ends), spread (a wide, flat
  // topped broadleaf), column (a narrow one, masses one on another), cone (a conifer: tiers down to near
  // the ground, dark blue-green). seed: another tree of the same sizes.
  tree: {
    kind: "floor", params: { height: 600, crown: 420, trunk: 26, form: "round", seed: 0 },
    make({ height: h, crown: D, trunk: tw, form, seed }) {
      const rnd = seeded(h * 7 + D * 13 + tw + (seed || 0) * 101), R0 = tw / 2, light = [], dark = [], wood = [];
      const shade = (m) => (rnd() < 0.45 ? light : dark).push(m);
      if (form === "cone") {
        // tiers from 35 over the ground up, each a little lifted under its edge, one colour, no facet lines
        const z0 = Math.min(60, h * 0.07), ch = h - z0, n = 7;
        wood.push(bar([0, 0, 0], [0, 0, z0 + ch * 0.3], R0, R0 * 0.4));
        for (let k = 0; k < n; k++) {
          const t = k / n, r = (D / 2) * (1 - t * 0.85) * (0.92 + rnd() * 0.12), zb = z0 + ch * t * 0.9, th = ch * (k === n - 1 ? 0.24 : 0.2);
          (k % 3 === 1 ? light : dark).push(tier(zb, r, th, 18, rnd));
        }
        fit(dark.concat(light), [], D, h);
        return [
          { part: "trunk", mesh: join(wood), color: BARK },
          { part: "crown", mesh: join(dark), color: CONIFER, smooth: 80 },
          { part: "crown_light", mesh: join(light), color: CONIFER_LIGHT, smooth: 80 },
        ];
      }
      if (form === "column") {
        const ch = h * 0.84, z0 = h - ch;
        wood.push(bar([0, 0, 0], [0, 0, z0 + ch * 0.5], R0, R0 * 0.35));
        for (let k = 0; k < 6; k++) { const r = (D / 2) * (1 - Math.abs(k - 2) * 0.12) * (0.85 + rnd() * 0.2); shade(foliage([(rnd() - 0.5) * D * 0.12, (rnd() - 0.5) * D * 0.12, z0 + ch * (0.12 + k * 0.15)], r, r, ch * 0.14, rnd)); }
      } else {
        const spread = form === "spread", ch = spread ? Math.min(D * 0.6, h * 0.55) : Math.min(D * 0.95, h * 0.72), z0 = h - ch;
        const top = z0 + ch * (spread ? 0.3 : 0.45);
        wood.push(bar([0, 0, 0], [0, 0, top], R0, R0 * 0.32));
        // limbs: 3 to 5, each leaving the trunk at its own height and turning out at its own angle; each
        // limb's end carries 2 or 3 masses, one more mass over the top
        const nl = 3 + Math.floor(rnd() * 3), ends = [];
        for (let i = 0; i < nl; i++) {
          const a = (i / nl) * Math.PI * 2 + rnd() * 0.9, zf = z0 - ch * 0.08 + ch * rnd() * 0.3, r = D * (spread ? 0.32 : 0.22) * (0.8 + rnd() * 0.4);
          const end = [Math.cos(a) * r, Math.sin(a) * r, Math.min(h - ch * 0.15, zf + ch * (spread ? 0.25 : 0.35) * (0.8 + rnd() * 0.5))];
          wood.push(bar([0, 0, zf], end, R0 * (0.38 + rnd() * 0.1), R0 * 0.14, 6));
          ends.push(end);
        }
        for (const e of ends) {
          const k = 2 + Math.floor(rnd() * 2);
          for (let j = 0; j < k; j++) {
            const rr = D * (spread ? 0.2 : 0.17) * (0.75 + rnd() * 0.55), off = [(rnd() - 0.5) * D * 0.16, (rnd() - 0.5) * D * 0.16, (rnd() - 0.3) * ch * 0.12];
            shade(foliage(M.add(e, off), rr, rr * (0.85 + rnd() * 0.3), rr * (spread ? 0.62 : 0.85), rnd));
          }
        }
        // the crown's heart and top, so it reads as one crown, not loose balls
        shade(foliage([0, 0, z0 + ch * 0.5], D * (spread ? 0.36 : 0.3), D * (spread ? 0.36 : 0.3), ch * (spread ? 0.3 : 0.34), rnd));
        if (!spread) shade(foliage([(rnd() - 0.5) * D * 0.12, (rnd() - 0.5) * D * 0.12, z0 + ch * 0.8], D * 0.19, D * 0.19, ch * 0.18, rnd));
      }
      fit(dark.concat(light), wood.slice(1), D, h);
      return [
        { part: "trunk", mesh: join(wood), color: BARK },
        // foliage shades soft, with no lines across it
        { part: "crown", mesh: join(dark), color: LEAF, smooth: 80 },
        ...(light.length ? [{ part: "crown_light", mesh: join(light), color: LEAF_LIGHT, smooth: 80 }] : []),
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
    else if (Number(params[k]) > 0 || (k === "sill" && Number(params[k]) === 0)) p[k] = Number(params[k]);
  }
  return p;
};
export function make(type, params) {
  const item = ITEMS[type];
  if (!item) return [];
  const p = paramsOf(type, params);
  return item.make(p).map(x => ({ ...x, params: p }));
}
// (a window's floor is where it stands, not what it is: it makes no other type of it)
export const keyOf = (type, params) => type + ":" + Object.entries(paramsOf(type, params)).filter(([k]) => type !== "window" || k !== "floor").map(([k, v]) => k + "=" + (typeof v === "string" ? v : Math.round(v * 1000) / 1000)).join(",");
// a door's options, for the panel
// the pieces that stand with their back (+y) against a wall
export const BACKED = new Set(["sofa", "bed", "wardrobe", "shelf", "counter", "wc", "basin", "shower", "bath", "sink", "hob", "fridge", "wallcab", "hood", "nightstand", "desk", "tvunit", "shoecab", "mirror", "washer", "radiator", "dishwasher"]);
export const DOOR_OPTIONS = { leaf: ["single", "double", "sliding"], hinge: ["left", "right"], swing: ["in", "out"], form: ["round", "spread", "column", "cone", "ball", "hedge", "panel", "towel"] };
