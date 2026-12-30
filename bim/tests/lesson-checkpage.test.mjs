// node bim/tests/lesson-checkpage.test.mjs: the browser check page (public/app/check/index.html) offers every lesson
// that has a check (its check.mjs: a file exported from the tool, read by the checker), with the expectations kept in
// lessons.js and the same checker as its check.mjs; each lesson's passing fixture passes on the page's
// checker (lesson 18: its brief 1 package, the files checked together); the page names no other program.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { names } from "./brand-words.mjs";
const here = (p) => new URL(p, import.meta.url);
const { LESSONS, EXPECT, lessonById } = await import(here("../public/app/check/lessons.js"));
const onPage = (d) => existsSync(here(`../lessons/${d}/check.mjs`));
const dirs = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && onPage(d));
assert.deepEqual([...new Set(LESSONS.map(l => l.id.split(":")[0]))], dirs, "every lesson on the page, in order");
for (const d of dirs) {
  // (lesson 18: one entry per brief; its fixtures are brief 1's whole package, checked together)
  if (lessonById(d).multi) {
    const fx = readdirSync(here(`../lessons/${d}/fixtures/`)), files = fx.map(f => ({ name: f, bytes: new Uint8Array(readFileSync(here(`../lessons/${d}/fixtures/${f}`))) }));
    const r = await lessonById(d).checkFiles(files);
    assert.ok(r.ok, d + ": its fixtures pass on the page's checker\n" + JSON.stringify(r.results.filter(x => !x.ok)));
    for (const f of fx) assert.ok(lessonById(d).accept.split(",").includes(f.slice(f.lastIndexOf("."))), d + ": the page's file input takes " + f);
    assert.equal(lessonById(d.slice(0, 2)), lessonById(d), "?lesson=NN works");
    continue;
  }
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
