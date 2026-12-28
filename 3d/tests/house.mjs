// a house of 10 x 8 m for the tests of the files that go out (dxfout, ifc, meshfile): one wall round it, a column,
// a window and a door cut as the tool cuts them (syncHosts), a room
import * as R from "../public/app/recipes.js";
import * as L from "../public/app/library.js";
import * as SC from "../public/app/scene.js";
import { boolean } from "../public/core/boolean.js";
let n = 0;
const obj = (kind, name, extra = {}) => ({ id: kind + (++n), name, kind, color: "#888888", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "t" + n, parent: "", made: "", ...extra });
export async function house() {
  n = 0;
  const G = obj("storey", "Zemin Kat", { elevation: 0, height: 300 });
  const wr = { type: "wall", params: { path: [[12.5, 12.5], [987.5, 12.5], [987.5, 787.5], [12.5, 787.5]], closed: true, thickness: 25, height: 280, material: "tugla_yatay", finishIn: "kaba,boya", finishOut: "yalitim,ince,boya" } };
  const wall = obj("wall", "Dış duvar", { recipe: wr, mesh: R.make(wr), parent: G.id });
  const cr = { type: "column", params: { width: 30, depth: 30, height: 280 } }, col = obj("column", "Kolon S1", { recipe: cr, mesh: R.make(cr), pos: [400, 400, 0], parent: G.id });
  const guest = (type, params, pos, rot) => {
    const p = L.paramsOf(type, params), g = obj(type, type === "door" ? "Kapı" : "Pencere", { pos, rot: [0, 0, rot], recipe: { type, params: p }, host: wall.id, parent: G.id, void: { poly: [[-p.width / 2, 0], [p.width / 2, 0], [p.width / 2, p.height], [-p.width / 2, p.height]], depth: 25 } });
    return [g, ...L.make(type, p).map(x => obj("shape", x.part, { pos, rot: [0, 0, rot], mesh: x.mesh, parent: g.id, part: x.part, color: x.color, ...(x.opacity ? { opacity: x.opacity } : {}) }))];
  };
  const win = guest("window", { width: 120, height: 120, sill: 90, depth: 25 }, [500, 12.5, 90], 0), door = guest("door", { width: 90, height: 210, depth: 25 }, [987.5, 400, 0], 90);
  const cutter = (g) => { const w = g.void.poly[1][0], z = g.void.poly[2][1], v = [], f = []; for (const y of [-40, 40]) for (const [x, zz] of [[-w, 0], [w, 0], [w, z], [-w, z]]) v.push([x, y, zz]); f.push([[0, 1, 2, 3]], [[7, 6, 5, 4]], [[1, 0, 4, 5]], [[2, 1, 5, 6]], [[3, 2, 6, 7]], [[0, 3, 7, 4]]); return SC.worldMesh({ ...g, mesh: { v, f } }); };
  wall.mesh = await boolean("difference", [wall.mesh, cutter(win[0]), cutter(door[0])]);
  wall.cut = [win[0], door[0]].map(g => ({ guest: g.id, key: "k", hole: { v: [], f: [] } }));
  const ro = { type: "room", params: { outline: [[25, 25], [975, 25], [975, 775], [25, 775]], height: 280 } }, room = obj("room", "Çalışma Odası", { recipe: ro, mesh: R.make(ro), parent: G.id });
  return { unit: "cm", objects: [G, wall, col, ...win, ...door, room] };
}
