// node bim/tests/lesson18-text.test.mjs: lesson 18 (the capstone projects) and its rubric.
//   - K21.c (knowledge only, objectives.json "concept"; this test of the lesson's text and of rubric.json is its kernel
//     side): the explanation says evidence is not a grade, names the rubric's criteria and the three routes (automatic
//     evidence only, peer review, instructor review with a short defence of three to five questions) and the honest
//     limit, in both languages; the rubric file has its shape (eight criteria, four levels with anchors in both
//     languages, what the automatic evidence covers, equal to the checker's EVIDENCE, and what a reviewer judges; three
//     routes; a defence of three to five questions);
//   - the lesson contract: four Diátaxis parts per language with the same front matter (K21.a, K21.b, K21.c), the
//     briefs on the reference pages give the checker's values (BRIEFS), IDS is said to come later, the deliverable
//     package is not called the ISO 21597-1 format, no sources.md in the repository, few links and only to
//     buildingSMART or the ISO catalogue, no task in another program;
//   - the questions: at least four per objective (K21.a and K21.b are skills, K21.c knowledge), both languages,
//     scenarios, unique ids L18-NN.
import { test, done, assert } from "./lib.mjs";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const C = await import("../public/app/check/checks-capstone.js");
const L = new URL("../lessons/18-capstone-projects/", import.meta.url);
const read = (f) => readFileSync(new URL(f, L), "utf8");
const EN = { tutorial: "en/1-tutorial.md", howto: "en/2-how-to.md", reference: "en/3-reference.md", explanation: "en/4-explanation.md" };
const TR = { tutorial: "tr/1-ogretici.md", howto: "tr/2-nasil-yapilir.md", reference: "tr/3-basvuru.md", explanation: "tr/4-aciklama.md" };
const flat = (s) => s.replace(/\s+/g, " ");
const rubric = JSON.parse(read("rubric.json"));

test("K21.c: the explanation says the automatic evidence is not a grade and names the three routes and the defence, in both languages", () => {
  const en = flat(read(EN.explanation)), tr = flat(read(TR.explanation));
  for (const w of ["Evidence is not a grade", "evidence complete", "Automatic evidence only", "Peer review", "Instructor review with a short defence", "three to five short questions", "copying", "reviewer"]) assert.ok(en.includes(w), "en: " + w);
  for (const w of ["Kanıt bir not değildir", "kanıt tamam", "Yalnız otomatik kanıt", "Akran değerlendirmesi", "Kısa savunmalı eğitmen değerlendirmesi", "üç ile beş kısa soru", "kopyaya karşı", "değerlendirici"]) assert.ok(tr.includes(w), "tr: " + w);
  for (const c of rubric.criteria) { assert.ok(en.includes(c.name.en.toLowerCase()), "en names criterion " + c.id); assert.ok(tr.includes(c.name.tr.toLocaleLowerCase("tr")), "tr names criterion " + c.id); }
});

test("K21.c: the honest limit: a capstone shows competence in this tool and open BIM ideas, expertise needs practice on real projects; not a certificate", () => {
  for (const f of [EN.tutorial, EN.explanation]) { const t = flat(read(f)); assert.ok(/competence in this tool and in open BIM ideas/.test(t) && /not a certificate/.test(t) && /practice/.test(t), f); }
  for (const f of [TR.tutorial, TR.explanation]) { const t = flat(read(f)); assert.ok(/bu araçta ve açık BIM kavramlarında yeterli/.test(t) && /sertifika değildir/.test(t) && /pratik/.test(t), f); }
  assert.ok(rubric.limit.tr && rubric.limit.en && /expertise/.test(rubric.limit.en));
});

test("K21.c: the rubric file: eight criteria, four levels with anchors, automatic evidence equal to the checker's, a reviewer's part, three routes and a defence", () => {
  assert.equal(rubric.lesson, "18-capstone-projects"); assert.ok(rubric.note.tr && rubric.note.en && /agreement not measured/i.test(rubric.note.en) && /not on students' work/.test(rubric.note.en) && /öğrenci işleri üzerinde değil/.test(rubric.note.tr));
  assert.deepEqual(rubric.levels.map(l => l.level), [0, 1, 2, 3]); for (const l of rubric.levels) assert.ok(l.name.tr && l.name.en);
  const ids = rubric.criteria.map(c => c.id);
  assert.deepEqual(ids, ["brief", "model", "information", "documentation", "exchange", "history", "package", "decisions"]);
  for (const c of rubric.criteria) {
    assert.ok(c.name.tr && c.name.en, c.id + " name"); for (const k of ["what", "reviewer"]) assert.ok(c[k].tr && c[k].en && c[k].tr !== c[k].en, c.id + " " + k);
    assert.deepEqual(Object.keys(c.anchors), ["0", "1", "2", "3"], c.id); for (const a of Object.values(c.anchors)) assert.ok(a.tr && a.en, c.id + " anchor");
    assert.deepEqual(c.auto, C.EVIDENCE[c.id] || [], c.id + ": the automatic evidence is the checker's");
  }
  assert.deepEqual(Object.keys(C.EVIDENCE).sort(), ids.filter(id => rubric.criteria.find(c => c.id === id).auto.length).sort(), "every evidence group is a criterion");
  assert.deepEqual(ids.filter(id => !C.EVIDENCE[id]), ["brief", "decisions"], "judged by people only");
  assert.deepEqual(rubric.routes.map(r => r.id), ["auto", "peer", "instructor"]);
  for (const r of rubric.routes) for (const k of ["name", "who", "result"]) assert.ok(r[k].tr && r[k].en, r.id + " " + k);
  assert.ok(/not a grade/.test(rubric.routes[0].result.en));
  const d = rubric.routes[2].defence; assert.ok(d.min === 3 && d.max === 5 && d.questions.length >= d.min && d.questions.length <= d.max);
  for (const q of d.questions) assert.ok(q.tr && q.en);
  // (the how-to's defence questions are the rubric's)
  for (const q of d.questions) { assert.ok(flat(read(EN.howto)).includes(q.en), "how-to: " + q.en); assert.ok(flat(read(TR.howto)).includes(q.tr), "nasıl yapılır: " + q.tr); }
});

test("four Diátaxis parts per language with the same front matter; the objectives K21.a, K21.b, K21.c", () => {
  const front = (f) => /^---\n([\s\S]*?)\n---/.exec(read(f))[1];
  const KIND = { tutorial: "tutorial", howto: "how-to", reference: "reference", explanation: "explanation" };
  for (const k of Object.keys(EN)) {
    const a = front(EN[k]), b = front(TR[k]);
    for (const key of ["lesson", "kind", "objectives", "terms", "minutes"]) assert.equal(new RegExp("^" + key + ": (.*)$", "m").exec(a)[1], new RegExp("^" + key + ": (.*)$", "m").exec(b)[1], k + " " + key);
    assert.match(a, /^objectives: \[K21\.a, K21\.b, K21\.c\]$/m); assert.match(a, new RegExp("^kind: " + KIND[k] + "$", "m")); assert.match(a, /^lesson: 18-capstone-projects$/m);
  }
  assert.match(front(EN.tutorial), /^tool: bim\.compu\.tr$/m);
  assert.ok(!existsSync(new URL("sources.md", L)), "where the facts come from is kept outside the repository");
  assert.deepEqual(readdirSync(L).sort(), ["README.md", "check.mjs", "en", "fixtures", "questions.json", "rubric.json", "tr"]);
});

test("the reference pages give the briefs' values the checker reads, in both languages", () => {
  for (const f of [EN.reference, TR.reference]) {
    const t = flat(read(f));
    for (const b of Object.values(C.BRIEFS)) {
      assert.ok(t.includes("(" + (f.startsWith("en") ? "brief " : "brif ") + b.n + ")"), f + ": brief " + b.n);
      if (b.projectNumber) assert.ok(t.includes("`" + b.projectNumber + "`"), f + " " + b.projectNumber);
      for (const l of b.levels) { assert.ok(t.includes(l.elevation + " cm"), f + " " + l.elevation); for (const n of l.names) assert.ok(t.includes("`" + n + "`"), f + " level " + n); }
      if (b.walls.type) for (const n of b.walls.type.names) assert.ok(t.includes("`" + n + "`"), f + " " + n);
      for (const r of b.rooms.required || []) { assert.ok(t.includes("`" + r.number + "`") && r.names.every(n => t.includes("`" + n + "`")) && t.includes("≥ " + r.minArea + " m²"), f + " room " + r.number); }
      for (const s of b.sheets.required) assert.ok(t.includes("`" + s.number + "`"), f + " sheet " + s.number);
      const words = f.startsWith("en") ? ["at least " + b.walls.min, "at least " + b.rooms.min] : ["en az " + b.walls.min, "en az " + b.rooms.min];
      for (const w of words) assert.ok(t.includes(w), f + " " + b.id + ": " + w);
      assert.ok(t.includes(f.startsWith("en") ? `at least ${b.sheets.min}` : `en az ${b.sheets.min}`), f + " sheets " + b.id);
      assert.ok(t.includes(f.startsWith("en") ? `at least ${b.saves} interim save` : `en az ${b.saves} ara kayıt`), f + " saves " + b.id);
    }
    assert.ok(t.includes("FR-1") && t.includes("FR-2"));
  }
  const en = flat(read(EN.reference)), tr = flat(read(TR.reference));
  assert.ok(en.includes("not a fire classification") && tr.includes("yangın sınıfı değildir"), "the brief's own labels");
});

test("IDS comes later; the package is not the ISO 21597-1 format; links are few and primary; no task in another program", () => {
  for (const f of [EN.reference, EN.explanation]) { const t = flat(read(f)); assert.ok(/IDS/.test(t) && /level 2/.test(t) && /not built yet/.test(t), f); }
  for (const f of [TR.reference, TR.explanation]) { const t = flat(read(f)); assert.ok(/IDS/.test(t) && /düzey 2/.test(t) && /henüz yapılmadı/.test(t), f); }
  assert.ok(/it is not the information container format of ISO 21597-1:2020/.test(flat(read(EN.reference))) && /ISO 21597-1:2020'nin bilgi kabı biçimi değildir/.test(flat(read(TR.reference))));
  for (const f of [...Object.values(EN), ...Object.values(TR), "README.md"]) {
    const links = [...new Set(read(f).match(/https?:\/\/[^\s)>"]+/g) || [])];
    assert.ok(links.length <= 2, f + ": " + links.length + " links");
    for (const u of links) assert.ok(/^https:\/\/(committee\.iso\.org|www\.iso\.org|(technical\.|standards\.)?buildingsmart\.org|github\.com\/buildingSMART)\//.test(u), f + ": " + u);
    assert.ok(!/mirror|ayna görevi/i.test(read(f)), f);
  }
});

test("privacy: the lesson asks for no personal data and says nothing is uploaded", () => {
  for (const [f, words] of [[EN.tutorial, ["made-up label", "Write no personal information", "uploads nothing", "do not leave your computer"]], [TR.tutorial, ["uydurma bir etiket", "Kişisel bilgi yazmayın", "hiçbir şey yüklemez", "bilgisayarınızdan çıkmaz"]],
    [EN.explanation, ["Nothing is uploaded", "clears all personal fields"]], [TR.explanation, ["Hiçbir şey yüklenmez", "bütün kişi alanlarını boşaltan"]]]) {
    const t = flat(read(f)); for (const w of words) assert.ok(t.includes(w), f + ": " + w);
  }
});

test("the questions: at least four per objective, both languages, scenarios, ids L18-NN", () => {
  const q = JSON.parse(read("questions.json")), per = {}, ids = new Set();
  assert.equal(q.lesson, "18-capstone-projects"); assert.ok(q.note.tr && q.note.en);
  for (const x of q.questions) {
    assert.ok(!ids.has(x.id)); ids.add(x.id); assert.match(x.id, /^L18-\d\d$/);
    per[x.objective] = (per[x.objective] || 0) + 1;
    for (const l of ["tr", "en"]) { assert.ok(x.q[l] && x.why[l], x.id); assert.equal(x.options[l].length, 4, x.id); }
    assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4, x.id);
  }
  for (const k of ["K21.a", "K21.b", "K21.c"]) assert.ok(per[k] >= 4, k + ": " + per[k]);
  assert.ok(q.questions.filter(x => x.scenario).length >= 2);
});

done("lesson18-text.test.mjs");
