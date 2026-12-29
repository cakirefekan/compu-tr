// node bim/tests/lesson-checkpage.test.mjs: the browser check page (public/app/check/index.html) offers every lesson
// whose mirror task ends in a file the checker reads (P1 lessons; a later mirror task whose front matter lists an "ifc"
// or "txt" export with "check: auto"; a lesson whose only checked export is a PDF or a self-check list is not on this
// page, though the PDFs of lessons 14 and 15 are checked on it beside their text files), with the same expectations as the lesson's expect.json and the same checker as its check.mjs;
// each lesson's passing fixture passes on the page's checker; the page names no other program.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const here = (p) => new URL(p, import.meta.url);
const { LESSONS, EXPECT, lessonById } = await import(here("../public/app/check/lessons.js"));
const mirrorFm = (d) => { const f = here(`../lessons/${d}/en/5-mirror-task.md`); return existsSync(f) ? /^---\n([\s\S]*?)\n---/.exec(readFileSync(f, "utf8"))?.[1] ?? "" : null; };
// export and check may be lists ("export: [pdf, txt]", "check: [self, auto]"): on the page when an IFC or TXT export is checked automatically
const fmList = (fm, k) => { const m = new RegExp("^" + k + ":\\s*(.*)$", "m").exec(fm); return m ? m[1].replace(/^\[|\]$/g, "").split(",").map(s => s.trim()) : []; };
const onPage = (d) => { const fm = mirrorFm(d); if (fm == null) return false; if (!/^export:/m.test(fm)) return true; const ex = fmList(fm, "export"), ch = fmList(fm, "check"); return ex.some((e, i) => ["ifc", "txt"].includes(e) && (ch[i] ?? ch[0]) === "auto"); };
const dirs = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && onPage(d));
assert.deepEqual(LESSONS.map(l => l.id), dirs, "every lesson on the page, in order");
for (const d of dirs) {
  const ex = here(`../lessons/${d}/expect.json`);
  if (existsSync(ex)) assert.deepEqual(EXPECT[d], JSON.parse(readFileSync(ex, "utf8")), d + ": the page's expectations are expect.json's");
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
assert.ok(!/bimapp|vendor|modeller|modeller/i.test(page), "no other program's name on the page");
console.log("lesson-checkpage: ok (" + LESSONS.length + " lessons)");
