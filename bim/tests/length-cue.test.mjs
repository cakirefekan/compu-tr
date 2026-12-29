// node bim/tests/length-cue.test.mjs: in no lesson's question bank (bim/lessons/NN-*/questions.json, every lesson that
// has one) does the right option give itself away by its length (facts review P4; P3 rewrote lessons 01-13 against
// their sources; the integration's facts review P1 found ties slipping past a strict "longest" and the cue moved to
// "second longest", so ties now count against the bank). Per bank and per language, with a wrong option as long as
// the right one counted as shorter than it:
//   at most 10 % of the questions have a right option more than 1.15 times as long as the longest wrong one;
//   at most 40 % have the right option as the longest (or tied longest);
//   at most 60 % have it among the two longest, and at most 40 % as the second longest;
//   so that the rewrite does not turn the cue round, at most 40 % have it as the shortest (or tied shortest).
// Four options of random length would give about 25 % for the longest, second and shortest, 50 % for the two longest.
// The exam's shuffle (exam.test.mjs) takes away the position cue; the stored positions are spread too (at most 40 %
// of a bank's right options in any one position), so a bank read as it is gives nothing away either.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { test, done } from "./lib.mjs";
const root = new URL("../lessons/", import.meta.url);
const banks = readdirSync(root).filter(d => /^\d\d-/.test(d) && existsSync(new URL(`${d}/questions.json`, root))).sort();

export function lengthCue(questions, lang) {
  const clear = [], longest = [], top2 = [], second = [], shortest = [];
  for (const x of questions) {
    const o = x.options[lang], a = o[x.answer].length, rest = o.filter((_, i) => i !== x.answer).map(s => s.length);
    const above = rest.filter(v => v > a).length;
    if (a > 1.15 * Math.max(...rest)) clear.push(x.id);
    if (above === 0) longest.push(x.id);
    if (above <= 1) top2.push(x.id);
    if (above === 1) second.push(x.id);
    if (a <= Math.min(...rest)) shortest.push(x.id);
  }
  return { clear, longest, top2, second, shortest };
}

test("every lesson with questions is checked", () => {
  assert.ok(banks.length >= 13, banks.join(" "));
  for (const n of ["01", "02", "03", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14"]) assert.ok(banks.some(d => d.startsWith(n + "-")), n);
});

for (const d of banks) test(d + ": the right option is not given away by its length or its place", () => {
  const qs = JSON.parse(readFileSync(new URL(`${d}/questions.json`, root), "utf8")).questions, n = qs.length;
  const cap = (k) => Math.ceil(n * k);
  for (const lang of ["en", "tr"]) {
    const c = lengthCue(qs, lang);
    assert.ok(c.clear.length <= Math.floor(n * 0.1), `${d} ${lang}: clearly longest ${c.clear.length} of ${n}: ${c.clear.join(" ")}`);
    assert.ok(c.longest.length <= cap(0.4), `${d} ${lang}: longest or tied ${c.longest.length} of ${n}: ${c.longest.join(" ")}`);
    assert.ok(c.top2.length <= cap(0.6), `${d} ${lang}: among the two longest ${c.top2.length} of ${n}: ${c.top2.join(" ")}`);
    assert.ok(c.second.length <= cap(0.4), `${d} ${lang}: second longest ${c.second.length} of ${n}: ${c.second.join(" ")}`);
    assert.ok(c.shortest.length <= cap(0.4), `${d} ${lang}: shortest or tied ${c.shortest.length} of ${n}: ${c.shortest.join(" ")}`);
  }
  const pos = [0, 0, 0, 0]; for (const x of qs) pos[x.answer]++;
  assert.ok(Math.max(...pos) <= cap(0.4), `${d}: right options by stored position ${pos.join("/")}`);
});

test("the measure itself", () => {
  const q = (opts, answer) => ({ id: "x", answer, options: { en: opts } });
  const only = (r) => Object.keys(r).filter(k => r[k].length);
  assert.deepEqual(only(lengthCue([q(["a much longer right answer", "short", "tiny", "wee"], 0)], "en")), ["clear", "longest", "top2"]);
  assert.deepEqual(only(lengthCue([q(["abcdefghij", "abcdefghi", "ab", "abc"], 0)], "en")), ["longest", "top2"]);
  assert.deepEqual(only(lengthCue([q(["ab", "abcd", "abc", "abcde"], 0)], "en")), ["shortest"]);
  // (a tie counts against the bank: tied longest is longest; one longer wrong option makes it second)
  assert.deepEqual(only(lengthCue([q(["abcd", "abcd", "ab", "abc"], 0)], "en")), ["longest", "top2"]);
  assert.deepEqual(only(lengthCue([q(["abcd", "abcde", "abcd", "abc"], 0)], "en")), ["top2", "second"]);
  assert.deepEqual(only(lengthCue([q(["abc", "abcde", "abcd", "ab"], 0)], "en")), []);
});
done("length-cue.test.mjs");
