// The 3D view of the evaluated model (p1-spec.md §8): every element's solids, coloured by their material, edges
// drawn thin, the selection in the accent colour, the current level as a faint plane. Left drag turns, right or
// middle drag (or shift + left) pans, the wheel zooms; a click without a drag picks an element. Z up, cm.
//   createView(el, {onPick(id | null, add)}) -> {update(p, ev, levelId, sel), fit(), ok, renderer}
import * as THREE from "../vendor/three/three.module.js";
import { triangulate } from "../core/mesh.js";
import * as M from "./model.js";

const ACCENT = 0x2f7d6d, EDGE = 0x3a3f44;
const FALLBACK = { wall: "#d9d4c7", floor: "#bdb8ae", ceiling: "#efece6", roof: "#9c7e62", door: "#b48a5a", window: "#9cc7d8", column: "#b8b5ad", component: "#b48a5a", stair: "#b8b5ad", ramp: "#b8b5ad", railing: "#7c858c" };

export function createView(el, { onPick } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { el.dataset.nogl = "1"; return { ok: false, update() { }, fit() { } }; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf6f5f2);
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b3a8, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-0.5, -0.8, 1.2); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(40, 1, 5, 200000); camera.up.set(0, 0, 1);
  const orbit = { target: new THREE.Vector3(400, 300, 100), r: 2200, az: -2.2, el: 0.6 };
  const place = () => {
    const c = Math.cos(orbit.el);
    camera.position.set(orbit.target.x + orbit.r * c * Math.cos(orbit.az), orbit.target.y + orbit.r * c * Math.sin(orbit.az), orbit.target.z + orbit.r * Math.sin(orbit.el));
    camera.lookAt(orbit.target); dirty();
  };
  let pending = false;
  const dirty = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; renderer.render(scene, camera); }); };
  const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px"; camera.aspect = w / h; camera.updateProjectionMatrix(); dirty(); };
  new ResizeObserver(resize).observe(el);

  // ---- turning, panning, zooming, picking
  const dom = renderer.domElement; let drag = null;
  dom.addEventListener("contextmenu", (e) => e.preventDefault());
  let touched = false;   // the view follows the model (fit) until the visitor turns or zooms it
  dom.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: false, pan: e.button !== 0 || e.shiftKey, add: e.shiftKey || e.ctrlKey || e.metaKey }; dom.setPointerCapture(e.pointerId); });
  dom.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; touched = true; }
    if (!drag.moved) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) {
      const k = orbit.r * Math.tan(camera.fov * Math.PI / 360) * 2 / (el.clientHeight || 1);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      orbit.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    } else { orbit.az -= dx * 0.008; orbit.el = Math.max(-0.2, Math.min(1.5, orbit.el + dy * 0.008)); }
    place();
  });
  dom.addEventListener("pointerup", (e) => {
    if (drag && !drag.moved && onPick) {
      const r = dom.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObjects(world.children.filter(o => o.isMesh), false)[0];
      onPick(hit ? hit.object.userData.id : null, drag.add);
    }
    drag = null;
  });
  dom.addEventListener("wheel", (e) => { e.preventDefault(); touched = true; orbit.r = Math.max(50, Math.min(150000, orbit.r * Math.exp(e.deltaY * 0.0015))); place(); }, { passive: false });

  // ---- the model
  const mats = new Map();
  const matFor = (color, glass, selected) => {
    const key = color + (glass ? "g" : "") + (selected ? "s" : "");
    if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color: selected ? ACCENT : color, transparent: glass, opacity: glass ? 0.45 : 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: !glass }));
    return mats.get(key);
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: EDGE, transparent: true, opacity: 0.55 });
  let levelPlane = null, box = null;
  function geometryOf(mesh) {
    const { tris } = triangulate(mesh), pos = new Float32Array(tris.length * 9);
    tris.forEach((tr, i) => tr.forEach((k, j) => { const q = mesh.v[k]; pos.set([q[0], q[1], q[2]], i * 9 + j * 3); }));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  function update(p, ev, levelId, sel = []) {
    for (const o of [...world.children]) { world.remove(o); o.geometry && o.geometry.dispose(); }
    const chosen = new Set(sel), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const e of p.elements) {
      const g = ev.geom(e.id); if (!g.solids || !g.solids.length) continue;
      for (const sd of g.solids) {
        if (!sd.mesh || !sd.mesh.f.length) continue;
        const m = sd.material && M.material(p, sd.material), glass = sd.part === "glass";
        const geo = geometryOf(sd.mesh), mesh = new THREE.Mesh(geo, matFor(m ? m.color : FALLBACK[e.category] || "#cccccc", glass, chosen.has(e.id)));
        mesh.userData = { id: e.id, color: m ? m.color : FALLBACK[e.category] || "#cccccc", glass }; world.add(mesh);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), edgeMat); world.add(edges);
      }
      if (g.bbox) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.bbox.lo[k]); hi[k] = Math.max(hi[k], g.bbox.hi[k]); }
    }
    box = lo[0] === Infinity ? null : { lo, hi };
    // the current level: a faint plane under the model at its elevation
    if (levelPlane) { scene.remove(levelPlane); levelPlane.geometry.dispose(); }
    const b = box || { lo: [0, 0, 0], hi: [800, 600, 300] }, z = M.elevationOf(p, levelId);
    const w = b.hi[0] - b.lo[0] + 400, d = b.hi[1] - b.lo[1] + 400;
    levelPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }));
    levelPlane.position.set((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z + 0.5); scene.add(levelPlane);
    if (box && !touched) fit(); else dirty();
  }
  // the selection changed only: the colours, not the geometry
  function select(sel = []) {
    const chosen = new Set(sel);
    for (const o of world.children) if (o.isMesh) o.material = matFor(o.userData.color, o.userData.glass, chosen.has(o.userData.id));
    dirty();
  }
  function fit() {
    const b = box || { lo: [0, 0, 0], hi: [800, 600, 300] };
    orbit.target.set((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2);
    // far enough that the model's bounding sphere fits the narrower of the two angles of view
    const half = Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2, v = camera.fov * Math.PI / 360, hz = Math.atan(Math.tan(v) * camera.aspect);
    orbit.r = Math.max(300, half / Math.sin(Math.min(v, hz)) * 1.05);
    place();
  }
  resize(); place();
  return { ok: true, update, select, fit, renderer, scene, world, camera, orbit, render: () => renderer.render(scene, camera) };
}
