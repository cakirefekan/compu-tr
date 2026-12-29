// node bim/tests/lesson-p2b-checks.test.mjs: the checker of lesson 14's and the capstone's mirror tasks
// (bim/public/app/check/checks-p2b.js; p2b-spec.md §8, §9):
// - MIRROR_14 and MIRROR_15 are the lessons' expect.json;
// - the sheet list: the lesson's passing fixture passes, and variants derived from it fail where they should (a
//   missing sheet, a wrong number, a wrong Drawn By); a different Current Revision or none is a warning only;
//   Turkish headings, semicolons and no headings at all are read;
// - the PDF: the passing fixture passes; one page is an error; another paper size or portrait pages only warn;
//   page objects in a compressed object stream, a MediaBox inherited from the page tree, /Rotate, a later incremental
//   update are read; a file that is not a PDF fails to read; the PDF core/pdf.js writes (the tool's own) is read;
// - the capstone: its IFC, schedule and PDF fixtures pass through one entry point;
// - the file names no other program.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, done } from "./lib.mjs";
const here = (p) => new URL(p, import.meta.url);
const C = await import("../public/app/check/checks-p2b.js");
const fx = (l, f) => readFileSync(here(`../lessons/${l}/fixtures/${f}`));
const LIST = fx("14-sheets", "mirror-14-sheets-pass.txt").toString("utf8"), PDF = new Uint8Array(fx("14-sheets", "mirror-14-sheets-pass.pdf"));
const fails = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
const warns = (r) => r.results.filter(x => !x.ok && x.severity === "warning").map(x => x.id);
const pending = [];
const atest = (name, fn) => pending.push(fn().then(() => test(name, () => {}), (e) => test(name, () => { throw e; })));

test("expect.json files are MIRROR_14 and MIRROR_15", () => {
  for (const [l, m] of [["14-sheets", C.MIRROR_14], ["15-capstone", C.MIRROR_15]]) assert.deepEqual(JSON.parse(readFileSync(here(`../lessons/${l}/expect.json`), "utf8")), JSON.parse(JSON.stringify(m)), l);
});

test("the sheet list fixture passes", () => {
  const r = C.checkLessonP2b(LIST, C.MIRROR_14);
  assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok), [], C.report(r, "en"));
  const s = C.readSheetList(LIST);
  assert.deepEqual(s.head, ["Sheet Number", "Sheet Name", "Drawn By", "Current Revision"]); assert.equal(s.rows.length, 2);
});

test("the sheet list: a title row above the headings and quoted values are read", () => {
  const q = '"L14 Sheets"\n' + LIST.replace(/\r/g, "").split("\n").filter(Boolean).map(l => l.split("\t").map(c => '"' + c + '"').join("\t")).join("\n") + "\n";
  const r = C.checkSheetList(q, C.MIRROR_14.sheetList); assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok), [], C.report(r, "en"));
});

test("the sheet list: derived variants fail where they should", () => {
  const miss = LIST.split("\n").filter(l => !l.includes("A102")).join("\n");
  assert.deepEqual(fails(C.checkSheetList(miss, C.MIRROR_14.sheetList)), ["rows"], "a missing sheet");
  assert.deepEqual(fails(C.checkSheetList(LIST.replace("A102\t", "A-102\t"), C.MIRROR_14.sheetList)), ["rows"], "a wrong number");
  const drawn = C.checkSheetList(LIST.replace("L14-B", "L14-XX"), C.MIRROR_14.sheetList);
  assert.deepEqual(fails(drawn), ["values"]); assert.match(drawn.results.find(x => x.id === "values").msg.en, /A102, Drawn By is "L14-XX"/);
  assert.deepEqual(fails(C.checkSheetList(LIST.replace("Section and doors", "Sections"), C.MIRROR_14.sheetList)), ["values"], "a wrong name");
  assert.deepEqual(fails(C.checkSheetList(LIST.split("\n").map(l => l.split("\t").slice(0, 2).join("\t")).join("\n"), C.MIRROR_14.sheetList)), ["columns"], "no Drawn By");
});

test("the sheet list: the current revision only warns", () => {
  const r = C.checkSheetList(LIST.replace("L14-B\t2", "L14-B\t3"), C.MIRROR_14.sheetList);
  assert.ok(r.ok); assert.deepEqual(warns(r), ["revision"]); assert.match(r.results.find(x => x.id === "revision").msg.tr, /A102 paftasında geçerli revizyon "3"/);
  const none = C.checkSheetList(LIST.split("\n").map(l => l.split("\t").slice(0, 3).join("\t")).join("\n"), C.MIRROR_14.sheetList);
  assert.ok(none.ok); assert.deepEqual(warns(none), ["revision"]);
});

test("the sheet list: Turkish headings, semicolons, no headings", () => {
  const tr = "Pafta numarası;Pafta adı;Çizen;Geçerli revizyon\nA102;Kesit ve kapılar;L14-B;2\nA101;Zemin kat planı;L14-A;1\n";
  const r = C.checkSheetList(tr, C.MIRROR_14.sheetList); assert.ok(r.ok, C.report(r, "tr")); assert.deepEqual(r.results.filter(x => !x.ok), []);
  const bare = LIST.split("\n").filter(l => !/Sheet/.test(l)).join("\n");
  const b = C.checkSheetList(bare, C.MIRROR_14.sheetList); assert.ok(b.ok, C.report(b, "en")); assert.ok(warns(b).includes("headings"));
});

// a PDF writer for the variants: objects as given (strings), an xref that is right, optionally pages in an object stream
const enc = (s) => Uint8Array.from(s, c => c.charCodeAt(0) & 255);
async function deflate(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); }
function pdf(objs, extra = "") {
  let s = "%PDF-1.7\n", off = [];
  for (const [id, body] of Object.entries(objs)) { off.push([+id, s.length]); s += `${id} 0 obj\n${body}\nendobj\n`; }
  const x = s.length;
  s += `xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size ${off.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n` + extra;
  return enc(s);
}
const PT = (mm) => (mm * 72 / 25.4).toFixed(2);

atest("the PDF fixture passes; page count and size", async () => {
  const r = await C.checkLessonP2b(PDF, C.MIRROR_14);
  assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok), []); assert.deepEqual(r.facts.pages, [[420, 297], [420, 297]]);
  const one = pdf({ 1: "<< /Type /Catalog /Pages 2 0 R >>", 2: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", 3: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(420)} ${PT(297)}] >>` });
  const r1 = await C.checkSheetPdf(one, C.MIRROR_14.pdf); assert.deepEqual(fails(r1), ["pdf:pages"]); assert.match(r1.results.find(x => x.id === "pdf:pages").msg.en, /combine/);
  const a1 = pdf({ 1: "<< /Type /Catalog /Pages 2 0 R >>", 2: `<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 /MediaBox [0 0 ${PT(841)} ${PT(594)}] >>`, 3: "<< /Type /Page /Parent 2 0 R >>", 4: "<< /Type /Page /Parent 2 0 R >>" });
  const ra = await C.checkSheetPdf(a1, C.MIRROR_14.pdf); assert.ok(ra.ok, "another size only warns"); assert.deepEqual(warns(ra), ["pdf:size"]); assert.deepEqual(ra.facts.pages, [[841, 594], [841, 594]], "inherited MediaBox");
  const por = pdf({ 1: "<< /Type /Catalog /Pages 2 0 R >>", 2: "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>", 3: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(297)} ${PT(420)}] >>`, 4: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(297)} ${PT(420)}] /Rotate 90 >>` });
  const rp = await C.checkSheetPdf(por, C.MIRROR_14.pdf); assert.ok(rp.ok); assert.deepEqual(rp.facts.pages, [[297, 420], [420, 297]], "/Rotate 90 turns the page");
  assert.match(rp.results.find(x => x.id === "pdf:size").msg.en, /page 1 .*portrait/);
  const bad = await C.checkSheetPdf(enc("ISO-10303-21;\nnot a pdf"), C.MIRROR_14.pdf); assert.deepEqual(fails(bad), ["pdf:read"]);
});

atest("the PDF: pages in a compressed object stream, an incremental update", async () => {
  const inner = [`<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>`, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(420)} ${PT(297)}] >>`, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(420)} ${PT(297)}] >>`];
  let head = "", body = "", ids = [2, 3, 4];
  inner.forEach((o, i) => { head += `${ids[i]} ${body.length} `; body += o + "\n"; });
  const raw = enc(head + body), z = await deflate(raw);
  const objStm = `<< /Type /ObjStm /N 3 /First ${head.length} /Filter /FlateDecode /Length ${z.length} >>\nstream\n`;
  const pre = enc("%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n5 0 obj\n" + objStm), post = enc("\nendstream\nendobj\n%%EOF\n");
  const file = new Uint8Array(pre.length + z.length + post.length); file.set(pre); file.set(z, pre.length); file.set(post, pre.length + z.length);
  const info = await C.readPdfInfo(file);
  assert.equal(info.pages.length, 2); assert.ok(Math.abs(info.pages[0].w - 420) < 0.1 && Math.abs(info.pages[1].h - 297) < 0.1);
  const r = await C.checkSheetPdf(file, C.MIRROR_14.pdf); assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok), []);
  // an incremental update: page 4 redefined at A1 later in the file
  const upd = pdf({ 1: "<< /Type /Catalog /Pages 2 0 R >>", 2: "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>", 3: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(420)} ${PT(297)}] >>`, 4: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(420)} ${PT(297)}] >>` },
    `4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PT(841)} ${PT(594)}] >>\nendobj\n%%EOF\n`);
  assert.deepEqual((await C.checkSheetPdf(upd, C.MIRROR_14.pdf)).facts.pages, [[420, 297], [841, 594]]);
});

atest("the PDF the tool's core writes is read (two A3 sheets, a page each)", async () => {
  const { sheetsPdf } = await import("../public/core/pdf.js");
  const fonts = { regular: new Uint8Array(readFileSync(here("../public/vendor/liberation/LiberationSans-Regular.ttf"))), bold: new Uint8Array(readFileSync(here("../public/vendor/liberation/LiberationSans-Bold.ttf"))) };
  const svg = (no) => `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect x="10" y="10" width="400" height="277" fill="none" stroke="#000" stroke-width="0.5"/><text x="380" y="280" font-size="7">${no}</text></svg>`;
  const bytes = await sheetsPdf([{ svg: svg("A101"), paper: "A3", title: "Ground floor plan", no: "A101" }, { svg: svg("A102"), paper: "A3", title: "Section and doors", no: "A102" }], { fonts, date: new Date(0), lang: "en" });
  const r = await C.checkLessonP2b(bytes, C.MIRROR_14);
  assert.ok(r.ok, C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok), [], C.report(r, "en"));
});

atest("the capstone: IFC, schedule and PDF fixtures through one entry point", async () => {
  for (const f of ["mirror-15-pass.ifc", "mirror-15-doors-pass.txt"]) {
    const r = C.checkLessonP2b(fx("15-capstone", f).toString("utf8"), C.MIRROR_15);
    assert.ok(r.ok, f + "\n" + C.report(r, "en")); assert.deepEqual(r.results.filter(x => !x.ok && x.severity === "error"), [], f);
  }
  const r = await C.checkLessonP2b(new Uint8Array(fx("15-capstone", "mirror-15-sheets-pass.pdf")), C.MIRROR_15); assert.ok(r.ok, C.report(r, "en"));
  const wrong = C.checkLessonP2b(fx("15-capstone", "mirror-15-doors-pass.txt").toString("utf8").replace("D-02", "D-03"), C.MIRROR_15);
  assert.ok(!wrong.ok && fails(wrong).includes("rows"));
});

test("the checker names no other program", () => { assert.ok(!/bimapp|vendor/i.test(readFileSync(here("../public/app/check/checks-p2b.js"), "utf8"))); });

await Promise.all(pending);
done("lesson-p2b-checks.test.mjs");
