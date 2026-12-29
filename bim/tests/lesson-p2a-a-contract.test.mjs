// node bim/tests/lesson-p2a-a-contract.test.mjs: lessons 08–10 (P2a, course author A). For each lesson:
// - (the bold words are the tool's own: lesson-p2a-words.test.mjs, for lessons 08–13)
// - every lesson file has its front matter, with objectives from objectives.json; the tutorial names every objective
//   the lesson names;
// - a lesson with expect.json has check.mjs and a passing fixture;
// - questions.json: at least 4 questions per objective the lesson names, each with options, an answer, a one-line why
//   and, where given, a source (a sources.md row while that file is there, or a behaviour-map.md / ifc-map.md section), in both languages,
//   plus at least two scenario questions.
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const LESSONS = (process.env.LESSONS || "08-modify-tools,09-views,10-view-display").split(",");
const objectives = new Map(JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8")).map(o => [o.id, o]));
const ALL = { en: ["1-tutorial.md", "2-how-to.md", "3-reference.md", "4-explanation.md"], tr: ["1-ogretici.md", "2-nasil-yapilir.md", "3-basvuru.md", "4-aciklama.md"] };
for (const lesson of LESSONS) {
  const L = new URL("../lessons/" + lesson + "/", import.meta.url);
  const read = (f) => readFileSync(new URL(f, L), "utf8");
  // front matter, objectives
  const src = existsSync(new URL("sources.md", L)) ? read("sources.md") : null;
  const named = new Set(), part = {};
  for (const lang of ["tr", "en"]) for (const f of ALL[lang]) {
    const t = read(lang + "/" + f);
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(t); assert.ok(fm, lesson + "/" + lang + "/" + f + " front matter");
    assert.match(fm[1], new RegExp("^lesson: " + lesson + "$", "m"), f + " lesson");
    assert.match(fm[1], new RegExp("^lang: " + lang + "$", "m"), f + " lang");
    assert.match(fm[1], /^minutes: \d+$/m, f + " minutes");
    const ob = /^objectives: \[([^\]]+)\]$/m.exec(fm[1]); assert.ok(ob, f + " objectives");
    const ids = ob[1].split(",").map(s => s.trim());
    for (const id of ids) { assert.ok(objectives.has(id), f + ": " + id + " in objectives.json"); named.add(id); }
    part[lang + "/" + f.slice(0, 1)] = { ids, fm: fm[1], text: t };
  }
  for (const lang of ["tr", "en"]) for (const k of ["1"]) assert.deepEqual([...part[lang + "/" + k].ids].sort(), [...named].sort(), `${lesson} ${lang} part ${k} names every objective of the lesson`);
  if (existsSync(new URL("expect.json", L))) {
    const ex = JSON.parse(read("expect.json")); assert.equal(ex.lesson, lesson);
    assert.ok(existsSync(new URL("check.mjs", L)), lesson + " check.mjs");
    assert.ok(readdirSync(new URL("fixtures/", L)).some(f => /pass\.ifc$/.test(f)), lesson + " a passing fixture");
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
    for (const one of String(x.source || "").split(/;\s*/).filter(Boolean)) {
      assert.match(one, /^sources\.md#[A-Z]\d+$|^behaviour-map\.md §\d+$|^ifc-map\.md §\d+$/, x.id + " source");
      const row = /^sources\.md#([A-Z]\d+)$/.exec(one); if (row) assert.ok(src != null, x.id + ": " + one + ", but sources.md is gone (drop the reference)"); if (row) assert.ok(new RegExp("^\\| " + row[1] + " \\|", "m").test(src), x.id + ": sources.md has row " + row[1]);
    }
  }
  for (const id of named) assert.ok((per.get(id) ?? 0) >= 4, `${lesson}: ${id} has ${per.get(id) ?? 0} questions (at least 4)`);
  assert.ok(q.questions.filter(x => x.kind === "scenario").length >= 2, lesson + ": scenario questions");
  const answers = new Set(q.questions.map(x => x.answer)); assert.ok(answers.size > 1, lesson + ": the answers are not all in one position");
  const pos = new Map(); for (const x of q.questions) pos.set(x.answer, (pos.get(x.answer) || 0) + 1);
  assert.ok(Math.max(...pos.values()) <= Math.ceil(q.questions.length * 0.4), lesson + ": no answer position holds more than 40 %");
}
console.log("lesson-p2a-a contract: ok (" + LESSONS.length + " lessons)");
