// compu.tr's mark: a point that grows into a line, a triangle, a square, a hexagon and a circle, then
// shrinks back into a point. Its still form is the circle with the point in it (the end and the start of
// the loop at once); the products' own icons stop on a shape of the loop: ide.compu.tr on the triangle,
// learn.compu.tr on the square, 3d.compu.tr on the hexagon (a cube's outline seen from a corner).
//
// The source of every copy: brand/sync.mjs writes it to home/public/mark.js (compu.tr),
// public/app/mark.js (ide.compu.tr) and 3d/public/app/mark.js (3d.compu.tr), with the icons, so the
// three sites draw the same mark from their own origin. Edit this file, then run node brand/sync.mjs.
//
//   markSVG("compu" | "ide" | "3d" | "learn", { size, label })  -> an <svg> string (the still form)
//   animate(svg, { loop: true })                       -> the loop, again and again (the landing page)
//   animate(svg, { once: true, hover: element })       -> once now, and once more on each hover/focus
// The motion is skipped for readers who ask for less (prefers-reduced-motion): the still form stays.

export const TILE = "#1f44c4";
const N = 144, R = 9.2, C = 16;

function polygon(k, rot) {
  const v = [];
  for (let i = 0; i < k; i++) { const a = rot + i * 2 * Math.PI / k; v.push([C + R * Math.cos(a), C + R * Math.sin(a)]); }
  const p = [];
  for (let j = 0; j < N; j++) {
    const t = j / N * k, i = Math.floor(t), f = t - i, a = v[i % k], b = v[(i + 1) % k];
    p.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  // every shape starts at its top and goes clockwise, so that a point of one shape moves to the point
  // of the next one in the same place and the shapes open out of each other without turning
  let top = 0, best = Infinity;
  p.forEach((q, j) => { const d = Math.abs(Math.atan2(q[1] - C, q[0] - C) + Math.PI / 2); if (d < best) { best = d; top = j; } });
  return p.slice(top).concat(p.slice(0, top));
}
// the line stands upright: it opens into the triangle from its top corner down
function line() {
  const p = [];
  for (let j = 0; j < N; j++) { const t = j / N; p.push([C, t < .5 ? C - R + 4 * R * t : C + R - 4 * R * (t - .5)]); }
  return p;
}
const point = () => Array.from({ length: N }, () => [C, C]);
// point, line, triangle, square, hexagon, circle
// (the triangle sits 2.3 lower than its circle, in the middle of the tile, as in its still form below)
const SHAPES = [point(), line(), polygon(3, -Math.PI / 2).map((q) => [q[0], q[1] + 2.3]), polygon(4, -Math.PI / 4), polygon(6, -Math.PI / 2), polygon(N, -Math.PI / 2)];
const pathOf = (p) => "M" + p.map((q) => q[0].toFixed(2) + " " + q[1].toFixed(2)).join("L") + "Z";
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// the line is thicker in a small mark, so that it still reads at 15 px
const strokeFor = (size) => (size && size <= 24 ? 3.4 : 2.6);
const pts = (p) => p.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join(" ");
// the still shapes: the triangle is moved down to sit in the middle of the tile (its corners are on the circle)
const TRI = [[16, 9.1], [23.97, 22.9], [8.03, 22.9]];
const HEX = [0, 1, 2, 3, 4, 5].map((i) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [+(C + R * Math.cos(a)).toFixed(2), +(C + R * Math.sin(a)).toFixed(2)]; });
// learn.compu.tr stops on the square, the shape between the IDE's triangle and 3d's hexagon
const SQ = [[9.49, 9.49], [22.51, 9.49], [22.51, 22.51], [9.49, 22.51]];
const STILL = {
  compu: (w) => `<circle cx="16" cy="16" r="${R}" fill="none" stroke="#fff" stroke-width="${w}"/><circle cx="16" cy="16" r="${(w * .85).toFixed(2)}" fill="#fff"/>`,
  ide: (w) => `<polygon points="${pts(TRI)}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`,
  "3d": (w) => `<polygon points="${pts(HEX)}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`,
  learn: (w) => `<polygon points="${pts(SQ)}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`,
};

export function markSVG(kind = "compu", { size = 32, label = "" } = {}) {
  const w = strokeFor(size);
  const a11y = label ? ` role="img" aria-label="${label.replace(/[&<>"]/g, "")}"` : ` aria-hidden="true"`;
  return `<svg class="cmark" width="${size}" height="${size}" viewBox="0 0 32 32"${a11y} data-mark="${kind}">`
    + `<rect width="32" height="32" rx="7" fill="${TILE}"/><g data-still>${(STILL[kind] || STILL.compu)(w)}</g>`
    + `<path data-morph d="" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" style="display:none"/></svg>`;
}

// the icon files (brand/sync.mjs): a still mark with its XML header
export function iconFile(kind) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${TILE}"/>${(STILL[kind] || STILL.compu)(3)}</svg>\n`;
}

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// svg: an element markSVG made (or one with the same <g data-still> and <path data-morph>)
export function animate(svg, { loop = false, once = false, hover = null } = {}) {
  if (!svg || reduced()) return () => {};
  let still = svg.querySelector("[data-still]"), morph = svg.querySelector("[data-morph]");
  if (!still || !morph) return () => {};
  // the landing page's loop rests on each shape; a badge passes through them in about four seconds
  const hold = loop ? 650 : 260, move = loop ? 650 : 440, step = hold + move;
  // the loop: point ... circle, point again. Once: from the mark's own shape (its still form) to the
  // point, then through the shapes up to that shape again: compu.tr's to the circle (where the point
  // appears again in the still form), ide.compu.tr's to the triangle, 3d.compu.tr's to the hexagon.
  const own = { compu: 5, ide: 2, "3d": 4 }[svg.getAttribute("data-mark")] ?? 5;
  const seq = loop ? [...SHAPES, SHAPES[0]] : [SHAPES[own], ...SHAPES.slice(0, own + 1)];
  const total = step * (seq.length - 1);
  let start = null, frame = 0, visible = true;
  const show = (moving) => { morph.style.display = moving ? "" : "none"; still.style.display = moving ? "none" : ""; };
  function draw(now) {
    frame = 0;
    if (start === null) return;
    // the clock starts at the first frame: a frame's time can be a little earlier than the moment play()
    // was called, which would make t negative
    if (start < 0) start = now;
    let t = Math.max(0, now - start);
    if (!loop && t >= total) { start = null; show(false); return; }
    if (loop) t %= total;
    const i = Math.min(Math.floor(t / step), seq.length - 2), r = t - i * step;
    const k = loop || i > 0 ? (r < hold ? 0 : ease((r - hold) / move)) : ease(Math.min(r / move, 1));
    const a = seq[i], b = seq[i + 1];
    morph.setAttribute("d", pathOf(a.map((q, j) => [q[0] + (b[j][0] - q[0]) * k, q[1] + (b[j][1] - q[1]) * k])));
    show(true);
    if (visible || !loop) frame = requestAnimationFrame(draw);
  }
  const play = () => { if (start !== null && !loop) return; start = -1; if (!frame) frame = requestAnimationFrame(draw); };
  if (loop) {
    // the loop runs only while the mark is on screen
    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && !frame && start !== null) frame = requestAnimationFrame(draw); }).observe(svg);
    }
    play();
  } else {
    if (once) play();
    if (hover) { hover.addEventListener("mouseenter", play); hover.addEventListener("focus", play); }
  }
  return () => { start = null; if (frame) cancelAnimationFrame(frame); frame = 0; show(false); if (hover) { hover.removeEventListener("mouseenter", play); hover.removeEventListener("focus", play); } };
}
