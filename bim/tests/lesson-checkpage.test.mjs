// node bim/tests/lesson-checkpage.test.mjs: the browser check page (public/app/check/index.html) offers every lesson
// with a mirror task, with the same expectations as the lesson's expect.json and the same checker as its check.mjs;
// each lesson's passing fixture passes on the page's checker; the page names no other program.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const here = (p) => new URL(p, import.meta.url);
const { LESSONS, EXPECT, lessonById } = await import(here("../public/app/check/lessons.js"));
const dirs = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d));
assert.deepEqual(LESSONS.map(l => l.id), dirs, "every lesson on the page, in order");
for (const d of dirs) {
  const ex = here(`../lessons/${d}/expect.json`);
  if (existsSync(ex)) assert.deepEqual(EXPECT[d], JSON.parse(readFileSync(ex, "utf8")), d + ": the page's expectations are expect.json's");
  const fx = readdirSync(here(`../lessons/${d}/fixtures/`)).find(f => /pass\.ifc$/.test(f));
  assert.ok(fx, d + ": a passing fixture");
  const r = lessonById(d).check(readFileSync(here(`../lessons/${d}/fixtures/${fx}`), "utf8"));
  assert.ok(r.ok, d + ": its fixture passes on the page's checker\n" + JSON.stringify(r.results.filter(x => !x.ok)));
  assert.equal(lessonById(d.slice(0, 2)), lessonById(d), "?lesson=NN works");
}
const page = readFileSync(here("../public/app/check/index.html"), "utf8") + readFileSync(here("../public/app/check/lessons.js"), "utf8");
assert.ok(page.includes('from "./lessons.js"'));
assert.ok(!/bimapp|vendor|modeller|modeller/i.test(page), "no other program's name on the page");
console.log("lesson-checkpage: ok (" + LESSONS.length + " lessons)");
