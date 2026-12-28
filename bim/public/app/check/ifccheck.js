// IFC4 checker for the lessons' mirror tasks (bim/lessons/*/mirror-task*.md). Pure JS, no DOM: runs in node and in
// the browser. A student builds the lesson's small model in another BIM program, exports IFC4, and this file says what
// matches the task and what does not, in Turkish or English.
//
//   readStep(text)               -> {schema, header, byId: Map<id, {id, type, args}>, all(type), get(ref)}
//                                   a reader for ISO 10303-21 text: enough to read entities, attributes and references
//   ifcModel(step)               -> the parts of an IFC4 model the checks need (units, storeys, walls, types, layer
//                                   sets, openings, fills, spaces and their quantities, property sets)
//   checkMirror(text, expect)    -> {ok, results: [{id, ok, severity, msg: {tr, en}}], facts}
//   report(result, lang)         -> plain text, one line per check
//   MIRROR_01                    -> what lesson 01's mirror task asks for
//   checkLesson(text, expect)    -> the same result shape, for the later lessons: `expect` is the lesson's expect.json
//                                   (bim/lessons/NN-slug/expect.json); each key present there is one group of checks
//
// Attribute positions come from the IFC4 ADD2 TC1 documentation (standards.buildingsmart.org, opened 2026-12-28; the
// pages are listed in bim/lessons/01-levels-types/sources.md). Positions below are 0-based (the documentation counts
// from 1). Subtypes the documentation marks as deprecated (IfcWallStandardCase, IfcOpeningStandardCase,
// IfcWindowStandardCase) are read as their supertypes, because a reader may still meet them.
//
// This file is part of the tool's site: it never names a particular program (bim/tests/lesson-ifccheck.test.mjs).

// ---------- STEP reader ----------

export class StepError extends Error {
  constructor(key, args = {}) { super(key); this.key = key; this.args = args; }
}

// a reference: {ref: 12}; an enumeration: {enum: "STANDARD"}; a typed value: {type: "IFCLABEL", value}; $ -> null; * -> "*"
const isRef = (v) => v && typeof v === "object" && "ref" in v;

function decodeString(s) {
  // '' is a quote; \\ a backslash; \X2\hhhh...\X0\ UTF-16 code units; \X\hh one byte (ISO 8859-1); \S\c the upper half
  // of a character; \P.\ switches code pages and is dropped here (a best effort; names are only compared loosely)
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'" && s[i + 1] === "'") { out += "'"; i++; continue; }
    if (c !== "\\") { out += c; continue; }
    if (s.startsWith("\\X2\\", i)) {
      const end = s.indexOf("\\X0\\", i + 4); const hex = s.slice(i + 4, end < 0 ? s.length : end);
      for (let k = 0; k + 4 <= hex.length; k += 4) out += String.fromCharCode(parseInt(hex.slice(k, k + 4), 16));
      i = (end < 0 ? s.length : end + 4) - 1; continue;
    }
    if (s.startsWith("\\X4\\", i)) {
      const end = s.indexOf("\\X0\\", i + 4); const hex = s.slice(i + 4, end < 0 ? s.length : end);
      for (let k = 0; k + 8 <= hex.length; k += 8) out += String.fromCodePoint(parseInt(hex.slice(k, k + 8), 16));
      i = (end < 0 ? s.length : end + 4) - 1; continue;
    }
    if (s.startsWith("\\X\\", i)) { out += String.fromCharCode(parseInt(s.slice(i + 3, i + 5), 16)); i += 4; continue; }
    if (s.startsWith("\\S\\", i)) { out += String.fromCharCode(s.charCodeAt(i + 3) + 128); i += 3; continue; }
    if (s[i + 1] === "P" && s[i + 3] === "\\") { i += 3; continue; }
    if (s[i + 1] === "\\") { out += "\\"; i++; continue; }
    out += c;
  }
  return out;
}

// one parameter list "( ... )" starting at text[pos] === "("; returns [values, next position]
function parseList(t, pos) {
  const out = [];
  let i = pos + 1;
  const ws = () => { while (i < t.length && /\s/.test(t[i])) i++; };
  for (;;) {
    ws();
    if (t[i] === ")") return [out, i + 1];
    let v;
    const c = t[i];
    if (c === "(") { [v, i] = parseList(t, i); }
    else if (c === "'") {
      let j = i + 1, raw = "";
      for (;;) {
        if (j >= t.length) throw new StepError("STEP_STRING");
        if (t[j] === "'") { if (t[j + 1] === "'") { raw += "''"; j += 2; continue; } break; }
        raw += t[j++];
      }
      v = decodeString(raw); i = j + 1;
    }
    else if (c === "#") { const m = /^#(\d+)/.exec(t.slice(i, i + 24)); if (!m) throw new StepError("STEP_SYNTAX", { at: i }); v = { ref: +m[1] }; i += m[0].length; }
    else if (c === "$") { v = null; i++; }
    else if (c === "*") { v = "*"; i++; }
    else if (c === ".") { const j = t.indexOf(".", i + 1); if (j < 0) throw new StepError("STEP_SYNTAX", { at: i }); v = { enum: t.slice(i + 1, j) }; i = j + 1; }
    else if (c === '"') { const j = t.indexOf('"', i + 1); v = { binary: t.slice(i + 1, j) }; i = j + 1; }
    else if (/[-+0-9]/.test(c)) { const m = /^[-+]?\d+(\.\d*)?([eE][-+]?\d+)?/.exec(t.slice(i, i + 40)); v = Number(m[0]); i += m[0].length; }
    else if (/[A-Za-z]/.test(c)) {
      const m = /^[A-Za-z0-9_]+/.exec(t.slice(i, i + 80)); i += m[0].length; ws();
      if (t[i] !== "(") throw new StepError("STEP_SYNTAX", { at: i });
      let inner; [inner, i] = parseList(t, i);
      v = { type: m[0].toUpperCase(), value: inner.length === 1 ? inner[0] : inner };
    }
    else throw new StepError("STEP_SYNTAX", { at: i });
    out.push(v);
    ws();
    if (t[i] === ",") { i++; continue; }
    if (t[i] === ")") return [out, i + 1];
    throw new StepError("STEP_SYNTAX", { at: i });
  }
}

export function readStep(text) {
  if (typeof text !== "string") throw new StepError("STEP_NOT_TEXT");
  // comments out, but not inside strings: walk once
  let t = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "'") { const s = i; i++; while (i < text.length && !(text[i] === "'" && text[i + 1] !== "'")) i += text[i] === "'" ? 2 : 1; t += text.slice(s, i + 1); continue; }
    if (c === "/" && text[i + 1] === "*") { const j = text.indexOf("*/", i + 2); i = j < 0 ? text.length : j + 1; t += " "; continue; }
    t += c;
  }
  if (!/^\s*ISO-10303-21\s*;/.test(t)) throw new StepError("STEP_NOT_STEP");
  const hs = t.indexOf("HEADER;"), ds = t.indexOf("DATA;");
  if (ds < 0) throw new StepError("STEP_NO_DATA");
  const header = hs >= 0 ? t.slice(hs + 7, ds) : "";
  const sm = /FILE_SCHEMA\s*\(\s*\(\s*'([^']*)'/i.exec(header);
  const schema = sm ? sm[1].toUpperCase() : "";
  const vm = /FILE_DESCRIPTION\s*\(\s*\(([^)]*)\)/i.exec(header);
  const description = vm ? [...vm[1].matchAll(/'([^']*)'/g)].map(x => x[1]) : [];
  const byId = new Map(), byType = new Map();
  const end = t.indexOf("ENDSEC;", ds);
  const body = t.slice(ds + 5, end < 0 ? t.length : end);
  const re = /#(\d+)\s*=\s*/g;
  let m;
  while ((m = re.exec(body))) {
    let i = re.lastIndex, ent;
    if (body[i] === "(") {
      // a complex instance: (A(...)B(...)); kept as its parts, typed by the first part
      let j = i + 1; const parts = [];
      for (;;) {
        while (/\s/.test(body[j])) j++;
        if (body[j] === ")") { j++; break; }
        const n = /^[A-Za-z0-9_]+/.exec(body.slice(j, j + 80)); if (!n) throw new StepError("STEP_SYNTAX", { at: j });
        j += n[0].length; while (/\s/.test(body[j])) j++;
        let args; [args, j] = parseList(body, j); parts.push({ type: n[0].toUpperCase(), args });
      }
      ent = { id: +m[1], type: parts[0]?.type ?? "", args: parts[0]?.args ?? [], parts };
      i = j;
    } else {
      const n = /^[A-Za-z0-9_]+/.exec(body.slice(i, i + 80)); if (!n) throw new StepError("STEP_SYNTAX", { at: i });
      i += n[0].length; while (/\s/.test(body[i])) i++;
      let args; [args, i] = parseList(body, i);
      ent = { id: +m[1], type: n[0].toUpperCase(), args };
    }
    if (byId.has(ent.id)) throw new StepError("STEP_DUPLICATE", { id: ent.id });
    byId.set(ent.id, ent);
    if (!byType.has(ent.type)) byType.set(ent.type, []);
    byType.get(ent.type).push(ent);
    re.lastIndex = i;
  }
  const get = (v) => (isRef(v) ? byId.get(v.ref) ?? null : null);
  const all = (...types) => types.flatMap(ty => byType.get(ty.toUpperCase()) ?? []);
  return { schema, description, header, byId, all, get };
}

// ---------- the IFC4 parts the checks need ----------

const T = {
  wall: ["IFCWALL", "IFCWALLSTANDARDCASE", "IFCWALLELEMENTEDCASE"],
  door: ["IFCDOOR", "IFCDOORSTANDARDCASE"],
  window: ["IFCWINDOW", "IFCWINDOWSTANDARDCASE"],
  opening: ["IFCOPENINGELEMENT", "IFCOPENINGSTANDARDCASE"],
  slab: ["IFCSLAB", "IFCSLABSTANDARDCASE", "IFCSLABELEMENTEDCASE"],
};
const PREFIX = { EXA: 1e18, PETA: 1e15, TERA: 1e12, GIGA: 1e9, MEGA: 1e6, KILO: 1e3, HECTO: 1e2, DECA: 10, DECI: 1e-1, CENTI: 1e-2, MILLI: 1e-3, MICRO: 1e-6, NANO: 1e-9, PICO: 1e-12, FEMTO: 1e-15, ATTO: 1e-18 };
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v ? str(v.value) : null);
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);

// a unit's factor to SI (metre, square metre, cubic metre), for IfcSIUnit and IfcConversionBasedUnit
function unitFactor(step, u, power, seen = 0) {
  if (!u || seen > 8) return null;
  if (u.type === "IFCSIUNIT") {
    // Dimensions (derived, *), UnitType, Prefix, Name
    const prefix = u.args[2]?.enum, name = u.args[3]?.enum;
    const p = prefix ? PREFIX[prefix] : 1;
    if (p == null) return null;
    const pw = name === "SQUARE_METRE" ? 2 : name === "CUBIC_METRE" ? 3 : name === "METRE" ? 1 : null;
    return pw == null ? null : Math.pow(p, pw);
  }
  if (u.type === "IFCCONVERSIONBASEDUNIT" || u.type === "IFCCONVERSIONBASEDUNITWITHOFFSET") {
    // Dimensions, UnitType, Name, ConversionFactor (IfcMeasureWithUnit: ValueComponent, UnitComponent)
    const mwu = step.get(u.args[3]);
    if (!mwu) return null;
    const v = num(mwu.args[0]), inner = unitFactor(step, step.get(mwu.args[1]), power, seen + 1);
    return v == null || inner == null ? null : v * inner;
  }
  return null;
}

export function ifcModel(step) {
  const name = (e) => str(e?.args[2]) ?? "";
  const facts = { schema: step.schema, warnings: [] };
  // units: IfcProject.UnitsInContext (9th) -> IfcUnitAssignment.Units
  const project = step.all("IFCPROJECT")[0] ?? null;
  const ua = project ? step.get(project.args[8]) : null;
  let len = null, area = null;
  for (const r of refs(ua?.args[0])) {
    const u = step.get(r); if (!u) continue;
    const type = u.args[1]?.enum;
    if (type === "LENGTHUNIT") len = unitFactor(step, u, 1);
    if (type === "AREAUNIT") area = unitFactor(step, u, 2);
  }
  facts.lengthUnitKnown = len != null;
  if (len == null) len = 1;
  if (area == null) area = len * len;
  facts.lengthFactor = len; facts.areaFactor = area;
  const cm = (v) => (v == null ? null : v * len * 100);

  // relationships
  const typeOf = new Map(), materialOf = new Map(), psetsOf = new Map(), contained = new Map(), aggregated = new Map();
  const push = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  for (const r of step.all("IFCRELDEFINESBYTYPE")) for (const o of refs(r.args[4])) typeOf.set(o.ref, step.get(r.args[5]));
  for (const r of step.all("IFCRELASSOCIATESMATERIAL")) for (const o of refs(r.args[4])) push(materialOf, o.ref, step.get(r.args[5]));
  for (const r of step.all("IFCRELDEFINESBYPROPERTIES")) { const d = step.get(r.args[5]); for (const o of refs(r.args[4])) push(psetsOf, o.ref, d); }
  for (const r of step.all("IFCRELCONTAINEDINSPATIALSTRUCTURE")) for (const o of refs(r.args[4])) contained.set(o.ref, r.args[5]?.ref);
  for (const r of step.all("IFCRELAGGREGATES")) for (const o of refs(r.args[5])) aggregated.set(o.ref, r.args[4]?.ref);
  const voidsOf = new Map(), filledBy = new Map();
  for (const r of step.all("IFCRELVOIDSELEMENT")) voidsOf.set(r.args[5]?.ref, r.args[4]?.ref);       // opening -> host element
  for (const r of step.all("IFCRELFILLSELEMENT")) filledBy.set(r.args[5]?.ref, r.args[4]?.ref);      // door/window -> opening

  // placements: the z of a local placement chain (rotations ignored: storeys are not tilted)
  const zOf = (pl, depth = 0) => {
    const p = step.get(pl);
    if (!p || p.type !== "IFCLOCALPLACEMENT" || depth > 32) return 0;
    const ax = step.get(p.args[1]), pt = ax ? step.get(ax.args[0]) : null;
    const z = pt && Array.isArray(pt.args[0]) ? num(pt.args[0][2]) ?? 0 : 0;
    return z + zOf(p.args[0], depth + 1);
  };

  const storeys = step.all("IFCBUILDINGSTOREY").map(e => {
    const el = num(e.args[9]);
    return { id: e.id, name: name(e), elevation: el != null ? cm(el) : cm(zOf(e.args[5])), fromPlacement: el == null };
  }).sort((a, b) => a.elevation - b.elevation);

  // layer sets: on the occurrence (a usage or a set) or on its type
  const layerSetOf = (id) => {
    for (const m of materialOf.get(id) ?? []) {
      if (!m) continue;
      if (m.type === "IFCMATERIALLAYERSETUSAGE") { const s = step.get(m.args[0]); if (s) return s; }
      if (m.type === "IFCMATERIALLAYERSET") return m;
    }
    return null;
  };
  const layers = (set) => refs(set?.args[0]).map(r => step.get(r)).filter(Boolean).map(l => {
    const mat = step.get(l.args[0]);
    return { thickness: cm(num(l.args[1]) ?? 0), material: mat ? str(mat.args[0]) ?? "" : "", name: str(l.args[3]) ?? "", category: str(l.args[5]) ?? "" };
  });
  const psetNames = (id) => {
    const out = [];
    for (const d of psetsOf.get(id) ?? []) if (d) out.push(name(d));
    const ty = typeOf.get(id);
    if (ty) { for (const r of refs(ty.args[5])) { const d = step.get(r); if (d) out.push(name(d)); } for (const d of psetsOf.get(ty.id) ?? []) if (d) out.push(name(d)); }
    return out;
  };
  const storeyOf = (id) => { let s = contained.get(id) ?? aggregated.get(id), k = 0; while (s != null && k++ < 16) { const e = step.byId.get(s); if (e?.type === "IFCBUILDINGSTOREY") return s; s = contained.get(s) ?? aggregated.get(s); } return null; };

  // a wall's height: a Height length quantity, else the body's vertical extrusion depth, else the z range of its
  // tessellated or polygonal faces (all in the wall's own placement, so moving it does not matter); null if unknown
  const lengthQ = (id, want) => {
    for (const d of psetsOf.get(id) ?? []) {
      if (!d || d.type !== "IFCELEMENTQUANTITY") continue;
      for (const r of refs(d.args[5])) { const q = step.get(r); if (q && q.type === "IFCQUANTITYLENGTH" && str(q.args[0]) === want && num(q.args[3]) != null) return cm(num(q.args[3])); }
    }
    return null;
  };
  // the points of a faceted boundary representation: shell -> faces -> bounds -> poly loops -> points
  const brepPoints = (item) => {
    const out = [], shell = step.get(item.args[0]);
    for (const fr of refs(shell?.args[0])) for (const br of refs(step.get(fr)?.args[0])) {
      const loop = step.get(step.get(br)?.args[0]);
      for (const pr of refs(loop?.args[0])) { const pt = step.get(pr); if (pt && Array.isArray(pt.args[0])) out.push(pt.args[0]); }
    }
    return out;
  };
  const zRange = (item, k = 0) => {
    if (!item || k > 8) return null;
    if (item.type === "IFCEXTRUDEDAREASOLID") { const d = step.get(item.args[2]), dir = d ? d.args[0] : null; return Array.isArray(dir) && Math.abs(Math.abs(dir[2] ?? 0) - 1) < 1e-6 ? [0, cm(num(item.args[3]))] : null; }
    if (item.type === "IFCBOOLEANCLIPPINGRESULT" || item.type === "IFCBOOLEANRESULT") return zRange(step.get(item.args[1]), k + 1);
    let pts = null;
    if (item.type === "IFCTRIANGULATEDFACESET" || item.type === "IFCPOLYGONALFACESET") { const c = step.get(item.args[0]); pts = c ? c.args[0] : null; }
    if (item.type === "IFCFACETEDBREP") pts = brepPoints(item);
    if (!Array.isArray(pts) || !pts.length) return null;
    const zs = pts.map(q => (Array.isArray(q) ? q[2] : null)).filter(Number.isFinite);
    return zs.length ? [cm(Math.min(...zs)), cm(Math.max(...zs))] : null;
  };
  const heightOf = (e) => {
    const q = lengthQ(e.id, "Height"); if (q != null) return q;
    const shape = step.get(e.args[6]); if (!shape) return null;
    let lo = Infinity, hi = -Infinity;
    for (const r of refs(shape.args[2])) {
      const rep = step.get(r); if (!rep || (str(rep.args[1]) ?? "") !== "Body") continue;
      for (const i of refs(rep.args[3])) { const z = zRange(step.get(i)); if (z) { lo = Math.min(lo, z[0]); hi = Math.max(hi, z[1]); } }
    }
    return hi > lo ? hi - lo : null;
  };
  const walls = step.all(...T.wall).map(e => {
    const ty = typeOf.get(e.id) ?? null;
    const set = layerSetOf(e.id) ?? (ty ? layerSetOf(ty.id) : null);
    const ls = layers(set);
    return { id: e.id, name: name(e), type: ty ? { id: ty.id, name: name(ty), entity: ty.type } : null, layerSet: set ? { id: set.id, name: str(set.args[1]) ?? "", layers: ls, total: ls.reduce((s, l) => s + l.thickness, 0) } : null, psets: psetNames(e.id), storey: storeyOf(e.id), height: heightOf(e) };
  });
  const fills = (types) => step.all(...types).map(e => {
    const opening = filledBy.get(e.id) ?? null, host = opening != null ? voidsOf.get(opening) ?? null : null;
    return { id: e.id, name: name(e), height: cm(num(e.args[8])), width: cm(num(e.args[9])), opening, host };
  });
  const quantities = (id) => {
    const out = {};
    for (const d of psetsOf.get(id) ?? []) {
      if (!d || d.type !== "IFCELEMENTQUANTITY") continue;
      for (const r of refs(d.args[5])) {
        const q = step.get(r); if (!q || q.type !== "IFCQUANTITYAREA") continue;
        const u = step.get(q.args[2]); const f = u ? unitFactor(step, u, 2) ?? area : area;
        const v = num(q.args[3]); if (v != null) out[str(q.args[0]) ?? ""] = { m2: v * f, set: name(d) };
      }
    }
    return out;
  };
  const spaces = step.all("IFCSPACE").map(e => ({ id: e.id, name: name(e), longName: str(e.args[7]) ?? "", storey: storeyOf(e.id), quantities: quantities(e.id) }));
  const slabs = step.all(...T.slab).map(e => ({ id: e.id, name: name(e), storey: storeyOf(e.id) }));
  // ---- what the later lessons read (checkLesson)
  // a body's z range in the element's own placement, the extrusion's position included (cm), and the sizes of a
  // rectangular extrusion (cm: XDim, YDim, Depth)
  const bodyItems = (e) => {
    const shape = step.get(e.args[6]), out = [];
    for (const r of refs(shape?.args[2])) { const rep = step.get(r); if (!rep || (str(rep.args[1]) ?? "") !== "Body") continue; for (const i of refs(rep.args[3])) { const it = step.get(i); if (it) out.push(it); } }
    return out;
  };
  const posZ = (ax) => { const pt = step.get(step.get(ax)?.args[0]); return pt && Array.isArray(pt.args[0]) ? num(pt.args[0][2]) ?? 0 : 0; };
  const bodyRange = (e) => {
    let lo = Infinity, hi = -Infinity;
    for (const it of bodyItems(e)) {
      let r = null;
      if (it.type === "IFCEXTRUDEDAREASOLID") { const z = cm(posZ(it.args[1])), d = step.get(it.args[2])?.args[0], up = Array.isArray(d) ? num(d[2]) ?? 0 : 0; if (Math.abs(Math.abs(up) - 1) < 1e-6) { const D = cm(num(it.args[3])); r = up > 0 ? [z, z + D] : [z - D, z]; } }
      else r = zRange(it);
      if (r) { lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); }
    }
    return hi >= lo ? [lo, hi] : null;
  };
  const boxSizes = (e) => {
    for (const it of bodyItems(e)) {
      if (it.type !== "IFCEXTRUDEDAREASOLID") continue;
      const pr = step.get(it.args[0]);
      if (pr?.type === "IFCRECTANGLEPROFILEDEF") return [cm(num(pr.args[3])), cm(num(pr.args[4])), cm(num(it.args[3]))];
    }
    return null;
  };
  const storeyZ = (id) => { const s = storeyOf(id); return s == null ? null : storeys.find(x => x.id === s)?.elevation ?? null; };
  const filled = new Set(filledBy.values());
  const openingsAll = step.all(...T.opening).map(e => {
    const host = voidsOf.get(e.id) ?? null, h = host != null ? step.byId.get(host) : null;
    return { id: e.id, name: name(e), host, hostEntity: h?.type ?? null, filled: filled.has(e.id), predefined: e.args[8]?.enum ?? null, sizes: boxSizes(e) };
  });
  const coverings = step.all("IFCCOVERING").map(e => {
    const s = storeyZ(e.id), b = bodyRange(e), z = cm(zOf(e.args[5]));
    return { id: e.id, name: name(e), predefined: e.args[8]?.enum ?? null, storeyElevation: s, bottom: b && s != null ? z + b[0] - s : null };
  });
  const furniture = step.all("IFCFURNITURE", "IFCFURNISHINGELEMENT").map(e => ({ id: e.id, name: name(e), storeyElevation: storeyZ(e.id) }));
  // plane angles: the project's PLANEANGLEUNIT (radian, or a conversion based unit such as degree), to degrees
  let ang = null;
  for (const r of refs(ua?.args[0])) {
    const u = step.get(r); if (!u || u.args[1]?.enum !== "PLANEANGLEUNIT") continue;
    if (u.type === "IFCSIUNIT" && u.args[3]?.enum === "RADIAN" && !u.args[2]) ang = 1;
    if (u.type === "IFCCONVERSIONBASEDUNIT") { const mwu = step.get(u.args[3]); const v = num(mwu?.args[0]), inner = step.get(mwu?.args[1]); if (v != null && inner?.type === "IFCSIUNIT" && inner.args[3]?.enum === "RADIAN") ang = v; }
  }
  facts.angleUnitKnown = ang != null;
  const deg = (v) => (v == null ? null : v * (ang ?? 1) * 180 / Math.PI);
  const propValue = (id, want) => {
    for (const d of psetsOf.get(id) ?? []) {
      if (!d || d.type !== "IFCPROPERTYSET") continue;
      for (const r of refs(d.args[4])) { const q = step.get(r); if (q && q.type === "IFCPROPERTYSINGLEVALUE" && str(q.args[0]) === want) { const v = num(q.args[2]); if (v != null) return v; } }
    }
    return null;
  };
  const partsOf = new Map();
  for (const r of step.all("IFCRELAGGREGATES")) partsOf.set(r.args[4]?.ref, refs(r.args[5]).map(x => x.ref));
  const roofs = step.all("IFCROOF").map(e => {
    const parts = (partsOf.get(e.id) ?? []).map(id => step.byId.get(id)).filter(Boolean);
    const pitches = [e, ...parts].map(x => deg(propValue(x.id, "PitchAngle"))).filter(v => v != null);
    return { id: e.id, name: name(e), predefined: e.args[8]?.enum ?? null, parts: parts.map(x => ({ id: x.id, type: x.type, predefined: x.args[8]?.enum ?? null })), pitches };
  });
  return { facts, storeys, walls, doors: fills(T.door), windows: fills(T.window), openings: openingsAll.map(o => ({ id: o.id, host: o.host })), openingsAll, spaces, slabs, coverings, furniture, roofs };
}

// ---------- lesson 01's mirror task ----------

// Lengths in cm, areas in m². Layer order is exterior to interior; the export may list it the other way round
// (the direction is the element's), so both orders are accepted.
export const MIRROR_01 = {
  lesson: "01-levels-types",
  storeys: [0, 300],                 // elevations, cm
  storeyTolerance: 1,
  wallType: "L01-EXT",               // the type name contains this code
  layers: [3, 8, 19, 2],             // thicknesses after the type change of the tutorial's step 9
  layerTolerance: 0.1,
  walls: 4,
  doors: 1, windows: 1,
  door: { width: 90, height: 210 }, window: { width: 120, height: 120 },
  sizeTolerance: 1,
  // room inside walls drawn on their centre lines along an 8 m × 6 m grid: between the inner finish faces
  // (7.68 × 5.68 = 43.62 m², the other program's default "At wall finish", lessons/01-levels-types/sources.md A37) and the inner
  // core faces (7.72 × 5.72 = 44.16 m², "At wall core layer"); plus a margin for rounding
  space: { min: 43.62 - 0.3, max: 44.16 + 0.3 },
  pset: "Pset_WallCommon",
  // the instance difference (step 11): one wall reaches the reference level, the others stop at the storey above
  heights: { one: 360, others: 300, tolerance: 2 },
  room: { number: "1", names: ["living", "salon"] },
};

const fmt = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
const fmtTr = (x, d = 2) => fmt(x, d).replace(".", ",");
const m = (cmv) => cmv / 100;


// the part every mirror task shares: read the file, the schema, the units, the storeys -> {M} or {M: null, facts}
function readAndStoreys(text, expect, add) {
  let step;
  try { step = readStep(text); }
  catch (e) {
    const why = { STEP_NOT_STEP: ["Bu bir IFC (STEP) dosyası değil: ilk satırı ISO-10303-21; olmalı. Dışa aktarırken dosya türü olarak düz IFC'yi seçin (sıkıştırılmış ya da XML değil).", "This is not an IFC (STEP) file: its first line should be ISO-10303-21;. When exporting, choose plain IFC as the file type (not zipped, not XML)."], STEP_NO_DATA: ["Dosyada DATA bölümü yok; dışa aktarma yarım kalmış olabilir.", "The file has no DATA section; the export may have stopped half way."] }[e.key] ?? ["Dosya okunamadı (" + e.key + "). Dosyayı programdan yeniden dışa aktarın.", "The file could not be read (" + e.key + "). Export it again from your program."];
    add("read", false, why[0], why[1]);
    return { M: null, facts: null };
  }
  const M = ifcModel(step);
  // schema
  const s = step.schema;
  if (s === "IFC4") add("schema", true, "Şema IFC4.", "Schema IFC4.");
  else if (s.startsWith("IFC4X")) add("schema", false, `Şema ${s}: görev IFC4 ister. Dosya yine de okundu; sonuçlar aşağıda. Dışa aktarma ayarında IFC4 seçeneklerinden birini seçmeniz önerilir.`, `Schema ${s}: the task asks for IFC4. The file was read anyway; the results are below. Choosing one of the IFC4 options in the export settings is advised.`, "warning");
  else { add("schema", false, "Şema " + (s || "yok") + ": bu görev IFC4 ister. Dışa aktarma ayarında IFC sürümü olarak bir IFC4 seçeneği seçin.", "Schema " + (s || "missing") + ": this task asks for IFC4. In the export settings choose an IFC4 version.");
    return { M: null, facts: M.facts }; }
  if (!M.facts.lengthUnitKnown) add("units", false, "Projede uzunluk birimi bulunamadı; metre varsayıldı. Ölçüler yanlış görünürse birim ayarına bakın.", "No length unit in the project; metres assumed. If sizes look wrong, check the units.", "warning");

  // storeys
  for (const want of expect.storeys) {
    const hit = M.storeys.find(x => Math.abs(x.elevation - want) <= expect.storeyTolerance);
    if (hit) add("storey:" + want, true, `Kat "${hit.name}" kotu ${fmtTr(m(hit.elevation))} m.`, `Storey "${hit.name}" at ${fmt(m(hit.elevation))} m.`);
    else {
      const seen = M.storeys.map(x => fmt(m(x.elevation))).join(", ") || "-";
      add("storey:" + want, false,
        `${fmtTr(m(want))} m kotunda bir kat yok (dosyadaki katlar: ${seen.replace(/\./g, ",")} m). Kat seviyesinin kotunu düzeltin; bir seviye kat olarak işaretli değilse IFC'ye kat olarak yazılmayabilir.`,
        `No storey at ${fmt(m(want))} m (storeys in the file: ${seen} m). Fix the level's elevation; a level that is not marked as a storey may not be written to IFC as one.`);
    }
  }
  if (M.storeys.length > expect.storeys.length) add("storeys:extra", false, `Dosyada ${M.storeys.length} kat var, görev ${expect.storeys.length} ister. Fazla seviyeler kat olarak işaretliyse sorun değil, ama gerekmiyorsa kat işaretini kaldırın.`, `The file has ${M.storeys.length} storeys, the task asks for ${expect.storeys.length}. Extra levels are fine, but clear their storey flag if they are not needed.`, "warning");

  return { M };
}

export function checkMirror(text, expect = MIRROR_01) {
  const results = [];
  const add = (id, ok, tr, en, severity = "error") => results.push({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
  const opened = readAndStoreys(text, expect, add);
  if (!opened.M) return { ok: false, results, facts: opened.facts };
  const { M } = opened;

  // the wall type
  const code = expect.wallType.toLowerCase();
  const ofType = M.walls.filter(w => w.type && w.type.name.toLowerCase().includes(code));
  const want = expect.layers, total = want.reduce((a, b) => a + b, 0);
  if (!M.walls.length) add("walls", false, "Dosyada hiç duvar (IfcWall) yok. Duvarlar dışa aktarılan görünümde gizli olabilir ya da dışa aktarma ayarı yalnız görünen elemanları alıyor olabilir.", "There are no walls (IfcWall) in the file. They may be hidden in the exported view, or the export may take only visible elements.");
  else if (!ofType.length) {
    const names = [...new Set(M.walls.map(w => w.type?.name).filter(Boolean))];
    add("walltype", false,
      `Adında "${expect.wallType}" geçen bir duvar tipi yok. Dosyadaki duvar tipleri: ${names.join(", ") || "(tipsiz duvarlar)"}. Tipi çoğaltıp bu adı verin ve dört duvarı o tipe çevirin.`,
      `No wall type whose name contains "${expect.wallType}". Wall types in the file: ${names.join(", ") || "(walls without a type)"}. Duplicate a type, give it this name, and change the four walls to it.`);
  } else {
    add("walltype", true, `Duvar tipi "${ofType[0].type.name}" bulundu.`, `Wall type "${ofType[0].type.name}" found.`);
    const set = ofType.find(w => w.layerSet)?.layerSet;
    if (!set) add("layers", false, "Bu tipin duvarlarında malzeme katmanları (IfcMaterialLayerSet) yok. Tipin yapısı katmanlı mı? Dışa aktarma bazı ayarlarda katmanları yazmayabilir.", "The walls of this type carry no material layers (IfcMaterialLayerSet). Is the type's structure layered? Some export settings may not write the layers.");
    else {
      const got = set.layers.map(l => l.thickness);
      const same = (a) => a.length === want.length && a.every((x, i) => Math.abs(x - want[i]) <= expect.layerTolerance);
      const ok = same(got) || same([...got].reverse());
      const list = (a, tr) => a.map(x => (tr ? fmtTr(x, 1) : fmt(x, 1))).join(" + ");
      if (ok) add("layers", true, `Katmanlar ${list(got, true)} = ${fmtTr(set.total, 1)} cm.`, `Layers ${list(got)} = ${fmt(set.total, 1)} cm.`);
      else {
        let tr = `Katmanlar ${list(got, true) || "-"} = ${fmtTr(set.total, 1)} cm; görev dıştan içe ${list(want, true)} = ${fmtTr(total, 1)} cm ister.`;
        let en = `Layers ${list(got) || "-"} = ${fmt(set.total, 1)} cm; the task asks, exterior to interior, for ${list(want)} = ${fmt(total, 1)} cm.`;
        if (got.length === want.length && Math.abs(set.total - (total - want[1] + 5)) <= expect.layerTolerance) { tr += " Isı yalıtımı hâlâ 5 cm görünüyor: dersin tip değiştirme adımını (yalıtımı 8 cm yapmak) atlamış olabilirsiniz."; en += " The insulation still looks like 5 cm: you may have skipped the lesson's type change (insulation to 8 cm)."; }
        else if (got.length !== want.length) { tr += ` Katman sayısı ${got.length}, olması gereken ${want.length}.`; en += ` There are ${got.length} layers; there should be ${want.length}.`; }
        add("layers", false, tr, en);
      }
    }
    const n = ofType.length;
    if (n === expect.walls) add("wallcount", true, `Bu tipte ${n} duvar var.`, `${n} walls of this type.`);
    else add("wallcount", false,
      `Bu tipte ${n} duvar var, görev ${expect.walls} ister.` + (n > expect.walls ? " Bir duvar ikiye bölünmüş ya da üst üste iki duvar çizilmiş olabilir." : " Bazı duvarlar başka bir tipte kalmış olabilir: seçip tipini değiştirin."),
      `There are ${n} walls of this type; the task asks for ${expect.walls}.` + (n > expect.walls ? " A wall may be split in two, or two walls drawn on top of each other." : " Some walls may still have another type: select them and change their type."));
  }

  // the instance difference: one wall of the type goes up to the reference level (+3.60), the other three to +3.00
  if (ofType.length && expect.heights) {
    const H = expect.heights, hs = ofType.map(w => w.height);
    if (hs.some(x => x == null)) add("instance", false, "Duvarların yüksekliği dosyadan okunamadı (ne Height miktarı ne de okunabilir bir gövde var); örnek farkı (B aksındaki duvarın üstü +3,60'ta) denetlenmedi.", "The walls' heights could not be read from the file (no Height quantity and no body this checker reads); the instance difference (the wall on grid B up to +3.60) was not checked.", "warning");
    else {
      const near = (x, v) => Math.abs(x - v) <= H.tolerance, tall = hs.filter(x => near(x, H.one)).length, low = hs.filter(x => near(x, H.others)).length;
      const ok = tall === 1 && low === hs.length - 1, list = (tr) => hs.map(x => (tr ? fmtTr(x, 0) : fmt(x, 0))).join(", ");
      add("instance", ok,
        ok ? `Bir duvar ${H.one} cm, diğerleri ${H.others} cm: örnek farkı yerinde.` : `Duvar yükseklikleri ${list(true)} cm; görev bir duvarın ${H.one} cm (üstü +3,60 referans seviyesinde), diğerlerinin ${H.others} cm olmasını ister.` + (tall === 0 ? " B aksındaki duvarın üst kısıtını referans seviyesine bağlama adımını atlamış olabilirsiniz; tipi değil, yalnız o duvarın örnek özelliğini değiştirin." : ""),
        ok ? `One wall is ${H.one} cm, the others ${H.others} cm: the instance difference is there.` : `The wall heights are ${list()} cm; the task asks for one wall of ${H.one} cm (its top at the +3.60 reference level) and the others ${H.others} cm.` + (tall === 0 ? " You may have skipped setting the top constraint of the wall on grid B to the reference level; change that one wall's instance property, not the type." : ""));
    }
  }

  // doors and windows in openings of those walls
  const hostIds = new Set(ofType.map(w => w.id));
  const fillCheck = (key, list, count, size, tr1, en1) => {
    if (list.length !== count) { add(key, false, `Dosyada ${list.length} ${tr1} var, görev ${count} ister.`, `The file has ${list.length} ${en1}${list.length === 1 ? "" : "s"}; the task asks for ${count}.`); if (!list.length) return; }
    for (const d of list) {
      if (d.opening == null) { add(key + ":fill", false, `${tr1[0].toUpperCase() + tr1.slice(1)} "${d.name}" bir boşluğu doldurmuyor (IfcRelFillsElement yok). Duvara barındırılmış olarak yerleştirin; dışa aktarma ayarı boşlukları ayrı yazan (tasarım aktarımı) bir IFC4 görünümü olsun.`, `The ${en1} "${d.name}" fills no opening (no IfcRelFillsElement). Place it hosted in a wall, and export with an IFC4 view that writes openings separately (design transfer).`); continue; }
      if (d.host == null) { add(key + ":fill", false, `${tr1[0].toUpperCase() + tr1.slice(1)} "${d.name}" bir boşluğu dolduruyor ama boşluk hiçbir duvarı oymuyor (IfcRelVoidsElement yok).`, `The ${en1} "${d.name}" fills an opening, but the opening cuts no wall (no IfcRelVoidsElement).`); continue; }
      if (hostIds.size && !hostIds.has(d.host)) { add(key + ":fill", false, `${tr1[0].toUpperCase() + tr1.slice(1)} "${d.name}" bir duvarda ama o duvar "${expect.wallType}" tipinde değil.`, `The ${en1} "${d.name}" is in a wall, but that wall is not of the "${expect.wallType}" type.`); continue; }
      add(key + ":fill", true, `${tr1[0].toUpperCase() + tr1.slice(1)} "${d.name}" duvardaki boşluğu dolduruyor.`, `The ${en1} "${d.name}" fills an opening in the wall.`);
      if (d.width != null && d.height != null) {
        const ok = Math.abs(d.width - size.width) <= expect.sizeTolerance && Math.abs(d.height - size.height) <= expect.sizeTolerance;
        add(key + ":size", ok,
          ok ? `Boyutu ${fmtTr(d.width, 0)} × ${fmtTr(d.height, 0)} cm.` : `Boyutu ${fmtTr(d.width, 1)} × ${fmtTr(d.height, 1)} cm, görev ${size.width} × ${size.height} cm ister. Tipi çoğaltıp genişlik ve yüksekliği tipte değiştirin.`,
          ok ? `Size ${fmt(d.width, 0)} × ${fmt(d.height, 0)} cm.` : `Size ${fmt(d.width, 1)} × ${fmt(d.height, 1)} cm; the task asks for ${size.width} × ${size.height} cm. Duplicate the type and change its width and height there.`, "warning");
      }
    }
  };
  fillCheck("door", M.doors, expect.doors, expect.door, "kapı", "door");
  fillCheck("window", M.windows, expect.windows, expect.window, "pencere", "window");

  // the room
  if (!M.spaces.length) add("space", false, "Dosyada mekan (IfcSpace) yok. Odayı yerleştirdiniz mi? Dışa aktarma ayarlarında odaların/mekanların yazılmasıyla ilgili seçeneğe bakın.", "There is no space (IfcSpace) in the file. Did you place the room? Look for the option about writing rooms/spaces in the export settings.");
  else {
    // (only the net floor area: a gross area is measured another way and would mislead)
    const withArea = M.spaces.map(sp => ({ sp, q: sp.quantities.NetFloorArea ?? null })).filter(x => x.q);
    const gross = M.spaces.some(sp => sp.quantities.GrossFloorArea);
    if (!withArea.length) add("space:area", false, `${M.spaces.length} mekan var ama hiçbirinde alan miktarı (NetFloorArea) yok. Dışa aktarma ayarlarında temel miktarların (base quantities) yazılmasını açın.`, `There ${M.spaces.length === 1 ? "is 1 space" : "are " + M.spaces.length + " spaces"}, but none carries an area quantity (NetFloorArea). Turn on base quantities in the export settings.` + (gross ? " (There is a GrossFloorArea; this check reads only NetFloorArea.)" : ""));
    else {
      const { sp, q } = withArea[0];
      const label = [sp.name, sp.longName].filter(Boolean).join(" ");
      const ok = q.m2 >= expect.space.min && q.m2 <= expect.space.max;
      add("space:area", ok,
        ok ? `Mekan "${label}" ${fmtTr(q.m2)} m².` : `Mekan "${label}" ${fmtTr(q.m2)} m²; beklenen ${fmtTr(expect.space.min)} ile ${fmtTr(expect.space.max)} m² arası.` + (q.m2 > expect.space.max ? " Programın alan hesabı ayarı duvar ortasından ölçüyor olabilir (“At wall center”: 48,00 m²); görev varsayılanı, duvarın bitmiş yüzünü (“At wall finish”) ister. Ya da duvarlar aksa bir yüzleriyle oturmuş, ya da bir duvar mahali sınırlamıyor (“Mahali sınırlar” kapalı) ve mahal dışarı taşıyor." : " Duvarlar aksların içine kaymış olabilir (konum çizgisi), ya da katman kalınlıkları farklı."),
        ok ? `Space "${label}" ${fmt(q.m2)} m².` : `Space "${label}" ${fmt(q.m2)} m²; expected between ${fmt(expect.space.min)} and ${fmt(expect.space.max)} m².` + (q.m2 > expect.space.max ? " The program's area computation setting may measure from the wall centre (“At wall center” gives 48.00 m²); the task uses its default, the wall finish (“At wall finish”). Or the walls sit on the grid with a face instead of their centre line, or a wall does not bound the room and the room leaks out." : " The walls may have moved inside the grid lines (location line), or the layer thicknesses differ."));
      // its number and name (warnings: the area is what the checker relies on)
      if (expect.room) {
        const numOk = (sp.name ?? "").trim() === expect.room.number, nameOk = expect.room.names.includes((sp.longName ?? "").trim().toLocaleLowerCase("tr"));
        if (!numOk || !nameOk) add("space:name", false, `Mekanın numarası "${sp.name ?? ""}", adı "${sp.longName ?? ""}"; görev numara ${expect.room.number}, ad Salon (ya da Living) ister.`, `The space's number is "${sp.name ?? ""}" and its name "${sp.longName ?? ""}"; the task asks for number ${expect.room.number}, name Living (or Salon).`, "warning");
        else add("space:name", true, `Mekan ${sp.name}: ${sp.longName}.`, `Space ${sp.name}: ${sp.longName}.`);
      }
    }
    if (M.spaces.length > 1) add("space:count", false, `${M.spaces.length} mekan var, görev bir oda ister.`, `There are ${M.spaces.length} spaces; the task asks for one room.`, "warning");
  }

  // a standard property set on the walls (occurrence or type)
  if (ofType.length) {
    const has = ofType.some(w => w.psets.includes(expect.pset));
    add("pset", has,
      has ? `Duvarlarda ${expect.pset} özellik kümesi var.` : `Duvarlarda ${expect.pset} özellik kümesi yok. Dışa aktarma ayarlarında IFC'nin ortak özellik kümelerinin (common property sets) yazılmasını açın.`,
      has ? `The walls carry ${expect.pset}.` : `The walls carry no ${expect.pset}. Turn on the IFC common property sets in the export settings.`);
  }

  if (!M.slabs.length) add("slab", false, "Dosyada döşeme (IfcSlab) yok; görevde bir döşeme vardı.", "There is no floor (IfcSlab) in the file; the task has one.", "warning");

  const ok = results.every(r => r.ok || r.severity === "warning");
  return { ok, results, facts: M.facts, model: M };
}

// ---------- the later lessons: checks driven by the lesson's expect.json ----------
//
// expect = {lesson, storeys: [cm], storeyTolerance, and any of:
//   wallOpening: {count, size: [cm, cm], sizeTolerance}      an opening that voids a wall and is filled by nothing
//   shaft: {slabs, covering}                                   openings that void floors (IfcSlab) and the ceiling
//   ceilings: {count, predefined, height, heightTolerance}     IfcCovering, its lower face above its storey (cm)
//   furniture: {min, storeys: [cm]}                            IfcFurniture, at least one on each storey listed
//   slabs: {min}                                               IfcSlab (floors; roof slabs are counted apart)
//   roof: {count, form, pitch, pitchTolerance}                 IfcRoof, its PredefinedType, PitchAngle (degrees)
//   attachedWalls: {low, lowCount, highMin, highMax, highCount, tolerance}   wall heights (cm): walls under a roof
// }
// Severity: what the lesson is about is an error; what depends on an export setting the lesson cannot see, or on
// how a program writes its geometry, is a warning (the message says why).
export function checkLesson(text, expect) {
  const results = [];
  const add = (id, ok, tr, en, severity = "error") => results.push({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
  const opened = readAndStoreys(text, { storeyTolerance: 1, ...expect }, add);
  if (!opened.M) return { ok: false, results, facts: opened.facts };
  const { M } = opened;
  const within = (x, v, tol) => x != null && Math.abs(x - v) <= tol;
  const roofSlabIds = new Set(M.roofs.flatMap(r => r.parts.map(x => x.id)));

  // a wall opening: voids a wall, nothing fills it
  if (expect.wallOpening) {
    const W = expect.wallOpening, inWalls = M.openingsAll.filter(o => o.hostEntity && /^IFCWALL/.test(o.hostEntity));
    const empty = inWalls.filter(o => !o.filled);
    if (empty.length === W.count) add("wallopening", true, `Duvarda ${empty.length} boş boşluk var (bir kapı ya da pencere doldurmuyor).`, `There ${empty.length === 1 ? "is 1 empty opening" : "are " + empty.length + " empty openings"} in the walls (no door or window fills ${empty.length === 1 ? "it" : "them"}).`);
    // (a warning: how the exporter writes a wall opening is UNVERIFIED, lesson 02 sources.md part D)
    else add("wallopening", false,
      `Duvarlarda ${empty.length} boş boşluk var, görev ${W.count} ister.` + (inWalls.length > empty.length && !empty.length ? " Duvardaki boşluklar bir kapı ya da pencereyle dolu: görev bir duvar boşluğu (doldurulmayan) ister." : " Duvar boşluğu duvarı oyan ayrı bir eleman olarak yazılmamış olabilir: boşluğu duvarın profilini değiştirerek değil, boşluk aracıyla açın."),
      `There ${empty.length === 1 ? "is 1 empty opening" : "are " + empty.length + " empty openings"} in the walls; the task asks for ${W.count}.` + (inWalls.length > empty.length && !empty.length ? " The openings in the walls are filled by doors or windows: the task asks for a wall opening that nothing fills." : " The opening may not be written as an element of its own that voids the wall: cut it with the opening tool, not by changing the wall's profile."), "warning");
    if (W.size && empty.length) {
      const o = empty[0];
      if (!o.sizes) add("wallopening:size", false, "Boşluğun ölçüleri dosyadan okunamadı (dikdörtgen kesitli bir gövde yok); ölçü denetlenmedi.", "The opening's size could not be read from the file (no body with a rectangular profile); the size was not checked.", "warning");
      else {
        const tol = W.sizeTolerance ?? 1, hit = W.size.every(v => o.sizes.some(x => within(x, v, tol)));
        const got = o.sizes.map(x => fmt(x, 0)).join(" × ");
        add("wallopening:size", hit, hit ? `Boşluk ${W.size.join(" × ")} cm.` : `Boşluğun gövdesi ${got.replace(/\./g, ",")} cm; görev ${W.size.join(" × ")} cm ister.`, hit ? `The opening is ${W.size.join(" × ")} cm.` : `The opening's body is ${got} cm; the task asks for ${W.size.join(" × ")} cm.`, "warning");
      }
    }
  }

  // a shaft: openings voiding floors (not roof slabs) and, if asked, the ceiling
  if (expect.shaft) {
    const S = expect.shaft, floorsCut = new Set(M.openingsAll.filter(o => o.hostEntity && /^IFCSLAB/.test(o.hostEntity) && !roofSlabIds.has(o.host)).map(o => o.host));
    const okF = floorsCut.size >= S.slabs;
    add("shaft:slabs", okF, okF ? `Şaft ${floorsCut.size} döşemeyi oyuyor.` : `Döşemeleri oyan ${floorsCut.size} boşluk var, görev ${S.slabs} ister. Şaftın alt ve üst seviyesine bakın: döşemenin içinden geçmeli. Bazı programlar şaftı ayrı bir boşluk olarak değil, döşemenin gövdesinden çıkararak yazar; o zaman bu denetim onu göremez.`,
      okF ? `The shaft voids ${floorsCut.size} floor${floorsCut.size === 1 ? "" : "s"}.` : `${floorsCut.size} opening${floorsCut.size === 1 ? " voids" : "s void"} the floors; the task asks for ${S.slabs}. Look at the shaft's base and top levels: it must pass through the floor. Some programs do not write a shaft as an opening of its own but take it out of the floor's body; then this check cannot see it.`, "warning");
    if (S.covering) {
      const okC = M.openingsAll.some(o => o.hostEntity === "IFCCOVERING");
      add("shaft:ceiling", okC, okC ? "Şaft asma tavanı da oyuyor." : "Asma tavanı oyan bir boşluk yok. Asma tavan şaftın altıyla üstü arasında mı? (Bazı programlar bunu boşluk olarak yazmaz.)", okC ? "The shaft voids the ceiling too." : "No opening voids the ceiling. Is the ceiling between the shaft's base and top? (Some programs do not write this as an opening.)", "warning");
    }
  }

  // ceilings
  if (expect.ceilings) {
    const C = expect.ceilings, n = M.coverings.length;
    if (n !== C.count) add("ceiling", false, `Dosyada ${n} kaplama (IfcCovering) var, görev ${C.count} asma tavan ister.` + (n ? "" : " Asma tavanı tavan aracıyla yerleştirdiniz mi? Dışa aktarılan görünümde gizli olabilir."), `The file has ${n} covering${n === 1 ? "" : "s"} (IfcCovering); the task asks for ${C.count} ceiling${C.count === 1 ? "" : "s"}.` + (n ? "" : " Did you place the ceiling with the ceiling tool? It may be hidden in the exported view."));
    else add("ceiling", true, `${n} asma tavan (IfcCovering) var.`, `${n} ceiling${n === 1 ? "" : "s"} (IfcCovering).`);
    const c = M.coverings[0];
    if (c && C.predefined) add("ceiling:kind", c.predefined === C.predefined, c.predefined === C.predefined ? `Kaplamanın türü ${C.predefined}.` : `Kaplamanın türü ${c.predefined ?? "yazılmamış"}; ${C.predefined} beklenir. Program türü kaplamanın tipine yazmış olabilir.`, c.predefined === C.predefined ? `The covering's kind is ${C.predefined}.` : `The covering's kind is ${c.predefined ?? "not written"}; ${C.predefined} is expected. The program may have written it on the covering's type.`, "warning");
    if (c && C.height != null) {
      if (c.bottom == null) add("ceiling:height", false, "Asma tavanın yüksekliği dosyadan okunamadı; denetlenmedi.", "The ceiling's height could not be read from the file; it was not checked.", "warning");
      else { const ok = within(c.bottom, C.height, C.heightTolerance ?? 2);
        add("ceiling:height", ok, ok ? `Asma tavanın alt yüzü katından ${fmtTr(c.bottom, 0)} cm yukarıda.` : `Asma tavanın alt yüzü katından ${fmtTr(c.bottom, 1)} cm yukarıda; görev ${C.height} cm ister. Seviyeden yüksekliğine bakın.`, ok ? `The ceiling's lower face is ${fmt(c.bottom, 0)} cm above its storey.` : `The ceiling's lower face is ${fmt(c.bottom, 1)} cm above its storey; the task asks for ${C.height} cm. Look at its height offset from the level.`, "warning"); }
    }
  }

  // components (furniture), on the storeys asked for
  if (expect.furniture) {
    const F = expect.furniture, n = M.furniture.length;
    add("furniture", n >= F.min, n >= F.min ? `${n} mobilya (IfcFurniture) var.` : `Dosyada ${n} mobilya (IfcFurniture) var, görev en az ${F.min} ister. Mobilya kategorisinden bir aile yerleştirin; başka bir kategoriden (genel model gibi) gelen eleman IFC'ye başka bir sınıfla yazılabilir.`,
      n >= F.min ? `${n} furniture element${n === 1 ? "" : "s"} (IfcFurniture).` : `The file has ${n} furniture element${n === 1 ? "" : "s"} (IfcFurniture); the task asks for at least ${F.min}. Place a family of the furniture category; an element of another category (such as a generic model) may be written to IFC as another class.`);
    for (const z of F.storeys ?? []) {
      const hit = M.furniture.some(x => within(x.storeyElevation, z, expect.storeyTolerance ?? 1));
      add("furniture:" + z, hit, hit ? `${fmtTr(m(z))} m katında bir mobilya var.` : `${fmtTr(m(z))} m katında mobilya yok. Donatıyı o katın planında yerleştirin (ya da seviyesini o kata çevirin).`, hit ? `A furniture element on the storey at ${fmt(m(z))} m.` : `No furniture on the storey at ${fmt(m(z))} m. Place the component in that level's plan (or change its level to it).`);
    }
  }

  // floors (roof slabs not counted)
  if (expect.slabs) {
    const n = M.slabs.filter(x => !roofSlabIds.has(x.id)).length;
    add("slabs", n >= expect.slabs.min, n >= expect.slabs.min ? `${n} döşeme var.` : `Dosyada ${n} döşeme var, görev ${expect.slabs.min} ister.`, n >= expect.slabs.min ? `${n} floor${n === 1 ? "" : "s"}.` : `The file has ${n} floor${n === 1 ? "" : "s"}; the task asks for ${expect.slabs.min}.`);
  }

  // the roof: one IfcRoof, its form, its pitch
  if (expect.roof) {
    const R = expect.roof, n = M.roofs.length;
    add("roof", n === R.count, n === R.count ? `${n} çatı (IfcRoof) var.` : `Dosyada ${n} çatı (IfcRoof) var, görev ${R.count} ister.` + (n ? " Çatıyı tek bir izdüşüm çatısı olarak yapın." : " Çatı başka bir sınıfla (bir döşeme gibi) yazılmış ya da dışa aktarılmamış olabilir."),
      n === R.count ? `${n} roof (IfcRoof).` : `The file has ${n} roof${n === 1 ? "" : "s"} (IfcRoof); the task asks for ${R.count}.` + (n ? " Make the roof as one footprint roof." : " The roof may have been written as another class (such as a slab), or not exported."));
    const r = M.roofs[0];
    if (r && R.form) {
      const ok = r.predefined === R.form, faces = r.parts.length;
      add("roof:form", ok, ok ? `Çatının biçimi ${R.form}.` : `Çatının biçimi ${r.predefined ?? "yazılmamış"}, görev ${R.form} ister.` + (faces ? ` Çatı ${faces} parçadan oluşuyor.` : "") + " Kısa kenarların eğim vermemesi gerekir: iki karşılıklı kenar eğim verir, ikisi vermez. Bazı programlar biçimi hiç yazmaz.",
        ok ? `The roof's form is ${R.form}.` : `The roof's form is ${r.predefined ?? "not written"}; the task asks for ${R.form}.` + (faces ? ` The roof has ${faces} parts.` : "") + " The short edges must not define a slope: two opposite edges define it, the other two do not. Some programs do not write the form at all.", "warning");
    }
    if (r && R.pitch != null) {
      if (!r.pitches.length) add("roof:pitch", false, "Çatının eğimi (PitchAngle) dosyada yok; eğim denetlenmedi. Dışa aktarma ayarlarında ortak özellik kümelerini açın.", "The roof's pitch (PitchAngle) is not in the file; the pitch was not checked. Turn on the common property sets in the export settings.", "warning");
      else { const ok = r.pitches.every(v => within(v, R.pitch, R.pitchTolerance ?? 0.5)), list = r.pitches.map(v => fmt(v, 1));
        add("roof:pitch", ok, ok ? `Çatının eğimi ${R.pitch}°.` : `Çatı parçalarının eğimi ${list.join(", ").replace(/\./g, ",")}°; görev ${R.pitch}° ister.` + (M.facts.angleUnitKnown ? "" : " (Açı birimi okunamadı; radyan varsayıldı.)"), ok ? `The roof's pitch is ${R.pitch}°.` : `The roof parts' pitches are ${list.join(", ")}°; the task asks for ${R.pitch}°.` + (M.facts.angleUnitKnown ? "" : " (No plane angle unit found; radians assumed.)"), "warning"); }
    }
  }

  // walls whose top follows the roof: the gable walls rise above the eaves walls
  if (expect.attachedWalls) {
    const A = expect.attachedWalls, hs = M.walls.map(w => w.height);
    if (!M.walls.length) add("attached", false, "Dosyada duvar yok.", "There are no walls in the file.");
    else if (hs.some(x => x == null)) add("attached", false, "Duvarların yüksekliği dosyadan okunamadı; duvarların çatıya bağlanması denetlenmedi.", "The walls' heights could not be read from the file; whether they are attached to the roof was not checked.", "warning");
    else {
      const tol = A.tolerance ?? 2, low = hs.filter(x => within(x, A.low, tol)).length, high = hs.filter(x => x >= A.highMin && x <= A.highMax).length;
      const ok = low === A.lowCount && high === A.highCount, list = (tr) => hs.map(x => (tr ? fmtTr(x, 0) : fmt(x, 0))).join(", ");
      let tr = ok ? `${A.lowCount} duvar ${A.low} cm, ${A.highCount} duvar çatıya kadar yükseliyor (${list(true)} cm).` : `Duvar yükseklikleri ${list(true)} cm; görev ${A.lowCount} duvarın ${A.low} cm (saçak duvarları), ${A.highCount} duvarın çatının altına kadar (${A.highMin} ile ${A.highMax} cm arası) yükselmesini ister.`;
      let en = ok ? `${A.lowCount} walls are ${A.low} cm, ${A.highCount} rise to the roof (${list()} cm).` : `The wall heights are ${list()} cm; the task asks for ${A.lowCount} walls of ${A.low} cm (the eaves walls) and ${A.highCount} walls rising to the underside of the roof (between ${A.highMin} and ${A.highMax} cm).`;
      if (!ok && high === 0) { tr += " Üçgen alınlık duvarlarının üstünü çatıya bağlama adımını atlamış olabilirsiniz."; en += " You may have skipped attaching the tops of the gable walls to the roof."; }
      else if (!ok && high > A.highCount) { tr += " Saçak duvarları da yükselmiş: çatının uzun kenarları eğim vermeli, yalnız kısa kenardaki duvarlar bağlanmalı."; en += " The eaves walls rose too: the roof's long edges should define the slope, and only the walls on the short edges be attached."; }
      add("attached", ok, tr, en);
    }
  }

  const ok = results.every(r => r.ok || r.severity === "warning");
  return { ok, results, facts: M.facts, model: M };
}

export function report(result, lang = "tr") {
  const mark = { ok: "✓", error: "✗", warning: "!" };
  const head = result.ok ? (lang === "en" ? "The model matches the task." : "Model görevle uyuşuyor.") : (lang === "en" ? "Some things do not match yet:" : "Bazı şeyler henüz uyuşmuyor:");
  return [head, ...result.results.map(r => mark[r.severity] + " " + (r.msg[lang] ?? r.msg.tr))].join("\n");
}
