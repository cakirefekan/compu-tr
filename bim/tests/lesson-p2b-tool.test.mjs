// node bim/tests/lesson-p2b-tool.test.mjs: the tool's own exports of lesson 14's tutorial end state (lesson14-state.mjs,
// built with the kernel as the tutorial builds it in the interface) pass the lesson's checker: the sheet list as
// tab-delimited text (both languages) and the two sheets as one PDF; and the end state is what the tutorial says.
import { test, done, assert, M } from "./lib.mjs";
import { readFileSync } from "node:fs";
import { lesson14 } from "./lesson14-state.mjs";
const CK = await import("../public/app/check/checks-p2b.js");
const SC = await import("../public/app/schedule.js");
const { SM, RV, EX, INFO } = await import("../public/app/sheets/index.js");
const expect = JSON.parse(readFileSync(new URL("../lessons/14-sheets/expect.json", import.meta.url), "utf8"));
const en = lesson14("en"), tr = lesson14("tr");
const pdf = await CK.checkLessonP2b(await EX.sheetsPdfFile(en.p, en.ev, [en.a, en.b], { lang: "en", date: new Date(0) }), expect);
test("the tutorial's end state", () => {
  const { p, ev, a, b, plan, vp } = en;
  assert.equal(SM.sheetOf(p, plan), a); assert.equal(SM.viewportsOf(p, b).length, 1); assert.equal(SM.schedulesOn(p, b).length, 1);
  const box = SM.viewportBox(p, ev, vp); assert.ok(Math.abs(box[2] - box[0] - 120) < 1e-6 && Math.abs(box[3] - box[1] - 80) < 1e-6);
  assert.equal(SM.titleOf(p, plan), "GROUND FLOOR");
  assert.equal(INFO.labelValue(p, ev, a, { scope: "project", key: "projectStatus" }), "Construction", "typed on A102, shown on A101");
  assert.deepEqual([RV.currentRevision(p, ev, a).seq, RV.currentRevision(p, ev, b).seq], [1, 2]);
  assert.equal(p.revisions[0].issued, true);
});
test("the sheet list's text passes the checker, in English and in Turkish", () => {
  for (const s of [en, tr]) {
    const text = SC.toText(SC.rows(s.p, s.ev, s.list, { lang: s === en ? "en" : "tr" }));
    const r = CK.checkLessonP2b(text, expect);
    assert.ok(r.ok && r.results.every(x => x.ok), (s === en ? "en " : "tr ") + JSON.stringify(r.results.filter(x => !x.ok).map(x => x.msg.en)));
  }
});
test("the sheets' PDF passes the checker", () => {
  assert.ok(pdf.ok && pdf.results.every(x => x.ok), JSON.stringify(pdf.results.filter(x => !x.ok).map(x => x.msg.en)));
  void M;
});
done("lesson-p2b-tool.test.mjs");
