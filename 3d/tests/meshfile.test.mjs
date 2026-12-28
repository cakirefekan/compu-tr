// node 3d/tests/meshfile.test.mjs: glTF, OBJ and STL: the tree of storeys, named materials, glass, twins sharing a
// mesh, the right size and the right way up
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`const V = ${JSON.stringify(new URL("../public/vendor/three/", import.meta.url).href)}; export const resolve = (s, c, n) => n(s === "three" ? V + "three.module.js" : s.startsWith("three/addons/") ? V + "addons/" + s.slice(13) : s, c);`));
// (the exporter of three.js reads its blobs as a browser does)
globalThis.FileReader ??= class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = "data:;base64," + Buffer.from(r).toString("base64"); this.onloadend(); }); } };
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const X = await import("../public/app/export.js"), SC = await import("../public/app/scene.js"), M = await import("../public/core/mesh.js"), { outgoing } = await import("../public/app/exchange.js"), { house } = await import("./house.mjs");
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
export async function gltf(blob) { const b = await blob.arrayBuffer(), v = new DataView(b); assert.equal(v.getUint32(0, true), 0x46546c67); assert.equal(v.getUint32(8, true), b.byteLength); return JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, v.getUint32(12, true)))); }
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url))), {}), { ids } = outgoing(ex), tree = X.modelTree(ex, ids, { name: "Işık Evi" });
assert.deepEqual(tree.nodes.map(n => n.name), ["Bina", "Arazi ve çevre"]); assert.deepEqual(tree.nodes[0].nodes.slice(0, 2).map(n => n.name), ["Zemin Kat", "1. Kat"]);
const G = await gltf(await X.glb(tree)), node = (n) => G.nodes.findIndex(x => x.name === n), under = (i) => [i, ...(G.nodes[i].children || []).flatMap(under)], names = under(node("1. Kat")).map(i => G.nodes[i].name);
assert.ok(names.includes("Çatı"), "the roof goes with its storey"); assert.ok(!names.includes("Zemin kat döşemesi")); assert.ok(!G.nodes.some(n => /iskele|Kalıp|Filiz|Geçici/.test(n.name)), "no temporary works, no starter bars");
const glass = G.materials.find(m => m.name === "Cam"); assert.equal(glass.alphaMode, "BLEND"); assert.ok(glass.pbrMetallicRoughness.baseColorFactor[3] < 0.6); assert.ok(G.materials.some(m => m.name === "Gazbeton") && G.materials.some(m => m.name === "Betonarme"));
const col = G.nodes.filter(n => n.extras?.kind === "column"); assert.ok(col.length >= 18 && new Set(col.map(n => n.mesh)).size < col.length / 3, "twins share a mesh"); assert.equal(col[0].extras.storey, "Zemin Kat");
// a storey's column of the 10 m house stands at its place, y up
{ const h = await house(), t = X.modelTree(h, null), g = await gltf(await X.glb(t)), c = g.nodes.find(n => n.name === "Kolon S1"); assert.deepEqual((c.translation || []).map(x => Math.round(x * 100) / 100), [4, 4, 0]); const r = g.nodes.find(n => n.rotation && n.children); near(r.rotation[0], -Math.SQRT1_2);
  const f = X.obj(t, "ev"), v = f.obj.split("\n").filter(l => l.startsWith("v ")).map(l => l.slice(2).split(" ").map(Number)), b = M.bounds(v); near(b.lo[0], 0, 0.2); near(b.hi[1], 2.8, 0.01); near(b.lo[2], -8, 0.2); assert.ok(v.flat().every(x => String(x).replace(/^-?\d+\.?/, "").length <= 4), "four decimals");
  const used = new Set(f.obj.match(/^usemtl .+$/gm).map(l => l.slice(7))), made = new Set(f.mtl.match(/^newmtl .+$/gm).map(l => l.slice(7))); assert.ok(used.size > 3 && [...used].every(x => made.has(x)), "every colour is in the .mtl"); assert.match(f.obj, /^mtllib ev\.mtl$/m); assert.match(f.mtl, /newmtl Cam\nKd [\s\S]*?\nd 0\.35/);
  assert.ok(f.obj.match(/^f .+$/gm).every(l => l.split(" ").slice(1).every(i => +i >= 1 && +i <= v.length)));
  // STL: closed solids, millimetres; an open sheet is counted
  const objs = h.objects.filter(o => o.mesh.f.length && o.kind !== "room"), sheet = { ...objs[0], id: "s", mesh: M.plane(100, 100) }, { closed, open } = X.closedOnly([...objs, sheet]); assert.equal(open, 1);
  const s = new DataView(await X.stl(closed).arrayBuffer()); let hi = -Infinity; for (let i = 0, n = s.getUint32(80, true); i < n; i++) for (let k = 0; k < 3; k++) hi = Math.max(hi, s.getFloat32(84 + i * 50 + 12 + k * 12 + 8, true)); near(hi, 2800, 0.1); }
if (process.env.OUT) { writeFileSync(process.env.OUT + "ex.glb", Buffer.from(await (await X.glb(tree)).arrayBuffer())); const f = X.obj(tree, "ex"); writeFileSync(process.env.OUT + "ex.obj", f.obj); writeFileSync(process.env.OUT + "ex.mtl", f.mtl); }
console.log("meshfile ok", G.meshes.length + " meshes for " + G.nodes.filter(n => n.mesh != null).length + " nodes");
