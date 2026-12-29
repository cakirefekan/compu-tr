// node bim/tests/absolute-cue.test.mjs: in no lesson's question bank does the right option give itself away as the
// only option without an absolute word (always, never, only, all, every, none, nothing, cannot, ...; in Turkish her
// zaman, asla, hiç, yalnız, sadece, bütün, tüm, her, ...). Test-takers learn that "only" and "never" usually mark a
// wrong option; a question whose three wrong options all carry such a word and whose right one does not can be
// answered without the lesson (teaching review P2, 2026-12-29). Length and position cues are length-cue.test.mjs.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { test, done } from "./lib.mjs";
const root = new URL("../lessons/", import.meta.url);
const banks = readdirSync(root).filter(d => /^\d\d-/.test(d) && existsSync(new URL(`${d}/questions.json`, root))).sort();
const word = (ws) => new RegExp("(?<![\\p{L}\\p{N}])(" + ws.join("|") + ")(?![\\p{L}\\p{N}])", "iu");
export const ABSOLUTE = {
  en: word(["always", "never", "only", "all", "every", "none", "nothing", "cannot", "can't", "any", "no"]),
  tr: word(["her zaman", "asla", "hiç", "hiçbir", "hiçbiri", "hepsi", "yalnız", "yalnızca", "sadece", "bütün", "tüm", "her", "hep", "olamaz", "edemez", "yapamaz"]),
};
// the ids of the questions whose right option is the only one without an absolute word
export function soleCue(questions, lang) {
  return questions.filter(x => {
    const has = x.options[lang].map(o => ABSOLUTE[lang].test(o));
    return !has[x.answer] && has.filter(Boolean).length === has.length - 1;
  }).map(x => x.id);
}
for (const d of banks) test(d + ": the right option is not the only one without an absolute word", () => {
  const qs = JSON.parse(readFileSync(new URL(`${d}/questions.json`, root), "utf8")).questions;
  for (const lang of ["en", "tr"]) { const ids = soleCue(qs, lang); assert.deepEqual(ids, [], `${d} ${lang}: ${ids.join(" ")}`); }
});
test("the measure itself", () => {
  const q = (en, tr, answer) => ({ id: "x", answer, options: { en, tr } });
  assert.deepEqual(soleCue([q(["Only a wall", "Never", "All of them", "A stair"], ["Yalnız duvar", "Asla", "Bütün hepsi", "Merdiven"], 3)], "en"), ["x"]);
  assert.deepEqual(soleCue([q(["Only a wall", "Never", "All of them", "A stair"], ["Yalnız duvar", "Asla", "Bütün hepsi", "Merdiven"], 3)], "tr"), ["x"]);
  assert.deepEqual(soleCue([q(["A wall", "Never", "All of them", "A stair"], ["Duvar", "Asla", "Bütün hepsi", "Merdiven"], 3)], "en"), []);
  assert.ok(!ABSOLUTE.en.test("Knowledge"), "inside a word is not the word");
  assert.ok(ABSOLUTE.tr.test("Hiç satır yok") && !ABSOLUTE.tr.test("Hiçlik"), "Turkish letters are part of the word");
});
done("absolute-cue.test.mjs");
