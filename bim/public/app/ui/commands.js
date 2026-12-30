// Every command of the tool in one list (tasarim.md §2, §6.4): the left rail, the "All tools" sheet and the command
// search read it. A command is
//   {id, group, label: key | () => text, desc?: key, where?: key | () => text, key?: "2" | "Ctrl K" | …, adv?: true,
//    old?: [key | text] (former names the search still finds), tool?: a tools.js id, run(), enabled?: () => bool}
// register(cmd) adds one (or replaces one with the same id); provide(fn) adds a list made when the search opens (the
// open views and sheets). search(q) ranks them: Turkish letters and case folded ("kopya" finds "Kopyala", "dosemе"
// finds "Döşeme"), a word's start before its middle, the description and the former names too.
// The English term of the trade (app/terms.js) is found too, as a description is: "wall" finds Duvar.
//   RAIL[work]: the rail of each work, tool ids or "cmd:<id>"; GROUPS: the sheet's groups in order.
import { t } from "../i18n.js";
import { termOf } from "../terms.js";

export const GROUPS = ["model", "mod", "views", "vset", "not", "list", "sheet", "fam", "file", "help"];
export const WORKS = ["model", "not", "pafta"];
export const RAIL = {
  model: ["select", "wall", "door", "window", "floor", "roof", "room", "section", "dim"],
  not: ["select", "dim", "roomtag", "tag", "text", "leader", "dline", "region"],
  pafta: ["select", "cmd:sheet.new", "cmd:sheet.placeView", "cmd:sheet.placeSchedule", "revcloud", "cmd:sheet.info", "cmd:file.sheetPdf"],
};
const list = [], providers = [];
export function register(c) {
  const i = list.findIndex(x => x.id === c.id);
  if (i >= 0) list[i] = c; else list.push(c);
  return c;
}
export const provide = (fn) => { providers.push(fn); };
export const byId = (id) => list.find(x => x.id === id) || null;
export const commands = () => list;
export const text = (x) => (typeof x === "function" ? x() : x ? t(x) : "");
export const labelOf = (c) => text(c.label);
export const fold = (s) => String(s).toLocaleLowerCase("tr").replace(/i̇/g, "i").replace(/[çğıöşüâîû]/g, ch => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" }[ch]));
export function run(id) {
  const c = typeof id === "string" ? byId(id) : id;
  if (!c || (c.enabled && !c.enabled())) return false;
  c.run(); return true;
}
// the ranked commands for the words typed (every command, in group order, when nothing is typed)
export function search(q, { limit = 80 } = {}) {
  const all = [...list, ...providers.flatMap(fn => fn() || [])];
  const words = fold(q).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return all.filter(c => !c.dynamic).slice(0, limit);
  const scored = [];
  for (const c of all) {
    const name = fold(labelOf(c)), more = fold([text(c.desc), termOf(c.label)?.en || "", ...(c.old || []).map(o => (/^[a-z]+\.[a-zA-Z.]+$/.test(o) ? t(o) : o))].join(" "));
    let score = 0;
    for (const w of words) {
      const at = name.indexOf(w);
      if (at === 0) score += 6; else if (at > 0 && /[\s/(·:-]/.test(name[at - 1])) score += 4; else if (at > 0) score += 2;
      else if (more.includes(w)) score += 1; else { score = 0; break; }
    }
    if (score) scored.push([score + (c.adv ? 0 : 0.5) - (c.dynamic ? 0.25 : 0), c]);
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}
