// node 3d/tests/learn-contract.test.mjs: the words learn.compu.tr's architecture course quotes from the tool
// (learn/content/mimarlik/mimari-modelleme/ogretici/03-05). If this fails, a word the lessons quote has changed:
// change it on purpose only, and tell the lessons' authors so they can follow.
// The behaviours the course relies on (a wall ring is one wall, "Köşelerinden ayır", Mahal fill, Kat ekle,
// Katı üste kopyala filling the empty storey, the roof on a room, data-tools delete/addstorey) are listed in
// 3d/README.md under "learn.compu.tr".
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { S } from "../public/app/strings.js";
import { kindByName } from "../public/app/kinds.js";
const read = (f) => readFileSync(new URL("../public/app/" + f, import.meta.url), "utf8");
const text = ["strings.js", "kinds.js", "outliner.js", "palette.js", "ui.js"].map(read).join("\n");
const quoted = [
  "Mahal", "Room", "Duvar", "Wall", "Çatı", "Roof", "Kütüphane", "Library", "Pencere", "Kapı", "Sil", "Delete",
  "Ağaç", "Outline", "Ad", "Name", "Dış duvar", "Outer wall", "Çizilen çizgi", "The line drawn is",
  "Köşelerinden ayır", "Split at its corners", "Kat ekle", "Add storey", "Katı üste kopyala", "Copy storey on top",
];
for (const w of quoted) assert.ok(text.includes('"' + w) || text.includes(w + '"'), "a word the lessons quote is gone: " + w);
assert.equal(S.tr.storey_ground, "Zemin Kat"); assert.equal(S.en.storey_ground, "Ground floor");
assert.equal(S.tr.storey_n, "{n}. Kat"); assert.equal(S.en.storey_n, "Floor {n}");
for (const k of ["Duvar", "Mahal", "Mekan", "Genel", "Shape", "Kat", "Storey", "Çatı", "Roof", "Pencere", "Kapı"]) assert.ok(kindByName(k), "kindByName(" + k + ")");
console.log("learn contract: ok");
