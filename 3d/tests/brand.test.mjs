// node 3d/tests/brand.test.mjs: no other program's name in what 3d.compu.tr shows. Every page, script and data file
// under public/ (but vendor/) is read with its comments taken out; what is left (interface words, titles, file names
// it writes) must not name SketchUp, Trimble or the names on the encoded list below. Comments may name them descriptively.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const root = new URL("../public/", import.meta.url).pathname, hits = [];
// the other names, written in base64 so that this file does not hold them
const NAMES = "(" + Buffer.from("cmV2aXR8YXV0b2Rlc2s=", "base64") + "|sketchup|trimble)";
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1").replace(/<!--[\s\S]*?-->/g, "");
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (f.name !== "vendor") walk(p); continue; }
    if (new RegExp(NAMES, "i").test(f.name)) hits.push(p + " (file name)");
    if (!/\.(js|mjs|html|json|webmanifest|txt|svg)$/.test(f.name)) continue;
    const m = strip(fs.readFileSync(p, "utf8")).match(new RegExp(NAMES, "gi"));
    if (m) hits.push(path.relative(root, p) + ": " + [...new Set(m)].join(", "));
  }
}
walk(root);
assert.deepEqual(hits, [], "another program's name in 3d's interface:\n" + hits.join("\n"));
console.log("brand: ok");
