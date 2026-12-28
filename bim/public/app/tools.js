// The place and edit tools of the plan (p1-spec.md §8): select; walls (line chain or rectangle); floors, ceilings
// and roofs (rectangle, polygon, from the walls round a space, or a ceiling found by clicking inside a room);
// doors, windows and openings on a wall; shafts; stairs and ramps (two points); railings (sketched or on a stair); rooms; separation
// lines; grids; columns and components; move, copy and rotate. Snaps: wall ends and middles, grid crossings, the
// sketch's own points, horizontal and vertical from the last point, then 5 cm. A length typed while drawing (Enter)
// sets the next point along the cursor's direction. Escape steps back.
import * as M from "./model.js";
import * as G from "./geom/util.js";
import { s } from "./ui/dom.js";
import { P, ring, line } from "./plan.js";
import { S, project, attempt, notify, select, emit } from "./ui/state.js";
import { t } from "./i18n.js";
import { parseLength } from "../core/units.js";

export const TOOLS = {
  select: {}, wall: { cat: "wall", modes: ["line", "rect"] },
  floor: { cat: "floor", modes: ["walls", "rect", "poly"] }, ceiling: { cat: "ceiling", modes: ["auto", "rect", "poly"] },
  roof: { cat: "roof", modes: ["walls", "rect", "poly"] },
  door: { cat: "door" }, window: { cat: "window" }, opening: {}, shaft: { modes: ["rect", "poly"] },
  stair: { cat: "stair" }, ramp: { cat: "ramp" }, railing: { cat: "railing", modes: ["line", "host"] },
  room: {}, separation: {}, grid: {}, column: { cat: "column", lib: "column.rect" }, component: { cat: "component", lib: "component.table" },
  move: { sel: true }, copy: { sel: true }, rotate: { sel: true },
};
export const GROUPS = [["select"], ["wall", "door", "window", "opening"], ["floor", "ceiling", "roof", "shaft"], ["stair", "ramp", "railing"], ["room", "separation"], ["column", "component", "grid"], ["move", "copy", "rotate"]];
export const modeOf = (tool) => (TOOLS[tool].modes ? (S.mode[tool] && TOOLS[tool].modes.includes(S.mode[tool]) ? S.mode[tool] : TOOLS[tool].modes[0]) : null);
// the types a tool may place: [{id, family, name}] of every family of its category
export function typesFor(p, cat) {
  const out = [];
  for (const f of p.families) if (f.category === cat && !(cat === "opening")) for (const ty of f.types) out.push({ id: ty.id, family: f });
  return out;
}
export function typeToPlace(p, cat) {
  const list = typesFor(p, cat), want = S.place[cat];
  return (list.find(x => x.id === want) || list[0] || {}).id;
}
const above = (p, levelId) => { const z = M.elevationOf(p, levelId); return M.levels(p).find(l => l.values.elevation > z + 1e-9) || null; };

export function createTools(plan, { setHint }) {
  let pts = [], hover = null, typed = "", picked = new Set(), last = null;
  const svg = plan.svg;
  const reset = () => { pts = []; typed = ""; picked = new Set(); draw(); };
  function setTool(id) {
    if (!TOOLS[id]) return;
    S.tool = id; reset();
    const T = TOOLS[id], p = project();
    if (T.lib && !typesFor(p, T.cat).length) attempt(q => M.loadFamily(q, T.lib));
    if (T.sel && !S.sel.length) notify(t("ui.hint.needSelection"));
    emit("tool");
  }
  // ---- snapping
  function snap(raw, free = false) {
    const p = project(), ev = S.ev, tol = plan.px(10), cand = [];
    for (const w of p.elements) {
      if (w.category === "wall") { const g = ev.geom(w.id); if (!g.plan.outline || ev.values(w.id).baseConstraint !== S.level && !(g.zb <= M.elevationOf(p, S.level) + 120 && M.elevationOf(p, S.level) + 120 < g.zmax)) continue; cand.push(w.geom.a, w.geom.b, G.lerp(w.geom.a, w.geom.b, 0.5)); }
    }
    const grids = M.elementsOf(p, "grid");
    for (let i = 0; i < grids.length; i++) for (let j = i + 1; j < grids.length; j++) { const A = grids[i].geom, B = grids[j].geom, x = G.lineX(A.a, G.sub(A.b, A.a), B.a, G.sub(B.b, B.a)); if (x) cand.push(x); }
    for (const g of grids) cand.push(g.geom.a, g.geom.b);
    cand.push(...pts);
    let best = null, bd = tol;
    for (const c of cand) { const d = G.dist(c, raw); if (d < bd) { bd = d; best = c; } }
    if (best) return { q: [best[0], best[1]], kind: "point" };
    if (free) return { q: raw, kind: "free" };
    let q = [Math.round(raw[0] / 5) * 5, Math.round(raw[1] / 5) * 5], kind = "step";
    const ref = pts.at(-1);
    if (ref) { if (Math.abs(raw[0] - ref[0]) < tol) { q[0] = ref[0]; kind = "vertical"; } if (Math.abs(raw[1] - ref[1]) < tol) { q[1] = ref[1]; kind = "horizontal"; } }
    return { q, kind };
  }
  // the wall under a point on this plan, with t along its line
  function wallAt(q) {
    const p = project(), ev = S.ev, zc = M.elevationOf(p, S.level) + 120; let best = null;
    for (const w of M.elementsOf(p, "wall")) {
      const g = ev.geom(w.id); if (!g.plan.outline || !(g.zb <= zc && zc < g.zmax)) continue;
      if (!G.inside(q, g.plan.outline) && G.segDist(q, w.geom.a, w.geom.b) > g.frame.W / 2 + plan.px(6)) continue;
      const d = G.segDist(q, w.geom.a, w.geom.b); if (!best || d < best.d) best = { w, d, t: G.dot(G.sub(q, w.geom.a), g.frame.u), F: g.frame };
    }
    return best;
  }
  const idAt = (e) => { const el = e.target.closest && e.target.closest("[data-id]"); return el ? el.dataset.id : null; };
  // the walls that close a loop with this one (each end meeting exactly one other wall on this level)
  function chain(id) {
    const p = project(), walls = M.elementsOf(p, "wall").filter(w => S.ev.values(w.id).baseConstraint === M.element(p, id).values.baseConstraint);
    const out = [M.element(p, id)]; let end = out[0].geom.b;
    for (let guard = 0; guard < walls.length; guard++) {
      if (G.dist(end, out[0].geom.a) < 1 && out.length >= 3) return out.map(w => w.id);
      const next = walls.filter(w => !out.includes(w) && (G.dist(w.geom.a, end) < 1 || G.dist(w.geom.b, end) < 1));
      if (next.length !== 1) return null;
      const w = next[0]; out.push(w); end = G.dist(w.geom.a, end) < 1 ? w.geom.b : w.geom.a;
    }
    return null;
  }
  const rectLoop = (a, b) => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
  // walls of a rectangle go round clockwise, so that their exterior side (left of a -> b) looks out
  const cwLoop = (a, b) => { const l = rectLoop(a, b); return G.area(l) > 0 ? l.reverse() : l; };
  // ---- finishing a sketch
  function place(kind, loop) {
    const p = project(), cat = TOOLS[S.tool].cat, type = typeToPlace(p, cat), lv = S.level;
    const ok = attempt(q => {
      if (S.tool === "floor") return M.addFloor(q, { type, loop, level: lv });
      if (S.tool === "ceiling") return M.addCeiling(q, { type, loop, level: lv });
      // (a shaft starts half a metre under its base level, so that it also cuts the floor slab of that level)
      if (S.tool === "shaft") return M.addShaft(q, { loop, values: { baseOffset: -50 } });
      if (S.tool === "roof") return M.addRoof(q, { type, edges: M.edgesFromLoop(loop, { slope: roofSlope(), overhang: roofOverhang() }), level: lv, values: { slope: roofSlope() } });
    }, (out) => ({ select: [out[1]] }));
    if (ok) reset();
  }
  const roofSlope = () => (Number.isFinite(S.roof?.slope) ? S.roof.slope : 30);
  const roofOverhang = () => (Number.isFinite(S.roof?.overhang) ? S.roof.overhang : 40);
  function fromWalls(ids) {
    const p = project(), ev = S.ev;
    let edges;
    try { edges = M.roofFromWalls(p, ev, { wallIds: ids, overhang: S.tool === "roof" ? roofOverhang() : 0, slope: roofSlope(), extendToCore: !!S.toCore }); }
    catch (e) { notify(t(e.key || "ui.failed", e.args || {}), "error"); return; }
    if (S.tool === "floor") return place("loop", edges.map(e => e.a));
    // a roof on the walls' top: their top level, or their height above the base
    const w = M.element(p, ids[0]), v = ev.values(w.id), lv = v.topConstraint || v.baseConstraint, off = v.topConstraint ? v.topOffset : v.baseOffset + v.unconnectedHeight;
    const type = typeToPlace(p, "roof");
    if (attempt(q => M.addRoof(q, { type, edges, level: lv, values: { baseOffset: off, slope: roofSlope() } }), (out) => ({ select: [out[1]] }))) reset();
  }
  function finish() {
    const mode = modeOf(S.tool);
    if (mode === "poly" && pts.length >= 3) return place("loop", pts.slice());
    if ((S.tool === "floor" || S.tool === "roof") && mode === "walls" && picked.size >= 3) return fromWalls([...picked]);
    if (S.tool === "railing" && mode === "line" && pts.length >= 2) {
      const type = typeToPlace(project(), "railing");
      if (attempt(q => M.addRailing(q, { type, path: pts.slice(), level: S.level }), (out) => ({ select: [out[1]] }))) reset();
      return;
    }
    if (S.tool === "wall") return reset();
  }
  // ---- a click (or a typed length) at q
  function click(q, e = {}) {
    const p = project(), tool = S.tool, mode = modeOf(tool), lv = S.level;
    switch (tool) {
      case "select": {
        const id = e.id;
        if (!id) { if (!e.shiftKey) select([]); return; }
        if (e.shiftKey || e.metaKey || e.ctrlKey) select(S.sel.includes(id) ? S.sel.filter(x => x !== id) : [...S.sel, id]);
        else select([id]);
        return;
      }
      case "wall": {
        const type = typeToPlace(p, "wall"), up = above(p, lv), values = up ? { topConstraint: up.id } : {};
        if (!pts.length) { pts = [q]; break; }
        if (mode === "rect") {
          const loop = cwLoop(pts[0], q); let made = [];
          if (attempt(r => { let id; for (let i = 0; i < 4; i++) { [r, id] = M.addWall(r, { type, a: loop[i], b: loop[(i + 1) % 4], level: lv, values }); made.push(id); } return r; }, { select: made })) pts = [];
          break;
        }
        const a = pts.at(-1);
        if (G.dist(a, q) < 1) break;
        if (attempt(r => M.addWall(r, { type, a, b: q, level: lv, values }), (out) => ({ select: [out[1]] }))) {
          if (G.dist(q, pts[0]) < 1 && pts.length > 1) pts = []; else pts.push(q);
        }
        break;
      }
      case "floor": case "ceiling": case "roof": case "shaft": {
        if (mode === "auto") {
          const loop = M.autoCeilingLoop(p, S.ev, { level: lv, point: q });
          if (!loop) { notify(t("ui.hint.noRoomHere"), "error"); return; }
          return place("loop", loop);
        }
        if (mode === "walls") {
          const w = wallAt(q); if (!w) return;
          const c = picked.size ? null : chain(w.w.id);
          if (c) return fromWalls(c);
          if (picked.has(w.w.id)) picked.delete(w.w.id); else picked.add(w.w.id);
          break;
        }
        if (mode === "rect") { if (!pts.length) { pts = [q]; break; } const a = pts[0]; pts = []; return place("loop", rectLoop(a, q)); }
        if (pts.length >= 3 && G.dist(q, pts[0]) < plan.px(10)) return place("loop", pts.slice());
        pts.push(q); break;
      }
      case "opening": {
        const w = wallAt(q); if (!w) { notify(t("ui.hint.needWall"), "error"); return; }
        attempt(r => M.addWallOpening(r, { host: w.w.id, t: w.t }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "door": case "window": {
        const w = wallAt(q); if (!w) { notify(t("ui.hint.needWall"), "error"); return; }
        const type = typeToPlace(p, tool); if (!type) return;
        attempt(r => (tool === "door" ? M.addDoor : M.addWindow)(r, { type, host: w.w.id, t: w.t }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "stair": case "ramp": case "separation": case "grid": {
        if (!pts.length) { pts = [q]; break; }
        const a = pts[0]; pts = [];
        if (tool === "stair" || tool === "ramp") { const type = typeToPlace(p, tool); attempt(r => (tool === "stair" ? M.addStair : M.addRamp)(r, { type, a, b: q, level: lv }), (out) => ({ select: [out[1]] })); }
        else if (tool === "separation") attempt(r => M.addSeparation(r, { a, b: q, level: lv }), (out) => ({ select: [out[1]] }));
        else attempt(r => M.addGrid(r, { a, b: q }), (out) => ({ select: [out[1]] }));
        break;
      }
      case "railing": {
        const type = typeToPlace(p, "railing");
        if (mode === "host") {
          const id = e.id, el = id && M.element(p, id);
          if (!el || (el.category !== "stair" && el.category !== "ramp")) { notify(t("ui.hint.needStair"), "error"); return; }
          const side = G.crs(G.sub(el.geom.b, el.geom.a), G.sub(q, el.geom.a)) > 0 ? "left" : "right";
          attempt(r => M.addRailing(r, { type, host: id, side }), (out) => ({ select: [out[1]] }));
          return;
        }
        pts.push(q); break;
      }
      case "room": attempt(r => M.addRoom(r, { point: q, level: lv }), (out) => ({ select: [out[1]] })); return;
      case "column": case "component": {
        const type = typeToPlace(p, tool); if (!type) return;
        attempt(r => (tool === "column" ? M.addColumn : M.addComponent)(r, { type, at: q, level: lv }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "move": case "copy": case "rotate": {
        if (!S.sel.length) { notify(t("ui.hint.needSelection"), "error"); return; }
        if (!pts.length) { pts = [q]; break; }
        const a = pts[0]; pts = [];
        if (tool === "move") attempt(r => M.move(r, S.sel, G.sub(q, a)));
        else if (tool === "copy") attempt(r => M.copy(r, S.sel, G.sub(q, a)), (out) => ({ select: out[1] }));
        else { const deg = Math.round(Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI / 5) * 5; if (deg) attempt(r => M.rotate(r, S.sel, a, deg)); }
        break;
      }
    }
    draw();
  }
  // ---- what the tool would do, drawn over the plan
  function draw() {
    const nodes = [], tool = S.tool, mode = TOOLS[tool] ? modeOf(tool) : null, h = hover && hover.q;
    const dot = (q, c = "snap") => nodes.push(s("circle", { cx: q[0], cy: -q[1], r: plan.px(4), class: c }));
    if (tool !== "select" && h) dot(h, hover.kind === "point" ? "snap hit" : "snap");
    if (pts.length && h) {
      const all = [...pts, h];
      if ((tool === "floor" || tool === "ceiling" || tool === "roof" || tool === "shaft") && mode === "rect" || tool === "wall" && mode === "rect") nodes.push(s("path", { d: ring(rectLoop(pts[0], h)), class: "sketch" }));
      else if (tool === "rotate") nodes.push(s("path", { d: line([pts[0], h]) , class: "sketch" }));
      else nodes.push(s("path", { d: line(all) + (mode === "poly" && pts.length >= 2 ? line([h, pts[0]]) : ""), class: "sketch" }));
      for (const q of pts) dot(q, "sketch-pt");
      if (mode === "poly" && pts.length >= 3 && G.loopProblem([...pts, h])) nodes.push(s("path", { d: line([h, pts[0]]), class: "sketch bad" }));
    }
    if ((tool === "door" || tool === "window" || tool === "opening") && hover && hover.wall) {
      const { F, t: at } = hover.wall, ty = tool !== "opening" && typeToPlace(project(), tool), w = (ty && S.ev.typeValues(ty).width) || 90;
      nodes.push(s("path", { d: ring([F.at(at - w / 2, -2), F.at(at + w / 2, -2), F.at(at + w / 2, F.W + 2), F.at(at - w / 2, F.W + 2)]), class: "sketch" }));
    }
    for (const id of picked) { const g = S.ev.geom(id); if (g.plan.outline) nodes.push(s("path", { d: ring(g.plan.outline), class: "picked" })); }
    plan.preview(nodes);
    const step = pts.length ? "next" : "first";
    setHint(t(`hint.${tool}${mode ? "." + mode : ""}.${step}`, {}) + (typed ? "   " + t("ui.typed", { value: typed }) : ""), hover && hover.q);
  }
  // ---- events
  svg.addEventListener("pointermove", (e) => {
    const raw = plan.toModel(e.clientX, e.clientY);
    const onWall = S.tool === "door" || S.tool === "window" || S.tool === "opening";
    hover = S.tool === "select" ? { q: raw } : snap(raw, S.tool === "room" || onWall);
    if (onWall || (modeOf(S.tool) === "walls")) hover.wall = wallAt(raw);
    last = raw; draw();
  });
  svg.addEventListener("pointerleave", () => { hover = null; draw(); });
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const raw = plan.toModel(e.clientX, e.clientY), sn = ["select", "room", "door", "window", "opening"].includes(S.tool) ? { q: raw } : snap(raw);
    hover = sn; typed = "";
    click(sn.q, { id: idAt(e), shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey });
  });
  svg.addEventListener("dblclick", () => finish());
  function key(e) {
    if (S.tool === "select") return false;
    if (e.key === "Escape") { if (pts.length || picked.size || typed) reset(); else setTool("select"); return true; }
    if (e.key === "Enter") {
      if (typed && pts.length) {
        const L = parseLength(typed, S.h.present.units.length); typed = "";
        if (L && L > 0) { const a = pts.at(-1), d = G.unit(G.sub(last || G.add(a, [1, 0]), a)); click(G.add(a, G.mul(d, L))); }
        else draw();
        return true;
      }
      finish(); return true;
    }
    if (pts.length && /^[0-9.,]$|^[mc]$/.test(e.key)) { typed += e.key; draw(); return true; }
    if (pts.length && e.key === "Backspace" && typed) { typed = typed.slice(0, -1); draw(); return true; }
    return false;
  }
  return { setTool, key, finish, cancel: reset, draw, click, state: () => ({ pts: pts.slice(), picked: [...picked], typed }) };
}
