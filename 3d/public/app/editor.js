// 3d.compu.tr: the modeller in a <div>: the view (three.js), selection, the tools, snapping and
// undo. It knows nothing of the page around it: ui.js puts buttons and a panel on it, main.js gives
// it a scene and a task. createEditor(el, {t, ui, framed}) -> the editor (see the API at the end; framed: a frame in
// another page (/embed/), which spends less memory on its view and its history).
// Lengths inside are centimetres; the scene's unit (m, cm, mm) is how they are shown and typed.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from "/vendor/three-mesh-bvh/index.module.js";
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import * as BAY from "./bay.js";
import * as MK from "./make.js";
import * as U from "../core/units.js";
import { boolean, loaded as loadedGeometry, splitFace, splitFaceByLine, punchThrough, cancelOpposite, roundEdges, load as loadGeometry, bandOutside, bandInside, roomFloor } from "../core/boolean.js";
import * as C from "../core/curve.js";
import * as S from "../core/shape.js";
import * as L from "./library.js";
import { KINDS, LIB_KIND, kindOf } from "./kinds.js";
import { CATS, classify } from "./classify.js";
import * as R from "./recipes.js";
import * as A from "./attrs.js";
import * as AR from "./areas.js";
import * as CL from "./clash.js";
import * as P2 from "../core/plan2d.js";
import * as MT from "./materials.js";
import * as PP from "./planpick.js";
import * as NET from "./wallnet.js";
import * as WL from "./wells.js";
import * as HO from "./hosts.js";
import { PAPERS } from "./sheetframe.js";
import { roomUse, roomLoops } from "./rules.js";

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
// what a new wall is made of and finished with: aerated concrete; an outer wall's outer face rendered and
// painted for the facade, every inner face plastered and painted
function wallDress(T, outSide) {
  const d = { material: "gazbeton", finishIn: "kaba,alci,saten,boya" };
  if (outSide) Object.assign(d, { outSide, finishOut: "kaba,ince,boya" });
  return d;
}
// the outer side of a closed ring of walls drawn along path (local x, y): right of a ring drawn
// counter-clockwise, left of one drawn clockwise
const ringOut = (path) => (path.reduce((s, a, i) => { const b = path[(i + 1) % path.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? "right" : "left");
const BOX_TOOLS = new Set(["select", "move", "rotate", "scale"]);
const DRAFT_TOOLS = new Set(["offset", "trim", "extend", "fillet"]);   // the 2D kit: on drawn lines   // where a drag on empty space may select with a box
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;

export function createEditor(el, opts = {}) {
  const listeners = {};
  // (a listener that fails is reported and the others still hear: a panel's fault must not stop an edit half way)
  let filming = null;      // a film of the phases being made (filmBegin ... filmEnd): what it changes of the view is not told to the page
  const FILM_QUIET = new Set(["phase", "wallview", "view", "section", "filter", "inside", "status"]);
  const emit = (type, data) => { if (filming && FILM_QUIET.has(type)) return; (listeners[type] || []).slice().forEach(f => { try { f(data); } catch (e) { (globalThis.reportError || console.error)(e); } }); };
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
  // The drawing buffer is what a view holds most of on the graphics card: some 40 bytes a device pixel with MSAA (4
  // samples of colour and depth, the resolved picture, the one shown), 12 without. Safari closed a lesson page when the
  // Mac ran short of memory (README, "Bellek"), so: a frame in a page draws a HiDPI screen with no MSAA (its pixels are
  // small enough; a quarter of the bytes), and the full tool keeps MSAA but no more than MAX_PX device pixels (a large
  // window on a 5K screen draws at a little under 2 device pixels a point; a laptop's stays at 2).
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const MSAA = !opts.framed || DPR() < 1.5, MAX_PX = 5e6;
  const viewRatio = (w, h) => (opts.framed ? DPR() : Math.max(1, Math.min(DPR(), Math.sqrt(MAX_PX / Math.max(1, w * h)))));
  const renderer = new THREE.WebGLRenderer({ antialias: MSAA });
  // a section clips every material but the plants' (a tree stays whole, or goes when it stands on the side cut away)
  renderer.localClippingEnabled = true;
  // (asking the driver about each shader waits for it: only where the tool is made)
  renderer.debug.checkShaderErrors = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let section = null;     // a section plane: what lies in front of it is not drawn
  renderer.setPixelRatio(viewRatio(el.clientWidth || 1, el.clientHeight || 1));
  renderer.domElement.className = "c3-canvas";
  // The drawing context lost (the browser takes it back when the computer is short of memory, or the graphics driver
  // restarts): three.js keeps the scene and, once the context is given back, makes everything on the card again as it
  // is drawn (WebGLRenderer onContextLost / onContextRestore, which ask for it back); here the view is drawn again then,
  // the shadows too, and the page is told ("gl" {lost}), which offers a way out if it does not come back (main.js).
  // A frame put away lets its context go at once (release): no "gl" then.
  let glLost = false, released = false;
  renderer.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (released) return; glLost = true; emit("gl", { lost: true }); });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    if (released) return;
    glLost = false; shadowStale = true;
    if (skyTex) skyTex.needsUpdate = true;
    emit("gl", { lost: false });
    invalidate();
  });
  renderer.domElement.tabIndex = 0;
  el.appendChild(renderer.domElement);
  const world = new THREE.Scene();
  const persp = new THREE.PerspectiveCamera(40, 1, 0.05, 5000);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  persp.up.set(0, 0, 1); ortho.up.set(0, 0, 1);
  let camera = persp;
  persp.position.set(9, -12, 8);

  // the sky above, and light thrown back from the floors and the ground below (a ceiling is lit by it)
  world.add(new THREE.HemisphereLight(0xffffff, 0xbdbab2, 1.6));
  const bounce = new THREE.DirectionalLight(0xfffaf0, 1.0);
  bounce.position.set(3, -4, -12);
  world.add(bounce);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(5, -8, 12);
  world.add(sun);
  // the maquette look: every solid white, the sun casting shadows on them and on the ground
  let maquette = false;
  renderer.shadowMap.autoUpdate = false;   // drawn again when something that casts one changed (shadowStale), not on every frame of an orbit
  let shadowStale = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // (its edges are soft too; three.js took the PCFSoft one away)
  const shadowGround = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.28 }));
  shadowGround.receiveShadow = true; shadowGround.visible = false; shadowGround.raycast = () => { };
  world.add(shadowGround);
  // the sun's shadows: in the maquette, and on a model with its site (a terrain): the time of day reads
  let shadowsOn = false;
  function applySun() {
    const on = maquette || (!!scene && scene.objects.some(o => o.kind === "terrain" && !hiddenOf(o) && o.mesh.f.length));
    shadowsOn = on;
    renderer.shadowMap.enabled = on;
    if (on) {
      // the sun from the south-west, high (by where north is)
      const { c, r } = sceneSphere(), a = ((scene && scene.north) || 0) * Math.PI / 180;
      const sw = [-Math.sin(a) - Math.cos(a), -Math.cos(a) + Math.sin(a), 0], dir = M.norm([sw[0], sw[1], 1.6]);
      sun.position.set(...M.add(c, M.mul(dir, r * 4)));
      sun.target.position.set(...c); world.add(sun.target);
      Object.assign(sun.shadow.camera, { left: -r * 1.6, right: r * 1.6, top: r * 1.6, bottom: -r * 1.6, near: r * 0.5, far: r * 9 });
      sun.shadow.camera.updateProjectionMatrix();
      // (a frame's view is small: a quarter of the map's 32 MB)
      sun.shadow.mapSize.set(opts.framed ? 1024 : 2048, opts.framed ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = r * 0.002;
      shadowGround.scale.set(r * 8, r * 8, 1); shadowGround.position.set(c[0], c[1], Math.min(0, sceneSphere().lo) - 0.05);
    }
    else { sun.position.set(5, -8, 12); sun.target.position.set(0, 0, 0); dropShadowMap(); }
    shadowGround.visible = maquette; shadowStale = true;
    return on;
  }
  // no shadows: their map (a depth and a colour texture, 16 MB each at 2048) goes from the graphics card; made again when wanted
  function dropShadowMap() {
    const m = sun.shadow.map;
    if (!m) return;
    if (m.depthTexture) { m.depthTexture.dispose(); m.depthTexture = null; }
    m.dispose(); sun.shadow.map = null;
  }
  function setMaquette(on) {
    maquette = !!on;
    applySun();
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
  // what a phase has just added, outlined for a moment (a timeline's step)
  const flashEdges = new LineSegments2(new LineSegmentsGeometry(), lineMat(0xe8a33d, 3));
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
    // (a grid line runs from its one end to its bubble; a tape's guide has no ends)
    setSegs(guideLines, g.flatMap(x => (x.name && x.end ? [...x.p, ...x.end] : [...M.add(x.p, M.mul(x.d, -GUIDE_LEN)), ...M.add(x.p, M.mul(x.d, GUIDE_LEN))])));
  }
  // a selected curve's points (and, for a curve pulled by its points, the lines between them)
  const ctrlPoints = new THREE.Points(new THREE.BufferGeometry(), pointsMat(0x2f6bff, 8));
  const ctrlLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x2f6bff, linewidth: 1, dashed: true, dashSize: 4, gapSize: 3, depthTest: false, transparent: true, worldUnits: false }));
  for (const o of [selFaces, hoverFaces, objEdges, selEdges, hoverEdges, badEdges, flashEdges, selPoints, hoverPoints, sketch, inferLine, snapMark, guide, ctrlPoints, ctrlLine]) { o.renderOrder = 5; o.frustumCulled = false; o.visible = false; overlay.add(o); }
  hoverFaces.renderOrder = 7;   // over a plan's cut fills
  // the selection's outline once more, faint and through everything: a wall under its plaster, a bar in its column
  const objEdgesX = new LineSegments2(new LineSegmentsGeometry(), lineMat(ACCENT, 2.5, false));
  objEdgesX.material.opacity = 0.5; objEdgesX.renderOrder = 5; objEdgesX.frustumCulled = false; objEdges.add(objEdgesX);
  snapMark.renderOrder = guide.renderOrder = sketch.renderOrder = inferLine.renderOrder = 9;

  // the label by the pointer (snapping, sizes) and the measure label; the selection box
  const tag = document.createElement("div");
  tag.className = "c3-tag"; tag.hidden = true;
  const mlabel = document.createElement("div");
  mlabel.className = "c3-mlabel"; mlabel.hidden = true;
  const boxEl = document.createElement("div");
  boxEl.className = "c3-box"; boxEl.hidden = true;
  el.appendChild(tag); el.appendChild(mlabel); el.appendChild(boxEl);
  // beside the pointer, and on its other side where the view ends
  const tagAtPointer = () => { const w = tag.offsetWidth, h = tag.offsetHeight, x = pointer.x + 14, y = pointer.y + 14; tag.style.left = (x + w > el.clientWidth - 4 ? Math.max(4, pointer.x - 14 - w) : x) + "px"; tag.style.top = (y + h > el.clientHeight - 4 ? Math.max(4, pointer.y - 14 - h) : y) + "px"; };
  // the distances on either side of an opening being placed
  const gapEls = ["a", "b"].map(() => { const d = document.createElement("div"); d.className = "c3-mlabel"; d.hidden = true; el.appendChild(d); return d; });

  // ---------- drawing the view ----------
  let queued = false, sceneR = 10, viewW = el.clientWidth || 1, viewH = el.clientHeight || 1;   // the canvas's size on the page (resize), read once and not at every point
  function invalidate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }
  function draw() {
    // (a film being made draws into a picture of its own: the screen keeps its last picture meanwhile)
    if (filming || released) return;
    // (the language changed in place: a line or a wall being drawn says its length and angle, and fills the typed-value
    // field, in the new words now, not at the pointer's next move)
    if (labelLang !== opts.ui && drawing && drawing.cur) { try { drawMove(); } catch (e) { console.error("language", e); } }
    readyToDraw(el.clientWidth || 1, el.clientHeight || 1);
    renderer.render(world, camera);
    // (the notes and the north arrow in dark ink on the pale sky, in the dark theme too)
    el.classList.toggle("c3-sky", !!world.background);
    // (the language changed in place, i18n-live.js: a measure left on the view says its distance in the new words;
    // the other labels are written at every picture, or at the pointer's next move)
    if (labelLang !== opts.ui) { labelLang = opts.ui; if (measure && measure.cur && measured && !mlabel.hidden && !labelAt) setMeasureLine(measured[0], measured[1]); }
    placeLabels();
    drawNorth();
  }
  let labelLang = opts.ui, measured = null;
  // what every picture of the view needs first: the lines' widths for its size (w x h), near and far, the sky, the shadows
  function readyToDraw(w, h) {
    for (const m of [zoneLine.material, plotLine.material, planSym.material, planAbove.material, planHalo.material, guideLines.material, selEdges.material, hoverEdges.material, objEdges.material, badEdges.material, flashEdges.material, guide.material, sketch.material, inferLine.material, ctrlLine.material]) m.resolution.set(w, h);
    for (const it of items.values()) if (it.lines.material.isLineMaterial) it.lines.material.resolution.set(w, h);
    // near and far follow the distance, so that a ring and a building both show; the near plane stays
    // as far out as it can (a 500th of the distance), since the depth's precision hangs on it: closer, two
    // faces a few mm apart (a render on a wall, a finish on a screed) would flicker through each other
    const d = camera.position.distanceTo(controls.target);
    persp.near = Math.max(0.005, d / 500); persp.far = Math.max(2000, (d + sceneR) * 6);
    persp.updateProjectionMatrix();
    ortho.near = -(d + sceneR * 6 + 1000); ortho.far = d + sceneR * 6 + 1000;
    ortho.updateProjectionMatrix();
    world.background = shadowsOn && !maquette && !planCut ? skyTexture() : null;
    if (world.backgroundRotation) world.backgroundRotation.set(Math.PI / 2, 0, 0);   // the picture is y-up, the scene z-up
    if (sun.castShadow !== (shadowsOn && !planCut)) { sun.castShadow = !sun.castShadow; shadowStale = true; }
    renderer.shadowMap.needsUpdate = shadowStale; shadowStale = false;
  }
  // a sky behind a model with its site: light at the horizon, deeper overhead (darker in the dark theme)
  // (a daylight sky round the whole view, whatever the page's theme: overhead deeper, pale at the horizon, a
  // pale haze under it (a view from above shows haze, not a dark void); it turns with the camera)
  let skyTex = null;
  function skyTexture() {
    if (skyTex) return skyTex;
    const c = document.createElement("canvas"); c.width = 16; c.height = 512;
    const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#6f9fcf"); gr.addColorStop(0.42, "#b9d1e6"); gr.addColorStop(0.5, "#e8eef1"); gr.addColorStop(0.56, "#dde4e8"); gr.addColorStop(1, "#c9d3da");
    g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
    skyTex = new THREE.CanvasTexture(c); skyTex.colorSpace = THREE.SRGBColorSpace; skyTex.mapping = THREE.EquirectangularReflectionMapping;
    return skyTex;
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
  // (null: not given; 0 is an answer: up on the page is north)
  function setNorth(deg) { const before = snapshot(); if (deg == null) delete scene.north; else scene.north = ((Number(deg) % 360) + 360) % 360 || 0; commit(before); invalidate(); }
  function resize() {
    // (a film being made: the canvas keeps its picture and size till it ends; resizing it would blank it)
    if (filming) { filming.resized = true; return; }
    const w = el.clientWidth || 1, h = el.clientHeight || 1;
    viewW = w; viewH = h;
    const ratio = viewRatio(w, h);
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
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
  controls.addEventListener("start", () => { perspSeen = true; });
  tc.addEventListener("change", invalidate);

  // the grid: as big as the scene (and its unit), with lines a round number apart
  const NICE = [0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000, 5000, 10000];
  let gridCell = 1;
  // the ground grid: "on", "off", or "auto" (shown unless the scene has a terrain, which it would float
  // over at ±0 and cut through)
  let gridMode = "auto";
  const gridShown = () => gridMode === "on" || (gridMode === "auto" && !scene.objects.some(o => o.kind === "terrain" && !hiddenOf(o)));
  function setGrid(m) { gridMode = ["on", "off", "auto"].includes(m) ? m : "auto"; if (grid) grid.visible = gridShown(); if (axes) axes.visible = gridShown(); invalidate(); emit("grid", gridShown()); }
  function fitGrid(force) {
    const base = { mm: 20, cm: 40, m: 2000 }[U.unitOf(scene.unit)];
    let ext = base;
    // only things with points count (an empty storey or group has no size)
    const b = sceneBox();
    if (b) {
      ext = Math.max(base, 2.4 * Math.max(Math.abs(b.lo[0]), Math.abs(b.hi[0]), Math.abs(b.lo[1]), Math.abs(b.hi[1])));
    }
    ext = Math.min(ext, 4 * SC.FAR) || base;   // (a scene that says it is larger still gets a grid that can be drawn)
    const cell = NICE.find(c => ext / c <= 60) || 10 ** Math.ceil(Math.log10(ext / 60));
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
    grid.visible = gridShown();
    const h = ext / 2;
    axes = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-h, 0, 0, h, 0, 0, 0, -h, 0, 0, h, 0], 3))
      .setAttribute("color", new THREE.Float32BufferAttribute([0.88, 0.26, 0.23, 0.88, 0.26, 0.23, 0.18, 0.68, 0.42, 0.18, 0.68, 0.42], 3)),
      new THREE.LineBasicMaterial({ vertexColors: true }));
    axes.renderOrder = 1; axes.raycast = () => { };
    axes.position.z = z0;
    world.add(axes); axes.visible = gridShown();
  }
  function setTheme(isDark) {
    dark = isDark;
    renderer.setClearColor(dark ? 0x1b1d22 : 0xf3f4f6);
    fitGrid(true);
    guide.material.color.set(dark ? 0xffffff : 0x111111);
    sketch.material.color.set(dark ? 0xf2f3f5 : 0x1d2433);
    for (const [id, it] of items) if (!objById(id)?.curve) it.lines.material.color.set(dark ? 0x0c0d10 : 0x1d2433);
    if (section && capsLight !== darkGround()) drawCaps();
    invalidate();
  }

  // Going into a storey fades the rest, and a faded material is another program for the card: made while
  // nothing goes on after a load, one of each kind, so that the first fade does not stop the view
  let fadeWaits = 0; const fadeKept = new THREE.Group();
  function readyFades() {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    clearTimeout(fadeWaits);
    fadeWaits = setTimeout(() => idle(() => {
      const kinds = new Map();
      for (const it of items.values()) if (it.group.visible) for (const m of [].concat(it.mesh.material, it.lines.material)) if (!m.isLineMaterial) kinds.set([m.type, !!m.map, m.side, !!m.flatShading, (m.clippingPlanes || []).length, it.mesh.receiveShadow].join(), { m, it });
      for (const c of fadeKept.children) c.material.dispose();
      fadeKept.clear();
      for (const { m, it } of kinds.values()) {
        const mat = m.clone(); mat.transparent = true; mat.opacity = 0.22; mat.clippingPlanes = m.clippingPlanes;
        const x = m.isLineBasicMaterial ? new THREE.LineSegments(it.lines.geometry, mat) : new THREE.Mesh(it.mesh.geometry, mat);
        x.receiveShadow = it.mesh.receiveShadow; fadeKept.add(x);
      }
      (renderer.compileAsync ? renderer.compileAsync(fadeKept, camera, world) : Promise.resolve()).catch(() => { });
    }), 1200);
  }
  // ---------- objects into three ----------
  const texCache = new Map();   // an underlay's picture -> its texture
  // ---------- walls: units and finishes ----------
  let wallView = "finished";      // "raw": the bare units; "plaster": rendered; "finished": painted / tiled
  const patCache = new Map();
  function patternTexture(kind, key, color) {
    const id = kind + ":" + key + ":" + (color || "");
    if (patCache.has(id)) return patCache.get(id);
    const p = MT.patternOf(kind, key, color), tx = new THREE.CanvasTexture(p.canvas);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    tx.repeat.set(1 / p.size[0], 1 / p.size[1]);
    patCache.set(id, tx);
    return tx;
  }
  // which finish a face shows in the current wall view (null: the bare units)
  function shownFinish(list) {
    if (wallView === "raw" || !list.length) return null;
    const last = list[list.length - 1];
    if (wallView === "plaster") { const under = list.filter(k => k !== "boya" && k !== "seramik"); return under.length ? under[under.length - 1] : null; }
    return last;
  }
  // Groups the wall's triangles by side (0: its ends, top and bottom, showing the units; 1: left of its
  // path; 2: right), gives every vertex a uv in cm along the face, and returns the three materials.
  function wallSurfaces(o, geo, tris, triFace, normals) {
    const p = o.recipe.params, path = (!p.closed && Array.isArray(p.joined) && p.joined.length === p.path.length ? p.joined : p.path) || [];
    if (path.length < 2) return null;
    const segs = path.slice(0, p.closed ? path.length : path.length - 1).map((a, i) => [a, path[(i + 1) % path.length]]);
    const pos = geo.getAttribute("position").array, nor = geo.getAttribute("normal").array, n = tris.length;
    const cls = new Array(n);
    for (let k = 0; k < n; k++) {
      const fn = normals[triFace[k]];
      if (Math.abs(fn[2]) > 0.9) { cls[k] = 0; continue; }
      const cx = (pos[k * 9] + pos[k * 9 + 3] + pos[k * 9 + 6]) / 3, cy = (pos[k * 9 + 1] + pos[k * 9 + 4] + pos[k * 9 + 7]) / 3;
      let best = null;
      for (const [a, b] of segs) { const d = P2.pointSegDist([cx, cy], a, b); if (!best || d < best.d) best = { d, a, b }; }
      const L = Math.hypot(best.b[0] - best.a[0], best.b[1] - best.a[1]) || 1, ln = [-(best.b[1] - best.a[1]) / L, (best.b[0] - best.a[0]) / L], dd = fn[0] * ln[0] + fn[1] * ln[1];
      cls[k] = dd > 0.5 ? 1 : dd < -0.5 ? 2 : 0;
    }
    const order = [...Array(n).keys()].sort((a, b) => cls[a] - cls[b]);
    const P = new Float32Array(n * 9), N = new Float32Array(n * 9), UV = new Float32Array(n * 6), TF = new Array(n);
    order.forEach((k, i) => {
      P.set(pos.subarray(k * 9, k * 9 + 9), i * 9); N.set(nor.subarray(k * 9, k * 9 + 9), i * 9); TF[i] = triFace[k];
      const fn = normals[triFace[k]], vert = Math.abs(fn[2]) <= 0.9, t = vert ? M.norm([-fn[1], fn[0], 0]) : null;
      for (let j = 0; j < 3; j++) { const x = pos[k * 9 + j * 3], y = pos[k * 9 + j * 3 + 1], z = pos[k * 9 + j * 3 + 2]; UV[i * 6 + j * 2] = vert ? x * t[0] + y * t[1] : x; UV[i * 6 + j * 2 + 1] = vert ? z : y; }
    });
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    for (let i = 0; i < n; i++) triFace[i] = TF[i];
    geo.clearGroups();
    for (const c of [0, 1, 2]) { const first = order.findIndex(k => cls[k] === c); if (first < 0) continue; const count = order.filter(k => cls[k] === c).length; geo.addGroup(first * 3, count * 3, c); }
    const core = p.material && MT.WALL_MATERIALS[p.material] ? p.material : "gazbeton";
    const make = (tex, rough) => new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: rough, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const face = (side) => {
      // a wall saved before walls had finishes reads as an interior wall, plastered and painted
      const out = p.outSide === side, list = MT.listOf(out ? p.finishOut : p.finishIn != null ? p.finishIn : "kaba,alci,saten,boya"), f = shownFinish(list);
      if (!f) return make(patternTexture("core", core), 0.9);
      const paint = f === "boya" ? (out ? p.paintOut || MT.DEFAULT_PAINT.out : p.paintIn || MT.DEFAULT_PAINT.in) : null;
      return make(patternTexture("finish", f, paint), f === "seramik" ? 0.35 : f === "kaba" ? 0.95 : 0.8);
    };
    // the ends, the reveals round an opening and the top: bare units in the bare structure; once rendered,
    // the render runs round into the reveals too (the outer one on an outer wall), so no joint shows there
    const ends = wallView === "raw" ? make(patternTexture("core", core), 0.9) : face(p.outSide === "right" ? "right" : "left");
    return [ends, face("left"), face("right")];
  }
  // a column, a beam, a footing: cast concrete with its formwork marks when bare; rendered, then painted
  // like the facade, in the other views (footings stay bare: they are in the ground)
  function frameSurface(o, geo, tris, triFace, normals) {
    const pos = geo.getAttribute("position").array, n = tris.length, UV = new Float32Array(n * 6);
    for (let k = 0; k < n; k++) {
      const fn = normals[triFace[k]], vert = Math.abs(fn[2]) <= 0.9, t = vert ? M.norm([-fn[1], fn[0], 0]) : null;
      for (let j = 0; j < 3; j++) { const x = pos[k * 9 + j * 3], y = pos[k * 9 + j * 3 + 1], z = pos[k * 9 + j * 3 + 2]; UV[k * 6 + j * 2] = vert ? x * t[0] + y * t[1] : x; UV[k * 6 + j * 2 + 1] = vert ? z : y; }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    const bare = wallView === "raw" || o.kind === "foundation";
    // a stair and its own beams and columns stand inside the house: the rooms' plaster and paint
    const indoor = o.kind === "stairs" || ((o.part === "landing" || o.part === "well") && objById(o.parent)?.kind === "stairs");
    const tex = bare ? patternTexture("core", "betonarme") : wallView === "plaster" ? patternTexture("finish", indoor ? "alci" : "ince") : patternTexture("finish", "boya", indoor ? MT.DEFAULT_PAINT.in : MT.DEFAULT_PAINT.out);
    return new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: bare ? 0.85 : 0.8, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  }
  // a coat: the plaster (rendered view) or the paint / the tiles (finished), laid along each face
  function coatSurface(o, geo, tris, triFace, normals) {
    const pos = geo.getAttribute("position").array, n = tris.length, UV = new Float32Array(n * 6);
    for (let k = 0; k < n; k++) {
      const fn = normals[triFace[k]], vert = Math.abs(fn[2]) <= 0.9, t = vert ? M.norm([-fn[1], fn[0], 0]) : null;
      for (let j = 0; j < 3; j++) { const x = pos[k * 9 + j * 3], y = pos[k * 9 + j * 3 + 1], z = pos[k * 9 + j * 3 + 2]; UV[k * 6 + j * 2] = vert ? x * t[0] + y * t[1] : x; UV[k * 6 + j * 2 + 1] = vert ? z : y; }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    const tiles = o.part === "tiles";
    const tex = o.part === "plinth" ? patternTexture("finish", "tas") : wallView === "plaster" ? patternTexture("finish", o.part === "render" ? "ince" : tiles ? "kaba" : "alci")
      : tiles ? patternTexture("finish", "seramik") : patternTexture("finish", "boya", o.color);
    return new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: tiles && wallView !== "plaster" ? 0.35 : 0.8, metalness: 0, side: THREE.DoubleSide });
  }
  // the ground: grass on its top, soil on its sides and under it (a block of earth, not a green cake)
  function terrainSurface(o, geo, tris, triFace, normals) {
    // (a dug pit's faces, under the ground as it was, are soil too)
    const pos0 = geo.getAttribute("position").array, under = o._under;
    const n = tris.length, side = (k) => normals[triFace[k]][2] < 0.35 || (under && under((pos0[k * 9] + pos0[k * 9 + 3] + pos0[k * 9 + 6]) / 3, (pos0[k * 9 + 1] + pos0[k * 9 + 4] + pos0[k * 9 + 7]) / 3, (pos0[k * 9 + 2] + pos0[k * 9 + 5] + pos0[k * 9 + 8]) / 3)) ? 1 : 0;
    if (![...Array(n).keys()].some(k => side(k))) return null;
    const pos = geo.getAttribute("position").array, nor = geo.getAttribute("normal").array;
    const order = [...Array(n).keys()].sort((a, b) => side(a) - side(b));
    const P = new Float32Array(n * 9), N = new Float32Array(n * 9), TF = order.map(k => triFace[k]);
    order.forEach((k, i) => { P.set(pos.subarray(k * 9, k * 9 + 9), i * 9); N.set(nor.subarray(k * 9, k * 9 + 9), i * 9); });
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    for (let i = 0; i < n; i++) triFace[i] = TF[i];
    const tops = order.filter(k => !side(k)).length;
    geo.clearGroups(); if (tops) geo.addGroup(0, tops * 3, 0); geo.addGroup(tops * 3, (n - tops) * 3, 1);
    return [new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: 0x8f7556, roughness: 1, metalness: 0, side: THREE.DoubleSide })];
  }
  // a pitched roof's covering: tiles in courses along its eaves, up each slope (its edges plain)
  function roofSurface(o, geo, tris, triFace, normals) {
    const pos = geo.getAttribute("position").array, n = tris.length, UV = new Float32Array(n * 6), Mw = SC.matrixOf(o);
    for (let k = 0; k < n; k++) {
      const fn = V(normals[triFace[k]]).transformDirection(Mw).toArray(), flat = Math.hypot(fn[0], fn[1]) < 1e-6;
      const t = flat ? [1, 0, 0] : M.norm([-fn[1], fn[0], 0]), b = M.norm(M.cross(fn, t));
      for (let j = 0; j < 3; j++) { const q = V([pos[k * 9 + j * 3], pos[k * 9 + j * 3 + 1], pos[k * 9 + j * 3 + 2]]).applyMatrix4(Mw).toArray(); UV[k * 6 + j * 2] = M.dot(q, t); UV[k * 6 + j * 2 + 1] = M.dot(q, b); }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
    return new THREE.MeshStandardMaterial({ map: patternTexture("roof", "kiremit", o.color), color: 0xffffff, roughness: 0.75, metalness: 0, side: THREE.DoubleSide });
  }
  // a slab: its top and bottom in its own colour; its edge, where it meets the facade, cast concrete in the
  // bare structure and rendered and painted like the frame and the walls in the other views
  function slabSurface(o, geo, tris, triFace, normals) {
    const n = tris.length, side = (k) => Math.abs(normals[triFace[k]][2]) <= 0.9 ? 1 : 0;
    if (![...Array(n).keys()].some(k => side(k))) return null;
    const pos = geo.getAttribute("position").array, nor = geo.getAttribute("normal").array;
    const order = [...Array(n).keys()].sort((a, b) => side(a) - side(b));
    const P = new Float32Array(n * 9), N = new Float32Array(n * 9), TF = order.map(k => triFace[k]);
    order.forEach((k, i) => { P.set(pos.subarray(k * 9, k * 9 + 9), i * 9); N.set(nor.subarray(k * 9, k * 9 + 9), i * 9); });
    geo.setAttribute("position", new THREE.BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    for (let i = 0; i < n; i++) triFace[i] = TF[i];
    const tops = order.filter(k => !side(k)).length;
    geo.clearGroups(); if (tops) geo.addGroup(0, tops * 3, 0); geo.addGroup(tops * 3, (n - tops) * 3, 1);
    const flat = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
    return [flat, frameSurface(o, geo, order.map((_, i) => tris[order[i]]), triFace, normals)];
  }
  function setWallView(v) { wallView = ["raw", "plaster", "finished"].includes(v) ? v : "finished"; for (const o of scene.objects) if (["wall", "column", "beam", "foundation", "lintel", "slab", "stairs"].includes(o.kind) || isCoat(o)) build(o); applyDim(); drawSelection(); invalidate(); emit("wallview", wallView); }
  // it.of: the mesh an item was built from (what reads its edges asks that it is still the object's)
  function dropItem(it) { objRoot.remove(it.group); it.mesh.geometry.disposeBoundsTree?.(); it.mesh.geometry.dispose(); it.lines.geometry.dispose(); [].concat(it.mesh.material, it.lines.material).forEach(m => m.dispose()); shadowStale = true; }
  function build(o) {
    const old = items.get(o.id);
    if (old) dropItem(old);
    const m = o.mesh, tri0 = M.triangulate(m);
    // a room is air: drawn as a tint on its floor only (its sides would stand like glass round a stair
    // well or between rooms with no wall); its volume is still there for its area, height and volume
    const floorOnly = o.kind === "room" && !maquette;
    const roomFloor = floorOnly ? new Set(m.f.map((_, fi) => fi).filter(fi => M.faceNormal(m, fi)[2] < -0.99)) : null;
    const keepTri = roomFloor ? tri0.tris.map((_, k) => roomFloor.has(tri0.triFace[k])) : null;
    const tris = keepTri ? tri0.tris.filter((_, k) => keepTri[k]) : tri0.tris, triFace = keepTri ? tri0.triFace.filter((_, k) => keepTri[k]) : tri0.triFace;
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
    // a wall's triangles are grouped by side first (before the BVH indexes them)
    const wallMats = o.kind === "wall" && R.isSized(o.recipe) && !maquette && tris.length ? wallSurfaces(o, geo, tris, triFace, normals)
      : (o.kind === "column" || o.kind === "beam" || o.kind === "foundation" || o.kind === "lintel" || o.kind === "stairs") && !maquette && tris.length ? frameSurface(o, geo, tris, triFace, normals)
      : o.kind === "slab" && !maquette && tris.length ? slabSurface(o, geo, tris, triFace, normals)
      : isCoat(o) && !maquette && tris.length ? coatSurface(o, geo, tris, triFace, normals)
      : (o.kind === "roof" || (o.kind === "roofpart" && o.part === "ridgecap")) && !maquette && tris.length ? roofSurface(o, geo, tris, triFace, normals)
      : o.kind === "terrain" && !maquette && tris.length ? terrainSurface(o, geo, tris, triFace, normals) : null;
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
      items.set(o.id, { group, mesh: umesh, lines: ulines, triFace, hard: [], normals, worldV: null, underlay: true, src: o.mesh, look: lookOf(o), at: placeKey(o) });
      return;
    }
    let mat = new THREE.MeshStandardMaterial({ color: maquette && o.kind !== "room" ? 0xf3f1ec : o.color, roughness: glass ? 0.1 : 0.72, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      transparent: glass, opacity: glass ? o.opacity : 1, depthWrite: !glass });
    // a sized wall shows what it is made of: its units (blocks, bricks) on its ends and top, and on each
    // face the finish the wall view asks for (bare units, the render, or the paint / the tiles)
    if (wallMats) { mat.dispose(); mat = wallMats; }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.id = o.id;
    // a coat lies over what the reader works on (the walls, the columns): the pointer goes through it
    if (isCoat(o)) { mesh.raycast = () => { }; mesh.userData.coat = true; }
    mesh.castShadow = mesh.receiveShadow = shadowsOn && o.kind !== "room" && o.kind !== "parcel" && !(o.opacity != null && o.opacity < 1);
    // the lines: edges between faces that meet at an angle, and open edges
    // (two faces of one plane keep their line: a shape drawn on a face shows before it is pulled)
    const hard = M.edges(m).filter(e => { if (roomFloor && !e.faces.some(fi => roomFloor.has(fi))) return false; if (e.faces.length !== 2) return true; const c = M.dot(normals[e.faces[0]], normals[e.faces[1]]); return c < soft || (!flatToo && c > 1 - 1e-9); });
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
    clipGroup(group, isPlantPart(o));
    items.set(o.id, { group, mesh, lines, triFace, hard, normals, worldV: null, of: m, src: m, look: lookOf(o), at: placeKey(o) });
    if (PLASTERED.has(o.kind) || jointsOn) queueJoints();
  }
  // ---------- joints under the render ----------
  // Where a column, a beam, a slab's edge, a lintel and the walls between them meet in one plane, the render
  // and the paint run over the joint: in the rendered and finished views no line is drawn there. The bare
  // structure keeps the lines, as the pieces differ there (concrete beside blocks).
  // An edge of a piece goes when one of its two faces runs on, in its plane, into another piece's face
  // across the edge, and either that face spans the edge or the edge's other face is against another piece.
  const PLASTERED = new Set(["wall", "column", "beam", "slab", "lintel"]);
  let jointsQueued = false, jointsOn = false, jointsWere = new Map();
  function queueJoints() { if (jointsQueued) return; jointsQueued = true; queueMicrotask(() => { jointsQueued = false; refreshJoints(); }); }
  function refreshJoints() {
    const members = scene.objects.filter(o => PLASTERED.has(o.kind) && items.has(o.id) && !items.get(o.id).underlay && o.mesh.f.length && !o.curve);
    const solid = members.filter(o => shown(o) && phaseOf(o) <= phase);
    jointsOn = wallView !== "raw" && !maquette;
    // what changed since the last time (moved, another shape, come or gone), as boxes: only the pieces that
    // reach one are looked at again
    const inIt = new Set(solid), now = new Map(jointsOn ? solid.map(o => [o.id, { mesh: o.mesh, at: items.get(o.id).at, box: boxOf(o.id) }]) : []), news = [];
    for (const [id, x] of now) { const y = jointsWere.get(id); if (!y || y.mesh !== x.mesh || y.at !== x.at) { news.push(x.box); if (y) news.push(y.box); } }
    for (const [id, y] of jointsWere) if (!now.has(id)) news.push(y.box);
    jointsWere = now;
    const reached = (o) => { const it = items.get(o.id), b = boxOf(o.id), was = it.jointed; it.jointed = jointsOn && inIt.has(o); return was !== it.jointed || (it.jointed && news.some(x => x.lo.every((v, k) => v <= b.hi[k] + 3 && x.hi[k] >= b.lo[k] - 3))); };
    const again = members.filter(reached), close = again.map(o => boxOf(o.id));
    const dirKey = (n) => n.map(x => Math.round(x * 50)).join(",");
    const byDir = new Map();
    if (jointsOn && again.length) for (const o of solid) {
      const bo = boxOf(o.id);
      if (!close.some(x => x.lo.every((v, k) => v <= bo.hi[k] + 3 && x.hi[k] >= bo.lo[k] - 3))) continue;
      const wm = { v: worldV(o.id), f: o.mesh.f };
      wm.f.forEach((f, fi) => {
        const n = M.faceNormal(wm, fi);
        if (!M.len(n)) return;
        const [u, v] = M.basis(n), loops = f.map(l => l.map(i => [M.dot(wm.v[i], u), M.dot(wm.v[i], v)]));
        const xs = loops[0].map(q => q[0]), ys = loops[0].map(q => q[1]);
        const rec = { id: o.id, n, d: M.dot(n, wm.v[f[0][0]]), u, v, loops, lo: [Math.min(...xs), Math.min(...ys)], hi: [Math.max(...xs), Math.max(...ys)] };
        const k = dirKey(n); (byDir.get(k) || byDir.set(k, []).get(k)).push(rec);
      });
    }
    // is the point on a face of another piece facing n (or facing away, for a face pressed against it)?
    const covered = (q, n, self) => (byDir.get(dirKey(n)) || []).some(R => {
      if (R.id === self || Math.abs(M.dot(R.n, q) - R.d) > 0.3) return false;
      const x = M.dot(q, R.u), y = M.dot(q, R.v);
      if (x < R.lo[0] - 1e-6 || y < R.lo[1] - 1e-6 || x > R.hi[0] + 1e-6 || y > R.hi[1] + 1e-6) return false;
      return M.inPoly([x, y], R.loops[0]) && !R.loops.slice(1).some(l => M.inPoly([x, y], l));
    });
    const neg = (n) => n.map(x => -x);
    for (const o of again) {
      const it = items.get(o.id);
      if (it.of !== o.mesh) it.jointed = undefined;
      if (!it.lines.isLineSegments || it.lines.isLineSegments2 || it.of !== o.mesh) continue;   // (changed and not yet built again: next time)
      let keep = it.hard;
      if (jointsOn && inIt.has(o)) {
        const wm = { v: worldV(o.id), f: o.mesh.f };
        // a face's direction across the edge, into the face (its loops run round with the face on their left)
        const inward = (fi, ia, ib, n) => {
          for (const l of wm.f[fi]) for (let k = 0; k < l.length; k++) {
            const x = l[k], y = l[(k + 1) % l.length];
            if (x === ia && y === ib) return M.norm(M.cross(n, M.sub(wm.v[ib], wm.v[ia])));
            if (x === ib && y === ia) return M.norm(M.cross(n, M.sub(wm.v[ia], wm.v[ib])));
          }
          return null;
        };
        keep = it.hard.filter(e => {
          if (e.faces.length !== 2) return true;
          const a = wm.v[e.a], b = wm.v[e.b];
          if (M.len(M.sub(b, a)) < 2) return true;
          const fs = e.faces.map(fi => { const n = M.faceNormal(wm, fi); return { n, w: inward(fi, e.a, e.b, n) }; });
          if (fs.some(F => !F.w || !M.len(F.n))) return true;
          const D = 1.5;
          const goneAt = (t) => {
            const m = M.add(a, M.mul(M.sub(b, a), t));
            return [0, 1].some(i => {
              const F = fs[i], G = fs[1 - i];
              if (!covered(M.sub(m, M.mul(F.w, D)), F.n, o.id)) return false;
              return covered(M.add(m, M.mul(F.w, D)), F.n, o.id) || covered(M.add(m, M.mul(G.w, D)), neg(G.n), o.id);
            });
          };
          return ![0.25, 0.5, 0.75].every(goneAt);
        });
      }
      const jl = keep !== it.hard;
      if (!jl && !it.jointless) continue;                                   // all its lines, as built
      if (jl && it.jointless && keep.length === it.shownEdges.length && keep.every((e, i) => e === it.shownEdges[i])) continue;   // the same as last time
      const lp = new Float32Array(keep.length * 6);
      keep.forEach((e, k) => { lp.set(o.mesh.v[e.a], k * 6); lp.set(o.mesh.v[e.b], k * 6 + 3); });
      it.lines.geometry.dispose();
      it.lines.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(lp, 3));
      it.shownEdges = keep; it.jointless = keep !== it.hard;
    }
    invalidate();
  }
  function place(group, o) {
    group.position.set(...o.pos);
    group.rotation.set(...o.rot.map(d => d * Math.PI / 180), "XYZ");
    group.scale.set(1, 1, 1);
    group.updateMatrixWorld(true);
    const it = items.get(o.id); if (it && it.group === group) it.at = placeKey(o);
    shadowStale = true;
  }
  // What an item's look comes from besides its mesh: while that and the mesh stay, the item is kept as it is
  // (it.src: the scene's mesh it stands for; the one it is drawn from may be another: a dug ground, a wall being laid)
  function lookOf(o) {
    const up = o.part === "landing" || o.part === "well" ? objById(o.parent)?.kind : "", p = o.recipe && o.recipe.params;
    return [o.kind, o.part, up, o.color, o.opacity, o.smooth, o.softFlat, o.curve ? 1 : 0, maquette, wallView, dark, shadowsOn, o.image,
      o.kind === "wall" && p ? JSON.stringify([R.isSized(o.recipe), p.material, p.finishIn, p.finishOut, p.outSide, p.paintIn, p.paintOut, p.closed, p.joined || p.path]) : "",
      // (a roof's tiles are laid by where it stands)
      o.kind === "roof" || o.kind === "roofpart" ? o.pos + "/" + o.rot : ""].join("|");
  }
  const placeKey = (o) => o.pos + "/" + o.rot;
  function buildOrKeep(o) {
    const it = items.get(o.id);
    if (!it || it.src !== o.mesh || it.look !== lookOf(o)) { build(o); return; }
    if (it.at !== placeKey(o)) { it.worldV = it.box = it.ball = null; place(it.group, o); }
  }
  function rebuildAll() {
    // shadows wanted (the meshes cast and take them), the sun placed once all is built
    shadowsOn = maquette || scene.objects.some(o => o.kind === "terrain" && !hiddenOf(o) && o.mesh.f.length);
    const there = new Set(scene.objects.map(o => o.id));
    for (const [id, it] of items) if (!there.has(id)) { dropItem(it); items.delete(id); }
    for (const o of scene.objects) buildOrKeep(o);
    drawGuides();
    if (inside && !objById(inside)) inside = "";
    fitGrid();
    if (grid) grid.visible = gridShown(); if (axes) axes.visible = gridShown();
    applyDim();
    applySun();
    drawSelection();
  }
  const objById = (id) => SC.byId(scene, id);
  // what a mesh says of itself, kept with it (a scene's meshes are never changed in place)
  const memo = (f) => { const kept = new WeakMap(); return (m) => { let r = kept.get(m); if (r === undefined) kept.set(m, r = f(m)); return r; }; };
  const closedMesh = memo((m) => M.isClosed(m)), trisOf = memo((m) => M.triangulate(m).tris), openOf = memo((m) => M.openEdges(m));
  const stale = (id) => { const it = items.get(id); if (it) it.worldV = it.box = it.ball = null; };   // moved, or its mesh changed
  function worldV(id) {
    const it = items.get(id), o = objById(id);
    if (!it || !o) return [];
    if (!it.worldV) it.worldV = SC.worldPoints(o);
    return it.worldV;
  }
  // the box round its points in the world; and a ball round them (snapping passes by what is far from the pointer)
  function boxOf(id) { const it = items.get(id); if (!it) return null; const W = worldV(id); if (!it.box && W.length) it.box = M.bounds(W); return it.box; }
  function ballOf(id) { const it = items.get(id), b = boxOf(id); if (!b) return null; return (it.ball ||= { c: M.mul(M.add(b.lo, b.hi), 0.5), r: M.len(M.sub(b.hi, b.lo)) / 2 }); }
  // the box round the whole scene (null: nothing in it)
  function sceneBox() {
    let lo = null, hi = null;
    for (const o of scene.objects) { const b = boxOf(o.id) || (o.mesh.v.length && !items.has(o.id) ? M.bounds(SC.worldPoints(o)) : null); if (!b) continue; if (!lo) { lo = b.lo.slice(); hi = b.hi.slice(); } else for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.lo[k]); hi[k] = Math.max(hi[k], b.hi[k]); } }
    return lo && { lo, hi };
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
  let seeAll = false;    // the checks look at the whole building, whatever is put out of sight
  const hiddenOf = (o) => !seeAll && isHidden(o), isHidden = (o) => !!o.hidden || SC.ancestors(scene, o).some(a => a.hidden) || (o.host && objById(o.host)?.hidden);
  // ---------- what the view shows of it, and what is locked ----------
  // The filter is the reader's way of looking, not the scene's: {cats, storeys, ids}, each a list or null (all of
  // them); storeys may hold "" (what stands on none). No step to undo, nothing written; openings, checks and sheets
  // do not hear of it (they ask hiddenOf). What is made while it is on shows, whatever it is; not what the
  // tool makes again by itself after an edit: a layer, or the parts of an item that was there (madeSince).
  let viewFilter = null, passing = null, coatSpan = null, known = null;
  const madeSince = (o) => { if (known.has(o.id) || o.kind === "layer") return false; const p = o.parent && objById(o.parent); return !(p && p.recipe && known.has(p.id)); };
  // read again at every applyDim: the ids that pass, and the height the building's coats are cut to: with some of
  // the storeys shown, the render of the whole facade would stand there as an empty shell
  function readFilter() {
    passing = coatSpan = null;
    if (!viewFilter) return;
    const { cats, ids } = viewFilter, kinds = classify(scene), all = storeysUp(), sts = viewFilter.storeys && viewFilter.storeys.filter(id => id === "" || all.some(x => x.id === id));
    const only = ids && ids.some(objById) ? new Set(SC.withAll(scene, ids).map(o => o.id)) : null, levels = sts && sts.length ? all.filter(x => sts.includes(x.id)) : null;
    if (levels && levels.length && levels.length < all.length) coatSpan = { z0: levels[0] === all[0] ? -Infinity : levelOf(levels[0]), z1: levels.at(-1) === all.at(-1) ? Infinity : levelOf(levels.at(-1)) + heightOf(levels.at(-1)), ids: new Set() };
    passing = new Set();
    for (const o of scene.objects) {
      const c = kinds.get(o.id), coat = !!coatSpan && !c.storeyId && c.cat === "finishes";
      if (coat) coatSpan.ids.add(o.id);
      if (madeSince(o) || (!cats || cats.includes(c.cat)) && (!levels || sts.includes(c.storeyId) || coat) && (!only || only.has(o.id))) passing.add(o.id);
    }
    if (coatSpan) coatSpan.planes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), -coatSpan.z0), new THREE.Plane(new THREE.Vector3(0, 0, -1), coatSpan.z1)].filter(p => Number.isFinite(p.constant));
  }
  const spanOf = (id) => (coatSpan && coatSpan.ids.has(id) ? coatSpan : null);
  const inSpan = (id, z) => { const c = spanOf(id); return !c || (z >= c.z0 && z <= c.z1); };
  // in the scene and in the reader's filter
  const shown = (o) => !hiddenOf(o) && (!passing || passing.has(o.id));
  function setViewFilter(f) {
    const list = (x) => (Array.isArray(x) && x.length ? x.map(String) : null), next = f ? { cats: list(f.cats), storeys: list(f.storeys), ids: list(f.ids) } : null;
    const on = !!next && !!(next.cats || next.storeys || next.ids);
    if (!on && !viewFilter) return;
    viewFilter = on ? next : null; known = on ? new Set(scene.objects.map(o => o.id)) : null;
    applyDim(); drawSelection(); emit("filter", viewFilter);
  }
  on("load", () => setViewFilter(null));
  // locked: not picked, moved, sized or deleted; a place's lock holds for all that is in it. Picked in the tree
  const isLocked = (o) => !!o && (!!o.locked || SC.ancestors(scene, o).some(a => a.locked));
  // the selection has something that may be changed; what is locked in it stays, and that is said
  function freeSel() {
    const ids = [...new Set(sel.map(s => s.id))], n = ids.filter(id => isLocked(objById(id))).length;
    if (n) emit("notice", n === ids.length ? "locked_all" : "locked_left");
    return n < ids.length;
  }
  const lockedNo = (id) => { if (!isLocked(objById(id))) return false; emit("notice", "locked_all"); emit("select", sel); return true; };
  // where new objects go: into the place the reader is in
  const home = () => inside;
  // the height new shapes stand on: the storey's floor
  function baseZ() {
    const p = objById(inside), st = p ? (p.kind === "storey" ? p : SC.storeyOf(scene, p)) : null;
    return st ? st.elevation || 0 : 0;
  }
  // the selection with everything that goes with it (parts, guests): what moves, turns, copies, goes
  function selAll() { return mode === "object" ? SC.withAll(scene, sel.map(s => s.id).filter(id => !isLocked(objById(id)))) : selObjects().filter(o => !isLocked(o)); }
  function enter(id) {
    inside = id || ""; sel = [];
    // the grid and its axes go to the floor of the storey gone into
    if (grid) { grid.position.z = baseZ() - gridCell * 0.02; if (axes) axes.position.z = baseZ(); }
    applyDim(); drawSelection(); emit("inside", inside); emit("select", sel);
  }
  // A building's part belongs to a storey: a tool that makes one, taken up with no storey entered, goes into the
  // storey the plan shows, else the ground floor (said; the chip's x leaves it again, for a garden wall)
  const PART_TOOLS = new Set(["wall", "slab", "room", "column"]);
  function intoStorey(tl) {
    if (opts.embed || storeyHere() || !(PART_TOOLS.has(tl) || (tl === "place" && placing && placing.type === "stairs"))) return;
    const all = storeysUp(); if (!all.length) return;
    const z = planCut && section ? section.p[2] : null;
    const st = (z != null && all.find(x => z >= levelOf(x) - 1 && z < levelOf(x) + heightOf(x))) || all.find(x => levelOf(x) >= -1) || all[0];
    enter(st.id); emit("notice", t("into_storey").replace("{n}", () => st.name));
  }
  // things into another storey (id "": none), with their parts and guests, as high over its floor as they were
  // over theirs; one with no storey yet was over the floor it stands at -> how many
  function toStorey(ids, id) {
    const st = id ? objById(id) : null; if (id && (!st || st.kind !== "storey")) return 0;
    const at = (z) => storeysUp().find(x => z >= levelOf(x) - 1 && z < levelOf(x) + heightOf(x) - 1) || null;
    const list = ids.map(objById).filter(o => o && o.kind !== "storey" && !o.host && (!o.parent || (objById(o.parent) || {}).kind === "storey") && (o.parent || "") !== (id || ""));
    if (!list.length) return 0;
    if (list.some(isLocked)) { emit("notice", "locked_all"); return 0; }
    const before = snapshot();
    for (const o of list) {
      const all = SC.withAll(scene, [o.id]), pts = all.flatMap(x => worldV(x.id)), old = SC.storeyOf(scene, o) || at(pts.length ? M.bounds(pts).lo[2] : o.pos[2]);
      const dz = st && old ? levelOf(st) - levelOf(old) : 0, from = o.parent || "";
      for (const x of all) { if (dz) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)]; if (x === o || (x.host && (x.parent || "") === from)) x.parent = id || ""; }
    }
    rebuildAll(); commit(before); emit("select", sel);
    return list.length;
  }
  // into another storey on a plan: the plan is that storey's from now on (the place and the zoom stay)
  let planBase = 0;
  function planFollows() { if (planCut && section && Math.abs(baseZ() - planBase) > 1e-6) { planBase = baseZ(); setSection([0, 0, 1], [0, 0, planBase + 120]); applyDim(); } }
  on("inside", planFollows);
  // the coats: render, wall plaster, tiles, the ceiling's plaster (over all else: last on, first seen)
  const isCoat = (o) => o.kind === "layer" && (o.part === "render" || o.part === "wallplaster" || o.part === "tiles" || o.part === "plaster" || o.part === "plinth");
  const DEPTH_RANK = { column: 0, beam: 0, lintel: 0, foundation: 0, rebar: 0, slab: 1, stairs: 1, wall: 2, layer: 3, roofpart: 1, room: 5 };
  // what is outside the place the reader is in shows faintly
  // The foundation pit (temel cukuru), dug while the footings and tie beams are made (phases before the fill):
  // the ground with a pit cut out of it, round the footings' lean concrete 60 wider for working room, its
  // sides battered 2 down to 1 across, and the spoil heaped on the site behind the house. Made once (a
  // boolean) and kept while the ground and the footings stay as they are.
  let pitCache = null, pitBusy = null, wallTops = new Map();
  const wipCache = new Map(), wipBusy = new Set();
  const pitHeap = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x8f7556, roughness: 1, metalness: 0, flatShading: true }));
  pitHeap.visible = false; pitHeap.castShadow = true; pitHeap.receiveShadow = true; objRoot.add(pitHeap);
  const pitLadder = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: 0.9, metalness: 0 })), pitTape = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8433b, roughness: 0.7, metalness: 0 }));
  pitLadder.visible = pitTape.visible = false; objRoot.add(pitLadder, pitTape);
  const meshGeo = (m) => { const g = new THREE.BufferGeometry(), tr = M.triangulate(m), pos = []; for (const t of tr.tris) for (const i of t) pos.push(...m.v[i]); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  function pitKey() {
    const ts = scene.objects.filter(o => o.kind === "terrain" && !hiddenOf(o) && o.mesh.f.length), fs = scene.objects.filter(o => (o.kind === "foundation" || (o.kind === "layer" && o.part === "grobeton")) && !hiddenOf(o) && o.mesh.v.length);
    return { ts, fs, key: ts.map(o => o.id + ":" + o.pos.join(",") + ":" + o.mesh.v.length).join("|") + "/" + fs.map(o => o.id + ":" + o.pos.join(",")).join("|") };
  }
  function frustum(x0, x1, y0, y1, z0, h, dx, dy) {
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0 - dx, y0 - dy, z0 + h], [x1 + dx, y0 - dy, z0 + h], [x1 + dx, y1 + dy, z0 + h], [x0 - dx, y1 + dy, z0 + h]];
    return { v, f: [[[0, 3, 2, 1]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]] };
  }
  function pitFor() {
    const { ts, fs, key } = pitKey();
    if (!ts.length || !fs.length || ts.some(o => (o.rot || []).some(r => r))) return null;
    if (pitCache && pitCache.key === key) return pitCache;
    if (pitBusy === key) return null;
    pitBusy = key;
    (async () => {
      const B = M.bounds(fs.flatMap(o => worldV(o.id))), zb = B.lo[2], tz = Math.max(...ts.map(o => M.bounds(worldV(o.id)).hi[2])) + 50, h = tz - zb;
      const cut = frustum(B.lo[0] - 60, B.hi[0] + 60, B.lo[1] - 60, B.hi[1] + 60, zb, h, h / 2, h / 2), meshes = new Map();
      for (const o of ts) {
        try { const r = await boolean("difference", [{ v: worldV(o.id), f: o.mesh.f }, cut]); meshes.set(o.id, { v: r.v.map(q => [q[0] - o.pos[0], q[1] - o.pos[1], q[2] - o.pos[2]]), f: r.f }); } catch { /* an open ground: seen through instead */ }
      }
      const ground = groundAt(), cx = (B.lo[0] + B.hi[0]) / 2, cyc = (B.lo[1] + B.hi[1]) / 2, gTop = (x, y) => ground(x, y) ?? zb + h - 50;
      // the spoil heap on the side of the pit farthest from the trees (their roots kept clear), inside the plot
      const trees = scene.objects.filter(x => x.kind === "plant" && x.recipe?.type === "tree" && !hiddenOf(x)).map(x => x.pos);
      const plot = scene.objects.find(x => x.kind === "parcel" && !hiddenOf(x) && x.mesh.v.length), pb = plot ? M.bounds(worldV(plot.id)) : null;
      const reach = (d) => 60 + d / 2 + 320;
      const spots = [[cx, B.hi[1] + reach(h)], [cx, B.lo[1] - reach(h)], [B.hi[0] + reach(h), cyc], [B.lo[0] - reach(h), cyc]].filter(([x, y]) => !pb || (x - 260 > pb.lo[0] && x + 260 < pb.hi[0] && y - 160 > pb.lo[1] && y + 160 < pb.hi[1]));
      const far = (q) => Math.min(1e9, ...trees.map(t => Math.hypot(t[0] - q[0], t[1] - q[1])));
      const [hx, hy] = (spots.length ? spots : [[cx, B.hi[1] + reach(h)]]).sort((p, q) => far(q) - far(p))[0];
      const heap = frustum(hx - 250, hx + 250, hy - 150, hy + 150, gTop(hx, hy) - 5, 140, -170, -110);
      // a ladder down into the pit on its south side, and a barrier tape 1 m back from its top edge all round
      const edge = (d) => ({ x0: B.lo[0] - 60 - d / 2, x1: B.hi[0] + 60 + d / 2, y0: B.lo[1] - 60 - d / 2, y1: B.hi[1] + 60 + d / 2 });
      const dTop = gTop(cx, B.lo[1] - 60) - zb, e0 = edge(dTop), lx = cx + 120, ladder = [];
      for (const sx of [-22, 22]) ladder.push(tube([lx + sx, B.lo[1] - 50, zb], [lx + sx, e0.y0 - 15, zb + dTop + 100], 2.5));
      for (let r = 30; r < dTop + 90; r += 30) { const f = r / (dTop + 100), y = B.lo[1] - 50 + (e0.y0 - 15 - (B.lo[1] - 50)) * f; ladder.push(tube([lx - 22, y, zb + r], [lx + 22, y, zb + r], 1.6)); }
      const bar = edge(dTop + 200), tape = [], ring = [[bar.x0, bar.y0], [bar.x1, bar.y0], [bar.x1, bar.y1], [bar.x0, bar.y1]];
      ring.forEach((p0, i) => {
        const p1 = ring[(i + 1) % 4], Lr = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.ceil(Lr / 200));
        for (let j = 0; j < n; j++) {
          const a = [p0[0] + (p1[0] - p0[0]) * j / n, p0[1] + (p1[1] - p0[1]) * j / n], b = [p0[0] + (p1[0] - p0[0]) * (j + 1) / n, p0[1] + (p1[1] - p0[1]) * (j + 1) / n], za = gTop(...a), zbb = gTop(...b);
          tape.push(tube([a[0], a[1], za], [a[0], a[1], za + 110], 2), tube([a[0], a[1], za + 100], [b[0], b[1], zbb + 100], 0.8));
        }
      });
      pitCache = { key, meshes, heap, ladder: joinMeshes(ladder), tape: joinMeshes(tape), zTop: (x, y) => ground(x, y) };
      if (pitBusy === key) pitBusy = null;
      applyDim(); invalidate();
    })();
    return null;
  }
  function applyDim() {
    phaseLv = levelsNow();
    readFilter();
    // the pit: the ground as dug before the fill, as it was after
    {
      const want = phase < 3 && !maquette, pc = want ? pitFor() : null;
      for (const o of scene.objects.filter(x => x.kind === "terrain")) {
        const it = items.get(o.id); if (!it) continue;
        const pm = pc && pc.meshes.get(o.id);
        if (pm && it._pit !== pm) { const under = (x, y, z) => { const g = pc.zTop(x + o.pos[0], y + o.pos[1]); return g != null && z + o.pos[2] < g - 3; }; build({ ...o, mesh: pm, _under: under }); Object.assign(items.get(o.id), { _pit: pm, src: o.mesh }); }
        else if (!pm && it._pit) build(o);
      }
      if (pc && pitHeap.userData.key !== pc.key) {
        for (const [mesh, m] of [[pitHeap, pc.heap], [pitLadder, pc.ladder], [pitTape, pc.tape]]) { mesh.geometry.dispose(); mesh.geometry = meshGeo(m); }
        pitHeap.userData.key = pc.key;
      }
      pitHeap.visible = pitLadder.visible = pitTape.visible = !!pc;
    }
    // the walls being laid (in the walls' phase): the lower storeys' done, of the top storey's walls one in
    // four half built and one in four three quarters (cut at a course of 25), the rest done; a lintel shows
    // once its wall has reached it
    {
      const lv = phaseLv || levelsNow(), N = Math.max(1, lv.length - 1), sts = storeysUp(), topSt = sts.at(-1);
      const want = shownPhase() === 2 * N + 4 && !maquette && topSt;
      const tops = new Map();
      const tw = want ? scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, topSt)) : [], cxOf = (o) => { const b = M.bounds(worldV(o.id)); return (b.lo[0] + b.hi[0]) / 2; };
      const xs = tw.map(cxOf), x0 = Math.min(...xs), x1 = Math.max(...xs);
      if (want) tw.forEach((o) => {
        // (the work goes across the storey: the walls of its first part done, the middle ones three quarters
        // up, the last ones half; a short pier goes up with the wall beside it)
        const f = x1 > x0 ? (cxOf(o) - x0) / (x1 - x0) : 0, fr = f < 0.4 ? 1 : f < 0.75 ? 0.75 : 0.5; if (fr >= 1) return;
        const z0 = o.pos[2], H = o.recipe.params.height || 0; tops.set(o.id, r4(z0 + Math.max(1, Math.round(fr * H / 25)) * 25));
      });
      wallTops = tops;
      for (const o of scene.objects.filter(x => x.kind === "wall")) {
        const it = items.get(o.id); if (!it) continue;
        const h = tops.get(o.id);
        if (h != null && it._wip !== h) {
          const key = o.id + ":" + h, c = wipCache.get(key);
          if (c && c.mesh === o.mesh) { build({ ...o, mesh: c.part }); Object.assign(items.get(o.id), { _wip: h, src: o.mesh }); }
          else if (!wipBusy.has(key)) {
            wipBusy.add(key);
            const W = worldV(o.id), B = M.bounds(W), cut = frustum(B.lo[0] - 5, B.hi[0] + 5, B.lo[1] - 5, B.hi[1] + 5, B.lo[2] - 5, h - B.lo[2] + 5, 0, 0);
            boolean("intersection", [{ v: W, f: o.mesh.f }, cut]).then(r => { wipCache.set(key, { mesh: o.mesh, part: SC.toLocal(o, r) }); }).catch(() => { }).finally(() => { wipBusy.delete(key); applyDim(); invalidate(); });
          }
        } else if (h == null && it._wip != null) build(o);
      }
    }
    // a plot on a terrain: its sheet is not drawn (it would cut through the slope), its edge lies on the ground
    // (drawZone); it can still be picked
    const plotOnGround = terrainShown();
    for (const o of scene.objects) {
      const it = items.get(o.id);
      if (!it) continue;
      // on a plan what lies under the storey (the floor below, the ground) is not seen through: not dimmed
      // and the site round it (the ground, trees, paths: of no storey) is seen as it is
      const under = planCut && inside && (() => { const st = SC.storeyOf(scene, o); if (!st && o.kind !== "storey") return true; const w = worldV(o.id); return w.length && M.bounds(w).hi[2] <= (section ? section.p[2] : baseZ() + 120); })();
      // before the fill (the foundation pit and the ground storey's columns) the ground is seen through: dug away
      const pit = o.kind === "terrain" && phase < 3 && !items.get(o.id)?._pit;
      const out = !insideOf(o) && o.id !== inside && !under, glass = (o.opacity != null && o.opacity < 1) || o.kind === "room" || pit;
      if (o.kind === "room") { it.mesh.material.color.set(o.color); }
      // lintels and tie bands lie under the plaster: seen in the bare structure only; a phase hides what is built later
      // the coats (render, plaster, tiles) the other way round: not in the bare structure
      // (on a plan a swinging door's leaf is drawn open by its symbol, not shut in the wall)
      const leafShut = planCut && o.part === "leaf" && (() => { const d = objById(o.parent); return d && d.kind === "door" && (d.recipe?.params?.leaf || "single") !== "sliding"; })();
      const unlaid = o.kind === "lintel" && o.part !== "drop" && wallTops.has(o.parent) && (() => { const w = worldV(o.id); return w.length && M.bounds(w).lo[2] > wallTops.get(o.parent) - 1; })();
      it.group.visible = shown(o) && (o.kind !== "lintel" || wallView === "raw") && !(isCoat(o) && wallView === "raw") && builtBy(o) && !leafShut && !unlaid;
      if (o.kind === "column") { const top = it.group.visible ? columnShownTop(o) : null, w = worldV(o.id), bb = w.length ? M.bounds(w) : null; it.group.scale.z = top != null && bb && bb.hi[2] > bb.lo[2] ? Math.max(0.01, (top - bb.lo[2]) / (bb.hi[2] - bb.lo[2])) : 1; }
      for (const mat of [].concat(it.mesh.material)) {
        const ghost = siteGhost && o.part === "scaffold";
        mat.transparent = out || glass || ghost; mat.opacity = out ? 0.22 : ghost ? 0.3 : glass ? (o.kind === "room" ? 0.28 : pit ? 0.25 : o.opacity) : 1; mat.depthWrite = !(out || glass || ghost);
        // where two pieces share a plane, the one built first is drawn in front: the cast frame (columns,
        // beams, lintels, footings) before the slab, the slab before the walls, the walls before a floor's
        // layers; a room behind all (its floor is the slab's top)
        const back = isCoat(o) ? -1 : o.kind === "parcel" ? 10 : DEPTH_RANK[o.kind] ?? 1;   // a coat over all: it is the last on
        // (the plot lies behind all that stands on it at its own level; by a fixed step only, as a coat)
        // (a coat pulled forward by a fixed step only: a slope factor would pull its faces seen edge-on, an
        // inner plaster's beside a column, right through the wall in front of it)
        mat.polygonOffset = true; mat.polygonOffsetFactor = back < 0 ? 0 : o.kind === "parcel" ? 2 : back * 2; mat.polygonOffsetUnits = back * 4;
      }
      it.lines.material.transparent = true; it.lines.material.opacity = out ? 0.25 : siteGhost && o.part === "scaffold" ? 0.12 : 0.85;
      if (o.kind === "parcel") { for (const mat of [].concat(it.mesh.material)) { mat.colorWrite = !plotOnGround; mat.depthWrite = mat.depthWrite && !plotOnGround; } it.lines.visible = !plotOnGround; }
    }
    phaseLv = null; shadowStale = true;
    applyClip();
    // what is shown changed: so does what the section cuts
    if (section) drawCaps();
    queueJoints();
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
  // On a terrain both lie on the ground (the building hides them where it stands); the plot's own edge
  // is a solid line beside it.
  const zoneLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0xd2483c, linewidth: 2, dashed: true, dashSize: 8, gapSize: 5, transparent: true, worldUnits: false }));
  zoneLine.frustumCulled = false; zoneLine.renderOrder = 6; overlay.add(zoneLine);
  const plotLine = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x9b3a2e, linewidth: 2.5, transparent: true, worldUnits: false }));
  plotLine.frustumCulled = false; plotLine.renderOrder = 6; overlay.add(plotLine);
  // the ground's height over (x, y): the visible terrains' top (null off them); kept until a terrain changes
  let groundCache = null;
  function groundAt() {
    const ts = scene.objects.filter(o => o.kind === "terrain" && !hiddenOf(o) && o.mesh.f.length);
    const key = ts.map(o => o.id + ":" + o.pos.join(",")).join("|"), meshes = ts.map(o => o.mesh);
    if (!groundCache || groundCache.key !== key || groundCache.meshes.some((m, i) => m !== meshes[i]) || groundCache.meshes.length !== meshes.length) {
      const ms = ts.map(o => { const m = { v: worldV(o.id), f: o.mesh.f }; return { m, tris: M.triangulate(m), b: M.bounds(m.v) }; });
      groundCache = { key, meshes, at: (x, y) => { let best = null; for (const g of ms) { if (x < g.b.lo[0] || x > g.b.hi[0] || y < g.b.lo[1] || y > g.b.hi[1]) continue; const h = S.heightAt(g.m, x, y, g.tris); if (h !== null && (best === null || h > best)) best = h; } return best; } };
    }
    return groundCache.at;
  }
  // a closed line laid on the ground: pieces of at most 50 cm, 3 cm over it (at z where no ground is)
  function onGround(ring, z, segs) {
    const at = groundAt(), lift = (x, y) => { const h = at(x, y); return h === null ? z : h + 3; };
    ring.forEach((q, i) => {
      const r2 = ring[(i + 1) % ring.length], L = Math.hypot(r2[0] - q[0], r2[1] - q[1]), n = Math.max(1, Math.ceil(L / 50));
      for (let k = 0; k < n; k++) {
        const a = [q[0] + (r2[0] - q[0]) * k / n, q[1] + (r2[1] - q[1]) * k / n], b = [q[0] + (r2[0] - q[0]) * (k + 1) / n, q[1] + (r2[1] - q[1]) * (k + 1) / n];
        segs.push(a[0], a[1], lift(a[0], a[1]), b[0], b[1], lift(b[0], b[1]));
      }
    });
  }
  // a plan's symbols, drawn over it: each door's leaf open and its swing (a quarter circle), each stair's
  // walking line with its arrow up to the cut and a break line where it is cut
  const planSym = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x1d2433, linewidth: 1.6, transparent: true, depthTest: false, worldUnits: false }));
  planSym.frustumCulled = false; planSym.renderOrder = 7; overlay.add(planSym);
  const planAbove = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x1d2433, linewidth: 1.2, dashed: true, dashSize: 6, gapSize: 4, transparent: true, depthTest: false, worldUnits: false }));
  planAbove.frustumCulled = false; planAbove.renderOrder = 7; overlay.add(planAbove);
  // a light edge under them: they are read on a pale plot, on a dark floor and on the dark page alike
  const planHalo = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0xffffff, linewidth: 4, transparent: true, opacity: 0.75, depthTest: false, worldUnits: false }));
  planHalo.frustumCulled = false; planHalo.renderOrder = 6.9; overlay.add(planHalo);
  function drawPlanSymbols() {
    const segs = [];
    if (planCut && section) {
      // the storey the cut runs through (the one entered, or found by the cut's height): only its doors and stairs
      const cutZ = section.p[2], st = storeyHere() || storeysUp().find(x => cutZ >= levelOf(x) - 1 && cutZ < levelOf(x) + heightOf(x)) || null;
      const E = st ? levelOf(st) : 0, z = (st ? finishedLevel(st) : E) + 1;
      const line = (pts) => { for (let i = 0; i + 1 < pts.length; i++) segs.push(pts[i][0], pts[i][1], z, pts[i + 1][0], pts[i + 1][1], z); };
      const arc = (c, r, a0, a1, toW) => { const n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(toW([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)])); } line(pts); };
      // (a door not hung yet at the phase shown has no swing)
      for (const g of scene.objects.filter(x => x.kind === "door" && shown(x) && x.recipe && (!st || onStorey(x, st)) && builtBy(x) && shownPhase() >= phaseOf(SC.withAll(scene, [x.id]).find(c => c.part === "leaf") || x))) {
        const p = L.paramsOf("door", g.recipe.params), Mg = SC.matrixOf(g), toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mg); return [v.x, v.y]; };
        for (const l of PP.doorLines(p, g.void ? g.void.depth : p.depth)) line(l.map(toW));
      }
      // a flight's walking line from a dot at its foot to an arrow at its last tread (and, cut, the break line
      // across it just past the arrow); a flight runs along y or (an L's second) along x: drawn in (run, across)
      // and turned back into the stair's frame
      const walk = (fl, toW, cut) => {
        const mid = (x) => [(x.x0 + x.x1) / 2, (x.y0 + x.y1) / 2], ax = fl.length > 1 && Math.abs(mid(fl.at(-1))[0] - mid(fl[0])[0]) > Math.abs(mid(fl.at(-1))[1] - mid(fl[0])[1]);
        const run = (x) => ax ? [x.x0, x.x1] : [x.y0, x.y1], across = (x) => ax ? [x.y0, x.y1] : [x.x0, x.x1], P = ([r, c]) => toW(ax ? [r, c] : [c, r]);
        const first = fl[0], last = fl.at(-1), dir = fl.length > 1 ? Math.sign((run(last)[0] + run(last)[1]) - (run(first)[0] + run(first)[1])) || 1 : 1;
        const cm = (across(first)[0] + across(first)[1]) / 2, r0 = dir > 0 ? run(first)[0] : run(first)[1], r1 = dir > 0 ? run(last)[1] : run(last)[0];
        line([[r0 + dir * 6, cm], [r1 - dir * 4, cm]].map(P));
        arc([0, 0], 3, 0, Math.PI * 2, (q) => P([r0 + dir * 3 + q[1], cm + q[0]]));
        line([[r1 - dir * 18, cm - 8], [r1 - dir * 4, cm], [r1 - dir * 18, cm + 8]].map(P));
        if (!cut) return;
        const ca = Math.min(...across(first)), cb = Math.max(...across(first)), rc = r1 + dir * 6, m = (ca + cb) / 2;
        line([[rc - dir * 12, ca], [rc - dir * 2, m - 6], [rc - dir * 10, m + 2], [rc + dir * 2, m + 8], [rc + dir * 12, cb]].map(P));
      };
      for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && shown(x) && (!st || onStorey(x, st)))) {
        const { treads } = stairTreads(o), Mw = SC.matrixOf(o), toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }, fin = finOf(o);
        const steps = treads.filter(x => !x.landing).sort((a, b) => a.z - b.z), seen = steps.filter(x => E + x.z + fin < cutZ);
        if (!seen.length) continue;
        walk(seen.filter(x => x.flight === seen[0].flight), toW, true);
      }
      // a stair from the storey below arriving here, seen down the well: its top flight's walking line, the
      // arrow at the arrival (up), its foot a dot
      for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && shown(x) && st && SC.storeyOf(scene, x) !== st && Math.abs(levelOf(SC.storeyOf(scene, x)) + (x.recipe.params.rise || 0) - E) < 2)) {
        const { treads } = stairTreads(o), Mw = SC.matrixOf(o), toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
        const steps = treads.filter(x => !x.landing).sort((a, b) => a.z - b.z); if (steps.length < 2) continue;
        // the whole stair is seen from here: its walking line from the first tread down there, round the
        // landing (its middle), to the arrow at the arrival
        const fls = [...new Set(steps.map(x => x.flight))].map(k => steps.filter(x => x.flight === k));
        if (fls.length < 2) { walk(fls[0], toW, false); continue; }
        const mid = (x) => [(x.x0 + x.x1) / 2, (x.y0 + x.y1) / 2], axOf = (fl) => Math.abs(mid(fl.at(-1))[0] - mid(fl[0])[0]) > Math.abs(mid(fl.at(-1))[1] - mid(fl[0])[1]);
        const ends = fls.map(fl => { const ax = axOf(fl), m0 = mid(fl[0]), m1 = mid(fl.at(-1)), d = ax ? Math.sign(m1[0] - m0[0]) || 1 : Math.sign(m1[1] - m0[1]) || 1, c = ax ? m0[1] : m0[0];
          const r0 = ax ? (d > 0 ? fl[0].x0 : fl[0].x1) : (d > 0 ? fl[0].y0 : fl[0].y1), r1 = ax ? (d > 0 ? fl.at(-1).x1 : fl.at(-1).x0) : (d > 0 ? fl.at(-1).y1 : fl.at(-1).y0);
          const P = (r) => ax ? [r, c] : [c, r]; return { ax, d, c, a: P(r0), b: P(r1), P }; });
        const land = treads.filter(x => x.landing), lm = land.length ? [(Math.min(...land.map(l => l.x0)) + Math.max(...land.map(l => l.x1))) / 2, (Math.min(...land.map(l => l.y0)) + Math.max(...land.map(l => l.y1))) / 2] : null;
        const pts = [ends[0].a.map((v, i) => v + (i === (ends[0].ax ? 0 : 1) ? ends[0].d * 6 : 0))];
        for (let k = 0; k < ends.length; k++) {
          const e = ends[k], n = ends[k + 1];
          pts.push(e.b);
          if (!n) break;
          // into the landing and round: at the other flight's line (an L), or across its middle (a U)
          if (e.ax !== n.ax) pts.push(e.ax ? [n.c, e.c] : [e.c, n.c]);
          else if (lm) { const r = e.ax ? lm[0] : lm[1]; pts.push(e.P(r), n.P(r)); }
          pts.push(n.a);
        }
        const last = ends.at(-1), tip = last.b.map((v, i) => v - (i === (last.ax ? 0 : 1) ? last.d * 4 : 0)); pts[pts.length - 1] = tip;
        line(pts.map(toW));
        arc([0, 0], 3, 0, Math.PI * 2, (q) => toW([pts[0][0] - (ends[0].ax ? ends[0].d * 3 : 0) + q[0], pts[0][1] - (ends[0].ax ? 0 : ends[0].d * 3) + q[1]]));
        const bk = (dr, dc) => last.ax ? [tip[0] - last.d * dr, tip[1] + dc] : [tip[0] + dc, tip[1] - last.d * dr];
        line([bk(14, -8), tip, bk(14, 8)].map(toW));
      }
    }
    setSegs(planSym, segs); setSegs(planHalo, segs);
    // over the cut, dashed: a window whose sill is above it, the wall cabinets, a hood, a mirror
    const above = [];
    if (planCut && section) {
      const cutZ = section.p[2], st = storeyHere() || storeysUp().find(x => cutZ >= levelOf(x) - 1 && cutZ < levelOf(x) + heightOf(x)) || null, z = (st ? finishedLevel(st) : 0) + 1;
      const rect = (o, w, d) => { const Mo = SC.matrixOf(o), q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mo); return [v.x, v.y]; }); q.forEach((a, i) => { const b = q[(i + 1) % 4]; above.push(a[0], a[1], z, b[0], b[1], z); }); };
      for (const g of scene.objects.filter(x => x.kind === "window" && shown(x) && x.recipe && (!st || onStorey(x, st)) && x.pos[2] > cutZ)) { const p = L.paramsOf("window", g.recipe.params); rect(g, p.width, g.void ? g.void.depth : p.depth); }
      // (an item by its own box: a mirror is thin)
      const boxRect = (o) => { const b = M.bounds(SC.withAll(scene, [o.id]).flatMap(x => worldV(x.id))); if (!isFinite(b.lo[0])) return; const q = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]]; q.forEach((a, i) => { const c = q[(i + 1) % 4]; above.push(a[0], a[1], z, c[0], c[1], z); }); };
      for (const f of scene.objects.filter(x => x.kind === "furniture" && shown(x) && x.recipe && ["wallcab", "hood", "mirror"].includes(x.recipe.type) && (!st || onStorey(x, st)))) boxRect(f);
      const segA = (pts) => { for (let i = 0; i + 1 < pts.length; i++) above.push(pts[i][0], pts[i][1], z, pts[i + 1][0], pts[i + 1][1], z); };
      if (st) {
        const E = levelOf(st), top = E + heightOf(st);
        // this storey's stair over the cut: the rest of the flight past the break line, the landing, the flight
        // after it (their outlines and treads)
        for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && shown(x) && onStorey(x, st))) {
          const { treads } = stairTreads(o), Mw = SC.matrixOf(o), toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }, fin = finOf(o);
          for (const tr of treads.filter(x => E + x.z + fin >= cutZ)) segA([[tr.x0, tr.y0], [tr.x1, tr.y0], [tr.x1, tr.y1], [tr.x0, tr.y1], [tr.x0, tr.y0]].map(toW));
        }
        // the well in the slab over this storey, and the works over the cut round the house (a canopy)
        for (const sl of slabAt(top)) for (const h of topLoops(sl).slice(1)) segA([...h, h[0]]);
        for (const o of scene.objects.filter(x => x.part === "sitework" && shown(x) && x.mesh.v.length)) { const w = worldV(o.id), b = M.bounds(w); if (b.lo[2] > cutZ && b.lo[2] < top) boxRect(o); }
      }
    }
    setSegs(planAbove, above);
  }
  const terrainShown = () => scene.objects.some(o => o.kind === "terrain" && !hiddenOf(o) && o.mesh.f.length);
  let zoneKey = "", zoneMeshes = [];
  function drawZone() {
    // (only when a plot or the ground changed: it is laid on the ground point by point)
    const on = scene.objects.filter(o => (o.kind === "parcel" || o.kind === "terrain") && !hiddenOf(o)), key = on.map(o => [o.id, o.pos, o.rot, o.kind === "parcel" && o.recipe ? JSON.stringify(o.recipe.params) : ""].join()).join("|") + "/" + terrainShown();
    if (key === zoneKey && on.length === zoneMeshes.length && on.every((o, i) => o.mesh === zoneMeshes[i])) return;
    zoneKey = key; zoneMeshes = on.map(o => o.mesh);
    const segs = [], plot = [], ground = terrainShown();
    for (const o of scene.objects) {
      if (o.kind !== "parcel" || !o.recipe || !shown(o)) continue;
      const { pts, level } = AR.parcelOutline(o), b = AR.buildable(pts, o.recipe.params).pts;
      onGround(b, level + 2, segs);
      if (ground) onGround(pts, level + 2, plot);
    }
    setSegs(zoneLine, segs); setSegs(plotLine, plot);
  }
  function drawSelection() {
    drawZone(); drawPlanSymbols();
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
        if (o.kind !== "underlay" && !flatMesh(o.mesh)) for (const [a, b] of openOf(o.mesh)) bpos.push(...wv[a], ...wv[b]);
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
    setTris(selFaces, fpos); setSegs(selEdges, epos); setSegs(objEdges, opos); setSegs(objEdgesX, opos); setPts(selPoints, ppos); setSegs(badEdges, bpos);
    for (const it of items.values()) for (const m of [].concat(it.mesh.material)) m.emissive?.setHex(0x000000);
    for (const s of sel) if (!s.kind) { const it = items.get(s.id); if (it) for (const m of [].concat(it.mesh.material)) m.emissive?.setHex(0x2a1800); }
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
  // Can the reader pick this in the view? The one place that says so, for solids (hitAt) and lines (curveAt).
  // Snapping does not ask: a point on a thing that cannot be
  // picked is still a point to draw to.
  const pickable = (o) => !!o && shown(o) && !isLocked(o);
  // A click in the view on a coat (render, plaster, tiles, the plinth) means what the coat covers: the wall, the column
  // or the beam under it, never a membrane, a waterproofing layer or the parcel seen through it. The coats take no ray
  // (they lie over what the reader works on), so they are met here on their own. Alt-click (or the tree) takes the coat
  // itself; Tab on a plan goes through the stack.
  const THROUGH_COAT = new Set(["select", "move", "rotate", "scale"]);
  const HOSTS = new Set(["wall", "column", "beam", "slab", "stairs", "foundation", "lintel"]);
  function coatHit(exclude) {
    const out = [];
    for (const it of items.values()) {
      const id = it.mesh.userData.id; if (!it.mesh.userData.coat || !it.group.visible || (exclude && exclude.has(id))) continue;
      acceleratedRaycast.call(it.mesh, ray, out);
    }
    return out.filter(h => (!section || section.plane.distanceToPoint(h.point) >= -1e-6) && inSpan(h.object.userData.id, h.point.z)).sort((a, b) => a.distance - b.distance)[0] || null;
  }
  // the host of a coat met at point p. A plastered facade reads as one wall: a wall within a beam's depth of the point
  // wins over the beam, the column or the ground beam behind the same render; else the solid the ray meets just behind
  // the coat; else the nearest column or beam the point lies on
  function hostOf(hits, ch) {
    const p = ch.point.toArray(), near = (kinds, reach) => {
      let best = null;
      for (const o of scene.objects) {
        if (!kinds.has(o.kind) || !pickable(o)) continue;
        const b = boxOf(o.id); if (!b) continue;
        const d = Math.hypot(...[0, 1, 2].map(i => Math.max(b.lo[i] - p[i], 0, p[i] - b.hi[i])));
        if (d < reach && (!best || d < best.d)) best = { d, o };
      }
      return best && { object: items.get(best.o.id).mesh, distance: ch.distance, point: ch.point, faceIndex: 0, host: true };
    };
    const behind = hits.find(h => { const o = objById(h.object.userData.id); return o && HOSTS.has(o.kind) && h.distance >= ch.distance - 1 && h.distance - ch.distance < 60; });
    if (behind && objById(behind.object.userData.id).kind === "wall") return behind;
    return near(WALLS, 40) || behind || near(HOSTS, 40);
  }
  const WALLS = new Set(["wall"]);
  function underCoat(hits, hit) {
    if (mode !== "object" || !THROUGH_COAT.has(tool) || wallView === "raw" || maquette) return hit;
    const ch = coatHit(); if (!ch || (hit && hit.distance < ch.distance - 1)) return hit;
    if (altDown) return ch;
    return hostOf(hits, ch) || hit || ch;
  }
  // On a plan what is cut is picked by its outline, not by the ray (which goes on through the cut wall to the
  // slab): a column, then a wall anywhere in its thickness (its coats count as the wall), then a door or a
  // window by its symbol, then what the ray meets, down to the slab. Tab goes through them.
  let planStack = null;   // what lies under the pointer now: {ids, k (the one a click takes), told (gone through with Tab)}
  function planUnder() {
    const q = planPoint(), out = []; if (!q) return out;
    const px = pxWorld(), ok = (id) => pickable(objById(id)), inAny = (c) => PP.inCut(q, c.rings), shapes = capShapes.filter(c => ok(c.id));
    for (const kind of ["column", "wall"]) for (const c of shapes) if (c.kind === kind && inAny(c)) out.push(c.id);
    // the plaster on it is not picked: the wall or the column it lies on
    if (!out.length && shapes.some(c => c.coat && inAny(c))) {
      const near = shapes.filter(c => c.kind === "column" || c.kind === "wall").map(c => ({ id: c.id, d: Math.min(...c.rings.flat().map(r => PP.ringDist(q, r))) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 10) out.push(near.id);
    }
    const st = storeyHere(), z = section.p[2];
    for (const g of scene.objects) {
      if ((g.kind !== "door" && g.kind !== "window") || !g.void || !g.recipe || !pickable(g) || !builtBy(g) || (st && !onStorey(g, st))) continue;
      if (g.pos[2] > z + 200 || g.pos[2] + (g.recipe.params.height || 0) < z - 200) continue;
      const m = V([q[0], q[1], g.pos[2]]).applyMatrix4(SC.matrixOf(g).invert()), w2 = (g.recipe.params.width || 0) / 2, d2 = g.void.depth / 2 + 3;
      if ((Math.abs(m.x) <= w2 && Math.abs(m.y) <= d2) || (g.kind === "door" && Math.hypot(m.x, m.y) < w2 * 5 && PP.doorLines(L.paramsOf("door", g.recipe.params), g.void.depth).some(l => l.some((a, i) => i + 1 < l.length && P2.pointSegDist([m.x, m.y], a, l[i + 1]) < 5 * px)))) out.push(g.id);
    }
    const rooms = [];
    for (const h of rayHits()) {
      const o = objById(h.object.userData.id); if (!pickable(o)) continue;
      if (o.kind === "room") { rooms.push(o.id); continue; }
      out.push(o.id);
      if (o.kind === "slab" || o.kind === "terrain") break;
    }
    const cv = curveAt(); if (cv) out.unshift(cv.id);
    return [...out, ...rooms];
  }
  const planPicking = () => planCut && !!section && mode === "object";
  // the thing a click takes on a plan -> {id} | null; the stack stays while the pointer is over the same things
  function planPick() {
    const raw = planUnder(), ids = [...new Set(raw.map(id => topOf(id)?.id).filter(Boolean))];
    if (!ids.length) { planStack = null; return raw.length ? { id: raw[0] } : null; }
    if (!planStack || planStack.ids.join() !== ids.join()) planStack = { ids, k: 0, told: false };
    return { id: ids[planStack.k] };
  }
  function planHover(id) {
    const o = id && objById(id), tris = [], segs = [];
    if (o && !sel.some(s => s.id === id)) {
      // drawn on the level of the cut, over all the plan shows
      const z = section.p[2], ring = (r) => r.forEach((a, i) => { const b = r[(i + 1) % r.length]; segs.push(a[0], a[1], z, b[0], b[1], z); }), cut = capShapes.filter(c => c.id === id);
      for (const c of cut) { for (const t3 of c.tris) for (const p of t3) tris.push(...p); c.rings.flat().forEach(ring); }
      if (!cut.length && o.void && o.recipe) { const w = (o.recipe.params.width || 0) / 2, d = o.void.depth / 2, q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(v => worldXY(o, v)); for (const i of [0, 1, 2, 0, 2, 3]) tris.push(...q[i], z); ring(q); }
      else if (!cut.length) for (const x of SC.withAll(scene, [id])) { const it = items.get(x.id); if (!it || !it.group.visible) continue; const wv = worldV(x.id); for (const e of it.hard) { const a = wv[e.a], b = wv[e.b]; if (kept(a) && kept(b)) segs.push(a[0], a[1], z, b[0], b[1], z); } }
    }
    hoverFaces.material.opacity = 0.5; hoverFaces.material.depthTest = hoverEdges.material.depthTest = false;
    setTris(hoverFaces, tris); setSegs(hoverEdges, segs); setPts(hoverPoints, []);
    const told = !!planStack && planStack.told;
    if (told && o) { tag.textContent = o.name + " (" + (planStack.k + 1) + " / " + planStack.ids.length + ")"; }
    tag.hidden = !told || !o; if (told && o) tagAtPointer();
    invalidate();
  }
  function planNext() {
    planStack.k = (planStack.k + 1) % planStack.ids.length; planStack.told = true;
    hovered = { id: planStack.ids[planStack.k] }; planHover(hovered.id);
  }
  // forSnap: what is under the pointer to draw on, pickable or not
  function rayHits(exclude) {
    const list = [...items.values()].filter(it => (!exclude || !exclude.has(it.mesh.userData.id)) && it.group.visible).map(it => it.mesh);
    const hits = ray.intersectObjects(list, false);
    // what a section plane took away is not there to click
    return hits.filter(h => (!section || section.plane.distanceToPoint(h.point) >= -1e-6) && inSpan(h.object.userData.id, h.point.z));
  }
  function hitAt(exclude, forSnap) {
    let hits = rayHits(exclude);
    if (!forSnap) hits = hits.filter(h => pickable(objById(h.object.userData.id)));
    // a room (an air volume) only when nothing solid is there
    let hit = hits.find(h => objById(h.object.userData.id)?.kind !== "room") || hits[0];
    if (!forSnap) hit = underCoat(hits, hit);
    if (!hit) return null;
    const id = hit.object.userData.id, it = items.get(id);
    // the BVH sorts the triangles (through an index): back to the triangle as it was made
    const index = hit.object.geometry.index, tri = hit.host ? 0 : index ? Math.floor(index.array[hit.faceIndex * 3] / 3) : hit.faceIndex;
    return { id, fi: it.triFace[tri] ?? 0, point: hit.point.toArray(), distance: hit.distance, ...(hit.host ? { host: true } : {}) };
  }
  function toScreen(p) {
    const v = V(p).project(camera);
    return { x: (v.x + 1) / 2 * viewW, y: (1 - v.y) / 2 * viewH, z: v.z };
  }
  // nothing of the object can be within px of the pointer on the screen (its ball is clear of it)
  function farFrom(id, px) {
    const b = ballOf(id); if (!b) return false;
    const c = toScreen(b.c), d = Math.hypot(c.x - pointer.x, c.y - pointer.y);
    if (camera.isOrthographicCamera) return d > b.r / pxWorld() + px;
    // (in the perspective a ball off the middle is drawn stretched: twice its size is always enough)
    const v = V(b.c).applyMatrix4(camera.matrixWorldInverse), dist = -v.z;
    return dist > b.r * 1.5 && d > 2 * b.r / (dist - b.r) * viewH / 2 / Math.tan(halfAngle()) + px;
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
      if (!(o.mesh.e && o.mesh.e.length) || !pickable(o)) continue;
      const wv = worldV(o.id);
      for (const [a, b] of o.mesh.e || []) { const q = segScreen(wv[a], wv[b]), d = q.d; if (d < 7 && (!best || d < best.d)) best = { id: o.id, d, at: M.add(wv[a], M.mul(M.sub(wv[b], wv[a]), q.t)) }; }
    }
    if (best) best.depth = V(best.at).sub(ray.ray.origin).dot(ray.ray.direction);
    return best;
  }
  // a curve the solid under the pointer hides does not win the click (the plot's line behind the house)
  function curveSeen() {
    const cv = curveAt(); if (!cv) return null;
    const h = hitAt(); return h && h.distance < cv.depth - 5 ? null : cv;
  }
  // the component under the pointer, by the selection mode
  function pickComponent() {
    if (planPicking()) return planPick();
    const cv = curveSeen();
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
      for (const o of scene.objects) if (o.curve && pickable(o)) { const i = worldCtrl(o).findIndex(p => sd(toScreen(p), pointer) < 9); if (i >= 0) return { id: o.id, kind: "vertex", key: i }; }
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
    hoverFaces.material.opacity = 0.22; hoverFaces.material.depthTest = hoverEdges.material.depthTest = true;
    setTris(hoverFaces, f); setSegs(hoverEdges, e); setPts(hoverPoints, p);
    invalidate();
  }

  // ---------- snapping ----------
  // the point to use under the pointer: a corner, an edge's middle, a point on an edge, on a face,
  // on the grid (z = planeZ) -> {p, kind} | null. exclude: ids of objects not to snap to.
  // where the pointer's ray meets a plane. A plane seen edge on (the ground in a front view) has no point under
  // the pointer: the ray runs along it and would meet it kilometres away
  const EDGE_ON = Math.sin(0.5 * Math.PI / 180);
  function onPlane(pl, out) {
    if (Math.abs(ray.ray.direction.dot(pl.normal)) < EDGE_ON || !ray.ray.intersectPlane(pl, out)) return null;
    return Math.max(Math.abs(out.x), Math.abs(out.y), Math.abs(out.z)) < SC.FAR ? out : null;
  }
  function snapPoint(exclude, planeZ = 0) {
    const hit = hitAt(exclude, true);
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
        if (!it.group.visible || it.underlay || !it.hard.length || farFrom(id, 20)) continue;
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
    if (!onPlane(pl, out)) return null;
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
  // the tape's guides; the grid's named lines stay (they go one by one, in the grid's own rows)
  const tapeGuides = () => (scene.guides || []).filter(g => !g.name);
  function clearGuides() { if (!tapeGuides().length) return; const before = snapshot(), axes = scene.guides.filter(g => g.name); if (axes.length) scene.guides = axes; else delete scene.guides; drawGuides(); commit(before); invalidate(); }
  function showSnap(s, label) {
    if (!s) { snapMark.visible = false; tag.hidden = true; invalidate(); return; }
    snapMark.position.set(...s.p);
    snapMark.material.color.setHex(SNAP_COLORS[s.kind] || 0x888888);
    snapMark.visible = s.kind !== "face";
    tag.textContent = label || t("snap_" + s.kind);
    tagAtPointer();
    tag.hidden = !label && (s.kind === "face" || s.kind === "free"); tagAtPointer();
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
  function snapshot() { return { scene: SC.cloneScene(scene), sel: sel.map(s => ({ ...s })), mode, book, ...(coatsDue.size ? { due: new Map(coatsDue) } : {}) }; }
  // which project the scene is: replace() starts another one, and its undo brings the former one back whole
  let book = 0, books = 0;
  let steps = 0;          // steps taken (made, undone, redone): "the last push", "the last stamp" ... hold until the next
  const live = (x) => !!x && x.at === steps;
  // Walls as a network (wallnet.js): the walls that met a moved one follow it. before: the scene before the step.
  function netFollow(before) {
    if (!before) return;
    const { moved, grew, follow, held, apart } = NET.followers(before, scene, { off: hiddenOf, locked: isLocked });
    if (held) emit("notice", "locked_left");
    else if (apart) emit("notice", "wall_apart");
    if (!moved.length) return;
    for (const { o, path } of [...grew, ...follow]) {
      const params = { ...o.recipe.params, path };
      delete params.joined;
      o.recipe = { ...o.recipe, params };
      regenerating = true; o.mesh = R.make(o.recipe); regenerating = false;
      o.cut = [];
      build(o);
    }
    // (the walls that moved, where they were and are, a hand wide of their faces)
    // (a wall moved without turning: the room edges along its faces go with it, where a room cannot be filled again)
    const shifts = moved.filter(m => !m.turned).map(m => { const b = before.objects.find(x => x.id === m.o.id); return { st: m.at.st, P: m.old.P, half: Math.max(...R.wallSides(b.recipe.params)) + 6, d: [m.d[0], m.d[1]] }; });
    return roomsFollow(moved.flatMap(m => [m.old, m.now].map(a => ({ st: m.at.st, ...ringsBox(a.P.flatMap(q => [[q[0] - 40, q[1] - 40], [q[0] + 40, q[1] + 40]])) }))), shifts);
  }
  // Rooms follow their walls: when a wall moves, a room by it fills its space again. A room made by a click keeps its
  // point (seed); one drawn or brought in another way takes the freest point of its outline as its seed the first time,
  // and from then on is a room like the clicked ones. A room that cannot be filled again (no closed space round its
  // point) keeps its outline and is said: notice {kind: "room_stale", rooms, fix()}, a toast with Güncelle (ui.js), and
  // the Denetim row. (near: the walls' boxes with their storey; a room away from them, and a locked one, stay)
  const loopsOf = (o) => { try { return R.isSized(o.recipe) && o.recipe.type === "room" ? [ringOf(o)] : roomLoops(o); } catch { return []; } };
  // a room's rings with the corners that lay on a moved wall's faces moved as it did -> rings | null (none moved, or
  // the outline would cross itself)
  function slid(loops, st, shifts) {
    const mine = shifts.filter(x => x.st === st); if (!mine.length) return null;
    let n = 0;
    const out = loops.map(l => l.map(q => { for (const x of mine) for (let i = 0; i + 1 < x.P.length; i++) if (P2.pointSegDist(q, x.P[i], x.P[i + 1]) <= x.half) { n++; return [r4(q[0] + x.d[0]), r4(q[1] + x.d[1])]; } return q; }));
    if (!n) return null;
    const crosses = (l) => l.some((a, i) => { const b = l[(i + 1) % l.length]; return l.some((c, j) => { if (Math.abs(i - j) < 2 || (i === 0 && j === l.length - 1) || (j === 0 && i === l.length - 1)) return false; return !!P2.segX(a, b, c, l[(j + 1) % l.length]); }); });
    return out.some(crosses) || Math.abs(P2.signedArea(out[0])) < 1e3 ? null : out;
  }
  async function roomsFollow(near, shifts = []) {
    const all = scene.objects.filter(o => o.kind === "room" && o.mesh.f.length), seedOf = new Map(all.map(o => [o.id, o.seed && R.isSized(o.recipe) ? o.seed : null]));
    const rooms = all.filter(o => { if (isLocked(o)) return false; const l = loopsOf(o); if (!l.length || !l[0].length) return false; const b = ringsBox(l[0]), st = (SC.storeyOf(scene, o) || {}).id || ""; return near.some(x => x.st === st && boxesMeet(x, b)); });
    if (!rooms.length) return;
    try { await AR.ready(); } catch { return; }
    for (const o of all) if (!seedOf.get(o.id)) { const sp = P2.labelSpot(loopsOf(o)); if (sp.r > 0) seedOf.set(o.id, sp.p); }
    const fitted = [], stale = [];
    for (const o of rooms) {
      const st = SC.storeyOf(scene, o), seed = seedOf.get(o.id); if (!seed) { stale.push(o); continue; }
      let r = null;
      try { r = await AR.roomAt(scene, seed, st ? st.id : ""); } catch { r = null; }
      if (!objById(o.id)) continue;
      const was = loopsOf(o)[0] || [];
      // no wall between it and another room (a kitchen open to the living room): their line is the reader's; then (and
      // when nothing closes it round its point) the room's edges along the moved wall go with the wall
      const open = !!r && all.some(x => x !== o && SC.storeyOf(scene, x) === st && seedOf.get(x.id) && M.inPoly(seedOf.get(x.id), r.outline) && !M.inPoly(seedOf.get(x.id), was));
      if (!r || open) {
        const l = slid(loopsOf(o), st ? st.id : "", shifts);
        if (l) r = { outline: l[0], holes: l.slice(1), slid: true };
        else { if (!r) stale.push(o); continue; }
      }
      const b = M.bounds(r.outline.map(q => [q[0], q[1], 0])), wv = worldV(o.id), zb = wv.length ? M.bounds(wv) : null, z = R.isSized(o.recipe) && o.recipe.type === "room" ? o.pos[2] : zb ? zb.lo[2] : o.pos[2];
      const c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4), outline = r.outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]);
      const sized = R.isSized(o.recipe) && o.recipe.type === "room";
      if (sized && JSON.stringify(outline) === JSON.stringify(o.recipe.params.outline) && c[0] === o.pos[0] && c[1] === o.pos[1]) continue;
      // (a room of a free shape becomes a room of the tool's: its outline and its height, as it was)
      const height = sized ? o.recipe.params.height : zb ? r4(zb.hi[2] - zb.lo[2]) : 280;
      o.pos = c; o.rot = [0, 0, 0]; o.recipe = { ...(sized ? o.recipe : { type: "room", params: {} }), params: { ...(sized ? o.recipe.params : {}), outline, height } }; delete o.recipe.params.holes;
      if (r.slid && r.holes.length) o.recipe.params.holes = r.holes.map(h => h.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]));
      o.seed = seed.map(r4); o.mesh = R.make(o.recipe); fitted.push(o);
    }
    // a stair's well is not the room's floor
    if (fitted.length) await fitRoomWells(fitted);
    for (const o of fitted) if (objById(o.id) === o) build(o);
    if (fitted.length) { emit("change", scene); invalidate(); }
    if (stale.length) staleRooms(stale.map(o => o.id));
  }
  // rooms whose walls moved and that could not follow: said once, with a way to try again (one step)
  function staleRooms(ids) {
    const names = ids.map(objById).filter(Boolean).map(o => o.name).join(", "); if (!names) return;
    const text = t("room_stale").replace("{n}", () => names);
    emit("notice", { kind: "room_stale", rooms: ids, text, action: t("room_stale_fix"), toString: () => text, fix: () => refitRooms(ids) });
  }
  // the rooms ids filled again round their points, one step (Güncelle)
  async function refitRooms(ids) {
    const list = ids.map(objById).filter(Boolean); if (!list.length) return;
    const before = snapshot(), was = list.map(o => o.mesh);
    await roomsFollow(list.map(o => ({ st: (SC.storeyOf(scene, o) || {}).id || "", ...ringsBox((loopsOf(o)[0] || [[0, 0]])) })));
    if (list.some((o, i) => o.mesh !== was[i])) commit(before);
  }
  // did the step put something out of all measure (a typed 999999999, a point of a grazing ray)? Such a scene
  // cannot be drawn, nor opened again: the step is not made
  function tooFar(before) {
    // (half as far as a file may hold: the joins and layers made after this check still fit in it)
    const was = new Map(before.objects.map(o => [o.id, o])), out = (x) => !(Math.abs(x) <= SC.FAR / 2);
    return scene.objects.some(o => { const b = was.get(o.id); return (!b || b.pos !== o.pos) && o.pos.some(out) || (!b || b.mesh !== o.mesh) && o.mesh.v.some(p => p.some(out)); });
  }
  // looks: nothing but what is seen changed (no wall to follow, no opening to cut again)
  // stairs: ids of the stairs whose slab gets its well with this step (just placed, or a slab laid over them)
  function commit(before, looks, stairs) {
    if (!looks && before && tooFar(before.scene)) { restore(before); emit("notice", "too_far"); return; }
    steps++;
    if (!looks) lintelsFollow(before && before.scene);
    const follow = looks ? null : netFollow(before && before.scene), wells = looks || !before || (before.book ?? book) !== book ? null : wellsFollow(before.scene, stairs), props = wells ? supportsFollow(before.scene, wells) : null;
    // the hosts are cut for the step before it is said (see hostsNow)
    if (!looks) hostsNow(true);
    undoStack.push(before || snapshot());
    if (undoStack.length > 200) undoStack.shift();
    trimHistory();
    redoStack = [];
    changed();
    if (!looks) coatsFollow(before, Promise.all([cutReady(), follow, wells, props]));
    return wells;
  }
  // The history holds 200 steps, or some 120 MB (24 MB in a frame in a page): a step shares every mesh it did not
  // change with the one before it, so only the meshes no newer step (nor the scene) has count for it. (A storey's
  // height changed on the example house holds some 0.5 MB of the heap and is counted here as 0.9 MB, its starter bars
  // kept as they were: barMeshes. 300 MB was too much for a tab beside others; the price is that big steps sharing few
  // meshes are kept 2.5 times fewer: README, "Bellek".)
  const HISTORY = opts.framed ? 24e6 : 120e6, meshBytes = new WeakMap();
  const bytesOf = (m) => { let b = meshBytes.get(m); if (b == null) { b = 200 + m.v.length * 56 + m.f.reduce((n, f) => n + 60 + f.reduce((k, l) => k + 40 + l.length * 8, 0), 0); meshBytes.set(m, b); } return b; };
  function trimHistory() {
    const seen = new Set(scene.objects.map(o => o.mesh));
    let sum = 0;
    for (let i = undoStack.length - 1; i >= 0; i--) {
      sum += 600 * undoStack[i].scene.objects.length;
      for (const o of undoStack[i].scene.objects) if (!seen.has(o.mesh)) { seen.add(o.mesh); sum += bytesOf(o.mesh); }
      if (sum > HISTORY && i < undoStack.length - 1) { undoStack = undoStack.slice(i + 1); return; }
    }
  }
  function restore(s) {
    const was = scene, wasIn = inside;
    scene = SC.cloneScene(s.scene);
    // saved views and marks are no steps to undo: they stay as they are now (scene.js: DOC_QUIET)
    const other = (s.book ?? book) !== book;
    if (other) { book = s.book; lastPersp = null; perspSeen = false; } else {
      SC.keepQuiet(scene, was);
      // the unit is how lengths are read and typed, no step either: it stays as it was chosen
      scene.unit = was.unit;
    }
    mode = s.mode;
    sel = s.sel.filter(x => objById(x.id));
    // coats still to be made when that step was left are made now
    coatsStop(); coatsDue = new Map(s.due || []); if (coatsDue.size) coatsLater(); else coatsDone();
    rebuildAll();
    emit("mode", mode);
    emit("select", sel);
    const a = was.doc || {}, b = scene.doc || {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k] && JSON.stringify(a[k]) !== JSON.stringify(b[k])) emit("doc", k);
    if (inside !== wasIn) emit("inside", inside);   // (the storey gone into was the step's)
    if (other) { step = U.toCm(U.DEFAULT_STEP[U.unitOf(scene.unit)], scene.unit); emit("snap", { on: snapOn, step }); emit("unit", U.unitOf(scene.unit)); emit("load"); }
  }
  // while drawing, undo takes back the drawing's last point (or the drawing), never a finished step
  function undo() {
    if (drawing || drag || measure) {
      if (drawing && drawing.pts && drawing.pts.length > 1) { drawing.pts.pop(); drawing.held = null; drawMove(); return; }
      cancel(); return;
    }
    cancel(); if (!undoStack.length) return; steps++; redoStack.push(snapshot()); const was = scene, wasSel = sel; restore(undoStack.pop()); if (healHosts()) rebuildAll(); lastOp = lastCopy = null; changed(); emit("undone", { what: stepWhat(was, scene, [...wasSel, ...sel]) }); }
  function redo() { cancel(); if (!redoStack.length) return; steps++; undoStack.push(snapshot()); const was = scene, wasSel = sel; restore(redoStack.pop()); if (healHosts()) rebuildAll(); lastOp = lastCopy = null; changed(); emit("redone", { what: stepWhat(was, scene, [...wasSel, ...sel]) }); }
  // What a step undone or redone changed, in the reader's words: the document's part ("pafta takımı"), or the first
  // object changed and how many more ("Duvar 3 ve 2 nesne daha"); "" when nothing to name
  // what the next undo / redo would change, named (for the buttons' tooltips)
  const nextWhat = (stack) => { const top = stack[stack.length - 1]; if (!top || !scene) return ""; try { return stepWhat(scene, top.scene, [...sel, ...(top.sel || [])]); } catch { return ""; } };
  function stepWhat(a, b, picked = []) {
    const out = [], da = a.doc || {}, db = b.doc || {};
    for (const k of new Set([...Object.keys(da), ...Object.keys(db)])) {
      if (SC.DOC_QUIET.includes(k) || da[k] === db[k] || JSON.stringify(da[k]) === JSON.stringify(db[k])) continue;
      const w = t("what_" + k); out.push(w && w !== "what_" + k ? w : t("what_doc"));
    }
    // (to a hundredth of a millimetre: a step that only rounds what it touched again changes nothing to name)
    const sig = (o) => JSON.stringify([o.name, o.pos, o.rot, o.scale, o.parent, o.hidden, o.color, o.recipe, o.data, o.kind, o.mesh ? [o.mesh.v.length, o.mesh.f.length, o.mesh.v[0], o.mesh.v[o.mesh.v.length - 1]] : 0], (k, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v));
    const A = new Map(a.objects.map(o => [o.id, o])), B = new Map(b.objects.map(o => [o.id, o])), moved = [];
    for (const [id, o] of A) { const q = B.get(id); if (!q || (q !== o && sig(q) !== sig(o))) moved.push(q || o); }
    for (const [id, o] of B) if (!A.has(id)) moved.push(o);
    // the one named: what was selected, else what the others followed (a plot, a storey, a stair, a roof), else the
    // first; a coat made with a wall never (the wall is named)
    const ids = new Set(picked.map(x => x.id)), LEAD = ["parcel", "storey", "stairs", "roof"];
    // (what came or went before what it changed round it: a window deleted, not the wall it was cut in)
    const came = (o) => A.has(o.id) !== B.has(o.id), cameIds = new Set(moved.filter(came).map(o => o.id));
    const rank = (o) => (ids.has(o.id) ? 0 : LEAD.includes(o.kind) ? 1 : o.kind === "layer" ? 3 : came(o) && !cameIds.has(o.parent) ? 1.5 : 2);
    const named = moved.map((o, i) => [o, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(x => x[0]);
    if (named.length) out.push(named.length === 1 ? named[0].name : t("what_more").replace("{a}", () => named[0].name).replace("{n}", named.length - 1));
    if (JSON.stringify(a.guides || []) !== JSON.stringify(b.guides || [])) out.push(t("what_guides"));
    if ((a.north ?? null) !== (b.north ?? null)) out.push(t("what_north"));
    return [...new Set(out)].filter(Boolean).join(", ");
  }
  function changed() { fitGrid(); emit("change", scene); emit("history", { undo: undoStack.length, redo: redoStack.length }); invalidate(); }

  // ---------- the gizmo ----------
  const pivot = new THREE.Object3D();
  world.add(pivot);
  let gz = null;   // a drag of the gizmo: {before, P0, starts}
  // No handles on the selection: moving, turning and scaling go by points picked on the model (a base
  // point and a target, a centre and two directions, a fixed point and two lengths) with their numbers
  // shown and typed (see "turning and scaling by reference points" below).
  function attachGizmo() { if (!gz) tc.detach(); }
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
      if (mode === "object") { for (const p of wv) pts.push(p); for (const x of SC.withAll(scene, [o.id])) if (x !== o && !x.host) for (const p of worldV(x.id)) pts.push(p); }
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
    applyDelta(gz.starts, pivot.matrixWorld.clone().multiply(gz.P0.clone().invert()), tc.mode === "scale");
  });
  // the selection as it was (starts) taken by the world matrix D: whole objects (their place and turn;
  // scaled, their shape), or the picked corners, edges, faces of each
  function applyDelta(starts, D, scaling) {
    for (const o0 of starts) {
      const o = objById(o0.id);
      if (!o) continue;
      const M0 = SC.matrixOf(o0);
      if (mode === "object") {
        const m = D.clone().multiply(M0), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        m.decompose(p, q, s);
        o.pos = p.toArray().map(r4);
        if (scaling) {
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
      stale(o.id);
      if (mode === "object" && !scaling) place(items.get(o.id).group, o);
      else { build(o); propagate(o); }
    }
    drawSelection();
    emit("live", scene);
  }
  // a turn or a scale done: corners picked made flat again, the numbers rounded, one step to undo
  function endDelta(before, scaling) {
    if (mode !== "object") for (const o of selObjects()) if (!o.curve && o.kind !== "terrain") { const m = M.planarize(o.mesh); if (m !== o.mesh) { o.mesh = m; propagate(o); } }
    bake();
    if (scaling && mode === "object") followScale();
    const keep = live(lastCopy) ? lastCopy : null;
    commit(before);
    if (keep) lastCopy = { ...keep, moved: true, at: steps };
    emit("select", sel);
  }
  function bake() {
    for (const o of scene.objects) {
      if (o.curve) setCurve(o, { ...o.curve, pts: o.curve.pts.map(p => p.map(r4)) });
      else o.mesh = { ...o.mesh, v: o.mesh.v.map(p => p.map(r4)) };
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
  // cutBefore, lastPersp: the section and the perspective the reader had before a plan or an elevation, to come back to
  let planLock = false, planCut = false, cutBefore = null, lastPersp = null, perspSeen = false;   // (perspSeen: this project has been looked at in perspective)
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
    takeMove();
    canvas.focus({ preventScroll: true });
    if (tc.axis) controls.enabled = false;
    setPointer(e); altDown = e.altKey;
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
    if (tool === "section") { const cap = capAt(); if (cap) startSectionDrag(cap); consume(); return; }
    // the move tool: from a base point, the selection's own (where it was pressed) or any corner, edge,
    // middle or guide point of the model; empty space turns the view as before
    if (tool === "move" && sel.length && selAll().length) {
      const at = planPicking() && planPick(), hit = at ? { id: at.id, point: [...planPoint().slice(0, 2), baseZ()] } : hitAt(), onSel = hit && sel.some(s => s.id === hit.id || selAll().some(o => o.id === hit.id));
      const s0 = snapPoint(new Set());
      if (onSel || (s0 && s0.kind !== "grid")) {
        startMoveDrag(s0 && s0.kind !== "grid" ? s0.p : hit.point);
        // in plan a wall goes square to itself unless X or Y says otherwise: the walls joined to it stay square
        const n = planLock && mode === "object" && wallNormal(sel.map(x => objById(x.id))); if (n) drag.lockDir = n;
        consume(); return;
      }
    }
    // Seç: a selected straight wall pressed and dragged is pushed square to itself (SketchUp); a press that does
    // not move is a click as before
    if (tool === "select" && mode === "object" && sel.length && !e.shiftKey && !down.ctrl && sel.every(x => !x.kind)) {
      const objs = sel.map(x => objById(x.id)), n = wallNormal(objs);
      if (n && objs.every(o => !isLocked(o))) {
        const at = planPicking() && planPick(), hit = at ? { id: at.id, point: [...planPoint().slice(0, 2), baseZ()] } : hitAt(), top = hit && (topOf(hit.id)?.id || hit.id);
        if (hit && sel.some(x => x.id === top)) { startMoveDrag(hit.point); drag.lockDir = n; drag.push = true; emit("status", { hint: "wall_push" }); consume(); return; }
      }
    }
    // turning and scaling: picked points, a press does not turn the view
    if ((tool === "rotate" || tool === "scale") && (xf || sel.length)) { consume(); return; }
    // a box selection: in the cad way on empty space, or with Ctrl / Cmd in the easy one
    if (BOX_TOOLS.has(tool) && (nav === "cad" || down.ctrl || planLock) && !hitAt()) {
      marquee = { x0: pointer.x, y0: pointer.y, x1: pointer.x, y1: pointer.y, add: e.shiftKey };
      consume();
    }
  }, { capture: true });
  // one move a frame: the mouse may send several, only where it is now counts; a press, a release or a key
  // first takes the move that waits
  let moveWaits = null, moveDone = false;
  function takeMove() { const e = moveWaits; moveWaits = null; if (e) pointerMoved(e); }
  function nextMove() {
    moveDone = true;
    requestAnimationFrame(() => { moveDone = false; if (moveWaits) { nextMove(); takeMove(); } });
  }
  canvas.addEventListener("pointermove", (e) => {
    if (moveDone) { moveWaits = e; return; }
    nextMove(); moveWaits = null; pointerMoved(e);
  });
  function pointerMoved(e) {
    altDown = e.altKey;
    setPointer(e);
    if (marquee) { marquee.x1 = pointer.x; marquee.y1 = pointer.y; showBox(); return; }
    if (drawing) { if (drawing.held && sd(pointer, drawing.held.at) > 4) drawing.held = null; drawMove(); return; }
    if (drag) { dragMove(); return; }
    if (down && (Math.abs(e.clientX - down.x) > 3 || Math.abs(e.clientY - down.y) > 3)) { showHover(null); showSnap(null); return; }
    if (tc.dragging) return;
    hoverAt();
  }
  window.addEventListener("pointerup", (e) => {
    takeMove();
    const d = down;
    down = null;
    if (nav === "easy") controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    if (!d) return;
    if (e.target === canvas) setPointer(e);
    const still = Math.abs(e.clientX - d.x) <= 4 && Math.abs(e.clientY - d.y) <= 4;
    controls.enabled = true;
    if (marquee) { finishBox(); return; }
    if (drawing && d.button === 0) { whole(() => drawClick(still)); return; }
    if (drag && drag.push && still && !drag.moved && !drag.clickMode) { drag = null; showSnap(null); emit("status", { hint: tool }); whole(() => click(d.shift)); return; }
    if (drag) {
      if (drag.kind === "section") { if (still && !drag.moved) { drag = null; updateSecFrame(); emit("status", { hint: tool }); } else finishDrag(); return; }
      if (drag.clickMode || !still) finishDrag();
      else { drag.clickMode = true; emit("status", { hint: "drag_distance" }); }   // click, move, click
      return;
    }
    if (!still || d.button !== 0 || tc.dragging) return;
    whole(() => click(d.shift));
  });
  // A click's edit is made whole or not at all: one that fails half way puts the scene back as it was
  function whole(f) {
    const before = snapshot(), n = steps, of = book;
    const back = (e) => {
      (globalThis.reportError || console.error)(e);
      if (book !== of) return;
      while (steps > n && undoStack.length) { steps--; undoStack.pop(); }
      drag = null; drawing = null; restore(before); changed(); emit("status", { hint: tool }); emit("notice", "edit_failed");
    };
    try { const r = f(); if (r && r.catch) r.catch(back); return r; } catch (e) { back(e); }
  }
  canvas.addEventListener("dblclick", () => {
    // drawing a line or a curve: it ends here, open
    if (drawing && (drawing.kind === "line" || drawing.kind === "spline")) { if (drawing.pts.length >= 2) finishCurve(drawing.pts.slice(), false, drawing.kind === "line" ? "poly" : "smooth"); return; }
    // a double click on a thing with parts: go into it; on a plain thing: its faces
    if (mode === "object" && tool === "select") {
      const h = (planPicking() && planPick()) || hitAt() || curveAt();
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
  canvas.addEventListener("pointerleave", () => { moveWaits = null; planStack = null; if (!drag && !drawing) { showHover(null); showSnap(null); if (placingOpening()) { placing.at = null; setSegs(sketch, []); showGaps(null); } } });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  function hoverAt() {
    // the section tool: a hand where a press would grab the cut (its faces, its frame)
    canvas.style.cursor = tool === "section" && capAt() ? "grab" : "";
    if ((tool === "rotate" || tool === "scale") && (xf || sel.length)) { xfHover(); return; }
    // the move tool with a selection: the base point a press would take
    if (tool === "move" && sel.length && !drag) { const s0 = snapPoint(new Set()); showSnap(s0 && s0.kind !== "grid" ? s0 : null); }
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
    if (planPicking()) { planHover(hovered && topOf(hovered.id) ? hovered.id : null); return; }
    showHover(hovered && hovered.kind && !sel.some(s => sameSel(s, hovered)) ? hovered : null);
  }
  let swallowClickUntil = 0;
  function click(shift) {
    if (performance.now() < swallowClickUntil) { swallowClickUntil = 0; return; }
    if (tool === "place" && placing) return placeClick();
    if ((tool === "rotate" || tool === "scale") && (xf || sel.length)) { xfClick(); return; }
    if (tool === "section") {
      // a face: a cut parallel to it, through it, looking into the model; empty space: no cut
      const h = hitAt();
      if (!h) { setSection(null); return; }
      // (30 cm into the solid: a cut right on the face it was started from would show nothing cut)
      const o = objById(h.id), n = V(M.faceNormal(o.mesh, h.fi)).transformDirection(SC.matrixOf(o)).toArray();
      setSection(n, M.sub(h.point, M.mul(n, 30)));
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
  // Is a world point seen from the eye (nothing nearer in front of it on the line of sight)? Hidden
  // things and what a section cuts away do not block, and are not seen.
  const vray = new THREE.Raycaster();
  vray.firstHitOnly = true;
  function seenTest() {
    const meshes = [...items.values()].filter(it => it.group.visible && !it.underlay).map(it => it.mesh);
    return (p) => {
      if (section && !kept(p)) return false;
      const v = V(p), ndc = v.clone().project(camera);
      if (ndc.z > 1 || ndc.z < -1) return false;
      vray.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      const dist = vray.ray.origin.distanceTo(v), tol = Math.max(0.5, dist * 2e-3);
      vray.far = dist + tol;
      let hits = vray.intersectObjects(meshes, false);
      if (section) hits = hits.filter(h => section.plane.distanceToPoint(h.point) >= -1e-6);
      if (coatSpan) hits = hits.filter(h => inSpan(h.object.userData.id, h.point.z));
      const h = hits.find(x => objById(x.object.userData.id)?.kind !== "room");
      return !h || h.distance >= dist - tol;
    };
  }
  // some of an object is seen: the middle of one of its faces that look towards the eye (corners and
  // edges lie on outlines, where a line of sight only grazes what is in front); a drawing by its lines
  function seenSome(o, wv, seen) {
    if (!o.mesh.f.length) { const e = o.mesh.e || []; return e.some(([a, b], k) => k < 80 && seen(M.mul(M.add(wv[a], wv[b]), 0.5))); }
    const order = o.mesh.f.map((f, fi) => fi).sort((a, b) => M.faceArea(o.mesh, b) - M.faceArea(o.mesh, a)).slice(0, 80);
    return order.some(fi => faceSeen(o, fi, o.mesh.f[fi][0].map(i => wv[i]), seen));
  }
  // a face is seen: it looks towards the eye (or is a flat drawing) and its middle, nudged off it, is seen
  function faceSeen(o, fi, pts, seen) {
    if (!pts.length) return false;
    const c = M.mul(pts.reduce((a, p) => M.add(a, p), [0, 0, 0]), 1 / pts.length), n = M.norm(newellOf(pts));
    const eye = camera.isPerspectiveCamera ? M.norm(M.sub(camera.position.toArray(), c)) : M.norm(camera.getWorldDirection(new THREE.Vector3()).toArray().map(x => -x));
    // a face seen edge-on or from behind is not seen (a flat drawing is, from either side)
    if (!flatMesh(o.mesh) && M.dot(n, eye) < 0.05) return false;
    return seen(M.add(c, M.mul(M.dot(n, eye) >= 0 ? n : M.mul(n, -1), Math.max(0.2, step / 20))));
  }
  function finishBox() {
    const m = marquee;
    marquee = null;
    boxEl.hidden = true;
    if (Math.abs(m.x1 - m.x0) < 4 && Math.abs(m.y1 - m.y0) < 4) { if (!m.add) setSelection([]); return; }
    const x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
    const crossing = m.x1 < m.x0;
    // only what is seen: a point behind a face, hidden, or cut away by a section is not taken
    const seen = seenTest();
    const inside = (p) => { const s = toScreen(p); return s.z < 1 && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1 && seen(p); };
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
    const onScreen = (p) => { const s = toScreen(p); return s.z < 1 && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; };
    const mid = (a, b) => M.mul(M.add(a, b), 0.5);
    for (const o of scene.objects) {
      const it = items.get(o.id);
      if (!it || !it.group.visible || it.underlay || !pickable(o)) continue;
      const wv = worldV(o.id);
      if (!wv.length) continue;
      if (mode === "object") {
        // a thing is taken when it is in the box as asked, and some of it is seen (not wholly behind others)
        const segs = crossing ? M.edges(o.mesh).map(e => [wv[e.a], wv[e.b]]) : [];
        const inBox = crossing ? wv.some(onScreen) || segs.some(([a, b]) => crosses(a, b)) : wv.every(onScreen);
        if (inBox && seenSome(o, wv, seen)) found.push({ id: o.id });
        continue;
      }
      // a point or an edge is seen when it is, and one of the faces round it is (an outline of something
      // behind lines up with the outline in front of it: the faces tell them apart)
      const faceOk = new Map(), fseen = (fi) => { if (!faceOk.has(fi)) faceOk.set(fi, faceSeen(o, fi, o.mesh.f[fi][0].map(i => wv[i]), seen)); return faceOk.get(fi); };
      if (mode === "vertex") {
        const around = wv.map(() => []); o.mesh.f.forEach((f, fi) => f.forEach(l => l.forEach(i => around[i].push(fi))));
        wv.forEach((p, i) => { if (inside(p) && (!around[i].length || around[i].some(fseen))) found.push({ id: o.id, kind: "vertex", key: i }); });
      }
      else if (mode === "edge") M.edges(o.mesh).forEach(e => { const a = wv[e.a], b = wv[e.b]; if ((crossing ? onScreen(a) || onScreen(b) || crosses(a, b) : onScreen(a) && onScreen(b)) && seen(mid(a, b)) && (!e.faces.length || e.faces.some(fseen))) found.push({ id: o.id, kind: "edge", key: [e.a, e.b] }); });
      // a face is seen when it looks towards the eye and a point a little in from its edge is seen
      else o.mesh.f.forEach((f, fi) => {
        const pts = f[0].map(i => wv[i]), segs = f.flatMap(l => l.map((a, k) => [wv[a], wv[l[(k + 1) % l.length]]]));
        const inBox = crossing ? f.flat().some(i => onScreen(wv[i])) || segs.some(([a, b]) => crosses(a, b)) : f.flat().every(i => onScreen(wv[i]));
        if (inBox && faceSeen(o, fi, pts, seen)) found.push({ id: o.id, kind: "face", key: fi });
      });
    }
    const grown = mode === "object" ? [...new Set(found.flatMap(f => groupOf(f.id)))].filter(id => !isLocked(objById(id))).map(id => ({ id })) : found.filter(f => insideOf(objById(f.id)));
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
    if (!onPlane(plane, out)) return { p: null, snap: null };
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
  // a plot is drawn on the ground under the pointer, never on a storey's floor or a roof
  function plotZ() { const at = groundAt(), q = new THREE.Vector3(); let z = 0; for (let i = 0; i < 3; i++) if (onPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), q)) z = at(q.x, q.y) ?? 0; return z; }
  function startDrawing() {
    // walls, slabs and rooms go on the floor of the storey the reader is in
    const pl = tool === "parcel" || DRAW_AS[tool] ? { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, tool === "parcel" ? plotZ() : baseZ()], face: null } : planeAt(), { p } = (() => { drawing = { kind: DRAW_AS[tool] || tool, make: tool, plane: pl, pts: [], cur: null }; return drawPoint(); })();
    if (!p) { drawing = null; emit("notice", "edge_on"); return; }
    drawing.pts.push(p);
    drawing.pressed = true;
    if (tool === "room") roomByClick(p);
    else if (tool === "slab") slabByClick(p);
    tc.detach();
    emit("status", { hint: tool + "2" });
    drawMove();
  }
  function drawMove() {
    const held = drawing.held && (drawing.kind === "line" || drawing.kind === "spline") && drawing.pts.length ? drawing.held : null;
    // (the held way shown no further than the view goes)
    const from = held ? drawing.pts[drawing.pts.length - 1] : null, fits = (L) => { const v = V(M.add(from, M.mul(held.dir, L))).project(camera); return Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.9; };
    const ahead = !held ? 0 : fits(held.len) ? held.len : [5000, 2000, 1000, 500, 200, 100, 50, 20].find(L => L < held.len && fits(L)) || 20;
    const { p, snap } = held ? { p: M.add(from, M.mul(held.dir, ahead)), snap: null } : drawPoint();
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
      if (pts.length) { segs.push(...pts[pts.length - 1], ...p); const a = pts[pts.length - 1], still = pts.length > 1 && M.len(M.sub(p, a)) < 0.05, f = still ? pts[pts.length - 2] : a, g = still ? a : p; label = len(M.len(M.sub(g, f))) + runAngle(f, g); }   // (just clicked, or tapped: the length of the piece made)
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
  // a wall or an axis being drawn: its angle as it is typed ("5<30": from the x axis, counter-clockwise)
  function runAngle(a, b) {
    if ((drawing.make !== "wall" && drawing.make !== "axis") || M.len(M.sub(b, a)) < 1e-6) return "";
    const [x0, y0] = toPlane(drawing.plane, a), [x1, y1] = toPlane(drawing.plane, b), d = (Math.round(Math.atan2(y1 - y0, x1 - x0) * 1800 / Math.PI) / 10 + 360) % 360;
    return " · " + U.show(d, "cm", opts.ui) + "°";
  }
  // A typed length that ends off the view. While a wall or a line is drawn the view slides (it does not zoom) so that
  // the new end comes under the pointer, and opens only as far as the whole line then needs; else (nothing being
  // drawn any more) it opens until the point is on it.
  function widenTo(p) {
    const seen = (q, mx = 0.9, my = 0.85) => { const v = V(q).project(camera); return Math.abs(v.x) < mx && Math.abs(v.y) < my && (camera.isOrthographicCamera || v.z < 1); };
    if (seen(p)) return;
    if (drawing && (drawing.kind === "line" || drawing.kind === "spline")) {
      const slide = (by) => { camera.position.add(by); controls.target.add(by); camera.updateMatrixWorld(); };
      const all = () => drawing.pts.every(q => seen(q, 0.97, 0.95)), plane = new THREE.Plane().setFromNormalAndCoplanarPoint(V(drawing.plane.n), V(p));
      // the new end under the pointer, if all that is drawn is still in sight then
      const at = new THREE.Vector2(Math.max(-0.75, Math.min(0.75, ndc.x)), Math.max(-0.7, Math.min(0.7, ndc.y))), r = new THREE.Raycaster(), hit = new THREE.Vector3();
      r.setFromCamera(at, camera);
      const by = r.ray.intersectPlane(plane, hit) ? V(p).sub(hit) : null;
      if (by) { slide(by); if (!all()) slide(by.negate()); }
      if (!by || !all()) {
        // else what is drawn in the middle of the view, opened only as far as it needs
        const b = M.bounds(drawing.pts), mid = V([(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2]);
        r.setFromCamera(new THREE.Vector2(0, 0), camera);
        if (r.ray.intersectPlane(plane, hit)) slide(mid.clone().sub(hit));
        for (let i = 0; i < 40 && !all(); i++) {
          if (camera.isOrthographicCamera) { camera.zoom /= 1.15; camera.updateProjectionMatrix(); }
          else camera.position.sub(controls.target).multiplyScalar(1.15).add(controls.target);
          camera.updateMatrixWorld();
        }
      }
    } else {
      for (let i = 0; i < 40 && !seen(p); i++) {
        if (camera.isOrthographicCamera) { camera.zoom /= 1.15; camera.updateProjectionMatrix(); }
        else camera.position.sub(controls.target).multiplyScalar(1.15).add(controls.target);
        camera.updateMatrixWorld();
      }
    }
    controls.update(); ray.setFromCamera(ndc, camera); invalidate();   // (the pointer is over another place now)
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
    drawing.held = null;
    const { p } = drawPoint();
    if (!p) return;
    const pts = drawing.pts;
    if (drawing.kind === "line" || drawing.kind === "spline") {
      if (drawing.pressed && still && pts.length === 1) { drawing.pressed = false; return; }   // the first click
      drawing.pressed = false;
      // back at the first point: a line closes into a face, a curve into a loop
      if (pts.length >= 3 && sd(toScreen(p), toScreen(pts[0])) < 10) {
        return drawing.kind === "line" ? finishDrawing(pts.slice()) : finishCurve(pts.slice(), true, "smooth");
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
    return finishDrawing(drawing.kind === "rect" ? rectCorners(pts[0], p) : circlePts(pts[0], M.len(M.sub(p, pts[0]))));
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
    const twice = scene.objects.find(o => o.kind === "room" && (SC.storeyOf(scene, o) || null) === (st || null) && AR.inPoly([p[0], p[1]], ringOf(o))); if (twice) { emit("notice", "room_there"); setSelection([{ id: twice.id }]); return; }
    const b = M.bounds(r.outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const recipe = { type: "room", params: { outline: r.outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), height: H } };
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.room[opts.ui === "en" ? "en" : "tr"]), kind: "room", color: "#7fb4e6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe, seed: [r4(p[0]), r4(p[1])] };
    // over a stair well: the well is no floor of it
    await fitRoomWells([o]).catch(() => { });
    const before = snapshot();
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
    try { await AR.ready(); piece = AR.floorOutline(scene, st ? st.id : "").find(q => AR.inPoly([p[0], p[1]], q.outline) && !(q.holes || []).some(h => AR.inPoly([p[0], p[1]], h))); } catch { piece = null; }
    if (!piece || drawing !== d0 || !drawing || drawing.pts.length !== 1 || (drawing.cur && M.len(M.sub(drawing.cur, p)) > step * 3 && !drawing.pressed)) return;
    stopDrawing();
    swallowClickUntil = performance.now() + 700;
    if (slabCovers(piece.outline, st ? st.elevation || 0 : baseZ())) { emit("notice", "slab_there"); return; }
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
  // is there a slab over more than half of this outline already, its top at z?
  function slabCovers(outline, z) {
    const box = ringsBox(outline), area = (b) => (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]);
    return scene.objects.some(x => { if (x.kind !== "slab" || !x.mesh.f.length) return false; const b = M.bounds(SC.worldPoints(x)), m = [0, 1].map(k => Math.min(b.hi[k], box.hi[k]) - Math.max(b.lo[k], box.lo[k])); return Math.abs(b.hi[2] - z) < 2 && m[0] > 0 && m[1] > 0 && m[0] * m[1] > 0.5 * area(box); });
  }
  // the stairs that come up through a slab: laid after them, it has their wells at once
  const stairsTo = (slab) => scene.objects.filter(o => o.kind === "stairs" && WL.slabOver(scene, o) === slab).map(o => o.id);
  function makeSlab(outline, st, T = WALL_T) {
    const before = snapshot(), o = slabObject(outline, st, T);
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before, false, stairsTo(o)); emit("select", sel);
    emit("notice", "slab_filled");
    return o;
  }
  // ---------- the structure first: axes -> columns -> beams -> slab -> infill walls; foundations ----------
  // As a frame is built: columns on the grid, beams from column to column with their top at the slab's
  // top, the slab on the beams, and the walls laid last between the columns, under the beams.
  // beams as wide as the columns (the frame flush on both faces), 50 deep; footings' top 1 m down
  const BEAM = { width: 30, depth: 50 }, FOOT = { top: 100, thickness: 60 };
  const storeyHere = () => { const o = objById(inside); return o ? (o.kind === "storey" ? o : SC.storeyOf(scene, o)) : null; };
  const onStorey = (o, st) => ((SC.storeyOf(scene, o) || {}).id || "") === ((st || {}).id || "");
  const levelOf = (st) => (st ? st.elevation || 0 : 0), heightOf = (st) => (st ? st.height || 300 : 300);
  function worldXY(o, q) { const v = V([q[0], q[1], 0]).applyMatrix4(SC.matrixOf(o)); return [v.x, v.y]; }
  const SLAB_T = 15;   // a slab cast with its beams (tabliye): 15 cm, the beams at least 3 x as deep
  function beamObject(a, b, st, w = BEAM.width, d = BEAM.depth, topZ) {
    const top = topZ != null ? topZ : levelOf(st) + heightOf(st), c = [r4((a[0] + b[0]) / 2), r4((a[1] + b[1]) / 2), r4(top)];
    const recipe = { type: "beam", params: { path: [[r4(a[0] - c[0]), r4(a[1] - c[1])], [r4(b[0] - c[0]), r4(b[1] - c[1])]], width: w, depth: d } };
    const twin = scene.objects.find(x => x.kind === "beam" && x.recipe && x.recipe.params.width === w && x.recipe.params.depth === d);
    return { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.beam[opts.ui === "en" ? "en" : "tr"]), kind: "beam", color: "#cfc9bf", pos: c, rot: [0, 0, 0],
      mesh: R.make(recipe), type: twin ? twin.type : SC.newId("t"), parent: st ? st.id : home(), made: "", recipe };
  }
  // the beams at a storey's top (under the slab above); ground beams at its floor are not among them
  const beamsOf = (st) => scene.objects.filter(o => o.kind === "beam" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st) && Math.abs(o.pos[2] - (levelOf(st) + heightOf(st))) < 1).map(o => ({ o, a: worldXY(o, o.recipe.params.path[0]), b: worldXY(o, o.recipe.params.path[1]), w: o.recipe.params.width, d: o.recipe.params.depth }));
  const columnsOf = (st) => scene.objects.filter(o => o.kind === "column" && o.part !== "landing" && !hiddenOf(o) && onStorey(o, st)).map(o => ({ o, c: [o.pos[0], o.pos[1]] }));
  // beams from column to column: two columns on one line (along x or y), nothing between them
  // beams along the grid: one continuous beam on each line of columns, from the first column to the last
  // (cast in one go with the slab, the tabliye); the columns between are its supports
  function placeBeams() {
    const st = storeyHere(), cols = columnsOf(st);
    if (cols.length < 2) return { err: "st_need_cols" };
    const before = snapshot(), made = continuousBeams(cols, st, beamsOf(st));
    if (!made.length) return { err: "st_no_beams" };
    scene.objects.push(...made);
    fitWalls(st);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length };
  }
  // continuous beams on the grid lines through cols (skipping lines an existing beam already covers)
  function continuousBeams(cols, st, have, w, d, topZ, name) {
    const out = [];
    for (const [a, b] of gridLines(cols)) {
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 200) continue;
      if ((have || []).some(h => P2.pointSegDist(a, h.a, h.b) < 1 && P2.pointSegDist(b, h.a, h.b) < 1)) continue;
      const o = beamObject(a, b, st, w, d, topZ);
      if (name) o.name = SC.uniqueName(scene.objects.concat(out), name);
      else o.name = SC.uniqueName(scene.objects.concat(out), o.name);
      out.push(o);
    }
    return out;
  }
  // the columns standing on a beam's line, in order along it: its supports (spans are between them)
  function supportsOf(b, cols) {
    const L = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) || 1;
    return cols.filter(c => P2.pointSegDist(c.c, b.a, b.b) < 2).map(c => ({ c: c.c, t: Math.hypot(c.c[0] - b.a[0], c.c[1] - b.a[1]) / L })).sort((x, y) => x.t - y.t).map(x => x.c);
  }
  // the slab on the beams: the outline of the frame, to the beams' outer faces, its top at their top
  function slabOnBeams() {
    const st = storeyHere(), bs = beamsOf(st);
    if (!bs.length) return { err: "st_need_beams" };
    const ol = P2.frameOutline(bs);
    if (!ol) return { err: "st_no_frame" };
    // cast with its beams in one piece: the slab runs to the edge beams' inner faces, so that outside only
    // the beams' fronts show (no second band of slab over them)
    const w = Math.max(...bs.map(b => b.w)), out = P2.offset(ol, -w / 2, true);
    // one slab on one frame: a second in the same place would be counted twice
    if (slabCovers(out, levelOf(st) + heightOf(st))) return { err: "st_slab_there" };
    const up = storeysUp().find(x => (x.elevation || 0) > levelOf(st) + 1);
    const before = snapshot(), o = slabObject(out, up || st, SLAB_T);
    o.pos[2] = r4(levelOf(st) + heightOf(st) - SLAB_T);
    scene.objects.push(o);
    sel = [{ id: o.id }]; mode = "object"; emit("mode", mode);
    // (a stair that was there first has its well in it at once)
    rebuildAll(); commit(before, false, stairsTo(o)); emit("select", sel);
    return { made: 1, storey: st ? st.name : "" };
  }
  // the walls laid last: under each beam, from column to column (the join stops them at the faces),
  // as high as the beam's underside; outer walls on the frame's outline, partitions inside it
  function infillWalls() {
    const st = storeyHere(), bs = beamsOf(st);
    if (!bs.length) return { err: "st_need_beams" };
    const ol = P2.frameOutline(bs) || [];
    const onOutline = (b) => ol.some((p, i) => { const q = ol[(i + 1) % ol.length]; return P2.pointSegDist(b.a, p, q) < 1 && P2.pointSegDist(b.b, p, q) < 1; });
    const walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && onStorey(o, st));
    const under = (b) => walls.some(wl => { const p = wl.recipe.params.path.map(q => worldXY(wl, q)); return p.some((x, i) => i + 1 < p.length && P2.pointSegDist([(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2], x, p[i + 1]) < b.w / 2 + 1); });
    const before = snapshot(), made = [], lvl = levelOf(st), cols = columnsOf(st);
    // each beam's bays: from support to support (a continuous beam over several columns)
    const bays = bs.flatMap(b => { const sp = supportsOf(b, cols); const pts = sp.length >= 2 ? sp : [b.a, b.b]; return pts.slice(1).map((q, k) => ({ ...b, a: pts[k], b: q })); });
    for (const b0 of bays) {
      if (under(b0)) continue;
      const edge = onOutline(b0), T = edge ? WALL_TYPES.outer : WALL_TYPES.inner, H = r4(heightOf(st) - b0.d);
      // an outer wall lies flush with the frame's outer face (the beam and the columns), its inside set back
      let b = b0, outSide = null;
      if (edge) {
        const L = Math.hypot(b0.b[0] - b0.a[0], b0.b[1] - b0.a[1]) || 1, n = [-(b0.b[1] - b0.a[1]) / L, (b0.b[0] - b0.a[0]) / L];
        const m = [(b0.a[0] + b0.b[0]) / 2, (b0.a[1] + b0.b[1]) / 2], out = M.inPoly([m[0] + n[0] * 5, m[1] + n[1] * 5], ol) ? -1 : 1, sft = out * Math.max(0, b0.w - T) / 2;
        outSide = out > 0 ? "left" : "right";
        b = { ...b0, a: [b0.a[0] + n[0] * sft, b0.a[1] + n[1] * sft], b: [b0.b[0] + n[0] * sft, b0.b[1] + n[1] * sft] };
      }
      const c = [r4((b.a[0] + b.b[0]) / 2), r4((b.a[1] + b.b[1]) / 2), r4(lvl)];
      const recipe = { type: "wall", params: { path: [[r4(b.a[0] - c[0]), r4(b.a[1] - c[1])], [r4(b.b[0] - c[0]), r4(b.b[1] - c[1])]], closed: false, thickness: T, height: H, ...wallDress(T, outSide) } };
      const type = (scene.objects.concat(made).find(x => x.kind === "wall" && x.recipe && x.recipe.params.thickness === T) || {}).type || SC.newId("t");
      made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), KINDS.wall[opts.ui === "en" ? "en" : "tr"]), kind: "wall", color: "#e8e1d6", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), parent: st ? st.id : home(), made: "", recipe, type });
    }
    if (!made.length) return { err: "st_walls_there" };
    scene.objects.push(...made);
    for (const w of made) lintelsFor(w);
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
  // "strip" (sürekli) under the walls, "raft" (radye) under the whole building; the columns go down to them. A
  // building has one foundation: the one chosen now takes the place of the one before, in one step
  function foundations(kind) {
    const st = storeysUp()[0] || null, lvl = levelOf(st), top = lvl - FOOT.top, T = FOOT.thickness;
    const cols = columnsOf(st), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st));
    const outlines = [];
    if (kind === "pad") {
      if (!cols.length) return { err: "st_need_cols" };
      // each pad as big as the floor it carries asks (its tributary area: half the spans to the next columns
      // each way, A m2): side 100 + 18 sqrt A, rounded to 5, at least the column and 60 round it, at most 250
      for (const c of cols) {
        const p = c.o.recipe ? c.o.recipe.params : {}, cw = Math.max(p.width || 30, p.depth || 30);
        const along = (k) => { const same = cols.filter(q => q !== c && Math.abs(q.c[1 - k] - c.c[1 - k]) < 15).map(q => q.c[k] - c.c[k]); const lo = same.filter(d => d < 0), hi = same.filter(d => d > 0); return ((lo.length ? -Math.max(...lo) : 30) + (hi.length ? Math.min(...hi) : 30)) / 2; };
        const A = along(0) * along(1) / 1e4, side = Math.min(250, Math.max(cw + 120, Math.round((100 + 18 * Math.sqrt(A)) / 5) * 5)), h = side / 2;
        outlines.push([[c.c[0] - h, c.c[1] - h], [c.c[0] + h, c.c[1] - h], [c.c[0] + h, c.c[1] + h], [c.c[0] - h, c.c[1] + h]]);
      }
    } else if (kind === "strip") {
      // in a frame a strip runs along a grid line, under its columns (not under the infill walls)
      if (cols.length < 2) return { err: "st_need_cols" };
      for (const line of gridLines(cols)) { const [a, b] = line, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1] * 50, u[0] * 50], e = 60;
        outlines.push([[a[0] - u[0] * e + n[0], a[1] - u[1] * e + n[1]], [a[0] - u[0] * e - n[0], a[1] - u[1] * e - n[1]], [b[0] + u[0] * e - n[0], b[1] + u[1] * e - n[1]], [b[0] + u[0] * e + n[0], b[1] + u[1] * e + n[1]]]); }
    } else {
      // one plate under the whole building: the walls' outer faces; with columns only (the frame comes first), the
      // outline of their grid. Never a pad under each column by that name
      let g = [];
      try { g = AR.grossOutline(scene, st ? st.id : "").map(q => q.outline); } catch { g = []; }
      const small = (r) => { const b = ringsBox(r); return b.hi[0] - b.lo[0] < 200 && b.hi[1] - b.lo[1] < 200; };
      g = g.filter(r => !small(r) && (!cols.length || cols.some(c => M.inPoly(c.c, r))));
      if (cols.length && !(g.length && cols.every(c => g.some(r => M.inPoly(c.c, r))))) {
        const ol = P2.frameOutline(gridLines(cols).map(([a, b]) => ({ a, b }))), half = Math.max(...cols.map(c => { const p = (c.o.recipe && c.o.recipe.params) || {}; return Math.max(p.width || 30, p.depth || 30) / 2; }));
        g = ol ? [P2.offset(ol, half, true)] : [];
        if (!g.length || !cols.every(c => M.inPoly(c.c, g[0]))) return { err: "st_raft_outline" };
      }
      if (!g.length) return { err: "st_need_walls" };
      for (const q of g) outlines.push(P2.offset(q, 50, true));
    }
    // what is there of another foundation, with the bars standing in it (not a stair landing's own)
    const old = scene.objects.filter(o => o.part !== "landing" && onStorey(o, st) && (o.kind === "foundation" || (o.kind === "rebar" && o.pos[2] < lvl - 30)));
    if (old.some(isLocked)) return { err: "locked_all" };
    const before = snapshot(), made = [], gone = new Set(old.map(o => o.id));
    scene.objects = scene.objects.filter(o => !gone.has(o.id));
    const groups = outlines.map(o => [o]);
    // pads are tied together on every grid line: tie beams (bağ kirişi) 30/60, top at the pads' top
    if (kind === "pad") for (const tb of continuousBeams(cols, st, [], 30, 60, top, t("tie_beam"))) { tb.kind = "foundation"; tb.color = "#a39b8e"; made.push(tb); }
    for (const loops of groups) {
      const b = M.bounds(loops[0].map(q => [q[0], q[1], 0])), c = [r4((b.lo[0] + b.hi[0]) / 2), r4((b.lo[1] + b.hi[1]) / 2), r4(top)];
      const loc = loops.map(l => l.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]));
      const recipe = { type: "footing", params: { outline: loc[0], thickness: T } };
      const mesh = loc.length > 1 ? (() => { const v = [], f = [[]]; loc.forEach((l, k) => { const ring = k === 0 ? P2.ccw(l) : P2.ccw(l).reverse(); f[0].push(ring.map(([x, y]) => { v.push([x, y, -T]); return v.length - 1; })); }); return M.pushPull({ v, f }, 0, T).mesh; })() : R.make(recipe);
      const o = { id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), t("found_" + kind)), kind: "foundation", color: "#b9b2a6", pos: c, rot: [0, 0, 0], mesh, type: SC.newId("t"), parent: st ? st.id : home(), made: "" };
      if (loc.length === 1) o.recipe = recipe;
      made.push(o);
    }
    // the columns of the lowest storey start on the foundation; the starter bars (filiz) left standing in
    // it when it was cast tie them in
    for (const c of cols) { const o = c.o; if (o.recipe && Math.abs(o.pos[2] - lvl) < 1) { o.pos = [o.pos[0], o.pos[1], r4(top)]; o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: r4(o.recipe.params.height + FOOT.top) } }; o.mesh = R.make(o.recipe); } }
    for (const c of cols) made.push(starterBars(c.o, top, T, st, made));
    scene.objects.push(...made);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length, replaced: old.some(o => o.kind === "foundation") };
  }
  // The checks a teacher makes on a frame -> [{key, names, items: [{id, measured, limit}]}] (key: a string to show,
  // names, items: what it is about, with its size and its limit where there is one; rules.js reads the items).
  // all: hidden things too (a floor put out of sight still carries the columns over it)
  function checkStructure(all) { seeAll = !!all; try { return checkFrame(); } finally { seeAll = false; } }
  function checkFrame() {
    const out = [], name = (o) => o.name, sts = storeysUp(), lowest = sts[0] || null;
    const add = (key, o, m = {}) => { let x = out.find(w => w.key === key); if (!x) out.push(x = { key, names: [], items: [] }); x.names.push(name(o)); x.items.push({ id: o.id, ...m }); };
    // an opening in a column, or a sliver of wall beside it narrower than PIER
    for (const g of scene.objects.filter(o => o.host && (o.kind === "window" || o.kind === "door") && !hiddenOf(o))) {
      const host = objById(g.host); if (!host || host.kind !== "wall") continue;
      const a = (g.rot[2] || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], hw = ((g.recipe && g.recipe.params && g.recipe.params.width) || 100) / 2;
      const r = clearOfColumns(host, [g.pos[0], g.pos[1], g.pos[2]], u, hw);
      // (into: it runs into the column itself, not only too near it)
      if (!r || r.moved) add("chk_open_col", g, { into: columnOutlines((SC.storeyOf(scene, host) || {}).id || "").some(C => { const ts = C.map(q => (q[0] - g.pos[0]) * u[0] + (q[1] - g.pos[1]) * u[1]), ns = C.map(q => (q[1] - g.pos[1]) * u[0] - (q[0] - g.pos[0]) * u[1]); return Math.min(...ts) < hw - 1 && Math.max(...ts) > 1 - hw && Math.min(...ns) < 5 && Math.max(...ns) > -5; }) });
    }
    for (const st of sts) {
      const below = sts.filter(x => (x.elevation || 0) < (st.elevation || 0) - 1).pop(), bc = below ? columnsOf(below) : [];
      for (const c of columnsOf(st)) {
        if (below && !bc.some(x => Math.hypot(x.c[0] - c.c[0], x.c[1] - c.c[1]) < 5)) add("chk_col_floating", c.o);
        if (c.o.part === "landing") continue;
        if (!below && scene.objects.some(o => o.kind === "foundation") && !scene.objects.some(o => o.kind === "foundation" && o.recipe && o.recipe.type === "footing" && c.o.pos[2] < o.pos[2] + 5 && M.inPoly(c.c, o.recipe.params.outline.map(q => worldXY(o, q))))) add("chk_col_no_footing", c.o);
      }
      for (const b of beamsOf(st)) {
        // the longest span between supports (a continuous beam over several columns)
        const sp = supportsOf(b, columnsOf(st)), pts = sp.length >= 2 ? sp : [b.a, b.b];
        const L = Math.max(...pts.slice(1).map((q, k) => Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1])));
        if (L > 700) add("chk_beam_long", b.o, { measured: L, limit: 700 });
        if (b.d < Math.max(30, L / 12)) add("chk_beam_shallow", b.o, { measured: b.d, limit: Math.max(30, L / 12), span: L });
      }
    }
    if (lowest && columnsOf(lowest).length && !scene.objects.some(o => o.kind === "foundation")) out.push({ key: "chk_no_found", names: [], items: [] });
    for (const r of scene.objects.filter(o => o.kind === "roof")) {
      const st = SC.storeyOf(scene, r), top = st ? levelOf(st) + heightOf(st) : null;
      const on = scene.objects.some(x => x.kind === "slab" && (() => { const rr = x.recipe && x.recipe.type === "slab" ? x.recipe : x.wasSized; return rr && Math.abs(x.pos[2] + (rr.params.thickness || WALL_T) - r.pos[2]) < 1; })());
      if (!on && !(top != null && Math.abs(top - r.pos[2]) < 1)) add("chk_roof_base", r);
    }
    const top = sts[sts.length - 1];
    if (top) for (const b of scene.objects.filter(o => o.kind === "rebar" && onStorey(o, top) && sts.length > 1 && o.pos[2] > levelOf(top) + heightOf(top) - 1)) add("chk_bars_top", b);
    out.push(...checkStairs());
    return out;
  }
  // neighbouring columns on one grid line (same x or same y, nothing between): [[a, b], ...]
  function neighbourPairs(cols) {
    const out = [];
    for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
      const a = cols[i].c, b = cols[j].c, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 100 || (Math.abs(a[0] - b[0]) > 1 && Math.abs(a[1] - b[1]) > 1)) continue;
      if (cols.some((k, n) => n !== i && n !== j && P2.pointSegDist(k.c, a, b) < 1)) continue;
      out.push([a, b]);
    }
    return out;
  }
  // the grid lines through the columns: the first and the last column on each line
  function gridLines(cols) {
    const lines = [];
    for (const key of [0, 1]) {
      const groups = new Map();
      for (const c of cols) { const k = Math.round(c.c[1 - key]); const g = [...groups.keys()].find(x => Math.abs(x - k) < 2); (groups.get(g ?? k) || groups.set(g ?? k, []).get(g ?? k)).push(c.c); }
      for (const pts of groups.values()) if (pts.length > 1) { pts.sort((p, q) => p[key] - q[key]); lines.push([pts[0], pts[pts.length - 1]]); }
    }
    return lines;
  }
  // A framed ground floor: beams (subasman kirişleri) 25/50 with their top at the lowest storey's level
  // between its columns, and the ground floor slab cast on them (15 cm); the columns below them run down
  // to the foundation
  function framedGround() {
    const st = storeysUp()[0] || null, cols = columnsOf(st);
    if (cols.length < 2) return { err: "st_need_cols" };
    const lvl = levelOf(st), before = snapshot(), made = [];
    const there = scene.objects.filter(o => o.kind === "beam" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st) && Math.abs(o.pos[2] - lvl) < 1).map(o => ({ a: worldXY(o, o.recipe.params.path[0]), b: worldXY(o, o.recipe.params.path[1]) }));
    made.push(...continuousBeams(cols, st, there, BEAM.width, BEAM.depth, lvl, t("plinth_beam")));
    if (!made.length && there.length) return { err: "st_ground_there" };
    if (!made.length) return { err: "st_no_beams" };
    const ol = P2.frameOutline([...there, ...made.map(o => ({ a: worldXY(o, o.recipe.params.path[0]), b: worldXY(o, o.recipe.params.path[1]) }))]), bare = !ol && !slabAt(lvl).length;
    if (ol && !slabAt(lvl).length) { const sl = slabObject(P2.offset(ol, -BEAM.width / 2, true), st, SLAB_T); sl.pos[2] = r4(lvl - SLAB_T); sl.name = SC.uniqueName(scene.objects, t("ground_slab")); made.push(sl); }
    scene.objects.push(...made);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { made: made.length, bare };
  }
  const barMeshes = new Map();   // starterBars' meshes by what makes them (a mesh is never changed in place)
  // A column's starter bars (filiz): its corner bars (and one between them on a side longer than 40 cm),
  // Ø16, from near the foundation's bottom to 80 cm (the lap) over its top, at the column's place
  function starterBars(col, top, T, st, pool, down, upTo) {
    // as many Ø16 bars as at least 1 % of the section needs, even, at least 8 in a column 30 x 30 or more
    // (the corners and the middle of each side), 5 cm in from the faces. On a footing (down not given)
    // each bar stands on the footing's bottom mesh, bent out 25 cm at its foot (an L), held by stirrups;
    // over a slab (down: how far into the column under it) each runs down into the column below and
    // laps 90 over the slab, stirrups round them.
    const p = (col.recipe && col.recipe.params) || {}, w = p.width || 30, d = p.round ? w : p.depth || 30, c = 5, r = 0.8;
    let nb = Math.max(4, Math.ceil((0.01 * (p.round ? Math.PI * w * w / 4 : w * d)) / 2.01)); if (nb % 2) nb++;
    if (!p.round && w >= 30 && d >= 30) nb = Math.max(nb, 8);
    const at = [];
    if (p.round) for (let i = 0; i < nb; i++) { const a = i * 2 * Math.PI / nb; at.push([Math.cos(a) * (w / 2 - c), Math.sin(a) * (w / 2 - c)]); }
    else {
      const X = w / 2 - c, Y = d / 2 - c; at.push([-X, -Y], [X, -Y], [X, Y], [-X, Y]);
      const per = Math.floor((nb - 4) / 4), rest = nb - 4 - per * 4;
      for (let k = 1; k <= per; k++) { const f = -1 + 2 * k / (per + 1); at.push([f * X, -Y], [f * X, Y], [-X, f * Y], [X, f * Y]); }
      for (let k = 1; k <= rest / 2; k++) { const f = -1 + 2 * k / (rest / 2 + 1); if (w >= d) at.push([f * X, -Y], [f * X, Y]); else at.push([-X, f * Y], [X, f * Y]); }
    }
    // the lap over the slab or the footing: 1.5 times the bar's development length (Ø16, C25/S420: about 90)
    const lv0 = storeysUp().length ? levelOf(storeysUp()[0]) : 0;
    const onSlab = down != null, bot = onSlab ? -down : -T + 8, hook = upTo != null, up = hook ? upTo - top : onSlab ? 90 : Math.max(90, lv0 - top + 90), parts = [];
    const rot = col.rot ? col.rot.slice() : [0, 0, 0], type = "rebar:" + w + "x" + d + (onSlab ? ":s" : ":f");
    const made = (mesh) => ({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(pool || []), KINDS.rebar[opts.ui === "en" ? "en" : "tr"]), kind: "rebar", color: "#b5651d", pos: [col.pos[0], col.pos[1], r4(top)], rot, mesh, type, parent: st ? st.id : home(), made: "" });
    // (the same bars for the same column, level and lap: the same mesh, not made again; refreshStarterBars makes every
    // column's bars at each change of the storeys, and a mesh made anew is built again on the card and kept again by
    // the undo history: some 100 MB a change on the example house, most of it garbage)
    const key = [p.round ? 1 : 0, w, d, top, T, onSlab ? down : "", hook ? upTo : "", lv0, BEAM.depth].join();
    const known = barMeshes.get(key);
    if (known) return made(known);
    for (const [x, y] of at) {
      parts.push(tube([x, y, bot], [x, y, up], r, 6));
      if (!onSlab) { const ox = Math.abs(x) >= Math.abs(y) ? Math.sign(x) || 1 : 0, oy = ox ? 0 : Math.sign(y) || 1; parts.push(tube([x, y, bot], [x + ox * 25, y + oy * 25, bot], r, 6)); }
      // at the top of a column with nothing over it: bent in 25 into the beams and the slab
      // (25 long, or less in a narrow section: the hook stays inside it, cover and all)
      if (hook) { const ox = Math.abs(x) >= Math.abs(y) ? -(Math.sign(x) || 1) : 0, oy = ox ? 0 : -(Math.sign(y) || 1), hk = Math.min(25, Math.min(w, d) - 2 * c - 4); parts.push(tube([x, y, up], [x + ox * hk, y + oy * hk, up], r, 6)); }
    }
    // stirrups (etriye): rectangles round the bars
    if (!p.round) {
      const X = w / 2 - c + r + 0.5, Y = d / 2 - c + r + 0.5, ring = (z) => [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].forEach((q, i, a) => { const n2 = a[(i + 1) % 4]; parts.push(tube([q[0], q[1], z], [n2[0], n2[1], z], 0.4, 4)); });
      // closer where the column will be confined (its foot): every 10 there
      const zs = onSlab ? [] : [bot + 15, -T / 2];
      // (TBDY: every 10 in each end zone of a column, 50 at least, at a footing, a slab or beam, and under
      // a hook; 20 between)
      const zg = lv0 - top, zones = onSlab ? [[-BEAM.depth - 50, 50]] : [[0, 50], [zg - BEAM.depth - 50, zg + 50]];
      if (hook) zones.push([up - BEAM.depth - 50, up]);
      const dense = (z) => zones.some(([a, b]) => z >= a - 1 && z <= b + 1);
      for (let z = (onSlab ? bot : 0) + 5; z < up - 3; z += dense(z) ? 10 : 20) zs.push(z);
      for (const z of zs) ring(z);
    }
    const m = joinMeshes(parts), mesh = { v: m.v.map(q => q.map(r4)), f: m.f };
    barMeshes.set(key, mesh);
    if (barMeshes.size > 300) barMeshes.delete(barMeshes.keys().next().value);
    return made(mesh);
  }
  // how far a slab's starter bars run down into the column under it: to the floor under that (the bars from
  // below end 90 over it: a full lap at every joint)
  function barsDown(level) { const lv = levelsNow().filter(l => l < level - 1); return lv.length ? level - Math.max(...lv) : SLAB_T + BEAM.depth + 30; }
  // the starter bars made again as they are made now (an older scene's): each over its column, on its
  // footing or over its slab
  function refreshStarterBars() {
    const lv0 = storeysUp().length ? levelOf(storeysUp()[0]) : 0, out = [];
    for (const rb of scene.objects.filter(x => x.kind === "rebar")) {
      const col = scene.objects.find(c => c.kind === "column" && Math.hypot(c.pos[0] - rb.pos[0], c.pos[1] - rb.pos[1]) < 2 && c.pos[2] <= rb.pos[2] + 1 && c.pos[2] + (c.recipe?.params?.height || 0) >= rb.pos[2] - 1);
      if (!col) continue;
      const st = objById(rb.parent);
      // a landing column's bars run on up into its landing beam, hooked there
      const nb = rb.part === "landing" ? starterBars(col, rb.pos[2], FOOT.thickness, null, out, null, col.pos[2] + col.recipe.params.height + LANDING_BEAM.depth - 5)
        : rb.pos[2] < lv0 - 30 ? starterBars(col, rb.pos[2], FOOT.thickness, st && st.kind === "storey" ? st : null, out) : starterBars(col, rb.pos[2], SLAB_T, st && st.kind === "storey" ? st : null, out, barsDown(rb.pos[2]));
      Object.assign(rb, { mesh: nb.mesh, type: nb.type }); out.push(rb);
    }
    scene.objects = scene.objects.filter(x => !(x.kind === "rebar" && x.part === "top"));
    const sts = storeysUp(), topSt = sts.at(-1);
    if (topSt && sts.length > 1) for (const col of scene.objects.filter(c => c.kind === "column" && c.part !== "landing" && onStorey(c, topSt) && c.recipe)) {
      const z0 = col.pos[2], z1 = z0 + (col.recipe.params.height || 0) - 5;
      const nb = starterBars(col, z0, SLAB_T, topSt, out, 0, z1); nb.part = "top"; nb.name = SC.uniqueName(scene.objects.concat(out), nb.name); scene.objects.push(nb); out.push(nb);
    }
    rebuildAll();
    return out.length;
  }
  // the starter bars sit inside the columns: hiding the lowest storey's columns shows them on the footings
  function toggleColumnsForBars() {
    const st = storeysUp()[0] || null, cols = scene.objects.filter(o => o.kind === "column" && onStorey(o, st));
    if (!cols.length) return { err: "st_need_cols" };
    const hide = !cols[0].hidden, before = snapshot();
    for (const o of cols) { o.hidden = hide; if (!hide) delete o.hidden; }
    rebuildAll(); commit(before);
    return { hidden: hide };
  }
  // An upper storey's frame: a column over each column below (never on a beam or a slab), its starter
  // bars standing in the slab, beams between neighbouring columns; walls under beams come down to them.
  function continueColumns(st, below, walls) {
    // a column runs through the beam-column joint up to the slab's top: the joint is cast full with them
    const before = snapshot(), made = [], lvl = levelOf(st), H = heightOf(st), have = columnsOf(st);
    for (const c of columnsOf(below)) {
      if (have.some(x => Math.hypot(x.c[0] - c.c[0], x.c[1] - c.c[1]) < 5)) continue;
      const recipe = { ...c.o.recipe, params: { ...c.o.recipe.params, height: H } };
      const o = { id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), KINDS.column[opts.ui === "en" ? "en" : "tr"]), kind: "column", color: c.o.color || "#d9d4cb", pos: [c.c[0], c.c[1], r4(lvl)], rot: (c.o.rot || [0, 0, 0]).slice(), mesh: R.make(recipe), type: c.o.type, parent: st ? st.id : home(), made: "", recipe };
      made.push(o); made.push(starterBars(o, lvl, SLAB_T, st, made, barsDown(lvl)));
    }
    scene.objects.push(...made);
    for (const o of continuousBeams(columnsOf(st), st, beamsOf(st))) { scene.objects.push(o); made.push(o); }
    fitWalls(st);
    sel = made.filter(o => o.kind !== "rebar").map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    return { columns: made.filter(o => o.kind === "column").length, beams: made.filter(o => o.kind === "beam").length, clashes: 0 };
  }
  // the structure for walls drawn first: columns at the corners, at the T's and along long walls (every
  // 5 m at most), beams along the walls from column to column; the walls become infill under them
  function suggestStructure() {
    const st = storeyHere(), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && onStorey(o, st));
    // an upper storey: the columns below go on up, walls or not
    const below0 = storeysUp().filter(x => (x.elevation || 0) < levelOf(st) - 1).pop();
    if (below0 && columnsOf(below0).length) return continueColumns(st, below0, walls);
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
    const below = storeysUp().filter(x => (x.elevation || 0) < levelOf(st) - 1).pop(), belowCols = below ? columnsOf(below) : [];
    if (belowCols.length) return continueColumns(st, below, walls);
    // a T: an end of one wall on the middle of another, its column on the other's axis (after the corners)
    const tees = [];
    for (const g of segs) for (const e of [g.a, g.b]) for (const h of segs) {
      if (h === g || Math.hypot(e[0] - h.a[0], e[1] - h.a[1]) < 1 || Math.hypot(e[0] - h.b[0], e[1] - h.b[1]) < 1) continue;
      const f = P2.perpFoot(e, h.a, h.b); if (f && P2.pointSegDist(e, h.a, h.b) < h.T / 2 + g.T / 2 + 1 && P2.pointSegDist(f, h.a, h.b) < 1) tees.push(f);
    }
    for (const g of segs) { add(g.a); add(g.b); }
    // a T gets a column only when no column stands within 2 m of it already (no 50 cm beams)
    for (const f of tees) if (!nodes.some(q => Math.hypot(q[0] - f[0], q[1] - f[1]) < 200)) add(f);
    // on an axis piece: a node within its wall's band (a T's column sits on the other wall's axis)
    const onSeg = (p, g) => P2.pointSegDist(p, g.a, g.b) < Math.max(g.T / 2, 15) + 1;
    // the openings in each axis piece (windows, doors): no column may stand in one, nor nearer than PIER
    const cw0 = Math.max(30, ...segs.map(g => g.T));
    const guests = scene.objects.filter(o => o.host && (o.kind === "window" || o.kind === "door" || o.kind === "opening") && walls.some(w => w.id === o.host));
    const gaps = (g) => { const Lg = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1, u = [(g.b[0] - g.a[0]) / Lg, (g.b[1] - g.a[1]) / Lg];
      return guests.filter(o => P2.pointSegDist([o.pos[0], o.pos[1]], g.a, g.b) < g.T).map(o => { const t = (o.pos[0] - g.a[0]) * u[0] + (o.pos[1] - g.a[1]) * u[1], hw = ((o.recipe && o.recipe.params && o.recipe.params.width) || 100) / 2 + PIER + cw0 / 2; return [t - hw, t + hw]; }); };
    let clashes = 0;
    // long walls: columns at most 5 m apart, each moved out of an opening to the pier beside it
    for (const g of segs) {
      const on = nodes.filter(p => onSeg(p, g)).map(p => ({ p, t: Math.hypot(p[0] - g.a[0], p[1] - g.a[1]) })).sort((x, y) => x.t - y.t);
      const G = gaps(g), Lg = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) || 1, at = (t) => [g.a[0] + (g.b[0] - g.a[0]) * t / Lg, g.a[1] + (g.b[1] - g.a[1]) * t / Lg];
      const inGap = (t) => G.some(([a, b]) => t > a && t < b);
      clashes += on.filter(x => inGap(x.t)).length;
      for (let i = 0; i + 1 < on.length; i++) {
        const L = on[i + 1].t - on[i].t, n = Math.ceil(L / 600);
        for (let k = 1; k < n; k++) {
          let t = on[i].t + L * k / n;
          if (inGap(t)) {
            const edges = G.flatMap(([a, b]) => [a, b]).filter(x => x > on[i].t + cw0 && x < on[i + 1].t - cw0 && !inGap(x)).sort((x, y) => Math.abs(x - t) - Math.abs(y - t));
            if (!edges.length) continue;
            t = edges[0];
          }
          add(at(t));
        }
      }
    }
    const before = snapshot(), made = [], lvl = levelOf(st), H = heightOf(st), have = columnsOf(st);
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
      // one continuous beam along the wall's axis piece, over all its columns
      if (on.length >= 2 && on[on.length - 1].t - on[0].t > 1) made.push(beamObject(on[0].p, on[on.length - 1].p, st, Math.max(BEAM.width, Math.min(g.T, 30))));
    }
    scene.objects.push(...made);
    fitWalls(st);
    sel = made.map(o => ({ id: o.id })); mode = "object"; emit("mode", mode);
    rebuildAll(); commit(before); emit("select", sel);
    if (clashes) emit("notice", "st_clash");
    return { columns: made.filter(o => o.kind === "column").length, beams: made.filter(o => o.kind === "beam").length, clashes };
  }
  // a grid line (aks): a named guide line, numbered or lettered as those beside it are (make.js)
  function addAxis(a, b) {
    if (M.len(M.sub(b, a)) < 1e-6) return;
    const name = MK.nextAxisName(scene.guides, a, b), before = snapshot();
    scene.guides = [...(scene.guides || []), MK.axisGuide({ p: a, end: b, name })];
    drawGuides(); commit(before); invalidate();
    emit("status", { hint: "axis" });
  }
  // a plot (parsel): a flat outline on the ground with its zoning figures (setbacks, TAKS, KAKS, Hmax)
  // a recipe's figures that change no shape (a plot's setbacks and limits)
  // what a wall is dressed in (its core and finishes) changes its look, not its solid
  const LOOK_KEYS = new Set(["material", "finishIn", "finishOut", "paintIn", "paintOut", "outSide"]);
  function setRecipeParams(id, changes) {
    const o = objById(id);
    if (!o || !o.recipe) return;
    const before = snapshot();
    o.recipe = { ...o.recipe, params: { ...o.recipe.params, ...changes } };
    // a sized shape is made again from its sizes (a roof's form, a parcel's...), its openings cut again
    if (R.isSized(o.recipe) && Object.keys(changes).some(k => !LOOK_KEYS.has(k))) { regenerating = true; o.mesh = R.make(o.recipe); regenerating = false; o.cut = []; }
    // a roof's members follow its sizes
    if (o.kind === "roof" && Object.keys(changes).some(k => !LOOK_KEYS.has(k)) && roofMembers(o) >= 0 && scene.objects.some(x => x.kind === "roofpart" && x.parent === o.id && !items.has(x.id))) rebuildAll();
    build(o);
    commit(before); emit("select", sel);
  }
  // (it lies on the ground whichever storey the reader is in: the terrain at its road's edge, else level 0)
  function makeParcel(poly) {
    const o = MK.parcelObj({ outline: poly, z: AR.plotLevel(scene, poly), name: SC.uniqueName(scene.objects, KINDS.parcel ? KINDS.parcel[opts.ui === "en" ? "en" : "tr"] : "Parsel") });
    if (!o) return;
    const before = snapshot();
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // a column (kolon) where the reader clicked: on the storey's floor, as high as the storey (under the slab above)
  let columnOpts = { width: 30, depth: 30 };
  function setColumnOpts(o) { columnOpts = { ...columnOpts, ...o }; emit("placeopts"); }
  function placeColumn() {
    const z = baseZ(), s = snapPoint(null, z);
    let p = s && s.kind !== "face" ? s.p : null;
    if (!p) { const g = new THREE.Vector3(); if (!onPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), g)) { emit("notice", "edge_on"); return; } p = g.toArray(); if (snapOn && !altDown) p = [Math.round(p[0] / step) * step, Math.round(p[1] / step) * step, z]; }
    const st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    // up to the slab's top: the joint with the beams and the slab is cast full
    const H = st ? st.height || 300 : 300;
    // a column stands on a column: on an upper storey it snaps onto the nearest column below (60 cm),
    // and one with nothing under it is placed but told
    const below = st ? storeysUp().filter(x => (x.elevation || 0) < (st.elevation || 0) - 1).pop() : null;
    if (below) {
      const bc = columnsOf(below).map(c => ({ c, d: Math.hypot(c.c[0] - p[0], c.c[1] - p[1]) })).sort((a, b) => a.d - b.d)[0];
      if (bc && bc.d < 60) p = [bc.c.c[0], bc.c.c[1], z]; else if (columnsOf(below).length) emit("notice", "column_floating");
    }
    const twice = sameThere("column", [p], z); if (twice) { emit("notice", "same_place"); setSelection([{ id: twice.id }]); return; }
    const before = snapshot(), twin = scene.objects.find(o => o.kind === "column" && o.recipe && !o.recipe.params.round && o.recipe.params.width === columnOpts.width && o.recipe.params.depth === columnOpts.depth);
    const o = MK.columnObj({ name: SC.uniqueName(scene.objects, KINDS.column[opts.ui === "en" ? "en" : "tr"]), x: p[0], y: p[1], z, height: H, ...columnOpts, parent: home(), type: twin && twin.type });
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
  function pointerOn(z) { const g = new THREE.Vector3(); return onPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), g) ? [g.x, g.y] : null; }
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
        const lp = w.path.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), ring = !!w.closed && w.path.length > 2;
        const recipe = { type: "wall", params: { path: lp, closed: ring, thickness: T, height: H, ...wallDress(T, ring ? ringOut(lp) : null) } };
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
  // what already stands exactly there, on this storey: a second click would count it twice (ring: world corners)
  function sameThere(kind, ring, z) {
    const at = objById(inside), st = at ? (at.kind === "storey" ? at : SC.storeyOf(scene, at)) : null;
    return scene.objects.find(o => {
      if (o.kind !== kind || !R.isSized(o.recipe) || (SC.storeyOf(scene, o) || null) !== st) return false;
      if (kind === "column") return !o.part && Math.hypot(o.pos[0] - ring[0][0], o.pos[1] - ring[0][1]) < Math.max(5, Math.hypot(o.recipe.params.width || 0, o.recipe.params.depth || 0) / 2 + 0.5);
      // (a second click catches the first one's corner or face: within its own thickness it is the same)
      const near = kind === "wall" ? Math.max(1, (o.recipe.params.thickness || 0) * 0.75) : 1, p = o.recipe.params[kind === "wall" ? "path" : "outline"] || [], Mw = SC.matrixOf(o), W = p.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; });
      return Math.abs(o.pos[2] + (kind === "slab" ? o.recipe.params.thickness || 0 : 0) - z) < 1 && W.length === ring.length && ring.every(q => W.some(w => Math.hypot(w[0] - q[0], w[1] - q[1]) < near));
    });
  }
  function makeSized(kind, pts, closed, plane) {
    if (Math.abs(plane.n[2]) < 0.99) { emit("notice", "need_level"); return; }
    if (kind === "wall" && !closed) pts = meetWalls(pts, wallOpts.thickness);
    // a wall drawn along the edge of a slab (or of a drawn outline) on its level stands on it: its outer
    // face on the edge, the wall inside, never half over the edge
    let onEdge = null;
    if (kind === "wall" && wallOpts.justify === "axis") onEdge = edgeSide(pts, closed, wallOpts.thickness);
    const twice = sameThere(kind, pts, plane.o[2]); if (twice) { emit("notice", "same_place"); setSelection([{ id: twice.id }]); return; }
    const z = plane.o[2], b = M.bounds(pts), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, z].map(r4);
    const loc = pts.map(p => [r4(p[0] - c[0]), r4(p[1] - c[1])]);
    const st = objById(inside) ? (objById(inside).kind === "storey" ? objById(inside) : SC.storeyOf(scene, objById(inside))) : null;
    // walls and rooms stand up to the slab of the storey above (its top is that storey's floor)
    const H = st ? Math.max(WALL_T, (st.height || 300) - WALL_T) : 280, T = kind === "wall" ? wallOpts.thickness : WALL_T;
    const just = onEdge || (wallOpts.justify !== "axis" ? wallOpts.justify : null);
    const ring = closed && loc.length > 2;
    const recipe = kind === "wall" ? { type: "wall", params: { path: loc, closed: ring, thickness: T, height: H, ...(just ? { justify: just } : {}), ...wallDress(T, ring ? ringOut(loc) : null) } }
      : kind === "slab" ? { type: "slab", params: { outline: loc, thickness: T } } : { type: "room", params: { outline: loc, height: H } };
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS[kind][opts.ui === "en" ? "en" : "tr"]), kind, color: kind === "room" ? "#7fb4e6" : kind === "slab" ? "#c9c4bb" : "#e8e1d6",
      pos: kind === "slab" ? [c[0], c[1], r4(c[2] - T)] : c, rot: [0, 0, 0], mesh: R.make(recipe), parent: home(), made: "", recipe,
      type: (kind === "wall" && (scene.objects.find(x => x.kind === "wall" && x.recipe && x.recipe.params.thickness === T) || {}).type) || SC.newId("t") };
    scene.objects.push(o);
    if (kind === "wall") fitWalls(SC.storeyOf(scene, o));
    mode = "object"; emit("mode", mode);
    // (a wall drawn while the wall tool goes on drawing is not selected: Özellikler stays on the next wall's settings,
    // and the new wall shows itself for a moment instead)
    const going = kind === "wall" && tool === "wall";
    sel = going ? [] : [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    if (going) flashOf(o.id);
  }
  // an object lit for a moment (as the pointer lights what it is over)
  let flashT = 0;
  function flashOf(id, ms = 1000) {
    const o = objById(id); if (!o || !o.mesh) return;
    const wv = worldV(id), f = [], e = []; o.mesh.f.forEach((_, k) => { faceTris(o, k, wv, f); faceLoops(o, k, wv, e); });
    hoverFaces.material.opacity = 0.3; setTris(hoverFaces, f); setSegs(hoverEdges, e); setPts(hoverPoints, []); invalidate();
    clearTimeout(flashT); flashT = setTimeout(() => { if (!drag) showHover(null); }, ms);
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
    if (d.make === "parcel") return makeParcel(poly);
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
    if (drag.kind === "section") return sectionDragMove();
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
    stale(o.id);
    build(o);
    if (!sized && !drag.recipe0) propagate(o);
    drawSelection();
    tag.hidden = false; tag.textContent = (label ? label + ": " : "") + len(d);
    tagAtPointer();
    emit("value", { kind: drag.kind, value: d });
    emit("live", scene);
  }
  async function finishDrag() {
    if (!drag) return;
    const d = drag;
    drag = null;
    showSnap(null);
    emit("status", { hint: tool });
    if (d.kind === "section") { canvas.style.cursor = ""; if (section) moveSectionD(M.dot(section.n, section.p)); return; }
    if (d.kind === "move") {
      guide.visible = false; showLabel(null); setSegs(inferLine, []);
      if (!d.moved) { restore(d.before); attachGizmo(); return; }
      lastDir = d.dir || lastDir;
      if (mode !== "object") { for (const o of selObjects()) if (!o.curve && o.kind !== "terrain") { const m = M.planarize(o.mesh); if (m !== o.mesh) { o.mesh = m; propagate(o); } } bake(); }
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
    if (xfCancel()) return true;
    // a distance typed goes first, then the tool
    if (placing && tool === "place" && placing.want) { placing.want = placing.side = null; placeHover(); return true; }
    if (placing && tool === "place") { api.setTool("select"); return true; }
    if (draft) { draft = null; setSegs(sketch, []); emit("status", { hint: tool }); invalidate(); return true; }
    if (marquee) { marquee = null; boxEl.hidden = true; return true; }
    if (drawing) {
      // a run of walls: Escape ends it and what was drawn stays (one step to undo); Backspace takes back a point
      if (drawing.make === "wall" && drawing.pts.length > 1) { finishCurve(drawing.pts.slice(), false, "poly"); return true; }
      // lines: Escape takes back the last point first
      if ((drawing.kind === "line" || drawing.kind === "spline") && drawing.pts.length > 1) { drawing.pts.pop(); drawing.held = null; drawMove(); return true; }
      stopDrawing();
      return true;
    }
    if (!drag) { if (measure) { measure = null; guide.visible = false; mlabel.hidden = true; setSegs(inferLine, []); emit("status", { hint: "measure" }); invalidate(); return true; } return false; }
    const d = drag;
    drag = null;
    // what the drag drew goes with it: the way it went, its label, an axis line
    guide.visible = false; showLabel(null); setSegs(inferLine, []); canvas.style.cursor = ""; emit("value", { text: "" });
    // a section dragged goes back where it was; anything else to the state before the drag
    if (d.kind === "section") { if (section) moveSectionD(d.d0); }
    else restore(d.before);
    showSnap(null);
    emit("status", { hint: tool });
    controls.enabled = true;
    attachGizmo();
    invalidate();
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
    stale(o.id);
    build(o);
    tag.hidden = false; tag.textContent = len(dz);
    tagAtPointer();
    emit("value", { kind: "sculpt", value: dz });
    emit("live", scene);
  }

  // ---------- the move tool: carried by the pointer ----------
  // a straight wall's way across (its normal, level, in the world) -> [x, y, 0] | null; several walls: when they all run
  // one way. What a wall is pushed along in Seç, and what a move in plan is locked to
  function wallNormal(objs) {
    let n = null;
    for (const o of objs) {
      const p = o && o.kind === "wall" && R.isSized(o.recipe) && o.recipe.params.path; if (!p || p.length !== 2) return null;
      const m = SC.matrixOf(o), a = V([p[0][0], p[0][1], 0]).applyMatrix4(m), b = V([p[1][0], p[1][1], 0]).applyMatrix4(m), d = M.norm([b.x - a.x, b.y - a.y, 0]);
      if (!(M.len(d) > 0.5)) return null;
      const k = [-d[1], d[0], 0];
      if (!n) n = k; else if (Math.abs(M.dot(n, k)) < 0.9999) return null;
    }
    return n;
  }
  function startMoveDrag(grab) {
    const ids = new Set(sel.map(s => s.id));
    const objs = mode === "object" ? selAll() : selObjects();
    drag = { kind: "move", grab, ids: new Set(objs.map(o => o.id)), before: snapshot(), starts: objs.map(SC.cloneObject), moved: false, dir: null, clickMode: false };
    tc.detach();
    emit("status", { hint: "move_drag" });
  }
  function moveDragMove() {
    let target;
    if (drag.lockDir && !axisLock) {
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
      let s = snapPoint(drag.ids, drag.grab[2]);
      // from the front or a side a move stays in the view's plane: the ground is edge on, a face is any depth
      if (camera === ortho && !planLock) {
        const n = viewNormal(), flat = (p) => M.sub(p, M.mul(n, M.dot(M.sub(p, drag.grab), n)));
        if (s && s.kind !== "face" && s.kind !== "grid") s = { ...s, p: flat(s.p) };
        else { const q = new THREE.Vector3(); s = onPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(V(n), V(drag.grab)), q) ? { p: M.add(drag.grab, M.sub(q.toArray(), drag.grab).map(x => snapLen(x))), kind: "grid" } : null; }
      }
      if (!s) return;
      target = s.p;
      // from above a move keeps its height: the point under the pointer lies on a floor, a wall's top, a
      // coat, whatever is seen there, and only its place in plan counts. On a face: to the grid, as on the ground
      if (planLock) {
        if (s.kind === "face") { target = snapOn && !altDown ? target.map(x => Math.round(x / step) * step) : target; s.kind = "grid"; }
        target = [target[0], target[1], drag.grab[2]];
      }
      let label = t("snap_" + s.kind), kind = s.kind;
      // no point of the model under the pointer, and nearly along an axis (within 3 deg): along it
      if (s.kind === "grid" || s.kind === "face") {
        const d = M.sub(target, drag.grab), L = M.len(d);
        for (const a of ["x", "y", "z"]) {
          const v = axisVec(a), k = M.dot(d, v);
          if (L > 1e-6 && Math.sqrt(Math.max(0, L * L - k * k)) < L * 0.052) {
            target = M.add(drag.grab, M.mul(v, snapLen(k))); label = t("snap_axis").replace("{a}", a.toUpperCase()); kind = a;
            setSegs(inferLine, [...M.add(drag.grab, M.mul(v, -1e5)), ...M.add(drag.grab, M.mul(v, 1e5))]); inferLine.material.color.setHex(SNAP_COLORS[a] ?? SNAP_COLORS.axis);
            break;
          }
        }
      }
      showSnap({ ...s, p: target, kind }, label + ": " + len(M.len(M.sub(target, drag.grab))));
    }
    moveBy(M.sub(target, drag.grab));
  }
  function moveBy(delta) {
    if (mode === "object") for (const o0 of drag.starts) {
      const o = objById(o0.id);
      o.pos = M.add(o0.pos, delta).map(r4);
      stale(o.id);
      place(items.get(o.id).group, o);
    } else applyDelta(drag.starts, new THREE.Matrix4().makeTranslation(...delta), false);
    drag.moved = M.len(delta) > 1e-9;
    if (drag.moved) drag.dir = M.norm(delta);
    // the way it goes: a line from the base point, its length and its three parts
    setSegs(guide, drag.moved ? [...drag.grab, ...M.add(drag.grab, delta)] : []); guide.visible = drag.moved;
    showLabel(drag.moved ? M.add(drag.grab, M.mul(delta, 0.5)) : null, len(M.len(delta)) + "  (Δx " + len(delta[0]) + " · Δy " + len(delta[1]) + " · Δz " + len(delta[2]) + ")");
    drawSelection();
    emit("value", { kind: "move", value: M.len(delta) });
    emit("live", scene);
  }
  // a label on the view, at a point of the model (moving, turning, scaling); null: none
  let labelAt = null;
  function showLabel(p, text) {
    labelAt = p; mlabel.hidden = !p;
    if (p) { mlabel.textContent = text; placeLabels(); }
    invalidate();
  }

  // ---------- turning and scaling by reference points ----------
  // Döndür: a centre, a first direction from it, then the turn (a protractor, the angle shown; 15 deg
  // steps, or onto a corner of the model; an angle typed). The axis: X, Y, Z, else the one the view
  // looks along most (from above: upright). Ölçekle: a fixed point, a first point (its distance the
  // reference length), then the new length (onto a corner, or in grid steps; a length typed); with X,
  // Y or Z the scale is along that axis only.
  let xf = null;
  function xfAxis() {
    if (axisLock) return axisVec(axisLock);
    const look = camera.getWorldDirection(new THREE.Vector3()).toArray();
    if (Math.abs(look[2]) > 0.5) return [0, 0, 1];
    return Math.abs(look[0]) > Math.abs(look[1]) ? [1, 0, 0] : [0, 1, 0];
  }
  // the pointer's point: a corner, an edge, a middle of the model (not of what is being turned), else
  // on the plane through c square to n (a turn's plane, or facing the view for a scale)
  function xfPoint(c, n) {
    const s0 = snapPoint(xf && xf.ids ? xf.ids : new Set());
    const flat = (p) => (c && n ? M.sub(p, M.mul(n, M.dot(M.sub(p, c), n))) : p);
    if (s0 && s0.kind !== "grid") return { p: flat(s0.p), raw: s0.p, snap: s0 };
    if (c && n) { const q = new THREE.Vector3(); if (onPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(V(n), V(c)), q)) return { p: q.toArray(), raw: q.toArray(), snap: null }; }
    return s0 ? { p: s0.p, raw: s0.p, snap: s0 } : null;
  }
  const viewNormal = () => camera.getWorldDirection(new THREE.Vector3()).negate().toArray();
  function xfClear() {
    xf = null; setSegs(sketch, []); setSegs(inferLine, []); guide.visible = false; showLabel(null); showSnap(null);
    emit("status", { hint: tool }); invalidate();
  }
  function xfCancel() { if (!xf) return false; const b = xf.before; xfClear(); emit("value", { text: "" }); if (b) restore(b); return true; }
  // a circle round c square to n, radius r (a protractor's rim)
  function rimSegs(c, n, r) {
    const [u, w] = M.basis(n), out = [], N = 64;
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI, b = ((i + 1) / N) * 2 * Math.PI; out.push(...M.add(c, M.add(M.mul(u, r * Math.cos(a)), M.mul(w, r * Math.sin(a)))), ...M.add(c, M.add(M.mul(u, r * Math.cos(b)), M.mul(w, r * Math.sin(b))))); }
    return out;
  }
  const signedAngle = (a, b, n) => Math.atan2(M.dot(M.cross(a, b), n), M.dot(a, b)) * 180 / Math.PI;
  const turnAbout = (c, n, deg) => new THREE.Matrix4().makeTranslation(...c).multiply(new THREE.Matrix4().makeRotationAxis(V(n), deg * Math.PI / 180)).multiply(new THREE.Matrix4().makeTranslation(...M.mul(c, -1)));
  function scaleAbout(b, f, axis) {
    const k = axis ? axis.map(x => (Math.abs(x) > 0.5 ? f : 1)) : [f, f, f];
    return new THREE.Matrix4().makeTranslation(...b).multiply(new THREE.Matrix4().makeScale(...k)).multiply(new THREE.Matrix4().makeTranslation(...M.mul(b, -1)));
  }
  function xfClick() {
    if (!xf) {
      const q = xfPoint();
      if (!q || !freeSel()) return;
      // a scale's fixed point picked looking straight down lands on the top: it goes to the selection's foot, so
      // that the thing grows up from where it stands, not into the ground
      if (tool === "scale" && Math.abs(viewNormal()[2]) > 0.9) { const pts = selectedWorldPoints(); if (pts.length) q.p = [q.p[0], q.p[1], M.minOf(pts.map(p => p[2]))]; }
      xf = { kind: tool, stage: 1, c: q.p, n: tool === "rotate" ? xfAxis() : null };
      emit("status", { hint: tool + "2" }); xfHover();
      return;
    }
    if (xf.stage === 1) {
      const q = xfPoint(xf.c, xf.n || viewNormal());
      if (!q || M.len(M.sub(q.p, xf.c)) < 1e-6) return;
      const objs = mode === "object" ? selAll() : selObjects();
      Object.assign(xf, { stage: 2, ref: q.p, axis: xf.kind === "scale" && axisLock ? axisVec(axisLock) : null, before: snapshot(), starts: objs.map(SC.cloneObject), ids: new Set(objs.map(o => o.id)), value: null });
      if (xf.kind === "scale") { const v = M.sub(xf.ref, xf.c); xf.L0 = xf.axis ? M.dot(v, xf.axis) : M.len(v); if (Math.abs(xf.L0) < 1e-6) { xf.stage = 1; return; } }
      emit("status", { hint: tool + "3" }); xfHover();
      return;
    }
    xfDone();
  }
  function xfDone() {
    const b = xf.before, moved = xf.value != null && Math.abs(xf.kind === "rotate" ? xf.value : xf.value - 1) > 1e-9, scaling = xf.kind === "scale";
    xfClear();
    if (!b) return;
    if (!moved) { restore(b); return; }
    endDelta(b, scaling);
  }
  // the turn or the scale under the pointer (or a value typed): applied to the selection as it was
  function xfApply(v) {
    xf.value = v;
    applyDelta(xf.starts, xf.kind === "rotate" ? turnAbout(xf.c, xf.n, v) : scaleAbout(xf.c, v, xf.axis), xf.kind === "scale");
  }
  function xfHover() {
    if (!xf) { const q = xfPoint(); showSnap(q && (q.snap || { p: q.p, kind: "grid" })); return; }
    const q = xfPoint(xf.c, xf.n || viewNormal());
    if (!q) return;
    showSnap(q.snap ? { ...q.snap, p: q.raw } : null);
    if (xf.kind === "rotate") {
      const r = Math.max(M.len(M.sub(xf.stage === 1 ? q.p : xf.ref, xf.c)), 1);
      if (xf.stage === 1) {
        setSegs(sketch, [...rimSegs(xf.c, xf.n, r), ...xf.c, ...q.p]);
        showLabel(q.p, t("rot_ref"));
        return;
      }
      const v0 = M.sub(xf.ref, xf.c), v1 = M.sub(q.p, xf.c);
      if (M.len(v1) < 1e-6) return;
      let deg = signedAngle(v0, v1, xf.n);
      if (!q.snap && snapOn && !altDown) deg = Math.round(deg / 15) * 15;
      const tip = M.add(xf.c, M.mul(V(M.norm(v0)).applyAxisAngle(V(xf.n), deg * Math.PI / 180).toArray(), r));
      setSegs(sketch, [...rimSegs(xf.c, xf.n, r), ...xf.c, ...M.add(xf.c, M.mul(M.norm(v0), r)), ...xf.c, ...tip]);
      xfApply(deg);
      showLabel(tip, U.show(deg, "cm", opts.ui, 1) + "°");
      return;
    }
    // scale
    if (xf.stage === 1) {
      setSegs(sketch, [...xf.c, ...q.p]);
      showLabel(M.mul(M.add(xf.c, q.p), 0.5), t("sc_ref") + ": " + len(M.len(M.sub(q.p, xf.c))));
      return;
    }
    const v = M.sub(q.raw, xf.c), dir = xf.axis || M.norm(M.sub(xf.ref, xf.c));
    let L = M.dot(v, dir);
    if (!q.snap) L = snapLen(L);
    const f = L / xf.L0;
    if (!Number.isFinite(f) || Math.abs(f) < 1e-4) return;
    setSegs(sketch, [...xf.c, ...M.add(xf.c, M.mul(dir, L))]);
    xfApply(f);
    showLabel(M.add(xf.c, M.mul(dir, L)), len(Math.abs(L)) + "  ×" + U.show(f, "cm", opts.ui, 3));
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
    measure.cur = b; measured = [a, b];
    mlabel.hidden = false;
    mlabel.textContent = t("measure_d").replace("{d}", len(M.len(M.sub(b, a))));
    invalidate();
  }
  // grid line names in their bubbles, at the line's drawn end; at its other end where the house stands before that
  // one (or a cut takes it away), and nowhere when neither is to be seen. In a front or side view only the lines that run into it (the others
  // lie along the ground, all in one place); an upright cut has its own bubbles under the building
  const axisTags = [];
  function housePart(o) { return (o.kind === "wall" || o.kind === "slab" || o.kind === "roof") && shown(o) && phaseOf(o) <= phase && !!o.mesh; }
  function placeAxisTags() {
    const look = camera.getWorldDirection(new THREE.Vector3()), flat = camera.isOrthographicCamera, down = flat && look.z < -0.99, upright = flat && Math.abs(look.z) < 1e-3;
    const cutUp = upright && section && Math.abs(section.n[2]) < 1e-6 && !!secSvg.firstChild;
    const named = cutUp ? [] : (scene.guides || []).filter(g => g.name && g.end && (!upright || Math.abs(g.d[0] * look.x + g.d[1] * look.y) > 0.7));
    const boxes = down || !named.length ? [] : scene.objects.filter(housePart).map(o => boxOf(o.id)).filter(Boolean), L = [look.x, look.y, look.z];
    // is a part of the house between the eye and q? (a part the cut takes away is not)
    const behind = (q) => {
      const from = flat ? M.add(q, M.mul(L, -1e5)) : camera.position.toArray(), d = M.sub(q, from);
      return boxes.some(b => {
        let t0 = 0, t1 = 1;
        for (let k = 0; k < 3; k++) {
          if (Math.abs(d[k]) < 1e-9) { if (from[k] < b.lo[k] || from[k] > b.hi[k]) return false; continue; }
          const u = (b.lo[k] - from[k]) / d[k], w = (b.hi[k] - from[k]) / d[k];
          t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); if (t0 >= t1) return false;
        }
        return !section || M.dot(section.n, M.sub(M.add(from, M.mul(d, (t0 + t1) / 2)), section.p)) <= 0;
      });
    };
    while (axisTags.length < named.length) { const d = document.createElement("div"); d.className = "c3-axistag"; el.appendChild(d); axisTags.push(d); }
    axisTags.forEach((d, i) => {
      const g = named[i];
      if (!g) { d.hidden = true; return; }
      const at = down ? g.end : [g.end, g.p].find(q => !(section && M.dot(section.n, M.sub(q, section.p)) > 0) && !behind(q)), s = toScreen(at || g.end);
      d.hidden = !at || s.z >= 1; d.textContent = g.name; d.style.left = s.x + "px"; d.style.top = s.y + "px";
    });
  }
  const roomTags = [];
  // how wide a text of a label is (the label's own font, bold for the name)
  const tagPen = document.createElement("canvas").getContext("2d"), tagWidths = new Map();
  function tagWide(s, bold) {
    const k = (bold ? "b" : "") + s;
    if (!tagWidths.has(k)) { if (tagWidths.size > 500) tagWidths.clear(); tagPen.font = `${bold ? 600 : 400} 11px system-ui, sans-serif`; tagWidths.set(k, tagPen.measureText(s).width); }
    return tagWidths.get(k);
  }
  // on a plan a room's label stands at its freest spot, clear of the furniture (P2.labelSpot), kept until it changes
  const spotCache = new Map();
  function roomSpot(o) {
    const st = SC.storeyOf(scene, o), b = M.bounds(worldV(o.id)), boxes = [];
    for (const f of scene.objects) {
      if (f.kind !== "furniture" || !shown(f) || !f.mesh.v.length || (st && SC.storeyOf(scene, f) !== st)) continue;
      const q = boxOf(f.id); if (!q || q.hi[0] < b.lo[0] || q.lo[0] > b.hi[0] || q.hi[1] < b.lo[1] || q.lo[1] > b.hi[1] || q.lo[2] > b.lo[2] + 200) continue;
      boxes.push([q.lo[0], q.lo[1], q.hi[0], q.hi[1]]);
    }
    const key = o.mesh.v.length + ":" + b.lo.concat(b.hi).map(Math.round).join() + ":" + boxes.map(x => x.map(Math.round).join()).join(";");
    const had = spotCache.get(o.id); if (had && had.key === key) return had;
    let loops = []; try { loops = roomLoops(o); } catch { loops = []; }
    const r = { key, ...P2.labelSpot(loops, boxes) }; spotCache.set(o.id, r); return r;
  }
  function placeRoomTags() {
    const tags = [], cutTags = [];
    const rooms = scene.objects.filter(o => o.kind === "room" && shown(o) && o.mesh.f.length);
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
      // cut from above (a plan, a level section): the storey the cut runs through
      const cutSt = section && section.n[2] > 0.99 ? storeysUp().find(x => section.p[2] >= levelOf(x) - 1 && section.p[2] < levelOf(x) + heightOf(x)) : null;
      // from outside, with nothing cut, the walls hide the rooms: no labels on the facade
      const show = here ? st === here : cutSt ? st === cutSt && big : !!section && big && (!st || st === storeysUp().find(x => scene.objects.some(r => r.kind === "room" && SC.storeyOf(scene, r) === x)));
      if (section && Math.abs(section.n[2]) < 1e-6) {
        // on a section: rooms the plane cuts, their name and clear height, half way up
        const n = section.n, d0 = M.dot(n, section.p), ds = W.map(q => M.dot(n, q) - d0);
        const cut = M.minOf(ds) < 0 && M.maxOf(ds) > 0, c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, 0], dc = M.dot(n, c) - d0;
        const stR = SC.storeyOf(scene, o), fl = stR ? finishedLevel(stR) : b.lo[2], above = stR ? slabAt(levelOf(stR) + heightOf(stR)) : [];
        const ceil = above.length ? Math.min(...above.map(sl => M.bounds(worldV(sl.id)).lo[2])) - (scene.objects.some(x => x.kind === "layer" && x.part === "plaster" && x.parent === o.id) ? CEIL[1] : 0) : null;
        const q = toScreen([c[0] - n[0] * dc, c[1] - n[1] * dc, fl + (ceil != null ? (ceil - fl) / 2 : 120)]);
        const tall = ceil != null ? Math.abs(toScreen([c[0], c[1], fl]).y - toScreen([c[0], c[1], ceil]).y) : 99;
        d.hidden = q.z >= 1 || !cut || phaseOf(o) > phase || !shown(o) || tall < 48;
        const nm = o.name.replace(/[&<>]/g, ""), hText = ceil != null ? `h = ${U.show(ceil - fl, "m", opts.ui, 2)} m` : "";
        d.innerHTML = `<b>${nm}</b>${hText ? `<span>${hText}</span>` : ""}`;
        d.style.left = q.x + "px"; d.style.top = q.y + "px";
        if (!d.hidden) cutTags.push({ d, x: q.x, y: q.y, w: Math.max(tagWide(nm, true), tagWide(hText)) + 12, h: hText ? 32 : 18, area: a });
        return;
      }
      d.hidden = s.z >= 1 || !insideOf(o) || !show || phaseOf(o) > phase;
      if (d.hidden) return;
      const name = o.name.replace(/[&<>]/g, ""), size = `${U.show(a / 1e4, "cm", opts.ui, 2)} m²`;
      // seen from straight above: at the room's freest spot, with the room (or that free space) as what the label has
      let room = planCut ? { w: Math.abs(hi.x - lo.x), h: Math.abs(hi.y - lo.y) } : null, at = s;
      if (planCut) { const sp = roomSpot(o); if (sp.r > 0) { at = toScreen([sp.p[0], sp.p[1], b.lo[2] + 5]); const px = sp.r / pxWorld(); room = { w: Math.max(room.w * 0.6, px * 2.4), h: Math.max(px * 2, Math.min(room.h, 34)) }; } }
      tags.push({ d, name, size, x: at.x, y: at.y, area: a, room, plan: planCut, full: { w: Math.max(tagWide(name, true), tagWide(size)) + 12, h: 32 }, short: { w: tagWide(name, true) + 12, h: 18 } });
    });
    // on a section two rooms cut side by side (a hall and a wc behind it) may put their names in one place: the bigger
    // room keeps its label, one that would lie over a label kept is left out
    const kept = [];
    for (const t of cutTags.sort((a, b) => b.area - a.area)) {
      if (kept.some(k => Math.abs(k.x - t.x) * 2 < k.w + t.w + 4 && Math.abs(k.y - t.y) * 2 < k.h + t.h + 2)) { t.d.hidden = true; continue; }
      kept.push(t);
    }
    // the bigger rooms first: name and area, the name alone, or nothing where neither fits
    // (on a plan every room keeps its name: where the label does not fit, smaller, down to 8 px)
    PP.fitTags(tags).forEach((how, i) => {
      const { d, name, size, x, y, plan, room } = tags[i];
      const small = !how && plan && room && room.w > 18;
      d.hidden = !how && !small; if (d.hidden) return;
      d.innerHTML = `<b>${name}</b>${how === "full" || (small && room.h > 26) ? `<span>${size}</span>` : ""}`;
      d.style.fontSize = small ? Math.max(8, Math.min(10, 11 * (room.w - 4) / (tagWide(name, true) + 12))) + "px" : "";
      d.style.left = x + "px"; d.style.top = y + "px";
    });
  }
  // ---------- what a section drawing says on its own ----------
  // With an upright section: level marks (structural and finished floors, landings, eaves, ridge, the
  // ground beside the building), a dimension chain between them, the grid lines cut with their bubbles,
  // the stairs' rule (risers x riser / going) and a title. Room names stand mid-height in each room cut.
  const secSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  secSvg.setAttribute("class", "c3-secnotes"); el.appendChild(secSvg);
  const fmtLevel = (cm) => { const v = Math.round(cm) / 100, a = Math.abs(v).toFixed(2); return (Math.abs(v) < 0.005 ? "±" : v > 0 ? "+" : "−") + (opts.ui === "en" ? a : a.replace(".", ",")); };
  const fmtNum = (x, d = 2) => { const a = x.toFixed(d); return opts.ui === "en" ? a : a.replace(".", ","); };
  function sectionFacts() {
    if (!section || Math.abs(section.n[2]) > 1e-6) return null;
    const n = section.n, d0 = M.dot(n, section.p), h = M.norm([-n[1], n[0], 0]), at = (s2, z) => [h[0] * s2 + n[0] * d0, h[1] * s2 + n[1] * d0, z];
    // the building: what is built and cut (or close behind)
    const built = scene.objects.filter(o => ["column", "wall", "slab", "beam", "roof", "foundation"].includes(o.kind) && (o.kind === "foundation" || SC.storeyOf(scene, o)) && shown(o) && o.mesh.v.length && phaseOf(o) <= phase);
    if (!built.length) return null;
    const pts = built.flatMap(o => worldV(o.id)), ss = pts.map(q => M.dot(q, h)), zs = pts.map(q => q[2]);
    const s0 = M.minOf(ss), s1 = M.maxOf(ss), zLo = M.minOf(zs), zHi = M.maxOf(zs);
    const levels = [], add = (z, label, kind) => { if (!levels.some(l => Math.abs(l.z - z) < 1 && l.label === label)) levels.push({ z, label, kind }); };
    for (const st of storeysUp()) {
      const E = levelOf(st), fin = finishedLevel(st);
      if (fin !== E) { add(fin, (opts.ui === "en" ? "fin. " : "İ.K. ") + fmtLevel(fin), "fin"); add(E, (opts.ui === "en" ? "str. " : "K.K. ") + fmtLevel(E), "str"); } else add(E, fmtLevel(E), "fin");
    }
    for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && shown(x))) {
      const st = SC.storeyOf(scene, o), fp = R.stairPlan(o.recipe.params).footprint.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(SC.matrixOf(o)); return [v.x, v.y]; });
      const ds = fp.map(q => n[0] * q[0] + n[1] * q[1] - d0);
      if (Math.min(...ds) > 0 || Math.max(...ds) < 0) continue;
      const { treads, sp } = stairTreads(o), land = treads.find(x => x.landing), fin = scene.objects.some(x => x.kind === "layer" && x.part === "tread" && x.parent === o.id) ? FLOOR_UP : 0;
      if (land) add(levelOf(st) + land.z + fin, fmtLevel(levelOf(st) + land.z + fin), "land");
      o._secRule = `${sp.n} × ${fmtNum(sp.r, 1)} / ${fmtNum(sp.g, 0)}`;
    }
    for (const r of scene.objects.filter(x => x.kind === "roof" && shown(x) && phaseOf(x) <= phase && x.mesh.v.length)) {
      const b = M.bounds(worldV(r.id)); add(b.hi[2], fmtLevel(b.hi[2]), "ridge");
      const st = SC.storeyOf(scene, r); if (st) add(levelOf(st) + heightOf(st), fmtLevel(levelOf(st) + heightOf(st)), "eave");
    }
    // the ground on each side, just outside the building
    const terr = [...items].filter(([id, it]) => objById(id)?.kind === "terrain" && it.group.visible).map(([, it]) => it.mesh), ray = new THREE.Raycaster(), ground = [];
    for (const sx of [s0 - 200, s1 + 200]) {
      ray.set(V(at(sx, zHi + 500)), new THREE.Vector3(0, 0, -1)); ray.far = 5000;
      const hit = terr.length ? ray.intersectObjects(terr, false)[0] : null;
      if (hit) { ground.push({ s: sx, z: hit.point.z }); add(hit.point.z, fmtLevel(hit.point.z), "ground"); }
    }
    const fnd = scene.objects.filter(o => o.kind === "foundation" && shown(o) && o.mesh.v.length && phaseOf(o) <= phase);
    if (fnd.length) add(Math.min(...fnd.map(o => M.bounds(worldV(o.id)).lo[2])), fmtLevel(Math.min(...fnd.map(o => M.bounds(worldV(o.id)).lo[2]))), "found");
    // grid lines crossing the cut
    const axes = [];
    for (const g of scene.guides || []) {
      if (!g.name || !g.p || !g.d) continue;
      const ga = g.p, gb = [g.p[0] + g.d[0] * 100, g.p[1] + g.d[1] * 100];
      const da = n[0] * ga[0] + n[1] * ga[1] - d0, db = n[0] * gb[0] + n[1] * gb[1] - d0;
      if (Math.abs(da - db) < 1e-6) continue;
      const t2 = da / (da - db), q = [ga[0] + (gb[0] - ga[0]) * t2, ga[1] + (gb[1] - ga[1]) * t2];
      axes.push({ name: g.name, s: q[0] * h[0] + q[1] * h[1] });
    }
    // no named grid lines: the column lines of the lowest storey, numbered across x, lettered across y
    if (!axes.length) {
      const cols = columnsOf(storeysUp()[0] || null), lines = gridLines(cols);
      const xs = [...new Set(lines.filter(([a, b]) => Math.abs(a[0] - b[0]) < 2).map(([a]) => Math.round(a[0])))].sort((a, b) => a - b);
      const ys = [...new Set(lines.filter(([a, b]) => Math.abs(a[1] - b[1]) < 2).map(([a]) => Math.round(a[1])))].sort((a, b) => a - b);
      // a line x = c crosses the cut where the cut is not parallel to it
      xs.forEach((x, i) => { if (Math.abs(n[1]) > 1e-6) { const y = (d0 - n[0] * x) / n[1]; axes.push({ name: String(i + 1), s: x * h[0] + y * h[1] }); } });
      ys.forEach((y, i) => { if (Math.abs(n[0]) > 1e-6) { const x = (d0 - n[1] * y) / n[0]; axes.push({ name: String.fromCharCode(65 + i), s: x * h[0] + y * h[1] }); } });
    }
    return { n, d0, h, at, s0, s1, zLo, zHi, levels: levels.sort((a, b) => a.z - b.z), axes, ground };
  }
  // The title under a cut: the project's own section standing there (the same line, looked at the same way) by its
  // letter, as on its sheet; another cut of a project that has some, no letter; else A-A
  function sectionName() {
    const own = Array.isArray(scene.doc?.sections) ? scene.doc.sections.filter(x => x && Array.isArray(x.p) && Array.isArray(x.n)) : [], en = opts.ui === "en", { n, p } = section;
    const here = own.find(x => { const L = Math.hypot(x.n[0], x.n[1]) || 1, u = [x.n[0] / L, x.n[1] / L]; return u[0] * n[0] + u[1] * n[1] > 0.9995 && Math.abs((p[0] - x.p[0]) * u[0] + (p[1] - x.p[1]) * u[1]) < 1; }), k = here ? String(here.name || "A") : own.length ? "" : "A";
    return !k ? (en ? "SECTION" : "KESİT") : en ? `SECTION ${k}-${k}` : `${k}-${k} KESİTİ`;
  }
  function placeSectionNotes() {
    const F = sectionFacts();
    const r = renderer.domElement.getBoundingClientRect();
    secSvg.setAttribute("width", r.width); secSvg.setAttribute("height", r.height);
    // a drawing's notes: in a straight (orthographic) view only
    if (!F || !camera.isOrthographicCamera) { secSvg.innerHTML = ""; return; }
    const P = (s2, z) => toScreen(F.at(s2, z)), A = P(F.s0, 0), B = P(F.s1, 0);
    // the side that is left on screen
    const [sl, sr] = A.x <= B.x ? [F.s0, F.s1] : [F.s1, F.s0], esc2 = (x) => String(x).replace(/[&<>"]/g, "");
    const px = Math.abs(P(0, 0).y - P(0, 100).y) / 100;    // pixels per cm on screen
    if (px < 0.06) { secSvg.innerHTML = ""; return; }
    const out = [];
    const L = P(sl, 0).x - 46, Rx = P(sr, 0).x + 96;
    // level marks on the left; every level once
    let lastY = Infinity;
    for (const lv of F.levels.filter(l => l.kind !== "ground")) {
      const y = P(sl, lv.z).y; if (Math.abs(y - lastY) < 11 && lv.kind === "str") continue;
      const small = lv.kind === "str";
      const tx = L + 22;
      out.push(`<g class="lv ${lv.kind}"><path d="M${tx - 5} ${y - 7}L${tx + 5} ${y - 7}L${tx} ${y}Z"/><line x1="${L - 40}" y1="${y}" x2="${L + 30}" y2="${y}"/><text x="${L - 40}" y="${y + (small ? 11 : -4)}"${small ? ' class="sm"' : ""}>${esc2(lv.label)}</text></g>`);
      lastY = y;
    }
    // the ground beside the building, where it is
    for (const g of F.ground) {
      const q = P(g.s, g.z), lab = F.levels.find(l => l.kind === "ground" && Math.abs(l.z - g.z) < 0.5);
      out.push(`<g class="lv ground"><path d="M${q.x - 5} ${q.y - 7}L${q.x + 5} ${q.y - 7}L${q.x} ${q.y}Z"/><text x="${q.x}" y="${q.y - 10}" text-anchor="middle">${esc2(lab ? lab.label : fmtLevel(g.z))}</text></g>`);
    }
    // a dimension chain on the right between the main levels
    const chain = F.levels.filter(l => l.kind !== "str").map(l => l.z).filter((z, i, a) => i === 0 || z - a[i - 1] > 4);
    if (chain.length > 1) {
      const ys = chain.map(z => P(sr, z).y);
      out.push(`<line class="dim" x1="${Rx}" y1="${ys[0]}" x2="${Rx}" y2="${ys.at(-1)}"/>`);
      ys.forEach(y => out.push(`<line class="dim" x1="${Rx - 5}" y1="${y + 5}" x2="${Rx + 5}" y2="${y - 5}"/><line class="dim" x1="${Rx - 8}" y1="${y}" x2="${Rx + 8}" y2="${y}"/>`));
      for (let i = 1; i < chain.length; i++) { const d = Math.round(chain[i] - chain[i - 1]), y = (ys[i] + ys[i - 1]) / 2; if (Math.abs(ys[i] - ys[i - 1]) > 14) out.push(`<text class="dimt" x="${Rx + 6}" y="${y}" transform="rotate(-90 ${Rx + 6} ${y})" text-anchor="middle">${d}</text>`); }
    }
    // grid lines cut, with their bubbles under the building
    const zb = F.zLo - 40 / px, zt = F.zHi + 20 / px;
    for (const ax of F.axes) {
      const a2 = P(ax.s, zb), b2 = P(ax.s, zt);
      out.push(`<line class="axis" x1="${a2.x}" y1="${a2.y}" x2="${b2.x}" y2="${b2.y}"/><circle class="axb" cx="${a2.x}" cy="${a2.y + 12}" r="11"/><text class="axt" x="${a2.x}" y="${a2.y + 16}" text-anchor="middle">${esc2(ax.name)}</text>`);
    }
    // the stairs' rule
    for (const o of scene.objects.filter(x => x._secRule)) {
      const st = SC.storeyOf(scene, o), fp = R.stairPlan(o.recipe.params).footprint.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(SC.matrixOf(o)); return v.x * F.h[0] + v.y * F.h[1]; });
      const q = P((Math.min(...fp) + Math.max(...fp)) / 2, levelOf(st) + heightOf(st) * 0.82);
      out.push(`<text class="rule" x="${q.x}" y="${q.y}" text-anchor="middle">${esc2(o._secRule)}</text>`);
      delete o._secRule;
    }
    // the title
    const yb = P(0, F.zLo).y + 40 + 24 + 22, xm = (P(sl, 0).x + P(sr, 0).x) / 2;
    out.push(`<text class="title" x="${xm}" y="${yb}" text-anchor="middle">${esc2(sectionName())}</text><line class="tl" x1="${xm - 60}" y1="${yb + 5}" x2="${xm + 60}" y2="${yb + 5}"/>`);
    secSvg.innerHTML = out.join("");
  }
  function placeLabels() {
    placeRoomTags();
    placeSectionNotes();
    placeAxisTags();
    placeGapLabels();
    if (labelAt && !mlabel.hidden) { const q = toScreen(labelAt); mlabel.style.left = q.x + "px"; mlabel.style.top = q.y + "px"; return; }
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
    if (placingOpening()) return wantGap(U.parseLength(tx, scene.unit));
    // a turn or a scale under way: an angle (degrees), a new length
    if (xf && xf.stage === 2) {
      if (xf.kind === "rotate") { const deg = U.parseNumber(tx); if (deg == null) return "bad"; xfApply(deg); xfDone(); return ""; }
      const L = U.parseLength(tx, scene.unit); if (L == null || L === 0) return "bad";
      xfApply(L / Math.abs(xf.L0)); xfDone(); return "";
    }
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
    // a section on: its position (as the section bar shows it); none: a level cut that high
    if (tool === "section") { const z = U.parseLength(tx, scene.unit); if (z == null) return "bad"; if (section && !planCut) setSectionPos(z); else setSection([0, 0, 1], [0, 0, baseZ() + z]); return ""; }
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
        // along a locked axis: to the side the thing is shown going
        const ax = axisLock && axisVec(axisLock), side = ax && drag.dir && M.dot(drag.dir, ax) < 0 ? -1 : 1;
        const delta = nums.length === 3 ? nums : M.mul(ax ? M.mul(ax, side) : drag.dir || lastDir, nums[0]);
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
      if (L == null || deg == null || Math.abs(L) > SC.FAR) return "bad";
      const a = deg * Math.PI / 180, pl = drawing.plane, last = drawing.pts[drawing.pts.length - 1], [la, lb] = toPlane(pl, last);
      const p = fromPlane(pl, [la + L * Math.cos(a), lb + L * Math.sin(a)]);
      drawing.pts.push(p); drawing.cur = p; hold(M.sub(p, last), L); widenTo(p); drawMove();
      return "";
    }
    // "5x4", "5 × 4", "5*4": a rectangle's sides, as well as "5; 4"
    const byX = /^\s*([^x×*]+?)\s*[x×*]\s*([^x×*]+?)\s*$/i.exec(tx);
    const nums = byX ? [U.parseLength(byX[1], scene.unit), U.parseLength(byX[2], scene.unit)] : U.parseLengths(tx, scene.unit);
    if (!nums || !nums.length || nums.some(x => x == null || Math.abs(x) > SC.FAR)) return "bad";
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
    if (drawing.make === "axis" && pts.length === 2) { const ab = pts.slice(); stopDrawing(); addAxis(ab[0], ab[1]); widenTo(p); return ""; }
    hold(M.sub(p, last), nums.length === 2 ? Math.hypot(nums[0], nums[1]) : nums[0]); widenTo(p); drawMove();
    return "";
  }
  // After a typed length the line goes on the way it went, shown that long, until the pointer itself moves: the view
  // may have slid under it, and the place it is over now says nothing of where the reader is going
  function hold(d, L) { drawing.held = M.len(d) > 1e-9 ? { dir: M.norm(d), len: Math.max(1, Math.abs(L) || 0), at: { ...pointer } } : null; }
  const axisVec = (a) => { const d = [0, 0, 0]; d["xyz".indexOf(a)] = 1; return d; };
  function moveSelection(delta) {
    if (!freeSel()) return;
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
    if (!freeSel()) return;
    const before = snapshot(), k = "xyz".indexOf(axis);
    // turned about the selection's middle (its parts and guests go round with it): the middle of the things themselves,
    // not of what hangs on them (a stair turns about itself, however far its well beam runs)
    const objs = selAll(), tops = new Set(sel.map(s => s.id)), own = objs.filter(o => tops.has(o.id)), by = own.length && own.every(o => o.mesh.v.length) ? own : objs, b = M.bounds(by.flatMap(o => worldV(o.id)).concat(by.map(o => o.pos)));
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
    if (lockedNo(id)) return;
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
  // -> the copies of the given objects, in their order (but: things in them left out, with their own)
  function copyTree(tops, shift, but = []) {
    const skip = new Set(but.length ? SC.withAll(scene, but.map(o => o.id)) : []), all = SC.withAll(scene, tops.map(o => o.id)).filter(o => !skip.has(o)), map = new Map();
    for (const o of all) map.set(o.id, SC.newId());
    const out = [];
    for (const o of all) {
      const c = SC.cloneObject(o);
      c.id = map.get(o.id);
      // its number is its own, not the copy's (scene.js: DATA_OWN)
      if (c.data) { for (const k of SC.DATA_OWN) delete c.data[k]; if (!Object.keys(c.data).length) delete c.data; }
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
  // a copied guest (a door, a window) whose own storey was not copied goes where its copied host went: a wall
  // pasted on 1. Kat takes its openings there too
  function guestsFollow(made) {
    const own = new Set(made.map(o => o.id));
    for (const n of made) {
      const h = n.host && own.has(n.host) && objById(n.host);
      if (!h || own.has(n.parent)) continue;
      const st = (objById(h.parent) || {}).kind === "storey" ? objById(h.parent) : SC.storeyOf(scene, h);
      if (st && n.parent !== st.id && (!n.parent || (objById(n.parent) || {}).kind === "storey")) n.parent = st.id;
    }
  }
  // what is locked inside the things ids (a locked wall in a storey, a locked window in a wall)
  const lockedIn = (ids) => { const own = new Set(ids); return SC.withAll(scene, ids).filter(o => !own.has(o.id) && o.locked); };
  // sure: asked already. first: what is done to the scene before the things go, in the same step
  function deleteSelection(sure, first) {
    // (a thing that follows the pointer goes back to its place first: one step, and nothing left on the hook)
    if (drag || xf) cancel();
    // (a storey takes what stands on it into account)
    if (mode === "object" && !first && sel.length === 1 && objById(sel[0].id)?.kind === "storey") { api.deleteStorey(sel[0].id, sure); return; }
    if (!sel.length || !freeSel()) return;
    // what is locked in it does not go without a word
    if (mode === "object" && sure !== true) { const n = lockedIn(sel.map(s => s.id).filter(id => !isLocked(objById(id)))).length; if (n && !confirm(t("del_locked").replace("{n}", n))) return; }
    const before = snapshot(), stay = sel.filter(s => isLocked(objById(s.id)));
    if (first) first();
    // a thing goes with its parts and its guests
    if (mode === "object") { const gone = new Set(selAll().map(o => o.id)); scene.objects = scene.objects.filter(o => !gone.has(o.id)); }
    else if (mode === "face") {
      for (const o of selAll()) { o.mesh = M.deleteFaces(o.mesh, sel.filter(s => s.id === o.id).map(s => s.key)); propagate(o); }
      scene.objects = scene.objects.filter(o => o.mesh.f.length);
    } else {
      let opened = 0;
      for (const o of selAll()) {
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
    sel = mode === "object" ? stay : [];
    rebuildAll();
    commit(before);
    emit("select", sel);
  }
  // union / difference / intersection: the first selected object takes the result, the others go
  async function booleanOp(op) {
    if (drag || xf) cancel();
    const objs = selObjects();
    if (objs.length < 2) throw new Error("need");
    if (objs.some(isLocked)) { emit("notice", "locked_all"); return; }
    for (const o of objs) if (!M.isClosed(o.mesh)) throw Object.assign(new Error("open"), { name_: o.name });
    const before = snapshot();
    const res = await boolean(op, objs.map(SC.worldMesh));
    const first = objs[0];
    const got = SC.toLocal(first, res);
    first.mesh = { ...got, v: got.v.map(p => p.map(x => Math.round(x * 1e6) / 1e6)) };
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
  // the host a guest stands in: its own while it is there, else the one around its place
  function rehost(g) {
    const cur = objById(g.host);
    // a hidden wall keeps its windows (they hide with it, and come back with it)
    if (cur && hiddenOf(cur)) return;
    const wallsOnly = g.kind === "window" || g.kind === "door";
    const holds = (h) => {
      if (!h || h === g || !h.mesh.f.length || !KINDS[kindOf(h.kind)].host || hiddenOf(h) || !closedMesh(h.mesh)) return false;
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
    // in a sized wall: to what is next on either side, as it was measured when it was placed
    if (R.isSized(h.recipe)) {
      const w = wallPlan(h), r = PP.runUnder([w], g.pos, 1), xs = g.void.poly.map(q => q[0]), zs = g.void.poly.map(q => q[1]);
      if (r) { const o = PP.gaps(r.run, takenOn(h, r.run, g.pos[2] + M.minOf(zs), g.pos[2] + M.maxOf(zs), g), r.t, (Math.max(...xs) - Math.min(...xs)) / 2), same = M.dot([...r.run.u, 0], u) > 0; return { left: r4(same ? o.a : o.b), right: r4(same ? o.b : o.a), u }; }
    }
    const half = (g.recipe && g.recipe.params && g.recipe.params.width ? g.recipe.params.width : 0) / 2, depth = Math.max(5, g.void.depth);
    // the wall's points in the same plane as the window (a ring's other sides are left out)
    const W = worldV(h.id).filter(p => Math.abs(M.dot(M.sub(p, g.pos), n)) <= depth / 2 + 1), at = M.dot(g.pos, u);
    if (!W.length) return null;
    const ts = W.map(p => M.dot(p, u)), lo = M.minOf(ts), hi = M.maxOf(ts);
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
  // how much over its storey's level the finished floor under a window is (kept when the coats are taken off)
  const windowFloor = (g, h) => Math.max((g.recipe.params && g.recipe.params.floor) || 0, h ? floorUpOn(h) : 0);
  const hostTold = new Set();
  function hostNotice(h, key) { if (hostTold.has(h.id + key)) return; hostTold.add(h.id + key); emit("notice", key); }
  // Every step leaves its hosts cut before it is said ("change", commit): a sized host made again from its sizes (a storey's
  // height, a thickness, a drag, a wall that followed another ...) has its openings again at once, so that what is handed on
  // (the session's save, a file, a lesson's check, the history, the sheets and exchange files) never holds a wall without
  // the holes of its windows. Only when the geometry engine is not loaded yet the cut waits for it (cutReady: those who
  // hand the scene on wait for it too); the engine is loaded with a scene that has guests (load).
  let cutDue = null, dueAll = false, dueHeal = false;
  const cutReady = () => cutDue || Promise.resolve();
  function cutLater(heal) {
    if (heal) dueHeal = true; else dueAll = true;
    if (cutDue) return cutDue;
    const of = scene;
    return cutDue = loadGeometry().then(() => {
      cutDue = null;
      const h = dueHeal, a = dueAll; dueHeal = dueAll = false;
      // (a scene opened meanwhile heals itself when it is opened)
      const healed = h && scene === of && healHosts(), did = a && hostsNow();
      if (healed && !did) { rebuildAll(); emit("healed", scene); invalidate(); }
    }, () => { cutDue = null; dueHeal = dueAll = false; });
  }
  // one host cut for its guests (hosts.js) -> "same" | "cut" | "wait" (the engine is not loaded yet) | "fail". force: even
  // when its list of what was cut says it is cut as it should be, and quietly (a scene being opened: nothing said)
  function cutHost(h, guests, force) {
    if (!h || !h.mesh.f.length) return "same";
    if (!closedMesh(h.mesh)) { if (!force) hostNotice(h, "host_open"); return "fail"; }
    const plan = HO.cutPlan(h, guests);
    if (!force && plan.same) return "same";
    if (plan.engine && !loadedGeometry()) return "wait";
    let r;
    try { r = HO.cutMesh(h, plan); } catch { if (!force) hostNotice(h, "host_fail"); return "fail"; }
    h.mesh = r.mesh; h.cut = r.cut;
    build(h);
    return "cut";
  }
  // the hosts' openings as their guests are now (every step; quiet: the step says the change itself) -> something changed
  function hostsNow(quiet) {
    // walls that meet join first (their solids change), then their openings are cut
    const joined = updateJoins();
    for (const g of scene.objects) if (g.host && g.void) {
      rehost(g);
      // a window's sill is where it stands: its height over the finished floor of its wall's storey (over the
      // storey's level until a floor is laid)
      const h = objById(g.host);
      if (h && g.kind === "window" && g.recipe && g.recipe.params) { const up = windowFloor(g, h); if (up) g.recipe.params.floor = up; g.recipe.params.sill = r4(g.pos[2] - floorOf(h) - up); }
    }
    const guests = HO.guestsByHost(scene), hosts = new Set(guests.keys());
    for (const o of scene.objects) if (o.cut && o.cut.length) hosts.add(o.id);
    let done = false, wait = false;
    for (const hid of hosts) { const r = cutHost(objById(hid), guests.get(hid) || [], false); if (r === "cut") done = true; else if (r === "wait") wait = true; }
    if (wait) cutLater(false);
    if (done || joined) { rebuildAll(); if (!quiet) changed(); }
    return done || joined;
  }
  async function syncHosts() { hostsNow(); await cutReady(); }
  // A scene opened (a file, a stored project, a lesson's step, an undone step): a host whose guest has no hole in it (its
  // list of what was cut leaves the guest out, or a sized host is as its sizes make it, with no opening at all: a scene
  // saved while its walls were being cut again) is cut for its guests. Nothing else is touched: no guest moves to another
  // host, no wall joins anew, a host that is cut as it should be stays as it is. -> something was cut
  function healHosts() {
    let done = false, wait = false;
    for (const [hid, gs] of HO.guestsByHost(scene)) {
      const h = objById(hid);
      if (!h || !h.mesh.f.length || !HO.torn(h, gs)) continue;
      const r = cutHost(h, gs, true);
      if (r === "cut") done = true; else if (r === "wait") wait = true;
    }
    if (wait) cutLater(true);
    return done;
  }
  // the engine, soon, for a scene with openings: its next step is cut at once
  function geometrySoon() {
    if (loadedGeometry() || !scene.objects.some(o => o.host && o.void)) return;
    const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 3000 }) : (f) => setTimeout(f, 200);
    idle(() => loadGeometry().catch(() => { }));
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
    const hole = HO.voidPrism(g, host, 0);
    host.cut = [...(host.cut || []), { guest: g.id, key: HO.meshKey(hole), hole }];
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
    if (!o || !R.isSized(o.recipe) || lockedNo(id)) return;
    if (o.recipe.type === "roof" && changes.form && !R.roofFits(o.recipe.params, changes.form)) { emit("notice", "roof_skew"); emit("select", sel); return; }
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
      // a roof's members (timbers, gutters, downpipes) are made for its new shape
      if (x.kind === "roof" && (before.scene.objects.find(q => q.id === x.id).recipe.params.form === "flat" || scene.objects.some(q => q.kind === "roofpart" && q.parent === x.id))) membersAgain(x);
    }
    rebuildAll(); commit(before); emit("select", sel);
  }

  // The same sizes for several things at once, one step to undo. Twins that are all among them stay twins; those
  // whose other twins are not become a type of their own together.
  function setSizeMany(ids, changes) {
    const all = ids.map(objById).filter(o => o && o.recipe), list = all.filter(o => !isLocked(o));
    if (list.length < all.length) emit("notice", list.length ? "locked_left" : "locked_all");
    if (!list.length) { emit("select", sel); return; }
    const no = list.filter(o => o.kind === "window" || o.kind === "door").map(o => openingRefused(o, changes)).find(Boolean); if (no) { emit("notice", no); emit("select", sel); return; }
    const before = snapshot(), chosen = new Set(list.map(o => o.id)), types = new Map(), was = sel;
    for (const o of list) { const k = o.type || o.id; (types.get(k) || types.set(k, []).get(k)).push(o); }
    for (const [type, os] of types) {
      const split = scene.objects.some(x => x.type === type && x.recipe && !chosen.has(x.id));
      if (R.isSized(os[0].recipe)) {
        const own = split && Object.keys(changes).some(k => R.RECIPES[os[0].recipe.type].perType.includes(k)) ? SC.newId("t") : null;
        for (const o of os) { o.recipe = { type: o.recipe.type, params: { ...o.recipe.params, ...changes } }; o.mesh = R.make(o.recipe); o.cut = []; if (own) o.type = own; }
      } else {
        const key = "lib:" + L.keyOf(os[0].recipe.type, { ...os[0].recipe.params, ...changes }) + (split ? ":" + SC.newId("s") : "");
        for (const o of os) remakeItem(o, { ...o.recipe.params, ...changes }, key);
      }
    }
    sel = was; rebuildAll(); commit(before); emit("select", sel);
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
  // what is drawn on no storey goes onto its first one, g; the plot, the ground and what stands about them do not
  function groundFor(g) {
    for (const o of scene.objects) if (!o.parent && !["parcel", "terrain", "plant", "underlay", "building"].includes(o.kind) && !MK.isScale(o) && !(o.data && o.data.site === true)) o.parent = g.id;
    scene.objects.push(g);
    return g;
  }
  function wrapStorey() {
    if (scene.objects.some(o => o.kind === "storey")) return;
    const before = snapshot(), H = 300, g = groundFor(MK.storeyObj({ name: t("storey_ground"), elevation: 0, height: H }));
    inside = g.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
  }
  function addStorey() {
    const before = snapshot(), name = (i) => (i === 0 ? t("storey_ground") : t("storey_n").replace("{n}", i));
    const H = U.toCm(U.unitOf(scene.unit) === "mm" ? 3000 : U.unitOf(scene.unit) === "cm" ? 300 : 3, scene.unit);
    let storeys = scene.objects.filter(o => o.kind === "storey");
    const mk = (i, z) => MK.storeyObj({ name: name(i), elevation: z, height: H });
    if (!storeys.length) {
      const g = groundFor(mk(0, 0));
      storeys = [g];
    }
    const top = storeys.reduce((a, b) => ((a.elevation || 0) > (b.elevation || 0) ? a : b));
    const st = mk(storeys.length, (top.elevation || 0) + (top.height || H));
    scene.objects.push(st);
    // The roof goes up onto the new storey (as with a copied one). The slab that was under it stays, as the new
    // storey's floor; with none there, the new storey gets one over the storey below (to its walls' outer faces)
    const z = levelOf(st), under = slabAt(z).filter(o => SC.storeyOf(scene, o) === top || !SC.storeyOf(scene, o)), crown = crownOf(top, false).filter(o => o.kind !== "rebar");
    raiseCrown(crown, st, heightOf(st));
    let laid = 0; addStorey.roof = crown.some(o => o.kind === "roof");
    for (const o of under) { o.parent = st.id; if (o.name.startsWith(t("roof_slab"))) o.name = SC.uniqueName(scene.objects.filter(x => x !== o), KINDS.slab[opts.ui === "en" ? "en" : "tr"]); }
    if (!slabAt(z).length && AR.isReady()) { try { const held = scene.objects.some(o => (o.kind === "wall" || o.kind === "beam") && SC.storeyOf(scene, o) === top); for (const q of AR.floorOutline(scene, top.id)) if (held && q.outline.length > 2 && Math.abs(q.area) > 1e4) { scene.objects.push(slabObject(q.outline, st)); laid++; } } catch { /* no walls below */ } }
    addStorey.floor = laid ? "laid" : slabAt(z).length ? "there" : "none";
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
      // (what crowns it: its roof with its members, its roof slab)
      raiseCrown(crownOf(st, true).filter(o => o.kind !== "rebar" && o.parent), st, dh);
      st.height = h;
      regenerating = true;
      for (const o of SC.descendants(scene, st.id)) {
        if (!R.isSized(o.recipe)) continue;
        // a column reaches the storey's top (or the beams under it), wherever its foot is: on a footing under the floor too
        if (o.kind === "column" && o.part !== "landing") { const z1 = o.pos[2] + (o.recipe.params.height || 0), T = (st.elevation || 0) + h0; if (z1 < T - 61 || z1 > T + 1) continue; o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: r4(Math.max(WALL_T, o.recipe.params.height + dh)) } }; o.mesh = R.make(o.recipe); o.cut = []; continue; }
        // a stair climbs floor to floor: it follows the storey's height
        if (o.recipe.type === "stairs" && Math.abs((o.recipe.params.rise || 0) - h0) < 1e-3) { o.recipe = { ...o.recipe, params: { ...o.recipe.params, rise: h } }; o.mesh = R.make(o.recipe); continue; }
        // (up to the slab over it, however thick that is: as far under the storey's top as before)
        const hh = o.recipe.params.height || 0;
        if (!["wall", "room"].includes(o.recipe.type) || hh < top0 - 1e-3 || hh > h0 + 1e-3) continue;
        o.recipe = { ...o.recipe, params: { ...o.recipe.params, height: r4(hh + dh) } };
        o.mesh = R.make(o.recipe); o.cut = [];
      }
      // the storey's beams and roof slab sit at its top: they go up or down with it; walls under them refit
      for (const o of SC.descendants(scene, st.id)) if (o.kind === "beam" && Math.abs(o.pos[2] - ((st.elevation || 0) + h0)) < 1) o.pos = [o.pos[0], o.pos[1], r4(o.pos[2] + dh)];
      for (const o of scene.objects) if ((o.kind === "slab" || o.kind === "roof") && !SC.storeyOf(scene, o) && o.pos[2] > (st.elevation || 0) + 1 && o.pos[2] < (st.elevation || 0) + h0 + 1) o.pos = [o.pos[0], o.pos[1], r4(o.pos[2] + dh)];
      regenerating = false;
      fitWalls(st);
      // the bars standing in its columns are as long as those are now
      if (scene.objects.some(o => o.kind === "rebar" && o.part === "top")) { rebuildAll(); refreshStarterBars(); }
    }
    rebuildAll(); commit(before); emit("select", sel);
  }
  // What crowns the building: the roof with its members and slab, a chimney or a parapet on it, the bars that
  // end or stand out at the top. It goes up with a storey added by a copy, it is never copied: one building,
  // one roof. floor: the copy brings a floor slab of its own, so the slab under the roof goes up too (else it
  // stays, as the new storey's floor)
  function crownOf(top, floor) {
    const z = levelOf(top) + heightOf(top);
    return scene.objects.filter(o => {
      if (o.parent !== top.id && !(o.kind === "roof" && !SC.storeyOf(scene, o))) return false;
      if (o.kind === "rebar" && o.part === "top") return true;
      if (o.kind === "rebar") return Math.abs(o.pos[2] - z) < 1;
      const pts = SC.withAll(scene, [o.id]).flatMap(x => worldV(x.id)); if (!pts.length) return false;
      const b = M.bounds(pts), own = o.mesh.v.length ? M.bounds(worldV(o.id)) : b;
      if (o.kind === "roof") return own.hi[2] > z + 1;
      if (o.kind === "slab" && Math.abs(own.hi[2] - z) < 1) return floor;
      return own.lo[2] > z - 1;
    });
  }
  // a roof's members made again: those of the same name stay the same things (their colour, hidden or not)
  function membersAgain(o) {
    const was = scene.objects.filter(x => x.kind === "roofpart" && x.parent === o.id);
    roofMembers(o);
    for (const x of scene.objects) if (x.kind === "roofpart" && x.parent === o.id) { const w = was.find(y => y.name === x.name); if (w) { x.id = w.id; x.color = w.color; if (w.hidden) x.hidden = true; } }
  }
  // The roof slab under roofs that stand on bare walls or columns: at the top of their storey, over the roof's
  // outline without its eaves, the roof lifted onto it. One step to undo. -> "" or what to tell
  function slabUnder(ids) {
    const roofs = (ids && ids.length ? ids.map(objById) : scene.objects).filter(o => o && o.kind === "roof" && R.isSized(o.recipe));
    if (!roofs.length) return "need_roof";
    const before = snapshot(); let n = 0;
    for (const r of roofs) {
      const st = SC.storeyOf(scene, r); if (!st) continue;
      const top = levelOf(st) + heightOf(st), Mw = SC.matrixOf(r);
      const outline = r.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [r4(v.x), r4(v.y)]; });
      if (!slabCovers(outline, top)) {
        const up = storeysUp().find(x => (x.elevation || 0) > levelOf(st) + 1);
        const rs = slabObject(outline, up || st, WALL_T); rs.pos[2] = r4(top - WALL_T); rs.name = SC.uniqueName(scene.objects, t("roof_slab"));
        if (!up) rs.parent = st.id;
        scene.objects.push(rs); n++;
      }
      if (Math.abs(r.pos[2] - top) > 0.5) { r.pos[2] = r4(top); membersAgain(r); }
    }
    rebuildAll(); commit(before); emit("select", sel);
    return n || roofs.length ? "" : "need_roof";
  }
  // the walls and columns a stair would newly run through with these sizes (their names; nothing changes)
  function stairHits(id, params) {
    const o = objById(id); if (!o || o.kind !== "stairs" || !R.isSized(o.recipe)) return [];
    const list = CL.solids(scene), now = new Set(CL.through(scene, o, list));
    const what = { ...o, recipe: { ...o.recipe, params: { ...o.recipe.params, ...params } } };
    return CL.through(scene, what, list).filter(x => !now.has(x)).map(x => objById(x)?.name).filter(Boolean);
  }
  function roofAgain(ids) { const before = snapshot(); for (const o of ids.map(objById)) if (o && o.kind === "roof") membersAgain(o); rebuildAll(); commit(before); emit("select", sel); }
  // the crown up by dz, onto the storey st. The roof's members are made again: its downpipes reach the ground
  function raiseCrown(list, st, dz) {
    for (const x of SC.withAll(scene, list.map(o => o.id))) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)];
    for (const o of list) {
      if (o.parent) o.parent = st.id;
      const was = scene.objects.filter(x => x.kind === "roofpart" && x.parent === o.id);
      if (o.kind === "roof" && was.some(x => x.part === "downpipe")) membersAgain(o);
    }
  }
  // What only the building's lowest storey has: its foundations, what is laid under its slab, its ground beams
  // (their tops at its floor) and the bars standing on the footings. A copy of it higher up has none of them.
  // (an upper storey that holds a footing or a fill by mistake does not pass it on either)
  function groundWork(st) {
    const E = levelOf(st), low = st === storeysUp()[0];
    return SC.descendants(scene, st.id).filter(o => o.kind === "foundation" || (o.kind === "layer" && UNDER_SLAB.has(o.part))
      || (low && ((o.kind === "rebar" && o.part !== "top") || (o.kind === "beam" && !o.part && o.mesh.v.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - E) < 2))));
  }
  // a column that came down to its footing stands on the slab at z in a copy
  function footUp(c, z) {
    if (c.kind !== "column" || !R.isSized(c.recipe) || c.pos[2] > z - 1) return;
    c.recipe = { ...c.recipe, params: { ...c.recipe.params, height: r4(c.pos[2] + c.recipe.params.height - z) } }; c.mesh = R.make(c.recipe);
    c.pos = [c.pos[0], c.pos[1], r4(z)];
  }
  // The storey to (new, empty or over it only the roof) filled with a copy of st, dz higher; made: the copies. Its
  // stair does not come along under the roof: it is copied under the new storey, where it leads up to it
  function standCopy(st, to, made, bars) {
    const z = levelOf(to), all = SC.withAll(scene, made.map(o => o.id)), below = storeysUp().filter(x => (x.elevation || 0) < z - 1).at(-1), out = { wells: [], rooms: [] };
    for (const c of all) footUp(c, z);
    // (its floor is no ground floor's any more)
    for (const c of all) if (c.kind === "slab" && c.name.startsWith(t("ground_slab"))) c.name = SC.uniqueName(scene.objects.filter(x => x !== c), KINDS.slab[opts.ui === "en" ? "en" : "tr"]);
    if (bars) for (const c of all.filter(x => x.kind === "column" && x.part !== "landing" && x.recipe)) scene.objects.push(starterBars(c, z, SLAB_T, to, null, barsDown(z)));
    if (!below) return out;
    const stairsOn = (s) => scene.objects.filter(o => o.kind === "stairs" && R.isSized(o.recipe) && onStorey(o, s));
    // (the stair of the copied storey; a storey with none: the one that arrives at it)
    const from = [st, storeysUp().filter(x => (x.elevation || 0) < levelOf(st) - 1).at(-1)].find(s => s && s !== to && stairsOn(s).length);
    if (from && from !== below && !stairsOn(below).length && Math.abs(heightOf(from) - heightOf(below)) < 1) {
      const up = stairsOn(from), skip = SC.withAll(scene, up.map(o => o.id)).filter(o => o.kind === "foundation" || o.kind === "rebar");
      const got = copyTree(up, [0, 0, levelOf(below) - levelOf(from)], skip);
      for (const c of got) c.parent = below.id;
      for (const c of SC.withAll(scene, got.map(o => o.id))) footUp(c, levelOf(below));
    }
    out.wells = stairsOn(below); out.rooms = scene.objects.filter(o => o.kind === "room" && (onStorey(o, to) || onStorey(o, below)));
    return out;
  }
  // after the copy: the wells of the stairs that lead up to it, its rooms round them, then the coats of both (in
  // the copy's own step to undo)
  async function wellsOfCopy({ wells, rooms }) {
    if (!wells.length) return;
    const of = scene;
    for (const o of wells) {
      const sw = stairWorld(o), top = o.pos[2] + (o.recipe.params.rise || 0), c = M.mul(sw.footprint.reduce((a, q) => M.add(a, [q[0], q[1], 0]), [0, 0, 0]), 1 / sw.footprint.length);
      const slab = slabAt(top).find(x => { const l = topLoops(x); return l.length && M.inPoly([c[0], c[1]], l[0]) && !l.slice(1).some(h => M.inPoly([c[0], c[1]], h)); });
      if (slab) { const res = await cutWell(o, slab).catch(() => null); if (scene !== of) return; if (res) freeSlab(slab, res); }
    }
    rebuildAll();
    await fitRoomWells(rooms.filter(r => objById(r.id) === r)); if (scene !== of) return;
    rebuildAll(); changed();
    refreshCoats(rooms.map(r => r.id));
  }
  // the storey copied on top of the building (a typical floor): its things as twins of these
  // copyStorey.roof: did a roof go up with it? .base: did foundations stay behind? (said to the reader)
  function copyStorey(id) {
    copyStorey.roof = copyStorey.base = false;
    const st = objById(id);
    if (!st || st.kind !== "storey") return;
    const before = snapshot(), all = storeysUp(), base = groundWork(st), bars = st === all[0] && base.some(o => o.kind === "rebar");
    copyStorey.base = base.some(o => o.kind === "foundation" || o.kind === "layer" || o.kind === "beam");
    // the storey right above is empty (just added): the copy fills it, it does not go on top of it
    const next = all[all.indexOf(st) + 1];
    const floorOfSt = (o) => o.kind === "slab" && o.parent === st.id && o.mesh.v.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - levelOf(st)) < 1;
    const isTop = (x) => x === all[all.length - 1], stairsOfSt = scene.objects.filter(o => o.kind === "stairs" && o.parent === st.id);
    if (next && fillable(next)) {
      // what it has of its own stays (the frame the set-up made: its slab, its columns, their bars); the copy brings the rest
      const has = new Set(scene.objects.filter(o => o.parent === next.id).map(o => o.kind)), own = has.has("slab");
      const crown = isTop(next) ? crownOf(st, own || scene.objects.some(floorOfSt)) : [], roofs = new Set([...crown, ...(isTop(next) ? stairsOfSt : [])]);
      const kids = scene.objects.filter(o => o.parent === st.id && !roofs.has(o) && !base.includes(o) && !(FRAME.has(o.kind) && has.has(o.kind))), dz = (next.elevation || 0) - (st.elevation || 0);
      const made = copyTree(kids, [0, 0, dz], base);
      for (const c of made) c.parent = next.id;
      const todo = standCopy(st, next, made, bars);
      raiseCrown(crown, next, (next.elevation || 0) + (next.height || 300) - (st.elevation || 0) - (st.height || 300));
      copyStorey.roof = crown.some(o => o.kind === "roof"); copyStorey.said = copySaid(st, next, made);
      inside = next.id; sel = [];
      rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
      wellsOfCopy(todo);
      return next;
    }
    const top = all[all.length - 1], z = (top.elevation || 0) + (top.height || 300), dz = z - (st.elevation || 0);
    const crown = crownOf(top, scene.objects.some(floorOfSt));
    // (another storey's own roof, over a part of the building, is not copied either)
    const made = copyTree([st], [0, 0, dz], [...crown, ...base, ...stairsOfSt, ...scene.objects.filter(o => o.kind === "roof")]);
    const c = made[0];
    c.elevation = r4(z); c.height = st.height;
    const todo = standCopy(st, c, scene.objects.filter(o => o.parent === c.id), bars);
    raiseCrown(crown, c, c.height || 300);
    copyStorey.roof = crown.some(o => o.kind === "roof");
    c.name = SC.uniqueName(scene.objects.filter(x => x !== c), t("storey_n").replace("{n}", all.filter(x => (x.elevation || 0) >= 0).length));
    copyStorey.said = copySaid(st, c, scene.objects.filter(o => o.parent === c.id));
    inside = c.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
    wellsOfCopy(todo);
    return c;
  }
  // The storey right above can take the copy when nothing is drawn in it yet: only the frame the set-up made (its
  // slab, its columns and beams, their bars, the layers under them) or nothing at all
  const FRAME = new Set(["slab", "column", "beam", "rebar", "layer", "lintel", "foundation"]);
  const fillable = (st) => !scene.objects.some(o => o.parent === st.id && !FRAME.has(o.kind));
  // where "copy this storey on top" would go -> {id (null: a storey to be made), name, empty, fresh, elevation} | null
  function copyStoreyTarget(id) {
    const st = objById(id); if (!st || st.kind !== "storey") return null;
    const all = storeysUp(), next = all[all.indexOf(st) + 1];
    if (next && fillable(next)) return { id: next.id, name: next.name, empty: true, fresh: false, elevation: levelOf(next) };
    const top = all[all.length - 1], z = levelOf(top) + heightOf(top);
    return { id: null, name: SC.uniqueName(scene.objects, t("storey_n").replace("{n}", all.filter(x => (x.elevation || 0) >= 0).length)), empty: true, fresh: true, elevation: z };
  }
  // what a copy brought, in words: "Zemin Kat → 1. Kat (13 duvar, 4 pencere)"
  function copySaid(from, to, made) {
    const n = new Map(); for (const o of SC.withAll(scene, made.map(x => x.id))) if (["wall", "window", "door", "column", "slab", "room", "stairs", "beam"].includes(o.kind)) n.set(o.kind, (n.get(o.kind) || 0) + 1);
    const L = opts.ui === "en" ? "en" : "tr", what = [...n].map(([k, c]) => c + " " + (L === "en" && c > 1 ? (KINDS[k].en.toLowerCase() + "s").replace(/ss$/, "s") : KINDS[k][L].toLocaleLowerCase(L))).join(", ");
    return t("storey_copied_to").replace("{a}", () => from.name).replace("{b}", () => to.name).replace("{n}", () => what || "0");
  }
  // Things copied (or moved, move: true) into a storey, at the same XY, as high over its floor as they stood over
  // their own; one step to undo -> {n} | an error key
  function copyToStorey(ids, storeyId, { move = false } = {}) {
    const st = objById(storeyId); if (!st || st.kind !== "storey") return "no_such_storey";
    const tops = [...new Set(ids.map(id => topOf(id)?.id || id))].map(objById).filter(o => o && o.kind !== "storey" && !o.host);
    if (!tops.length) return "need_sel";
    if (move) { const n = toStorey(tops.map(o => o.id), st.id); if (n) { inside = st.id; sel = tops.map(o => ({ id: o.id })); emit("inside", inside); emit("select", sel); } return n ? { n } : "nothing_moved"; }
    const before = snapshot(), made = [];
    for (const o of tops) {
      const from = SC.storeyOf(scene, o), dz = from ? levelOf(st) - levelOf(from) : 0;
      const [c] = copyTree([o], [0, 0, dz]);
      if (!o.parent || (objById(o.parent) || {}).kind === "storey") c.parent = st.id;
      made.push(c);
    }
    guestsFollow(SC.withAll(scene, made.map(o => o.id)));
    inside = st.id; mode = "object"; sel = made.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("inside", inside); emit("mode", mode); emit("select", sel);
    copyToStorey.said = copySaid({ name: [...new Set(tops.map(o => SC.storeyOf(scene, o)?.name).filter(Boolean))].join(", ") || "—" }, st, made);
    return { n: made.length };
  }
  // ---------- the clipboard (context.js): what Cmd+C took, kept apart from the scene so that a cut or an undo leaves it ----------
  // clip(ids) -> {objects (copies, with their parts and guests), tops, level (of each top's storey), box} | null
  function clip(ids) {
    const tops = [...new Set(ids.map(id => topOf(id)?.id || id))].map(objById).filter(o => o && o.kind !== "storey" && !o.host);
    if (!tops.length) return null;
    const all = SC.withAll(scene, tops.map(o => o.id)), pts = all.flatMap(x => worldV(x.id));
    return { objects: all.map(o => SC.cloneObject(o)), tops: tops.map(o => o.id), level: Object.fromEntries(tops.map(o => [o.id, SC.storeyOf(scene, o) ? levelOf(SC.storeyOf(scene, o)) : null])), from: Object.fromEntries(tops.map(o => [o.id, SC.storeyOf(scene, o)?.id || ""])), box: pts.length ? M.bounds(pts) : null };
  }
  // paste(c, {at: [x, y] | null}): into the storey the reader is in (or the one the plan shows), at the same XY, as high
  // over its floor as they stood over theirs (the ArchiCAD habit); at: their middle there instead. Into the very storey
  // they came from, at the same place, they come a step aside (as a duplicate does). One step to undo -> {n} | null
  function paste(c, { at = null } = {}) {
    if (!c || !c.objects.length) return null;
    const st = storeyHere(), map = new Map(c.objects.map(o => [o.id, SC.newId()])), out = [];
    const same = !at && c.tops.every(id => (c.from[id] || "") === (st?.id || "")) && c.tops.some(id => objById(id));
    const mid = c.box ? [(c.box.lo[0] + c.box.hi[0]) / 2, (c.box.lo[1] + c.box.hi[1]) / 2] : [0, 0];
    const xy = at ? [at[0] - mid[0], at[1] - mid[1]] : same ? [r4((c.box ? c.box.hi[0] - c.box.lo[0] : 0) + step * 2), 0] : [0, 0];
    const before = snapshot(), shiftOf = new Map();
    for (const id of c.tops) shiftOf.set(id, [xy[0], xy[1], st && c.level[id] != null ? levelOf(st) - c.level[id] : 0]);
    const topFor = (o) => { let k = o; const by = new Map(c.objects.map(x => [x.id, x])); for (let g = 0; k && !shiftOf.has(k.id) && g < 100; g++) k = by.get(k.parent) || (k.host && by.get(k.host)); return k ? shiftOf.get(k.id) : [xy[0], xy[1], 0]; };
    for (const o of c.objects) {
      const n = SC.cloneObject(o); n.id = map.get(o.id);
      if (n.data) { for (const k of SC.DATA_OWN) delete n.data[k]; if (!Object.keys(n.data).length) delete n.data; }
      const top = c.tops.includes(o.id);
      if (map.has(n.parent)) n.parent = map.get(n.parent); else if (top) n.parent = st ? st.id : (objById(o.parent) ? o.parent : "");
      if (n.host) n.host = map.get(n.host) || n.host;
      if (n.cut) n.cut = n.cut.map(x => ({ ...x, guest: map.get(x.guest) || x.guest }));
      if (top) n.name = SC.uniqueName(scene.objects.concat(out), o.name);
      // (each thing's place is its own, in the world: a part or a guest moves as its top does)
      n.pos = M.add(n.pos, topFor(o)).map(r4);
      out.push(n);
    }
    scene.objects.push(...out);
    guestsFollow(out);
    mode = "object"; sel = c.tops.map(id => ({ id: map.get(id) }));
    rebuildAll(); commit(before); emit("mode", mode); emit("select", sel);
    return { n: c.tops.length };
  }
  // the thing a click at a point of the page would take (its top), and the floor point under it
  function pickAt(x, y) { const r = canvas.getBoundingClientRect(); setPointer({ clientX: x, clientY: y }); if (x < r.left || y < r.top || x > r.right || y > r.bottom) return null; const p = mode === "object" ? pickComponent() : null; return p ? topOf(p.id)?.id || p.id : null; }
  function floorAt(x, y) { setPointer({ clientX: x, clientY: y }); const g = new THREE.Vector3(); return onPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -baseZ()), g) ? [r4(g.x), r4(g.y)] : null; }
  // a storey under the lowest (a basement), as high as the ground floor
  function addStoreyBelow() {
    const all = storeysUp();
    if (!all.length) { addStorey(); return; }
    const low = all[0], H = low.height || 300, before = snapshot();
    const st = MK.storeyObj({ name: SC.uniqueName(scene.objects, t("storey_basement")), elevation: (low.elevation || 0) - H, height: H });
    scene.objects.push(st);
    // the building stands on the new storey: its foundation goes down under it with the bars in it, the columns stop at
    // the floor they stood through, and what lay on the ground under that floor goes
    const base = scene.objects.filter(o => o.kind === "foundation" && SC.storeyOf(scene, o) === low), top = levelOf(low);
    const bars = scene.objects.filter(o => o.kind === "rebar" && SC.storeyOf(scene, o) === low && o.part !== "top" && o.pos[2] < top - 30);
    for (const o of [...base, ...bars]) { o.pos = [o.pos[0], o.pos[1], r4(o.pos[2] - H)]; if (o.parent === low.id) o.parent = st.id; }
    for (const o of scene.objects) if (o.kind === "column" && SC.storeyOf(scene, o) === low) footUp(o, top);
    if (base.length) scene.objects = scene.objects.filter(o => !(o.kind === "layer" && UNDER_SLAB.has(o.part) && SC.storeyOf(scene, o) === low && o.mesh.v.length && M.bounds(SC.worldPoints(o)).hi[2] < top));
    for (const o of scene.objects.filter(x => x.kind === "roof" && scene.objects.some(y => y.parent === x.id && y.part === "downpipe"))) membersAgain(o);
    inside = st.id; sel = [];
    rebuildAll(); commit(before); emit("inside", inside); emit("select", sel);
    if (base.length) emit("notice", "storey_below_base");
  }
  // What the modules keep in the scene (scene.js: doc, data). setDoc: a module's own key, null takes it
  // away; a step to undo, except the keys of DOC_QUIET (a saved view is no step). A value too large to be
  // saved is refused and said, and what was there stays. -> true when it was written
  function setDoc(key, value) {
    const v = value == null ? null : SC.docValue(key, value);
    if (value != null && v == null) { emit("notice", "doc_full"); return false; }
    const before = SC.DOC_QUIET.includes(key) ? null : snapshot();
    scene.doc = { ...(scene.doc || {}) };
    if (v == null) delete scene.doc[key]; else scene.doc[key] = v;
    if (!Object.keys(scene.doc).length) delete scene.doc;
    if (before) commit(before); else changed();
    emit("doc", key);
    return true;
  }
  // facts of the things ids, in one step: patch {use: "yatak"} (null takes one away)
  function setData(ids, patch) {
    const list = ids.map(objById).filter(Boolean), next = list.map(o => Object.fromEntries(Object.entries({ ...(o.data || {}), ...patch }).filter(([, v]) => v != null)));
    if (!list.length) return false;
    if (next.some(d => Object.keys(d).length && !SC.dataValue(d))) { emit("notice", "doc_full"); return false; }
    const before = snapshot();
    list.forEach((o, i) => { const d = SC.dataValue(next[i]); if (d) o.data = d; else delete o.data; });
    commit(before);
    return true;
  }
  // ready-made objects put in the scene in one step (a set-up, a paste): their ids must be new
  // (SC.newId); guides: grid lines added with them; enter: the storey to go into; select: ids to select
  function addObjects(list, { guides, enter: to, select } = {}) {
    const before = snapshot();
    scene.objects.push(...list);
    if (guides && guides.length) scene.guides = [...(scene.guides || []), ...guides];
    if (to != null) { inside = to; perspSeen = false; lastPersp = null; }   // (a set-up: the first look in perspective fits it)
    mode = "object"; sel = (select || []).filter(objById).map(id => ({ id }));
    rebuildAll(); drawGuides(); commit(before);
    emit("mode", mode); emit("inside", inside); emit("select", sel);
  }
  // the grid lines and guides as a list, replaced in one step
  // a grid line and those after it moved by `by`, the building on them too (see bay.js), in one step
  function setBay(guides, bay) {
    if (inside && objById(inside)?.kind !== "storey") enter("");
    const before = snapshot(), r = BAY.moveBay(scene, { ...bay, locked: isLocked });
    scene.guides = structuredClone(guides);
    for (const o of r.moved.map(objById)) if (o && o.kind === "roof" && scene.objects.some(x => x.kind === "roofpart" && x.parent === o.id)) membersAgain(o);
    drawGuides(); rebuildAll();
    commit(before, false, r.moved.filter(id => objById(id)?.kind === "stairs"));
    if (r.held) emit("notice", "locked_left");
    emit("select", sel); invalidate();
    return r;
  }
  function setGuides(list) { const before = snapshot(); if (list && list.length) scene.guides = structuredClone(list); else delete scene.guides; drawGuides(); commit(before); invalidate(); }
  // shown or hidden (an eye in the tree)
  const setHidden = (id, hidden) => setHiddenMany([id], hidden);
  // several (a category's eye, a storey's), in one step
  function setHiddenMany(ids, hidden) {
    const list = ids.map(objById).filter(o => o && !!o.hidden !== !!hidden);
    if (!list.length) return;
    const before = snapshot();
    for (const o of list) if (hidden) o.hidden = true; else delete o.hidden;
    // new shapes would go into a hidden place: the reader steps out to the place around it
    const at = hidden && inside && list.find(o => o.id === inside || SC.ancestors(scene, objById(inside)).some(a => a.id === o.id));
    if (at) { inside = at.parent || ""; sel = []; rebuildAll(); emit("inside", inside); emit("select", sel); }
    // what is hidden still stands: a hidden window's opening stays open, the walls' joins stay as they are
    applyDim(); applySun(); commit(before, true);
    if (grid) grid.visible = gridShown(); if (axes) axes.visible = gridShown();   // (the ground gone, the grid shows)
  }
  function setLockedMany(ids, on) {
    const list = ids.map(objById).filter(o => o && !!o.locked !== !!on);
    if (!list.length) return;
    const before = snapshot();
    for (const o of list) if (on) o.locked = true; else delete o.locked;
    commit(before, true);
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
      const z = M.minOf(f[0].map(k => w[k][2]));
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
    const closed = M.isClosed(src), bottom = M.minOf(src.v.map(p => p[2]));
    const fb = M.bounds(lastStamp.foot.map(p => [p[0], p[1], 0])), fine = Math.max(step, Math.max(fb.hi[0] - fb.lo[0], fb.hi[1] - fb.lo[1]) / 12);
    let m = S.stamp(src, lastStamp.foot, lastStamp.z, Math.max(0, margin), fine, 0);
    if (!m) return "stamp_fail";
    if (closed) m = S.stamp(src, lastStamp.foot, lastStamp.z, Math.max(0, margin), fine, Math.max(step, M.minOf(m.v.map(p => p[2])) - bottom));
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
  // the cut surface of every closed solid on the section plane, filled as on a drawing: by what was cut
  // (concrete solid, blocks dotted, plaster, insulation, soil...); a wall cut across shows its core and
  // the layers on each face. Things seen, not built (furniture, plants, doors, windows, rails), are
  // never filled.
  const caps = new THREE.Group(); caps.renderOrder = 3; world.add(caps);
  const capOutline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x111317 }));
  capOutline.frustumCulled = false; capOutline.renderOrder = 4; world.add(capOutline);
  const NO_CAP = new Set(["room", "parcel", "furniture", "plant", "door", "window", "railing", "guide", "underlay", "rebar"]);
  const LAYER_FILL = { render: "plaster", wallplaster: "plaster", tiles: "ceramic", screed: "screed", floor: "finish", plaster: "plaster", blokaj: "gravel", grobeton: "lean", xps: "insulation", membrane: "membrane", wetproof: "membrane", tread: "finish" };
  const ROOFPART_FILL = { insulation: "insulation", wallplate: "timber", ridge: "timber", posts: "timber", rafters: "timber", fascia: "timber", gutter: "metal", gablewall: "gazbeton" };
  function capFill(o) {
    if (NO_CAP.has(o.kind) || SC.ancestors(scene, o).some(a => NO_CAP.has(a.kind))) return null;
    const p = o.recipe && o.recipe.params;
    if (o.kind === "terrain") return "soil";
    if (o.kind === "layer") return LAYER_FILL[o.part] || "screed";
    if (o.kind === "roofpart") return ROOFPART_FILL[o.part] || "timber";
    if (o.kind === "roof") return "roof";
    if (o.kind === "wall") { const m = p && p.material; return m === "betonarme" ? "concrete" : m === "tugla_yatay" || m === "tugla_dolu" ? "tugla" : m === "bims" || m === "briket" ? "bims" : "gazbeton"; }
    if (["column", "beam", "slab", "foundation", "stairs", "lintel"].includes(o.kind)) return "concrete";
    return "other";
  }
  let capShapes = [];   // on a plan, what each cut thing looks like from above: {id, kind, coat, tris, rings: [[outer, ...holes]]}
  const capMats = new Map();
  const CAP_RANK = { concrete: 0, metal: 0, timber: 1, roof: 1, gazbeton: 2, tugla: 2, bims: 2, ceramic: 3, plaster: 3, insulation: 3, membrane: 3, screed: 4, finish: 4, lean: 4, gravel: 4, other: 5, soil: 6 };
  // On the dark theme's bare ground dark concrete cannot be seen: there what is darkest on paper is the lightest.
  // (a plot or a terrain is a light ground, and so is the paper of a sheet)
  let onPaper = false, capsLight = false;
  const darkGround = () => dark && planCut && !onPaper && !scene.objects.some(o => (o.kind === "terrain" || o.kind === "parcel") && shown(o));
  const LIGHT_CAP = { concrete: "#d5d9e2", metal: "#aeb4c0", membrane: "#aeb4c0" };
  function capMaterial(key) {
    // on a plan the cut walls read darkest (poché): the fills are drawn darker there
    const lit = capsLight && LIGHT_CAP[key], id = key + (lit ? ":light" : planCut ? ":plan" : "");
    if (capMats.has(id)) return capMats.get(id);
    const f = lit ? { bg: lit } : MT.SECTION_FILLS[key] || MT.SECTION_FILLS.other, dim = planCut ? 0.55 : 1;
    let m;
    if (!f.draw) m = new THREE.MeshBasicMaterial({ color: new THREE.Color(f.bg).multiplyScalar(planCut && !lit ? 0.75 : 1), side: THREE.DoubleSide });
    else {
      const h = MT.sectionFillOf(key), tx = new THREE.CanvasTexture(h.canvas);
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.repeat.set(1 / h.size[0], 1 / h.size[1]);
      m = new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(dim, dim, dim), side: THREE.DoubleSide });
    }
    // the fills lie in one plane: where two cut pieces overlap (a lintel in a wall, a footing in the
    // ground, a beam in a slab) the one that wins is always the same, never a flicker between them
    const rank = CAP_RANK[key] ?? 5;
    // a little slope-scaled push only (a large one lets what is behind show through at a glancing view)
    m.polygonOffset = true; m.polygonOffsetFactor = Math.min(rank, 1) * 0.5; m.polygonOffsetUnits = rank * 6;
    capMats.set(id, m);
    return m;
  }
  // a path moved sideways: d > 0 to the left of travel (a loop too, whichever way it was drawn)
  function leftOffset(path, d, closed) {
    if (!closed) return P2.offset(path, d, false);
    let a2 = 0; path.forEach((q, i) => { const r = path[(i + 1) % path.length]; a2 += q[0] * r[1] - r[0] * q[1]; });
    return P2.offset(path, a2 >= 0 ? -d : d, true);
  }
  // A wall's bands from above, in world xy: [{fill, rings}], the core first, then the layers of each
  // face grouped (plaster, insulation, tiles), each the strip between two lines parallel to the path.
  function wallBands(o) {
    const p = o.recipe && o.recipe.params;
    if (!p || !p.path || p.path.length < 2) return [];
    const path0 = !p.closed && Array.isArray(p.joined) && p.joined.length === p.path.length ? p.joined : p.path;
    const Mw = SC.matrixOf(o), toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
    const [a, b] = R.wallSides(p), cls = (k) => (k === "yalitim" ? "insulation" : k === "seramik" ? "ceramic" : "plaster");
    const side = (nm) => { const out = p.outSide === nm; return MT.listOf(out ? p.finishOut : p.finishIn != null ? p.finishIn : "kaba,alci,saten,boya"); };
    const groups = (list) => { const g = []; for (const k of list) { const t = MT.FINISHES[k].t, c = cls(k); if (g.length && (g.at(-1).fill === c || t < 0.5)) g.at(-1).t += t; else g.push({ fill: c, t }); } return g; };
    const all = coated(), L = all ? [] : groups(side("left")), Rr = all ? [] : groups(side("right"));
    const tL = L.reduce((s, x) => s + x.t, 0), tR = Rr.reduce((s, x) => s + x.t, 0);
    const strip = (d1, d2) => {
      const l1 = leftOffset(path0, d1, !!p.closed), l2 = leftOffset(path0, d2, !!p.closed);
      if (l1.length < 2 || l2.length < 2) return null;
      return (p.closed ? [l1, l2] : [[...l1, ...l2.slice().reverse()]]).map(r => r.map(toW));
    };
    const bands = [], core = strip(a - tL, -(b - tR));
    if (core) bands.push({ fill: capFill(o), rings: core });
    let d = a - tL; for (const g of L) { const r = strip(d, d + g.t); if (r) bands.push({ fill: g.fill, rings: r }); d += g.t; }
    d = -(b - tR); for (const g of Rr) { const r = strip(d, d - g.t); if (r) bands.push({ fill: g.fill, rings: r }); d -= g.t; }
    return bands;
  }
  // where a line in plan (points q with n.q = d0, run along h) is inside rings (even-odd): [[s0, s1]...]
  function lineSpans(rings, n, d0, h) {
    const ss = [];
    for (const r of rings) r.forEach((q, i) => {
      const e = r[(i + 1) % r.length], da = n[0] * q[0] + n[1] * q[1] - d0, db = n[0] * e[0] + n[1] * e[1] - d0;
      if ((da < 0) !== (db < 0)) { const t2 = da / (da - db); ss.push((q[0] + (e[0] - q[0]) * t2) * h[0] + (q[1] + (e[1] - q[1]) * t2) * h[1]); }
    });
    ss.sort((x, y) => x - y);
    const out = []; for (let i = 0; i + 1 < ss.length; i += 2) out.push([ss[i], ss[i + 1]]);
    return out;
  }
  // a polygon [[s, z]...] cut to s0 <= s <= s1
  function clipSpan(poly, s0, s1) {
    const cut = (pts, keep, at) => {
      const out = [];
      pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length], kq = keep(q[0]), kr = keep(r[0]); if (kq) out.push(q); if (kq !== kr) { const t2 = (at - q[0]) / (r[0] - q[0]); out.push([at, q[1] + (r[1] - q[1]) * t2]); } });
      return out;
    };
    let r = cut(poly, (s) => s >= s0, s0); if (r.length < 3) return [];
    r = cut(r, (s) => s <= s1, s1); return r.length < 3 ? [] : r;
  }
  // one thing cut by the section plane: {segs, placed (its outlines, each with its holes), triangles}; kept with
  // the item until it or the plane moves (null: the plane misses it)
  function cutOf(o, n, d0, u, w) {
    const it = items.get(o.id), of = n + "/" + d0 + "/" + planCut + "/" + it.at;
    if (it.cut && it.cut.of === of && it.cut.mesh === o.mesh) return it.cut.r;
    it.cut = { of, mesh: o.mesh, r: null };
    const b = boxOf(o.id), far = [0, 1, 2].map(k => (n[k] > 0 ? b.hi[k] : b.lo[k])), nigh = [0, 1, 2].map(k => (n[k] > 0 ? b.lo[k] : b.hi[k]));
    if (M.dot(n, far) < d0 || M.dot(n, nigh) > d0) return null;
    const W = worldV(o.id), tris = trisOf(o.mesh), segs = [];
    // on a plan a piece the cut hardly reaches (its bottom within 5 under it: a landing's beam) is seen, not cut
    if (planCut && it.box.lo[2] > section.p[2] - 5) return null;
    for (const tr of tris) {
      const ds = tr.map(i => M.dot(n, W[i]) - d0), cut = [];
      for (let k = 0; k < 3; k++) {
        const a = tr[k], b = tr[(k + 1) % 3], da = ds[k], db = ds[(k + 1) % 3];
        if ((da < 0) !== (db < 0)) { const t2 = da / (da - db); cut.push(M.add(W[a], M.mul(M.sub(W[b], W[a]), t2))); }
      }
      if (cut.length === 2) segs.push(cut);
    }
    if (!segs.length) return null;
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
    const outers = loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const inPoly2 = (pt, l) => M.inPoly([pt.x, pt.y], l.map(q => [q.x, q.y]));
    const placed = [];
    for (const l of outers) {
      const host = placed.find(hh => inPoly2(l[0], hh.outer) && !hh.holes.some(x => inPoly2(l[0], x)));
      if (host && host.depth % 2 === 0) host.holes.push(l); else placed.push({ outer: l, holes: [], depth: host ? host.depth + 1 : 0 });
    }
    const triangles = [];
    for (const { outer, holes } of placed) {
      const o2 = area(outer) < 0 ? outer.slice().reverse() : outer, hs = holes.map(hh => (area(hh) > 0 ? hh.slice().reverse() : hh));
      const all = [...o2, ...hs.flat()], faces = THREE.ShapeUtils.triangulateShape(o2, hs);
      for (const f of faces) triangles.push(f.map(i => { const q = all[i]; return M.add(M.add(M.mul(u, q.x), M.mul(w, q.y)), M.mul(n, d0)); }));
    }
    return (it.cut.r = { segs, placed, triangles });
  }
  // points in space, a polygon or (two of them) a line, cut to z0 <= z <= z1
  function clipZ(pts, z0, z1) {
    const cut = (list, side, at) => { const out = []; list.forEach((q, i) => {
      if (side * (q[2] - at) >= 0) out.push(q);
      const r = list[(i + 1) % list.length]; if (list.length === 2 && i) return;
      if ((side * (q[2] - at) >= 0) !== (side * (r[2] - at) >= 0)) { const f = (at - q[2]) / (r[2] - q[2]); out.push([q[0] + (r[0] - q[0]) * f, q[1] + (r[1] - q[1]) * f, at]); }
    }); return out; };
    const a = Number.isFinite(z0) ? cut(pts, 1, z0) : pts;
    return a.length && Number.isFinite(z1) ? cut(a, -1, z1) : a;
  }
  function drawCaps() {
    for (const m of caps.children.slice()) { caps.remove(m); m.geometry.dispose(); }
    capOutline.geometry.dispose(); capOutline.geometry = new THREE.BufferGeometry(); capOutline.visible = false;
    capShapes = []; capsLight = darkGround();
    if (!section) return;
    const n = section.n, d0 = M.dot(n, section.p), [u, w] = M.basis(n), byFill = new Map(), outline = [];
    const vertical = Math.abs(n[2]) < 1e-6, h = vertical ? M.norm([-n[1], n[0], 0]) : null;
    const put = (fill, pts3) => { const a2 = byFill.get(fill) || byFill.set(fill, { pos: [], uv: [] }).get(fill); for (const q of pts3) { a2.pos.push(...q); a2.uv.push(M.dot(q, u), M.dot(q, w)); } };
    const entries = [];
    for (const o of scene.objects) {
      const fill = capFill(o);
      // lintels hide inside the plastered walls, but a cut shows them
      const seen = o.kind === "lintel" ? phaseOf(o) <= phase && shown(o) : items.get(o.id)?.group.visible, span = spanOf(o.id);
      if (!fill || !o.mesh.f.length || hiddenOf(o) || !seen || !closedMesh(o.mesh)) continue;
      const cut = cutOf(o, n, d0, u, w); if (!cut) continue;
      const { segs, placed, triangles } = cut;
      entries.push({ fill, segs: span ? segs.map(g => clipZ(g, span.z0, span.z1)).filter(g => g.length === 2) : segs, placed });
      if (planCut) capShapes.push({ id: o.id, kind: o.kind, coat: isCoat(o), tris: triangles, rings: (cut.rings ||= placed.map(pl => [pl.outer, ...pl.holes].map(l => l.map(q => [u[0] * q.x + w[0] * q.y, u[1] * q.x + w[1] * q.y])))) });
      // a wall cut by an upright plane: its core and each face's layers, filled apart
      const bands = vertical && o.kind === "wall" ? wallBands(o) : [];
      if (!bands.length) {
        for (const t3 of triangles) {
          if (!span) { put(fill, t3); continue; }
          const c = clipZ(t3, span.z0, span.z1); for (let i = 1; i + 1 < c.length; i++) put(fill, [c[0], c[i], c[i + 1]]);
        }
        continue;
      }
      const toSZ = (q) => [M.dot(q, h), q[2]], to3 = ([s2, z]) => [h[0] * s2 + n[0] * d0, h[1] * s2 + n[1] * d0, z];
      const spans = bands.map(bd => ({ fill: bd.fill, spans: lineSpans(bd.rings, n, d0, h) }));
      for (const t3 of triangles) {
        const sz = t3.map(toSZ);
        let any = false;
        for (const bd of spans) for (const [s0, s1] of bd.spans) {
          const poly = clipSpan(sz, s0, s1);
          if (poly.length < 3) continue;
          any = true;
          for (let i = 1; i + 1 < poly.length; i++) put(bd.fill, [to3(poly[0]), to3(poly[i]), to3(poly[i + 1])]);
        }
        if (!any) put(fill, t3);
      }
    }
    // the cut's outlines: a line with the same fill on both sides of it (a beam in a slab, a tie beam in a footing,
    // cast as one) is inside one cut solid, not drawn
    // (a line is cut in pieces of 4 or so and each piece tested: a column's edge runs on through the beam)
    {
      const polys = new Map();
      for (const en of entries) if (en.placed) for (const pl of en.placed) {
        const outer = pl.outer.map(q => [q.x, q.y]), xs = outer.map(q => q[0]), ys = outer.map(q => q[1]);
        (polys.get(en.fill) || polys.set(en.fill, []).get(en.fill)).push({ outer, holes: pl.holes.map(hh => hh.map(q => [q.x, q.y])), lo: [Math.min(...xs), Math.min(...ys)], hi: [Math.max(...xs), Math.max(...ys)] });
      }
      const covered = (near, x, y) => near.some(pl => x >= pl.lo[0] && x <= pl.hi[0] && y >= pl.lo[1] && y <= pl.hi[1] && M.inPoly([x, y], pl.outer) && !pl.holes.some(hh => M.inPoly([x, y], hh)));
      for (const en of entries) for (const [a, b] of en.segs) {
        const ax = M.dot(a, u), ay = M.dot(a, w), bx = M.dot(b, u), by2 = M.dot(b, w), L2 = Math.hypot(bx - ax, by2 - ay);
        if (L2 < 1e-6) continue;
        const nx = -(by2 - ay) / L2 * 0.6, ny = (bx - ax) / L2 * 0.6, k = Math.max(1, Math.min(200, Math.ceil(L2 / 4)));
        // (only what the line passes: most lines pass their own outline alone, and need no testing)
        const near = (polys.get(en.fill) || []).filter(pl => Math.max(ax, bx) >= pl.lo[0] - 1 && Math.min(ax, bx) <= pl.hi[0] + 1 && Math.max(ay, by2) >= pl.lo[1] - 1 && Math.min(ay, by2) <= pl.hi[1] + 1);
        if (near.length < 2) { outline.push(...a, ...b); continue; }
        let start = null;
        for (let i = 0; i <= k; i++) {
          const inside = i < k && (() => { const t2 = (i + 0.5) / k, mx = ax + (bx - ax) * t2, my = ay + (by2 - ay) * t2; return covered(near, mx + nx, my + ny) && covered(near, mx - nx, my - ny); })();
          if (!inside && i < k) { if (start === null) start = i; continue; }
          if (start !== null) { const p0 = M.add(a, M.mul(M.sub(b, a), start / k)), p1 = M.add(a, M.mul(M.sub(b, a), i / k)); outline.push(...p0, ...p1); start = null; }
        }
      }
    }
    for (const [fill, { pos, uv }] of byFill) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, capMaterial(fill)); m.frustumCulled = false; m.renderOrder = fill === "concrete" ? 6 : 3; m.userData.fill = fill; caps.add(m);
    }
    if (outline.length) { capOutline.geometry.setAttribute("position", new THREE.Float32BufferAttribute(outline, 3)); capOutline.visible = true; }
  }
  // the view the scene was saved with (a section, say), framed on the building rather than the site
  function showSaved() {
    const v = scene.view, cut = v && v.section ? { n: v.section.n.slice(), p: v.section.p.slice() } : null;
    if (cut && v.name === "section" && !section) setSection(cut.n, cut.p);
    setView(v && v.name && v.name !== "plan" && (v.name !== "section" || section) ? v.name : "persp");
    if (cut && !section) setSection(cut.n, cut.p);
    frameBuilding();
  }
  // the view fitted to the building (its slabs and roof), not the whole site; with none, to all
  function frameBuilding() {
    const built = scene.objects.filter(o => (o.kind === "slab" || o.kind === "roof") && !hiddenOf(o));
    if (built.length) { const keep = sel; sel = built.map(o => ({ id: o.id })); frameAll(); sel = keep; } else frameAll();
  }
  // the cut the scene was saved with, again
  function restoreSection() { const v = scene.view && scene.view.section; if (v && !section) setSection(v.n, v.p); }
  // the planes the materials are clipped by (local clipping: the plants are left out), and the plants on the
  // side a section takes away (by their middle) hidden; a plan's level cut leaves the plants whole, seen from above
  let clipNow = [], clipped = false;
  const isPlantPart = (o) => o.kind === "plant" || SC.ancestors(scene, o).some(a => a.kind === "plant");
  function clipGroup(g, plant) {
    const span = spanOf(g.userData.id), planes = [...(plant ? [] : clipNow), ...(span ? span.planes : [])], want = planes.length ? planes : null;
    g.traverse(ob => { if (!ob.material) return; for (const m of [].concat(ob.material)) { const had = m.clippingPlanes ? m.clippingPlanes.length : 0; m.clippingPlanes = want; if (had !== (want ? want.length : 0)) m.needsUpdate = true; } });
  }
  function applyClip() {
    const plants = new Set();
    for (const o of scene.objects) if (o.kind === "plant") for (const x of SC.withAll(scene, [o.id])) plants.add(x.id);
    // (no section and no storeys left out, now nor the last time: what is built anew has no planes either)
    const cut = clipNow.length > 0 || !!coatSpan, any = cut || clipped; clipped = cut;
    if (any) for (const ch of world.children) {
      if (ch === objRoot) { for (const g of objRoot.children) clipGroup(g, plants.has(g.userData.id)); }
      else clipGroup(ch, false);
    }
    plantSides(plants);
  }
  function plantSides(plants) {
    for (const o of scene.objects) {
      if (o.kind !== "plant") continue;
      const parts = SC.withAll(scene, [o.id]), pts = parts.flatMap(x => items.has(x.id) ? worldV(x.id) : []);
      if (!pts.length) continue;
      const b = M.bounds(pts), c = M.mul(M.add(b.lo, b.hi), 0.5);
      // (on a plan: a plant standing above the cut, an upper storey's, is not on it)
      const away = !!section && (planCut ? b.lo[2] > section.p[2] : M.dot(section.n, M.sub(c, section.p)) > 0);
      for (const x of parts) { const it = items.get(x.id); if (it) it.group.visible = !away && shown(x) && builtBy(x); }
    }
    shadowStale = true;
  }
  function setSection(n, p) {
    if (!n) { section = cutBefore = null; if (scene.view) delete scene.view.section; clipNow = []; applyClip(); clearTimeout(capsTimer); capsTimer = 0; drawCaps(); drawPlanSymbols(); updateSecFrame(); emit("section", null); invalidate(); return; }
    const plane = new THREE.Plane(V(M.mul(n, -1)), M.dot(n, p));
    // a little past the face, so that the face itself stays
    plane.constant += Math.max(1e-3, step / 100);
    section = { n, p, plane };
    // a cut made on purpose is kept with the scene (a plan's own cut is not)
    if (!planCut) scene.view = { ...(scene.view || {}), section: { n: n.slice(), p: p.slice() } };
    clipNow = [plane]; applyClip();
    clearTimeout(capsTimer); capsTimer = 0;
    drawCaps(); drawPlanSymbols();
    updateSecFrame();
    emit("section", section);
    invalidate();
  }

  // ---------- moving the section ----------
  // A section has a direction (n: towards the side taken away) and a place along it. Its place is shown
  // and typed as a position: x or y for an upright cut along an axis, the height over the storey's floor
  // for a level cut, the distance along n for any other. It moves by a drag on its cut faces, by the
  // section bar (a number, a slider, - / +), by the arrows in the section tool; it turns to another
  // axis, shows its other side, and is looked at square on.
  const secAxisOf = (n) => Math.abs(n[0]) > 0.999 ? "x" : Math.abs(n[1]) > 0.999 ? "y" : Math.abs(n[2]) > 0.999 ? "z" : null;
  let capsTimer = 0;
  // what a section runs through, its box: everything shown (the site's ground too), or the building
  // alone (what stands in a storey), where a new cut starts
  function sectionBox(building) {
    let objs = scene.objects.filter(o => o.mesh.f.length && !hiddenOf(o) && items.get(o.id)?.group.visible);
    if (building) { const inSt = objs.filter(o => SC.storeyOf(scene, o)); if (inSt.length) objs = inSt; }
    return objs.length ? SC.worldBounds(objs) : { lo: [-500, -500, 0], hi: [500, 500, 300] };
  }
  // n.p over the box's corners: [lo, hi]
  function dRange(n, building) {
    const b = sectionBox(building); let lo = Infinity, hi = -Infinity;
    for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) { const d = M.dot(n, [x, y, z]); lo = Math.min(lo, d); hi = Math.max(hi, d); }
    return [lo, hi];
  }
  // a place along n (d = n.p) as the position shown, and back
  const secBase = (axis) => (axis === "z" ? baseZ() : 0);
  function posOf(n, d) { const a = secAxisOf(n), k = a === "x" ? n[0] : a === "y" ? n[1] : a === "z" ? n[2] : 1; return d * k - secBase(a); }
  function dOf(n, pos) { const a = secAxisOf(n), k = a === "x" ? n[0] : a === "y" ? n[1] : a === "z" ? n[2] : 1; return (pos + secBase(a)) * k; }
  function sectionInfo() {
    if (!section) return null;
    const n = section.n, axis = secAxisOf(n), [d0, d1] = dRange(n), a = posOf(n, d0), b = posOf(n, d1);
    return { n: n.slice(), axis, pos: posOf(n, M.dot(n, section.p)), lo: Math.min(a, b), hi: Math.max(a, b), plan: planCut, step };
  }
  // the plane at d along n: at once on the screen; with quick, the cut faces are drawn a moment later
  // (a drag, a slider), else now
  function moveSectionD(d, quick) {
    if (!section) return;
    const n = section.n, p = M.add(section.p, M.mul(n, d - M.dot(n, section.p)));
    if (!quick) { setSection(n, p); return; }
    section.p = p; section.plane.constant = M.dot(n, p) + Math.max(1e-3, step / 100);
    if (!planCut) scene.view = { ...(scene.view || {}), section: { n: n.slice(), p: p.slice() } };
    updateSecFrame(); emit("section", section); invalidate();
    if (!capsTimer) capsTimer = setTimeout(() => { capsTimer = 0; if (section) { drawCaps(); plantSides(); invalidate(); } }, 70);
  }
  const setSectionPos = (pos, quick) => { if (section && Number.isFinite(pos)) moveSectionD(dOf(section.n, pos), quick); };
  // a step (the snap size) further along (k > 0) or back, to a whole step
  function nudgeSection(k) {
    const i = sectionInfo(); if (!i) return;
    setSectionPos(Math.round((i.pos + k * step) / step) * step);
  }
  // the other side of the same plane
  function flipSection() { if (section) setSection(M.mul(section.n, -1).map(x => x || 0), section.p.slice()); }
  // a cut square to an axis: x (seen from the side), y (from the front), z (a level cut, from above);
  // the same axis keeps its place, another starts through the middle (a level cut: 1,2 m over the floor)
  function sectionAxis(a) {
    const n = a === "x" ? [1, 0, 0] : a === "y" ? [0, -1, 0] : [0, 0, 1];
    if (section && secAxisOf(section.n) === a) { planCut = false; setSection(section.n, section.p.slice()); return; }
    const [lo, hi] = dRange(n, true), d = a === "z" ? dOf(n, 120) : Math.round((lo + hi) / 2 / step) * step;
    planCut = false;
    setSection(n, M.mul(n, d));
  }
  // looked at square on, flat (an elevation of the cut, with its notes)
  function lookAtSection() {
    if (!section) return;
    const n = section.n, named = Object.entries(viewDirs()).find(([k, v]) => k !== "section" && M.dot(M.norm(v), n) > 0.9995);
    const from = (scene.view && scene.view.name) || "persp";
    if (planCut) { planCut = false; scene.view = { ...(scene.view || {}), section: { n: n.slice(), p: section.p.slice() } }; }
    setView(named ? named[0] : "section");
    sectionLook = { from: from === "section" ? "persp" : from, to: (scene.view && scene.view.name) || "" };
    frameBuilding();
  }
  // a cut looked at square ("Kesite bak"), then closed: the view goes back to where the reader looked from
  let sectionLook = null;
  function clearSection() {
    const back = sectionLook && scene.view && scene.view.name === sectionLook.to ? sectionLook.from : null;
    sectionLook = null; setSection(null);
    if (back) setView(back === "persp" ? "persp" : back);
  }
  // the frame of the cut: where the plane is, round what it runs through (in the section tool)
  const secFrame = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ color: 0x2f6bff, linewidth: 1.6, dashed: true, dashSize: 10, gapSize: 6, transparent: true, opacity: 0.9, worldUnits: false }));
  secFrame.frustumCulled = false; secFrame.renderOrder = 7; secFrame.visible = false; overlay.add(secFrame);
  let secCorners = null;
  function updateSecFrame() {
    secFrame.visible = !!section && (tool === "section" || drag?.kind === "section");
    if (!secFrame.visible) { invalidate(); return; }
    // round the building (or all, with none), a hair on the side kept (the cut-away side is clipped)
    const n = section.n, [u, w] = M.basis(n), b = sectionBox(true), d = M.dot(n, section.p) - 0.5;
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) { const q = [x, y, z], a = M.dot(q, u), c = M.dot(q, w); u0 = Math.min(u0, a); u1 = Math.max(u1, a); w0 = Math.min(w0, c); w1 = Math.max(w1, c); }
    const m = Math.max(u1 - u0, w1 - w0) * 0.04; u0 -= m; u1 += m; w0 -= m; w1 += m;
    const at = (a, c) => M.add(M.add(M.mul(u, a), M.mul(w, c)), M.mul(n, d)), cs = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
    secCorners = cs;
    const pos = []; cs.forEach((q, i) => pos.push(...q, ...cs[(i + 1) % 4]));
    secFrame.geometry.dispose(); secFrame.geometry = new LineSegmentsGeometry(); secFrame.geometry.setPositions(pos); secFrame.computeLineDistances();
    secFrame.material.resolution.set(el.clientWidth || 1, el.clientHeight || 1);
    invalidate();
  }
  // a drag on the cut faces slides the plane along n (looked at square on: up pushes it away)
  // what a press grabs: a cut face, or the frame's edge (within 10 px; the plane may cut nothing)
  function capAt() {
    if (!section) return null;
    const hit = caps.children.length ? ray.intersectObjects(caps.children, false)[0] : null;
    if (hit) return hit;
    if (!secFrame.visible || !secCorners) return null;
    const P = { x: pointer.x, y: pointer.y };
    for (let i = 0; i < 4; i++) {
      const a = secCorners[i], b = secCorners[(i + 1) % 4], A = toScreen(a), B = toScreen(b);
      if (A.z > 1 || B.z > 1) continue;
      const L2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2, t = L2 ? Math.max(0, Math.min(1, ((P.x - A.x) * (B.x - A.x) + (P.y - A.y) * (B.y - A.y)) / L2)) : 0;
      if (Math.hypot(P.x - (A.x + t * (B.x - A.x)), P.y - (A.y + t * (B.y - A.y))) <= 10) return { point: V(M.add(a, M.mul(M.sub(b, a), t))) };
    }
    return null;
  }
  function startSectionDrag(hit) {
    const n = section.n.slice(), d0 = M.dot(n, section.p), c = hit.point.toArray();
    drag = { kind: "section", n, d0, c, s0: along(c, n), y0: pointer.y, clickMode: false, moved: false };
    canvas.style.cursor = "grabbing";
    updateSecFrame();
    emit("status", { hint: "section_drag" });
  }
  function sectionDragMove() {
    const n = drag.n, look = camera.getWorldDirection(new THREE.Vector3()).toArray(), facing = M.dot(look, n);
    let d;
    if (Math.abs(facing) < 0.97) d = drag.d0 + (along(drag.c, n) - drag.s0);
    else {
      const h = el.clientHeight || 1, wpp = camera.isOrthographicCamera ? (ortho.top - ortho.bottom) / ortho.zoom / h : 2 * camera.position.distanceTo(V(drag.c)) * Math.tan((persp.fov / 2) * Math.PI / 180) / h;
      d = drag.d0 + (drag.y0 - pointer.y) * wpp * (facing > 0 ? 1 : -1);
    }
    if (snapOn && !altDown) d = Math.round(d / step) * step;
    drag.moved = true;
    moveSectionD(d, true);
  }

  // ---------- the library ----------
  // {type, params; for an opening: at: where it stands now, want: {side, d} a distance typed, side: chosen with Tab}
  let placing = null;
  const placingOpening = () => tool === "place" && !!placing && L.ITEMS[placing.type].kind === "wall";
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
      mesh: { v: p.mesh.v.map(q => q.map(r4)), f: p.mesh.f }, made: "", type: key + ":" + p.part, parent: item.id, part: p.part, ...(p.opacity ? { opacity: p.opacity } : {}), ...(p.smooth != null ? { smooth: p.smooth } : {}),
    }))];
  }
  // where the item goes under the pointer: on the ground or a face looking up; on a wall for a window or a door
  function placeAt() {
    const item = L.ITEMS[placing.type];
    if (item.kind === "wall" && planLock) return openingInPlan();
    const hit = hitAt();
    if (item.kind === "wall") {
      if (!hit) return null;
      const o = objById(hit.id), Mw = SC.matrixOf(o), n = M.norm(V(M.faceNormal(o.mesh, hit.fi)).transformDirection(Mw).toArray());
      if (Math.abs(n[2]) > 0.2) return null;
      // windows and doors go in walls (a box is made a wall with Nedir? -> Duvar)
      if (o.kind !== "wall") return { notWall: true };
      if (R.isSized(o.recipe)) { const w = wallPlan(o), r = PP.runUnder([w], hit.point, 1e9); return r ? openingAt(w, r.run, r.t, M.dot(n, [...r.run.n, 0]) >= 0 ? 1 : -1) : null; }
      const h = M.norm([n[0], n[1], 0]), u = [-h[1], h[0], 0];
      const fw = o.mesh.f[hit.fi][0].map(i => V(o.mesh.v[i]).applyMatrix4(Mw).toArray());
      const { p, bottom } = openingFor(o);
      // along the wall: on the grid step
      let c = hit.point;
      const off = snapLen(M.dot(M.sub(c, fw[0]), u));
      c = M.add(fw[0], M.mul(u, off)); c = [c[0], c[1], bottom];
      // clear of the columns (slid along the face, inside it)
      const ts = fw.map(q => M.dot(M.sub(q, c), u)), clr = clearOfColumns(o, c, u, p.width / 2, Math.min(...ts), Math.max(...ts));
      let slid = 0;
      if (clr) { slid = clr.moved; c = clr.c; } else return { onColumn: true };
      // the wall's thickness: to its parallel back face
      let depth = 0;
      o.mesh.f.forEach((f, g) => {
        if (g === hit.fi) return;
        const ng = V(M.faceNormal(o.mesh, g)).transformDirection(Mw).toArray();
        if (M.dot(ng, n) > -0.999) return;
        const dd = M.dot(M.sub(c, V(o.mesh.v[f[0][0]]).applyMatrix4(Mw).toArray()), n);
        if (dd > 1e-6 && (!depth || dd < depth)) depth = dd;
      });
      return { wall: true, o, fi: hit.fi, n: h, u, c, w: p.width, h: p.height, depth, slid, rot: Math.atan2(h[0], -h[1]) * 180 / Math.PI };
    }
    // furniture stands on a face that looks up (a floor, a table), else on the ground
    let s = null;
    if (hit) {
      const o = objById(hit.id), n = V(M.faceNormal(o.mesh, hit.fi)).transformDirection(SC.matrixOf(o)).toArray();
      if (n[2] > 0.7) s = { p: hit.point };
    }
    // nothing under it: the floor of the storey the reader is in
    if (!s) { const g = new THREE.Vector3(); if (onPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -baseZ()), g)) s = { p: g.toArray() }; }
    if (!s) return null;
    const p = snapOn && !altDown ? [Math.round(s.p[0] / step) * step, Math.round(s.p[1] / step) * step, s.p[2]] : s.p;
    // a piece with a back stands against the wall beside the pointer (Alt: free); the arrows turn it
    if (L.BACKED.has(placing.type) && snapOn && !altDown) {
      const st = storeyHere(), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && o.pos[2] <= p[2] + 30 && o.pos[2] + (o.recipe.params.height || 0) > p[2] + 1 && (!st || onStorey(o, st))).map(wallPlan);
      const at = PP.toWall(walls, s.p, L.paramsOf(placing.type, placing.params).depth / 2, { turn: placing.turn ?? null, reach: Math.max(20, 3 * step), skin: scene.objects.some(o => o.kind === "layer" && COAT_PARTS.has(o.part)) ? 2 : 0 });
      // (along the wall on the grid step, as in the open)
      if (at) { const q = at.rot % 90 < 0.01 || at.rot % 90 > 89.99 ? (Math.round(at.rot / 90) % 2 ? [at.p[0], p[1]] : [p[0], at.p[1]]) : at.p; return { wall: false, c: [q[0], q[1], p[2]], rot: at.rot }; }
    }
    return { wall: false, c: p, rot: placing.turn || 0 };
  }
  // ---------- openings: where on a wall, and how far from what is beside them ----------
  // a wall from above, as planpick.js reads it (world x, y)
  function wallPlan(o) {
    const p = o.recipe.params, [l, r] = R.wallSides(p), path = !p.closed && Array.isArray(p.joined) && p.joined.length === p.path.length ? p.joined : p.path;
    return { o, path: path.map(q => worldXY(o, q)), closed: !!p.closed, left: l, right: r };
  }
  // what an opening from z0 to z1 has to keep clear of on a run of wall o: the columns, the walls that meet
  // it, the openings already in it (one over another is fine)
  function takenOn(o, run, z0, z1, but) {
    const st = SC.storeyOf(scene, o), out = [], add = (ring, near, pier) => { const s = PP.spanOf(run, ring, near); if (s) out.push({ a: s[0], b: s[1], ...(pier ? { pier } : {}) }); };
    for (const c of columnOutlines(st ? st.id : "")) add(c, 1, PIER);
    for (const w of scene.objects) if (w !== o && w.kind === "wall" && R.isSized(w.recipe) && !hiddenOf(w) && onStorey(w, st) && w.pos[2] < z1 && w.pos[2] + (w.recipe.params.height || 0) > z0) {
      const p = wallPlan(w); for (const r of PP.runsOf(p)) add([PP.atRun(r, 0, r.left), PP.atRun(r, r.len, r.left), PP.atRun(r, r.len, -r.right), PP.atRun(r, 0, -r.right)], 1);
    }
    for (const g of scene.objects) if (g !== but && g.host === o.id && g.void) {
      const Mg = SC.matrixOf(g), d = g.void.depth / 2, zs = g.void.poly.map(([x, z]) => V([x, 0, z]).applyMatrix4(Mg).z);
      if (M.minOf(zs) >= z1 - 0.1 || M.maxOf(zs) <= z0 + 0.1) continue;
      const xs = g.void.poly.map(v => v[0]), a = Math.min(...xs), b = Math.max(...xs);
      add([[a, -d], [b, -d], [b, d], [a, d]].map(v => worldXY(g, v)), 0);
    }
    return out;
  }
  // The size a door is offered with until the reader types one: 90 clear inside, 1,00 in an outside wall (the
  // frame takes 5 on each side)
  const DOOR_WIDTH = { inside: 100, outside: 110 };
  let shellSeen = null;   // {of, id, shell}: what the walls of a storey close in (worked out once between two changes)
  function outsideWall(o, at, n) {
    if (!at) return false;
    const id = (SC.storeyOf(scene, o) || {}).id || "", of = scene.objects.map(x => (x.kind === "wall" || x.kind === "column" ? x.id + x.pos.join() + x.mesh.v.length + x.rot[2] : "")).join("");
    if (!shellSeen || shellSeen.of !== of || shellSeen.id !== id || !shellSeen.shell.length) shellSeen = { of, id, shell: AR.shellOf(scene, id) };
    return AR.oneSideOut(shellSeen.shell, at, n, o.recipe.params.thickness || 25);
  }
  // what is being placed, for wall o -> its sizes and the level of its bottom: a sill and a door's height are
  // measured from the finished floor (a door's opening goes down to the slab)
  function openingFor(o, at, n) {
    if (placing.type === "door" && placing.ownWidth === false) { const width = DOOR_WIDTH[outsideWall(o, at, n) ? "outside" : "inside"]; if (placing.params.width !== width) { placing.params = { ...placing.params, width }; emit("placeopts"); } }
    return openingOn(o, placing.type, placing.params);
  }
  function openingOn(o, type, params) {
    const p = L.paramsOf(type, params), up = floorUpOn(o);
    if (type === "door") return { p: { ...p, height: p.height + up, floor: up }, bottom: floorOf(o) };
    return { p: { ...p, floor: up }, bottom: floorOf(o) + up + p.sill };
  }
  // the opening being placed on a run of a sized wall, its face on the given side -> what placeHover draws and
  // placeClick makes; err: why it cannot stand there
  function openingAt(w, run, t, side) {
    const o = w.o, { p, bottom } = openingFor(o, PP.atRun(run, t, 0), run.n);
    const spans = takenOn(o, run, bottom, bottom + p.height), s = PP.slotAt(run, spans, t, p.width / 2, { step: snapOn && !altDown ? step : 0, want: placing.want, side: placing.side });
    if (s.err) return { err: s.err, o };
    const depth = run.left + run.right, n = [run.n[0] * side, run.n[1] * side, 0], face = side > 0 ? run.left : -run.right;
    return { wall: true, o, n, u: [-n[1], n[0], 0], c: [...PP.atRun(run, s.t, face), bottom], w: p.width, h: p.height, depth, slid: s.moved, rot: Math.atan2(n[0], -n[1]) * 180 / Math.PI, run, slot: s, face, side };
  }
  // the pointer on the level the plan is cut at (seen from above, any level does)
  const planPoint = () => pointerOn(section && planCut ? section.p[2] : baseZ());
  const pxWorld = () => (camera.isOrthographicCamera ? (ortho.top - ortho.bottom) / ortho.zoom / viewH : 1);
  // in a plan or from above: the wall under the pointer, or within 12 px of it, on the storey the reader is in
  // (else on the one being cut); its face the side nearer the pointer. An outer wall keeps its outside out:
  // the sill belongs to the facade, whichever half of the wall the pointer is over
  function openingInPlan() {
    const q = planPoint(); if (!q) return null;
    const st = storeyHere(), z = planCut && section ? section.p[2] : null, box = (o) => M.bounds(worldV(o.id));
    const here = (o) => { if (st) return onStorey(o, st); if (z == null) return true; const b = box(o); return b.lo[2] < z && b.hi[2] > z; };
    const ws = scene.objects.filter(o => o.kind === "wall" && o.mesh.f.length && pickable(o) && items.get(o.id)?.group.visible && here(o)), reach = 12 * pxWorld();
    const r = PP.runUnder(ws.filter(o => R.isSized(o.recipe)).map(wallPlan), q, reach);
    if (r) { const out = r.wall.o.recipe.params.outSide; return openingAt(r.wall, r.run, r.t, out === "left" ? 1 : out === "right" ? -1 : r.side); }
    return ws.some(o => !R.isSized(o.recipe) && footprintHolds(o, [q[0], q[1], (box(o).lo[2] + box(o).hi[2]) / 2], reach)) ? { err: "free" } : null;
  }
  // the level a preview is drawn at, and how far off the wall's face its dimension line runs
  const openZ = (at) => (planLock ? (planCut && section ? section.p[2] : at.c[2] + at.h) : at.c[2]), openOff = (at) => (planLock ? at.side * 9 * pxWorld() : 0);
  // the lines of the opening in the wall (its outline; a door's leaf and swing, a window's glass) and the two
  // distances beside it, with a tick at each end
  function openingSegs(at) {
    const segs = [], p = L.paramsOf(placing.type, placing.params), flat = planLock, z = openZ(at), D = at.depth, w2 = at.w / 2;
    const line = (q, zz = z) => { for (let i = 0; i + 1 < q.length; i++) segs.push(q[i][0], q[i][1], zz, q[i + 1][0], q[i + 1][1], zz); };
    // the item's own frame: x along the wall, y across it from its middle, -y towards the face
    const mid = M.sub(at.c, M.mul(at.n, D / 2)), a = at.rot * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), toW = ([x, y]) => [mid[0] + x * co - y * si, mid[1] + x * si + y * co];
    if (flat) line([[-w2, -D / 2], [w2, -D / 2], [w2, D / 2], [-w2, D / 2], [-w2, -D / 2]].map(toW));
    else { const q = [[-w2, -D / 2], [w2, -D / 2]].map(toW); for (const zz of [z, z + at.h]) line(q, zz); for (const e of q) segs.push(...e, z, ...e, z + at.h); }
    if (placing.type === "door") for (const l of PP.doorLines(p, D)) line(l.map(toW), flat ? z : z + 1);
    else if (flat) line([[-w2, 0], [w2, 0]].map(toW));
    const s = at.slot, r = at.run, y = at.face + openOff(at), zd = flat ? z : z + at.h / 2, tk = flat ? 4 * pxWorld() : 6;
    for (const [t0, t1] of [[s.from, s.t - w2], [s.t + w2, s.to]]) {
      if (t1 - t0 < 0.05) continue;
      line([PP.atRun(r, t0, y), PP.atRun(r, t1, y)], zd);
      for (const t of [t0, t1]) if (flat) line([PP.atRun(r, t, y - tk), PP.atRun(r, t, y + tk)], zd); else { const q = PP.atRun(r, t, y); segs.push(...q, zd - tk, ...q, zd + tk); }
    }
    return segs;
  }
  let gapAt = null;    // where the two distances are written
  function showGaps(at) {
    const s = at && at.slot;
    if (!s) { gapAt = null; for (const d of gapEls) d.hidden = true; return; }
    const w2 = at.w / 2, z = openZ(at) + (planLock ? 0 : at.h / 2);
    gapAt = [(s.from + s.t - w2) / 2, (s.t + w2 + s.to) / 2].map(t => [...PP.atRun(at.run, t, at.face + openOff(at)), z]);
    gapAt.n = planLock ? at.n : null;
    // the one a typed number sets is the strong one
    gapEls.forEach((d, i) => { const k = "ab"[i], on = s.near === k; d.hidden = false; d.textContent = len(s[k]); d.style.opacity = on ? "1" : ".6"; d.style.fontWeight = on ? "700" : "400"; });
    emit("value", { text: U.show(s[s.near], scene.unit, opts.ui) });
  }
  function placeGapLabels() {
    if (!gapAt) return;
    // off the wall: on the far side of the dimension line in a plan, over it in the other views
    const q = gapAt.map(toScreen), up = Math.abs(q[1].y - q[0].y) > Math.abs(q[1].x - q[0].x), n = gapAt.n;
    const where = !n ? "" : up ? (n[0] > 0 ? "translate(9px, -50%)" : "translate(calc(-100% - 9px), -50%)") : n[1] > 0 ? "translate(-50%, calc(-100% - 7px))" : "translate(-50%, 7px)";
    gapEls.forEach((d, i) => { d.style.left = q[i].x + "px"; d.style.top = q[i].y + "px"; d.style.transform = where; });
  }
  // a distance typed while an opening is placed: from the side written strong (Tab: the other one)
  function wantGap(d) {
    if (d == null || d < 0) return "bad";
    const s = placing.at && placing.at.slot;
    placing.want = { side: placing.side || (s ? s.near : null), d };
    placeHover();
    return "";
  }
  const OPEN_ERR = { short: "open_short", room: "open_no_room", typed: "open_typed", free: "open_free" };
  // the options of what is placed, kept for the next one of its type
  const placeOpts = {};
  function setPlaceOpts(o) {
    if (!placing) return;
    placing.params = { ...placing.params, ...o }; placeOpts[placing.type] = { ...placeOpts[placing.type], ...o };
    if ("width" in o) placing.ownWidth = true;
    placeHover(); emit("placeopts");
  }
  function placeHover() {
    const at = placeAt(), segs = [];
    placing.at = at; showGaps(at);
    if (at && at.err) { setSegs(sketch, []); showSnap({ p: [0, 0, 0], kind: "face" }, t(OPEN_ERR[at.err] + "_tag")); return; }
    tag.hidden = true;
    if (at && at.slot) segs.push(...openingSegs(at));
    else if (at && at.wall) {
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
      const lo = M.add(at.c, b.lo), hi = M.add(at.c, b.hi), a = (at.rot || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a);
      const c = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]].map(([x, y]) => [at.c[0] + x * co - y * si, at.c[1] + x * si + y * co]);
      for (const z of [lo[2], hi[2]]) c.forEach((x, i) => segs.push(x[0], x[1], z, c[(i + 1) % 4][0], c[(i + 1) % 4][1], z));
      c.forEach(x => segs.push(x[0], x[1], lo[2], x[0], x[1], hi[2]));
    }
    setSegs(sketch, segs);
    invalidate();
  }
  async function placeClick() {
    const at = placeAt();
    if (at && at.err) { emit("notice", OPEN_ERR[at.err]); return; }
    if (at && at.onColumn) { emit("notice", "open_no_room"); return; }
    if (!at || at.notWall) { emit("notice", at && at.notWall ? "not_wall" : L.ITEMS[placing.type].kind === "wall" ? "need_wall" : "need_place"); return; }
    if (at.slid) emit("notice", "open_slid");
    // a stair: made from the storey's height (floor to floor), and it opens the slab above
    if (placing.type === "stairs") { placeStairs(at.c); return; }
    const before = snapshot();
    let params = { ...placing.params }, made;
    if (at.wall) {
      // a guest of the wall: its void opens the wall (and heals it when it moves or goes)
      if (at.depth > 0) params.depth = at.depth;
      const { p } = openingOn(at.o, placing.type, params); params.floor = p.floor; params.height = p.height;
      made = itemObjects(placing.type, params, M.sub(at.c, M.mul(at.n, (at.depth || 0) / 2)), at.rot);
      made[0].host = at.o.id;
      made[0].parent = at.o.parent || "";
      for (const x of made.slice(1)) x.parent = made[0].id;
    } else made = itemObjects(placing.type, params, at.c, at.rot || 0);
    scene.objects.push(...made);
    if (at.wall && scene.objects.some(x => x.kind === "lintel" && x.parent === at.o.id)) lintelsFor(at.o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: made[0].id }];
    rebuildAll(); commit(before);
    // the next one: measured from the nearer side again
    placing.want = placing.side = null;
    if (at.wall) { setSegs(sketch, []); showGaps(null); }
    emit("select", sel);
    if (placing.byHand && !at.wall) tellThrough(made[0].id);
  }
  // ---------- building phases: what stands at each step of the site ----------
  // 1 foundations and starter bars, 2 columns, 3 beams, slabs and stairs (the tabliye), 4 infill walls with
  // their tie bands, 5 windows and doors, 6 the roof, 7 the inside (rooms, furniture). The site, drawings
  // and helpers (0) always show. A part of an item is in its item's phase.
  let phase = 99, viewBeforePhase = null;
  // The building phases, in the order of a site: the foundation pit (lean concrete, footings, tie beams,
  // starter bars: the ground dug away); the column stubs up to the ground beams' underside; the fill under the
  // ground slab (hardcore, blinding, membrane, insulation), the ground beams and the ground slab, cast round the
  // stubs' heads (the ground back round them); then for each storey its columns up to the underside of the beams
  // over them, and those beams, the slab and the stair, cast together with the columns' heads (the joints), the
  // next storey's starter bars sticking out; then the infill walls with their lintels, the roof, the window and
  // door frames, and last the finishes: sills, door leaves, rails, plaster, floors, furniture and the works round
  // the house. A temporary guard stands at the stair well and round the roof slab from their pour until then.
  // A column is one piece floor to floor in the model; in the phases it is shown cast as far as it is by then.
  // phaseList() -> [{k: "dig" | "stubs" | "ground" | "cols" | "frame" | "walls" | "roof" | "open" | "all", st, roof}]
  const UNDER_SLAB = new Set(["blokaj", "grobeton", "membrane", "xps", "dampproof"]);
  const LAST_PARTS = new Set(["sill", "innersill", "leaf", "handle", "threshold", "rail", "sitework", "architrave", "fitting"]);   // (a downpipe goes up with the roof and its gutter)
  let phaseLv = null;
  const levelsNow = () => { const sts = storeysUp(); return sts.length ? [...sts.map(levelOf), levelOf(sts.at(-1)) + heightOf(sts.at(-1))] : [0]; };
  function phaseList() {
    const sts = storeysUp(), out = [{ k: "dig" }, { k: "stubs" }, { k: "ground" }];
    sts.forEach((st, i) => out.push({ k: "cols", st: st.name }, { k: "frame", st: st.name, roof: i === sts.length - 1 }));
    if (!sts.length) out.push({ k: "cols" }, { k: "frame", roof: true });
    out.push({ k: "walls" }, { k: "roof" }, { k: "open" }, { k: "all" });
    return out;
  }
  // the phase numbers: the slab at level k (0: the ground slab) is cast in frameAt(k); the column piece under
  // level k goes up in segAt(k) (under the ground slab: the stubs)
  const frameAt = (k) => (k <= 0 ? 3 : 2 * k + 3), segAt = (k) => (k <= 0 ? 2 : 2 * k + 2);
  function phaseOf(o) {
    const lv = phaseLv || levelsNow(), N = Math.max(1, lv.length - 1), W = 2 * N + 4, ALL = W + 3;
    const levelAt = (z) => { let k = 0; lv.forEach((l, i) => { if (Math.abs(l - z) < Math.abs(lv[k] - z)) k = i; }); return k; };
    for (let x = o, i = 0; x && i < 8; x = objById(x.parent), i++) {
      if (x.part && LAST_PARTS.has(x.part)) return ALL;
      if (x.kind === "layer" && UNDER_SLAB.has(x.part)) return objById(x.parent)?.kind === "slab" || x.part === "dampproof" ? 3 : 1;
      if (x.kind === "foundation") return 1;
      if (x.part === "canopy") { const w = worldV(x.id); return w.length ? frameAt(levelAt(M.bounds(w).hi[2])) : W + 1; }
      // a stair's own beams are cast with it (its columns go up with the storey's columns)
      if ((x.part === "landing" || x.part === "well") && x.kind === "beam" && objById(x.parent)?.kind === "stairs") continue;
      if (x.kind === "rebar" || x.kind === "beam" || x.kind === "slab") {
        const w = worldV(x.id); if (!w.length) return 1;
        const b = M.bounds(w);
        // a starter bar belongs with what it sticks out of: the footing, or the slab under its storey
        // (a slab's bars stand in the column lift under it, out of its top, before the slab is cast)
        if (x.kind === "rebar") return b.lo[2] < lv[0] - 30 ? 1 : segAt(levelAt(b.hi[2] - 90));
        return frameAt(levelAt(b.hi[2]));
      }
      // a column appears with its lowest piece
      if (x.kind === "column") { const w = worldV(x.id); if (!w.length) return segAt(1); const lo = M.bounds(w).lo[2], k = lv.findIndex(L => L > lo + 1); return segAt(k < 0 ? lv.length : k); }
      if (x.kind === "stairs") { const st = SC.storeyOf(scene, x), k = st ? levelAt(levelOf(st)) : 0; return frameAt(k + 1); }
      if (x.kind === "railing" && x.part === "scaffold") return W;
      if (x.kind === "railing" && x.part === "props") { const sl = objById(x.parent); return sl ? phaseOf(sl) : W; }
      if (x.kind === "railing") return x.part === "tempguard" ? (() => { const w = worldV(x.id); return w.length ? frameAt(levelAt(M.bounds(w).lo[2])) : W; })() : ALL;
      // a wall of no storey (a garden wall) is built with the works round the house
      if (x.kind === "wall") return SC.storeyOf(scene, x) ? W : ALL;
      // a drop is cast with the beam it hangs from
      if (x.kind === "lintel") { if (x.part !== "drop") return W; const w = worldV(x.id); return w.length ? frameAt(levelAt(M.bounds(w).hi[2] + 25)) : W; }
      if (x.kind === "roof" || x.kind === "roofpart") return W + 1;
      if (x.kind === "window" || x.kind === "door" || x.kind === "opening") return W + 2;
      if (["room", "furniture", "layer"].includes(x.kind)) return ALL;
      // a potted plant inside a storey is furniture, a shrub or a hedge is planted with the works round the
      // house; a tree on the site is there before (not built)
      if (x.kind === "plant" && (SC.storeyOf(scene, x) || x.recipe?.type === "shrub")) return ALL;
      if (x.kind === "storey") return 0;
    }
    return 0;
  }
  // how high a column stands at the phase reached (null: all of it): each piece up to the beams' underside
  // when its own phase comes, the joint above it when the slab there is cast
  function columnShownTop(o) {
    if (phase === 99 || o.kind !== "column") return null;
    const w = worldV(o.id); if (!w.length) return null;
    const b = M.bounds(w), lv = phaseLv || levelsNow(), cx = (b.lo[0] + b.hi[0]) / 2, cy = (b.lo[1] + b.hi[1]) / 2;
    // (the beams the column carries: over its middle)
    const soffit = (L) => { const bs = scene.objects.filter(x => x.kind === "beam" && !hiddenOf(x) && x.mesh.f.length).map(x => M.bounds(worldV(x.id))).filter(bb => Math.abs(bb.hi[2] - L) < 2 && cx >= bb.lo[0] - 1 && cx <= bb.hi[0] + 1 && cy >= bb.lo[1] - 1 && cy <= bb.hi[1] + 1); return bs.length ? Math.min(...bs.map(bb => bb.lo[2])) : L; };
    let shown = b.lo[2], lastK = -1, broke = false;
    for (let k = 0; k < lv.length; k++) {
      const L = lv[k]; if (!(L > b.lo[2] + 1 && L <= b.hi[2] + 1)) continue;
      lastK = k;
      if (phase < segAt(k)) { broke = true; break; }
      shown = Math.max(shown, Math.min(b.hi[2], soffit(L)));
      if (phase < frameAt(k)) { broke = true; break; }
      shown = Math.min(b.hi[2], L);
    }
    if (!broke && b.hi[2] > shown + 1 && phase >= segAt(lastK + 1)) shown = b.hi[2];
    return shown >= b.hi[2] - 1 ? null : shown;
  }
  // shown at the phase reached: what is built by then (a temporary guard only until the end)
  // (the "Kaba inşaat" view of a finished model shows the site while the walls are laid: the frame up, the
  // ground storey's walls done, some of the top storey's half built, the scaffold up, the guards on the top
  // slab and round the well; no roof, no frames, no finishes)
  // the phase shown: the one chosen, or in the "Kaba inşaat" view of a finished model the walls' (the frame
  // up, the walls being laid, the scaffold standing)
  const shownPhase = () => { const lv0 = phaseLv || levelsNow(), N0 = Math.max(1, lv0.length - 1); return phase === 99 && wallView === "raw" ? 2 * N0 + 4 : phase; };
  const builtBy = (o) => {
    const lv0 = phaseLv || levelsNow(), N0 = Math.max(1, lv0.length - 1), P = shownPhase();
    const ph = phaseOf(o); if (ph > P) return false;
    if (o.part === "scaffold") return P !== 99;
    if (o.part === "props") return P < 2 * N0 + 4;
    if (o.part !== "tempguard") return true;
    if (P === 99) return false;
    // a slab edge's guard: until the walls stand on it (the top slab's: until the roof is on); the well's: to the end
    const sl = objById(o.parent); if (sl?.kind !== "slab") return true;
    const lv = phaseLv || levelsNow(), N = Math.max(1, lv.length - 1), W = 2 * N + 4, w = worldV(o.id), top = w.length && Math.abs(M.bounds(w).lo[2] - lv.at(-1)) < 5;
    return P < (top ? W + 1 : W);
  };
  function setPhase(n) {
    const P = phaseList().length, was = phase;
    phase = n >= P ? 99 : Math.max(1, Math.round(n));
    // before the plaster: the walls bare; at the end the finished building: the view as it was, or the
    // finished one if that was the raw view (which shows a finished model as the walls go up)
    if (phase < P && wallView !== "raw") { viewBeforePhase = wallView; setWallView("raw"); }
    else if (phase === 99 && was !== 99) { const v = viewBeforePhase && viewBeforePhase !== "raw" ? viewBeforePhase : "finished"; viewBeforePhase = null; setWallView(v); }
    applyDim(); invalidate(); emit("phase", phase);
  }
  // ---------- lintels and tie bands (lento, hatıl) ----------
  // Over each window and door a reinforced concrete lintel, as thick as the wall (a hair proud of it), 20 cm
  // deep, resting 20 cm on each side; openings whose lintels would meet (same head) share one; a lintel
  // stops at the wall's ends (the columns). A wall with no opening gets none. Only a wall taller than 3 m
  // gets a tie band (hatıl) along its whole length, at the doors' head (+2.10), which is then the lintel of
  // the openings with their head there. Under the plaster: they show in the bare structure view.
  const BAND = { at: 210, h: 20, bear: 20, over: 300 };
  function lintelsFor(wall) {
    if (!wall || wall.kind !== "wall" || !R.isSized(wall.recipe)) return [];
    scene.objects = scene.objects.filter(x => !(x.kind === "lintel" && x.parent === wall.id));
    const p = wall.recipe.params, T = p.thickness + 0.6, made = [], z0 = wall.pos[2], floor = floorOf(wall);
    const guests = scene.objects.filter(g => g.host === wall.id && (g.kind === "window" || g.kind === "door"));
    const band = p.height > BAND.over;
    const prismOf = (loops, zb, h) => { const v = [], f = [[]]; loops.forEach((l, k) => { const ring = k === 0 ? P2.ccw(l) : P2.ccw(l).reverse(); f[0].push(ring.map(([x, y]) => { v.push([x, y, zb]); return v.length - 1; })); }); return M.pushPull({ v, f }, 0, h).mesh; };
    const obj = (name, pos, rot, mesh, drop) => ({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), name), kind: "lintel", ...(drop ? { part: "drop" } : {}), color: drop ? "#cfc9bf" : "#bcb8b0", pos, rot, mesh, type: SC.newId("t"), parent: wall.id, made: "" });
    if (band) {
      const loops = R.wallFootprint({ ...p, thickness: T, joined: p.joined });
      try { made.push(obj(t("tie_band"), wall.pos.slice(), wall.rot.slice(), prismOf(loops, floor - z0 + BAND.at, BAND.h))); } catch { /* an odd outline */ }
    }
    // The wall's runs in the world, one for each straight stretch of its axis (its joined path: between the columns'
    // faces it meets, where it has one; a ring's last corner to its first too): [{A, u, Lw, lo, hi}], lo and hi how far
    // a lintel may reach along it. Where the wall bends gently (a round one, drawn in short pieces) that is into the next
    const path = (!p.closed && p.joined && p.joined.length >= 2 ? p.joined : p.path) || [], Mw = SC.matrixOf(wall), [sl, sr] = R.wallSides(p), W = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
    const pts = path.map(W).filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-6), runsW = [];
    (p.closed ? pts : pts.slice(0, -1)).forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], Lw = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Lw < 1e-6) return; const u = [(b[0] - a[0]) / Lw, (b[1] - a[1]) / Lw];
      // (drawn along one of its faces: the axis lies half the difference aside)
      const m = (sl - sr) / 2, A = [a[0] - u[1] * m, a[1] + u[0] * m], last = runsW[runsW.length - 1];
      if (last && last.u[0] * u[0] + last.u[1] * u[1] > 0.99999) last.Lw += Lw; else runsW.push({ A, u, Lw });
    });
    runsW.forEach((r, i) => {
      const soft = (o) => (o && o !== r && o.u[0] * r.u[0] + o.u[1] * r.u[1] > 0.9 ? o.Lw : 0), n = runsW.length;
      r.lo = -soft(runsW[p.closed ? (i + n - 1) % n : i - 1]); r.hi = r.Lw + soft(runsW[p.closed ? (i + 1) % n : i + 1]);
    });
    // the run each opening is in: the one its middle lies on
    const runOf = (g) => { let best = null; for (const r of runsW) { const dx = g.pos[0] - r.A[0], dy = g.pos[1] - r.A[1], t = Math.max(0, Math.min(r.Lw, dx * r.u[0] + dy * r.u[1])), d = Math.hypot(dx - r.u[0] * t, dy - r.u[1] * t); if (!best || d < best.d - 1e-6) best = { r, d }; } return best && best.r; };
    // each opening's span along the axis, by its head: [t0, t1, head, guest]
    const spans = [];
    for (const g of guests) {
      const gp = L.paramsOf(g.recipe ? g.recipe.type : g.kind, g.recipe ? g.recipe.params : {}), head = (g.pos[2] - floor) + gp.height, run = runOf(g);
      if (!run || (band && Math.abs(head - BAND.at) < 5)) continue;
      const tg = (g.pos[0] - run.A[0]) * run.u[0] + (g.pos[1] - run.A[1]) * run.u[1];
      // a pier of less than 25 cm left between the lintel and the wall's end (a column's face) is not laid in
      // blocks: the lintel runs on to the face
      let t0 = Math.max(run.lo, tg - gp.width / 2 - BAND.bear), t1 = Math.min(run.hi, tg + gp.width / 2 + BAND.bear);
      if (!run.lo && t0 < 25) t0 = 0;
      if (run.hi === run.Lw && run.Lw - t1 < 25) t1 = run.Lw;
      spans.push({ run, t0, t1, o0: tg - gp.width / 2, o1: tg + gp.width / 2, head, g });
    }
    // the wall's top (the beam's underside) over its floor: a course of less than 25 cm over a lintel is not
    // laid either: there the lintel is a drop of the beam (sarkit), cast with it in one piece down to the head
    const topRel = (z0 - floor) + p.height;
    spans.sort((a, b) => runsW.indexOf(a.run) - runsW.indexOf(b.run) || a.head - b.head || a.t0 - b.t0);
    const runs = [];
    for (const sp of spans) { const last = runs[runs.length - 1]; if (last && last.run === sp.run && Math.abs(last.head - sp.head) < 2 && sp.t0 <= last.t1 + 1) { last.t1 = Math.max(last.t1, sp.t1); last.o0 = Math.min(last.o0, sp.o0); last.o1 = Math.max(last.o1, sp.o1); } else runs.push({ ...sp }); }
    // the beams over the wall (their underside at its top): a drop hangs only from a beam, not from a slab
    const zTop = floor + topRel, overBeams = scene.objects.filter(x => x.kind === "beam" && !x.part && !hiddenOf(x) && x.mesh.v.length).map(x => M.bounds(worldV(x.id))).filter(b => Math.abs(b.lo[2] - zTop) < 3);
    for (const r of runs) {
      const { A, u } = r.run, underBeam = (t) => { const q = [A[0] + u[0] * t, A[1] + u[1] * t]; return overBeams.some(b => q[0] > b.lo[0] - 2 && q[0] < b.hi[0] + 2 && q[1] > b.lo[1] - 2 && q[1] < b.hi[1] + 2); };
      // a box along the axis from t0 to t1, its bottom at the head, in the first guest's frame
      const g = r.g, a = (g.rot[2] || 0) * Math.PI / 180, gx = [Math.cos(a), Math.sin(a)], sgn = gx[0] * u[0] + gx[1] * u[1] >= 0 ? 1 : -1;
      // (under a slab with no beam: a lintel laid with the wall, up to the slab; a drop spans the opening only,
      // the wall beside it goes up to the beam)
      const narrow = topRel - (r.head + BAND.h) < 25 && topRel - r.head > BAND.h, drop = narrow && underBeam((r.o0 + r.o1) / 2), hl = narrow ? topRel - r.head : BAND.h;
      if (drop) { r.t0 = Math.max(r.run.lo, r.o0); r.t1 = Math.min(r.run.hi, r.o1); }
      // across the wall on its axis (an opening may sit off it: a door flush with a face), a drop as wide as
      // the beam over it is deep
      const n = [-u[1], u[0]], gy = [-Math.sin(a), Math.cos(a)], off = -(((g.pos[0] - A[0]) * n[0] + (g.pos[1] - A[1]) * n[1])) * (gy[0] * n[0] + gy[1] * n[1]);
      const tg = (g.pos[0] - A[0]) * u[0] + (g.pos[1] - A[1]) * u[1], c = ((r.t0 + r.t1) / 2 - tg) * sgn, m = M.box(r.t1 - r.t0, drop ? p.thickness : T, hl);
      made.push(obj(t(drop ? "lintel_drop" : "lintel_one"), g.pos.slice(), g.rot.slice(), { v: m.v.map(q => [q[0] + c, q[1] + off, q[2] + (r.head - (g.pos[2] - floor))]), f: m.f }, drop));
    }
    scene.objects.push(...made);
    return made;
  }
  // a wall that has lintels gets them again when its openings came, went, moved or changed size, or it did itself
  // (in the edit's own step)
  // a wall drawn in one go, a ring or a line with corners, into one wall for each of its sides: each can be moved then,
  // and the two beside it follow at the corners. Its doors, windows and lintels go with the side they are on
  function splitWall(id) {
    const w = objById(id), p = w && w.recipe && w.recipe.params;
    if (!w || w.kind !== "wall" || isLocked(w) || !R.isSized(w.recipe) || p.path.length < 3) return false;
    const before = snapshot(), n = p.path.length, Mw = SC.matrixOf(w), at = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }, made = [];
    for (let i = 0; i < (p.closed ? n : n - 1); i++) {
      const { joined, ...q } = p, recipe = { type: "wall", params: { ...q, path: [p.path[i], p.path[(i + 1) % n]], closed: false } }, o = { ...w, id: SC.newId(), type: SC.newId("t"), name: SC.uniqueName(scene.objects.concat(made), KINDS.wall[opts.ui === "en" ? "en" : "tr"]), recipe, mesh: R.make(recipe) };
      delete o.cut; made.push(o);
    }
    const near = (g) => { const b = g.mesh && g.mesh.v.length ? M.bounds(worldV(g.id)) : { lo: g.pos, hi: g.pos }, c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2], d = made.map(o => P2.pointSegDist(c, ...o.recipe.params.path.map(at))); return made[d.indexOf(Math.min(...d))].id; };
    for (const g of scene.objects) { if (g.host !== w.id && g.parent !== w.id) continue; const to = near(g); if (g.host === w.id) g.host = to; if (g.parent === w.id) g.parent = to; }
    scene.objects = scene.objects.flatMap(o => (o === w ? made : [o]));
    sel = made.map(o => ({ id: o.id }));
    rebuildAll(); commit(before); emit("select", sel);
    return made.length;
  }
  function lintelsFollow(was) {
    if (!was) return;
    const has = new Set(scene.objects.filter(x => x.kind === "lintel").map(x => x.parent)); if (!has.size) return;
    const sign = (sc) => { const by = new Map(); for (const g of sc.objects) if (g.host && has.has(g.host) && (g.kind === "window" || g.kind === "door")) { const q = (g.recipe && g.recipe.params) || {}; by.set(g.host, (by.get(g.host) || "") + JSON.stringify([g.id, g.pos, g.rot, q.width, q.height])); } for (const w of sc.objects) if (has.has(w.id)) { const { path, closed, thickness, justify, height } = (w.recipe && w.recipe.params) || {}; by.set(w.id, JSON.stringify([w.pos, w.rot, path, closed, thickness, justify, height]) + (by.get(w.id) || "")); } return by; };
    const a = sign(was), b = sign(scene); let n = 0;
    for (const [id, k] of b) if (a.has(id) && a.get(id) !== k) { lintelsFor(objById(id)); n++; }
    if (n) { sel = sel.filter(x => objById(x.id)); rebuildAll(); }
  }
  // all the walls of the storey one is in, again (after windows and doors have moved)
  function placeLintels() {
    const st = storeyHere(), walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && onStorey(o, st) && !hiddenOf(o));
    if (!walls.length) return { err: "st_need_walls" };
    const before = snapshot(); let n = 0;
    for (const w of walls) n += lintelsFor(w).length;
    rebuildAll(); commit(before);
    return { made: n };
  }
  // ---------- floor build-up: what is laid on a slab, under it, and on the stairs ----------
  // A storey's level is its structural slab's top (kaba kot). On the slab lie screed and the floor
  // finish, FLOOR_UP in all: the finished floor (ince kot) is that much higher. Under the slab above, the
  // ceiling's plaster. The ground floor slab lies on insulation, a damp-proof membrane, blinding concrete
  // and hardcore. A stair gets a tread finish as thick as the floors' build-up, so that every finished
  // riser, the first and the last too, is the same height as the cast ones.
  const FLOOR_LAYERS = [["screed", 5, "#d9d6cf"], ["floor", 2, "#a8998a"]], CEIL = ["plaster", 2, "#ece7dd"];
  const UNDER_GROUND = [["xps", 5, "#f0e3a0"], ["membrane", 1, "#2a2c30"], ["grobeton", 10, "#bdb9b1"], ["blokaj", 20, "#cfc6b4"]];
  const FLOOR_UP = FLOOR_LAYERS.reduce((a, l) => a + l[1], 0);
  const PLINTH = { down: 60, up: 30, proud: 2, color: "#8f8a82" };
  const FLOOR_WOOD = "#b48c63", FLOOR_CERAMIC = "#c9ccc8", SKIRT = { t: 1.2, h: 8, color: "#f1eee7" };
  // a solid standing on rings (world xy: the outer one, then holes) from z0, h high, in world coordinates
  function prismW(rings, z0, h) {
    const v = [], f = [[]];
    rings.forEach((l, k) => { const ring = k === 0 ? P2.ccw(l) : P2.ccw(l).reverse(); f[0].push(ring.map(([x, y]) => { v.push([x, y, z0]); return v.length - 1; })); });
    return M.pushPull({ v, f }, 0, h).mesh;
  }
  function boxW(x0, x1, y0, y1, z0, z1) { const m = M.box(x1 - x0, y1 - y0, z1 - z0); return { v: m.v.map(q => [q[0] + (x0 + x1) / 2, q[1] + (y0 + y1) / 2, q[2] + z0]), f: m.f }; }
  function joinMeshes(ms) { const v = [], f = []; for (const m of ms) { const k = v.length; for (const p of m.v) v.push(p); for (const face of m.f) f.push(face.map(l => l.map(i => i + k))); } return { v, f }; }
  // a slab's top face in the world: [outer, ...holes] (the stair well is a hole)
  function topLoops(o) {
    const W = worldV(o.id);
    let best = null;
    o.mesh.f.forEach((face, fi) => { const n = M.faceNormal(o.mesh, fi); if (n[2] < 0.9) return; const z = W[face[0][0]][2]; if (!best || z > best.z + 1e-6 || (Math.abs(z - best.z) < 1e-6 && face.length > best.face.length)) best = { z, face }; });
    return best ? best.face.map(l => l.map(i => [W[i][0], W[i][1]])) : [];
  }
  // the slab whose top is at level z (and the parts of it over xy, roughly: its outline's box)
  const slabAt = (z) => scene.objects.filter(o => o.kind === "slab" && !away(o) && o.mesh.f.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - z) < 2);
  const ringsBox = (r) => { const b = M.bounds(r.map(q => [q[0], q[1], 0])); return b; };
  const boxesMeet = (a, b) => a.lo[0] < b.hi[0] && b.lo[0] < a.hi[0] && a.lo[1] < b.hi[1] && b.lo[1] < a.hi[1];
  // a stair's outline from above and its treads, in the world
  function stairWorld(o) {
    const sp = R.stairPlan(o.recipe.params), Mw = SC.matrixOf(o), w = (x, y, z = 0) => { const v = V([x, y, z]).applyMatrix4(Mw); return [v.x, v.y, v.z]; };
    return { sp, Mw, w, footprint: sp.footprint.map(([x, y]) => w(x, y).slice(0, 2)) };
  }
  // ---------- rooms over a stair well ----------
  // A room has a floor only where a slab (or a beam's top) is under it: the stair well (a notch at the
  // slab's edge or a hole in it) and the stairs arriving at its floor are left out of it, so that its
  // air, its floor area and the layers laid in it stop at the well.
  const arrivingAt = (z) => scene.objects.filter(o => o.kind === "stairs" && R.isSized(o.recipe) && !hiddenOf(o) && Math.abs(levelOf(SC.storeyOf(scene, o)) + (o.recipe.params.rise || 0) - z) < 2).map(o => stairWorld(o).footprint);
  async function fitRoomWells(rooms) {
    let n = 0;
    for (const rm of rooms) {
      const p = rm.recipe && rm.recipe.type === "room" ? rm.recipe.params : null, st = p && SC.storeyOf(scene, rm);
      if (!p || !Array.isArray(p.outline) || !st) continue;
      const E = levelOf(st), slabs = slabAt(E);
      if (!slabs.length) continue;
      const Mw = SC.matrixOf(rm), Mi = Mw.clone().invert();
      const toW = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }, toL = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mi); return [r4(v.x), r4(v.y)]; };
      // the room as drawn (its outline with what was cut before put back: holes are worked out again)
      // (a well that cut its edge has left, too: the outline from before that cut, while nobody has changed it since)
      const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((q, i) => Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) < 0.05);
      const drawn = Array.isArray(p.whole) && same(p.fitted, p.outline) ? p.whole : p.outline, edge = p.outline;
      const ring = drawn.map(toW), rb = ringsBox(ring);
      const floors = [...slabs.map(sl => topLoops(sl)).filter(l => l.length),
        ...scene.objects.filter(o => o.kind === "beam" && !hiddenOf(o) && o.mesh.f.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - E) < 2).map(footRingW).filter(Boolean).map(r => [r])];
      const stairs = arrivingAt(E).filter(f => boxesMeet(ringsBox(f), rb));
      let res;
      try { res = await roomFloor(ring, floors, stairs); } catch { continue; }
      if (!res.net.length || res.cut < 500) { if ((p.holes && p.holes.length) || drawn !== edge) { p.outline = drawn; delete p.holes; delete p.whole; delete p.fitted; rm.mesh = R.make(rm.recipe); n++; } continue; }
      const main = res.net.slice().sort((a, b) => Math.abs(P2.signedArea(b[0])) - Math.abs(P2.signedArea(a[0])))[0];
      p.outline = main[0].map(toL);
      if (Math.abs(Math.abs(P2.signedArea(p.outline)) - Math.abs(P2.signedArea(drawn))) > 1) { p.whole = drawn; p.fitted = p.outline; } else { delete p.whole; delete p.fitted; }
      p.holes = main.slice(1).map(h => h.map(toL));
      if (!p.holes.length) delete p.holes;
      rm.mesh = R.make(rm.recipe);
      n++;
    }
    return n;
  }
  // every room of the scene, again (after the stairs or the slabs changed)
  async function fitRooms() {
    const before = snapshot(), n = await fitRoomWells(scene.objects.filter(o => o.kind === "room"));
    if (n) { rebuildAll(); commit(before); }
    return n;
  }

  // ---------- coats: render, plaster, tiles over the structure ----------
  // On site the render and the plaster go on last, in one coat over the blocks and the concrete alike. A
  // wall's finishes (its finishOut / finishIn lists) say what the coat is; once the coats are made, the
  // wall's own thickness is all units (its faces are the blocks', under the coat).
  const COAT_PARTS = new Set(["render", "wallplaster", "tiles"]);
  const WET_FIXTURES = new Set(["wc", "shower", "bath", "basin"]);
  const WET_USES = new Set(["banyo", "wc"]);
  const coated = () => scene.objects.some(o => o.kind === "layer" && COAT_PARTS.has(o.part) && !hiddenOf(o));
  // a wall's outline from above, in the world
  const wallRingsW = (o) => { const Mw = SC.matrixOf(o); return R.wallFootprint(o.recipe.params).map(r => r.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; })); };
  // any piece's outline from above: its lowest face facing down
  function footRingW(o) {
    const W = worldV(o.id); let best = null;
    o.mesh.f.forEach((face, fi) => { const n = M.faceNormal({ v: W, f: o.mesh.f }, fi); if (n[2] > -0.9) return; const z = W[face[0][0]][2]; if (!best || z < best.z) best = { z, face }; });
    return best ? best.face[0].map(i => [W[i][0], W[i][1]]) : null;
  }
  // the most common of a list of strings
  const mostOf = (xs) => { const c = new Map(); for (const x of xs) c.set(x, (c.get(x) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };
  // what a room's walls want on their inner faces: plaster and paint (its colour), or tiles
  function roomCoat(ring, st, rm) {
    const walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !away(o) && onStorey(o, st));
    const lists = [], paints = [];
    ring.forEach((q, i) => {
      const r = ring[(i + 1) % ring.length], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (L < 10) return;
      // a point just behind the edge's middle, in the wall (rooms run counter-clockwise or not: try both sides)
      const mx = (q[0] + r[0]) / 2, my = (q[1] + r[1]) / 2, nx = -(r[1] - q[1]) / L, ny = (r[0] - q[0]) / L;
      for (const sgn of [1, -1]) {
        const pt = [mx + nx * 2 * sgn, my + ny * 2 * sgn];
        if (M.inPoly(pt, ring)) continue;
        const w = walls.find(o => { const rs = wallRingsW(o); return M.inPoly(pt, rs[0]) && !rs.slice(1).some(h => M.inPoly(pt, h)); });
        if (w) { const p = w.recipe.params; lists.push(p.finishIn != null ? p.finishIn : "kaba,alci,saten,boya"); paints.push(p.paintIn || MT.DEFAULT_PAINT.in); }
      }
    });
    const list = MT.listOf(mostOf(lists) ?? "kaba,alci,saten,boya");
    // a wet room (a bathroom or a WC by its use or its name, or a WC, a shower, a bath, a basin stands in it) is
    // tiled, whatever its walls' lists say
    const wet = (rm && WET_USES.has(roomUse(rm))) || scene.objects.some(o => o.recipe && WET_FIXTURES.has(o.recipe.type) && !away(o) && onStorey(o, st) && (() => { const c = V([0, 0, 0]).applyMatrix4(SC.matrixOf(o)); return M.inPoly([c.x, c.y], ring); })());
    const tiles = wet || list.includes("seramik");
    if (wet && !list.includes("seramik")) return { t: MT.layersThickness("kaba,seramik"), part: "tiles", color: "#e2eaed" };
    return { t: MT.layersThickness(list.join(",")), part: tiles ? "tiles" : "wallplaster", color: tiles ? "#e2eaed" : mostOf(paints) || MT.DEFAULT_PAINT.in };
  }
  // the openings (windows, doors) near a plan box, as solids reaching well through the wall, z0 to z1
  function openingCutters(rb, z0, z1) {
    const out = [];
    for (const g of scene.objects.filter(x => (x.kind === "window" || x.kind === "door") && !away(x))) {
      const gp = L.paramsOf(g.recipe ? g.recipe.type : g.kind, g.recipe ? g.recipe.params : {}), Mg = SC.matrixOf(g), d2 = (gp.depth || 25) / 2 + 60;
      const base = V([0, 0, 0]).applyMatrix4(Mg).z;
      if (!(gp.width > 0 && gp.height > 0) || base > z1 || base + gp.height < z0) continue;
      const ring = [[-gp.width / 2, -d2], [gp.width / 2, -d2], [gp.width / 2, d2], [-gp.width / 2, d2]].map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mg); return [v.x, v.y]; });
      if (!boxesMeet(ringsBox(ring), { lo: [rb.lo[0] - 80, rb.lo[1] - 80], hi: [rb.hi[0] + 80, rb.hi[1] + 80] })) continue;
      out.push(prismW([ring], base, gp.height));
    }
    return out;
  }
  // the facade's coat: round each storey's walls, columns and rooms, from its floor (the lowest: its
  // slab's bottom) to its top; the storeys' bands joined into one solid, the openings cut out
  async function facadeCoat(storeys, cutAway) {
    const outer = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !away(o) && o.recipe.params.outSide);
    if (!outer.length) return null;
    const list = MT.listOf(mostOf(outer.map(o => o.recipe.params.finishOut || "kaba,ince,boya"))), t = MT.layersThickness(list.join(","));
    if (!(t > 0)) return null;
    const color = mostOf(outer.map(o => o.recipe.params.paintOut || MT.DEFAULT_PAINT.out));
    let solid = null;
    for (const st of storeys) {
      const here = scene.objects.filter(o => onStorey(o, st) && !away(o));
      const rings = [
        ...here.filter(o => o.kind === "wall" && R.isSized(o.recipe)).flatMap(o => wallRingsW(o).slice(0, 1)),
        ...here.filter(o => o.kind === "column" && o.part !== "landing" && o.mesh.f.length).map(footRingW).filter(Boolean),
        ...here.filter(o => o.kind === "room" && o.recipe && o.recipe.params.outline).map(o => { const Mw = SC.matrixOf(o); return o.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }); }),
      ].filter(r => r.length > 2);
      if (!rings.length) continue;
      const E = levelOf(st), top = E + heightOf(st);
      const z0 = st === storeys[0] ? Math.min(E, ...slabAt(E).map(sl => M.bounds(worldV(sl.id)).lo[2])) : E;
      for (const g of await bandOutside(rings, t)) {
        const pm = prismW(g, z0, top - z0);
        solid = solid ? await boolean("union", [solid, pm]).catch(() => joinMeshes([solid, pm])) : pm;
      }
    }
    if (!solid) return null;
    const b = M.bounds(solid.v), m = await cutAway(solid, openingCutters({ lo: b.lo, hi: b.hi }, b.lo[2], b.hi[2]));
    return m ? { mesh: m, color, t } : null;
  }
  // the reveals of a window or a door: the coat of each side (the room's, or the facade's render) turns into
  // the opening along its jambs and its head, from the wall's face to the frame (the sills and the threshold
  // close the bottom) -> [{side coat, mesh}] in the world
  function revealLinings(g, sideCoat) {
    const gp = L.paramsOf(g.recipe ? g.recipe.type : g.kind, g.recipe ? g.recipe.params : {}), Mg = SC.matrixOf(g);
    const D = g.void ? g.void.depth : gp.depth || 20, w = gp.width, h = gp.height, door = g.kind === "door";
    // a door's frame is as deep as the wall and its plaster (and the architraves cover the joint): no lining
    if (door) return [];
    const fd = Math.min(D, 8), zb = 0, out = [];
    const box = (x0, x1, y0, y1, z0, z1) => { const m = boxW(x0, x1, y0, y1, z0, z1); return { v: m.v.map(q => { const v = V(q).applyMatrix4(Mg); return [v.x, v.y, v.z]; }), f: m.f }; };
    for (const sgn of [1, -1]) {
      const probe = V([0, sgn * (D / 2 + 15), Math.min(h / 2, 120)]).applyMatrix4(Mg), c = sideCoat([probe.x, probe.y, probe.z], g);
      if (!c || !(c.t > 0)) continue;
      const ya = sgn > 0 ? fd / 2 : -(D / 2 + c.t), yb = sgn > 0 ? D / 2 + c.t : -fd / 2, t = c.t;
      out.push({ coat: c, mesh: joinMeshes([box(-w / 2, -w / 2 + t, ya, yb, zb, h - t), box(w / 2 - t, w / 2, ya, yb, zb, h - t), box(-w / 2, w / 2, ya, yb, h - t, h)]) });
    }
    return out;
  }
  // The parts of floorLayers that refreshCoats makes again one by one: a room, a door's threshold, a storey's
  // tile bands, the facade, the reveals. obj takes what they make.
  // (while the coats follow an edit, what is hidden counts as there: the facade of a hidden storey stays; only a
  // hidden room that never had layers is left out, as it was: coatsSeeAll holds those, null at other times)
  let coatsSeeAll = null;
  const away = (o) => (coatsSeeAll ? coatsSeeAll.has(o.id) : hiddenOf(o));
  const layerWord = (k) => t("layer_" + k);
  const layerMaker = (made, but) => (name, part, color, mesh, parent) => { made.push({ id: SC.newId(), name: SC.uniqueName((but ? scene.objects.filter(o => !but.has(o)) : scene.objects).concat(made), name), kind: "layer", part, color, pos: [0, 0, 0], rot: [0, 0, 0], mesh, type: SC.newId("t"), parent, made: "" }); };
  // the made ones' own coordinates: from their box's corner
  function toCorners(made) { for (const o of made) { const b = M.bounds(o.mesh.v); o.pos = [b.lo[0], b.lo[1], b.lo[2]]; o.mesh = { v: o.mesh.v.map(q => [q[0] - o.pos[0], q[1] - o.pos[1], q[2] - o.pos[2]]), f: o.mesh.f }; } }
  const cutAway = async (m, cutters) => { let r = m; for (const c of cutters) { try { r = await boolean("difference", [r, c]); } catch (e) { if (e.message === "empty") return null; if (coatsSeeAll) throw e; } } return r; };
  // all the cuts in one go (a coat with many openings: each cut on its own would round off the solid)
  const cutAll = async (m, cutters) => { if (!cutters.length) return m; try { return await boolean("difference", [m, ...cutters]); } catch (e) { return e.message === "empty" ? null : cutAway(m, cutters); } };
  const roomsOn = (st) => scene.objects.filter(o => o.kind === "room" && !away(o) && onStorey(o, st) && o.recipe && o.recipe.params.outline);
  const ringOf = (rm) => { const Mw = SC.matrixOf(rm); return rm.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }); };
  // a storey's levels, the slab over it, the beams under that, and the wells its layers stop at
  function levelParts(st) {
    const E = levelOf(st), top = E + heightOf(st);
    // what the floor's layers stop at: this floor's wells, the stairs that stand on it; the ceiling's: the wells above
    // a stair's well: its outline from above, in the floor it arrives at (and the ceiling under it);
    // the slab's own holes too (a well cut as a notch at the slab's edge is no hole)
    const arriving = (z) => scene.objects.filter(o => o.kind === "stairs" && R.isSized(o.recipe) && !away(o) && Math.abs(levelOf(SC.storeyOf(scene, o)) + (o.recipe.params.rise || 0) - z) < 2).map(o => stairWorld(o).footprint);
    const wellsHere = [...slabAt(E).flatMap(sl => topLoops(sl).slice(1)), ...arriving(E)], wellsAbove = [...slabAt(top).flatMap(sl => topLoops(sl).slice(1)), ...arriving(top)];
    const above = slabAt(top);
    const bot = above.length ? Math.min(...above.map(sl => M.bounds(worldV(sl.id)).lo[2])) : top;
    // the beams that carry the slab above (their tops at its level)
    const beamsUnder = scene.objects.filter(o => o.kind === "beam" && !away(o) && o.mesh.f.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - top) < 2);
    return { E, bot, above, wellsHere, wellsAbove, beamsUnder };
  }
  // a room's layers: its walls' coat, its floor from the screed up, its skirting, its ceiling's plaster
  async function roomLayers(rm, st, { E, bot, above, wellsHere, wellsAbove, beamsUnder }, obj) {
    const tn = layerWord;
    const Mw = SC.matrixOf(rm), ring = rm.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }), rb = ringsBox(ring);
    const roomHoles = (rm.recipe.params.holes || []).map(h => h.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
    // (a stair stands on the finished floor: the floor runs on under it, under the landing too)
    const cutF = wellsHere.filter(h => boxesMeet(ringsBox(h), rb)).map(h => prismW([h], E - 50, FLOOR_UP + 100));
    // the walls' coat inside the room, from the slab up to the ceiling's plaster: plaster and paint, or
    // tiles (what the walls round it ask for on their inner faces); the floor's layers inside it
    // the plaster only where walls and columns are (not along the stair well's open edge)
    const nearW = [...scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !away(o) && onStorey(o, st)).flatMap(o => wallRingsW(o).slice(0, 1)),
      ...scene.objects.filter(o => o.kind === "column" && !away(o) && onStorey(o, st) && o.mesh.f.length).map(footRingW).filter(Boolean)];
    const coat = roomCoat(ring, st, rm), band = coat.t > 0 ? await bandInside([ring, ...roomHoles], coat.t, nearW) : null;
    if (band && band.band.length) {
      const cutO = openingCutters(rb, E, bot), ceilZ = bot - (above.length ? CEIL[1] : 0);
      let m = null;
      const add = (pm) => { if (pm) m = m ? joinMeshes([m, pm]) : pm; };
      for (const g of band.band) add(await cutAll(prismW(g, E, ceilZ - E), cutO));
      // the beams under this ceiling, wrapped in the same coat (by the level of their soffits)
      const soffits = new Map();
      for (const bm of beamsUnder) { const r = footRingW(bm); if (!r || !boxesMeet(ringsBox(r), rb)) continue; const z = Math.round(M.bounds(worldV(bm.id)).lo[2]); if (!soffits.has(z)) soffits.set(z, []); soffits.get(z).push(r); }
      for (const [bz, rings] of soffits) {
        if (bz <= E + 50 || bz >= ceilZ - 1) continue;
        const w = await bandInside([ring, ...roomHoles], coat.t, nearW, rings);
        for (const g of w.soffit) add(prismW(g, bz - coat.t, coat.t));
        for (const g of w.sides) add(prismW(g, bz, ceilZ - bz));
      }
      if (m) obj(tn(coat.part) + " - " + rm.name, coat.part, coat.color, m, rm.id);
    }
    const floorRings = band && band.inner.length ? band.inner.sort((a, b) => Math.abs(P2.signedArea(b[0])) - Math.abs(P2.signedArea(a[0])))[0] : [ring, ...roomHoles];
    // the finish by the room's use: ceramic where water is (a wet room, a kitchen), wood elsewhere
    const kitchen = roomUse(rm) === "mutfak" || scene.objects.some(o => o.recipe && (o.recipe.type === "sink" || o.recipe.type === "hob") && !away(o) && onStorey(o, st) && (() => { const c = V([0, 0, 0]).applyMatrix4(SC.matrixOf(o)); return M.inPoly([c.x, c.y], ring); })());
    const ceramic = coat.part === "tiles" || kitchen;
    let z = E;
    for (const [k, th, col] of FLOOR_LAYERS) { const m = await cutAway(prismW(floorRings, z, th), cutF); if (m) obj(tn(k) + " - " + rm.name, k, k === "floor" ? (ceramic ? FLOOR_CERAMIC : FLOOR_WOOD) : col, m, rm.id); z += th; }
    // a wet room: waterproofing on the screed under the tiles, turned up 15 on the walls (and under the bath)
    if (coat.part === "tiles" && floorRings.length) {
      const wp = [prismW(floorRings, E + FLOOR_LAYERS[0][1] - 0.3, 0.3)];
      const up = await bandInside(floorRings, 0.4, nearW, null, coat.t + 1);
      for (const g of up.band) wp.push(prismW(g, E + FLOOR_LAYERS[0][1], 15));
      obj(tn("wetproof") + " - " + rm.name, "wetproof", "#2a2c30", joinMeshes(wp), rm.id);
    }
    // the skirting (süpürgelik) along the plastered walls, on the finished floor; none on tiles
    if (band && !ceramic && floorRings.length) {
      const sk = await bandInside(floorRings, SKIRT.t, nearW, null, coat.t + 1);
      let m = null;
      for (const g of sk.band) { const pm = await cutAll(prismW(g, E + FLOOR_UP, SKIRT.h), openingCutters(rb, E, E + 50)); if (pm) m = m ? joinMeshes([m, pm]) : pm; }
      if (m) obj(tn("skirting") + " - " + rm.name, "skirting", SKIRT.color, m, rm.id);
    }
    if (above.length) {
      const cutC = wellsAbove.filter(h => boxesMeet(ringsBox(h), rb)).map(h => prismW([h], bot - 50, 100));
      const m = await cutAway(prismW([ring], bot - CEIL[1], CEIL[1]), cutC);
      if (m) obj(tn(CEIL[0]) + " - " + rm.name, CEIL[0], CEIL[2], m, rm.id);
    }
  }
  // the screed running through a door's opening
  function doorScreed(g, E, obj) {
    const gp = L.paramsOf("door", g.recipe.params), Mg = SC.matrixOf(g), d2 = (g.void ? g.void.depth : gp.depth) / 2, base = V([0, 0, 0]).applyMatrix4(Mg).z, tn = layerWord;
    if (Math.abs(base - E) > 2) return;
    const corners = [[-gp.width / 2, -d2], [gp.width / 2, -d2], [gp.width / 2, d2], [-gp.width / 2, d2]].map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mg); return [v.x, v.y]; });
    obj(tn("screed") + " - " + g.name, "screed", FLOOR_LAYERS[0][2], prismW([corners], E, FLOOR_UP - 2), g.host || "");
  }
  async function splashBands(st, rooms, obj) {
    const tn = layerWord;
    // behind a kitchen's worktop: a band of tiles (tezgah arası), 60 high, on the wall behind each unit
    for (const it of scene.objects.filter(x => x.recipe && ["sink", "hob", "counter"].includes(x.recipe.type) && !away(x) && onStorey(x, st))) {
      const ip = L.paramsOf(it.recipe.type, it.recipe.params), Mi = SC.matrixOf(it), c = V([0, 0, 0]).applyMatrix4(Mi);
      const rm = rooms.find(r => { const Mw = SC.matrixOf(r); return M.inPoly([c.x, c.y], r.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; })); });
      const bx = boxW(-ip.width / 2, ip.width / 2, ip.depth / 2 - 1, ip.depth / 2, ip.height, ip.height + 60);
      const wm = { v: bx.v.map(q => { const v = V(q).applyMatrix4(Mi); return [v.x, v.y, v.z]; }), f: bx.f }, wb = M.bounds(wm.v);
      // (only a unit against a wall: an island stands free)
      const back = V([0, ip.depth / 2 + 6, 0]).applyMatrix4(Mi);
      if (!scene.objects.some(x => x.kind === "wall" && R.isSized(x.recipe) && !away(x) && onStorey(x, st) && wallRingsW(x).some((rs, k) => k === 0 && M.inPoly([back.x, back.y], rs)))) continue;
      const cut = await cutAll(wm, openingCutters({ lo: wb.lo, hi: wb.hi }, wb.lo[2], wb.hi[2]));
      if (cut) obj(tn("splash") + " - " + (rm ? rm.name : it.name), "tiles", "#e2eaed", cut, rm ? rm.id : "");
    }
  }
  // the facade's layers -> {t, color, ...} of its render | null
  async function facadeLayers(storeys, obj) {
    const tn = layerWord;
    // the facade's render: one coat round the whole building, over the walls, the columns, the beams
    // and the slabs' edges alike (so no joint shows on it), its windows and doors cut out
    const facade = await facadeCoat(storeys, cutAll);
    if (!facade) return null;
    if (facade) obj(tn("render"), "render", facade.color, facade.mesh, "");
    // the plinth (subasman): a harder band at the facade's foot, 2 cm proud of the render, from 60 under
    // the lowest floor (into the ground) to 30 over it, its door openings cut
    if (facade) {
      const st0 = storeys[0], E0 = levelOf(st0), here = scene.objects.filter(o => onStorey(o, st0) && !away(o));
      const rings = [...here.filter(o => o.kind === "wall" && R.isSized(o.recipe) && o.recipe.params.outSide).flatMap(o => wallRingsW(o).slice(0, 1)),
        ...here.filter(o => o.kind === "column" && o.part !== "landing" && o.mesh.f.length).map(footRingW).filter(Boolean),
        ...here.filter(o => o.kind === "room" && o.recipe && o.recipe.params.outline).map(o => { const Mw = SC.matrixOf(o); return o.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }); })].filter(r => r.length > 2);
      if (rings.length) {
        let m = null;
        for (const g of await bandOutside(rings, facade.t + PLINTH.proud)) { const pm = prismW(g, E0 - PLINTH.down, PLINTH.down + PLINTH.up); m = m ? joinMeshes([m, pm]) : pm; }
        if (m) { const b = M.bounds(m.v), cm = await cutAll(m, openingCutters({ lo: b.lo, hi: b.hi }, b.lo[2], b.hi[2])); if (cm) obj(tn("plinth"), "plinth", PLINTH.color, cm, ""); }
        // under it, on the ground beams' outer faces: the upright waterproofing (1 cm), from their bottom to
        // the slab's top
        const gb = scene.objects.filter(o => o.kind === "beam" && !away(o) && o.mesh.f.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - E0) < 2);
        if (gb.length) {
          const zb = Math.min(...gb.map(o => M.bounds(worldV(o.id)).lo[2])), dp = [];
          for (const g of await bandOutside(rings, 1)) dp.push(prismW(g, zb, E0 - zb));
          // and under the first course of every ground-storey wall, on the slab and the beams: a horizontal strip
          // lapped to it (damp rising through the beams stops there)
          for (const w of here.filter(o => o.kind === "wall" && R.isSized(o.recipe))) { const rs = wallRingsW(w); try { dp.push(prismW(rs, E0, 1)); } catch { /* an odd outline */ } }
          if (dp.length) obj(tn("dampproof"), "dampproof", "#2a2c30", joinMeshes(dp), "");
        }
      }
    }
    return facade;
  }
  // the reveals of these openings -> [what obj takes]
  function revealLayers(list, facade) {
    const out = [], tn = layerWord;
    // the reveals, lined with the coat of the side they look out to: a room's, or the facade's
    const roomRings = scene.objects.filter(o => o.kind === "room" && !away(o) && o.recipe && o.recipe.params.outline).map(rm => { const Mw = SC.matrixOf(rm); return { rm, st: SC.storeyOf(scene, rm), ring: rm.recipe.params.outline.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }) }; });
    const sideCoat = (p, g) => {
      const st = SC.storeyOf(scene, g), r = roomRings.find(x => x.st === st && M.inPoly([p[0], p[1]], x.ring));
      if (r) { const c = roomCoat(r.ring, st, r.rm); return { ...c, parent: r.rm.id, name: r.rm.name }; }
      const host = objById(g.host);
      return facade && host && host.recipe && host.recipe.params.outSide ? { t: facade.t, part: "render", color: facade.color, parent: "", name: g.name } : null;
    };
    for (const g of list.filter(x => (x.kind === "window" || x.kind === "door") && !away(x) && x.host && x.recipe)) {
      for (const { coat, mesh } of revealLinings(g, sideCoat)) out.push([tn(coat.part) + " - " + coat.name + " (" + g.name + ")", coat.part, coat.color, mesh, coat.parent]);
    }
    return out;
  }
  // the first time a floor is laid under a door, its rough opening goes up by the build-up (its leaf keeps its
  // height over the finished floor) and its wall's lintels follow -> changed?
  function doorOntoFloor(g) {
    const gp = L.paramsOf("door", g.recipe.params);
    if (Math.abs((g.recipe.params.floor || 0) - FLOOR_UP) <= 0.01) return false;
    const np = { ...g.recipe.params, height: r4((g.recipe.params.height || gp.height) + FLOOR_UP - (g.recipe.params.floor || 0)), floor: FLOOR_UP };
    remakeItem(g, np, "lib:" + L.keyOf("door", np));
    if (g.void) g.void = { ...g.void, poly: g.void.poly.map(q => [q[0], q[1] > 1 ? np.height : q[1]]) };
    const host = objById(g.host); if (host && scene.objects.some(x => x.kind === "lintel" && x.parent === host.id)) lintelsFor(host);
    return true;
  }
  // a window's outer sill reaches out past its wall's outer coats (an insulated facade is thick) -> changed?
  function sillPastCoat(g) {
    const host = objById(g.host), fo = host?.recipe?.params?.finishOut;
    // (from the window's own face: the wall is thicker than its frame, its face that much further out)
    const gp = L.paramsOf("window", g.recipe.params), T = host?.recipe?.params?.thickness || gp.depth;
    const out = r4(String(fo || "").split(",").map(k => k.trim()).filter(k => MT.FINISHES[k]).reduce((a, k) => a + MT.FINISHES[k].t, 0) + Math.max(0, (T - gp.depth) / 2));
    if (Math.abs((g.recipe.params.out || 0) - out) <= 0.01) return false;
    const np = { ...g.recipe.params, out }; remakeItem(g, np, "lib:" + L.keyOf("window", np));
    return true;
  }
  // the first time a floor is laid under a window it goes up by the build-up, so that its sill keeps its height
  // over the finished floor and its head stays in line with the doors' (no higher than its wall)
  function windowOntoFloor(g, had) {
    const host = objById(g.host), p = g.recipe.params; if (!host || (p.floor || 0) >= FLOOR_UP - 0.01) return false;
    // (a floor was here before: it stands where the reader has it, only its sill is told from the finished floor)
    if (had) { g.recipe = { ...g.recipe, params: { ...p, floor: FLOOR_UP, sill: r4(g.pos[2] - floorOf(host) - FLOOR_UP) } }; return false; }
    const dz = FLOOR_UP - (p.floor || 0), over = R.isSized(host.recipe) ? g.pos[2] + dz + L.paramsOf("window", p).height - (host.pos[2] + host.recipe.params.height) : 0;
    for (const x of SC.withAll(scene, [g.id])) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)];
    g.recipe = { ...g.recipe, params: { ...p, floor: FLOOR_UP } };
    if (over > 0.01 && L.paramsOf("window", p).height - over > 40) { const np = { ...g.recipe.params, height: r4(L.paramsOf("window", p).height - over) }; remakeItem(g, np, "lib:" + L.keyOf("window", np)); }
    if (scene.objects.some(x => x.kind === "lintel" && x.parent === host.id)) lintelsFor(host);
    return true;
  }

  // ---------- the coats follow an edit ----------
  // The coats and a floor's layers are worked out from the walls, the columns, the rooms and the openings. An
  // edit of these shows at once; then, in idle time, only the coats it reaches are made again (the rooms beside
  // it, its reveals, the facade when it is on it), and go into the same step: an undo takes both back. An edit
  // or an undo meanwhile stops the work; what was left to do is kept with the step (snapshot: due).
  const COATED = new Set(["wall", "column", "room", "window", "door", "opening"]);
  // (what a room's finish goes by, too: the fixtures that make it wet, a kitchen's units with the tiles behind them)
  const FIXTURES = new Set([...WET_FIXTURES, "sink", "hob", "counter"]), coats = (o) => COATED.has(o.kind) || (o.recipe && FIXTURES.has(o.recipe.type));
  let coatsDue = new Map(), coatsRun = 0, coatsTimer = 0, settling = false;   // id -> {box: [boxes, where it was and is], facade}
  const layersThere = () => scene.objects.some(o => o.kind === "layer" && (COAT_PARTS.has(o.part) || o.part === "floor"));
  function coatsStop() { coatsRun++; clearTimeout(coatsTimer); coatsSeeAll = null; }
  function coatsDone() { coatsStop(); coatsDue = new Map(); if (settling) { settling = false; emit("settled"); } }
  function coatDue(o, list) {
    const at = coatsDue.get(o.id) || coatsDue.set(o.id, { box: [], facade: false }).get(o.id), host = o.host && list.find(x => x.id === o.host);
    const p = o.recipe && o.recipe.params, r = Math.max(50, (p && Math.max(p.width || 0, p.height || 0)) || 0);
    at.box.push(o.mesh.v.length ? M.bounds(SC.worldPoints(o)) : { lo: o.pos.map(x => x - r), hi: o.pos.map(x => x + r) });
    // (any wall: the damp-proof strip under the first course goes with the facade)
    if (o.kind === "column" || o.kind === "wall" || (host && host.recipe && host.recipe.params.outSide)) at.facade = true;
  }
  // after a commit: what changed since the scene before it, then the coats once the openings are cut
  function coatsFollow(before, ready) {
    if (!before || (before.book ?? book) !== book || !layersThere()) { if (settling || coatsDue.size) coatsDone(); return; }
    const pick = (list) => new Map(list.filter(coats).map(o => [o.id, o])), was = pick(before.scene.objects), now = pick(scene.objects);
    const same = (a, b) => a.mesh === b.mesh && a.host === b.host && a.parent === b.parent && a.pos.every((x, i) => x === b.pos[i]) && a.rot.every((x, i) => x === b.rot[i]) && JSON.stringify(a.recipe && a.recipe.params) === JSON.stringify(b.recipe && b.recipe.params) && (a.kind !== "room" || roomUse(a) === roomUse(b));
    for (const [id, a] of was) { const b = now.get(id); if (b && same(a, b)) continue; coatDue(a, before.scene.objects); if (b) coatDue(b, scene.objects); }
    for (const [id, b] of now) if (!was.has(id)) coatDue(b, scene.objects);
    coatsLater(ready);
  }
  function coatsLater(ready) {
    if (!coatsDue.size) return;
    coatsStop();
    const run = coatsRun; settling = true;
    const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 60);
    const go = () => { if (run !== coatsRun) return; if (drag || xf) { coatsTimer = setTimeout(go, 200); return; } refreshCoats(); };
    Promise.resolve(ready).catch(() => { }).then(() => idle(go));
  }
  // The coats round these things (ids; none: what waits) made again. -> true when they stand as they should
  async function refreshCoats(ids) {
    for (const id of ids || []) { const o = objById(id); if (o) coatDue(o, scene.objects); }
    coatsStop();
    if (!coatsDue.size || !layersThere()) { coatsDone(); return true; }
    const run = coatsRun, of = scene, old = () => run !== coatsRun || scene !== of;
    settling = true;
    try {
      // an opening new to a finished floor or facade first takes its place in them, and its wall is cut for it
      let moved = false;
      for (const id of coatsDue.keys()) {
        const g = objById(id); if (!g || !g.recipe || !g.host) continue;
        const st = SC.storeyOf(scene, g);
        if (g.kind === "door" && finishedLevel(st) > levelOf(st) && Math.abs(g.pos[2] - levelOf(st)) < 2) moved = doorOntoFloor(g) || moved;
        if (g.kind === "window") moved = sillPastCoat(g) || moved;
      }
      if (moved) { rebuildAll(); await syncHosts(); if (old()) return false; }
      const due = [...coatsDue.values()], boxes = due.flatMap(d => d.box), sts = storeysUp(), near = (b, pad) => boxes.some(x => [0, 1, 2].every(k => x.lo[k] <= b.hi[k] + (k < 2 ? pad : 0) && x.hi[k] >= b.lo[k] - (k < 2 ? pad : 0)));
      const layers = scene.objects.filter(o => o.kind === "layer"), has = new Set(layers.map(o => o.parent));
      coatsSeeAll = new Set(scene.objects.filter(o => o.kind === "room" && hiddenOf(o) && !has.has(o.id)).map(o => o.id));
      const work = sts.map(st => { const all = roomsOn(st), E = levelOf(st); return { st, E, rooms: !all.some(r => has.has(r.id)) ? [] : all.filter(r => { const b = ringsBox(ringOf(r)); return near({ lo: [...b.lo.slice(0, 2), E], hi: [...b.hi.slice(0, 2), E + heightOf(st)] }, 40); }) }; });
      const rooms = new Set(work.flatMap(w => w.rooms.map(r => r.id))), outside = due.some(d => d.facade) && layers.some(o => o.part === "render");
      const doors = scene.objects.filter(g => g.kind === "door" && g.recipe && g.host), hosts = new Set(doors.filter(g => coatsDue.has(g.id) || coatsDue.has(g.host)).map(g => g.host));
      // what goes: all the layers of those rooms, the thresholds in those walls, the facade's
      const FACADE = new Set(["render", "plinth", "dampproof"]), goes = new Set(layers.filter(o => rooms.has(o.parent) || (o.part === "screed" && hosts.has(o.parent)) || (outside && !o.parent && FACADE.has(o.part))));
      const made = [], obj = layerMaker(made, goes), only = (name, part, color, mesh, parent) => { if (rooms.has(parent)) obj(name, part, color, mesh, parent); };
      for (const { st, E, rooms: rs } of work) {
        if (rs.length) { const lv = levelParts(st); for (const rm of rs) { await roomLayers(rm, st, lv, obj); if (old()) return false; } }
        if (finishedLevel(st) > levelOf(st)) for (const g of doors) if (hosts.has(g.host) && onStorey(g, st)) doorScreed(g, E, obj);
        if (rs.length) { await splashBands(st, rs, only); if (old()) return false; }
      }
      const facade = outside ? await facadeLayers(sts, obj) : null;
      if (old()) return false;
      for (const r of revealLayers(scene.objects, facade)) if (r[4] ? rooms.has(r[4]) : outside) obj(...r);
      toCorners(made);
      // each takes the place (and the id, the name) of the one it stands for; one that came out the same stays
      const left = new Map(); for (const o of goes) { const k = o.part + "|" + o.parent; (left.get(k) || left.set(k, []).get(k)).push(o); }
      const next = new Map(), fresh = [];
      for (const byName of [true, false]) for (const o of made) {
        if (o.done) continue;
        const l = left.get(o.part + "|" + o.parent) || [], i = byName ? l.findIndex(x => x.name === o.name) : 0, x = l[i];
        if (!x) { if (!byName) fresh.push(o); continue; }
        l.splice(i, 1); o.done = true;
        next.set(x.id, x.color === o.color && JSON.stringify([x.pos, x.mesh]) === JSON.stringify([o.pos, o.mesh]) ? x : { ...x, name: o.name, color: o.color, pos: o.pos, mesh: o.mesh });
      }
      scene.objects = scene.objects.flatMap(o => (goes.has(o) ? (next.has(o.id) ? [next.get(o.id)] : []) : [o])).concat(fresh);
      sel = sel.filter(x => objById(x.id));
      coatsSeeAll = null; coatsDue = new Map();
      rebuildAll(); changed(); coatsDone();
      return true;
    } catch (e) {
      if (old()) return false;
      coatsDone(); emit("coats", "old");
      return false;
    }
  }
  async function floorLayers() {
    coatsStop();
    const storeys = storeysUp();
    if (!storeys.length) return { err: "st_need_storey" };
    const before = snapshot(), had = new Set(storeys.filter(st => finishedLevel(st) > levelOf(st)).map(st => st.id));
    scene.objects = scene.objects.filter(o => o.kind !== "layer");
    await fitRoomWells(scene.objects.filter(o => o.kind === "room"));
    const made = [], obj = layerMaker(made), tn = layerWord;
    for (const st of storeys) {
      const E = levelOf(st), rooms = roomsOn(st);
      const lv = levelParts(st);
      for (const rm of rooms) await roomLayers(rm, st, lv, obj);
      // the windows' outer sills reach out past their wall's outer coats (an insulated facade is thick)
      for (const g of scene.objects.filter(x => x.kind === "window" && !hiddenOf(x) && onStorey(x, st) && x.recipe && x.host)) {
        sillPastCoat(g);
        if (rooms.length) windowOntoFloor(g, had.has(st.id));
      }
      // a floor laid: the doors' thresholds and frames stand on it, the screed runs through their openings;
      // furniture and plants standing on the slab go up onto it
      if (rooms.length) {
        for (const g of scene.objects.filter(x => x.kind === "door" && !hiddenOf(x) && onStorey(x, st) && x.recipe)) {
          doorOntoFloor(g);
          doorScreed(g, E, obj);
        }
        for (const it of scene.objects.filter(x => (x.kind === "furniture" || x.kind === "plant") && !hiddenOf(x) && onStorey(x, st))) {
          if (Math.abs(it.pos[2] - E) > 1) continue;   // an item's origin is on the floor it stands on (a wall cabinet's too)
          for (const x of SC.withAll(scene, [it.id])) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + FLOOR_UP)];
        }
      }
      await splashBands(st, rooms, obj);
      // under the footings and the tie beams: 10 of lean concrete (grobeton), 10 wider all round
      if (st === storeys[0]) {
        // (the ground beams' too, laid after the fill, with the ground slab: an object of its own under that slab)
        const lean = [], leanB = [];
        for (const f of scene.objects.filter(x => (x.kind === "foundation" || (x.kind === "beam" && x.mesh.f.length && Math.abs(M.bounds(worldV(x.id)).hi[2] - E) < 2)) && !hiddenOf(x) && x.mesh.f.length)) {
          const ring = footRingW(f); if (!ring) continue;
          const zb = M.bounds(worldV(f.id)).lo[2];
          try { (f.kind === "beam" ? leanB : lean).push(prismW([P2.offset(P2.ccw(ring), 10, true)], zb - 10, 10)); } catch { /* an odd outline */ }
        }
        if (lean.length) obj(tn("grobeton") + " - " + t("found_lean"), "grobeton", UNDER_GROUND[2][2], joinMeshes(lean), "");
        const gs = slabAt(E)[0];
        if (leanB.length) obj(tn("grobeton") + " - " + t("beam_lean"), "grobeton", UNDER_GROUND[2][2], joinMeshes(leanB), gs ? gs.id : "");
      }
      // under the lowest slab: the ground's layers
      // (between the ground beams: the beams under the slab are cut out of them)
      if (st === storeys[0]) for (const sl of slabAt(E)) {
        const loops = topLoops(sl); if (!loops.length) continue;
        const beamsBelow = scene.objects.filter(o => o.kind === "beam" && !hiddenOf(o) && o.mesh.f.length && Math.abs(M.bounds(worldV(o.id)).hi[2] - E) < 2).map(o => ({ v: worldV(o.id), f: o.mesh.f }));
        let z = M.bounds(worldV(sl.id)).lo[2];
        for (const [k, th, col] of UNDER_GROUND) { z -= th; const m = await cutAll(prismW(loops, z, th), beamsBelow); if (m) obj(tn(k), k, col, m, sl.id); }
      }
    }
    const facade = await facadeLayers(storeys, obj);
    // round every slab over the ground while it stands open (until the walls, the top one until the roof): a
    // temporary guard clamped to the frame's outer edge (the edge beams' outer faces), 4 out from it, clear of
    // the column bars standing at the edge
    {
      scene.objects = scene.objects.filter(x => !(x.kind === "railing" && x.part === "tempguard" && objById(x.parent)?.kind === "slab"));
      for (const st of storeys.slice(1).concat([null])) {
        const zL = st ? levelOf(st) : levelOf(storeys.at(-1)) + heightOf(storeys.at(-1));
        const sl = slabAt(zL)[0]; if (!sl) continue;
        const bs = scene.objects.filter(x => x.kind === "beam" && !hiddenOf(x) && x.mesh.f.length && !x.part && Math.abs(M.bounds(worldV(x.id)).hi[2] - zL) < 2).map(x => M.bounds(worldV(x.id)));
        const B = bs.length ? { lo: [Math.min(...bs.map(b => b.lo[0])), Math.min(...bs.map(b => b.lo[1]))], hi: [Math.max(...bs.map(b => b.hi[0])), Math.max(...bs.map(b => b.hi[1]))] } : M.bounds(worldV(sl.id));
        const q = [[B.lo[0] - 4, B.lo[1] - 4], [B.hi[0] + 4, B.lo[1] - 4], [B.hi[0] + 4, B.hi[1] + 4], [B.lo[0] - 4, B.hi[1] + 4]], parts = [];
        q.forEach((a, i) => { const g = tempGuardMesh(a, q[(i + 1) % 4], zL); if (g) parts.push(g); });
        if (parts.length) scene.objects.push(railAtCorner({ id: SC.newId(), name: SC.uniqueName(scene.objects, t("rail_temp")), kind: "railing", part: "tempguard", color: "#d9a21b", pos: [0, 0, 0], rot: [0, 0, 0], mesh: joinMeshes(parts), type: SC.newId("t"), parent: sl.id, made: "" }));
      }
    }
    // (the site's tubes with 6 sides: there are many of them)
    const tube6 = (a, b, r) => tube(a, b, r, 6);
    // a facade scaffold (iskele) while the walls, the roof and the render go on, from the ground to 1 m over
    // the eaves: two rows of standards (the inner 30 off the frame, the outer 73 further out) every 2 m on base
    // plates and sole boards; at each 2 m lift ledgers along both rows, transoms across, a boarded deck between
    // them, and on the outer side a guard rail, a mid rail and a toe board; diagonal braces in the end bays of
    // each face; ties into the frame every other standard at every other lift. In front of a door on the
    // ground the bays below the second lift are left out (the standards there start on a bridging ledger), so
    // that the door can be used under the deck.
    {
      scene.objects = scene.objects.filter(x => !(x.kind === "railing" && x.part === "scaffold"));
      const st0 = storeys[0], topSt = storeys.at(-1), zTop = levelOf(topSt) + heightOf(topSt);
      const bs = scene.objects.filter(x => x.kind === "beam" && !hiddenOf(x) && x.mesh.f.length && !x.part && Math.abs(M.bounds(worldV(x.id)).hi[2] - zTop) < 2).map(x => M.bounds(worldV(x.id)));
      if (bs.length) {
        const F = { x0: Math.min(...bs.map(b => b.lo[0])), x1: Math.max(...bs.map(b => b.hi[0])), y0: Math.min(...bs.map(b => b.lo[1])), y1: Math.max(...bs.map(b => b.hi[1])) };
        const IN = 30, W2 = 73, ground = groundAt(), zg = (x, y) => (ground(x, y) ?? levelOf(st0) - 45), zt = zTop + 100, parts = [], deck = [];
        // (the inner row stops under the eaves, 25 below the roof's lowest edge; only the outer row, out past
        // the overhang, goes on up as the roof's edge guard)
        const roofs = scene.objects.filter(x => x.kind === "roof" && !hiddenOf(x) && x.mesh.v.length).map(x => M.bounds(worldV(x.id)).lo[2]);
        const zIn = roofs.length ? Math.min(...roofs) - 25 : zt;
        const box = (c, ux, L, wd, z0, h) => { const m = M.box(L, wd, h), ang = Math.atan2(ux[1], ux[0]); return { v: m.v.map(([x, y, z]) => [c[0] + x * Math.cos(ang) - y * Math.sin(ang), c[1] + x * Math.sin(ang) + y * Math.cos(ang), z0 + z]), f: m.f }; };
        // the ground storey's doors in the facade: their spans along each face (x or y, with the face's side)
        const doors = scene.objects.filter(g => g.kind === "door" && !hiddenOf(g) && onStorey(g, st0)).map(g => ({ g, p: L.paramsOf(g.recipe ? g.recipe.type : "door", g.recipe ? g.recipe.params : {}) }));
        // the four faces: a, b the corners of the inner row (running ccw), n the outward normal
        const off = (d) => ({ x0: F.x0 - d, x1: F.x1 + d, y0: F.y0 - d, y1: F.y1 + d });
        const faces = (d) => { const o = off(d); return [[[o.x0, o.y0], [o.x1, o.y0], [0, -1]], [[o.x1, o.y0], [o.x1, o.y1], [1, 0]], [[o.x1, o.y1], [o.x0, o.y1], [0, 1]], [[o.x0, o.y1], [o.x0, o.y0], [-1, 0]]]; };
        const fi = faces(IN), fo = faces(IN + W2), lifts = []; for (let z = 200; z < zt - zg(F.x0, F.y0) + 1; z += 200) lifts.push(z);
        fi.forEach(([a, b, nrm], k) => {
          const [ao, bo] = fo[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nb = Math.max(1, Math.ceil(L / 200));
          const along = (P, t) => [P[0] + u[0] * t, P[1] + u[1] * t];
          // a door in this face: the span of bays (t along the face) kept clear below the second lift
          const gap = doors.filter(({ g }) => { const d = nrm[0] ? Math.abs(g.pos[0] - (nrm[0] > 0 ? F.x1 : F.x0)) : Math.abs(g.pos[1] - (nrm[1] > 0 ? F.y1 : F.y0)); return d < 40; })
            .map(({ g, p }) => { const t = (g.pos[0] - a[0]) * u[0] + (g.pos[1] - a[1]) * u[1]; return [t - p.width / 2 - 40, t + p.width / 2 + 40]; });
          const inGap = (t) => gap.some(([t0, t1]) => t > t0 - 1 && t < t1 + 1);
          const ts = []; for (let i = 0; i <= nb; i++) ts.push(L * i / nb);
          for (const t of ts) for (const [P, inner] of [[a, true], [ao, false]]) {
            const q = inner ? along(a, t) : along(ao, t * (Math.hypot(bo[0] - ao[0], bo[1] - ao[1]) / L)), z0 = zg(q[0], q[1]), zs = inGap(t) ? z0 + (lifts[1] ?? 400) : z0;
            parts.push(tube6([q[0], q[1], zs], [q[0], q[1], inner ? Math.min(zt, zIn) : zt], 2.4));
            if (zs === z0) { parts.push(box(q, u, 15, 15, z0, 1)); if (inner) { const qo = along(ao, t * (Math.hypot(bo[0] - ao[0], bo[1] - ao[1]) / L)), c = [(q[0] + qo[0]) / 2, (q[1] + qo[1]) / 2]; deck.push(box(c, nrm, W2 + 30, 22, z0 - 4, 4)); } }
          }
          lifts.forEach((lz, li) => {
            const z = zg(a[0], a[1]) + lz, Lo = Math.hypot(bo[0] - ao[0], bo[1] - ao[1]), worked = z < zIn - 5;
            // (over the inner row's top only the outer row's rails: the roof's edge guard)
            if (!worked) { for (const h of [0, 50, 100]) parts.push(tube6([ao[0], ao[1], z + h], [bo[0], bo[1], z + h], 2)); return; }
            for (const [P, Q] of [[a, b], [ao, bo]]) parts.push(tube6([P[0], P[1], z], [Q[0], Q[1], z], 2.4));
            for (const t of ts) { const qi = along(a, t), qo = along(ao, t * Lo / L); parts.push(tube6([qi[0], qi[1], z], [qo[0], qo[1], z], 2.4)); }
            // the way up: on the first face a ladder from each deck to the next in its second bay, through a
            // hatch, turned the other way at every lift
            if (k === 0 && nb >= 3 && li + 1 < lifts.length && zg(a[0], a[1]) + lifts[li + 1] < zIn - 5) {
              const z1 = zg(a[0], a[1]) + lifts[li + 1], m = W2 / 2 + IN, ta = li % 2 ? ts[2] - 25 : ts[1] + 25, tb = li % 2 ? ts[1] + 60 : ts[2] - 60;
              const P0 = along(a, ta).map((v, i) => v + nrm[i] * (m - IN)), P1 = along(a, tb).map((v, i) => v + nrm[i] * (m - IN));
              for (const sd of [-20, 20]) parts.push(tube6([P0[0] + nrm[0] * sd, P0[1] + nrm[1] * sd, z + 6], [P1[0] + nrm[0] * sd, P1[1] + nrm[1] * sd, z1 + 100], 1.6));
              for (let r = 30; r < (z1 - z); r += 30) { const f = r / (z1 + 94 - z), Q = [P0[0] + (P1[0] - P0[0]) * f, P0[1] + (P1[1] - P0[1]) * f]; parts.push(tube6([Q[0] - nrm[0] * 20, Q[1] - nrm[1] * 20, z + 6 + r], [Q[0] + nrm[0] * 20, Q[1] + nrm[1] * 20, z + 6 + r], 1.2)); }
            }
            // the deck (boards 4 thick) and on the outer side a guard rail at 100, a mid rail at 50, a toe board 15
            const c = [(a[0] + bo[0]) / 2, (a[1] + bo[1]) / 2], cm = [(a[0] + b[0] + ao[0] + bo[0]) / 4, (a[1] + b[1] + ao[1] + bo[1]) / 4];
            deck.push(box(cm, u, (L + Lo) / 2 - 10, W2 - 6, z + 2.4, 4));
            for (const h of [50, 100]) parts.push(tube6([ao[0], ao[1], z + h], [bo[0], bo[1], z + h], 2));
            parts.push(box(along(ao, Lo / 2).map((v, i) => v + nrm[i] * 3), u, Lo, 2.5, z + 2.4, 15));
            // braces in the end bays, on the outer side; ties to the frame every other standard, every other lift
            if (li + 1 < lifts.length) for (const i of [0, nb - 1]) { const p0 = along(ao, ts[i] * Lo / L), p1 = along(ao, ts[i + 1] * Lo / L), z1 = zg(a[0], a[1]) + lifts[li + 1]; parts.push(tube6([p0[0], p0[1], z], [p1[0], p1[1], z1], 2)); }
            if (li % 2 === 0) ts.forEach((t, i) => { if (i % 2) return; const qi = along(a, t); parts.push(tube6([qi[0], qi[1], z + 20], [qi[0] - nrm[0] * (IN - 2), qi[1] - nrm[1] * (IN - 2), z + 20], 2)); });
          });
          // the bridging ledgers over a door's gap, at the second lift, on both rows
          for (const [t0, t1] of gap) for (const P of [a, ao]) { const s2 = P === a ? 1 : Math.hypot(bo[0] - ao[0], bo[1] - ao[1]) / L, A2 = along(P, Math.max(0, ts.filter(t => t <= t0).at(-1) ?? 0) * s2), B2 = along(P, (ts.find(t => t >= t1) ?? L) * s2), z = zg(a[0], a[1]) + (lifts[1] ?? 400); parts.push(tube6([A2[0], A2[1], z - 6], [B2[0], B2[1], z - 6], 3.5)); }
        });
        scene.objects.push(railAtCorner({ id: SC.newId(), name: SC.uniqueName(scene.objects, t("scaffold")), kind: "railing", part: "scaffold", color: "#b9bfc4", pos: [0, 0, 0], rot: [0, 0, 0], mesh: joinMeshes(parts), type: SC.newId("t"), parent: "", made: "" }));
        if (deck.length) scene.objects.push(railAtCorner({ id: SC.newId(), name: SC.uniqueName(scene.objects, t("scaffold_deck")), kind: "railing", part: "scaffold", color: "#a9865a", pos: [0, 0, 0], rot: [0, 0, 0], mesh: joinMeshes(deck), type: SC.newId("t"), parent: "", made: "" }));
      }
    }
    // under each slab over the ground, while it is young (from its casting until the walls go up): its formwork
    // props (dikme) every 120 or so on the floor under it, each with a base and a head plate, under timber
    // bearers 10 x 10 that carry the deck; none under the beams (their own props are not drawn) or the well
    {
      scene.objects = scene.objects.filter(x => !(x.kind === "railing" && x.part === "props"));
      for (let k = 1; k < storeys.length + 1; k++) {
        const zL = k < storeys.length ? levelOf(storeys[k]) : levelOf(storeys.at(-1)) + heightOf(storeys.at(-1)), zF = levelOf(storeys[k - 1]);
        const sl = slabAt(zL)[0]; if (!sl) continue;
        const sb = M.bounds(worldV(sl.id)), soff = sb.lo[2], parts = [];
        const beams = scene.objects.filter(x => x.kind === "beam" && !hiddenOf(x) && x.mesh.f.length && Math.abs(M.bounds(worldV(x.id)).hi[2] - zL) < 3).map(x => M.bounds(worldV(x.id)));
        const cols = scene.objects.filter(x => x.kind === "column" && !hiddenOf(x) && x.mesh.f.length).map(x => M.bounds(worldV(x.id))).filter(b => b.lo[2] < soff && b.hi[2] > zF);
        const holes = topLoops(sl).slice(1);
        // (nor under a stair of the storey: its flights and landing have their own props, not drawn)
        const stairsHere = scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && !hiddenOf(x) && onStorey(x, storeys[k - 1])).map(x => { const Mw = SC.matrixOf(x); return P2.offset(R.stairPlan(x.recipe.params).footprint.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; }), 20, true); });
        const clear = (x, y) => !stairsHere.some(f => M.inPoly([x, y], f)) && !beams.some(b => x > b.lo[0] - 12 && x < b.hi[0] + 12 && y > b.lo[1] - 12 && y < b.hi[1] + 12) && !cols.some(b => x > b.lo[0] - 12 && x < b.hi[0] + 12 && y > b.lo[1] - 12 && y < b.hi[1] + 12) && !holes.some(h => M.inPoly([x, y], h));
        const nx = Math.max(1, Math.round((sb.hi[0] - sb.lo[0]) / 120)), ny = Math.max(1, Math.round((sb.hi[1] - sb.lo[1]) / 120));
        const rows = new Map();
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const x = sb.lo[0] + (i + 0.5) * (sb.hi[0] - sb.lo[0]) / nx, y = sb.lo[1] + (j + 0.5) * (sb.hi[1] - sb.lo[1]) / ny;
          if (!clear(x, y)) continue;
          parts.push(tube6([x, y, zF + 1], [x, y, soff - 11], 2.4), M.box(15, 15, 1), M.box(15, 15, 1));
          parts[parts.length - 2] = { v: parts[parts.length - 2].v.map(([a, b, c]) => [a + x, b + y, c + zF]), f: parts[parts.length - 2].f };
          parts[parts.length - 1] = { v: parts[parts.length - 1].v.map(([a, b, c]) => [a + x, b + y, c + soff - 11]), f: parts[parts.length - 1].f };
          (rows.get(j) || rows.set(j, []).get(j)).push(x);
        }
        // the bearers along each row of props, broken where a beam or a column comes between
        for (const [j, xs] of rows) {
          const y = sb.lo[1] + (j + 0.5) * (sb.hi[1] - sb.lo[1]) / ny; xs.sort((a, b) => a - b);
          let run = [xs[0]];
          const flush = () => { if (run.length) { const a = run[0] - 40, b = run.at(-1) + 40, m = M.box(b - a, 10, 10); parts.push({ v: m.v.map(([px, py, pz]) => [px + (a + b) / 2, py + y, pz + soff - 10]), f: m.f }); } };
          for (let i = 1; i < xs.length; i++) { const mid = (xs[i - 1] + xs[i]) / 2; if (xs[i] - xs[i - 1] > 200 || !clear(mid, y)) { flush(); run = []; } run.push(xs[i]); }
          flush();
        }
        if (parts.length) scene.objects.push({ id: SC.newId(), name: SC.uniqueName(scene.objects, t("st_props")), kind: "railing", part: "props", color: "#b9bfc4", pos: [0, 0, 0], rot: [0, 0, 0], mesh: joinMeshes(parts), type: SC.newId("t"), parent: sl.id, made: "" });
      }
    }
    for (const r of revealLayers(scene.objects, facade)) obj(...r);
    // tread finishes: on every tread, and one over each landing (all of it, the gap between the flights too),
    // FLOOR_UP thick; the rails then stand on them (their heights over the finished nosings)
    for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && !hiddenOf(x))) {
      const { w } = stairWorld(o), { treads } = stairTreads(o), boxes = [];
      const put = (x0, x1, y0, y1, z) => { const b = boxW(x0, x1, y0, y1, z, z + FLOOR_UP); boxes.push({ v: b.v.map(([x, y, zz]) => w(x, y, zz)), f: b.f }); };
      for (const tr of treads.filter(x => !x.landing)) put(tr.x0, tr.x1, tr.y0, tr.y1, tr.z);
      const lands = new Map(); for (const tr of treads.filter(x => x.landing)) { const k = Math.round(tr.z); lands.set(k, [...(lands.get(k) || []), tr]); }
      for (const ls of lands.values()) put(Math.min(...ls.map(l => l.x0)), Math.max(...ls.map(l => l.x1)), Math.min(...ls.map(l => l.y0)), Math.max(...ls.map(l => l.y1)), ls[0].z);
      if (boxes.length) obj(tn("tread") + " - " + o.name, "tread", "#c9c1b4", joinMeshes(boxes), o.id);
      scene.objects = scene.objects.filter(x => !(x.kind === "railing" && x.parent === o.id));
      for (const rl of stairRailObjects(o, FLOOR_UP)) scene.objects.push(railAtCorner(rl));
    }
    // the objects' own coordinates: from their box's corner
    toCorners(made);
    scene.objects.push(...made);
    rebuildAll(); commit(before); coatsDone();
    return { made: made.length };
  }
  // the finished floor's level of a storey (ince kot): its structural level, plus the build-up when laid
  // how much higher the finished floor is than the slab under an object (a door's host wall, say)
  function floorUpOn(o) { const st = o && SC.storeyOf(scene, o); return st ? finishedLevel(st) - levelOf(st) : 0; }
  function finishedLevel(st) { return levelOf(st) + (scene.objects.some(o => o.kind === "layer" && o.part === "floor" && onStorey(o, st)) ? FLOOR_UP : 0); }

  // ---------- a pitched roof's members ----------
  // Under the covering of a pitched roof: insulation on the roof slab, the wall plate, the ridge purlin
  // on its posts, the rafters (and hip rafters), the fascia and the gutter: objects of their own under
  // the roof, made again whenever its sizes change. A flat roof has none.
  function roofMembers(o) {
    if (!o || o.kind !== "roof" || !R.isSized(o.recipe) || !R.roofParts) return 0;
    scene.objects = scene.objects.filter(x => !(x.kind === "roofpart" && x.parent === o.id));
    const Mw = SC.matrixOf(o), made = [];
    for (const part of R.roofParts(o.recipe.params)) {
      if (!part.mesh || !part.mesh.v.length) continue;
      const W = part.mesh.v.map(q => { const v = V(q).applyMatrix4(Mw); return [v.x, v.y, v.z]; }), b = M.bounds(W), pos = [r4(b.lo[0]), r4(b.lo[1]), r4(b.lo[2])];
      made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), (part.name && part.name[opts.ui === "en" ? "en" : "tr"]) || part.part), kind: "roofpart", part: part.part, color: (part.part === "gablewall" && scene.objects.find(x => x.kind === "layer" && x.part === "render")?.color) || part.color || "#a9825a", pos, rot: [0, 0, 0], mesh: { v: W.map(q => [q[0] - pos[0], q[1] - pos[1], q[2] - pos[2]]), f: part.mesh.f }, type: SC.newId("t"), parent: o.id, made: "" });
    }
    // the downpipes (yağmur iniş borusu): from the gutter at each corner, a swan neck in to the wall, down it 15
    // from the corner on the face of the two with no opening near (clear of the windows), 12 off the frame (the
    // insulated facade's face and a gap), held by a clamp every 150 with a bracket into the wall, and at the
    // foot into a rainwater gully (süzgeç) that leads it to the drain, not onto the ground by the plinth
    const gut = made.find(x => x.part === "gutter");
    if (gut && o.recipe.params.outline) {
      const zG = M.bounds(gut.mesh.v.map(q => M.add(q, gut.pos))).lo[2], oh = o.recipe.params.overhang > 0 ? o.recipe.params.overhang : 0;
      const w2 = (q) => { const v = V([q[0], q[1], 0]).applyMatrix4(Mw); return [v.x, v.y]; };
      // the sides a gutter runs along: from a, along u, their face looking to n
      const sides = R.roofSides(o.recipe.params).map(x => { const a = w2(x.a), b = w2(x.b), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { ...x, a, b, l, u, n: [u[1], -u[0]] }; });
      const ground = groundAt(), pipes = [], gullies = [];
      const opens = scene.objects.filter(g => (g.kind === "window" || g.kind === "door") && !hiddenOf(g) && g.recipe).map(g => ({ g, w: L.paramsOf(g.recipe.type, g.recipe.params).width || 100 }));
      // how far along side x from the point t the nearest opening's edge lies
      const clearAt = (x, t) => Math.min(400, ...opens.map(({ g, w }) => { const d = [g.pos[0] - x.a[0], g.pos[1] - x.a[1]]; return Math.abs(d[0] * x.n[0] + d[1] * x.n[1]) < 30 ? Math.abs(d[0] * x.u[0] + d[1] * x.u[1] - t) - w / 2 : 400; }));
      // one at each outer corner a gutter ends at, on the clearer of its two sides; an eave between two inner
      // corners has its own
      const spots = [];
      sides.forEach((x, i) => {
        const y = sides[(i + 1) % sides.length], at = [[x, x.l - 15], [y, 15]].filter(([q]) => q.eave);
        if (!x.innerB && at.length) spots.push(at.sort((p, q) => clearAt(...q) - clearAt(...p))[0]);
        if (x.eave && x.innerA && x.innerB) spots.push([x, 15]);
      });
      for (const [x, along] of spots) {
        const P = [0, 1].map(k => x.a[k] + x.u[k] * along + x.n[k] * 12), O = [0, 1].map(k => x.a[k] + x.u[k] * along + x.n[k] * oh);
        const toWall = [-x.n[0], -x.n[1]], g0 = ground(P[0], P[1]) ?? levelOf(storeysUp()[0]) - 45, zEnd = g0 + 2;
        if (zG - zEnd < 50) continue;
        pipes.push(tube([O[0], O[1], zG + 1], [O[0], O[1], zG - 20], 4.5), tube([O[0], O[1], zG - 20], [P[0], P[1], zG - 55], 4.5), tube([P[0], P[1], zG - 55], [P[0], P[1], zEnd], 4.5));
        for (let z = zEnd + 60; z < zG - 70; z += 150) pipes.push(tube([P[0], P[1], z - 1.5], [P[0], P[1], z + 1.5], 5.3), tube([P[0], P[1], z], [P[0] + toWall[0] * 14, P[1] + toWall[1] * 14, z], 0.8));
        // the gully: a box 30 x 30 in the ground, its grate 1 over it
        const bx = M.box(30, 30, 16); gullies.push({ v: bx.v.map(([x, y, z]) => [x + P[0], y + P[1], z + g0 - 15]), f: bx.f });
      }
      const put = (list, name, color) => {
        if (!list.length) return;
        const W = joinMeshes(list), b = M.bounds(W.v), pos = [r4(b.lo[0]), r4(b.lo[1]), r4(b.lo[2])];
        made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), t(name)), kind: "roofpart", part: "downpipe", color, pos, rot: [0, 0, 0], mesh: { v: W.v.map(q => [q[0] - pos[0], q[1] - pos[1], q[2] - pos[2]]), f: W.f }, type: SC.newId("t"), parent: o.id, made: "" });
      };
      put(pipes, "downpipe", gut.color); put(gullies, "gully", "#4a4d52");
    }
    scene.objects.push(...made);
    return made.length;
  }
  // a site's temporary edge guard along a..b (world) on a floor at z: posts at most 150 apart, rails at 50 and 100,
  // a 15 cm toe board
  function tempGuardMesh(a, b, z) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 20) return null;
    const n = Math.max(1, Math.ceil(L / 150)), at = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], parts = [];
    for (let k = 0; k <= n; k++) { const q = at(k); parts.push(tube([q[0], q[1], z], [q[0], q[1], z + 105], 2.5)); }
    for (const h of [50, 100]) parts.push(tube([a[0], a[1], z + h], [b[0], b[1], z + h], 2));
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-u[1] * 1, u[0] * 1], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bx = M.box(L, 2.5, 15), ang = Math.atan2(u[1], u[0]);
    parts.push({ v: bx.v.map(([x, y, zz]) => [c[0] + x * Math.cos(ang) - y * Math.sin(ang) + nn[0] * 0, c[1] + x * Math.sin(ang) + y * Math.cos(ang), z + zz]), f: bx.f });
    return joinMeshes(parts);
  }
  // a round pipe from a to b (world), r across, 10 sides, a closed solid (its ends run a little past a and b)
  function tube(a, b, r, n = 10) {
    const d = M.norm(M.sub(b, a)), [u, w] = M.basis(d), v = [], A = M.sub(a, M.mul(d, r * 0.6)), B = M.add(b, M.mul(d, r * 0.6));
    for (const p of [A, B]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; v.push(M.add(p, M.add(M.mul(u, r * Math.cos(t)), M.mul(w, r * Math.sin(t))))); }
    const f = [[[...Array(n).keys()].reverse()], [[...Array(n).keys()].map(i => n + i)]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
    const m = { v, f };
    return M.volume(m) < 0 ? { v, f: f.map(face => face.map(l => l.slice().reverse())) } : m;
  }

  // ---------- a stair's supports, its rails, and what is checked on it ----------
  // A cast stair hangs between two supports: its landing rests on a landing beam (sahanlık kirişi) along
  // the landing's edge, carried by short columns on the grid lines; where the top flight arrives, the
  // slab's edge round the well gets an edge beam (boşluk kirişi) the last riser is cast into. The flights'
  // open sides get a handrail at 90 cm, the well's open edges upstairs a guard 110 cm high.
  const LANDING_BEAM = { width: 25, depth: 40 }, WELL_BEAM = { width: 25, depth: 50 }, RAIL_H = 90, GUARD_H = 110;
  // the stair's treads and landings in its own frame: [{y0, y1, z, x0, x1, landing}], and where it arrives
  function stairTreads(o) {
    const sp = R.stairPlan(o.recipe.params), out = [];
    (sp.flights || []).forEach((fl, k) => {
      const [prof, , c0, c1] = fl;
      prof.forEach((q, i) => {
        const r = prof[(i + 1) % prof.length];
        if (Math.abs(q[1] - r[1]) > 1e-6 || q[1] < 1 || Math.abs(q[0] - r[0]) < 1) return;
        // (an L's second flight runs along x: its profile across x, its width across y)
        const a = [Math.min(q[0], r[0]), Math.max(q[0], r[0])], c = [Math.min(c0, c1), Math.max(c0, c1)], sx = sp.shape === "L" && k === 1;
        out.push({ y0: sx ? c[0] : a[0], y1: sx ? c[1] : a[1], z: q[1], x0: sx ? a[0] : c[0], x1: sx ? a[1] : c[1], flight: k, landing: Math.abs(q[0] - r[0]) > sp.g + 1 });
      });
    });
    return { sp, treads: out };
  }
  // where the top flight arrives (in the stair's frame): the far end of its highest tread
  function stairArrival(o) {
    const { sp, treads } = stairTreads(o), steps = treads.filter(x => !x.landing);
    if (!steps.length) return null;
    const topZ = Math.max(...steps.map(x => x.z)), top = steps.find(x => x.z === topZ), fl = steps.filter(x => x.flight === top.flight).sort((a, b) => a.z - b.z);
    // the top flight runs along y (a straight or U stair) or along x (an L's second flight): its arrival edge
    // is the top tread's far side across that run; mid is that edge's middle, a, b its ends (stair's frame)
    const dx = fl.length > 1 ? (fl.at(-1).x0 + fl.at(-1).x1) - (fl[0].x0 + fl[0].x1) : 0, dy = fl.length > 1 ? (fl.at(-1).y0 + fl.at(-1).y1) - (fl[0].y0 + fl[0].y1) : 1;
    const alongX = Math.abs(dx) > Math.abs(dy), dir = Math.sign(alongX ? dx : dy) || 1;
    if (alongX) { const x = dir > 0 ? top.x1 : top.x0; return { alongX, x, y0: top.y0, y1: top.y1, dir, rise: sp.rise, a: [x, top.y0], b: [x, top.y1], mid: [x, (top.y0 + top.y1) / 2] }; }
    const y = dir > 0 ? top.y1 : top.y0;
    return { alongX, y, x0: top.x0, x1: top.x1, dir, rise: sp.rise, a: [top.x0, y], b: [top.x1, y], mid: [(top.x0 + top.x1) / 2, y] };
  }
  // a guard or a handrail along a, b (world, at the foot's level za and zb): posts, a top rail, a foot
  // rail and balusters 12 cm apart
  function railMesh(a, b, za, zb, h) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) return null;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], at = (t, z, dx = 0) => [a[0] + u[0] * t + n[0] * dx, a[1] + u[1] * t + n[1] * dx, z];
    const bar = (t0, t1, z0, z1, s, h2) => {
      // a bar of section s x h2 from (t0, z0) to (t1, z1) (sloping with the flight)
      const p = [[t0, -s / 2, z0], [t1, -s / 2, z1], [t1, s / 2, z1], [t0, s / 2, z0]].map(([t, dx, z]) => at(t, z, dx));
      const v = [...p, ...p.map(q => [q[0], q[1], q[2] + h2])];
      return { v, f: [[[0, 3, 2, 1]], [[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]] };
    };
    const zAt = (t) => za + (zb - za) * t / L, parts = [bar(0, L, za + h - 5, zb + h - 5, 5, 5), bar(0, L, za + 8, zb + 8, 3, 3)];
    const posts = Math.max(1, Math.ceil(L / 120));
    for (let i = 0; i <= posts; i++) { const t = Math.min(L - 2.5, Math.max(2.5, (L * i) / posts)); parts.push(bar(t - 2.5, t + 2.5, zAt(t), zAt(t), 5, h - 5)); }
    for (let t = 14; t < L - 7; t += 14) parts.push(bar(t - 0.8, t + 0.8, zAt(t) + 11, zAt(t) + 11, 1.6, h - 16));
    return joinMeshes(parts);
  }
  function stairSupports() {
    const stairs = scene.objects.filter(o => o.kind === "stairs" && R.isSized(o.recipe) && !hiddenOf(o));
    if (!stairs.length) return { err: "stair_none" };
    const before = snapshot(), { made, notes } = supportsFor(stairs);
    rebuildAll(); commit(before);
    for (const n of new Set(notes)) emit("notice", n);
    return { made: made.length };
  }
  // what stairSupports made for a stair
  const isSupport = (o, ids) => (["landing", "well"].includes(o.part) || o.kind === "railing") && ids.has(o.parent);
  // A stair moved, turned or given other sizes: its beams, columns, foot and rails are made again where it stands now
  // (part of the step that changed it, after its well was cut). One that went along with its slab keeps them
  async function supportsFollow(before, wells) {
    const was = new Map(before.objects.filter(o => o.kind === "stairs" && R.isSized(o.recipe)).map(o => [o.id, o]));
    const at = (sc, o) => { const l = WL.slabOver(sc, o); return l && JSON.stringify(WL.ringOf(l, o)); }, same = (a, b) => a.every((x, i) => x === b[i]);
    const list = scene.objects.filter(o => { const a = was.get(o.id); if (!a || !R.isSized(o.recipe) || (same(a.pos, o.pos) && same(a.rot, o.rot) && JSON.stringify(a.recipe) === JSON.stringify(o.recipe))) return false;
      const ids = new Set([o.id]); if (!before.objects.some(x => isSupport(x, ids)) || !scene.objects.some(x => isSupport(x, ids))) return false;
      const w = at(before, a); return !(w && w === at(scene, o) && JSON.stringify(a.recipe) === JSON.stringify(o.recipe)); });
    if (!list.length) return;
    const n = steps; await wells;
    const now = list.map(o => objById(o.id)); if (steps !== n || now.some((o, i) => o !== list[i])) return;
    const { notes } = supportsFor(list);
    sel = sel.filter(x => objById(x.id)); rebuildAll(); changed(); emit("select", sel);
    for (const k of new Set(notes.length ? notes : ["stair_frame_again"])) emit("notice", k);
  }
  function supportsFor(stairs) {
    const made = [], notes = [];
    const ids = new Set(stairs.map(o => o.id));
    // again: what was made for these stairs before goes (what comes in its place keeps its id, its colour and whether
    // it is shown)
    const old = scene.objects.filter(o => isSupport(o, ids));
    scene.objects = scene.objects.filter(o => !isSupport(o, ids));
    for (const o of stairs) {
      const st = SC.storeyOf(scene, o), E = levelOf(st), top = E + heightOf(st), { sp, treads } = stairTreads(o), Mw = SC.matrixOf(o);
      const w = (x, y) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; };
      const cols = columnsOf(st);
      // a beam along a..b (world) extended both ways to the nearest column lines; short columns at its
      // ends where none stands (only for the landing)
      // (a landing beam reaches a column line only when it is close by, else it would cross the room
      // under the landing at head height: its short columns stand at the stair's corners)
      const support = (a, b, bw, bd, topZ, part, nameKey, posts) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
        // (a beam on posts of its own takes only the columns on its line: one beside it carries nothing)
        const ts = cols.filter(c => !posts || Math.abs((c.c[0] - a[0]) * u[1] - (c.c[1] - a[1]) * u[0]) < 40).map(c => (c.c[0] - a[0]) * u[0] + (c.c[1] - a[1]) * u[1]);
        let lo = Math.max(...ts.filter(t => t <= 1), -Infinity), hi = Math.min(...ts.filter(t => t >= L - 1), Infinity);
        if (posts) { if (!(lo > -40)) lo = 12.5; if (!(hi < L + 40)) hi = L - 12.5; }
        if (!isFinite(lo) || !isFinite(hi)) return false;
        const pa = [a[0] + u[0] * lo, a[1] + u[1] * lo], pb = [a[0] + u[0] * hi, a[1] + u[1] * hi];
        const ext = posts ? 12.5 : 0, bm = beamObject([pa[0] - u[0] * ext, pa[1] - u[1] * ext], [pb[0] + u[0] * ext, pb[1] + u[1] * ext], st, bw, bd, topZ); bm.name = SC.uniqueName(scene.objects.concat(made), t(nameKey)); bm.part = part; bm.parent = o.id; made.push(bm);
        if (posts) for (const p of [pa, pb]) {
          if (scene.objects.concat(made).some(x => x.kind === "column" && x.part !== "landing" && Math.hypot(x.pos[0] - p[0], x.pos[1] - p[1]) < 20 && x.pos[2] <= topZ && x.pos[2] + (x.recipe?.params?.height || 0) >= topZ - bd)) continue;
          // a column like any other (30 x 30 at least): on the lowest storey it goes down to the footings'
          // level and stands on a pad of its own; higher up it stands on the slab
          const feet = st === storeysUp()[0] ? scene.objects.filter(x => x.kind === "foundation" && !hiddenOf(x) && x.recipe && x.recipe.type === "footing") : [];
          const fz = feet.length ? Math.max(...feet.map(f => f.pos[2])) : E;
          if (landPosts.some(q => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 20)) continue;
          const recipe = { type: "column", params: { width: 30, depth: 30, height: r4(topZ - bd - fz) } };
          const col = { id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), t("landing_col")), kind: "column", part: "landing", color: "#d9d4cb", pos: [r4(p[0]), r4(p[1]), r4(fz)], rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: o.id, made: "", recipe };
          made.push(col); landPosts.push({ p, col, fz, feet: feet.length > 0 });
        }
        return true;
      };
      const landPosts = [];
      // the landing beam: along the landing's edge where the flights meet it
      const lands = treads.filter(x => x.landing);
      if (lands.length) {
        const z = lands[0].z, x0 = Math.min(...lands.map(l => l.x0)), x1 = Math.max(...lands.map(l => l.x1)), y0 = Math.min(...lands.map(l => l.y0)), y1 = Math.max(...lands.map(l => l.y1));
        const steps = treads.filter(x => !x.landing), below = steps.filter(x => x.z < z), above = steps.filter(x => x.z > z), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        // the edge each flight meets: the side of the landing it comes from (an L's second flight leaves sideways)
        const edges = new Set();
        for (const grp of [below, above]) if (grp.length) {
          const mx = grp.reduce((s2, x) => s2 + (x.x0 + x.x1) / 2, 0) / grp.length - cx, my = grp.reduce((s2, x) => s2 + (x.y0 + x.y1) / 2, 0) / grp.length - cy;
          edges.add(Math.abs(my) >= Math.abs(mx) ? (my < 0 ? "y0" : "y1") : (mx < 0 ? "x0" : "x1"));
        }
        // the landing's far edge against a wall: carried the same way, on a beam along that edge (18 in from the
        // wall, its posts clear of the plaster) and landing columns of its own (never the infill wall; never a
        // beam into the frame's columns half way up them, which would make short columns of them)
        const wallsHere = scene.objects.filter(x => x.kind === "wall" && R.isSized(x.recipe) && !hiddenOf(x) && onStorey(x, st)).map(wallRingsW);
        const inWall = (q) => wallsHere.some(rs => M.inPoly(q, rs[0]) && !rs.slice(1).some(h => M.inPoly(q, h)));
        const atWall = {};
        for (const e of ["y0", "y1", "x0", "x1"].filter(k => !edges.has(k))) {
          const alongX = e[0] === "y", E2 = { y0, y1, x0, x1 }[e], d = e.endsWith("0") ? -1 : 1;
          const probe = (k) => alongX ? w(cx, E2 + d * k) : w(E2 + d * k, cy);
          if ([0, 4, 8, 12].some(k => inWall(probe(k)))) atWall[e] = E2 - d * 18;
        }
        // a flight's beam stops at the beam on a wall side, not in the wall: its post (12.5 in from its end) under
        // that beam
        const lo = (k) => k + "0" in atWall ? atWall[k + "0"] - 12.5 : { x: x0, y: y0 }[k], hi = (k) => k + "1" in atWall ? atWall[k + "1"] + 12.5 : { x: x1, y: y1 }[k];
        const B2 = LANDING_BEAM.width / 2, beamOn = (e) => e[0] === "y" ? [w(lo("x"), e === "y0" ? y0 + B2 : y1 - B2), w(hi("x"), e === "y0" ? y0 + B2 : y1 - B2)] : [w(e === "x0" ? x0 + B2 : x1 - B2, lo("y")), w(e === "x0" ? x0 + B2 : x1 - B2, hi("y"))];
        for (const e of edges) { const [a, b] = beamOn(e); if (!support(a, b, LANDING_BEAM.width, LANDING_BEAM.depth, E + z, "landing", "landing_beam", true)) notes.push("stair_no_support"); }
        for (const [e, c2] of Object.entries(atWall)) {
          const [a, b] = e[0] === "y" ? [w(x0, c2), w(x1, c2)] : [w(c2, y0), w(c2, y1)];
          support(a, b, LANDING_BEAM.width, LANDING_BEAM.depth, E + z, "landing", "landing_beam", true);
        }
      }
      // the well's edge beam, at the floor above, where the top flight arrives
      const arr = stairArrival(o);
      if (arr) {
        const off = arr.dir * WELL_BEAM.width / 2, [a, b] = arr.alongX ? [w(arr.x + off, arr.y0), w(arr.x + off, arr.y1)] : [w(arr.x0, arr.y + off), w(arr.x1, arr.y + off)];
        // (none where a beam of the frame already runs along that edge: it is the well's edge beam)
        const L2 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u2 = [(b[0] - a[0]) / L2, (b[1] - a[1]) / L2];
        const framed = scene.objects.some(x => {
          if (x.kind !== "beam" || x.part || hiddenOf(x) || !x.mesh.v.length) return false;
          const bb = M.bounds(worldV(x.id)); if (Math.abs(bb.hi[2] - top) > 2) return false;
          const along = Math.abs(u2[0]) > Math.abs(u2[1]) ? 0 : 1, c = (bb.lo[1 - along] + bb.hi[1 - along]) / 2, mid = (a[1 - along] + b[1 - along]) / 2;
          return Math.abs(c - mid) < 20 && bb.lo[along] <= Math.min(a[along], b[along]) + 1 && bb.hi[along] >= Math.max(a[along], b[along]) - 1;
        });
        if (!framed && !support(a, b, WELL_BEAM.width, WELL_BEAM.depth, top, "well", "well_beam", false)) notes.push("stair_no_support");
      }
      // the landing columns on the lowest storey: one combined footing under them all, at the footings'
      // level and as thick, its sides drawn back to meet the footings and tie beams it would run into
      // (so it is tied to them, not laid over them); the columns' starter bars on it
      const low = landPosts.filter(q => q.feet);
      if (low.length) {
        const fz = low[0].fz, m = 45;
        let x0 = Math.min(...low.map(q => q.p[0])) - m, x1 = Math.max(...low.map(q => q.p[0])) + m, y0 = Math.min(...low.map(q => q.p[1])) - m, y1 = Math.max(...low.map(q => q.p[1])) + m;
        const keep = (a, b, c, e) => low.every(q => q.p[0] - 20 >= a && q.p[0] + 20 <= b && q.p[1] - 20 >= c && q.p[1] + 20 <= e);
        for (const f of scene.objects.filter(x => x.kind === "foundation" && !hiddenOf(x) && x.mesh.f.length)) {
          const fb = M.bounds(worldV(f.id));
          if (!(fb.lo[0] < x1 && fb.hi[0] > x0 && fb.lo[1] < y1 && fb.hi[1] > y0)) continue;
          // the trim that takes the least away and keeps every column on it
          const tries = [[fb.hi[0], x1, y0, y1], [x0, fb.lo[0], y0, y1], [x0, x1, fb.hi[1], y1], [x0, x1, y0, fb.lo[1]]].filter(r => r[1] > r[0] && r[3] > r[2] && keep(...r));
          if (!tries.length) continue;
          tries.sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]));
          [x0, x1, y0, y1] = tries[0];
        }
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
        const fr = { type: "footing", params: { outline: [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(q => q.map(r4)), thickness: FOOT.thickness } };
        made.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made), t("found_landing")), kind: "foundation", part: "landing", color: "#b9b2a6", pos: [r4(cx), r4(cy), r4(fz)], rot: [0, 0, 0], mesh: R.make(fr), type: SC.newId("t"), parent: o.id, made: "", recipe: fr });
        for (const q of low) { const ct = q.col.pos[2] + q.col.recipe.params.height; const bars = starterBars(q.col, fz, FOOT.thickness, null, made, null, ct + LANDING_BEAM.depth - 5); bars.parent = o.id; bars.part = "landing"; made.push(bars); }
      }
      made.push(...stairRailObjects(o, finOf(o), made));
    }
    for (const o of made) if (o.kind === "railing") railAtCorner(o);
    for (const o of made) { const i = old.findIndex(x => x.name === o.name && x.kind === o.kind && x.parent === o.parent); if (i < 0) continue; const [w] = old.splice(i, 1); o.id = w.id; o.color = w.color; if (w.hidden) o.hidden = true; if (w.data) o.data = w.data; }
    scene.objects.push(...made);
    return { made, notes };
  }
  // a stair's rails: handrails on the open sides of its flights and landings (a side with no wall beside it),
  // the guard round its well upstairs; heights over the finished treads and floor (fin) -> railing objects
  function stairRailObjects(o, fin, made0 = []) {
    const st = SC.storeyOf(scene, o), E = levelOf(st), top = E + heightOf(st), { sp, treads } = stairTreads(o), Mw = SC.matrixOf(o);
    const w = (x, y) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }, arr = stairArrival(o);
    const wallsHere = scene.objects.filter(x => x.kind === "wall" && R.isSized(x.recipe) && !hiddenOf(x) && onStorey(x, st)).map(wallRingsW);
    const wallAt = (x, y) => { const q = w(x, y); return wallsHere.some(rs => M.inPoly(q, rs[0]) && !rs.slice(1).some(h => M.inPoly(q, h))); };
    const pushed = [];
      // handrails: the agreed open sides of the flights (or both); the stair's recipe says which
      const zOf = (y, fl) => { const f = treads.filter(x => x.flight === fl && !x.landing).sort((a, b) => a.z - b.z); return f; };
      const rails = R.stairRails ? R.stairRails(o.recipe.params, { fin, wallAt }) : null;
      if (rails && rails.length) {
        for (const part of rails) {
          const m = { v: part.mesh.v.map(q => { const v = V(q).applyMatrix4(Mw); return [v.x, v.y, v.z]; }), f: part.mesh.f };
          pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), (part.name && part.name[opts.ui === "en" ? "en" : "tr"]) || t("rail_hand")), kind: "railing", part: part.part || "rail", color: part.color || "#4a4f57", ...(part.opacity != null ? { opacity: part.opacity } : {}), pos: [0, 0, 0], rot: [0, 0, 0], mesh: m, type: SC.newId("t"), parent: o.id, made: "" });
        }
      } else {
        // a handrail over each flight's nosings, on its inner side
        const fls = [...new Set(treads.filter(x => !x.landing).map(x => x.flight))];
        for (const fl of fls) {
          const f = zOf(0, fl); if (f.length < 2) continue;
          const xs = f[0].x0, xe = f[0].x1, inner = sp.shape === "U" ? (fl === 0 ? xe - 3 : xs + 3) : xe - 3;
          const ya = (f[0].y0 + f[0].y1) / 2, yb = (f.at(-1).y0 + f.at(-1).y1) / 2;
          const m = railMesh(w(inner, ya), w(inner, yb), E + f[0].z + fin, E + f.at(-1).z + fin, RAIL_H);
          if (m) pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), t("rail_hand")), kind: "railing", part: "rail", color: "#4a4f57", pos: [0, 0, 0], rot: [0, 0, 0], mesh: m, type: SC.newId("t"), parent: o.id, made: "" });
        }
      }
      // the well's guard upstairs: its open edges (not where the flight arrives, not along a wall)
      const arrMid = arr ? w(...arr.mid) : null;
      const fpW = P2.offset(sp.footprint.map(([x, y]) => w(x, y)), 3, true);
      for (const sl of slabAt(top)) for (const hole of topLoops(sl)) {
        hole.forEach((a, i) => {
          const b = hole[(i + 1) % hole.length], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          // (a short side of a notch the well beam fills is no edge to guard)
          if (L < 35 || !M.inPoly(mid, fpW) || (arrMid && P2.pointSegDist(arrMid, a, b) < 5)) return;
          const onWall = scene.objects.some(x => x.kind === "wall" && R.isSized(x.recipe) && R.wallFootprint(x.recipe.params).some(ring => M.inPoly(mid.map((v, k) => v), ring.map(q => { const v = V([q[0], q[1], 0]).applyMatrix4(SC.matrixOf(x)); return [v.x, v.y]; }))) && Math.abs(x.pos[2] - top) < 50);
          // a wall right at the edge, one storey up (its face is the edge): no guard
          const nearWall = scene.objects.some(x => x.kind === "wall" && R.isSized(x.recipe) && Math.abs(x.pos[2] - top) < 50 && R.wallFootprint(x.recipe.params).some(ring => ring.some((q, j) => { const Mx = SC.matrixOf(x), c = (qq) => { const v = V([qq[0], qq[1], 0]).applyMatrix4(Mx); return [v.x, v.y]; }; return P2.pointSegDist(mid, c(q), c(ring[(j + 1) % ring.length])) < 3; })));
          if (onWall || nearWall) return;
          // 5 cm onto the slab, away from the hole
          const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let nn = [-u[1], u[0]];
          // onto the slab (its material: inside its outline, out of its holes; a well cut as a notch in its edge is
          // part of the outline)
          const loops = topLoops(sl), onSlab = (q) => M.inPoly(q, loops[0]) && !loops.slice(1).some(h => M.inPoly(q, h));
          if (!onSlab([mid[0] + nn[0] * 5, mid[1] + nn[1] * 5])) nn = [-nn[0], -nn[1]];
          // and while the building goes up, before the finishes: a temporary guard on the bare slab (posts, a top
          // rail at 100, a middle rail and a toe board), taken away at the end
          const tg = tempGuardMesh([a[0] + nn[0] * 8, a[1] + nn[1] * 8], [b[0] + nn[0] * 8, b[1] + nn[1] * 8], top);
          if (tg) pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), t("rail_temp")), kind: "railing", part: "tempguard", color: "#d9a21b", pos: [0, 0, 0], rot: [0, 0, 0], mesh: tg, type: SC.newId("t"), parent: o.id, made: "" });
          // (a glass stair: a glass guard too, a panel under a top rail)
          if (o.recipe.params.rail === "glass") {
            const A = [a[0] + nn[0] * 5, a[1] + nn[1] * 5], B = [b[0] + nn[0] * 5, b[1] + nn[1] * 5], zt = top + fin + GUARD_H;
            pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), t("rail_guard")), kind: "railing", part: "guard", color: "#4a4f57", pos: [0, 0, 0], rot: [0, 0, 0], mesh: tube([A[0], A[1], zt - 2.5], [B[0], B[1], zt - 2.5], 2.5), type: SC.newId("t"), parent: o.id, made: "" });
            const L2 = Math.hypot(B[0] - A[0], B[1] - A[1]), u2 = [(B[0] - A[0]) / L2, (B[1] - A[1]) / L2], c2 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], bx = M.box(L2 - 4, 1.2, GUARD_H - 12), ang = Math.atan2(u2[1], u2[0]);
            pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), t("rail_glass")), kind: "railing", part: "glass", color: "#bcd6e6", opacity: 0.35, pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: bx.v.map(([x, y, z]) => [c2[0] + x * Math.cos(ang) - y * Math.sin(ang), c2[1] + x * Math.sin(ang) + y * Math.cos(ang), top + fin + 5 + z]), f: bx.f }, type: SC.newId("t"), parent: o.id, made: "" });
            return;
          }
          const m = railMesh([a[0] + nn[0] * 5, a[1] + nn[1] * 5], [b[0] + nn[0] * 5, b[1] + nn[1] * 5], top + fin, top + fin, GUARD_H);
          if (m) pushed.push({ id: SC.newId(), name: SC.uniqueName(scene.objects.concat(made0, pushed), t("rail_guard")), kind: "railing", part: "guard", color: "#4a4f57", pos: [0, 0, 0], rot: [0, 0, 0], mesh: m, type: SC.newId("t"), parent: o.id, made: "" });
        });
      }
    return pushed;
  }
  // a rail made in world coordinates: its own from its box's corner
  function railAtCorner(o) { const b = M.bounds(o.mesh.v); o.pos = [r4(b.lo[0]), r4(b.lo[1]), r4(b.lo[2])]; o.mesh = { v: o.mesh.v.map(q => [q[0] - o.pos[0], q[1] - o.pos[1], q[2] - o.pos[2]]), f: o.mesh.f }; return o; }
  // the finish laid on a stair's treads (when the floors are laid)
  const finOf = (o) => scene.objects.some(x => x.kind === "layer" && (x.part === "tread" || x.part === "floor") && onStorey(x, SC.storeyOf(scene, o))) ? FLOOR_UP : 0;
  // the stair's checks: a flight or landing through an opening; headroom under what is above (2.10 m
  // over the nosings); rails; a landing with nothing under it
  function checkStairs() {
    const out = [], add = (key, o, m = {}) => { let x = out.find(w => w.key === key); if (!x) out.push(x = { key, names: [], items: [] }); if (!x.names.includes(o.name)) x.names.push(o.name); if (!x.items.some(i => i.id === o.id)) x.items.push({ id: o.id, ...m }); };
    const above = [];
    for (const [id, it] of items) { const x = objById(id); if (x && ["slab", "beam", "lintel"].includes(x.kind) && (seeAll || it.group.visible)) above.push(it.mesh); }
    const ray = new THREE.Raycaster(); ray.firstHitOnly = true;
    for (const o of scene.objects.filter(x => x.kind === "stairs" && R.isSized(x.recipe) && !hiddenOf(x))) {
      const st = SC.storeyOf(scene, o), E = levelOf(st), Mw = SC.matrixOf(o), { treads } = stairTreads(o), fin = scene.objects.some(x => x.kind === "layer" && x.part === "tread" && x.parent === o.id) ? FLOOR_UP : 0;
      const w3 = (x, y, z) => V([x, y, z]).applyMatrix4(Mw);
      // pieces as boxes in the world (a landing with its plate and beam under it)
      const boxes = treads.map(tr => { const ps = [[tr.x0, tr.y0], [tr.x1, tr.y0], [tr.x1, tr.y1], [tr.x0, tr.y1]].map(([x, y]) => w3(x, y, 0)); return { lo: [Math.min(...ps.map(p => p.x)), Math.min(...ps.map(p => p.y)), E + tr.z - (tr.landing ? 55 : 30)], hi: [Math.max(...ps.map(p => p.x)), Math.max(...ps.map(p => p.y)), E + tr.z + fin] }; });
      for (const g of scene.objects.filter(x => (x.kind === "window" || x.kind === "door") && !hiddenOf(x))) {
        const gp = L.paramsOf(g.recipe ? g.recipe.type : g.kind, g.recipe ? g.recipe.params : {}), Mg = SC.matrixOf(g), d2 = (gp.depth || 25) / 2;
        const cs = [[-gp.width / 2, -d2], [gp.width / 2, -d2], [gp.width / 2, d2], [-gp.width / 2, d2]].map(([x, y]) => V([x, y, 0]).applyMatrix4(Mg));
        const gb = { lo: [Math.min(...cs.map(c => c.x)) - 10, Math.min(...cs.map(c => c.y)) - 10, g.pos[2]], hi: [Math.max(...cs.map(c => c.x)) + 10, Math.max(...cs.map(c => c.y)) + 10, g.pos[2] + gp.height] };
        if (boxes.some(bx => [0, 1, 2].every(k => bx.lo[k] < gb.hi[k] && gb.lo[k] < bx.hi[k]))) { add("chk_stair_opening", o); add("chk_stair_opening", g); }
      }
      // headroom: straight up from the nosing line (each tread's front edge, its middle)
      let low = Infinity;
      for (const tr of treads.filter(x => !x.landing)) for (const yy of [tr.y0 + 1, tr.y1 - 1]) {
        const p = w3((tr.x0 + tr.x1) / 2, yy, tr.z + fin + 0.5);
        ray.set(p, new THREE.Vector3(0, 0, 1)); ray.far = 400;
        const hit = ray.intersectObjects(above, false)[0];
        if (hit) low = Math.min(low, hit.distance);
      }
      if (low < 210) add("chk_headroom", o, { measured: low, limit: 210 });
      if (!scene.objects.some(x => x.kind === "railing" && x.parent === o.id)) add("chk_no_rail", o);
      if (treads.some(x => x.landing) && !scene.objects.some(x => x.kind === "beam" && x.part === "landing" && x.parent === o.id)) add("chk_landing", o);
    }
    return out;
  }

  // ---------- an opening never cuts a column ----------
  // A window or a door in wall o, centred at c (world), along u, half as wide as hw: if it would run into
  // a column (or come closer to one than PIER), it slides along the wall to the nearest place that is
  // clear, inside the wall's run [t0, t1] (measured along u from c). -> {c, moved} or null (no room)
  // an opening either stands right against a column's face (the column is its jamb) or leaves at least
  // PIER of wall beside it (a narrower sliver of masonry cannot be laid)
  const PIER = 25;
  function clearOfColumns(o, c, u, hw, t0 = -Infinity, t1 = Infinity) {
    const cols = columnOutlines((SC.storeyOf(scene, o) || {}).id || "");
    if (!cols.length) return { c, moved: 0 };
    const n = [-u[1], u[0]], across = 60;
    // each column on this wall's line as an interval along u (from c)
    const spans = [];
    for (const C of cols) {
      const ts = C.map(q => (q[0] - c[0]) * u[0] + (q[1] - c[1]) * u[1]), ss = C.map(q => (q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1]);
      if (Math.min(...ss) > across || Math.max(...ss) < -across) continue;
      spans.push([Math.min(...ts), Math.max(...ts)]);
    }
    if (!spans.length) return { c, moved: 0 };
    const free = (t) => t - hw >= t0 - 1e-6 && t + hw <= t1 + 1e-6 && spans.every(([a, b]) => { const gap = Math.max(a - (t + hw), (t - hw) - b); return Math.abs(gap) <= 0.5 || gap >= PIER - 1e-6; });
    if (free(0)) return { c, moved: 0 };
    // beside each column: flush against it, or PIER away, on either side
    const cand = [];
    for (const [a, b] of spans) cand.push(b + hw, a - hw, b + hw + PIER, a - hw - PIER);
    cand.sort((a, b) => Math.abs(a) - Math.abs(b));
    const t = cand.find(free);
    return t == null ? null : { c: [r4(c[0] + u[0] * t), r4(c[1] + u[1] * t), c[2]], moved: t };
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
        const rings = R.wallFootprint(o.recipe.params).map(ring => ring.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
        for (const P of rings) P.forEach((a, i) => { const b = P[(i + 1) % P.length], d = P2.pointSegDist([p[0], p[1]], a, b); if (!best || d < best.d) best = { d, o, a, b, rings }; });
      }
      if (!best) return null;
      const { o, a, b, rings } = best, L0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L0, (b[1] - a[1]) / L0, 0];
      // the face's outward normal: away from the wall's body (whichever side of the face the point given is on)
      const inWall = (q) => M.inPoly(q, rings[0]) && !(rings[1] && M.inPoly(q, rings[1]));
      let h = [-u[1], u[0], 0];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!inWall([mid[0] - h[0], mid[1] - h[1]])) h = [-h[0], -h[1], 0];
      // a face that looks into the wall (an inner face seen from inside) is fine: the item spans the wall
      const t = Math.max(0, Math.min(L0, (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1])), T = o.recipe.params.thickness;
      const { p: pp, bottom } = openingOn(o, type, params);
      let c = [a[0] + u[0] * t, a[1] + u[1] * t, bottom];
      const clr = clearOfColumns(o, c, u, pp.width / 2, -t, L0 - t);
      if (!clr) { emit("notice", "open_no_room"); return null; }
      if (clr.moved) { c = clr.c; emit("notice", "open_slid"); }
      const rotW = Math.atan2(h[0], -h[1]) * 180 / Math.PI;
      made = itemObjects(type, { ...params, depth: T, floor: pp.floor, height: pp.height }, M.sub(c, M.mul(h, T / 2)), rotW);
      made[0].host = o.id; made[0].parent = o.parent || "";
      for (const x of made.slice(1)) x.parent = made[0].id;
    } else { const sh = objById(inside), st = sh ? (sh.kind === "storey" ? sh : SC.storeyOf(scene, sh)) : null; made = itemObjects(type, params, [p[0], p[1], baseZ() + (st ? finishedLevel(st) - levelOf(st) : 0)], rot || 0); }
    scene.objects.push(...made);
    if (item.kind === "wall" && made[0].host && scene.objects.some(x => x.kind === "lintel" && x.parent === made[0].host)) lintelsFor(objById(made[0].host));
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
    // over a stair well: the well is no floor of it
    await fitRoomWells([o]);
    sel = [{ id: o.id }]; rebuildAll(); commit(before); emit("select", sel);
    return o.id;
  }
  // a slab filling the building's outline round p (to the walls' outer faces), at the storey's level
  async function addSlabAt(p) {
    const st = storeyHere();
    let piece = null;
    try { await AR.ready(); piece = AR.floorOutline(scene, st ? st.id : "").find(q => AR.inPoly([p[0], p[1]], q.outline)); } catch { piece = null; }
    return piece ? makeSlab(piece.outline, st).id : null;
  }
  // A stair placed at c: its storey's rise, turned (0, 90, 180, 270 deg) so that the flight runs where no
  // wall is (the reader's own turn, with the arrow keys, comes first) -> {recipe, z, rot, ring, foot, head}
  const stairLims = () => { const a = scene.doc && scene.doc.audit; return R.stairLimits(AR.stairUse(scene, {}), !!(a && a.lift)); };
  let stairTurn = null;   // null: find the turn; else the turn the reader chose (deg)
  function stairFit(c) {
    const st = SC.storeyOf(scene, objById(inside) || {}) || (objById(inside) && objById(inside).kind === "storey" ? objById(inside) : null);
    const rise = st ? st.height || 300 : 300, z = st ? st.elevation || 0 : c[2];
    const recipe = { type: "stairs", params: { rise, width: 100, shape: "straight", ...(placing && placing.params && placing.params.shape ? { shape: placing.params.shape } : {}) } };
    // placed by hand: as few risers as the rule lets, and as wide as it asks where it stands
    if (placing && placing.byHand) { const lim = stairLims(), f = R.stairFix(rise, lim); Object.assign(recipe.params, { width: lim.width, risers: f.risers, run: f.tread * (f.risers - (recipe.params.shape === "straight" ? 1 : 2)) }); }
    // (a width the reader gave comes first)
    if (placing && placing.params && placing.params.width > 0) recipe.params.width = placing.params.width;
    const fp = R.measures(recipe).footprint || [[-50, 0], [50, 0], [50, 460], [-50, 460]];
    // each wall from above: its outline, and for a closed ring the hole inside it
    const walls = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && Math.abs(floorOf(o) - z) < 1).map(o => {
      const Mw = SC.matrixOf(o); return R.wallFootprint(o.recipe.params).map(r => r.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
    });
    const turnRing = (deg) => { const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); return fp.map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co]); };
    const hits = (ring) => walls.some(([out, hole]) => !hole ? overlap2(ring, out) : crosses2(ring, out) || crosses2(ring, hole) || ring.some(p => M.inPoly(p, out) && !M.inPoly(p, hole)));
    // the floor before the first step must be free too: a landing as deep as the stair is wide (100 cm at least)
    const xs = fp.map(q => q[0]), land = Math.max(100, recipe.params.width || 100);
    const startZone = (deg) => { const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), x0 = Math.min(...xs), x1 = Math.max(...xs);
      return [[x0, -land], [x1, -land], [x1, -1], [x0, -1]].map(([x, y]) => [c[0] + x * co - y * si, c[1] + x * si + y * co]); };
    let rot = stairTurn;
    if (rot == null) rot = [0, 90, 180, 270].find(d => !hits(turnRing(d)) && !hits(startZone(d))) ?? [0, 90, 180, 270].find(d => !hits(turnRing(d))) ?? 0;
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
  // a stair or a piece of furniture just placed that runs through a wall or a column: said at once
  function tellThrough(id) { const o = objById(id); if (o && CL.through(scene, o).length) emit("notice", "place_through"); }
  function placeStairs(c) {
    const fit = stairFit(c), recipe = fit.recipe, z = fit.z;
    const before = snapshot();
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.stairs[opts.ui === "en" ? "en" : "tr"]), kind: "stairs", color: "#c8c2b6",
      pos: [r4(c[0]), r4(c[1]), r4(z)], rot: [0, 0, fit.rot], mesh: R.make(recipe), type: SC.newId("t"), parent: home(), made: "", recipe };
    scene.objects.push(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); const byHand = placing && placing.byHand, wells = commit(before, false, [o.id]); emit("select", sel);
    if (byHand) Promise.resolve(wells).then(() => tellThrough(o.id));
  }
  // the slab a stair reaches has a hole over the stair (its well): it follows the stair (wells.js), as part of the
  // step that changed the stair, and the rooms and finishes over it follow the hole
  async function wellsFollow(before, add) {
    const list = WL.wellChanges(before, scene, { add });
    let cut = false, done = false; const tops = [];
    for (const c of list) {
      const { slab } = c, m0 = slab.mesh;
      if (isLocked(slab)) { emit("notice", "locked_left"); continue; }
      const others = scene.objects.filter(o => o.kind === "stairs" && WL.slabOver(scene, o) === slab).map(o => WL.ringOf(slab, o));
      let res = null; try { res = await WL.recut(slab, c, others); } catch { res = null; }
      if (!res || objById(slab.id) !== slab || slab.mesh !== m0) continue;
      slab.mesh = res.mesh; slab.type = SC.newId("t"); stale(slab.id);
      if (res.recipe) { slab.recipe = res.recipe; delete slab.wasSized; } else if (res.sized) { slab.wasSized = res.sized; delete slab.recipe; }
      done = true; cut = cut || c.cut.length > 0; tops.push(M.bounds(worldV(slab.id)).hi[2]);
    }
    if (!done) return;
    const rooms = scene.objects.filter(o => o.kind === "room" && tops.some(z => Math.abs(levelOf(SC.storeyOf(scene, o)) - z) < 2)), was = new Map(rooms.map(o => [o, o.mesh]));
    try { await AR.ready(); await fitRoomWells(rooms); } catch { /* the rooms stay as they are */ }
    for (const o of rooms) if (was.get(o) !== o.mesh && layersThere() && objById(o.id) === o) coatDue(o, scene.objects);
    rebuildAll(); changed();
    if (cut) emit("notice", "stair_void");
  }
  // the slab less the stair's outline, in the slab's own coordinates; null: the slab went another way meanwhile
  async function cutWell(o, slab) {
    const b = M.bounds(worldV(slab.id)), ring = stairWorld(o).footprint, n = ring.length, m0 = slab.mesh;
    const v = [...ring.map(([x, y]) => [x, y, b.lo[2] - 5]), ...ring.map(([x, y]) => [x, y, b.hi[2] + 5])], f = [[ring.map((_, i) => i).reverse()], [ring.map((_, i) => n + i)]];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([[i, j, n + j, n + i]]); }
    const res = await boolean("difference", [SC.worldMesh(slab), M.orient({ v, f }).mesh]);
    return objById(slab.id) !== slab || slab.mesh !== m0 ? null : res;
  }
  // a slab cut free of its sizes (kept in wasSized)
  function freeSlab(slab, res) {
    const got = SC.toLocal(slab, res); slab.mesh = { ...got, v: got.v.map(p => p.map(r4)) };
    if (R.isSized(slab.recipe)) { slab.wasSized = slab.recipe; delete slab.recipe; }
    slab.type = SC.newId("t");
  }
  // a roof on the selected walls (their outline from above) or on a slab or a room, on top of them
  // A roof sits on the structure, never on infill walls: on the top storey's roof slab (cast with its
  // beams), its base the top of that slab (the storey's level + height), its outline the slab's plus the
  // eaves. A storey with beams and no roof slab gets the slab first; without a frame the roof stands
  // on the walls' top and the reader is told (a mass model, not a building).
  function roofSelection() {
    let objs = selObjects().filter(o => R.isSized(o.recipe) && ["wall", "slab", "room", "beam", "column"].includes(o.recipe.type));
    // nothing chosen: the walls of the highest storey that has walls carry it
    if (!objs.length && !sel.length) {
      const wallsOf = (x) => scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && !hiddenOf(o) && (SC.storeyOf(scene, o) || null) === x);
      // (a roof goes on top: the highest storey with walls, whichever the reader is in)
      const from = storeysUp().reverse().find(x => wallsOf(x).length) || null;
      objs = wallsOf(from);
    }
    // no walls yet (a frame from Yeni bina kur): the highest storey with columns carries it, not the one the reader is in
    const framed = !objs.length && !sel.length ? storeysUp().reverse().find(x => columnOutlines(x.id).length) : null;
    const st = (objs[0] && SC.storeyOf(scene, objs[0])) || framed || storeyHere();
    const before = snapshot();
    let outline = null, top = null, base = null, noFrame = false;
    if (st) {
      top = levelOf(st) + heightOf(st);
      // the slab whose top is the storey's top (the roof slab), sized or one a stair well made free
      const slab = scene.objects.find(x => x.kind === "slab" && !hiddenOf(x) && (() => { const r = x.recipe && x.recipe.type === "slab" ? x.recipe : x.wasSized; return r && Math.abs(x.pos[2] + (r.params.thickness || WALL_T) - top) < 1; })());
      const bs = beamsOf(st), ol = bs.length ? P2.frameOutline(bs) : null, w = bs.length ? Math.max(...bs.map(b => b.w)) : 0;
      // the frame's outline: the edge beams' outer faces (the eaves are measured from there)
      const frame = ol ? P2.offset(ol, w / 2, true) : null;
      if (slab) { const r = slab.recipe && slab.recipe.type === "slab" ? slab.recipe : slab.wasSized; outline = frame || r.params.outline.map(q => worldXY(slab, q)); base = slab; }
      else if (ol) {
        // the roof slab, cast with the top storey's beams (to their inner faces)
        const up = storeysUp().find(x => (x.elevation || 0) > levelOf(st) + 1);
        const rs = slabObject(P2.offset(ol, -w / 2, true), up || st, SLAB_T); rs.pos[2] = r4(top - SLAB_T); rs.name = SC.uniqueName(scene.objects, t("roof_slab"));
        scene.objects.push(rs); outline = frame; base = rs;
      }
    }
    if (!outline) {
      // no frame: the old way, on the walls (told); on bare columns, round their outer faces at the storey's top
      const pts = [];
      if (!objs.length && framed) { for (const c of columnOutlines(framed.id)) pts.push(...c.map(q => [q[0], q[1], 0])); top = levelOf(framed) + heightOf(framed); }
      if (!objs.length && pts.length < 3) return "need_roof";
      for (const o of objs) { const Mw = SC.matrixOf(o), p = o.recipe.params; const loop = o.recipe.type === "wall" ? (R.wallFootprint(p)[0] || []) : p.outline || []; for (const [x, y] of loop) pts.push(V([x, y, 0]).applyMatrix4(Mw).toArray()); }
      if (pts.length < 3) return "need_roof";
      if (objs.length) top = M.maxOf(objs.flatMap(o => worldV(o.id).map(q => q[2])));
      if (objs.length === 1) outline = pts.map(q => [q[0], q[1]]);
      // walls drawn one by one that close a ring: along their outer faces (an L stays an L)
      else if (objs.every(o => o.recipe.type === "wall")) {
        const ws = objs.map(wallPlan), ol = P2.outlineOf(ws.map(w => ({ pts: w.o.recipe.params.path.map(q => worldXY(w.o, q)), closed: w.closed })), Math.max(...ws.map(w => w.left + w.right)));
        if (ol) outline = P2.offset(ol, Math.max(...ws.map(w => (w.left + w.right) / 2)), true);
      }
      if (!outline) { const b = M.bounds(pts); outline = [[b.lo[0], b.lo[1]], [b.hi[0], b.lo[1]], [b.hi[0], b.hi[1]], [b.lo[0], b.hi[1]]]; }
      noFrame = true;
    }
    const b = M.bounds(outline.map(q => [q[0], q[1], 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, top].map(r4);
    // 18 deg (33 %, a tiled roof in Turkey), 50 cm eaves
    const recipe = { type: "roof", params: { outline: outline.map(q => [r4(q[0] - c[0]), r4(q[1] - c[1])]), pitch: 18, form: "hip", overhang: 50, thickness: 20, parapet: 0 } };
    // slopes need a house with square corners (or none that turns in): over any other a flat roof, and it is said
    const fits = R.roofFits(recipe.params); if (!fits) Object.assign(recipe.params, { form: "flat", parapet: 60 });
    const o = { id: SC.newId(), name: SC.uniqueName(scene.objects, KINDS.roof[opts.ui === "en" ? "en" : "tr"]), kind: "roof", color: "#b8665a", pos: c, rot: [0, 0, 0], mesh: R.make(recipe), type: SC.newId("t"), parent: (base && base.parent) || (st ? st.id : home()), made: "", recipe };
    scene.objects.push(o);
    roofMembers(o);
    mode = "object"; emit("mode", mode);
    sel = [{ id: o.id }];
    rebuildAll(); commit(before); emit("select", sel);
    return !fits ? "roof_skew" : !noFrame ? "" : st && beamsOf(st).length ? "roof_open_frame" : "roof_no_frame";
  }
  // walls that meet: their ends trimmed or carried on so that their solids join cleanly (L and T),
  // storey by storey; the drawn path stays as drawn (joined is what is shown) -> true if any changed
  function updateJoins() {
    const groups = new Map();
    for (const o of scene.objects) if (o.kind === "wall" && R.isSized(o.recipe) && !o.recipe.params.closed) {
      const k = (SC.storeyOf(scene, o) || {}).id || "";
      (groups.get(k) || groups.set(k, []).get(k)).push(o);
    }
    let changed = false;
    for (const walls of groups.values()) {
      const all = scene.objects.filter(o => o.kind === "wall" && R.isSized(o.recipe) && ((SC.storeyOf(scene, o) || {}).id || "") === ((SC.storeyOf(scene, walls[0]) || {}).id || ""));
      const toW = (o) => { const Mw = SC.matrixOf(o); return (p) => { const q = V([p[0], p[1], 0]).applyMatrix4(Mw); return [q.x, q.y]; }; };
      const toL = (o) => { const Mi = SC.matrixOf(o).invert(); return (p) => { const q = V([p[0], p[1], 0]).applyMatrix4(Mi); return [r4(q.x), r4(q.y)]; }; };
      let res;
      try { res = R.trimJoins(all.map(o => ({ path: o.recipe.params.path.map(toW(o)), closed: !!o.recipe.params.closed, thickness: o.recipe.params.thickness, justify: o.recipe.params.justify }))); } catch { continue; }
      // an infill wall between columns stops at their faces (an end inside a column comes back to it)
      const cols = columnOutlines((SC.storeyOf(scene, walls[0]) || {}).id || "", true);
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
        // drawn at once; a wall with openings when they are cut again (else it would blink shut meanwhile)
        if (!scene.objects.some(g => g.host === o.id && g.void)) build(o);
        changed = true;
      });
    }
    return changed;
  }
  // the columns of a storey from above (world x, y): their outlines
  function columnOutlines(storeyId, hiddenToo) {
    const out = [];
    for (const o of scene.objects) {
      if (o.kind !== "column" || (!hiddenToo && hiddenOf(o)) || ((SC.storeyOf(scene, o) || {}).id || "") !== storeyId) continue;
      const p = (o.recipe && o.recipe.params) || {}, w = p.width || 30, d = p.round ? w : p.depth || 30, Mw = SC.matrixOf(o);
      const ring = p.round ? Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * w / 2, Math.sin(i * Math.PI / 8) * w / 2]) : [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
      out.push(ring.map(([x, y]) => { const v = V([x, y, 0]).applyMatrix4(Mw); return [v.x, v.y]; }));
    }
    return out;
  }
  // How large a window or a door may be where it is in its wall: under the wall's top (the beam), between its ends.
  // it as it is: o; as it would be: params, with a sill that moves it -> "" or what to tell the reader
  function openingRefused(o, params) {
    const h = objById(o.host), p = L.paramsOf(o.recipe.type, { ...o.recipe.params, ...params });
    if (!h || h.kind !== "wall" || !R.isSized(h.recipe) || !(h.recipe.params.height > 0)) return "";
    const bottom = params.sill != null ? floorOf(h) + windowFloor(o, h) + params.sill : o.pos[2], room = floorOf(h) + h.recipe.params.height - bottom;
    if (("height" in params || "sill" in params) && p.height > room + 0.5) return ("height" in params ? t("open_tall") : t("open_high")).replace("{m}", len(Math.max(0, "height" in params ? room : params.sill + room - p.height)));
    if (!("width" in params)) return "";
    const W = wallPlan(h), q = [o.pos[0], o.pos[1]], n = W.path.length; let best = null;
    for (let i = 0; i < (W.closed ? n : n - 1); i++) { const a = W.path[i], b = W.path[(i + 1) % n], d = P2.pointSegDist(q, a, b); if (!best || d < best.d) best = { d, w: 2 * Math.min(Math.hypot(q[0] - a[0], q[1] - a[1]), Math.hypot(q[0] - b[0], q[1] - b[1])) }; }
    return best && p.width > best.w + 0.5 ? t("open_wide").replace("{m}", len(best.w)) : "";
  }
  // new sizes for an item: scope "all": all its twins (the same type) change; "one": this one alone
  function setItemParams(id, params, scope) {
    const one = objById(id);
    if (!one || !one.recipe || lockedNo(id)) return;
    // an opening larger than its wall leaves room for is refused, with the size that fits
    if (one.kind === "window" || one.kind === "door") {
      const list = Array.isArray(scope) ? scope.map(objById).filter(Boolean) : scope === "one" || params.sill != null ? [one] : scene.objects.filter(o => o.recipe && o.type === one.type && o.recipe.type === one.recipe.type);
      const no = list.map(o => openingRefused(o, params)).find(Boolean); if (no) { emit("notice", no); emit("select", sel); return; }
    }
    // a sill is this window's own height over its finished floor: it moves the window, its twins stay
    if (params.sill != null && Object.keys(params).length === 1) {
      const before = snapshot(), h = objById(one.host), dz = r4((h ? floorOf(h) + windowFloor(one, h) : one.pos[2] - (one.recipe.params.sill || 0)) + params.sill - one.pos[2]);
      for (const x of SC.withAll(scene, [one.id])) x.pos = [x.pos[0], x.pos[1], r4(x.pos[2] + dz)];
      one.recipe.params.sill = params.sill;
      sel = [{ id }];
      rebuildAll(); commit(before); emit("select", sel);
      return;
    }
    // (scope a list: these alone, each keeping what else it is; those that were twins stay twins of each other)
    const before = snapshot(), some = Array.isArray(scope), merged = { ...one.recipe.params, ...params };
    const targets = some ? scope.map(objById).filter(o => o && o.recipe && o.recipe.type === one.recipe.type && !isLocked(o)) : scope === "one" ? [one] : scene.objects.filter(o => o.recipe && o.type === one.type);
    const key = "lib:" + L.keyOf(one.recipe.type, merged) + (scope === "one" ? ":" + SC.newId("s") : "");
    for (const it of targets) {
      if (some && params.sill != null) { const h = objById(it.host), dz = r4((h ? floorOf(h) + windowFloor(it, h) : it.pos[2] - (it.recipe.params.sill || 0)) + params.sill - it.pos[2]); it.pos = [it.pos[0], it.pos[1], r4(it.pos[2] + dz)]; }
      if (some) { const np = { ...it.recipe.params, ...params }; remakeItem(it, np, "lib:" + L.keyOf(it.recipe.type, np) + ((it.type || "").match(/:s[a-z0-9]+$/i) || [""])[0]); continue; }
      // (where each window stands is its own)
      remakeItem(it, it === one || it.kind !== "window" ? merged : { ...merged, sill: it.recipe.params.sill, floor: it.recipe.params.floor || 0 }, key);
    }
    sel = [{ id }];
    rebuildAll(); commit(before); emit("select", sel);
  }
  // a library item made again from new sizes: its parts replaced (their colours kept), the same id. Its formulas
  // (attrs.js) give the sizes they drive first: the twins, which share them, come out the same type again
  function remakeItem(it, merged, key) {
    if (it.attrs && it.attrs.drive) {
      const got = A.solve({ ...it, recipe: { type: it.recipe.type, params: L.paramsOf(it.recipe.type, merged) } }).params;
      if (Object.keys(got).length) { merged = { ...merged, ...got }; key = "lib:" + L.keyOf(it.recipe.type, merged) + ((key || "").match(/:s[a-z0-9]+$/i) || [""])[0]; }
    }
    const oldParts = SC.descendants(scene, it.id), old = oldParts.map(o => o.id);
    const colours = new Map(oldParts.filter(o => o.part).map(o => [o.part, o.color]));
    scene.objects = scene.objects.filter(o => !old.includes(o.id));
    const made = itemObjects(it.recipe.type, merged, it.pos, it.rot[2], key, it.id);
    for (const x of made.slice(1)) if (colours.has(x.part)) x.color = colours.get(x.part);
    Object.assign(it, { type: key, recipe: made[0].recipe, ...(made[0].void ? { void: { ...made[0].void, depth: it.void ? it.void.depth : made[0].void.depth } } : {}) });
    for (const x of made.slice(1)) x.parent = it.id;
    scene.objects.push(...made.slice(1));
  }

  // ---------- attributes (attrs.js): a group's own named values and formulas ----------
  // a plain group's measured size in its own frame (cm): what its formulas read as width, depth, height
  function measuredOf(o) {
    const pts = SC.pointsOf(scene, o);
    if (!pts.length) return { width: 0, depth: 0, height: 0 };
    const Mi = SC.matrixOf(o).invert(), v = new THREE.Vector3(), loc = pts.map(p => v.set(p[0], p[1], p[2]).applyMatrix4(Mi).toArray()), b = M.bounds(loc);
    return { width: r4(b.hi[0] - b.lo[0]), depth: r4(b.hi[1] - b.lo[1]), height: r4(b.hi[2] - b.lo[2]) };
  }
  // the attributes and formulas worked out for o, as the panel shows them
  const attrsNow = (o) => A.solve(o, o.recipe ? {} : measuredOf(o));
  // o's attributes replaced (null: none), on o and its twins (they share them, as they share their sizes), one step.
  // A library item whose formulas now give other sizes is made again from them -> true when it was done
  function setAttrs(id, attrs) {
    const one = objById(id);
    if (!one || lockedNo(id) || !(KINDS[one.kind].container || (one.recipe && !R.isSized(one.recipe)))) return false;
    const before = snapshot(), list = one.type ? scene.objects.filter(o => o.type === one.type && o.kind === one.kind && !isLocked(o)) : [one];
    for (const o of list) {
      if (attrs) o.attrs = attrs; else delete o.attrs;
      if (o.recipe && !R.isSized(o.recipe) && Object.keys(A.solve(o).params).length) remakeItem(o, { ...o.recipe.params }, o.type);
    }
    sel = [{ id }];
    rebuildAll(); commit(before); emit("select", sel);
    return true;
  }
  // a library item with formulas, scaled: its sizes are read from its new shape and its parts made again from them
  // (so the shelves follow the height it was scaled to); an item without formulas keeps its scaled parts as before
  function followScale() {
    for (const o of [...new Set(sel.map(x => x.id))].map(objById).filter(Boolean)) {
      if (!o.attrs || !o.recipe || R.isSized(o.recipe) || !L.ITEMS[o.recipe.type]) continue;
      const m = measuredOf(o), p = o.recipe.params, np = { ...p };
      for (const k of ["width", "depth", "height"]) if (typeof p[k] === "number" && m[k] > 0.5) np[k] = m[k];
      remakeItem(o, np, "lib:" + L.keyOf(o.recipe.type, np) + ((o.type || "").match(/:s[a-z0-9]+$/i) || [""])[0]);
    }
    rebuildAll();
  }

  // the selection scaled by f (along axis [x, y, z] only, or every way) about the foot of its middle, one step: what
  // the Scale tool does with a typed value, without picking its points (a check page, the value box)
  function scaleBy(f, axis = null) {
    if (mode !== "object" || !sel.length || !(f > 0) || sel.some(x => lockedNo(x.id))) return false;
    const objs = selAll(), pts = selectedWorldPoints();
    if (!objs.length || !pts.length) return false;
    const b = M.bounds(pts), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, b.lo[2]], before = snapshot();
    applyDelta(objs.map(SC.cloneObject), scaleAbout(c, f, axis), true);
    endDelta(before, true);
    return true;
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
  // the view rendered W x H pixels large, on white, without the marks of working: [data URL, is it to scale]
  function paperShot(W, H, scale, dpi, jpeg) {
    const keep = { w: el.clientWidth, h: el.clientHeight, ratio: renderer.getPixelRatio(), half: ortho.userData.half, zoom: ortho.zoom, aspect: persp.aspect };
    const prev = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), signs = planSym.material.color.getHex();
    // (a graphics card has its largest picture: a smaller one is drawn then, and stretched on the paper)
    const f = Math.min(1, Math.min(8192, renderer.capabilities.maxTextureSize) / Math.max(W, H));
    // the construction drawing (flat outlines on the ground, lines), the plot, and all that marks the work are not part
    // of the sheet; a plan's own signs (doors' swings, what hangs over the cut) are
    const drawn = scene.objects.filter(o => o.curve || o.kind === "parcel" || (o.kind === "shape" && flatMesh(o.mesh))).map(o => items.get(o.id)).filter(Boolean).map(it => it.group);
    const off = [...drawn, grid, axes, pivot, tc.getHelper(), ...overlay.children.filter(o => o !== planSym && o !== planAbove && o !== planHalo)].filter(o => o && o.visible);
    let scaled = false;
    try {
      renderer.setPixelRatio(1); renderer.setSize(Math.round(W * f), Math.round(H * f), false);
      if (camera === ortho) {
        // 1:scale: the paper's height (in cm on the ground) is its height in mm times the scale / 10
        const halfCm = (H / dpi * 25.4) * scale / 10 / 2;
        ortho.left = -halfCm * W / H; ortho.right = halfCm * W / H; ortho.top = halfCm; ortho.bottom = -halfCm; ortho.zoom = 1; ortho.updateProjectionMatrix();
        scaled = true;
      } else { persp.aspect = W / H; persp.updateProjectionMatrix(); }
      renderer.setClearColor(0xffffff, 1);
      for (const o of off) o.visible = false;
      onPaper = true; if (capsLight) drawCaps();
      for (const l of [planSym, planAbove]) l.material.color.set(0x1d2433);
      renderer.render(world, camera);
      return [renderer.domElement.toDataURL(jpeg ? "image/jpeg" : "image/png", 0.92), scaled];
    } finally {
      for (const o of off) o.visible = true;
      onPaper = false; if (darkGround()) drawCaps();
      for (const l of [planSym, planAbove]) l.material.color.set(signs);
      renderer.setClearColor(prev, prevA);
      renderer.setPixelRatio(keep.ratio); renderer.setSize(keep.w, keep.h, false);
      ortho.userData.half = keep.half; ortho.zoom = keep.zoom; fitOrtho(); persp.aspect = keep.aspect; persp.updateProjectionMatrix();
    }
  }
  // paper: A4 ... A1 (landscape); scale: 50, 100, 200, 500 (1:scale; only for orthographic views). The building alone:
  // no selection, nothing faded because the reader is inside a storey, no plot lines, no filter; all back afterwards.
  // view: a saved view it is taken from (its own filter stays); bare [w, h] mm: the picture alone, as a data URL (sheets.js)
  async function exportSheet({ paper = "A3", scale = 100, dpi = 150, title = "", view = null, bare = null } = {}) {
    const mm = bare || PAPERS[paper] || PAPERS.A3, px = mm.map(x => Math.round(x / 25.4 * dpi)), titleH = bare ? 0 : Math.round(14 / 25.4 * dpi);
    const back = view && api.captureView ? api.captureView() : null, filter = !view?.filter && api.viewFilter ? api.viewFilter : null, wasIn = inside;
    let shot, scaled = false, H = px[1] - titleH;
    try {
      if (back) api.applyView(view);
      if (filter) api.setViewFilter(null);
      if (inside) { inside = ""; applyDim(); }
      [shot, scaled] = paperShot(px[0], H, scale, dpi, !!bare);
    } finally {
      if (back) api.applyView(back);
      if (filter) api.setViewFilter(filter);
      if (inside !== wasIn) { inside = wasIn; applyDim(); }
      invalidate();
    }
    if (bare) return shot;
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
  // the hint of the tool in hand (what is being placed has its own)
  const toolHint = () => (tool === "place" && placing ? (placing.type === "door" ? "place_door" : placing.type === "stairs" ? "place_stairs" : placingOpening() ? "place_wall" : "place") : tool);
  // ---------- views ----------
  const VIEWS = { top: [0, -1e-4, 1], front: [0, -1, 0], right: [1, 0, 0] };
  // the four elevations, by where north is (a north elevation looks at the north face); the plain
  // views come last, so that with north up "front" keeps its name
  function viewDirs() {
    const a = ((scene && scene.north) || 0) * Math.PI / 180, N = [Math.sin(a), Math.cos(a), 0], E = [Math.cos(a), -Math.sin(a), 0];
    return { elev_N: N, elev_S: M.mul(N, -1), elev_E: E, elev_W: M.mul(E, -1), ...VIEWS, ...(section && !secAxisOf(section.n) ? { section: section.n } : {}) };
  }
  // the half angle the view sees, the narrower of up-down and side to side
  function halfAngle() {
    const v = (persp.fov / 2) * Math.PI / 180;
    return Math.min(v, Math.atan(Math.tan(v) * persp.aspect));
  }
  const orthoHalf = (r) => (r * 1.25) / Math.min(1, persp.aspect);
  // an empty page (metres, nothing but the person for scale): 12 x 10 m to draw in, 20 x 15 m in plan, the
  // person at one side of it
  const blankPage = () => U.unitOf(scene.unit) === "m" && scene.objects.length > 0 && scene.objects.every(MK.isScale);
  function sceneSphere(flat) {
    if (blankPage()) return flat ? { c: [700, 500, 0], r: 600, lo: 0 } : { c: canvas.clientWidth < canvas.clientHeight ? [60, 20, 60] : [380, 330, 40], r: 480, lo: 0 };   // (a phone is too narrow for a side)
    const b = sceneBox();
    const min = { mm: 2.5, cm: 2.5, m: 150 }[U.unitOf(scene.unit)];
    if (!b) { const r0 = { mm: 4, cm: 4, m: 700 }[U.unitOf(scene.unit)]; return { c: [0, 0, min / 4], r: r0, lo: 0 }; }
    const c = M.mul(M.add(b.lo, b.hi), 0.5);
    return { c, r: Math.max(min, M.len(M.sub(b.hi, b.lo)) / 2), lo: b.lo[2] };
  }
  function setView(name) {
    planLock = name === "plan" || name === "top"; applyNav(); emit("status", { hint: toolHint() });
    // a plan: seen from above, cut at 1,2 m over the floor of the storey the reader is in
    if (name === "plan") {
      const cut = planCut ? cutBefore : section && { n: section.n.slice(), p: section.p.slice() };
      planCut = false; setView("top"); planLock = true; applyNav(); planCut = true; planBase = baseZ(); setSection([0, 0, 1], [0, 0, planBase + 120]); cutBefore = cut; applyDim(); scene.view = { ...(scene.view || {}), name: "plan" };
      // (the plan is of the building: it fills the view, the site is the second F)
      fitBuilding(); framed = null; emit("view", "plan"); return;
    }
    scene.view = { ...(scene.view || {}), name: name === "perspective" ? "persp" : name };
    // leaving the plan: its cut goes with it, and the cut made with the section tool comes back
    if (planCut) { const cut = cutBefore; planCut = false; if (cut) setSection(cut.n, cut.p); else setSection(null); cutBefore = null; applyDim(); }
    const { c, r } = sceneSphere(name !== "persp" && name !== "perspective");
    if (name === "persp" || name === "perspective") {
      const dir = M.norm([0.62, -0.82, 0.55]), dist = r / Math.sin(halfAngle()) * 1.45, back = camera === ortho && lastPersp;
      switchCamera(persp);
      persp.position.set(...(back ? back.p : M.add(c, M.mul(dir, dist))));
      if (back) c.splice(0, 3, ...back.t);
      perspSeen = true;
    } else {
      if (camera === persp && perspSeen) lastPersp = { p: persp.position.toArray(), t: controls.target.toArray() };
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
  // What is looked at and how, as one record (views.js keeps them in scene.doc.views; lengths in cm). A plan and an
  // elevation are kept by their name: their camera alone would come back as a tilted perspective.
  function captureView() {
    const cut = planCut ? cutBefore : section, st = storeyHere(), flat = camera === ortho;
    return { view: planCut ? "plan" : !flat ? "persp" : planLock ? "top" : viewNow,
      cam: { type: flat ? "ortho" : "persp", pos: camera.position.toArray().map(r4), target: controls.target.toArray().map(r4), ...(flat ? { half: r4((ortho.userData.half || 6) / ortho.zoom) } : {}) },
      section: cut ? { n: cut.n.slice(), p: cut.p.slice() } : null, ...(planCut && section ? { cutZ: section.p[2] } : {}),
      wallView, maquette, phase, storey: st ? st.id : "", filter: viewFilter ? structuredClone(viewFilter) : null };
  }
  // back to it. A storey, a phase or a thing that has gone since is passed over
  function applyView(v) {
    if (!v || typeof v !== "object") return;
    cancel();
    const p3 = (q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite), c = v.cam || {};
    setPhase(Number(v.phase) || 99); setWallView(v.wallView); if (maquette !== !!v.maquette) setMaquette(!!v.maquette);
    const st = objById(v.storey); if ((st ? st.id : "") !== inside) enter(st && st.kind === "storey" ? st.id : "");
    // (what has gone since is left out; a filter with nothing left of it does not empty the view)
    { const f = v.filter || {}, in_ = (l, ok) => (Array.isArray(l) ? l.filter(ok) : null); setViewFilter({ cats: in_(f.cats, c => CATS[c]), storeys: in_(f.storeys, x => x === "" || objById(x)), ids: in_(f.ids, objById) }); }
    // (a plan is left first: its own cut goes, and the reader's is set after it)
    if (planCut) setView("persp");
    const cut = v.section; setSection(cut && p3(cut.n) && p3(cut.p) ? cut.n : null, cut && cut.p);
    const name = v.view === "plan" || v.view === "persp" || viewDirs()[v.view] ? v.view : c.type === "ortho" ? "top" : "persp";
    setView(name);
    if (name === "plan" && Number.isFinite(v.cutZ)) setSection([0, 0, 1], [0, 0, v.cutZ]);
    if (p3(c.pos) && p3(c.target) && (camera === ortho) === (c.type === "ortho")) {
      if (camera === ortho) { ortho.userData.half = c.half > 0 ? c.half : ortho.userData.half; ortho.zoom = 1; fitOrtho(); }
      controls.target.set(...c.target); camera.position.set(...c.pos); camera.lookAt(controls.target); controls.update(); followView();
    }
    invalidate();
  }
  // the frame key: the selection; pressed again with the view still there, all that is shown
  // Hepsini sığdır (F): the building first (all but the ground, the plot, the plants and the site's things), the whole
  // site at the second press, the selection (if any) at the third; again from the building after that. A press after
  // the camera moved starts from the building again. With a view filter on, what it lets through.
  let framed = null, frameStage = 0;
  const PLAN_TOP = 90;   // px: the plan's view bar and storey chips
  function buildingIds() {
    const k = classify(scene);
    return scene.objects.filter(o => o.mesh.v.length && shown(o) && !["terrain", "parcel", "plant", "guide", "underlay"].includes(o.kind) && !["site", "drawing"].includes(k.get(o.id)?.cat)).map(o => o.id);
  }
  // the building framed (its box fills a plan, with a margin: a sphere round it would leave it small) -> false: no building
  function fitBuilding() {
    const pts = buildingIds().flatMap(id => worldV(id)); if (!pts.length) return false;
    if ((planLock || viewNow === "top") && !camera.isPerspectiveCamera) {
      // (a plan leaves its top strip to the view bar and the storey chips over it: the building fits under them)
      // (and its grid lines' bubbles, at their ends past the building)
      const ends = planLock ? (scene.guides || []).filter(g => g.name && g.end).flatMap(g => [[g.p[0], g.p[1], pts[0][2]], [g.end[0], g.end[1], pts[0][2]]]) : [];
      const b = M.bounds(pts.concat(ends)), w = el.clientWidth || 1, h = el.clientHeight || 1, dir = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
      const top = planLock ? Math.min(PLAN_TOP, h * 0.2) : 0, hh = Math.max(1, h - top), half = Math.max(50, (b.hi[1] - b.lo[1]) / 2, (b.hi[0] - b.lo[0]) / 2 * hh / w) * 1.14;
      ortho.userData.half = half * h / hh; ortho.zoom = 1; fitOrtho();
      controls.target.set((b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, controls.target.z);
      camera.position.copy(controls.target).addScaledVector(dir, M.len(M.sub(b.hi, b.lo)) * 2 + 10); controls.update();
      if (top) { const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(top / 2 * (2 * ortho.userData.half / h)); controls.target.add(up); camera.position.add(up); controls.update(); }
      followView(); invalidate();
    } else { const keep = sel; sel = []; framePts(pts, 0.5); sel = keep; }
    return true;
  }
  const frameKey = () => sel.map(s => s.id).join() + camera.position.toArray().map(x => Math.round(x * 10)).join();
  function frameNext() {
    const at = frameKey, keep = sel;
    frameStage = framed === at() ? frameStage + 1 : 0;
    const stages = ["building", "site", ...(keep.length ? ["sel"] : [])], stage = stages[frameStage % stages.length];
    if (stage === "building") { if (!fitBuilding()) { sel = []; frameAll(); sel = keep; } }
    else if (stage === "site") {
      sel = viewFilter ? scene.objects.filter(o => o.mesh.v.length && shown(o)).map(o => ({ id: o.id })) : [];
      frameAll(); sel = keep;
    } else frameAll();
    framed = at();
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
    framePts(pts, 0.5, onlyIfOut);
  }
  // (least: the radius framed at least, so that a door is seen with the room round it)
  function framePts(pts, least, onlyIfOut, from) {
    if (!pts.length) return;
    const page = !sel.length && blankPage() && sceneSphere(!camera.isPerspectiveCamera), b = M.bounds(pts), c = page ? page.c : M.mul(M.add(b.lo, b.hi), 0.5), r = page ? page.r : Math.max(least, M.len(M.sub(b.hi, b.lo)) / 2);
    if (onlyIfOut) {
      const all = sceneSphere(), v = V(all.c).project(camera);
      if (Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && camera.position.distanceTo(V(all.c)) > all.r * 1.5) return;
    }
    const dir = from ? V(from).normalize() : new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
    controls.target.set(...c);
    if (camera.isPerspectiveCamera) camera.position.copy(controls.target).addScaledVector(dir, r / Math.sin(halfAngle()) * 1.15);
    else { ortho.userData.half = orthoHalf(r); ortho.zoom = 1; fitOrtho(); camera.position.copy(controls.target).addScaledVector(dir, r * 4 + 10); }
    controls.update();
    invalidate();
  }

  // things a list names, shown (see the API: showThings) -> were any of them hidden?
  let through = false;
  on("select", () => { if (through) { through = false; objEdges.material.depthTest = true; invalidate(); } });
  // where to look from at a thing in a facade that faces away from the eye (else null: from where it is looked
  // at now): its outer side, a little to the side and from above
  function outerSide(o) {
    const w = o.kind === "wall" ? o : objById(o.host); if (!w || w.kind !== "wall") return null;
    const st = (SC.storeyOf(scene, w) || {}).id, B = M.bounds(scene.objects.filter(x => x.kind === "wall" && (SC.storeyOf(scene, x) || {}).id === st).flatMap(x => worldV(x.id))), b = M.bounds(worldV(w.id)), k = b.hi[0] - b.lo[0] < b.hi[1] - b.lo[1] ? 0 : 1;
    const off = (b.lo[k] + b.hi[k] - B.lo[k] - B.hi[k]) / 2; if (Math.abs(off) < (B.hi[k] - B.lo[k]) * 0.35) return null;
    const eye = camera.position.clone().sub(controls.target).normalize().toArray(), out = Math.sign(off); if (eye[k] * out > 0.35) return null;
    const dir = [0, 0, 0.5]; dir[k] = out; dir[1 - k] = 0.45 * (eye[1 - k] < 0 ? -1 : 1); return dir;
  }
  function showThings(ids, covered = 0) {
    const list = ids.map(objById).filter(Boolean); if (!list.length) return false;
    const st = (o) => (o.kind === "storey" ? "" : (SC.storeyOf(scene, o) || {}).id || ""), home1 = st(list[0]), to = list.every(o => st(o) === home1) ? home1 : "";
    if (inside !== to) enter(to);
    if (phase !== 99) setPhase(99);
    // left out by the reader's filter: the filter goes
    if (passing && list.some(o => !passing.has(o.id))) setViewFilter(null);
    let back = false;
    // put out of sight by the eye: shown again (a step to undo)
    for (const o of list) for (const x of [o, ...SC.ancestors(scene, o), objById(o.host)]) if (x && x.hidden) { setHidden(x.id, false); back = true; }
    mode = "object"; emit("mode", mode); setSelection(list.map(o => ({ id: o.id })));
    const pts = selectedWorldPoints();
    // wholly on the side a section takes away: the section goes
    if (section && pts.length && pts.every(p => M.dot(M.sub(p, section.p), section.n) > 0)) setSection(null);
    framePts(pts, 350, false, camera.isPerspectiveCamera ? outerSide(list[0]) : null);
    // a sheet over the lower part of the view (covered: 0 to 1 of its height): into the middle of what is left
    if (covered > 0 && covered < 0.9) {
      const d = camera.position.distanceTo(controls.target), out = new THREE.Vector3().subVectors(camera.position, controls.target).multiplyScalar(camera.isPerspectiveCamera ? covered : 0);
      camera.position.add(out); if (!camera.isPerspectiveCamera) { ortho.zoom = 1 - covered / 2; ortho.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
      const half = camera.isPerspectiveCamera ? (d * (1 + covered)) * Math.tan((persp.fov / 2) * Math.PI / 180) : ortho.top / ortho.zoom, down = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(-half * covered);
      camera.position.add(down); controls.target.add(down); controls.update();
    }
    through = true; objEdges.material.depthTest = false; invalidate();
    return back;
  }
  // the building (its frame, walls, roof, footings) framed from a three-quarter view, south-east and from
  // above: what a timeline of its phases is watched from (a flat view turns into the perspective one: not for
  // a saved view or a section, which frameBuilding fits as they are)
  function frameForFilm() {
    const pts = scene.objects.filter(o => ["slab", "column", "beam", "foundation", "wall", "roof"].includes(o.kind) && !hiddenOf(o) && o.mesh.v.length && (o.kind !== "wall" || SC.storeyOf(scene, o))).flatMap(o => worldV(o.id));
    if (!pts.length) return frameAll();
    if (planCut || !camera.isPerspectiveCamera) setView("persp");
    const b = M.bounds(pts), c = M.mul(M.add(b.lo, b.hi), 0.5), r = Math.max(0.5, M.len(M.sub(b.hi, b.lo)) / 2), dir = V([0.62, -0.82, 0.62]).normalize();
    // (its middle a little under the view's: the timeline's bar takes the bottom of the view)
    controls.target.set(c[0], c[1], c[2] - r * 0.18); camera.position.copy(controls.target).addScaledVector(dir, r / Math.sin(halfAngle()) * 0.95);
    controls.update(); invalidate();
  }
  // what phase n adds (its pieces, as phaseOf places them), outlined and fading out over ms; ms 0: outlined and
  // held, its fading then set frame by frame (filmFrame). -> how many of its edges' points are outlined
  let flashTimer = 0;
  function flashPhase(n, ms = 1800) {
    clearInterval(flashTimer);
    const lv = phaseLv || levelsNow(), N = Math.max(1, lv.length - 1), P = n >= phaseList().length ? 2 * N + 7 : n, pos = [];
    for (const o of scene.objects) {
      const it = items.get(o.id); if (!it || !it.group.visible || hiddenOf(o) || o.kind === "room" || o.kind === "terrain" || o.kind === "plant" || isCoat(o)) continue;
      if (phaseOf(o) !== P) continue;
      const wv = worldV(o.id); for (const e of it.hard || []) pos.push(...wv[e.a], ...wv[e.b]);
      if (pos.length > 600000) break;
    }
    setSegs(flashEdges, pos); flashEdges.visible = pos.length > 0; flashEdges.material.opacity = 1; invalidate();
    if (!pos.length || ms <= 0) return pos.length;
    const t0 = performance.now();
    flashTimer = setInterval(() => { const f = (performance.now() - t0) / ms; if (f >= 1) { clearInterval(flashTimer); flashEdges.visible = false; } else flashEdges.material.opacity = 1 - f * f; invalidate(); }, 50);
    return pos.length;
  }
  // the temporary works (scaffold) seen through, so that what goes up behind them shows (a timeline)
  let siteGhost = false;
  function setSiteGhost(on) { siteGhost = !!on; applyDim(); invalidate(); }
  // ---------- a film of the phases (film.js): each frame drawn W x H into a picture of its own ----------
  // Not on the screen: it keeps its last picture meanwhile (nothing of the film flickers through the view, and
  // the canvas keeps its size). Each frame is set by its own numbers, not by a timer, so it goes on as fast in
  // a tab behind another. Everything it changes (view, camera, phase, storey, filter, section, the scaffold seen
  // through, the marks of work) comes back at filmEnd, which film.js calls in a finally.
  //   filmBegin(W, H) -> {W, H}; filmFrame({phase, angle, flash}) -> RGBA bytes, bottom row first; filmEnd()
  const FILM_BG = 0xf3f4f6;
  // the film's camera: from above at about 31 degrees, the turn ending on the view's own direction (the
  // three-quarter view from the south-east if the view is a plan or looks straight down); the distance the
  // least that keeps the building (its scaffold too) inside the frame at every angle of the turn, the bands kept
  // free (top, bottom: parts of the height, for the captions and a phone app's own buttons) left out of it,
  // the building's middle set in the middle of what is left by shifting the lens (the lines stay upright)
  function filmCamera(W, H, { top = 0, bottom = 0, turn = 0 } = {}) {
    const objs = scene.objects.filter(o => (["slab", "column", "beam", "foundation", "wall", "roof"].includes(o.kind) && (o.kind !== "wall" || SC.storeyOf(scene, o)) || o.part === "scaffold") && !hiddenOf(o) && o.mesh.v.length);
    const pts = objs.flatMap(o => worldV(o.id));
    if (!pts.length) return null;
    const b = M.bounds(pts), c = M.mul(M.add(b.lo, b.hi), 0.5);
    const lk = new THREE.Vector3().subVectors(camera.position, controls.target), flat = Math.hypot(lk.x, lk.y);
    const az = !planCut && flat > 0.2 * lk.length() ? Math.atan2(lk.y, lk.x) : Math.atan2(-0.82, 0.62), el = Math.atan2(0.62, Math.hypot(0.62, 0.82));
    const tanV = Math.tan((persp.fov / 2) * Math.PI / 180), tanH = tanV * W / H, hh = Math.max(0.3, 1 - top - bottom), m = 0.9;
    const corners = []; for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) corners.push([x - c[0], y - c[1], z - c[2]]);
    const dirAt = (a) => [Math.cos(az + a) * Math.cos(el), Math.sin(az + a) * Math.cos(el), Math.sin(el)];
    let d = 1;
    const steps = Math.max(1, Math.ceil(Math.abs(turn) / 5));
    for (let k = 0; k <= steps; k++) {
      const a = (-Math.abs(turn) * k / steps) * Math.PI / 180, w = dirAt(a), r = M.norm(M.cross([-w[0], -w[1], -w[2]], [0, 0, 1])), u = M.cross(r, [-w[0], -w[1], -w[2]]);
      for (const q of corners) { const s = M.dot(q, w); d = Math.max(d, s + Math.abs(M.dot(q, r)) / (tanH * m), s + Math.abs(M.dot(q, u)) / (tanV * hh * m)); }
    }
    const w0 = dirAt(0);
    return { t: new THREE.Vector3(...c), p: new THREE.Vector3(c[0] + w0[0] * d, c[1] + w0[1] * d, c[2] + w0[2] * d), shift: Math.round((bottom - top) * H / 2), box: b };
  }
  // the trees standing between the camera and the building, seen through (more as they cover more of it):
  // set again every frame, as the camera turns; applyDim (at the end, at a phase) sets them back
  function filmTrees(f) {
    if (!f.trees.length) return;
    const view = persp.matrixWorldInverse, toCam = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(view);
    const rect = (b) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z = 0; for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const zz of [b.lo[2], b.hi[2]]) { const v = toCam(x, y, zz), dd = Math.max(1, -v.z); x0 = Math.min(x0, v.x / dd); x1 = Math.max(x1, v.x / dd); y0 = Math.min(y0, v.y / dd); y1 = Math.max(y1, v.y / dd); } const m = toCam(...M.mul(M.add(b.lo, b.hi), 0.5)); z = -m.z; return { x0, x1, y0, y1, z }; };
    const bb = rect(f.box), r = M.len(M.sub(f.box.hi, f.box.lo)) / 2, smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    for (const t of f.trees) {
      const tr = rect(t.box), ix = Math.max(0, Math.min(tr.x1, bb.x1) - Math.max(tr.x0, bb.x0)), iy = Math.max(0, Math.min(tr.y1, bb.y1) - Math.max(tr.y0, bb.y0));
      const cover = (ix * iy) / Math.max(1e-9, (tr.x1 - tr.x0) * (tr.y1 - tr.y0)), front = smooth(0, r * 0.35, bb.z - tr.z);
      const op = 1 - 0.75 * smooth(0.04, 0.45, cover) * front;
      for (const it of t.items) {
        for (const mat of [].concat(it.mesh.material)) { const see = op < 0.995; mat.transparent = see; mat.opacity = see ? op : 1; mat.depthWrite = !see; }
        if (it.lines) it.lines.material.opacity = 0.85 * op;
      }
    }
  }
  function filmBegin(W, H, frame = {}) {
    if (filming) throw new Error("film: one at a time");
    const lim = Math.min(8192, renderer.capabilities.maxTextureSize, renderer.capabilities.maxRenderbufferSize || 8192);
    if (W > lim || H > lim) throw Object.assign(new Error("film: too large for this graphics card"), { code: "size" });
    clearInterval(flashTimer); cancel();
    const f = filming = { W, H, back: captureView(), inside, ghost: siteGhost, clear: renderer.getClearColor(new THREE.Color()), clearA: renderer.getClearAlpha(), hidden: [], phase: -1, base: null, trees: [], buf: new Uint8Array(W * H * 4),
      rt: new THREE.WebGLRenderTarget(W, H, { samples: Math.min(4, renderer.capabilities.maxSamples || 0), colorSpace: THREE.SRGBColorSpace }) };
    try {
      // (the view's direction, before a plan or a flat view turns into the perspective one)
      const cam = filmCamera(W, H, frame);
      // the whole building: no storey entered, no filter, no cut; the scaffold seen through
      if (viewFilter) setViewFilter(null);
      if (inside) inside = "";
      if (section && !planCut) setSection(null);
      siteGhost = true; applyDim();
      if (planCut || !camera.isPerspectiveCamera) setView("persp");
      persp.aspect = W / H;
      if (cam) { f.base = cam; persp.setViewOffset(W, H, 0, cam.shift, W, H); }
      else { frameForFilm(); f.base = { p: persp.position.clone(), t: controls.target.clone(), box: null }; }
      persp.updateProjectionMatrix();
      // the trees (a plant and its parts), each with its box
      if (cam) for (const o of scene.objects.filter(x => x.kind === "plant" && !hiddenOf(x))) {
        const parts = SC.withAll(scene, [o.id]), its = parts.map(x => items.get(x.id)).filter(Boolean), pts = parts.flatMap(x => worldV(x.id));
        if (its.length && pts.length) f.trees.push({ items: its, box: M.bounds(pts) });
      }
      f.box = cam && cam.box;
      // what marks the work is not in it (as on a sheet): the grid, the axes, the gizmo, the selection, the guides, a construction drawing
      const drawn = scene.objects.filter(o => o.curve || o.kind === "parcel" || (o.kind === "shape" && flatMesh(o.mesh))).map(o => items.get(o.id)).filter(Boolean).map(it => it.group);
      f.hidden = [...drawn, grid, axes, pivot, tc.getHelper(), ...overlay.children.filter(o => o !== planSym && o !== planAbove && o !== planHalo && o !== flashEdges)].filter(o => o && o.visible);
      for (const o of f.hidden) o.visible = false;
      flashEdges.visible = false;
      return { W, H };
    } catch (e) { filmEnd(); throw e; }
  }
  // one frame: phase n (the last one is the finished building), the camera turned angle degrees round the building
  // from where it ends (0: the view's own direction; the turn comes to it from negative angles), what the phase
  // added outlined at opacity flash (0..1). under: the phase going, drawn under the one coming in (a cross-fade):
  // it keeps the sun's shadows of the one coming in, which are drawn again only when that one changes (not twice a frame)
  function filmFrame({ phase: n = 99, angle = 0, flash = 0, under = false } = {}) {
    const f = filming; if (!f) throw new Error("film: not begun");
    if (n !== f.phase) { setPhase(n); f.lit = flashPhase(n, 0); f.phase = n; }
    if (under || f.shadowOf === n) shadowStale = false; else { shadowStale = true; f.shadowOf = n; }
    flashEdges.visible = !!f.lit && flash > 0.004; flashEdges.material.opacity = Math.min(1, Math.max(0, flash));
    const a = (angle * Math.PI) / 180, t = f.base.t, p = f.base.p, dx = p.x - t.x, dy = p.y - t.y;
    persp.position.set(t.x + dx * Math.cos(a) - dy * Math.sin(a), t.y + dx * Math.sin(a) + dy * Math.cos(a), p.z);
    persp.aspect = f.W / f.H; persp.lookAt(t); controls.target.copy(t); persp.updateMatrixWorld();
    if (f.box) filmTrees(f);
    // (the lines as thick as on a 1080-pixel screen, in a 4K film too)
    const k = Math.max(1, Math.min(f.W, f.H) / 1080);
    readyToDraw(f.W / k, f.H / k);
    renderer.setRenderTarget(f.rt); renderer.setClearColor(FILM_BG, 1);
    try { renderer.render(world, persp); renderer.readRenderTargetPixels(f.rt, 0, 0, f.W, f.H, f.buf); }
    finally { renderer.setRenderTarget(null); renderer.setClearColor(f.clear, f.clearA); }
    return f.buf;
  }
  function filmEnd() {
    const f = filming; if (!f) return;
    filming = null;
    try {
      for (const o of f.hidden) o.visible = true;
      flashEdges.visible = false; flashEdges.material.opacity = 1;
      siteGhost = f.ghost; inside = f.inside;
      persp.clearViewOffset();
      if (f.resized) resize();
      persp.aspect = (el.clientWidth || 1) / (el.clientHeight || 1); persp.updateProjectionMatrix();
      // (the storey entered is given back as it was, not as the storey it lies in: applyView would enter that one)
      applyView({ ...f.back, storey: f.inside });
      applyDim();
    } finally { f.rt.dispose(); invalidate(); }
  }
  // the camera turned round the point it looks at, about the upright, by deg (a timeline's slow turn)
  function orbitBy(deg) {
    const a = (deg * Math.PI) / 180, t = controls.target, p = camera.position, dx = p.x - t.x, dy = p.y - t.y;
    p.x = t.x + dx * Math.cos(a) - dy * Math.sin(a); p.y = t.y + dx * Math.sin(a) + dy * Math.cos(a);
    controls.update(); invalidate();
  }

  // ---------- keys a page gives the editor (ui.js maps letters) ----------
  function key(e) {
    if (e.key === "Escape") {
      if (cancel()) return true;
      // the tool goes before the storey: a wall drawn next would land outside it
      if (tool !== "select") { api.setTool("select"); return true; }
      if (sel.length) { setSelection([]); return true; }
      if (api.wholeOnly && mode !== "object") { api.setTool("select"); return true; }
      if (inside) { const p = objById(inside); enter(p && p.kind !== "storey" ? p.parent : p ? p.parent : ""); return true; }
      return false;
    }
    if (e.key === "Alt") { altDown = e.type === "keydown"; applySnapToGizmo(); return false; }
    // the section tool with a cut: up / down (Page: ten steps) move it
    if (tool === "section" && section && e.type === "keydown" && ["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(e.key)) { nudgeSection((e.key.endsWith("Up") ? 1 : -1) * (e.key.startsWith("Page") ? 10 : 1)); return true; }
    if (e.key === "Shift") { if (!e.repeat) setLock(e.type !== "keyup"); return false; }
    // a stair being placed: the arrows turn it by 90 deg
    if (tool === "place" && placing && placing.type === "stairs" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      const at = placeAt(), now = at ? stairFit(at.c).rot : 0;
      stairTurn = ((now + (e.key === "ArrowLeft" ? 90 : -90)) % 360 + 360) % 360; placeHover(); return true;
    }
    // a piece of furniture being placed: the same arrows turn it by 90 deg
    if (e.type === "keydown" && tool === "place" && placing && !placingOpening() && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      placing.turn = (((placing.at && placing.at.rot || 0) + (e.key === "ArrowLeft" ? 90 : -90)) % 360 + 360) % 360; placeHover(); return true;
    }
    // on a plan, over several things with the Select tool: Tab goes on to the next one under the pointer
    if (e.key === "Tab" && !e.shiftKey && e.type === "keydown" && tool === "select" && planPicking() && planStack && planStack.ids.length > 1 && !down && document.activeElement === canvas) { planNext(); return true; }
    // an opening being placed: Tab measures from the other side; the arrows turn a door's hinge and swing
    if (e.type === "keydown" && placingOpening()) {
      const p = L.paramsOf(placing.type, placing.params), s = placing.at && placing.at.slot;
      if (e.key === "Tab" && !e.shiftKey && s && document.activeElement === canvas) { placing.side = s.near === "a" ? "b" : "a"; if (placing.want) placing.want = { ...placing.want, side: placing.side }; placeHover(); return true; }
      if (placing.type === "door" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { setPlaceOpts({ hinge: p.hinge === "right" ? "left" : "right" }); return true; }
      if (placing.type === "door" && (e.key === "ArrowUp" || e.key === "ArrowDown")) { setPlaceOpts({ swing: p.swing === "out" ? "in" : "out" }); return true; }
    }
    // Enter: the line or the curve ends here, open
    if (drawing && (drawing.kind === "line" || drawing.kind === "spline") && e.key === "Enter" && drawing.pts.length >= 2) { finishCurve(drawing.pts.slice(), false, drawing.kind === "line" ? "poly" : "smooth"); return true; }
    if (drawing && e.key === "Backspace" && (drawing.kind === "line" || drawing.kind === "spline")) { if (drawing.pts.length > 1) { drawing.pts.pop(); drawing.held = null; drawMove(); } else stopDrawing(); return true; }
    if ((tool === "move" || drag?.kind === "move" || tool === "rotate" || tool === "scale") && /^[xyz]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) {
      axisLock = axisLock === e.key.toLowerCase() ? null : e.key.toLowerCase();
      // a turn's axis is chosen before its first direction; a scale's before its reference length
      if (xf && xf.stage === 1 && xf.kind === "rotate") xf.n = xfAxis();
      if (xf && xf.stage === 2 && xf.kind === "scale") { xf.axis = axisLock ? axisVec(axisLock) : null; const v = M.sub(xf.ref, xf.c); xf.L0 = xf.axis ? M.dot(v, xf.axis) : M.len(v); if (Math.abs(xf.L0) < 1e-6) { xf.axis = null; xf.L0 = M.len(v); } xfHover(); }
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
    // events: on(name, f(data)). change (scene), live, select, mode, tool, view, section, inside, unit, snap,
    // history, undone / redone ({what}: what the step changed, in the reader's words, "" when nothing to name), notice (a key of strings.js), status, value, scope, wallview, phase, grid, measure, axis, maquette, filter (the view's, or null);
    // doc (key): a module's data changed, by setDoc or by an undo; load: another project (load, replace, and an undo across a replace);
    // healed: a scene opened with walls that had lost their openings has them again (healHosts; no step, nothing the reader did);
    // lesson (on or off): sent by ui.js. "change" also comes without a step (a room refilled, a unit), so a
    // listener is cheap or waits for idle time, and never commits.
    on, emit, invalidate, resize, setTheme, key, undo, redo, cancel,
    get scene() { return scene; },
    get tool() { return tool; },
    get mode() { return mode; },
    get selection() { return sel; },
    get view() { return viewNow; },
    get planLock() { return planLock; },
    get dragging() { return !!drag || !!gz || !!drawing || !!marquee; },
    get drawing() { return !!drawing; },
    // the page is going: a run of walls under way ends here, as Escape ends it
    endRun() { if (drawing && drawing.make === "wall" && drawing.pts.length > 1) finishCurve(drawing.pts.slice(), false, "poly"); },
    get history() { return { undo: undoStack.length, redo: redoStack.length }; },
    get unit() { return U.unitOf(scene.unit); },
    get nav() { return nav; },
    // "x" after a copy: an array once the copy has moved, or when x does not lock an axis
    get canArray() { return live(lastCopy) && (!!lastCopy.moved || !["move", "rotate", "scale"].includes(tool)); },
    get hasCopy() { return live(lastCopy); },
    // would a number typed now be used? (else it is a shortcut)
    wantsValue() {
      if (drag || drawing || xf) return true;
      // a selection in the move, rotate and scale tools: a distance, an angle, a factor
      if ((tool === "move" || tool === "rotate" || tool === "scale") && sel.length) return true;
      if (tool === "section" || placingOpening()) return true;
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
      if (drawing) stopDrawing();
      cancel(); coatsDone();
      scene = SC.cloneScene(s);
      sel = []; lastOp = lastCopy = null; inside = ""; editScope = null;
      const kept = scene.view ? { ...scene.view } : undefined;
      if (section) setSection(null);
      planCut = perspSeen = false; lastPersp = null; scene.view = kept;
      queueMicrotask(restoreSection);
      emit("inside", inside);
      if (!keepHistory) { undoStack = []; redoStack = []; }
      step = U.toCm(U.DEFAULT_STEP[U.unitOf(scene.unit)], scene.unit);
      rebuildAll();
      // (a wall saved while it was being cut again gets its openings back; see healHosts)
      const healed = healHosts();
      if (healed) rebuildAll();
      geometrySoon();
      emit("snap", { on: snapOn, step });
      emit("unit", U.unitOf(scene.unit));
      emit("select", sel);
      // another project: seen whole and finished, not in the phase or the look the last one was left in
      if (maquette) setMaquette(false);
      if (phase !== 99) setPhase(99);
      changed();
      emit("load"); readyFades();
      // (what keeps the scene keeps it healed: session.js)
      if (healed) emit("healed", scene);
    },
    replace(s) { const before = snapshot(); book = ++books; scene = SC.cloneScene({ ...s, unit: s.unit || scene.unit }); sel = []; inside = ""; const kept = scene.view ? { ...scene.view } : undefined; if (section) setSection(null); planCut = perspSeen = false; lastPersp = null; scene.view = kept; rebuildAll(); if (healHosts()) rebuildAll(); geometrySoon(); commit(before); restoreSection(); emit("inside", inside); emit("select", sel); emit("load"); readyFades(); },
    clearSection, fitRooms, sectionInfo, setSectionPos, nudgeSection, flipSection, sectionAxis, lookAtSection,
    // the last steps of the history, as scenes (a lesson frame that is put away and back keeps them)
    historyJSON(n = 20) { return { undo: undoStack.slice(-n).map(x => SC.toJSON(x.scene)), redo: redoStack.slice(-n).map(x => SC.toJSON(x.scene)) }; },
    // the same, as the editor keeps them (no copies: they are not to be changed), and back (a reload for another
    // language, keep.js: scenes made from the record, their meshes shared as the editor's own steps share them)
    historyScenes(n = 20) { return { undo: undoStack.slice(-n).map(x => x.scene), redo: redoStack.slice(-n).map(x => x.scene) }; },
    setHistoryScenes(h) {
      if (!h) return;
      const snap = (sc) => ({ scene: sc, sel: [], mode: "object" });
      undoStack = (h.undo || []).slice(-200).map(snap); redoStack = (h.redo || []).slice(-200).map(snap);
      emit("history", { undo: undoStack.length, redo: redoStack.length });
    },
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
      xfCancel();
      if (drag || drawing) cancel();
      if (drawing) stopDrawing();
      tool = tl; lastOp = null; axisLock = null; updateSecFrame();
      tc.showX = tc.showY = tc.showZ = true;
      if (tl !== "measure" && measure) { measure = null; guide.visible = false; mlabel.hidden = true; }
      if (tl !== "measure") uscale = null;
      draft = null;
      // (a page that shows no selection modes: Select always takes whole things)
      if (tl === "select" && api.wholeOnly && mode !== "object") { mode = "object"; sel = []; emit("mode", mode); emit("select", sel); }
      if (FACE_TOOLS.has(tl) && mode === "object") { mode = "face"; sel = []; emit("mode", mode); }
      if (DRAW_TOOLS.has(tl) || tl === "pushpull" || tl === "extrude") loadGeometry();
      if (tl !== "sculpt" && tl !== "place") setSegs(sketch, []);
      if (tl !== "place" && placing) { placing = null; showGaps(null); emit("value", { text: "" }); }
      intoStorey(tl);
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
    setDoc, setData, addObjects, setGuides, setBay, splitWall, roofAgain, slabUnder, stairHits, get undoWhat() { return nextWhat(undoStack); }, get redoWhat() { return nextWhat(redoStack); },
    setKind, makeAssembly, breakApart, addStorey, wrapStorey, setHidden, flipScope, syncHosts, cutReady,
    enter, get inside() { return inside; }, get scope() { return editScope; }, topOf,
    faceFromCurves, weldCurves, sweepSelection, terrainFromSelection, stampSelection, drapeSelection, detailSelection, flipSelection,
    setItemParams, setSized, setSizeMany, setAttrs, attrsNow, scaleBy, frameForFilm, orbitBy, flashPhase, setSiteGhost, get siteGhost() { return siteGhost; }, filmBegin, filmFrame, filmEnd, get filming() { return !!filming; },
    startPlace(type, params) { if (!L.ITEMS[type]) return; placing = { type, params: { ...placeOpts[type], ...params }, byHand: !opts.embed }; if (type === "door" && !opts.embed) placing.ownWidth = "width" in placing.params; if (type === "door") AR.ready().catch(() => { }); stairTurn = null; api.setTool("place"); emit("status", { hint: toolHint() }); },
    get placing() { return placing; },
    setSection, get section() { return section; },
    roundSelection: (kind) => { lastRound = null; return roundSelection(kind, null); },
    setWallView, get wallView() { return wallView; }, get stairWidth() { return opts.embed ? 100 : stairLims().width; }, setPhase, phaseList, refreshStarterBars, get phase() { return phase; }, fromDrawing, placeItem, addRoomAt, addSlabAt, importDrawing, addUnderlay, underlayScale, placeBeams, slabOnBeams, infillWalls, placeLintels, foundations, framedGround, toggleColumnsForBars, suggestStructure, checkStructure, floorLayers, stairSupports, checkStairs, sectionFacts, showSaved, setGrid, get gridShown() { return gridShown(); }, get gridMode() { return gridMode; }, roofMembers: (id) => { const o = objById(id); const before = snapshot(); const n = roofMembers(o); rebuildAll(); commit(before); return n; }, get floorUp() { return FLOOR_UP; }, backToSized, makeTwins, setRecipeParams, roofSelection, isHidden: (o) => hiddenOf(o), setMaquette, get maquette() { return maquette; }, exportSheet, setStorey, copyStorey, copyStoreyTarget, copyToStorey, clip, paste, pickAt, floorAt, addStoreyBelow, setWallOpts, get wallOpts() { return { ...wallOpts }; }, WALL_TYPES, setNorth, clearGuides, get guideCount() { return tapeGuides().length; }, guestOffsets, setGuestOffset, get north() { return (scene && scene.north) || 0; }, get northGiven() { return !!scene && scene.north != null; },
    // a storey with all that stands in it (asked first in the panel). What stood on it comes down in the same step: over
    // the top one the roof with its members and its slab, over another the storeys above it (not over a basement: the
    // ground floor stays at the ground). The stair that led up to the top one goes with it. Said to the reader
    deleteStorey(id, sure) {
      const st = objById(id);
      if (!st || st.kind !== "storey") return;
      const all = storeysUp(), k = all.indexOf(st), below = all[k - 1], above = all.slice(k + 1), H = heightOf(st), said = { roof: false, storeys: 0, stairs: 0 };
      const first = () => {
        if (isLocked(st)) return;
        if (below && !above.length) {
          const z = levelOf(st) + H, cols = columnsOf(below);
          // (the bent ends of its columns' bars come down only onto columns as high, in the same place)
          const crown = crownOf(st, true).filter(o => o.kind !== "rebar" || (o.part === "top" && heightOf(below) === H && cols.some(c => Math.hypot(c.c[0] - o.pos[0], c.c[1] - o.pos[1]) < 2)));
          if (crown.some(o => o.kind === "roof")) {
            // (a roof with no slab of its own under it stands on the storey's floor slab, which then stays)
            if (!crown.some(o => o.kind === "slab")) for (const o of slabAt(levelOf(st))) if (o.parent === st.id) o.parent = below.id;
            raiseCrown(crown, below, levelOf(st) - z); said.roof = true;
          }
          const up = scene.objects.filter(o => o.kind === "stairs" && onStorey(o, below) && R.isSized(o.recipe) && !isLocked(o) && Math.abs(o.pos[2] + (o.recipe.params.rise || 0) - levelOf(st)) < 5), gone = new Set(SC.withAll(scene, up.map(o => o.id)).map(o => o.id));
          scene.objects = scene.objects.filter(o => !gone.has(o.id)); said.stairs = up.length;
        } else if (above.length && (below || levelOf(st) > -1)) {
          for (const x of above) shiftStorey(x, -H);
          for (const o of scene.objects) if (!SC.storeyOf(scene, o) && (o.kind === "slab" || o.kind === "roof") && o.pos[2] > levelOf(st) + H - 1) o.pos = [o.pos[0], o.pos[1], r4(o.pos[2] - H)];
          for (const o of scene.objects.filter(x => x.kind === "roof" && scene.objects.some(y => y.parent === x.id && y.part === "downpipe"))) membersAgain(o);
          said.storeys = above.length;
        }
      };
      mode = "object"; emit("mode", mode);
      sel = [{ id }];
      const n = steps; deleteSelection(sure, first);
      if (steps === n) return false;
      if (inside && !objById(inside)) { inside = ""; emit("inside", inside); }
      const words = [said.roof && "storey_gone_roof", said.storeys && "storey_gone_down", said.stairs && "storey_gone_stair"].filter(Boolean).map(t).join(" ");
      if (words) emit("notice", words.replace("{n}", said.storeys));
      return said;
    },
    get brush() { return brushR; },
    setCurveProps(id, props) { edit(id, (o) => { if (o.curve) setCurve(o, { ...o.curve, ...props, closed: props.closed != null ? props.closed && o.curve.pts.length > 2 : o.curve.closed }); }); },
    selectedObjects: selObjects,
    selectedCentre() { const p = selectedWorldPoints(); if (!p.length) return null; const b = M.bounds(p); return M.mul(M.add(b.lo, b.hi), 0.5); },
    moveSelectionTo(target) { const c = api.selectedCentre(); if (c) moveSelection(M.sub(target, c)); },
    // the drawing context lost and not yet given back (see "gl"); release(): a frame put away lets its 3D view go
    // from the graphics card at once (WEBGL_lose_context), not when the browser collects the removed frame; the
    // editor draws nothing after it
    get glLost() { return glLost && !released; },
    release() { if (released) return; released = true; try { const lost = renderer.getContext().isContextLost(); renderer.dispose(); if (!lost) renderer.forceContextLoss(); } catch { /* gone already */ } },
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
    _hits(x, y) { const r = canvas.getBoundingClientRect(); setPointer({ clientX: r.left + x, clientY: r.top + y }); const nm = (id) => { const o = objById(id); return o ? o.kind + ":" + o.name : id; }; return { ray: rayHits().slice(0, 6).map(h => nm(h.object.userData.id) + "@" + Math.round(h.distance)), curve: curveAt() && nm(curveAt().id), pick: (() => { const p = pickComponent(); return p && nm(topOf(p.id)?.id || p.id); })() }; },
    _probe(x, y) { const r = canvas.getBoundingClientRect(); setPointer({ clientX: r.left + x, clientY: r.top + y }); const h = hitAt(); return { hit: h, plane: planeAt() }; },
    // ---- the packages' own names, each under its line (one line each keeps the branches apart when merged) ----
    // P1 (tree, selection, filter, saved views): setHiddenMany, setLockedMany, isLocked, setViewFilter, captureView, applyView
    setHiddenMany, setLockedMany, isLocked, setViewFilter, get viewFilter() { return viewFilter; }, passes: (o) => !passing || passing.has(o.id), captureView, applyView, frameNext, insideOf,
    // P3 (the core, openings in plan, coats): refreshCoats, settling
    lockedIn, toStorey, refreshCoats, get settling() { return settling; }, setPlaceOpts, setColumnOpts, get columnOpts() { return { ...columnOpts }; },
    // P4 (sheets)
    cutAt: (n, p) => setSection(n, p), sectionPlane: () => section && { n: section.n.slice(), p: section.p.slice() },
    //
    // P5 (lists)
    //
    // P6 (audit): showThings(ids, covered = 0): into their storey (or out of the one the reader is in), selected, brought into
    // sight, framed with some room round them, outlined through the walls until something else is selected: what f changes, however many steps it takes, is one step to undo
    // oneStep(f): what f changes, however many steps it takes, is one step to undo
    showThings, oneStep(f) { const n = steps, before = snapshot(); f(); const k = steps - n; if (k > 1) { undoStack.splice(-k, k, before); emit("history", { undo: undoStack.length, redo: redoStack.length }); } },
    // P7 (files out): visibleIds
    visibleIds() { const on = new Set(), up = new Map(scene.objects.map(o => [o.id, o.parent])); for (const o of scene.objects) if (o.mesh.v.length && items.get(o.id)?.group.visible) for (let k = o.id, i = 0; k && i < 100; k = up.get(k), i++) on.add(k); return on; },
    // tests: draw a shape as a reader would (points in the world, on the plane of a face or the ground)
    _draw: async (kind, worldPts, face, make) => {
      drawing = { kind, make, plane: face ? (() => { const o = objById(face.id), Mw = SC.matrixOf(o); const n = M.norm(V(M.faceNormal(o.mesh, face.fi)).transformDirection(Mw).toArray()); return { ...axesOf(n), o: V(o.mesh.v[o.mesh.f[face.fi][0][0]]).applyMatrix4(Mw).toArray(), face }; })() : { n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0], o: [0, 0, 0], face: null }, pts: [] };
      await finishDrawing(worldPts);
    },
  };
  setView("persp");
  return api;
}
