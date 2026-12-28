// Parameter kinds, values, and the built-in parameter catalogue of every geometry template (p1-spec.md §2.2-2.3).
// Pure: no DOM, runs in node. Lengths are centimetres, areas cm², volumes cm³, angles degrees (stored); display
// converts (m², m³). A built-in's label is strings.js "param.<key>".
import { show, parseLength, parseNumber } from "../core/units.js";

export const KINDS = ["length", "area", "volume", "angle", "number", "integer", "yesno", "text", "material", "level", "choice"];
// the kinds a user (family) parameter may have
export const USER_KINDS = ["length", "area", "volume", "angle", "number", "integer", "yesno", "text", "material"];
export const GROUPS = ["constraints", "dimensions", "construction", "materials", "identity", "other"];
// kind -> the dimension a formula value of it has (formula.js): "L0".."L3", "angle", "bool", "text"; null: no formulas
export const DIM = { length: "L1", area: "L2", volume: "L3", angle: "angle", number: "L0", integer: "L0", yesno: "bool", text: "text", material: null, level: null, choice: null };
export const LAYER_FUNCTIONS = ["structure", "substrate", "thermal", "finish1", "finish2", "membrane"];
export const LOCATION_LINES = ["wallCenter", "coreCenter", "finishExterior", "finishInterior", "coreExterior", "coreInterior"];

const DEFAULTS = { length: 0, area: 0, volume: 0, angle: 0, number: 0, integer: 0, yesno: false, text: "", material: null, level: null, choice: null };
export const defaultOf = (kind) => DEFAULTS[kind];

// a built-in definition: P(key, kind, scope, group, default, {readOnly, options, nullable, formulaOk})
const P = (key, kind, scope, group, dflt, more = {}) => ({ key, kind, scope, group, default: dflt === undefined ? DEFAULTS[kind] : dflt, builtin: true, ...more });
const RO = { readOnly: true };
const F = { formulaOk: true };
// value ranges (our own rule: a size is positive, a roof slope lies in [0°, 90°)): gt, ge, lt of the stored value
const POS = { gt: 0 }, NONNEG = { ge: 0 }, PF = { formulaOk: true, gt: 0 }, NF = { formulaOk: true, ge: 0 };
const I = "instance", T = "type";
const identity = () => [P("mark", "text", I, "identity", ""), P("comments", "text", I, "identity", "")];

const CATALOGUE = {
  wall: [
    P("baseConstraint", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0),
    P("topConstraint", "level", I, "constraints", null, { nullable: true }), P("topOffset", "length", I, "constraints", 0),
    P("unconnectedHeight", "length", I, "constraints", 300, POS),
    P("locationLine", "choice", I, "constraints", "wallCenter", { options: LOCATION_LINES }),
    P("roomBounding", "yesno", I, "constraints", true),
    P("topAttached", "yesno", I, "constraints", false, RO), P("baseAttached", "yesno", I, "constraints", false, RO),
    P("length", "length", I, "dimensions", 0, RO), P("area", "area", I, "dimensions", 0, RO), P("volume", "volume", I, "dimensions", 0, RO),
    P("width", "length", T, "construction", 0, RO), P("function", "choice", T, "construction", "exterior", { options: ["exterior", "interior"] }),
    P("structural", "yesno", T, "construction", false), P("fireRating", "text", T, "identity", ""),
  ],
  floor: [
    P("level", "level", I, "constraints", null), P("heightOffset", "length", I, "constraints", 0), P("roomBounding", "yesno", I, "constraints", true),
    P("area", "area", I, "dimensions", 0, RO), P("perimeter", "length", I, "dimensions", 0, RO), P("volume", "volume", I, "dimensions", 0, RO),
    P("thickness", "length", T, "construction", 0, RO), P("structural", "yesno", T, "construction", false), P("fireRating", "text", T, "identity", ""),
  ],
  ceiling: [
    P("level", "level", I, "constraints", null), P("heightOffset", "length", I, "constraints", 260), P("roomBounding", "yesno", I, "constraints", true),
    P("area", "area", I, "dimensions", 0, RO), P("perimeter", "length", I, "dimensions", 0, RO),
    P("thickness", "length", T, "construction", 0, RO),
  ],
  roof: [
    P("baseLevel", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0), P("slope", "angle", I, "dimensions", 30, { ge: 0, lt: 90 }),
    P("roomBounding", "yesno", I, "constraints", true),
    P("area", "area", I, "dimensions", 0, RO), P("volume", "volume", I, "dimensions", 0, RO),
    P("thickness", "length", T, "construction", 0, RO), P("fireRating", "text", T, "identity", ""),
  ],
  "door.single": [
    P("level", "level", I, "constraints", null, RO), P("sillHeight", "length", I, "constraints", 0, F), P("headHeight", "length", I, "constraints", 0, RO),
    P("flipFacing", "yesno", I, "construction", false), P("flipHand", "yesno", I, "construction", false),
    P("width", "length", T, "dimensions", 90, PF), P("height", "length", T, "dimensions", 210, PF),
    P("frameWidth", "length", T, "dimensions", 5, NF), P("frameDepth", "length", T, "dimensions", 10, NF),
    P("material", "material", T, "materials", null), P("fireRating", "text", T, "identity", ""), P("accessible", "yesno", T, "other", false),
  ],
  window: [
    P("level", "level", I, "constraints", null, RO), P("sillHeight", "length", I, "constraints", 90, F), P("headHeight", "length", I, "constraints", 0, RO),
    P("flipFacing", "yesno", I, "construction", false),
    P("width", "length", T, "dimensions", 100, PF), P("height", "length", T, "dimensions", 150, PF),
    P("frameWidth", "length", T, "dimensions", 5, NF), P("frameDepth", "length", T, "dimensions", 7, NF),
    P("glassMaterial", "material", T, "materials", null), P("frameMaterial", "material", T, "materials", null), P("fireRating", "text", T, "identity", ""),
  ],
  "opening.wall": [P("width", "length", I, "dimensions", 90, POS), P("height", "length", I, "dimensions", 210, POS), P("sillHeight", "length", I, "constraints", 0)],
  "opening.shaft": [
    P("baseConstraint", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0),
    P("topConstraint", "level", I, "constraints", null), P("topOffset", "length", I, "constraints", 0),
  ],
  "column.rect": [
    P("baseLevel", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0),
    P("topLevel", "level", I, "constraints", null), P("topOffset", "length", I, "constraints", 0),
    P("rotation", "angle", I, "constraints", 0), P("movesWithGrids", "yesno", I, "constraints", true), P("roomBounding", "yesno", I, "constraints", true),
    P("width", "length", T, "dimensions", 30, PF), P("depth", "length", T, "dimensions", 30, PF), P("material", "material", T, "materials", null),
  ],
  component: [
    P("level", "level", I, "constraints", null), P("offset", "length", I, "constraints", 0), P("rotation", "angle", I, "constraints", 0),
    P("width", "length", T, "dimensions", 100, PF), P("depth", "length", T, "dimensions", 60, PF), P("height", "length", T, "dimensions", 75, PF),
    P("material", "material", T, "materials", null),
  ],
  "stair.straight": [
    P("baseLevel", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0),
    P("topLevel", "level", I, "constraints", null), P("topOffset", "length", I, "constraints", 0),
    P("width", "length", I, "dimensions", 120, POS), P("desiredRisers", "integer", I, "dimensions", null, { nullable: true, ge: 1 }),
    P("actualRiserHeight", "length", I, "dimensions", 0, RO), P("actualTreadDepth", "length", I, "dimensions", 28, POS),
    P("height", "length", I, "dimensions", 0, RO), P("landingAfter", "integer", I, "dimensions", 0, NONNEG),
    P("maxRiserHeight", "length", T, "construction", 18, POS), P("minTreadDepth", "length", T, "construction", 28, POS), P("material", "material", T, "materials", null),
  ],
  "ramp.straight": [
    P("baseLevel", "level", I, "constraints", null), P("baseOffset", "length", I, "constraints", 0),
    P("topLevel", "level", I, "constraints", null), P("topOffset", "length", I, "constraints", 0),
    P("width", "length", I, "dimensions", 120, POS), P("slope", "number", I, "dimensions", 0, RO), P("length", "length", I, "dimensions", 0, RO),
    P("maxSlopeInverse", "number", T, "construction", 12, POS), P("maxInclineLength", "length", T, "construction", 75, POS),
    P("thickness", "length", T, "construction", 15, POS), P("material", "material", T, "materials", null),
  ],
  "railing.simple": [
    P("level", "level", I, "constraints", null), P("offset", "length", I, "constraints", 0),
    P("railingHeight", "length", T, "dimensions", 100, POS), P("balusterSpacing", "length", T, "dimensions", 12, POS),
    P("railDiameter", "length", T, "dimensions", 5, POS), P("material", "material", T, "materials", null),
  ],
  room: [
    P("level", "level", I, "constraints", null, RO), P("upperLimit", "level", I, "constraints", null), P("limitOffset", "length", I, "constraints", 0),
    P("baseOffset", "length", I, "constraints", 0), P("name", "text", I, "identity", ""), P("number", "text", I, "identity", ""), P("tag", "yesno", I, "identity", true),
    P("area", "area", I, "dimensions", 0, RO), P("perimeter", "length", I, "dimensions", 0, RO),
    P("unboundedHeight", "length", I, "dimensions", 0, RO), P("volume", "volume", I, "dimensions", 0, RO), P("enclosed", "yesno", I, "dimensions", false, RO),
  ],
  separation: [P("level", "level", I, "constraints", null)],
  level: [
    P("name", "text", I, "identity", ""), P("elevation", "length", I, "constraints", 0), P("buildingStory", "yesno", I, "constraints", true),
    P("makePlan", "yesno", I, "other", true), P("computationHeight", "length", I, "constraints", 0, NONNEG),
  ],
  grid: [P("name", "text", I, "identity", ""), P("bubbleStart", "yesno", I, "other", false), P("bubbleEnd", "yesno", I, "other", true)],
};
CATALOGUE["window.fixed"] = CATALOGUE.window; CATALOGUE["window.casement"] = CATALOGUE.window;
CATALOGUE["component.box"] = CATALOGUE.component; CATALOGUE["component.table"] = CATALOGUE.component;
delete CATALOGUE.window; delete CATALOGUE.component;
// (identity parameters on everything but levels and grids, which have their own name)
for (const k of Object.keys(CATALOGUE)) if (k !== "level" && k !== "grid") CATALOGUE[k] = [...CATALOGUE[k], ...identity()];

export const TEMPLATES = Object.keys(CATALOGUE);
// the built-in definitions of a template (fresh copies)
export function defsFor(template) {
  const list = CATALOGUE[template];
  if (!list) throw new Error("unknown template " + template);
  return list.map(d => ({ ...d, ...(d.options ? { options: d.options.slice() } : {}) }));
}
// every built-in key of every template (for the i18n test)
export const builtinKeys = () => [...new Set(Object.values(CATALOGUE).flat().map(d => d.key))];
// the templates whose types carry layers
export const LAYERED = new Set(["wall", "floor", "ceiling", "roof"]);

// is v a value a parameter of this definition may hold? (material and level ids are checked by the model)
export function validValue(def, v) {
  if (v === null) return !!def.nullable || def.kind === "material" || (def.kind === "level" && !!def.nullable);
  switch (def.kind) {
    case "length": case "area": case "volume": case "angle": case "number": return typeof v === "number" && Number.isFinite(v);
    case "integer": return Number.isInteger(v);
    case "yesno": return typeof v === "boolean";
    case "text": return typeof v === "string";
    case "material": case "level": return typeof v === "string" && v.length > 0;
    case "choice": return (def.options || []).includes(v);
  }
  return false;
}

// is v inside the definition's range (when it has one)? true for values that are not numbers
export function inRange(def, v) {
  if (typeof v !== "number") return true;
  return !(def.gt !== undefined && !(v > def.gt) || def.ge !== undefined && !(v >= def.ge) || def.lt !== undefined && !(v < def.lt));
}
// the range as text for a message: "> 0", "≥ 0, < 90"
export const rangeText = (def) => [def.gt !== undefined ? "> " + def.gt : null, def.ge !== undefined ? "≥ " + def.ge : null, def.lt !== undefined ? "< " + def.lt : null].filter(Boolean).join(", ");

// ---------- display and input ----------
// v (stored) -> text in the project's unit and the language (lengths "4,5", areas "12,3 m²")
export function formatValue(def, v, { unit = "m", lang = "tr", digits, nameOf = (x) => x, word = (k) => k } = {}) {
  if (v === null || v === undefined) return "";
  const dec = (x, d) => { const s = String(Math.round(x * 10 ** d) / 10 ** d || 0); return lang === "tr" ? s.replace(".", ",") : s; };
  switch (def.kind) {
    case "length": return show(v, unit, lang, digits);
    case "area": return dec(v / 1e4, digits ?? 2) + " m²";
    case "volume": return dec(v / 1e6, digits ?? 2) + " m³";
    case "angle": return dec(v, digits ?? 2) + "°";
    case "number": return dec(v, digits ?? 3);
    case "integer": return String(v);
    case "yesno": return word(v ? "yes" : "no");
    case "text": return v;
    case "material": case "level": return nameOf(v);
    case "choice": return word("choice." + v);
  }
  return String(v);
}
// text typed in a field -> a stored value, or undefined when it cannot be read
export function parseValue(def, text, { unit = "m" } = {}) {
  const t = String(text).trim();
  switch (def.kind) {
    case "length": { const x = parseLength(t, unit); return x == null ? undefined : x; }
    case "area": { const x = parseNumber(t.replace(/\s*m²$/, "")); return x == null ? undefined : x * 1e4; }
    case "volume": { const x = parseNumber(t.replace(/\s*m³$/, "")); return x == null ? undefined : x * 1e6; }
    case "angle": { const x = parseNumber(t.replace(/\s*°$/, "")); return x == null ? undefined : x; }
    case "number": { const x = parseNumber(t); return x == null ? undefined : x; }
    case "integer": { if (t === "" && def.nullable) return null; const x = parseNumber(t); return x != null && Number.isInteger(x) ? x : undefined; }
    case "yesno": return /^(yes|evet|true|1)$/i.test(t) ? true : /^(no|hayır|hayir|false|0)$/i.test(t) ? false : undefined;
    case "text": return String(text);
  }
  return undefined;
}
