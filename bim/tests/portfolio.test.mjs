// node bim/tests/portfolio.test.mjs: the portfolio builder (lesson 25; public/app/portfolio/*.js), K21.p and K21.q.
//   - the same input and date give the same HTML, PDF and zip, byte for byte (a PDF's identifier comes from its content)
//   - the HTML is self-contained: no script, no linked file or font, every address a data: one or its own anchor, and
//     the pictures inside it name no other site
//   - what it holds: the cover note, the sheet as a picture and its PDF, the views, the 3D picture given, the schedule,
//     the IFC summary (counts, storeys), the brief's check (requirements and results, no mark), the history, the
//     reflection; the PDF's pages (the cover on A4, the sheet on its own paper, the picture on A4 landscape, no author)
//     and the zip's files
//   - no personal data unless typed: the people fields of the projects are emptied by default (title blocks, project
//     information, revisions), the cover's personal fields show only when typed; withoutPeople, peopleIn
//   - sizes: every file with its size, a file above 25 MB is listed as over
import { test, done, assert } from "./lib.mjs";
const A = (f) => new URL("../public/app/" + f, import.meta.url);
const PF = await import(A("portfolio/index.js"));
const { sampleHouse } = await import(A("ui/sample.js"));
const SC = await import(A("schedule.js"));
const VM = await import(A("views/model.js"));
const { SM, RV, ST, INFO } = await import(A("sheets/index.js"));
const { readPdfInfo } = await import(A("check/checks-p2b.js"));
const CC = await import(A("check/checks-capstone.js"));
const { loadFonts } = await import(new URL("../public/core/pdf.js", import.meta.url));
const fonts = await loadFonts();

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const DATE = new Date(2027, 0, 5, 12, 0, 0);
// the sample house with a door schedule, a revision entered, a sheet shared (the journal), and every people field filled
function project() {
  let p = sampleHouse("tr"), sch; [p, sch] = SC.addSchedule(p, { category: "door" });
  const a = SM.sheets(p)[0].id;
  p = SM.setSheet(p, a, { drawnBy: "PERSON-DRAWN", checkedBy: "PERSON-CHECKED", designedBy: "PERSON-DESIGNED", approvedBy: "PERSON-APPROVED" });
  p = INFO.setInfo(p, { author: "PERSON-AUTHOR", clientName: "PERSON-CLIENT", projectAddress: "PERSON-ADDRESS", organizationName: "PERSON-ORG", organizationDescription: "PERSON-ORGDESC" });
  const r0 = RV.revisions(p)[0].id; p = RV.setRevision(p, r0, { date: "2027-01-04", description: "Kapı eklendi", issuedBy: "PERSON-ISSUER", issuedTo: "PERSON-RECEIVER" });
  p = ST.moveSheet(p, a, "shared", { date: "2027-01-04", note: "inceleme için" });
  return { p, a, sch };
}
const { p, a, sch } = project();
const plans = VM.views(p).filter(v => v.kind === "plan" || v.kind === "section").map(v => v.id), v3 = VM.views(p).find(v => v.kind === "3d");
const entry = (more = {}) => ({ project: p, sheets: [a], sheetPdf: true, views: plans, snapshots: [{ view: v3.id, name: v3.name, dataUrl: PNG, w: 1, h: 1 }], schedules: [sch], ifc: true, brief: "l15", history: true,
  undo: [{ at: "", n: 3 }, { at: "", n: 5 }], reflection: "Kesiti kapının önünden geçirdim.", ...more });
const build = (more = {}, e = {}) => PF.buildPortfolio({ entries: [entry(e)], date: DATE, zip: true, fonts, ...more });
const one = await build(), two = await build(), nozip = await build({ zip: false });
const typed = await build({ personal: { name: "Ada Öğrenci", school: "Bir Okul", contact: "ada@example.org" }, hours: "6" }, { reflection: "" });
const kept = await build({ stripPeople: false });
const pdfInfo = await readPdfInfo(one.pdf);
const big = await PF.buildPortfolio({ entries: [entry({ snapshots: [{ view: v3.id, name: v3.name, dataUrl: "data:image/jpeg;base64," + "A".repeat(26 * 1024 * 1024), w: 4, h: 3 }], brief: null, sheetPdf: false, ifc: false })], date: DATE, fonts });
const noSchedule = await PF.buildPortfolio({ entries: [{ ...entry(), project: SC.removeSchedule(p, sch), schedules: [] }], date: DATE, fonts });
const noPicture = await PF.buildPortfolio({ entries: [entry({ snapshots: [{ view: v3.id, name: v3.name, dataUrl: "" }], brief: null })], date: DATE, fonts });
const english = await PF.buildPortfolio({ entries: [entry({ brief: null })], date: DATE, fonts, lang: "en" });
const idBytes = new TextEncoder().encode("%PDF-1.7\nabc\ntrailer\n<< /ID [<00000000000000000000000000000000> <00000000000000000000000000000000>] >>\n%%EOF\n");
const idX = await PF.stableId(idBytes), idY = await PF.stableId(idBytes);
const latin = (u8) => new TextDecoder("latin1").decode(u8);
const zipNames = (u8) => { const s = latin(u8), out = []; let i = 0; while ((i = s.indexOf("PK\x01\x02", i)) >= 0) { const n = u8[i + 28] | (u8[i + 29] << 8); out.push(new TextDecoder().decode(u8.subarray(i + 46, i + 46 + n))); i += 46 + n; } return out; };
// the data: addresses: base64 ones, and the SVG pictures written as text in a single-quoted src (text.js svgUri)
const dataUris = (html) => [...html.matchAll(/data:([a-z+/.-]+);base64,([A-Za-z0-9+/=]+)/g)].map(m => ({ type: m[1], body: Buffer.from(m[2], "base64") }))
  .concat([...html.matchAll(/src='data:image\/svg\+xml,([^']*)'/g)].map(m => ({ type: "image/svg+xml", body: Buffer.from(decodeURIComponent(m[1]), "utf8") })));
const outsidePictures = (html) => html.replace(/src='data:[^']*'/g, "").replace(/data:[^"]+/g, "");

test("K21.p: the same input and date give the same HTML, PDF and zip, byte for byte", () => {
  assert.equal(one.html, two.html);
  assert.ok(Buffer.from(one.pdf).equals(Buffer.from(two.pdf)), "the PDF");
  assert.ok(Buffer.from(one.zip).equals(Buffer.from(two.zip)), "the zip");
  assert.match(latin(one.pdf), /\/ID \[<[0-9a-f]{32}> <[0-9a-f]{32}>\]/);
});
test("K21.p: stableId writes the identifier from the content and changes nothing else", () => {
  assert.equal(idX.length, idBytes.length); assert.ok(Buffer.from(idX).equals(Buffer.from(idY)));
  assert.ok(!/<0{32}>/.test(latin(idX)));
  assert.equal(latin(idX).replace(/<[0-9a-f]{32}>/g, "<>"), latin(idBytes).replace(/<0{32}>/g, "<>"));
});
test("K21.p: the HTML is self-contained: no script, no linked file, every address data: or its own anchor", () => {
  const H = one.html;
  assert.ok(!/<script|<link|<iframe|<object|<embed|@import|@font-face/i.test(H));
  const T = outsidePictures(H);
  for (const m of T.matchAll(/\b(?:src|href)="([^"]*)"/g)) assert.ok(/^data:/.test(m[1]) || /^#p\d+$/.test(m[1]), "an address: " + m[1].slice(0, 60));
  assert.ok(!/\b(?:src|href)='/.test(T), "every single-quoted address is a picture");
  assert.ok(!/url\((?!#)/.test(T), "no url() in the style");
  assert.match(H, /Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"/);
  // outside the pictures and files no address at all; inside the SVG pictures only the SVG namespace
  assert.ok(!/https?:\/\//.test(T));
  assert.match(H, /<meta name="generator" content="bim\.compu\.tr portfolio">/);
  for (const d of dataUris(H).filter(d => d.type === "image/svg+xml")) {
    const s = d.body.toString("utf8").replace(/xmlns(:\w+)?="[^"]*"/g, "");
    assert.ok(!/https?:\/\/|href="(?!#|data:)|url\((?!#)/.test(s), "a picture names no other site");
    assert.match(d.body.toString("utf8"), /^<svg [\s\S]*<\/svg>$/, "a whole SVG, its # and line breaks escaped");
  }
  // (the lesson 18 checker takes the tool's page as a portfolio page)
  assert.ok(CC.checkPortfolioPage(H).ok && CC.checkPortfolioPage(nozip.html).ok, CC.report(CC.checkPortfolioPage(H), "en"));
});
test("K21.p: the HTML holds the cover note, the sheet as picture and PDF, the views, the 3D picture, the schedule, the IFC summary, the check, the history, the reflection", () => {
  const H = one.html, D = one.doc.projects[0];
  assert.match(H, /Bir eğitim aracında yapıldı/); assert.match(H, /Bir sertifika değildir/);
  assert.match(H, /<img src='data:image\/svg\+xml,<svg [^']+' alt="A101 - /);
  // with the zip the IFC and the sheets' PDF are in it and the page names them there; without, they are data: links
  assert.deepEqual(dataUris(H).filter(d => d.type === "application/pdf" || d.type === "application/x-step"), []);
  assert.match(H, /zip'te: 01-ornek-ev\/ornek-ev-paftalar\.pdf/); assert.match(H, /zip'te: 01-ornek-ev\/ornek-ev\.ifc/);
  const pdfs = dataUris(nozip.html).filter(d => d.type === "application/pdf"); assert.equal(pdfs.length, 1); assert.equal(latin(pdfs[0].body.subarray(0, 5)), "%PDF-");
  assert.equal(dataUris(nozip.html).filter(d => d.type === "application/x-step").length, 1);
  assert.equal(dataUris(H).filter(d => d.type === "image/svg+xml").length, 1 + plans.length);
  assert.ok(H.includes(PNG), "the 3D picture given");
  assert.match(H, /Kapı listesi/); assert.ok(D.schedules[0].text.includes("\t"), "the schedule as delimited text");
  assert.deepEqual(D.ifc.summary.storeys.map(s => s.elevation), [0, 3]); assert.ok(D.ifc.summary.counts.some(([e, n]) => e === "IfcWall" && n === 4));
  assert.ok(!D.ifc.summary.counts.some(([e]) => /^IfcRel|Type$|^IfcBuildingStorey$/.test(e)), "relationships, types and storeys are not counted as elements");
  assert.match(H, /IfcWall<\/td><td class="num">4/);
  assert.equal(D.check.requirements.length, 3); assert.ok(D.check.results.length > 5 && D.check.results.some(r => r.severity === "ok") && D.check.ok === false);
  assert.match(H, /henüz geçmedi\. Bu bir not değildir\./); assert.match(H, /IDS ile denetim daha sonra gelecek/);
  assert.deepEqual(D.history.undo, { steps: 2, from: 3, to: p.elements.length });
  assert.deepEqual(D.history.revisions.map(r => [r.no, r.date, r.description]), [["1", "2027-01-04", "Kapı eklendi"]]);
  assert.equal(D.history.journal.length, 1); assert.match(H, /Devam eden çalışma → Paylaşıldı/);
  assert.match(H, /Kesiti kapının önünden geçirdim\./);
});
test("K21.p: the PDF: the cover on A4, the sheet on its own paper, the 3D picture on A4 landscape; every page a bookmark; no author", () => {
  const sizes = pdfInfo.pages.map(x => [Math.round(x.w), Math.round(x.h)]);
  assert.deepEqual(sizes[0], [210, 297]); assert.ok(sizes.some(s => s[0] === 420 && s[1] === 297), "the A3 sheet"); assert.deepEqual(sizes.at(-1), [297, 210]);
  assert.equal(pdfInfo.pages.length, one.pages.length); assert.ok(one.pages.length >= 2 + 1 + plans.length + 1);
  const s = latin(one.pdf); assert.ok(!/\/Author/.test(s)); assert.match(s, /\/Outlines/);
  assert.ok(one.pages.some(pg => pg.svg.includes("<image") && pg.svg.includes(PNG)));
});
test("K21.p: the zip holds a contents list, the HTML, the PDF, the IFC, the sheets' PDF and the schedule as text", () => {
  const names = zipNames(one.zip);
  assert.deepEqual(names, ["icindekiler.txt", "portfolyo-2027-01-05.html", "portfolyo-2027-01-05.pdf", "01-ornek-ev/ornek-ev.ifc", "01-ornek-ev/ornek-ev-paftalar.pdf", "01-ornek-ev/kapi-listesi.txt"]);
  assert.match(latin(one.zip), /ISO-10303-21;/);
});
test("K21.q: no personal data unless typed: every people field emptied by default, the cover's fields absent", () => {
  const all = [one.html, ...one.pages.map(x => x.svg), latin(one.zip)].join("\n");
  assert.ok(!/PERSON-/.test(all), "a people field reached the portfolio: " + (all.match(/PERSON-\w+/) || [])[0]);
  assert.ok(!/data-personal=/.test(one.html));
  assert.equal(PF.peopleIn(one.doc.projects[0].project).length, 0);
  assert.equal(PF.peopleIn(p).length, 11, "the project itself is not changed");
});
test("K21.q: the cover's personal fields show where typed; unticked, the title blocks keep their people fields", () => {
  for (const s of ["Ada Öğrenci", "Bir Okul", "ada@example.org"]) { assert.ok(typed.html.includes(s), s); assert.ok(typed.pages[0].svg.includes(s), s + " on the cover page"); }
  assert.match(typed.html, /Süre: 6 saat/);
  assert.ok(!/PERSON-/.test(typed.html));
  assert.ok(kept.doc.projects[0].sheets[0].svg.includes("PERSON-DRAWN"), "stripPeople: false keeps Drawn by");
});
test("K21.q: withoutPeople empties the people fields and nothing else", () => {
  const q = PF.withoutPeople(p);
  assert.deepEqual(PF.peopleIn(q), []);
  assert.equal(q.name, p.name); assert.equal(q.elements, p.elements);
  assert.equal(SM.sheet(q, a).number, "A101"); assert.equal(RV.revisions(q)[0].description, "Kapı eklendi");
  assert.deepEqual(Object.keys(PF.PEOPLE), ["sheet", "info", "revision"]);
});
test("K21.p: every file with its size; a file above 25 MB is listed as over", () => {
  assert.deepEqual(one.files.map(f => f.name), ["portfolyo-2027-01-05.html", "portfolyo-2027-01-05.pdf", "portfolyo-2027-01-05.zip"]);
  assert.equal(one.files[0].size, Buffer.byteLength(one.html)); assert.equal(one.files[1].size, one.pdf.length);
  assert.deepEqual(one.over, []); assert.equal(PF.LIMIT, 25 * 1024 * 1024);
  assert.deepEqual(big.over.map(f => f.name), ["portfolyo-2027-01-05.html"]);
});
test("K21.p: a 3D view without a picture is said, not dropped silently", () => {
  assert.match(noPicture.doc.projects[0].problems[0], /^3B: görüntü yok/); assert.match(noPicture.html, /3B: görüntü yok/);
});
test("K21.p: the lesson 15 brief: a project without a door schedule says so", () => {
  assert.ok(noSchedule.doc.projects[0].check.results.some(r => /kapı listesi yok/.test(r.text)));
});
test("K21.p: the brief list can grow: registerBrief adds one by id", () => {
  const n = PF.BRIEFS.length; PF.registerBrief({ id: "x-test", name: "pf.brief.l15", requirements: [], check: async () => ({ ok: true, results: [] }) });
  assert.equal(PF.BRIEFS.length, n + 1); PF.registerBrief({ ...PF.briefById("x-test") }); assert.equal(PF.BRIEFS.length, n + 1);
  PF.BRIEFS.splice(PF.BRIEFS.findIndex(b => b.id === "x-test"), 1);
});
test("K21.p: in English the portfolio's words are English", () => {
  assert.match(english.html, /<html lang="en">/); assert.match(english.html, /Made in a learning tool/); assert.match(english.html, /It is not a certificate/);
  assert.deepEqual(english.files.map(f => f.name), ["portfolio-2027-01-05.html", "portfolio-2027-01-05.pdf"]);
});
test("K21.p: too big a choice is refused before the page is put together; an invalid date is refused at once", async () => {
  const huge = "data:image/jpeg;base64," + "A".repeat(PF.HARD_LIMIT + 1);
  await assert.rejects(PF.buildPortfolio({ entries: [entry({ snapshots: [{ view: v3.id, name: v3.name, dataUrl: huge, w: 4, h: 3 }], brief: null })], date: DATE, fonts }), (e) => e.code === "PF_TOO_BIG" && e.size > PF.HARD_LIMIT);
  assert.equal(PF.HARD_LIMIT, 2 * PF.LIMIT);
  await assert.rejects(PF.buildPortfolio({ entries: [entry()], date: new Date(NaN), fonts }), (e) => e.code === "PF_DATE");
});
test("K21.p: direction controls in a name are taken out of the page and the PDF", async () => {
  const q = { ...p, name: "Ev\u202e\u2066tset\u2069" }, r = await PF.buildPortfolio({ entries: [{ ...entry({ brief: null }), project: q }], date: DATE, fonts });
  const all = [r.html, ...r.pages.map(x => x.svg + x.title)].join("");
  assert.ok(!/[\u202a-\u202e\u2066-\u2069]/.test(all)); assert.ok(r.html.includes("Evtset"));
});
test("K21.q: a capstone brief's report says it checked the project with its people fields, which the portfolio shows emptied", async () => {
  const words = "Bu rapor projeyi kişi alanlarıyla birlikte denetler";
  const a = await PF.buildPortfolio({ entries: [entry({ brief: "18-1" })], date: DATE, fonts }), b = await PF.buildPortfolio({ entries: [entry({ brief: "18-1" })], date: DATE, fonts, stripPeople: false });
  assert.ok(a.html.includes(words) && a.pages.some(pg => pg.svg.includes("kişi alanlarıyla birlikte")), "said in the page and the PDF");
  assert.ok(!b.html.includes(words), "not said when the people fields are kept");
  assert.ok(!one.html.includes(words), "nor for the lesson 15 brief, which checks what the portfolio shows");
});
done("portfolio.test.mjs");
