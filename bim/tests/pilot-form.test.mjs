// node bim/tests/pilot-form.test.mjs: the pilot form's logic (bim/public/pilot/form.js, files.js), without a browser.
// The lessons, their order and their estimates are the lessons' own (front matter `minutes`, questions.json); the
// age question comes first and "no" ends it (F-AGE-18); the draft is written only after the notice (N-BEFORE,
// F-DRAFT-LOCAL) and keeps no file; the timers; the code; the answers hold no name (F-NO-NAME); the form takes only the
// tool's files (F-OWN-FILES-ONLY, F-NO-SCREENSHOTS) and finds their people fields (F-PEOPLE-FIELDS), the same list
// as the portfolio's; the zip's name.
import { readFileSync } from "node:fs";
import { test, done, assert } from "./lib.mjs";
import { F, X, here, enc, toolIfc, toolText, brief1, personalIfc, personalProject, ready, NOW, INVENTED } from "./pilot-lib.mjs";
const { PEOPLE: PORTFOLIO_PEOPLE } = await import(here("../public/app/portfolio/collect.js"));
const { P2B } = await import(here("../public/app/strings-p2b.js"));
const { lessonById } = await import(here("../public/app/check/lessons.js"));

const front = (file) => { const m = /^minutes:\s*(\d+)/m.exec(readFileSync(file, "utf8")); return m ? +m[1] : null; };
test("lessons: the order, the optional ones, and the times and questions the lessons state", () => {
  assert.deepEqual(F.PILOT_LESSONS.map(l => l.n), ["01", "02", "03", "05", "06", "07", "16", "18"]);
  assert.deepEqual(F.PILOT_LESSONS.filter(l => l.optional).map(l => l.n), ["16", "18"]);
  for (const l of F.PILOT_LESSONS) {
    const d = here(`../lessons/${l.id}/`);
    for (const [lang, names] of [["tr", ["1-ogretici", "2-nasil-yapilir", "3-basvuru", "4-aciklama"]], ["en", ["1-tutorial", "2-how-to", "3-reference", "4-explanation"]]]) {
      const m = names.map(n => front(new URL(`${lang}/${n}.md`, d)));
      assert.equal(l.est.tutorial, m[0], l.n + " " + lang + ": the tutorial's minutes");
      assert.equal(l.est.reading, m[1] + m[2] + m[3], l.n + " " + lang + ": how-to + reference + explanation");
    }
    assert.equal(l.questions, JSON.parse(readFileSync(new URL("questions.json", d), "utf8")).questions.length, l.n + ": its questions");
    if (l.check) assert.ok(lessonById(l.check), l.n + ": its file check exists"); else assert.equal(l.n, "16", "only lesson 16 has no file check");
  }
  assert.equal(lessonById("18.1").brief, "18-1", "lesson 18 is brief 1");
  assert.equal(F.estimateOf(F.PILOT_LESSONS[0]), 110);
});
test("F-AGE-18: the age question comes first; no ends it and nothing is kept", () => {
  const s = F.newState();
  assert.equal(F.stage(s), "age"); assert.equal(F.draftOf(s, NOW), null);
  s.adult = false; assert.equal(F.stage(s), "minor"); assert.equal(F.canDraft(s), false); assert.equal(F.canSave(s).ok, false);
  s.adult = true; assert.equal(F.stage(s), "notice");
});
test("N-BEFORE, F-DRAFT-LOCAL: no draft before the notice is read; one key; no files in it", () => {
  const s = F.newState(); s.adult = true;
  assert.equal(F.draftOf(s, NOW), null, "after 18+, before the notice: nothing to store");
  s.noticeRead = true; s.code = "Ö1";
  const d = F.draftOf(s, NOW); assert.ok(d);
  assert.equal(F.DRAFT_KEY, "compu-bim-pilot-taslak");
  const files = [F.attach("01", "a.ifc", enc(toolIfc("01")))];
  assert.ok(!d.includes("IFCWALL") && !F.draftOf(s, NOW).includes("ISO-10303-21"), "a draft holds no file");
  assert.equal(files[0].kind, "ifc");
});
test("draft round trip: answers kept, a running timer stopped at the draft's time, junk refused", () => {
  const s = ready("ö4"); const x = s.lessons["02"];
  x.stuck.push({ part: "tutorial", step: "5", text: "kapı" }); x.difficulty = 4; x.correct = 20; x.comment = "iyi"; x.check.result = "warn";
  F.startOnly(s, "02", "tutorial", NOW);
  const d = F.draftOf(s, NOW + 10 * 60000), r = F.restoreDraft(d);
  assert.equal(r.code, "ö4"); assert.equal(F.stage(r), "form");
  assert.deepEqual(r.lessons["02"].stuck, [{ part: "tutorial", step: "5", text: "kapı" }]);
  assert.equal(r.lessons["02"].difficulty, 4); assert.equal(r.lessons["02"].correct, 20); assert.equal(r.lessons["02"].check.result, "warn");
  assert.equal(r.lessons["02"].parts.tutorial.since, null, "restored timers are stopped");
  assert.equal(F.minutes(r.lessons["02"].parts.tutorial, NOW + 99 * 3600e3), 10, "the closed hours are not counted");
  for (const junk of ["", "{", "null", JSON.stringify({ format: "other" }), JSON.stringify({ format: F.DRAFT_FORMAT, version: 9, state: {} })]) assert.equal(F.restoreDraft(junk), null, junk);
  const forged = JSON.parse(d); forged.state.adult = false; forged.state.noticeRead = true;
  assert.equal(F.stage(F.restoreDraft(JSON.stringify(forged))), "age", "a draft without 18+ asks again");
});
test("timers: one runs at a time; typed minutes win; the clock", () => {
  const s = ready();
  F.startOnly(s, "01", "tutorial", NOW); F.startOnly(s, "01", "reading", NOW + 60000);
  assert.equal(s.lessons["01"].parts.tutorial.since, null); assert.equal(s.lessons["01"].parts.tutorial.ms, 60000);
  F.startOnly(s, "03", "questions", NOW + 3 * 60000);
  assert.equal(s.lessons["01"].parts.reading.ms, 120000);
  const t = s.lessons["03"].parts.questions; F.stop(t, NOW + 33 * 60000);
  assert.equal(F.minutes(t, 0), 30); t.typed = 45; assert.equal(F.minutes(t, 0), 45); t.typed = -3; assert.equal(F.minutes(t, 0), 0);
  assert.equal(F.clock(0), "0:00"); assert.equal(F.clock(61000), "1:01"); assert.equal(F.clock(3723000), "1:02:03");
});
test("the code: Ö and a number, and the zip's name", () => {
  for (const [a, b] of [["ö1", "Ö1"], [" O 2 ", "Ö2"], ["Ö12", "Ö12"], ["o0", null], ["Ali", null], ["Ö1x", null], ["", null]]) assert.equal(F.normCode(a), b, a);
  assert.equal(F.zipName("ö3", NOW), "pilot-o3-2027-01-10.zip");
  assert.equal(F.canSave({ ...ready(""), code: "" }).why, "needCode");
});
test("F-NO-NAME: the answers have no field for a name, an e-mail, a phone or a student number", () => {
  const a = F.answers(ready("Ö1"), [], NOW), keys = new Set();
  const walk = (o) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { keys.add(k.toLowerCase()); walk(v); } };
  walk(a);
  for (const k of keys) assert.ok(!/^(name|ad|soyad|surname|e-?mail|eposta|phone|tel|telefon|student|ogrenci|number|no|account)$/.test(k), "no key " + k);
  assert.equal(a.code, "Ö1"); assert.equal(a.consent.quotes, false); assert.equal(a.adult, true); assert.equal(a.notice.read, true);
  assert.deepEqual(a.lessons.map(l => l.n), F.PILOT_LESSONS.map(l => l.n), "the lessons in their order");
  assert.equal(a.lessons[0].estimate.questions, null, "no stated time for the questions");
});
test("F-OWN-FILES-ONLY, F-NO-SCREENSHOTS: only the tool's own exports are taken", () => {
  const ok = [["a.ifc", toolIfc("01"), "ifc"], ...brief1().map(f => [f.name, f.bytes, f.name.endsWith(".json") ? "project" : f.name.endsWith(".ifc") ? "ifc" : f.name.endsWith(".pdf") ? "pdf" : "text"])];
  ok.push(["liste.csv", toolText("Mark\tComment\r\nD-01\ta, b\r\n", ","), "csv"], ["liste.txt", toolText("Mark\tComment\r\nD-01\t\r\n\r\n"), "text"]);
  for (const [n, b, k] of ok) assert.equal(F.attach("01", n, typeof b === "string" ? enc(b) : b).kind, k, n);
  const hand = readFileSync(here("../lessons/01-levels-types/fixtures/task-01-pass.ifc"));
  const bad = [["shot.png", new Uint8Array([137, 80, 78, 71, 1]), "picture"], ["photo.JPG", new Uint8Array([255, 216, 255]), "picture"], ["ekran.webp", enc("RIFF"), "picture"],
    ["other.ifc", hand, "notOurs"], ["x.json", enc('{"format":"another"}'), "notOurs"], ["x.json", enc("{"), "notOurs"],
    ["x.pdf", enc("%PDF-1.4\n<< /Creator (someone else) >>"), "notOurs"], ["x.txt", enc("no tabs here"), "notOurs"], ["x.txt", enc("any\ttext\twith tabs\r\n"), "notOurs"],
    ["x.csv", enc("a,b\r\n1,2\r\n"), "notOurs"], ["x.csv", enc(toolText("a\tb")), "notOurs"], ["x.json", enc('{"format":"compu-bim","anything":1}'), "notOurs"], ["x.docx", enc("PK"), "notOurs"], ["e.txt", new Uint8Array(), "empty"]];
  for (const [n, b, why] of bad) assert.equal(F.attach("01", n, b).refused, why, n);
});
test("F-PEOPLE-FIELDS: the people fields are the portfolio's, and the form finds them in each kind of file", () => {
  assert.deepEqual(X.PEOPLE, PORTFOLIO_PEOPLE, "the same people fields as bim/public/app/portfolio/collect.js");
  for (const k of [...PORTFOLIO_PEOPLE.sheet, ...PORTFOLIO_PEOPLE.info, ...PORTFOLIO_PEOPLE.revision]) for (const key of ["param." + k, "tb.f." + k]) if (P2B[key]) for (const w of P2B[key]) assert.ok(X.isPeopleColumn(w), "a text's column title " + w);
  for (const key of ["ui.sh.r.issuedTo", "ui.sh.r.issuedBy"]) for (const w of P2B[key]) assert.ok(X.isPeopleColumn(w), w);
  const pr = brief1().find(f => f.name === "brief-1-project.json");
  const a = F.attach("18", "p.json", enc(personalProject(new TextDecoder().decode(pr.bytes))));
  const found = a.found.map(f => f.key + "=" + f.value);
  for (const want of ["name=Capstone 18-1", "drawnBy=" + INVENTED.person, "checkedBy=" + INVENTED.mail, "author=" + INVENTED.person, "organizationName=" + INVENTED.org, "issuedBy=" + INVENTED.person, "clientName=Example Client"]) assert.ok(found.includes(want), want + " in " + found);
  assert.equal(a.clear, true, "clearing is ticked by default");
  const i = F.attach("01", "a.ifc", enc(personalIfc(toolIfc("01")))), iv = i.found.map(f => f.value);
  for (const v of [INVENTED.person, INVENTED.org, INVENTED.mail, INVENTED.path]) assert.ok(iv.includes(v), v + " found in the IFC");
  const p = F.attach("18", "s.pdf", brief1().find(f => f.name.endsWith(".pdf")).bytes);
  assert.deepEqual(p.found.map(f => f.key + "=" + f.value), ["title=Capstone 18-1"], "a PDF: its title (the project name), not its bookmarks");
  const sheets = toolText(readFileSync(here("../lessons/14-sheets/fixtures/task-14-sheets-pass.txt"), "utf8"));
  const tx = F.attach("14", "list.txt", enc(sheets));
  assert.deepEqual([...new Set(tx.found.map(f => f.key))], ["Drawn By"], "a sheet list's Drawn By column");
  const cs = F.attach("14", "list.csv", enc(toolText(readFileSync(here("../lessons/14-sheets/fixtures/task-14-sheets-pass.txt"), "utf8"), ",")));
  assert.equal(cs.kind, "csv"); assert.deepEqual([...new Set(cs.found.map(f => f.key))], ["Drawn By"], "the tool's CSV too");
  const cl = new TextDecoder().decode(X.clearFile("csv", enc(toolText("Sheet Number\tDrawn By\r\nA101\tDeniz, Ö.\r\n", ",")), "L14").data);
  assert.equal(cl, '"Sheet Number","Drawn By"\r\n"A101","' + X.MARK + '"\r\n', "a comma inside a quoted cell stays in its cell");
});
test("F-PREVIEW: the plain list holds everything the zip holds", () => {
  const s = ready("Ö2"), files = [F.attach("01", "a.ifc", enc(toolIfc("01"))), F.attach("18", "p.json", brief1().find(f => f.name === "brief-1-project.json").bytes)];
  const p = F.preview(s, files, NOW), z = F.zipEntries(s, files, NOW);
  assert.deepEqual(p.map(x => x.name), z.map(x => x.name));
  assert.deepEqual(p.map(x => x.name), ["answers.json", "aydinlatma-metni.txt", "files/01/L01-o2-1.ifc", "files/18/L18-o2-1.json"]);
});
done("pilot-form.test.mjs");
