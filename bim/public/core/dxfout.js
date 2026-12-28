// compu.tr core: a drawing sheet as an AutoCAD file. svgToDXF(svg) reads the sheet's own SVG (plansvg.js, the
// sections and elevations), not the scene: what is on the paper is what the engineer gets, in real size.
//   svgToDXF(svg, {lang, roles}) -> ASCII DXF, R2000 (AC1015), 1 unit = 1 cm ($INSUNITS 5), plan x and y as in
//   the scene. roles: sheetframe.js ROLES, {className: role}; without it the classes are known here.
// The svg root's data-k (mm of paper per cm) and data-ox, data-oy (where the model's origin lies on the paper)
// place it. Where they are missing the scale is read from the title block and the paper's lower left corner
// is 0, 0. A thing's role gives its layer; colours, line weights and line types are the layer's, so that the
// office's own standard can be laid over it. What is cut becomes one closed outline per material (pieces that
// meet are joined) with its hatch on the hatch layer. The white copies under the texts and the white masks
// stay behind. Turkish letters go as \U+XXXX, which every version and code page reads. No DOM: runs in node.

// key: [name tr, name en, colour (ACI), line weight (1/100 mm), line type]
export const LAYERS = {
  concrete: ["KESIT-BETON", "CUT-CONCRETE", 7, 50], wall: ["KESIT-DUVAR", "CUT-WALL", 7, 50], seen: ["GORUNUS", "SEEN", 8, 25],
  door: ["KAPI", "DOOR", 3, 25], window: ["PENCERE", "WINDOW", 4, 25], stair: ["MERDIVEN", "STAIR", 6, 25], railing: ["KORKULUK", "RAILING", 6, 18], plot: ["PARSEL", "PLOT", 1, 50, "DASHDOT"], setback: ["YAPI-YAKLASMA", "SETBACK", 1, 25, "DASHED"], furniture: ["TEFRIS", "FURNITURE", 9, 13],
  dim: ["OLCU", "DIMENSION", 1, 13], axis: ["AKS", "AXIS", 5, 18, "DASHDOT"], text: ["YAZI", "TEXT", 7, 18], hatch: ["TARAMA", "HATCH", 8, 9],
  level: ["KOT", "LEVEL", 2, 18], frame: ["CERCEVE-ANTET", "FRAME-TITLE", 7, 35], other: ["DIGER", "OTHER", 9, 18],
};
// a role of sheetframe.js -> a layer ("cut" is concrete or wall by its material)
const ROLE = { cut: "wall", wall: "wall", column: "concrete", seen: "seen", door: "door", window: "window", stair: "stair", railing: "railing", plot: "plot", setback: "setback", furniture: "furniture",
  dim: "dim", axis: "axis", text: "text", hatch: "hatch", level: "level", frame: "frame" };
// the classes as plansvg.js names them: the first that matches, from the thing itself outwards
const BY_CLASS = [[/^level|level$/, "level"], [/^(door|jamb$)/, "door"], [/^(window|opening)/, "window"], [/^(stair|well)/, "stair"], [/^(furniture|fixtures?$|fx-)/, "furniture"],
  [/^dim/, "dim"], [/^(axis|axes|section)/, "axis"], [/^(poche|cut|core)/, "wall"], [/^(layer|finish)/, "hatch"], [/^(frame|antet|notes?$|legend|north|scale-bar)/, "frame"],
  [/^(room|drawing)/, "text"], [/^railing/, "railing"], [/^parcel/, "plot"], [/^setback/, "setback"], [/^(below|above|eave|seen)/, "seen"]];
const CONCRETE = /^(betonarme|concrete)/;      // (not "gazbeton")
// what fills a cut material: solid, a line pattern or dots. mm on paper: distance of the lines
const PATTERNS = { SOLID: null, ANSI31: { step: 1.2, lines: [45] }, ANSI37: { step: 1.6, lines: [45, 135] }, DOTS: { step: 1.2, dots: true } };
function patternOf(mat, fill) {
  const s = mat + " " + fill;
  if (/betonarme|concrete/.test(s) || /^#(000|1|2|3)/.test(fill)) return "SOLID";
  if (/tugla|brick|timber|roof|earth|soil|toprak/.test(s)) return "ANSI31";
  if (/bims|insul|yalitim|xps/.test(s)) return "ANSI37";
  return /url\(/.test(fill) ? "DOTS" : fill && fill !== "none" ? "SOLID" : null;
}

// ---------- reading the SVG ----------
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const plain = (s) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, n) => (d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : NAMED[n] ?? m));
const attrsOf = (s) => { const a = {}; for (const m of s.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[m[1]] = plain(m[2] ?? m[3]); return a; };
const INHERIT = ["fill", "stroke", "stroke-dasharray", "stroke-width", "font-size", "text-anchor", "data-mat"];
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
function matrixOf(t) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, f, list] of String(t || "").matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = list.trim().split(/[\s,]+/).map(Number), r = (v[0] || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    if (f === "translate") m = mul(m, [1, 0, 0, 1, v[0] || 0, v[1] || 0]);
    else if (f === "scale") m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (f === "matrix" && v.length === 6) m = mul(m, v);
    else if (f === "rotate") { const [x, y] = [v[1] || 0, v[2] || 0]; m = mul(mul(mul(m, [1, 0, 0, 1, x, y]), [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -x, -y]); }
  }
  return m;
}
const num = (x, d = 0) => { const v = parseFloat(x); return Number.isFinite(v) ? v : d; };
// every drawn element in order: {tag, a, st (inherited style), m (to paper mm), classes (own first), text, clip}
function elements(svg) {
  const out = [], stack = [], clips = new Map();
  let root = null, clip = null, hold = 0;       // hold: inside a <pattern> or another definition
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([\w:-]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+)/g;
  let top = { m: [1, 0, 0, 1, 0, 0], st: {}, classes: [], clip: null };
  for (const x of svg.matchAll(re)) {
    if (x[5] != null) { if (top.text) top.text.text += plain(x[5]); continue; }
    if (!x[2]) continue;
    const [, shut, tag, src, empty] = x;
    if (shut) {
      if (["pattern", "marker", "symbol", "mask", "linearGradient"].includes(tag)) hold--;
      if (tag === "clipPath") clip = null;
      top = stack.pop() || top; continue;
    }
    const a = attrsOf(src);
    if (tag === "svg" && !root) root = a;
    if (tag === "clipPath") clips.set(a.id, clip = []);
    const st = { ...top.st }; for (const k of INHERIT) if (a[k] != null) st[k] = a[k];
    for (const d of (a.style || "").split(";")) { const [k, v] = d.split(":").map(s => s.trim()); if (v && INHERIT.includes(k)) st[k] = v; }
    const id = /url\(#([^)]+)\)/.exec(a["clip-path"] || "");
    const e = { tag, a, st, m: a.transform ? mul(top.m, matrixOf(a.transform)) : top.m, classes: [...(a.class || "").split(/\s+/).filter(Boolean), ...top.classes], clip: id ? clips.get(id[1]) || top.clip : top.clip, text: top.text };
    if (tag === "rect" && clip) clip.push([num(a.x), num(a.y), num(a.x) + num(a.width), num(a.y) + num(a.height)]);
    else if (!clip && !hold && a.display !== "none") {
      if (tag === "text") { e.text = e; e.text.text = ""; Object.defineProperty(e, "isText", { value: true }); out.push(e); }
      else if (["line", "polyline", "polygon", "path", "circle", "ellipse", "rect"].includes(tag)) out.push(e);
    }
    if (!empty) { stack.push(top); top = tag === "text" && !clip && !hold ? { ...e, text: e } : e; if (["pattern", "marker", "symbol", "mask", "linearGradient"].includes(tag)) hold++; }
  }
  return { root: root || {}, list: out };
}
// an SVG arc -> {c, r (its two radii), phi, t0, dt} (the standard's own way), or null for a straight one
function arcOf(p, rx, ry, rot, large, sweep, q) {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9) return null;
  const f = rot * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (p[0] - q[0]) / 2, dy = (p[1] - q[1]) / 2, x = c * dx + s * dy, y = -s * dx + c * dy;
  const l = x * x / (rx * rx) + y * y / (ry * ry); if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * y * y - ry * ry * x * x) / (rx * rx * y * y + ry * ry * x * x)));
  const cx = k * rx * y / ry, cy = -k * ry * x / rx, a0 = Math.atan2((y - cy) / ry, (x - cx) / rx), a1 = Math.atan2((-y - cy) / ry, (-x - cx) / rx);
  let dt = a1 - a0; if (sweep && dt < 0) dt += 2 * Math.PI; if (!sweep && dt > 0) dt -= 2 * Math.PI;
  return { c: [c * cx - s * cy + (p[0] + q[0]) / 2, s * cx + c * cy + (p[1] + q[1]) / 2], rx, ry, f, t0: a0, dt };
}
const arcPoint = (A, t) => { const x = A.rx * Math.cos(t), y = A.ry * Math.sin(t), c = Math.cos(A.f), s = Math.sin(A.f); return [A.c[0] + c * x - s * y, A.c[1] + s * x + c * y]; };
// a path -> [{pts: [[x, y, bulge?], ...], closed}]. A circle's arc keeps its roundness as a bulge (in the
// paper's own sense: the caller turns its sign with y), an ellipse's and a curve are cut into short lines
export function pathLines(d) {
  const T = String(d || "").match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [], out = [];
  let i = 0, cmd = "", p = [0, 0], start = p, cur = null, last = null;
  const n = () => Number(T[i++]), pt = (rel) => { const x = n(), y = n(); return rel ? [p[0] + x, p[1] + y] : [x, y]; };
  const to = (q) => { if (!cur) out.push(cur = { pts: [p.slice()], closed: false }); cur.pts.push(q.slice()); p = q; };
  while (i < T.length) {
    if (/[a-zA-Z]/.test(T[i])) cmd = T[i++]; else if (!cmd) { i++; continue; }
    const C = cmd.toUpperCase(), rel = cmd !== C;
    if (C === "Z") { if (cur) cur.closed = true; cur = null; p = start; cmd = ""; continue; }
    if (C === "M") { p = start = pt(rel); out.push(cur = { pts: [p.slice()], closed: false }); cmd = rel ? "l" : "L"; continue; }
    if (C === "L") to(pt(rel));
    else if (C === "H") { const x = n(); to([rel ? p[0] + x : x, p[1]]); }
    else if (C === "V") { const y = n(); to([p[0], rel ? p[1] + y : y]); }
    else if (C === "A") {
      const rx = n(), ry = n(), rot = n(), large = n(), sweep = n(), q = pt(rel), A = arcOf(p, rx, ry, rot, large, sweep, q);
      if (!A) { to(q); continue; }
      const round = Math.abs(A.rx - A.ry) < 1e-6 * A.rx, parts = round ? Math.ceil(Math.abs(A.dt) / Math.PI - 1e-9) : Math.max(2, Math.ceil(Math.abs(A.dt) / (Math.PI / 18)));
      for (let k = 1; k <= parts; k++) { if (round) { if (!cur) out.push(cur = { pts: [p.slice()], closed: false }); cur.pts.at(-1)[2] = Math.tan(A.dt / parts / 4); } to(k === parts ? q : arcPoint(A, A.t0 + A.dt * k / parts)); }
    } else if (C === "C" || C === "S" || C === "Q" || C === "T") {
      const a = p, c1 = C === "C" || C === "Q" ? pt(rel) : last ? [2 * p[0] - last[0], 2 * p[1] - last[1]] : p, c2 = C === "C" || C === "S" ? pt(rel) : null, q = pt(rel);
      for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; to(c2 ? [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * q[j]) : [0, 1].map(j => u * u * a[j] + 2 * u * t * c1[j] + t * t * q[j])); }
      last = c2 || c1; continue;
    } else { i++; continue; }
    last = null;
  }
  return out.filter(l => l.pts.length > 1);
}

// ---------- the cut pieces of one material, joined ----------
const area2 = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const inside = (q, loops) => { let c = false; for (const l of loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > q[1]) !== (l[j][1] > q[1]) && q[0] < (l[j][0] - l[i][0]) * (q[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
// shapes: [loops, ...], each filled even-odd -> the loops round all of them together (outer ones turning
// left, holes right). Every edge is cut where another crosses or runs along it; a piece stays when only one
// of its sides is filled. Walls end on each other's faces: no line is left where two meet
export function unite(shapes, tol = 0.02) {
  const eps = tol / 4, segs = [], boxes = shapes.map(ls => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const l of ls) for (const [x, y] of l) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; });
  shapes.forEach(ls => ls.forEach(l => l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > eps) segs.push([a, b]); })));
  if (segs.length > 3000) return null;
  const filled = (q) => shapes.some((ls, i) => q[0] >= boxes[i][0] && q[0] <= boxes[i][2] && q[1] >= boxes[i][1] && q[1] <= boxes[i][3] && inside(q, ls));
  const nodes = [], cells = new Map(), node = (p) => {          // points closer than tol are one
    const cx = Math.floor(p[0] / tol), cy = Math.floor(p[1] / tol);
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const k of cells.get(x + "," + y) || []) if (Math.hypot(nodes[k][0] - p[0], nodes[k][1] - p[1]) < tol) return k;
    nodes.push([p[0], p[1]]); const key = cx + "," + cy; cells.set(key, [...(cells.get(key) || []), nodes.length - 1]); return nodes.length - 1;
  };
  const edges = new Map();
  for (const [a, b] of segs) {
    const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]), ts = [0, 1];
    for (const [p, q] of segs) {
      if (p === a && q === b || Math.max(p[0], q[0]) < Math.min(a[0], b[0]) - tol || Math.min(p[0], q[0]) > Math.max(a[0], b[0]) + tol || Math.max(p[1], q[1]) < Math.min(a[1], b[1]) - tol || Math.min(p[1], q[1]) > Math.max(a[1], b[1]) + tol) continue;
      const e = [q[0] - p[0], q[1] - p[1]], den = d[0] * e[1] - d[1] * e[0];
      for (const r of [p, q]) { const w = [r[0] - a[0], r[1] - a[1]]; if (Math.abs(w[0] * d[1] - w[1] * d[0]) / L < tol) ts.push((w[0] * d[0] + w[1] * d[1]) / (L * L)); }
      if (Math.abs(den) > 1e-9 * L * Math.hypot(e[0], e[1])) { const w = [p[0] - a[0], p[1] - a[1]], t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den; if (u > -1e-9 && u < 1 + 1e-9) ts.push(t); }
    }
    const cut = ts.filter(t => t >= 0 && t <= 1).sort((x, y) => x - y);
    for (let i = 0; i + 1 < cut.length; i++) {
      if ((cut[i + 1] - cut[i]) * L < eps) continue;
      const A = node([a[0] + d[0] * cut[i], a[1] + d[1] * cut[i]]), B = node([a[0] + d[0] * cut[i + 1], a[1] + d[1] * cut[i + 1]]);
      if (A === B) continue;
      const key = Math.min(A, B) + "," + Math.max(A, B); if (edges.has(key)) continue;
      const m = [(nodes[A][0] + nodes[B][0]) / 2, (nodes[A][1] + nodes[B][1]) / 2], h = tol * 1.5 / Math.hypot(nodes[B][0] - nodes[A][0], nodes[B][1] - nodes[A][1]), nx = -(nodes[B][1] - nodes[A][1]) * h, ny = (nodes[B][0] - nodes[A][0]) * h;
      const left = filled([m[0] + nx, m[1] + ny]), right = filled([m[0] - nx, m[1] - ny]);
      edges.set(key, left === right ? null : left ? [A, B] : [B, A]);
    }
  }
  const next = new Map(); for (const e of edges.values()) if (e) next.set(e[0], [...(next.get(e[0]) || []), e[1]]);
  const out = [];
  for (const [s, list] of next) while (list.length) {
    const l = [s]; let from = s, at = list.pop();
    while (at !== s && l.length < 1e5) {
      l.push(at); const go = next.get(at); if (!go || !go.length) return null;       // an open end: nothing to trust
      // at a corner two loops share, the sharpest turn right keeps them apart
      const a0 = Math.atan2(nodes[at][1] - nodes[from][1], nodes[at][0] - nodes[from][0]);
      let bi = 0, best = Infinity; go.forEach((k, i) => { let t = Math.atan2(nodes[k][1] - nodes[at][1], nodes[k][0] - nodes[at][0]) - a0; while (t <= -Math.PI) t += 2 * Math.PI; while (t > Math.PI) t -= 2 * Math.PI; if (t < best) { best = t; bi = i; } });
      from = at; at = go.splice(bi, 1)[0];
    }
    const pts = straight(l.map(k => nodes[k]), tol); if (pts.length > 2 && Math.abs(area2(pts)) > tol * tol) out.push(pts);
  }
  return out;
}
// a loop without the points that lie on the line between their neighbours
function straight(l, tol) {
  let out = l.slice();
  for (let i = 0; i < out.length && out.length > 3;) { const p = out[(i + out.length - 1) % out.length], q = out[(i + 1) % out.length], a = out[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (Math.abs((a[0] - p[0]) * (q[1] - p[1]) - (a[1] - p[1]) * (q[0] - p[0])) / L < tol / 2) out.splice(i, 1); else i++; }
  return out;
}

// ---------- clipping a line by the drawing's frame ----------
function clipped(a, b, boxes) {
  if (!boxes || !boxes.length) return [[a, b]];
  const d = [b[0] - a[0], b[1] - a[1]], runs = [];
  for (const [x0, y0, x1, y1] of boxes) {
    let lo = 0, hi = 1;
    for (const [p, q] of [[-d[0], a[0] - x0], [d[0], x1 - a[0]], [-d[1], a[1] - y0], [d[1], y1 - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) hi = -1; } else if (p < 0) lo = Math.max(lo, q / p); else hi = Math.min(hi, q / p); }
    if (hi > lo + 1e-9) runs.push([lo, hi]);
  }
  runs.sort((x, y) => x[0] - y[0]); const all = [];
  for (const r of runs) { const l = all.at(-1); if (l && r[0] <= l[1] + 1e-9) l[1] = Math.max(l[1], r[1]); else all.push(r.slice()); }
  const at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t];
  return all.map(([t, u]) => [t ? at(t) : a, u < 1 ? at(u) : b]);
}
const outside = (pts, boxes) => boxes && boxes.length && boxes.every(b => ["0", "1"].some(k => pts.every(p => p[k] < b[k]) || pts.every(p => p[k] > b[+k + 2])));

// ---------- writing ----------
const f6 = (x) => { const r = Math.round(x * 1e4) / 1e4 || 0; return Number.isInteger(r) ? r + ".0" : String(r); };
// text: other letters as \U+XXXX; ^ and %% have a meaning of their own in AutoCAD
const say = (s) => String(s).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\^/g, "^ ").replace(/%%/g, "%%37%%37").replace(/[^\u0000-\u007e]/g, (c) => "\\U+" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")).slice(0, 2000);
// what may run out of the drawing's frame and is cut there; the building itself never is, however small the paper
const LOOSE = new Set(["seen", "furniture", "hatch", "other"]);
const TOL_MM = 0.002;    // the sheet's numbers have three places

export function svgToDXF(svg, { lang = "tr", roles = null } = {}) {
  const { root, list } = elements(String(svg || "")), en = lang === "en";
  const vb = String(root.viewBox || "").trim().split(/[\s,]+/).map(Number), H = vb.length === 4 && vb[3] > 0 ? vb[1] + vb[3] : num(root.height, 297);
  // the scale: the sheet's own word, else "1/100" as the title block writes it
  let k = Number(root["data-k"]);
  if (!(k > 0)) { const own = list.filter(e => e.isText && e.classes.some(c => c === "antet-value" || c === "drawing-scale")).map(e => /\b1\s*[/:]\s*(\d+(?:[.,]\d+)?)/.exec(e.text)).find(Boolean); k = 10 / (own ? num(own[1].replace(",", "."), 100) : 100); }
  const ox = root["data-ox"] != null ? num(root["data-ox"]) : vb.length === 4 ? vb[0] : 0, oy = root["data-oy"] != null ? num(root["data-oy"]) : H;
  const W = ([x, y]) => [(x - ox) / k, (oy - y) / k];                      // paper mm -> the model's cm
  const on = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

  const ents = [], ext = [Infinity, Infinity, -Infinity, -Infinity];
  let handle = 0x100;
  const h = () => (handle++).toString(16).toUpperCase();
  const seen = (p) => { ext[0] = Math.min(ext[0], p[0]); ext[1] = Math.min(ext[1], p[1]); ext[2] = Math.max(ext[2], p[0]); ext[3] = Math.max(ext[3], p[1]); return p; };
  const layerName = (key) => LAYERS[key][en ? 1 : 0];
  const add = (type, key, sub, body, opt = "") => ents.push([0, type, 5, h(), 330, "1F", 100, "AcDbEntity", 8, layerName(key), ...(opt || []), 100, sub, ...body]);
  const look = (e) => { const o = [], d = e.st["stroke-dasharray"]; if (d && d !== "none") o.push(6, d.trim().split(/[\s,]+/).length > 2 ? "DASHDOT" : "DASHED"); if (/^#(d00|e00|f00|c00|b42318)/i.test(e.st.stroke || "")) o.push(62, 1); return o; };
  // the same line drawn twice (a fixture's two bodies share an edge) is one line in the file
  const once = new Set(), first = (...k) => { const s = k.join("|"); return !once.has(s) && !!once.add(s); }, at1 = (p) => p[0].toFixed(2).replace(/^-(0\.00)$/, "$1") + "," + p[1].toFixed(2).replace(/^-(0\.00)$/, "$1");
  const line = (key, a, b, o) => { const p = seen(W(a)), q = seen(W(b)); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4 && first(key, o, ...[at1(p), at1(q)].sort())) add("LINE", key, "AcDbLine", [10, f6(p[0]), 20, f6(p[1]), 30, "0.0", 11, f6(q[0]), 21, f6(q[1]), 31, "0.0"], o); };
  // pts: paper mm, a third number is a bulge (its sign turns, y goes up in the drawing)
  const poly = (key, pts, closed, o) => first("p", key, closed, o, ...pts.map(p => at1(W(p)) + (p[2] ? "b" + f6(p[2]) : ""))) && add("LWPOLYLINE", key, "AcDbPolyline", [90, pts.length, 70, closed ? 1 : 0, 43, "0.0", ...pts.flatMap(p => { const q = seen(W(p)); return [10, f6(q[0]), 20, f6(q[1]), ...(p[2] ? [42, f6(-p[2])] : [])]; })], o);
  function hatch(key, loops, name) {
    const P = PATTERNS[name], s = P ? P.step / k : 0;
    const def = !P ? [] : P.dots ? [[0, [s / 2, s], [0, -s]]] : P.lines.map(a => { const r = a * Math.PI / 180; return [a, [-Math.sin(r) * s, Math.cos(r) * s], []]; });
    add("HATCH", key, "AcDbHatch", [10, "0.0", 20, "0.0", 30, "0.0", 210, "0.0", 220, "0.0", 230, "1.0", 2, name, 70, P ? 0 : 1, 71, 0, 91, loops.length,
      ...loops.flatMap((l, i) => [92, i ? 2 : 3, 72, 0, 73, 1, 93, l.length, ...l.flatMap(p => { const q = W(p); return [10, f6(q[0]), 20, f6(q[1])]; }), 97, 0]),
      75, 0, 76, 1, ...(P ? [52, "0.0", 41, "1.0", 77, 0, 78, def.length, ...def.flatMap(([a, o, dash]) => [53, f6(a), 43, "0.0", 44, "0.0", 45, f6(o[0]), 46, f6(o[1]), 79, dash.length, ...dash.flatMap(x => [49, f6(x)])])] : []),
      98, 1, 10, "0.0", 20, "0.0"]);
  }
  function text(e, key) {
    const size = num(e.st["font-size"], 3), at = on(e.m, num(e.a.x), num(e.a.y) + num(e.a.dy)), q = seen(W(at)), ang = -Math.atan2(e.m[1], e.m[0]) * 180 / Math.PI, just = { middle: 1, end: 2 }[e.st["text-anchor"]] || 0;
    const s = say(e.text.trim()); if (!s) return;
    // (an SVG size is the letters' body, a DXF height that of a capital)
    add("TEXT", key, "AcDbText", [10, f6(q[0]), 20, f6(q[1]), 30, "0.0", 40, f6(size * 0.72 * Math.hypot(e.m[0], e.m[1]) / k), 1, s, 50, f6((ang + 360) % 360), 7, "MIMARI", 72, just, ...(just ? [11, f6(q[0]), 21, f6(q[1]), 31, "0.0"] : []), 100, "AcDbText"]);
  }
  function layerOf(e) {
    for (const c of e.classes) {
      const own = roles && roles[c] ? ROLE[roles[c]] : (BY_CLASS.find(([re]) => re.test(c)) || [])[1];
      if (!own) continue;
      // (columns and walls share the class "poche": the material says which)
      if (own === "wall" || own === "concrete") return CONCRETE.test(e.st["data-mat"] || "") || (!e.st["data-mat"] && own === "concrete") ? "concrete" : "wall";
      return own;
    }
    return e.isText ? "text" : "other";
  }

  // the cut pieces first: joined by material, hatched, outlined (under everything else, as on the sheet)
  const cut = new Map(), rest = [];
  for (const e of list) {
    if (e.classes[0] === "halo" || (e.isText && /^#f{3,6}$|^white$/i.test(e.st.stroke || ""))) continue;
    if (e.classes[0] === "poche-edge") continue;                         // the same outline, as a pen's width
    if (e.classes[0] === "poche" && e.tag === "path") {
      const key = (e.st["data-mat"] || "") + "|" + (e.st.fill || ""), loops = pathLines(e.a.d).map(l => flat(l).map(p => on(e.m, p[0], p[1]))).filter(l => l.length > 2);
      if (loops.length) cut.set(key, { e, shapes: [...(cut.get(key)?.shapes || []), loops] });
    } else rest.push(e);
  }
  for (const [key, { e, shapes }] of cut) {
    const [mat, fill] = key.split("|"), layer = layerOf(e), loops = unite(shapes, TOL_MM * 2) || shapes.flat(), pat = patternOf(mat, fill);
    const outer = loops.filter(l => area2(l) > 0).map(l => ({ l, holes: [], A: area2(l) })).sort((a, b) => a.A - b.A);
    for (const l of loops) if (area2(l) <= 0) { const o = outer.find(x => inside([(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2], [x.l])); if (o) o.holes.push(l); }
    if (pat) for (const o of outer) hatch("hatch", [o.l, ...o.holes], pat);
    for (const l of loops) poly(layer, l, true);
  }
  for (const e of rest) {
    const a = e.a, key = layerOf(e), clip = LOOSE.has(key) ? e.clip : null, o = look(e), stroke = e.st.stroke, fill = e.st.fill;
    if (e.isText) { if (!outside([on(e.m, num(a.x), num(a.y))], clip)) text(e, key); continue; }
    const drawn = (stroke == null || stroke !== "none") && !/^#f{3,6}$|^white$/i.test(stroke || ""), solid = fill && !/^(none|white|#f{3,6})$/i.test(fill) && !/^url/.test(fill), pat = /^url/.test(fill || "") ? patternOf(e.st["data-mat"] || "", fill) : null;
    if (!drawn && !solid && !pat) continue;                               // a white mask, the paper itself
    let lines = [];
    if (e.tag === "line") lines = [{ pts: [[num(a.x1), num(a.y1)], [num(a.x2), num(a.y2)]], closed: false }];
    else if (e.tag === "polyline" || e.tag === "polygon") { const v = (a.points || "").trim().split(/[\s,]+/).map(Number), pts = []; for (let i = 0; i + 1 < v.length; i += 2) pts.push([v[i], v[i + 1]]); lines = [{ pts, closed: e.tag === "polygon" }]; }
    else if (e.tag === "rect") { const x = num(a.x), y = num(a.y), w = num(a.width), hh = num(a.height); lines = [{ pts: [[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]], closed: true }]; }
    else if (e.tag === "path") lines = pathLines(a.d);
    else {
      const rx = num(a.r ?? a.rx), ry = num(a.r ?? a.ry), c = on(e.m, num(a.cx), num(a.cy)), s = Math.hypot(e.m[0], e.m[1]) / k, q = W(c), turn = -Math.atan2(e.m[1], e.m[0]);
      if (!(rx > 0) || !(ry > 0) || outside([c], clip)) continue;
      if (solid) hatch(key, [Array.from({ length: 16 }, (_, i) => on(e.m, num(a.cx) + rx * Math.cos(i * Math.PI / 8), num(a.cy) + ry * Math.sin(i * Math.PI / 8)))], "SOLID");
      seen([q[0] - rx * s, q[1] - ry * s]); seen([q[0] + rx * s, q[1] + ry * s]);
      if (rx === ry) add("CIRCLE", key, "AcDbCircle", [10, f6(q[0]), 20, f6(q[1]), 30, "0.0", 40, f6(rx * s)], o);
      else { const wide = rx >= ry, r = (wide ? rx : ry) * s, t = turn + (wide ? 0 : Math.PI / 2); add("ELLIPSE", key, "AcDbEllipse", [10, f6(q[0]), 20, f6(q[1]), 30, "0.0", 11, f6(r * Math.cos(t)), 21, f6(r * Math.sin(t)), 31, "0.0", 210, "0.0", 220, "0.0", 230, "1.0", 40, String(Math.min(rx, ry) / Math.max(rx, ry)), 41, "0.0", 42, String(2 * Math.PI)], o); }
      continue;
    }
    const paper = lines.map(l => ({ closed: l.closed, pts: l.pts.map(p => { const q = on(e.m, p[0], p[1]); if (p[2]) q.push(e.m[0] * e.m[3] - e.m[1] * e.m[2] < 0 ? -p[2] : p[2]); return q; }) })).filter(l => l.pts.length > 1 && l.pts.flat().every(Number.isFinite) && !outside(l.pts, clip));
    const full = paper.filter(l => l.closed || solid || pat).map(flat).filter(l => l.length > 2);
    if ((solid || pat) && full.length) hatch(pat ? "hatch" : key, full, pat || "SOLID");
    for (const l of paper) {
      if (!drawn && !solid) continue;
      if (l.pts.length === 2 && !l.pts[0][2] && !l.closed) for (const [p, q] of clipped(l.pts[0], l.pts[1], clip)) line(key, p, q, o);
      else poly(key, l.pts, l.closed || (solid && !drawn), o);
    }
  }
  if (!(ext[0] <= ext[2])) ext.splice(0, 4, 0, 0, vb.length === 4 ? vb[2] / k : 420, H / k);

  // ---- the tables, blocks and objects AutoCAD asks for
  const mm = (x) => f6(x / k), rec = (type, sub, hd, own, body) => [0, type, type === "DIMSTYLE" ? 105 : 5, hd, 330, own, 100, "AcDbSymbolTableRecord", 100, sub, ...body];
  const table = (name, hd, rows, more = []) => [0, "TABLE", 2, name, 5, hd, 330, 0, 100, "AcDbSymbolTable", 70, rows.length, ...more, ...rows.flat(), 0, "ENDTAB"];
  const ltype = (name, says, dash) => rec("LTYPE", "AcDbLinetypeTableRecord", h(), "5", [2, name, 70, 0, 3, says, 72, 65, 73, dash.length, 40, mm(dash.reduce((s, x) => s + Math.abs(x), 0)), ...dash.flatMap(x => [49, mm(x), 74, 0])]);
  const layer = (name, colour, lw, lt) => rec("LAYER", "AcDbLayerTableRecord", h(), "2", [2, name, 70, 0, 62, colour, 6, lt, 370, lw, 390, "F"]);
  const cx = (ext[0] + ext[2]) / 2, cy = (ext[1] + ext[3]) / 2, tall = Math.max(ext[3] - ext[1], (ext[2] - ext[0]) / 1.6, 1) * 1.05;
  const tables = [0, "SECTION", 2, "TABLES",
    ...table("VPORT", "8", [rec("VPORT", "AcDbViewportTableRecord", h(), "8", [2, "*ACTIVE", 70, 0, 10, "0.0", 20, "0.0", 11, "1.0", 21, "1.0", 12, f6(cx), 22, f6(cy), 13, "0.0", 23, "0.0", 14, "10.0", 24, "10.0", 15, "10.0", 25, "10.0", 16, "0.0", 26, "0.0", 36, "1.0", 17, "0.0", 27, "0.0", 37, "0.0", 40, f6(tall), 41, "1.6", 42, "50.0", 43, "0.0", 44, "0.0", 50, "0.0", 51, "0.0", 71, 0, 72, 100, 73, 1, 74, 3, 75, 0, 76, 0, 77, 0, 78, 0])]),
    ...table("LTYPE", "5", [ltype("ByBlock", "", []), ltype("ByLayer", "", []), ltype("CONTINUOUS", "Solid line", []), ltype("DASHED", "__ __ __ __", [2, -1]), ltype("DASHDOT", "____ _ ____ _", [8, -1.2, 0.6, -1.2])]),
    ...table("LAYER", "2", [layer("0", 7, 18, "CONTINUOUS"), ...Object.keys(LAYERS).map(x => layer(layerName(x), LAYERS[x][2], LAYERS[x][3], LAYERS[x][4] || "CONTINUOUS"))]),
    ...table("STYLE", "3", [["Standard", "txt"], ["MIMARI", "arial.ttf"]].map(([n, f]) => rec("STYLE", "AcDbTextStyleTableRecord", h(), "3", [2, n, 70, 0, 40, "0.0", 41, "1.0", 50, "0.0", 71, 0, 42, "2.5", 3, f, 4, ""]))),
    ...table("VIEW", "6", []), ...table("UCS", "7", []),
    ...table("APPID", "9", [rec("APPID", "AcDbRegAppTableRecord", h(), "9", [2, "ACAD", 70, 0])]),
    ...table("DIMSTYLE", "A", [rec("DIMSTYLE", "AcDbDimStyleTableRecord", h(), "A", [2, "Standard", 70, 0])], [100, "AcDbDimStyleTable", 71, 0]),
    ...table("BLOCK_RECORD", "1", [["1F", "*Model_Space"], ["1B", "*Paper_Space"]].map(([hd, n]) => rec("BLOCK_RECORD", "AcDbBlockTableRecord", hd, "1", [2, n]))),
    0, "ENDSEC"];
  const block = (own, name, space) => [0, "BLOCK", 5, h(), 330, own, 100, "AcDbEntity", ...space, 8, "0", 100, "AcDbBlockBegin", 2, name, 70, 0, 10, "0.0", 20, "0.0", 30, "0.0", 3, name, 1, "", 0, "ENDBLK", 5, h(), 330, own, 100, "AcDbEntity", ...space, 8, "0", 100, "AcDbBlockEnd"];
  const blocks = [0, "SECTION", 2, "BLOCKS", ...block("1F", "*Model_Space", []), ...block("1B", "*Paper_Space", [67, 1]), 0, "ENDSEC"];
  const objects = [0, "SECTION", 2, "OBJECTS",
    0, "DICTIONARY", 5, "C", 330, 0, 100, "AcDbDictionary", 281, 1, 3, "ACAD_GROUP", 350, "D", 3, "ACAD_PLOTSTYLENAME", 350, "E",
    0, "DICTIONARY", 5, "D", 330, "C", 100, "AcDbDictionary", 281, 1,
    0, "ACDBDICTIONARYWDFLT", 5, "E", 330, "C", 100, "AcDbDictionary", 281, 1, 3, "Normal", 350, "F", 100, "AcDbDictionaryWithDefault", 340, "F",
    0, "ACDBPLACEHOLDER", 5, "F", 330, "E", 0, "ENDSEC"];
  const cls = (a, b) => [0, "CLASS", 1, a, 2, b, 3, "ObjectDBX Classes", 90, 0, 280, 0, 281, 0];
  const classes = [0, "SECTION", 2, "CLASSES", ...cls("ACDBDICTIONARYWDFLT", "AcDbDictionaryWithDefault"), ...cls("ACDBPLACEHOLDER", "AcDbPlaceHolder"), 0, "ENDSEC"];
  const header = [0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1015", 9, "$DWGCODEPAGE", 3, "ANSI_1254", 9, "$INSBASE", 10, "0.0", 20, "0.0", 30, "0.0",
    9, "$EXTMIN", 10, f6(ext[0]), 20, f6(ext[1]), 30, "0.0", 9, "$EXTMAX", 10, f6(ext[2]), 20, f6(ext[3]), 30, "0.0", 9, "$LIMMIN", 10, f6(ext[0]), 20, f6(ext[1]), 9, "$LIMMAX", 10, f6(ext[2]), 20, f6(ext[3]),
    9, "$LTSCALE", 40, "1.0", 9, "$TEXTSTYLE", 7, "MIMARI", 9, "$CLAYER", 8, "0", 9, "$LUNITS", 70, 2, 9, "$LUPREC", 70, 2, 9, "$MEASUREMENT", 70, 1, 9, "$INSUNITS", 70, 5, 9, "$LWDISPLAY", 290, 1, 9, "$HANDSEED", 5, handle.toString(16).toUpperCase(), 0, "ENDSEC"];
  const all = [header, classes, tables, blocks, [0, "SECTION", 2, "ENTITIES"], ...ents, [0, "ENDSEC"], objects, [0, "EOF"]], out = [];
  for (const g of all) for (let i = 0; i < g.length; i += 2) out.push(String(g[i]).padStart(3, " "), String(g[i + 1]));
  return out.join("\r\n") + "\r\n";
}
// a line's points with its arcs cut into short pieces (for hatches, which take straight edges)
function flat(l) {
  const out = [];
  l.pts.forEach((p, i) => {
    out.push([p[0], p[1]]);
    const q = l.pts[(i + 1) % l.pts.length]; if (!p[2] || (i === l.pts.length - 1 && !l.closed)) return;
    const t = 4 * Math.atan(p[2]), n = Math.max(2, Math.ceil(Math.abs(t) / (Math.PI / 12))), d = [q[0] - p[0], q[1] - p[1]], r = 1 / Math.tan(t / 2) / 2, c = [(p[0] + q[0]) / 2 - d[1] * r, (p[1] + q[1]) / 2 + d[0] * r];
    for (let k = 1; k < n; k++) { const a = t * k / n, x = p[0] - c[0], y = p[1] - c[1]; out.push([c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]); }
  });
  if (out.length > 2 && Math.hypot(out[0][0] - out.at(-1)[0], out[0][1] - out.at(-1)[1]) < 1e-6) out.pop();
  return out;
}
