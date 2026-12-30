// The portfolio (lesson 25; roadmap §3b): from the projects a student chooses, one self-contained offline HTML file,
// a printable PDF of the same content (core/pdf.js sheetsPdf) and, if asked, a zip of the open files (core/zip.js):
// each project's IFC, its sheets' PDF, its schedules as text, with the HTML and the PDF and a list of contents. Made
// on the student's computer; nothing is sent anywhere. Pure: runs in node (bim/tests/portfolio.test.mjs) and in the
// browser (ui/portfolio.js).
//   buildPortfolio({entries, lang, date, personal: {name, school, contact}, hours, stripPeople = true, zip = false,
//                   fonts}) -> Promise<{name, html, pdf, zip, pages, files: [{name, size}], over: [{name, size}]}>
//     entries: what collect.js takes, one per project. personal: shown only where typed; the PDF's author stays
//     empty. stripPeople: every people field of the projects (collect.js PEOPLE) is emptied first.
//     date: the portfolio's date (also the IFC's and the PDFs'); with the same input and date the bytes are the same:
//     a PDF's file identifier is worked out from its own content (stableId), not drawn at random.
//     over: the files above LIMIT (25 MB), which the dialog warns about. zip: the IFC and the sheets' PDF are in the
//     zip and the HTML names them there instead of carrying them a second time as data: links.
//     Too big: as each project is drawn its share of the page is added up (estimate); above HARD_LIMIT (50 MB) the
//     build stops before the HTML, the PDF and the zip are put together, with an Error whose code is "PF_TOO_BIG"
//     (and size, the estimate so far), so that the browser's memory is not exhausted.
//     An invalid date is refused at once (Error code "PF_DATE").
import { sheetsPdf, loadFonts } from "../../core/pdf.js";
import { zip as zipFiles, fileSlug } from "../../core/zip.js";
import { EX } from "../sheets/index.js";
import { collect } from "./collect.js";
import { runBrief, briefById } from "./briefs.js";
import { html } from "./html.js";
import { pages } from "./pages.js";
import { LIMIT, HARD_LIMIT, isoDate, personalOf, byteLength, clean } from "./text.js";
import { t } from "../i18n.js";
export { LIMIT, HARD_LIMIT } from "./text.js";
export { PEOPLE, peopleIn, withoutPeople, collect, ifcSummary } from "./collect.js";
export { BRIEFS, briefById, registerBrief, runBrief, capstoneRequirements } from "./briefs.js";

const MAKER = { creator: "bim.compu.tr", producer: "bim.compu.tr" };
// a PDF's /ID [<a> <a>] (32 hex digits) written from a digest of the file before it: the same file, the same bytes
export async function stableId(bytes) {
  const tail = new TextDecoder("latin1").decode(bytes.subarray(Math.max(0, bytes.length - 400))), at = tail.lastIndexOf("/ID [<");
  if (at < 0) return bytes;
  const start = bytes.length - tail.length + at + 6, digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.subarray(0, start)));
  const hex = [...digest.subarray(0, 16)].map(b => b.toString(16).padStart(2, "0")).join(""), enc = new TextEncoder().encode(hex), out = bytes.slice();
  out.set(enc, start); out.set(enc, start + 32 + 3);
  return out;
}

export async function buildPortfolio({ entries = [], lang = "tr", date = new Date(), personal = {}, hours = "", stripPeople = true, zip = false, fonts = null } = {}) {
  if (!entries.length) throw new Error("portfolio: no project");
  if (!(date instanceof Date) || isNaN(date)) throw Object.assign(new Error("portfolio: invalid date"), { code: "PF_DATE" });
  const L = lang === "en" ? "en" : "tr", F = fonts || await loadFonts(), day = isoDate(date);
  const projects = [], slugs = new Set();
  let estimate = 0;
  const tooBig = () => { if (estimate > HARD_LIMIT) throw Object.assign(new Error("portfolio: too big (" + estimate + " B)"), { code: "PF_TOO_BIG", size: estimate }); };
  for (const [i, entry] of entries.entries()) {
    const P = collect(entry, { lang: L, date, stripPeople });
    let slug = fileSlug(P.name, "proje"); for (let k = 2; slugs.has(slug); k++) slug = fileSlug(P.name, "proje") + "-" + k; slugs.add(slug);
    for (const x of [...P.sheets, ...P.views]) x.svg = clean(x.svg);   // (no direction controls in the pictures' text either)
    P.n = i + 1; P.slug = slug; P.dir = String(P.n).padStart(2, "0") + "-" + slug + "/";
    P.files = { ifc: slug + ".ifc", schedules: P.schedules.map(s => fileSlug(s.name, "liste") + ".txt") };
    // (the page's share of this project: its pictures once, the files as base64 unless they go in the zip)
    estimate += [...P.sheets, ...P.views].reduce((n, x) => n + x.svg.length, 0) + P.snapshots.reduce((n, x) => n + (x.dataUrl || "").length, 0) + (P.ifc && !zip ? P.ifc.text.length * 4 / 3 : 0);
    tooBig();
    P.sheetPdf = P.sheetPdf ? { name: slug + "-" + t("ui.sh.pdf.file", {}, L) + ".pdf", bytes: await stableId(await EX.sheetsPdfFile(P.project, P.ev, P.sheets.map(s => s.id), { lang: L, date, fonts: F })) } : null;
    if (P.sheetPdf && !zip) { estimate += P.sheetPdf.bytes.length * 4 / 3; tooBig(); }
    // (a capstone brief checks the project as chosen, people fields and all: its report says whether a field is filled, never what it holds)
    P.check = P.brief ? await runBrief(P.brief, P.project, P.ev, { lang: L, date, fonts: F, ifcText: P.ifc?.text, source: entry.project }) : null;
    // (said in the report: the sheets, IFC and PDF beside it show those fields emptied)
    if (P.check && stripPeople && briefById(P.brief)?.capstone) P.check.kept = true;
    projects.push(P);
  }
  const doc = { lang: L, date: day, personal: personalOf(personal), hours: String(hours ?? "").trim().slice(0, 40), projects, stripPeople: !!stripPeople, zip: !!zip };
  const name = fileSlug(t("pf.file", {}, L), "portfolyo") + (day ? "-" + day : "");
  const text = html(doc), pgs = pages(doc, F);
  const pdf = await stableId(await sheetsPdf(pgs, { title: t("pf.doc.title", {}, L), lang: L, date, fonts: F, author: "", roles: {}, ...MAKER }));
  let z = null;
  if (zip) {
    const files = [{ name: name + ".html", data: text }, { name: name + ".pdf", data: pdf }];
    for (const P of projects) {
      const dir = P.dir;
      if (P.ifc) files.push({ name: dir + P.files.ifc, data: P.ifc.text });
      if (P.sheetPdf) files.push({ name: dir + P.sheetPdf.name, data: P.sheetPdf.bytes });
      P.schedules.forEach((s, k) => files.push({ name: dir + P.files.schedules[k], data: s.text }));
    }
    const list = [t("pf.zip.contents", {}, L) + " · " + t("pf.doc.title", {}, L) + " · " + day, "", ...files.map(f => f.name + "  (" + byteLength(f.data) + " B)"), "", t("pf.doc.made", {}, L) + ". " + t("pf.doc.madeText", {}, L)];
    files.unshift({ name: fileSlug(t("pf.zip.contents", {}, L), "icindekiler") + ".txt", data: list.join("\r\n") + "\r\n" });
    z = zipFiles(files, { date });
  }
  const out = [{ name: name + ".html", size: byteLength(text) }, { name: name + ".pdf", size: pdf.length }, ...(z ? [{ name: name + ".zip", size: z.length }] : [])];
  return { name, html: text, pdf, zip: z, pages: pgs, doc, files: out, over: out.filter(f => f.size > LIMIT) };
}
