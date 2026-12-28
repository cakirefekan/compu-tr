// node bim/tests/lesson-p2a-a-contract.test.mjs: lessons 08–10 (P2a, course author A). For each lesson:
// - (the bold words are the tool's own: lesson-p2a-words.test.mjs, for lessons 08–13)
// - every lesson file has its front matter, with objectives from objectives.json; the tutorial and the mirror task
//   name every objective the lesson names; the mirror task says what it exports and how it is checked;
// - a mirror task checked by the checker ("check: auto") has expect.json, check.mjs and a passing fixture; one checked
//   by the student ("check: self") has a self-check list;
// - every help.vendor.com address in the lesson is listed in its sources.md;
// - questions.json: at least 4 questions per objective the lesson names, each with options, an answer, a one-line why
//   and a source (a sources.md row of this lesson, or a behaviour-map.md / ifc-map.md section), in both languages,
//   plus at least two scenario questions.
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const LESSONS = (process.env.LESSONS || "08-modify-tools,09-views,10-view-display").split(",");
const objectives = new Map(JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8")).map(o => [o.id, o]));
const ALL = { en: ["1-tutorial.md", "2-how-to.md", "3-reference.md", "4-explanation.md", "5-mirror-task.md"], tr: ["1-ogretici.md", "2-nasil-yapilir.md", "3-basvuru.md", "4-aciklama.md", "5-ayna-gorevi.md"] };
for (const lesson of LESSONS) {
  const L = new URL("../lessons/" + lesson + "/", import.meta.url);
  const read = (f) => readFileSync(new URL(f, L), "utf8");
  // front matter, objectives, help links
  const src = read("sources.md");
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
    for (const u of t.match(/https:\/\/help\.vendor\.com\/[^\s)>\]]+/g) ?? []) assert.ok(src.includes(u), lesson + "/sources.md lists " + u + " (" + lang + "/" + f + ")");
  }
  for (const lang of ["tr", "en"]) for (const k of ["1", "5"]) assert.deepEqual([...part[lang + "/" + k].ids].sort(), [...named].sort(), `${lesson} ${lang} part ${k} names every objective of the lesson`);
  const mfm = part["en/5"].fm, exp = /^export: (ifc|pdf|txt)$/m.exec(mfm), chk = /^check: (auto|self)$/m.exec(mfm);
  assert.ok(exp && chk, lesson + ": the mirror task says export and check");
  assert.equal(part["tr/5"].fm.match(/^check: .*$/m)?.[0], chk[0], lesson + ": TR and EN mirror tasks are checked the same way");
  if (chk[1] === "auto") {
    const ex = JSON.parse(read("expect.json")); assert.equal(ex.lesson, lesson);
    assert.ok(existsSync(new URL("check.mjs", L)), lesson + " check.mjs");
    assert.ok(readdirSync(new URL("fixtures/", L)).some(f => /pass\.ifc$/.test(f)), lesson + " a passing fixture");
  } else {
    for (const lang of ["tr", "en"]) assert.ok((part[lang + "/5"].text.match(/^- \[ \] /gm) ?? []).length >= 5, lesson + " " + lang + ": a self-check list (at least 5 '- [ ]' items)");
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
    for (const one of x.source.split(/;\s*/)) {
      assert.match(one, /^sources\.md#[A-Z]\d+$|^behaviour-map\.md §\d+$|^ifc-map\.md §\d+$/, x.id + " source");
      const row = /^sources\.md#([A-Z]\d+)$/.exec(one); if (row) assert.ok(new RegExp("^\\| " + row[1] + " \\|", "m").test(src), x.id + ": sources.md has row " + row[1]);
    }
  }
  for (const id of named) assert.ok((per.get(id) ?? 0) >= 4, `${lesson}: ${id} has ${per.get(id) ?? 0} questions (at least 4)`);
  assert.ok(q.questions.filter(x => x.kind === "scenario").length >= 2, lesson + ": scenario questions");
  const answers = new Set(q.questions.map(x => x.answer)); assert.ok(answers.size > 1, lesson + ": the answers are not all in one position");
  const pos = new Map(); for (const x of q.questions) pos.set(x.answer, (pos.get(x.answer) || 0) + 1);
  assert.ok(Math.max(...pos.values()) <= Math.ceil(q.questions.length * 0.4), lesson + ": no answer position holds more than 40 %");
}
console.log("lesson-p2a-a contract: ok (" + LESSONS.length + " lessons)");
