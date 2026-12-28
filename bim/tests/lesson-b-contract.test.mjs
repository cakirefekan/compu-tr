// node bim/tests/lesson-b-contract.test.mjs: lessons 05, 06 and 07 use the tool's real words. Every bold word of a
// lesson's tutorial and how-to (both languages; the "In BimApp this is called…" boxes, which start with ">", left out)
// is a text of bim/public/app/strings.js in that language, a "Family: Type" name made of two of them, or on that
// lesson's README list of bold words that are not the tool's (names the student types, values, emphasis). The same
// rule as lesson-contract.test.mjs for lesson 01.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { S } = await import("../public/app/strings.js");
const LESSONS = ["05-columns-edit", "06-stairs-ramps-railings", "07-rooms-materials"];
const FILES = { en: ["en/1-tutorial.md", "en/2-how-to.md"], tr: ["tr/1-ogretici.md", "tr/2-nasil-yapilir.md"] };
const norm = (x) => x.replace(/\s+/g, " ").trim();
const bad = [];
for (const lesson of LESSONS) {
  const L = new URL(`../lessons/${lesson}/`, import.meta.url), read = (f) => readFileSync(new URL(f, L), "utf8");
  const readme = read("README.md");
  const listOf = (lang) => { const m = new RegExp("^- " + lang.toUpperCase() + ": ([\\s\\S]*?)(?=\\n- |\\n\\n)", "m").exec(readme); assert.ok(m, lesson + " README list " + lang); return ", " + norm(m[1]) + ", "; };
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
        bad.push(`${lesson}/${f}: **${w}**`);
      }
    }
  }
}
assert.deepEqual(bad, [], "lesson words the tool does not have:\n" + bad.join("\n"));
console.log("lesson-b-contract: ok (" + LESSONS.length + " lessons)");
