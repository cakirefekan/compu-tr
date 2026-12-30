// The English terms of the trade in the Turkish interface (bim/lessons/terms.json, through terms-data.js, which
// bim/tests/gen-terms.mjs writes). A term names the strings.js keys under which the tool shows it ("tool.wall",
// "cat.wall", "group.constraints"); the hover hint of a tool and the tooltip of an inspector group's title carry it.
// The English interface already uses these words, so there the hint stays as it was.
//   termOf(key)              the term shown under a strings.js key, or null
//   termHint(key, {ifc})     "İngilizcesi: wall" (with ifc: " · IfcWall"); "" in English or for a key with no term
//   withTerm(title, key, o)  a title with the hint after it ("Duvar (2): … · İngilizcesi: wall")
import { TERMS } from "./terms-data.js";
import { t, lang } from "./i18n.js";

const BY_KEY = new Map();
for (const x of TERMS) for (const k of x.ui) if (!BY_KEY.has(k)) BY_KEY.set(k, x);
export const termOf = (key) => (typeof key === "string" && BY_KEY.get(key)) || null;
export function termHint(key, { ifc = false } = {}) {
  const x = termOf(key);
  if (!x || lang() !== "tr") return "";
  return t("term.hint", { en: x.en }) + (ifc && x.ifc ? " · " + x.ifc.join(", ") : "");
}
export function withTerm(title, key, o) {
  const hint = termHint(key, o);
  return hint ? (title ? title + " · " + hint : hint) : title;
}
