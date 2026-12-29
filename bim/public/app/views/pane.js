// A 2D view on screen (p2a-spec.md §8.3): the active view's drawing (render.js through svg.js), panned with the
// middle or right button (or Space held), zoomed with the wheel at the cursor; each view keeps its own zoom.
// Replaces P1's plan.js createPlan: P1's tools work on it unchanged, since in plans view coordinates are model x, y.
//   createPane(svg, {inset}) -> Pane {show(p, ev, viewId, {sel, temp, lang}), toView(cx, cy) -> [u, v], toModel (the same),
//     toScreen([u, v]) -> {x, y}, px(n) -> cm, preview(items | nodes), hit(cx, cy) -> id | null, addSnaps(provider),
//     snapPoints(p, ev, viewId), fit(), on("pick" | "dblpick" | "viewchange", fn), redraw(), view, svg, drawing()}
//   P2b: show(..., {drawing, under, key}): drawing() gives the Drawing to show instead of the view's (a sheet, in paper
//   mm); under() gives Items drawn below it, unpicked (an activated view's sheet); key names the zoom kept (default:
//   the view id); setZoom(key, {cx, cy, k}) sets a key's zoom before it is shown.
//   inset: screen pixels at the pane's bottom that fit() leaves free (the slot floating under the drawing: the tool's
//   options or the selection bar), so a fitted drawing is not covered and does not move when the slot comes and goes.
//   preview takes render.js Items (drawn in view coordinates) or SVG nodes already in the pane's flipped space
//   (P1's tools: x, -y); P, ring and line make such nodes' path data.
import { drawing as drawView } from "./render.js";
import { toNodes } from "./svg.js";

const NS = "http://www.w3.org/2000/svg";
export const P = (q) => `${+q[0].toFixed(3)},${+(-q[1]).toFixed(3)}`;
export const ring = (l) => (l && l.length ? "M" + l.map(P).join("L") + "Z" : "");
export const line = (l) => (l && l.length ? "M" + l.map(P).join("L") : "");

export function createPane(svg, { inset = 0 } = {}) {
  const views = new Map();                              // viewId -> {cx, cy, k}; k: screen pixels per cm
  let view = { cx: 400, cy: 300, k: 0.8 }, last = null, current = null;
  const content = document.createElementNS(NS, "g"), prev = document.createElementNS(NS, "g");
  content.setAttribute("class", "pl-content"); prev.setAttribute("class", "pl-preview");
  svg.append(content, prev);
  const listeners = { pick: [], dblpick: [], viewchange: [] }, snaps = [];
  const emit = (e, ...a) => { for (const fn of listeners[e] || []) fn(...a); };
  const size = () => [svg.clientWidth || 600, svg.clientHeight || 400];
  // (a view fitted while the pane had no size yet, hidden or not laid out, is fitted again when it gets one)
  let refit = false;
  function frameView() {
    const [w, h] = size(), W = w / view.k, H = h / view.k;
    svg.setAttribute("viewBox", `${view.cx - W / 2} ${-view.cy - H / 2} ${W} ${H}`);
  }
  const toView = (x, y) => { const r = svg.getBoundingClientRect(), [w, h] = size(); return [view.cx + (x - r.left - w / 2) / view.k, view.cy - (y - r.top - h / 2) / view.k]; };
  const toScreen = (q) => { const r = svg.getBoundingClientRect(), [w, h] = size(); return { x: r.left + w / 2 + (q[0] - view.cx) * view.k, y: r.top + h / 2 - (q[1] - view.cy) * view.k }; };
  const px = (n) => n / view.k;
  function show(p, ev, viewId, opts = {}) {
    const key = opts.key || viewId;
    if (key !== current) {
      if (current) views.set(current, view);
      const had = views.get(key);
      view = had ? { ...had } : { cx: 400, cy: 300, k: 0.8 };
      const fresh = !had; current = key; last = { p, ev, viewId, opts };
      draw(); if (fresh) fit(); return;
    }
    last = { p, ev, viewId, opts }; draw();
  }
  const setZoom = (key, z) => { views.set(key, { ...z }); if (key === current) { view = { ...z }; draw(); } };
  let d = null;
  function draw() {
    if (!last) return;
    frameView();
    d = last.opts.drawing ? last.opts.drawing() : last.viewId ? drawView(last.p, last.ev, last.viewId, { sel: last.opts.sel || [], temp: last.opts.temp || null, lang: last.opts.lang }) : null;
    const under = d && last.opts.under ? last.opts.under() : null;
    content.replaceChildren(...(under ? toNodes({ viewId: "under", items: under, crop: { model: null }, scale: d.scale, frame: { drawAs: "sheet" } }, { px: view.k }) : []), ...(d ? toNodes(d, { px: view.k }) : []));
    svg.dataset.view = last.viewId || "";
    svg.dataset.sheet = d && d.sheetId ? d.sheetId : "";
  }
  const redraw = () => draw();
  function fit() {
    const e = d ? d.fit || d.extent : [-200, -200, 1000, 800], gap = d && d.sheetId ? 30 : 300;
    const [w, h0] = size(), low = h0 > 3 * inset ? inset : 0, h = h0 - low, W = e[2] - e[0] + gap, H = e[3] - e[1] + gap;
    refit = !svg.clientWidth || !svg.clientHeight;
    if (!(W > 0 && H > 0 && Number.isFinite(W + H))) { draw(); return; }
    view.k = Math.min(w / W, h / H, 4); view.cx = (e[0] + e[2]) / 2; view.cy = (e[1] + e[3]) / 2 - low / 2 / view.k;
    draw(); emit("viewchange", view);
  }
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const before = toView(e.clientX, e.clientY), f = Math.exp(-e.deltaY * 0.0015);
    view.k = Math.min(20, Math.max(0.02, view.k * f));
    const after = toView(e.clientX, e.clientY); view.cx += before[0] - after[0]; view.cy += before[1] - after[1];
    draw(); emit("viewchange", view);
  }, { passive: false });
  let pan = null;
  svg.addEventListener("pointerdown", (e) => { if (e.button === 1 || e.button === 2 || svg.dataset.space) { pan = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy }; try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic */ } e.stopImmediatePropagation(); } }, true);
  svg.addEventListener("pointermove", (e) => { if (!pan) return; view.cx = pan.cx - (e.clientX - pan.x) / view.k; view.cy = pan.cy + (e.clientY - pan.y) / view.k; frameView(); }, true);
  svg.addEventListener("pointerup", (e) => { if (pan) { pan = null; draw(); emit("viewchange", view); e.stopImmediatePropagation(); } }, true);
  svg.addEventListener("contextmenu", (e) => e.preventDefault());
  svg.addEventListener("dblclick", (e) => { const id = hit(e.clientX, e.clientY, e.target); if (id) emit("dblpick", id, e); });
  svg.addEventListener("click", (e) => { const id = hit(e.clientX, e.clientY, e.target); emit("pick", id, e); });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (refit && svg.clientWidth && svg.clientHeight) fit(); else draw(); }).observe(svg);
  function hit(cx, cy, target) {
    const t = target || document.elementFromPoint(cx, cy), el = t && t.closest && t.closest("[data-id]");
    return el && svg.contains(el) ? el.dataset.id : null;
  }
  function preview(list) {
    const nodes = [], items = [];
    for (const x of list || []) (x instanceof Node ? nodes : items).push(x);
    if (items.length) nodes.push(...toNodes({ viewId: "preview", items: items.map(it => ({ layer: "anno", ...it })), crop: { model: null }, scale: d ? d.scale : 100 }, { px: view.k }));
    prev.replaceChildren(...nodes);
  }
  const addSnaps = (fn) => { snaps.push(fn); };
  const snapPoints = (p, ev, viewId) => snaps.flatMap(fn => fn(p, ev, viewId) || []);
  const on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  return {
    show, toView, toModel: toView, toScreen, px, preview, hit, addSnaps, snapPoints, fit, on, redraw, svg, setZoom, key: () => current,
    get view() { return view; }, drawing: () => d, viewId: () => current,
    render: (p, ev, viewId, sel = []) => show(p, ev, viewId, { sel }),
  };
}
