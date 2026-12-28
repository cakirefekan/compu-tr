// Floors and ceilings (p1-spec.md §5.2): a sketch loop pulled through the type's layers, with the shafts that cross
// its height as holes. Floors: the top face at the level + offset, layers downwards. Ceilings: the lower face at the
// level + offset, layers upwards. Pure; cm.
import * as G from "./util.js";
import { volumeOf } from "./walls.js";

// does a hole overlap the loop at all (a point inside, or edges crossing)?
export function overlaps(outer, hole) {
  if (hole.some(q => G.inside(q, outer)) || outer.some(q => G.inside(q, hole))) return true;
  for (let i = 0; i < hole.length; i++) for (let j = 0; j < outer.length; j++) if (G.segX(hole[i], hole[(i + 1) % hole.length], outer[j], outer[(j + 1) % outer.length])) return true;
  return false;
}
// a shaft hole fits a loop when it lies wholly inside it (touching or crossing the edge is not handled in P1)
export function holeFits(outer, hole) {
  if (!hole.every(q => G.inside(q, outer))) return false;
  for (let i = 0; i < hole.length; i++) for (let j = 0; j < outer.length; j++) if (G.segX(hole[i], hole[(i + 1) % hole.length], outer[j], outer[(j + 1) % outer.length])) return false;
  return true;
}
// layers listed top to bottom; z0 the lower face, z1 the upper face
export function slab(loop, layers, z0, z1, shafts) {
  const holes = [], misses = [];
  for (const s of shafts) { if (s.z1 <= z0 + 1e-9 || s.z0 >= z1 - 1e-9) continue; if (holeFits(loop, s.loop)) holes.push(s.loop); else if (overlaps(loop, s.loop)) misses.push(s.id); }
  let z = z1; const out = [];
  for (const l of layers) {
    const zb = z - l.thickness;
    if (l.thickness > 0) { const mesh = G.prismMesh(loop, holes, zb, z); out.push({ mesh, volume: volumeOf(mesh), material: l.material, function: l.function, core: l.core }); }
    z = zb;
  }
  const net = Math.abs(G.area(loop)) - holes.reduce((s, h) => s + Math.abs(G.area(h)), 0);
  return { layers: out, holes, misses, area: net, perimeter: G.perimeter(loop), volume: out.reduce((s, l) => s + l.volume, 0), z0, z1, loop };
}
