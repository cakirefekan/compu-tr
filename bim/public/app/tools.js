// The place and edit tools of the plan (p1-spec.md §8): select; walls (line chain or rectangle); floors, ceilings
// and roofs (rectangle, polygon, from the walls round a space, or a ceiling found by clicking inside a room);
// doors, windows and openings on a wall; shafts; stairs and ramps (two points); railings (sketched or on a stair); rooms; separation
// lines; grids; columns and components; move, copy and rotate. Snaps: wall ends and middles, grid crossings, the
// sketch's own points, horizontal and vertical from the last point, then 5 cm. A length typed while drawing (Enter)
// sets the next point along the cursor's direction. Escape steps back.
// Also (p1b): a start-end-radius arc in the line, polygon and railing sketches (the "Arc" box: start, end, then a
// point the arc passes through or a typed radius; kept as straight pieces, sketch.js); pick lines (a boundary from
// picked grid, wall, separation and slab lines, line i meeting line i+1); a ramp by its boundary (start edge, far
// edge); the selected element's points dragged in the plan (ends, corners, path points; the + in an edge's middle
// adds a point) with snapping to other elements' points, grid crossings and grid lines. Keys: Shift forces
// horizontal / vertical while drawing or dragging; Tab highlights the chain of the wall under the cursor (Select,
// From walls) or, while drawing, steps through the snap points near the cursor; Esc as before.
// Also (P1 close): Rotate takes a typed angle after the centre (Enter, counter-clockwise); From walls also offers the
// walls of the level below that reach the plan's level (drawn faintly); Backspace and Delete while drawing never
// delete the selection; Tab is the page's own when the pointer is not over the plan.
import * as M from "./model.js";
import * as G from "./geom/util.js";
import { s } from "./ui/dom.js";
import { P, ring, line } from "./plan.js";
import { S, project, attempt, notify, select, emit } from "./ui/state.js";
import { t } from "./i18n.js";
import { parseLength } from "../core/units.js";
import { arcThrough, arcByRadius, loopFromLines, constrainOrtho } from "./sketch.js";

export const TOOLS = {
  select: {}, wall: { cat: "wall", modes: ["line", "rect"] },
  floor: { cat: "floor", modes: ["walls", "rect", "poly", "lines"] }, ceiling: { cat: "ceiling", modes: ["auto", "rect", "poly", "lines"] },
  roof: { cat: "roof", modes: ["walls", "rect", "poly", "lines"] },
  door: { cat: "door" }, window: { cat: "window" }, opening: {}, shaft: { modes: ["rect", "poly", "lines"] },
  stair: { cat: "stair" }, ramp: { cat: "ramp", modes: ["run", "boundary"] }, railing: { cat: "railing", modes: ["line", "host"] },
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
// the sketches that take an arc for their next piece (the "Arc" box)
export const arcAllowed = (tool, mode) => (tool === "wall" && mode === "line") || (tool === "railing" && mode === "line") || mode === "poly";
const above = (p, levelId) => { const z = M.elevationOf(p, levelId); return M.levels(p).find(l => l.values.elevation > z + 1e-9) || null; };

export function createTools(plan, { setHint }) {
  let pts = [], hover = null, typed = "", picked = new Set(), last = null, inside = false;   // inside: the pointer is over the plan (Tab belongs to the page otherwise)
  let arcEnd = null, lines = [], chainHover = null, single = false, cycle = 0, cycleKey = "", drag = null, shiftHeld = false;
  const svg = plan.svg;
  const reset = () => { pts = []; typed = ""; picked = new Set(); arcEnd = null; lines = []; chainHover = null; single = false; draw(); };
  function setTool(id) {
    if (!TOOLS[id]) return;
    S.tool = id; reset();
    const T = TOOLS[id], p = project();
    if (T.lib && !typesFor(p, T.cat).length) attempt(q => M.loadFamily(q, T.lib));
    if (T.sel && !S.sel.length) notify(t("ui.hint.needSelection"));
    emit("tool");
  }
  // ---- snapping: other elements' points on this plan (wall ends and middles, slab, ceiling and roof corners,
  // railing points, columns, separation lines, stairs), grid ends and crossings, the sketch's own points; then a
  // point on a grid line; then 5 cm steps with horizontal / vertical from the reference point. Shift forces
  // horizontal or vertical from that point. Tab steps through the points near the cursor (cycle).
  function pointsOn(p, exclude) {
    const ev = S.ev, z = M.elevationOf(p, S.level), cand = [], V = (id) => ev.values(id) || {};
    for (const e of p.elements) {
      if (e.id === exclude) continue;
      const g = e.geom || {}, v = V(e.id);
      switch (e.category) {
        case "wall": { const eg = ev.geom(e.id); if (!eg.plan.outline || v.baseConstraint !== S.level && !(eg.zb <= z + 120 && z + 120 < eg.zmax)) break; cand.push(g.a, g.b, G.lerp(g.a, g.b, 0.5)); break; }
        case "floor": case "ceiling": if (v.level === S.level && g.loop) cand.push(...g.loop); break;
        case "roof": if (v.baseLevel === S.level && g.edges) cand.push(...g.edges.map(x => x.a)); break;
        case "railing": if (v.level === S.level && g.path) cand.push(...g.path); break;
        case "column": case "component": if (v.level === S.level || v.baseLevel === S.level) cand.push(g.at); break;
        case "separation": if (v.level === S.level) cand.push(g.a, g.b); break;
        case "stair": case "ramp": if (v.baseLevel === S.level) cand.push(g.a, g.b); break;
      }
    }
    const grids = M.elementsOf(p, "grid").filter(g => g.id !== exclude);
    for (let i = 0; i < grids.length; i++) for (let j = i + 1; j < grids.length; j++) { const A = grids[i].geom, B = grids[j].geom, x = G.lineX(A.a, G.sub(A.b, A.a), B.a, G.sub(B.b, B.a)); if (x) cand.push(x); }
    for (const g of grids) cand.push(g.geom.a, g.geom.b);
    return cand.filter(Boolean);
  }
  function snap(raw, free = false, { exclude = null, ref = pts.at(-1), shift = shiftHeld } = {}) {
    const p = project(), tol = plan.px(10);
    const near = [...pointsOn(p, exclude), ...pts].map(c => ({ c, d: G.dist(c, raw) })).filter(x => x.d < tol).sort((a, b) => a.d - b.d);
    // (unique points; the cycle restarts when the nearest point changes)
    const uniq = []; for (const x of near) if (!uniq.some(u => G.dist(u.c, x.c) < 0.01)) uniq.push(x);
    let out = null;
    if (uniq.length) {
      const k = uniq[0].c.join(","); if (k !== cycleKey) { cycleKey = k; cycle = 0; }
      const best = uniq[cycle % uniq.length].c; out = { q: [best[0], best[1]], kind: "point", choices: uniq.length };
    } else {
      cycleKey = "";
      if (!free) for (const g of M.elementsOf(p, "grid")) {
        if (g.id === exclude) continue;
        const { a, b } = g.geom, u = G.unit(G.sub(b, a)), f = G.add(a, G.mul(u, G.dot(G.sub(raw, a), u)));
        if (G.dist(f, raw) < tol * 0.6) { out = { q: [Math.round(f[0] * 100) / 100, Math.round(f[1] * 100) / 100], kind: "online" }; break; }
      }
    }
    if (!out && free) out = { q: raw, kind: "free" };
    if (!out) {
      const q = [Math.round(raw[0] / 5) * 5, Math.round(raw[1] / 5) * 5]; let kind = "step";
      if (ref) { if (Math.abs(raw[0] - ref[0]) < tol) { q[0] = ref[0]; kind = "vertical"; } if (Math.abs(raw[1] - ref[1]) < tol) { q[1] = ref[1]; kind = "horizontal"; } }
      out = { q, kind };
    }
    if (shift && ref && !free) out = { ...out, q: constrainOrtho(out.q, ref), kind: "ortho" };
    return out;
  }
  // the wall under a point on this plan, with t along its line; with below, also the walls of a lower level whose
  // top reaches this plan's level (a floor or roof made from the walls under it, picked in its own level's plan)
  const reachesUp = (g, z) => g.zb < z - 1 && g.zmax >= z - 1 && g.zmax <= z + 120;
  function wallAt(q, below = false) {
    const p = project(), ev = S.ev, z = M.elevationOf(p, S.level), zc = z + 120; let best = null;
    for (const w of M.elementsOf(p, "wall")) {
      const g = ev.geom(w.id); if (!g.plan.outline || !((g.zb <= zc && zc < g.zmax) || (below && reachesUp(g, z)))) continue;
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
  // the walls joined end to end with this one on its level, both ways, as long as each joint meets exactly one
  // other wall (an open or a closed chain; Tab highlights it)
  function connected(id) {
    const p = project(), w0 = M.element(p, id); if (!w0 || w0.category !== "wall") return null;
    const walls = M.elementsOf(p, "wall").filter(w => S.ev.values(w.id).baseConstraint === S.ev.values(id).baseConstraint);
    const out = [w0];
    for (const start of [w0.geom.b, w0.geom.a]) {
      let end = start;
      for (let guard = 0; guard < walls.length; guard++) {
        const next = walls.filter(w => !out.includes(w) && (G.dist(w.geom.a, end) < 1 || G.dist(w.geom.b, end) < 1));
        if (next.length !== 1) break;
        const w = next[0]; out.push(w); end = G.dist(w.geom.a, end) < 1 ? w.geom.b : w.geom.a;
      }
    }
    return out.map(w => w.id);
  }
  // the straight lines a pick-lines click may take: grids, wall location lines, separation lines, the edges of
  // floors, ceilings and roofs on this level
  function lineAt(q) {
    const p = project(), ev = S.ev, tol = plan.px(8); let best = null;
    const consider = (a, b, id) => { const d = G.segDist(q, a, b); if (d < tol && (!best || d < best.d)) best = { a: [a[0], a[1]], b: [b[0], b[1]], id, d }; };
    for (const e of p.elements) {
      const g = e.geom || {}, v = ev.values(e.id) || {};
      if (e.category === "grid") consider(g.a, g.b, e.id);
      else if (e.category === "wall" && v.baseConstraint === S.level) consider(g.a, g.b, e.id);
      else if (e.category === "separation" && v.level === S.level) consider(g.a, g.b, e.id);
      else if ((e.category === "floor" || e.category === "ceiling") && v.level === S.level && g.loop) g.loop.forEach((a, i) => consider(a, g.loop[(i + 1) % g.loop.length], e.id));
      else if (e.category === "roof" && v.baseLevel === S.level && g.edges) g.edges.forEach(x => consider(x.a, x.b, e.id));
    }
    return best;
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
    if (mode === "lines" && lines.length) {
      const loop = loopFromLines(lines.map(l => [l.a, l.b]));
      if (!loop) { notify(t("ui.linesOpen"), "error"); return; }
      return place("loop", loop);
    }
    if (mode === "poly" && pts.length >= 3) return place("loop", pts.slice());
    if ((S.tool === "floor" || S.tool === "roof") && mode === "walls" && picked.size >= 3) return fromWalls([...picked]);
    if (S.tool === "railing" && mode === "line" && pts.length >= 2) {
      const type = typeToPlace(project(), "railing");
      if (attempt(q => M.addRailing(q, { type, path: pts.slice(), level: S.level }), (out) => ({ select: [out[1]] }))) reset();
      return;
    }
    if (S.tool === "wall") return reset();
  }
  // ---- an arc's points after the last point: through q, or of a typed radius bulging toward the cursor
  function arcPoints(q, radius) {
    const A = pts.at(-1), B = arcEnd;
    const r = radius ? arcByRadius(A, B, radius, q) : arcThrough(A, B, q);
    return r ? r.points : null;
  }
  // the pieces of a finished arc: walls one after another, or points added to the sketch
  function takeArc(list) {
    const p = project(), tool = S.tool, lv = S.level;
    arcEnd = null;
    if (tool === "wall") {
      const type = typeToPlace(p, "wall"), up = above(p, lv), values = { ...(up ? { topConstraint: up.id } : {}), ...(S.locationLine && S.locationLine !== "wallCenter" ? { locationLine: S.locationLine } : {}) }, made = [];
      const ok = attempt(r => { let a = pts.at(-1), id; for (const b of list) { [r, id] = M.addWall(r, { type, a, b, level: lv, values }); made.push(id); a = b; } return r; }, { select: made });
      if (!ok) return;
      const B = list.at(-1);
      if (G.dist(B, pts[0]) < 1 && pts.length > 1) pts = []; else pts.push(...list);
      return;
    }
    pts.push(...list);
  }
  // ---- a click (or a typed length) at q
  function click(q, e = {}) {
    const p = project(), tool = S.tool, mode = modeOf(tool), lv = S.level;
    // an arc's end, then the point it passes through
    if (S.arc && arcAllowed(tool, mode) && pts.length) {
      if (!arcEnd) { if (G.dist(q, pts.at(-1)) >= 1) arcEnd = [q[0], q[1]]; draw(); return; }
      const list = arcPoints(q); if (!list) { notify(t("ui.arcBad"), "error"); return; }
      takeArc(list); draw(); return;
    }
    switch (tool) {
      case "select": {
        const id = e.id;
        if (!id) { if (!e.shiftKey) select([]); return; }
        if (chainHover && chainHover.includes(id)) { const c = chainHover; chainHover = null; select(e.shiftKey ? [...S.sel, ...c] : c); return; }
        if (e.shiftKey || e.metaKey || e.ctrlKey) select(S.sel.includes(id) ? S.sel.filter(x => x !== id) : [...S.sel, id]);
        else select([id]);
        return;
      }
      case "wall": {
        const type = typeToPlace(p, "wall"), up = above(p, lv), values = { ...(up ? { topConstraint: up.id } : {}), ...(S.locationLine && S.locationLine !== "wallCenter" ? { locationLine: S.locationLine } : {}) };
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
          const w = wallAt(q, true); if (!w) return;
          const c = picked.size || single ? null : chain(w.w.id);
          if (c) return fromWalls(c);
          if (picked.has(w.w.id)) picked.delete(w.w.id); else picked.add(w.w.id);
          break;
        }
        if (mode === "lines") {
          const l = lineAt(e.raw || q); if (!l) { notify(t("ui.hint.needLine"), "error"); return; }
          const i = lines.findIndex(x => G.dist(x.a, l.a) < 0.01 && G.dist(x.b, l.b) < 0.01);
          if (i >= 0) lines.splice(i, 1); else lines.push(l);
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
        if (tool === "ramp" && mode === "boundary") {
          if (pts.length < 2) { if (!pts.length || G.dist(q, pts[0]) >= 1) pts.push(q); break; }
          const r = rampFromBoundary(pts[0], pts[1], q); pts = [];
          if (!r) { notify(t("err.model.TOO_SHORT"), "error"); break; }
          const type = typeToPlace(p, "ramp");
          attempt(x => M.addRamp(x, { type, a: r.a, b: r.b, level: lv, values: { width: r.width } }), (out) => ({ select: [out[1]] }));
          break;
        }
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
      case "room": attempt(r => M.addRoom(r, { point: q, level: lv, values: S.roomTag === false ? { tag: false } : {} }), (out) => ({ select: [out[1]] })); return;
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
  // a ramp from its boundary: the start edge (two corners) and a point on the far edge
  function rampFromBoundary(c1, c2, c3) {
    const w = G.dist(c1, c2); if (w < 1) return null;
    let u = G.left(G.unit(G.sub(c2, c1))); const L = G.dot(G.sub(c3, c1), u);
    if (Math.abs(L) < 1) return null;
    if (L < 0) u = G.mul(u, -1);
    const a = G.lerp(c1, c2, 0.5);
    return { a, b: G.add(a, G.mul(u, Math.abs(L))), width: Math.round(w * 100) / 100, u, L: Math.abs(L) };
  }
  // ---- the selected element's handles: [{q, ref (Shift and snapping reference), mid (adds a point), shape(q)}]
  function handles(el) {
    const g = el.geom || {}, c = el.category, out = [];
    if (["wall", "stair", "ramp", "separation", "grid"].includes(c)) return [{ q: g.a, ref: g.b, shape: (q) => ({ a: q }) }, { q: g.b, ref: g.a, shape: (q) => ({ b: q }) }];
    if (c === "column" || c === "component") return [{ q: g.at, shape: (q) => ({ at: q }) }];
    if (c === "room") return [{ q: g.point, shape: (q) => ({ point: q }) }];
    if (c === "railing" && g.host) return [];
    if (c === "roof" && g.edges) {
      const E = g.edges, n = E.length;
      E.forEach((e, i) => out.push({ q: e.a, ref: E[(i + n - 1) % n].a, shape: (q) => ({ edges: E.map((x, j) => ({ ...x, a: j === i ? q : x.a, b: j === (i + n - 1) % n ? q : x.b })) }) }));
      E.forEach((e, i) => out.push({ q: G.lerp(e.a, e.b, 0.5), ref: e.a, mid: true, shape: (q) => ({ edges: [...E.slice(0, i), { ...e, b: q }, { ...e, a: q }, ...E.slice(i + 1)] }) }));
      return out;
    }
    const list = g.loop || g.path; if (!list) return [];
    const key = g.path ? "path" : "loop", closed = !g.path, n = list.length;
    list.forEach((q, i) => out.push({ q, ref: closed || i ? list[(i + n - 1) % n] : list[1], shape: (nq) => ({ [key]: list.map((x, j) => (j === i ? nq : x)) }) }));
    for (let i = 0; i < (closed ? n : n - 1); i++) out.push({ q: G.lerp(list[i], list[(i + 1) % n], 0.5), ref: list[i], mid: true, shape: (nq) => ({ [key]: [...list.slice(0, i + 1), nq, ...list.slice(i + 1)] }) });
    return out;
  }
  const selectedOne = () => (S.tool === "select" && S.sel.length === 1 ? M.element(project(), S.sel[0]) : null);
  // the outline a shape would have, for the drag preview
  function shapeLines(el, sh) {
    const g = { ...el.geom, ...sh };
    if (g.edges && el.category === "roof") return { d: ring(g.edges.map(x => x.a)) };
    if (el.category === "floor" || el.category === "ceiling" || el.category === "opening") return { d: ring(g.loop) };
    if (g.path) return { d: line(g.path) };
    if (g.a && g.b) return { d: line([g.a, g.b]) };
    return null;
  }
  // ---- what the tool would do, drawn over the plan
  function draw() {
    const nodes = [], tool = S.tool, mode = TOOLS[tool] ? modeOf(tool) : null, h = hover && hover.q;
    const dot = (q, c = "snap") => nodes.push(s("circle", { cx: q[0], cy: -q[1], r: plan.px(4), class: c }));
    if (tool !== "select" && h) dot(h, hover.kind === "point" ? "snap hit" : "snap");
    const arcing = S.arc && arcAllowed(tool, mode) && pts.length;
    if (arcing && arcEnd && h) {
      const list = arcPoints(h, null);
      nodes.push(s("path", { d: line([...pts, ...(list || [arcEnd])]), class: "sketch" + (list ? "" : " bad"), "data-preview": "arc" }));
      for (const q of pts) dot(q, "sketch-pt"); dot(arcEnd, "sketch-pt");
    } else if (tool === "ramp" && mode === "boundary" && pts.length && h) {
      const r = pts.length === 2 ? rampFromBoundary(pts[0], pts[1], h) : null;
      if (r) { const n = G.mul(r.u, r.L); nodes.push(s("path", { d: ring([pts[0], pts[1], G.add(pts[1], n), G.add(pts[0], n)]), class: "sketch" })); }
      else nodes.push(s("path", { d: line([...pts, h]), class: "sketch" }));
      for (const q of pts) dot(q, "sketch-pt");
    } else if (pts.length && h) {
      const all = [...pts, h];
      if ((tool === "floor" || tool === "ceiling" || tool === "roof" || tool === "shaft") && mode === "rect" || tool === "wall" && mode === "rect") nodes.push(s("path", { d: ring(rectLoop(pts[0], h)), class: "sketch" }));
      else if (tool === "rotate") nodes.push(s("path", { d: line([pts[0], h]) , class: "sketch" }));
      else nodes.push(s("path", { d: line(all) + (mode === "poly" && pts.length >= 2 ? line([h, pts[0]]) : ""), class: "sketch" }));
      for (const q of pts) dot(q, "sketch-pt");
      if (mode === "poly" && pts.length >= 3 && G.loopProblem([...pts, h])) nodes.push(s("path", { d: line([h, pts[0]]), class: "sketch bad" }));
    }
    if (mode === "lines") {
      for (const l of lines) nodes.push(s("path", { d: line([l.a, l.b]), class: "picked-line" }));
      if (hover && hover.line) nodes.push(s("path", { d: line([hover.line.a, hover.line.b]), class: "picked-line hover" }));
      const loop = lines.length >= 3 && loopFromLines(lines.map(l => [l.a, l.b]));
      if (loop) nodes.push(s("path", { d: ring(loop), class: "sketch" }));
    }
    if ((tool === "door" || tool === "window" || tool === "opening") && hover && hover.wall) {
      const { F, t: at } = hover.wall, ty = tool !== "opening" && typeToPlace(project(), tool), w = (ty && S.ev.typeValues(ty).width) || 90;
      nodes.push(s("path", { d: ring([F.at(at - w / 2, -2), F.at(at + w / 2, -2), F.at(at + w / 2, F.W + 2), F.at(at - w / 2, F.W + 2)]), class: "sketch" }));
    }
    if (mode === "walls") {   // the walls of the level below that reach this level, faint, pickable
      const p = project(), z = M.elevationOf(p, S.level);
      for (const w of M.elementsOf(p, "wall")) { const g = S.ev.geom(w.id); if (g.plan.outline && reachesUp(g, z)) nodes.push(s("path", { d: ring(g.plan.outline), class: "underlay", "data-underlay": w.id })); }
    }
    for (const id of picked) { const g = S.ev.geom(id); if (g.plan.outline) nodes.push(s("path", { d: ring(g.plan.outline), class: "picked" })); }
    // Tab: the chain under the cursor (or, in From walls, only the wall)
    const hl = chainHover || (mode === "walls" && hover && hover.wall ? (single || picked.size ? [hover.wall.w.id] : chain(hover.wall.w.id) || [hover.wall.w.id]) : null);
    for (const id of hl || []) { const g = S.ev.geom(id); if (g.plan && g.plan.outline) nodes.push(s("path", { d: ring(g.plan.outline), class: "picked chain", "data-chain": id })); }
    // the selected element's handles, and the shape being dragged
    const el = selectedOne();
    if (el) {
      if (drag && drag.q) { const sl = shapeLines(el, drag.h.shape(drag.q)); if (sl) nodes.push(s("path", { d: sl.d, class: "sketch", "data-preview": "drag" })); dot(drag.q, drag.kind === "point" || drag.kind === "online" ? "snap hit" : "snap"); }
      const r = plan.px(4.5);
      handles(el).forEach((hd, i) => {
        if (drag && drag.i === i) return;
        nodes.push(hd.mid ? s("circle", { cx: hd.q[0], cy: -hd.q[1], r, class: "handle mid", "data-handle": i })
          : s("rect", { x: hd.q[0] - r, y: -hd.q[1] - r, width: 2 * r, height: 2 * r, class: "handle", "data-handle": i }));
      });
    }
    plan.preview(nodes);
    let step = pts.length ? "next" : "first";
    let text = t(`hint.${tool}${mode ? "." + mode : ""}.${step}`, {});
    if (tool === "ramp" && mode === "boundary" && pts.length === 2) text = t("hint.ramp.boundary.third");
    if (arcing) text = t(arcEnd ? "hint.arc.through" : "hint.arc.end");
    if (tool === "select" && el && handles(el).length) text = t("hint.select.handles");
    const extra = [];
    if (hover && hover.choices > 1 && tool !== "select") extra.push(t("ui.tabSnaps", { n: hover.choices }));
    setHint(text + (extra.length ? "   " + extra.join("  ") : "") + (typed ? "   " + t("ui.typed", { value: typed }) : ""), drag ? drag.q : hover && hover.q);
  }
  // ---- events
  svg.addEventListener("pointermove", (e) => {
    inside = true;
    const raw = plan.toModel(e.clientX, e.clientY);
    if (drag) {
      const sn = snap(raw, false, { exclude: drag.id, ref: drag.h.ref, shift: e.shiftKey || shiftHeld });
      drag.q = sn.q; drag.kind = sn.kind; drag.moved = drag.moved || G.dist(raw, drag.start) > plan.px(2); last = raw; draw(); return;
    }
    const onWall = S.tool === "door" || S.tool === "window" || S.tool === "opening";
    const ref = S.arc && arcEnd ? null : pts.at(-1);
    hover = S.tool === "select" ? { q: raw } : snap(raw, S.tool === "room" || onWall, { ref, shift: e.shiftKey || shiftHeld });
    if (onWall || (modeOf(S.tool) === "walls")) hover.wall = wallAt(raw, !onWall);
    if (modeOf(S.tool) === "lines") hover.line = lineAt(raw);
    if (chainHover && !(S.tool === "select" || modeOf(S.tool) === "walls")) chainHover = null;
    if (chainHover) { const w = wallAt(raw); if (!w || !chainHover.includes(w.w.id)) chainHover = null; }
    last = raw; draw();
  });
  svg.addEventListener("pointerleave", () => { inside = false; if (!drag) { hover = null; chainHover = null; draw(); } });
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const raw = plan.toModel(e.clientX, e.clientY);
    const hEl = e.target.closest && e.target.closest("[data-handle]"), el = selectedOne();
    if (hEl && el) {
      const i = Number(hEl.dataset.handle), hd = handles(el)[i]; if (!hd) return;
      drag = { id: el.id, i, h: hd, q: hd.q.slice(), start: raw, kind: "point", moved: false };
      try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      draw(); return;
    }
    const shift = e.shiftKey || shiftHeld, ref = S.arc && arcEnd ? null : pts.at(-1);
    const sn = ["select", "room", "door", "window", "opening"].includes(S.tool) ? { q: raw } : snap(raw, false, { ref, shift: S.tool === "select" ? false : shift });
    hover = sn; typed = "";
    click(sn.q, { id: idAt(e), raw, shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey });
  });
  svg.addEventListener("pointerup", () => {
    if (!drag) return;
    const d = drag; drag = null;
    const el = M.element(project(), d.id);
    if (el && d.moved && d.q && (d.h.mid || G.dist(d.q, d.h.q) > 0.01)) attempt(r => M.reshape(r, d.id, d.h.shape([d.q[0], d.q[1]])));
    draw();
  });
  svg.addEventListener("dblclick", () => finish());
  window.addEventListener("keyup", (e) => { if (e.key === "Shift") { shiftHeld = false; } });
  window.addEventListener("blur", () => { shiftHeld = false; });
  function key(e) {
    if (e.key === "Shift") { shiftHeld = true; return false; }
    if (e.key === "Tab") return tab(e);
    if (S.tool === "select") { if (e.key === "Escape" && (chainHover || drag)) { chainHover = null; drag = null; draw(); return true; } return false; }
    if (e.key === "Escape") { if (arcEnd) { arcEnd = null; draw(); } else if (pts.length || picked.size || typed || lines.length) reset(); else setTool("select"); return true; }
    if (e.key === "Enter") {
      if (typed && pts.length && S.tool === "rotate") {   // a typed angle after the centre: counter-clockwise degrees
        const deg = Number(typed.replace(",", ".")), c = pts[0]; typed = "";
        if (!Number.isFinite(deg) || !deg) { notify(t("ui.badValue", { what: t("param.rotation") }), "error"); draw(); return true; }
        pts = []; attempt(r => M.rotate(r, S.sel, c, deg)); draw(); return true;
      }
      if (typed && pts.length) {
        const L = parseLength(typed, S.h.present.units.length); typed = "";
        if (S.arc && arcEnd) {   // a typed radius, bulging toward the cursor
          const list = L && L > 0 ? arcPoints(last || arcEnd, L) : null;
          if (!list) { notify(t("ui.arcBad"), "error"); draw(); return true; }
          takeArc(list); draw(); return true;
        }
        if (L && L > 0) { const a = pts.at(-1), d = G.unit(G.sub(last || G.add(a, [1, 0]), a)); click(G.add(a, G.mul(d, L))); }
        else draw();
        return true;
      }
      finish(); return true;
    }
    if (pts.length && (/^[0-9.,]$|^[mc]$/.test(e.key) || (S.tool === "rotate" && e.key === "-" && !typed))) { typed += e.key; draw(); return true; }
    if (pts.length && e.key === "Backspace" && typed) { typed = typed.slice(0, -1); draw(); return true; }
    // while drawing, Backspace and Delete never reach the selection (it may survive the switch to a drawing tool)
    if ((pts.length || picked.size || lines.length || arcEnd) && (e.key === "Backspace" || e.key === "Delete")) return true;
    return false;
  }
  // Tab: while drawing, the next snap point near the cursor; on a wall (Select, From walls), its chain
  function tab(e) {
    const mode = modeOf(S.tool), raw = last;
    if (!raw || (!inside && !drag)) return false;
    if (S.tool !== "select" && hover && hover.choices > 1) { cycle += e.shiftKey ? -1 + hover.choices : 1; hover = { ...hover, ...snap(raw, false, { ref: S.arc && arcEnd ? null : pts.at(-1) }) }; draw(); return true; }
    if (S.tool === "select") {
      const w = wallAt(raw); if (!w) return false;
      chainHover = chainHover ? null : connected(w.w.id); draw(); return true;
    }
    if (mode === "walls") { single = !single; draw(); return true; }
    return false;
  }
  return { setTool, key, finish, cancel: reset, dropArc: () => { arcEnd = null; draw(); }, draw, click, state: () => ({ pts: pts.slice(), picked: [...picked], typed, arcEnd, lines: lines.length, chain: chainHover ? chainHover.slice() : null, single, drag: !!drag, hover: hover && hover.q ? hover.q.slice() : null, choices: (hover && hover.choices) || 0 }) };
}
