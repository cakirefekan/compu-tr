// The glossary's helpers for the tests (bim/lessons/terms.json): a lesson page's `terms:` list, and where a term is
// first used in a Turkish tutorial. A term's `match` is a regular expression for the start of its Turkish word (case
// ignored); the word runs on over its letters and digits and an apostrophe's suffix ("**Kot**'larını"). Headings,
// code spans and code blocks are not uses. A match that lies inside a longer match of another term of the same list
// is that term's use, not its own ("duvar tipi" is the wall type, not the wall). Inside a **bold** or *italic* span
// the English term goes after the span's end: the tool's bold words stay as the tool writes them.
import { readFileSync } from "node:fs";
export const TERMS = JSON.parse(readFileSync(new URL("../lessons/terms.json", import.meta.url), "utf8"));
export const byId = new Map(TERMS.terms.map(t => [t.id, t]));
export const frontOf = (text) => { const m = /^---\n([\s\S]*?)\n---\n/.exec(text); return m ? m[1] : null; };
export function termsOf(text) {
  const fm = frontOf(text); if (fm === null) return null;
  const m = /^terms:\s*\[(.*)\]\s*$/m.exec(fm); return m ? m[1].split(",").map(s => s.trim()).filter(Boolean) : null;
}
// the body with headings, fenced blocks and code spans blanked (same length, so that offsets stay)
function prose(text) {
  const fm = /^---\n[\s\S]*?\n---\n/.exec(text), start = fm ? fm[0].length : 0;
  let fence = false;
  const lines = text.slice(start).split("\n").map(l => {
    if (/^\s*```/.test(l)) { fence = !fence; return " ".repeat(l.length); }
    if (fence || /^#/.test(l)) return " ".repeat(l.length);
    return l.replace(/`[^`\n]*`/g, s => " ".repeat(s.length));
  });
  return { start, text: " ".repeat(start) + lines.join("\n") };
}
// the spans of **bold** and *italic* in the paragraph around i (a span may run over a line break): [from, to) with to
// after the closing marks
function spanAt(text, i) {
  const ps = Math.max(0, text.lastIndexOf("\n\n", i)), pe = text.indexOf("\n\n", i) < 0 ? text.length : text.indexOf("\n\n", i), para = text.slice(ps, pe);
  for (const re of [/\*\*[^*]+?\*\*/g, /(?<!\*)\*(?!\*)[^*\n]+?(?<!\*)\*(?!\*)/g]) for (const m of para.matchAll(re)) {
    const a = ps + m.index, b = a + m[0].length; if (i > a && i < b) return [a, b];
  }
  return null;
}
const SUFFIX = /^['’][\p{L}]+/u;
// {id: {at, end}} for the terms of `ids`: at is where the Turkish word starts, end where its English term goes
export function firstUses(text, ids) {
  const { text: p } = prose(text), hits = [];
  for (const id of ids) {
    const t = byId.get(id); if (!t) continue;
    const re = new RegExp("(?<![\\p{L}\\p{N}])(?:" + t.match + ")[\\p{L}\\p{N}]*", "giu");
    for (const m of p.matchAll(re)) hits.push({ id, at: m.index, to: m.index + m[0].length });
  }
  const out = {};
  for (const h of hits.sort((a, b) => a.at - b.at)) {
    if (out[h.id]) continue;
    if (hits.some(o => o.id !== h.id && o.at <= h.at && o.to >= h.to && o.to - o.at > h.to - h.at)) continue;
    let end = h.to; const s = SUFFIX.exec(text.slice(end)); if (s) end += s[0].length;
    const sp = spanAt(text, h.at); if (sp && sp[1] > end - 1) { end = sp[1]; const s2 = SUFFIX.exec(text.slice(end)); if (s2) end += s2[0].length; }
    out[h.id] = { at: h.at, end };
  }
  return out;
}
export const mark = (t) => " (*" + t.en + "*)";
