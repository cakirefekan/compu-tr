// node bim/tests/lesson17-text.test.mjs: lesson 17 (an introduction to ISO 19650) says what K20.a and K20.b ask, in
// both languages, and keeps the lesson's rules. K20.a and K20.b are knowledge only (objectives.json "concept"): the
// tool does not do them, so this test of the lesson's text is their kernel side (bim/tests/coverage.json).
//   - the reference lists the six published parts with the ISO committee catalogue's numbers and titles, the drafts,
//     and ISO 7817-1:2024 by its title; the explanation tells international from national and leaves the national
//     annex's codes and naming out;
//   - the reference gives the three roles and who writes OIR, AIR, PIR and EIR; the level of information need is not
//     abbreviated;
//   - every part says it is an introduction, not the standard; no quotation is longer than 14 words; links go to the
//     ISO catalogue or buildingSMART only, at most two per file; four Diátaxis parts per language with the same front
//     matter; no sources.md and no task in another program in the repository.
import { test, done, assert } from "./lib.mjs";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const L = new URL("../lessons/17-iso-19650/", import.meta.url);
const read = (f) => readFileSync(new URL(f, L), "utf8");
const EN = { tutorial: "en/1-tutorial.md", howto: "en/2-how-to.md", reference: "en/3-reference.md", explanation: "en/4-explanation.md" };
const TR = { tutorial: "tr/1-ogretici.md", howto: "tr/2-nasil-yapilir.md", reference: "tr/3-basvuru.md", explanation: "tr/4-aciklama.md" };
const flat = (s) => s.replace(/\s+/g, " ");
const PARTS = [["ISO 19650-1:2018", "Part 1: Concepts and principles"], ["ISO 19650-2:2018", "Part 2: Delivery phase of the assets"], ["ISO 19650-3:2020", "Part 3: Operational phase of the assets"],
  ["ISO 19650-4:2022", "Part 4: Information exchange"], ["ISO 19650-5:2020", "Part 5: Security-minded approach to information management"], ["ISO 19650-6:2025", "Part 6: Health and safety information"]];

test("K20.a: the reference lists the six published parts with the catalogue's numbers and titles, in both languages", () => {
  for (const f of [EN.reference, TR.reference]) {
    const t = flat(read(f));
    for (const [n, title] of PARTS) assert.ok(new RegExp("\\| " + n.replace(/[.]/g, "\\.") + " \\| " + title + " \\|").test(t), f + ": " + n);
    assert.ok(t.includes("Organization and digitization of information about buildings and civil engineering works, including building information modelling (BIM) — Information management using building information modelling —"), f + ": the titles' common start");
    assert.ok(/ISO\/DIS 19650-1, -2, -3/.test(t), f + ": the drafts");
    assert.ok(t.includes("ISO 7817-1:2024") && t.includes("Building information modelling — Level of information need — Part 1: Concepts and principles"), f + ": ISO 7817-1 by its title");
  }
});
test("K20.a: the lesson tells international from national, names the editions and leaves the national annex's codes and naming out", () => {
  for (const [f, words] of [[EN.explanation, ["international", "national annex", "status codes", "naming", "not verified", "2018 editions"]], [TR.explanation, ["uluslararası", "ulusal ek", "durum kodları", "adlandırma", "doğrulanmadı", "2018 baskılarını"]]]) {
    const t = flat(read(f));
    for (const w of words) assert.ok(t.includes(w), f + ": " + w);
  }
  assert.ok(flat(read(EN.reference)).includes("What this lesson leaves out") && flat(read(TR.reference)).includes("Bu dersin dışarıda bıraktıkları"));
});
test("K20.b: the reference gives the three roles and who writes OIR, AIR, PIR and EIR, in both languages", () => {
  const en = flat(read(EN.reference)), tr = flat(read(TR.reference));
  for (const [e, t] of [["appointing party", "atayan taraf"], ["lead appointed party", "baş atanan taraf"], ["appointed party", "atanan taraf"]]) { assert.ok(en.includes("| " + e + " | " + t + " |"), e); assert.ok(tr.includes("| " + t + " | " + e + " |"), t); }
  for (const k of ["OIR", "AIR", "PIR"]) { assert.ok(new RegExp("\\| " + k + ", [a-z ]+ \\| [^|]+ \\| appointing party \\|").test(en), "en " + k); assert.ok(new RegExp("\\| " + k + ", [a-z ]+ \\| atayan taraf \\|").test(tr), "tr " + k); }
  assert.ok(/\| EIR, exchange information requirements \| [^|]+ \| appointing party for a lead appointed party; lead appointed party for an appointed party \|/.test(en));
  assert.ok(/\| EIR, exchange information requirements \| atayan taraf, baş atanan taraf için; baş atanan taraf, atanan taraf için \|/.test(tr));
  assert.ok(en.includes("OIR, AIR and PIR together are the inputs of EIR") && tr.includes("OIR, AIR ve PIR birlikte EIR'ın girdileridir"));
});
test("K20.b: the level of information need is explained as no more and no less, and never abbreviated", () => {
  for (const [f, words] of [[EN.explanation, ["level of information need", "no more and no less"]], [TR.explanation, ["bilgi ihtiyacı düzeyi", "ne fazla ne eksik"]]]) { const t = flat(read(f)); for (const w of words) assert.ok(t.includes(w), f + ": " + w); }
  for (const f of [...Object.values(EN), ...Object.values(TR), "questions.json"]) assert.ok(!/\bLOIN\b|\bLoIN\b/.test(read(f)), f + ": the term is not abbreviated");
});
test("every part says it is an introduction, not the standard, and quotes no long passage", () => {
  for (const f of Object.values(EN)) assert.ok(/introduction[^.]*not the standard/i.test(flat(read(f))), f + ": an introduction, not the standard");
  for (const f of Object.values(TR)) assert.ok(/standardın kendisi değil/.test(flat(read(f))), f + ": bir giriş, standardın kendisi değil");
  for (const f of [...Object.values(EN), ...Object.values(TR)]) for (const m of flat(read(f)).matchAll(/"([^"]+)"/g)) assert.ok(m[1].split(" ").length <= 14 || m[1].startsWith("Organization and digitization"), f + ": a quotation over 14 words: " + m[1].slice(0, 60));
});
test("the lesson's links go to the ISO catalogue or buildingSMART only, and are few", () => {
  for (const f of [...Object.values(EN), ...Object.values(TR), "README.md"]) {
    const links = [...new Set(read(f).match(/https?:\/\/[^\s)>"]+/g) || [])];
    assert.ok(links.length <= 2, f + ": " + links.length + " links");
    for (const u of links) assert.ok(/^https:\/\/(committee\.iso\.org|www\.iso\.org|(technical\.|standards\.)?buildingsmart\.org|github\.com\/buildingSMART)\//.test(u), f + ": " + u);
  }
});
test("four Diátaxis parts per language with the same front matter; no sources.md; no task in another program", () => {
  const front = (f) => /^---\n([\s\S]*?)\n---/.exec(read(f))[1];
  for (const k of Object.keys(EN)) {
    const a = front(EN[k]), b = front(TR[k]);
    for (const key of ["lesson", "kind", "objectives", "minutes"]) assert.equal(new RegExp("^" + key + ": (.*)$", "m").exec(a)[1], new RegExp("^" + key + ": (.*)$", "m").exec(b)[1], k + " " + key);
    assert.match(a, /^objectives: \[K20\.a, K20\.b, K20\.c\]$/m);
  }
  assert.ok(!existsSync(new URL("sources.md", L)), "where the facts come from is kept outside the repository");
  assert.deepEqual(readdirSync(L).sort(), ["README.md", "en", "questions.json", "tr"]);
  for (const f of [...Object.values(EN), ...Object.values(TR)]) assert.ok(!/mirror|ayna görevi/i.test(read(f)), f);
});
test("the questions: at least four per objective, both languages, scenarios", () => {
  const q = JSON.parse(read("questions.json")).questions, per = {};
  for (const x of q) { per[x.objective] = (per[x.objective] || 0) + 1; for (const l of ["tr", "en"]) { assert.ok(x.q[l] && x.why[l], x.id); assert.equal(x.options[l].length, 4, x.id); } assert.ok(/^L17-\d\d$/.test(x.id)); }
  for (const k of ["K20.a", "K20.b", "K20.c"]) assert.ok(per[k] >= 4, k + ": " + per[k]);
  assert.ok(q.filter(x => x.scenario).length >= 2);
});
test("an answer key agrees with its own explanation: a part named in the right option is the part the 'why' starts with", () => {
  const q = JSON.parse(read("questions.json")).questions;
  let n = 0;
  for (const x of q) for (const [l, head] of [["en", /^Part (\d)\b/], ["tr", /^(\d)\. bölüm/]]) {
    const w = head.exec(x.why[l]); if (!w) continue;
    const part = (o) => /ISO 19650-(\d)/.exec(o)?.[1];
    if (x.options[l].some(part)) { n++; assert.equal(part(x.options[l][x.answer]), w[1], x.id + " " + l); }
  }
  assert.ok(n >= 2, "checked " + n);
  // part 5's question: the right option is about security (the 'why' says so)
  const five = q.find(x => x.id === "L17-02");
  assert.ok(/security/.test(five.options.en[five.answer]) && /güvenli/.test(five.options.tr[five.answer]), "L17-02");
});
done("lesson17-text.test.mjs");
