// node bim/tests/lesson-a-contract.test.mjs: lessons 02 and 03 (course author A). For each lesson:
// - every bold word of the tutorial and the how-to (both languages, the "In BimApp this is called…" boxes left out) is
//   a word the tool shows (public/app/strings.js in that language), a "Family: Type" name made of two of them, or on
//   the lesson README's list of bold words that are not the tool's (the same rule as lesson-contract.test.mjs);
// - every lesson file has its front matter, with objectives from objectives.json;
// - every help.vendor.com address in the lesson is listed in its sources.md;
// - questions.json: at least 4 questions per objective the lesson names, each with an answer, a one-line why and a
//   source, in both languages, plus at least two scenario questions;
// - expect.json names the lesson.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const { S } = await import("../public/app/strings.js");
const LESSONS = (process.env.LESSONS || "02-openings-ceilings-components,03-roofs-attach").split(",");
const objectives = new Map(JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8")).map(o => [o.id, o]));
const norm = (x) => x.replace(/\s+/g, " ").trim();
const FILES = { en: ["en/1-tutorial.md", "en/2-how-to.md"], tr: ["tr/1-ogretici.md", "tr/2-nasil-yapilir.md"] };
const ALL = { en: ["1-tutorial.md", "2-how-to.md", "3-reference.md", "4-explanation.md", "5-mirror-task.md"], tr: ["1-ogretici.md", "2-nasil-yapilir.md", "3-basvuru.md", "4-aciklama.md", "5-ayna-gorevi.md"] };
const bad = [];
for (const lesson of LESSONS) {
  const L = new URL("../lessons/" + lesson + "/", import.meta.url);
  const read = (f) => readFileSync(new URL(f, L), "utf8");
  const readme = read("README.md");
  const listOf = (lang) => { const m = new RegExp("^- " + lang.toUpperCase() + ": ([\\s\\S]*?)(?=\\n- |\\n\\n)", "m").exec(readme); assert.ok(m, lesson + " README list " + lang); return ", " + norm(m[1]) + ", "; };
  // bold words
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
  // front matter, objectives, help links
  const src = read("sources.md");
  const named = new Set();
  for (const lang of ["tr", "en"]) for (const f of ALL[lang]) {
    const t = read(lang + "/" + f);
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(t); assert.ok(fm, lesson + "/" + lang + "/" + f + " front matter");
    assert.match(fm[1], new RegExp("^lesson: " + lesson + "$", "m"), f + " lesson");
    assert.match(fm[1], new RegExp("^lang: " + lang + "$", "m"), f + " lang");
    assert.match(fm[1], /^minutes: \d+$/m, f + " minutes");
    const ob = /^objectives: \[([^\]]+)\]$/m.exec(fm[1]); assert.ok(ob, f + " objectives");
    for (const id of ob[1].split(",").map(s => s.trim())) { assert.ok(objectives.has(id), f + ": " + id + " in objectives.json"); assert.ok(objectives.get(id).inP1, id + " in P1"); named.add(id); }
    for (const u of t.match(/https:\/\/help\.vendor\.com\/[^\s)>\]]+/g) ?? []) assert.ok(src.includes(u), lesson + "/sources.md lists " + u + " (" + lang + "/" + f + ")");
  }
  // questions
  const q = JSON.parse(read("questions.json"));
  assert.equal(q.lesson, lesson);
  const ids = new Set(), per = new Map();
  for (const x of q.questions) {
    assert.ok(!ids.has(x.id), "unique id " + x.id); ids.add(x.id);
    assert.ok(objectives.has(x.objective), x.id + ": " + x.objective);
    per.set(x.objective, (per.get(x.objective) ?? 0) + 1);
    for (const lang of ["tr", "en"]) {
      assert.ok(x.q[lang] && x.why[lang], x.id + " has " + lang);
      assert.ok(!x.why[lang].includes("\n"), x.id + " why is one line");
      assert.ok(Array.isArray(x.options[lang]) && x.options[lang].length >= 2 && x.options[lang].length === x.options.tr.length, x.id + " options " + lang);
    }
    assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id + " answer");
    for (const one of x.source.split(/;\s*/)) {   // one source, or several separated by "; "
      assert.match(one, /^sources\.md#[A-Z]\d+$|^behaviour-map\.md|^ifc-map\.md/, x.id + " source");
      const row = /^sources\.md#([A-Z]\d+)$/.exec(one); if (row) assert.ok(new RegExp("^\\| " + row[1] + " \\|", "m").test(src), x.id + ": sources.md has row " + row[1]);
    }
  }
  for (const id of named) assert.ok((per.get(id) ?? 0) >= 4, `${lesson}: ${id} has ${per.get(id) ?? 0} questions (at least 4)`);
  assert.ok(q.questions.filter(x => x.kind === "scenario").length >= 2, lesson + ": scenario questions");
  const ex = JSON.parse(read("expect.json")); assert.equal(ex.lesson, lesson);
}
assert.deepEqual(bad, [], "lesson words the tool does not have:\n" + bad.join("\n"));
console.log("lesson-a contract: ok (" + LESSONS.length + " lessons)");
