// The plan of a level (p1-spec.md §8): SVG, drawn again from the evaluated model. Cut at a fixed height (120 cm above
// the level): walls, columns and what is cut are drawn bold with their layers, what is below in thin lines, rooms
// with their name, number and area, grids with their bubbles on every plan, separation lines dashed, door swings,
// a stair's treads and its direction. Model x right, y up; the SVG's y is flipped (P()).
//   createPlan(svg) -> {render(p, ev, levelId, sel, pick), fit(p, ev, levelId), toModel(clientX, clientY), toScreen([x, y]),
//                       px(n) (n screen pixels in cm), preview(nodes), hitWall(point, p, ev, levelId), view}
import { s } from "./ui/dom.js";
import * as M from "./model.js";
import * as G from "./geom/util.js";
import { t, say, lang as uiLang } from "./i18n.js";
import { show } from "../core/units.js";

export const CUT = 120;
const P = (q) => `${+q[0].toFixed(3)},${+(-q[1]).toFixed(3)}`;
const ring = (l) => (l && l.length ? "M" + l.map(P).join("L") + "Z" : "");
const line = (l) => (l && l.length ? "M" + l.map(P).join("L") : "");

export function createPlan(svg) {
  const view = { cx: 400, cy: 300, k: 0.8 };          // k: screen pixels per cm
  const content = s("g", { class: "pl-content" }), prev = s("g", { class: "pl-preview" });
  svg.append(content, prev);
  const size = () => [svg.clientWidth || 600, svg.clientHeight || 400];
  function frameView() {
    const [w, h] = size(), W = w / view.k, Hh = h / view.k;
    svg.setAttribute("viewBox", `${view.cx - W / 2} ${-view.cy - Hh / 2} ${W} ${Hh}`);
  }
  const toModel = (x, y) => { const r = svg.getBoundingClientRect(), [w, h] = size(); return [view.cx + (x - r.left - w / 2) / view.k, view.cy - (y - r.top - h / 2) / view.k]; };
  const toScreen = (q) => { const r = svg.getBoundingClientRect(), [w, h] = size(); return { x: r.left + w / 2 + (q[0] - view.cx) * view.k, y: r.top + h / 2 - (q[1] - view.cy) * view.k }; };
  const px = (n) => n / view.k;
  let last = null;
  function render(p, ev, levelId, sel = [], extra = {}) {
    last = { p, ev, levelId, sel, extra };
    frameView();
    content.replaceChildren(...draw(p, ev, levelId, new Set(sel), px, extra));
  }
  const redraw = () => { if (last) render(last.p, last.ev, last.levelId, last.sel, last.extra); };
  function fit(p, ev, levelId) {
    const box = { lo: [Infinity, Infinity], hi: [-Infinity, -Infinity] }, add = (q) => { for (let k = 0; k < 2; k++) { box.lo[k] = Math.min(box.lo[k], q[k]); box.hi[k] = Math.max(box.hi[k], q[k]); } };
    for (const e of p.elements) { const g = ev.geom(e.id); if (g.bbox) { add(g.bbox.lo); add(g.bbox.hi); } if (g.plan.line) g.plan.line.forEach(add); }
    if (box.lo[0] === Infinity) { add([-200, -200]); add([1000, 800]); }
    const [w, h] = size(), W = box.hi[0] - box.lo[0] + 300, Hh = box.hi[1] - box.lo[1] + 300;
    view.cx = (box.lo[0] + box.hi[0]) / 2; view.cy = (box.lo[1] + box.hi[1]) / 2; view.k = Math.min(w / W, h / Hh, 4);
    redraw();
  }
  // wheel: zoom at the cursor; middle or right button (or space held): pan
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const before = toModel(e.clientX, e.clientY), f = Math.exp(-e.deltaY * 0.0015);
    view.k = Math.min(20, Math.max(0.02, view.k * f));
    const after = toModel(e.clientX, e.clientY); view.cx += before[0] - after[0]; view.cy += before[1] - after[1];
    redraw();
  }, { passive: false });
  let pan = null;
  svg.addEventListener("pointerdown", (e) => { if (e.button === 1 || e.button === 2 || svg.dataset.space) { pan = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy }; svg.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); } }, true);
  svg.addEventListener("pointermove", (e) => { if (!pan) return; view.cx = pan.cx - (e.clientX - pan.x) / view.k; view.cy = pan.cy + (e.clientY - pan.y) / view.k; frameView(); }, true);
  svg.addEventListener("pointerup", (e) => { if (pan) { pan = null; redraw(); e.stopImmediatePropagation(); } }, true);
  svg.addEventListener("contextmenu", (e) => e.preventDefault());
  new ResizeObserver(() => redraw()).observe(svg);
  const preview = (nodes) => prev.replaceChildren(...(nodes || []));
  return { render, redraw, fit, toModel, toScreen, px, preview, view, svg };
}

// which elements a plan of the level shows, and how
function draw(p, ev, levelId, sel, px, extra) {
  const z = M.elevationOf(p, levelId), zc = z + CUT, V = (id) => ev.values(id);
  const out = { floor: [], room: [], below: [], cut: [], over: [], grid: [], label: [] };
  const cls = (e, c) => c + (sel.has(e.id) ? " sel" : "") + (extra.picked && extra.picked.has(e.id) ? " picked" : "");
  const onLevel = (e, key) => V(e.id) && V(e.id)[key] === levelId;
  for (const e of p.elements) {
    const g = ev.geom(e.id), v = V(e.id) || {}, id = e.id;
    switch (e.category) {
      case "wall": {
        if (!g.plan.outline) break;
        const cut = g.zb <= zc && zc < g.zmax, below = !cut && g.zb >= z - 1 && g.zmax <= zc;
        if (!cut && !below) break;
        if (cut) {
          const kids = [s("path", { d: ring(g.plan.outline), class: "wall-body" })];
          for (const [i, l] of (g.plan.layers || []).entries()) if (!g.layers[i].core) kids.push(s("path", { d: ring(l), class: "wall-layer" }));
          kids.push(s("path", { d: ring(g.plan.core), class: "wall-core" }));
          // the openings this height passes through: the wall left open, the frame's lines across
          for (const c of g.cuts) if (c.z0 <= zc && zc <= c.z1) {
            const F = g.frame; kids.push(s("path", { d: ring([F.at(c.t0, -0.5), F.at(c.t1, -0.5), F.at(c.t1, F.W + 0.5), F.at(c.t0, F.W + 0.5)]), class: "wall-gap" }));
            kids.push(s("path", { d: line([F.at(c.t0, 0), F.at(c.t0, F.W)]) + line([F.at(c.t1, 0), F.at(c.t1, F.W)]), class: "wall-jamb" }));
          }
          kids.push(s("path", { d: ring(g.plan.outline), class: "wall-edge" }));
          out.cut.push(s("g", { class: cls(e, "el wall"), "data-id": id }, kids));
        } else out.below.push(s("g", { class: cls(e, "el wall below"), "data-id": id }, s("path", { d: ring(g.plan.outline), class: "thin" })));
        break;
      }
      case "door": case "window": case "opening": {
        if (e.category === "opening" && e.geom.loop) {   // a shaft: crossed on every level it passes
          if (!(g.z0 <= zc && zc < g.z1)) break;
          const l = e.geom.loop;
          out.over.push(s("g", { class: cls(e, "el shaft"), "data-id": id }, s("path", { d: ring(l), class: "thin fillable" }), s("path", { d: line([l[0], l[2]]) + (l[3] ? line([l[1], l[3]]) : ""), class: "thin" })));
          break;
        }
        if (!e.geom.host) break;
        const hg = ev.geom(e.geom.host); if (!hg.plan.outline || !(hg.zb <= zc && zc < hg.zmax)) break;
        const c = g.cuts[0]; if (!c) break;
        const F = g.frame, kids = [s("path", { d: ring([F.at(c.t0, 0), F.at(c.t1, 0), F.at(c.t1, F.W), F.at(c.t0, F.W)]), class: "hit" })];
        if (c.z0 > zc || zc > c.z1) {   // a window above the cut: its outline in thin dashes
          kids.push(s("path", { d: line([F.at(c.t0, F.W / 2), F.at(c.t1, F.W / 2)]), class: "thin dash" }));
        }
        for (const l of g.plan.lines || []) kids.push(s("path", { d: line(l), class: e.category === "door" ? "leaf" : "glass" }));
        for (const a of g.plan.arcs || []) {
          const sweep = G.crs(G.sub(a.from, a.c), G.sub(a.to, a.c)) > 0 ? 0 : 1;
          kids.push(s("path", { d: `M${P(a.from)}A${a.r},${a.r} 0 0 ${sweep} ${P(a.to)}`, class: "swing" }));
        }
        if (e.category === "opening") kids.push(s("path", { d: line([F.at(c.t0, 0), F.at(c.t1, F.W)]) + line([F.at(c.t1, 0), F.at(c.t0, F.W)]), class: "thin" }));
        out.over.push(s("g", { class: cls(e, "el insert " + e.category), "data-id": id }, kids));
        break;
      }
      case "floor":
        if (onLevel(e, "level")) out.floor.push(s("g", { class: cls(e, "el floor"), "data-id": id }, s("path", { d: ring(g.plan.outline) + (g.plan.holes || []).map(ring).join(""), class: "floor-fill", "fill-rule": "evenodd" })));
        break;
      case "ceiling":
        if (onLevel(e, "level")) out.over.push(s("g", { class: cls(e, "el ceiling"), "data-id": id }, s("path", { d: ring(g.plan.outline), class: "thin dash2" })));
        break;
      case "roof":
        if (onLevel(e, "baseLevel")) out.over.push(s("g", { class: cls(e, "el roof"), "data-id": id }, s("path", { d: ring(g.plan.outline), class: "roof-edge" }), ...(g.plan.cells || []).map(c => s("path", { d: ring(c), class: "thin" }))));
        break;
      case "column": {
        if (!g.plan.outline || !(g.z0 <= zc && zc < g.z1)) break;
        out.cut.push(s("g", { class: cls(e, "el column"), "data-id": id }, s("path", { d: ring(g.plan.outline), class: "column-body" })));
        break;
      }
      case "component":
        if (onLevel(e, "level") && g.plan.outline) out.below.push(s("g", { class: cls(e, "el component"), "data-id": id }, s("path", { d: ring(g.plan.outline), class: "thin fillable" })));
        break;
      case "stair": case "ramp": {
        if (!onLevel(e, "baseLevel") || !g.plan.outline) break;
        const r = g.run, kids = [s("path", { d: ring(g.plan.outline), class: "thin fillable" })];
        if (e.category === "stair") {
          const d = v.actualTreadDepth, w = r.frame.w; let x = 0;
          for (let k = 1; k < r.treads; k++) { x += d + (r.landing && k === v.landingAfter ? w : 0); kids.push(s("path", { d: line([r.frame.at(x, -w / 2), r.frame.at(x, w / 2)]), class: "thin" })); }
        }
        const a = r.frame.at(0, 0), b = r.frame.at(r.run, 0), u = r.frame.u, n = r.frame.n, hs = Math.min(25, r.frame.w / 3);
        kids.push(s("path", { d: line([a, b]) + line([G.add(G.sub(b, G.mul(u, hs)), G.mul(n, hs / 2)), b, G.sub(G.sub(b, G.mul(u, hs)), G.mul(n, hs / 2))]), class: "run" }));
        out.over.push(s("g", { class: cls(e, "el " + e.category), "data-id": id }, kids));
        break;
      }
      case "railing":
        if (V(id) && v.level === levelId && g.plan.path) out.over.push(s("g", { class: cls(e, "el railing"), "data-id": id }, s("path", { d: line(g.plan.path), class: "hit-line" }), s("path", { d: line(g.plan.path), class: "rail" })));
        break;
      case "room": {
        if (!onLevel(e, "level")) break;
        const r = ev.room(id), pt = e.geom.point, kids = [];
        if (r && r.loop) kids.push(s("path", { d: ring(r.loop) + (r.holes || []).map(ring).join(""), class: "room-fill", "fill-rule": "evenodd" }));
        const fs = px(12);
        kids.push(s("path", { d: line([[pt[0] - px(6), pt[1]], [pt[0] + px(6), pt[1]]]) + line([[pt[0], pt[1] - px(6)], [pt[0], pt[1] + px(6)]]), class: "thin" }));
        const area = r && r.enclosed ? show(r.area / 1e4, "cm", uiLang(), 2) + " m²" : t("ui.notEnclosed");
        const txt = s("text", { x: pt[0], y: -pt[1] - fs * 1.9, "font-size": fs, class: "room-label" },
          s("tspan", { x: pt[0], dy: 0, class: "room-name" }, say(v.name) + " " + (v.number || "")),
          s("tspan", { x: pt[0], dy: fs * 1.2 }, area));
        if (v.tag !== false) out.label.push(s("g", { class: cls(e, "el room-tag"), "data-id": id }, txt));
        out.room.push(s("g", { class: cls(e, "el room" + (r && r.enclosed ? "" : " open")), "data-id": id }, kids));
        break;
      }
      case "separation":
        if (onLevel(e, "level")) out.over.push(s("g", { class: cls(e, "el separation"), "data-id": id }, s("path", { d: line(g.plan.line), class: "hit-line" }), s("path", { d: line(g.plan.line), class: "sep" })));
        break;
      case "grid": {
        const [a, b] = g.plan.line, u = G.unit(G.sub(b, a)), R = px(11), kids = [s("path", { d: line([a, b]), class: "hit-line" }), s("path", { d: line([a, b]), class: "grid-line" })];
        const bubble = (q, dir) => { const c = G.add(q, G.mul(dir, R)); kids.push(s("circle", { cx: c[0], cy: -c[1], r: R, class: "bubble" }), s("text", { x: c[0], y: -c[1] + R * 0.38, "font-size": R * 1.05, class: "bubble-text" }, v.name)); };
        if (v.bubbleStart) bubble(a, G.mul(u, -1));
        if (v.bubbleEnd !== false) bubble(b, u);
        out.grid.push(s("g", { class: cls(e, "el grid"), "data-id": id }, kids));
        break;
      }
    }
  }
  return [...out.floor, ...out.room, ...out.grid, ...out.below, ...out.cut, ...out.over, ...out.label];
}
export { P, ring, line };
