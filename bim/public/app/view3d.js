// The 3D view of the evaluated model (p1-spec.md §8): every element's solids, coloured by their material, edges
// drawn thin, the selection in the accent colour, the current level as a faint plane. Left drag turns, right or
// middle drag (or shift + left) pans, the wheel zooms; a click without a drag picks an element. Z up, cm.
//   createView(el, {onPick(id | null, add), onCamera(eye), onBox(box3d)}) -> {update(p, ev, levelId, sel, eff, temp), fit(), ok, renderer}
// (O-T, behaviour-map §34 T2) a section box that is on has a drag control on each of its six faces: dragged, the face
// moves along its own axis (never past the opposite face less 10 cm) and onBox writes the new box back.
// P2a (p2a-spec.md §4.4): the 3D view's properties: its style (wireframe: edges only; hidden: white faces and edges;
// shaded: P1's look; consistent: flat material colours, no light), its section box (six clipping planes and the box
// drawn), its camera (a camera view looks from its eye at its target, in perspective or not; turning it moves the eye
// round the target and onCamera writes it back), visibility and halftone from the view's overrides.
import * as THREE from "../vendor/three/three.module.js";
import { triangulate } from "../core/mesh.js";
import * as M from "./model.js";
import { visibility } from "./views/effective.js";
import { measure } from "./annot/text.js";

const ACCENT = 0x2f7d6d, EDGE = 0x3a3f44;
const FALLBACK = { wall: "#d9d4c7", floor: "#bdb8ae", ceiling: "#efece6", roof: "#9c7e62", door: "#b48a5a", window: "#9cc7d8", column: "#b8b5ad", component: "#b48a5a", stair: "#b8b5ad", ramp: "#b8b5ad", railing: "#7c858c" };

export function createView(el, { onPick, onCamera, onBox } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { el.dataset.nogl = "1"; return { ok: false, update() { }, fit() { } }; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf6f5f2);
  renderer.localClippingEnabled = true;
  let clip = [], style = "shaded", cam = null;   // the section box's planes, the view's style, its camera
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b3a8, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-0.5, -0.8, 1.2); scene.add(sun);
  const persp = new THREE.PerspectiveCamera(40, 1, 5, 200000); persp.up.set(0, 0, 1);
  // a camera view with Perspective cleared is drawn in parallel projection: the same eye, target and framing at the
  // target's distance (review: the flag was stored but every camera was drawn in perspective)
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -200000, 200000); ortho.up.set(0, 0, 1);
  let camera = persp;
  const orbit = { target: new THREE.Vector3(400, 300, 100), r: 2200, az: -2.2, el: 0.6 };
  const frame = () => {
    const w = el.clientWidth || 1, h = el.clientHeight || 1, half = orbit.r * Math.tan(persp.fov * Math.PI / 360);
    ortho.left = -half * w / h; ortho.right = half * w / h; ortho.top = half; ortho.bottom = -half; ortho.updateProjectionMatrix();
  };
  const place = () => {
    const c = Math.cos(orbit.el);
    for (const k of [persp, ortho]) { k.position.set(orbit.target.x + orbit.r * c * Math.cos(orbit.az), orbit.target.y + orbit.r * c * Math.sin(orbit.az), orbit.target.z + orbit.r * Math.sin(orbit.el)); k.lookAt(orbit.target); }
    frame(); dirty();
  };
  let pending = false;
  const dirty = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; renderer.render(scene, camera); }); };
  const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px"; persp.aspect = w / h; persp.updateProjectionMatrix(); frame(); dirty(); };
  new ResizeObserver(resize).observe(el);

  // ---- turning, panning, zooming, picking
  const dom = renderer.domElement; let drag = null;
  dom.addEventListener("contextmenu", (e) => e.preventDefault());
  let touched = false;   // the view follows the model (fit) until the visitor turns or zooms it
  const ray = (e) => { const r = dom.getBoundingClientRect(), c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera); return c; };
  const toScreen = (v) => { const r = dom.getBoundingClientRect(), q = v.clone().project(camera); return [(q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height]; };
  dom.addEventListener("pointerdown", (e) => {
    // a section box control under the pointer: its face is dragged along its axis
    const hit = e.button === 0 && boxHandles.length ? ray(e).intersectObjects(boxHandles, false)[0] : null;
    if (hit && b3now) {
      const { axis, end } = hit.object.userData, c = hit.object.position.clone(), d = new THREE.Vector3(); d.setComponent(axis, 1);
      const s0 = toScreen(c), s1 = toScreen(c.clone().addScaledVector(d, 100)), sv = [s1[0] - s0[0], s1[1] - s0[1]], sl = Math.hypot(...sv) || 1;
      drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, box: { axis, end, sv, sl, from: b3now[end][axis] } };
      dom.setPointerCapture(e.pointerId); return;
    }
    drag = { x: e.clientX, y: e.clientY, moved: false, pan: e.button !== 0 || e.shiftKey, add: e.shiftKey || e.ctrlKey || e.metaKey }; dom.setPointerCapture(e.pointerId);
  });
  // the box while one of its faces is dragged: the face's new place along its axis (cm, whole), kept 10 cm from the other
  const dragged = (e) => {
    const B = drag.box, mv = [e.clientX - drag.x0, e.clientY - drag.y0], along = (mv[0] * B.sv[0] + mv[1] * B.sv[1]) / B.sl, cm = along / B.sl * 100;
    const out = { ...b3now, lo: b3now.lo.slice(), hi: b3now.hi.slice() }, v = Math.round(B.from + cm);
    out[B.end][B.axis] = B.end === "lo" ? Math.min(v, b3now.hi[B.axis] - 10) : Math.max(v, b3now.lo[B.axis] + 10);
    return out;
  };
  dom.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (drag.box) { if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 2) drag.moved = true; if (drag.moved) { drag.preview = dragged(e); showBox(drag.preview); dirty(); } return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; touched = true; }
    if (!drag.moved) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) {
      const k = orbit.r * Math.tan(persp.fov * Math.PI / 360) * 2 / (el.clientHeight || 1);
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      orbit.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    } else { orbit.az -= dx * 0.008; orbit.el = Math.max(-0.2, Math.min(1.5, orbit.el + dy * 0.008)); }
    place();
  });
  dom.addEventListener("pointerup", (e) => {
    if (drag && drag.box) { const b = drag.moved ? dragged(e) : null; drag = null; if (b && onBox) onBox(b); else if (b3now) { showBox(b3now); dirty(); } return; }
    if (drag && drag.moved && cam && onCamera) onCamera([camera.position.x, camera.position.y, camera.position.z].map(x => Math.round(x * 10) / 10));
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
  const matFor = (color, glass, selected, half = false) => {
    const key = color + (glass ? "g" : "") + (selected ? "s" : "") + (half ? "h" : "") + style + clip.length;
    if (!mats.has(key)) {
      const c = selected ? ACCENT : style === "hidden" ? "#ffffff" : color, see = glass || half, o = { color: c, transparent: see, opacity: half ? 0.3 : glass ? 0.45 : 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: !see, clippingPlanes: clip };
      mats.set(key, style === "consistent" || style === "hidden" ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial(o));
    }
    return mats.get(key);
  };
  let edgeMat = new THREE.LineBasicMaterial({ color: EDGE, transparent: true, opacity: 0.55 });
  let levelPlane = null, box = null;
  function geometryOf(mesh) {
    const { tris } = triangulate(mesh), pos = new Float32Array(tris.length * 9);
    tris.forEach((tr, i) => tr.forEach((k, j) => { const q = mesh.v[k]; pos.set([q[0], q[1], q[2]], i * 9 + j * 3); }));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  let boxLines = null, boxHandles = [], b3now = null;
  const handleMat = new THREE.MeshBasicMaterial({ color: ACCENT, depthTest: false, transparent: true, opacity: 0.85 });
  // the box's edges and its six face controls (small squares facing out, drawn over the model)
  function showBox(b3) {
    if (boxLines) { scene.remove(boxLines); boxLines.geometry.dispose(); boxLines = null; }
    for (const m of boxHandles) { scene.remove(m); m.geometry.dispose(); } boxHandles = [];
    if (!b3) return;
    const c = [0, 1, 2].map(k => (b3.lo[k] + b3.hi[k]) / 2), size = Math.max(8, Math.min(60, Math.max(...[0, 1, 2].map(k => b3.hi[k] - b3.lo[k])) / 25));
    const g = new THREE.BoxGeometry(b3.hi[0] - b3.lo[0], b3.hi[1] - b3.lo[1], b3.hi[2] - b3.lo[2]); boxLines = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: ACCENT })); boxLines.position.set(...c); g.dispose(); scene.add(boxLines);
    for (const axis of [0, 1, 2]) for (const end of ["lo", "hi"]) {
      const dims = [size, size, size]; dims[axis] = size / 4;
      const m = new THREE.Mesh(new THREE.BoxGeometry(...dims), handleMat), at = c.slice(); at[axis] = b3[end][axis];
      m.position.set(...at); m.renderOrder = 10; m.userData = { boxHandle: true, axis, end }; scene.add(m); boxHandles.push(m);
    }
  }
  function update(p, ev, levelId, sel = [], eff = null, temp = null) {
    for (const o of [...world.children]) { world.remove(o); o.geometry && o.geometry.dispose(); }
    // the view's style, section box and camera
    const nstyle = (eff && eff.style) || "shaded", b3 = eff && eff.box3d && eff.box3d.on ? eff.box3d : null;
    const nclip = b3 ? [new THREE.Plane(new THREE.Vector3(1, 0, 0), -b3.lo[0]), new THREE.Plane(new THREE.Vector3(-1, 0, 0), b3.hi[0]), new THREE.Plane(new THREE.Vector3(0, 1, 0), -b3.lo[1]), new THREE.Plane(new THREE.Vector3(0, -1, 0), b3.hi[1]), new THREE.Plane(new THREE.Vector3(0, 0, 1), -b3.lo[2]), new THREE.Plane(new THREE.Vector3(0, 0, -1), b3.hi[2])] : [];
    if (nstyle !== style || nclip.length !== clip.length || JSON.stringify(nclip) !== JSON.stringify(clip)) { mats.clear(); style = nstyle; clip = nclip; edgeMat = new THREE.LineBasicMaterial({ color: EDGE, transparent: true, opacity: style === "wireframe" ? 0.9 : 0.55, clippingPlanes: clip }); }
    b3now = b3; showBox(b3);
    const ncam = eff && eff.camera ? eff.camera : null;
    camera = ncam && ncam.persp === false ? ortho : persp; el.dataset.projection = camera === ortho ? "parallel" : "perspective";
    if (JSON.stringify(ncam) !== JSON.stringify(cam)) { cam = ncam; if (cam) { orbit.target.set(...cam.target); const d = [cam.eye[0] - cam.target[0], cam.eye[1] - cam.target[1], cam.eye[2] - cam.target[2]]; orbit.r = Math.hypot(...d); orbit.az = Math.atan2(d[1], d[0]); orbit.el = Math.asin(d[2] / (orbit.r || 1)); touched = true; place(); } }
    el.dataset.style = style; el.dataset.box = b3 ? "on" : "off"; el.dataset.boxHandles = String(boxHandles.length); el.dataset.camera = cam ? "on" : "off";
    const chosen = new Set(sel), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const e of p.elements) {
      const g = ev.geom(e.id); if (!g.solids || !g.solids.length) continue;
      const v = eff ? visibility(p, ev, eff, e, temp) : { visible: true, halftone: false };
      if (!v.visible) continue;
      for (const sd of g.solids) {
        if (!sd.mesh || !sd.mesh.f.length) continue;
        const m = sd.material && M.material(p, sd.material), glass = sd.part === "glass";
        const geo = geometryOf(sd.mesh), color = m ? m.color : FALLBACK[e.category] || "#cccccc";
        if (style !== "wireframe") { const mesh = new THREE.Mesh(geo, matFor(color, glass, chosen.has(e.id), v.halftone)); mesh.userData = { id: e.id, color, glass, half: v.halftone }; world.add(mesh); }
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), edgeMat); edges.userData = { id: e.id }; world.add(edges);
      }
      if (g.bbox) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.bbox.lo[k]); hi[k] = Math.max(hi[k], g.bbox.hi[k]); }
    }
    // P2a (B): model text standing on its level (p2a-spec.md §5.1): the words on a canvas, on the face of a thin box
    for (const e of p.elements) {
      if (e.category !== "modeltext") continue;
      const v = eff ? visibility(p, ev, eff, e, temp) : { visible: true };
      if (!v.visible) continue;
      const mesh = modelText(p, ev, e, chosen.has(e.id)); if (!mesh) continue;
      world.add(mesh);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), edgeMat); edges.position.copy(mesh.position); edges.rotation.copy(mesh.rotation); edges.userData = { id: e.id }; world.add(edges);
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
  // a model text: a box as wide as the words (Liberation Sans widths), as high as the type's text height, as deep as
  // its depth; the front face carries the words drawn on a canvas
  function modelText(p, ev, e, selected) {
    const v = ev.values(e.id) || {}, text = String(v.text || ""); if (!text.trim()) return null;
    const H = v.textHeight || 30, D = v.depth || 5, lines = text.split("\n"), W = Math.max(...lines.map(l => measure(l, { size: H, bold: true }))) || H;
    const cv = document.createElement("canvas"), k = 64 / H; cv.width = Math.max(8, Math.ceil(W * k)); cv.height = Math.ceil(H * lines.length * 1.2 * k);
    const g = cv.getContext("2d"); g.fillStyle = selected ? "#d9ece7" : "#f1efe9"; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = selected ? "#2f7d6d" : "#2b2f33"; g.font = `bold ${Math.round(H * k)}px "Liberation Sans", Arial, sans-serif`; g.textBaseline = "top";
    lines.forEach((l, i) => g.fillText(l, 0, i * H * 1.2 * k + H * 0.1 * k));
    const tex = new THREE.CanvasTexture(cv), plain = new THREE.MeshLambertMaterial({ color: selected ? ACCENT : "#d8d4cc", clippingPlanes: clip });
    const face = new THREE.MeshBasicMaterial({ map: tex, clippingPlanes: clip });
    const Ht = H * lines.length * 1.2, geo = new THREE.BoxGeometry(W, D, Ht);
    const mesh = new THREE.Mesh(geo, [plain, plain, plain, face, plain, plain]);   // (BoxGeometry's faces: +x -x +y -y +z -z)
    const z = M.elevationOf(p, v.level) + (v.offset || 0), r = (v.rotation || 0) * Math.PI / 180, x0 = v.hAlign === "center" ? -W / 2 : v.hAlign === "right" ? -W : 0;
    mesh.rotation.z = r;
    const c = [x0 + W / 2, D / 2], q = [c[0] * Math.cos(r) - c[1] * Math.sin(r), c[0] * Math.sin(r) + c[1] * Math.cos(r)];
    mesh.position.set(e.geom.at[0] + q[0], e.geom.at[1] + q[1], z + Ht / 2);
    mesh.userData = { id: e.id, modeltext: true };
    return mesh;
  }
  // the selection changed only: the colours, not the geometry
  function select(sel = []) {
    const chosen = new Set(sel);
    for (const o of world.children) if (o.isMesh && !o.userData.modeltext) o.material = matFor(o.userData.color, o.userData.glass, chosen.has(o.userData.id), o.userData.half);
    dirty();
  }
  function fit() {
    const b = box || { lo: [0, 0, 0], hi: [800, 600, 300] };
    orbit.target.set((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2);
    // far enough that the model's bounding sphere fits the narrower of the two angles of view
    const half = Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2, v = persp.fov * Math.PI / 360, hz = Math.atan(Math.tan(v) * persp.aspect);
    orbit.r = Math.max(300, half / Math.sin(Math.min(v, hz)) * 1.05);
    place();
  }
  resize(); place();
  // (for the browser checks: where a section box control is on the screen, client pixels)
  const handleAt = (axis, end) => { const m = boxHandles.find(x => x.userData.axis === axis && x.userData.end === end); if (!m) return null; const r = dom.getBoundingClientRect(), q = toScreen(m.position); return { x: r.left + q[0], y: r.top + q[1] }; };
  return { ok: true, update, select, fit, renderer, scene, world, get camera() { return camera; }, orbit, handleAt, render: () => renderer.render(scene, camera) };
}
