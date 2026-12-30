// node bim/tests/pilot-legal.test.mjs: the pilot's notice and consent text meet every requirement of
// bim/pilot/legal-requirements.json that a test can check (testable "yes"). Each such requirement is checked here,
// or named here with the test that checks it, and that test names it too: a new testable requirement fails this test
// until it is covered. The form's words (bim/public/pilot/strings.js) are the same sentences as
// bim/pilot/aydinlatma-ve-riza.md and its English copy; only placeholders, no name, e-mail or phone of a real person.
// Not legal advice: what the lawyer decides stays in the placeholders.
import { readFileSync, readdirSync } from "node:fs";
import { test, done, assert } from "./lib.mjs";
import { F, T, here, ready, NOW } from "./pilot-lib.mjs";
const read = (p) => readFileSync(here(p), "utf8");
const R = JSON.parse(read("../pilot/legal-requirements.json"));
const md = { tr: read("../pilot/aydinlatma-ve-riza.md"), en: read("../pilot/notice-and-consent.en.md") };
const html = read("../public/pilot/index.html"), guide = read("../pilot/egitmen-rehberi.md");
const brief = { tr: read("../pilot/ogrenci-yonergesi.md"), en: read("../pilot/student-brief.en.md") };
const N = T.NOTICE, C = T.CONSENT;
const noticeAll = (l) => N[l].parts.flatMap(([h, ps]) => [h, ...ps]).join("\n");
const part = (l, i) => N[l].parts[i][1].join(" ");

// the checks of this file, by requirement
const here_ = {
  "N-BEFORE": () => {
    assert.ok(html.indexOf('id="s-age"') < html.indexOf('id="s-notice"') && html.indexOf('id="s-notice"') < html.indexOf('id="s-form"'), "the age question, then the notice, then the form");
    const s = F.newState(); s.adult = true; assert.equal(F.stage(s), "notice"); assert.equal(F.draftOf(s, NOW), null);
  },
  "N-CONTROLLER": () => { for (const l of ["tr", "en"]) assert.ok(part(l, 0).includes("[VERİ SORUMLUSU]") && part(l, 0).includes("[İLETİŞİM]"), l); },
  "N-DATA": () => {
    const tr = part("tr", 1), en = part("en", 1);
    // every field the form writes into answers.json is named in the list (a new field fails here until it is)
    const top = { format: null, version: null, saved: ["kaydedildiği gün", "day the zip was saved"], lang: ["formun dili", "form's language"], code: ["katılımcı kodu", "participant code"],
      adult: ["18 yaşında", "18 or over"], notice: ["aydınlatma metnini okuduğunuz ve metnin sürümü", "read the notice and its version"], consent: ["rıza kutusunun durumu", "state of the consent box"],
      lessons: null, general: ["genel yorumunuz", "general comment"] };
    const lesson = { n: null, id: null, optional: null, estimate: null, minutes: ["dakikalar", "minutes"], typed: ["dakikayı kendiniz yazıp yazmadığınız", "typed the minutes yourself"],
      stuck: ["takıldığınız adımlar ve notlarınız", "got stuck and your notes"], check: ["ders dosyası denetiminin sonucu", "lesson file check"], difficulty: ["zorluk puanı", "difficulty score"],
      questions: ["soru puanınız", "question score"], comment: ["ders yorumlarınız", "lesson comments"], files: ["proje dosyası (.json), IFC, paftaların PDF'i, liste metni", "the project file (.json), the IFC, the sheets' PDF, a schedule's text"] };
    const a = F.answers(ready(), [], NOW);
    for (const [map, obj] of [[top, a], [lesson, a.lessons[0]]]) for (const k of Object.keys(obj)) {
      assert.ok(k in map, "answers.json's field " + k + " is in the notice's list (or marked technical here)");
      if (map[k]) { assert.ok(tr.includes(map[k][0]), k + ": " + map[k][0]); assert.ok(en.includes(map[k][1]), k + ": " + map[k][1]); }
    }
    // what is not in the form: the paper code list and notes; and what the form cannot clear
    for (const w of ["kâğıttaki bir listede", "nerede yardım ettiğini", "kişi alanlarını", "proje adını", "PDF'in sayfalarındaki yazılar silinemez"]) assert.ok(tr.includes(w), w);
    for (const w of ["paper list", "where they helped you", "people fields", "project name", "text on a PDF's pages cannot be cleared"]) assert.ok(en.includes(w), w);
    assert.ok(T.S.tr.pdfNote.startsWith("PDF'in sayfalarındaki yazılar temizlenemez"), "the form says it at the file too");
  },
  "N-METHOD-GROUND": () => {
    for (const l of ["tr", "en"]) assert.ok(noticeAll(l).includes("[HUKUKİ SEBEP]"), l);
    assert.ok(!/5 ve 6|5\. ve 6\.|Articles 5 and 6/i.test(noticeAll("tr") + noticeAll("en")), "never 'Articles 5 and 6' in general");
    assert.ok(part("tr", 3).includes("elden") && part("en", 3).includes("in person"), "the method: handed over in person");
    assert.ok(part("tr", 3).includes("Kısmen otomatik yollarla") && part("tr", 3).includes("otomatik olmayan yolla"), "the method's category (Tebliğ m.5/1-i)");
    assert.ok(part("en", 3).includes("Partly by automated means") && part("en", 3).includes("non-automated means"));
    assert.ok(part("tr", 4).includes("Alıntılar için") && part("en", 4).includes("For quotes"), "the quotes' own ground");
  },
  "N-RETENTION": () => { assert.ok(part("tr", 6).includes("[SÜRE]") && part("tr", 6).includes("üç ayı geçmez")); assert.ok(part("en", 6).includes("[SÜRE]") && part("en", 6).includes("not more than three months")); },
  "N-RIGHTS": () => {
    assert.ok(part("tr", 7).includes("Kanun'un 11'inci maddesi kapsamındaki haklarınız") && part("tr", 7).includes("[İLETİŞİM]") && part("tr", 7).includes("otuz gün") && part("tr", 7).includes("ücretsiz"));
    assert.ok(part("tr", 7).includes("yazılı olarak") && part("tr", 7).includes("Kurul'un tarifesindeki ücret"), "in writing (m.13/1); the fee exception (m.13/2)");
    assert.ok(part("en", 7).includes("Article 11") && part("en", 7).includes("thirty days") && part("en", 7).includes("free of charge") && part("en", 7).includes("in writing") && part("en", 7).includes("Board's tariff"));
  },
  "N-ACK-ONLY": () => {
    assert.equal(N.tr.ack, "Aydınlatma metnini okudum, bilgi edindim.");
    for (const t of [noticeAll("tr"), N.tr.ack, md.tr]) assert.ok(!/kabul ediyorum|onaylıyorum/i.test(t), "no acceptance of the notice");
    assert.ok(!/\bI (accept|agree)\b/i.test(noticeAll("en") + N.en.ack), "no acceptance in English");
    assert.equal((html.match(/id="ack"/g) || []).length, 1); assert.ok(!/id="ack"[^>]*checked/.test(html), "the box comes unticked");
  },
  "N-BROWSER-STORAGE": () => {
    const tr = part("tr", 3), en = part("en", 3);
    for (const w of ["yalnızca bu tarayıcıda", F.DRAFT_KEY, "bize hiçbir şey gönderilmez", "eğitmenin bilgisayarına da", "Verilerimi sil", "Ortak bir bilgisayarda", "site verilerini temizlemek", "Yeni proje"]) assert.ok(tr.includes(w), w);
    for (const w of ["only in this browser", F.DRAFT_KEY, "nothing is sent to us", "not to the instructor's computer either", "Delete my data", "On a shared computer", "site data", "New project"]) assert.ok(en.includes(w), w);
    assert.equal(T.S.tr.wipe, "Verilerimi sil");
  },
  "N-PLAIN": () => {
    assert.equal(N.tr.parts.length, N.en.parts.length, "the English copy has the same parts");
    for (const l of ["tr", "en"]) for (const [, ps] of N[l].parts) for (const p of ps) assert.ok(p.length < 420, "short: " + p.slice(0, 40));
    for (const l of ["tr", "en"]) for (const p of N[l].parts.flatMap(([h, ps]) => [h, ...ps]).concat(C[l].intro, [C[l].title, C[l].quotes, N[l].ack, C[l].titleCore, C[l].introCore, C[l].core])) assert.ok(md[l].includes(p), l + ": the same sentence in the markdown: " + p.slice(0, 50));
  },
  "C-ONLY-IF-NEEDED": () => { assert.match(md.tr, /yalnızca avukat alıntı kullanımını açık rızaya dayandırırsa kalır/); assert.match(md.en, /stays only if the lawyer bases the use of quotes on explicit consent/); },
  "C-SEPARATE": () => {
    for (const l of ["tr", "en"]) assert.ok(md[l].indexOf("## " + C[l].title) > md[l].indexOf("- [ ] " + N[l].ack), l + ": below the notice, under its own heading");
    assert.ok(html.indexOf('id="s-consent"') > html.indexOf('id="ack"'), "on the page, below the notice's box");
    assert.notEqual(C.tr.quotes, N.tr.ack);
  },
  "C-SPECIFIC-UNTICKED": () => {
    const boxes = html.match(/<input type="checkbox"[^>]*>/g) || [];
    assert.deepEqual(boxes.map(b => /id="([^"]+)"/.exec(b)[1]), ["ack", "c-core", "c-quotes"], "the notice's box; the pilot's own consent box (hidden unless chosen); one box for quotes");
    assert.ok(boxes.every(b => !/checked/.test(b)), "unticked");
    assert.match(html, /<label class="check" id="c-core-box" hidden>/, "the pilot's own consent box is hidden by default");
    assert.equal(T.CORE_CONSENT, false, "by default the consent part asks only about quotes");
    assert.equal(F.newState().consent.quotes, false); assert.equal(F.answers(ready(), [], NOW).consent.quotes, false);
    assert.match(C.tr.quotes, /kısa alıntıların/); assert.match(C.tr.quotes, /açık rıza veriyorum/);
  },
  "C-CORE-IF-CHOSEN": () => {
    const s = ready();
    assert.equal(F.canSave(s, false).ok, true, "by default no consent is needed to take part");
    assert.equal(F.canSave(s, true).why, "needCore", "with --core-consent the pilot's own box is needed to save");
    s.consent.core = true; assert.equal(F.canSave(s, true).ok, true);
    const t = F.noticeText("tr", s, true);
    assert.ok(t.includes("[x] " + C.tr.core) && t.includes(C.tr.introCore) && !t.includes("işaretlemeseniz de pilota katılırsınız"), "the copy in the zip: the right sentences and boxes");
    assert.ok(!C.tr.introCore.includes("işaretlemeseniz de") && !C.en.introCore.includes("even if you leave it unticked"));
    assert.match(C.tr.core, /açık rıza veriyorum/); assert.notEqual(C.tr.core, N.tr.ack);
    assert.match(read("../../scripts/pilot-form-copy.mjs"), /--core-consent/);
  },
  "C-WITHDRAW": () => {
    assert.ok(C.tr.intro.join(" ").includes("[İLETİŞİM]") && C.tr.intro.join(" ").includes("veri sorumlusuna ulaştığı andan itibaren geçerlidir"));
    assert.ok(C.en.intro.join(" ").includes("from the moment it reaches the data controller"));
  },
  "C-FREE": () => { assert.ok(C.tr.intro.join(" ").includes("derse ya da notunuza hiçbir etkisi yoktur")); assert.ok(C.en.intro.join(" ").includes("no effect on the course or your grade")); },
  "G-OWN-TOOL-ONLY": () => {
    assert.match(guide, /yalnızca bim\.compu\.tr/); assert.match(guide, /Başka bir programın dosyası istenmez/);
    assert.match(brief.tr, /Yalnızca bim\.compu\.tr'yi kullanırsınız; başka bir program gerekmez/); assert.match(brief.en, /You use only\s+bim\.compu\.tr; no other program is needed/);
  },
};
// requirements another test checks (it names the id too)
const elsewhere = {
  "F-OFFLINE": "pilot-offline.test.mjs", "F-DRAFT-LOCAL": "pilot-offline.test.mjs", "F-SHARED-COMPUTER": "pilot-offline.test.mjs", "F-AGE-18": "pilot-form.test.mjs", "F-NO-NAME": "pilot-form.test.mjs",
  "F-NO-SCREENSHOTS": "pilot-form.test.mjs", "F-SPECIAL-DATA-WARNING": "pilot-offline.test.mjs", "F-OWN-FILES-ONLY": "pilot-form.test.mjs", "F-PEOPLE-FIELDS": "pilot-zip.test.mjs",
  "F-PREVIEW": "pilot-form.test.mjs", "F-NO-BRAND": "pilot-offline.test.mjs", "I-LOCAL": "pilot-offline.test.mjs", "I-OUTSIDE-REPO": "pilot-import.test.mjs", "I-AUDIT": "pilot-import.test.mjs",
  "I-RECEIVED-DATE": "pilot-import.test.mjs", "I-DELETE-LOG": "pilot-import.test.mjs",
};
test("every testable requirement is checked: here, or by the test that names it", () => {
  const ids = R.requirements.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique");
  for (const r of R.requirements.filter(r => r.testable === "yes")) {
    assert.ok(here_[r.id] || elsewhere[r.id], r.id + ": no test checks it");
    if (elsewhere[r.id]) assert.ok(read("./" + elsewhere[r.id]).includes(r.id), r.id + ": " + elsewhere[r.id] + " names it");
  }
  for (const id of [...Object.keys(here_), ...Object.keys(elsewhere)]) assert.ok(ids.includes(id), id + " is a requirement");
});
for (const [id, fn] of Object.entries(here_)) test(id, fn);
test("placeholders only: every placeholder in the texts, no e-mail address or phone number in the pilot's files", () => {
  for (const p of R.placeholders) assert.ok(T.PLACEHOLDERS.includes(p), p);
  for (const p of T.PLACEHOLDERS) assert.ok(noticeAll("tr").includes(p) || p === "[KATILIMCI KODU]" && part("tr", 1).includes(p), p + " in the notice");
  const files = [...readdirSync(here("../pilot/")).map(f => "../pilot/" + f), ...readdirSync(here("../public/pilot/")).map(f => "../public/pilot/" + f)];
  for (const f of files) {
    const t = read(f);
    assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/.test(t), f + ": no e-mail address");
    assert.ok(!/(\+90|0)\s?\(?5\d\d\)?\s?\d{3}\s?\d{2}\s?\d{2}/.test(t), f + ": no phone number");
  }
  assert.ok(!/DRAFT|TASLAK/.test("") && /TASLAK/.test(md.tr) && /DRAFT/.test(md.en) && /TASLAK/.test(N.tr.draft), "marked as a draft for a lawyer");
});
done("pilot-legal.test.mjs");
