// 3d.compu.tr: quantities (metraj), read from the model's solids and coats. Pure: no DOM, runs in node; the
// geometry engine (boolean.js load()) does the overlaps, so the reading is asynchronous.
//   await quantities(scene, lang) -> {rows, hidden, notes}
//     rows    [{trade, name, storeyId, storey, qty, unit, rule, ids, approx}] by trade, then by storey from below;
//             qty in the unit written (m³, m², m, a count), rule: how it was measured, in words
//     hidden  how many things were left out because they are hidden
// The rules that keep a thing from being counted twice:
//   concrete   one solid after another, in the order it takes the space: slabs, footings, columns, beams, lintels,
//              stairs, concrete walls. Each gives what the earlier ones do not fill, so the rows add up to the
//              volume of all of them joined.
//   walls      the wall's own solid (its openings are cut out of it) less the concrete standing in it.
//   finishes   a coat laid over the walls (kind "layer") where there is one, else the walls' finish lists. Which
//              layers a coat stands for is asked of the wall behind each stretch of it. The face measured is
//              always the one against the wall, so that both ways give the same area.
// Temporary works, the site (classify.js) and hidden things are left out.
import * as M from "../core/mesh.js";
import * as R from "./recipes.js";
import * as MT from "./materials.js";
import { worldPoints, storeyOf, ancestors, matrixOf } from "./scene.js";
import { classify } from "./classify.js";
import { load } from "../core/boolean.js";
import { Vector3 } from "../vendor/three/three.module.js";

export const TRADES = ["concrete", "ground", "walls", "insulation", "plaster", "paint", "tiles", "floor", "ceiling", "water", "roof", "openings", "railing"];
// the trades whose rows of one unit may be added up (layers over one another may not: 40 m² of render under
// 40 m² of gypsum is no 80 m² of anything)
export const ADDS_UP = new Set(["concrete", "ground", "walls", "paint", "tiles", "openings", "roof", "railing"]);

export const WORDS = {
  tr: {
    t_concrete: "Beton", t_ground: "Grobeton ve blokaj", t_walls: "Duvar", t_insulation: "Isı yalıtımı", t_plaster: "Sıva", t_paint: "Boya", t_tiles: "Seramik ve taş kaplama",
    t_floor: "Şap ve döşeme kaplaması", t_ceiling: "Tavan", t_water: "Su yalıtımı", t_roof: "Çatı", t_openings: "Kapı ve pencere", t_railing: "Korkuluk",
    slab: "Döşeme", footing: "Temel", tie: "Bağ kirişi", column: "Kolon", beam: "Kiriş", drop: "Kiriş sarkıtı", lintel: "Lento ve hatıl", stairs: "Merdiven", concwall: "Perde", flatroof: "Düz çatı döşemesi",
    r_slab: "Döşemenin bütün kalınlığı, boşlukları düşülmüş.", r_footing: "Temelin gövde hacmi, üst üste binen yerler bir kez.", r_tie: "Bağ kirişi, temellerin arasında.",
    r_column: "Alt döşemenin ya da temelin üstünden üst döşemenin altına.", r_beam: "Döşemenin altında kalan kısım, kolon yüzleri arasında.", r_drop: "Kirişin altında, açıklığın üstünde kalan kısım.",
    r_lintel: "Lentonun gövde hacmi, kolon ve kiriş dışında.", r_stairs: "Kollar, basamaklar ve sahanlık, kirişleri dışında.", r_concwall: "Betonarme perde, açıklıklar düşülmüş, kolon ve kiriş dışında.", r_flatroof: "Düz çatının gövdesi, parapetiyle.",
    lean: "Grobeton", hardcore: "Blokaj", r_layer_v: "Katmanın gövde hacmi (alan × kalınlık).",
    freewall: "Serbest biçimli duvar", r_wall_a: "Duvarın yüzü: açıklıklar, lento, kolon ve kiriş düşülmüş.", r_wall_v: "Alan × kalınlık: açıklıklar, lento, kolon ve kiriş düşülmüş.", r_wall_free: "Serbest biçimden: gövde hacmi; alan, düşey yüzlerin yarısı.",
    in: "iç", out: "dış", etics: "Isı yalıtımı (mantolama)", xps: "Isı yalıtımı (XPS), döşeme altı", roofins: "Çatı yalıtımı", gable: "Kalkan duvarı, 15 cm", gable_out: "Kalkan duvarı dış sıvası ve boyası", r_gable: "Çatının açık uçlarını kapatan duvar: döşemeden çatı tahtasının altına kadar.",
    r_coat_in: "Duvarın iç yüzü, döşemeden tavana: açıklıklar düşülmüş, sarkan kirişlerin altı ve yanları dahil.", r_coat_out: "Dış cephe yüzü, subasmanın üstünden: açıklıklar düşülmüş, kolon, kiriş ve döşeme alınları dahil.",
    r_list: "Duvarın yüzü, kaplama listesinden: açıklıklar ve duvara değen duvarlar düşülmüş.", r_splash: " Tezgah arası seramiğin arkası düşülmüş.",
    reveal: "Pencere söveleri", r_reveal: "Pencerelerin iki yanı ve üstü, duvar yüzünden kasaya kadar. Diğer satırlara katılmaz.",
    paint_in: "İç cephe boyası", paint_out: "Dış cephe boyası", walltiles: "Duvar seramiği", splash: "Tezgah arası seramik", plinth: "Subasman taş kaplaması", r_splash_a: "Kaplanan yüz.", r_plinth: "Kaplanan yüz, zeminin altında kalan kısmıyla, kapılar düşülmüş.",
    screed: "Şap", floor_ceramic: "Seramik döşeme", floor_wood: "Ahşap döşeme", floor_other: "Döşeme kaplaması", tread: "Basamak kaplaması", skirting: "Süpürgelik", r_top: "Üstten görünen alan, sıvanın içinde; merdiven boşluğu düşülmüş.", r_tread: "Basamakların ve sahanlığın üst yüzü.", r_skirting: "Sıvalı duvar dibi boyu, kapılar düşülmüş.",
    ceilplaster: "Tavan sıvası", r_ceil: "Tavanın alttan görünen alanı.",
    wetproof: "Islak hacim su yalıtımı", membrane: "Döşeme altı su yalıtımı", dampproof: "Düşey su yalıtımı (zemin kirişleri)", dampstrip: "Duvar altı nem yalıtımı", r_wet: "Döşeme alanı ve duvara 15 cm dönüşü.", r_sheet: "Kaplanan yüz.",
    tilesroof: "Çatı örtüsü", gutter: "Oluk", downpipe: "Yağmur iniş borusu", r_roof: "Eğimli gerçek alan, saçaklar dahil.", r_roof_free: "Serbest biçimden: yukarı bakan yüzler.", r_gutter: "Oluğun boyu, saçak çevresinde.", r_pipe: "Boruların boyu, dirsekler dahil.", r_pipe_n: "İniş sayısı.",
    door: "Kapı", window: "Pencere", r_count: "Adet.", r_opening: "Duvardaki açıklık: genişlik × yükseklik (kapıda bitmiş döşemeden).",
    handrail: "Küpeşte", guard: "Korkuluk", glass: "Cam korkuluk", r_rail: "Küpeştenin eğimli gerçek boyu.", r_glass: "Cam panellerin tek yüzü.",
    pcs: "adet", nostorey: "Kat dışı",
    n_rebar: "Donatı ve kalıp metrajı yok: modelde yalnız filizler var.", n_hidden: "{n} gizli nesne sayılmadı.",
  },
  en: {
    t_concrete: "Concrete", t_ground: "Blinding and hardcore", t_walls: "Walls", t_insulation: "Insulation", t_plaster: "Plaster", t_paint: "Paint", t_tiles: "Tiles and stone cladding",
    t_floor: "Screed and floor finishes", t_ceiling: "Ceilings", t_water: "Waterproofing", t_roof: "Roof", t_openings: "Doors and windows", t_railing: "Railings",
    slab: "Slab", footing: "Footing", tie: "Tie beam", column: "Column", beam: "Beam", drop: "Beam downstand", lintel: "Lintels and tie bands", stairs: "Stairs", concwall: "Concrete wall", flatroof: "Flat roof slab",
    r_slab: "The slab's full thickness, its holes deducted.", r_footing: "The footing's solid, overlaps counted once.", r_tie: "The tie beam, between the footings.",
    r_column: "From the top of the slab or footing below to the underside of the slab above.", r_beam: "The part under the slab, between column faces.", r_drop: "The part under the beam and over the opening.",
    r_lintel: "The lintel's solid, outside columns and beams.", r_stairs: "Flights, steps and landing, without their beams.", r_concwall: "The concrete wall, openings deducted, outside columns and beams.", r_flatroof: "The flat roof's solid with its parapet.",
    lean: "Blinding concrete", hardcore: "Hardcore", r_layer_v: "The layer's solid (area × thickness).",
    freewall: "Free-shaped wall", r_wall_a: "The wall's face: openings, lintels, columns and beams deducted.", r_wall_v: "Area × thickness: openings, lintels, columns and beams deducted.", r_wall_free: "From a free shape: its volume; the area is half of its upright faces.",
    in: "inside", out: "outside", etics: "Insulation (ETICS)", xps: "Insulation (XPS) under the slab", roofins: "Roof insulation", gable: "Gable wall, 15 cm", gable_out: "Gable wall, outside render and paint", r_gable: "The wall that closes the roof's ends: from the slab to the underside of the boarding.",
    r_coat_in: "The walls' inner face from floor to ceiling: openings deducted, the undersides and sides of beams included.", r_coat_out: "The facade from the plinth up: openings deducted, columns, beams and slab edges included.",
    r_list: "The wall's face, from its finish list: openings and walls that meet it deducted.", r_splash: " The part behind the splashback deducted.",
    reveal: "Window reveals", r_reveal: "Both jambs and the head of the windows, from the wall's face to the frame. Not part of the other rows.",
    paint_in: "Interior paint", paint_out: "Facade paint", walltiles: "Wall tiles", splash: "Splashback tiles", plinth: "Plinth stone cladding", r_splash_a: "The face covered.", r_plinth: "The face covered, with its part below ground, doors deducted.",
    screed: "Screed", floor_ceramic: "Ceramic floor", floor_wood: "Timber floor", floor_other: "Floor finish", tread: "Tread finish", skirting: "Skirting", r_top: "The area seen from above, inside the plaster; the stair well deducted.", r_tread: "The top faces of the treads and the landing.", r_skirting: "Along the foot of the plastered walls, doors deducted.",
    ceilplaster: "Ceiling plaster", r_ceil: "The area seen from below.",
    wetproof: "Wet-room waterproofing", membrane: "Waterproofing under the slab", dampproof: "Upright waterproofing (ground beams)", dampstrip: "Damp course under walls", r_wet: "The floor and its 15 cm turned up on the walls.", r_sheet: "The face covered.",
    tilesroof: "Roof covering", gutter: "Gutter", downpipe: "Downpipe", r_roof: "The true sloped area, eaves included.", r_roof_free: "From a free shape: the faces that look up.", r_gutter: "The gutter's length round the eaves.", r_pipe: "The pipes' length, bends included.", r_pipe_n: "Number of downpipes.",
    door: "Door", window: "Window", r_count: "Number of pieces.", r_opening: "The opening in the wall: width × height (a door's from the finished floor).",
    handrail: "Handrail", guard: "Guard", glass: "Glass guard", r_rail: "The rail's true length along the slope.", r_glass: "One face of the glass panels.",
    pcs: "pcs", nostorey: "On no storey",
    n_rebar: "No reinforcement or formwork quantities: the model holds starter bars only.", n_hidden: "{n} hidden things are not counted.",
  },
};

// ---------- reading a mesh ----------
const area2 = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
export const worldMeshOf = (o) => ({ v: worldPoints(o), f: o.mesh.f });
// the separate solids of a mesh (coats and rails are many pieces in one)
export function piecesOf(m) {
  const p = m.v.map((_, i) => i), root = (i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
  for (const f of m.f) for (const l of f) for (const i of l) p[root(i)] = root(f[0][0]);
  const by = new Map();
  for (const f of m.f) { const r = root(f[0][0]); if (!by.has(r)) by.set(r, []); by.get(r).push(f); }
  return [...by.values()].map(f => {
    const at = new Map(), v = [], ff = f.map(loops => loops.map(l => l.map(i => { if (!at.has(i)) { at.set(i, v.length); v.push(m.v[i]); } return at.get(i); })));
    return { v, f: ff, b: M.bounds(v) };
  });
}
const volumeOf = (m) => Math.abs(M.volume(m));
// the area of the faces looking up (sgn 1) or down (-1)
const flatArea = (m, sgn = 1) => sum(m.f.map((_, i) => i), i => (M.faceNormal(m, i)[2] * sgn > 0.9 ? M.faceArea(m, i) : 0));
// a piece pulled along a line (a pipe, a rail, a strip): the distance between its two end faces
function runLength(m) {
  const c = m.f.map((_, i) => M.faceCenter(m, i)); let best = 0;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const d = M.len(M.sub(c[i], c[j])); if (d > best && M.dot(M.faceNormal(m, i), M.faceNormal(m, j)) < -0.5) best = d; }
  return best;
}
// A solid's triangles, closed. Two openings whose sills lie on one line leave a sliver with no area between
// them that the triangulation drops, and the engine then calls the solid open: its edges are filled again.
function closedTris(m) {
  const { tris } = M.triangulate(m), out = tris.slice(), next = new Map(), has = new Set(tris.flatMap(t => t.map((a, i) => a + ">" + t[(i + 1) % 3])));
  for (const k of has) { const [a, b] = k.split(">").map(Number); if (!has.has(b + ">" + a)) next.set(b, a); }
  for (const s of [...next.keys()]) {
    const loop = []; for (let i = s; next.has(i) && loop.length < 1000;) { loop.push(i); const j = next.get(i); next.delete(i); i = j; }
    for (let i = 1; i + 1 < loop.length; i++) out.push([loop[0], loop[i], loop[i + 1]]);
  }
  return out;
}
// ---------- upright faces as drawings: u along the face, z up ----------
// -> [{o: [x, y], u: [ux, uy], n: [nx, ny], loops: [[[u, z], ...], ...], lo, hi, z0, z1}]
function uprights(m) {
  const out = [];
  m.f.forEach((face, i) => {
    const n = M.faceNormal(m, i); if (Math.abs(n[2]) > 0.02) return;
    const l = Math.hypot(n[0], n[1]) || 1, nn = [n[0] / l, n[1] / l], u = [-nn[1], nn[0]], a = m.v[face[0][0]], o = [a[0], a[1]];
    const loops = face.map(r => r.map(k => { const q = m.v[k]; return [(q[0] - o[0]) * u[0] + (q[1] - o[1]) * u[1], q[2]]; }));
    const us = loops[0].map(q => q[0]), zs = loops[0].map(q => q[1]);
    out.push({ o, u, n: nn, loops, lo: M.minOf(us), hi: M.maxOf(us), z0: M.minOf(zs), z1: M.maxOf(zs) });
  });
  return out;
}
const at = (f, u, d = 0) => [f.o[0] + f.u[0] * u + f.n[0] * d, f.o[1] + f.u[1] * u + f.n[1] * d];
function clipped(poly, k, lim, keepMore) {
  const out = [], ok = (q) => (keepMore ? q[k] >= lim : q[k] <= lim);
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    if (ok(a)) out.push(a);
    if (ok(a) !== ok(b)) { const t = (lim - a[k]) / (b[k] - a[k]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}
// the area of an upright face between u0 and u1, z0 and z1, its holes (the openings) left out
function areaIn(f, u0 = -Infinity, u1 = Infinity, z0 = -Infinity, z1 = Infinity) {
  const one = (l) => { for (const [k, lim, more] of [[0, u0, true], [0, u1, false], [1, z0, true], [1, z1, false]]) if (Number.isFinite(lim)) l = clipped(l, k, lim, more); return l.length > 2 ? Math.abs(area2(l)) : 0; };
  return Math.max(0, one(f.loops[0]) - sum(f.loops.slice(1), one));
}
// where a line d in front of a face runs through rings (even-odd: a loop's hole is out): [[u0, u1], ...]
function spansOn(f, rings, d) {
  const xs = [];
  for (const ring of rings) {
    const q = ring.map(([x, y]) => { const dx = x - f.o[0], dy = y - f.o[1]; return [dx * f.u[0] + dy * f.u[1], dx * f.n[0] + dy * f.n[1] - d]; });
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if ((a[1] > 0) !== (b[1] > 0)) xs.push(a[0] + (b[0] - a[0]) * (-a[1] / (b[1] - a[1]))); });
  }
  xs.sort((a, b) => a - b);
  const out = []; for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
}
// a face's length shared out: items [{rings, val}], the first to claim a stretch has it, null where none does
function shared(f, items, d) {
  let free = [[f.lo, f.hi]]; const out = [];
  for (const it of items) for (const [a, b] of spansOn(f, it.rings, d)) {
    const next = [];
    for (const [x, y] of free) { const s = Math.max(a, x), e = Math.min(b, y); if (e - s < 0.05) { next.push([x, y]); continue; } out.push({ u0: s, u1: e, val: it.val }); if (s - x > 0.05) next.push([x, s]); if (y - e > 0.05) next.push([e, y]); }
    free = next;
  }
  return [...out, ...free.map(([u0, u1]) => ({ u0, u1, val: null }))];
}

// does this face of a thin strip along a room's walls look to the wall (the wall is nearer in front of it)?
const ringDist = (q, rings) => M.minOf(rings.flatMap(r => r.map((a, i) => { const b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]); })));
const toWall = (f, rings) => { const u = (f.lo + f.hi) / 2; return rings.length > 0 && ringDist(at(f, u, 0.6), rings) < ringDist(at(f, u), rings) - 0.3; };

// ---------- the model's things ----------
export const isHidden = (scene, o) => !!o.hidden || ancestors(scene, o).some(a => a.hidden) || !!(o.host && scene.objects.find(x => x.id === o.host)?.hidden);
export const storeysOf = (scene) => scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
const toWorld = (o, ring) => { const Mw = matrixOf(o); return ring.map(q => { const v = new Vector3(q[0], q[1], 0).applyMatrix4(Mw); return [v.x, v.y]; }); };
export const wallRings = (o) => (R.isSized(o.recipe) ? R.wallFootprint(o.recipe.params).map(r => toWorld(o, r)) : footRings(o));
export const footRing = (o) => footRings(o)[0] || null;
// a thing's outlines from above: its lowest faces looking down (a free wall with a door stands on two)
export function footRings(o) {
  const m = worldMeshOf(o), low = m.f.filter((_, i) => M.faceNormal(m, i)[2] < -0.9).map(face => ({ z: m.v[face[0][0]][2], ring: face[0].map(i => [m.v[i][0], m.v[i][1]]) })), z = M.minOf(low.map(x => x.z));
  return low.filter(x => x.z < z + 0.5).map(x => x.ring);
}
// a room's outline and holes in the world
export const roomRings = (o) => { const p = o.recipe && o.recipe.type === "room" && o.recipe.params; return p && Array.isArray(p.outline) ? [p.outline, ...(p.holes || []).filter(h => Array.isArray(h) && h.length > 2)].map(r => toWorld(o, r)) : footRings(o); };
export const inRings = (q, rings) => rings.filter(r => M.inPoly(q, r)).length % 2 === 1;
// a wall's finishes on one of its faces: "in" or "out"; a wall that says nothing is plastered and painted
const INNER = "kaba,alci,saten,boya";
export const finishOf = (wall, side) => { const p = (wall && wall.recipe && wall.recipe.params) || {}; return MT.listOf(side === "out" ? p.finishOut || "kaba,ince,boya" : p.finishIn != null ? p.finishIn : INNER).join(","); };
const mostOf = (weights) => [...weights].sort((a, b) => b[1] - a[1])[0]?.[0];
// what a room's walls carry, and how much of each: [[list, cm of wall]], the most first. tiled: its coat is tiles
// (a wet room is tiled whatever its walls say)
export function roomFinishes(scene, room, walls, tiled) {
  const other = tiled ? null : tiledWalls(scene, walls);
  const rings = roomRings(room), by = new Map();
  for (const ring of rings) {
    const r = area2(ring) * (ring === rings[0] ? 1 : -1) < 0 ? ring.slice().reverse() : ring;
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return;
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = { o: a, u, n: [u[1], -u[0]], lo: 0, hi: L };
      for (const s of shared(f, walls, 2)) if (s.val) { const k = wetList(finishOf(s.val, "in"), tiled); if (other && other.has(s.val.id) && k.includes("seramik")) continue; by.set(k, (by.get(k) || 0) + s.u1 - s.u0); }
    });
  }
  return [...by].sort((a, b) => b[1] - a[1]);
}
// a room tiled by its coat; a wall one of them stands against carries its tiles on that face, whatever is on the other
export const isTiled = (scene, room) => scene.objects.some(o => o.kind === "layer" && o.part === "tiles" && o.parent === room.id && M.bounds(worldPoints(o)).lo[2] < ((storeyOf(scene, room)?.elevation) || 0) + 20);
// the walls (of wallItems) a tiled room stands against. A wall has one inner list for all the rooms along it: in
// the plastered ones its tiles are the wet room's, not theirs
export function tiledWalls(scene, items) {
  const out = new Set(), st = items.length ? storeyOf(scene, items[0].val) : null;
  for (const r of scene.objects.filter(o => o.kind === "room" && storeyOf(scene, o) === st && isTiled(scene, o))) for (const ring of roomRings(r)) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    for (const d of [2, -2]) for (const s of shared({ o: a, u, n: [u[1], -u[0]], lo: 0, hi: L }, items, d)) if (s.val && s.u1 - s.u0 > 5) out.add(s.val.id);
  });
  return out;
}
const wetList = (list, tiled) => (tiled && !list.split(",").includes("seramik") ? "kaba,seramik" : list);
export const wallItems = (scene, storeyId, list) => list.filter(o => o.kind === "wall" && (storeyOf(scene, o)?.id || "") === storeyId).map(o => ({ rings: wallRings(o), val: o }));
// what a floor finish is, by the colours the tool lays (editor.js FLOOR_WOOD, FLOOR_CERAMIC)
export const floorKind = (o) => ({ "#c9ccc8": "ceramic", "#b48c63": "wood" })[o.color] || "other";
// the opening a window or a door makes: cm; a door's height is counted from the finished floor
export function openingSize(o) {
  const p = (o.recipe && o.recipe.params) || {}, xs = o.void ? o.void.poly.map(q => q[0]) : [], ys = o.void ? o.void.poly.map(q => q[1]) : [];
  const w = p.width || (xs.length ? M.maxOf(xs) - M.minOf(xs) : 0), h = p.height || (ys.length ? M.maxOf(ys) - M.minOf(ys) : 0);
  return { w, h: Math.max(0, h - (o.kind === "door" ? p.floor || 0 : 0)) };
}

// ---------- the reading ----------
const CONCRETE = ["slab", "foundation", "column", "beam", "lintel", "stairs", "wall", "roof"];
const COATS = new Set(["wallplaster", "tiles", "render"]);
const near = (a, b, d = 0.01) => [0, 1, 2].every(k => a.lo[k] < b.hi[k] + d && b.lo[k] < a.hi[k] + d);
const isConcWall = (o) => o.kind === "wall" && o.recipe?.params?.material === "betonarme";
const isFlatRoof = (o) => o.kind === "roof" && R.isSized(o.recipe) && !(R.measures(o.recipe).pitch > 0);

export async function quantities(scene, lang = "tr") {
  const w = WORDS[lang] || WORDS.tr, engine = await load(), made = [], cls = classify(scene), sts = storeysOf(scene), rank = new Map(sts.map((s, i) => [s.id, i]));
  const all = scene.objects.filter(o => { const c = cls.get(o.id); return !c.temporary && c.cat !== "site" && o.kind !== "storey"; });
  const objs = all.filter(o => !isHidden(scene, o));
  const counted = (o) => (o.mesh.f.length || o.kind === "window" || o.kind === "door") && !cls.get(o.id).part && !["furniture", "plant", "shape", "guide", "underlay", "rebar", "room"].includes(o.kind);
  const hidden = all.filter(o => isHidden(scene, o) && counted(o)).length;
  const stOf = (o) => cls.get(o.id).storeyId;
  const byZ = (z) => { let s = sts[0]; for (const x of sts) if ((x.elevation || 0) <= z + 1) s = x; return s ? s.id : ""; };
  // the rows: one a trade, a name, a unit and a storey
  const rows = new Map();
  function add(trade, name, storeyId, unit, cm, id, rule, approx) {
    if (!(cm > 1e-6)) return;
    const k = [trade, name, unit, storeyId].join("|"), q = cm / { "m³": 1e6, "m²": 1e4, m: 100 }[unit] || cm;
    let r = rows.get(k);
    if (!r) rows.set(k, r = { trade, name, storeyId, storey: scene.objects.find(o => o.id === storeyId)?.name || w.nostorey, qty: 0, unit, rule, ids: [], approx: false, n: rows.size });
    r.qty += q; if (id && !r.ids.includes(id)) r.ids.push(id); if (approx) r.approx = true;
  }
  // long work gives the page a breath now and then
  let since = performance.now();
  const breath = async () => { if (performance.now() - since > 14) { await new Promise(r => setTimeout(r)); since = performance.now(); } };
  const keep = (x) => { made.push(x); return x; };
  function solidOf(o) {
    const parts = piecesOf(worldMeshOf(o)).map(m => {
      if (!M.isClosed(m)) return null;
      const tris = closedTris(m), mesh = new engine.Mesh64({ numProp: 3, vertProperties: new Float64Array(m.v.flat()), triVerts: new Uint32Array(tris.flat()) });
      mesh.merge(); try { const s = keep(new engine.Manifold(mesh)); return s.volume() < 0 ? null : s; } catch { return null; }
    });
    return parts.length && parts.every(Boolean) ? (parts.length === 1 ? parts[0] : keep(engine.Manifold.union(parts))) : null;
  }
  // what is left of a solid outside the solids that already took their space
  function netOf(s, b, taken) {
    const hit = taken.filter(t => near(t.b, b)).map(t => t.s);
    return hit.length ? keep(s.subtract(hit.length === 1 ? hit[0] : keep(engine.Manifold.union(hit)))) : s;
  }
  try {
    // ---- concrete, then the walls round it ----
    const isStep = (o) => o.kind === "shape" && o.part === "steps" && cls.get(o.id).cat === "stairs";
    const conc = objs.filter(o => o.mesh.f.length && (isStep(o) || (CONCRETE.includes(o.kind) && (o.kind !== "wall" || isConcWall(o)) && (o.kind !== "roof" || isFlatRoof(o)))));
    const turn = (o) => CONCRETE.indexOf(isStep(o) ? "stairs" : o.kind) * 10 + (o.kind === "foundation" && o.recipe?.type === "beam" ? 1 : 0) + (o.kind === "lintel" && o.part !== "drop" ? 1 : 0);
    const taken = [];
    for (const o of conc.sort((a, b) => turn(a) - turn(b))) {
      await breath();
      const s = solidOf(o), b = M.bounds(worldPoints(o));
      const k = isStep(o) ? "stairs" : o.kind === "foundation" ? (o.recipe?.type === "beam" ? "tie" : "footing") : o.kind === "lintel" ? (o.part === "drop" ? "drop" : "lintel") : o.kind === "wall" ? "concwall" : o.kind === "roof" ? "flatroof" : o.kind;
      if (!s) { add("concrete", w[k], stOf(o), "m³", volumeOf(worldMeshOf(o)), o.id, w["r_" + k], true); continue; }
      add("concrete", w[k], stOf(o), "m³", netOf(s, b, taken).volume(), isStep(o) ? cls.get(o.id).owner : o.id, w["r_" + k], !o.recipe && o.kind !== "lintel");
      taken.push({ s, b });
    }
    const walls = objs.filter(o => o.kind === "wall" && o.mesh.f.length), units = walls.filter(o => !isConcWall(o));
    for (const o of units) {
      await breath();
      const m = worldMeshOf(o), s = solidOf(o), b = M.bounds(m.v), sized = R.isSized(o.recipe), v = s ? netOf(s, b, taken).volume() : volumeOf(m);
      if (s) taken.push({ s, b });
      const p = sized ? o.recipe.params : {}, mat = MT.WALL_MATERIALS[p.material] || MT.WALL_MATERIALS.gazbeton, T = p.thickness || 20;
      const name = sized ? `${mat[lang === "en" ? "en" : "tr"]} ${num(T, lang)} cm` : w.freewall;
      add("walls", name, stOf(o), "m²", sized ? v / T : sum(uprights(m), f => areaIn(f)) / 2, o.id, sized ? w.r_wall_a : w.r_wall_free, !sized || !s);
      add("walls", name, stOf(o), "m³", v, o.id, sized ? w.r_wall_v : w.r_wall_free, !sized || !s);
    }

    // ---- the finishes on the walls ----
    const layers = objs.filter(o => o.kind === "layer" && o.mesh.f.length), rooms = objs.filter(o => o.kind === "room" && (o.mesh.f.length || o.recipe));
    const coats = layers.filter(o => COATS.has(o.part)), windows = objs.filter(o => o.kind === "window");
    // a list of finishes on an area: a row for each layer
    const lay = (list, side, st, cm2, id, rule, minus = 0) => {
      for (const k of MT.listOf(list)) {
        const f = MT.FINISHES[k], a = ["boya", "saten", "seramik"].includes(k) ? Math.max(0, cm2 - minus) : cm2, r = rule + (minus && a !== cm2 ? w.r_splash : "");
        if (k === "yalitim") add("insulation", w.etics, st, "m²", a, id, r);
        else if (k === "boya") add("paint", w["paint_" + side], st, "m²", a, id, r);
        else if (k === "seramik") add("tiles", w.walltiles, st, "m²", a, id, r);
        else if (k === "tas") add("tiles", f[lang === "en" ? "en" : "tr"], st, "m²", a, id, r);
        else add("plaster", `${f[lang === "en" ? "en" : "tr"]} (${w[side]})`, st, "m²", a, id, r);
      }
    };
    const namesOf = (list) => MT.listOf(list).map(k => MT.FINISHES[k][lang === "en" ? "en" : "tr"].replace(/ \(.*/, "").toLocaleLowerCase(lang === "en" ? "en" : "tr")).join(", ");
    const layReveal = (list, side, st, cm2, id) => { if (list) add("plaster", `${w.reveal}, ${w[side]} (${namesOf(list)})`, st, "m²", cm2, id, w.r_reveal); };
    // the coats that line a window's opening: their middle is in it
    const winsOf = (l) => l.map(g => ({ g, q: matrixOf(g).clone().invert(), ...sizeAt(g) })), wins = winsOf(windows);
    // what is hidden is not counted, and nor is the coat on it: a hidden wall's plaster and paint go out with its blocks
    const gone = new Set(all.filter(o => (o.kind === "wall" || o.kind === "window") && isHidden(scene, o))), goneWins = winsOf([...gone].filter(o => o.kind === "window")), everyWall = new Map();
    const wallsAll = (st) => { if (!everyWall.has(st)) everyWall.set(st, wallItems(scene, st, [...walls, ...[...gone].filter(o => o.kind === "wall")])); return everyWall.get(st); };
    const lining = (b) => [...wins, ...goneWins].find(({ q, w: gw, h }) => { const c = new Vector3((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2).applyMatrix4(q); return Math.abs(c.x) < 2 && Math.abs(c.y) < 60 && c.z > 0 && c.z < h && Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]) < gw + 90 && b.hi[2] - b.lo[2] < h + 5; });
    const coatedRooms = new Set(), itemsOf = new Map(), wallsOn = (st) => { if (!itemsOf.has(st)) itemsOf.set(st, wallItems(scene, st, walls)); return itemsOf.get(st); };
    const hostOf = (g) => scene.objects.find(o => o.id === g.host);
    const splashes = [];   // behind the splashback tiles there is no paint and no other tile
    const plinthTop = Math.max(-Infinity, ...layers.filter(o => o.part === "plinth").map(o => M.bounds(worldPoints(o)).hi[2]));
    const facade = [], inner = [];
    for (const o of coats) {
      const m = worldMeshOf(o), b = M.bounds(m.v), hit = lining(b), room = rooms.find(r => r.id === o.parent), ps = piecesOf(m);
      if (hit && gone.has(hit.g)) continue;
      if (hit) {
        const list = o.part === "render" ? finishOf(hostOf(hit.g), "out") : room ? roomFinishes(scene, room, wallsOn(stOf(room)), o.part === "tiles")[0]?.[0] : finishOf(hostOf(hit.g), "in");
        layReveal(list, o.part === "render" ? "out" : "in", stOf(hit.g), sum(ps, p => M.maxOf(p.f.map((_, i) => M.faceArea(p, i)))), hit.g.id);
      } else if (o.part === "render") facade.push({ o, m });
      else if (o.part === "tiles" && ps.every(p => Math.min(p.b.hi[0] - p.b.lo[0], p.b.hi[1] - p.b.lo[1]) < 2.5 && p.b.lo[2] > ((room && storeyOf(scene, room)?.elevation) || 0) + 20)) {
        const a = sum(ps, p => M.maxOf(p.f.map((_, i) => M.faceArea(p, i))));
        add("tiles", w.splash, stOf(o), "m²", a, o.id, w.r_splash_a);
        const wall = room && uprights(m).map(f => wallsOn(stOf(room)).find(it => inRings(at(f, (f.lo + f.hi) / 2, 8), it.rings))?.val).find(Boolean);
        if (room) splashes.push({ room, wall, a });
      } else if (room) { inner.push({ o, room, ps }); coatedRooms.add(room.id); }
      else add("plaster", w.t_plaster, stOf(o), "m²", sum(uprights(m), f => areaIn(f)) / 2, o.id, w.r_sheet, true);
    }
    const beamsIn = objs.filter(o => o.kind === "beam" && o.mesh.f.length).map(o => ({ rings: footRings(o), b: M.bounds(worldPoints(o)) }));
    for (const { o, room, ps } of inner) {
      await breath();
      const rings = roomRings(room), st = stOf(room), E = storeyOf(scene, room)?.elevation || 0, beams = beamsIn.filter(x => x.b.lo[2] > E + 50 && x.b.lo[2] < E + 600).map(x => ({ rings: x.rings, val: x })), tiled = o.part === "tiles", items = wallsOn(st), most = roomFinishes(scene, room, items, tiled)[0]?.[0] || wetList(INNER, tiled), wet = tiled ? null : tiledWalls(scene, items);
      const by = new Map(), put = (list, a) => by.set(list, (by.get(list) || 0) + a), rest = [];
      const listOn = (wall) => { const l = wall ? wetList(finishOf(wall, "in"), tiled) : most; return wet && wall && wet.has(wall.id) && l.includes("seramik") ? most : l; };
      for (const p of ps) {
        // against the wall: looking out of the room
        const back = uprights(p).filter(f => !inRings(at(f, (f.lo + f.hi) / 2, 1.5), rings));
        if (!back.length) { rest.push(p); continue; }
        // (where a beam stands against the wall the plaster runs round the beam: its sides are measured below)
        for (const f of back) for (const s of shared(f, wallsAll(st), 2)) if (!gone.has(s.val)) put(listOn(s.val), areaIn(f, s.u0, s.u1) - sum(shared({ ...f, lo: s.u0, hi: s.u1 }, beams, -1.5).filter(x => x.val), x => areaIn(f, x.u0, x.u1, x.val.b.lo[2], x.val.b.hi[2])));
      }
      // a beam under the ceiling, wrapped: its underside in this room, and its sides down from the ceiling
      const under = beams.filter(x => rest.some(p => Math.abs(p.b.hi[2] - x.val.b.lo[2]) < 1 && p.b.hi[2] - p.b.lo[2] < 10));
      if (under.length) {
        const cs = (list, rule) => keep(new engine.CrossSection(list.map(q => (area2(q) < 0 ? q.slice().reverse() : q)), rule)), top = M.maxOf(ps.map(p => p.b.hi[2])), here = cs(rings, "EvenOdd");
        for (const z of new Set(under.map(x => Math.round(x.val.b.lo[2])))) {
          const part = keep(cs(under.filter(x => Math.round(x.val.b.lo[2]) === z).flatMap(x => x.rings), "NonZero").intersect(here));
          // (a side: an edge of the beam with the room on both sides of it, not one along the room's own wall)
          const sides = part.toPolygons().reduce((L, r) => L + r.reduce((s, a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = (d) => [(a[0] + b[0]) / 2 + (b[1] - a[1]) / l * d, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * d]; return s + (inRings(q(1), rings) && inRings(q(-1), rings) ? l : 0); }, 0), 0);
          put(most, part.area() + sides * Math.max(0, top - z));
        }
      } else if (rest.length) put(most, sum(rest, p => sum(uprights(p), f => areaIn(f)) / 2));
      for (const [list, a] of by) lay(list, "in", st, a, o.id, w.r_coat_in, sum(splashes.filter(x => x.room === room && listOn(x.wall) === list), x => x.a));
    }
    // the facade: against the walls, columns and slab edges behind it, by storey, over the plinth
    if (facade.length || layers.some(o => ["plinth", "dampproof"].includes(o.part))) {
      const rings = new Map(sts.map(s => [s.id, [...walls.filter(o => stOf(o) === s.id).map(wallRings), ...objs.filter(o => o.kind === "column" && o.mesh.f.length && stOf(o) === s.id).map(o => footRings(o)), ...rooms.filter(o => stOf(o) === s.id).map(o => roomRings(o).slice(0, 1))]]));
      const outs = new Map(); for (const o of walls) if (o.recipe?.params?.outSide) { const k = finishOf(o, "out"); outs.set(k, (outs.get(k) || 0) + 1); }
      const most = mostOf(outs) || "kaba,ince,boya";
      const bands = sts.map((s, i) => ({ id: s.id, z0: i ? s.elevation || 0 : -Infinity, z1: i + 1 < sts.length ? sts[i + 1].elevation || 0 : Infinity }));
      const against = (f, d) => bands.some(k => Math.min(f.z1, k.z1) - Math.max(f.z0, k.z0) > Math.min(3, (f.z1 - f.z0) / 2) && rings.get(k.id).some(r => inRings(at(f, (f.lo + f.hi) / 2, d), r)));
      const backs = (m) => uprights(m).filter(f => against(f, 1.5));
      for (const { o, m } of facade) for (const f of backs(m)) for (const k of bands) for (const s of shared(f, wallsAll(k.id), 2)) {
        if (gone.has(s.val)) continue;
        lay(s.val ? finishOf(s.val, "out") : most, "out", k.id, areaIn(f, s.u0, s.u1, Math.max(k.z0, plinthTop), k.z1), o.id, w.r_coat_out);
      }
      for (const o of layers) {
        if (o.part === "plinth") add("tiles", w.plinth, byZ(plinthTop - 1), "m²", sum(backs(worldMeshOf(o)), f => areaIn(f)), o.id, w.r_plinth);
        if (o.part === "dampproof") for (const p of piecesOf(worldMeshOf(o))) {
          const thin = p.b.hi[2] - p.b.lo[2] < 3;
          add("water", thin ? w.dampstrip : w.dampproof, byZ(p.b.hi[2]), "m²", thin ? flatArea(p) : sum(backs(p), f => areaIn(f)), o.id, w.r_sheet);
        }
      }
    }
    // the walls no coat covers: their own lists, the stretches other walls and columns stand against left out
    const columns = objs.filter(o => o.kind === "column" && o.mesh.f.length), someCoat = new Set(inner.map(x => stOf(x.room)));
    for (const o of walls) {
      if (!R.isSized(o.recipe)) continue;
      await breath();
      const p = o.recipe.params, st = stOf(o), path = toWorld(o, p.closed ? [...p.path, p.path[0]] : p.path), m = worldMeshOf(o), wb = M.bounds(m.v);
      const cover = [...wallsOn(st).filter(x => x.val !== o), ...columns.filter(c => stOf(c) === st).map(c => ({ rings: footRings(c), val: c }))].map(x => ({ ...x, val: "covered" }));
      const here = rooms.filter(r => stOf(r) === st).map(r => ({ rings: roomRings(r), val: r }));
      for (const f of uprights(m)) {
        const side = sideOf(path, at(f, (f.lo + f.hi) / 2), f.n); if (!side) continue;
        const outer = p.outSide === side;
        if (outer && facade.length) continue;
        for (const s of shared(f, [...cover, ...here], 1)) {
          if (s.val === "covered" || (s.val && coatedRooms.has(s.val.id)) || (!s.val && !outer && someCoat.has(st))) continue;
          lay(finishOf(o, outer ? "out" : "in"), outer ? "out" : "in", st, areaIn(f, s.u0, s.u1), o.id, w.r_list);
        }
      }
      // (their windows' reveals, from the wall's face to the frame)
      for (const x of wins.filter(x => x.g.host === o.id)) for (const sgn of [1, -1]) {
        const v = new Vector3(0, sgn * 60, 0).applyMatrix4(matrixOf(x.g)), z0 = new Vector3(0, 0, 0).applyMatrix4(matrixOf(x.g)), q = [v.x, v.y], n = norm2([v.x - z0.x, v.y - z0.y]);
        const outer = p.outSide === sideOf(path, [z0.x, z0.y], n), room = here.find(r => inRings(q, r.rings))?.val;
        if (outer ? facade.length : room ? coatedRooms.has(room.id) : someCoat.has(st)) continue;
        layReveal(finishOf(o, outer ? "out" : "in"), outer ? "out" : "in", st, (2 * x.h + x.w) * Math.max(0, (p.thickness - Math.min(p.thickness, 8)) / 2), x.g.id);
      }
    }

    // ---- the layers that lie flat, the roof, the rails ----
    for (const o of layers) {
      if (COATS.has(o.part) || o.part === "plinth" || o.part === "dampproof") continue;
      await breath();
      const m = worldMeshOf(o), st = stOf(o) || byZ(M.bounds(m.v).hi[2]), room = rooms.find(r => r.id === o.parent), top = () => flatArea(m);
      if (o.part === "grobeton" || o.part === "blokaj") add("ground", o.part === "blokaj" ? w.hardcore : w.lean, st, "m³", solidOf(o)?.volume() ?? volumeOf(m), o.id, w.r_layer_v);
      else if (o.part === "screed") add("floor", w.screed, st, "m²", top(), o.id, w.r_top);
      else if (o.part === "floor") add("floor", w["floor_" + floorKind(o)], st, "m²", top(), o.id, w.r_top);
      else if (o.part === "tread") add("floor", w.tread, st, "m²", top(), o.id, w.r_tread);
      else if (o.part === "skirting") {
        const rings = room ? roomRings(room) : [], ps = piecesOf(m), b = M.bounds(m.v), H = b.hi[2] - b.lo[2];
        const back = room ? sum(ps, p => sum(uprights(p).filter(f => toWall(f, rings)), f => areaIn(f))) / H : 0;
        add("floor", w.skirting, st, "m", back || sum(ps, runLength), o.id, w.r_skirting, !back);
      } else if (o.part === "plaster") add("ceiling", w.ceilplaster, st, "m²", flatArea(m, -1), o.id, w.r_ceil);
      else if (o.part === "xps") add("insulation", w.xps, st, "m²", top(), o.id, w.r_top);
      else if (o.part === "membrane") add("water", w.membrane, st, "m²", top(), o.id, w.r_sheet);
      else if (o.part === "wetproof") {
        const rings = room ? roomRings(room) : [];
        for (const p of piecesOf(m)) add("water", w.wetproof, st, "m²", p.b.hi[2] - p.b.lo[2] < 2 ? flatArea(p) : sum(uprights(p).filter(f => toWall(f, rings)), f => areaIn(f)), o.id, w.r_wet);
      }
    }
    for (const o of objs) {
      const m = () => worldMeshOf(o);
      if (o.kind === "roof" && o.mesh.f.length && !isFlatRoof(o)) {
        const sized = R.isSized(o.recipe);
        add("roof", w.tilesroof, stOf(o), "m²", sized ? R.measures(o.recipe).roofArea : sum(o.mesh.f.map((_, i) => i), i => (M.faceNormal(m(), i)[2] > 0.05 ? M.faceArea(m(), i) : 0)), o.id, sized ? w.r_roof : w.r_roof_free, !sized);
      } else if (o.kind === "roofpart" && o.part === "gablewall") {
        const v = Math.abs(M.volume(m())) / 1e6, a = v / (R.GABLE / 100);
        add("walls", w.gable, stOf(o), "m²", a, o.id, w.r_gable); add("walls", w.gable, stOf(o), "m³", v, o.id, w.r_gable); add("plaster", w.gable_out, stOf(o), "m²", a, o.id, w.r_gable);
      } else if (o.kind === "roofpart" && o.part === "insulation") add("insulation", w.roofins, stOf(o), "m²", flatArea(m()), o.id, w.r_top);
      else if (o.kind === "roofpart" && o.part === "gutter") {
        // (a gutter's run is a bottom and two lips: the bottoms are the wide ones)
        const ps = piecesOf(m()).map(p => ({ L: runLength(p), a: flatArea(p) })), wide = M.maxOf(ps.map(p => p.a / p.L));
        add("roof", w.gutter, stOf(o), "m", sum(ps.filter(p => p.a / p.L > wide * 0.6), p => p.L), o.id, w.r_gutter);
      } else if (o.kind === "roofpart" && o.part === "downpipe") {
        const runs = piecesOf(m()).map(p => ({ L: runLength(p), up: p.b.hi[2] - p.b.lo[2] })).filter(p => p.L > 20), n = runs.filter(p => p.up > 100).length;
        if (n) { add("roof", w.downpipe, stOf(o), "m", sum(runs, p => p.L), o.id, w.r_pipe); add("roof", w.downpipe, stOf(o), w.pcs, n, o.id, w.r_pipe_n); }
      } else if (o.kind === "railing" && o.mesh.f.length) {
        const ps = piecesOf(m());
        if (o.part === "glass") { add("railing", w.glass, stOf(o), "m²", sum(ps, p => M.maxOf(p.f.map((_, i) => M.faceArea(p, i)))), o.id, w.r_glass); continue; }
        // the rail on top: no posts, and of rails over one another the highest
        const runs = ps.map(p => ({ L: runLength(p), b: p.b, c: [(p.b.lo[0] + p.b.hi[0]) / 2, (p.b.lo[1] + p.b.hi[1]) / 2], flat: Math.hypot(p.b.hi[0] - p.b.lo[0], p.b.hi[1] - p.b.lo[1]) })).filter(r => r.flat > 12 && r.flat > (r.b.hi[2] - r.b.lo[2]) * 0.3);
        const topmost = runs.filter(r => !runs.some(q => q !== r && q.b.lo[2] > r.b.lo[2] + 5 && q.L > r.L * 0.6 && Math.hypot(q.c[0] - r.c[0], q.c[1] - r.c[1]) < 12));
        add("railing", o.part === "guard" ? w.guard : w.handrail, stOf(o), "m", sum(topmost, r => r.L), o.id, w.r_rail);
      } else if ((o.kind === "window" || o.kind === "door") && !cls.get(o.id).part) {
        const { w: gw, h } = openingSize(o);
        add("openings", w[o.kind], stOf(o), w.pcs, 1, o.id, w.r_count); add("openings", w[o.kind], stOf(o), "m²", gw * h, o.id, w.r_opening);
      }
    }
  } finally { for (const x of made) try { x.delete(); } catch { } }
  const order = (r) => TRADES.indexOf(r.trade), lv = (r) => (rank.has(r.storeyId) ? rank.get(r.storeyId) : 1e6), first = new Map();
  for (const r of rows.values()) { const k = r.trade + r.name + r.unit; if (!first.has(k)) first.set(k, r.n); }
  const list = [...rows.values()].sort((a, b) => order(a) - order(b) || first.get(a.trade + a.name + a.unit) - first.get(b.trade + b.name + b.unit) || lv(a) - lv(b)).map(({ n, ...r }) => r);
  return { rows: list, hidden, notes: [w.n_rebar, ...(hidden ? [w.n_hidden.replace("{n}", hidden)] : [])] };
}
const num = (x, lang, d = 1) => { const s = String(Math.round(x * 10 ** d) / 10 ** d); return lang === "en" ? s : s.replace(".", ","); };
const norm2 = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const sizeAt = (g) => { const p = (g.recipe && g.recipe.params) || {}, s = openingSize(g); return { w: s.w, h: p.height || s.h }; };
// which side of a wall's path a face looks to ("left", "right"), or "" for an end or an opening's cheek
function sideOf(path, q, n) {
  let best = null;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); if (L < 1e-6) continue;
    const u = [d[0] / L, d[1] / L], t = Math.max(0, Math.min(L, (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1])), e = Math.hypot(a[0] + u[0] * t - q[0], a[1] + u[1] * t - q[1]), c = -u[1] * n[0] + u[0] * n[1];
    if (Math.abs(c) > 0.7 && (!best || e < best.e - 1e-6)) best = { e, c };
  }
  return best ? (best.c > 0 ? "left" : "right") : "";
}
