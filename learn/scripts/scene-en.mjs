// The parametric course's fallback scenes (learn/site/sahneler/p-ev*.tr.json) are taken from the live
// 3D tool: each is the scene a tutorial ends with, done by hand there. This writes their English twins,
// the objects named as the tool names them in English (strings.js, kinds.js and the roof's parts).
// Run after replacing a Turkish scene: node learn/scripts/scene-en.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "site", "sahneler");
const EN = {
  "Güney Duvar": "South Wall", "Doğu Duvar": "East Wall", "Kuzey Duvar": "North Wall", "Batı Duvar": "West Wall",
  "Salon": "Living room", "Pencere": "Window", "Küçük pencere": "Small window", "Kapı": "Door", "Merdiven": "Stairs", "Kolon": "Column",
  "Kasa": "Frame", "Cam": "Glass", "Denizlik": "Sill", "İç denizlik": "Inner sill", "Pervaz": "Architrave", "Eşik": "Threshold", "Kanat": "Leaf", "Kol": "Handle",
  "Zemin Kat": "Ground floor", "1. Kat": "Floor 1", "Döşeme": "Slab", "Çatı": "Roof",
  "Kalkan duvarı": "Gable wall", "Isı yalıtımı": "Thermal insulation", "Taban / yastık": "Wall plate", "Mahya aşığı": "Ridge purlin", "Aşıklar": "Purlins",
  "Dikme altı taban tahtaları": "Sole plates", "Mahya ve kırma kiremidi": "Ridge and hip tiles", "Dikmeler": "Posts", "Mertekler": "Rafters",
  "Çatı tahtası ve su yalıtım örtüsü": "Boarding and underlay", "Alın tahtası": "Fascia", "Saçak altı kaplaması": "Soffit", "Oluk": "Gutter",
  "Yağmur iniş borusu": "Downpipe", "Yağmur suyu süzgeci": "Rainwater gully",
};
// "Güney Duvar 2", "Pencere 4": the name and the number the tool gave a copy
const en = (name) => { const m = /^(.*?)( \d+)?$/.exec(name); if (!(m[1] in EN)) throw new Error(`no English name for "${name}"`); return EN[m[1]] + (m[2] || ""); };
for (const f of readdirSync(DIR).filter((n) => /^p-ev(-\d+)?\.tr\.json$/.test(n))) {
  const s = JSON.parse(readFileSync(join(DIR, f), "utf8"));
  for (const o of s.objects) o.name = en(o.name);
  writeFileSync(join(DIR, f.replace(".tr.json", ".en.json")), JSON.stringify(s));
  console.log(f.replace(".tr.json", ".en.json"));
}
