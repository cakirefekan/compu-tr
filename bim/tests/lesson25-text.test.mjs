// node bim/tests/lesson25-text.test.mjs: lesson 25 (the portfolio) says what K21.r asks, in both languages, and keeps
// the lesson's rules. K21.r is knowledge only (objectives.json "concept"): the tool does not do it, so this test of the
// lesson's text is its kernel side (bim/tests/coverage.json).
//   - every page says the portfolio was made in a learning tool and is not a certificate;
//   - the explanation says why the history and the open files are evidence, why the brief's check gives no mark, and
//     the limit of the path (years of practice on real projects);
//   - its one claim about a standard is what IFC is, in the words of the IFC documentation's introduction (the source
//     row is kept outside the repository), and no page says IFC opens "in every program"; IDS is said to come later;
//   - four Diátaxis parts per language with the same objectives and terms; no link to another site; no sources.md.
import { readFileSync, existsSync } from "node:fs";
import { test, done, assert } from "./lib.mjs";
const L = new URL("../lessons/25-portfolio/", import.meta.url);
const read = (f) => readFileSync(new URL(f, L), "utf8");
const flat = (s) => s.replace(/\n> ?/g, " ").replace(/\s+/g, " ");
const EN = ["en/1-tutorial.md", "en/2-how-to.md", "en/3-reference.md", "en/4-explanation.md"], TR = ["tr/1-ogretici.md", "tr/2-nasil-yapilir.md", "tr/3-basvuru.md", "tr/4-aciklama.md"];

test("K21.r: every page says the portfolio was made in a learning tool and is not a certificate, in both languages", () => {
  for (const f of EN) { const t = flat(read(f)); assert.match(t, /[Mm]ade in a learning tool/, f); }
  for (const f of TR) { const t = flat(read(f)); assert.match(t, /[Bb]ir eğitim aracında yapıldı/, f); }
  for (const f of [EN[0], EN[1], EN[2], EN[3]]) assert.match(flat(read(f)), /not a certificate/, f);
  for (const f of TR) assert.match(flat(read(f)), /sertifika değil/, f);
});
test("K21.r: the explanation says why the history and the open files are evidence, why the check gives no mark, and the limit of the path", () => {
  const en = flat(read(EN[3])), tr = flat(read(TR[3]));
  for (const h of ["## Evidence, not a certificate", "## Why the history counts", "## Why the open files count", "## Why the check gives no mark", "## Why personal data stays out"]) assert.ok(en.includes(h), h);
  for (const h of ["## Kanıt, sertifika değil", "## Geçmiş neden önemli", "## Açık dosyalar neden önemli", "## Denetim neden not vermez", "## Kişisel veri neden dışarıda kalır"]) assert.ok(tr.includes(h), h);
  assert.match(en, /years of practice on real projects/); assert.match(tr, /gerçek projelerde.*yılların pratiğinden/);
  assert.match(en, /hard to invent afterwards/); assert.match(tr, /sonradan uydurmak zordur/);
  assert.match(en, /does not judge quality or give a grade/); assert.match(tr, /not vermez/);
});
test("lesson 25: one claim about a standard, IFC's, as its documentation says it; IDS comes later; no 'every program'", () => {
  for (const f of [...EN, ...TR]) {
    const t = flat(read(f));
    if (/IFC/.test(t) && f.startsWith("en/") && !/2-how-to/.test(f)) assert.match(t, /open international standard for sharing BIM data/, f);
    if (/IFC/.test(t) && f.startsWith("tr/") && !/2-nasil/.test(f)) assert.match(t, /BIM verisini paylaşmak için açık (bir )?uluslararası (bir )?standarttır/, f);
    assert.ok(!/every (program|tool|software)|any (program|software)|her programda|bütün programlarda/i.test(t), f + ": no claim that every program opens it");
    assert.ok(!/https?:\/\//.test(t), f + ": no link");
  }
  assert.match(flat(read(EN[1])), /Checking with IDS comes later/); assert.match(flat(read(TR[1])), /IDS ile denetim daha sonra gelecek/);
});
test("lesson 25: four parts per language, the same objectives and terms; no sources.md in the repository", () => {
  const fm = (f) => { const m = /^---\n([\s\S]*?)\n---/.exec(read(f)); return { o: /^objectives: (.*)$/m.exec(m[1])[1], t: /^terms: (.*)$/m.exec(m[1])[1], kind: /^kind: (.*)$/m.exec(m[1])[1] }; };
  const all = [...EN, ...TR].map(fm);
  for (const x of all) { assert.equal(x.o, "[K21.p, K21.q, K21.r]"); assert.equal(x.t, all[0].t); }
  assert.deepEqual(all.map(x => x.kind), ["tutorial", "how-to", "reference", "explanation", "tutorial", "how-to", "reference", "explanation"]);
  assert.ok(!existsSync(new URL("sources.md", L)));
});
done("lesson25-text.test.mjs");
