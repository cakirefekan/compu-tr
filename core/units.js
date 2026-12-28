// compu.tr core: units. Inside the tool every length is in centimetres; the reader sees and types
// them in the scene's unit (m, cm or mm), and may name another one: "4,5 m", "450cm", "4500 mm".
export const UNITS = { mm: 0.1, cm: 1, m: 100 };
export const unitOf = (u) => (u in UNITS ? u : "cm");
// the grid steps offered, in the unit itself, and the default one
export const STEPS = { mm: [1, 2, 5, 10, 50, 100], cm: [0.1, 0.25, 0.5, 1, 2, 5, 10], m: [0.01, 0.05, 0.1, 0.25, 0.5, 1] };
export const DEFAULT_STEP = { mm: 1, cm: 0.5, m: 0.1 };
const DIGITS = { mm: 1, cm: 2, m: 3 };

// cm -> the unit's number, rounded for reading ("2,8" in Turkish)
export function show(cm, unit, ui, digits) {
  const u = unitOf(unit), k = 10 ** (digits ?? DIGITS[u]);
  const s = String(Math.round((cm / UNITS[u]) * k) / k || 0);
  return ui === "tr" ? s.replace(".", ",") : s;
}
export const inUnit = (cm, unit) => cm / UNITS[unitOf(unit)];
export const toCm = (x, unit) => x * UNITS[unitOf(unit)];

// "4,5", "-0.3", "4.5m", "450 cm", "4500mm" -> cm (a bare number is in the unit), or null
const ONE = /^\s*([-+]?\d*(?:[.,]\d+)?|[-+]?\d+[.,]?)\s*(mm|cm|m)?\s*$/i;
export function parseLength(text, unit) {
  const m = ONE.exec(String(text));
  if (!m || !m[1] || m[1] === "-" || m[1] === "+") return null;
  const x = Number(m[1].replace(",", "."));
  return Number.isFinite(x) ? x * UNITS[(m[2] || unitOf(unit)).toLowerCase()] : null;
}
// several values: "4; 3", "4 3", "4m, 3m", "3, 0, 0" (commas between three numbers), "1,5; 2"
export function splitValues(text) {
  const t = String(text).trim();
  if (t.includes(";")) return t.split(/\s*;\s*/).filter(Boolean);
  if (/\s/.test(t)) return t.split(/\s*,\s*|\s+/).filter(Boolean);
  const parts = t.split(",");
  return parts.length === 2 ? [parts.join(".")] : parts.filter(Boolean);
}
export function parseLengths(text, unit) {
  const out = splitValues(text).map(p => parseLength(p, unit));
  return out.every(x => x != null) ? out : null;
}
// English counts of one: "1 objects were left out" -> "1 object was left out" (a Turkish count takes no plural)
const NOUNS = "object|sheet|rule|storey|row|riser|warning|failure|surface|issue|thing|column|face|edge|point|wall|opening|line|twin|hole|grid line|(?:categor)ie|(?:cop)ie";
const PLURAL = new RegExp(`(^|[^\\d.,])1 ((?:open|hidden|needless|concave|guide|blocking) )?(${NOUNS})s\\b`, "g"), VERB = { were: "was", are: "is", stay: "stays", change: "changes" };
export function one(text) {
  let hit = false; const t = String(text).replace(PLURAL, (_, a, b, n) => { hit = true; return `${a}1 ${b || ""}${n.replace(/ie$/, "y")}`; });
  return hit ? t.replace(/^([^:]*?\b1 [^.;:]*?) (were|are|stay|change)\b/, (_, a, v) => a + " " + VERB[v]).replace("they are open", "it is open") : t;
}
export const parseNumber = (text) => { const x = Number(String(text).trim().replace(",", ".")); return Number.isFinite(x) ? x : null; };
