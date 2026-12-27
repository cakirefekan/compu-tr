// The 3D scenes of the architecture lessons (learn/site/sahneler/*.json), made with 3d.compu.tr's own
// code, so that a sized wall is what the tool's Wall tool would have drawn (its recipe and its shape).
// Each scene is written twice: <name>.tr.json and <name>.en.json, the objects named in each language
// (the checks in a lesson name them). Run after changing a scene: node learn/scripts/scenes.mjs
//
// The first steps (a floor, a volume, walls by inset, a door, a window) are 3d/tests/mimari.html's
// steps 1-5, worked out there by 3d/tests/build-lessons.mjs; they are read from that page.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as R from "../../3d/public/app/recipes.js";
import * as SC from "../../3d/public/app/scene.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = join(ROOT, "learn/site/sahneler");
mkdirSync(OUT, { recursive: true });
const NAMES = {
  tr: { Zemin: "Zemin", Oda: "Kütle", south: "Güney Duvar", east: "Doğu Duvar", north: "Kuzey Duvar", west: "Batı Duvar", slab: "Döşeme", room: "Salon", ground: "Zemin Kat" },
  en: { Zemin: "Floor", Oda: "Mass", south: "South Wall", east: "East Wall", north: "North Wall", west: "West Wall", slab: "Slab", room: "Living room", ground: "Ground floor" },
};
const write = (name, lang, scene) => writeFileSync(join(OUT, `${name}.${lang}.json`), JSON.stringify(scene) + "\n");

// steps 1-5 of mimari.html: the scene of each step, its object names translated
const page = readFileSync(join(ROOT, "3d/tests/mimari.html"), "utf8");
const steps = [...page.matchAll(/<script type="application\/json" data-scene>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const KEEP = { 2: "hacim", 3: "duvarlar", 4: "kapi", 5: "pencere" }; // step 1's scene is empty
for (const [n, name] of Object.entries(KEEP)) for (const lang of ["tr", "en"]) {
  const s = structuredClone(steps[n - 1]);
  for (const o of s.objects) {
    // the walls made by inset are a mass, not walls: the model does not know they are walls (the
    // lesson says so), and the next lesson's checks of walls and rooms (thickness(Duvar), area(Room))
    // must not find it when that lesson starts from it
    if (o.name === "Oda") o.kind = "shape";
    o.name = NAMES[lang][o.name] || o.name;
  }
  write(name, lang, s);
}

// a 6 m × 4 m house of sized walls (20 cm, 2.8 m high, drawn on their centre lines), its corners
// joined as the Wall tool joins them; with or without its floor slab and its room
const W = 600, D = 400, T = 20, H = 280;
const lines = { south: [[0, 0], [W, 0]], east: [[W, 0], [W, D]], north: [[W, D], [0, D]], west: [[0, D], [0, 0]] };
const sides = Object.keys(lines);
const joined = R.trimJoins(sides.map((k) => ({ path: lines[k], closed: false, thickness: T, justify: "axis" })));
let id = 0;
const obj = (name, kind, recipe, color) => ({ id: "o" + ++id, name, kind, color, pos: [0, 0, 0], rot: [0, 0, 0], mesh: R.make(recipe), type: "t" + id, parent: "", made: "", recipe });
function house(lang, { slab = false, room = false, storey = false } = {}) {
  id = 0;
  const N = NAMES[lang];
  // in a storey (a container: the ground floor, level 0, 3 m floor to floor), its parts in it
  const st = storey ? { id: "s0", name: N.ground, kind: "storey", color: "#8a8f99", pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: "ts", parent: "", made: "", elevation: 0, height: 300 } : null;
  const objects = sides.map((k, i) => obj(N[k], "wall", { type: "wall", params: { path: joined[i].path, closed: false, thickness: T, height: H, justify: "axis" } }, "#d9cbb5"));
  const inner = [[T / 2, T / 2], [W - T / 2, T / 2], [W - T / 2, D - T / 2], [T / 2, D - T / 2]];
  const outer = [[-T / 2, -T / 2], [W + T / 2, -T / 2], [W + T / 2, D + T / 2], [-T / 2, D + T / 2]];
  if (slab) { const s = obj(N.slab, "slab", { type: "slab", params: { outline: outer, thickness: 15 } }, "#b9b4aa"); s.pos = [0, 0, -15]; objects.push(s); }
  if (room) objects.push({ ...obj(N.room, "room", { type: "room", params: { outline: inner, height: H } }, "#7fb2e5"), opacity: 0.25 });
  if (st) { for (const o of objects) o.parent = st.id; objects.unshift(st); }
  return SC.toJSON({ unit: "m", objects });
}
for (const lang of ["tr", "en"]) {
  write("ev-duvarlar", lang, house(lang));
  write("ev-dosemeli", lang, house(lang, { slab: true, room: true }));
  write("ev-katli", lang, house(lang, { slab: true, room: true, storey: true }));
}
console.log("sahneler: " + OUT);
