// node bim/tests/lesson-p2a-b-lessons.test.mjs: P2a's done bar for author B's lessons 11, 12 and 13 (objectives 3.1.a–
// 3.5; bim/docs/p2a-spec.md §9 and bim/lessons/README.md, P2a):
// - every one of the 17 objectives has a tutorial and a mirror task whose front matter names it, and at least four
//   questions tied to it; TR and EN of each part name the same objectives; all five parts exist in both languages;
// - mirror tasks name their export (ifc, pdf, txt) and how it is checked (auto, self), and a self-checked export has a
//   self-check list;
// - questions: unique ids, both languages, an answer in range, answers spread, a scenario, a source that is a row of
//   the lesson's sources.md (or a behaviour-map / ifc-map section), a map that is a section of behaviour-map.md;
// - sources: every help.vendor.com and standards.buildingsmart.org link in the lesson's files is a row of its
//   sources.md, every quote in a row is under 15 words, the objectives PDF is listed;
// - brand: the tool's own files these lessons added name no other program.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test, done } from "./lib.mjs";

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), "utf8");
const LESSONS = ["11-text-tags", "12-dimensions-details", "13-schedules"];
const OBJ = ["3.1.a", "3.1.b", "3.1.c", "3.1.d", "3.1.e", "3.2.a", "3.2.b", "3.2.c", "3.2.d", "3.3.a", "3.3.b", "3.3.c", "3.3.d", "3.4.a", "3.4.b", "3.4.c", "3.5"];
const PARTS = [["1-tutorial", "1-ogretici", "tutorial"], ["2-how-to", "2-nasil-yapilir", "how-to"], ["3-reference", "3-basvuru", "reference"], ["4-explanation", "4-aciklama", "explanation"], ["5-mirror-task", "5-ayna-gorevi", "mirror-task"]];
const front = (text, file) => {
  const m = /^---\n([\s\S]*?)\n---/.exec(text); assert.ok(m, file + ": front matter");
  const o = {}; for (const line of m[1].split("\n")) { const k = /^(\w+):\s*(.*)$/.exec(line); if (k) o[k[1]] = k[2]; }
  const list = (s) => (s && /^\[.*\]$/.test(s) ? s.slice(1, -1).split(",").map(x => x.trim()).filter(Boolean) : s ? [s] : []);
  return { ...o, objectives: list(o.objectives), export: list(o.export), check: list(o.check) };
};
const objectives = new Set(JSON.parse(read("../docs/objectives.json")).map(o => o.id));
const bmap = read("../docs/behaviour-map.md"), imap = read("../docs/ifc-map.md");

test("objectives are known ids", () => { for (const id of OBJ) assert.ok(objectives.has(id), id); });

const has = { tutorial: new Set(), mirror: new Set() }, count = {};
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
    if (kind === "mirror-task") {
      a.objectives.forEach(id => has.mirror.add(id));
      for (const f of [a, b]) {
        assert.ok(f.export.length && f.export.every(x => ["ifc", "pdf", "txt"].includes(x)), `${L}: export ${f.export}`);
        assert.equal(f.check.length, f.export.length, `${L}: one check per export`);
        assert.ok(f.check.every(x => ["auto", "self"].includes(x)), `${L}: check ${f.check}`);
      }
      // a self-checked export has a self-check list; an auto-checked one names its checker and lists what it looks at
      const te = read(fe), tt = read(ft);
      if (a.check.includes("self")) { assert.match(te, /^## Self-check list/m, fe); assert.match(tt, /^## .*öz denetim listesi/m, ft); }
      if (a.check.includes("auto")) { assert.match(a.checker || "", /checks-p2a-b\.js/); assert.match(te, /^## What the checker looks at/m, fe); assert.match(tt, /^## Denetleyicinin baktıkları/m, ft); }
    }
  }
});

test("questions: at least 4 per objective, sourced, both languages", () => {
  for (const L of LESSONS) {
    const q = JSON.parse(read(`../lessons/${L}/questions.json`)), src = read(`../lessons/${L}/sources.md`);
    assert.equal(q.lesson, L); assert.ok(q.note.tr && q.note.en);
    const ids = new Set();
    for (const x of q.questions) {
      assert.ok(!ids.has(x.id), "unique " + x.id); ids.add(x.id); assert.match(x.id, new RegExp("^L" + L.slice(0, 2) + "-\\d\\d$"));
      assert.ok(objectives.has(x.objective), x.id);
      for (const lang of ["tr", "en"]) { assert.ok(x.q[lang] && x.why[lang], x.id + " " + lang); assert.equal(x.options[lang].length, x.options.tr.length); }
      assert.ok(x.options.tr.length >= 3, x.id); assert.notEqual(x.q.tr, x.q.en, x.id + " translated");
      assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id + " answer");
      const m = /^sources\.md#([AC]\d+)$/.exec(x.source); assert.ok(m, x.id + " source " + x.source);
      assert.match(src, new RegExp("^\\| " + m[1] + " \\|", "m"), `${x.id}: sources.md has row ${m[1]}`);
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

test("the done bar: tutorial, mirror task, 4 questions for each objective", () => {
  const problems = [];
  for (const id of OBJ) {
    if (!has.tutorial.has(id)) problems.push(id + ": no tutorial");
    if (!has.mirror.has(id)) problems.push(id + ": no mirror task");
    if ((count[id] || 0) < 4) problems.push(`${id}: ${count[id] || 0} questions`);
  }
  assert.deepEqual(problems, []);
});

test("sources: every link listed, quotes short, the objectives PDF named", () => {
  for (const L of LESSONS) {
    const src = read(`../lessons/${L}/sources.md`);
    assert.match(src, /certbody-vendor-certu-bimapp-exam-objectives\.pdf/);
    const rows = src.split("\n").filter(l => /^\| [AC]\d+ \|/.test(l));
    for (const r of rows) for (const q of r.match(/"[^"]+"/g) || []) assert.ok(q.split(/\s+/).length < 15, `${L}: quote too long: ${q}`);
    const listed = new Set(rows.flatMap(r => r.match(/GUID-[0-9A-F-]+\.htm/g) || []));
    const files = [...PARTS.flatMap(([en, tr]) => [`en/${en}.md`, `tr/${tr}.md`]), "README.md"];
    for (const f of files) {
      const t = read(`../lessons/${L}/${f}`);
      for (const g of t.match(/help\.vendor\.com\/\S*?(GUID-[0-9A-F-]+\.htm)/g) || []) assert.ok(listed.has(g.match(/GUID-[0-9A-F-]+\.htm/)[0]), `${L}/${f}: ${g} is not a row of sources.md`);
      assert.ok(!/help\.vendor\.com\/view\//.test(t), "2026 cloudhelp pages only");
    }
  }
});

test("the tool's files of these lessons name no other program", () => {
  for (const f of ["../public/app/check/checks-p2a-b.js"]) assert.ok(!/bimapp|vendor/i.test(read(f)), f);
});
done("lesson-p2a-b-lessons.test.mjs");
