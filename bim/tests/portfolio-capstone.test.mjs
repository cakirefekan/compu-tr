// node bim/tests/portfolio-capstone.test.mjs: a capstone brief's check report in the portfolio (lesson 18 wired into
// lesson 25), K21.a and K21.q.
//   - the four briefs of lesson 18 are in the portfolio's brief list, each with its requirement list in plain words
//     (written from the checker's own brief) in both languages
//   - brief 1's reference project in a portfolio: the HTML and the PDF hold the check report (requirements, one line
//     per check, all passing), the rubric's automatic evidence by criterion, and the note that the interim saves and
//     the portfolio page are checked on the lesson file check page; no IDS, and no mark
//   - the people fields are emptied in the portfolio by default, yet the report still says Drawn by and the project
//     information are filled: the brief checks the project as chosen, and the report never says what a field holds
//   - a broken project (room 02 renamed) shows the failing check in the report
import { test, done, assert } from "./lib.mjs";
const A = (f) => new URL("../public/app/" + f, import.meta.url);
const PF = await import(A("portfolio/index.js"));
const C = await import(A("check/checks-capstone.js"));
const M = await import(A("model.js"));
const { SM, INFO } = await import(A("sheets/index.js"));
const { readPdfInfo } = await import(A("check/checks-p2b.js"));
const { loadFonts } = await import(new URL("../public/core/pdf.js", import.meta.url));
const R = await import("./capstone-ref.mjs");
const fonts = await loadFonts();
const DATE = new Date(2027, 1, 1, 12, 0, 0);

// brief 1's reference, with names in its people fields that must not reach the portfolio
function withPeople(ref) {
  let p = ref.p;
  for (const s of SM.sheets(p)) p = SM.setSheet(p, s.id, { drawnBy: "PERSON-DRAWN", checkedBy: "PERSON-CHECKED" });
  p = INFO.setInfo(p, { clientName: "PERSON-CLIENT", projectAddress: "PERSON-ADDRESS", author: "PERSON-AUTHOR" });
  return p;
}
const entryOf = (p, brief = "18-1") => ({ project: p, sheets: SM.sheets(p).map(s => s.id), sheetPdf: true, views: [], snapshots: [], schedules: [], ifc: true, brief, history: true, undo: null, reflection: "" });
const ref = R.reference("18-1", "tr"), p1 = withPeople(ref);
const tr = await PF.buildPortfolio({ entries: [entryOf(p1)], lang: "tr", date: DATE, fonts, zip: true });
const en = await PF.buildPortfolio({ entries: [entryOf(withPeople(R.reference("18-1", "en")))], lang: "en", date: DATE, fonts });
// room 02 given the default name
const rooms = ref.p.elements.filter(e => e.category === "room"), r02 = rooms.find(e => String(e.values.number) === "02");
const broken = M.setValues ? M.setValues(ref.p, r02.id, { name: "Mahal" }) : { ...ref.p, elements: ref.p.elements.map(e => (e.id === r02.id ? { ...e, values: { ...e.values, name: "Mahal" } } : e)) };
const bad = await PF.buildPortfolio({ entries: [entryOf(broken)], lang: "tr", date: DATE, fonts });
const trPdf = new TextDecoder("latin1").decode(tr.pdf);

test("K21.a: the four briefs of lesson 18 are in the portfolio's brief list, with their requirement lists in both languages", () => {
  for (const B of Object.values(C.BRIEFS)) {
    const b = PF.briefById(B.id); assert.ok(b && b.capstone, B.id);
    assert.equal(b.name, "cap.b." + B.id);
    for (const lang of ["tr", "en"]) { const r = PF.capstoneRequirements(B, lang); assert.ok(r.length >= 7, B.id + " " + lang); assert.ok(r.every(x => x && !/\{|\}|pf\.cap/.test(x)), r.join(" | ")); }
  }
  assert.ok(PF.capstoneRequirements(C.BRIEFS["18-1"], "tr").some(x => x.includes("B1-DIS") && x.includes("en az 4")));
  assert.ok(PF.capstoneRequirements(C.BRIEFS["18-1"], "en").some(x => x.includes("01 Living room ≥ 20 m²")));
  assert.ok(PF.capstoneRequirements(C.BRIEFS["18-3"], "en").some(x => x.includes("Fire rating")));
});

test("K21.a: brief 1's reference in a portfolio: the HTML holds the check report, every check passing, and the evidence by criterion", () => {
  const P = tr.doc.projects[0], ch = P.check;
  assert.equal(ch.id, "18-1"); assert.equal(ch.name, "Proje 1: tek katlı ev");
  assert.ok(ch.ok, ch.results.filter(r => !r.ok).map(r => r.text).join("\n"));
  assert.ok(ch.results.every(r => r.severity === "ok"), ch.results.filter(r => r.severity !== "ok").map(r => r.text).join("\n"));
  for (const id of ["model", "information", "documentation", "exchange", "history", "package"]) { const c = ch.evidence.criteria.find(x => x.id === id); assert.ok(c && c.ok && c.checks > 0, id); }
  assert.ok(ch.evidence.held);
  assert.ok(tr.html.includes("Denetim: Proje 1: tek katlı ev"));
  assert.ok(tr.html.includes("Kanıt tamam: bütün denetimler geçti. Bu bir not değildir."));
  assert.ok(tr.html.includes("Rubriğin otomatik kanıtı, ölçüte göre:") && tr.html.includes("Değişim (IFC): tutuyor"));
  assert.ok(tr.html.includes("Ara kayıtlar ve portfolyo sayfasının kendisi buradan denetlenemez"));
  assert.ok(tr.html.includes("IDS ile denetim daha sonra gelecek"));
  assert.ok(tr.html.includes("B1-DIS"), "the requirement list");
});

test("K21.q: the people fields are emptied, yet the report says they are filled, and no name reaches the HTML, the PDF or the zip", () => {
  const ch = tr.doc.projects[0].check;
  assert.ok(ch.results.some(r => r.ok && /Çizen/.test(r.text)), "Drawn by is filled on every sheet");
  assert.ok(ch.results.some(r => r.ok && /İşveren/.test(r.text)), "the project information is filled");
  assert.equal(PF.peopleIn(tr.doc.projects[0].project).length, 0, "the portfolio's copy has no people fields");
  const zipText = new TextDecoder("latin1").decode(tr.zip);
  for (const s of [tr.html, trPdf, zipText]) assert.ok(!/PERSON-/.test(s), "no people value");
});

const trInfo = await readPdfInfo(tr.pdf);
test("K21.a: the PDF holds the same report: the project's pages with the check, its evidence and its note", () => {
  assert.ok(trInfo.pages.length >= 3, "cover, the project, the sheets");
  const ch = tr.doc.projects[0].check; assert.equal(ch.notes.length, 1); assert.equal(ch.evidence.criteria.length, 6);
  const svg = tr.pages.map(pg => pg.svg || "").join("\n");
  assert.ok(svg.includes("Rubriğin otomatik kanıtı") && svg.includes("Değişim (IFC): tutuyor") && svg.includes("Ara kayıtlar ve portfolyo sayfasının kendisi"), "the PDF's pages say it");
});

test("K21.a: a broken project shows its failing check in the report", () => {
  const ch = bad.doc.projects[0].check;
  assert.ok(!ch.ok); assert.ok(!ch.evidence.held);
  assert.ok(ch.results.some(r => !r.ok && /02/.test(r.text)), ch.results.filter(r => !r.ok).map(r => r.text).join("\n"));
  assert.ok(/denetim henüz geçmedi/.test(bad.html) && /Bilgi: henüz tutmuyor/.test(bad.html));
});

test("K21.a: in English the report is in English", () => {
  const ch = en.doc.projects[0].check;
  assert.equal(ch.name, "Project 1: a single-storey house"); assert.ok(ch.ok, ch.results.filter(r => !r.ok).map(r => r.text).join("\n"));
  assert.ok(en.html.includes("The rubric's automatic evidence, by criterion:") && en.html.includes("Exchange (IFC): holds"));
  assert.ok(en.html.includes("checking with IDS comes later") && !/Denetim:|tutuyor/.test(en.html));
});

const again = await PF.buildPortfolio({ entries: [entryOf(p1)], lang: "tr", date: DATE, fonts, zip: true });
test("K21.a: a capstone report in the portfolio is deterministic: HTML, PDF and zip byte for byte", () => {
  assert.equal(again.html, tr.html); assert.deepEqual(again.pdf, tr.pdf); assert.deepEqual(again.zip, tr.zip);
});
done("portfolio-capstone.test.mjs");
