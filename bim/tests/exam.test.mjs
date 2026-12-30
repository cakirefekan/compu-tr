// node bim/tests/exam.test.mjs: the practice exam (bim/lessons/exam/): its bank is the lessons' questions as they
// are now (bim/lessons/build-exam.mjs --check), every one of the 65 objectives has at least four questions in it, a
// full round asks every objective exactly once, a long round twice, a short round half of them with each domain in
// proportion to its objectives (largest remainder), rounds are the same for the same seed and differ for another,
// scoring counts per domain and objective, and the page's own words name no other program (the questions may: they are
// learning material).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, done } from "./lib.mjs";
import { names } from "./brand-words.mjs";
const here = (p) => new URL(p, import.meta.url);
const { BANK } = await import("../lessons/exam/bank.js");
const E = await import("../lessons/exam/exam.js");
// (the hidden exam keeps the 65 objectives of P1, P2a and P2b; level 1's completion, lessons 16-17, and level 3, lessons 18 and 25, are not in it:
// build-exam.mjs)
const obj = JSON.parse(readFileSync(here("../docs/objectives.json"), "utf8")).filter(o => !o.inL1 && !o.inL3);

test("the bank is up to date with the lessons", () => {
  execFileSync(process.execPath, [fileURLToPath(here("../lessons/build-exam.mjs")), "--check"], { stdio: "pipe" });
  assert.deepEqual(BANK.objectives.map(o => o.id), obj.map(o => o.id));
});

test("every objective has at least four questions in the bank", () => {
  assert.equal(BANK.objectives.length, 65);
  const n = {}; for (const q of BANK.questions) n[q.objective] = (n[q.objective] || 0) + 1;
  assert.deepEqual(obj.filter(o => (n[o.id] || 0) < 4).map(o => o.id), []);
  assert.equal(new Set(BANK.questions.map(q => q.id)).size, BANK.questions.length, "ids unique");
  for (const q of BANK.questions) for (const l of ["tr", "en"]) assert.ok(q.q[l] && q.why[l] && q.options[l].length > q.answer, q.id);
});

test("full, long and short rounds", () => {
  const objOf = new Map(BANK.questions.map(q => [q.id, q.objective])), domOf = new Map(BANK.objectives.map(o => [o.id, o.domain]));
  const full = E.drawExam(BANK, { size: "full", seed: 7 });
  assert.equal(full.length, 65); assert.equal(new Set(full).size, 65);
  assert.deepEqual([...new Set(full.map(id => objOf.get(id)))].sort(), obj.map(o => o.id).sort(), "every objective once");
  const long = E.drawExam(BANK, { size: "long", seed: 7 });
  assert.equal(long.length, 130); assert.equal(new Set(long).size, 130);
  const per = {}; for (const id of long) per[objOf.get(id)] = (per[objOf.get(id)] || 0) + 1;
  assert.ok(Object.values(per).every(k => k === 2), "every objective twice");
  const short = E.drawExam(BANK, { size: "short", seed: 7 }), shares = E.domainShares(BANK, 33);
  assert.deepEqual(shares, { Modeling: 15, Display: 8, Documentation: 10 }, "29, 17 and 19 of 65 objectives: 14.72, 8.63, 9.65 -> floors 14, 8, 9 and the two largest remainders");
  assert.equal(short.length, 33); assert.equal(new Set(short.map(id => objOf.get(id))).size, 33, "distinct objectives");
  const d = {}; for (const id of short) d[domOf.get(objOf.get(id))] = (d[domOf.get(objOf.get(id))] || 0) + 1;
  assert.deepEqual(d, shares);
  assert.deepEqual(E.drawExam(BANK, { size: "full", seed: 7 }), full, "same seed, same round");
  assert.notDeepEqual(E.drawExam(BANK, { size: "full", seed: 8 }), full, "another seed, another round");
  assert.equal(E.minutesFor(65), 65);
});

test("scoring", () => {
  const ids = E.drawExam(BANK, { size: "short", seed: 3 }), q = new Map(BANK.questions.map(x => [x.id, x]));
  const answers = {}; ids.forEach((id, i) => { answers[id] = i % 3 === 0 ? (q.get(id).answer + 1) % q.get(id).options.tr.length : q.get(id).answer; });
  delete answers[ids[1]];
  const r = E.score(BANK, ids, answers);
  assert.equal(r.total, 33); assert.equal(r.correct, ids.filter((id, i) => i % 3 !== 0 && i !== 1).length); assert.equal(r.wrong.length, 33 - r.correct);
  assert.equal(Object.values(r.domains).reduce((s, v) => s + v.total, 0), 33);
  assert.equal(Object.values(r.objectives).reduce((s, v) => s + v.correct, 0), r.correct);
});

test("options are shown shuffled, the same way for the same seed; topics are not drawn", () => {
  const q = BANK.questions[0], n = q.options.en.length, o = E.optionOrder(7, q.id, n);
  assert.deepEqual([...o].sort(), [...Array(n).keys()]); assert.deepEqual(E.optionOrder(7, q.id, n), o);
  // over a full round the right answer's shown position is spread, whatever its stored position
  const pos = [0, 0, 0, 0], byId = new Map(BANK.questions.map(x => [x.id, x]));
  for (const seed of [1, 2, 3, 4, 5]) for (const id of E.drawExam(BANK, { size: "full", seed })) { const x = byId.get(id); pos[E.optionOrder(seed, id, x.options.en.length).indexOf(x.answer)]++; }
  assert.ok(Math.max(...pos) / pos.reduce((a, b) => a + b) < 0.35, "shown positions spread: " + pos);
  const topic = new Set(BANK.questions.filter(x => x.topic).map(x => x.id));
  assert.ok(topic.size > 0); for (const seed of [1, 2, 3]) assert.ok(E.drawExam(BANK, { size: "long", seed }).every(id => !topic.has(id)));
});

test("lesson 14's right answers are not given away by their length", () => {
  // (the facts review's cue: the right option the longest; every bank, lessons 01-13 too, is held to this in length-cue.test.mjs)
  const l14 = BANK.questions.filter(x => x.lesson === "14-sheets");
  for (const lang of ["en", "tr"]) {
    const clear = l14.filter(x => { const o = x.options[lang], a = o[x.answer].length; return a > 1.15 * Math.max(...o.filter((_, i) => i !== x.answer).map(s => s.length)); });
    assert.ok(clear.length <= Math.floor(l14.length * 0.1), lang + ": " + clear.map(x => x.id));
    const longest = l14.filter(x => { const o = x.options[lang], a = o[x.answer].length; return a > Math.max(...o.filter((_, i) => i !== x.answer).map(s => s.length)); });
    assert.ok(longest.length <= Math.ceil(l14.length * 0.4), lang + " longest: " + longest.length);
  }
});

test("the page's own words name no other program", () => {
  for (const f of ["../lessons/exam/index.html", "../lessons/exam/exam.js"]) assert.ok(!names(readFileSync(here(f), "utf8")), f);
});
done("exam.test.mjs");
