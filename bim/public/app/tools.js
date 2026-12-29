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
import { P, ring, line } from "./views/pane.js";
import { S, project, attempt, notify, select, emit, openView } from "./ui/state.js";
import { t } from "./i18n.js";
import { parseLength } from "../core/units.js";
import { arcThrough, arcByRadius, loopFromLines, constrainOrtho } from "./sketch.js";
import { pathOf, arcMid, bulgeThrough } from "./geom/arc.js";
import * as VM from "./views/model.js";
import * as X from "./modify.js";
import { effective } from "./views/effective.js";
import { refsAt, describe as describeRef } from "./views/refs.js";
import { tempOf } from "./ui/state.js";
import { ANNOT_TOOLS, ANNOT_GROUP, createAnnot } from "./annot-tools.js";

export const TOOLS = {
  select: {}, wall: { cat: "wall", modes: ["line", "rect"] },
  floor: { cat: "floor", modes: ["walls", "rect", "poly", "lines"] }, ceiling: { cat: "ceiling", modes: ["auto", "rect", "poly", "lines"] },
  roof: { cat: "roof", modes: ["walls", "rect", "poly", "lines"] },
  door: { cat: "door" }, window: { cat: "window" }, opening: {}, shaft: { modes: ["rect", "poly", "lines"] },
  stair: { cat: "stair" }, ramp: { cat: "ramp", modes: ["run", "boundary"] }, railing: { cat: "railing", modes: ["line", "host"] },
  room: {}, separation: {}, grid: {}, column: { cat: "column", lib: "column.rect" }, component: { cat: "component", lib: "component.table" },
  move: { sel: true }, copy: { sel: true }, rotate: { sel: true },
  // P2a views (A): views drawn from the active one; the modify tools (p2a-spec.md §6, §11)
  section: {}, elevation: {}, callout: { modes: ["detail", "view", "reference"] }, camera: {},
  trim: { modes: ["corner", "single", "multiple"] }, align: {}, offset: {}, mirror: { sel: true, modes: ["pick", "draw"] },
  split: {}, splitgap: {}, array: { sel: true, modes: ["linear", "radial"] }, scale: { sel: true },
  pin: { sel: true, command: true }, clip: { sel: true, command: true }, paste: { modes: ["levels", "same", "current", "views", "pickedLevel"] },
  // P2a annotation (B): annot-tools.js
  ...ANNOT_TOOLS,
};
export const GROUPS = [["select"], ["wall", "door", "window", "opening"], ["floor", "ceiling", "roof", "shaft"], ["stair", "ramp", "railing"], ["room", "separation"], ["column", "component", "grid"], ["move", "copy", "rotate"],
  ["section", "elevation", "callout", "camera"], ["trim", "align", "offset", "mirror", "split", "splitgap", "array", "scale", "pin", "clip", "paste"], ANNOT_GROUP];
// the tools the active view offers: plans every tool; ceiling plans the ceiling and grid tools; other 2D views the
// callout, the modify tools that work in them, and select (p2a-spec.md §11; B adds the annotation group)
const MODEL_TOOLS = new Set(GROUPS.slice(1, 7).flat());
export function toolsFor(drawAs) {
  if (drawAs === "plan") return GROUPS;
  // (P2b) a sheet: select, revision clouds and their tags (ui/sheets.js has the sheet's own commands in the strip)
  if (drawAs === "sheet") return [["select"], ["revcloud", "tag"]];
  const keep = (id) => {
    if (ANNOT_TOOLS[id]) return id !== "modeltext" && drawAs !== "3d";   // (B: every 2D view; model text in plans)
    if (drawAs === "ceiling") return !MODEL_TOOLS.has(id) || ["ceiling", "grid", "move", "copy", "rotate"].includes(id);
    if (MODEL_TOOLS.has(id) || id === "camera" || id === "elevation") return false;
    if (id === "section") return false;
    if (drawAs === "drafting") return ["select", "align", "offset", "mirror", "split", "splitgap", "array", "scale", "pin", "clip", "paste", "move", "copy", "rotate"].includes(id);
    return true;
  };
  return GROUPS.map(g => g.filter(keep)).filter(g => g.length);
}
// (B) the annotation tools that pick what is under the cursor, not a snapped point
const NO_SNAP = new Set(["tag", "roomtag", "dim", "witness"]);
export const modeOf = (tool) => (TOOLS[tool].modes ? (S.mode[tool] && TOOLS[tool].modes.includes(S.mode[tool]) ? S.mode[tool] : TOOLS[tool].modes[0]) : null);
// the types a tool may place: [{id, family, name}] of every family of its category
export function typesFor(p, cat) {
  const out = [];
  // (a masking region has a tool of its own: the filled region tool lists the filled region types only)
  for (const f of p.families) if (f.category === cat && !(cat === "opening") && !(cat === "region" && f.libraryId === "sys.masking")) for (const ty of f.types) out.push({ id: ty.id, family: f });
  return out;
}
export function typeToPlace(p, cat) {
  const list = typesFor(p, cat), want = S.place[cat];
  return (list.find(x => x.id === want) || list[0] || {}).id;
}
// the sketches that take an arc for their next piece (the "Arc" box)
export const arcAllowed = (tool, mode) => (tool === "wall" && mode === "line") || (tool === "railing" && mode === "line") || mode === "poly";
const above = (p, levelId) => { const z = M.elevationOf(p, levelId); return M.levels(p).find(l => l.values.elevation > z + 1e-9) || null; };

// (P2b) handles of other categories (ui/sheets.js: a viewport's box, its title and extension line): fn(el) -> handles | null
const HANDLES = [];
export function registerHandles(fn) { HANDLES.push(fn); }
const onSheet = () => !!(S.sheet && !S.active);
export function createTools(plan, { setHint, openTagAll }) {
  let pts = [], hover = null, typed = "", picked = new Set(), last = null, inside = false;   // inside: the pointer is over the plan (Tab belongs to the page otherwise)
  let arcEnd = null, lines = [], chainHover = null, single = false, cycle = 0, cycleKey = "", drag = null, shiftHeld = false, boxDrag = null;
  const svg = plan.svg;
  const reset = () => { pts = []; typed = ""; picked = new Set(); arcEnd = null; lines = []; chainHover = null; single = false; pick2 = null; AT.cancel(); draw(); };
  const AT = createAnnot(plan, { typeToPlace, openTagAll: () => openTagAll && openTagAll(), last: () => last });
  function setTool(id) {
    if (!TOOLS[id]) return;
    S.tool = id; reset();
    const T = TOOLS[id], p = project();
    if (T.lib && !typesFor(p, T.cat).length) attempt(q => M.loadFamily(q, T.lib));
    if (T.sel && !S.sel.length) notify(t("ui.hint.needSelection"));
    if (AT.owns(id)) AT.activate(id);
    if (T.command) { command(id); S.tool = "select"; }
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
        case "wall": { const eg = ev.geom(e.id); if (!eg.plan.outline || v.baseConstraint !== S.level && !(eg.zb <= z + 120 && z + 120 < eg.zmax)) break; cand.push(g.a, g.b, arcMid(g.a, g.b, g.bulge)); break; }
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
    // (on a sheet: paper millimetres, no model points; whole millimetres)
    if (onSheet()) { const q = free ? raw : [Math.round(raw[0]), Math.round(raw[1])]; return shift && ref && !free ? { q: constrainOrtho(q, ref), kind: "ortho" } : { q, kind: "step" }; }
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
      const nr = g.frame.near(q);
      if (!G.inside(q, g.plan.outline) && nr.d > g.frame.W / 2 + plan.px(6)) continue;
      const d = nr.d; if (!best || d < best.d) best = { w, d, t: w.geom.bulge ? nr.t : G.dot(G.sub(q, w.geom.a), g.frame.u), F: g.frame };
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
    if (AT.owns(S.tool)) { AT.finish(S.tool, mode); draw(); return; }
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
      // (O-T, behaviour-map §34 T4) one true arc wall from the last point to the arc's end
      const a0 = pts.at(-1), b0 = list.at(-1), bulge = list.length > 1 ? bulgeThrough(a0, b0, list[0]) : null;
      const ok = attempt(r => { let id; [r, id] = M.addWall(r, { type, a: a0, b: b0, level: lv, values, bulge: bulge || 0 }); made.push(id); return r; }, { select: made });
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
        S.cropSel = false; S.markSel = null;
        // a view's marker (a double click opens it; a section's line is selected, with its handles) or the crop region
        if (id && !M.element(p, id)) { if (id === S.view) S.cropSel = true; else if (VM.view(p, id)?.kind === "section" && planLike()) S.markSel = id; select([]); return; }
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
      // (Tag on placement: a room tag in the active view at the point, p2a-spec.md §5.2)
      case "room": attempt(r => { let id; [r, id] = M.addRoom(r, { point: q, level: lv }); if (S.roomTag !== false && S.view) [r] = VM.placeTag(r, { view: S.view, host: id, at: q }); return [r, id]; }, (out) => ({ select: [out[1]] })); return;
      case "column": case "component": {
        const type = typeToPlace(p, tool); if (!type) return;
        attempt(r => (tool === "column" ? M.addColumn : M.addComponent)(r, { type, at: q, level: lv }), (out) => ({ select: [out[1]] }));
        return;
      }
      case "section": case "elevation": case "callout": case "camera": case "trim": case "align": case "offset": case "mirror":
      case "split": case "splitgap": case "array": case "scale": case "paste":
        if (p2a(tool, mode, q, e) !== "keep") draw();
        return;
      default:
        if (AT.owns(tool)) { AT.click(tool, mode, q, e); draw(); return; }
      case "move": case "copy": case "rotate": {
        if (!S.sel.length) { notify(t("ui.hint.needSelection"), "error"); return; }
        if (!pts.length) { pts = [q]; break; }
        const a = pts[0]; pts = [];
        // (O-T, behaviour-map §34 U30: without Disjoin, moved walls keep their joins with the walls left in place)
        if (tool === "move") attempt(r => (opt().disjoin ? M.move(r, S.sel, G.sub(q, a)) : M.moveJoined(r, S.sel, G.sub(q, a))));
        else if (tool === "copy") attempt(r => M.copy(r, S.sel, G.sub(q, a)), (out) => ({ select: out[1] }));
        else { const deg = Math.round(Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI / 5) * 5; if (deg) attempt(r => M.rotate(r, S.sel, a, deg)); }
        break;
      }
    }
    draw();
  }
  // ---- P2a views (A): view tools and modify tools
  const opt = () => (S.opts = S.opts || { dist: 200, copy: false, chain: false, mirrorCopy: true, gap: 2, count: 3, moveTo: "second", angle: 360, factor: 2, pasteLevels: [], pasteViews: [], lock: false });
  // the linear element nearest a point of the active view (walls, separation lines, grids, two-point railings, and
  // the view's own detail lines)
  // (O-T) the linear elements the active view shows, as linearAt takes them (for Trim/Extend multiple's box)
  function linearIds() {
    const p = project(), host = VM.annotHost(p, S.view);
    return p.elements.filter(e => { const L = X.linearOf(e); if (!L || !L.get(e)) return false; if (e.geom.view ? e.geom.view !== host : !planLike()) return false; return !!e.geom.view || e.category === "grid" || onLevel(e); }).map(e => e.id);
  }
  function linearAt(q) {
    const p = project(), tol = plan.px(8), host = VM.annotHost(p, S.view); let best = null;
    for (const e of p.elements) {
      const L = X.linearOf(e); if (!L) continue;
      if (e.geom.view ? e.geom.view !== host : !planLike()) continue;
      if (!e.geom.view && e.category !== "grid" && !onLevel(e)) continue;
      const seg = L.get(e); if (!seg) continue;
      // (a grid under a wall, as when a wall stands on its grid line, gives way to the wall: our rule)
      const d0 = G.segDist(q, seg[0], seg[1]), d = d0 + (e.category === "grid" ? plan.px(3) : 0);
      if (d0 < tol && (!best || d < best.d)) best = { id: e.id, a: seg[0], b: seg[1], d };
    }
    return best;
  }
  const planLike = () => { const d = effOf(); return d && (d.drawAs === "plan" || d.drawAs === "ceiling"); };
  const effOf = () => (S.view ? effective(project(), S.view, tempOf()) : null);
  const onLevel = (e) => { const v = S.ev.values(e.id) || {}; return [v.baseConstraint, v.level, v.baseLevel].includes(S.level) || e.category === "grid"; };
  let pick2 = null;   // what an operation of several clicks has picked so far
  function p2a(tool, mode, q, e) {
    const p = project(), ev = S.ev, o = opt();
    switch (tool) {
      case "section": {
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0]; pts = [];
        // (the new section opens in its tab, fitted, and the Select tool comes back: tip.section, tasarim.md task 4)
        const made = attempt(r => VM.addSection(r, { a, b: q }), (out) => { notify(t("ui.v.made", { name: VM.view(out[0], out[1]).name })); return { select: [] }; });
        if (made) { setTool("select"); openView(made[1]); }
        return;
      }
      case "elevation": {
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0]; pts = [];
        const dir = Math.round(Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI / 90) * 90;
        attempt(r => VM.addElevation(r, { at: a, dir: ((dir % 360) + 360) % 360 }), (out) => { notify(t("ui.v.made", { name: VM.view(out[0], out[1]).name })); return { select: [] }; });
        return;
      }
      case "callout": {
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0]; pts = [];
        const box = [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[0], q[0]), Math.max(a[1], q[1])];
        if (mode === "reference") { if (!S.refTarget) { notify(t("ui.v.needTarget"), "error"); return; } attempt(r => VM.addRefCallout(r, VM.annotHost(r, S.view), { box, target: S.refTarget })); return; }
        attempt(r => VM.addCallout(r, VM.annotHost(r, S.view), { box, subtype: mode }), (out) => { notify(t("ui.v.made", { name: VM.view(out[0], out[1]).name })); return { select: [] }; });
        return;
      }
      case "camera": {
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0], z = M.elevationOf(p, S.level) + 160; pts = [];
        const out = attempt(r => VM.add3D(r, { camera: { eye: [a[0], a[1], z], target: [q[0], q[1], z], persp: true } }));
        if (out) { S.view3d = out[1]; notify(t("ui.v.made", { name: VM.view(project(), out[1]).name })); emit("view"); }
        return;
      }
      case "trim": {
        const L = linearAt(e.raw || q); if (!L) { notify(t("ui.hint.needLinear"), "error"); return; }
        if (mode === "corner") {
          if (!pick2) { pick2 = { a: { id: L.id, keep: q } }; picked = new Set([L.id]); return; }
          const a = pick2.a; pick2 = null; picked = new Set();
          attempt(r => X.trimExtend(r, S.ev, { mode: "corner", a, b: { id: L.id, keep: q } }));
          return;
        }
        if (!pick2) { pick2 = { boundary: L.id }; picked = new Set([L.id]); return; }
        if (L.id === pick2.boundary) return;
        attempt(r => X.trimExtend(r, S.ev, { mode: "single", boundary: pick2.boundary, target: { id: L.id, keep: q } }));
        if (mode === "single") { pick2 = null; picked = new Set(); }
        return;
      }
      case "align": {
        const refs = refsAt(p, ev, S.view, e.raw || q, plan.px(8));
        if (!refs.length) { notify(t("ui.hint.needRef"), "error"); return; }
        if (!pick2) { pick2 = { reference: refs[0] }; notify(t("ui.m.reference", { what: describeRef(p, refs[0]) })); return; }
        const reference = pick2.reference; pick2 = null;
        const target = refs.find(r => r.el !== reference.el) || refs[0];
        attempt(r => X.align(r, S.ev, { view: S.view, reference, target, lock: !!o.lock }));
        return;
      }
      case "offset": {
        const L = linearAt(e.raw || q); if (!L) { notify(t("ui.hint.needLinear"), "error"); return; }
        attempt(r => X.offset(r, S.ev, { ids: [L.id], dist: o.dist, side: e.raw || q, copy: !!o.copy, chain: !!o.chain }), (out) => ({ select: out[1] }));
        return;
      }
      case "mirror": {
        if (!S.sel.length) { notify(t("ui.hint.needSelection"), "error"); return; }
        let axis = null;
        if (mode === "pick") { const L = linearAt(e.raw || q); if (!L) { notify(t("ui.hint.needLinear"), "error"); return; } axis = { a: L.a, b: L.b }; }
        else { if (!pts.length) { pts = [q]; return; } axis = { a: pts[0], b: q }; pts = []; }
        attempt(r => X.mirror(r, S.ev, S.sel, axis, { copy: o.mirrorCopy !== false }), (out) => ({ select: out[1] }));
        return;
      }
      case "split": case "splitgap": {
        const L = linearAt(e.raw || q); if (!L) { notify(t("ui.hint.needLinear"), "error"); return; }
        const u = G.unit(G.sub(L.b, L.a)), at = G.add(L.a, G.mul(u, G.dot(G.sub(q, L.a), u)));
        attempt(r => X.split(r, S.ev, L.id, at, { gap: tool === "splitgap" ? o.gap : 0 }), (out) => ({ select: out[1] }));
        return;
      }
      case "array": {
        if (!S.sel.length) { notify(t("ui.hint.needSelection"), "error"); return; }
        // radial: a click places the centre of rotation (another click moves it); the angle is typed, then Enter
        // (Enter alone takes the Angle option)
        if (mode === "radial") { pts = [q]; return; }
        if (!pts.length) { pts = [q]; return; }
        const a = pts[0]; pts = [];
        attempt(r => X.array(r, S.ev, S.sel, { kind: "linear", vector: G.sub(q, a), count: o.count, moveTo: o.moveTo }), (out) => ({ select: out[1] }));
        return;
      }
      case "scale": {
        if (!S.sel.length) { notify(t("ui.hint.needSelection"), "error"); return; }
        attempt(r => X.scale(r, S.ev, S.sel, q, o.factor));
        return;
      }
      case "paste": return "keep";
    }
    return "keep";
  }
  // the tools that act at once on the selection: pin / unpin, copy to the clipboard
  function command(id) {
    const p = project();
    if (!S.sel.length) return;
    if (id === "pin") { const all = S.sel.every(x => M.element(p, x)?.pinned); attempt(r => (all ? X.unpin(r, S.sel) : X.pin(r, S.sel))); notify(t(all ? "ui.m.unpinned" : "ui.m.pinned", { n: S.sel.length })); }
    if (id === "clip") { try { S.clip = X.clip(p, S.sel, S.view); notify(t("ui.m.copied", { n: S.clip.elements.length })); } catch (e) { notify(t(e.key || "ui.failed", e.args || {}), "error"); } }
  }
  function paste(mode) {
    const o = opt(); if (!S.clip) { notify(t("ui.m.clipEmpty"), "error"); return; }
    const how = mode === "levels" ? { mode, levels: o.pasteLevels } : mode === "views" ? { mode, views: o.pasteViews } : mode === "current" ? { mode, view: S.view } : mode === "pickedLevel" ? { mode, level: o.pasteLevel || S.level } : { mode: "same" };
    const out = attempt(r => X.pasteAligned(r, S.ev, S.clip, how), (res) => ({ select: res[1] }));
    if (out && out[2] && out[2].dropped) notify(t("ui.m.dropped", { n: out[2].dropped }));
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
    for (const fn of HANDLES) { const x = fn(el); if (x) return x; }
    const ah = AT.handles(el); if (ah) return ah;   // (B: annotation elements)
    if (c === "sectionmark") {
      // (the far edge: the line's middle moved by the depth towards where it looks; dragged, it sets the depth)
      const sc = el.sec, along = G.unit(G.sub(sc.b, sc.a)), look = G.mul(G.left(along), sc.look), mid = G.lerp(sc.a, sc.b, 0.5);
      return [{ q: sc.a, ref: sc.b, shape: (q) => ({ section: { ...sc, a: q } }) }, { q: sc.b, ref: sc.a, shape: (q) => ({ section: { ...sc, b: q } }) },
        { q: G.add(mid, G.mul(look, sc.far)), ref: mid, mid: true, shape: (q) => ({ section: { ...sc, far: Math.max(1, Math.round(G.dot(G.sub(q, mid), look))) } }) }];
    }
    if (c === "crop") {
      const b = el.box, fix = (i, q) => { const n = b.slice(); if (i === 0 || i === 3) n[0] = q[0]; else n[2] = q[0]; if (i === 0 || i === 1) n[1] = q[1]; else n[3] = q[1]; return { box: [Math.min(n[0], n[2]), Math.min(n[1], n[3]), Math.max(n[0], n[2]), Math.max(n[1], n[3])] }; };
      return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map((q, i) => ({ q, shape: (nq) => fix(i, nq) }));
    }
    // a level in a section or an elevation: dragged up or down, it sets the level's elevation (§3.7)
    if (c === "level") { const e = effOf(); if (!e || !e.section) return []; const fr = plan.drawing && plan.drawing(); const u1 = fr ? fr.extent[2] : 0; return [{ q: [u1, el.values.elevation], ref: [u1 - 100, el.values.elevation], shape: (q) => ({ elevation: Math.round(q[1]) }) }]; }
    // (O-T, behaviour-map §34 U30) a wall also has a control in its middle that drags the whole wall (M.dragWall:
    // at right angles to itself while an end is joined to a wall left in place; Shift held frees it)
    // (an arc wall: the middle of its arc is a handle too, dragged it sets the bulge; the move control sits on the arc,
    // a quarter of its length from the start, so it is on the wall and apart from the bulge handle)
    if (c === "wall") return [{ q: g.a, ref: g.b, shape: (q) => ({ a: q }) }, { q: g.b, ref: g.a, shape: (q) => ({ b: q }) }, { q: g.bulge ? (() => { const P = pathOf(g); return P.at(P.L / 4); })() : G.lerp(g.a, g.b, 0.5), wallMove: true },
      ...(g.bulge ? [{ q: arcMid(g.a, g.b, g.bulge), mid: true, shape: (q) => ({ bulge: bulgeThrough(g.a, g.b, q) || 0 }) }] : [])];
    if (["stair", "ramp", "separation", "grid"].includes(c)) return [{ q: g.a, ref: g.b, shape: (q) => ({ a: q }) }, { q: g.b, ref: g.a, shape: (q) => ({ b: q }) }];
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
  const selectedOne = () => {
    if (S.tool !== "select") return null;
    if (S.sel.length === 1) return M.element(project(), S.sel[0]);
    // the active view's crop region, picked on its edge (p2a-spec.md §3.6): its corners are handles
    const e = S.cropSel && effOf(); if (e && e.crop && e.crop.on && e.crop.visible && e.crop.box) return { id: S.view, category: "crop", geom: {}, box: e.crop.box };
    // a section's line picked in a plan: its two ends and its depth (the far edge) are handles
    const v = S.markSel && planLike() && VM.view(project(), S.markSel);
    if (v && v.kind === "section" && !v.primary && v.section) return { id: v.id, category: "sectionmark", geom: {}, sec: v.section };
    return null;
  };
  // the outline a shape would have, for the drag preview
  function shapeLines(el, sh) {
    if (sh.box) { const b = sh.box; return { d: ring([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]) }; }
    if (sh.section) { const sc = sh.section, look = G.mul(G.left(G.unit(G.sub(sc.b, sc.a))), sc.look), f = G.mul(look, sc.far); return { d: ring([sc.a, sc.b, G.add(sc.b, f), G.add(sc.a, f)]) }; }
    if (sh.elevation !== undefined) { const e = plan.drawing && plan.drawing(); return e ? { d: line([[e.extent[0], sh.elevation], [e.extent[2], sh.elevation]]) } : null; }
    const g = { ...el.geom, ...sh };
    if (g.edges && el.category === "roof") return { d: ring(g.edges.map(x => x.a)) };
    if (el.category === "floor" || el.category === "ceiling" || el.category === "opening") return { d: ring(g.loop) };
    if (g.path) return { d: line(g.path) };
    if (g.a && g.b && el.category === "wall" && g.bulge) { const P = pathOf(g), n = Math.max(2, Math.ceil(P.L / 20)); return { d: line(Array.from({ length: n + 1 }, (_, i) => P.at(P.L * i / n))) }; }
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
      if (drag && drag.q && drag.h.wallMove) {
        // (the dragged wall and the neighbours that follow it, as the kernel would leave them)
        try { const q = M.dragWall(project(), el.id, G.sub(drag.q, drag.h.q), { free: drag.free }), before = project();
          for (const w of M.elementsOf(q, "wall")) { const o = M.element(before, w.id); if (o && (o.geom.a !== w.geom.a || o.geom.b !== w.geom.b)) { const sl = shapeLines(w, {}); if (sl) nodes.push(s("path", { d: sl.d, class: "sketch", "data-preview": "drag" })); } } } catch { /* refused: nothing drawn */ }
      }
      if (drag && drag.q) { const sl = drag.h.shape ? shapeLines(el, drag.h.shape(drag.q)) : null; if (sl) nodes.push(s("path", { d: sl.d, class: "sketch", "data-preview": "drag" })); dot(drag.q, drag.kind === "point" || drag.kind === "online" ? "snap hit" : "snap"); }
      const r = plan.px(4.5);
      handles(el).forEach((hd, i) => {
        if (drag && drag.i === i) return;
        nodes.push(hd.mid ? s("circle", { cx: hd.q[0], cy: -hd.q[1], r, class: "handle mid" + (hd.witness !== undefined ? " witness" : ""), "data-handle": i })
          : hd.wallMove ? s("path", { d: `M${hd.q[0] - r * 1.4} ${-hd.q[1]}L${hd.q[0]} ${-hd.q[1] - r * 1.4}L${hd.q[0] + r * 1.4} ${-hd.q[1]}L${hd.q[0]} ${-hd.q[1] + r * 1.4}Z`, class: "handle move", "data-handle": i, "data-move-handle": "1" })
          : s("rect", { x: hd.q[0] - r, y: -hd.q[1] - r, width: 2 * r, height: 2 * r, class: "handle" + (hd.text !== undefined ? " text" : ""), "data-handle": i }));
      });
    }
    if (boxDrag && boxDrag.moved) { const a = boxDrag.start, b = boxDrag.q; nodes.push(s("path", { d: ring([a, [b[0], a[1]], b, [a[0], b[1]]]), class: "sketch" + (b[0] > a[0] ? "" : " crossing"), "data-preview": "trimbox" })); }
    if (AT.owns(tool)) nodes.push(...AT.preview(tool, mode, hover));
    plan.preview(nodes);
    let step = pts.length || pick2 ? "next" : "first";
    let text = AT.owns(tool) ? AT.hint(tool, mode) : t(`hint.${tool}${mode ? "." + mode : ""}.${step}`, {});
    if (tool === "ramp" && mode === "boundary" && pts.length === 2) text = t("hint.ramp.boundary.third");
    if (arcing) text = t(arcEnd ? "hint.arc.through" : "hint.arc.end");
    if (tool === "select" && el && handles(el).length) text = t(el.category === "wall" ? "hint.select.wall" : el.category === "dimension" ? "hint.select.dim" : "hint.select.handles");
    const extra = [];
    if (hover && hover.choices > 1 && tool !== "select") extra.push(t("ui.tabSnaps", { n: hover.choices }));
    setHint(text + (extra.length ? "   " + extra.join("  ") : "") + (typed ? "   " + t("ui.typed", { value: typed }) : ""), drag ? drag.q : hover && hover.q);
  }
  // ---- events
  svg.addEventListener("pointermove", (e) => {
    inside = true;
    const raw = plan.toModel(e.clientX, e.clientY);
    if (boxDrag) { boxDrag.q = raw; boxDrag.moved = boxDrag.moved || G.dist(raw, boxDrag.start) > plan.px(4); last = raw; draw(); return; }
    if (drag) {
      const sn = snap(raw, false, { exclude: drag.id, ref: drag.h.ref, shift: e.shiftKey || shiftHeld });
      drag.q = sn.q; drag.kind = sn.kind; drag.free = e.shiftKey || shiftHeld; drag.moved = drag.moved || G.dist(raw, drag.start) > plan.px(2); last = raw; draw(); return;
    }
    const onWall = S.tool === "door" || S.tool === "window" || S.tool === "opening";
    const ref = S.arc && arcEnd ? null : pts.at(-1);
    hover = S.tool === "select" ? { q: raw } : snap(raw, S.tool === "room" || onWall || NO_SNAP.has(S.tool), { ref, shift: e.shiftKey || shiftHeld });
    hover.raw = raw;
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
    // (O-T, behaviour-map §34 T3) Trim/Extend multiple, once the boundary is picked: a press away from any linear
    // element starts a selection box
    if (S.tool === "trim" && modeOf("trim") === "multiple" && pick2 && pick2.boundary && !linearAt(raw)) {
      boxDrag = { start: raw, q: raw, moved: false };
      try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
      return;
    }
    const shift = e.shiftKey || shiftHeld, ref = S.arc && arcEnd ? null : pts.at(-1);
    const sn = ["select", "room", "door", "window", "opening", ...NO_SNAP].includes(S.tool) ? { q: raw } : snap(raw, false, { ref, shift: S.tool === "select" ? false : shift });
    hover = sn; typed = "";
    click(sn.q, { id: idAt(e), raw, shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey });
  });
  svg.addEventListener("pointerup", () => {
    if (boxDrag) {
      const b = boxDrag; boxDrag = null;
      // left to right: only what lies wholly in the box; right to left: everything it touches; the side where the
      // box started is kept
      if (b.moved) attempt(r => X.trimExtend(r, S.ev, { mode: "multiple", boundary: pick2.boundary, box: [b.start, b.q], start: b.start, inside: b.q[0] > b.start[0], among: linearIds() }));
      else notify(t("ui.hint.needLinear"), "error");
      draw(); return;
    }
    if (!drag) return;
    const d = drag; drag = null;
    const el = M.element(project(), d.id);
    // (a control that is clicked or dropped, not reshaped: a dimension's witness line, O-T)
    if (el && d.h.wallMove) { if (d.moved && d.q) attempt(r => M.dragWall(r, d.id, G.sub(d.q, d.h.q), { free: d.free })); draw(); return; }
    if (el && (d.h.click || d.h.drop)) { if (!d.moved && d.h.click) d.h.click(); else if (d.moved && d.q && d.h.drop) d.h.drop([d.q[0], d.q[1]]); draw(); return; }
    if (el && d.moved && d.q && (d.h.mid || G.dist(d.q, d.h.q) > 0.01)) {
      const sh = d.h.shape([d.q[0], d.q[1]]);
      if (el.category === "level") attempt(r => M.setParamMoving(r, d.id, "elevation", sh.elevation));
      else attempt(r => M.reshape(r, d.id, sh));
    } else if (!el && d.id === S.markSel && d.moved && d.q) {
      const sh = d.h.shape([d.q[0], d.q[1]]);
      if (G.dist(sh.section.a, sh.section.b) >= 1) attempt(r => VM.setView(r, d.id, { section: sh.section }));
    } else if (!el && d.id === S.view && d.moved && d.q) {
      const sh = d.h.shape([d.q[0], d.q[1]]), cur = effOf().crop;
      attempt(r => VM.setView(r, S.view, { crop: { ...cur, box: sh.box } }));
    }
    draw();
  });
  svg.addEventListener("dblclick", () => finish());
  window.addEventListener("keyup", (e) => { if (e.key === "Shift") { shiftHeld = false; } });
  window.addEventListener("blur", () => { shiftHeld = false; });
  function key(e) {
    if (e.key === "Shift") { shiftHeld = true; return false; }
    if (e.key === "Tab") return tab(e);
    if (S.tool === "select") { if (e.key === "Escape" && (chainHover || drag)) { chainHover = null; drag = null; draw(); return true; } return false; }
    if (e.key === "Escape" && boxDrag) { boxDrag = null; draw(); return true; }
    if (e.key === "Escape") { if (arcEnd) { arcEnd = null; draw(); } else if (pts.length || picked.size || typed || lines.length || pick2 || AT.busy()) reset(); else setTool("select"); return true; }
    if (e.key === "Enter") {
      if (pts.length && S.tool === "array" && modeOf("array") === "radial") {   // the angle after the centre (Enter alone: the Angle option)
        const o = opt(), deg = typed ? Number(typed.replace(",", ".")) : o.angle, c = pts[0]; typed = "";
        if (!Number.isFinite(deg) || !deg) { notify(t("ui.badValue", { what: t("ui.o.angle") }), "error"); draw(); return true; }
        o.angle = deg; pts = [];
        attempt(r => X.array(r, S.ev, S.sel, { kind: "radial", center: c, angle: deg, count: o.count, moveTo: o.moveTo }), (out) => ({ select: out[1] }));
        draw(); return true;
      }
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
        // (to a micrometre: the cursor's direction carries the screen's rounding)
        if (L && L > 0) { const a = pts.at(-1), d = G.unit(G.sub(last || G.add(a, [1, 0]), a)), q = G.add(a, G.mul(d, L)); click(q.map(x => Math.round(x * 1e4) / 1e4)); }
        else draw();
        return true;
      }
      finish(); return true;
    }
    if (pts.length && (/^[0-9.,]$|^[mc]$/.test(e.key) || ((S.tool === "rotate" || S.tool === "array") && e.key === "-" && !typed))) { typed += e.key; draw(); return true; }
    if (pts.length && e.key === "Backspace" && typed) { typed = typed.slice(0, -1); draw(); return true; }
    // while drawing, Backspace and Delete never reach the selection (it may survive the switch to a drawing tool)
    if ((pts.length || picked.size || lines.length || arcEnd) && (e.key === "Backspace" || e.key === "Delete")) return true;
    return false;
  }
  // Tab: while drawing, the next snap point near the cursor; on a wall (Select, From walls), its chain
  function tab(e) {
    const mode = modeOf(S.tool), raw = last;
    if (!raw || (!inside && !drag)) return false;
    if (AT.owns(S.tool) && AT.tab(raw)) { draw(); return true; }
    if (S.tool !== "select" && hover && hover.choices > 1) { cycle += e.shiftKey ? -1 + hover.choices : 1; hover = { ...hover, ...snap(raw, false, { ref: S.arc && arcEnd ? null : pts.at(-1) }) }; draw(); return true; }
    if (S.tool === "select") {
      const w = wallAt(raw); if (!w) return false;
      chainHover = chainHover ? null : connected(w.w.id); draw(); return true;
    }
    if (mode === "walls") { single = !single; draw(); return true; }
    return false;
  }
  return { annotOptions: (p) => AT.options(p, S.tool), annot: () => AT.state(), setTool, paste, key, finish, cancel: reset, dropArc: () => { arcEnd = null; draw(); }, draw, click, state: () => ({ pts: pts.slice(), picked: [...picked], typed, arcEnd, lines: lines.length, chain: chainHover ? chainHover.slice() : null, single, drag: !!drag, hover: hover && hover.q ? hover.q.slice() : null, choices: (hover && hover.choices) || 0 }) };
}
