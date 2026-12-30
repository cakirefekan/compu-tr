// The IFC inspector (lesson 16): a dialog that opens any IFC file (IFC2X3, IFC4, IFC4X3) read-only, beside the
// project, which it never changes. Left: the spatial tree (project, site, building, storeys, spaces, elements) and the
// counts per entity; middle: the 3D view of what can be drawn (ifcview/geom.js; what cannot is listed, never
// guessed); right: the selected entity (GlobalId, attributes, type, materials, property sets, quantities, its
// container, openings and fills, how it was drawn). "This project's IFC" opens the project's own export without a
// download; an element whose GlobalId is one of the open project's says so and can be selected in the project.
//   openIfcView({text, name} | undefined), openThisProject(), isOpen(), current() (the file, for the browser checks)
import * as THREE from "../../vendor/three/three.module.js";
import { inspect, entityName } from "../ifcview/read.js";
import { shapes } from "../ifcview/geom.js";
import { ifc } from "../ifc.js";
import { globalId } from "../../core/ifcstep.js";
import * as M from "../model.js";
import { h, $ } from "./dom.js";
import { S, project, select, message } from "./state.js";
import { t, lang } from "../i18n.js";

const ACCENT = 0x2f7d6d;
const dlg = () => document.getElementById("ifcview");
let file = null, geo = null, name = "", sel = null, error = null, filter = null, view = null, tab = "tree", openNodes = new Set(), shown = 0, timing = 0;
export const isOpen = () => !!dlg()?.open;
export const current = () => ({ file, geo, name, sel, timing });

const picker = () => { let p = $("#ifc-file"); if (!p) { p = h("input", { type: "file", id: "ifc-file", accept: ".ifc,.IFC", hidden: true }); document.body.append(p); p.onchange = async () => { const f = p.files[0]; p.value = ""; if (f) load(await readText(f), f.name); }; } return p; };
// STEP keeps non-ASCII letters escaped, so UTF-8 reads a well-written file; some files hold raw 8-bit letters instead:
// when UTF-8 cannot read the bytes, they are read as 8-bit Latin text (the browser's "latin1", which is windows-1252)
export const decodeText = (buf) => { try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); } catch { return new TextDecoder("latin1").decode(buf); } };
const readText = async (f) => decodeText(await f.arrayBuffer());
export function chooseFile() { picker().click(); }
export function openIfcView(src) {
  const d = dlg();
  if (!d.open) d.showModal();
  if (src && src.text != null) load(src.text, src.name || "model.ifc"); else render();
}
export function openThisProject() {
  try { const p = project(); load(ifc(p, S.ev, { lang: lang() }), (p.name || t("project.untitled")) + ".ifc"); }
  catch (e) { error = message(e); render(); }
}
function load(text, fname) {
  const d = dlg(); if (!d.open) d.showModal();
  const t0 = performance.now();
  try { file = inspect(text); geo = shapes(file); error = null; }
  catch (e) { file = null; geo = null; error = e && e.key ? t("ifcv.err." + e.key) : String(e && e.message || e); }
  timing = Math.round(performance.now() - t0);
  name = fname; sel = null; filter = null; tab = "tree"; shown = 0;
  openNodes = new Set();
  if (file) { const walk = (n, d) => { if (n.kind === "spatial" && d < 6) { openNodes.add(n.id); n.children.forEach(c => walk(c, d + 1)); } }; file.tree.forEach(n => walk(n, 0)); }
  const had = !!view; render(); if (had) view.show(geo);
}

// ---- the project's own elements by their GlobalId (ifc.js: the project's guid and the element's id)
function ownIds() {
  const p = project(), out = new Map();
  for (const e of p.elements) out.set(globalId(p.guid + ":" + e.id), e.id);
  return out;
}

// ---- the 3D view (its own WebGL view: the project's view keeps its own)
function createView(el, onPick) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { el.dataset.nogl = "1"; return { show() { }, select() { }, fit() { } }; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setClearColor(0xf6f5f2);
  el.append(renderer.domElement);
  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b3a8, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-0.5, -0.8, 1.2); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.05, 20000); cam.up.set(0, 0, 1);
  const orbit = { target: new THREE.Vector3(), r: 30, az: -2.2, el: 0.6 };
  let pending = false;
  const dirty = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; renderer.render(scene, cam); }); };
  const place = () => { const c = Math.cos(orbit.el); cam.position.set(orbit.target.x + orbit.r * c * Math.cos(orbit.az), orbit.target.y + orbit.r * c * Math.sin(orbit.az), orbit.target.z + orbit.r * Math.sin(orbit.el)); cam.lookAt(orbit.target); dirty(); };
  const resize = () => { const w = el.clientWidth || 1, hh = el.clientHeight || 1; renderer.setSize(w, hh, false); renderer.domElement.style.width = w + "px"; renderer.domElement.style.height = hh + "px"; cam.aspect = w / hh; cam.updateProjectionMatrix(); dirty(); };
  new ResizeObserver(resize).observe(el);
  const dom = renderer.domElement; let drag = null;
  dom.addEventListener("contextmenu", (e) => e.preventDefault());
  dom.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: false, pan: e.button !== 0 || e.shiftKey }; dom.setPointerCapture(e.pointerId); });
  dom.addEventListener("pointermove", (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; if (!drag.moved) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) { const k = orbit.r * Math.tan(cam.fov * Math.PI / 360) * 2 / (el.clientHeight || 1); const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); orbit.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k); }
    else { orbit.az -= dx * 0.008; orbit.el = Math.max(-1.4, Math.min(1.5, orbit.el + dy * 0.008)); }
    place();
  });
  dom.addEventListener("pointerup", (e) => {
    if (drag && !drag.moved) { const r = dom.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); const hit = ray.intersectObjects(world.children.filter(o => o.isMesh && o.visible), false)[0]; onPick(hit ? hit.object.userData.id : null); }
    drag = null;
  });
  dom.addEventListener("wheel", (e) => { e.preventDefault(); orbit.r = Math.max(0.2, Math.min(20000, orbit.r * Math.exp(e.deltaY * 0.0015))); place(); }, { passive: false });
  const mats = new Map(), matFor = (color, opacity, on) => { const k = color + opacity + on; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: on ? ACCENT : color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); return mats.get(k); };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x3a3f44, transparent: true, opacity: 0.45 });
  let box = null, all = null, origin = new THREE.Vector3(), selected = null;
  function show(g) {
    for (const o of [...world.children]) { world.remove(o); o.geometry?.dispose(); }
    box = null; all = null; if (!g || !g.box) { dirty(); return; }
    // the drawing is moved so that the model's centre is at the origin (files can sit far from it)
    const m = g.main || g.box;
    origin.set((m.lo[0] + m.hi[0]) / 2, (m.lo[1] + m.hi[1]) / 2, m.lo[2]);
    for (const p of g.products.values()) for (const part of p.parts) {
      if (!part.pos.length) continue;
      const geom = new THREE.BufferGeometry(), pos = new Float32Array(part.pos.length);
      for (let i = 0; i < pos.length; i += 3) { pos[i] = part.pos[i] - origin.x; pos[i + 1] = part.pos[i + 1] - origin.y; pos[i + 2] = part.pos[i + 2] - origin.z; }
      geom.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, matFor(part.color || "#c9c6bf", part.opacity ?? 1, false)); mesh.userData = { id: p.id, color: part.color || "#c9c6bf", opacity: part.opacity ?? 1 }; world.add(mesh);
      if ((part.opacity ?? 1) >= 1 && pos.length < 3e5) { const ed = new THREE.LineSegments(new THREE.EdgesGeometry(geom, 25), edgeMat); ed.userData = { id: p.id }; world.add(ed); }
    }
    const rel = (b) => ({ lo: b.lo.map((v, i) => v - [origin.x, origin.y, origin.z][i]), hi: b.hi.map((v, i) => v - [origin.x, origin.y, origin.z][i]) });
    box = rel(m); all = rel(g.box);
    fit();
  }
  // fit(): the model (geom.js main); fit("all"): every drawn shape, far markers too; fit([id]): those products
  function fit(ids) {
    let lo = (ids === "all" ? all : box)?.lo, hi = (ids === "all" ? all : box)?.hi;
    if (ids === "all") ids = null;
    if (ids && ids.length) {
      const b = new THREE.Box3(); for (const o of world.children) if (o.isMesh && ids.includes(o.userData.id)) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox); }
      if (!b.isEmpty()) { lo = b.min.toArray(); hi = b.max.toArray(); }
    }
    if (!lo) { dirty(); return; }
    orbit.target.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
    const rad = Math.max(0.5, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
    orbit.r = rad / Math.sin(Math.min(cam.fov, cam.fov * cam.aspect) * Math.PI / 360) * 1.05; place();
  }
  function selectId(id) {
    selected = id;
    for (const o of world.children) if (o.isMesh) o.material = matFor(o.userData.color, o.userData.opacity, o.userData.id === id);
    dirty();
  }
  return { show, fit, select: selectId, get meshes() { return world.children.filter(o => o.isMesh).length; }, get selected() { return selected; } };
}

// ---- words
const ent = (it) => (it ? it.entity : "");
const label = (it) => (it ? it.name || ent(it) : "");
const statusWord = (st) => t("ifcv.geo." + st);
function reasonText(r) {
  const [k, x] = r.split(":");
  if (r === "placement:none") return t("ifcv.why.placementNone");
  if (k === "item" || k === "profile" || k === "curve" || k === "placement") return t("ifcv.why." + k, { what: x === "none" ? "—" : entityName(x) });
  if (k === "cut") return t("ifcv.why.cut", { op: x });
  return t("ifcv.why." + k);
}

// ---- the dialog
function render() {
  const d = dlg(); if (!d) return;
  const head = h("header", {},
    h("h2", {}, t("ifcv.title")),
    file ? h("span", { class: "ifcv-file", "data-ifcv": "file" }, h("b", {}, name), " · ", h("span", { "data-ifcv": "schema", title: t("ifcv.schemaTitle") }, file.schemaLabel + (file.schemaLabel !== file.schema ? " (" + file.schema + ")" : ""))) : null,
    h("span", { class: "grow" }),
    h("button", { type: "button", class: "btn", "data-act": "ifcv-choose", onclick: chooseFile }, t("ifcv.choose")),
    h("button", { type: "button", class: "btn", "data-act": "ifcv-this", onclick: openThisProject }, t("ifcv.thisProject")),
    h("button", { type: "button", class: "btn ghost close", "aria-label": t("ui.close"), onclick: () => d.close() }, "×"));
  const foot = h("footer", {}, h("span", { class: "quiet", "data-ifcv": "readonly" }, t("ifcv.readOnly")), h("span", { class: "grow" }),
    file ? h("span", { class: "quiet", "data-ifcv": "tally" }, t("ifcv.tally", { drawn: geo.tally.drawn, partial: geo.tally.partial, none: geo.tally.none, ms: timing })) : null);
  let body;
  if (!file) {
    body = h("div", { class: "ifcv-empty", "data-ifcv": "empty" },
      error ? h("p", { class: "dlg-err", "data-ifcv": "error" }, error) : null,
      h("p", {}, t("ifcv.empty")),
      h("p", {}, h("button", { type: "button", class: "btn primary", onclick: chooseFile }, t("ifcv.choose")), " ", h("button", { type: "button", class: "btn", onclick: openThisProject }, t("ifcv.thisProject"))),
      h("p", { class: "quiet" }, t("ifcv.emptyNote")));
  } else {
    body = h("div", { class: "ifcv-body" }, h("div", { class: "ifcv-left" }, leftPane()), h("div", { class: "ifcv-mid" }, h("div", { class: "ifcv-3d", id: "ifcv-3d" }), midBar()), h("div", { class: "ifcv-right", "data-ifcv": "details" }, detailsPane()));
  }
  const form = h("form", { method: "dialog", class: "ifcv", onsubmit: (e) => e.preventDefault() }, head, body, foot);
  // (the 3D view is made once and moved into each new body)
  const keep = view && $("#ifcv-3d-keep");
  d.replaceChildren(form);
  if (file) {
    const slot = $("#ifcv-3d", d);
    if (!view) { const host = h("div", { id: "ifcv-3d-keep", class: "ifcv-gl" }); slot.append(host); view = createView(host, (id) => pick(id)); view.show(geo); }
    else slot.append(keep || $("#ifcv-3d-keep"));
    view.select(sel);
  }
}
const sameBox = (a, b) => !a || !b || [0, 1, 2].every(k => Math.abs(a.lo[k] - b.lo[k]) < 1e-6 && Math.abs(a.hi[k] - b.hi[k]) < 1e-6);
function midBar() {
  const notDrawn = [...geo.products.values()].filter(p => p.status === "none" || p.status === "partial");
  return h("div", { class: "ifcv-bar" },
    h("button", { type: "button", class: "chip", "data-act": "ifcv-fit", onclick: () => view && view.fit() }, t("ui.fit")),
    !sameBox(geo.main, geo.box) ? h("button", { type: "button", class: "chip", "data-act": "ifcv-fitall", title: t("ifcv.fitAllTitle"), onclick: () => view && view.fit("all") }, t("ifcv.fitAll")) : null,
    sel != null && geo.products.get(sel)?.parts.length ? h("button", { type: "button", class: "chip", "data-act": "ifcv-zoom", onclick: () => view && view.fit([sel]) }, t("ifcv.zoomSel")) : null,
    h("span", { class: "grow" }),
    notDrawn.length ? h("button", { type: "button", class: "chip", "data-act": "ifcv-notdrawn", onclick: () => { filter = { notDrawn: true }; tab = "tree"; render(); } }, t("ifcv.notDrawnN", { n: notDrawn.length })) : h("span", { class: "quiet", "data-ifcv": "alldrawn" }, t("ifcv.allDrawn")));
}
function leftPane() {
  const tabs = h("div", { class: "seg", role: "tablist" },
    h("button", { type: "button", "aria-pressed": tab === "tree" ? "true" : "false", "data-ifcv-tab": "tree", onclick: () => { tab = "tree"; render(); } }, t("ifcv.tab.tree")),
    h("button", { type: "button", "aria-pressed": tab === "counts" ? "true" : "false", "data-ifcv-tab": "counts", onclick: () => { tab = "counts"; render(); } }, t("ifcv.tab.counts")),
    h("button", { type: "button", "aria-pressed": tab === "file" ? "true" : "false", "data-ifcv-tab": "file", onclick: () => { tab = "file"; render(); } }, t("ifcv.tab.file")));
  if (tab === "counts") {
    return [tabs, h("p", { class: "quiet" }, t("ifcv.countsLead", { n: file.rooted, all: file.entities })),
      h("table", { class: "ifcv-counts", "data-ifcv": "counts" }, file.counts.map(([ty, n]) => h("tr", { "data-entity": ty, onclick: () => { filter = { entity: ty }; tab = "tree"; render(); } }, h("td", {}, entityName(ty)), h("td", { class: "n" }, String(n)))))];
  }
  if (tab === "file") {
    const H = file.header, row = (k, v) => h("tr", {}, h("th", {}, t(k)), h("td", {}, v || "—"));
    return [tabs, h("table", { class: "ifcv-kv", "data-ifcv": "header" },
      row("ifcv.h.schema", file.schema), row("ifcv.h.view", H.description.join(" · ")), row("ifcv.h.name", H.name), row("ifcv.h.time", H.time),
      row("ifcv.h.origin", [H.preprocessor, H.origin].filter(Boolean).join(" · ")), row("ifcv.h.units", file.units.lengthLabel + " · " + file.units.areaLabel + " · " + file.units.volumeLabel), row("ifcv.h.entities", String(file.entities))),
      file.known ? null : h("p", { class: "dlg-err", "data-ifcv": "unknown-schema" }, t("ifcv.unknownSchema", { schema: file.schema || "?" }))];
  }
  const list = [];
  if (filter) {
    const ids = filter.entity ? file.step.all(filter.entity).map(e => e.id) : [...geo.products.values()].filter(p => p.status === "none" || p.status === "partial").map(p => p.id);
    list.push(h("p", { class: "ifcv-filter" }, h("span", {}, filter.entity ? t("ifcv.filterEntity", { what: entityName(filter.entity), n: ids.length }) : t("ifcv.filterNotDrawn", { n: ids.length })), " ", h("button", { type: "button", class: "btn small", "data-act": "ifcv-unfilter", onclick: () => { filter = null; render(); } }, t("ifcv.showAll"))));
    list.push(h("ul", { class: "ifcv-tree flat", "data-ifcv": "tree" }, ids.slice(0, 500).map(id => row(id, 0, false))));
    if (ids.length > 500) list.push(h("p", { class: "quiet" }, t("ifcv.more", { n: ids.length - 500 })));
    return [tabs, ...list];
  }
  shown = 0;
  const node = (n, depth) => {
    const kids = n.children, open = openNodes.has(n.id);
    const li = row(n.id, depth, kids.length > 0, open, kids.length);
    if (open && kids.length && shown < 3000) li.append(h("ul", {}, kids.slice(0, 1000).map(c => node(c, depth + 1)), kids.length > 1000 ? h("li", { class: "quiet" }, t("ifcv.more", { n: kids.length - 1000 })) : null));
    return li;
  };
  list.push(h("ul", { class: "ifcv-tree", "data-ifcv": "tree" }, file.tree.map(n => node(n, 0))));
  if (file.loose.length) list.push(h("h4", {}, t("ifcv.loose", { n: file.loose.length })), h("ul", { class: "ifcv-tree flat", "data-ifcv": "loose" }, file.loose.slice(0, 500).map(id => row(id, 0, false))));
  return [tabs, ...list];
}
function row(id, depth, hasKids, open = false, n = 0) {
  shown++;
  const it = file.item(id), g = geo.products.get(id);
  const mark = g && (g.status === "none" || g.status === "partial") ? h("span", { class: "ifcv-st " + g.status, title: statusWord(g.status) }, statusWord(g.status)) : null;
  return h("li", { "data-id": String(id), class: id === sel ? "on" : "" },
    h("div", { class: "ifcv-row" },
      hasKids ? h("button", { type: "button", class: "tw", "aria-expanded": open ? "true" : "false", "aria-label": open ? t("ifcv.collapse") : t("ifcv.expand"), onclick: () => { open ? openNodes.delete(id) : openNodes.add(id); render(); } }, open ? "▾" : "▸") : h("span", { class: "tw" }),
      h("button", { type: "button", class: "nm", "data-pick": String(id), onclick: () => pick(id) }, h("span", {}, it.name || it.entity), it.name ? h("small", {}, it.entity) : null, hasKids && !open ? h("small", {}, "(" + n + ")") : null),
      mark));
}
function pick(id) {
  sel = id;
  // (the tree opens down to the picked entity)
  if (id != null) { const up = new Map(), walk = (n, parent) => { up.set(n.id, parent); n.children.forEach(c => walk(c, n.id)); }; file.tree.forEach(n => walk(n, null)); let q = up.get(id), k = 0; while (q != null && k++ < 64) { openNodes.add(q); q = up.get(q); } }
  render();
  requestAnimationFrame(() => dlg().querySelector(`.ifcv-tree li[data-id="${id}"] > .ifcv-row`)?.scrollIntoView({ block: "nearest" }));
}
function linkTo(it) { return it ? h("button", { type: "button", class: "lnk", "data-pick": String(it.id), onclick: () => pick(it.id) }, label(it), it.name ? h("small", {}, " " + it.entity) : null) : "—"; }
function detailsPane() {
  if (sel == null) return [h("p", { class: "quiet", "data-ifcv": "lead" }, t("ifcv.lead"))];
  const D = file.details(sel); if (!D) return [];
  const g = geo.products.get(sel), own = D.globalId ? ownIds().get(D.globalId) : null;
  const kv = (rows) => h("table", { class: "ifcv-kv" }, rows.filter(Boolean).map(([k, v, attrs]) => h("tr", attrs || {}, h("th", {}, k), h("td", {}, v))));
  const sets = (list, empty, key) => (list.length ? list.map(s => h("details", { class: "ifcv-set", open: true, "data-set": s.name },
    h("summary", {}, s.name || "—", s.from === "type" ? h("small", {}, " · " + t("ifcv.fromType")) : null),
    h("table", { class: "ifcv-kv" }, s.entries.map(x => h("tr", { "data-prop": x.name }, h("th", {}, x.name), h("td", {}, x.value + (x.unit ? " " + x.unit : ""))))))) : [h("p", { class: "quiet", "data-ifcv": key }, empty)]);
  return [
    h("h3", { "data-ifcv": "name" }, D.name || D.entity),
    h("p", { class: "quiet" }, D.entity, D.globalId ? [" · ", h("code", { "data-ifcv": "gid" }, D.globalId)] : null),
    own ? h("p", { class: "ifcv-own", "data-ifcv": "own" }, t("ifcv.inProject"), " ", h("button", { type: "button", class: "btn small", "data-act": "ifcv-select-own", onclick: () => { select([own]); dlg().close(); } }, t("ifcv.selectInProject"))) : null,
    kv([
      [t("ifcv.k.globalId"), D.globalId || "—"],
      D.description ? [t("ifcv.k.description"), D.description] : null,
      D.objectType ? [t("ifcv.k.objectType"), D.objectType] : null,
      D.tag ? [t("ifcv.k.tag"), D.tag] : null,
      D.container ? [t("ifcv.k.container"), linkTo(D.container), { "data-ifcv": "container" }] : null,
      D.whole ? [t("ifcv.k.whole"), linkTo(D.whole)] : null,
      D.typeObject ? [t("ifcv.k.type"), linkTo(D.typeObject), { "data-ifcv": "type" }] : null,
      D.materials.length ? [t("ifcv.k.material"), D.materials.map(m => (m.layers ? m.layers.map(l => l.material + (l.thickness != null ? " " + l.thickness + " " + file.units.lengthLabel : "")).join(" | ") : m.materials.join(", ") || m.name) + (m.fromType ? " (" + t("ifcv.fromType") + ")" : "")).join("; "), { "data-ifcv": "material" }] : null,
      D.openings.length ? [t("ifcv.k.openings"), D.openings.map(linkTo)] : null,
      D.voids ? [t("ifcv.k.voids"), linkTo(D.voids)] : null,
      D.fills ? [t("ifcv.k.fills"), linkTo(D.fills)] : null,
      D.filledBy ? [t("ifcv.k.filledBy"), linkTo(D.filledBy)] : null,
      D.occurrences.length ? [t("ifcv.k.occurrences"), String(D.occurrences.length)] : null,
      g ? [t("ifcv.k.geometry"), [statusWord(g.status), ...g.reasons.filter(r => r !== "opening" || g.status === "opening").map(r => h("div", { class: "quiet" }, reasonText(r)))], { "data-ifcv": "geometry" }] : null,
    ]),
    h("h4", {}, t("ifcv.psets")), ...sets(D.psets, t("ifcv.noPsets"), "nopsets"),
    h("h4", {}, t("ifcv.quantities")), ...sets(D.quantities, t("ifcv.noQuantities"), "noqto"),
    h("details", { class: "ifcv-set", "data-ifcv": "attributes" }, h("summary", {}, t("ifcv.attributes", { n: D.attributes.length })),
      h("table", { class: "ifcv-kv attrs" }, D.attributes.map(a => h("tr", {}, h("th", {}, a.n + (a.name ? " " + a.name : "")), h("td", {}, a.value))))),
  ];
}
// (a file dropped on the open dialog is inspected; the window's own drop opens projects)
export function installIfcView() {
  const d = dlg();
  d.addEventListener("dragover", (e) => { e.preventDefault(); e.stopPropagation(); });
  d.addEventListener("drop", async (e) => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer.files[0]; if (f) load(await readText(f), f.name); });
  d.addEventListener("close", () => { if (view && sel != null) view.select(null); });
}
export const refresh = () => { if (isOpen()) render(); };
