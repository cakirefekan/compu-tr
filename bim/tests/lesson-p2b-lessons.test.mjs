// node bim/tests/lesson-p2b-lessons.test.mjs: P2b's lesson bar (bim/docs/p2b-spec.md §9) for lesson 14 (3.6.a, 3.6.b)
// and the capstone (lesson 15):
// - lesson 14: all five parts in both languages, kinds kept apart, the same objectives in TR and EN; its mirror task
//   names its exports and checks; an auto check names checks-p2b.js and lists what it looks at; a self-check list;
// - lesson 14's questions: unique ids, both languages, answers in range and spread (no position over 40 %), at least
//   four per objective, a scenario, a source that is a row of sources.md, a map that is a section of behaviour-map.md;
// - sources: every help.vendor.com link of the lesson is a row of its sources.md, quotes under 15 words, the
//   objectives PDF listed, 2026 cloudhelp pages only;
// - the capstone: a mirror task in both languages naming the same objectives, three exports checked automatically,
//   its steps naming the lessons they come from (each of them exists), no Vendor link without a row, the objectives
//   PDF listed; a self-check list;
// - lesson 14's bold words are the tool's (lesson-p2a-words.test.mjs takes 14-sheets).
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test, done } from "./lib.mjs";
const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const PARTS = [["1-tutorial", "1-ogretici", "tutorial"], ["2-how-to", "2-nasil-yapilir", "how-to"], ["3-reference", "3-basvuru", "reference"], ["4-explanation", "4-aciklama", "explanation"], ["5-mirror-task", "5-ayna-gorevi", "mirror-task"]];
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
    assert.deepEqual([...a.objectives].sort(), ["3.6.a", "3.6.b"], fe); assert.deepEqual([...b.objectives].sort(), ["3.6.a", "3.6.b"], ft);
    if (kind === "tutorial") assert.equal(a.tool, "bim.compu.tr");
    if (kind === "mirror-task") for (const [f, t, file] of [[a, read(fe), fe], [b, read(ft), ft]]) {
      assert.deepEqual(f.export, ["txt", "pdf"]); assert.deepEqual(f.check, ["auto", "auto"]); assert.match(f.checker, /checks-p2b\.js/);
      assert.match(t, file === fe ? /^## What the checker looks at/m : /^## Denetleyicinin baktıkları/m, file);
      assert.match(t, file === fe ? /^## Self-check list/m : /^## .*öz denetim listesi/m, file);
    }
  }
});

test("lesson 14: questions", () => {
  const q = JSON.parse(read(`../lessons/${L}/questions.json`)), src = read(`../lessons/${L}/sources.md`), count = {}, per = new Map(), ids = new Set();
  assert.equal(q.lesson, L); assert.ok(q.note.tr && q.note.en);
  for (const x of q.questions) {
    assert.ok(!ids.has(x.id)); ids.add(x.id); assert.match(x.id, /^L14-\d\d$/);
    assert.ok(objectives.has(x.objective), x.id);
    for (const lang of ["tr", "en"]) { assert.ok(x.q[lang] && x.why[lang], x.id + " " + lang); assert.equal(x.options[lang].length, x.options.tr.length); }
    assert.ok(x.options.tr.length >= 3); assert.notEqual(x.q.tr, x.q.en);
    assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id);
    for (const one of x.source.split(/;\s*/)) { const m = /^sources\.md#(A\d+)$/.exec(one); assert.ok(m, x.id + " source"); assert.match(src, new RegExp("^\\| " + m[1] + " \\|", "m"), x.id); }
    const s = /^behaviour-map\.md §(\d+)$/.exec(x.map); assert.ok(s, x.id + " map"); assert.match(bmap, new RegExp("^## " + s[1] + "\\.", "m"), x.id);
    assert.ok(Number(s[1]) >= 25 && Number(s[1]) <= 33, x.id + ": a P2b section of the map");
    if (!x.topic) count[x.objective] = (count[x.objective] || 0) + 1; per.set(x.answer, (per.get(x.answer) || 0) + 1);
  }
  assert.ok(count["3.6.a"] >= 4 && count["3.6.b"] >= 4, JSON.stringify(count));
  // (questions on the plan's P2b row beyond 3.6.a and 3.6.b carry a topic and are not counted for the objective)
  const untagged = (o) => q.questions.filter(x => x.objective === o && !x.topic).length;
  assert.ok(untagged("3.6.a") >= 4 && untagged("3.6.b") >= 4, "untagged per objective");
  assert.ok(q.questions.filter(x => x.scenario).length >= 2, "scenarios");
  assert.ok(Math.max(...per.values()) <= Math.ceil(q.questions.length * 0.4), "no answer position over 40 %: " + JSON.stringify([...per]));
});

const sourcesOk = (dir, files) => {
  const src = read(`../lessons/${dir}/sources.md`);
  assert.match(src, /certbody-vendor-certu-bimapp-exam-objectives\.pdf/);
  const rows = src.split("\n").filter(l => /^\| [A-Z]\d+ \|/.test(l));
  for (const r of rows) for (const q of r.match(/"[^"]+"/g) || []) assert.ok(q.split(/\s+/).length < 15, `${dir}: quote too long: ${q}`);
  const listed = new Set(rows.flatMap(r => r.match(/GUID-[0-9A-F-]+\.htm/g) || []));
  for (const f of files) {
    const t = read(`../lessons/${dir}/${f}`);
    for (const g of t.match(/help\.vendor\.com\/\S*?(GUID-[0-9A-F-]+\.htm)/g) || []) assert.ok(listed.has(g.match(/GUID-[0-9A-F-]+\.htm/)[0]), `${dir}/${f}: ${g} is not a row of sources.md`);
    assert.ok(!/help\.vendor\.com\/view\//.test(t), "2026 cloudhelp pages only");
    for (const u of t.match(/https:\/\/help\.vendor\.com\/\S+/g) || []) assert.match(u, /\/cloudhelp\/2026\/ENU\//, u);
  }
};
test("lesson 14: sources", () => sourcesOk(L, [...PARTS.flatMap(([en, tr]) => [`en/${en}.md`, `tr/${tr}.md`]), "README.md"]));

test("the capstone: mirror task, exports, the lessons its steps name", () => {
  const fe = `../lessons/${C}/en/5-mirror-task.md`, ft = `../lessons/${C}/tr/5-ayna-gorevi.md`, te = read(fe), tt = read(ft);
  const a = front(te, fe), b = front(tt, ft);
  assert.equal(a.kind, "mirror-task"); assert.equal(b.kind, "mirror-task"); assert.equal(a.lesson, C); assert.equal(b.lesson, C);
  assert.deepEqual([...a.objectives].sort(), [...b.objectives].sort());
  for (const id of a.objectives) assert.ok(objectives.has(id), id);
  const domains = new Set(JSON.parse(read("../docs/objectives.json")).filter(o => a.objectives.includes(o.id)).map(o => o.domain));
  assert.equal(domains.size, 3, "all three domains");
  for (const f of [a, b]) { assert.deepEqual(f.export, ["ifc", "txt", "pdf"]); assert.deepEqual(f.check, ["auto", "auto", "auto"]); assert.match(f.checker, /checks-p2b\.js/); }
  assert.match(te, /^## Self-check list/m); assert.match(tt, /^## .*öz denetim listesi/m); assert.match(te, /^## What the checker looks at/m); assert.match(tt, /^## Denetleyicinin baktıkları/m);
  // every "Lesson NN, step k" names a lesson that exists and has a mirror task with that step
  const steps = [...te.matchAll(/[Ll]esson (\d\d), steps? ([\d–, and]+)/g)];
  assert.ok(steps.length >= 15, "steps name their lessons");
  for (const [, n, list] of steps) {
    const dir = ["01-levels-types", "02-openings-ceilings-components", "03-roofs-attach", "09-views", "10-view-display", "11-text-tags", "12-dimensions-details", "13-schedules", "14-sheets"].find(d => d.startsWith(n));
    assert.ok(dir, "lesson " + n);
    const mt = read(`../lessons/${dir}/en/5-mirror-task.md`);
    for (const k of list.split(/[–,]|and/).map(s => s.trim()).filter(Boolean)) assert.match(mt, new RegExp("^ {0,2}" + k + "\\. \\*\\*", "m"), `lesson ${n} has step ${k}`);
  }
  sourcesOk(C, ["en/5-mirror-task.md", "tr/5-ayna-gorevi.md", "README.md"]);
});

test("lesson 14 uses the tool's own words (the words test takes it)", () => {
  const r = read(`../lessons/${L}/README.md`);
  assert.match(r, /^- TR: /m); assert.match(r, /^- EN: /m); assert.doesNotMatch(r, /^- spec, (TR|EN): /m, "no words waiting for the interface");
  assert.match(read("./lesson-p2a-words.test.mjs"), /13-schedules,14-sheets/);
});
done("lesson-p2b-lessons.test.mjs");
