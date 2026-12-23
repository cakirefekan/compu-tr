// 3d.compu.tr: files to download. STL in millimetres (1 cm = 10 mm: slicers read STL as mm), Z up;
// glTF binary (.glb) in metres with Y up, as glTF wants it, with the objects' colours and names.
import * as THREE from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import * as M from "./mesh.js";
import { worldMesh } from "./scene.js";

function meshOf(o, scale) {
  const m = worldMesh(o), { tris } = M.triangulate(m), pos = new Float32Array(tris.length * 9);
  tris.forEach((t, k) => t.forEach((i, j) => pos.set(m.v[i].map(x => x * scale), k * 9 + j * 3)));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.7 }));
  mesh.name = o.name;
  return mesh;
}
export function stl(objects) {
  const group = new THREE.Group();
  for (const o of objects) group.add(meshOf(o, 10));
  group.updateMatrixWorld(true);
  const data = new STLExporter().parse(group, { binary: true });
  return new Blob([data], { type: "model/stl" });
}
export async function glb(objects) {
  const root = new THREE.Group();
  root.name = "3d.compu.tr";
  root.rotation.x = -Math.PI / 2;     // Z up -> Y up
  for (const o of objects) root.add(meshOf(o, 0.01));
  const scene = new THREE.Scene();
  scene.add(root);
  scene.updateMatrixWorld(true);
  const data = await new GLTFExporter().parseAsync(scene, { binary: true });
  return new Blob([data], { type: "model/gltf-binary" });
}
// OBJ: plain text that nearly every 3D program opens; metres, Y up, one named object each
export function obj(objects) {
  const root = new THREE.Group();
  root.rotation.x = -Math.PI / 2;
  for (const o of objects) { if (o.mesh.f.length) root.add(meshOf(o, 0.01)); }
  root.updateMatrixWorld(true);
  return new Blob([new OBJExporter().parse(root)], { type: "model/obj" });
}
export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
