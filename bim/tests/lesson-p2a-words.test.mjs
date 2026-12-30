// node bim/tests/lesson-p2a-words.test.mjs: the P2a lessons (08–13), 14, 16, 17, 18 and 25 name the tool's buttons with the tool's own words.
// Every bold word of a tutorial and a how-to (both languages; notes in boxes, lines that start
// with ">", left out) is one of:
//   - a word the tool shows (public/app/strings.js in that language), or the start of one ("Show crop region" for a
//     string "Show crop region (…)"), or a match of a string with {placeholders};
//   - "Tool ▸ mode": a tool button and one of its modes, both words of the tool;
//   - "Family: Type", both parts words of the tool or on the lesson's list;
//   - on the lesson README's list of words that are not the tool's ("- TR:" / "- EN:": values typed, names the lesson
//     gives, units).
// There is no list of words that "wait for the tool" any more: the P2a interface has landed, so a word the tool does
// not have is an error (review P6 / facts P1, P2).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { S } = await import("../public/app/strings.js");
const LESSONS = (process.env.LESSONS || "08-modify-tools,09-views,10-view-display,11-text-tags,12-dimensions-details,13-schedules,14-sheets,16-openbim-ifc,17-iso-19650,18-capstone-projects,25-portfolio").split(",");
const norm = (x) => x.replace(/\s+/g, " ").trim();
const FILES = { en: ["en/1-tutorial.md", "en/2-how-to.md"], tr: ["tr/1-ogretici.md", "tr/2-nasil-yapilir.md"] };
const bad = [];
for (const lesson of LESSONS) {
  const L = new URL("../lessons/" + lesson + "/", import.meta.url);
  const read = (f) => readFileSync(new URL(f, L), "utf8");
  const readme = read("README.md");
  const listOf = (head) => { const m = new RegExp("^- " + head + ": ([\\s\\S]*?)(?=\\n- |\\n\\n|\\n$)", "m").exec(readme); assert.ok(m, lesson + " README list '- " + head + ":'"); return ", " + norm(m[1]) + ", "; };
  assert.ok(!/^- (TR|EN), spec:/m.test(readme), lesson + ": the README has no list of words waiting for the tool");
  for (const lang of ["tr", "en"]) {
    const vals = Object.values(S[lang]).map(norm), list = listOf(lang.toUpperCase());
    const tmpl = vals.filter(v => v.includes("{")).map(v => new RegExp("^" + v.split(/\{[a-z]+\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+") + "$"));
    const known = (w) => vals.includes(w) || vals.some(v => v.startsWith(w + " (")) || tmpl.some(r => r.test(w));
    const listed = (w) => list.includes(", " + w + ", ");
    const ok = (w) => known(w) || listed(w);
    for (const f of FILES[lang]) {
      const text = read(f).split("\n").filter(l => !l.startsWith(">")).join("\n");
      for (const m of text.matchAll(/\*\*([^*]+)\*\*/g)) {
        const w = norm(m[1]);
        if (ok(w)) continue;
        const mode = w.split(" ▸ ");
        if (mode.length === 2 && known(mode[0]) && known(mode[1])) continue;
        const parts = w.split(": ");
        if (parts.length === 2 && known(parts[0]) && ok(parts[1])) continue;
        bad.push(`${lesson}/${f}: **${w}**`);
      }
    }
  }
}
if (process.env.WORDS_LIST) console.log(bad.join("\n"));
assert.deepEqual(bad, [], "bold words the tool does not have (" + bad.length + "):\n" + bad.join("\n"));
console.log("lesson-p2a-words: ok (" + LESSONS.length + " lessons)");
