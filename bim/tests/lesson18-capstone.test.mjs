// node bim/tests/lesson18-capstone.test.mjs: lesson 18's capstone checker (bim/public/app/check/checks-capstone.js).
// Every brief's reference solution, built with the kernel by capstone-ref.mjs, passes its checker in both languages
// with complete automatic evidence; broken variants fail clearly, on the check they break (K21.a: a delivery to a
// written requirement list; K21.b: its change history). The in-tool check (a project object) and the file check (the
// saved .json) agree; the check page's entries and the lesson's check.mjs use the same briefs.
// WRITE_FIXTURES=1 writes brief 1's reference package to bim/lessons/18-capstone-projects/fixtures/ (the browser check
// drops these files on the check page).
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { assert, M, evaluate } from "./lib.mjs";
const C = await import("../public/app/check/checks-capstone.js");
const R = await import("./capstone-ref.mjs");
const SC = await import("../public/app/schedule.js");
const X = await import("../public/app/sheets/index.js");
const { toJSON } = await import("../public/app/project-file.js");
const { ifc } = await import("../public/app/ifc.js");
const { LESSONS, lessonById } = await import("../public/app/check/lessons.js");
const { SM, RV, INFO, ST } = X;
let passed = 0, failed = 0;
async function test(name, fn) { try { await fn(); passed++; } catch (e) { failed++; console.error("FAIL " + name + ": " + (e && e.stack || e)); } }
const bad = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
const IDS = ["18-1", "18-2", "18-3", "18-4"];
const refs = {};
for (const id of IDS) for (const lang of ["en", "tr"]) refs[id + lang] = R.reference(id, lang);
const pack = (ref, lang = "en") => R.deliverables(ref, lang);
// a package with one file changed (by name) or dropped (null)
const swap = (files, name, f) => files.filter(x => x.name !== name).concat(f ? [{ name, ...f }] : []);
const fileOf = (p) => ({ text: toJSON(p) });
// one broken project: the reference changed by fn, checked in the tool's way (the object) and in the file's way
function breaks(id, fn, want, lang = "en") {
  const q = fn(refs[id + lang].p), r = C.checkProject(q, C.BRIEFS[id]), f = C.checkProjectFile(toJSON(q), C.BRIEFS[id]);
  assert.ok(!r.ok, id + ": the broken model fails"); assert.ok(bad(r).includes(want), id + ": fails on " + want + ", not only on " + bad(r).join(", "));
  assert.deepEqual(bad(f), bad(r), id + ": the file check fails the same way");
  const msg = r.results.find(x => x.id === want).msg; assert.ok(msg.tr && msg.en && msg.tr !== msg.en, want + ": a message in both languages");
  return r;
}
const el = (p, cat, pred = () => true) => p.elements.find(e => e.category === cat && pred(evaluate(p).values(e.id), e));

for (const id of IDS) for (const lang of ["en", "tr"]) await test(`K21.a: the reference solution of brief ${id} passes its capstone checker, every deliverable, with complete evidence (${lang})`, async () => {
  const ref = refs[id + lang], r = await C.checkDeliverables(await pack(ref, lang), C.BRIEFS[id]);
  assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok).map(x => x.id), [], C.report(r, "en"));
  const e = C.evidence(r); assert.ok(e.complete, JSON.stringify(e)); assert.ok(e.criteria.every(c => c.checks > 0), "every criterion has automatic evidence");
  for (const k of ["project", "ifc", "pdf", "portfolio"]) assert.ok(r.results.some(x => x.id === "deliver:" + k && x.ok), k);
  if (process.env.WRITE_FIXTURES && id === "18-1" && lang === "en") {
    const dir = new URL("../lessons/18-capstone-projects/fixtures/", import.meta.url); mkdirSync(dir, { recursive: true });
    for (const f of await pack(ref, lang)) writeFileSync(new URL("brief-1-" + f.name, dir), f.bytes || f.text);
  }
});

await test("K21.a: the in-tool check of the open project and the check of its saved file agree", () => {
  for (const id of IDS) {
    const p = refs[id + "tr"].p, a = C.checkProject(p, C.BRIEFS[id]), b = C.checkProjectFile(toJSON(p), C.BRIEFS[id]);
    assert.deepEqual(b.results.slice(1).map(x => [x.id, x.ok]), a.results.map(x => [x.id, x.ok]), id);
    assert.equal(b.results[0].id, "project:read");
  }
  assert.deepEqual(bad(C.checkProjectFile("{\"not\": 1}", C.BRIEFS["18-1"])), ["project:read"]);
});

await test("K21.a: broken models fail on what they break: level names, wall type, rooms, marks, required parameters", () => {
  const lv0 = (p) => M.levels(p).find(l => l.values.elevation === 0).id;
  breaks("18-1", p => M.setParam(p, lv0(p), "name", "Level 0"), "level:0");
  breaks("18-1", p => M.setParam(p, el(p, "room", v => v.number === "02").id, "name", ""), "rooms:named");
  breaks("18-1", p => M.setParam(p, el(p, "room", v => v.number === "02").id, "name", "Office"), "room:02");
  breaks("18-1", p => M.setParam(p, el(p, "room", v => v.number === "03").id, "number", "3"), "room:03");
  breaks("18-2", p => M.setParam(p, el(p, "door", v => v.mark === "D-02").id, "mark", "D-01"), "doors:marks");
  breaks("18-2", p => M.setParam(p, el(p, "window", v => v.mark === "W-04").id, "mark", ""), "windows:marks");
  breaks("18-2", p => M.setParam(p, el(p, "room", v => v.number === "101").id, "number", "201"), "rooms:numbering");
  breaks("18-2", p => M.remove(p, p.elements.filter(e => e.category === "stair" || e.category === "railing").map(e => e.id)), "stairs");
  breaks("18-3", p => { const d = el(p, "door").type; return M.setTypeParam(p, d, "fireRating", ""); }, "doors:fireRating");
  breaks("18-3", p => p.families.filter(f => f.category === "door").flatMap(f => f.types).reduce((q, t) => M.setTypeParam(q, t.id, "accessible", false), p), "doors:accessible");
  breaks("18-1", p => INFO.setInfo(p, { projectNumber: "B1-2026" }), "info:number");
  breaks("18-3", p => INFO.setInfo(p, { buildingName: "" }), "info");
  const wt = (p) => p.elements.find(e => e.category === "wall").type;
  breaks("18-1", p => M.renameType(p, wt(p), "EXT"), "walltype");
});

await test("K21.a: broken documentation fails: schedules, sheets and the views on them, sheet fields", () => {
  breaks("18-1", p => SC.removeSchedule(p, refs["18-1en"].schedules.door), "schedule:door");
  breaks("18-2", p => SM.removeSheet(p, SM.sheets(p).find(s => s.number === "A102").id), "sheet:A102");
  breaks("18-2", p => SM.setSheet(p, SM.sheets(p).find(s => s.number === "A201").id, { number: "A203" }), "sheet:A201");
  const by = breaks("18-2", p => SM.setSheet(p, SM.sheets(p)[0].id, { checkedBy: "" }), "sheets:checkedBy").results.find(x => x.id === "sheets:checkedBy").msg;
  // the hint asks for initials or a made-up label, never a participant code (no information is collected: 30.12.2026)
  assert.match(by.en, /initials or a made-up label/); assert.match(by.tr, /uydurma bir etiket/);
  assert.doesNotMatch(by.en + by.tr, /participant|katılımcı/i);
  breaks("18-3", p => { const s = SM.sheets(p).find(x => x.number === "A001"); return { ...p, elements: p.elements.filter(e => !(e.category === "schedview" && e.geom.sheet === s.id)) }; }, "sheet:A001");
  breaks("18-3", p => SM.setSheet(p, SM.sheets(p).find(s => s.number === "A103").id, { issueDate: "" }), "sheets:issueDate");
});

await test("K21.a: a package with a deliverable missing or not matching fails on that deliverable", async () => {
  const B = C.BRIEFS["18-1"], files = await pack(refs["18-1en"]);
  const ids = async (fs) => bad(await C.checkDeliverables(fs, B));
  assert.ok((await ids(swap(files, "project.ifc", null))).includes("deliver:ifc"));
  assert.ok((await ids(swap(files, "sheets.pdf", null))).includes("deliver:pdf"));
  assert.ok((await ids(files.filter(f => !f.name.endsWith(".json")))).includes("deliver:project"));
  // a PDF of one sheet only
  const one = await X.EX.sheetsPdfFile(refs["18-1en"].p, refs["18-1en"].ev, refs["18-1en"].sheets.slice(0, 1), { lang: "en", date: new Date(0) });
  assert.deepEqual(await ids(swap(files, "sheets.pdf", { bytes: one })), ["pdf:pages", "pdf:project"], "too few pages, and a sheet of the project missing");
  // a door schedule exported before the last door was added (stale) and a schedule missing
  const ref = refs["18-1en"], q = M.setParam(ref.p, el(ref.p, "door", v => v.mark === "D-03").id, "mark", "D-09");
  const stale = SC.toText(SC.rows(q, evaluate(q), ref.schedules.door, { lang: "en" }), { delimiter: "\t", qualifier: '"' });
  assert.ok(stale !== files.find(f => f.name === "door.txt").text);
  assert.deepEqual(await ids(swap(files, "room.txt", null)), ["txt:room"]);
  const withNew = (() => { let p = ref.p; [p] = M.addDoor(p, { type: el(p, "door").type, host: p.elements.find(e => e.category === "wall").id, t: 200, values: { mark: "D-04" } }); return p; })();
  assert.deepEqual(await ids(swap(swap(files, "project.json", fileOf(withNew)), "save-1.json", files.find(f => f.name === "save-1.json"))), ["txt:door"], "the door text no longer matches the delivered project");
  // the IFC of another project (no spaces)
  let other = M.createProject({ guid: "x", date: new Date(0) });
  assert.ok((await ids(swap(files, "project.ifc", { text: ifc(other, evaluate(other), { date: new Date(0) }) }))).includes("ifc:spaces"));
  // the portfolio page: missing is a warning only; one that loads from the network fails
  const nop = await C.checkDeliverables(swap(files, "portfolio.html", null), B);
  assert.ok(nop.ok && nop.results.some(x => x.id === "deliver:portfolio" && x.severity === "warning"));
  assert.deepEqual(await ids(swap(files, "portfolio.html", { text: R.PORTFOLIO.replace("</head>", "<link rel=\"stylesheet\" href=\"https://example.org/a.css\"></head>") })), ["portfolio:offline"]);
  assert.deepEqual(await ids(swap(files, "portfolio.html", { text: R.PORTFOLIO.replace("</body>", "<script>fetch('/x')</script></body>") })), ["portfolio:offline"]);
  assert.deepEqual(bad(C.checkPortfolioPage(R.PORTFOLIO)), []);
});

await test("K21.a: the evidence belongs to the delivered project: another project's IFC or PDF fails, an empty or missing portfolio page holds the evidence back", async () => {
  const B = C.BRIEFS["18-1"], files = await pack(refs["18-1en"]), three = await pack(refs["18-3en"]);
  const ids = async (fs) => bad(await C.checkDeliverables(fs, B));
  const from3 = (name) => ({ ...three.find(f => f.name === name) });
  const wrong = await ids(swap(swap(files, "project.ifc", from3("project.ifc")), "sheets.pdf", from3("sheets.pdf")));
  for (const id of ["ifc:project", "ifc:levels", "pdf:project"]) assert.ok(wrong.includes(id), "brief 3's files in brief 1's package fail on " + id + ": " + wrong.join(", "));
  // an IFC exported before a level was moved: the same project, but not as delivered
  const ref = refs["18-1en"], moved = M.setParam(ref.p, M.levels(ref.p).find(l => l.values.elevation === 300).id, "elevation", 320);
  assert.ok((await ids(swap(files, "project.json", fileOf(moved)))).includes("ifc:levels"));
  // the portfolio page: an empty page is not the tool's; a package without one holds the package criterion back
  assert.deepEqual(await ids(swap(files, "portfolio.html", { text: "<html></html>" })), ["portfolio:made"]);
  const nop = await C.checkDeliverables(swap(files, "portfolio.html", null), B), e = C.evidence(nop);
  assert.ok(nop.ok, "still only a warning for the package's result");
  assert.ok(!e.complete && !e.criteria.find(c => c.id === "package").ok && e.criteria.filter(c => c.id !== "package").every(c => c.ok), JSON.stringify(e));
});

await test("K21.a: the portfolio page check: what loads from the network or from another file fails, a plain hyperlink does not", () => {
  const P = R.PORTFOLIO, at = (s) => P.replace("</body>", s + "</body>"), head = (s) => P.replace("</head>", s + "</head>");
  const fails = { "meta refresh": head('<meta http-equiv="refresh" content="0; url=https://example.org/">'), "srcset's second candidate": at('<img src="data:image/png;base64,AA" srcset="data:image/png;base64,AA 1x, https://example.org/b.png 2x">'),
    "a wss address": at('<img src="wss://example.org/x">'), "an inline script": at("<script>location.href='https:'+'//example.org'</script>"), "an event handler": at('<img src="data:image/png;base64,AA" onerror="this.src=1">'),
    "a relative picture": at('<img src="pictures/plan.png">'), "a relative style sheet": head('<link rel="stylesheet" href="style.css">'), "an entity-written address": at('<img src="https&#58;//example.org/a.png">'),
    "a style url()": at('<div style="background:url(//example.org/a.png)"></div>'), "@import": head("<style>@import 'https://example.org/a.css';</style>"), "a javascript: link": at('<a href="javascript:void(0)">x</a>') };
  for (const [k, html] of Object.entries(fails)) assert.deepEqual(bad(C.checkPortfolioPage(html)), ["portfolio:offline"], k);
  for (const html of [at('<a href="https://example.org/">a link</a>'), at('<a href="#p1">up</a>'), at('<a href="mailto:x@example.org">x</a>')]) assert.deepEqual(bad(C.checkPortfolioPage(html)), [], html.slice(-80));
  assert.deepEqual(bad(C.checkPortfolioPage(P.replace(/<meta name="generator"[^>]*>/, ""))), ["portfolio:made"], "without the tool's mark");
  assert.deepEqual(bad(C.checkPortfolioPage(P.replace(/<section[\s\S]*<\/section>/, ""))), ["portfolio:made"], "with no project in it");
});

await test("K21.a: brief 3's fire labels: a value other than FR-1 or FR-2 fails; a room number typed with a space still counts; the free brief's floor is brief 1's", () => {
  const r = breaks("18-3", p => M.setTypeParam(p, el(p, "door").type, "fireRating", "kırmızı"), "doors:fireRating:labels");
  assert.ok(!bad(r).includes("doors:fireRating"), "filled, but not with the brief's labels");
  assert.deepEqual(bad(C.checkProject(M.setTypeParam(refs["18-3en"].p, el(refs["18-3en"].p, "door").type, "fireRating", " FR-2 "), C.BRIEFS["18-3"])), [], "a label with spaces round it");
  const p = refs["18-1en"].p, q = M.setParam(p, el(p, "room", v => v.number === "01").id, "number", "01 ");
  assert.deepEqual(bad(C.checkProject(q, C.BRIEFS["18-1"])), [], "'01 ' is room 01");
  const B1 = C.BRIEFS["18-1"], B4 = C.BRIEFS["18-4"];
  for (const k of ["walls", "doors", "windows", "rooms"]) assert.ok(B4[k].min >= B1[k].min, k);
  assert.ok(B4.sheets.min >= B1.sheets.min && B4.revisions.min >= B1.revisions.min && B4.saves >= B1.saves);
});

await test("K21.b: the change history: dated revisions with a description, issued revisions, clouds, the journal", () => {
  breaks("18-1", p => RV.setRevision(p, p.revisions[0].id, { date: "" }), "history:revisions");
  breaks("18-1", p => RV.setRevision(p, p.revisions[0].id, { description: " " }), "history:revisions");
  breaks("18-2", p => ({ ...p, revisions: p.revisions.map(r => ({ ...r, issued: false })) }), "history:issued");
  breaks("18-2", p => ({ ...p, elements: p.elements.filter(e => e.category !== "revcloud" && !(e.category === "tag" && p.elements.some(c => c.category === "revcloud" && c.id === e.geom?.host))) }), "history:clouds");
  breaks("18-2", p => ({ ...p, journal: [] }), "history:journal");
  // (a journal changed by hand: entries renumbered and the sheet's state put back, so that the file stays valid)
  breaks("18-3", p => ({ ...p, journal: ST.journal(p).filter(j => j.to !== "published").map((j, i) => ({ ...j, seq: i + 1 })), sheets: p.sheets.map(s => (s.state === "published" ? { ...s, state: "shared" } : s)) }), "history:published");
  // the journal only grows: a move writes one entry with its date and note, and a move that is not allowed changes nothing
  const p = refs["18-2en"].p, s = SM.sheets(p).find(x => x.number === "A102").id;
  assert.throws(() => ST.moveSheet(p, s, "published", { date: "2027-02-01", note: "x" }));
  const q = ST.moveSheet(p, s, "shared", { date: "2027-02-01", note: "for review" });
  assert.equal(ST.journal(q).length, ST.journal(p).length + 1); assert.deepEqual(ST.journal(q).slice(0, -1), ST.journal(p));
});

await test("K21.b: interim saves: earlier files of the same project, in order; another project's file or a later file does not count", async () => {
  const B = C.BRIEFS["18-2"], ref = refs["18-2en"], files = await pack(ref);
  assert.equal(ref.saves.length, 2);
  assert.deepEqual(bad(C.checkSaves(ref.saves, ref.p, B)), []);
  assert.deepEqual(bad(C.checkSaves(ref.saves.slice(0, 1), ref.p, B)), ["history:saves"], "one save is not enough for brief 2");
  assert.deepEqual(bad(C.checkSaves([ref.saves[0], ref.saves[0]], ref.p, B)), ["history:saves"], "the same save twice counts once");
  const otherP = R.reference("18-1", "en").p;
  assert.deepEqual(bad(C.checkSaves([ref.saves[0], toJSON(otherP)], ref.p, B)), ["history:saves"], "another project's file is not a save");
  const r = C.checkSaves([ref.saves[0], ref.saves[1], toJSON(ref.p)], R.reference("18-2", "en").p, B);
  assert.ok(r.ok, "the final file itself is not counted as a save");
  // in the package the delivered file is the one with the most steps, whatever its name
  const renamed = files.map(f => (f.name === "project.json" ? { ...f, name: "save-9.json" } : f.name === "save-2.json" ? { ...f, name: "final.json" } : f));
  const rr = await C.checkDeliverables(renamed, B);
  assert.ok(rr.ok, C.report(rr, "en"));
  assert.deepEqual(await bad(await C.checkDeliverables(files.filter(f => !/^save-/.test(f.name)), B)), ["history:saves"]);
});

await test("the check page offers each brief with the same checker, taking several files at once", async () => {
  for (const id of IDS) {
    const l = lessonById(C.BRIEFS[id].n);
    assert.ok(l && l.brief === id && l.id === "18-capstone-projects:" + id.slice(3) && l.multi && typeof l.checkFiles === "function", id);
    for (const ext of [".json", ".ifc", ".pdf", ".txt", ".html"]) assert.ok(l.accept.split(",").includes(ext), id + " " + ext);
    assert.ok(l.name.tr && l.name.en);
  }
  const files = await pack(refs["18-1en"]), a = await lessonById("18.1").checkFiles(files), b = await C.checkDeliverables(files, C.BRIEFS["18-1"]);
  assert.deepEqual(a.results.map(x => x.id), b.results.map(x => x.id));
  assert.ok(LESSONS.filter(l => l.multi).length === 4); assert.equal(lessonById("18"), lessonById("18.1")); assert.equal(lessonById("18-capstone-projects"), lessonById("18.1"));
  const cm = readFileSync(new URL("../lessons/18-capstone-projects/check.mjs", import.meta.url), "utf8");
  assert.ok(cm.includes("checkDeliverables") && cm.includes("BRIEFS"));
});

await test("the fixtures of brief 1 are the reference package and pass", async () => {
  const dir = new URL("../lessons/18-capstone-projects/fixtures/", import.meta.url);
  const files = await pack(refs["18-1en"]);
  for (const f of files) {
    const u = new URL("brief-1-" + f.name, dir); assert.ok(existsSync(u), f.name);
    if (f.text != null) assert.equal(readFileSync(u, "utf8"), f.text, f.name + " (WRITE_FIXTURES=1 to refresh)");
  }
  const back = files.map(f => ({ name: f.name, bytes: new Uint8Array(readFileSync(new URL("brief-1-" + f.name, dir))) }));
  assert.ok((await C.checkDeliverables(back, C.BRIEFS["18-1"])).ok);
});

console.log(`lesson18-capstone.test.mjs: ${passed} passed${failed ? ", " + failed + " FAILED" : ""}`);
if (failed) process.exitCode = 1;
