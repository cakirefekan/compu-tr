// node bim/tests/pilot-import.test.mjs: the instructor's import (scripts/pilot-import.mjs) on synthetic zips made with
// the form's own functions. I-OUTSIDE-REPO: it refuses a folder inside this repository or any git working tree and
// writes nothing there. I-AUDIT: it clears the people fields again (a file the student left uncleared too), and holds
// back a file in which something still looks personal. It runs the lesson file checks on what it keeps, writes the
// summary (times against the lessons' estimates, the student's check result beside the checker's, difficulty, stuck
// points; free text only with the quotes consent; no value the audit found). I-RECEIVED-DATE: the receipt by code,
// with the date by which it must be deleted (at most three months). I-DELETE-LOG: --delete removes a code's folder and
// logs one line with no name. Zips without 18+, without the notice, or not the form's are refused. I-LOCAL: the
// import's files load no network module (pilot-offline.test.mjs scans them).
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, done, assert } from "./lib.mjs";
import { F, here, enc, dec, toolIfc, toolText, brief1, personalIfc, personalProject, ready, NOW, INVENTED } from "./pilot-lib.mjs";
const I = await import(here("../../scripts/pilot-import.mjs"));
const { fileURLToPath } = await import("node:url");
const repo = fileURLToPath(here("../../"));
const work = mkdtempSync(join(tmpdir(), "pilot-import-")), results = [];
const atest = (name, fn) => results.push([name, fn]);
const quiet = async (fn) => { const e = console.error; console.error = () => {}; try { return await fn(); } finally { console.error = e; } };

// two students: Ö1 times lesson 01 and hands in an IFC with an invented person in it, uncleared, and a schedule text
// with an e-mail address in it; Ö2 does lesson 18's brief 1, without the quotes consent
function zipOne() {
  const s = ready("Ö1"); s.consent.quotes = true;
  const x = s.lessons["01"]; x.parts.tutorial.typed = 70; x.parts.reading.ms = 40 * 60000; x.difficulty = 3; x.correct = 60; x.check.result = "pass";
  x.stuck.push({ part: "tutorial", step: "4", text: "katman sırası" }); x.comment = "Adım 4 uzun.";
  const ifc = F.attach("01", "ev.ifc", enc(personalIfc(toolIfc("01")))); ifc.clear = false;
  const txt = F.attach("01", "liste.txt", enc(toolText("Mark\tComment\r\nD-01\t" + INVENTED.mail + "\r\n")));
  return F.saveZip(s, [ifc, txt], NOW);
}
function zipTwo() {
  const s = ready("Ö2"); const x = s.lessons["18"]; x.parts.tutorial.typed = 500; x.parts.reading.typed = 80; x.check.result = "fail"; x.comment = "Gizli yorum";
  const files = brief1().map(f => F.attach("18", f.name, f.name === "brief-1-project.json" ? enc(personalProject(dec(f.bytes))) : f.bytes));
  return F.saveZip(s, files, NOW);
}
const zdir = join(work, "zips"); mkdirSync(zdir);
writeFileSync(join(zdir, "pilot-o1-2027-01-10.zip"), zipOne());
writeFileSync(join(zdir, "pilot-o2-2027-01-10.zip"), zipTwo());

test("I-OUTSIDE-REPO: a folder in the repository, or in any git working tree, is refused", () => {
  assert.match(I.refuseFolder(join(repo, "bim", "tests", "fixtures", "pilot")), /inside this repository/);
  assert.match(I.refuseFolder(repo), /inside this repository/);
  assert.match(I.refuseFolder(join(repo, "bim", "..", "scripts", "not-yet")), /inside this repository/, "a folder that does not exist yet");
  const g = join(work, "elsewhere"); mkdirSync(join(g, ".git"), { recursive: true });
  assert.match(I.refuseFolder(join(g, "out", "deeper")), /git working tree/);
  assert.equal(I.refuseFolder(join(work, "out")), null);
  assert.match(I.refuseFolder(""), /no folder/);
});
atest("I-OUTSIDE-REPO: the command refuses and writes nothing inside the repository", async () => {
  const target = join(repo, "bim", "tests", "pilot-import-must-not-exist");
  assert.equal(await quiet(() => I.main(["--out", target, zdir])), 2);
  assert.ok(!existsSync(target), "nothing written");
});
const out = join(work, "out");
atest("the import: files cleared again, the audit holds back what still looks personal, the checks run, the summary", async () => {
  assert.equal(await quiet(() => I.main(["--out", out, "--received", "2027-01-11", "--pilot-end", "2027-02-01", "--keep-days", "30", zdir])), 0);
  assert.deepEqual(readdirSync(out).sort(), ["o1", "o2", "ozet.md", "teslim-kaydi.json"]);
  assert.deepEqual(readdirSync(join(out, "o1")).sort(), ["01", "answers.json", "import.json"]);
  const rec = readFileSync(join(out, "o1", "import.json"), "utf8");
  assert.ok(!rec.includes(INVENTED.mail) && !rec.includes("ISO-10303-21"), "the record holds no file and no value the audit found");
  const ifc = readFileSync(join(out, "o1", "01", "L01-o1-1.ifc"), "utf8");
  for (const v of [INVENTED.person, INVENTED.org, INVENTED.mail, "deniz"]) assert.ok(!ifc.includes(v), "the IFC the student left uncleared is cleared: " + v);
  assert.ok(!existsSync(join(out, "o1", "01", "L01-o1-2.txt")), "the text with an e-mail address is held back");
  const p18 = readdirSync(join(out, "o2", "18"));
  assert.equal(p18.length, brief1().length, "the package is kept");
  for (const f of p18) { const t = readFileSync(join(out, "o2", "18", f), "latin1"); assert.ok(!t.includes("Deniz") && !t.includes(INVENTED.mail), f + " has no invented person"); }
  const md = readFileSync(join(out, "ozet.md"), "utf8");
  for (const v of [INVENTED.person, INVENTED.mail, "deniz", "Gizli yorum"]) assert.ok(!md.includes(v), "the summary does not show " + v);
  assert.ok(md.includes("katman sırası") && md.includes("Adım 4 uzun."), "free text with the quotes consent is shown");
  assert.ok(md.includes("[metin: alıntı rızası yok]"), "free text without it is not");
  assert.match(md, /\| Ö1 \| 70\* \| 40 \| - \| 110 \/ 110 \| 3 \| 60 \/ 64 \| geçti \| geçti \| aynı \|/, "lesson 01: minutes against the estimate, the check beside the checker's");
  assert.match(md, /\| Ö2 \| 500\* \| 80\* \| - \| 580 \/ 575 \| - \| - \/ 15 \| hata \| uyarılarla geçti \(deliver:portfolio\) \| \*\*farklı\*\* \|/, "lesson 18: the package checked; a disagreement is marked");
  assert.match(md, /\| 01 \| 1 \| 70 \/ 60 \| 40 \/ 50 \| - \| 110 \/ 110 \| \+0 \| 3\.0 \|/, "the table of means");
  assert.match(md, /Ö1 L01-o1-2\.txt: temizledikten sonra kişisel görünen alan kaldı: e-mail address/, "the held file is named, its value is not");
  const r = JSON.parse(readFileSync(join(out, "teslim-kaydi.json"), "utf8"));
  assert.deepEqual(r.codes["Ö1"], { received: "2027-01-11", saved: "2027-01-10", deleteBy: "2027-03-03" });
  const a = JSON.parse(readFileSync(join(out, "o1", "answers.json"), "utf8"));
  assert.equal(a.code, "Ö1");
});
atest("the command's clear errors: a missing zip, --keep-days without --pilot-end, a bad code to delete", async () => {
  const msgs = [], e = console.error; console.error = (m) => msgs.push(String(m));
  try {
    assert.equal(await I.main(["--out", join(work, "out4"), join(work, "no-such.zip")]), 2);
    assert.equal(await I.main(["--out", join(work, "out4"), "--keep-days", "30", zdir]), 2);
    assert.equal(await I.main(["--out", join(work, "out4"), "--delete", "Ali"]), 2);
  } finally { console.error = e; }
  assert.match(msgs[0], /no such zip or folder/); assert.match(msgs[1], /go together/); assert.match(msgs[2], /not a participant code/);
  assert.ok(!existsSync(join(work, "out4")));
});
atest("a hand-made zip: an extra entry is counted (not named) and not written; extra fields are not kept", async () => {
  const { zip } = await import(here("../../core/zip.js"));
  const a = F.answers(ready("Ö4"), [], NOW); a.secret = "Deniz"; a.lessons[0].extra = "x"; a.lessons[0].minutes.tutorial = "lots";
  const d = join(work, "hand"); mkdirSync(d);
  writeFileSync(join(d, "h.zip"), zip([{ name: "answers.json", data: JSON.stringify(a) }, { name: "Deniz-foto.png", data: "x" }]));
  assert.equal(await quiet(() => I.main(["--out", join(work, "out5"), d])), 0);
  const kept = readFileSync(join(work, "out5", "o4", "answers.json"), "utf8"), md = readFileSync(join(work, "out5", "ozet.md"), "utf8");
  assert.ok(!kept.includes("secret") && !kept.includes("extra") && !kept.includes("Deniz"), "only the form's fields");
  assert.equal(JSON.parse(kept).lessons[0].minutes.tutorial, 0, "a number where the form writes a number");
  assert.match(md, /Ö4: zip'teki 1 girdi okunmadı \(formun yazmadığı dosyalar; türleri: png\)/); assert.ok(!md.includes("Deniz"), "the entry's name is not written");
  assert.deepEqual(readdirSync(join(work, "out5", "o4")).sort(), ["answers.json", "import.json"]);
});
atest("I-RECEIVED-DATE: more than three months is refused", async () => {
  assert.equal(await quiet(() => I.main(["--out", join(work, "out2"), "--pilot-end", "2027-02-01", "--keep-days", "120", zdir])), 2);
  assert.ok(!existsSync(join(work, "out2")));
});
atest("refused zips: no 18+, no notice, not the form's, an older zip of the same code", async () => {
  const s = ready("Ö5"); s.adult = false;
  assert.match(I.readPilotZip(F.saveZip(s, [], NOW)).refused, /18\+/);
  const n = ready("Ö5"); n.noticeRead = false;
  assert.match(I.readPilotZip(F.saveZip(n, [], NOW)).refused, /notice/);
  assert.match(I.readPilotZip(enc("PK nothing")).refused, /not a pilot zip/);
  const { zip } = await import(here("../../core/zip.js"));
  assert.match(I.readPilotZip(zip([{ name: "answers.json", data: '{"format":"other"}' }])).refused, /format/);
  assert.match(I.readPilotZip(zip([{ name: "answers.json", data: JSON.stringify({ ...F.answers(ready("Ali"), [], NOW) }) }])).refused, /code/);
  const d = join(work, "twice"); mkdirSync(d);
  writeFileSync(join(d, "a.zip"), zipOne()); writeFileSync(join(d, "b.zip"), zipOne());
  await quiet(() => I.main(["--out", join(work, "out3"), d]));
  assert.match(readFileSync(join(work, "out3", "ozet.md"), "utf8"), /Reddedildi: a\.zip: an older zip of the same code/);
});
atest("I-DELETE-LOG: --delete removes a code's folder and logs one line, with no name", async () => {
  assert.equal(await quiet(() => I.main(["--out", out, "--delete", "ö1"])), 0);
  assert.ok(!existsSync(join(out, "o1")) && existsSync(join(out, "o2")));
  const log = readFileSync(join(out, "silme-kaydi.csv"), "utf8").trim().split("\n");
  assert.equal(log[0], "tarih,katilimci_kodu,ne_silindi"); assert.equal(log.length, 2); assert.match(log[1], /^\d{4}-\d\d-\d\d,Ö1,/);
  assert.ok(JSON.parse(readFileSync(join(out, "teslim-kaydi.json"), "utf8")).codes["Ö1"].deleted, "the receipt says it was deleted");
  const md = readFileSync(join(out, "ozet.md"), "utf8");
  assert.ok(!md.includes("Ö1") && !md.includes("katman sırası") && !md.includes("Adım 4 uzun."), "ozet.md is written again without the deleted code");
  assert.ok(md.includes("| Ö2 |"), "the other code stays in it");
  // the zips are still in the folder: importing again does not bring the deleted code back
  assert.equal(await quiet(() => I.main(["--out", out, zdir])), 0);
  assert.ok(!existsSync(join(out, "o1")), "a deleted code is not read again");
  const again = readFileSync(join(out, "ozet.md"), "utf8");
  assert.match(again, /Reddedildi: pilot-o1-2027-01-10\.zip: Ö1 was deleted on \d{4}-\d\d-\d\d: not read again/);
  assert.ok(!again.includes("katman sırası"));
  assert.ok(JSON.parse(readFileSync(join(out, "teslim-kaydi.json"), "utf8")).codes["Ö1"].deleted, "its deleted mark stays");
  assert.equal(JSON.parse(readFileSync(join(out, "teslim-kaydi.json"), "utf8")).codes["Ö2"].deleteBy, "2027-03-03", "a later import keeps the deletion date");
  assert.equal(await quiet(() => I.main(["--out", join(repo, "bim"), "--delete", "Ö2"])), 2, "the delete command keeps the folder rule");
});
atest("the instructor's local copy (scripts/pilot-form-copy.mjs): outside the repository only; the placeholders filled there, never here", async () => {
  const { copyForm } = await import(here("../../scripts/pilot-form-copy.mjs"));
  assert.throws(() => copyForm(join(repo, "bim", "pilot-copy")), /inside this repository/);
  assert.throws(() => copyForm(join(work, "c1"), { "[NOT ONE]": "x" }), /not a placeholder/);
  const r = copyForm(join(work, "c2"), { "[VERİ SORUMLUSU]": "Örnek Kurs", "[SÜRE]": "30 gün" });
  const s = readFileSync(join(r.dir, "pilot", "strings.js"), "utf8");
  assert.ok(s.includes("Veri sorumlusu: Örnek Kurs.") && s.includes("en geç pilot bittikten 30 gün sonra"));
  assert.deepEqual(r.left, ["[İLETİŞİM]", "[KATILIMCI KODU]", "[HUKUKİ SEBEP]", "[RAPORU OKUYANLAR]"]);
  assert.ok(s.includes("export const CORE_CONSENT = false;"), "the consent part asks only about quotes by default");
  const c3 = copyForm(join(work, "c3"), {}, { coreConsent: true });
  assert.ok(readFileSync(join(c3.dir, "pilot", "strings.js"), "utf8").includes("export const CORE_CONSENT = true;"), "--core-consent: the second box, in the copy only");
  assert.ok(existsSync(join(r.dir, "index.html")) && existsSync(join(r.dir, "core", "zip.js")), "the tool is copied too");
  assert.ok(readFileSync(here("../public/pilot/strings.js"), "utf8").includes("Veri sorumlusu: [VERİ SORUMLUSU]."), "the repository keeps the placeholder");
});
for (const [name, fn] of results) { let e = null; try { await fn(); } catch (x) { e = x; } test(name, () => { if (e) throw e; }); }
rmSync(work, { recursive: true, force: true });
done("pilot-import.test.mjs");
