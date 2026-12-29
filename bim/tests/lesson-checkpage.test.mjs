// node bim/tests/lesson-checkpage.test.mjs: the browser check page (public/app/check/index.html) offers every lesson
// that has a check (its check.mjs: a file exported from the tool, read by the checker), with the expectations kept in
// lessons.js and the same checker as its check.mjs; each lesson's passing fixture passes on the page's
// checker; the page names no other program.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { names } from "./brand-words.mjs";
const here = (p) => new URL(p, import.meta.url);
const { LESSONS, EXPECT, lessonById } = await import(here("../public/app/check/lessons.js"));
const onPage = (d) => existsSync(here(`../lessons/${d}/check.mjs`));
const dirs = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && onPage(d));
assert.deepEqual(LESSONS.map(l => l.id), dirs, "every lesson on the page, in order");
for (const d of dirs) {
  const fxs = readdirSync(here(`../lessons/${d}/fixtures/`)).filter(f => /pass\.(ifc|txt)$/.test(f));
  assert.ok(fxs.length, d + ": a passing fixture");
  for (const fx of fxs) {
    const r = lessonById(d).check(readFileSync(here(`../lessons/${d}/fixtures/${fx}`), "utf8"));
    assert.ok(r.ok, d + ": " + fx + " passes on the page's checker\n" + JSON.stringify(r.results.filter(x => !x.ok)));
    assert.ok((lessonById(d).accept || ".ifc").split(",").includes(fx.slice(fx.lastIndexOf("."))), d + ": the page's file input takes " + fx);
  }
  assert.equal(lessonById(d.slice(0, 2)), lessonById(d), "?lesson=NN works");
}
const page = readFileSync(here("../public/app/check/index.html"), "utf8") + readFileSync(here("../public/app/check/lessons.js"), "utf8");
assert.ok(page.includes('from "./lessons.js"'));
assert.ok(!(names(page) || new RegExp(Buffer.from("c2tldGNodXB8dHJpbWJsZQ==", "base64").toString(), "i").test(page)), "no other program's name on the page");
console.log("lesson-checkpage: ok (" + LESSONS.length + " lessons)");
