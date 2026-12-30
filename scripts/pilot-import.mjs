// The pilot's import, on the instructor's computer only (bim/pilot/egitmen-rehberi.md §5; bim/pilot/legal-requirements.json
// I-LOCAL, I-OUTSIDE-REPO, I-AUDIT, I-RECEIVED-DATE, I-DELETE-LOG). It makes no network request.
//   node scripts/pilot-import.mjs --out <folder> [--received YYYY-MM-DD] [--pilot-end YYYY-MM-DD --keep-days N] <zip | folder of zips>...
//   node scripts/pilot-import.mjs --out <folder> --delete <code> [--log <file>]
// Reads the zips the feedback form saved (bim/public/pilot/), clears the people fields and the project name in every
// file again (bim/public/pilot/files.js: the form does it first, unless the student unticked it), lists what still
// looks personal and holds such a file back, runs the lesson file checks on the rest (bim/public/app/check/lessons.js,
// the check page's own functions), and writes into <folder>: <code>/answers.json, <code>/<lesson>/<files>, ozet.md
// (times per lesson against the lessons' own estimates, the checks, difficulty, stuck points) and teslim-kaydi.json
// (by code: when it was received and by when it must be deleted). Each code's folder also gets import.json (what the
// summary needs: times, checks, file problems; no file contents), so that ozet.md is always written from the codes
// that are in <folder>. --delete removes a code's folder, writes ozet.md again without it, marks it deleted in
// teslim-kaydi.json and adds a line to the deletion log (default <folder>/silme-kaydi.csv; keep it for at least
// three years). A code marked deleted (in the receipt or the log) is never read again from a zip.
// <folder> must be outside this repository and outside any git working tree: the script refuses it otherwise. No
// student file is ever written into the repository.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync, realpathSync, rmSync, appendFileSync } from "node:fs";
import { join, resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { unzip } from "./unzip.mjs";
import { clearFile, auditOf } from "../bim/public/pilot/files.js";
import { PILOT_LESSONS, PARTS, RESULTS, FORMAT, EXT, MAX_TEXT, normCode, estimateOf, labelOf } from "../bim/public/pilot/form.js";
import { lessonById } from "../bim/public/app/check/lessons.js";
import { fileSlug } from "../core/zip.js";

export const REPO = resolve(fileURLToPath(new URL("..", import.meta.url)));
export const MAX_KEEP_DAYS = 90;
const KIND_OF_EXT = { json: "project", ifc: "ifc", pdf: "pdf", txt: "text", csv: "csv" };
const NAME = /^files\/(\d\d)\/L(\d\d)-([a-z0-9-]+)-(\d+)\.(json|ifc|pdf|txt|csv)$/;
const today = () => new Date().toISOString().slice(0, 10);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// ---------- the folder rule ----------
// the nearest folder of p that exists, with links resolved
function real(p) { let q = resolve(p); const rest = []; while (!existsSync(q)) { rest.unshift(q.slice(dirname(q).length + 1)); const up = dirname(q); if (up === q) break; q = up; } return join(realpathSync(q), ...rest); }
const inside = (p, root) => p === root || p.startsWith(root.endsWith(sep) ? root : root + sep);
// why a folder may not take student files, or null when it may
export function refuseFolder(dir) {
  if (!dir) return "no folder given (--out)";
  const p = real(dir), repo = real(REPO);
  if (inside(p, repo)) return "the folder is inside this repository: " + p;
  for (let q = p; ; q = dirname(q)) { if (existsSync(join(q, ".git"))) return "the folder is inside a git working tree (" + q + "): student files never go into a repository"; if (dirname(q) === q) break; }
  return null;
}

// ---------- one zip ----------
// -> {code, slug, saved, consent, general, lessons: {n: {...answers, files: [{name, kind, data, audit, held}]}}, ignored} | {refused}
export function readPilotZip(bytes) {
  let entries; try { entries = unzip(bytes); } catch (e) { return { refused: "not a pilot zip: " + e.message }; }
  const a = entries.find(e => e.name === "answers.json");
  if (!a) return { refused: "no answers.json" };
  let j; try { j = JSON.parse(new TextDecoder().decode(a.data)); } catch { return { refused: "answers.json is not JSON" }; }
  if (j.format !== FORMAT || j.version !== 1) return { refused: "not a pilot zip (format)" };
  const code = normCode(j.code);
  if (!code) return { refused: "no participant code" };
  if (j.adult !== true) return { refused: "no 18+ answer: nothing is read" };
  if (j.notice?.read !== true) return { refused: "the notice was not acknowledged: nothing is read" };
  const slug = fileSlug(code), out = { code, slug, saved: DATE.test(j.saved) ? j.saved : null, consent: { quotes: j.consent?.quotes === true }, general: String(j.general ?? "").slice(0, MAX_TEXT), answers: cleanAnswers(j, code), lessons: {}, ignored: [] };
  const known = new Set(["answers.json", "aydinlatma-metni.txt"]);
  for (const l of PILOT_LESSONS) {
    const x = (Array.isArray(j.lessons) ? j.lessons.find(y => y && y.n === l.n) : null) || {}, files = [];
    for (const f of Array.isArray(x.files) ? x.files : []) {
      known.add(f.name);
      const e = entries.find(e => e.name === f.name), m = NAME.exec(String(f.name));
      if (!m || m[1] !== l.n || m[2] !== l.n) { files.push({ name: String(f.name), refused: "an unexpected file name" }); continue; }
      if (!e) { files.push({ name: f.name, missing: true }); continue; }
      const kind = KIND_OF_EXT[m[5]], name = `L${l.n}-${slug}-${m[4]}${EXT[kind]}`;
      let data, cleared;
      try { ({ data, cleared } = clearFile(kind, e.data, labelOf(l.n))); } catch (err) { files.push({ name, refused: "unreadable: " + err.message }); continue; }
      const audit = auditOf(kind, data);
      files.push({ name, kind, data, cleared, audit: audit.map(b => b.where), held: audit.length > 0, studentCleared: f.cleared === true });
    }
    out.lessons[l.n] = {
      ...cleanLesson(x, l), files,
    };
  }
  // what the zip held besides: only the kind is kept (a name may carry a person's name)
  out.ignored = entries.map(e => e.name).filter(n => !known.has(n)).map(n => (/\.([A-Za-z0-9]{1,8})$/.exec(n) || [, "?"])[1].toLowerCase());
  return out;
}
// answers.json as the instructor keeps it: only the fields the form writes, in their types and lengths (a field
// added by hand to a zip is not kept)
const numOr = (x, lo, hi) => (typeof x === "number" && isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : null);
const txt = (x) => String(x ?? "").slice(0, MAX_TEXT);
function cleanLesson(x, l) {
  return {
    minutes: Object.fromEntries(PARTS.map(k => [k, numOr(x.minutes?.[k], 0, 6000) ?? 0])),
    typed: Object.fromEntries(PARTS.map(k => [k, x.typed?.[k] === true])),
    stuck: (Array.isArray(x.stuck) ? x.stuck : []).slice(0, 30).map(r => ({ part: PARTS.includes(r?.part) ? r.part : "tutorial", step: String(r?.step ?? "").slice(0, 12), text: txt(r?.text) })),
    check: { result: RESULTS.includes(x.check?.result) ? x.check.result : "", text: txt(x.check?.text) },
    difficulty: numOr(x.difficulty, 1, 5),
    questions: { correct: numOr(x.questions?.correct, 0, l.questions), total: l.questions },
    comment: txt(x.comment),
  };
}
function cleanAnswers(j, code) {
  return {
    format: FORMAT, version: 1, saved: DATE.test(j.saved) ? j.saved : null, lang: j.lang === "en" ? "en" : "tr", code, adult: true,
    notice: { read: true, version: String(j.notice?.version ?? "").slice(0, 40) },
    consent: { quotes: j.consent?.quotes === true, core: j.consent?.core === true ? true : j.consent?.core === false ? false : null },
    lessons: PILOT_LESSONS.map(l => {
      const x = (Array.isArray(j.lessons) ? j.lessons.find(y => y && y.n === l.n) : null) || {};
      return { n: l.n, id: l.id, ...cleanLesson(x, l), files: (Array.isArray(x.files) ? x.files : []).filter(f => NAME.test(String(f?.name))).map(f => ({ name: f.name, kind: KIND_OF_EXT[NAME.exec(f.name)[5]], cleared: f.cleared === true })) };
    }),
    general: txt(j.general),
  };
}
// the lesson file checks on the files not held back: an IFC lesson checks each IFC; lesson 18 checks its package
const brief = (r) => (r ? { ok: r.ok, errors: r.results.filter(x => x.severity === "error").map(x => x.id), warnings: r.results.filter(x => x.severity === "warning").map(x => x.id) } : null);
export async function runChecks(p) {
  if (p.refused) return p;
  for (const l of PILOT_LESSONS) {
    const x = p.lessons[l.n], ok = x.files.filter(f => f.data && !f.held);
    x.checker = null;
    if (!l.check || !ok.length) continue;
    const entry = lessonById(l.check);
    try {
      if (entry.multi) x.checker = brief(await entry.checkFiles(ok.map(f => ({ name: f.name, bytes: f.data }))));
      else { const ifc = ok.filter(f => f.kind === "ifc").pop(); if (ifc) x.checker = brief(await entry.check(new TextDecoder().decode(ifc.data))); }
    } catch (err) { x.checker = { ok: false, errors: ["read: " + err.message], warnings: [] }; }
  }
  return p;
}

// ---------- the summary ----------
const studentSaid = { "": "-", pass: "geçti", warn: "uyarılarla geçti", fail: "hata", cannot: "çalıştıramadı" };
const checkerSaid = (c) => !c ? "-" : c.ok ? (c.warnings.length ? "uyarılarla geçti (" + c.warnings.join(", ") + ")" : "geçti") : "hata (" + c.errors.join(", ") + ")";
// the student's result beside the checker's: the same, or different (a person decides: a false alarm or a miss)
export function agrees(said, c) {
  if (!c || !said || said === "cannot") return "";
  const mine = c.ok ? (c.warnings.length ? "warn" : "pass") : "fail";
  return mine === said || (said === "pass" && mine === "warn") ? "aynı" : "**farklı**";
}
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const mean = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
export function summary(list, { date = today() } = {}) {
  const ok = list.filter(p => !p.refused), L = [];
  L.push("# Pilot özeti", "", `Oluşturma: ${date}, scripts/pilot-import.mjs. Katılımcı: ${ok.length}. Reddedilen zip: ${list.length - ok.length}.`,
    "Süreler dakikadır. Tahminler derslerin kendi sayfalarında yazan sürelerdir: öğretici; nasıl yapılır + başvuru + açıklama (okuma). Sorular için süre yazmaz.",
    "Serbest metin yalnızca alıntı rızası verenlerden gösterilir; ötekiler için ham yanıtlara (<kod>/answers.json) bakın. Bu dosya eğitmenin çalışma dosyasıdır: depoya girmez. Bir alıntıyı rapora koyarken kodu silin.", "");
  for (const p of list.filter(p => p.refused)) L.push(`- Reddedildi: ${p.file ?? "?"}: ${p.refused}`);
  for (const p of ok.filter(p => p.ignored?.length)) L.push(`- ${p.code}: zip'teki ${p.ignored.length} girdi okunmadı (formun yazmadığı dosyalar; türleri: ${[...new Set(p.ignored)].join(", ")})`);
  if (list.some(p => p.refused) || ok.some(p => p.ignored?.length)) L.push("");
  L.push("## Süreler: ders başına ortalama", "", "| Ders | Kişi | Öğretici / tahmin | Okuma / tahmin | Sorular | Toplam / tahmin (ikisini de verenler) | Fark | Zorluk (ort.) |", "|---|---|---|---|---|---|---|---|");
  for (const l of PILOT_LESSONS) {
    const rows = ok.map(p => p.lessons[l.n]).filter(x => PARTS.some(k => +x.minutes[k] > 0));
    // a part's mean over those who gave it a time (a part left at 0 is not counted as 0 minutes)
    const part = (k) => mean(rows.map(x => +x.minutes[k] || 0).filter(v => v > 0));
    const tut = part("tutorial"), rd = part("reading"), qs = part("questions");
    const tot = mean(rows.filter(x => +x.minutes.tutorial > 0 && +x.minutes.reading > 0).map(x => +x.minutes.tutorial + +x.minutes.reading)), d = rows.map(x => x.difficulty).filter(v => v != null);
    L.push(`| ${l.n}${l.optional ? " (isteğe bağlı)" : ""} | ${rows.length} | ${tut ?? "-"} / ${l.est.tutorial} | ${rd ?? "-"} / ${l.est.reading} | ${qs ?? "-"} | ${tot ?? "-"} / ${estimateOf(l)} | ${tot == null ? "-" : (tot - estimateOf(l) >= 0 ? "+" : "") + (tot - estimateOf(l))} | ${d.length ? (d.reduce((a, b) => a + b, 0) / d.length).toFixed(1) : "-"} |`);
  }
  L.push("");
  for (const l of PILOT_LESSONS) {
    L.push(`## Ders ${l.n}: ${l.name.tr}`, "", `Tahmin: öğretici ${l.est.tutorial}, okuma ${l.est.reading}; toplam ${estimateOf(l)} dk. Soru sayısı ${l.questions}.`, "",
      "| Kod | Öğretici | Okuma | Sorular | Toplam / tahmin | Zorluk | Soru puanı | Öğrencinin denetim sonucu | Denetleyicinin sonucu (yeniden) | |", "|---|---|---|---|---|---|---|---|---|---|");
    for (const p of ok) {
      const x = p.lessons[l.n], m = x.minutes, typed = (k) => (x.typed?.[k] ? "*" : ""), sum = (+m.tutorial || 0) + (+m.reading || 0);
      L.push(`| ${p.code} | ${(m.tutorial || "-") + typed("tutorial")} | ${(m.reading || "-") + typed("reading")} | ${(m.questions || "-") + typed("questions")} | ${sum || "-"} / ${estimateOf(l)} | ${x.difficulty ?? "-"} | ${x.questions?.correct ?? "-"} / ${x.questions?.total ?? l.questions} | ${studentSaid[x.check.result || ""] ?? "-"} | ${cell(checkerSaid(x.checker))} | ${agrees(x.check.result, x.checker)} |`);
    }
    L.push("", "(* dakikayı öğrenci kendisi yazdı; ötekiler formun saatinden.)");
    const stuck = ok.flatMap(p => p.lessons[l.n].stuck.map(r => ({ p, r })));
    if (stuck.length) { L.push("", "Takılınan yerler:", ""); for (const { p, r } of stuck) L.push(`- ${p.code}, ${r.part}, adım ${cell(r.step) || "?"}: ${p.consent.quotes ? cell(r.text) : "[metin: alıntı rızası yok]"}`); }
    const said = ok.filter(p => p.lessons[l.n].check.text || p.lessons[l.n].comment);
    if (said.length) { L.push("", "Denetim ve ders hakkında yazılanlar:", ""); for (const p of said) { const x = p.lessons[l.n]; L.push(`- ${p.code}: ${p.consent.quotes ? cell([x.check.text, x.comment].filter(Boolean).join(" / ")) : "[metin: alıntı rızası yok]"}`); } }
    const files = ok.flatMap(p => p.lessons[l.n].files.map(f => ({ p, f })));
    const bad = files.filter(({ f }) => f.missing || f.refused || f.held);
    if (bad.length) { L.push("", "Dosya sorunları (değerler yazılmaz):", ""); for (const { p, f } of bad) L.push(`- ${p.code} ${f.name}: ${f.missing ? "zip'te yok" : f.refused ? f.refused : "temizledikten sonra kişisel görünen alan kaldı: " + f.audit.join(", ") + ". Dosya yazılmadı ve denetlenmedi: elle temizleyip yeniden çalıştırın."}`); }
    L.push("");
  }
  L.push("## Genel yorumlar", "");
  for (const p of ok) if (p.general.trim()) L.push(`- ${p.code}: ${p.consent.quotes ? cell(p.general) : "[metin: alıntı rızası yok]"}`);
  L.push("", "## Okuma notu", "", "\"farklı\" satırları denetleyicinin olası yanlış alarmı (öğrenci doğru yaptı, denetleyici hata dedi) ya da kaçırdığıdır (denetleyici geçti dedi, iş eksik). Hangisi olduğuna dosyaya bakan bir kişi karar verir (bim/pilot/egitmen-rehberi.md §7).", "");
  return L.join("\n");
}

// ---------- the receipt, the records and the deletion log ----------
const addDays = (d, n) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export function receipt(prev, list, { received = today(), pilotEnd = null, keepDays = null } = {}) {
  const r = { note: "By participant code: when the zip was received and by when it must be deleted (bim/pilot/egitmen-rehberi.md §6; at most three months after the pilot ends). No names.", codes: { ...(prev?.codes || {}) } };
  for (const p of list.filter(p => !p.refused)) {
    const was = r.codes[p.code] || {};
    r.codes[p.code] = { ...was, received: was.received || received, saved: p.saved, deleteBy: pilotEnd && keepDays != null ? addDays(pilotEnd, keepDays) : was.deleteBy || "[SÜRE]" };
  }
  return r;
}
// a code's record for the summary: everything but the files' bytes and the raw answers
export const recordOf = (p) => ({ ...p, answers: undefined, file: undefined, lessons: Object.fromEntries(Object.entries(p.lessons).map(([n, x]) => [n, { ...x, files: x.files.map(({ data, ...f }) => f) }])) });
// the records of every code in <out> (each <slug>/import.json), in the codes' order
export function records(out) {
  if (!existsSync(out)) return [];
  const list = [];
  for (const d of readdirSync(out)) { const f = join(out, d, "import.json"); if (existsSync(f)) { try { list.push(JSON.parse(readFileSync(f, "utf8"))); } catch { /* a broken record is left out */ } } }
  return list.sort((a, b) => +a.code.slice(1) - +b.code.slice(1));
}
// the codes marked deleted: in the receipt, or in the deletion log -> Map(code, date)
export function deletedCodes(out, log = join(out, "silme-kaydi.csv")) {
  const m = new Map(), rp = join(out, "teslim-kaydi.json");
  if (existsSync(rp)) { try { for (const [c, v] of Object.entries(JSON.parse(readFileSync(rp, "utf8")).codes || {})) if (v.deleted) m.set(c, v.deleted); } catch { /* not ours */ } }
  if (existsSync(log)) for (const line of readFileSync(log, "utf8").split(/\r?\n/).slice(1)) { const [d, c] = line.split(","); if (c && normCode(c) && !m.has(normCode(c))) m.set(normCode(c), d); }
  return m;
}
const writeSummary = (out, refused = []) => writeFileSync(join(out, "ozet.md"), summary([...refused, ...records(out)]));
const csv = (s) => /[",\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);
export function deleteCode(out, code, { log = join(out, "silme-kaydi.csv"), date = today() } = {}) {
  const c = normCode(code); if (!c) throw new Error("not a participant code: " + code);
  const dir = join(out, fileSlug(c)), had = existsSync(dir);
  if (had) rmSync(dir, { recursive: true, force: true });
  if (!existsSync(log)) writeFileSync(log, "tarih,katilimci_kodu,ne_silindi\n");
  appendFileSync(log, [date, c, had ? "teslim klasörü (answers.json, import.json ve dosyalar); ozet.md onsuz yeniden yazıldı; zip'i eğitmen ayrıca siler" : "klasör yoktu"].map(csv).join(",") + "\n");
  const rp = join(out, "teslim-kaydi.json"), r = existsSync(rp) ? JSON.parse(readFileSync(rp, "utf8")) : receipt(null, []);
  r.codes[c] = { ...(r.codes[c] || {}), deleted: date };
  writeFileSync(rp, JSON.stringify(r, null, 1) + "\n");
  // the summary again, from the codes that are left: nothing of the deleted code stays in it
  if (existsSync(join(out, "ozet.md")) || records(out).length) writeSummary(out);
  return had;
}

// ---------- the command ----------
const USAGE = "usage: node scripts/pilot-import.mjs --out <folder outside the repository> [--received YYYY-MM-DD] [--pilot-end YYYY-MM-DD --keep-days N] <zip | folder>...\n       node scripts/pilot-import.mjs --out <folder> --delete <code> [--log <file>]";
export async function main(argv) {
  const args = argv.slice(), flag = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : null; };
  const out = flag("--out"), del = flag("--delete"), log = flag("--log"), received = flag("--received") || today(), pilotEnd = flag("--pilot-end"), keep = flag("--keep-days");
  const why = refuseFolder(out) || (log ? refuseFolder(log) : null);
  if (why) { console.error("pilot-import: refused: " + why); return 2; }
  if (del) {
    if (!normCode(del)) { console.error("pilot-import: not a participant code: " + del); return 2; }
    const had = deleteCode(resolve(out), del, log ? { log: resolve(log) } : {}); console.error(`pilot-import: ${del}: ${had ? "deleted" : "nothing to delete"}; logged; ozet.md written again.`); return 0;
  }
  if (!DATE.test(received) || (pilotEnd && !DATE.test(pilotEnd))) { console.error("pilot-import: dates are YYYY-MM-DD"); return 2; }
  if ((keep == null) !== (pilotEnd == null)) { console.error("pilot-import: --pilot-end and --keep-days go together (the deletion date is the pilot's end plus the days)"); return 2; }
  const keepDays = keep == null ? null : +keep;
  if (keepDays != null && !(keepDays >= 0 && keepDays <= MAX_KEEP_DAYS)) { console.error(`pilot-import: --keep-days is at most ${MAX_KEEP_DAYS} (three months)`); return 2; }
  if (!args.length) { console.error(USAGE); return 2; }
  const missing = args.filter(a => !existsSync(a));
  if (missing.length) { console.error("pilot-import: no such zip or folder: " + missing.join(", ")); return 2; }
  const zips = args.flatMap(a => statSync(a).isDirectory() ? readdirSync(a).filter(f => /\.zip$/i.test(f)).sort().map(f => join(a, f)) : [a]);
  const dir = resolve(out), gone = deletedCodes(dir, log ? resolve(log) : undefined), list = [];
  for (const z of zips) { const p = await runChecks(readPilotZip(readFileSync(z))); p.file = z.replace(/^.*[\\/]/, ""); list.push(p); }
  // a deleted code is not read again; the same code twice: the last zip given is read
  for (const p of list) if (!p.refused && gone.has(p.code)) p.refused = `${p.code} was deleted on ${gone.get(p.code)}: not read again`;
  for (const p of list) if (!p.refused) { const last = list.filter(q => !q.refused && q.code === p.code).pop(); if (last !== p) p.refused = "an older zip of the same code: the last one given is read (" + last.file + ")"; }
  let written = 0, held = 0;
  mkdirSync(dir, { recursive: true });
  for (const p of list.filter(p => !p.refused)) {
    const base = join(dir, p.slug);
    rmSync(base, { recursive: true, force: true }); mkdirSync(base, { recursive: true });
    writeFileSync(join(base, "answers.json"), JSON.stringify(p.answers, null, 1) + "\n");
    writeFileSync(join(base, "import.json"), JSON.stringify(recordOf(p), null, 1) + "\n");
    for (const l of PILOT_LESSONS) for (const f of p.lessons[l.n].files) {
      if (!f.data) continue;
      if (f.held) { held++; continue; }
      mkdirSync(join(base, l.n), { recursive: true }); writeFileSync(join(base, l.n, f.name), f.data); written++;
    }
  }
  const rp = join(dir, "teslim-kaydi.json"), prev = existsSync(rp) ? JSON.parse(readFileSync(rp, "utf8")) : null;
  writeFileSync(rp, JSON.stringify(receipt(prev, list, { received, pilotEnd, keepDays }), null, 1) + "\n");
  writeSummary(dir, list.filter(p => p.refused));
  console.error(`pilot-import: ${list.length} zip, ${list.filter(p => p.refused).length} refused, ${written} file(s) written, ${held} held back, into ${dir}`);
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
