// 3d.compu.tr: the modeller in a <div>: the view (three.js), selection, the tools, snapping and
// undo. It knows nothing of the page around it: ui.js puts buttons and a panel on it, main.js gives
// it a scene and a task. createEditor(el, {t, ui}) -> the editor (see the API at the end).
// Lengths inside are centimetres; the scene's unit (m, cm, mm) is how they are shown and typed.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from "/vendor/three-mesh-bvh/index.module.js";
import * as M from "./mesh.js";
import * as SC from "./scene.js";
import * as U from "./units.js";
import { boolean, splitFace, splitFaceByLine, punchThrough, cancelOpposite, roundEdges, load as loadGeometry } from "./boolean.js";
import * as C from "./curve.js";
import * as S from "./shape.js";
import * as L from "./library.js";
import { KINDS, LIB_KIND, kindOf } from "./kinds.js";
import * as R from "./recipes.js";
import * as AR from "./areas.js";
import * as P2 from "./plan2d.js";

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;
THREE.Object3D.DEFAULT_UP.set(0, 0, 1);

const ACCENT = 0xff9a1f, HOVER = 0xffc766, BAD = 0xe0251b;
const SNAP_COLORS = { vertex: 0x18a957, mid: 0x14a8c4, edge: 0xe0433a, face: 0x2f6bff, grid: 0x8a8f99, axis: 0xf2a516, back: 0x9a5cf5, x: 0xe0433a, y: 0x2fae6a, z: 0x2f6bff, guide: 0x8a6fd0, guide_x: 0x8a6fd0 };
const SOFT = Math.cos(22 * Math.PI / 180);     // faces closer than this share smooth shading and no line
const FACE_TOOLS = new Set(["pushpull", "extrude", "inset"]);
const DRAW_TOOLS = new Set(["rect", "circle", "line", "spline", "wall", "slab", "room", "axis", "parcel"]);
// the drawing a tool makes: a wall is drawn as a line (its path), a slab and a room as a rectangle
const DRAW_AS = { wall: "line", slab: "rect", room: "rect", axis: "line", parcel: "line" };
const WALL_T = 20;      // a new slab's thickness, and the slab under the storey above (cm)
// wall types to pick before drawing (the thickness, cm): an outer wall, an inner wall, a partition
const WALL_TYPES = { outer: 25, inner: 15, partition: 10 };
const BOX_TOOLS = new Set(["select", "move", "rotate", "scale"]);
const DRAFT_TOOLS = new Set(["offset", "trim", "extend", "fillet"]);   // the 2D kit: on drawn lines   // where a drag on empty space may select with a box
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;

export function createEditor(el, opts = {}) {
  const listeners = {};
  const emit = (type, data) => (listeners[type] || []).forEach(f => f(data));
  const on = (type, f) => { (listeners[type] = listeners[type] || []).push(f); };
  const t = (k) => (opts.t ? opts.t(k) : k);
  const len = (cm, digits) => U.show(cm, scene.unit, opts.ui, digits) + " " + U.unitOf(scene.unit);

  // ---------- state ----------
  let scene = { unit: "cm", objects: [] };
  let tool = "select", mode = "object";
  let sel = [];            // object mode: [{id}]; else [{id, kind: "face"|"edge"|"vertex", key}]
  let snapOn = true, step = 0.5;
  let nav = "easy";        // easy: a drag on empty space turns the view; cad: the middle button does, the left one selects with a box
  let undoStack = [], redoStack = [];
  const views = new Set(), exported = new Set();
  let lastOp = null;       // the last face operation, for a value typed after it {kind, targets, before}
  let lastCopy = null;     // the last copy, for "x5" after it {pairs: [[sourceId, copyId]], before}
  let lastDir = [1, 0, 0], axisLock = null;

  // ---------- three ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.localClippingEnabled = false;
  let section = null;     // a section plane: what lies in front of it is not drawn
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.domElement.className = "c3-canvas";
  renderer.domElement.tabIndex = 0;
  el.appendChild(renderer.domElement);
  const world = new THREE.Scene();
  const persp = new THREE.PerspectiveCamera(40, 1, 0.05, 5000);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  persp.up.set(0, 0, 1); ortho.up.set(0, 0, 1);
  let camera = persp;
  persp.position.set(9, -12, 8);

  world.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(5, -8, 12);
  world.add(sun);
  // the maquette look: every solid white, the sun casting shadows on them and on the ground
  let maquette = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const shadowGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.28 }));
  shadowGround.receiveShadow = true; shadowGround.visible = false; shadowGround.raycast = () => { };
  world.add(shadowGround);
  function setMaquette(on) {
    maquette = !!on;
    renderer.shadowMap.enabled = maquette;
    sun.castShadow = maquette;
    if (maquette) {
      // the sun from the south-west, high (by where north is)
      const { c, r } = sceneSphere(), a = ((scene && scene.north) || 0) * Math.PI / 180;
      const sw = [-Math.sin(a) - Math.cos(a), -Math.cos(a) + Math.sin(a), 0], dir = M.norm([sw[0], sw[1], 1.6]);
      sun.position.set(...M.add(c, M.mul(dir, r * 4)));
      sun.target.position.set(...c); world.add(sun.target);
      Object.assign(sun.shadow.camera, { left: -r * 1.6, right: r * 1.6, top: r * 1.6, bottom: -r * 1.6, near: r * 0.5, far: r * 9 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = r * 0.002;
      shadowGround.scale.set(r * 8, r * 8, 1); shadowGround.position.set(c[0], c[1], Math.min(...scene.objects.flatMap(o => worldV(o.id).map(p => p[2])), 0) - 0.05);
    }
    shadowGround.visible = maquette;
    rebuildAll(); invalidate();
    emit("maquette", maquette);
  }
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-8, 6, 4);
  world.add(fill);

  let grid = null, axes = null, gridKey = "", dark = false;
  const objRoot = new THREE.Group();
  world.add(objRoot);
  const overlay = new THREE.Group();
  world.add(overlay);
  const items = new Map();   // id -> {group, mesh, lines, triFace, hard, normals, worldV}

  const controls = new OrbitControls(persp, renderer.domElement);
  const tc = new TransformControls(persp, renderer.domElement);
  tc.setSpace("world");
  tc.setSize(0.9);
  world.add(tc.getHelper());
  controls.enableDamping = false;
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;       // the wheel goes toward what the pointer is on
  controls.target.set(0, 0, 1);
  controls.update();

  // overlays
  const faceMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const selFaces = new THREE.Mesh(new THREE.BufferGeometry(), faceMat(ACCENT, 0.45));
  const hoverFaces = new THREE.Mesh(new THREE.BufferGeometry(), faceMat(HOVER, 0.22));
  const lineMat = (c, w, depth = true) => new LineMaterial({ color: c, linewidth: w, worldUnits: false, depthTest: depth, transparent: true });
  const selEdges = new LineSegments2(new LineSegmentsGeometry(), lineMat(ACCENT, 4));
  const hoverEdges = new LineSegments2(new LineSegmentsGeometry(), lineMat(HOVER, 3));
  const objEdges = new LineSegments2(new LineSegmentsGeometry(), lineMat(ACCENT, 2.5));
  const badEdges = new LineSegments2(new LineSegmentsGeometry(), lineMat(BAD, 4, false));
  const sketch = new LineSegments2(new LineSegmentsGeometry(), lineMat(0x1d2433, 2.5, false));   // a drawing in progress
  const inferLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0xe0433a, linewidth: 1.5, dashed: true, dashSize: 0.3, gapSize: 0.2, depthTest: false, transparent: true, worldUnits: false }));
  const pointsMat = (c, s) => new THREE.PointsMaterial({ color: c, size: s, sizeAttenuation: false, depthTest: false, transparent: true });
  const selPoints = new THREE.Points(new THREE.BufferGeometry(), pointsMat(ACCENT, 11));
  const hoverPoints = new THREE.Points(new THREE.BufferGeometry(), pointsMat(HOVER, 9));
  const snapMark = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)), pointsMat(0x18a957, 12));
  snapMark.visible = false;
  const guide = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x111111, linewidth: 2, dashed: true, dashSize: 0.2, gapSize: 0.12, depthTest: false, transparent: true }));
  guide.visible = false;
  // guide lines: long dashed lines the tape leaves (they snap, cross, and are not part of the model)
  const guideLines = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x8a6fd0, linewidth: 1.2, dashed: true, dashSize: 6, gapSize: 4, depthTest: true, transparent: true, opacity: 0.9, worldUnits: false }));
  guideLines.frustumCulled = false; guideLines.renderOrder = 4; overlay.add(guideLines);
  const GUIDE_LEN = 1e5;
  function drawGuides() {
    const g = scene.guides || [];
    setSegs(guideLines, g.flatMap(x => [...M.add(x.p, M.mul(x.d, -GUIDE_LEN)), ...M.add(x.p, M.mul(x.d, GUIDE_LEN))]));
  }
  // a selected curve's points (and, for a curve pulled by its points, the lines between them)
  const ctrlPoints = new THREE.Points(new THREE.BufferGeometry(), pointsMat(0x2f6bff, 8));
  const ctrlLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x2f6bff, linewidth: 1, dashed: true, dashSize: 4, gapSize: 3, depthTest: false, transparent: true, worldUnits: false }));
  for (const o of [selFaces, hoverFaces, objEdges, selEdges, hoverEdges, badEdges, selPoints, hoverPoints, sketch, inferLine, snapMark, guide, ctrlPoints, ctrlLine]) { o.renderOrder = 5; o.frustumCulled = false; o.visible = false; overlay.add(o); }
  snapMark.renderOrder = guide.renderOrder = sketch.renderOrder = inferLine.renderOrder = 9;

  // the label by the pointer (snapping, sizes) and the measure label; the selection box
  const tag = document.createElement("div");
  tag.className = "c3-tag"; tag.hidden = true;
  const mlabel = document.createElement("div");
  mlabel.className = "c3-mlabel"; mlabel.hidden = true;
  const boxEl = document.createElement("div");
  boxEl.className = "c3-box"; boxEl.hidden = true;
  el.appendChild(tag); el.appendChild(mlabel); el.appendChild(boxEl);

  // ---------- drawing the view ----------
  let queued = false, sceneR = 10;
  function invalidate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }
  function draw() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    for (const m of [zoneLine.material, guideLines.material, selEdges.material, hoverEdges.material, objEdges.material, badEdges.material, guide.material, sketch.material, inferLine.material, ctrlLine.material]) m.resolution.set(w, h);
    for (const it of items.values()) if (it.lines.material.isLineMaterial) it.lines.material.resolution.set(w, h);
    // near and far follow the distance, so that a ring and a building both show
    const d = camera.position.distanceTo(controls.target);
    persp.near = Math.max(0.005, d / 3000); persp.far = Math.max(2000, (d + sceneR) * 6);
    persp.updateProjectionMatrix();
    ortho.near = -(d + sceneR * 6 + 1000); ortho.far = d + sceneR * 6 + 1000;
    ortho.updateProjectionMatrix();
    renderer.render(world, camera);
    placeLabels();
    drawNorth();
  }
  // the north arrow: north on the ground (scene.north), turned as the camera sees it
  const northEl = document.createElement("div");
  northEl.className = "c3-north";
  northEl.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><circle r="17" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/><path d="M0 -15 L6 4 L0 0 L-6 4 Z" fill="currentColor"/></svg><b>N</b>`;
  el.appendChild(northEl);
  function drawNorth() {
    const a = ((scene && scene.north) || 0) * Math.PI / 180, dir = [Math.sin(a), Math.cos(a), 0];
    const c = V(controls.target), p = c.clone().add(V(dir).multiplyScalar(Math.max(1, sceneR))), s0 = c.clone().project(camera), s1 = p.project(camera);
    const dx = s1.x - s0.x, dy = s1.y - s0.y, flat = Math.hypot(dx, dy) < 1e-6;
    northEl.style.setProperty("--a", (flat ? 0 : Math.atan2(dx, dy) * 180 / Math.PI) + "deg");
    northEl.title = t("north_tip");
  }
  function setNorth(deg) { const before = snapshot(); scene.north = ((Number(deg) % 360) + 360) % 360 || 0; if (!scene.north) delete scene.north; commit(before); invalidate(); }
  function resize() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = h + "px";
    persp.aspect = w / h; persp.updateProjectionMatrix();
    fitOrtho();
    invalidate();
  }
  function fitOrtho() {
    const w = el.clientWidth || 1, h = el.clientHeight || 1, half = ortho.userData.half || 6;
    ortho.left = -half * w / h; ortho.right = half * w / h; ortho.top = half; ortho.bottom = -half;
    ortho.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el);
  controls.addEventListener("change", () => { followView(); invalidate(); });
  tc.addEventListener("change", invalidate);

  // the grid: as big as the scene (and its unit), with lines a round number apart
  const NICE = [0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000, 5000, 10000];
  let gridCell = 1;
  function fitGrid(force) {
    const base = { mm: 20, cm: 40, m: 2000 }[U.unitOf(scene.unit)];
    let ext = base;
    // only things with points count (an empty storey or group has no size)
    const solid = scene.objects.filter(o => o.mesh && o.mesh.v && o.mesh.v.length);
    if (solid.length) {
      const b = SC.worldBounds(solid);
      ext = Math.max(base, 2.4 * Math.max(Math.abs(b.lo[0]), Math.abs(b.hi[0]), Math.abs(b.lo[1]), Math.abs(b.hi[1])));
    }
    const cell = NICE.find(c => ext / c <= 60) || 10000;
    ext = Math.ceil(ext / (cell * 2)) * cell * 2;
    sceneR = Math.max(10, ext / 2);
    const key = ext + "/" + cell + "/" + dark;
    if (key === gridKey && !force) return;
    gridKey = key;
    if (grid) { world.remove(grid); grid.geometry.dispose(); grid.material.dispose(); }
    if (axes) { world.remove(axes); axes.geometry.dispose(); }
    grid = new THREE.GridHelper(ext, Math.round(ext / cell), dark ? 0x5a606b : 0x9aa1ad, dark ? 0x33373f : 0xd8dce3);
    grid.rotation.x = Math.PI / 2; grid.material.transparent = true; grid.material.opacity = 0.8; grid.material.depthWrite = false;
    // a little under the floor of the storey the reader is in: a flat face on it hides it
    let z0 = 0;
    try { z0 = baseZ(); } catch { z0 = 0; }
    grid.position.z = z0 - cell * 0.02;
    gridCell = cell;
    grid.raycast = () => { };
    world.add(grid);
    const h = ext / 2;
    axes = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-h, 0, 0, h, 0, 0, 0, -h, 0, 0, h, 0], 3))
      .setAttribute("color", new THREE.Float32BufferAttribute([0.88, 0.26, 0.23, 0.88, 0.26, 0.23, 0.18, 0.68, 0.42, 0.18, 0.68, 0.42], 3)),
      new THREE.LineBasicMaterial({ vertexColors: true }));
    axes.renderOrder = 1; axes.raycast = () => { };
    axes.position.z = z0;
    world.add(axes);
  }
  function setTheme(isDark) {
    dark = isDark;
    renderer.setClearColor(dark ? 0x1b1d22 : 0xf3f4f6);
    fitGrid(true);
    guide.material.color.set(dark ? 0xffffff : 0x111111);
    sketch.material.color.set(dark ? 0xf2f3f5 : 0x1d2433);
    for (const [id, it] of items) if (!objById(id)?.curve) it.lines.material.color.set(dark ? 0x0c0d10 : 0x1d2433);
    invalidate();
  }

  // ---------- objects into three ----------
  const texCache = new Map();   // an underlay's picture -> its texture
  function build(o) {
    const old = items.get(o.id);
    if (old) { objRoot.remove(old.group); old.mesh.geometry.disposeBoundsTree?.(); old.mesh.geometry.dispose(); old.lines.geometry.dispose(); old.mesh.material.dispose(); }
    const m = o.mesh, { tris, triFace } = M.triangulate(m);
    // the object's softening: edges bending less than this are not drawn, its faces shade smoothly
    const soft = Math.cos(((o.smooth ?? 22) * Math.PI) / 180), flatToo = !!o.softFlat;
    const normals = m.f.map((_, fi) => M.faceNormal(m, fi));
    const around = m.v.map(() => []);
    m.f.forEach((face, fi) => face.forEach(l => l.forEach(i => { if (!around[i].includes(fi)) around[i].push(fi); })));
    const pos = new Float32Array(tris.length * 9), nor = new Float32Array(tris.length * 9);
    tris.forEach((tr, k) => {
      const fn = normals[triFace[k]];
      tr.forEach((vi, j) => {
        let n = [0, 0, 0];
        for (const g of around[vi]) if (M.dot(normals[g], fn) > soft) n = M.add(n, normals[g]);
        n = M.norm(n);
        if (!M.len(n)) n = fn;
        pos.set(m.v[vi], k * 9 + j * 3); nor.set(n, k * 9 + j * 3);
      });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.computeBoundingSphere();
    if (tris.length) geo.computeBoundsTree();
    const glass = o.opacity != null && o.opacity < 1;
    // an underlay: the picture on its plane, faded, under everything, never hit by the pointer
    if (o.kind === "underlay" && o.image) {
      const tex = texCache.get(o.image) || (() => { const t0 = new THREE.TextureLoader().load(o.image, () => invalidate()); t0.colorSpace = THREE.SRGBColorSpace; texCache.set(o.image, t0); return t0; })();
      const uv = new Float32Array(tris.length * 6), b = M.bounds(m.v), w = (b.hi[0] - b.lo[0]) || 1, h = (b.hi[1] - b.lo[1]) || 1;
      tris.forEach((tr, k) => tr.forEach((vi, j) => uv.set([(m.v[vi][0] - b.lo[0]) / w, (m.v[vi][1] - b.lo[1]) / h], k * 6 + j * 2)));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const umat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: o.opacity ?? 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 });
      const umesh = new THREE.Mesh(geo, umat);
      umesh.userData.id = o.id; umesh.raycast = () => { }; umesh.renderOrder = -1;
      const ulines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ visible: false }));
      ulines.raycast = () => { };
      const group = new THREE.Group();
      group.add(umesh, ulines); place(group, o); group.userData.id = o.id; objRoot.add(group);
      items.set(o.id, { group, mesh: umesh, lines: ulines, triFace, hard: [], normals, worldV: null, underlay: true });
      return;
    }
    const mat = new THREE.MeshStandardMaterial({ color: maquette && o.kind !== "room" ? 0xf3f1ec : o.color, roughness: glass ? 0.1 : 0.72, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      transparent: glass, opacity: glass ? o.opacity : 1, depthWrite: !glass });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id = o.id;
    mesh.castShadow = mesh.receiveShadow = maquette && o.kind !== "room";
    // the lines: edges between faces that meet at an angle, and open edges
    // (two faces of one plane keep their line: a shape drawn on a face shows before it is pulled)
    const hard = M.edges(m).filter(e => { if (e.faces.length !== 2) return true; const c = M.dot(normals[e.faces[0]], normals[e.faces[1]]); return c < soft || (!flatToo && c > 1 - 1e-9); });
    const lp = new Float32Array(hard.length * 6);
    hard.forEach((e, k) => { lp.set(m.v[e.a], k * 6); lp.set(m.v[e.b], k * 6 + 3); });
    let lines;
    if (o.curve || (!o.mesh.f.length && o.mesh.e)) {
      // a curve (or an opening's outline): a thick line in its own colour
      lines = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: o.color, linewidth: 3, worldUnits: false }));
      if (lp.length) lines.geometry.setPositions(lp);
      lines.material.resolution.set(el.clientWidth || 1, el.clientHeight || 1);
    } else {
      lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(lp, 3)),
        new THREE.LineBasicMaterial({ color: dark ? 0x0c0d10 : 0x1d2433, transparent: true, opacity: 0.85 }));
    }
    lines.raycast = () => { };
    const group = new THREE.Group();
    group.add(mesh, lines);
    place(group, o);
    group.userData.id = o.id;
    objRoot.add(group);
    items.set(o.id, { group, mesh, lines, triFace, hard, normals, worldV: null });
  }
  function place(group, o) {
    group.position.set(...o.pos);
    group.rotation.set(...o.rot.map(d => d * Math.PI / 180), "XYZ");
    group.scale.set(1, 1, 1);
    group.updateMatrixWorld(true);
  }
  function rebuildAll() {
    for (const [id, it] of items) if (!scene.objects.some(o => o.id === id)) { objRoot.remove(it.group); it.mesh.geometry.dispose(); it.mesh.material.dispose(); items.delete(id); }
    for (const o of scene.objects) build(o);
    drawGuides();
    if (section) drawCaps();
    if (inside && !objById(inside)) inside = "";
    fitGrid();
    applyDim();
    drawSelection();
  }
  const objById = (id) => scene.objects.find(o => o.id === id);
  function worldV(id) {
    const it = items.get(id), o = objById(id);
    if (!it || !o) return [];
    if (!it.worldV) it.worldV = SC.worldPoints(o);
    return it.worldV;
  }
  // a curve's points in the world
  function worldCtrl(o) { const m = SC.matrixOf(o); return o.curve.pts.map(p => V(p).applyMatrix4(m).toArray()); }
  // a curve redrawn from its points (after they moved)
  function setCurve(o, curve) { o.curve = curve; o.mesh = C.toMesh(curve); }
  // the object's own points changed by f (a mesh's corners, or a curve's points)
  function mapLocal(o, o0, idxs, f) {
    if (o0.curve) { const pts = o0.curve.pts.map((p, i) => (idxs.includes(i) ? f(p.slice(), i) : p.slice())); setCurve(o, { ...o0.curve, pts }); }
    else o.mesh = M.mapVerts(o0.mesh, idxs, f);
  }
  const turnFaces = (m) => ({ ...m, f: m.f.map(f => f.map(l => l.slice().reverse())) });
  // a component's mesh changed in one copy: all copies take it
  // ---------- twins: objects of one type share one shape ----------
  // The first change of shape to an object that has twins: by its kind, all of them change (a
  // window, a chair) or this one alone takes a type of its own (a shape). The answer shows in the
  // panel and can be turned until another object is chosen (flipScope).
  let editScope = null;
  let regenerating = false;    // a sized shape made again from its sizes (not a free change)   // {id, type, scope: "all" | "one", twins: {id: mesh before}}
  const together = (o) => !!KINDS[kindOf(o.kind)].together || SC.ancestors(scene, o).some(a => KINDS[kindOf(a.kind)].together);
  function propagate(o) {
    // a sized shape changed by an operation its sizes cannot say becomes a free shape (still a wall)
    if (R.isSized(o.recipe) && !o.recipe.keep && !regenerating) { o.wasSized = o.recipe; delete o.recipe; emit("notice", "to_free"); }
    const twins = scene.objects.filter(x => x !== o && x.type === o.type && x.mesh.f.length + (x.mesh.e || []).length);
    if (!editScope || editScope.id !== o.id) {
      if (!twins.length) return;
      editScope = { id: o.id, type: o.type, scope: together(o) ? "all" : "one", twins: Object.fromEntries(twins.map(x => [x.id, M.clone(x.mesh)])) };
      emit("scope", editScope);
    }
    if (editScope.scope === "one") { if (o.type === editScope.type) o.type = SC.newId("t"); return; }
    for (const x of scene.objects) if (x !== o && x.type === o.type) { x.mesh = o.mesh; build(x); }
  }
  // the answer turned: all twins take this shape, or they go back and this one stands alone
  function flipScope(scope) {
    if (!editScope || editScope.scope === scope) return;
    const o = objById(editScope.id);
    if (!o) return;
    editScope.scope = scope;
    if (scope === "all") { o.type = editScope.type; for (const x of scene.objects) if (x !== o && x.type === o.type) { x.mesh = o.mesh; build(x); } }
    else {
      o.type = SC.newId("t");
      for (const [id, m] of Object.entries(editScope.twins)) { const x = objById(id); if (x) { x.mesh = M.clone(m); build(x); } }
    }
    rebuildAll(); changed(); emit("scope", editScope);
  }
  const instancesOf = (o) => scene.objects.filter(x => x.type === o.type).length;

  // ---------- the tree: where the reader is, what a click takes ----------
  let inside = "";       // the object the reader went into ("" the whole scene)
  const kids = (id) => scene.objects.filter(o => (o.parent || "") === (id || ""));
  const isContainer = (o) => !!KINDS[kindOf(o.kind)].container;
  // the object a click on this one takes: its ancestor that sits right in the place the reader is in
  function topOf(id) {
    const chain = [];
    let o = objById(id), g = 0;
    while (o && g++ < 200) { chain.push(o); if ((o.parent || "") === inside) break; o = objById(o.parent); }
    if (!o) return null;
    // a storey is a place, not a thing to pick: a click goes through it to what stands in it
    let k = chain.length - 1;
    while (k > 0 && chain[k].kind === "storey") k--;
    return chain[k];
  }
  const insideOf = (o) => !inside || SC.ancestors(scene, o).some(a => a.id === inside);
  // a click on something outside the place the reader went into (it is shown faint): how to get out
  let outsideAt = 0;
  function outsideNotice() {
    if (!inside || performance.now() - outsideAt < 4000) return;
    outsideAt = performance.now();
    emit("notice", "outside_place");
  }
  const hiddenOf = (o) => !!o.hidden || SC.ancestors(scene, o).some(a => a.hidden) || (o.host && objById(o.host)?.hidden);
  // where new objects go: into the place the reader is in
  const home = () => inside;
  // the height new shapes stand on: the storey's floor
  function baseZ() {
    const p = objById(inside), st = p ? (p.kind === "storey" ? p : SC.storeyOf(scene, p)) : null;
    return st ? st.elevation || 0 : 0;
  }
  // the selection with everything that goes with it (parts, guests): what moves, turns, copies, goes
  function selAll() { return mode === "object" ? SC.withAll(scene, sel.map(s => s.id)) : selObjects(); }
  function enter(id) {
    inside = id || ""; sel = [];
    // the grid and its axes go to the floor of the storey gone into
    if (grid) { grid.position.z = baseZ() - gridCell * 0.02; if (axes) axes.position.z = baseZ(); }
    applyDim(); drawSelection(); emit("inside", inside); emit("select", sel);
  }
  // what is outside the place the reader is in shows faintly
  function applyDim() {
    for (const o of scene.objects) {
      const it = items.get(o.id);
      if (!it) continue;
      const out = !insideOf(o) && o.id !== inside, glass = (o.opacity != null && o.opacity < 1) || o.kind === "room";
      if (o.kind === "room") { it.mesh.material.color.set(o.color); }
      it.group.visible = !hiddenOf(o);
      const mat = it.mesh.material;
      mat.transparent = out || glass; mat.opacity = out ? 0.22 : glass ? (o.kind === "room" ? 0.28 : o.opacity) : 1; mat.depthWrite = !(out || glass);
      // a room is drawn a little behind what it touches (its floor is the slab's top)
      mat.polygonOffset = o.kind === "room"; mat.polygonOffsetFactor = o.kind === "room" ? 2 : 0; mat.polygonOffsetUnits = o.kind === "room" ? 2 : 0;
      it.lines.material.transparent = true; it.lines.material.opacity = out ? 0.25 : 0.85;
    }
    invalidate();
  }

  // ---------- selection ----------
  // the selected objects that have a shape (a part's container opens to its parts)
  function selObjects() {
    const ids = [...new Set(sel.map(s => s.id))];
    if (mode !== "object") return ids.map(objById).filter(Boolean);
    const out = [];
    for (const id of ids) for (const o of [objById(id), ...SC.descendants(scene, id)]) if (o && (o.mesh.f.length || o.curve || (o.mesh.e && o.mesh.e.length)) && !out.includes(o)) out.push(o);
    return out;
  }
  // a plot: the area that may be built on (the plot less its setbacks), dashed, on the ground
  const zoneLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0xd2483c, linewidth: 2, dashed: true, dashSize: 8, gapSize: 5, depthTest: false, transparent: true, worldUnits: false }));
  zoneLine.frustumCulled = false; zoneLine.renderOrder = 6; overlay.add(zoneLine);
  function drawZone() {
    const segs = [];
    for (const o of scene.objects) {
      if (o.kind !== "parcel" || !o.recipe || hiddenOf(o)) continue;
      const { pts, level } = AR.parcelOutline(o), b = AR.buildable(pts, o.recipe.params).pts;
      b.forEach((q, i) => { const r2 = b[(i + 1) % b.length]; segs.push(q[0], q[1], level + 2, r2[0], r2[1], level + 2); });
    }
    setSegs(zoneLine, segs);
  }
  function drawSelection() {
    drawZone();
    const fpos = [], epos = [], ppos = [], opos = [], bpos = [];
    for (const s of sel) {
      const o = objById(s.id);
      if (!o) continue;
      const wv = worldV(s.id), it = items.get(s.id);
      if (!s.kind) {
        for (const x of SC.withAll(scene, [o.id])) { if (x === o) continue; const w2 = worldV(x.id), i2 = items.get(x.id); if (i2) for (const e of i2.hard) opos.push(...w2[e.a], ...w2[e.b]); }
        if (!it) continue;
        for (const e of it.hard) opos.push(...wv[e.a], ...wv[e.b]);
        // a selected object that is not a closed solid shows where it is open (a body, not a drawing)
        if (o.kind !== "underlay" && !flatMesh(o.mesh)) for (const [a, b] of M.openEdges(o.mesh)) bpos.push(...wv[a], ...wv[b]);
      }
      else if (s.kind === "face") { faceTris(o, s.key, wv, fpos); faceLoops(o, s.key, wv, epos); }
      else if (s.kind === "edge") { const [a, b] = s.key; epos.push(...wv[a], ...wv[b]); }
      else if (s.kind === "vertex") ppos.push(...(o.curve ? worldCtrl(o)[s.key] : wv[s.key]));
    }
    // the points of the selected curves
    const cp = [], cl = [];
    for (const o of selObjects()) if (o.curve) {
      const w = worldCtrl(o);
      w.forEach(p => cp.push(...p));
      if (o.curve.type === "control") w.forEach((p, i) => { if (i + 1 < w.length) cl.push(...p, ...w[i + 1]); });
    }
    setPts(ctrlPoints, cp); setSegs(ctrlLine, cl);
    setTris(selFaces, fpos); setSegs(selEdges, epos); setSegs(objEdges, opos); setPts(selPoints, ppos); setSegs(badEdges, bpos);
    for (const it of items.values()) it.mesh.material.emissive?.setHex(0x000000);
    for (const s of sel) if (!s.kind) items.get(s.id)?.mesh.material.emissive?.setHex(0x2a1800);
    attachGizmo();
    invalidate();
  }
  function faceTris(o, fi, wv, out) {
    const face = o.mesh.f[fi];
    if (!face) return;
    for (const tr of M.triangulate({ v: o.mesh.v, f: [face] }).tris) for (const i of tr) out.push(...wv[i]);
  }
  function faceLoops(o, fi, wv, out) {
    for (const loop of o.mesh.f[fi] || []) loop.forEach((a, k) => out.push(...wv[a], ...wv[loop[(k + 1) % loop.length]]));
  }
  function setTris(obj, arr) {
    obj.geometry.dispose();
    obj.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    obj.visible = arr.length > 0;
  }
  function setSegs(obj, arr) {
    obj.geometry.dispose();
    obj.geometry = new LineSegmentsGeometry();
    if (arr.length) obj.geometry.setPositions(arr);
    obj.visible = arr.length > 0;
    if (obj.material.dashed && arr.length) obj.computeLineDistances();
  }
  function setPts(obj, arr) {
    obj.geometry.dispose();
    obj.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    obj.visible = arr.length > 0;
  }
  function setSelection(list, quiet) {
    // another selection: a value typed next is not "the last push again"
    if (lastOp && !(list.length === lastOp.targets.length && list.every((x, i) => x.id === lastOp.targets[i].id && x.key === lastOp.targets[i].fi))) lastOp = null;
    sel = list;
    lastCopy = null; lastRound = null;
    if (editScope && !list.some(s => s.id === editScope.id)) { editScope = null; emit("scope", null); }
    drawSelection();
    if (!quiet) emit("select", sel);
  }
  const sameSel = (a, b) => a.id === b.id && a.kind === b.kind && String(a.key) === String(b.key);

  // ---------- picking ----------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointer = { x: 0, y: 0 };
  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    ndc.set((pointer.x / r.width) * 2 - 1, -(pointer.y / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  function hitAt(exclude) {
    const list = [...items.values()].filter(it => (!exclude || !exclude.has(it.mesh.userData.id)) && it.group.visible).map(it => it.mesh);
    let hits = ray.intersectObjects(list, false);
    // what a section plane took away is not there to click
    if (section) hits = hits.filter(h => section.plane.distanceToPoint(h.point) >= -1e-6);
    // a room (an air volume) only when nothing solid is there
    const hit = hits.find(h => objById(h.object.userData.id)?.kind !== "room") || hits[0];
    if (!hit) return null;
    const id = hit.object.userData.id, it = items.get(id);
    // the BVH sorts the triangles (through an index): back to the triangle as it was made
    const index = hit.object.geometry.index, tri = index ? Math.floor(index.array[hit.faceIndex * 3] / 3) : hit.faceIndex;
    return { id, fi: it.triFace[tri], point: hit.point.toArray(), distance: hit.distance };
  }
  function toScreen(p) {
    const v = V(p).project(camera), r = renderer.domElement.getBoundingClientRect();
    return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, z: v.z };
  }
  const sd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function segScreen(a, b) {     // closest point on a segment to the pointer, on screen
    const A = toScreen(a), B = toScreen(b), dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy;
    const tt = l2 ? Math.max(0, Math.min(1, ((pointer.x - A.x) * dx + (pointer.y - A.y) * dy) / l2)) : 0;
    return { t: tt, d: Math.hypot(A.x + tt * dx - pointer.x, A.y + tt * dy - pointer.y) };
  }
  // a curve near the pointer (within a few pixels): {id, d} | null
  function curveAt() {
    let best = null;
    for (const o of scene.objects) {
      if (!(o.mesh.e && o.mesh.e.length) || hiddenOf(o)) continue;
      const wv = worldV(o.id);
      for (const [a, b] of o.mesh.e || []) { const d = segScreen(wv[a], wv[b]).d; if (d < 7 && (!best || d < best.d)) best = { id: o.id, d }; }
    }
    return best;
  }
  // the component under the pointer, by the selection mode
  function pickComponent() {
    const cv = curveAt();
    if (cv) {
      const o = objById(cv.id);
      if (mode === "vertex") {
        let best = null;
        worldCtrl(o).forEach((p, i) => { const d = sd(toScreen(p), pointer); if (!best || d < best.d) best = { d, i }; });
        return { id: o.id, kind: "vertex", key: best.i };
      }
      if (mode === "object") return { id: o.id };
    }
    if (mode === "vertex") {
      // a curve's point, even off the line
      for (const o of scene.objects) if (o.curve) { const i = worldCtrl(o).findIndex(p => sd(toScreen(p), pointer) < 9); if (i >= 0) return { id: o.id, kind: "vertex", key: i }; }
    }
    const hit = hitAt();
    if (!hit) return null;
    if (mode === "object") return { id: hit.id };
    if (mode === "face") return { id: hit.id, kind: "face", key: hit.fi };
    const o = objById(hit.id), wv = worldV(hit.id), face = o.mesh.f[hit.fi];
    if (mode === "vertex") {
      let best = null;
      for (const i of new Set(face.flat())) { const d = sd(toScreen(wv[i]), pointer); if (!best || d < best.d) best = { d, i }; }
      return { id: hit.id, kind: "vertex", key: best.i };
    }
    let best = null;
    for (const loop of face) loop.forEach((a, k) => {
      const b = loop[(k + 1) % loop.length], d = segScreen(wv[a], wv[b]).d;
      if (!best || d < best.d) best = { d, key: a < b ? [a, b] : [b, a] };
    });
    return { id: hit.id, kind: "edge", key: best.key };
  }
  function showHover(c) {
    const f = [], e = [], p = [];
    if (c && c.kind && objById(c.id)) {
      const o = objById(c.id), wv = worldV(c.id);
      if (c.kind === "face") faceTris(o, c.key, wv, f);
      else if (c.kind === "edge") e.push(...wv[c.key[0]], ...wv[c.key[1]]);
      else p.push(...(o.curve ? worldCtrl(o)[c.key] : wv[c.key]));
    }
    setTris(hoverFaces, f); setSegs(hoverEdges, e); setPts(hoverPoints, p);
    invalidate();
  }

  // ---------- snapping ----------
  // the point to use under the pointer: a corner, an edge's middle, a point on an edge, on a face,
  // on the grid (z = planeZ) -> {p, kind} | null. exclude: ids of objects not to snap to.
  function snapPoint(exclude, planeZ = 0) {
    const hit = hitAt(exclude);
    if (snapOn && !altDown) {
      let best = null;
      const consider = (p, kind, d, lim, rank, edge) => {
        if (d > lim) return;
        if (hit && camera.isPerspectiveCamera) { const dist = camera.position.distanceTo(V(p)); if (dist > hit.distance * 1.02 + 1e-3) return; }
        if (!best || rank < best.rank || (rank === best.rank && d < best.d)) best = { p, kind, d, rank, edge };
      };
      const near = [];   // edges close to the pointer: guides cross them below
      for (const [id, it] of items) {
        if (exclude && exclude.has(id)) continue;
        if (!it.group.visible || it.underlay) continue;
        const wv = worldV(id);
        for (const e of it.hard) {
          const a = wv[e.a], b = wv[e.b];
          if (section && !(kept(a) || kept(b))) continue;
          consider(a, "vertex", sd(toScreen(a), pointer), 12, 0);
          consider(b, "vertex", sd(toScreen(b), pointer), 12, 0);
          const mid = M.mul(M.add(a, b), 0.5);
          // the middle of an edge is on the edge too: a tape started there still leaves a guide
          consider(mid, "mid", sd(toScreen(mid), pointer), 10, 1, [a, b]);
          const s = segScreen(a, b);
          if (s.d < 7) consider(M.add(a, M.mul(M.sub(b, a), s.t)), "edge", s.d, 7, 2, [a, b]);
          if (s.d < 14) near.push([a, b]);
        }
      }
      // guide lines: their crossings first (with each other and with the edges near the pointer, so a
      // wall drawn along a guide ends on the face it meets), then a point on one
      const gl = scene.guides || [];
      for (let i = 0; i < gl.length; i++) {
        for (let j = i + 1; j < gl.length; j++) { const x = crossLines(gl[i], gl[j]); if (x) consider(x, "guide_x", sd(toScreen(x), pointer), 12, 0); }
        for (const [a, b] of near) { const x = crossEdge(gl[i], a, b); if (x) consider(x, "guide_x", sd(toScreen(x), pointer), 12, 0, [a, b]); }
        const k = along(gl[i].p, gl[i].d), q = M.add(gl[i].p, M.mul(gl[i].d, k)), d = sd(toScreen(q), pointer);
        if (d < 8) consider(q, "guide", d, 8, 2);
      }
      if (best) return { p: best.p, kind: best.kind, edge: best.edge };
    }
    if (hit) return { p: hit.point, kind: "face", id: hit.id, fi: hit.fi };
    const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeZ), out = new THREE.Vector3();
    if (!ray.ray.intersectPlane(pl, out)) return null;
    let p = out.toArray();
    if (snapOn && !altDown && !uscale) p = [Math.round(p[0] / step) * step, Math.round(p[1] / step) * step, planeZ];
    return { p, kind: "grid" };
  }
  // where two guide lines meet (or pass nearest, when they are not in one plane): null when parallel
  // what a section plane keeps (the side behind it)
  const kept = (q) => !section || M.dot(section.n, M.sub(q, section.p)) <= Math.max(1e-3, step / 100);
  // a guide line and an edge, crossing in plan (the edge's height at the crossing)
  function crossEdge(g, a, b) {
    const ex = b[0] - a[0], ey = b[1] - a[1], den = g.d[0] * ey - g.d[1] * ex;
    if (Math.abs(den) < 1e-9) return null;
    const wx = a[0] - g.p[0], wy = a[1] - g.p[1], t = (wx * ey - wy * ex) / den, u = (wx * g.d[1] - wy * g.d[0]) / den;
    if (u < -1e-6 || u > 1 + 1e-6) return null;
    return [g.p[0] + g.d[0] * t, g.p[1] + g.d[1] * t, a[2] + (b[2] - a[2]) * u];
  }
  function crossLines(g, h) {
    const w0 = M.sub(g.p, h.p), a = M.dot(g.d, g.d), b = M.dot(g.d, h.d), c = M.dot(h.d, h.d), d = M.dot(g.d, w0), e = M.dot(h.d, w0), den = a * c - b * b;
    if (Math.abs(den) < 1e-9) return null;
    const s = (b * e - c * d) / den, t2 = (a * e - b * d) / den, p = M.add(g.p, M.mul(g.d, s)), q = M.add(h.p, M.mul(h.d, t2));
    return M.len(M.sub(p, q)) < Math.max(0.5, step / 10) ? M.mul(M.add(p, q), 0.5) : null;
  }
  function addGuide(p, d) {
    const before = snapshot();
    scene.guides = [...(scene.guides || []), { p: p.map(r4), d: M.norm(d) }];
    drawGuides(); commit(before); invalidate();
  }
  function clearGuides() { if (!(scene.guides || []).length) return; const before = snapshot(); delete scene.guides; drawGuides(); commit(before); invalidate(); }
  function showSnap(s, label) {
    if (!s) { snapMark.visible = false; tag.hidden = true; invalidate(); return; }
    snapMark.position.set(...s.p);
    snapMark.material.color.setHex(SNAP_COLORS[s.kind] || 0x888888);
    snapMark.visible = s.kind !== "face";
    tag.textContent = label || t("snap_" + s.kind);
    tag.style.left = (pointer.x + 14) + "px"; tag.style.top = (pointer.y + 14) + "px";
    tag.hidden = !label && (s.kind === "face" || s.kind === "free");
    invalidate();
  }
  // a distance rounded to the grid step (when snapping is on)
  const snapLen = (d, s = step) => (snapOn && !altDown ? Math.round(d / s) * s : Math.round(d * 1e4) / 1e4);
  // the parameter along the line (o, dir) closest to the pointer's ray
  function along(o, dir) {
    const p0 = ray.ray.origin, u = ray.ray.direction, w0 = new THREE.Vector3().subVectors(V(o), p0), d = V(dir);
    const a = d.dot(d), b = d.dot(u), c = u.dot(u), dd = d.dot(w0), e = u.dot(w0), den = a * c - b * b;
    if (Math.abs(den) < 1e-9) return 0;
    return (b * e - c * dd) / den;
  }

  // ---------- history ----------
  function snapshot() { return { scene: SC.cloneScene(scene), sel: sel.map(s => ({ ...s })), mode }; }
  let steps = 0;          // steps taken (made, undone, redone): "the last push", "the last stamp" ... hold until the next
  const live = (x) => !!x && x.at === steps;
  // Walls as a network: a wall moved (by a drag, the gizmo or a typed move) takes the walls that met it
  // along. An end that sat on one of its ends (an L) moves with it; an end that sat on its axis (a T)
  // runs along itself to the axis where it is now. before: the scene before the step.
  function netFollow(before) {
    if (!before) return;
    const was = new Map(before.objects.filter(o => o.kind === "wall").map(o => [o.id, o]));
    const ax = (o, pos) => { const Mw = SC.matrixOf({ ...o, pos }), p = o.recipe.params, w = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
      const P = p.path.map(w); return { P, segs: P.slice(0, p.closed ? P.length : P.length - 1).map((a, i) => [a, P[(i + 1) % P.length]]) }; };
    const moved = [];
    for (const o of scene.objects) {
      const b = was.get(o.id);
      if (o.kind !== "wall" || !b || !R.isSized(o.recipe) || !R.isSized(b.recipe)) continue;
      if (JSON.stringify(o.recipe.params.path) !== JSON.stringify(b.recipe.params.path) || o.rot.some((x, i) => x !== b.rot[i])) continue;
      const d = M.sub(o.pos, b.pos);
      if (Math.hypot(d[0], d[1]) < 1e-6) continue;
      moved.push({ o, d, old: ax(b, b.pos), now: ax(o, o.pos) });
    }
    if (!moved.length) return;
    const ids = new Set(moved.map(m => m.o.id));
    for (const n of scene.objects) {
      if (n.kind !== "wall" || ids.has(n.id) || !R.isSized(n.recipe) || n.recipe.params.closed || hiddenOf(n)) continue;
      const path = n.recipe.params.path.map(q => q.slice()), Mw = SC.matrixOf(n), Mi = SC.matrixOf(n).invert();
      const W = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }, Lc = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mi); return [r4(v.x), r4(v.y)]; };
      let changedN = false;
      for (const k of [0, path.length - 1]) {
        const E = W(path[k]), P = W(path[k === 0 ? 1 : k - 1]);
        for (const m of moved) {
          const end = m.old.P.findIndex(q => Math.hypot(q[0] - E[0], q[1] - E[1]) < 1);
          if (end >= 0 && !m.o.recipe.params.closed && (end === 0 || end === m.old.P.length - 1)) { path[k] = Lc([E[0] + m.d[0], E[1] + m.d[1]]); changedN = true; break; }
          // in the moved wall's band (an end the join stops at its face, or one drawn onto its axis)
          const band = Math.max(...R.wallSides(m.o.recipe.params)) + 1;
          const on = m.old.segs.findIndex(([a, b]) => P2.pointSegDist(E, a, b) < band);
          if (on < 0) continue;
          const [a, b] = m.now.segs[on], x = P2.lineX(P, E, a, b);
          if (x) { path[k] = Lc(x); changedN = true; }
          break;
        }
      }
      if (!changedN) continue;
      const params = { ...n.recipe.params, path };
      delete params.joined;
      n.recipe = { ...n.recipe, params };
      regenerating = true; n.mesh = R.make(n.recipe); regenerating = false;
      n.cut = [];
      build(n);
    }
    roomsFollow();
  }
  // rooms made by a click keep their point: when the walls move, the room fills its space again
  async function roomsFollow() {
    const rooms = scene.objects.filter(o => o.kind === "room" && o.seed && R.isSized(o.recipe));
    if (!rooms.length) return;
    try { await AR.ready(); } catch { return; }
    let any = false;
    for (const o of rooms) {
      const st = SC.storeyOf(scene, o);
      let r = null;
      try { r = await AR.roomAt(scene, o.seed, st ? st.id : ""); } catch { r = null; }
      if (!r || !objById(o.id)) continue;
      const b = M.bounds(r.outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, o.pos[2]].map(r4);
      const outline = r.outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]);
      if (JSON.stringify(outline) === JSON.stringify(o.recipe.params.outline) && c[0] === o.pos[0] && c[1] === o.pos[1]) continue;
      o.pos = c; o.recipe = { ...o.recipe, params: { ...o.recipe.params, outline } }; o.mesh = R.make(o.recipe); build(o); any = true;
    }
    if (any) { emit("change", scene); invalidate(); }
  }
  function commit(before) {
    steps++;
    netFollow(before && before.scene);
    undoStack.push(before || snapshot());
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
    changed();
    syncHosts();
  }
  function restore(s) {
    scene = SC.cloneScene(s.scene);
    mode = s.mode;
    sel = s.sel.filter(x => objById(x.id));
    rebuildAll();
    emit("mode", mode);
    emit("select", sel);
  }
  // while drawing, undo takes back the drawing's last point (or the drawing), never a finished step
  function undo() {
    if (drawing || drag || measure) {
      if (drawing && drawing.pts && drawing.pts.length > 1) { drawing.pts.pop(); drawMove(); return; }
      cancel(); return;
    }
    cancel(); if (!undoStack.length) return; steps++; redoStack.push(snapshot()); restore(undoStack.pop()); lastOp = lastCopy = null; changed(); }
  function redo() { cancel(); if (!redoStack.length) return; steps++; undoStack.push(snapshot()); restore(redoStack.pop()); lastOp = lastCopy = null; changed(); }
  function changed() { fitGrid(); emit("change", scene); emit("history", { undo: undoStack.length, redo: redoStack.length }); invalidate(); }

  // ---------- the gizmo ----------
  const pivot = new THREE.Object3D();
  world.add(pivot);
  let gz = null;   // a drag of the gizmo: {before, P0, starts}
  function attachGizmo() {
    if (gz) return;
    const tm = { move: "translate", rotate: "rotate", scale: "scale" }[tool];
    if (!tm || !sel.length || drag || drawing) { tc.detach(); return; }
    const pts = selectedWorldPoints();
    if (!pts.length) { tc.detach(); return; }
    const b = M.bounds(pts);
    pivot.position.set(...M.mul(M.add(b.lo, b.hi), 0.5));
    if (mode === "object" && sel.length === 1) pivot.position.z = b.lo[2];
    pivot.rotation.set(0, 0, 0); pivot.scale.set(1, 1, 1);
    pivot.updateMatrixWorld(true);
    tc.setMode(tm);
    tc.attach(pivot);
    applySnapToGizmo();
  }
  function applySnapToGizmo() {
    const onn = snapOn && !altDown;
    tc.setTranslationSnap(onn ? step : null);
    tc.setRotationSnap(onn ? Math.PI / 12 : null);
    tc.setScaleSnap(onn ? 0.05 : null);
  }
  function selectedVerts(o) {
    const out = new Set();
    for (const s of sel) if (s.id === o.id && s.kind) {
      if (s.kind === "face") o.mesh.f[s.key]?.flat().forEach(i => out.add(i));
      else if (s.kind === "edge") s.key.forEach(i => out.add(i));
      else out.add(s.key);
    }
    return out;
  }
  function selectedWorldPoints() {
    const pts = [];
    for (const o of selObjects()) {
      const wv = o.curve && mode !== "object" ? worldCtrl(o) : worldV(o.id);
      if (mode === "object") { pts.push(...wv); for (const x of SC.withAll(scene, [o.id])) if (x !== o && !x.host) pts.push(...worldV(x.id)); }
      else for (const i of selectedVerts(o)) pts.push(wv[i]);
    }
    return pts;
  }
  tc.addEventListener("dragging-changed", (e) => {
    controls.enabled = !e.value;
    if (e.value) {
      gz = { before: snapshot(), P0: pivot.matrixWorld.clone(), starts: (mode === "object" ? selAll() : selObjects()).map(SC.cloneObject) };
      emit("status", { hint: "gizmo" });
    } else if (gz) {
      const before = gz.before;
      gz = null;
      if (mode !== "object") for (const o of selObjects()) if (!o.curve && o.kind !== "terrain") { const m = M.planarize(o.mesh); if (m !== o.mesh) { o.mesh = m; propagate(o); } }
      bake();
      // a copy moved by hand can still be made a row ("x5")
      const keep = live(lastCopy) ? lastCopy : null;
      commit(before);
      if (keep) lastCopy = { ...keep, moved: true, at: steps };
      attachGizmo();
      emit("select", sel);
    }
  });
  tc.addEventListener("objectChange", () => {
    if (!gz) return;
    pivot.updateMatrixWorld(true);
    const D = pivot.matrixWorld.clone().multiply(gz.P0.clone().invert());
    for (const o0 of gz.starts) {
      const o = objById(o0.id);
      if (!o) continue;
      const M0 = SC.matrixOf(o0);
      if (mode === "object") {
        const m = D.clone().multiply(M0), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        m.decompose(p, q, s);
        o.pos = p.toArray().map(r4);
        if (tc.mode === "scale") {
          // the mesh grows; the object keeps its turn (a component: every copy grows)
          o.rot = o0.rot.slice();
          const Mi = SC.matrixOf(o).invert(), all = D.clone().multiply(M0);
          mapLocal(o, o0, (o0.curve ? o0.curve.pts : o0.mesh.v).map((_, i) => i), (pt) => V(pt).applyMatrix4(all).applyMatrix4(Mi).toArray());
          // dragged past the middle: a mirror image, whose faces would look inwards
          if (!o.curve && D.determinant() < 0) o.mesh = turnFaces(o.mesh);
        } else {
          const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
          o.rot = [e.x, e.y, e.z].map(a => r4(a * 180 / Math.PI));
        }
      } else {
        const Mi = M0.clone().invert(), all = Mi.multiply(D).multiply(M0);
        mapLocal(o, o0, [...selectedVerts(o0)], (pt) => V(pt).applyMatrix4(all).toArray());
      }
      items.get(o.id).worldV = null;
      if (mode === "object" && tc.mode !== "scale") place(items.get(o.id).group, o);
      else { build(o); propagate(o); }
    }
    drawSelection();
    emit("live", scene);
  });
  function bake() {
    for (const o of scene.objects) {
      if (o.curve) setCurve(o, { ...o.curve, pts: o.curve.pts.map(p => p.map(r4)) });
      else o.mesh.v = o.mesh.v.map(p => p.map(r4));
    }
    rebuildAll();
  }

  // ---------- the pointer ----------
  let drag = null;       // a tool's drag: {kind, ...}
  let down = null;       // where the pointer went down {x, y, button, shift}
  let measure = null;    // {a, b, cur}
  let drawing = null;    // a drawing tool's points {kind, plane, pts, cur}
  let marquee = null;    // a selection box {x0, y0, x1, y1, add}
  let altDown = false;
  let hovered = null;

  // A plan stays a plan: in the plan and top views nothing turns the view (a left drag on empty space
  // draws a selection box, the middle and right buttons pan); another view button turns it back on.
  let planLock = false, planCut = false;
  function setNav(n) {
    nav = n === "cad" ? "cad" : "easy";
    applyNav();
    emit("nav", nav);
  }
  function applyNav() {
    // easy: left (on empty space) and right turn the view, middle pans; cad: middle turns (Shift: pans), right pans
    controls.mouseButtons = planLock ? { LEFT: -1, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }
      : nav === "cad" ? { LEFT: -1, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN } : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.ROTATE };
    controls.enableRotate = !planLock;
  }
  setNav("easy");
  // A trackpad: two fingers pan (Option / Alt with two fingers turns the view, not in a plan), a pinch
  // zooms. A mouse wheel (whole steps, no sideways part) still zooms as before.
  let padSeen = false;
  renderer.domElement.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return;                                    // a pinch: the zoom handles it
    const pad = e.deltaMode === 0 && (e.deltaX !== 0 || !Number.isInteger(e.deltaY) || Math.abs(e.deltaY) < 40);
    if (pad) padSeen = true;
    if (!pad && !(padSeen && e.deltaMode === 0 && Math.abs(e.deltaY) < 100)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const h = renderer.domElement.clientHeight || 1;
    if (e.altKey && !planLock && controls._rotateLeft) { controls._rotateLeft(2 * Math.PI * e.deltaX / h); controls._rotateUp(2 * Math.PI * e.deltaY / h); }
    else if (controls._pan) controls._pan(-e.deltaX, -e.deltaY);
    controls.update();
  }, { capture: true, passive: false });

  const canvas = renderer.domElement;
  // capture: before the orbit's and the gizmo's own listeners on the canvas
  canvas.addEventListener("pointerdown", (e) => {
    canvas.focus({ preventScroll: true });
    if (tc.axis) controls.enabled = false;
    setPointer(e);
    down = { x: e.clientX, y: e.clientY, button: e.button, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
    if (e.button !== 0) return;
    if (nav === "easy" && e.shiftKey && !drag && !drawing) { controls.mouseButtons.LEFT = THREE.MOUSE.PAN; return; }
    const consume = () => { controls.enabled = false; down.consumed = true; };
    if (drag && drag.clickMode) { consume(); return; }       // the second click ends it (pointerup)
    if (tc.dragging || tc.axis) return;
    if (DRAW_TOOLS.has(tool)) {
      consume();
      if (!drawing) startDrawing();                            // the first point now: a drag draws to the release
      return;
    }
    if (FACE_TOOLS.has(tool)) {
      const hit = hitAt();
      if (hit && insideOf(objById(hit.id))) { startFaceDrag(tool, hit); consume(); }
      else if (hit) outsideNotice();
      return;
    }
    if (tool === "sculpt") {
      const hit = hitAt();
      if (hit && insideOf(objById(hit.id))) { startSculpt(hit); consume(); }
      else if (hit) outsideNotice();
      return;
    }
    if (tool === "place" && placing) { consume(); return; }
    if (tool === "section") { consume(); return; }
    if (tool === "move" && mode === "object") {
      const hit = hitAt();
      if (hit && sel.some(s => s.id === hit.id)) {
        const own = snapPoint(new Set([...items.keys()].filter(id => id !== hit.id)));
        startMoveDrag(own && own.kind !== "grid" ? own.p : hit.point);
        consume();
        return;
      }
    }
    // a box selection: in the cad way on empty space, or with Ctrl / Cmd in the easy one
    if (BOX_TOOLS.has(tool) && (nav === "cad" || down.ctrl || planLock) && !hitAt()) {
      marquee = { x0: pointer.x, y0: pointer.y, x1: pointer.x, y1: pointer.y, add: e.shiftKey };
      consume();
    }
  }, { capture: true });
  canvas.addEventListener("pointermove", (e) => {
    altDown = e.altKey;
    setPointer(e);
    if (marquee) { marquee.x1 = pointer.x; marquee.y1 = pointer.y; showBox(); return; }
    if (drawing) { drawMove(); return; }
    if (drag) { dragMove(); return; }
    if (down && (Math.abs(e.clientX - down.x) > 3 || Math.abs(e.clientY - down.y) > 3)) { showHover(null); showSnap(null); return; }
    if (tc.dragging) return;
    hoverAt();
  });
  window.addEventListener("pointerup", (e) => {
    const d = down;
    down = null;
    if (nav === "easy") controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    if (!d) return;
    if (e.target === canvas) setPointer(e);
    const still = Math.abs(e.clientX - d.x) <= 4 && Math.abs(e.clientY - d.y) <= 4;
    controls.enabled = true;
    if (marquee) { finishBox(); return; }
    if (drawing && d.button === 0) { drawClick(still); return; }
    if (drag) {
      if (drag.clickMode || !still) finishDrag();
      else { drag.clickMode = true; emit("status", { hint: "drag_distance" }); }   // click, move, click
      return;
    }
    if (!still || d.button !== 0 || tc.dragging) return;
    click(d.shift);
  });
  canvas.addEventListener("dblclick", () => {
    // drawing a line or a curve: it ends here, open
    if (drawing && (drawing.kind === "line" || drawing.kind === "spline")) { if (drawing.pts.length >= 2) finishCurve(drawing.pts.slice(), false, drawing.kind === "line" ? "poly" : "smooth"); return; }
    // a double click on a thing with parts: go into it; on a plain thing: its faces
    if (mode === "object" && tool === "select") {
      const h = hitAt() || curveAt();
      if (!h) return;
      const top = topOf(h.id);
      if (top && isContainer(top)) { enter(top.id); const part = topOf(h.id); if (part) setSelection([{ id: part.id }]); return; }
      if (h.fi != null && top && top.id === h.id) { mode = "face"; emit("mode", mode); setSelection([{ id: h.id, kind: "face", key: h.fi }]); }
      return;
    }
    // a double click on a face: every face of that solid (select what is connected)
    if (mode !== "face" || tool !== "select") return;
    const hit = hitAt();
    if (!hit) return;
    const o = objById(hit.id);
    setSelection(o.mesh.f.map((_, fi) => ({ id: o.id, kind: "face", key: fi })));
  });
  canvas.addEventListener("pointerleave", () => { if (!drag && !drawing) { showHover(null); showSnap(null); } });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function hoverAt() {
    if (tool === "measure") {
      const s = snapPoint();
      showSnap(s);
      if (measure && !measure.b && s) {
        if (measure.edge) { const q = tapeOffset(s.p); setMeasureLine(q.from, q.to); showGuidePreview(q); }
        else setMeasureLine(measure.a, s.p);
      }
      return;
    }
    if (DRAW_TOOLS.has(tool)) { showSnap(drawPoint().snap); return; }
    if (tool === "column") { const s = snapPoint(null, baseZ()); showSnap(s && s.kind !== "face" ? s : null); return; }
    if (tool === "sculpt") { showBrush(hitAt()); return; }
    if (tool === "place" && placing) { placeHover(); return; }
    if (DRAFT_TOOLS.has(tool)) { draftHover(); return; }
    if (FACE_TOOLS.has(tool)) {
      const hit = hitAt();
      hovered = hit ? { id: hit.id, kind: "face", key: hit.fi } : null;
      showHover(hovered);
      return;
    }
    hovered = pickComponent();
    showHover(hovered && hovered.kind && !sel.some(s => sameSel(s, hovered)) ? hovered : null);
  }
  let swallowClickUntil = 0;
  function click(shift) {
    if (performance.now() < swallowClickUntil) { swallowClickUntil = 0; return; }
    if (tool === "place" && placing) { placeClick(); return; }
    if (tool === "section") {
      // a face: a cut parallel to it, through it, looking into the model; empty space: no cut
      const h = hitAt();
      if (!h) { setSection(null); return; }
      const o = objById(h.id), n = V(M.faceNormal(o.mesh, h.fi)).transformDirection(SC.matrixOf(o)).toArray();
      setSection(n, h.point);
      return;
    }
    if (tool === "column") { placeColumn(); return; }
    if (DRAFT_TOOLS.has(tool)) { draftClick(); return; }
    if (tool === "measure") {
      const s = snapPoint();
      if (!s) return;
      if (!measure || measure.b) {
        // started on an edge (not at its end): the tape leaves a guide line parallel to it
        measure = { a: s.p, b: null, edge: !uscale && (s.kind === "edge" || s.kind === "mid") && s.edge ? s.edge : null };
        setMeasureLine(s.p, s.p);
        emit("status", { hint: measure.edge ? "measure_edge" : "measure2" });
      } else if (measure.edge) {
        const q = tapeOffset(s.p);
        if (q.dist > 1e-6) addGuide(q.to, q.dir);
        measure.b = q.to; setMeasureLine(q.from, q.to); setSegs(inferLine, []);
        emit("status", { hint: "measure" }); emit("measure", q.dist);
      } else { measure.b = s.p; setMeasureLine(measure.a, measure.b); emit("status", { hint: uscale ? "uscale2" : "measure" }); emit("measure", M.len(M.sub(measure.b, measure.a))); }
      return;
    }
    const c = FACE_TOOLS.has(tool) ? (() => { const h = hitAt(); return h && { id: h.id, kind: "face", key: h.fi }; })() : pickComponent();
    if (c && FACE_TOOLS.has(tool) && mode !== "face") { mode = "face"; emit("mode", mode); }
    if (!c) { if (!shift) setSelection([]); return; }
    // object mode: the outermost object in the place the reader is in; outside it: nothing
    let list = [c];
    if (!c.kind) { const top = topOf(c.id); if (!top) { if (!shift) setSelection([]); outsideNotice(); return; } list = [{ id: top.id }]; }
    else if (!insideOf(objById(c.id))) { outsideNotice(); return; }
    if (shift) {
      const has = sel.some(s => sameSel(s, c));
      setSelection(has ? sel.filter(s => !list.some(x => sameSel(x, s))) : [...sel, ...list.filter(x => !sel.some(s => sameSel(s, x)))]);
    } else setSelection(list);
    lastOp = null;
  }
  // the objects that go with this one when it is picked
  const groupOf = (id) => { const top = topOf(id); return top ? [top.id] : []; };

  // ---------- box selection ----------
  function showBox() {
    const m = marquee, x = Math.min(m.x0, m.x1), y = Math.min(m.y0, m.y1);
    boxEl.hidden = false;
    boxEl.style.left = x + "px"; boxEl.style.top = y + "px";
    boxEl.style.width = Math.abs(m.x1 - m.x0) + "px"; boxEl.style.height = Math.abs(m.y1 - m.y0) + "px";
    // left to right: what is wholly inside; right to left: what it touches (as in CAD programs)
    boxEl.classList.toggle("crossing", m.x1 < m.x0);
  }
  function finishBox() {
    const m = marquee;
    marquee = null;
    boxEl.hidden = true;
    if (Math.abs(m.x1 - m.x0) < 4 && Math.abs(m.y1 - m.y0) < 4) { if (!m.add) setSelection([]); return; }
    const x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
    const crossing = m.x1 < m.x0;
    const inside = (p) => { const s = toScreen(p); return s.z < 1 && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; };
    // a segment on screen that passes through the box (Liang-Barsky)
    const crosses = (p, q) => {
      const A = toScreen(p), B = toScreen(q);
      if (A.z >= 1 || B.z >= 1) return false;
      let t0 = 0, t1 = 1;
      const dx = B.x - A.x, dy = B.y - A.y;
      for (const [pp, qq] of [[-dx, A.x - x0], [dx, x1 - A.x], [-dy, A.y - y0], [dy, y1 - A.y]]) {
        if (Math.abs(pp) < 1e-12) { if (qq < 0) return false; continue; }
        const r = qq / pp;
        if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
      }
      return true;
    };
    // left to right: all of it inside; right to left: any edge of it in the box
    const pick = (pts, segs) => (crossing ? pts.some(inside) || segs.some(([a, b]) => crosses(a, b)) : pts.every(inside));
    const found = [];
    for (const o of scene.objects) {
      const wv = worldV(o.id);
      if (!wv.length) continue;
      if (mode === "object") { if (pick(wv, crossing ? M.edges(o.mesh).map(e => [wv[e.a], wv[e.b]]) : [])) found.push({ id: o.id }); continue; }
      if (mode === "vertex") wv.forEach((p, i) => { if (inside(p)) found.push({ id: o.id, kind: "vertex", key: i }); });
      else if (mode === "edge") M.edges(o.mesh).forEach(e => { if (pick([wv[e.a], wv[e.b]], [[wv[e.a], wv[e.b]]])) found.push({ id: o.id, kind: "edge", key: [e.a, e.b] }); });
      else o.mesh.f.forEach((f, fi) => { const segs = f.flatMap(l => l.map((a, k) => [wv[a], wv[l[(k + 1) % l.length]]])); if (pick(f.flat().map(i => wv[i]), segs)) found.push({ id: o.id, kind: "face", key: fi }); });
    }
    const grown = mode === "object" ? [...new Set(found.flatMap(f => groupOf(f.id)))].map(id => ({ id })) : found.filter(f => insideOf(objById(f.id)));
    const all = m.add ? [...sel, ...grown.filter(f => !sel.some(s => sameSel(s, f)))] : grown;
    setSelection(all);
  }

  // ---------- drawing: rectangle, circle, lines ----------
  // The plane: the face under the first point (the drawing splits that face), or the ground.
  function planeAt() {
    // a face of something outside the place the reader is in is not drawn on (it is only seen)
    let hit = hitAt();
    if (hit && !insideOf(objById(hit.id))) hit = null;
    if (hit) {
      const o = objById(hit.id), Mw = SC.matrixOf(o);
      const n = M.norm(V(M.faceNormal(o.mesh, hit.fi)).transformDirection(Mw).toArray());
      const p0 = V(o.mesh.v[o.mesh.f[hit.fi][0][0]]).applyMatrix4(Mw).toArray();
      return { ...axesOf(n), o: p0, face: { id: o.id, fi: hit.fi } };
    }
    return { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, baseZ()], face: null };
  }
  // in-plane directions: u along x (or y when the plane faces x), w = n x u
  function axesOf(n) {
    let u = Math.abs(n[0]) < 0.9 ? M.sub([1, 0, 0], M.mul(n, n[0])) : M.sub([0, 1, 0], M.mul(n, n[1]));
    u = M.norm(u);
    return { n, u, w: M.cross(n, u) };
  }
  const toPlane = (pl, p) => { const d = M.sub(p, pl.o); return [M.dot(d, pl.u), M.dot(d, pl.w)]; };
  const fromPlane = (pl, [a, b]) => M.add(pl.o, M.add(M.mul(pl.u, a), M.mul(pl.w, b)));
  // the point to draw to: snapped to corners and edges on the plane, along the axes from the last
  // point, or to the grid (lengths from the last point in whole steps) -> {p, snap}
  function drawPoint() {
    const pl = drawing ? drawing.plane : planeAt();
    const last = drawing && drawing.pts.length ? drawing.pts[drawing.pts.length - 1] : null;
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(V(pl.n), V(pl.o)), out = new THREE.Vector3();
    if (!ray.ray.intersectPlane(plane, out)) return { p: null, snap: null };
    let p = out.toArray(), snap = { p, kind: "free" };
    setSegs(inferLine, []);
    if (drawing && drawing.lock && last) return lockedPoint(last, drawing.lock);
    const s = snapOn && !altDown ? snapPoint() : null;
    if (s && s.kind !== "face" && s.kind !== "grid") {
      const off = M.dot(M.sub(s.p, pl.o), pl.n);
      if (Math.abs(off) < 1e-3 * Math.max(1, sceneR)) return { p: s.p, snap: s };
      // off the plane: straight down (or up) onto it, with a line that shows from where; in a
      // perspective view only when that place is still near the pointer (else it would jump away)
      const q = M.sub(s.p, M.mul(pl.n, off));
      if (camera.isOrthographicCamera || sd(toScreen(q), pointer) < 30) {
        setSegs(inferLine, [...s.p, ...q]);
        inferLine.material.color.setHex(SNAP_COLORS[s.kind] || SNAP_COLORS.axis);
        return { p: q, snap: { ...s, p: q } };
      }
    }
    if (last && snapOn && !altDown) {
      // along an axis from the last point (red x, green y, blue z)
      const [a, b] = toPlane(pl, p), [la, lb] = toPlane(pl, last);
      let da = a - la, db = b - lb;
      const L = Math.hypot(da, db);
      if (L > 1e-9) {
        for (const [dir, name] of [[[1, 0, 0], "x"], [[0, 1, 0], "y"], [[0, 0, 1], "z"]]) {
          const pa = M.dot(dir, pl.u), pb = M.dot(dir, pl.w), pl2 = Math.hypot(pa, pb);
          if (pl2 < 0.9) continue;
          const cos = (da * pa + db * pb) / (L * pl2);
          if (Math.abs(cos) > Math.cos(3 * Math.PI / 180)) {
            const k = snapLen(L * Math.sign(cos)) / pl2;
            p = fromPlane(pl, [la + pa * k, lb + pb * k]);
            if (drawing) drawing.dirNow = { dir: M.mul(dir, Math.sign(cos) || 1), name };
            setSegs(inferLine, [...M.add(last, M.mul(M.sub(p, last), -50)), ...M.add(last, M.mul(M.sub(p, last), 50))]);
            inferLine.material.color.setHex(SNAP_COLORS[name]);
            return { p, snap: { p, kind: name }, axis: name };
          }
        }
        da = snapLen(da); db = snapLen(db);
        p = fromPlane(pl, [la + da, lb + db]);
        if (drawing) drawing.dirNow = { dir: M.norm(M.sub(fromPlane(pl, [a, b]), last)), name: null };
      }
    } else if (snapOn && !altDown) {
      const [a, b] = toPlane(pl, p);
      p = fromPlane(pl, [snapLen(a), snapLen(b)]);
      snap = { p, kind: "grid" };
    }
    return { p, snap };
  }
  // Shift held: the direction the pointer takes now stays (an axis, or the line as it goes). The point
  // is on that line: where the pointer's ray passes nearest, or, over a corner, an edge or a midpoint,
  // that point's projection on it (to close a shape square, or to line up with something else).
  function lockedPoint(from, lock) {
    const dir = lock.dir, s = snapOn && !altDown ? snapPoint() : null;
    let onto = s && s.kind !== "face" && s.kind !== "grid" && s.kind !== "free" ? s : null;
    // the drawing's own corners count too (the first one: to close the shape square)
    if (drawing) for (const q of drawing.pts.slice(0, -1)) {
      const d = sd(toScreen(q), pointer);
      if (d < 15 && (!onto || onto.kind !== "vertex" || d < sd(toScreen(onto.p), pointer))) onto = { p: q, kind: "vertex" };
    }
    const k = onto ? M.dot(M.sub(onto.p, from), dir) : snapLen(along(from, dir));
    const p = M.add(from, M.mul(dir, k)), segs = [...M.add(from, M.mul(dir, -1e5)), ...M.add(from, M.mul(dir, 1e5))];
    if (onto && M.len(M.sub(onto.p, p)) > 1e-6) segs.push(...onto.p, ...p);
    setSegs(inferLine, segs);
    inferLine.material.color.setHex(SNAP_COLORS[lock.name] || SNAP_COLORS.axis);
    return { p, snap: { p, kind: lock.name || "axis", locked: true, axis: lock.name, from: onto && onto.kind }, axis: lock.name };
  }
  // Shift down / up: the direction locks, or lets go
  function setLock(on) {
    if (drawing && drawing.pts.length) {
      if (on && !drawing.lock && drawing.dirNow && M.len(drawing.dirNow.dir) > 0.5) drawing.lock = { dir: M.norm(drawing.dirNow.dir), name: drawing.dirNow.name };
      else if (!on) drawing.lock = null;
      drawMove();
      return true;
    }
    if (drag && drag.kind === "move" && !axisLock) {
      if (on && !drag.lockDir && drag.dir) drag.lockDir = drag.dir.slice();
      else if (!on) drag.lockDir = null;
      moveDragMove();
      return true;
    }
    return false;
  }
  function startDrawing() {
    // walls, slabs and rooms go on the floor of the storey the reader is in
    const pl = DRAW_AS[tool] ? { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, baseZ()], face: null } : planeAt(), { p } = (() => { drawing = { kind: DRAW_AS[tool] || tool, make: tool, plane: pl, pts: [], cur: null }; return drawPoint(); })();
    if (!p) { drawing = null; return; }
    drawing.pts.push(p);
    drawing.pressed = true;
    if (tool === "room") roomByClick(p);
    else if (tool === "slab") slabByClick(p);
    tc.detach();
    emit("status", { hint: tool + "2" });
    drawMove();
  }
  function drawMove() {
    const { p, snap } = drawPoint();
    if (!p) return;
    drawing.cur = p;
    const segs = [], pts = drawing.pts, pl = drawing.plane;
    let label = "";
    if (drawing.kind === "rect" && pts.length === 1) {
      const c = rectCorners(pts[0], p);
      c.forEach((q, i) => segs.push(...q, ...c[(i + 1) % 4]));
      const [a, b] = toPlane(pl, pts[0]), [a2, b2] = toPlane(pl, p);
      label = U.show(Math.abs(a2 - a), scene.unit, opts.ui) + " × " + len(Math.abs(b2 - b));
      emit("value", { kind: "rect", text: U.show(Math.abs(a2 - a), scene.unit, opts.ui) + "; " + U.show(Math.abs(b2 - b), scene.unit, opts.ui) });
    } else if (drawing.kind === "circle" && pts.length === 1) {
      const c = circlePts(pts[0], M.len(M.sub(p, pts[0])));
      c.forEach((q, i) => segs.push(...q, ...c[(i + 1) % c.length]));
      label = "r = " + len(M.len(M.sub(p, pts[0])));
      emit("value", { kind: "circle", text: U.show(M.len(M.sub(p, pts[0])), scene.unit, opts.ui) });
    } else if (drawing.kind === "spline") {
      const all = C.sample({ type: "smooth", pts: [...pts, p], closed: false, seg: 8 });
      for (let i = 0; i + 1 < all.length; i++) segs.push(...all[i], ...all[i + 1]);
      if (pts.length) label = len(M.len(M.sub(p, pts[pts.length - 1])));
      if (pts.length >= 3 && sd(toScreen(p), toScreen(pts[0])) < 10) label = t("snap_close");
    } else if (drawing.kind === "line") {
      for (let i = 0; i + 1 < pts.length; i++) segs.push(...pts[i], ...pts[i + 1]);
      if (pts.length) { segs.push(...pts[pts.length - 1], ...p); label = len(M.len(M.sub(p, pts[pts.length - 1]))); }
      emit("value", { kind: "line", text: U.show(M.len(M.sub(p, pts[pts.length - 1])), scene.unit, opts.ui) });
      // back to the first point: the shape closes
      if (pts.length >= 3 && sd(toScreen(p), toScreen(pts[0])) < 10) label = t("snap_close");
    }
    // a wall: both of its faces, half its thickness each side of the line drawn
    if (drawing.make === "wall") {
      // the line drawn is the wall's axis, or its left or right face (the wall grows to the other side)
      const all = [...pts, p], t = wallOpts.thickness, n = pl.n, [k0, k1] = wallOpts.justify === "left" ? [0, -1] : wallOpts.justify === "right" ? [1, 0] : [0.5, -0.5];
      for (let i = 0; i + 1 < all.length; i++) {
        const a = all[i], b = all[i + 1], d = M.sub(b, a);
        if (M.len(d) < 1e-9) continue;
        const side = M.mul(M.norm(M.cross(n, d)), t);
        for (const k of [k0, k1]) segs.push(...M.add(a, M.mul(side, k)), ...M.add(b, M.mul(side, k)));
      }
    }
    setSegs(sketch, segs);
    if (snap && snap.locked && label !== t("snap_close")) label = t("snap_locked").replace("{a}", snap.axis ? t("snap_" + snap.axis) : t("snap_dir")) + (snap.from ? " · " + t("snap_" + snap.from) : "") + (label ? " · " + label : "");
    showSnap(snap && snap.kind !== "free" ? snap : { p, kind: "free" }, label || undefined);
  }
  function rectCorners(a, b) {
    const pl = drawing.plane, [a1, b1] = toPlane(pl, a), [a2, b2] = toPlane(pl, b);
    return [[a1, b1], [a2, b1], [a2, b2], [a1, b2]].map(q => fromPlane(pl, q));
  }
  function circlePts(c, r, n = 32) {
    const pl = drawing.plane, out = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; out.push(M.add(c, M.add(M.mul(pl.u, r * Math.cos(a)), M.mul(pl.w, r * Math.sin(a))))); }
    return out;
  }
  function drawClick(still) {
    if (!drawing) return;
    const { p } = drawPoint();
    if (!p) return;
    const pts = drawing.pts;
    if (drawing.kind === "line" || drawing.kind === "spline") {
      if (drawing.pressed && still && pts.length === 1) { drawing.pressed = false; return; }   // the first click
      drawing.pressed = false;
      // back at the first point: a line closes into a face, a curve into a loop
      if (pts.length >= 3 && sd(toScreen(p), toScreen(pts[0])) < 10) {
        if (drawing.kind === "line") finishDrawing(pts.slice());
        else finishCurve(pts.slice(), true, "smooth");
        return;
      }
      if (M.len(M.sub(p, pts[pts.length - 1])) > 1e-6) pts.push(p);
      if (drawing.make === "axis" && pts.length === 2) { const ab = pts.slice(); stopDrawing(); addAxis(ab[0], ab[1]); return; }
      drawMove();
      return;
    }
    // rectangle, circle: the first click (or the press) is the first point; a click, or the release
    // after a drag, the second
    if (drawing.pressed && still) { drawing.pressed = false; return; }
    if (M.len(M.sub(p, pts[0])) < 1e-6) return;
    finishDrawing(drawing.kind === "rect" ? rectCorners(pts[0], p) : circlePts(pts[0], M.len(M.sub(p, pts[0]))));
  }
  // an open line or a curve: a curve object (Enter, a double click, or back at the start for a loop)
  function finishCurve(pts, closed, type) {
    const d = drawing;
    if (d && d.make === "wall") { stopDrawing(); return makeSized("wall", pts, closed, d.plane); }
    stopDrawing();
    // a line drawn again along the edge of an empty place: the place is filled (SketchUp's way)
    if (type === "poly" && !closed && pts.length === 2 && fillGapsWhere((g, o, loc) => alongEdge(pts, g, o, loc))) return;
    // a line from edge to edge across the face it was drawn on: the face is cut in two
    if (type === "poly" && !closed && pts.length === 2 && d && d.plane.face && objById(d.plane.face.id)) { splitByLine(d.plane.face, pts); return; }
    const ring = [];
    for (const p of pts) if (!ring.length || M.len(M.sub(p, ring[ring.length - 1])) > 1e-6) ring.push(p);
    if (ring.length < 2) return;
    const before = snapshot();
    const b = M.bounds(ring), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4);
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, t(type === "poly" ? "shape_line" : "shape_curve")), color: dark ? "#8fb2ff" : "#1f4fd8",
      pos: c, rot: [0, 0, 0], mesh: null, made: "", type: SC.newId("t"), parent: home(), kind: "guide" };
    setCurve(o, { type, pts: ring.map(p => M.sub(p, c).map(r4)), closed: closed && ring.length > 2, seg: 8 });
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  async function splitByLine(face, pts) {
    const o = objById(face.id), loc = toLocal(o), before = snapshot();
    let r = null;
    try { r = await splitFaceByLine(o.mesh, face.fi, loc(pts[0]), loc(pts[1])); } catch { r = null; }
    // not from edge to edge: a guide line, as any line drawn
    if (!r || objById(face.id) !== o) { finishCurve(pts, false, "poly"); return; }
    o.mesh = { v: r.mesh.v.map(p => p.map(r4)), f: r.mesh.f };
    propagate(o);
    mode = "face"; emit("mode", mode);
    sel = r.faces.map(fi => ({ id: o.id, kind: "face", key: fi }));
    rebuildAll(); commit(before); emit("select", sel);
  }
  // the wall tool's options: its type (and so thickness) and which side of the line drawn it grows to
  let wallOpts = { type: "outer", thickness: WALL_TYPES.outer, justify: "axis" };
  function setWallOpts(o) {
    wallOpts = { ...wallOpts, ...o };
    if (o.type && WALL_TYPES[o.type]) wallOpts.thickness = WALL_TYPES[o.type];
    if (o.thickness != null && !o.type) wallOpts.type = Object.keys(WALL_TYPES).find(k => WALL_TYPES[k] === o.thickness) || "custom";
    if (drawing) drawMove();
    emit("wallopts", wallOpts);
  }
  // a click inside walls with the room tool: the room is the space the walls close (its net outline)
  async function roomByClick(p) {
    const d0 = drawing, st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    let r = null;
    try { await AR.ready(); r = await AR.roomAt(scene, [p[0], p[1]], st ? st.id : ""); } catch { r = null; }
    // only when the reader did not start dragging a rectangle meanwhile
    if (!r || drawing !== d0 || !drawing || drawing.pts.length !== 1 || (drawing.cur && M.len(M.sub(drawing.cur, p)) > step * 3 && !drawing.pressed)) return;
    stopDrawing();
    // the release of this click is not a click on what lies under it
    swallowClickUntil = performance.now() + 700;
    const z = st ? st.elevation || 0 : baseZ(), H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280;
    const b = M.bounds(r.outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const recipe = { type: "room", params: { outline: r.outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), height: H } };
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.room[opts.ui === "en" ? "en" : "tr"]), kind: "room", color: "#7fb4e6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe, seed: [r4(p[0]), r4(p[1])] };
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    emit("notice", "room_filled");
  }
  // a slab by a click inside walls: the building's outline there (to the walls' outer faces), its top at
  // the storey's level; a stair well above is cut later by the stair
  async function slabByClick(p) {
    const d0 = drawing, st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    let piece = null;
    try { await AR.ready(); piece = AR.grossOutline(scene, st ? st.id : "").find(q => AR.inPoly([p[0], p[1]], q.outline) && !(q.holes || []).some(h => AR.inPoly([p[0], p[1]], h))); } catch { piece = null; }
    if (!piece || drawing !== d0 || !drawing || drawing.pts.length !== 1 || (drawing.cur && M.len(M.sub(drawing.cur, p)) > step * 3 && !drawing.pressed)) return;
    stopDrawing();
    swallowClickUntil = performance.now() + 700;
    makeSlab(piece.outline, st);
  }
  // a slab over an outline (world x, y), its top at the storey's level (or the floor the reader is on)
  function slabObject(outline, st, T = WALL_T) {
    const z = st ? st.elevation || 0 : baseZ();
    const b = M.bounds(outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const recipe = { type: "slab", params: { outline: outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), thickness: T } };
    return { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.slab[opts.ui === "en" ? "en" : "tr"]), kind: "slab", color: "#c9c4bb",
      pos: [c[0], c[1], r4(z - T)], rot: [0, 0, 0], mesh: R.make(recipe), type: (scene.objects.find(x => x.kind === "slab" && x.recipe && x.recipe.params.thickness === T) || {}).type || SC.newId("t"), parent: st ? st.id : home(), made: "", recipe };
  }
  function makeSlab(outline, st, T = WALL_T) {
    const before = snapshot(), o = slabObject(outline, st, T);
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    emit("notice", "slab_filled");
    return o;
  }
  // ---------- the structure first: axes -> columns -> beams -> slab -> infill walls; foundations ----------
  // As a frame is built: columns on the grid, beams from column to column with their top at the slab's
  // top, the slab on the beams, and the walls laid last between the columns, under the beams.
  const BEAM = { width: 25, depth: 50 }, FOOT = { top: 100, thickness: 60 };
  const storeyHere = () => { const o = objById(inside); return o ? (o.kind === "storey" ? o : SC.storeyOf(scene, o)) : null; };
  const onStorey = (o, st) => ((SC.storeyOf(scene, o) || {}).id || "") === ((st || {}).id || "");
  const levelOf = (st) => (st ? st.elevation || 0 : 0), heightOf = (st) => (st ? st.height || 300 : 300);
  function worldXY(o, q) { const v = V([q[0], q[1], 0]).applyMatrix4(SC.matrixOf(o)); return [v.x, v.y]; }
  function beamObject(a, b, st, w = BEAM.width, d = BEAM.depth) {
    const top = levelOf(st) + heightOf(st), c = [r4((a[0] + b[0]) / 2), r4((a[1] + b[1]) / 2), r4(top)];
    const recipe = { type: "beam", params: { path: [[r4(a[0] - c[0]), r4(a[1] - c[1])], [r4(b[0] - c[0]), r4(b[1] - c[1])]], width: w, depth: d } };
    const twin = scene.objects.find(x => x.kind === "beam" && x.recipe && x.recipe.params.width === w && x.recipe.params.depth === d);
    return { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.beam[opts.ui === "en" ? "en" : "tr"]), kind: "beam", color: "#cfc9bf", pos: c, rot: [0, 0, 0],
      mesh: R.make(recipe), type: twin ? twin.type : SC.newId("t"), parent: st ? st.id : home(), made: "", recipe };
  }
  const beamsOf = (st) => scene.objects.filter(o => o.kind === "beam" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st)).map(o => ({ o, a: worldXY(o, o.recipe.params.path[0]), b: worldXY(o, o.recipe.params.path[1]), w: o.recipe.params.width, d: o.recipe.params.depth }));
  const columnsOf = (st) => scene.objects.filter(o => o.kind === "column" && !hiddenOf(o) && onStorey(o, st)).map(o => ({ o, c: [o.pos[0], o.pos[1]] }));
  // beams from column to column: two columns on one line (along x or y), nothing between them
  function placeBeams() {
    const st = storeyHere(), cols = columnsOf(st);
    if (cols.length < 2) return { err: "st_need_cols" };
    const have = beamsOf(st), same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
    const before = snapshot(), made = [];
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
      const a = cols[i].c, b = cols[j].c, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 50 || L > 1200 || (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1)) continue;
      if (cols.some((k, n) => n !== i && n !== j && P2.pointSegDist(k.c, a, b) < 1)) continue;
      if (have.some(h => (same(h.a, a) && same(h.b, b)) || (same(h.a, b) && same(h.b, a)))) continue;
      made.push(beamObject(a, b, st));
    }
    if (!made.length) return { err: "st_no_beams" };
    scene.objects.push(...made);
    fitWalls(st);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length };
  }
  // the slab on the beams: the outline of the frame, to the beams' outer faces, its top at their top
  function slabOnBeams() {
    const st = storeyHere(), bs = beamsOf(st);
    if (!bs.length) return { err: "st_need_beams" };
    const ol = P2.outlineOf(bs.map(b => ({ pts: [b.a, b.b], closed: false })), 1);
    if (!ol) return { err: "st_no_frame" };
    const w = Math.max(...bs.map(b => b.w)), out = P2.offset(ol, w / 2, true);
    const up = storeysUp().find(x => (x.elevation || 0) > levelOf(st) + 1);
    const before = snapshot(), o = slabObject(out, up || st);
    o.pos[2] = r4(levelOf(st) + heightOf(st) - WALL_T);
    scene.objects.push(o);
    sel = [{ id: o.id }]; mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: 1 };
  }
  // the walls laid last: under each beam, from column to column (the join stops them at the faces),
  // as high as the beam's underside; outer walls on the frame's outline, partitions inside it
  function infillWalls() {
    const st = storeyHere(), bs = beamsOf(st);
    if (!bs.length) return { err: "st_need_beams" };
    const ol = P2.outlineOf(bs.map(b => ({ pts: [b.a, b.b], closed: false })), 1) || [];
    const onOutline = (b) => ol.some((p, i) => { const q = ol[(i + 1) % ol.length]; return P2.pointSegDist(b.a, p, q) < 1 && P2.pointSegDist(b.b, p, q) < 1; });
    const walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && onStorey(o, st));
    const under = (b) => walls.some(wl => { const p = wl.recipe.params.path.map(q => worldXY(wl, q)); return p.some((x, i) => i + 1 < p.length && P2.pointSegDist([(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], x, p[i + 1]) < b.w / 2 + 1); });
    const before = snapshot(), made = [], lvl = levelOf(st);
    for (const b of bs) {
      if (under(b)) continue;
      const T = onOutline(b) ? WALL_TYPES.outer : WALL_TYPES.inner, H = r4(heightOf(st) - b.d);
      const c = [r4((b.a[0] + b.b[0]) / 2), r4((b.a[1] + b.b[1]) / 2), r4(lvl)];
      const recipe = { type: "wall", params: { path: [[r4(b.a[0] - c[0]), r4(b.a[1] - c[1])], [r4(b.b[0] - c[0]), r4(b.b[1] - c[1])]], closed: false, thickness: T, height: H } };
      const type = (scene.objects.concat(made).find(x => x.kind === "wall" && x.recipe && x.recipe.params.thickness === T) || {}).type || SC.newId("t");
      made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), KINDS.wall[opts.ui === "en" ? "en" : "tr"]), kind: "wall", color: "#e8e1d6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), parent: st ? st.id : home(), made: "", recipe, type });
    }
    if (!made.length) return { err: "st_walls_there" };
    scene.objects.push(...made);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length };
  }
  // walls under a beam stand up to its underside (a wall is laid after the frame is cast)
  function fitWalls(st) {
    const bs = beamsOf(st);
    if (!bs.length) return;
    for (const o of scene.objects) {
      if (o.kind !== "wall" || !R.isSized(o.recipe) || !onStorey(o, st)) continue;
      const p = o.recipe.params.path.map(q => worldXY(o, q)), segs = p.slice(0, o.recipe.params.closed ? p.length : p.length - 1).map((a, i) => [a, p[(i + 1) % p.length]]);
      // every piece of the wall runs under a beam -> the lowest underside over it
      let low = Infinity;
      const all = segs.every(([a, b]) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hit = bs.filter(x => P2.pointSegDist(m, x.a, x.b) < x.w / 2 + o.recipe.params.thickness / 2 + 1); hit.forEach(x => { low = Math.min(low, x.o.pos[2] - x.d); }); return hit.length; });
      if (!all || !Number.isFinite(low)) continue;
      const H = r4(low - floorOf(o));
      if (H > 1 && Math.abs(H - o.recipe.params.height) > 0.5) { o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: H } }; o.mesh = R.make(o.recipe); o.cut = []; }
    }
  }
  // foundations under the lowest storey, their top 1 m under its floor: "pad" (tekil) under each column,
  // "strip" (sürekli) under the walls, "raft" (radye) under the whole building; the columns go down to them
  function foundations(kind) {
    const st = storeysUp()[0] || null, lvl = levelOf(st), top = lvl - FOOT.top, T = FOOT.thickness;
    const cols = columnsOf(st), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st));
    const outlines = [];
    if (kind === "pad") {
      if (!cols.length) return { err: "st_need_cols" };
      for (const c of cols) { const p = c.o.recipe ? c.o.recipe.params : {}, h = Math.max(p.width || 30, p.depth || 30) / 2 + 60; outlines.push([[c.c[0] - h, c.c[1] - h], [c.c[0] + h, c.c[1] - h], [c.c[0] + h, c.c[1] + h], [c.c[0] - h, c.c[1] + h]]); }
    } else if (kind === "strip") {
      if (!walls.length) return { err: "st_need_walls" };
      for (const o of walls) for (const ring of R.wallFootprint({ ...o.recipe.params, thickness: o.recipe.params.thickness + 60, justify: o.recipe.params.justify })) outlines.push(ring.map(q => worldXY(o, q)));
    } else {
      let g = [];
      try { g = AR.grossOutline(scene, st ? st.id : ""); } catch { g = []; }
      if (!g.length) return { err: "st_need_walls" };
      for (const q of g) outlines.push(P2.offset(q.outline, 50, true));
    }
    const before = snapshot(), made = [];
    const strips = kind === "strip";
    // a strip under a ring of walls is one ring (outer and inner outline), not two plates
    const groups = strips ? walls.map(o => R.wallFootprint({ ...o.recipe.params, thickness: o.recipe.params.thickness + 60 }).map(r => r.map(q => worldXY(o, q)))) : outlines.map(o => [o]);
    for (const loops of groups) {
      const b = M.bounds(loops[0].map(q => [q[0], q[1], 0])), c = [r4((b.lo[0] + b.hi[0]) / 2), r4((b.lo[1] + b.hi[1]) / 2), r4(top)];
      const loc = loops.map(l => l.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]));
      const recipe = { type: "footing", params: { outline: loc[0], thickness: T } };
      const mesh = loc.length > 1 ? (() => { const v = [], f = [[]]; loc.forEach((l, k) => { const ring = k === 0 ? P2.ccw(l) : P2.ccw(l).reverse(); f[0].push(ring.map(([x, y]) => { v.push([x, y, -T]); return v.length - 1; })); }); return M.pushPull({ v, f }, 0, T).mesh; })() : R.make(recipe);
      const o = { id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), t("found_" + kind)), kind: "foundation", color: "#b9b2a6", pos: c, rot: [0, 0, 0], mesh, type: SC.newId("t"), parent: st ? st.id : home(), made: "" };
      if (loc.length === 1) o.recipe = recipe;
      made.push(o);
    }
    // the columns of the lowest storey start on the foundation (the starter bars, filiz, tie them)
    for (const c of cols) { const o = c.o; if (o.recipe && Math.abs(o.pos[2] - lvl) < 1) { o.pos = [o.pos[0], o.pos[1], r4(top)]; o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: r4(o.recipe.params.height + FOOT.top) } }; o.mesh = R.make(o.recipe); } }
    scene.objects.push(...made);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length };
  }
  // the structure for walls drawn first: columns at the corners, at the T's and along long walls (every
  // 5 m at most), beams along the walls from column to column; the walls become infill under them
  function suggestStructure() {
    const st = storeyHere(), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st));
    if (!walls.length) return { err: "st_need_walls" };
    // each wall's axis (its centre line, whatever side it was drawn on)
    const axes = walls.map(o => {
      const p = o.recipe.params, path = p.path.map(q => worldXY(o, q)), [l, r] = R.wallSides(p), mid = (l - r) / 2;
      let ax = path;
      if (Math.abs(mid) > 1e-6) { const d = p.closed ? (P2.signedArea(path) > 0 ? -mid : mid) : mid; ax = P2.offset(path, d, !!p.closed); }
      return { o, ax, closed: !!p.closed, T: p.thickness };
    });
    const segs = axes.flatMap(a => a.ax.slice(0, a.closed ? a.ax.length : a.ax.length - 1).map((p, i) => ({ a: p, b: a.ax[(i + 1) % a.ax.length], T: a.T })));
    const nodes = [];
    const add = (p) => { if (!nodes.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)) nodes.push(p); };
    // the columns of the storey below go on up (a column stands on a column); those near this storey's
    // walls first, so the walls' columns snap to them
    const below = storeysUp().filter(x => (x.elevation || 0) < levelOf(st) - 1).pop();
    if (below) for (const c of columnsOf(below)) add(c.c);
    // a T first: an end of one wall on the middle of another gets its column on the other's axis
    for (const g of segs) for (const e of [g.a, g.b]) for (const h of segs) {
      if (h === g || Math.hypot(e[0] - h.a[0], e[1] - h.a[1]) < 1 || Math.hypot(e[0] - h.b[0], e[1] - h.b[1]) < 1) continue;
      const f = P2.perpFoot(e, h.a, h.b); if (f && P2.pointSegDist(e, h.a, h.b) < h.T / 2 + g.T / 2 + 1 && P2.pointSegDist(f, h.a, h.b) < 1) add(f);
    }
    for (const g of segs) { add(g.a); add(g.b); }
    // on an axis piece: a node within its wall's band (a T's column sits on the other wall's axis)
    const onSeg = (p, g) => P2.pointSegDist(p, g.a, g.b) < Math.max(g.T / 2, 15) + 1;
    // long walls: columns at most 5 m apart
    for (const g of segs) {
      const on = nodes.filter(p => onSeg(p, g)).map(p => ({ p, t: Math.hypot(p[0] - g.a[0], p[1] - g.a[1]) })).sort((x, y) => x.t - y.t);
      for (let i = 0; i + 1 < on.length; i++) { const L = on[i + 1].t - on[i].t, n = Math.ceil(L / 500); for (let k = 1; k < n; k++) { const u = (on[i].t + L * k / n) / Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]); add([g.a[0] + (g.b[0] - g.a[0]) * u, g.a[1] + (g.b[1] - g.a[1]) * u]); } }
    }
    const before = snapshot(), made = [], lvl = levelOf(st), H = Math.max(WALL_T, heightOf(st) - WALL_T), have = columnsOf(st);
    const cw = Math.max(30, ...segs.map(g => g.T));
    const twin = scene.objects.find(o => o.kind === "column" && o.recipe && o.recipe.params.width === cw && o.recipe.params.depth === cw);
    const colType = twin ? twin.type : SC.newId("t");
    for (const p of nodes) {
      if (have.some(c => Math.hypot(c.c[0] - p[0], c.c[1] - p[1]) < 20)) continue;
      const recipe = { type: "column", params: { width: cw, depth: cw, height: H } };
      made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), KINDS.column[opts.ui === "en" ? "en" : "tr"]), kind: "column", color: "#d9d4cb", pos: [r4(p[0]), r4(p[1]), r4(lvl)], rot: [0, 0, 0], mesh: R.make(recipe), type: colType, parent: st ? st.id : home(), made: "", recipe });
    }
    // beams along each axis piece, between the columns on it
    for (const g of segs) {
      const on = nodes.filter(p => onSeg(p, g)).map(p => ({ p, t: Math.hypot(p[0] - g.a[0], p[1] - g.a[1]) })).sort((x, y) => x.t - y.t);
      for (let i = 0; i + 1 < on.length; i++) if (on[i + 1].t - on[i].t > 1) made.push(beamObject(on[i].p, on[i + 1].p, st, Math.max(BEAM.width, Math.min(g.T, 30))));
    }
    scene.objects.push(...made);
    fitWalls(st);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { columns: made.filter(o => o.kind === "column").length, beams: made.filter(o => o.kind === "beam").length };
  }
  // a grid line (aks): a named guide line; along x it is numbered (1, 2...), along y lettered (A, B...)
  function addAxis(a, b) {
    const d = M.sub(b, a);
    if (M.len(d) < 1e-6) return;
    const alongX = Math.abs(d[0]) >= Math.abs(d[1]), mine = (scene.guides || []).filter(g => g.name && (/^\d+$/.test(g.name) === alongX));
    const name = alongX ? String(mine.length + 1) : String.fromCharCode(65 + (mine.length % 26)) + (mine.length >= 26 ? Math.floor(mine.length / 26) : "");
    const before = snapshot();
    scene.guides = [...(scene.guides || []), { p: a.map(r4), d: M.norm(d), name, end: b.map(r4) }];
    drawGuides(); commit(before); invalidate();
    emit("status", { hint: "axis" });
  }
  // a plot (parsel): a flat outline on the ground with its zoning figures (setbacks, TAKS, KAKS, Hmax)
  // a recipe's figures that change no shape (a plot's setbacks and limits)
  function setRecipeParams(id, changes) {
    const o = objById(id);
    if (!o || !o.recipe) return;
    const before = snapshot();
    o.recipe = { ...o.recipe, params: { ...o.recipe.params, ...changes } };
    commit(before); emit("select", sel);
  }
  function makeParcel(poly, plane) {
    const z = plane.o[2], b = M.bounds(poly), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    let loc = poly.map(p => [r4(p[0] - c[0]), r4(p[1] - c[1])]);
    if (R.polyArea(loc) < 1e-6) return;
    const ar = loc.reduce((s, a, i) => { const q = loc[(i + 1) % loc.length]; return s + a[0] * q[1] - q[0] * a[1]; }, 0);
    if (ar < 0) loc = loc.reverse();
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.parcel ? KINDS.parcel[opts.ui === "en" ? "en" : "tr"] : "Parsel"), kind: "parcel", color: "#c8d8a8",
      pos: c, rot: [0, 0, 0], mesh: { v: loc.map(([x, y]) => [x, y, 0]), f: [[loc.map((_, i) => i)]] }, type: SC.newId("t"), parent: "", made: "",
      recipe: { type: "parcel", params: { outline: loc, front: 500, side: 300, rear: 300, taks: 0.3, kaks: 0.9, hmax: 950, frontEdge: 0 } } };
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // a column (kolon) where the reader clicked: on the storey's floor, as high as the storey (under the slab above)
  function placeColumn() {
    const z = baseZ(), s = snapPoint(null, z);
    let p = s && s.kind !== "face" ? s.p : null;
    if (!p) { const g = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), g)) return; p = g.toArray(); if (snapOn && !altDown) p = [Math.round(p[0] / step) * step, Math.round(p[1] / step) * step, z]; }
    const st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    const H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280;
    const recipe = { type: "column", params: { width: 30, depth: 30, height: H } };
    const before = snapshot(), twin = scene.objects.find(o => o.kind === "column" && o.recipe && o.recipe.params.width === 30 && o.recipe.params.depth === 30);
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.column[opts.ui === "en" ? "en" : "tr"]), kind: "column", color: "#d9d4cb",
      pos: [r4(p[0]), r4(p[1]), r4(z)], rot: [0, 0, 0], mesh: R.make(recipe), type: twin ? twin.type : SC.newId("t"), parent: home(), made: "", recipe };
    scene.objects.push(o);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // An open wall's end that stops short of another wall (a few cm, as drawing by eye leaves it) runs on
  // into it, so that the T join closes and rooms see the partition. pts: world points; T: its thickness.
  function meetWalls(pts, T, exclude) {
    if (pts.length < 2) return pts;
    const z = pts[0][2], here = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    const segs = [];
    for (const o of scene.objects) {
      if (o.kind !== "wall" || !R.isSized(o.recipe) || hiddenOf(o) || (exclude && exclude.has(o.id))) continue;
      if (((SC.storeyOf(scene, o) || {}).id || null) !== ((here || {}).id || null)) continue;
      const p = o.recipe.params, Mw = SC.matrixOf(o), w = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
      const path = p.path.map(w), [a, b] = R.wallSides(p), n = path.length;
      for (let i = 0; i < (p.closed ? n : n - 1); i++) segs.push({ S0: path[i], S1: path[(i + 1) % n], a, b });
    }
    const out = pts.map(q => q.slice());
    for (const last of [false, true]) {
      const k = last ? out.length - 1 : 0, E = out[k], P = out[last ? k - 1 : 1];
      let u = [E[0] - P[0], E[1] - P[1]]; const l = Math.hypot(u[0], u[1]); if (l < 1e-6) continue; u = [u[0] / l, u[1] / l];
      let best = null;
      for (const g of segs) {
        const dx = g.S1[0] - g.S0[0], dy = g.S1[1] - g.S0[1], L = Math.hypot(dx, dy); if (L < 1e-6) continue;
        const d = [dx / L, dy / L], N = [-d[1], d[0]], side = (E[0] - g.S0[0]) * N[0] + (E[1] - g.S0[1]) * N[1];
        if (side <= g.a + 0.5 && side >= -g.b - 0.5) continue;           // already in it: the join trims it
        const k2 = u[0] * N[0] + u[1] * N[1]; if (Math.abs(k2) < 0.2) continue;
        const mid = (g.a - g.b) / 2, s2 = (mid - side) / k2;              // along u, to the other wall's middle
        const gap = Math.abs(side - (side > mid ? g.a : -g.b)) ;         // how far short of its face
        if (s2 <= 0 || gap > Math.max(15, T)) continue;
        const H = [E[0] + u[0] * s2, E[1] + u[1] * s2], along = (H[0] - g.S0[0]) * d[0] + (H[1] - g.S0[1]) * d[1];
        if (along < -T || along > L + T) continue;
        if (!best || s2 < best.s) best = { s: s2, H };
      }
      if (best) out[k] = [r4(best.H[0]), r4(best.H[1]), z];
    }
    return out;
  }
  // The side a wall drawn on the edge of a slab or a flat outline must grow to, to stay on it: "left"
  // (the path is the wall's left face, the wall to its right) or "right"; null when the path does not
  // run along such an edge. pts: world points on the level.
  function edgeSide(pts, closed, T) {
    if (pts.length < 2) return null;
    const z = pts[0][2], tol = Math.max(1, step / 2);
    const outlines = [];
    for (const o of scene.objects) {
      if (hiddenOf(o)) continue;
      const Mw = SC.matrixOf(o), w = (q) => { const v = V([q[0], q[1], q[2] || 0]).applyMatrix4(Mw); return [v.x, v.y, v.z]; };
      // a slab, sized or one a stair well made free (its sizes kept in wasSized)
      const sr = o.kind === "slab" ? (o.recipe && o.recipe.type === "slab" ? o.recipe : o.wasSized && o.wasSized.type === "slab" ? o.wasSized : null) : null;
      if (sr) {
        const top = o.pos[2] + (sr.params.thickness || WALL_T);
        if (Math.abs(top - z) < 1) outlines.push(sr.params.outline.map(q => w([q[0], q[1], 0])));
      } else if (o.kind === "shape" && flatMesh(o.mesh) && Math.abs(M.faceNormal(o.mesh, 0)[2]) > 0.99) {
        const loop = o.mesh.f[0][0].map(i => w(o.mesh.v[i]));
        if (Math.abs(loop[0][2] - z) < 1) outlines.push(loop);
      }
    }
    const onSeg = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], L2 = d[0] * d[0] + d[1] * d[1]; if (L2 < 1e-9) return false;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2)); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t) <= tol; };
    for (const ol of outlines) {
      const on = (p) => ol.some((a, i) => onSeg(p, a, ol[(i + 1) % ol.length]));
      if (!pts.every(on)) continue;
      // the middle of the first piece, a little to its right: inside the outline -> the wall goes right
      const a = pts[0], b = pts[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
      const r = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], m = [(a[0] + b[0]) / 2 + r[0] * T / 2, (a[1] + b[1]) / 2 + r[1] * T / 2];
      return M.inPoly(m, ol.map(q => [q[0], q[1]])) ? "left" : "right";
    }
    return null;
  }
  // ---------- the 2D kit: offset, trim, extend, fillet on drawn lines ----------
  // A drawing's lines are loose edges of a flat object (a line drawn with Çizgi becomes such when it is
  // first edited). Every visible drawing gives plan segments {id, k (edge), a, b, z}.
  let draft = null;        // {A: segment} the first line picked (fillet), {chain, seg} (offset)
  let filletR = 0;
  const isDrawing = (o) => o && !hiddenOf(o) && o.kind === "guide" && ((o.curve && o.curve.type === "poly") || (!o.mesh.f.length && o.mesh.e && o.mesh.e.length));
  function asEdges(o) {
    if (!o.curve) return;
    const pts = o.curve.pts, e = [];
    for (let i = 0; i + 1 < pts.length; i++) e.push([i, i + 1]);
    if (o.curve.closed && pts.length > 2) e.push([pts.length - 1, 0]);
    o.mesh = { v: pts.map(p => [p[0], p[1], p[2] || 0]), f: [], e };
    delete o.curve;
  }
  function draftSegs(withShapes) {
    const out = [];
    for (const o of scene.objects) {
      const flat = withShapes && o.kind === "shape" && !hiddenOf(o) && flatMesh(o.mesh);
      if (!isDrawing(o) && !flat) continue;
      const Mw = SC.matrixOf(o), w = (q) => { const v = V(q).applyMatrix4(Mw); return [v.x, v.y, v.z]; };
      if (o.curve) { const P = o.curve.pts.map(w); for (let i = 0; i + 1 < P.length; i++) out.push({ id: o.id, k: i, a: P[i], b: P[i + 1] }); if (o.curve.closed && P.length > 2) out.push({ id: o.id, k: P.length - 1, a: P[P.length - 1], b: P[0] }); continue; }
      if (flat) { for (const e of M.edges(o.mesh)) out.push({ id: o.id, k: -1, a: w(o.mesh.v[e.a]), b: w(o.mesh.v[e.b]), ro: true }); continue; }
      o.mesh.e.forEach(([i, j], k) => out.push({ id: o.id, k, a: w(o.mesh.v[i]), b: w(o.mesh.v[j]) }));
    }
    return out;
  }
  function nearSeg(segs) {
    let best = null;
    for (const g of segs) { const d = segScreen(g.a, g.b); if (d.d < 10 && (!best || d.d < best.d)) best = { ...g, d: d.d, t: d.t }; }
    return best;
  }
  // the pointer on the level of a segment
  function pointerOn(z) { const g = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), g) ? [g.x, g.y] : null; }
  const xy = (p) => [p[0], p[1]];
  // the local point of a world plan point on o's level
  function planLocal(o, p, z) { const v = V([p[0], p[1], z]).applyMatrix4(SC.matrixOf(o).invert()); return [r4(v.x), r4(v.y), r4(v.z)]; }
  // replace edge k of o by plan segments (world), each with new points
  function setEdges(o, k, pieces, z) {
    asEdges(o);
    const m = { v: o.mesh.v.map(q => q.slice()), f: [], e: o.mesh.e.filter((_, i) => i !== k) };
    for (const pc of pieces) { const i = m.v.length; m.v.push(planLocal(o, pc.a, z), planLocal(o, pc.b, z)); m.e.push([i, i + 1]); }
    o.mesh = M.compact(m);
  }
  function offsetChain(g) {
    // the chain of the object's lines through this segment (a polyline, or a shape's outline)
    const own = draftSegs(true).filter(x => x.id === g.id);
    const chs = P2.chains(own.map(x => ({ pts: [xy(x.a), xy(x.b)], closed: false })), Math.max(0.5, step / 10));
    const mid = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2];
    return chs.find(c => c.pts.some((p, i) => { const q = c.pts[(i + 1) % c.pts.length]; return (i + 1 < c.pts.length || c.closed) && P2.pointSegDist(mid, p, q) < 0.5; })) || { pts: [xy(g.a), xy(g.b)], closed: false };
  }
  // the distance from a chain to the pointer, signed: + to the left of its first piece (outward for a ring)
  function offsetDist(chain, p) {
    let best = null;
    const n = chain.pts.length;
    for (let i = 0; i < (chain.closed ? n : n - 1); i++) {
      const a = chain.pts[i], b = chain.pts[(i + 1) % n], d = P2.pointSegDist(p, a, b);
      if (!best || d < best.d) { const side = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); best = { d, s: side >= 0 ? 1 : -1 }; }
    }
    if (!best) return 0;
    // for a ring P2.offset counts + outward whatever the direction: outward is where the pointer is outside
    if (chain.closed) return M.inPoly(p, chain.pts) ? -best.d : best.d;
    return best.s * best.d;
  }
  function draftHover() {
    const segs = draftSegs(tool === "offset"), g = nearSeg(segs), out = [];
    const z = g ? g.a[2] : baseZ(), p = pointerOn(z);
    if (tool === "offset" && draft && draft.chain && p) {
      const d = snapLen(offsetDist(draft.chain, p)), q = P2.offset(draft.chain.pts, d, draft.chain.closed);
      for (let i = 0; i + 1 < q.length; i++) out.push(q[i][0], q[i][1], draft.z, q[i + 1][0], q[i + 1][1], draft.z);
      if (draft.chain.closed && q.length > 2) out.push(q[q.length - 1][0], q[q.length - 1][1], draft.z, q[0][0], q[0][1], draft.z);
      emit("value", { value: Math.abs(d) });
    }
    if (g) out.push(...g.a, ...g.b);
    if (draft && draft.A) out.push(...draft.A.a, ...draft.A.b);
    setSegs(sketch, out); invalidate();
  }
  function draftClick() {
    const before = snapshot();
    if (tool === "offset") {
      if (!draft || !draft.chain) {
        const g = nearSeg(draftSegs(true));
        if (!g) { emit("notice", "draft_pick"); return; }
        draft = { chain: offsetChain(g), z: g.a[2] }; emit("status", { hint: "offset2" }); return;
      }
      const p = pointerOn(draft.z); if (!p) return;
      return offsetMake(snapLen(offsetDist(draft.chain, p)), before);
    }
    const segs = draftSegs(false), g = nearSeg(segs);
    if (!g) { emit("notice", "draft_pick"); return; }
    const o = objById(g.id), z = g.a[2], p = pointerOn(z);
    if (tool === "trim") {
      const cut = draftSegs(true).filter(x => !(x.id === g.id && x.k === g.k)).map(x => ({ a: xy(x.a), b: xy(x.b) }));
      const kept = P2.trimAt({ a: xy(g.a), b: xy(g.b) }, cut, p || xy(g.a));
      if (kept.length === 1 && Math.hypot(kept[0].a[0] - g.a[0], kept[0].a[1] - g.a[1]) < 1e-6 && Math.hypot(kept[0].b[0] - g.b[0], kept[0].b[1] - g.b[1]) < 1e-6) return;
      setEdges(o, g.k, kept, z);
      if (!o.mesh.e || !o.mesh.e.length) scene.objects = scene.objects.filter(x => x !== o);
    } else if (tool === "extend") {
      // the end nearer the pointer runs on to the nearest line (or a wall's face) ahead of it
      const far = g.t > 0.5, seg = far ? { a: xy(g.a), b: xy(g.b) } : { a: xy(g.b), b: xy(g.a) };
      const tg = draftSegs(true).filter(x => !(x.id === g.id && x.k === g.k)).map(x => ({ a: xy(x.a), b: xy(x.b) })).concat(wallFaceSegs(z));
      const nb = P2.extendTo(seg, tg);
      if (!nb) { emit("notice", "draft_noend"); return; }
      setEdges(o, g.k, [far ? { a: xy(g.a), b: nb } : { a: nb, b: xy(g.b) }], z);
    } else if (tool === "fillet") {
      if (!draft || !draft.A) { draft = { A: g }; emit("status", { hint: "fillet2" }); return; }
      const A = draft.A; draft = null;
      if (A.id === g.id && A.k === g.k) return;
      const r = P2.fillet({ a: xy(A.a), b: xy(A.b) }, { a: xy(g.a), b: xy(g.b) }, filletR);
      if (!r) { emit("notice", "draft_nofillet"); emit("status", { hint: "fillet" }); return; }
      const oA = objById(A.id), arc = [];
      for (let i = 0; i + 1 < (r.arc || []).length; i++) arc.push({ a: r.arc[i], b: r.arc[i + 1] });
      if (A.id === g.id) {
        // both in one object: replace the higher edge index first, so the lower one stays where it is
        const [hi, lo] = A.k > g.k ? [[A.k, [r.a, ...arc]], [g.k, [r.b]]] : [[g.k, [r.b]], [A.k, [r.a, ...arc]]];
        setEdges(oA, hi[0], hi[1], z); setEdges(oA, lo[0], lo[1], z);
      } else { setEdges(oA, A.k, [r.a, ...arc], z); setEdges(o, g.k, [r.b], z); }
      emit("status", { hint: "fillet" });
    }
    rebuildAll(); commit(before); draftHover();
  }
  function offsetMake(d, before) {
    if (!draft || !draft.chain || !d) return "bad";
    const q = P2.offset(draft.chain.pts, d, draft.chain.closed);
    if (q.length < 2) return "bad";
    const z = draft.z, b = M.bounds(q.map(p => [p[0], p[1], z])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const e = []; for (let i = 0; i + 1 < q.length; i++) e.push([i, i + 1]); if (draft.chain.closed && q.length > 2) e.push([q.length - 1, 0]);
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, t("shape_line")), kind: "guide", color: dark ? "#8fb2ff" : "#1f4fd8",
      pos: c, rot: [0, 0, 0], mesh: { v: q.map(p => [r4(p[0] - c[0]), r4(p[1] - c[1]), 0]), f: [], e }, type: SC.newId("t"), parent: home(), made: "" };
    scene.objects.push(o);
    draft = null; setSegs(sketch, []);
    rebuildAll(); commit(before || snapshot());
    emit("status", { hint: "offset" });
    return "";
  }
  // the faces of the walls on a level, as plan segments (extend runs a line on to them)
  function wallFaceSegs(z) {
    const out = [];
    for (const o of scene.objects) {
      if (o.kind !== "wall" || !R.isSized(o.recipe) || hiddenOf(o) || Math.abs(floorOf(o) - z) > 1) continue;
      const Mw = SC.matrixOf(o);
      for (const ring of R.wallFootprint(o.recipe.params)) { const P = ring.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }); P.forEach((a, i) => out.push({ a, b: P[(i + 1) % P.length] })); }
    }
    return out;
  }
  // ---------- starting from what one has: an imported plan, a picture under the model ----------
  // A DXF read by dxf.js: one drawing object per layer (its lines as loose edges), moved so that the
  // drawing's middle is at the origin (a site's coordinates can be far away), on the reader's floor.
  function importDrawing(res, name) {
    if (!res || !res.polylines || !res.polylines.length) return { err: "dxf_empty" };
    const b = res.bounds, cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2, z = baseZ();
    const byLayer = new Map();
    for (const pl of res.polylines) { if (pl.off) continue; (byLayer.get(pl.layer) || byLayer.set(pl.layer, []).get(pl.layer)).push(pl); }
    const before = snapshot(), made = [], hues = ["#1f4fd8", "#c2410c", "#15803d", "#7c3aed", "#b91c1c", "#0e7490", "#a16207"];
    let i = 0;
    for (const [layer, pls] of byLayer) {
      const v = [], e = [];
      for (const pl of pls) {
        const base = v.length;
        pl.pts.forEach(q => v.push([r4(q[0] - cx), r4(q[1] - cy), 0]));
        for (let k = 0; k + 1 < pl.pts.length; k++) e.push([base + k, base + k + 1]);
        if (pl.closed && pl.pts.length > 2) e.push([base + pl.pts.length - 1, base]);
      }
      if (!e.length) continue;
      made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), (name ? name + " · " : "") + layer), kind: "guide", color: dark ? "#8fb2ff" : hues[i++ % hues.length],
        pos: [0, 0, z], rot: [0, 0, 0], mesh: { v, f: [], e }, type: SC.newId("t"), parent: home(), made: "" });
    }
    if (!made.length) return { err: "dxf_empty" };
    scene.objects.push(...made);
    mode = "object"; emit("mode", mode);
    sel = made.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel); frameAll();
    return { made: made.length };
  }
  // A picture under the model (a scan, a site plan): w x h in the scene, its middle at the origin, just
  // under the reader's floor. Its real size comes from two points and a typed length (underlayScale).
  function addUnderlay(image, pxW, pxH, name) {
    const W = { mm: 20000, cm: 2000, m: 2000 }[U.unitOf(scene.unit)] || 2000, H = W * (pxH / pxW || 1), z = baseZ() - 1;
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, name || t("kind_underlay")), kind: "underlay", color: "#ffffff", image, opacity: 0.6,
      pos: [0, 0, r4(z)], rot: [0, 0, 0], mesh: { v: [[-W / 2, -H / 2, 0], [W / 2, -H / 2, 0], [W / 2, H / 2, 0], [-W / 2, H / 2, 0]], f: [[[0, 1, 2, 3]]] }, type: SC.newId("t"), parent: "", made: "" };
    scene.objects.unshift(o);
    sel = [{ id: o.id }]; mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    setView("top"); frameAll();
    underlayScale(o.id);
    return o;
  }
  // the underlay's scale: the reader clicks two points whose distance they know, then types it
  let uscale = null;   // {id}
  function underlayScale(id) {
    if (!objById(id)) return;
    uscale = { id };
    api.setTool("measure");
    emit("status", { hint: "uscale" });
  }
  function applyUnderlayScale(d) {
    const o = uscale && objById(uscale.id);
    if (!o || !measure || !measure.b) return "bad";
    const got = M.len(M.sub(measure.b, measure.a));
    if (!(got > 1e-6) || !(d > 0)) return "bad";
    const f = d / got, a = measure.a, before = snapshot();
    o.mesh = { ...o.mesh, v: o.mesh.v.map(q => q.map(x => r4(x * f))) };
    o.pos = [r4(a[0] + (o.pos[0] - a[0]) * f), r4(a[1] + (o.pos[1] - a[1]) * f), o.pos[2]];
    uscale = null; measure = null; guide.visible = false; mlabel.hidden = true;
    rebuildAll(); commit(before); frameAll();
    emit("notice", "uscaled");
    api.setTool("select");
    return "";
  }
  // ---------- "Çizimden yap": walls, a slab or a room from a drawing ----------
  // The selected drawings (lines, flat outlines, an imported plan) seen as plan segments on their level.
  function drawnSegments() {
    const ids = [...new Set(sel.map(x => x.id))].filter(id => { const o = objById(id); return o && o.kind !== "underlay" && (o.curve || flatMesh(o.mesh) || (!o.mesh.f.length && o.mesh.e && o.mesh.e.length)); });
    const segs = [];
    let z = null;
    for (const id of ids) {
      const it = items.get(id), wv = worldV(id);
      if (!it) continue;
      for (const e of it.hard) { const a = wv[e.a], b = wv[e.b]; segs.push({ a: [a[0], a[1]], b: [b[0], b[1]] }); z = z == null ? Math.min(a[2], b[2]) : Math.min(z, a[2], b[2]); }
      if (!it.hard.length && wv.length > 1) for (let i = 0; i + 1 < wv.length; i++) segs.push({ a: [wv[i][0], wv[i][1]], b: [wv[i + 1][0], wv[i + 1][1]] });
    }
    return { ids, segs, z };
  }
  // kind: "wall_in" | "wall_axis" | "wall_out" | "slab" | "room" -> {made, openings} | {err}
  function fromDrawing(kind) {
    const { ids, segs, z } = drawnSegments();
    if (!segs.length) return { err: "fd_none" };
    const polys = P2.chains(segs.map(g => ({ pts: [g.a, g.b], closed: false })), Math.max(0.5, step / 10));
    const st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    const lvl = z != null ? z : baseZ(), H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280;
    const before = snapshot(), made = [];
    let openings = 0;
    if (kind === "slab" || kind === "room") {
      const ol = P2.outlineOf(polys);
      if (!ol || ol.length < 3) return { err: "fd_closed" };
      if (kind === "slab") {
        const o = slabObject(ol, st); o.pos[2] = r4(lvl - WALL_T); made.push(o);
      } else {
        const b = M.bounds(ol.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, lvl].map(r4);
        const recipe = { type: "room", params: { outline: ol.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), height: H } };
        made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.room[opts.ui === "en" ? "en" : "tr"]), kind: "room", color: "#7fb4e6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe });
      }
    } else {
      // double lines (the gap is the thickness) first; else single lines grown to a side
      const dbl = P2.wallsFromDoubleLines(polys, { min: 5, max: 60, tol: Math.max(0.5, step / 10) });
      const side = kind === "wall_in" ? "inside" : kind === "wall_out" ? "outside" : "center";
      const walls = dbl.walls.length ? dbl.walls : P2.wallsFromLines(polys, { thickness: wallOpts.thickness, side, tol: Math.max(2, step) });
      if (!walls.length) return { err: "fd_none" };
      const types = new Map();
      walls.forEach((w, wi) => {
        if (!w.path || w.path.length < 2) return;
        const T = r4(w.thickness), b = M.bounds(w.path.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, lvl].map(r4);
        const recipe = { type: "wall", params: { path: w.path.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), closed: !!w.closed && w.path.length > 2, thickness: T, height: H } };
        const type = types.get(T) || (scene.objects.find(x => x.kind === "wall" && x.recipe && x.recipe.params.thickness === T) || {}).type || SC.newId("t");
        types.set(T, type);
        const o = { id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), KINDS.wall[opts.ui === "en" ? "en" : "tr"]), kind: "wall", color: "#e8e1d6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), parent: home(), made: "", recipe, type };
        made.push(o);
        // the breaks in a double-line drawing: a door or a window in this wall
        for (const op of dbl.openings || []) {
          if (op.wall !== wi) continue;
          const isDoor = op.kind !== "window", d = op.dir || [1, 0], n = [-d[1], d[0], 0];
          const rot = Math.atan2(n[0], -n[1]) * 180 / Math.PI, params = { width: r4(op.width), depth: T };
          const p0 = L.paramsOf(isDoor ? "door" : "window", params), bottom = lvl + (isDoor ? 0 : p0.sill);
          const parts = itemObjects(isDoor ? "door" : "window", params, [op.at[0], op.at[1], bottom], rot);
          parts[0].host = o.id; parts[0].parent = o.parent || "";
          for (const x of parts.slice(1)) x.parent = parts[0].id;
          made.push(...parts); openings++;
        }
      });
    }
    if (!made.length) return { err: "fd_none" };
    scene.objects.push(...made);
    // the drawing stays, hidden (a reference under the model, shown again from the tree)
    for (const id of ids) { const o = objById(id); if (o) o.hidden = true; }
    mode = "object"; emit("mode", mode);
    sel = made.filter(o => o.kind === "wall" || o.kind === "slab" || o.kind === "room").map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel);
    const nw = made.filter(o => o.kind === "wall").length;
    emit("notice", kind === "slab" ? "slab_filled" : kind === "room" ? "room_filled" : (openings ? t("fd_walls_open").replace("{n}", nw).replace("{k}", openings) : t("fd_walls").replace("{n}", nw)));
    return { made: made.length, openings };
  }
  // a sized thing from points drawn on a level plane: a wall along them, a slab or a room over them
  function makeSized(kind, pts, closed, plane) {
    if (Math.abs(plane.n[2]) < 0.99) { emit("notice", "need_level"); return; }
    if (kind === "wall" && !closed) pts = meetWalls(pts, wallOpts.thickness);
    // a wall drawn along the edge of a slab (or of a drawn outline) on its level stands on it: its outer
    // face on the edge, the wall inside, never half over the edge
    let onEdge = null;
    if (kind === "wall" && wallOpts.justify === "axis") onEdge = edgeSide(pts, closed, wallOpts.thickness);
    const z = plane.o[2], b = M.bounds(pts), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const loc = pts.map(p => [r4(p[0] - c[0]), r4(p[1] - c[1])]);
    const st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    // walls and rooms stand up to the slab of the storey above (its top is that storey's floor)
    const H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280, T = kind === "wall" ? wallOpts.thickness : WALL_T;
    const just = onEdge || (wallOpts.justify !== "axis" ? wallOpts.justify : null);
    const recipe = kind === "wall" ? { type: "wall", params: { path: loc, closed: closed && loc.length > 2, thickness: T, height: H, ...(just ? { justify: just } : {}) } }
      : kind === "slab" ? { type: "slab", params: { outline: loc, thickness: T } } : { type: "room", params: { outline: loc, height: H } };
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS[kind][opts.ui === "en" ? "en" : "tr"]), kind, color: kind === "room" ? "#7fb4e6" : kind === "slab" ? "#c9c4bb" : "#e8e1d6",
      pos: kind === "slab" ? [c[0], c[1], r4(c[2] - T)] : c, rot: [0, 0, 0], mesh: R.make(recipe), parent: home(), made: "", recipe,
      type: (kind === "wall" && (scene.objects.find(x => x.kind === "wall" && x.recipe && x.recipe.params.thickness === T) || {}).type) || SC.newId("t") };
    scene.objects.push(o);
    if (kind === "wall") fitWalls(SC.storeyOf(scene, o));
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  function stopDrawing() {
    drawing = null;
    emit("value", { text: "" });
    setSegs(sketch, []); setSegs(inferLine, []);
    showSnap(null);
    emit("status", { hint: tool });
    attachGizmo();
  }
  // the shape drawn: on a face it splits the face, on the ground it is a new flat object
  async function finishDrawing(poly) {
    const d = drawing, names = { rect: t("shape_rect"), circle: t("shape_circle"), line: t("shape_poly") };
    stopDrawing();
    if (poly.length < 3) return;
    // a wall (a closed path), a slab, a room: a sized thing on the floor the drawing was made on
    if (d.make && R.RECIPES[d.make]) return makeSized(d.make, poly, true, d.plane);
    if (d.make === "parcel") return makeParcel(poly, d.plane);
    // drawn round the place a deleted face left: the place is filled again (as in SketchUp, where
    // drawing an edge again brings a face back)
    if (fillGapsWhere((g, o, loc) => covers(poly, g, o, loc, d.plane.n))) return;
    const before = snapshot();
    if (d.plane.face && objById(d.plane.face.id)) {
      const o = objById(d.plane.face.id), inv = SC.matrixOf(o).invert();
      const local = poly.map(p => V(p).applyMatrix4(inv).toArray());
      let r = null;
      try { r = await splitFace(o.mesh, d.plane.face.fi, local); } catch { r = null; }
      if (!r) { emit("notice", "draw_outside"); return; }
      o.mesh = { v: r.mesh.v.map(p => p.map(r4)), f: r.mesh.f };
      o.made = o.made || "";
      build(o); propagate(o);
      mode = "face"; emit("mode", mode);
      sel = r.inside.map(fi => ({ id: o.id, kind: "face", key: fi }));
      rebuildAll();
      commit(before);
      emit("select", sel);
      return;
    }
    // on the ground: a face, standing at its centre
    let ring = poly.slice();
    const n = M.norm(newellOf(ring));
    if (M.dot(n, d.plane.n) < 0) ring.reverse();
    const c = M.mul(ring.reduce((s, p) => M.add(s, p), [0, 0, 0]), 1 / ring.length);
    const o = {
      id: SC.newId(), name: SC.uniqueName(scene.objects, names[d.kind]), color: SC.COLORS[scene.objects.length % SC.COLORS.length],
      pos: c.map(r4), rot: [0, 0, 0], mesh: { v: ring.map(p => M.sub(p, c).map(r4)), f: [[ring.map((_, i) => i)]] }, made: "", type: SC.newId("t"), parent: home(), kind: "shape",
    };
    scene.objects.push(o);
    mode = "face"; emit("mode", mode);
    rebuildAll();
    sel = [{ id: o.id, kind: "face", key: 0 }];
    drawSelection();
    commit(before);
    emit("select", sel);
    frameAll(true);
  }
  function newellOf(ring) {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return [x, y, z];
  }

  // ---------- face tools ----------
  function startFaceDrag(kind, hit) {
    const o = objById(hit.id), Mw = SC.matrixOf(o), nl = M.faceNormal(o.mesh, hit.fi);
    const recipe0 = R.isSized(o.recipe) && kind === "pushpull" ? JSON.parse(JSON.stringify(o.recipe)) : null;
    const n = V(nl).transformDirection(Mw).toArray(), c = V(M.faceCenter(o.mesh, hit.fi)).applyMatrix4(Mw).toArray();
    if (mode !== "face") { mode = "face"; emit("mode", mode); }
    setSelection([{ id: o.id, kind: "face", key: hit.fi }]);
    // the depths where another face of the solid lies, parallel to this one (to push up to, or through)
    const stops = [];
    o.mesh.f.forEach((_, g) => {
      if (g === hit.fi) return;
      const ng = V(M.faceNormal(o.mesh, g)).transformDirection(Mw).toArray();
      if (Math.abs(M.dot(ng, n)) > 1 - 1e-6) stops.push(r4(M.dot(M.sub(V(o.mesh.v[o.mesh.f[g][0][0]]).applyMatrix4(Mw).toArray(), c), n)));
    });
    const far = kind === "inset" ? null : M.farSide(o.mesh, hit.fi);
    drag = { kind, id: o.id, fi: hit.fi, before: snapshot(), mesh0: M.clone(o.mesh), n, c, p0: hit.point, s0: along(c, n), value: 0, clickMode: false, stops: [...new Set(stops)].filter(x => Math.abs(x) > 1e-6), recipe0, far };
    tc.detach();
    if (kind !== "inset") loadGeometry();
    emit("status", { hint: "drag_distance" });
  }
  // -> the new mesh; faceOp.fi: the pushed face's index in it (a solid pushed flat is one face, 0)
  function faceOp(kind, mesh, fi, d) {
    faceOp.fi = fi;
    if (kind === "pushpull") { const r = M.pushPull(mesh, fi, d); if (r.made === "flat") faceOp.fi = r.fi ?? 0; return r.mesh; }
    if (kind === "extrude") return M.extrude(mesh, fi, d);
    return d > 0 ? M.inset(mesh, fi, d) : M.clone(mesh);
  }
  // after a push or an extrude: faces that now lie on each other back to back cancel (a step at an
  // edge, a notch), as one step with the push. -> true when the shape changed
  async function afterPush(id) {
    const o = objById(id);
    if (!o || !M.isClosed(o.mesh)) return false;
    const m0 = o.mesh;
    let r = m0;
    try { r = await cancelOpposite(m0); } catch { r = m0; }
    if (r === m0 || objById(id) !== o || o.mesh !== m0) return false;
    o.mesh = { v: r.v.map(p => p.map(r4)), f: r.f };
    sel = sel.filter(x => x.id !== id || !x.kind || (x.kind === "face" && x.key < o.mesh.f.length));
    lastOp = null;
    build(o); propagate(o); rebuildAll(); changed(); emit("select", sel);
    return true;
  }
  let lastSized = {};
  function dragMove() {
    if (drag.kind === "move") return moveDragMove();
    if (drag.kind === "sculpt") return sculptMove();
    const o = objById(drag.id);
    let d, label = null;
    if (drag.kind === "inset") {
      const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(V(drag.n), V(drag.c)), p = new THREE.Vector3();
      if (!ray.ray.intersectPlane(pl, p)) return;
      d = Math.max(0, M.len(M.sub(drag.p0, drag.c)) - M.len(M.sub(p.toArray(), drag.c)));
      d = snapLen(d, Math.min(step, U.UNITS[U.unitOf(scene.unit)] * (scene.unit === "m" ? 0.05 : 0.1)));
    } else {
      d = along(drag.c, drag.n) - drag.s0;
      const s = snapOn && !altDown ? snapPoint(new Set()) : null;
      // the far side of the solid (to push a window through a wall), or a corner's height
      const stop = snapOn && !altDown ? drag.stops.find(x => sd(toScreen(M.add(drag.c, M.mul(drag.n, x))), toScreen(M.add(drag.c, M.mul(drag.n, d)))) < 12) : undefined;
      if (stop !== undefined) { d = stop; label = t(stop < 0 ? "snap_back" : "snap_level"); showSnap({ p: M.add(drag.c, M.mul(drag.n, d)), kind: "back" }, label); }
      else if (s && (s.kind === "vertex" || s.kind === "mid")) { d = M.dot(M.sub(s.p, drag.c), drag.n); label = t("snap_" + s.kind); showSnap(s, label); }
      else { d = snapLen(d); showSnap(null); }
    }
    // a sized shape: the push is a change of its sizes when they can say it (height, length, thickness)
    // a push into the solid stops at its far side (there it opens through)
    if (drag.far != null && d < -drag.far) { d = -drag.far; if (!drag.toldFar) { drag.toldFar = true; emit("notice", "far_side"); } }
    const sized = drag.recipe0 ? R.pushSizes(drag.recipe0, drag.mesh0, drag.fi, d) : null;
    const m = sized ? R.make({ type: drag.recipe0.type, params: sized }) : faceOp(drag.kind, drag.mesh0, drag.fi, d);
    if (!m) {
      if (drag.kind === "inset" && !drag.told && Math.abs(d) > 1e-6) { drag.told = true; emit("notice", drag.mesh0.f[drag.fi].length > 1 ? "inset_holes" : "inset_fail"); }
      return;
    }
    drag.value = d;
    drag.fiNow = sized ? drag.fi : faceOp.fi;
    o.mesh = m;
    if (sized) { o.recipe = { type: drag.recipe0.type, params: sized }; o.cut = []; lastSized = sized; }
    else if (drag.recipe0) { o.recipe = { ...drag.recipe0, keep: true }; }
    items.get(o.id).worldV = null;
    build(o);
    if (!sized && !drag.recipe0) propagate(o);
    drawSelection();
    tag.hidden = false; tag.textContent = (label ? label + ": " : "") + len(d);
    tag.style.left = (pointer.x + 14) + "px"; tag.style.top = (pointer.y + 14) + "px";
    emit("value", { kind: drag.kind, value: d });
    emit("live", scene);
  }
  async function finishDrag() {
    if (!drag) return;
    const d = drag;
    drag = null;
    showSnap(null);
    emit("status", { hint: tool });
    if (d.kind === "move") {
      if (!d.moved) { restore(d.before); attachGizmo(); return; }
      lastDir = d.dir || lastDir;
      const keep = live(lastCopy) ? lastCopy : null;
      commit(d.before);
      if (keep) lastCopy = { ...keep, moved: true, at: steps };
      attachGizmo();
      emit("select", sel);
      return;
    }
    if (!d.value) { restore(d.before); return; }
    if (d.recipe0) {
      const o = objById(d.id);
      if (o && o.recipe && o.recipe.keep) { delete o.recipe; emit("notice", "to_free"); }
      // a change of a per-type size (a wall's thickness): asked like a change of shape
      else if (o && R.isSized(o.recipe)) {
        const spec = R.RECIPES[o.recipe.type], changed = spec.perType.filter(k => o.recipe.params[k] !== d.recipe0.params[k]);
        if (changed.length && instancesOf(o) > 1) { o.recipe = { ...o.recipe }; const ch = Object.fromEntries(changed.map(k => [k, o.recipe.params[k]])); restore(d.before); setSized(d.id, { ...d.recipe0.params, ...lastSized, ...ch }, together(objById(d.id)) ? "all" : "one"); emit("notice", "twins_type"); return; }
      }
    }
    // a solid pushed flat: one face again, the one selected
    if (d.fiNow != null && d.fiNow !== d.fi) { sel = [{ id: d.id, kind: "face", key: d.fiNow }]; commit(d.before); emit("select", sel); return; }
    // sculpted (Kabart) on something that is not ground: its faces made flat again (a solid stays closed)
    if (d.kind === "sculpt") { const so = objById(d.id); if (so && so.kind !== "terrain") so.mesh = M.planarize(so.mesh); }
    commit(d.before);
    if (d.kind === "sculpt") { setSegs(sketch, []); rebuildAll(); emit("select", sel); return; }
    lastOp = { kind: d.kind, targets: [{ id: d.id, fi: d.fi }], before: d.before, at: steps };
    if (d.kind !== "inset" && d.value < 0) await openThrough(d.id, d.fi, d.value);
    if (d.kind !== "inset") await afterPush(d.id);
    drawSelection();
    emit("select", sel);
  }
  // a face pushed to the far side: an opening (part of the same step in the history)
  async function openThrough(id, fi, d) {
    const o = objById(id);
    if (!o) return false;
    const m0 = o.mesh;
    // the hole's outline where it was drawn, before it went through
    const Mw = SC.matrixOf(o), nF = V(M.faceNormal(m0, fi)).transformDirection(Mw).toArray();
    const front = m0.f[fi] ? m0.f[fi][0].map(i => M.add(V(m0.v[i]).applyMatrix4(Mw).toArray(), M.mul(nF, Math.abs(d || 0)))) : null;
    let m = null;
    try { m = await punchThrough(m0, fi); } catch { m = null; }
    // the reader went on meanwhile (the engine loads the first time): that change stays as it is
    if (!m || objById(id) !== o || o.mesh !== m0) return false;
    if (M.isClosed(m0) && !M.isClosed(m)) return false;
    o.mesh = { v: m.v.map(p => p.map(r4)), f: m.f };
    if (front && d) makeOpening(o, front, nF, Math.abs(d));
    build(o); propagate(o);
    sel = sel.filter(s => s.id !== id || s.kind !== "face");
    lastOp = null;
    rebuildAll();
    changed();
    emit("select", sel);
    emit("notice", "opened");
    return true;
  }
  function cancel() {
    if (placing && tool === "place") { api.setTool("select"); return true; }
    if (draft) { draft = null; setSegs(sketch, []); emit("status", { hint: tool }); invalidate(); return true; }
    if (marquee) { marquee = null; boxEl.hidden = true; return true; }
    if (drawing) {
      // lines: Escape takes back the last point first
      if ((drawing.kind === "line" || drawing.kind === "spline") && drawing.pts.length > 1) { drawing.pts.pop(); drawMove(); return true; }
      stopDrawing();
      return true;
    }
    if (!drag) { if (measure) { measure = null; guide.visible = false; mlabel.hidden = true; setSegs(inferLine, []); emit("status", { hint: "measure" }); invalidate(); return true; } return false; }
    const d = drag;
    drag = null;
    restore(d.before);
    showSnap(null);
    emit("status", { hint: tool });
    controls.enabled = true;
    attachGizmo();
    return true;
  }

  // ---------- sculpting a surface (raise and lower softly around a point) ----------
  let brushR = 0;
  function brushFor(o) {
    if (brushR > 0) return brushR;
    const b = M.bounds(o.mesh.v);
    return Math.max(step, Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]) / 6);
  }
  // the circle the brush touches, around the point under the pointer
  function showBrush(hit) {
    if (!hit) { setSegs(sketch, []); invalidate(); return; }
    const r = brushFor(objById(hit.id)), c = hit.point, segs = [];
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, b = (i + 1) / 48 * Math.PI * 2; segs.push(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2], c[0] + r * Math.cos(b), c[1] + r * Math.sin(b), c[2]); }
    setSegs(sketch, segs);
    invalidate();
  }
  function startSculpt(hit) {
    const o = objById(hit.id), local = V(hit.point).applyMatrix4(SC.matrixOf(o).invert()).toArray();
    drag = { kind: "sculpt", id: o.id, before: snapshot(), mesh0: M.clone(o.mesh), c: local, p: hit.point, r: brushFor(o), s0: along(hit.point, [0, 0, 1]), value: 0, clickMode: false };
    tc.detach();
    emit("status", { hint: "drag_distance" });
  }
  function sculptMove() {
    const o = objById(drag.id), dz = snapLen(along(drag.p, [0, 0, 1]) - drag.s0);
    o.mesh = S.sculpt(drag.mesh0, drag.c[0], drag.c[1], drag.r, dz);
    drag.value = dz;
    items.get(o.id).worldV = null;
    build(o);
    tag.hidden = false; tag.textContent = len(dz);
    tag.style.left = (pointer.x + 14) + "px"; tag.style.top = (pointer.y + 14) + "px";
    emit("value", { kind: "sculpt", value: dz });
    emit("live", scene);
  }

  // ---------- the move tool: carried by the pointer ----------
  function startMoveDrag(grab) {
    const ids = new Set(sel.map(s => s.id));
    drag = { kind: "move", grab, ids: new Set(selAll().map(o => o.id)), before: snapshot(), starts: selAll().map(SC.cloneObject), moved: false, dir: null, clickMode: false };
    tc.detach();
    emit("status", { hint: "move_drag" });
  }
  function moveDragMove() {
    let target;
    if (drag.lockDir) {
      const dir = M.norm(drag.lockDir), s = snapPoint(drag.ids, drag.grab[2]);
      const onto = s && s.kind !== "face" && s.kind !== "grid" ? s : null;
      const tt = onto ? M.dot(M.sub(onto.p, drag.grab), dir) : snapLen(along(drag.grab, dir));
      target = M.add(drag.grab, M.mul(dir, tt));
      const segs = [...M.add(drag.grab, M.mul(dir, -1e5)), ...M.add(drag.grab, M.mul(dir, 1e5))];
      if (onto && M.len(M.sub(onto.p, target)) > 1e-6) segs.push(...onto.p, ...target);
      setSegs(inferLine, segs); inferLine.material.color.setHex(SNAP_COLORS.axis);
      showSnap({ p: target, kind: "axis" }, t("snap_locked").replace("{a}", t("snap_dir")) + (onto ? " · " + t("snap_" + onto.kind) : "") + ": " + len(tt));
      const keep = drag.lockDir;
      moveBy(M.sub(target, drag.grab));
      drag.lockDir = keep;
      return;
    }
    setSegs(inferLine, []);
    if (axisLock) {
      const dir = axisVec(axisLock);
      const tt = snapLen(along(drag.grab, dir));
      target = M.add(drag.grab, M.mul(dir, tt));
      showSnap({ p: target, kind: axisLock }, t("snap_axis").replace("{a}", axisLock.toUpperCase()) + ": " + len(tt));
    } else {
      const s = snapPoint(drag.ids, drag.grab[2]);
      if (!s) return;
      target = s.p;
      showSnap(s, t("snap_" + s.kind) + ": " + len(M.len(M.sub(target, drag.grab))));
    }
    moveBy(M.sub(target, drag.grab));
  }
  function moveBy(delta) {
    for (const o0 of drag.starts) {
      const o = objById(o0.id);
      o.pos = M.add(o0.pos, delta).map(r4);
      items.get(o.id).worldV = null;
      place(items.get(o.id).group, o);
    }
    drag.moved = M.len(delta) > 1e-9;
    if (drag.moved) drag.dir = M.norm(delta);
    drawSelection();
    emit("value", { kind: "move", value: M.len(delta) });
    emit("live", scene);
  }

  // ---------- measure ----------
  // from the edge the tape started on, square to it, to the point p: {from, to, dist, dir (the edge's way)}
  function tapeOffset(p, dist) {
    const [a, b] = measure.edge, dir = M.norm(M.sub(b, a)), from = M.add(a, M.mul(dir, M.dot(M.sub(measure.a, a), dir)));
    let off = M.sub(p, from);
    off = M.sub(off, M.mul(dir, M.dot(off, dir)));
    const L = M.len(off), side = L > 1e-9 ? M.mul(off, 1 / L) : null;
    const dd = dist != null ? Math.abs(dist) : snapLen(L);
    const to = side ? M.add(from, M.mul(side, dd)) : from;
    return { from, to, dist: side ? dd : 0, dir, side };
  }
  function showGuidePreview(q) {
    setSegs(inferLine, q.dist > 0 ? [...M.add(q.to, M.mul(q.dir, -GUIDE_LEN)), ...M.add(q.to, M.mul(q.dir, GUIDE_LEN))] : []);
    inferLine.material.color.setHex(0x8a6fd0);
  }
  function setMeasureLine(a, b) {
    setSegs(guide, [...a, ...b]);
    guide.visible = true;
    measure.cur = b;
    mlabel.hidden = false;
    mlabel.textContent = t("measure_d").replace("{d}", len(M.len(M.sub(b, a))));
    invalidate();
  }
  // grid line names in their bubbles, at the line's drawn end
  const axisTags = [];
  function placeAxisTags() {
    const named = (scene.guides || []).filter(g => g.name && g.end);
    while (axisTags.length < named.length) { const d = document.createElement("div"); d.className = "c3-axistag"; el.appendChild(d); axisTags.push(d); }
    axisTags.forEach((d, i) => {
      const g = named[i];
      if (!g) { d.hidden = true; return; }
      const s = toScreen(g.end);
      d.hidden = s.z >= 1; d.textContent = g.name; d.style.left = s.x + "px"; d.style.top = s.y + "px";
    });
  }
  const roomTags = [];
  function placeRoomTags() {
    const rooms = scene.objects.filter(o => o.kind === "room" && !hiddenOf(o) && o.mesh.f.length);
    while (roomTags.length < rooms.length) { const d = document.createElement("div"); d.className = "c3-roomtag"; el.appendChild(d); roomTags.push(d); }
    roomTags.forEach((d, i) => {
      const o = rooms[i];
      if (!o) { d.hidden = true; return; }
      const W = worldV(o.id), b = M.bounds(W), s = toScreen([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2] + 5]);
      let a = 0;
      try { a = AR.roomArea(o); } catch { a = 0; }
      // inside a storey: its own rooms; from outside: only rooms big enough on screen for a label,
      // and only the lowest storey's when several stand over each other
      const here = storeyHere(), st = SC.storeyOf(scene, o);
      const lo = toScreen([b.lo[0], b.lo[1], b.lo[2]]), hi = toScreen([b.hi[0], b.hi[1], b.lo[2]]), big = Math.hypot(hi.x - lo.x, hi.y - lo.y) > 110;
      const show = here ? st === here : big && (!st || st === storeysUp().find(x => scene.objects.some(r => r.kind === "room" && SC.storeyOf(scene, r) === x)));
      d.hidden = s.z >= 1 || !insideOf(o) || !show;
      d.innerHTML = `<b>${o.name.replace(/[&<>]/g, "")}</b><span>${U.show(a / 1e4, "cm", opts.ui, 2)} m²</span>`;
      d.style.left = s.x + "px"; d.style.top = s.y + "px";
    });
  }
  function placeLabels() {
    placeAxisTags();
    placeRoomTags();
    if (!measure || mlabel.hidden) return;
    const p = toScreen(M.mul(M.add(measure.a, measure.cur || measure.a), 0.5));
    mlabel.style.left = p.x + "px"; mlabel.style.top = p.y + "px";
  }

  // ---------- a value typed (the value box) ----------
  // Lengths are in the scene's unit unless they name one ("4,5 m"). "2" or "-0,5": a distance (face
  // tools; a move along the last direction or the locked axis); "3; 0; 0": a move by that much;
  // "4; 3": a rectangle's sides; "x5": five copies in a row after a copy (and "/5": five between).
  // Returns an error key, or "" when it was used.
  function applyValue(text) {
    const tx = String(text).trim();
    const arr = /^(?:[x×*]\s*(\d+)|(\d+)\s*[x×*])$/i.exec(tx), div = /^\/\s*(\d+)$/.exec(tx);
    if (arr || div) return copyArray(Number(arr ? arr[1] || arr[2] : div[1]), !!div);
    if (tool === "offset" && draft && draft.chain) { const d = U.parseLength(tx, scene.unit); if (d == null || d <= 0) return "bad"; const p = pointerOn(draft.z); const sgn = p && offsetDist(draft.chain, p) < 0 ? -1 : 1; return offsetMake(sgn * d); }
    if (tool === "fillet") { const r = U.parseLength(tx, scene.unit); if (r == null || r < 0) return "bad"; filletR = r; emit("notice", "fillet_set"); return ""; }
    if (uscale && tool === "measure" && measure && measure.b) { const d = U.parseLength(tx, scene.unit); return d == null ? "bad" : applyUnderlayScale(d); }
    if (drawing) return drawValue(tx);
    // the tape from an edge: a guide line that far from it (on the side the pointer is)
    if (tool === "measure" && measure && measure.edge && !measure.b) {
      const d = U.parseLength(tx, scene.unit);
      if (d == null || d <= 0) return "bad";
      const q = tapeOffset(measure.cur || measure.a, d);
      if (!q.side) return "bad";
      addGuide(q.to, q.dir); measure.b = q.to; setMeasureLine(q.from, q.to); setSegs(inferLine, []);
      emit("status", { hint: "measure" }); emit("measure", d);
      return "";
    }
    // a plan cut: the height typed is over the floor of the storey the reader is in
    if (tool === "section") { const z = U.parseLength(tx, scene.unit); if (z == null) return "bad"; setSection([0, 0, 1], [0, 0, baseZ() + z]); return ""; }
    if (live(lastTerrain) && sel.length === 1 && sel[0].id === lastTerrain.id && !drag) { const b = U.parseLength(tx, scene.unit); return b == null ? "bad" : terrainBase(b); }
    if (tool === "sculpt") {
      const x = U.parseLength(tx, scene.unit);
      if (x == null) return "bad";
      if (drag && drag.kind === "sculpt") { const o = objById(drag.id); o.mesh = S.sculpt(drag.mesh0, drag.c[0], drag.c[1], drag.r, x); drag.value = x || 1e-12; build(o); finishDrag(); return ""; }
      brushR = Math.abs(x);
      emit("notice", "brush_set");
      return "";
    }
    if (live(lastRound) && !drag && sel.length && sel.every(s => !s.kind && lastRound.targets.some(tg => tg.id === s.id))) {
      const r = U.parseLength(tx, scene.unit);
      if (r == null || r <= 0) return "bad";
      roundSelection(lastRound.kind, r).then(res => { if (res.err) emit("notice", res.err); }, () => emit("notice", "round_fail"));
      return "";
    }
    if (live(lastStamp) && sel.length === 1 && sel[0].id === lastStamp.id && !drag) { const b = U.parseLength(tx, scene.unit); return b == null ? "bad" : stampWith(b); }
    if (tool === "scale" && sel.length && !drag) {
      // "2": twice as big; "1;1;2": by x, y and z
      const fs = tx.split(/[;\s]+/).filter(Boolean).map(w => { const x = U.parseNumber(w.replace("%", "")); return x != null && w.endsWith("%") ? x / 100 : x; });
      if (!fs.length || fs.some(x => x == null || x === 0) || (fs.length !== 1 && fs.length !== 3)) return "bad";
      const f = fs.length === 1 ? [fs[0], fs[0], fs[0]] : fs;
      const before = snapshot();
      for (const o of mode === "object" ? selObjects() : []) {
        mapLocal(o, SC.cloneObject(o), (o.curve ? o.curve.pts : o.mesh.v).map((_, i) => i), p => p.map((x, k) => r4(x * f[k])));
        if (!o.curve && f[0] * f[1] * f[2] < 0) o.mesh = turnFaces(o.mesh);
        propagate(o);
      }
      if (mode !== "object") return "bad";
      rebuildAll(); commit(before); emit("select", sel);
      return "";
    }
    if (tool === "rotate" && sel.length && !drag) {
      const deg = U.parseNumber(tx);
      if (deg == null) return "bad";
      rotateSelection(axisLock || "z", deg);
      return "";
    }
    const nums = U.parseLengths(tx, scene.unit);
    if (!nums || !nums.length) return "bad";
    // a drag going on: it ends with this value
    if (drag) {
      if (drag.kind === "move") {
        const delta = nums.length === 3 ? nums : M.mul(axisLock ? axisVec(axisLock) : drag.dir || lastDir, nums[0]);
        moveBy(delta);
        drag.moved = true;
        finishDrag();
        return "";
      }
      const o = objById(drag.id), m = faceOp(drag.kind, drag.mesh0, drag.fi, nums[0]);
      if (!m) return drag.kind === "inset" ? "inset_fail" : "bad";
      o.mesh = m; drag.value = nums[0] || 1e-12;
      build(o); propagate(o);
      finishDrag();
      controls.enabled = true;
      return "";
    }
    if (FACE_TOOLS.has(tool) && Math.abs(nums[0]) < 1e-9) return "zero";
    if (FACE_TOOLS.has(tool)) {
      // just after a drag: that drag again, with this value
      let targets, before;
      if (live(lastOp) && lastOp.kind === tool) { targets = lastOp.targets; before = lastOp.before; restore(before); }
      else {
        targets = sel.filter(s => s.kind === "face").map(s => ({ id: s.id, fi: s.key }));
        if (!targets.length && hovered && hovered.kind === "face") targets = [{ id: hovered.id, fi: hovered.key }];
        if (!targets.length) return "need_face";
        before = snapshot();
      }
      for (const tg of targets) {
        const o = objById(tg.id);
        // a sized shape pushed by a value: its sizes
        if (tool === "pushpull" && R.isSized(o.recipe)) {
          const sz = R.pushSizes(o.recipe, o.mesh, tg.fi, nums[0]);
          if (sz) { o.recipe = { type: o.recipe.type, params: sz }; o.mesh = R.make(o.recipe); o.cut = []; continue; }
        }
        let v = nums[0];
        const far = tool === "inset" ? null : M.farSide(o.mesh, tg.fi);
        if (far != null && v < -far) { v = -far; emit("notice", "far_side"); }
        const m = faceOp(tool, o.mesh, tg.fi, v);
        if (!m) { restore(before); return "inset_fail"; }
        o.mesh = m;
        tg.fi = faceOp.fi;
        propagate(o);
      }
      sel = targets.map(tg => ({ id: tg.id, kind: "face", key: tg.fi }));
      mode = "face"; emit("mode", mode);
      rebuildAll();
      if (live(lastOp) && lastOp.kind === tool) { redoStack = []; changed(); }
      else commit(before);
      lastOp = { kind: tool, targets, before, at: steps };
      emit("select", sel);
      if (tool !== "inset") (async () => { for (const tg of targets) { if (nums[0] < 0) await openThrough(tg.id, tg.fi, nums[0]); await afterPush(tg.id); } })();
      return "";
    }
    if (tool === "move" || tool === "select") {
      if (!sel.length) return "need_sel";
      const delta = nums.length === 3 ? nums : M.mul(axisLock ? axisVec(axisLock) : lastDir, nums[0]);
      moveSelection(delta);
      return "";
    }
    return "bad";
  }
  // typed while drawing: a rectangle's two sides, a circle's radius, a line's length
  function drawValue(tx) {
    // "5<30": that long, at that angle (degrees, from the x axis, counter-clockwise seen from above)
    const polar = /^\s*([^<]+?)\s*<\s*(-?[\d.,]+)\s*$/.exec(tx);
    if (polar && (drawing.kind === "line" || drawing.kind === "spline") && drawing.pts.length) {
      const L = U.parseLength(polar[1], scene.unit), deg = U.parseNumber(polar[2]);
      if (L == null || deg == null) return "bad";
      const a = deg * Math.PI / 180, pl = drawing.plane, last = drawing.pts[drawing.pts.length - 1], [la, lb] = toPlane(pl, last);
      const p = fromPlane(pl, [la + L * Math.cos(a), lb + L * Math.sin(a)]);
      drawing.pts.push(p); drawing.cur = p; drawMove();
      return "";
    }
    // "5x4", "5 × 4", "5*4": a rectangle's sides, as well as "5; 4"
    const byX = /^\s*([^x×*]+?)\s*[x×*]\s*([^x×*]+?)\s*$/i.exec(tx);
    const nums = byX ? [U.parseLength(byX[1], scene.unit), U.parseLength(byX[2], scene.unit)] : U.parseLengths(tx, scene.unit);
    if (nums && nums.some(x => x == null)) return "bad";
    if (!nums || !nums.length) return "bad";
    const pts = drawing.pts, pl = drawing.plane, cur = drawing.cur || pts[pts.length - 1];
    if (drawing.kind === "rect") {
      const [a, b] = toPlane(pl, pts[0]), [ca, cb] = toPlane(pl, cur);
      const w = nums[0], h = nums.length > 1 ? nums[1] : nums[0];
      const corner = fromPlane(pl, [a + Math.abs(w) * (ca < a ? -1 : 1) * Math.sign(w || 1), b + Math.abs(h) * (cb < b ? -1 : 1) * Math.sign(h || 1)]);
      finishDrawing(rectCorners(pts[0], corner));
      return "";
    }
    if (drawing.kind === "circle") { finishDrawing(circlePts(pts[0], Math.abs(nums[0]))); return ""; }
    // line and curve: the next point that far along
    const last = pts[pts.length - 1], dir = M.len(M.sub(cur, last)) > 1e-9 ? M.norm(M.sub(cur, last)) : pl.u;
    const p = nums.length === 2 ? fromPlane(pl, [toPlane(pl, last)[0] + nums[0], toPlane(pl, last)[1] + nums[1]]) : M.add(last, M.mul(dir, nums[0]));
    pts.push(p);
    drawing.cur = p;
    if (drawing.make === "axis" && pts.length === 2) { const ab = pts.slice(); stopDrawing(); addAxis(ab[0], ab[1]); return ""; }
    drawMove();
    return "";
  }
  const axisVec = (a) => { const d = [0, 0, 0]; d["xyz".indexOf(a)] = 1; return d; };
  function moveSelection(delta) {
    const before = snapshot();
    for (const o of mode === "object" ? selAll() : selObjects()) {
      if (mode === "object") { o.pos = M.add(o.pos, delta).map(r4); if (o.kind === "storey") o.elevation = o.pos[2]; }
      else {
        const Mi = SC.matrixOf(o).invert(), dl = V(delta).transformDirection(Mi).multiplyScalar(M.len(delta)).toArray();
        mapLocal(o, SC.cloneObject(o), [...selectedVerts(o)], p => M.add(p, dl).map(r4));
        propagate(o);
      }
    }
    lastDir = M.norm(delta);
    const keep = live(lastCopy) ? lastCopy : null;
    rebuildAll();
    commit(before);
    lastCopy = keep && { ...keep, moved: true, at: steps };
    emit("select", sel);
  }
  function rotateSelection(axis, deg) {
    const before = snapshot(), k = "xyz".indexOf(axis);
    // turned about the selection's middle (its parts and guests go round with it)
    const objs = selAll(), b = M.bounds(objs.flatMap(o => worldV(o.id)).concat(objs.map(o => o.pos)));
    const c = V([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]]), R = new THREE.Matrix4().makeRotationAxis(V(axisVec(axis)), deg * Math.PI / 180);
    for (const o of objs) if (mode === "object") {
      const m = new THREE.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)).multiply(SC.matrixOf(o));
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      m.decompose(p, q, sc);
      const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
      o.pos = p.toArray().map(r4); o.rot = [e.x, e.y, e.z].map(a => r4(a * 180 / Math.PI));
    }
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  // after a copy (and its move): n copies in a row at the same step, or n steps between
  function copyArray(n, between) {
    if (!live(lastCopy)) return "need_copy";
    if (n < 2 || n > 500) return "bad";
    const before = snapshot(), made = [];
    for (const [srcId, copyId] of lastCopy.pairs) {
      const src = objById(srcId), cp = objById(copyId);
      if (!src || !cp) continue;
      let delta = M.sub(cp.pos, src.pos);
      // "/n": the copy comes back to the first step (it moves with its parts and guests)
      if (between) { const back = M.sub(M.mul(delta, 1 / n), delta); delta = M.mul(delta, 1 / n); for (const x of SC.withAll(scene, [cp.id])) x.pos = M.add(x.pos, back).map(r4); }
      for (let k = 2; k <= (between ? n - 1 : n); k++) made.push(...copyTree([cp], M.mul(delta, k - 1)));
    }
    sel = [...sel, ...made.map(o => ({ id: o.id }))];
    rebuildAll();
    commit(before);
    lastCopy = null;
    emit("select", sel);
    return "";
  }

  // ---------- edits from the panel and the buttons ----------
  function edit(id, f) {
    const o = objById(id);
    if (!o) return;
    const before = snapshot(), m0 = o.mesh;
    f(o);
    // its twins take a changed shape (a name or a colour is its own)
    if (o.mesh !== m0) propagate(o);
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  // the object's size along x, y, z (its own axes) set to w, d, h: the mesh is scaled from its origin
  function setSize(id, size) {
    edit(id, (o) => {
      let b = M.bounds(o.mesh.v), cur = [0, 1, 2].map(k => b.hi[k] - b.lo[k]);
      const flat = !o.curve && [0, 1, 2].find(k => cur[k] <= 1e-9 && size[k] > 0);
      if (flat != null) {
        const fi = o.mesh.f.findIndex((_, i) => M.faceNormal(o.mesh, i)[flat] > 0.99), fj = o.mesh.f.findIndex((_, i) => M.faceNormal(o.mesh, i)[flat] < -0.99);
        const r = fi >= 0 ? M.pushPull(o.mesh, fi, size[flat]) : fj >= 0 ? M.pushPull(o.mesh, fj, size[flat]) : null;
        if (r) { o.mesh = { v: r.mesh.v.map(p => p.map(r4)), f: r.mesh.f }; b = M.bounds(o.mesh.v); cur = [0, 1, 2].map(k => b.hi[k] - b.lo[k]); }
      }
      const f = cur.map((c, k) => (c > 1e-9 && size[k] > 0 ? size[k] / c : 1));
      mapLocal(o, SC.cloneObject(o), (o.curve ? o.curve.pts : o.mesh.v).map((_, i) => i), p => p.map((x, k) => r4(x * f[k])));
    });
  }
  function addShape(kind, names) {
    const before = snapshot(), k = U.UNITS[U.unitOf(scene.unit)], s = { mm: 20, cm: 2, m: 100 }[U.unitOf(scene.unit)] / k;
    const spec = { box: { box: [s, s, s] }, cylinder: { cylinder: [s / 2, s] }, sphere: { sphere: s / 2 }, plane: { plane: [2 * s, 2 * s] } }[kind];
    const o = kind === "groundgrid"
      ? { id: SC.newId(), name: SC.uniqueName(scene.objects, names.groundgrid), color: "#7fa86a", pos: [0, 0, 0], rot: [0, 0, 0], mesh: S.grid(10 * s * k, 10 * s * k, s * k / 2), made: "", type: SC.newId("t"), parent: home(), kind: "terrain", smooth: 45, softFlat: true }
      : SC.parse({ unit: scene.unit, objects: [{ ...spec, name: SC.uniqueName(scene.objects, names[kind]), color: SC.COLORS[scene.objects.length % SC.COLORS.length] }] }).objects[0];
    // beside the others, not inside them
    const solid = scene.objects.filter(x => x.mesh && x.mesh.v && x.mesh.v.length);
    if (solid.length) {
      const b = SC.worldBounds(solid), ob = M.bounds(o.mesh.v);
      o.pos = [Math.ceil((b.hi[0] - ob.lo[0] + s * k / 2) / step) * step, 0, 0].map(r4);
    }
    o.parent = home();
    o.pos[2] = r4(o.pos[2] + baseZ());
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll();
    commit(before);
    emit("select", sel);
    frameAll(true);
  }
  // a copy beside the original; a component's copy stays a copy of the same component
  function duplicate() {
    if (!sel.length) return;
    if (mode !== "object") { mode = "object"; sel = [...new Set(sel.map(s => topOf(s.id)?.id).filter(Boolean))].map(id => ({ id })); emit("mode", mode); }
    const before = snapshot(), tops = sel.map(s => objById(s.id)).filter(Boolean), pairs = [];
    const all = SC.withAll(scene, tops.map(o => o.id)), b = M.bounds(all.flatMap(x => worldV(x.id)).concat(all.map(x => x.pos)));
    const shift = [r4((b.hi[0] - b.lo[0]) + step * 2), 0, 0];
    const made = copyTree(tops, shift);
    tops.forEach((o, i) => pairs.push([o.id, made[i].id]));
    sel = made.map(o => ({ id: o.id }));
    rebuildAll();
    commit(before);
    lastCopy = { pairs, at: steps };
    emit("select", sel);
  }
  // copies of objects with their parts and guests, as twins (the same types), moved by shift:
  // -> the copies of the given objects, in their order
  function copyTree(tops, shift) {
    const all = SC.withAll(scene, tops.map(o => o.id)), map = new Map();
    for (const o of all) map.set(o.id, SC.newId());
    const out = [];
    for (const o of all) {
      const c = SC.cloneObject(o);
      c.id = map.get(o.id);
      c.name = tops.includes(o) ? SC.uniqueName(scene.objects.concat(out), o.name) : o.name;
      if (map.has(c.parent)) c.parent = map.get(c.parent);
      if (c.host && map.has(c.host)) c.host = map.get(c.host);
      if (c.cut) c.cut = c.cut.map(x => ({ ...x, guest: map.get(x.guest) || x.guest }));
      c.pos = M.add(c.pos, shift).map(r4);
      out.push(c);
    }
    scene.objects.push(...out);
    return tops.map(o => out.find(c => c.id === map.get(o.id)));
  }
  function deleteSelection() {
    if (!sel.length) return;
    const before = snapshot();
    // a thing goes with its parts and its guests
    if (mode === "object") { const gone = new Set(selAll().map(o => o.id)); scene.objects = scene.objects.filter(o => !gone.has(o.id)); }
    else if (mode === "face") {
      for (const o of selObjects()) { o.mesh = M.deleteFaces(o.mesh, sel.filter(s => s.id === o.id).map(s => s.key)); propagate(o); }
      scene.objects = scene.objects.filter(o => o.mesh.f.length);
    } else {
      let opened = 0;
      for (const o of selObjects()) {
        if (o.curve) continue;
        // by place, not by number: every dissolve numbers the points again
        const at = (i) => o.mesh.v[i].slice(), find = (p) => o.mesh.v.findIndex(q => M.len(M.sub(q, p)) < 1e-6);
        const items = sel.filter(x => x.id === o.id).map(x => (mode === "edge" ? x.key.map(at) : [at(x.key)]));
        for (const it of items) {
          const ix = it.map(find);
          if (ix.some(i => i < 0)) continue;
          const r = mode === "edge" ? M.dissolveEdge(o.mesh, ix[0], ix[1]) : M.dissolveVertex(o.mesh, ix[0]);
          if (!r) continue;
          o.mesh = r.mesh;
          if (!r.merged && r.removed) opened++;
        }
        propagate(o);
      }
      scene.objects = scene.objects.filter(o => o.curve || o.mesh.f.length || isContainer(o) || o.void);
      if (opened) emit("notice", "dissolve_open");
    }
    sel = [];
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  // union / difference / intersection: the first selected object takes the result, the others go
  async function booleanOp(op) {
    const objs = selObjects();
    if (objs.length < 2) throw new Error("need");
    for (const o of objs) if (!M.isClosed(o.mesh)) throw Object.assign(new Error("open"), { name_: o.name });
    const before = snapshot();
    const res = await boolean(op, objs.map(SC.worldMesh));
    const first = objs[0];
    first.mesh = SC.toLocal(first, res);
    first.mesh.v = first.mesh.v.map(p => p.map(x => Math.round(x * 1e6) / 1e6));
    first.made = op;
    first.type = SC.newId("t");      // a boolean's result is an object of its own
    if (R.isSized(first.recipe)) { first.wasSized = first.recipe; delete first.recipe; emit("notice", "to_free"); }
    scene.objects = scene.objects.filter(o => o === first || !objs.includes(o));
    mode = "object"; emit("mode", mode);
    sel = [{ id: first.id }];
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  // what a thing is (Nedir?): its name follows when it was the kind's own default name
  function setKind(id, kind) {
    const o = objById(id);
    if (!o || (o.kind === kind && (o.recipe || !R.RECIPES[kind]))) return;
    edit(id, (x) => {
      const old = KINDS[kindOf(x.kind)][opts.ui === "en" ? "en" : "tr"];
      if (x.name === old || x.name.startsWith(old + " ")) x.name = SC.uniqueName(scene.objects.filter(y => y !== x), KINDS[kind][opts.ui === "en" ? "en" : "tr"]);
      x.kind = kind;
      // a wall, a slab, a room, a column: sized when its shape can be read as one (else a free shape of that kind)
      if (R.isSized(x.recipe) && x.recipe.type !== kind) delete x.recipe;
      if (R.RECIPES[kind] && !x.recipe && !(x.cut && x.cut.length)) {
        const r = R.recognise(kind, x.mesh);
        if (r) { x.recipe = r; x.mesh = R.make(r); delete x.wasSized; regenerating = true; emit("notice", "sized_" + kind); }
        else emit("notice", x.wasSized ? "sized_back_hint" : "sized_no");
      }
      if (kind === "room" && !x.roomColor) { x.roomColor = x.color; x.color = "#7fb4e6"; }
    });
    regenerating = false;
  }
  // a free shape that was sized: back to its sizes (its openings are cut again from them)
  function backToSized(id) {
    const o = objById(id);
    if (!o || !R.isSized(o.wasSized)) return;
    const before = snapshot();
    o.recipe = o.wasSized; delete o.wasSized;
    regenerating = true;
    o.mesh = R.make(o.recipe); o.cut = [];
    for (const x of scene.objects) if (x !== o && x.type === o.type) { x.recipe = o.recipe; x.mesh = o.mesh; x.cut = []; delete x.wasSized; }
    regenerating = false;
    rebuildAll(); commit(before); emit("select", sel);
  }
  // 15: the selected become twins of the first selected (its shape, its type): copies joined again
  function makeTwins() {
    const objs = sel.filter(x => !x.kind).map(x => objById(x.id)).filter(o => o && !o.curve && o.kind !== "storey");
    if (objs.length < 2) return "need_twins";
    const [first, ...rest] = objs, before = snapshot();
    for (const o of rest) {
      if (first.recipe && L.ITEMS[first.recipe.type]) {
        // a library item: the first one's sizes, made again where this one stands
        const old = SC.descendants(scene, o.id).map(x => x.id);
        scene.objects = scene.objects.filter(x => !old.includes(x.id));
        const made = itemObjects(first.recipe.type, first.recipe.params, o.pos, o.rot[2], first.type, o.id);
        Object.assign(o, { type: first.type, recipe: made[0].recipe, kind: first.kind, ...(made[0].void ? { void: made[0].void } : {}) });
        for (const x of made.slice(1)) x.parent = o.id;
        scene.objects.push(...made.slice(1));
        continue;
      }
      if (isContainer(first) || isContainer(o)) continue;
      o.type = first.type; o.mesh = first.mesh; o.kind = first.kind;
      if (first.recipe) o.recipe = first.recipe; else delete o.recipe;
      o.cut = [];
    }
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // ---------- hosts: a guest's void opens its host ----------
  // The host's shape shows its openings; what was cut is kept (cut: the exact holes), so that when a
  // guest moves, changes or goes, the old holes are filled back and the new ones cut: the wall heals.
  function voidPrism(g, host, extra) {
    const Mg = SC.matrixOf(g), Hi = SC.matrixOf(host).invert(), d = g.void.depth / 2 + extra, poly = g.void.poly, n = poly.length;
    const ring = (y) => poly.map(([x, z]) => V([x, y, z]).applyMatrix4(Mg).applyMatrix4(Hi).toArray().map(r4));
    const v = [...ring(-d), ...ring(d)], f = [[poly.map((_, i) => i)], [poly.map((_, i) => n + i).reverse()]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
    return M.orient({ v, f }).mesh;
  }
  // the host a guest stands in: its own while it is there, else the one around its place
  function rehost(g) {
    const cur = objById(g.host);
    // a hidden wall keeps its windows (they hide with it, and come back with it)
    if (cur && hiddenOf(cur)) return;
    const wallsOnly = g.kind === "window" || g.kind === "door";
    const holds = (h) => {
      if (!h || h === g || !h.mesh.f.length || !KINDS[kindOf(h.kind)].host || hiddenOf(h) || !M.isClosed(h.mesh)) return false;
      if (wallsOnly && h.kind !== "wall" && h !== cur) return false;
      // not a part of a window or door (its own sill, frame, glass), nor a guest itself
      if (h.void || [h, ...SC.ancestors(scene, h)].some(a => a.void || KINDS[kindOf(a.kind)].guest)) return false;
      return footprintHolds(h, g.pos, Math.max(1, g.void.depth / 2));
    };
    if (holds(cur)) return;
    const vol = (h) => { const b = M.bounds(worldV(h.id)); return (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]) * (b.hi[2] - b.lo[2]); };
    const nh = scene.objects.filter(holds).sort((a, b) => vol(a) - vol(b))[0];
    if (nh) g.host = nh.id;
  }
  // the point stands in the solid, seen from above: inside its bottom outline (a ring of walls: in
  // the ring, not in the rooms inside it), and between its bottom and top
  function footprintHolds(h, p, tol) {
    const W = worldV(h.id), b = M.bounds(W);
    if (p.some((x, k) => x < b.lo[k] - tol || x > b.hi[k] + tol)) return false;
    const Mw = SC.matrixOf(h), q = [p[0], p[1]];
    const bottoms = h.mesh.f.map((_, i) => i).filter(i => V(M.faceNormal(h.mesh, i)).transformDirection(Mw).z < -0.99);
    if (!bottoms.length) return true;
    const near = (l) => l.some((a, k) => segDist2(q, a, l[(k + 1) % l.length]) <= tol);
    return bottoms.some(fi => {
      const loops = h.mesh.f[fi].map(l => l.map(i => [W[i][0], W[i][1]]));
      return (M.inPoly(q, loops[0]) || near(loops[0])) && !loops.slice(1).some(l => M.inPoly(q, l) && !near(l));
    });
  }
  // a window or door along its wall: its distance to the wall's ends on either side {left, right, u}
  function guestOffsets(id) {
    const g = objById(id), h = g && objById(g.host);
    if (!g || !h || !g.void) return null;
    const a = (g.rot[2] || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a), 0], n = [-u[1], u[0], 0];
    const half = (g.recipe && g.recipe.params && g.recipe.params.width ? g.recipe.params.width : 0) / 2, depth = Math.max(5, g.void.depth);
    // the wall's points in the same plane as the window (a ring's other sides are left out)
    const W = worldV(h.id).filter(p => Math.abs(M.dot(M.sub(p, g.pos), n)) <= depth / 2 + 1), at = M.dot(g.pos, u);
    if (!W.length) return null;
    const ts = W.map(p => M.dot(p, u)), lo = Math.min(...ts), hi = Math.max(...ts);
    return { left: r4(at - half - lo), right: r4(hi - at - half), u };
  }
  function setGuestOffset(id, side, value) {
    const o = guestOffsets(id), g = objById(id);
    if (!o || !Number.isFinite(value)) return;
    const d = side === "left" ? value - o.left : o.right - value, before = snapshot();
    for (const x of SC.withAll(scene, [id])) x.pos = M.add(x.pos, M.mul(o.u, d)).map(r4);
    sel = [{ id: g.id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // the level a thing's storey stands on (its floor); with no storeys, the bottom of the thing
  function floorOf(o) {
    const st = SC.storeyOf(scene, o);
    return st ? st.elevation || 0 : M.bounds(worldV(o.id)).lo[2];
  }
  const hostTold = new Set();
  function hostNotice(h, key) { if (hostTold.has(h.id + key)) return; hostTold.add(h.id + key); emit("notice", key); }
  const meshKey = (m) => m.v.map(p => p.map(x => Math.round(x * 100)).join(",")).join(";");
  let syncRun = 0;
  async function syncHosts() {
    const run = ++syncRun, hosts = new Set();
    // walls that meet join first (their solids change), then their openings are cut
    const joined = updateJoins();
    for (const g of scene.objects) if (g.host && g.void) {
      rehost(g);
      // a window's sill is where it stands: its height over the floor of its wall's storey
      const h = objById(g.host);
      if (h && g.kind === "window" && g.recipe && g.recipe.params) g.recipe.params.sill = r4(g.pos[2] - floorOf(h));
    }
    for (const o of scene.objects) { if (o.host && o.void) hosts.add(o.host); if (o.cut && o.cut.length) hosts.add(o.id); }
    let done = false;
    for (const hid of hosts) {
      const h = objById(hid);
      if (!h || !h.mesh.f.length) continue;
      if (!M.isClosed(h.mesh)) { hostNotice(h, "host_open"); continue; }
      const guests = scene.objects.filter(g => g.host === hid && g.void && !hiddenOf(g));
      // a sized host is made again from its sizes and cut afresh: its cutters go well through it
      const sized = R.isSized(h.recipe), through = sized ? (h.recipe.params.thickness || h.recipe.params.height || 0) : 0;
      const want = guests.map(g => { const hole = voidPrism(g, h, 0); return { guest: g.id, key: meshKey(hole) + (sized ? "|" + JSON.stringify(h.recipe.params) : ""), hole, cutter: voidPrism(g, h, Math.max(0.5, g.void.depth * 0.05, through)) }; });
      const have = h.cut || [];
      if (have.length === want.length && have.every((c, i) => c.key === want[i].key)) continue;
      const m0 = h.mesh;
      let m = m0;
      try {
        if (sized) m = R.make(h.recipe);
        else if (have.length) m = await boolean("union", [m, ...have.map(c => c.hole)]);
        if (want.length) m = await boolean("difference", [m, ...want.map(c => c.cutter)]);
      } catch { hostNotice(h, "host_fail"); continue; }
      // the reader went on meanwhile: the next change syncs again
      if (run !== syncRun || objById(hid) !== h || h.mesh !== m0) return;
      h.mesh = { v: m.v.map(p => p.map(x => Math.round(x * 1e6) / 1e6)), f: m.f };
      h.cut = want.map(({ guest, key, hole }) => ({ guest, key, hole }));
      build(h);
      done = true;
    }
    if ((done || joined) && run === syncRun) { rebuildAll(); changed(); }
  }
  // an opening (a guest with a void and no body) for a hole pushed through a host: poly (world, on
  // the face it was drawn on), n the face's outward normal, depth how far it went
  function makeOpening(host, poly, n, depth) {
    const y = M.mul(n, -1), up = Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    const z0 = M.norm(M.sub(up, M.mul(y, M.dot(up, y)))), x = M.norm(M.cross(y, z0)), z = M.cross(x, y);
    const cen = M.mul(poly.reduce((a, p) => M.add(a, p), [0, 0, 0]), 1 / poly.length), c = M.add(cen, M.mul(y, depth / 2));
    const rm = new THREE.Matrix4().makeBasis(V(x), V(y), V(z)), e = new THREE.Euler().setFromRotationMatrix(rm, "XYZ");
    const loc = poly.map(p => { const d = M.sub(p, cen); return [r4(M.dot(d, x)), r4(M.dot(d, z))]; });
    const g = { id: SC.newId(), name: SC.uniqueName(scene.objects, t("kind_opening")), kind: "opening", color: "#9a5cf5", pos: c.map(r4), rot: [e.x, e.y, e.z].map(a => r4(a * 180 / Math.PI)),
      mesh: openingOutline(loc, depth), type: SC.newId("t"), parent: host.parent || "", made: "", host: host.id, void: { poly: loc, depth } };
    scene.objects.push(g);
    const hole = voidPrism(g, host, 0);
    host.cut = [...(host.cut || []), { guest: g.id, key: meshKey(hole), hole }];
    return g;
  }
  // an opening's look: its outline on both faces of the host, joined at the corners (it is picked by these lines)
  function openingOutline(loc, depth) {
    const n = loc.length, v = [...loc.map(([x, z]) => [x, -depth / 2, z]), ...loc.map(([x, z]) => [x, depth / 2, z])], e = [];
    for (let i = 0; i < n; i++) { e.push([i, (i + 1) % n], [n + i, n + (i + 1) % n], [i, n + i]); }
    return { v, f: [], e };
  }

  // ---------- sized shapes (walls, slabs, rooms, columns) ----------
  // new sizes: per-piece ones change this one; per-type ones change all its twins (scope "all") or
  // this one alone, which then takes a type of its own (scope "one")
  function setSized(id, changes, scope) {
    const o = objById(id);
    if (!o || !R.isSized(o.recipe)) return;
    const before = snapshot(), spec = R.RECIPES[o.recipe.type];
    const typeChange = Object.keys(changes).some(k => spec.perType.includes(k));
    let targets = [o];
    if (typeChange) {
      if (scope === "all") targets = scene.objects.filter(x => x.type === o.type && R.isSized(x.recipe) && x.recipe.type === o.recipe.type);
      else if (instancesOf(o) > 1) o.type = SC.newId("t");
    }
    for (const x of targets) {
      const params = { ...x.recipe.params };
      for (const [k, v] of Object.entries(changes)) if (x === o || spec.perType.includes(k)) params[k] = v;
      x.recipe = { type: x.recipe.type, params };
      x.mesh = R.make(x.recipe);
      x.cut = [];
    }
    rebuildAll(); commit(before); emit("select", sel);
  }

  // ---------- assemblies and storeys ----------
  // the selected things in one new thing (Takım yap): it stands at the middle of their bottom
  function makeAssembly() {
    const tops = sel.map(s => objById(s.id)).filter(Boolean);
    if (mode !== "object" || tops.length < 2) return "need_two";
    const before = snapshot(), pts = SC.withAll(scene, tops.map(o => o.id)).flatMap(o => worldV(o.id)), b = M.bounds(pts);
    const a = { id: SC.newId(), name: SC.uniqueName(scene.objects, t("kind_assembly")), kind: "assembly", color: tops[0].color,
      pos: [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4), rot: [0, 0, 0], mesh: { v: [], f: [] }, type: SC.newId("t"), parent: inside, made: "" };
    scene.objects.push(a);
    for (const o of tops) o.parent = a.id;
    sel = [{ id: a.id }];
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // its parts one level up (Parçalarına ayır); the thing itself goes
  function breakApart() {
    const tops = sel.map(s => objById(s.id)).filter(o => o && isContainer(o) && o.kind !== "storey");
    if (!tops.length) return "need_group";
    const before = snapshot(), freed = [];
    for (const a of tops) {
      for (const o of kids(a.id)) { o.parent = a.parent; freed.push(o); }
      // its guests stay (a window broken apart is its frame and glass; the wall heals)
      scene.objects = scene.objects.filter(o => o !== a);
      for (const o of scene.objects) if (o.host === a.id) delete o.host;
    }
    sel = freed.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // a new storey above the others; the first time, what is there becomes the ground floor
  function addStorey() {
    const before = snapshot(), name = (i) => (i === 0 ? t("storey_ground") : t("storey_n").replace("{n}", i));
    const H = U.toCm(U.unitOf(scene.unit) === "mm" ? 3000 : U.unitOf(scene.unit) === "cm" ? 300 : 3, scene.unit);
    let storeys = scene.objects.filter(o => o.kind === "storey");
    const mk = (i, z) => ({ id: SC.newId(), name: name(i), kind: "storey", color: "#9aa1ad", pos: [0, 0, z], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: SC.newId("t"), parent: "", made: "", elevation: z, height: H });
    if (!storeys.length) {
      const g = mk(0, 0);
      for (const o of scene.objects) if (!o.parent) o.parent = g.id;
      scene.objects.push(g);
      storeys = [g];
    }
    const top = storeys.reduce((a, b) => ((a.elevation || 0) > (b.elevation || 0) ? a : b));
    const st = mk(storeys.length, (top.elevation || 0) + (top.height || H));
    scene.objects.push(st);
    // the new storey stands on a slab over the storey below (to its walls' outer faces)
    if (AR.isReady()) { try { for (const q of AR.grossOutline(scene, top.id)) if (q.outline.length > 2) scene.objects.push(slabObject(q.outline, st)); } catch { /* no walls below */ } }
    inside = st.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
    return st;
  }
  // ---------- storeys as a chain: each one stands on the one below ----------
  const storeysUp = () => scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
  // a storey and all in it up or down by dz (positions are in the world)
  function shiftStorey(st, dz) {
    st.elevation = r4((st.elevation || 0) + dz);
    for (const x of [st, ...SC.descendants(scene, st.id)]) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)];
  }
  // a new level or floor-to-floor height: the storeys above follow, and the walls, rooms and columns
  // that stood up to the slab above grow or shrink with it
  function setStorey(id, ch) {
    const st = objById(id);
    if (!st || st.kind !== "storey") return;
    const before = snapshot(), e0 = st.elevation || 0, h0 = st.height || 300;
    if (ch.elevation != null && Math.abs(ch.elevation - e0) > 1e-6) {
      const dz = ch.elevation - e0;
      for (const x of storeysUp().filter(x => (x.elevation || 0) >= e0 - 1e-6)) shiftStorey(x, dz);
    }
    if (ch.height != null && Math.abs(ch.height - h0) > 1e-6) {
      const h = Math.max(WALL_T * 2, ch.height), dh = h - h0, top0 = Math.max(WALL_T, h0 - WALL_T);
      for (const x of storeysUp().filter(x => x !== st && (x.elevation || 0) > (st.elevation || 0) + 1e-6)) shiftStorey(x, dh);
      st.height = h;
      regenerating = true;
      for (const o of SC.descendants(scene, st.id)) {
        if (!R.isSized(o.recipe)) continue;
        // a stair climbs floor to floor: it follows the storey's height
        if (o.recipe.type === "stairs" && Math.abs((o.recipe.params.rise || 0) - h0) < 1e-3) { o.recipe = { ...o.recipe, params: { ...o.recipe.params, rise: h } }; o.mesh = R.make(o.recipe); continue; }
        if (!["wall", "room", "column"].includes(o.recipe.type) || Math.abs((o.recipe.params.height || 0) - top0) > 1e-3) continue;
        o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: h - WALL_T } };
        o.mesh = R.make(o.recipe); o.cut = [];
      }
      regenerating = false;
    }
    rebuildAll(); commit(before); emit("select", sel);
  }
  // the storey copied on top of the building (a typical floor): its things as twins of these
  function copyStorey(id) {
    const st = objById(id);
    if (!st || st.kind !== "storey") return;
    const before = snapshot(), all = storeysUp();
    // the storey right above is empty (just added): the copy fills it, it does not go on top of it
    const next = all[all.indexOf(st) + 1];
    if (next && !scene.objects.some(o => o.parent === next.id && o.kind !== "slab")) {
      // its own slab stays; the storey below's floor slab is not copied over it
      const own = scene.objects.some(o => o.parent === next.id);
      const kids = scene.objects.filter(o => o.parent === st.id && !(own && o.kind === "slab")), dz = (next.elevation || 0) - (st.elevation || 0);
      const made = copyTree(kids, [0, 0, dz]);
      for (const c of made) c.parent = next.id;
      inside = next.id; sel = [];
      rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
      return next;
    }
    const top = all[all.length - 1], z = (top.elevation || 0) + (top.height || 300), dz = z - (st.elevation || 0);
    const made = copyTree([st], [0, 0, dz]);
    const c = made[0];
    c.elevation = r4(z); c.height = st.height;
    c.name = SC.uniqueName(scene.objects.filter(x => x !== c), t("storey_n").replace("{n}", all.filter(x => (x.elevation || 0) >= 0).length));
    inside = c.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
    return c;
  }
  // a storey under the lowest (a basement), as high as the ground floor
  function addStoreyBelow() {
    const all = storeysUp();
    if (!all.length) { addStorey(); return; }
    const low = all[0], H = low.height || 300, before = snapshot();
    const st = { id: SC.newId(), name: SC.uniqueName(scene.objects, t("storey_basement")), kind: "storey", color: "#9aa1ad", pos: [0, 0, r4((low.elevation || 0) - H)], rot: [0, 0, 0], mesh: { v: [], f: [] }, type: SC.newId("t"), parent: "", made: "", elevation: r4((low.elevation || 0) - H), height: H };
    scene.objects.push(st);
    inside = st.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
  }
  // shown or hidden (an eye in the tree)
  function setHidden(id, hidden) {
    const o = objById(id);
    if (!o) return;
    const before = snapshot();
    o.hidden = !!hidden;
    if (!hidden) delete o.hidden;
    // new shapes would go into a hidden place: the reader steps out to the place around it
    if (hidden && inside && (inside === id || SC.ancestors(scene, objById(inside)).some(a => a.id === id))) {
      inside = o.parent || "";
      sel = []; rebuildAll(); emit("inside", inside); emit("select", sel);
    }
    applyDim(); commit(before);
  }
  // ---------- curves into shapes ----------
  const worldCurve = (o) => { const m = SC.matrixOf(o); return C.sample(o.curve).map(p => V(p).applyMatrix4(m).toArray()); };
  // a new object from a world mesh, standing at the middle of its bottom
  function addMeshObject(mesh, name, color) {
    const b = M.bounds(mesh.v), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4);
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, name), color: color || SC.COLORS[scene.objects.length % SC.COLORS.length],
      pos: c, rot: [0, 0, 0], mesh: { ...mesh, v: mesh.v.map(p => M.sub(p, c).map(r4)) }, made: "", type: SC.newId("t"), parent: home(), kind: "shape" };
    scene.objects.push(o);
    return o;
  }
  // ---------- empty places (what a deleted face leaves) filled again ----------
  const gapTol = () => Math.max(0.05, step / 50);
  // in the object's own frame: a world point, and a world direction
  const toLocal = (o) => { const inv = SC.matrixOf(o).invert(); return (p) => V(p).applyMatrix4(inv).toArray(); };
  // the place lies in the drawing's plane, inside the drawn outline (its corners may be on it)
  function covers(poly, g, o, loc, nWorld) {
    const n = M.norm(V(nWorld).transformDirection(SC.matrixOf(o).invert()).toArray());
    if (Math.abs(M.dot(n, g.n)) < 0.999) return false;
    const P = poly.map(loc), [u, w] = M.basis(n), to2 = (p) => [M.dot(p, u), M.dot(p, w)], P2 = P.map(to2), tol = gapTol();
    if (Math.abs(M.dot(M.sub(o.mesh.v[g.loop[0]], P[0]), n)) > tol) return false;
    return g.loop.every(i => { const q = to2(o.mesh.v[i]); return M.inPoly(q, P2) || P2.some((a, k) => segDist2(q, a, P2[(k + 1) % P2.length]) < tol); });
  }
  // the line drawn lies on the place's edge
  function alongEdge(pts, g, o, loc) {
    const [a, b] = pts.map(loc), mid = M.mul(M.add(a, b), 0.5), tol = gapTol(), L = g.loop.map(i => o.mesh.v[i]);
    const on = (p) => L.some((x, k) => segDist3(p, x, L[(k + 1) % L.length]) < tol);
    return M.len(M.sub(a, b)) > tol && on(a) && on(b) && on(mid);
  }
  function segDist2(p, a, b) {
    const d = [b[0] - a[0], b[1] - a[1]], l2 = d[0] * d[0] + d[1] * d[1];
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l2)) : 0;
    return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]);
  }
  function segDist3(p, a, b) {
    const d = M.sub(b, a), l2 = M.dot(d, d), t = l2 ? Math.max(0, Math.min(1, M.dot(M.sub(p, a), d) / l2)) : 0;
    return M.len(M.sub(p, M.add(a, M.mul(d, t))));
  }
  // the places of the things one can work on (in the place the reader is in, shown, free shapes) that
  // want(gap, object, toLocal) picks are filled; the new faces are selected -> how many
  function fillGapsWhere(want, objs) {
    const list = objs || scene.objects.filter(o => o.mesh && o.mesh.f.length && !o.recipe && !o.curve && insideOf(o) && !hiddenOf(o));
    const before = snapshot(), picked = [];
    let filled = 0;
    for (const o of list) {
      const loc = toLocal(o), n0 = o.mesh.f.length, r = M.fillGaps(o.mesh, (g) => want(g, o, loc));
      if (!r.filled) continue;
      o.mesh = r.mesh; filled += r.filled;
      for (let fi = n0; fi < r.mesh.f.length; fi++) picked.push({ id: o.id, kind: "face", key: fi });
      propagate(o);
    }
    if (!filled) return 0;
    mode = "face"; emit("mode", mode);
    sel = picked;
    rebuildAll(); commit(before); emit("select", sel);
    emit("notice", "gap_filled");
    return filled;
  }
  // flat closed curves filled with a face (a drawn outline becomes something to pull); with no curve
  // selected, the empty places of the selected things (or of the selected edges) are filled
  function faceFromCurves() {
    const objs = selObjects().filter(o => o.curve);
    if (!objs.length) {
      const edges = sel.filter(s => s.kind === "edge"), has = (g, o) => g.loop.some((a, k) => {
        const b = g.loop[(k + 1) % g.loop.length];
        return edges.some(e => e.id === o.id && ((e.key[0] === a && e.key[1] === b) || (e.key[0] === b && e.key[1] === a)));
      });
      const things = selObjects().filter(o => !o.curve && !o.recipe);
      if (things.length && fillGapsWhere((g, o) => !edges.length || has(g, o), things)) return "";
      return things.length ? "no_gap" : "need_curve";
    }
    const before = snapshot(), made = [];
    for (const o of objs) {
      if (!o.curve.closed) continue;
      const m = S.faceFrom(worldCurve(o));
      if (!m) continue;
      made.push(addMeshObject(m, o.name, o.color));
      scene.objects = scene.objects.filter(x => x !== o);
    }
    if (!made.length) return "face_fail";
    mode = "object"; emit("mode", mode);
    sel = made.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // curves that meet end to end become one
  function weldCurves() {
    const objs = selObjects().filter(o => o.curve && !o.curve.closed);
    if (objs.length < 2) return "need_curves";
    const w = S.weld(objs.map(worldCurve), Math.max(1e-3, step / 100));
    if (!w) return "weld_fail";
    const before = snapshot();
    const b = M.bounds(w.pts), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4);
    const o = { id: SC.newId(), name: objs[0].name, color: objs[0].color, pos: c, rot: [0, 0, 0], mesh: null, made: "", type: SC.newId("t"), parent: home(), kind: "shape" };
    setCurve(o, { type: "poly", pts: w.pts.map(p => M.sub(p, c).map(r4)), closed: w.closed, seg: 8 });
    scene.objects = scene.objects.filter(x => !objs.includes(x));
    scene.objects.push(o);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // a profile (a flat object of one face) carried along a path (a curve, or another flat face's outline)
  function sweepSelection() {
    const objs = selObjects();
    if (objs.length !== 2) return "need_sweep";
    const oneFace = (o) => !o.curve && o.mesh.f.length === 1;
    let profile, path;
    if (objs[0].curve && oneFace(objs[1])) [path, profile] = objs;
    else if (objs[1].curve && oneFace(objs[0])) [profile, path] = objs;
    else if (oneFace(objs[0]) && oneFace(objs[1])) [profile, path] = objs;
    else return "need_sweep";
    const pw = worldV(profile.id), loops = profile.mesh.f[0].map(l => l.map(i => pw[i]));
    let pts, closed;
    if (path.curve) { pts = worldCurve(path); closed = path.curve.closed; }
    else { const w = worldV(path.id); pts = path.mesh.f[0][0].map(i => w[i]); closed = true; }
    const m = S.sweep(loops, pts, closed);
    if (!m) return "sweep_fail";
    const before = snapshot();
    const o = addMeshObject(m, t("shape_sweep"), profile.color);
    scene.objects = scene.objects.filter(x => x !== profile);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // a ground surface through the selected curves' points (contour lines at their heights)
  let lastTerrain = null;
  function terrainFromSelection(base = 0) {
    const objs = selObjects();
    const pts = objs.flatMap(o => (o.curve ? worldCurve(o) : worldV(o.id)));
    if (pts.length < 3) return "need_contours";
    const m = S.terrain(pts, { base });
    if (!m) return "terrain_fail";
    const before = snapshot();
    const o = addMeshObject(m, t("shape_terrain"), "#7fa86a");
    o.smooth = 45; o.softFlat = true; o.kind = "terrain";
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    lastTerrain = { id: o.id, pts, before, at: steps };
    return "";
  }
  // a number typed after a terrain: the depth of the solid under it (a site model to print)
  function terrainBase(cm) {
    const o = objById(lastTerrain.id);
    if (!o) return "bad";
    const m = S.terrain(lastTerrain.pts, { base: Math.max(0, cm) });
    if (!m) return "terrain_fail";
    const b = M.bounds(m.v), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4);
    o.pos = c; o.mesh = { v: m.v.map(p => M.sub(p, c).map(r4)), f: m.f };
    rebuildAll(); changed(); emit("select", sel);
    return "";
  }

  // ---------- ground: stamp, drape, finer, flip ----------
  // the surface of the two selected: the one that is not a closed solid, else the one wider on the ground
  function pickGround(objs) {
    const area = (o) => { const b = M.bounds(worldV(o.id)); return (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]); };
    const open = objs.filter(o => !o.curve && !M.isClosed(o.mesh));
    if (open.length === 1) return open[0];
    return objs.filter(o => !o.curve).sort((a, b) => area(b) - area(a))[0];
  }
  // a building pressed into the ground: flat under it, sloping back over a margin around it
  let lastStamp = null;
  function stampSelection() {
    const objs = selObjects();
    if (objs.length !== 2) return "need_stamp";
    const ground = pickGround(objs), thing = objs.find(o => o !== ground);
    if (!ground || !thing || thing.curve) return "need_stamp";
    const w = worldV(thing.id), b = M.bounds(w);
    // its outline from above: its lowest face that looks down, or its box
    let foot = null, low = Infinity;
    thing.mesh.f.forEach((f, i) => {
      const n = V(M.faceNormal(thing.mesh, i)).transformDirection(SC.matrixOf(thing)).toArray();
      const z = Math.min(...f[0].map(k => w[k][2]));
      if (n[2] < -0.9 && z < low) { low = z; foot = f[0].map(k => [w[k][0], w[k][1]]); }
    });
    if (!foot) foot = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]];
    const margin = Math.max(step * 2, 0.15 * Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]));
    lastStamp = { id: ground.id, thing: thing.id, foot, z: b.lo[2], before: snapshot(), mesh0: M.clone(ground.mesh) };
    const r = stampWith(margin, true);
    if (r) { lastStamp = null; return r; }
    lastStamp.at = steps;
    sel = [{ id: ground.id }];
    emit("select", sel);
    return "";
  }
  function stampWith(margin, first) {
    const g = objById(lastStamp.id);
    if (!g) return "bad";
    const src = { v: SC.worldPoints({ ...g, mesh: lastStamp.mesh0 }), f: lastStamp.mesh0.f };
    const closed = M.isClosed(src), bottom = Math.min(...src.v.map(p => p[2]));
    const fb = M.bounds(lastStamp.foot.map(p => [p[0], p[1], 0])), fine = Math.max(step, Math.max(fb.hi[0] - fb.lo[0], fb.hi[1] - fb.lo[1]) / 12);
    let m = S.stamp(src, lastStamp.foot, lastStamp.z, Math.max(0, margin), fine, 0);
    if (!m) return "stamp_fail";
    if (closed) m = S.stamp(src, lastStamp.foot, lastStamp.z, Math.max(0, margin), fine, Math.max(step, Math.min(...m.v.map(p => p[2])) - bottom));
    if (!first) restore(lastStamp.before);
    const o = objById(lastStamp.id);
    o.mesh = { v: SC.toLocal(o, m).v.map(p => p.map(r4)), f: m.f };
    rebuildAll();
    if (first) commit(lastStamp.before); else { redoStack = []; changed(); }
    return "";
  }
  // curves laid on the ground surface (a road, a path): new curves that follow it
  function drapeSelection() {
    const objs = selObjects(), curves = objs.filter(o => o.curve), ground = pickGround(objs.filter(o => !o.curve));
    if (!curves.length || !ground) return "need_drape";
    const gm = { v: worldV(ground.id), f: ground.mesh.f }, gb = M.bounds(gm.v);
    const fine = Math.max(step / 2, Math.max(gb.hi[0] - gb.lo[0], gb.hi[1] - gb.lo[1]) / 150);
    const before = snapshot(), made = [];
    for (const c of curves) {
      const pts = S.drape(worldCurve(c), c.curve.closed, gm, fine, fine / 20);
      const b = M.bounds(pts), at = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]].map(r4);
      const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, c.name), color: c.color, pos: at, rot: [0, 0, 0], mesh: null, made: "", type: SC.newId("t"), parent: home(), kind: "shape" };
      setCurve(o, { type: "poly", pts: pts.map(p => M.sub(p, at).map(r4)), closed: c.curve.closed, seg: 8 });
      scene.objects.push(o); made.push(o);
    }
    mode = "object"; emit("mode", mode);
    sel = made.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // finer triangles: the selected faces (face mode), or all of the selected objects
  function detailSelection() {
    const objs = selObjects().filter(o => !o.curve);
    if (!objs.length) return "need_sel";
    const before = snapshot();
    let n = 0;
    for (const o of objs) {
      const faces = mode === "face" ? sel.filter(s => s.id === o.id && s.kind === "face").map(s => s.key) : o.mesh.f.map((_, i) => i);
      const tri = faces.filter(i => o.mesh.f[i].length === 1 && o.mesh.f[i][0].length === 3);
      if (!tri.length || o.mesh.f.length + tri.length * 3 > 60000) continue;
      o.mesh = S.subdivide(o.mesh, tri); n += tri.length; propagate(o);
    }
    if (!n) { return "detail_none"; }
    sel = sel.filter(s => !s.kind);
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // the edge between two triangles turned the other way
  function flipSelection() {
    const e = sel.find(s => s.kind === "edge");
    if (!e) return "need_edge";
    const o = objById(e.id), m = S.flipEdge(o.mesh, e.key[0], e.key[1]);
    if (!m) return "flip_fail";
    const before = snapshot();
    o.mesh = m; propagate(o);
    sel = [];
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }

  // ---------- rounding and chamfering edges ----------
  // the edges to work on: the selected ones (edge mode), or every edge of the selected objects
  // where two faces meet at an angle -> [{id, ends: [[a, b], ...]}]
  function edgeTargets() {
    const out = [];
    for (const o of selObjects()) {
      if (o.curve || !M.isClosed(o.mesh)) continue;
      let list;
      if (mode === "edge") list = sel.filter(s => s.id === o.id && s.kind === "edge").map(s => s.key);
      else {
        const nr = o.mesh.f.map((_, i) => M.faceNormal(o.mesh, i));
        list = M.edges(o.mesh).filter(e => e.faces.length === 2 && M.dot(nr[e.faces[0]], nr[e.faces[1]]) < Math.cos(Math.PI / 36)).map(e => [e.a, e.b]);
      }
      if (list.length) out.push({ id: o.id, ends: list.map(([a, b]) => [o.mesh.v[a].slice(), o.mesh.v[b].slice()]) });
    }
    return out;
  }
  let lastRound = null;
  async function roundSelection(kind, r) {
    if (!live(lastRound)) lastRound = null;
    const targets = lastRound && r != null ? lastRound.targets : edgeTargets();
    if (!targets.length) return { err: "need_round" };
    if (r == null) {
      let shortest = Infinity;
      for (const tg of targets) for (const [a, b] of tg.ends) shortest = Math.min(shortest, M.len(M.sub(b, a)));
      r = Math.max(1e-3, Math.min(step * 2, shortest * 0.2));
    }
    // the radius fits in half of the shortest edge it touches (else the cuts eat the solid)
    let shortest = Infinity;
    for (const tg of targets) for (const [a, b] of tg.ends) shortest = Math.min(shortest, M.len(M.sub(b, a)));
    if (r > shortest / 2) return { err: "round_big", max: shortest / 2 };
    const before = lastRound && r != null && lastRound.targets === targets ? lastRound.before : snapshot();
    if (lastRound && lastRound.targets === targets) restore(before);
    let done = 0, skipped = 0;
    for (const tg of targets) {
      const o = objById(tg.id);
      if (!o) continue;
      let res;
      try { res = await roundEdges(o.mesh, tg.ends, r, kind === "chamfer" ? 1 : 8); }
      catch { restore(before); return { err: "round_fail" }; }
      o.mesh = { v: res.mesh.v.map(p => p.map(x => Math.round(x * 1e6) / 1e6)), f: res.mesh.f };
      o.made = o.made || "";
      done += res.done; skipped += res.skipped;
      propagate(o);
    }
    mode = "object"; emit("mode", mode);
    sel = targets.map(tg => ({ id: tg.id }));
    rebuildAll();
    if (lastRound && lastRound.targets === targets) { redoStack = []; changed(); } else commit(before);
    lastRound = { kind, targets, before, r, at: steps };
    emit("select", sel);
    return { done, skipped, r };
  }

  // ---------- section ----------
  // n: the side to take away (the face's own way); through p. null: no section
  // the cut surface of every closed solid on the section plane, filled (poché), as on a drawing
  const caps = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x2b2e33, side: THREE.DoubleSide }));
  caps.frustumCulled = false; caps.renderOrder = 3; world.add(caps);
  function drawCaps() {
    caps.geometry.dispose(); caps.geometry = new THREE.BufferGeometry(); caps.visible = false;
    if (!section) return;
    const n = section.n, d0 = M.dot(n, section.p), [u, w] = M.basis(n), pos = [];
    for (const o of scene.objects) {
      if (!o.mesh.f.length || hiddenOf(o) || o.kind === "room" || o.kind === "parcel" || !M.isClosed(o.mesh)) continue;
      const W = worldV(o.id), { tris } = M.triangulate(o.mesh), segs = [];
      for (const tr of tris) {
        const ds = tr.map(i => M.dot(n, W[i]) - d0), cut = [];
        for (let k = 0; k < 3; k++) {
          const a = tr[k], b = tr[(k + 1) % 3], da = ds[k], db = ds[(k + 1) % 3];
          if ((da < 0) !== (db < 0)) { const t2 = da / (da - db); cut.push(M.add(W[a], M.mul(M.sub(W[b], W[a]), t2))); }
        }
        if (cut.length === 2) segs.push(cut);
      }
      if (!segs.length) continue;
      // the pieces joined into loops, then filled (a loop inside another is its hole)
      const key = (p) => p.map(x => Math.round(x * 100)).join(","), next = new Map();
      for (const [a, b] of segs) { (next.get(key(a)) || next.set(key(a), []).get(key(a))).push(b); (next.get(key(b)) || next.set(key(b), []).get(key(b))).push(a); }
      const used = new Set(), loops = [];
      for (const [a] of segs) {
        if (used.has(key(a))) continue;
        const loop = [a]; used.add(key(a));
        let cur = a, guard = 0;
        while (guard++ < 100000) {
          const nx = (next.get(key(cur)) || []).find(q => !used.has(key(q)));
          if (!nx) break;
          loop.push(nx); used.add(key(nx)); cur = nx;
        }
        if (loop.length >= 3) loops.push(loop.map(p => new THREE.Vector2(M.dot(p, u), M.dot(p, w))));
      }
      const area = (l) => THREE.ShapeUtils.area(l);
      const outers = loops.filter(l => true).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
      const inPoly2 = (pt, l) => M.inPoly([pt.x, pt.y], l.map(q => [q.x, q.y]));
      const placed = [];
      for (const l of outers) {
        const host = placed.find(h => inPoly2(l[0], h.outer) && !h.holes.some(x => inPoly2(l[0], x)));
        if (host && host.depth % 2 === 0) host.holes.push(l); else placed.push({ outer: l, holes: [], depth: host ? host.depth + 1 : 0 });
      }
      for (const { outer, holes } of placed) {
        const o2 = area(outer) < 0 ? outer.slice().reverse() : outer, hs = holes.map(h => (area(h) > 0 ? h.slice().reverse() : h));
        const all = [...o2, ...hs.flat()], faces = THREE.ShapeUtils.triangulateShape(o2, hs);
        for (const f of faces) for (const i of f) { const q = all[i]; pos.push(...M.add(M.add(M.mul(u, q.x), M.mul(w, q.y)), M.mul(n, d0))); }
      }
    }
    if (!pos.length) return;
    caps.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    caps.visible = true;
  }
  function setSection(n, p) {
    if (!n) { section = null; renderer.clippingPlanes = []; drawCaps(); emit("section", null); invalidate(); return; }
    const plane = new THREE.Plane(V(M.mul(n, -1)), M.dot(n, p));
    // a little past the face, so that the face itself stays
    plane.constant += Math.max(1e-3, step / 100);
    section = { n, p, plane };
    renderer.clippingPlanes = [plane];
    drawCaps();
    emit("section", section);
    invalidate();
  }

  // ---------- the library ----------
  let placing = null;    // {type, params}
  // an item: one object of its kind (a window, furniture) with its parts, standing at pos turned by
  // rot (degrees about z); typeKey: its type (twins share it). -> [the item, ...its parts]
  function itemObjects(type, params, pos, rot, typeKey, id) {
    const parts = L.make(type, params), p0 = parts[0] ? parts[0].params : L.paramsOf(type, params);
    const kind = LIB_KIND[type] || "furniture", key = typeKey || "lib:" + L.keyOf(type, p0);
    const item = { id: id || SC.newId(), name: SC.uniqueName(scene.objects, t("lib_" + type)), kind, color: parts[0] ? parts[0].color : "#888888",
      pos: pos.map(r4), rot: [0, 0, r4(rot)], mesh: { v: [], f: [] }, type: key, parent: home(), made: "", recipe: { type, params: { ...p0 } } };
    // a window or a door opens its wall: a void as big as it, as deep as the wall
    if (KINDS[kind].guest) item.void = { poly: [[-p0.width / 2, 0], [p0.width / 2, 0], [p0.width / 2, p0.height], [-p0.width / 2, p0.height]], depth: p0.depth || 20 };
    return [item, ...parts.map(p => ({
      id: SC.newId(), name: t("part_" + p.part), kind: "shape", color: p.color, pos: pos.map(r4), rot: [0, 0, r4(rot)],
      mesh: { v: p.mesh.v.map(q => q.map(r4)), f: p.mesh.f }, made: "", type: key + ":" + p.part, parent: item.id, part: p.part, ...(p.opacity ? { opacity: p.opacity } : {}),
    }))];
  }
  // where the item goes under the pointer: on the ground or a face looking up; on a wall for a window or a door
  function placeAt() {
    const item = L.ITEMS[placing.type], hit = hitAt();
    if (item.kind === "wall") {
      if (!hit) return null;
      const o = objById(hit.id), Mw = SC.matrixOf(o), n = M.norm(V(M.faceNormal(o.mesh, hit.fi)).transformDirection(Mw).toArray());
      if (Math.abs(n[2]) > 0.2) return null;
      // windows and doors go in walls (a box is made a wall with Nedir? -> Duvar)
      if (o.kind !== "wall") return { notWall: true };
      const h = M.norm([n[0], n[1], 0]), u = [-h[1], h[0], 0];
      const fw = o.mesh.f[hit.fi][0].map(i => V(o.mesh.v[i]).applyMatrix4(Mw).toArray());
      // the sill is measured from the floor of the wall's storey (its level), as on a drawing
      const zb = floorOf(o);
      const p = L.paramsOf(placing.type, placing.params), bottom = zb + (placing.type === "window" ? p.sill : 0);
      // along the wall: on the grid step
      let c = hit.point;
      const off = snapLen(M.dot(M.sub(c, fw[0]), u));
      c = M.add(fw[0], M.mul(u, off)); c = [c[0], c[1], bottom];
      // the wall's thickness: to its parallel back face
      let depth = 0;
      o.mesh.f.forEach((f, g) => {
        if (g === hit.fi) return;
        const ng = V(M.faceNormal(o.mesh, g)).transformDirection(Mw).toArray();
        if (M.dot(ng, n) > -0.999) return;
        const dd = M.dot(M.sub(c, V(o.mesh.v[f[0][0]]).applyMatrix4(Mw).toArray()), n);
        if (dd > 1e-6 && (!depth || dd < depth)) depth = dd;
      });
      return { wall: true, o, fi: hit.fi, n: h, u, c, w: p.width, h: p.height, depth, rot: Math.atan2(h[0], -h[1]) * 180 / Math.PI };
    }
    // furniture stands on a face that looks up (a floor, a table), else on the ground
    let s = null;
    if (hit) {
      const o = objById(hit.id), n = V(M.faceNormal(o.mesh, hit.fi)).transformDirection(SC.matrixOf(o)).toArray();
      if (n[2] > 0.7) s = { p: hit.point };
    }
    // nothing under it: the floor of the storey the reader is in
    if (!s) { const g = new THREE.Vector3(); if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -baseZ()), g)) s = { p: g.toArray() }; }
    if (!s) return null;
    const p = snapOn && !altDown ? [Math.round(s.p[0] / step) * step, Math.round(s.p[1] / step) * step, s.p[2]] : s.p;
    return { wall: false, c: p, rot: 0 };
  }
  function placeHover() {
    const at = placeAt(), segs = [];
    if (at && at.wall) {
      const a = M.sub(at.c, M.mul(at.u, at.w / 2)), b = M.add(at.c, M.mul(at.u, at.w / 2)), up = [0, 0, at.h];
      const q = [a, b, M.add(b, up), M.add(a, up)];
      q.forEach((x, i) => segs.push(...x, ...q[(i + 1) % 4]));
    } else if (at && !at.notWall && placing.type === "stairs") {
      const fp = stairFit(at.c), z = fp.z;
      fp.ring.forEach((x, i) => { const y = fp.ring[(i + 1) % fp.ring.length]; segs.push(x[0], x[1], z + 1, y[0], y[1], z + 1); });
      // the way up: a line along the flight from its foot
      segs.push(fp.foot[0], fp.foot[1], z + 1, fp.head[0], fp.head[1], z + 1);
    } else if (at && !at.notWall) {
      const parts = L.make(placing.type, placing.params), b = M.bounds(parts.flatMap(x => x.mesh.v));
      const lo = M.add(at.c, b.lo), hi = M.add(at.c, b.hi);
      const c = [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]];
      for (const z of [lo[2], hi[2]]) c.forEach((x, i) => segs.push(x[0], x[1], z, c[(i + 1) % 4][0], c[(i + 1) % 4][1], z));
      c.forEach(x => segs.push(x[0], x[1], lo[2], x[0], x[1], hi[2]));
    }
    setSegs(sketch, segs);
    invalidate();
  }
  async function placeClick() {
    const at = placeAt();
    if (!at || at.notWall) { emit("notice", at && at.notWall ? "not_wall" : L.ITEMS[placing.type].kind === "wall" ? "need_wall" : "need_place"); return; }
    // a stair: made from the storey's height (floor to floor), and it opens the slab above
    if (placing.type === "stairs") { placeStairs(at.c); return; }
    const before = snapshot();
    let params = { ...placing.params }, made;
    if (at.wall) {
      // a guest of the wall: its void opens the wall (and heals it when it moves or goes)
      if (at.depth > 0) params.depth = at.depth;
      made = itemObjects(placing.type, params, M.sub(at.c, M.mul(at.n, (at.depth || 0) / 2)), at.rot);
      made[0].host = at.o.id;
      made[0].parent = at.o.parent || "";
      for (const x of made.slice(1)) x.parent = made[0].id;
    } else made = itemObjects(placing.type, params, at.c, 0);
    scene.objects.push(...made);
    mode = "object"; emit("mode", mode);
    sel = [{ id: made[0].id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // ---------- placing by a script (a lesson page, an example model): no pointer ----------
  // An item at a point p (world, cm): a window or a door goes into the wall face nearest to p, at the
  // point on that face nearest to p (its sill from the storey's floor); furniture stands at p on the
  // floor of the storey one is in, turned rot degrees; stairs as the stair tool places them.
  function placeItem(type, params = {}, p, rot = 0) {
    const item = L.ITEMS[type];
    if (!item || !p) return null;
    if (type === "stairs") { placing = { type, params }; stairTurn = rot == null ? null : rot; placeStairs([p[0], p[1], baseZ()]); placing = null; stairTurn = null; return sel[0] && sel[0].id; }
    const before = snapshot();
    let made;
    if (item.kind === "wall") {
      let best = null;
      for (const o of scene.objects) {
        if (o.kind !== "wall" || !R.isSized(o.recipe) || hiddenOf(o)) continue;
        if (Math.abs(floorOf(o) - baseZ()) > 1 && objById(inside)) continue;
        const Mw = SC.matrixOf(o);
        for (const ring of R.wallFootprint(o.recipe.params)) {
          const P = ring.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; });
          P.forEach((a, i) => { const b = P[(i + 1) % P.length], d = P2.pointSegDist([p[0], p[1]], a, b); if (!best || d < best.d) best = { d, o, a, b }; });
        }
      }
      if (!best) return null;
      const { o, a, b } = best, L0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0, 0];
      let h = [-u[1], u[0], 0];
      if ((p[0] - a[0]) * h[0] + (p[1] - a[1]) * h[1] < 0) h = [-h[0], -h[1], 0];
      // a face that looks into the wall (an inner face seen from inside) is fine: the item spans the wall
      const t = Math.max(0, Math.min(L0, (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1])), T = o.recipe.params.thickness;
      const pp = L.paramsOf(type, params), bottom = floorOf(o) + (type === "window" ? pp.sill : 0);
      const c = [a[0] + u[0] * t, a[1] + u[1] * t, bottom], rotW = Math.atan2(h[0], -h[1]) * 180 / Math.PI;
      made = itemObjects(type, { ...params, depth: T }, M.sub(c, M.mul(h, T / 2)), rotW);
      made[0].host = o.id; made[0].parent = o.parent || "";
      for (const x of made.slice(1)) x.parent = made[0].id;
    } else made = itemObjects(type, params, [p[0], p[1], baseZ()], rot || 0);
    scene.objects.push(...made);
    mode = "object"; emit("mode", mode);
    sel = [{ id: made[0].id }];
    rebuildAll(); commit(before); emit("select", sel);
    return made[0].id;
  }
  // a room filling the space walls close round p, named
  async function addRoomAt(p, name) {
    const st = storeyHere();
    let r = null;
    try { await AR.ready(); r = await AR.roomAt(scene, [p[0], p[1]], st ? st.id : ""); } catch { r = null; }
    if (!r) return null;
    const z = st ? st.elevation || 0 : baseZ(), H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280;
    const b = M.bounds(r.outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const recipe = { type: "room", params: { outline: r.outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), height: H } };
    const before = snapshot();
    const o = { id: SC.newId(), name: name || SC.uniqueName(scene.objects, KINDS.room[opts.ui === "en" ? "en" : "tr"]), kind: "room", color: "#7fb4e6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe, seed: [r4(p[0]), r4(p[1])] };
    scene.objects.push(o);
    sel = [{ id: o.id }]; rebuildAll(); commit(before); emit("select", sel);
    return o.id;
  }
  // a slab filling the building's outline round p (to the walls' outer faces), at the storey's level
  async function addSlabAt(p) {
    const st = storeyHere();
    let piece = null;
    try { await AR.ready(); piece = AR.grossOutline(scene, st ? st.id : "").find(q => AR.inPoly([p[0], p[1]], q.outline)); } catch { piece = null; }
    return piece ? makeSlab(piece.outline, st).id : null;
  }
  // A stair placed at c: its storey's rise, turned (0, 90, 180, 270 deg) so that the flight runs where no
  // wall is (the reader's own turn, with the arrow keys, comes first) -> {recipe, z, rot, ring, foot, head}
  let stairTurn = null;   // null: find the turn; else the turn the reader chose (deg)
  function stairFit(c) {
    const st = SC.storeyOf(scene, objById(inside) || {}) || (objById(inside) && objById(inside).kind === "storey" ? objById(inside) : null);
    const rise = st ? st.height || 300 : 300, z = st ? st.elevation || 0 : c[2];
    const recipe = { type: "stairs", params: { rise, width: 100, shape: "straight", ...(placing && placing.params && placing.params.shape ? { shape: placing.params.shape } : {}) } };
    const fp = R.measures(recipe).footprint || [[-50, 0], [50, 0], [50, 460], [-50, 460]];
    // each wall from above: its outline, and for a closed ring the hole inside it
    const walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && Math.abs(floorOf(o) - z) < 1).map(o => {
      const Mw = SC.matrixOf(o); return R.wallFootprint(o.recipe.params).map(r => r.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
    });
    const turnRing = (deg) => { const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); return fp.map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co]); };
    const hits = (ring) => walls.some(([out, hole]) => !hole ? overlap2(ring, out) : crosses2(ring, out) || crosses2(ring, hole) || ring.some(p => M.inPoly(p, out) && !M.inPoly(p, hole)));
    let rot = stairTurn;
    if (rot == null) rot = [0, 90, 180, 270].find(d => !hits(turnRing(d))) ?? 0;
    const ring = turnRing(rot), a = rot * Math.PI / 180, run = Math.max(...fp.map(q => q[1]));
    return { recipe, z, rot, ring, foot: [c[0], c[1]], head: [c[0] - Math.sin(a) * run, c[1] + Math.cos(a) * run] };
  }
  // two outlines from above overlap (an edge crosses, or one has a corner inside the other)
  function crosses2(A, B) {
    const X = (p, q, r, t) => { const d = (q[0] - p[0]) * (t[1] - r[1]) - (q[1] - p[1]) * (t[0] - r[0]); if (Math.abs(d) < 1e-9) return false;
      const u = ((r[0] - p[0]) * (t[1] - r[1]) - (r[1] - p[1]) * (t[0] - r[0])) / d, v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d; return u > 1e-6 && u < 1 - 1e-6 && v > 1e-6 && v < 1 - 1e-6; };
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (X(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true;
    return false;
  }
  function overlap2(A, B) { return crosses2(A, B) || A.some(p => M.inPoly(p, B)) || B.some(p => M.inPoly(p, A)); }
  function placeStairs(c) {
    const fit = stairFit(c), recipe = fit.recipe, z = fit.z;
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.stairs[opts.ui === "en" ? "en" : "tr"]), kind: "stairs", color: "#c8c2b6",
      pos: [r4(c[0]), r4(c[1]), r4(z)], rot: [0, 0, fit.rot], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe };
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    stairVoid(o);
  }
  // the slab the stair reaches (its top at the stair's top) gets a hole over the stair (a stair well)
  async function stairVoid(o) {
    const ms = R.measures(o.recipe), top = o.pos[2] + (o.recipe.params.rise || 0), Mw = SC.matrixOf(o);
    if (!ms.footprint || ms.footprint.length < 3) return;
    const foot = ms.footprint.map(([x, y]) => V([x, y, 0]).applyMatrix4(Mw).toArray());
    const fb = M.bounds(foot);
    const slab = scene.objects.find(x => x.kind === "slab" && !hiddenOf(x) && (() => { const b = M.bounds(worldV(x.id)); return Math.abs(b.hi[2] - top) < 1 && b.lo[0] < fb.hi[0] && b.hi[0] > fb.lo[0] && b.lo[1] < fb.hi[1] && b.hi[1] > fb.lo[1]; })());
    if (!slab || !M.isClosed(slab.mesh)) return;
    const b = M.bounds(worldV(slab.id)), ring = foot.map(p => [p[0], p[1]]);
    const v = [...ring.map(([x, y]) => [x, y, b.lo[2] - 5]), ...ring.map(([x, y]) => [x, y, b.hi[2] + 5])], n = ring.length;
    const f = [[ring.map((_, i) => i).reverse()], [ring.map((_, i) => n + i)]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
    const cutter = M.orient({ v, f }).mesh, m0 = slab.mesh;
    let res = null;
    try { res = await boolean("difference", [SC.worldMesh(slab), cutter]); } catch { res = null; }
    if (!res || objById(slab.id) !== slab || slab.mesh !== m0) return;
    const before = snapshot();
    slab.mesh = SC.toLocal(slab, res); slab.mesh.v = slab.mesh.v.map(p => p.map(r4));
    if (R.isSized(slab.recipe)) { slab.wasSized = slab.recipe; delete slab.recipe; }
    slab.type = SC.newId("t");
    rebuildAll(); commit(before);
    emit("notice", "stair_void");
  }
  // a roof on the selected walls (their outline from above) or on a slab or a room, on top of them
  function roofSelection() {
    const objs = selObjects().filter(o => R.isSized(o.recipe) && ["wall", "slab", "room"].includes(o.recipe.type));
    if (!objs.length) return "need_roof";
    const pts = [];
    for (const o of objs) {
      const Mw = SC.matrixOf(o), p = o.recipe.params;
      const loop = o.recipe.type === "wall" ? (R.wallFootprint(p)[0] || []) : p.outline || [];
      for (const [x, y] of loop) pts.push(V([x, y, 0]).applyMatrix4(Mw).toArray());
    }
    if (pts.length < 3) return "need_roof";
    // one closed wall ring: its outer outline; several walls or slabs: the rectangle round them
    const top = Math.max(...objs.flatMap(o => worldV(o.id).map(q => q[2])));
    let outline;
    if (objs.length === 1) outline = pts.map(q => [q[0], q[1]]);
    else { const b = M.bounds(pts); outline = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]]; }
    const b = M.bounds(outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, top].map(r4);
    const recipe = { type: "roof", params: { outline: outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), pitch: 30, form: "gable", overhang: 40, thickness: 20, parapet: 0 } };
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.roof[opts.ui === "en" ? "en" : "tr"]), kind: "roof", color: "#b8665a", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: objs[0].parent || home(), made: "", recipe };
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    return "";
  }
  // walls that meet: their ends trimmed or carried on so that their solids join cleanly (L and T),
  // storey by storey; the drawn path stays as drawn (joined is what is shown) -> true if any changed
  function updateJoins() {
    const groups = new Map();
    for (const o of scene.objects) if (o.kind === "wall" && R.isSized(o.recipe) && !o.recipe.params.closed && !hiddenOf(o)) {
      const k = (SC.storeyOf(scene, o) || {}).id || "";
      (groups.get(k) || groups.set(k, []).get(k)).push(o);
    }
    let changed = false;
    for (const walls of groups.values()) {
      const all = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && ((SC.storeyOf(scene, o) || {}).id || "") === ((SC.storeyOf(scene, walls[0]) || {}).id || ""));
      const toW = (o) => { const Mw = SC.matrixOf(o); return (p) => { const q = V([p[0], p[1], 0]).applyMatrix4(Mw); return [q.x, q.y]; }; };
      const toL = (o) => { const Mi = SC.matrixOf(o).invert(); return (p) => { const q = V([p[0], p[1], 0]).applyMatrix4(Mi); return [r4(q.x), r4(q.y)]; }; };
      let res;
      try { res = R.trimJoins(all.map(o => ({ path: o.recipe.params.path.map(toW(o)), closed: !!o.recipe.params.closed, thickness: o.recipe.params.thickness, justify: o.recipe.params.justify }))); } catch { continue; }
      // an infill wall between columns stops at their faces (an end inside a column comes back to it)
      const cols = columnOutlines((SC.storeyOf(scene, walls[0]) || {}).id || "");
      if (cols.length) res.forEach((r, i) => {
        if (!r || all[i].recipe.params.closed) return;
        for (const k of [0, r.path.length - 1]) {
          const E = r.path[k], P = r.path[k === 0 ? 1 : k - 1], C = cols.find(c => M.inPoly(E, c));
          if (!C || M.inPoly(P, C)) continue;
          let best = null;
          C.forEach((a, j) => { const x = P2.segX(P, E, a, C[(j + 1) % C.length], 1e-9); if (x && (!best || x.t < best.t)) best = x; });
          if (best) r.path[k] = best.p;
        }
      });
      all.forEach((o, i) => {
        if (o.recipe.params.closed || !res[i]) return;
        const j = res[i].path.map(toL(o)), same = JSON.stringify(j) === JSON.stringify(o.recipe.params.path);
        const prev = JSON.stringify(o.recipe.params.joined || null), next = same ? "null" : JSON.stringify(j);
        if (prev === next) return;
        const params = { ...o.recipe.params };
        if (same) delete params.joined; else params.joined = j;
        o.recipe = { ...o.recipe, params };
        regenerating = true; o.mesh = R.make(o.recipe); regenerating = false;
        o.cut = [];
        changed = true;
      });
    }
    return changed;
  }
  // the columns of a storey from above (world x, y): their outlines
  function columnOutlines(storeyId) {
    const out = [];
    for (const o of scene.objects) {
      if (o.kind !== "column" || hiddenOf(o) || ((SC.storeyOf(scene, o) || {}).id || "") !== storeyId) continue;
      const p = (o.recipe && o.recipe.params) || {}, w = p.width || 30, d = p.round ? w : p.depth || 30, Mw = SC.matrixOf(o);
      const ring = p.round ? Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * w / 2, Math.sin(i * Math.PI / 8) * w / 2]) : [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
      out.push(ring.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
    }
    return out;
  }
  // new sizes for an item: scope "all": all its twins (the same type) change; "one": this one alone
  function setItemParams(id, params, scope) {
    const one = objById(id);
    if (!one || !one.recipe) return;
    // a sill is this window's own height over its floor: it moves the window, its twins stay
    if (params.sill != null && Object.keys(params).length === 1) {
      const before = snapshot(), h = objById(one.host), dz = r4((h ? floorOf(h) : one.pos[2] - (one.recipe.params.sill || 0)) + params.sill - one.pos[2]);
      for (const x of SC.withAll(scene, [one.id])) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)];
      one.recipe.params.sill = params.sill;
      sel = [{ id }];
      rebuildAll(); commit(before); emit("select", sel);
      return;
    }
    const before = snapshot(), merged = { ...one.recipe.params, ...params };
    const targets = scope === "one" ? [one] : scene.objects.filter(o => o.recipe && o.type === one.type);
    const key = scope === "one" ? "lib:" + L.keyOf(one.recipe.type, merged) + ":" + SC.newId("s") : "lib:" + L.keyOf(one.recipe.type, merged);
    for (const it of targets) {
      const oldParts = SC.descendants(scene, it.id), old = oldParts.map(o => o.id);
      const colours = new Map(oldParts.filter(o => o.part).map(o => [o.part, o.color]));
      scene.objects = scene.objects.filter(o => !old.includes(o.id));
      const made = itemObjects(it.recipe.type, merged, it.pos, it.rot[2], key, it.id);
      for (const x of made.slice(1)) if (colours.has(x.part)) x.color = colours.get(x.part);
      Object.assign(it, { type: key, recipe: made[0].recipe, ...(made[0].void ? { void: { ...made[0].void, depth: it.void ? it.void.depth : made[0].void.depth } } : {}) });
      for (const x of made.slice(1)) x.parent = it.id;
      scene.objects.push(...made.slice(1));
    }
    sel = [{ id }];
    rebuildAll(); commit(before); emit("select", sel);
  }

  // Solid Inspector's work: join points, fill flat holes -> {filled, left}
  function repairSelection() {
    const objs = selObjects();
    if (!objs.length) return null;
    const before = snapshot();
    let filled = 0, left = 0;
    for (const o of objs) { const r = M.repair(o.mesh); o.mesh = r.mesh; filled += r.filled; left += r.left; propagate(o); }
    rebuildAll();
    commit(before);
    emit("select", sel);
    return { filled, left };
  }
  // CleanUp's work: faces of one plane side by side become one -> faces taken away
  function cleanupSelection() {
    const objs = selObjects().length ? selObjects() : scene.objects;
    const before = snapshot();
    let gone = 0;
    cleanupSelection.open = 0;
    for (const o of objs) {
      if (o.curve || !o.mesh.f.length) continue;
      if (!M.isClosed(o.mesh)) { cleanupSelection.open++; continue; }
      const n0 = o.mesh.f.length, m = M.cleanup(o.mesh);
      if (!M.isClosed(m)) continue;
      o.mesh = m; gone += n0 - m.f.length; propagate(o);
    }
    sel = sel.filter(s => !s.kind);
    rebuildAll();
    commit(before);
    emit("select", sel);
    return gone;
  }

  // ---------- sheets: the view at a scale on paper (PNG) ----------
  // paper: "A3" | "A4" (landscape); scale: 50, 100, 200 (1:scale; only for orthographic views)
  async function exportSheet({ paper = "A3", scale = 100, dpi = 150, title = "" } = {}) {
    const mm = { A3: [420, 297], A4: [297, 210] }[paper] || [420, 297], px = mm.map(x => Math.round(x / 25.4 * dpi));
    const titleH = Math.round(14 / 25.4 * dpi), W = px[0], H = px[1] - titleH;
    const keep = { w: el.clientWidth, h: el.clientHeight, ratio: renderer.getPixelRatio(), half: ortho.userData.half, zoom: ortho.zoom, aspect: persp.aspect };
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    let scaled = false;
    if (camera === ortho) {
      // 1:scale: the paper's height (in cm on the ground) is its height in mm times the scale / 10
      const halfCm = (H / dpi * 25.4) * scale / 10 / 2;
      ortho.left = -halfCm * W / H; ortho.right = halfCm * W / H; ortho.top = halfCm; ortho.bottom = -halfCm; ortho.zoom = 1; ortho.updateProjectionMatrix();
      scaled = true;
    } else { persp.aspect = W / H; persp.updateProjectionMatrix(); }
    const prev = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
    renderer.setClearColor(0xffffff, 1);
    // the construction drawing (flat outlines on the ground, lines) is not part of the sheet
    const drawn = scene.objects.filter(o => o.curve || (o.kind === "shape" && flatMesh(o.mesh))).map(o => items.get(o.id)).filter(it => it && it.group.visible);
    for (const it of drawn) it.group.visible = false;
    for (const o of [grid, axes, selFaces, hoverFaces, selEdges, hoverEdges, selPoints, hoverPoints, snapMark, guideLines]) if (o) o.userData.wasVisible = o.visible, o.visible = false;
    renderer.render(world, camera);
    const shot = renderer.domElement.toDataURL("image/png");
    for (const it of drawn) it.group.visible = true;
    for (const o of [grid, axes, selFaces, hoverFaces, selEdges, hoverEdges, selPoints, hoverPoints, snapMark, guideLines]) if (o) o.visible = o.userData.wasVisible;
    renderer.setClearColor(prev, prevA);
    renderer.setPixelRatio(keep.ratio); renderer.setSize(keep.w, keep.h, false);
    ortho.userData.half = keep.half; ortho.zoom = keep.zoom; fitOrtho(); persp.aspect = keep.aspect; persp.updateProjectionMatrix();
    invalidate();
    // the sheet: the drawing, a frame, the title strip with the scale and north
    const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1];
    const g = cv.getContext("2d"), img = new Image();
    await new Promise(res => { img.onload = res; img.src = shot; });
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0);
    const lw = Math.max(1, Math.round(dpi / 100));
    g.strokeStyle = "#222"; g.lineWidth = lw * 2; g.strokeRect(lw, lw, cv.width - lw * 2, cv.height - lw * 2);
    g.beginPath(); g.moveTo(0, H); g.lineTo(cv.width, H); g.stroke();
    g.fillStyle = "#111"; g.font = `600 ${Math.round(titleH * 0.42)}px system-ui, sans-serif`; g.textBaseline = "middle";
    g.fillText(title || "3d.compu.tr", titleH * 0.5, H + titleH / 2);
    g.font = `${Math.round(titleH * 0.36)}px system-ui, sans-serif`;
    const right = [scaled ? "1:" + scale : "", paper, new Date().toLocaleDateString(opts.ui === "en" ? "en-GB" : "tr-TR")].filter(Boolean).join("   ");
    g.textAlign = "right"; g.fillText(right, cv.width - titleH * 0.5, H + titleH / 2); g.textAlign = "left";
    // north arrow on a plan
    if (viewNow === "top") {
      const a = ((scene && scene.north) || 0) * Math.PI / 180, cx = cv.width - titleH * 1.2, cy = titleH * 1.3, R = titleH * 0.55;
      g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath(); g.moveTo(0, -R); g.lineTo(R * 0.4, R * 0.35); g.lineTo(0, R * 0.1); g.lineTo(-R * 0.4, R * 0.35); g.closePath(); g.fill();
      g.font = `700 ${Math.round(R * 0.7)}px system-ui, sans-serif`; g.textAlign = "center"; g.fillText("N", 0, -R * 1.45); g.restore();
    }
    return await new Promise(res => cv.toBlob(res, "image/png"));
  }
  // every face on one plane: a drawing, not a body
  function flatMesh(m) {
    if (!m || !m.f.length || !m.v.length) return false;
    const n = M.faceNormal(m, 0), p0 = m.v[m.f[0][0][0]], sc = M.scaleOf(m.v) * 1e-6;
    return m.v.every(p => Math.abs(M.dot(M.sub(p, p0), n)) <= sc);
  }
  // ---------- views ----------
  const VIEWS = { top: [0, -1e-4, 1], front: [0, -1, 0], right: [1, 0, 0] };
  // the four elevations, by where north is (a north elevation looks at the north face); the plain
  // views come last, so that with north up "front" keeps its name
  function viewDirs() {
    const a = ((scene && scene.north) || 0) * Math.PI / 180, N = [Math.sin(a), Math.cos(a), 0], E = [Math.cos(a), -Math.sin(a), 0];
    return { elev_N: N, elev_S: M.mul(N, -1), elev_E: E, elev_W: M.mul(E, -1), ...VIEWS };
  }
  // the half angle the view sees, the narrower of up-down and side to side
  function halfAngle() {
    const v = (persp.fov / 2) * Math.PI / 180;
    return Math.min(v, Math.atan(Math.tan(v) * persp.aspect));
  }
  const orthoHalf = (r) => (r * 1.25) / Math.min(1, persp.aspect);
  function sceneSphere() {
    const pts = scene.objects.flatMap(o => worldV(o.id));
    const min = { mm: 2.5, cm: 2.5, m: 150 }[U.unitOf(scene.unit)];
    if (!pts.length) { const r0 = { mm: 4, cm: 4, m: 700 }[U.unitOf(scene.unit)]; return { c: [0, 0, min / 4], r: r0 }; }
    const b = M.bounds(pts), c = M.mul(M.add(b.lo, b.hi), 0.5);
    return { c, r: Math.max(min, M.len(M.sub(b.hi, b.lo)) / 2) };
  }
  function setView(name) {
    planLock = name === "plan" || name === "top"; applyNav(); emit("status", { hint: tool });
    // a plan: seen from above, cut at 1,2 m over the floor of the storey the reader is in
    if (name === "plan") { setView("top"); planLock = true; applyNav(); setSection([0, 0, 1], [0, 0, baseZ() + 120]); planCut = true; emit("view", "plan"); return; }
    // leaving the plan: its cut goes with it (a cut made with the section tool stays)
    if (planCut) { planCut = false; setSection(null); }
    const { c, r } = sceneSphere();
    if (name === "persp" || name === "perspective") {
      const dir = M.norm([0.62, -0.82, 0.55]), dist = r / Math.sin(halfAngle()) * 1.45;
      switchCamera(persp);
      persp.position.set(...M.add(c, M.mul(dir, dist)));
    } else {
      const dir = M.norm(viewDirs()[name] || VIEWS.top);
      ortho.userData.half = orthoHalf(r);
      ortho.zoom = 1;
      fitOrtho();
      switchCamera(ortho);
      ortho.position.set(...M.add(c, M.mul(dir, r * 4 + 10)));
    }
    controls.target.set(...c);
    camera.lookAt(controls.target);
    controls.update();
    followView();
    invalidate();
  }
  function switchCamera(cam) {
    if (camera === cam) return;
    if (cam === persp && camera === ortho) {
      // the same place, seen in perspective
      const dir = new THREE.Vector3().subVectors(ortho.position, controls.target).normalize();
      const half = (ortho.userData.half || 6) / ortho.zoom, dist = half / Math.tan((persp.fov / 2) * Math.PI / 180);
      persp.position.copy(controls.target).addScaledVector(dir, dist);
    }
    camera = cam;
    controls.object = cam;
    tc.camera = cam;
    cam.updateProjectionMatrix();
  }
  // the view now, from where the camera looks: top | front | right | perspective | custom
  let viewNow = "perspective", switching = false;
  function followView() {
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize().toArray();
    let name = camera.isPerspectiveCamera ? "perspective" : "custom";
    for (const [k, d] of Object.entries(viewDirs())) if (M.dot(dir, M.norm(d)) > 0.9995) name = k;
    // an orthographic view turned away from its axis: perspective again
    if (camera === ortho && name === "custom" && !switching) {
      switching = true;
      switchCamera(persp);
      persp.lookAt(controls.target);
      controls.update();
      switching = false;
      name = "perspective";
    }
    if (name !== viewNow) { viewNow = name; if (name !== "custom") views.add(name); emit("view", name); }
  }
  function frameAll(onlyIfOut) {
    const pts = sel.length ? selectedWorldPoints() : scene.objects.flatMap(o => worldV(o.id));
    if (!pts.length) return;
    const b = M.bounds(pts), c = M.mul(M.add(b.lo, b.hi), 0.5), r = Math.max(0.5, M.len(M.sub(b.hi, b.lo)) / 2);
    if (onlyIfOut) {
      const all = sceneSphere(), v = V(all.c).project(camera);
      if (Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && camera.position.distanceTo(V(all.c)) > all.r * 1.5) return;
    }
    const dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
    controls.target.set(...c);
    if (camera.isPerspectiveCamera) camera.position.copy(controls.target).addScaledVector(dir, r / Math.sin(halfAngle()) * 1.15);
    else { ortho.userData.half = orthoHalf(r); ortho.zoom = 1; fitOrtho(); camera.position.copy(controls.target).addScaledVector(dir, r * 4 + 10); }
    controls.update();
    invalidate();
  }

  // ---------- keys a page gives the editor (ui.js maps letters) ----------
  function key(e) {
    if (e.key === "Escape") {
      if (cancel()) return true;
      if (sel.length) { setSelection([]); return true; }
      if (inside) { const p = objById(inside); enter(p && p.kind !== "storey" ? p.parent : p ? p.parent : ""); return true; }
      return false;
    }
    if (e.key === "Alt") { altDown = e.type === "keydown"; applySnapToGizmo(); return false; }
    if (e.key === "Shift") { if (!e.repeat) setLock(e.type !== "keyup"); return false; }
    // a stair being placed: the arrows turn it by 90 deg
    if (tool === "place" && placing && placing.type === "stairs" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      const at = placeAt(), now = at ? stairFit(at.c).rot : 0;
      stairTurn = ((now + (e.key === "ArrowLeft" ? 90 : -90)) % 360 + 360) % 360; placeHover(); return true;
    }
    // Enter: the line or the curve ends here, open
    if (drawing && (drawing.kind === "line" || drawing.kind === "spline") && e.key === "Enter" && drawing.pts.length >= 2) { finishCurve(drawing.pts.slice(), false, drawing.kind === "line" ? "poly" : "smooth"); return true; }
    if (drawing && e.key === "Backspace" && (drawing.kind === "line" || drawing.kind === "spline")) { cancel(); return true; }
    if ((tool === "move" || drag?.kind === "move") && /^[xyz]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) {
      axisLock = axisLock === e.key.toLowerCase() ? null : e.key.toLowerCase();
      if (tc.object) { tc.showX = !axisLock || axisLock === "x"; tc.showY = !axisLock || axisLock === "y"; tc.showZ = !axisLock || axisLock === "z"; }
      emit("axis", axisLock);
      if (drag) moveDragMove();
      invalidate();
      return true;
    }
    return false;
  }
  window.addEventListener("keyup", (e) => { if (e.key === "Alt") { altDown = false; applySnapToGizmo(); } if (e.key === "Shift") setLock(false); });
  window.addEventListener("blur", () => setLock(false));

  // ---------- the API ----------
  setTheme(document.documentElement.dataset.theme === "dark");
  resize();
  const api = {
    on, invalidate, resize, setTheme, key, undo, redo, cancel,
    get scene() { return scene; },
    get tool() { return tool; },
    get mode() { return mode; },
    get selection() { return sel; },
    get view() { return viewNow; },
    get planLock() { return planLock; },
    get dragging() { return !!drag || !!gz || !!drawing || !!marquee; },
    get drawing() { return !!drawing; },
    get history() { return { undo: undoStack.length, redo: redoStack.length }; },
    get unit() { return U.unitOf(scene.unit); },
    get nav() { return nav; },
    // "x" after a copy: an array once the copy has moved, or when x does not lock an axis
    get canArray() { return live(lastCopy) && (!!lastCopy.moved || !["move", "rotate", "scale"].includes(tool)); },
    get hasCopy() { return live(lastCopy); },
    // would a number typed now be used? (else it is a shortcut)
    wantsValue() {
      if (drag || drawing) return true;
      if (tool === "section") return true;
      // the tape started on an edge: the number is the guide's distance from it
      if (tool === "measure" && measure && measure.edge && !measure.b) return true;
      if (tool === "measure" && uscale && measure && measure.b) return true;
      if (tool === "fillet" || (tool === "offset" && draft && draft.chain)) return true;
      const one = sel.length === 1 ? sel[0].id : null;
      if ((live(lastTerrain) && one === lastTerrain.id) || (live(lastStamp) && one === lastStamp.id)) return true;
      if (live(lastRound) && sel.length && sel.every(x => !x.kind && lastRound.targets.some(tg => tg.id === x.id))) return true;
      if (tool === "sculpt") return true;
      if (FACE_TOOLS.has(tool)) return sel.some(x => x.kind === "face") || (hovered && hovered.kind === "face") || live(lastOp);
      if (["move", "rotate", "scale"].includes(tool)) return sel.length > 0;
      return false;
    },
    views, exported,
    load(s, keepHistory) {
      cancel();
      scene = SC.cloneScene(s);
      sel = []; lastOp = lastCopy = null; inside = ""; editScope = null;
      if (section) setSection(null);
      emit("inside", inside);
      if (!keepHistory) { undoStack = []; redoStack = []; }
      step = U.toCm(U.DEFAULT_STEP[U.unitOf(scene.unit)], scene.unit);
      rebuildAll();
      emit("snap", { on: snapOn, step });
      emit("unit", U.unitOf(scene.unit));
      emit("select", sel);
      changed();
    },
    replace(s) { const before = snapshot(); scene = SC.cloneScene({ ...s, unit: s.unit || scene.unit }); sel = []; inside = ""; if (section) setSection(null); rebuildAll(); commit(before); emit("inside", inside); emit("select", sel); },
    clearSection: () => setSection(null),
    // the last steps of the history, as scenes (a lesson frame that is put away and back keeps them)
    historyJSON(n = 20) { return { undo: undoStack.slice(-n).map(x => SC.toJSON(x.scene)), redo: redoStack.slice(-n).map(x => SC.toJSON(x.scene)) }; },
    setHistory(h, names) {
      if (!h) return;
      const snap = (j) => ({ scene: SC.parse(j, names), sel: [], mode: "object" });
      try { undoStack = (h.undo || []).slice(-200).map(snap); redoStack = (h.redo || []).slice(-200).map(snap); } catch { undoStack = []; redoStack = []; }
      emit("history", { undo: undoStack.length, redo: redoStack.length });
    },
    setUnit(u) {
      scene.unit = U.unitOf(u);
      step = U.toCm(U.DEFAULT_STEP[scene.unit], scene.unit);
      fitGrid(true);
      emit("snap", { on: snapOn, step });
      emit("unit", scene.unit);
      changed();
    },
    setTool(tl) {
      if (drag || drawing) cancel();
      if (drawing) stopDrawing();
      tool = tl; lastOp = null; axisLock = null;
      tc.showX = tc.showY = tc.showZ = true;
      if (tl !== "measure" && measure) { measure = null; guide.visible = false; mlabel.hidden = true; }
      if (tl !== "measure") uscale = null;
      draft = null;
      if (FACE_TOOLS.has(tl) && mode === "object") { mode = "face"; sel = []; emit("mode", mode); }
      if (DRAW_TOOLS.has(tl) || tl === "pushpull" || tl === "extrude") loadGeometry();
      if (tl !== "sculpt" && tl !== "place") setSegs(sketch, []);
      if (tl !== "place") placing = null;
      if (tl === "place") loadGeometry();
      showHover(null); showSnap(null);
      drawSelection();
      emit("tool", tl);
      emit("select", sel);
      emit("status", { hint: tl });
    },
    setMode(m) {
      if (drag) cancel();
      // the selection follows: the objects stay selected as objects
      const ids = [...new Set(sel.map(s => s.id))];
      mode = m;
      sel = m === "object" ? ids.map(id => ({ id })) : [];
      drawSelection();
      emit("mode", m);
      emit("select", sel);
    },
    select(ids) { mode = "object"; emit("mode", mode); setSelection(ids.map(id => ({ id }))); },
    // components: [{id, kind: "face"|"edge"|"vertex", key}] (a lesson's starting selection, tests)
    selectComponents(list) { if (list.length) { mode = list[0].kind || "object"; emit("mode", mode); } setSelection(list.filter(x => objById(x.id))); },
    setSnap(onn, s) { if (onn != null) snapOn = onn; if (s) step = s; applySnapToGizmo(); emit("snap", { on: snapOn, step }); },
    get snap() { return { on: snapOn, step }; },
    setNav,
    setView, frameAll, applyValue, edit, setSize, addShape, duplicate, deleteSelection, booleanOp,
    // one object (with its parts and guests) moved by delta, or turned about its middle
    moveBy(delta, id) { if (id) { mode = "object"; sel = [{ id }]; } moveSelection(delta); },
    rotateBy(axis, deg, id) { if (id) { mode = "object"; sel = [{ id }]; } rotateSelection(axis, deg); },
    repairSelection, cleanupSelection, instancesOf,
    setKind, makeAssembly, breakApart, addStorey, setHidden, flipScope, syncHosts,
    enter, get inside() { return inside; }, get scope() { return editScope; }, topOf,
    faceFromCurves, weldCurves, sweepSelection, terrainFromSelection, stampSelection, drapeSelection, detailSelection, flipSelection,
    setItemParams, setSized,
    startPlace(type, params) { if (!L.ITEMS[type]) return; placing = { type, params: params || {} }; stairTurn = null; api.setTool("place"); emit("status", { hint: L.ITEMS[type].kind === "wall" ? "place_wall" : type === "stairs" ? "place_stairs" : "place" }); },
    get placing() { return placing; },
    setSection, get section() { return section; },
    roundSelection: (kind) => { lastRound = null; return roundSelection(kind, null); },
    fromDrawing, placeItem, addRoomAt, addSlabAt, importDrawing, addUnderlay, underlayScale, placeBeams, slabOnBeams, infillWalls, foundations, suggestStructure, backToSized, makeTwins, setRecipeParams, roofSelection, isHidden: (o) => hiddenOf(o), setMaquette, get maquette() { return maquette; }, exportSheet, setStorey, copyStorey, addStoreyBelow, setWallOpts, get wallOpts() { return { ...wallOpts }; }, WALL_TYPES, setNorth, clearGuides, get guideCount() { return (scene.guides || []).length; }, guestOffsets, setGuestOffset, get north() { return (scene && scene.north) || 0; },
    // a storey with all that stands in it (asked first in the panel)
    deleteStorey(id) {
      const st = objById(id);
      if (!st || st.kind !== "storey") return;
      if (inside && (inside === id || SC.ancestors(scene, objById(inside)).some(a => a.id === id))) { inside = ""; emit("inside", inside); }
      mode = "object"; emit("mode", mode);
      sel = [{ id }];
      deleteSelection();
    },
    get brush() { return brushR; },
    setCurveProps(id, props) { edit(id, (o) => { if (o.curve) setCurve(o, { ...o.curve, ...props, closed: props.closed != null ? props.closed && o.curve.pts.length > 2 : o.curve.closed }); }); },
    selectedObjects: selObjects,
    selectedCentre() { const p = selectedWorldPoints(); if (!p.length) return null; const b = M.bounds(p); return M.mul(M.add(b.lo, b.hi), 0.5); },
    moveSelectionTo(target) { const c = api.selectedCentre(); if (c) moveSelection(M.sub(target, c)); },
    // a picture of the view (for a frame that gives way to a placeholder)
    thumbnail(w = 480) {
      draw();
      const src = renderer.domElement, h = Math.round(w * src.height / src.width), cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(src, 0, 0, w, h);
      return cv.toDataURL("image/jpeg", 0.8);
    },
    canvas,
    _overlay: overlay,
    _drawing: () => drawing && { kind: drawing.kind, pts: drawing.pts.map(p => p.slice()), cur: drawing.cur, lock: drawing.lock },
    _screen: (p) => toScreen(p),
    _sized: (kind, pts, closed) => makeSized(kind, pts, closed, { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, baseZ()], face: null }),
    _place: (type, c) => { placing = { type, params: {} }; return type === "stairs" ? placeStairs(c) : null; },
    _probe(x, y) { const r = canvas.getBoundingClientRect(); setPointer({ clientX: r.left + x, clientY: r.top + y }); const h = hitAt(); return { hit: h, plane: planeAt() }; },
    // tests: draw a shape as a reader would (points in the world, on the plane of a face or the ground)
    _draw: async (kind, worldPts, face, make) => {
      drawing = { kind, make, plane: face ? (() => { const o = objById(face.id), Mw = SC.matrixOf(o); const n = M.norm(V(M.faceNormal(o.mesh, face.fi)).transformDirection(Mw).toArray()); return { ...axesOf(n), o: V(o.mesh.v[o.mesh.f[face.fi][0][0]]).applyMatrix4(Mw).toArray(), face }; })() : { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, 0], face: null }, pts: [] };
      await finishDrawing(worldPts);
    },
  };
  setView("persp");
  return api;
}
