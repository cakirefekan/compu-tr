// Doors, windows and wall openings in their host wall, columns and components (p1-spec.md §5.4-5.5). Template
// bodies only (frame, leaf, glass; a table's top and legs). Pure; cm.
import * as G from "./util.js";

// a hosted element's cut in its wall: t0..t1 along the location line, z0..z1
export const cutOf = (t, width, z0, height) => ({ t0: t - width / 2, t1: t + width / 2, z0, z1: z0 + height });
// a block in a wall's frame F between t0..t1, s0..s1 (across from the outer face), z0..z1
const inWall = (F, t0, t1, s0, s1, z0, z1) => G.blockMesh(F.at(t0, s0), F.at(t1, s0), F.at(t0, s1), F.at(t1, s1), z0, z0, z1, z1);

// a door or window in wall frame F: {solids, plan: {lines, arcs}, cut}
export function insert(kind, F, t, v, z0) {
  const w = v.width, h = v.height, fw = Math.max(0, Math.min(v.frameWidth || 0, w / 3, h / 3)), fd = Math.min(Math.max(v.frameDepth || 0, 1), F.W || 1);
  const c = cutOf(t, w, z0, h), sm = F.W / 2, s0 = sm - fd / 2, s1 = sm + fd / 2, solids = [];
  const frameMat = kind === "door" ? v.material : v.frameMaterial;
  const part = (mesh, material, name) => solids.push({ mesh, material, part: name });
  if (fw > 0) {
    part(inWall(F, c.t0, c.t0 + fw, s0, s1, c.z0, c.z1), frameMat, "frame");
    part(inWall(F, c.t1 - fw, c.t1, s0, s1, c.z0, c.z1), frameMat, "frame");
    part(inWall(F, c.t0 + fw, c.t1 - fw, s0, s1, c.z1 - fw, c.z1), frameMat, "frame");
    if (kind === "window") part(inWall(F, c.t0 + fw, c.t1 - fw, s0, s1, c.z0, c.z0 + fw), frameMat, "frame");
  }
  const lines = [], arcs = [];
  if (kind === "door") {
    // the leaf, closed, at the face it opens towards: inside (the wall's inner side) unless flipped
    const out = !!v.flipFacing, lt = 4, sl = out ? s0 : s1 - lt;
    part(inWall(F, c.t0 + fw, c.t1 - fw, Math.max(0, sl), Math.max(0, sl) + lt, c.z0, c.z1 - fw), v.material, "leaf");
    // in plan: the leaf open at right angles and the arc it swings through
    const hand = !!v.flipHand, th = hand ? c.t1 - fw : c.t0 + fw, r = w - 2 * fw, face = out ? 0 : F.W;
    const hinge = F.at(th, face), nxh = F.nxAt ? F.nxAt(th) : F.nx, dir = out ? nxh : G.mul(nxh, -1), tip = G.add(hinge, G.mul(dir, r)), closed = F.at(hand ? th - r : th + r, face);
    lines.push([hinge, tip]);
    arcs.push({ c: hinge, r, from: closed, to: tip });
  } else {
    part(inWall(F, c.t0 + fw, c.t1 - fw, sm - 0.5, sm + 0.5, c.z0 + fw, c.z1 - fw), v.glassMaterial, "glass");
    lines.push([F.at(c.t0, sm), F.at(c.t1, sm)]);
  }
  return { solids, plan: { lines, arcs }, cut: c };
}
// the box an opening (door, window, wall opening) takes out of its wall, a hair deeper than the wall
export function voidBox(F, c) { return inWall(F, c.t0, c.t1, -1, F.W + 1, c.z0, c.z1); }

export function rectAt(at, w, d, deg) {
  const r = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  return r.map(q => G.rot(G.add(at, q), at, deg || 0));
}
export function column(at, v, z0, z1) {
  // P2a (B): a round column (a diameter): a 32-gon, with the circle as an arc reference for radial and diameter
  // dimensions (p2a-spec.md §2.3)
  if (Number.isFinite(v.diameter) && v.diameter > 0) {
    const r = v.diameter / 2, ring = Array.from({ length: 32 }, (_, i) => [at[0] + r * Math.cos(i * Math.PI / 16), at[1] + r * Math.sin(i * Math.PI / 16)]);
    return { solids: [{ mesh: G.prismMesh(ring, [], z0, z1), material: v.material, part: "body" }], outline: ring, z0, z1, arc: { c: [at[0], at[1]], r, a0: 0, a1: 360 } };
  }
  const ring = rectAt(at, v.width, v.depth, v.rotation);
  return { solids: [{ mesh: G.prismMesh(ring, [], z0, z1), material: v.material, part: "body" }], outline: ring, z0, z1 };
}
export function component(template, at, v, z0) {
  const ring = rectAt(at, v.width, v.depth, v.rotation), solids = [];
  if (template === "component.table") {
    const top = Math.min(4, v.height), leg = Math.min(5, v.width / 4, v.depth / 4);
    solids.push({ mesh: G.prismMesh(ring, [], z0 + v.height - top, z0 + v.height), material: v.material, part: "top" });
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = G.rot(G.add(at, [sx * (v.width / 2 - leg / 2), sy * (v.depth / 2 - leg / 2)]), at, v.rotation || 0);
      solids.push({ mesh: G.prismMesh(rectAt(c, leg, leg, v.rotation), [], z0, z0 + v.height - top), material: v.material, part: "leg" });
    }
  } else solids.push({ mesh: G.prismMesh(ring, [], z0, z0 + v.height), material: v.material, part: "body" });
  return { solids, outline: ring };
}
