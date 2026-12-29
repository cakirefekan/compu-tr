// node bim/tests/lesson-contract.test.mjs: every bold word of lesson 01's tutorial and how-to (both languages; the
// notes in boxes, lines that start with ">", left out) is a word the tool shows (public/app/strings.js in that language), a
// "Family: Type" name made of two of them, or on the lesson README's list of bold words that are not the tool's.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { S } = await import("../public/app/strings.js");
const L = new URL("../lessons/01-levels-types/", import.meta.url);
const read = (f) => readFileSync(new URL(f, L), "utf8");
const norm = (x) => x.replace(/\s+/g, " ").trim();
const readme = read("README.md");
// the README's list for a language, comma separated (an entry may hold a comma of its own: matched as text)
const listOf = (lang) => { const m = new RegExp("^- " + lang.toUpperCase() + ": ([\\s\\S]*?)(?=\\n- |\\n\\n)", "m").exec(readme); assert.ok(m, "README list " + lang); return ", " + norm(m[1]) + ", "; };
const FILES = { en: ["en/1-tutorial.md", "en/2-how-to.md"], tr: ["tr/1-ogretici.md", "tr/2-nasil-yapilir.md"] };
const bad = [];
for (const lang of ["tr", "en"]) {
  const vals = Object.values(S[lang]).map(norm), list = listOf(lang), listed = (w) => list.includes(", " + w + ", ");
  const tmpl = vals.filter(v => v.includes("{")).map(v => new RegExp("^" + v.split(/\{[a-z]+\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+") + "$"));
  const known = (w) => vals.includes(w) || vals.some(v => v.startsWith(w + " (")) || tmpl.some(r => r.test(w));
  for (const f of FILES[lang]) {
    const text = read(f).split("\n").filter(l => !l.startsWith(">")).join("\n");
    for (const m of text.matchAll(/\*\*([^*]+)\*\*/g)) {
      const w = norm(m[1]);
      if (known(w) || listed(w)) continue;
      const parts = w.split(": ");
      if (parts.length === 2 && known(parts[0]) && (known(parts[1]) || listed(parts[1]))) continue;
      bad.push(`${f}: **${w}**`);
    }
  }
}
assert.deepEqual(bad, [], "lesson words the tool does not have:\n" + bad.join("\n"));
console.log("lesson contract: ok");
