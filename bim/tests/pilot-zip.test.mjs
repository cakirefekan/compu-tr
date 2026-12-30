// node bim/tests/pilot-zip.test.mjs: the pilot form's zip (core/zip.js writes it, scripts/unzip.mjs reads it back) and
// the clearing of the files that go into it (bim/public/pilot/files.js; F-PEOPLE-FIELDS). A saved zip opens to
// answers.json, the notice the student read and the files, renamed; a file is cleared unless the student unticked it;
// a cleared file has none of the invented person left, keeps its size where it must (PDF) and still passes its lesson
// file check as before (lessons 01-07, and lesson 18's brief 1 package); the reader refuses a name that climbs out of
// the zip and a damaged entry.
import { test, done, assert } from "./lib.mjs";
import { F, X, here, enc, dec, unzip, toolIfc, brief1, personalIfc, personalProject, ready, NOW, INVENTED } from "./pilot-lib.mjs";
const { zip } = await import(here("../../core/zip.js"));
const { lessonById } = await import(here("../public/app/check/lessons.js"));
const ids = (r) => r.results.map(x => x.id + ":" + x.ok).sort();
const gone = (text) => [INVENTED.person, INVENTED.org, INVENTED.mail, "deniz", "Desktop"].filter(v => text.includes(v));
const tests = [];
const atest = (name, fn) => tests.push([name, fn]);

test("round trip: the zip holds answers.json, the notice and the files, under their new names", () => {
  const s = ready("Ö1"); s.lessons["01"].difficulty = 2; s.lessons["01"].comment = "akslar kolaydı"; s.consent.quotes = true;
  const files = [F.attach("01", "Deniz-L01.ifc", enc(toolIfc("01"))), F.attach("05", "x.ifc", enc(toolIfc("05")))];
  files[0].clear = false;
  const e = unzip(F.saveZip(s, files, NOW));
  assert.deepEqual(e.map(x => x.name), ["answers.json", "aydinlatma-metni.txt", "files/01/L01-o1-1.ifc", "files/05/L05-o1-1.ifc"]);
  assert.ok(!e.some(x => x.name.includes("Deniz")), "the student's own file name is not kept");
  const a = JSON.parse(dec(e[0].data));
  assert.equal(a.format, "compu-bim-pilot"); assert.equal(a.code, "Ö1"); assert.equal(a.saved, "2027-01-10"); assert.equal(a.consent.quotes, true);
  const l1 = a.lessons.find(l => l.n === "01");
  assert.equal(l1.difficulty, 2); assert.equal(l1.comment, "akslar kolaydı");
  assert.deepEqual(l1.files, [{ name: "files/01/L01-o1-1.ifc", kind: "ifc", cleared: false }]);
  assert.equal(dec(e[2].data), toolIfc("01"), "an unticked file goes in as it was");
  const n = dec(e[1].data);
  assert.ok(n.includes(T_ack("tr")) && n.includes(T_ack("en")), "the notice in both languages, with the acknowledgement");
});
function T_ack(lang) { return F.noticeText(lang).split("\n").find(l => l.startsWith("[x] ")); }
test("IFC: the invented person, the e-mail and the path are cleared; the lesson checks read it as before", () => {
  for (const n of ["01", "02", "03", "05", "06", "07"]) {
    const raw = personalIfc(toolIfc(n)), c = X.clearFile("ifc", enc(raw), "L" + n), t = dec(c.data);
    assert.deepEqual(gone(t), [], n + ": nothing of the person left");
    assert.ok(c.cleared.length >= 5, n + ": what was cleared is listed");
    assert.match(t, new RegExp(`FILE_NAME\\('L${n}\\.ifc'`), n + ": the file's name is the label");
    assert.deepEqual(X.auditOf("ifc", c.data), [], n + ": the audit finds nothing");
    const entry = lessonById(n), before = entry.check(toolIfc(n)), after = entry.check(t);
    assert.ok(before.ok && after.ok, n + ": passes before and after"); assert.deepEqual(ids(after), ids(before), n + ": the same results");
    assert.deepEqual(X.clearFile("ifc", c.data, "L" + n).cleared, [], n + ": clearing twice changes nothing");
  }
});
test("project file: people fields become " + X.MARK + ", the name becomes the label; the rest is the same", () => {
  const raw = personalProject(dec(brief1().find(f => f.name === "brief-1-project.json").bytes));
  const c = X.clearFile("project", enc(raw), "L18"), p = JSON.parse(dec(c.data)), q = JSON.parse(raw);
  assert.deepEqual(gone(dec(c.data)), []);
  assert.equal(p.name, "L18"); assert.equal(p.info.author, X.MARK); assert.equal(p.info.clientName, X.MARK); assert.equal(p.sheets[0].values.drawnBy, X.MARK); assert.equal(p.revisions[0].issuedBy, X.MARK);
  assert.equal(p.info.projectNumber, q.info.projectNumber, "not a people field: kept");
  assert.deepEqual(p.elements, q.elements); assert.equal(p.guid, q.guid);
  assert.deepEqual(X.auditOf("project", c.data), []);
  assert.ok(X.auditOf("project", enc(raw)).length >= 5, "the audit finds the uncleared fields");
});
test("PDF: the title becomes the label in the same bytes, the author is blanked, the length stays", () => {
  const pdf = brief1().find(f => f.name.endsWith(".pdf")).bytes, c = X.clearFile("pdf", pdf, "L18"), s = new TextDecoder("latin1").decode(c.data);
  assert.equal(c.data.length, pdf.length);
  assert.match(s, /<< \/Title \(L18\) +\/Creator \(bim\.compu\.tr\)/);
  assert.ok(s.includes("/Title (A101 Ground floor plan)"), "a bookmark's title stays");
  // the tool writes no author; a file that had one (made up here: its offsets do not matter for this) gets it blanked
  const latin = new TextDecoder("latin1").decode(pdf).replace("/Creator (bim.compu.tr)", "/Creator (bim.compu.tr) /Author (Deniz)");
  const ca = X.clearFile("pdf", Uint8Array.from(latin, ch => ch.charCodeAt(0)), "L18");
  assert.ok(!new TextDecoder("latin1").decode(ca.data).includes("Deniz") && ca.cleared.includes("PDF author"));
});
test("text: a sheet list's Drawn By column is cleared; a schedule without people stays as it is", () => {
  const list = enc("Sheet Number\tSheet Name\tDrawn By\tCurrent Revision\r\nA101\tPlan\tDeniz\t1\r\n"), c = X.clearFile("text", list, "L14");
  assert.equal(dec(c.data), "Sheet Number\tSheet Name\tDrawn By\tCurrent Revision\r\nA101\tPlan\t" + X.MARK + "\t1\r\n");
  const door = brief1().find(f => f.name === "brief-1-door.txt").bytes;
  assert.deepEqual(X.clearFile("text", door, "L18").data, door);
  assert.deepEqual(X.auditOf("text", enc("Mark\tComment\r\nD-01\tdeniz@example.com\r\n")).map(b => b.where), ["e-mail address"]);
});
atest("lesson 18: brief 1's package, cleared in the form, gets the same check results as before (but the portfolio, which the form does not take)", async () => {
  const pkg = brief1(), entry = lessonById("18.1");
  const before = await entry.checkFiles(pkg);
  const s = ready("Ö3"), files = pkg.map(f => F.attach("18", f.name, f.bytes));
  assert.ok(files.every(f => !f.refused), "every file of the package is taken");
  const e = unzip(F.saveZip(s, files, NOW)).filter(x => x.name.startsWith("files/"));
  const after = await entry.checkFiles(e.map(x => ({ name: x.name.replace(/^.*\//, ""), bytes: x.data })));
  assert.ok(after.ok, JSON.stringify(after.results.filter(r => !r.ok)));
  assert.deepEqual(ids(after), ids(before));
  const proj = e.filter(x => x.name.endsWith(".json")).map(x => JSON.parse(dec(x.data)));
  assert.ok(proj.every(p => p.name === "L18"), "the project name is the label in every project file");
});
test("the reader: a name that climbs out, and a damaged entry, are refused", () => {
  const z = zip([{ name: "aa/b.txt", data: "x" }]), b = Uint8Array.from(z), bad = Uint8Array.from(z);
  for (let i = 0; i + 2 < b.length; i++) if (b[i] === 97 && b[i + 1] === 97 && b[i + 2] === 47) { b[i] = 46; b[i + 1] = 46; }
  assert.throws(() => unzip(b), /outside the zip/);
  const at = new TextDecoder("latin1").decode(bad).indexOf("aa/b.txt") + 8; bad[at] ^= 0xff;
  assert.throws(() => unzip(bad), /damaged|broken/);
  assert.throws(() => unzip(enc("not a zip")), /not a zip/);
});
for (const [name, fn] of tests) await fn().then(() => test(name, () => {}), (e) => test(name, () => { throw e; }));
done("pilot-zip.test.mjs");
