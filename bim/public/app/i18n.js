// The interface's languages: Turkish (default) and English. Every string is a key of strings.js.
//   t(key, args, lang)  the text, with {name} places filled from args
//   has(key)            whether the key exists
//   say(text, lang)     a name that may be a key ("type.wall.brick19") in the language, else the text itself
//   label(key, lang)    a built-in parameter's label (strings "param.<key>")
//   lang(), setLang(l)
import { S } from "./strings.js";

export const LANGS = ["tr", "en"];
let current = "tr";
export const lang = () => current;
export function setLang(l) { if (LANGS.includes(l)) current = l; return current; }
export const has = (key) => typeof key === "string" && Object.prototype.hasOwnProperty.call(S.tr, key);
export function t(key, args = {}, l = current) {
  const table = S[l] || S.tr, s = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : key;
  return String(s).replace(/\{(\w+)\}/g, (m, k) => (args[k] === undefined ? m : String(args[k])));
}
export const say = (text, l = current) => (has(text) ? t(text, {}, l) : String(text ?? ""));
export const label = (key, l = current) => t("param." + key, {}, l);
