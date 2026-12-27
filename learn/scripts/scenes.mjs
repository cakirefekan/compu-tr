// The 3D scenes of the architecture lessons (learn/site/sahneler/*.json), made with 3d.compu.tr's own
// code, so that a sized wall is what the tool's Wall tool would have drawn (its recipe and its shape).
// Each scene is written twice: <name>.tr.json and <name>.en.json, the objects named in each language
// (the checks in a lesson name them). Run after changing a scene: node learn/scripts/scenes.mjs
//
// One room runs through the tutorials: a 6 m × 4 m room on its wall axes, walls 25 cm (the tool's outer
// wall), 2.8 m high. Its outside is 6.25 m × 4.25 m and its net floor 5.75 m × 3.75 m = 21.56 m². The first
// two tutorials model it as a mass (a 6.25 × 4.25 floor pulled up, hollowed out by a 0.25 inset); the third
// draws it with the Wall tool; the fourth and fifth go on from it. Changing a size here means changing the
// lessons' numbers and checks (the volumes are printed).
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as R from "../../3d/public/app/recipes.js";
import * as SC from "../../3d/public/app/scene.js";
import * as M from "../../3d/public/app/mesh.js";
import { splitFace, punchThrough } from "../../3d/public/app/boolean.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "learn/site/sahneler");
mkdirSync(OUT, { recursive: true });
const NAMES = {
  tr: { Zemin: "Zemin", mass: "Kütle", south: "Güney Duvar", east: "Doğu Duvar", north: "Kuzey Duvar", west: "Batı Duvar", slab: "Döşeme", room: "Salon" },
  en: { Zemin: "Floor", mass: "Mass", south: "South Wall", east: "East Wall", north: "North Wall", west: "West Wall", slab: "Slab", room: "Living room" },
};
const write = (name, lang, scene) => writeFileSync(join(OUT, `${name}.${lang}.json`), JSON.stringify(scene) + "\n");

// ---------- tutorials 1 and 2: the room as a mass (sizes in cm, the tool's inside unit) ----------
const W = 600, D = 400, T = 25, H = 280, OW = W + T, OD = D + T;
const r3 = (x) => Math.round(x * 1000) / 1000;
const faceWhere = (m, n, coord, val) => m.f.findIndex((f, i) => M.dot(M.faceNormal(m, i), n) > 0.99 && Math.abs(m.v[f[0][0]][coord] - val) < 1e-6);
// walls: the box hollowed out (inset 25 on the top, the middle pushed down through the floor)
let walls = await punchThrough(M.pushPull(M.inset(M.box(OW, OD, H), 1, T), 1, -H).mesh, 1);
// the door: 0.9 × 2.1 m in the front wall (y = -OD/2), on the floor
let r = await splitFace(walls, faceWhere(walls, [0, -1, 0], 1, -OD / 2), [[-150, -OD / 2, 0], [-60, -OD / 2, 0], [-60, -OD / 2, 210], [-150, -OD / 2, 210]]);
const withDoor = await punchThrough(M.pushPull(r.mesh, r.inside[0], -T).mesh, r.inside[0]);
// the window: 1.2 × 1.2 m in the right wall (x = OW/2), its sill 0.9 m over the floor
r = await splitFace(withDoor, faceWhere(withDoor, [1, 0, 0], 0, OW / 2), [[OW / 2, -60, 90], [OW / 2, 60, 90], [OW / 2, 60, 210], [OW / 2, -60, 210]]);
const withWindow = await punchThrough(M.pushPull(r.mesh, r.inside[0], -T).mesh, r.inside[0]);
const vol = (m) => r3(M.volume(m) / 1e6);
console.log(`hacimler: duvarlar ${vol(walls)}, kapılı ${vol(withDoor)}, pencereli ${vol(withWindow)} m³`);
// in metres; the mass is a shape, not walls: the model does not know they are walls (the lesson says so), and
// the third tutorial's checks of walls and rooms must not find it when that lesson starts from it
const inM = (objs) => SC.toJSON({ unit: "m", objects: objs.map((o, i) => ({ id: "x" + i, rot: [0, 0, 0], made: "", type: "t" + i, parent: "", kind: "shape", color: "#d9cbb5", pos: [OW / 2, OD / 2, 0], ...o })) });
for (const lang of ["tr", "en"]) {
  const N = NAMES[lang], mass = (mesh) => ({ name: N.mass, mesh });
  write("hacim", lang, inM([{ name: N.Zemin, mesh: M.plane(OW, OD) }]));
  write("duvarlar", lang, inM([mass(M.box(OW, OD, H))]));
  write("kapi", lang, inM([mass(walls)]));
  write("pencere", lang, inM([mass(withDoor)]));
}

// ---------- tutorials 3 to 5: the room drawn with the Wall tool ----------
// its four walls (each side its own wall, as "Split at its corners" leaves them, named after the compass),
// their corners joined as the Wall tool joins them; with the room filled and named (the third tutorial's end)
const lines = { south: [[0, 0], [W, 0]], east: [[W, 0], [W, D]], north: [[W, D], [0, D]], west: [[0, D], [0, 0]] };
const sides = Object.keys(lines);
const joined = R.trimJoins(sides.map((k) => ({ path: lines[k], closed: false, thickness: T, justify: "axis" })));
let id = 0;
const obj = (name, kind, recipe, color) => ({ id: "o" + ++id, name, kind, color, pos: [0, 0, 0], rot: [0, 0, 0], mesh: R.make(recipe), type: "t" + id, parent: "", made: "", recipe });
function house(lang, { room = false } = {}) {
  id = 0;
  const N = NAMES[lang];
  const objects = sides.map((k, i) => obj(N[k], "wall", { type: "wall", params: { path: joined[i].path, closed: false, thickness: T, height: H, justify: "axis" } }, "#d9cbb5"));
  const inner = [[T / 2, T / 2], [W - T / 2, T / 2], [W - T / 2, D - T / 2], [T / 2, D - T / 2]];
  if (room) objects.push({ ...obj(N.room, "room", { type: "room", params: { outline: inner, height: H } }, "#7fb2e5"), opacity: 0.25 });
  return SC.toJSON({ unit: "m", objects });
}
for (const lang of ["tr", "en"]) {
  write("ev-duvarlar", lang, house(lang));
  write("ev-oda", lang, house(lang, { room: true }));
}
console.log("sahneler: " + OUT);
