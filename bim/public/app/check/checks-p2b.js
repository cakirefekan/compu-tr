// Checks for the mirror tasks of lesson 14 (bim/lessons/14-sheets: a sheet list as delimited text and the sheets as
// one PDF) and of the capstone (bim/lessons/15-capstone: an IFC4 file, a door schedule as text, the sheets as one PDF).
// Pure JS, no DOM: runs in node (each lesson's check.mjs) and in the browser (check/index.html, through lessons.js),
// with the shape of ifccheck.js's checks: {ok, results: [{id, ok, severity, msg: {tr, en}}], facts}.
//
//   readSheetList(text)          -> {head: [string], rows: [[string]]}: a sheet list exported as delimited text (the
//                                   heading row found by its words, the rows after it)
//   checkSheetList(text, spec)   -> the rows of spec.sheets ({number, name, drawnBy, currentRevision?}); a missing
//                                   sheet, a wrong number, name or Drawn by is an error, a Current revision that
//                                   differs (or no such column) a warning
//   readPdfInfo(bytes)           -> Promise<{pages: [{w, h}] in mm, version}>: each page's MediaBox (inherited from
//                                   its page tree node when the page has none; turned by /Rotate 90 or 270), also
//                                   when the page objects sit in compressed object streams (inflated with the
//                                   platform's DecompressionStream, in node and in the browser)
//   checkSheetPdf(bytes, spec)   -> Promise: the page count (error) and each page's size (warning, ± spec.tolerance mm)
//   checkLessonP2b(input, expect) -> the check for expect.lesson: PDF bytes (or text starting with %PDF) go to
//                                   checkSheetPdf (a Promise), IFC text to ifccheck.js checkLesson (the capstone),
//                                   other text to checkSheetList (lesson 14) or checkSchedule (the capstone)
//   isPdf(input)                 -> whether bytes or text start with %PDF
//   MIRROR_14, MIRROR_15         -> what each mirror task asks for (the lessons' expect.json hold the same values;
//                                   bim/tests/lesson-p2b-checks.test.mjs keeps them equal)
//   LESSONS_P2B                  -> the check page's entries (lessons.js adds them to its list)
//   report(result, lang)         -> plain text, one line per check (ifccheck.js)
//
// Why page sizes are only warnings: whether another program's PDF export keeps a sheet's paper size page for page was
// not confirmed on a page (bim/docs/behaviour-map.md §32, UNVERIFIED), so a different size is reported, not failed.
// Text inside the PDF is not read: whether it stays text was not confirmed either (§24, §32).
// How a sheet list exports as text was not confirmed for sheet lists in particular (§30): the reader is the schedule
// reader of checks-p2a-b.js (lenient: headings in TR or EN or found by their values; one-cell rows skipped).
//
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import { report, checkLesson } from "./ifccheck.js";
import { readDelimited, checkSchedule } from "./checks-p2a-b.js";
export { report };

const lower = (s) => String(s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
const item = (id, ok, severity, tr, en) => ({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
const finish = (results, facts) => ({ ok: results.every(r => r.ok || r.severity !== "error"), results, facts });
const fmt = (x) => (Math.round(x * 10) / 10).toString();
const fmtTr = (x) => fmt(x).replace(".", ",");

// ---------- the sheet list ----------

// heading words: the parameter names of the other program's sheet properties (behaviour-map §25) and the tool's own
// field names (p2b-spec §2.6), in both languages
export const SHEET_HEADINGS = {
  number: ["Sheet Number", "Pafta numarası", "Pafta no", "Number", "Numara"],
  name: ["Sheet Name", "Pafta adı", "Name", "Ad"],
  drawnBy: ["Drawn By", "Çizen"],
  currentRevision: ["Current Revision", "Geçerli revizyon", "Son revizyon"],
};
const scheduleSpec = (spec) => ({
  title: spec.title ?? { tr: "Pafta listesi", en: "Sheet list" },
  ordered: false,
  columns: [
    { key: "number", headings: SHEET_HEADINGS.number, kind: "text" },
    { key: "name", headings: SHEET_HEADINGS.name, kind: "text" },
    { key: "drawnBy", headings: SHEET_HEADINGS.drawnBy, kind: "text" },
  ],
  rows: spec.sheets.map(s => [s.number, s.name, s.drawnBy]),
  hints: spec.hints,
});

export function readSheetList(text) {
  const { rows } = readDelimited(text);
  const words = Object.values(SHEET_HEADINGS).flat().map(lower);
  const at = rows.slice(0, 6).findIndex(r => r.some(c => words.includes(lower(c))));
  return at < 0 ? { head: [], rows } : { head: rows[at], rows: rows.slice(at + 1).filter(r => r.some(c => c !== "")) };
}

export function checkSheetList(text, spec) {
  const r = checkSchedule(text, scheduleSpec(spec)), t = scheduleSpec(spec).title;
  if (!r.facts.cols || r.facts.cols.number == null) return r;
  const want = spec.sheets.filter(s => s.currentRevision != null);
  if (!want.length) return r;
  const { rows } = readDelimited(text), head = rows[r.facts.headRow] ?? [];
  const col = head.findIndex(c => SHEET_HEADINGS.currentRevision.map(lower).includes(lower(c)));
  if (col < 0) {
    r.results.push(item("revision", false, "warning",
      `${t.tr}: Geçerli revizyon sütunu bulunamadı; revizyonlar denetlenmedi. Pafta listesine Current Revision alanını ekleyin.`,
      `${t.en}: no Current Revision column found; the revisions were not checked. Add the Current Revision field to the sheet list.`));
    return r;
  }
  const n = r.facts.cols.number, wrong = [];
  for (const s of want) {
    const row = rows.find((x, i) => i > r.facts.headRow && String(x[n] ?? "").trim() === s.number);
    if (row && String(row[col] ?? "").trim() !== String(s.currentRevision)) wrong.push({ number: s.number, got: String(row[col] ?? "").trim(), want: s.currentRevision });
  }
  r.results.push(item("revision", !wrong.length, "warning",
    !wrong.length ? `${t.tr}: geçerli revizyonlar beklenen gibi.` : `${t.tr}: ` + wrong.map(w => `${w.number} paftasında geçerli revizyon "${w.got}", beklenen ${w.want}`).join("; ") + "." + (spec.hints?.revision ? " " + spec.hints.revision.tr : ""),
    !wrong.length ? `${t.en}: the current revisions are as expected.` : `${t.en}: ` + wrong.map(w => `on ${w.number} the current revision is "${w.got}", expected ${w.want}`).join("; ") + "." + (spec.hints?.revision ? " " + spec.hints.revision.en : "")));
  return r;
}

// ---------- PDF structure ----------

const latin1 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return s; };
const toBytes = (input) => (input instanceof Uint8Array ? input : input instanceof ArrayBuffer ? new Uint8Array(input) : ArrayBuffer.isView(input) ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength) : typeof input === "string" ? Uint8Array.from(input, c => c.charCodeAt(0) & 255) : new Uint8Array(0));
export function isPdf(input) {
  if (typeof input === "string") return input.replace(/^\uFEFF/, "").startsWith("%PDF");
  const b = toBytes(input);
  for (let i = 0; i + 4 <= Math.min(b.length, 1024); i++) if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46) return true;
  return false;
}
async function inflate(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// the stream of an object: from after "stream" (and its line end) for /Length bytes when that is a direct number,
// else up to "endstream"
function streamOf(text, at, dict) {
  let s = text.indexOf("stream", at);
  if (s < 0) return null;
  s += 6; if (text[s] === "\r") s++; if (text[s] === "\n") s++;
  const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
  const end = len ? s + Number(len[1]) : text.indexOf("endstream", s);
  return end > s ? [s, end] : null;
}
function arrayAt(dict, key, objs) {
  const m = new RegExp("/" + key + "\\s*(\\[[^\\]]*\\]|\\d+\\s+\\d+\\s+R)").exec(dict);
  if (!m) return null;
  let v = m[1];
  if (/R$/.test(v)) { const o = objs.get(Number(v.split(/\s+/)[0])); v = o ? o.dict.trim() : ""; }
  const a = /\[([^\]]*)\]/.exec(v);
  return a ? a[1].trim().split(/\s+/).map(Number) : null;
}
const refOf = (dict, key) => { const m = new RegExp("/" + key + "\\s+(\\d+)\\s+\\d+\\s+R").exec(dict); return m ? Number(m[1]) : null; };
const isType = (dict, t) => new RegExp("/Type\\s*/" + t + "(?![A-Za-z])").test(dict);

export async function readPdfInfo(input) {
  const bytes = toBytes(input), text = latin1(bytes);
  if (!isPdf(bytes)) throw new Error("not a PDF");
  const version = (/%PDF-(\d\.\d)/.exec(text) ?? [])[1] ?? "";
  const objs = new Map();   // id -> {dict, stream?}; a later definition (an incremental update) wins
  const re = /(\d+)\s+(\d+)\s+obj\b/g, found = [];
  let m;
  while ((m = re.exec(text))) found.push({ id: Number(m[1]), at: m.index + m[0].length });
  for (let i = 0; i < found.length; i++) {
    const { id, at } = found[i], next = i + 1 < found.length ? found[i + 1].at : text.length;
    const endobj = text.indexOf("endobj", at), stop = endobj >= 0 && endobj < next ? endobj : next;
    const body = text.slice(at, stop), st = body.search(/\bstream[\r\n]/);
    const dict = st >= 0 ? body.slice(0, st) : body, o = { dict };
    if (st >= 0) { const r = streamOf(text, at + st, dict); if (r) o.stream = bytes.subarray(r[0], r[1]); }
    objs.set(id, o);
  }
  // compressed object streams: their objects come in as plain dictionaries
  for (const [, o] of [...objs]) {
    if (!isType(o.dict, "ObjStm") || !o.stream) continue;
    let data = o.stream;
    if (/\/FlateDecode/.test(o.dict)) { try { data = await inflate(data); } catch { continue; } }
    else if (/\/Filter/.test(o.dict)) continue;
    const s = latin1(data), n = Number((/\/N\s+(\d+)/.exec(o.dict) ?? [])[1] ?? 0), first = Number((/\/First\s+(\d+)/.exec(o.dict) ?? [])[1] ?? 0);
    const head = s.slice(0, first).trim().split(/\s+/).map(Number);
    for (let k = 0; k < n; k++) {
      const id = head[2 * k], off = head[2 * k + 1], end = k + 1 < n ? head[2 * k + 3] : s.length - first;
      if (!objs.has(id)) objs.set(id, { dict: s.slice(first + off, first + end) });
    }
  }
  // the page tree from its root (Kids in order); pages left over (a broken tree) after them in file order
  const pageIds = [], seen = new Set();
  const walk = (id, depth = 0) => {
    const o = objs.get(id);
    if (!o || seen.has(id) || depth > 64) return; seen.add(id);
    if (isType(o.dict, "Pages")) { const k = /\/Kids\s*\[([^\]]*)\]/.exec(o.dict); if (k) for (const r of k[1].matchAll(/(\d+)\s+\d+\s+R/g)) walk(Number(r[1]), depth + 1); }
    else if (isType(o.dict, "Page")) pageIds.push(id);
  };
  for (const [id, o] of objs) if (isType(o.dict, "Pages") && refOf(o.dict, "Parent") == null) walk(id);
  for (const [id, o] of objs) if (isType(o.dict, "Page") && !pageIds.includes(id)) pageIds.push(id);
  const inherited = (id, key) => {
    for (let o = objs.get(id), d = 0; o && d < 64; o = objs.get(refOf(o.dict, "Parent")), d++) {
      const v = key === "Rotate" ? (/\/Rotate\s+(-?\d+)/.exec(o.dict) ?? [])[1] : arrayAt(o.dict, key, objs);
      if (v != null) return v;
    }
    return null;
  };
  const MM = 25.4 / 72;
  const pages = pageIds.map(id => {
    const b = inherited(id, "MediaBox") ?? [0, 0, 0, 0], rot = ((Number(inherited(id, "Rotate") ?? 0) % 360) + 360) % 360;
    let w = Math.abs(b[2] - b[0]) * MM, h = Math.abs(b[3] - b[1]) * MM;
    if (rot === 90 || rot === 270) [w, h] = [h, w];
    return { w, h };
  });
  return { version, pages };
}

export async function checkSheetPdf(input, spec) {
  const results = [], facts = {}, t = spec.title ?? { tr: "Pafta PDF'i", en: "Sheet PDF" };
  let info;
  try { info = await readPdfInfo(input); }
  catch (e) {
    results.push(item("pdf:read", false, "error", `${t.tr}: dosya bir PDF olarak okunamadı (${e.message}). Paftaları PDF olarak dışa aktarın.`, `${t.en}: the file could not be read as a PDF (${e.message}). Export the sheets as PDF.`));
    return finish(results, facts);
  }
  facts.pages = info.pages.map(p => [Math.round(p.w), Math.round(p.h)]); facts.version = info.version;
  results.push(item("pdf:read", true, "error", `${t.tr}: PDF okundu.`, `${t.en}: the PDF was read.`));
  const n = info.pages.length, okN = n === spec.pages;
  results.push(item("pdf:pages", okN, "error",
    okN ? `${t.tr}: ${n} sayfa, her pafta bir sayfa.` : `${t.tr}: ${n} sayfa var, ${spec.pages} bekleniyor.` + (n === 1 && spec.pages > 1 ? " Paftaları tek bir PDF dosyasında birleştirdiniz mi? Yalnız bir paftayı mı seçtiniz?" : n > spec.pages ? " Paftalardan başka görünümler de seçilmiş olabilir." : ""),
    okN ? `${t.en}: ${n} pages, one per sheet.` : `${t.en}: ${n} page(s), ${spec.pages} expected.` + (n === 1 && spec.pages > 1 ? " Did you combine the sheets into one PDF file? Did you select only one sheet?" : n > spec.pages ? " Views other than the sheets may have been selected." : "")));
  if (spec.size && n) {
    const [W, H] = spec.size, tol = spec.tolerance ?? 2;
    const off = info.pages.map((p, i) => ({ i: i + 1, p })).filter(({ p }) => Math.abs(p.w - W) > tol || Math.abs(p.h - H) > tol);
    const turned = off.filter(({ p }) => Math.abs(p.w - H) <= tol && Math.abs(p.h - W) <= tol);
    results.push(item("pdf:size", !off.length, "warning",
      !off.length ? `${t.tr}: sayfalar ${W} × ${H} mm (${spec.paper ?? ""}).` : `${t.tr}: ` + off.map(({ i, p }) => `${i}. sayfa ${fmtTr(p.w)} × ${fmtTr(p.h)} mm`).join("; ") + `; ${W} × ${H} mm bekleniyor.` + (turned.length ? " Dikey çıkmış: yönlendirmeyi yatay seçin." : " Kağıt boyutunu antetin boyutu seçin; sayfaya sığdırmayı kullanmayın."),
      !off.length ? `${t.en}: the pages are ${W} × ${H} mm (${spec.paper ?? ""}).` : `${t.en}: ` + off.map(({ i, p }) => `page ${i} is ${fmt(p.w)} × ${fmt(p.h)} mm`).join("; ") + `; ${W} × ${H} mm expected.` + (turned.length ? " It came out portrait: choose landscape orientation." : " Choose the title block's paper size; do not fit to the page.")));
  }
  return finish(results, facts);
}

// ---------- what the mirror tasks ask for ----------

export const MIRROR_14 = {
  lesson: "14-sheets",
  sheetList: {
    title: { tr: "L14 pafta listesi", en: "L14 sheet list" },
    sheets: [
      { number: "A101", name: ["Ground floor plan", "Zemin kat planı"], drawnBy: "L14-A", currentRevision: "1" },
      { number: "A102", name: ["Section and doors", "Kesit ve kapılar"], drawnBy: "L14-B", currentRevision: "2" },
    ],
    hints: {
      rows: { tr: "İki pafta olmalı: A101 ve A102. Her paftada Appears In Sheet List açık mı?", en: "There should be two sheets: A101 and A102. Is Appears In Sheet List ticked on each sheet?" },
      values: { tr: "Pafta adlarını ve Drawn By (çizen) değerlerini görevin tablosundaki gibi yazın.", en: "Type the sheet names and Drawn By values as in the task's table." },
      revision: { tr: "Revizyon 1'in bulutu plan görünümünde (A101) olmalı; revizyon 2 A102'de Revisions on Sheets ile işaretlenir.", en: "Revision 1's cloud belongs in the plan (A101); revision 2 is ticked on A102 in Revisions on Sheets." },
    },
  },
  pdf: { title: { tr: "L14 paftaları (PDF)", en: "L14 sheets (PDF)" }, pages: 2, size: [420, 297], paper: "A3", tolerance: 2 },
};
export const MIRROR_15 = {
  lesson: "15-capstone",
  ifc: {
    storeys: [0, 300], storeyTolerance: 1,
    slabs: { min: 1 },
    ceilings: { count: 1, predefined: "CEILING", height: 260, heightTolerance: 2 },
    furniture: { min: 2, storeys: [0, 300] },
    roof: { count: 1, form: "GABLE_ROOF", pitch: 30, pitchTolerance: 0.5 },
    attachedWalls: { low: 300, lowCount: 2, tolerance: 2, highMin: 400, highMax: 560, highCount: 2 },
  },
  schedule: {
    file: "doors", title: { tr: "L15 kapı listesi", en: "L15 door schedule" }, ordered: true,
    columns: [{ key: "mark", headings: ["Mark", "İşaret"], kind: "text" }, { key: "familyType", headings: ["Family and Type", "Aile ve tip"], kind: "contains" }],
    rows: [["D-01", "L15-D90"], ["D-02", "L15-D80"]],
    hints: {
      rows: { tr: "İki kapı olmalı, işaretleri D-01 ve D-02 (her örnek ayrı satırda).", en: "Two doors, marked D-01 and D-02 (every instance on its own row)." },
      values: { tr: "D-01 güney duvarındaki L15-D90 kapısı, D-02 kuzey duvarındaki L15-D80 kapısı.", en: "D-01 is the L15-D90 door in the south wall, D-02 the L15-D80 door in the north wall." },
      order: { tr: "İşarete göre artan sırada.", en: "Sorted by Mark, ascending." },
    },
  },
  pdf: { title: { tr: "L15 paftaları (PDF)", en: "L15 sheets (PDF)" }, pages: 2, size: [420, 297], paper: "A3", tolerance: 2 },
};
export const MIRRORS_P2B = { "14-sheets": MIRROR_14, "15-capstone": MIRROR_15 };

const asText = (input) => (typeof input === "string" ? input : new TextDecoder("utf-8").decode(toBytes(input)));
export function checkLessonP2b(input, expect) {
  if (!MIRRORS_P2B[expect?.lesson]) throw new Error("no check for lesson " + expect?.lesson);
  if (isPdf(input)) return checkSheetPdf(input, expect.pdf);
  const text = asText(input);
  if (expect.lesson === "14-sheets") return checkSheetList(text, expect.sheetList);
  if (/^\s*ISO-10303-21;/.test(text)) return checkLesson(text, expect.ifc);
  return checkSchedule(text, expect.schedule);
}
// the check page's entries for these lessons (lessons.js adds them to its list): accept, the files the page takes
export const LESSONS_P2B = [
  { id: "14-sheets", n: "14", accept: ".txt,.csv,.pdf", name: { tr: "Paftalar (pafta listesi TXT ve PDF)", en: "Sheets (sheet list TXT and PDF)" } },
  { id: "15-capstone", n: "15", accept: ".ifc,.txt,.csv,.pdf", name: { tr: "Bitirme projesi (IFC, TXT, PDF)", en: "Capstone (IFC, TXT, PDF)" } },
];
