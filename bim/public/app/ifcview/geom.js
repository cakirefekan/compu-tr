// The IFC inspector's geometry (lesson 16): the "Body" shapes of an IFC file's products as triangles, for the
// inspector's 3D view. Pure JS, no DOM; runs in node. It draws only what it can read exactly and says what it could
// not: nothing is guessed.
//   shapes(file) -> {products: Map<id, {id, status, reasons: [key], parts: [{pos: Float32Array, color, opacity}]}>,
//                    box: {lo, hi} | null, main: {lo, hi} | null, tally: {drawn, partial, none, opening}}
//     file is inspect(text) (read.js). Coordinates are metres in the file's world (the project's length unit read).
//     box holds every drawn shape; main is the view's first fit: the elements, and the loose objects (proxies,
//     annotations, geographic elements: markers often) only where they stand near them, so a far marker does not
//     shrink the model to a dot. Nothing is left undrawn by it.
//     status "drawn": every item of its body was drawn; "partial": some were, or a cut was not made (reasons say
//     which); "none": nothing could be drawn (reasons say why); "opening": an opening element (a void, not drawn).
//   Read: IfcLocalPlacement chains; IfcExtrudedAreaSolid of IfcRectangleProfileDef, IfcCircleProfileDef,
//   IfcArbitraryClosedProfileDef and IfcArbitraryProfileDefWithVoids over IfcPolyline or IfcIndexedPolyCurve (line
//   and three-point arc segments); IfcTriangulatedFaceSet, IfcPolygonalFaceSet (with PnIndex); IfcFacetedBrep;
//   IfcMappedItem (its target's origin, axes, Axis2's sense and scale); IfcBooleanResult and IfcBooleanClippingResult draw their
//   first operand and say that the cut was not made; openings are not cut out of their elements (said too).
//   Colours: the first surface colour of a styled item (display only).
// Attribute positions: as check/checks-b.js reads them, and for the face sets, the mapped item, the transformation
// operator and the indexed poly curve the IFC 4.3.2.0 documentation (standards.buildingsmart.org, opened 2026-12-30).
import { triangulate } from "../../core/mesh.js";

const isRef = (v) => v && typeof v === "object" && "ref" in v;
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v ? str(v.value) : null);
const ID = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return l > 1e-12 ? a.map(x => x / l) : null; };
const vec = (a) => (Array.isArray(a) ? [num(a[0]) ?? 0, num(a[1]) ?? 0, num(a[2]) ?? 0] : null);
const apply = (f, p) => [0, 1, 2].map(i => f[0][i] + f[1][i] * p[0] + f[2][i] * p[1] + f[3][i] * (p[2] ?? 0));
const applyDir = (f, d) => [0, 1, 2].map(i => f[1][i] * d[0] + f[2][i] * d[1] + f[3][i] * d[2]);
const compose = (outer, inner) => [apply(outer, inner[0]), applyDir(outer, inner[1]), applyDir(outer, inner[2]), applyDir(outer, inner[3])];

export const COLORS = { IFCWALL: "#d9d4c7", IFCWALLSTANDARDCASE: "#d9d4c7", IFCSLAB: "#bdb8ae", IFCROOF: "#9c7e62", IFCDOOR: "#b48a5a", IFCWINDOW: "#9cc7d8", IFCCOLUMN: "#b8b5ad", IFCBEAM: "#b8b5ad", IFCSTAIR: "#b8b5ad", IFCRAILING: "#7c858c", IFCCOVERING: "#efece6", IFCSPACE: "#8fb8a8", IFCFURNITURE: "#b48a5a" };
const DEFAULT = "#c9c6bf";

export function shapes(file) {
  const step = file.step, L = file.units.length;
  const reasons = new Set();
  const why = (k) => { reasons.add(k); return null; };

  // the axes as IFC builds them (IfcFirstProjAxis, IfcSecondProjAxis): x is the given direction, else (1,0,0), or
  // (0,1,0) when z is (1,0,0), projected on the plane normal to z; y is the given direction, else (0,1,0), made
  // normal to z and x, so a given Axis2 may mirror the shape. A direction that cannot be projected is not guessed.
  const dirOf = (r) => { const e = step.get(r); return e ? vec(e.args[0]) : null; };
  const isX = (z) => Math.abs(z[0] - 1) < 1e-9 && Math.abs(z[1]) < 1e-9 && Math.abs(z[2]) < 1e-9;
  const firstProj = (z, a) => { a = a ?? (isX(z) ? [0, 1, 0] : [1, 0, 0]); const d = dot(a, z); return unit(a.map((v, i) => v - d * z[i])); };
  const secondProj = (z, x, a) => { a = a ?? [0, 1, 0]; const dz = dot(a, z); const b = a.map((v, i) => v - dz * z[i]); const dx = dot(b, x); return unit(b.map((v, i) => v - dx * x[i])); };
  // an axis placement as a frame; null (with the reason said) when it is of a kind not read or cannot be built
  function axisFrame(e) {
    if (!e) return ID;
    const o = vec(step.get(e.args[0])?.args[0]) ?? [0, 0, 0];
    if (e.type === "IFCAXIS2PLACEMENT2D") { const x = unit(dirOf(e.args[1]) ?? [1, 0, 0]); return x ? [o, x, [-x[1], x[0], 0], [0, 0, 1]] : why("placement:" + e.type); }
    if (e.type !== "IFCAXIS2PLACEMENT3D") return why("placement:" + e.type);
    const z = unit(dirOf(e.args[1]) ?? [0, 0, 1]), x = z && firstProj(z, dirOf(e.args[2]));
    if (!x) return why("placement:" + e.type);
    return [o, x, cross(z, x), z];
  }
  // an object placement chain; cached per placement with the reasons it gave, so every product sharing it says them;
  // a chain that loops or cannot be read is null: the product is not drawn at a guessed place
  const placed = new Map();
  function placementFrame(pl, path = new Set()) {
    if (pl == null) return ID;
    const p = step.get(pl);
    if (!p) return why("placement:none");
    if (placed.has(p.id)) { const c = placed.get(p.id); c.why.forEach(k => reasons.add(k)); return c.f; }
    if (p.type !== "IFCLOCALPLACEMENT") return why("placement:" + p.type);
    if (path.has(p.id)) return why("loop");
    if (path.size > 256) return why("limit");
    path.add(p.id);
    const before = new Set(reasons); reasons.clear();
    const outer = isRef(p.args[0]) ? placementFrame(p.args[0], path) : ID;
    const own = outer && axisFrame(step.get(p.args[1]));
    const f = outer && own ? compose(outer, own) : null;
    const mine = [...reasons];
    before.forEach(k => reasons.add(k));
    path.delete(p.id);
    if (!mine.includes("loop") && !mine.includes("limit")) placed.set(p.id, { f, why: mine });
    return f;
  }
  // a transformation operator: Axis1 1st, Axis2 2nd, LocalOrigin 3rd, Scale 4th, Axis3 5th, Scale2, Scale3 (non-uniform)
  function operatorFrame(t) {
    if (!t) return ID;
    const o = vec(step.get(t.args[2])?.args[0]) ?? [0, 0, 0], s = num(t.args[3]) ?? 1;
    const z = unit(dirOf(t.args[4]) ?? [0, 0, 1]), x = z && firstProj(z, dirOf(t.args[0])), y = x && secondProj(z, x, dirOf(t.args[1]));
    if (!y) return why("placement:" + t.type);
    const nu = t.type === "IFCCARTESIANTRANSFORMATIONOPERATOR3DNONUNIFORM", s2 = nu ? num(t.args[5]) ?? s : s, s3 = nu ? num(t.args[6]) ?? s : s;
    return [o, x.map(v => v * s), y.map(v => v * s2), z.map(v => v * s3)];
  }

  // ---- curves as 2D point lists (closed: the last point is not the first again)
  const arc3 = (a, b, c) => {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-12) return [a, b, c];
    const sq = (p) => p[0] * p[0] + p[1] * p[1];
    const cx = (sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d, cy = (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d;
    const r = Math.hypot(a[0] - cx, a[1] - cy), ang = (p) => Math.atan2(p[1] - cy, p[0] - cx);
    let t0 = ang(a), t1 = ang(b), t2 = ang(c);
    const ccw = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 0;
    const norm = (t) => (ccw ? ((t - t0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) : ((t0 - t) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI));
    const sweep = norm(t2), n = Math.max(2, Math.ceil(sweep / (Math.PI / 18)));
    void t1;
    const out = [];
    for (let i = 0; i <= n; i++) { const t = t0 + (ccw ? 1 : -1) * sweep * i / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
    return out;
  };
  function curve2(c) {
    if (!c) return why("curve:none");
    if (c.type === "IFCPOLYLINE") return refs(c.args[0]).map(r => vec(step.get(r)?.args[0])).filter(Boolean).map(q => [q[0], q[1]]);
    if (c.type === "IFCINDEXEDPOLYCURVE") {
      const list = step.get(c.args[0]), pts = Array.isArray(list?.args[0]) ? list.args[0].map(q => [num(q[0]) ?? 0, num(q[1]) ?? 0]) : null;
      if (!pts) return why("curve:" + c.type);
      if (!Array.isArray(c.args[1])) return pts;
      const out = [];
      for (const s of c.args[1]) {
        const idx = Array.isArray(s?.value) ? s.value.map(num) : null;
        if (!idx || idx.some(i => i == null || !pts[i - 1])) return why("curve:" + c.type);
        const seg = s.type === "IFCARCINDEX" && idx.length === 3 ? arc3(pts[idx[0] - 1], pts[idx[1] - 1], pts[idx[2] - 1]) : idx.map(i => pts[i - 1]);
        for (const q of seg) { const last = out[out.length - 1]; if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-9) out.push(q); }
      }
      return out;
    }
    return why("curve:" + c.type);
  }
  const closeRing = (l) => { if (l && l.length > 1 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 1e-9) l = l.slice(0, -1); return l && l.length >= 3 ? l : null; };
  // a profile: {outer, holes} in the profile's plane
  function profile(p) {
    if (!p) return why("profile:none");
    if (p.type === "IFCRECTANGLEPROFILEDEF") {
      const f = axisFrame(step.get(p.args[2])), X = (num(p.args[3]) ?? 0) / 2, Y = (num(p.args[4]) ?? 0) / 2;
      if (!f || !(X > 0 && Y > 0)) return why("profile:" + p.type);
      return { outer: [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].map(q => apply(f, q)), holes: [] };
    }
    if (p.type === "IFCCIRCLEPROFILEDEF") {
      const f = axisFrame(step.get(p.args[2])), r = num(p.args[3]) ?? 0;
      if (!f || !(r > 0)) return why("profile:" + p.type);
      return { outer: Array.from({ length: 32 }, (_, i) => apply(f, [r * Math.cos(i * Math.PI / 16), r * Math.sin(i * Math.PI / 16)])), holes: [] };
    }
    if (p.type === "IFCARBITRARYCLOSEDPROFILEDEF" || p.type === "IFCARBITRARYPROFILEDEFWITHVOIDS") {
      const outer = closeRing(curve2(step.get(p.args[2])));
      if (!outer) return why("profile:" + p.type);
      const holes = p.type === "IFCARBITRARYPROFILEDEFWITHVOIDS" ? refs(p.args[3]).map(r => closeRing(curve2(step.get(r)))) : [];
      if (holes.some(h => !h)) return why("profile:" + p.type);
      return { outer: outer.map(q => [q[0], q[1], 0]), holes: holes.map(h => h.map(q => [q[0], q[1], 0])) };
    }
    return why("profile:" + p.type);
  }

  // ---- items as triangles in frame f: pushes flat xyz into out (metres)
  const put = (out, f, q) => { const w = apply(f, q); out.push(w[0] * L, w[1] * L, w[2] * L); };
  function meshTris(out, f, m) {
    const { tris } = triangulate(m);
    for (const t of tris) for (const k of t) put(out, f, m.v[k]);
    return tris.length > 0;
  }
  const styleOf = new Map();
  for (const s of step.all("IFCSTYLEDITEM")) {
    // Item 1st, Styles 2nd: the first surface colour reached (rendering or shading: SurfaceColour 1st, Transparency 2nd)
    const it = s.args[0]?.ref; if (it == null || styleOf.has(it)) continue;
    const stack = refs(s.args[1]).map(r => [r.ref, 0]), seen = new Set();
    while (stack.length) {
      const [r, d] = stack.shift(); if (seen.has(r) || d > 5) continue; seen.add(r);
      const e = step.byId.get(r); if (!e) continue;
      if (e.type === "IFCSURFACESTYLERENDERING" || e.type === "IFCSURFACESTYLESHADING") {
        const c = step.get(e.args[0]);
        if (c && c.type === "IFCCOLOURRGB") { const rgb = [1, 2, 3].map(i => Math.round(Math.max(0, Math.min(1, num(c.args[i]) ?? 0.8)) * 255)); styleOf.set(it, { color: "#" + rgb.map(x => x.toString(16).padStart(2, "0")).join(""), opacity: 1 - Math.max(0, Math.min(0.9, num(e.args[1]) ?? 0)) }); break; }
      }
      for (const a of e.args) for (const x of refs(Array.isArray(a) ? a : [a])) stack.push([x.ref, d + 1]);
    }
  }
  // one item: returns {ok, partial} after pushing its parts. A mapped item whose map is already on the way down (a
  // map that holds itself) is not followed again, and the whole file has a budget of items and triangles, so a small
  // file cannot make the reader work for ever: what is left is said ("loop", "limit"), never guessed.
  const budget = { items: 200000, floats: 3e7 };
  let floats = 0;
  function item(it, f, parts, style, k = 0, maps = new Set()) {
    if (!it) return { ok: false };
    if (k > 12 || --budget.items < 0 || floats > budget.floats) { reasons.add("limit"); return { ok: false }; }
    const st = styleOf.get(it.id) || style;
    if (it.type === "IFCMAPPEDITEM") {
      const map = step.get(it.args[0]), target = step.get(it.args[1]);
      if (!map) { reasons.add("item:" + it.type); return { ok: false }; }
      if (maps.has(map.id)) { reasons.add("loop"); return { ok: false }; }
      const op = operatorFrame(target), origin = op && axisFrame(step.get(map.args[0]));
      if (!origin) { reasons.add("item:" + it.type); return { ok: false }; }
      const g = compose(compose(f, op), origin);
      const rep = step.get(map.args[1]);
      let ok = false, partial = false;
      maps.add(map.id);
      for (const r of refs(rep?.args[3])) { const x = item(step.get(r), g, parts, st, k + 1, maps); ok = ok || x.ok; partial = partial || x.partial || !x.ok; }
      maps.delete(map.id);
      return { ok, partial };
    }
    if (it.type === "IFCBOOLEANRESULT" || it.type === "IFCBOOLEANCLIPPINGRESULT") {
      // Operator, FirstOperand, SecondOperand: the first operand is drawn, the cut is not made (and said)
      reasons.add("cut:" + (it.args[0]?.enum || "?"));
      const x = item(step.get(it.args[1]), f, parts, st, k + 1);
      return { ok: x.ok, partial: true };
    }
    const out = [];
    let ok = false;
    if (it.type === "IFCEXTRUDEDAREASOLID") {
      // SweptArea, Position, ExtrudedDirection, Depth
      const pos = axisFrame(step.get(it.args[1])), g = pos && compose(f, pos), pr = profile(step.get(it.args[0])), d = unit(vec(step.get(it.args[2])?.args[0]) ?? [0, 0, 1]), h = num(it.args[3]) ?? 0;
      if (g && pr && d && h > 0) {
        const rings = [pr.outer, ...pr.holes], v = [], fs = [];
        const up = d.map(x => x * h);
        const base = (ring) => { const s = v.length; for (const q of ring) v.push(q); return ring.map((_, i) => s + i); };
        const top = (ring) => { const s = v.length; for (const q of ring) v.push([q[0] + up[0], q[1] + up[1], q[2] + up[2]]); return ring.map((_, i) => s + i); };
        const b = rings.map(base), t = rings.map(top);
        fs.push(b, t);
        rings.forEach((ring, j) => ring.forEach((_, i) => { const n = (i + 1) % ring.length; fs.push([[b[j][i], b[j][n], t[j][n], t[j][i]]]); }));
        ok = meshTris(out, g, { v, f: fs });
      }
    } else if (it.type === "IFCTRIANGULATEDFACESET" || it.type === "IFCPOLYGONALFACESET") {
      // triangulated: Coordinates, Normals, Closed, CoordIndex, PnIndex; polygonal: Coordinates, Closed, Faces, PnIndex
      const c = step.get(it.args[0]), pts = Array.isArray(c?.args[0]) ? c.args[0].map(vec) : null;
      const pn = Array.isArray(it.args[it.type === "IFCTRIANGULATEDFACESET" ? 4 : 3]) ? it.args[it.type === "IFCTRIANGULATEDFACESET" ? 4 : 3].map(num) : null;
      const at = (i) => { const j = pn ? pn[i - 1] : i; return pts && j != null ? pts[j - 1] ?? null : null; };
      if (pts && it.type === "IFCTRIANGULATEDFACESET" && Array.isArray(it.args[3])) {
        ok = true;
        for (const tr of it.args[3]) { const q = Array.isArray(tr) ? tr.map(x => at(num(x))) : []; if (q.length !== 3 || q.some(x => !x)) { ok = false; break; } for (const p of q) put(out, f, p); }
        if (!ok) out.length = 0;
      } else if (pts && it.type === "IFCPOLYGONALFACESET" && Array.isArray(it.args[2])) {
        const v = [], fs = [], idx = new Map(), vi = (i) => { if (!idx.has(i)) { const p = at(i); if (!p) return null; idx.set(i, v.length); v.push(p); } return idx.get(i); };
        let bad = false;
        for (const r of refs(it.args[2])) {
          const face = step.get(r); if (!face) { bad = true; break; }
          const loop = (l) => (Array.isArray(l) ? l.map(x => vi(num(x))) : null);
          const outer = loop(face.args[0]), inner = face.type === "IFCINDEXEDPOLYGONALFACEWITHVOIDS" && Array.isArray(face.args[1]) ? face.args[1].map(loop) : [];
          if (!outer || outer.some(x => x == null) || inner.some(l => !l || l.some(x => x == null))) { bad = true; break; }
          fs.push([outer, ...inner]);
        }
        ok = !bad && meshTris(out, f, { v, f: fs });
        if (!ok) out.length = 0;
      }
    } else if (it.type === "IFCFACETEDBREP") {
      // Outer (a closed shell: CfsFaces) -> faces (Bounds) -> bounds (Bound, Orientation) -> poly loops (Polygon)
      const shell = step.get(it.args[0]), v = [], fs = [];
      let bad = !shell;
      for (const fr of refs(shell?.args[0])) {
        const face = step.get(fr), loops = [];
        for (const br of refs(face?.args[0])) {
          const b = step.get(br), loop = step.get(b?.args[0]);
          if (!loop || loop.type !== "IFCPOLYLOOP") { bad = true; break; }
          const s = v.length, ps = refs(loop.args[0]).map(r => vec(step.get(r)?.args[0])).filter(Boolean);
          ps.forEach(p => v.push(p));
          const ring = ps.map((_, i) => s + i);
          if (b.type === "IFCFACEOUTERBOUND") loops.unshift(ring); else loops.push(ring);
        }
        if (bad) break;
        if (loops.length && loops[0].length >= 3) fs.push(loops);
      }
      ok = !bad && fs.length > 0 && meshTris(out, f, { v, f: fs });
      if (!ok) out.length = 0;
    } else { reasons.add("item:" + it.type); return { ok: false }; }
    if (!ok) { reasons.add("item:" + it.type); return { ok: false }; }
    floats += out.length;
    parts.push({ pos: new Float32Array(out), ...(st || {}) });
    return { ok: true, partial: false };
  }
  const BODY_TYPES = new Set(["SweptSolid", "AdvancedSweptSolid", "Tessellation", "Brep", "AdvancedBrep", "MappedRepresentation", "CSG", "Clipping", "SurfaceModel"]);
  const products = new Map(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const tally = { drawn: 0, partial: 0, none: 0, opening: 0 };
  const LOOSE = new Set(["IFCBUILDINGELEMENTPROXY", "IFCANNOTATION", "IFCGEOGRAPHICELEMENT"]), core = [], loose = [];
  const grow = (lo, hi, a, b) => { for (let k = 0; k < 3; k++) { if (a[k] < lo[k]) lo[k] = a[k]; if (b[k] > hi[k]) hi[k] = b[k]; } };
  for (const id of file.products()) {
    const e = step.byId.get(id);
    if (file.isOpening(id) || e.type === "IFCOPENINGELEMENT" || e.type === "IFCOPENINGSTANDARDCASE") { products.set(id, { id, status: "opening", reasons: ["opening"], parts: [] }); tally.opening++; continue; }
    const shape = step.get(e.args[6]);
    if (!shape) continue;   // a product without a shape (a site, a building, a storey often): nothing to draw, nothing to say
    reasons.clear();
    const reps = refs(shape.args[2]).map(r => step.get(r)).filter(Boolean);
    const body = reps.find(r => str(r.args[1]) === "Body") || reps.find(r => str(r.args[1]) == null && BODY_TYPES.has(str(r.args[2]) || ""));
    const parts = [];
    let status;
    if (!body) { status = "none"; reasons.add(reps.length ? "nobody" : "noshape"); }
    else {
      const f = placementFrame(e.args[5]);
      if (!f) status = "none";
      else {
        const style = { color: COLORS[e.type] || DEFAULT, opacity: e.type === "IFCSPACE" ? 0.18 : e.type === "IFCWINDOW" ? 0.55 : 1 };
        let any = false, all = true;
        for (const r of refs(body.args[3])) { const x = item(step.get(r), f, parts, style); any = any || x.ok; all = all && x.ok && !x.partial; }
        if (!refs(body.args[3]).length) { all = false; reasons.add("empty"); }
        if (file.openingsOf(id).length) { reasons.add("openings"); all = false; }
        status = !any ? "none" : all ? "drawn" : "partial";
      }
    }
    const plo = [Infinity, Infinity, Infinity], phi = [-Infinity, -Infinity, -Infinity];
    for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { const x = p.pos[i + k]; if (x < plo[k]) plo[k] = x; if (x > phi[k]) phi[k] = x; }
    if (plo[0] <= phi[0]) { grow(lo, hi, plo, phi); (LOOSE.has(e.type) ? loose : core).push([plo, phi]); }
    products.set(id, { id, status, reasons: [...reasons], parts });
    tally[status]++;
  }
  let main = null;
  if (core.length) {
    const mlo = [Infinity, Infinity, Infinity], mhi = [-Infinity, -Infinity, -Infinity];
    for (const [a, b] of core) grow(mlo, mhi, a, b);
    const pad = Math.hypot(mhi[0] - mlo[0], mhi[1] - mlo[1], mhi[2] - mlo[2]) / 2;
    const near = ([a, b]) => [0, 1, 2].every(k => b[k] >= mlo[k] - pad && a[k] <= mhi[k] + pad);
    const keep = loose.filter(near);
    for (const [a, b] of keep) grow(mlo, mhi, a, b);
    main = { lo: mlo, hi: mhi };
  }
  return { products, box: lo[0] <= hi[0] ? { lo, hi } : null, main: main ?? (lo[0] <= hi[0] ? { lo, hi } : null), tally };
}
