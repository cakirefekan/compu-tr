// node bim/tests/lesson-p2b-lessons.test.mjs: P2b's lesson bar (bim/docs/p2b-spec.md §9) for lesson 14 (K18.a, K18.b)
// and the capstone (lesson 15):
// - lesson 14: the four Diataxis parts in both languages, kinds kept apart, the same objectives in TR and EN;
// - lesson 14's questions: unique ids, both languages, answers in range and spread (no position over 40 %), at least
//   four per objective, a scenario, a source where one is given (a row of sources.md while that file is there), a map
//   that is a section of behaviour-map.md;
// - the capstone: whatever parts it has exist in both languages and name the same, known objectives;
// - lesson 14's bold words are the tool's (lesson-p2a-words.test.mjs takes 14-sheets).
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { test, done } from "./lib.mjs";
const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const PARTS = [["1-tutorial", "1-ogretici", "tutorial"], ["2-how-to", "2-nasil-yapilir", "how-to"], ["3-reference", "3-basvuru", "reference"], ["4-explanation", "4-aciklama", "explanation"]];
const front = (text, file) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(text); assert.ok(m, file + ": front matter");
  const o = {}; for (const line of m[1].split("\n")) { const k = /^(\w+):\s*(.*)$/.exec(line); if (k) o[k[1]] = k[2]; }
  const list = (s) => (s && /^\[.*\]$/.test(s) ? s.slice(1, -1).split(",").map(x => x.trim()).filter(Boolean) : s ? [s] : []);
  return { ...o, objectives: list(o.objectives), export: list(o.export), check: list(o.check) };
};
const objectives = new Set(JSON.parse(read("../docs/objectives.json")).map(o => o.id));
const bmap = read("../docs/behaviour-map.md");
const L = "14-sheets", C = "15-capstone";

test("lesson 14: parts in both languages, kinds apart, the same objectives", () => {
  for (const [en, tr, kind] of PARTS) {
    const fe = `../lessons/${L}/en/${en}.md`, ft = `../lessons/${L}/tr/${tr}.md`;
    assert.ok(existsSync(here(fe)) && existsSync(here(ft)), `${en} and ${tr}`);
    const a = front(read(fe), fe), b = front(read(ft), ft);
    assert.equal(a.kind, kind); assert.equal(b.kind, kind); assert.equal(a.lesson, L); assert.equal(b.lesson, L); assert.equal(a.lang, "en"); assert.equal(b.lang, "tr");
    assert.deepEqual([...a.objectives].sort(), ["K18.a", "K18.b"], fe); assert.deepEqual([...b.objectives].sort(), ["K18.a", "K18.b"], ft);
    if (kind === "tutorial") assert.equal(a.tool, "bim.compu.tr");
  }
});

test("lesson 14: questions", () => {
  const q = JSON.parse(read(`../lessons/${L}/questions.json`)), src = existsSync(here(`../lessons/${L}/sources.md`)) ? read(`../lessons/${L}/sources.md`) : null, count = {}, per = new Map(), ids = new Set();
  assert.equal(q.lesson, L); assert.ok(q.note.tr && q.note.en);
  for (const x of q.questions) {
    assert.ok(!ids.has(x.id)); ids.add(x.id); assert.match(x.id, /^L14-\d\d$/);
    assert.ok(objectives.has(x.objective), x.id);
    for (const lang of ["tr", "en"]) { assert.ok(x.q[lang] && x.why[lang], x.id + " " + lang); assert.equal(x.options[lang].length, x.options.tr.length); }
    assert.ok(x.options.tr.length >= 3); assert.notEqual(x.q.tr, x.q.en);
    assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id);
    for (const one of String(x.source || "").split(/;\s*/).filter(Boolean)) { const m = /^sources\.md#(A\d+)$/.exec(one); assert.ok(m, x.id + " source"); assert.ok(src != null, x.id + ": " + one + ", but sources.md is gone (drop the reference)"); assert.match(src, new RegExp("^\\| " + m[1] + " \\|", "m"), x.id); }
    const s = /^behaviour-map\.md §(\d+)$/.exec(x.map); assert.ok(s, x.id + " map"); assert.match(bmap, new RegExp("^## " + s[1] + "\\.", "m"), x.id);
    assert.ok(Number(s[1]) >= 25 && Number(s[1]) <= 33, x.id + ": a P2b section of the map");
    if (!x.topic) count[x.objective] = (count[x.objective] || 0) + 1; per.set(x.answer, (per.get(x.answer) || 0) + 1);
  }
  assert.ok(count["K18.a"] >= 4 && count["K18.b"] >= 4, JSON.stringify(count));
  // (questions on the plan's P2b row beyond K18.a and K18.b carry a topic and are not counted for the objective)
  const untagged = (o) => q.questions.filter(x => x.objective === o && !x.topic).length;
  assert.ok(untagged("K18.a") >= 4 && untagged("K18.b") >= 4, "untagged per objective");
  assert.ok(q.questions.filter(x => x.scenario).length >= 2, "scenarios");
  assert.ok(Math.max(...per.values()) <= Math.ceil(q.questions.length * 0.4), "no answer position over 40 %: " + JSON.stringify([...per]));
});

test("the capstone: its parts in both languages, the same known objectives", () => {
  for (const f of readdirSync(here(`../lessons/${C}/en/`)).filter(f => f.endsWith(".md"))) {
    // the TR part has the same number (1-tutorial.md and 1-ogretici.md)
    const en = f.slice(0, -3), tr = readdirSync(here(`../lessons/${C}/tr/`)).find(t => t.startsWith(f.slice(0, 2)))?.slice(0, -3);
    assert.ok(tr && existsSync(here(`../lessons/${C}/tr/${tr}.md`)), `${C}: ${f} has its TR part`);
    const a = front(read(`../lessons/${C}/en/${en}.md`), f), b = front(read(`../lessons/${C}/tr/${tr}.md`), tr);
    assert.equal(a.lesson, C); assert.equal(b.lesson, C);
    assert.deepEqual([...a.objectives].sort(), [...b.objectives].sort(), `${C}/${f}: TR and EN name the same objectives`);
    for (const id of a.objectives) assert.ok(objectives.has(id), id);
  }
});

test("lesson 14 uses the tool's own words (the words test takes it)", () => {
  const r = read(`../lessons/${L}/README.md`);
  assert.match(r, /^- TR: /m); assert.match(r, /^- EN: /m); assert.doesNotMatch(r, /^- spec, (TR|EN): /m, "no words waiting for the interface");
  assert.match(read("./lesson-p2a-words.test.mjs"), /13-schedules,14-sheets/);
});
done("lesson-p2b-lessons.test.mjs");
