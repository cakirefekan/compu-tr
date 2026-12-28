// 3d.compu.tr: model files to download. STL in millimetres (1 cm = 10 mm: slicers read STL as mm), Z up;
// glTF binary (.glb) and OBJ in metres with Y up, as those programs want it.
//   stl(objects)                 Blob: one solid after another (the embed's button, the lessons' "exported = stl")
//   modelTree(scene, ids, opts)  what glb and obj are made of: storeys > things > their pieces, with named
//                                materials ("Gazbeton", "Cam"), so that a storey can be hidden and a material changed at once
//   glb(tree)                    Blob: twins share one mesh, glass is see-through, each thing's kind, storey and mark in extras
//   obj(tree, base)              {obj, mtl}: the two texts; the .obj names base + ".mtl"
//   closedOnly(objects)          {closed, open}: a 3D printer needs closed solids
import * as THREE from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import * as M from "../core/mesh.js";
import { matrixOf, worldMesh } from "./scene.js";
import { classify } from "./classify.js";
import { label } from "./kinds.js";
import { WALL_MATERIALS } from "./materials.js";

function geometryOf(m, scale) {
  const { tris } = M.triangulate(m), pos = new Float32Array(tris.length * 9);
  tris.forEach((t, k) => t.forEach((i, j) => pos.set(m.v[i].map(x => x * scale), k * 9 + j * 3)));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export function stl(objects) {
  const group = new THREE.Group(), mat = new THREE.MeshStandardMaterial();
  for (const o of objects) if (o.mesh.f.length) group.add(new THREE.Mesh(geometryOf(worldMesh(o), 10), mat));
  group.updateMatrixWorld(true);
  const data = new STLExporter().parse(group, { binary: true });
  return new Blob([data], { type: "model/stl" });
}
export function closedOnly(objects) {
  const solid = objects.filter(o => o.mesh.f.length), closed = solid.filter(o => M.isClosed(o.mesh));
  return { closed, open: solid.length - closed.length };
}

// ---------- the model as a tree ----------
const WORDS = { tr: { house: "Bina", site: "Arazi ve çevre", glass: "Cam", concrete: "Betonarme" }, en: { house: "Building", site: "Site", glass: "Glass", concrete: "Reinforced concrete" } };
function materialName(o, owner, ui, W) {
  if (o.opacity != null && o.opacity < 1) return W.glass;
  const m = WALL_MATERIALS[owner.recipe?.params?.material]; if (owner.kind === "wall" && m) return m[ui];
  if (["column", "beam", "slab", "foundation", "lintel", "stairs"].includes(owner.kind)) return W.concrete;
  // a coat by its own word ("Şap - Salon"), a part by its piece's name ("Kanat"), the rest by what they are
  if (o.kind === "layer") return o.name.split(" - ")[0];
  // (a mirror's pane is called "Cam" too, and is not see-through: it goes by the mirror's name)
  const n = o.name.replace(/ \d+$/, ""), plain = owner.name.replace(/ \d+$/, "");
  if (owner === o && ["shape", "roofpart"].includes(o.kind)) return n;
  return owner === o || /^part_/.test(o.name) ? label(owner.kind, ui) : n === W.glass ? plain : n;
}
// -> {name, materials: [{name, color, opacity}], nodes: [{name, extras?, meshes: [{o, mat}], nodes}]} (lengths stay cm)
export function modelTree(scene, ids, { lang = "tr", name = "", marks = null, floor = null } = {}) {
  const ui = lang === "en" ? "en" : "tr", W = WORDS[ui], cls = classify(scene), by = new Map(scene.objects.map(o => [o.id, o])), materials = [], known = new Map(), names = new Map();
  // one name for one colour: the same stuff in another colour is "Gazbeton 2"
  const matOf = (o, owner) => { const n = materialName(o, owner, ui, W), see = o.opacity != null && o.opacity < 1 ? o.opacity : 1, key = n + "|" + o.color + "|" + see; let i = known.get(key); if (i == null) { const c = (names.get(n) || 0) + 1; names.set(n, c); known.set(key, i = materials.length); materials.push({ name: c > 1 ? n + " " + c : n, color: o.color, opacity: see }); } return i; };
  const floors = new Map(), house = { name: W.house, meshes: [], nodes: [] }, site = { name: W.site, meshes: [], nodes: [] }, things = new Map();
  for (const s of scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0))) { const n = { name: s.name, extras: { kind: "storey", elevation: (s.elevation || 0) / 100 }, meshes: [], nodes: [] }; floors.set(s.id, n); house.nodes.push(n); }
  for (const o of scene.objects) {
    if ((ids && !ids.has(o.id)) || !o.mesh.f.length || ["room", "parcel", "guide", "underlay"].includes(o.kind)) continue;
    const c = cls.get(o.id), owner = by.get(c.owner) || o, oc = cls.get(owner.id);
    let t = things.get(owner.id);
    if (!t) {
      const st = by.get(oc.storeyId || floor?.get(owner.id)), mark = marks?.get(owner.id) || owner.data?.mark;
      things.set(owner.id, t = { name: owner.name, extras: { id: owner.id, kind: owner.kind, ...(st ? { storey: st.name } : {}), ...(mark ? { mark } : {}) }, meshes: [], nodes: [] });
      (oc.cat === "site" ? site : floors.get(st?.id) || house).nodes.push(t);
    }
    t.meshes.push({ o, mat: matOf(o, owner) });
  }
  house.nodes = house.nodes.filter(n => n.meshes.length || n.nodes.length);
  return { name: name || "3d.compu.tr", materials, nodes: [house, site].filter(n => n.nodes.length) };
}
export async function glb(tree) {
  const mats = tree.materials.map(m => { const x = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.opacity < 1 ? 0.1 : 0.7, metalness: 0, opacity: m.opacity, transparent: m.opacity < 1, side: m.opacity < 1 ? THREE.DoubleSide : THREE.FrontSide }); x.name = m.name; return x; });
  // things of one shape share its geometry (the exporter then writes the mesh once)
  const shapes = new Map(), shapeOf = (o) => { const list = shapes.get(o.type) || [], had = list.find(x => x.mesh === o.mesh || (x.mesh.v.length === o.mesh.v.length && x.mesh.f.length === o.mesh.f.length && JSON.stringify(x.mesh) === JSON.stringify(o.mesh))); if (had) return had.g; const g = geometryOf(o.mesh, 0.01); shapes.set(o.type, [...list, { mesh: o.mesh, g }]); return g; };
  const place = (n, o) => { const mx = matrixOf(o); mx.elements[12] /= 100; mx.elements[13] /= 100; mx.elements[14] /= 100; new THREE.Matrix4().fromArray(mx.elements).decompose(n.position, n.quaternion, n.scale); return n; };
  const meshOf = ({ o, mat }) => { const x = place(new THREE.Mesh(shapeOf(o), mats[mat]), o); x.name = o.name; return x; };
  const build = (n) => {
    if (n.meshes.length === 1 && !n.nodes.length) { const x = meshOf(n.meshes[0]); x.name = n.name; x.userData = { ...n.extras }; return x; }
    const g = new THREE.Group(); g.name = n.name; g.userData = { ...n.extras };
    for (const x of n.meshes) g.add(meshOf(x)); for (const x of n.nodes) g.add(build(x)); return g;
  };
  const root = new THREE.Group(); root.name = tree.name;
  root.rotation.x = -Math.PI / 2;     // Z up -> Y up
  for (const n of tree.nodes) root.add(build(n));
  const scene = new THREE.Scene(); scene.name = tree.name; scene.add(root); scene.updateMatrixWorld(true);
  const data = await new GLTFExporter().parseAsync(scene, { binary: true, trs: true });
  return new Blob([data], { type: "model/gltf-binary" });
}
// OBJ: plain text that nearly every 3D program opens; metres, Y up, one named object each, colours in the .mtl
export function obj(tree, base = "model") {
  const word = (s) => String(s).replace(/[\s#]+/g, "_") || "_", n4 = (x) => String(Math.round(x * 1e4) / 1e4 || 0), out = [`# ${tree.name.replace(/\s+/g, " ")} - 3d.compu.tr (m, Y up)`, "mtllib " + base + ".mtl"], taken = new Set(); let at = 1;
  const walk = (n, path) => {
    for (const { o, mat } of n.meshes) {
      const m = worldMesh(o); let name = word([...path, n.name, ...(n.meshes.length > 1 ? [o.name] : [])].join(" / ")); for (let i = 2, b = name; taken.has(name); i++) name = b + "_" + i; taken.add(name);
      out.push("o " + name, "usemtl " + word(tree.materials[mat].name)); for (const [x, y, z] of m.v) out.push(`v ${n4(x / 100)} ${n4(z / 100)} ${n4(-y / 100)}`);
      for (const t of M.triangulate(m).tris) out.push("f " + t.map(i => i + at).join(" ")); at += m.v.length;
    }
    for (const x of n.nodes) walk(x, [...path, n.name]);
  };
  tree.nodes.forEach(n => (n.nodes.length ? n.nodes.forEach(x => walk(x, [])) : walk(n, [])));
  const lin = (h, i) => n4(parseInt(h.slice(i, i + 2), 16) / 255);
  const mtl = tree.materials.flatMap(m => ["newmtl " + word(m.name), `Kd ${lin(m.color, 1)} ${lin(m.color, 3)} ${lin(m.color, 5)}`, "Ka 0 0 0", "Ks 0 0 0", "d " + n4(m.opacity), "illum 1", ""]);
  return { obj: out.join("\n") + "\n", mtl: mtl.join("\n") };
}
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
