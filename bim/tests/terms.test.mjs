// node bim/tests/terms.test.mjs: the glossary bim/lessons/terms.json and its use.
//   - every term: an id, the tool's Turkish word, a plain English term of the trade, a one-line meaning in both
//     languages (not the same text), a match that finds its Turkish word or the tool's, the strings.js keys it is shown under (in
//     both languages), IFC classes written as IFC names, and a source: the IFC names, the tool's English word (a
//     strings.js key whose English text is the term), a part of the UK guidance on ISO 19650 (imiframework.org; the
//     rows are kept outside the repository) or DOĞRULANMADI; no other program's name (brand-words.mjs)
//   - a strings.js key belongs to one term; every tool, category and parameter group of the interface has its term
//     (but Select and the group "Other")
//   - every lesson page names its terms in the front matter (terms: [ids]), at least three, all known, the same in
//     every page of the lesson and in both languages
//   - the Turkish tutorial writes each of its terms' English word in parentheses, italic, right after the term's
//     first use (terms-lib.mjs says what a first use is); the English pages are left as they are
//   - app/terms-data.js, which the tool reads, is written from terms.json (gen-terms.mjs)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { assert, test, done } from "./lib.mjs";
import { TERMS, byId, termsOf, firstUses, mark } from "./terms-lib.mjs";
import { brandCount } from "./brand-words.mjs";
const { S } = await import("../public/app/strings.js");
const gen = await import("./gen-terms.mjs");
const here = (p) => new URL(p, import.meta.url);
const norm = (s) => String(s).toLowerCase().replace(/…$/, "").trim();

test("the note and its credit line", () => {
  assert.ok(TERMS.note.tr && TERMS.note.en && TERMS.note.tr !== TERMS.note.en);
  assert.match(TERMS.note.credit, /buildingSMART International/);
});

test("every term is complete, in both languages", () => {
  const ids = new Set();
  for (const t of TERMS.terms) {
    assert.match(t.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, t.id); assert.ok(!ids.has(t.id), "unique " + t.id); ids.add(t.id);
    assert.ok(t.tr && t.en, t.id + ": tr and en");
    assert.match(t.en, /^[A-Za-z0-9 /-]+$/, t.id + ": the English term is plain words");
    for (const l of ["tr", "en"]) { assert.ok(t.means && t.means[l] && !/\n/.test(t.means[l]) && t.means[l].length <= 140, t.id + ": one-line meaning in " + l); }
    assert.notEqual(t.means.tr, t.means.en, t.id);
    assert.doesNotThrow(() => new RegExp(t.match, "iu"), t.id + ": match");
    const finds = (w) => new RegExp("(?<![\\p{L}])(?:" + t.match + ")", "iu").test(w);
    assert.ok(finds(t.tr) || (t.ui || []).some(k => finds(S.tr[k] || "")), t.id + ": the match finds the Turkish word (" + t.tr + ") or the tool's");
    for (const k of t.ui || []) assert.ok(k in S.tr && k in S.en, t.id + ": strings.js has " + k);
    for (const c of t.ifc || []) assert.match(c, /^Ifc[A-Z][A-Za-z]+$/, t.id + ": " + c);
    if (t.source === "DOĞRULANMADI") continue;
    const ifc = /^IFC4 ADD2 TC1: (.+)$/.exec(t.source), key = /^strings\.js: (.+)$/.exec(t.source);
    const uk = /^UK ISO 19650 guidance \(imiframework\.org\): .+$/.test(t.source);
    assert.ok(ifc || key || uk, t.id + ": source " + t.source);
    if (ifc && t.ifc) assert.equal(ifc[1], t.ifc.join(", "), t.id);
    if (key) { assert.ok((t.ui || []).includes(key[1]), t.id + ": its source key is one of its keys"); assert.equal(norm(S.en[key[1]]), t.en.toLowerCase(), t.id + ": the tool's English word is the term"); }
  }
  assert.ok(TERMS.terms.length >= 60, TERMS.terms.length + " terms");
});

test("the extra fields: a predefined type goes with an IFC class, review marks the tool's own words", () => {
  const known = new Set(["id", "tr", "en", "ifc", "ifcPredefined", "ifcWord", "means", "match", "ui", "source", "review"]);
  for (const t of TERMS.terms) {
    for (const k of Object.keys(t)) assert.ok(known.has(k), t.id + ": " + k);
    if (t.ifcPredefined !== undefined) { assert.ok(t.ifc && t.ifc.length === 1, t.id + ": one class for its predefined type"); assert.match(t.ifcPredefined, /^[A-Z][A-Z_]+$/, t.id); }
    if (t.ifcWord !== undefined) assert.match(t.ifcWord, /^[a-z][a-z ]+$/, t.id);
    if (t.review !== undefined) { assert.equal(t.review, true, t.id); assert.ok(/^strings\.js: /.test(t.source) || t.source === "DOĞRULANMADI", t.id + ": review is for the tool's own words"); }
  }
  // (IfcSlabTypeEnum has FLOOR and LANDING, IfcCoveringTypeEnum CEILING: IFC4 ADD2 TC1, opened 2026-12-30)
  assert.deepEqual(["floor", "landing", "ceiling"].map(i => byId.get(i).ifc.join() + " " + byId.get(i).ifcPredefined), ["IfcSlab FLOOR", "IfcSlab LANDING", "IfcCovering CEILING"]);
  assert.equal(byId.get("instance").ifcWord, "occurrence");
  assert.ok(TERMS.terms.filter(t => t.review).length >= 18, "the tool's own words are marked");
});

test("no other program's name", () => {
  assert.equal(brandCount(readFileSync(here("../lessons/terms.json"), "utf8")), 0);
});

test("a key belongs to one term; every tool, category and group has one", () => {
  const owner = new Map();
  for (const t of TERMS.terms) for (const k of t.ui || []) { assert.ok(!owner.has(k), k + ": " + owner.get(k) + " and " + t.id); owner.set(k, t.id); }
  const keys = Object.keys(S.tr), miss = keys.filter(k => /^(tool|cat|group)\./.test(k) && !["tool.select", "group.other"].includes(k) && !owner.has(k));
  assert.deepEqual(miss, [], "keys with no term");
  for (const k of ["ui.props.instanceParams", "ui.props.typeParams", "ui.layers"]) assert.ok(owner.has(k), k);
});

const LESSONS = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && existsSync(here(`../lessons/${d}/tr`)));
test("every lesson names at least three known terms, the same on every page and in both languages", () => {
  assert.ok(LESSONS.length >= 14);
  for (const L of LESSONS) {
    let first = null;
    for (const lang of ["tr", "en"]) for (const f of readdirSync(here(`../lessons/${L}/${lang}/`)).filter(f => f.endsWith(".md"))) {
      const ids = termsOf(readFileSync(here(`../lessons/${L}/${lang}/${f}`), "utf8"));
      assert.ok(ids, `${L}/${lang}/${f}: terms: [...] in the front matter`);
      assert.ok(ids.length >= 3, `${L}/${lang}/${f}: at least three terms`);
      for (const id of ids) assert.ok(byId.has(id), `${L}/${lang}/${f}: ${id} is in terms.json`);
      assert.equal(new Set(ids).size, ids.length, `${L}/${lang}/${f}: no term twice`);
      if (!first) first = ids; else assert.deepEqual(ids, first, `${L}/${lang}/${f}: the lesson's terms`);
    }
  }
});

test("the Turkish tutorial gives the English term at its first use", () => {
  for (const L of LESSONS) {
    const file = here(`../lessons/${L}/tr/1-ogretici.md`); if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8"), ids = termsOf(text), u = firstUses(text, ids);
    for (const id of ids) {
      const t = byId.get(id), m = mark(t);
      assert.ok(u[id], `${L}: the tutorial uses ${t.tr} (${id})`);
      assert.equal(text.slice(u[id].end, u[id].end + m.length), m, `${L}: "${text.slice(u[id].at, u[id].end)}" is followed by${m}`);
      assert.equal(text.split(m).length - 1, 1, `${L}:${m} once`);
    }
  }
});

test("terms-data.js is written from terms.json", () => {
  assert.equal(readFileSync(here("../public/app/terms-data.js"), "utf8"), gen.source(), "node bim/tests/gen-terms.mjs");
});

done("terms.test.mjs");
