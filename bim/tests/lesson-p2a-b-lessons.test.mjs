// node bim/tests/lesson-p2a-b-lessons.test.mjs: P2a's done bar for author B's lessons 11, 12 and 13 (objectives
// K13.a–K17; bim/docs/p2a-spec.md §9 and bim/lessons/README.md):
// - every one of the 17 objectives has a tutorial whose front matter names it, and at least four questions tied to it;
//   TR and EN of each part name the same objectives; the four Diataxis parts exist in both languages;
// - questions: unique ids, both languages, an answer in range, answers spread, a scenario, a source where one is given
//   (a row of the lesson's sources.md while that file is there), a map that is a section of behaviour-map.md;
// - brand: the tool's own files these lessons added name no other program.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test, done } from "./lib.mjs";
import { names } from "./brand-words.mjs";

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const LESSONS = ["11-text-tags", "12-dimensions-details", "13-schedules"];
const OBJ = ["K13.a", "K13.b", "K13.c", "K13.d", "K13.e", "K14.a", "K14.b", "K14.c", "K14.d", "K15.a", "K15.b", "K15.c", "K15.d", "K16.a", "K16.b", "K16.c", "K17"];
const PARTS = [["1-tutorial", "1-ogretici", "tutorial"], ["2-how-to", "2-nasil-yapilir", "how-to"], ["3-reference", "3-basvuru", "reference"], ["4-explanation", "4-aciklama", "explanation"]];
const front = (text, file) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(text); assert.ok(m, file + ": front matter");
  const o = {}; for (const line of m[1].split("\n")) { const k = /^(\w+):\s*(.*)$/.exec(line); if (k) o[k[1]] = k[2]; }
  const list = (s) => (s && /^\[.*\]$/.test(s) ? s.slice(1, -1).split(",").map(x => x.trim()).filter(Boolean) : s ? [s] : []);
  return { ...o, objectives: list(o.objectives), export: list(o.export), check: list(o.check) };
};
const objectives = new Set(JSON.parse(read("../docs/objectives.json")).map(o => o.id));
const bmap = read("../docs/behaviour-map.md"), imap = read("../docs/ifc-map.md");

test("objectives are known ids", () => { for (const id of OBJ) assert.ok(objectives.has(id), id); });

const has = { tutorial: new Set() }, count = {};
test("parts: both languages, same objectives, kinds kept apart", () => {
  for (const L of LESSONS) for (const [en, tr, kind] of PARTS) {
    const fe = `../lessons/${L}/en/${en}.md`, ft = `../lessons/${L}/tr/${tr}.md`;
    assert.ok(existsSync(here(fe)) && existsSync(here(ft)), `${L}: ${en} and ${tr}`);
    const a = front(read(fe), fe), b = front(read(ft), ft);
    assert.equal(a.kind, kind, fe); assert.equal(b.kind, kind, ft); assert.equal(a.lesson, L); assert.equal(b.lesson, L);
    assert.equal(a.lang, "en"); assert.equal(b.lang, "tr");
    assert.deepEqual([...b.objectives].sort(), [...a.objectives].sort(), `${L}/${en}: TR and EN name the same objectives`);
    for (const id of a.objectives) assert.ok(objectives.has(id), `${fe}: ${id}`);
    if (kind === "tutorial") { assert.equal(a.tool, "bim.compu.tr"); a.objectives.forEach(id => has.tutorial.add(id)); }
  }
});

test("questions: at least 4 per objective, sourced, both languages", () => {
  for (const L of LESSONS) {
    const q = JSON.parse(read(`../lessons/${L}/questions.json`)), src = existsSync(here(`../lessons/${L}/sources.md`)) ? read(`../lessons/${L}/sources.md`) : null;
    assert.equal(q.lesson, L); assert.ok(q.note.tr && q.note.en);
    const ids = new Set();
    for (const x of q.questions) {
      assert.ok(!ids.has(x.id), "unique " + x.id); ids.add(x.id); assert.match(x.id, new RegExp("^L" + L.slice(0, 2) + "-\\d\\d$"));
      assert.ok(objectives.has(x.objective), x.id);
      for (const lang of ["tr", "en"]) { assert.ok(x.q[lang] && x.why[lang], x.id + " " + lang); assert.equal(x.options[lang].length, x.options.tr.length); }
      assert.ok(x.options.tr.length >= 3, x.id); assert.notEqual(x.q.tr, x.q.en, x.id + " translated");
      assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id + " answer");
      if (x.source) {
        const m = /^sources\.md#([AC]\d+)$/.exec(x.source); assert.ok(m, x.id + " source " + x.source);
        assert.ok(src != null, `${x.id}: ${x.source}, but sources.md is gone (drop the reference)`);
        assert.match(src, new RegExp("^\\| " + m[1] + " \\|", "m"), `${x.id}: sources.md has row ${m[1]}`);
      }
      const s = /^behaviour-map\.md §(\d+)$/.exec(x.map); assert.ok(s, x.id + " map"); assert.match(bmap, new RegExp("^## " + s[1] + "\\.", "m"), x.id + " map section");
      count[x.objective] = (count[x.objective] || 0) + 1;
    }
    assert.ok(q.questions.some(x => x.scenario), L + " has scenario questions");
    assert.ok(new Set(q.questions.map(x => x.answer)).size >= 3, L + " answers spread");
    // (facts review P10: no position holds more than 40 % of the answers, so the key cannot be guessed by position)
    const per = new Map(); for (const x of q.questions) per.set(x.answer, (per.get(x.answer) || 0) + 1);
    assert.ok(Math.max(...per.values()) <= Math.ceil(q.questions.length * 0.4), L + " no answer position holds more than 40 %: " + JSON.stringify([...per]));
  }
});

test("the done bar: tutorial and 4 questions for each objective", () => {
  const problems = [];
  for (const id of OBJ) {
    if (!has.tutorial.has(id)) problems.push(id + ": no tutorial");
    if ((count[id] || 0) < 4) problems.push(`${id}: ${count[id] || 0} questions`);
  }
  assert.deepEqual(problems, []);
});

test("the tool's files of these lessons name no other program", () => {
  for (const f of ["../public/app/check/checks-p2a-b.js"]) assert.ok(!names(read(f)), f);
});
done("lesson-p2a-b-lessons.test.mjs");
