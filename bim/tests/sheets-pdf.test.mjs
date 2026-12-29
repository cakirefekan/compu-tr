// node bim/tests/sheets-pdf.test.mjs: sheets on paper (p2b-spec.md §4.4, §6, §12): each page's size is its title
// block's paper (A0, A1, A3, A4 portrait), the PDF's MediaBox is W·72/25.4 × H·72/25.4 pt, two sheets in one file are
// two pages with the sheet numbers as bookmarks, separate files are named <number>-<name>.pdf, text stays text.
import { test, done, assert, M, evaluate, near } from "./lib.mjs";
import { SM, EX, sheetProject } from "./sheets-lib.mjs";
const { sheetsPdf } = await import("../public/core/pdf.js");
const { readPdfInfo } = await import("../public/app/check/checks-p2b.js");

const papers = async () => {
  let { p, a } = sheetProject(), out = [];
  for (const [name, W, H] of [["type.tb.A0", 1189, 841], ["type.tb.A1", 841, 594], ["type.tb.A3", 420, 297], ["type.tb.A4p", 210, 297]]) {
    let ty; [p, ty] = SM.titleblockType(p, name); const q = SM.setTitleblock(p, a, ty);
    const [pg] = EX.sheetPages(q, evaluate(q), [a]);
    out.push({ name, W, H, pg, info: await readPdfInfo(await EX.sheetsPdfFile(q, evaluate(q), [a], { date: new Date(0) })) });
  }
  return out;
};
const cases = await papers();
test("sheetPages: the SVG's size is the title block's paper", () => {
  for (const c of cases) {
    assert.match(c.pg.svg, new RegExp(`^<svg xmlns="http://www.w3.org/2000/svg" width="${c.W}mm" height="${c.H}mm" viewBox="0 0 ${c.W} ${c.H}"`), c.name);
    assert.deepEqual(c.pg.size, [c.W, c.H]);
  }
});
test("the PDF's MediaBox is the paper at true scale", () => {
  for (const c of cases) { assert.equal(c.info.pages.length, 1); near(c.info.pages[0].w, c.W, 0.01, c.name); near(c.info.pages[0].h, c.H, 0.01, c.name); }
});
const two = await (async () => {
  let { p, a, b, plan } = sheetProject();
  [p] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  p = SM.setSheet(p, b, { name: "Kesit / görünüş" });
  const ev = evaluate(p), bytes = await EX.sheetsPdfFile(p, ev, [a, b], { date: new Date(0) }), stats = sheetsPdf.last;
  return { p, a, b, bytes, stats, info: await readPdfInfo(bytes), files: await EX.sheetsPdfFiles(p, ev, [a, b], { date: new Date(0) }) };
})();
test("two sheets in one file: two pages, bookmarks by number; text stays text", () => {
  const s = new TextDecoder("latin1").decode(two.bytes);
  assert.equal(two.info.pages.length, 2);
  assert.match(s, /\/Outlines/); assert.match(s, /\/PageLabels << \/Nums \[0 << \/P \(A101\) >> 1 << \/P \(A102\) >>/);
  assert.ok(two.stats.texts > 10, "texts written as text: " + two.stats.texts);
});
test("separate files named <number>-<name>.pdf", () => {
  assert.deepEqual(two.files.map(f => f.name), ["A101-Zemin kat planı.pdf", "A102-Kesit _ görünüş.pdf"]);
  assert.ok(two.files.every(f => new TextDecoder().decode(f.bytes.slice(0, 5)) === "%PDF-"));
  assert.equal(EX.sheetFileName(two.p, two.a), "A101-Zemin kat planı.pdf");
});
done("sheets-pdf.test.mjs");
