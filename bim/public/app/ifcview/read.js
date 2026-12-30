// The IFC inspector's reader (lesson 16; bim/README.md, "IFC inceleyici"). Pure JS, no DOM: runs in node and in the
// browser. It reads any IFC file written as ISO 10303-21 text (IFC2X3, IFC4, IFC4X3 by its FILE_SCHEMA) with the
// STEP reader of check/ifccheck.js and gives what the inspector shows. It never writes: the project is not touched.
//   inspect(text)            -> the file (below); throws StepError (ifccheck.js) on a file that is not STEP text
//     .schema, .schemaLabel  FILE_SCHEMA as written, and our label ("IFC4", "IFC 4.3", "IFC2x3" or the text itself)
//     .known                 whether the schema is one of the three
//     .header                {description: [..], name, time, author: [..], organization: [..], preprocessor, origin}
//     .counts                [[entity, n]] of the rooted entities (those with a GlobalId), most first
//     .entities              the number of entities in the file
//     .tree                  [{id, kind: "spatial" | "element", children: [...]}] from IfcProject down: decomposition
//                            (IfcRelAggregates, IfcRelNests) and containment (IfcRelContainedInSpatialStructure)
//     .loose                 ids of products with a placement or a shape that the tree does not reach
//     .units                 {length: factor to metres, lengthLabel, areaLabel, volumeLabel}
//     .item(id)              {id, type, entity, globalId, name, ...} the short facts of one rooted entity
//     .details(id)           everything the inspector shows for one entity (attributes, type, materials, property
//                            sets and quantities, its own and its type's, the spatial container, openings and fills)
//     .byGlobalId(g)         the entity id with that GlobalId, or null
//     .step                  the STEP reader's result (readStep)
//   entityName("IFCWALLSTANDARDCASE") -> "IfcWallStandardCase" (by a word list; a name it cannot split stays as written)
//
// Attribute positions (0-based here; the documentation counts from 1) come from the IFC4 ADD2 TC1 and IFC 4.3.2.0
// documentation on standards.buildingsmart.org (opened 2026-12-30: IfcRoot, IfcProject, IfcBuildingStorey, IfcWall,
// IfcTypeProduct, IfcPropertySet, IfcElementQuantity) and the ones check/ifccheck.js already reads. Where a name of an
// attribute is not in our short table, the inspector shows its position, never a guessed name.
//
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import { readStep, StepError } from "../check/ifccheck.js";
export { StepError };

const isRef = (v) => v && typeof v === "object" && "ref" in v;
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v && !Array.isArray(v.value) ? str(v.value) : null);
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const GID = /^[0-9A-Za-z_$]{22}$/;

// ---------- names ----------
// the words IFC entity names are made of (a name is split greedily into these; the longest word first)
const WORDS = ("Ifc Project Site Building Storey Space Zone Spatial Element Elements Proxy Type Style Wall Standard Case Elemented Slab Roof Door Window " +
  "Column Beam Member Plate Footing Pile Stair Flight Ramp Railing Covering Curtain Furniture Furnishing System Opening Projection Virtual " +
  "Chimney Shading Device Discrete Accessory Fastener Mechanical Built Transport Air Terminal Duct Segment Fitting Pipe Flow Controller " +
  "Distribution Port Circuit Sanitary Light Fixture Lamp Electric Appliance Earthworks Fill Cut Facility Part Bridge Road Railway Marine " +
  "Tunnel Alignment Course Pavement Kerb Geographic Group Grid Axis Annotation Assembly Reinforcing Bar Mesh Tendon Anchor Vibration " +
  "Isolator Damper Unit Equipment Sensor Actuator Alarm Signal Communications Audio Visual Outlet Junction Box Cable Carrier Protective " +
  "Switching Valve Pump Fan Filter Boiler Chiller Coil Tank Heat Exchanger Humidifier Evaporative Cooler Cooling Tower Burner " +
  "Rel Aggregates Nests Contained In Structure Defines By Properties Associates Material Classification Document Voids Fills Connects Path " +
  "Elements Covers Spaces Declares Assigns To Referenced Space Boundary Sequence Property Set Single Value Enumerated Bounded List Table " +
  "Quantity Length Area Volume Count Weight Time Layer Usage Constituent Profile Representation Shape Product Definition Map Mapped Item " +
  "Local Placement Axis2 Placement3D Placement2D Cartesian Point Direction Polyline Extruded Solid Rectangle Circle Arbitrary Closed With " +
  "Triangulated Polygonal Face Indexed Poly Curve Faceted Brep Boolean Clipping Result Half Space Transformation Operator3D Non Uniform " +
  "Geometric Context Sub Owner History Person And Organization Application Unit SI Conversion Based Measure Dimensional Exponents Assignment " +
  "Styled Surface Rendering Colour Rgb Presentation Postal Address Trimmed Composite Block Cylinder Sphere Cone Revolved Swept Disk " +
  "Polygon Bound Outer Loop Shell Connected Open Advanced List3D List2D Coordinate Reference CRS Projected Conversion Telecom Address " +
  "Actor Role Calendar Date Library Approval Constraint Objective Metric Cost Schedule Task Work Plan Calendar Event Process Resource " +
  "Control Ifc Organization Specification Lightweight Simple Complex Template Edge Vertex Oriented").split(" ");
const DICT = [...new Set(WORDS.map(w => w.toUpperCase()))].sort((a, b) => b.length - a.length);
const CASE = new Map(WORDS.map(w => [w.toUpperCase(), w]));
const cache = new Map();
export function entityName(t) {
  if (cache.has(t)) return cache.get(t);
  let out = null;
  const split = (s) => { if (!s) return []; for (const w of DICT) if (s.startsWith(w)) { const r = split(s.slice(w.length)); if (r) return [CASE.get(w), ...r]; } return null; };
  if (/^IFC[A-Z0-9_]+$/.test(t)) { const r = split(t.slice(3)); if (r) out = "Ifc" + r.join(""); }
  cache.set(t, out || t);
  return out || t;
}

// the attribute names we show (a type's own attributes after its supertypes'); positions beyond these are shown by number
const ROOT = ["GlobalId", "OwnerHistory", "Name", "Description"];
const OBJECT = [...ROOT, "ObjectType"], PRODUCT = [...OBJECT, "ObjectPlacement", "Representation"];
const SPATIAL = [...PRODUCT, "LongName", "CompositionType"];
const NAMES = {
  IFCPROJECT: [...OBJECT, "LongName", "Phase", "RepresentationContexts", "UnitsInContext"],
  IFCBUILDINGSTOREY: [...SPATIAL, "Elevation"],
  IFCSITE: SPATIAL, IFCBUILDING: SPATIAL, IFCSPACE: SPATIAL,
};
const TYPE = [...ROOT, "ApplicableOccurrence", "HasPropertySets", "RepresentationMaps", "Tag"];
function attrNames(e, isType, isProduct) {
  if (NAMES[e.type]) return NAMES[e.type];
  if (isType) return TYPE;
  if (isProduct) return [...PRODUCT, "Tag"];   // (IfcElement's Tag is the 8th; a spatial element's 8th is LongName, above)
  return ROOT;
}

// a value as text: "#12 IfcLocalPlacement" for a reference, enumerations as .X., a typed value with its type
export function valueText(step, v, depth = 0) {
  if (v === null || v === undefined) return "$";
  if (v === "*") return "*";
  if (typeof v === "number") return String(Math.round(v * 1e9) / 1e9);
  if (typeof v === "string") return v;
  if (isRef(v)) { const e = step.byId.get(v.ref); return "#" + v.ref + (e ? " " + entityName(e.type) : ""); }
  if (Array.isArray(v)) { if (depth > 1) return "(" + v.length + ")"; const s = v.slice(0, 12).map(x => valueText(step, x, depth + 1)).join(", "); return "(" + s + (v.length > 12 ? ", … " + v.length : "") + ")"; }
  if ("enum" in v) return v.enum === "T" ? "TRUE" : v.enum === "F" ? "FALSE" : v.enum === "U" ? "UNKNOWN" : "." + v.enum + ".";
  if ("binary" in v) return "\"" + v.binary + "\"";
  if ("type" in v) return valueText(step, v.value, depth);
  return String(v);
}

// ---------- units ----------
const PREFIX = { EXA: 1e18, PETA: 1e15, TERA: 1e12, GIGA: 1e9, MEGA: 1e6, KILO: 1e3, HECTO: 1e2, DECA: 10, DECI: 1e-1, CENTI: 1e-2, MILLI: 1e-3, MICRO: 1e-6, NANO: 1e-9, PICO: 1e-12, FEMTO: 1e-15, ATTO: 1e-18 };
const SYM = { MILLI: "m", CENTI: "c", DECI: "d", KILO: "k" };
function unitsOf(step) {
  const out = { length: 1, lengthKnown: false, lengthLabel: "", areaLabel: "", volumeLabel: "" };
  const project = step.all("IFCPROJECT")[0], ua = project ? step.get(project.args[8]) : null;
  for (const r of refs(ua?.args[0])) {
    const u = step.get(r); if (!u) continue;
    const kind = u.args[1]?.enum;
    if (u.type === "IFCSIUNIT") {
      // Dimensions (derived), UnitType, Prefix, Name
      const pre = u.args[2]?.enum || "", name = u.args[3]?.enum, p = pre ? SYM[pre] ?? pre.toLowerCase() + " " : "";
      if (kind === "LENGTHUNIT" && name === "METRE") { out.length = pre ? PREFIX[pre] ?? 1 : 1; out.lengthKnown = true; out.lengthLabel = p + "m"; }
      if (kind === "AREAUNIT" && name === "SQUARE_METRE") out.areaLabel = p + "m²";
      if (kind === "VOLUMEUNIT" && name === "CUBIC_METRE") out.volumeLabel = p + "m³";
    } else if (u.type === "IFCCONVERSIONBASEDUNIT" || u.type === "IFCCONVERSIONBASEDUNITWITHOFFSET") {
      // Dimensions, UnitType, Name, ConversionFactor (IfcMeasureWithUnit: ValueComponent, UnitComponent)
      const label = str(u.args[2]) || "";
      if (kind === "LENGTHUNIT") {
        const mwu = step.get(u.args[3]), inner = step.get(mwu?.args[1]), v = num(mwu?.args[0]);
        const f = inner && inner.type === "IFCSIUNIT" && inner.args[3]?.enum === "METRE" ? (inner.args[2]?.enum ? PREFIX[inner.args[2].enum] ?? 1 : 1) : null;
        if (v != null && f != null) { out.length = v * f; out.lengthKnown = true; }
        out.lengthLabel = label.toLowerCase();
      }
      if (kind === "AREAUNIT") out.areaLabel = label.toLowerCase();
      if (kind === "VOLUMEUNIT") out.volumeLabel = label.toLowerCase();
    }
  }
  if (!out.lengthLabel) out.lengthLabel = "m";
  if (!out.areaLabel) out.areaLabel = out.lengthLabel === "m" ? "m²" : out.lengthLabel + "²";
  if (!out.volumeLabel) out.volumeLabel = out.lengthLabel === "m" ? "m³" : out.lengthLabel + "³";
  return out;
}

// ---------- the file ----------
const SCHEMAS = { IFC2X3: "IFC2x3", IFC4: "IFC4", IFC4X3: "IFC 4.3", IFC4X3_ADD1: "IFC 4.3", IFC4X3_ADD2: "IFC 4.3", IFC4X3_TC1: "IFC 4.3" };
function headerOf(step) {
  const h = step.header || "";
  const list = (s) => (s ? [...s.matchAll(/'((?:[^']|'')*)'/g)].map(m => m[1].replace(/''/g, "'")) : []);
  // FILE_NAME(name, time_stamp, (author), (organization), preprocessor_version, originating_system, authorization)
  const fn = /FILE_NAME\s*\(([\s\S]*?)\)\s*;/i.exec(h);
  const out = { description: step.description || [], name: "", time: "", author: [], organization: [], preprocessor: "", origin: "" };
  if (fn) {
    const body = fn[1].replace(/\/\*[\s\S]*?\*\//g, "");
    // split on top-level commas
    const parts = []; let depth = 0, cur = "", inStr = false;
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (inStr) { cur += c; if (c === "'" && body[i + 1] === "'") { cur += "'"; i++; } else if (c === "'") inStr = false; continue; }
      if (c === "'") { inStr = true; cur += c; continue; }
      if (c === "(") depth++; if (c === ")") depth--;
      if (c === "," && depth === 0) { parts.push(cur.trim()); cur = ""; continue; }
      cur += c;
    }
    parts.push(cur.trim());
    out.name = list(parts[0])[0] || ""; out.time = list(parts[1])[0] || ""; out.author = list(parts[2]); out.organization = list(parts[3]);
    out.preprocessor = list(parts[4])[0] || ""; out.origin = list(parts[5])[0] || "";
  }
  return out;
}

export function inspect(text) {
  const step = readStep(text);
  const schema = step.schema, known = Object.prototype.hasOwnProperty.call(SCHEMAS, schema);
  const rooted = [];
  const counts = new Map();
  for (const e of step.byId.values()) {
    if (typeof e.args[0] === "string" && GID.test(e.args[0])) { rooted.push(e); counts.set(e.type, (counts.get(e.type) || 0) + 1); }
  }
  const gids = new Map(rooted.map(e => [e.args[0], e.id]));
  // relationships (IfcRel*: RelatingObject and RelatedObjects are the 5th and 6th; containment and the definitions
  // the other way round, as ifccheck.js reads them)
  const parts = new Map(), container = new Map(), contains = new Map(), typeOf = new Map(), psets = new Map(), mats = new Map(), voidsOf = new Map(), voidedBy = new Map(), fills = new Map(), filledBy = new Map(), partOf = new Map();
  const push = (map, k, v) => { let l = map.get(k); if (!l) map.set(k, l = []); l.push(v); };
  for (const r of step.all("IFCRELAGGREGATES", "IFCRELNESTS")) { const whole = r.args[4]?.ref; for (const o of refs(r.args[5])) { push(parts, whole, o.ref); partOf.set(o.ref, whole); } }
  for (const r of step.all("IFCRELCONTAINEDINSPATIALSTRUCTURE")) { const s = r.args[5]?.ref; for (const o of refs(r.args[4])) { push(contains, s, o.ref); container.set(o.ref, s); } }
  for (const r of step.all("IFCRELDEFINESBYTYPE")) for (const o of refs(r.args[4])) typeOf.set(o.ref, r.args[5]?.ref);
  for (const r of step.all("IFCRELDEFINESBYPROPERTIES")) { const ds = refs(r.args[5]).flatMap(d => { const x = step.get(d); return x && x.type === "IFCPROPERTYSETDEFINITIONSET" ? refs(x.args[0]) : [d]; }); for (const o of refs(r.args[4])) for (const d of ds) push(psets, o.ref, d.ref); }
  for (const r of step.all("IFCRELASSOCIATESMATERIAL")) for (const o of refs(r.args[4])) push(mats, o.ref, r.args[5]?.ref);
  for (const r of step.all("IFCRELVOIDSELEMENT")) { push(voidedBy, r.args[4]?.ref, r.args[5]?.ref); voidsOf.set(r.args[5]?.ref, r.args[4]?.ref); }
  for (const r of step.all("IFCRELFILLSELEMENT")) { fills.set(r.args[5]?.ref, r.args[4]?.ref); filledBy.set(r.args[4]?.ref, r.args[5]?.ref); }

  const isProduct = (e) => { const a = step.get(e.args[5]), b = step.get(e.args[6]); return (a && /PLACEMENT$/.test(a.type)) || (b && b.type === "IFCPRODUCTDEFINITIONSHAPE"); };
  const isType = (e) => typeof e.args[0] === "string" && GID.test(e.args[0]) && /(TYPE|STYLE)$/.test(e.type) && !/^IFCREL/.test(e.type);
  const SPATIAL_T = /^IFC(SITE|BUILDING|BUILDINGSTOREY|SPACE|SPATIALZONE|EXTERNALSPATIALELEMENT|FACILITY|FACILITYPART|BRIDGE|BRIDGEPART|ROAD|ROADPART|RAILWAY|RAILWAYPART|MARINEFACILITY|MARINEPART|TUNNEL|TUNNELPART|BUILDINGSYSTEM)$/;

  // the tree: from each project down; a node is visited once (a file that loops does not hang the reader)
  const seen = new Set();
  const node = (id, depth = 0) => {
    seen.add(id);
    const e = step.byId.get(id), kids = [];
    if (depth < 64) for (const k of [...(parts.get(id) || []), ...(contains.get(id) || [])]) if (!seen.has(k) && step.byId.has(k)) kids.push(node(k, depth + 1));
    return { id, kind: e && (e.type === "IFCPROJECT" || SPATIAL_T.test(e.type)) ? "spatial" : "element", children: kids };
  };
  const tree = step.all("IFCPROJECT").map(p => node(p.id));
  const loose = rooted.filter(e => !seen.has(e.id) && !/^IFCREL/.test(e.type) && isProduct(e) && !voidsOf.has(e.id) && !partOf.has(e.id)).map(e => e.id);
  // openings hang under the element they void (they are not in the spatial structure in many files)
  const units = unitsOf(step);

  const item = (id) => {
    const e = step.byId.get(id); if (!e) return null;
    const g = typeof e.args[0] === "string" && GID.test(e.args[0]) ? e.args[0] : null;
    return { id, type: e.type, entity: entityName(e.type), globalId: g, name: g ? str(e.args[2]) ?? "" : "", product: g ? !!isProduct(e) : false };
  };

  // the materials an association points at, by name: whatever IfcMaterial it reaches (layer sets, constituent and
  // profile sets, lists, usages), with the set's own name when it has one
  const materialNames = (ref) => {
    const out = [], stack = [[ref, 0]], visited = new Set();
    while (stack.length) {
      const [r, d] = stack.pop(); if (r == null || visited.has(r) || d > 5) continue; visited.add(r);
      const m = step.byId.get(r); if (!m) continue;
      if (m.type === "IFCMATERIAL") { out.push(str(m.args[0]) ?? ""); continue; }
      for (const a of m.args) for (const x of refs(Array.isArray(a) ? a : [a])) stack.push([x.ref, d + 1]);
    }
    return [...new Set(out.reverse())];
  };
  const materialOf = (id) => (mats.get(id) || []).map(r => { const m = step.byId.get(r); if (!m) return null; const layers = m.type === "IFCMATERIALLAYERSETUSAGE" ? step.get(m.args[0]) : m.type === "IFCMATERIALLAYERSET" ? m : null;
    return { id: r, entity: entityName(m.type), name: m.type === "IFCMATERIAL" ? str(m.args[0]) ?? "" : layers ? str(layers.args[1]) ?? "" : "", materials: materialNames(r),
      layers: layers ? refs(layers.args[0]).map(l => step.get(l)).filter(Boolean).map(l => ({ material: str(step.get(l.args[0])?.args[0]) ?? "", thickness: num(l.args[1]) })) : null };
  }).filter(Boolean);
  const unitFor = (v) => {
    const t = v && typeof v === "object" && v.type;
    return t === "IFCLENGTHMEASURE" || t === "IFCPOSITIVELENGTHMEASURE" || t === "IFCNONNEGATIVELENGTHMEASURE" ? units.lengthLabel : t === "IFCAREAMEASURE" ? units.areaLabel : t === "IFCVOLUMEMEASURE" ? units.volumeLabel : "";
  };
  // a property set or a quantity set: {id, kind: "pset" | "qto", name, entries: [{name, value, unit}]}
  const setOf = (r, from) => {
    const d = step.byId.get(r); if (!d) return null;
    if (d.type === "IFCELEMENTQUANTITY") {
      // Name 3rd, MethodOfMeasurement 5th, Quantities 6th; a quantity: Name, Description, Unit, the value 4th
      const q = refs(d.args[5]).map(x => step.get(x)).filter(Boolean).map(x => {
        const k = x.type.replace(/^IFCQUANTITY/, ""), unit = k === "LENGTH" ? units.lengthLabel : k === "AREA" ? units.areaLabel : k === "VOLUME" ? units.volumeLabel : "";
        return { name: str(x.args[0]) ?? "", value: valueText(step, x.args[3]), unit: step.get(x.args[2]) ? "" : unit, kind: entityName(x.type) };
      });
      return { id: r, kind: "qto", name: str(d.args[2]) ?? "", entries: q, from };
    }
    if (d.type === "IFCPROPERTYSET") {
      // Name 3rd, HasProperties 5th; a single value: Name, Description, NominalValue, Unit
      const props = refs(d.args[4]).map(x => step.get(x)).filter(Boolean).map(x => {
        const v = x.type === "IFCPROPERTYSINGLEVALUE" ? x.args[2] : x.args[2];
        return { name: str(x.args[0]) ?? "", value: valueText(step, v), unit: x.type === "IFCPROPERTYSINGLEVALUE" && !step.get(x.args[3]) ? unitFor(v) : "", kind: entityName(x.type) };
      });
      return { id: r, kind: "pset", name: str(d.args[2]) ?? "", entries: props, from };
    }
    return { id: r, kind: "other", name: str(d.args[2]) ?? entityName(d.type), entries: [], from };
  };

  const details = (id) => {
    const e = step.byId.get(id); if (!e) return null;
    const base = item(id), ty = isType(e), prod = base.product;
    const names = attrNames(e, ty, prod);
    const attributes = e.args.map((v, i) => ({ n: i + 1, name: names[i] || "", value: valueText(step, v) }));
    const tid = typeOf.get(id), tyE = tid != null ? step.byId.get(tid) : null;
    const sets = (psets.get(id) || []).map(r => setOf(r, "own")).filter(Boolean);
    const typeSets = [];
    if (tyE) { for (const r of refs(tyE.args[5])) { const s = setOf(r.ref, "type"); if (s) typeSets.push(s); } for (const r of psets.get(tyE.id) || []) { const s = setOf(r, "type"); if (s) typeSets.push(s); } }
    if (ty) for (const r of refs(e.args[5])) { const s = setOf(r.ref, "own"); if (s) sets.push(s); }
    const within = container.get(id) ?? null, whole = partOf.get(id) ?? null;
    return {
      ...base, description: str(e.args[3]) ?? "", objectType: prod || ty ? str(e.args[4]) ?? "" : "",
      tag: prod && !NAMES[e.type] ? str(e.args[7]) ?? "" : "",
      attributes,
      typeObject: tyE ? item(tyE.id) : null,
      occurrences: ty ? [...typeOf].filter(([, t]) => t === id).map(([o]) => o) : [],
      materials: [...materialOf(id), ...(tyE ? materialOf(tyE.id).map(m => ({ ...m, fromType: true })) : [])],
      psets: [...sets.filter(s => s.kind !== "qto"), ...typeSets.filter(s => s.kind !== "qto")],
      quantities: [...sets.filter(s => s.kind === "qto"), ...typeSets.filter(s => s.kind === "qto")],
      container: within != null ? item(within) : null, whole: whole != null ? item(whole) : null,
      openings: (voidedBy.get(id) || []).map(item).filter(Boolean),
      voids: voidsOf.has(id) ? item(voidsOf.get(id)) : null,
      fills: fills.has(id) ? item(fills.get(id)) : null, filledBy: filledBy.has(id) ? item(filledBy.get(id)) : null,
    };
  };

  return {
    step, schema, schemaLabel: SCHEMAS[schema] || schema || "?", known, header: headerOf(step),
    counts: [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), entities: step.byId.size, rooted: rooted.length,
    tree, loose, units, item, details, isType: (id) => { const e = step.byId.get(id); return !!e && isType(e); },
    byGlobalId: (g) => gids.get(g) ?? null, globalIds: () => [...gids.keys()],
    products: () => rooted.filter(e => isProduct(e)).map(e => e.id),
    openingsOf: (id) => voidedBy.get(id) || [], isOpening: (id) => voidsOf.has(id),
  };
}
