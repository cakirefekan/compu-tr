// The pilot form's logic, DOM-free (bim/tests/pilot-form.test.mjs runs it in node; pilot.js draws it).
// A state is plain data. The draft of it is kept in this browser's localStorage under one key (DRAFT_KEY), and only
// once the student has said they are 18 or over and has read the notice (bim/pilot/legal-requirements.json
// F-DRAFT-LOCAL, N-BEFORE). Attached files stay in memory only, never in the draft. The form's one output is the zip
// the student saves on their own computer (saveZip).
import { zip, fileSlug } from "../core/zip.js";
import { kindOf, peopleOf, clearFile } from "./files.js";
import { NOTICE, CONSENT, NOTICE_VERSION, CORE_CONSENT } from "./strings.js";

// the pilot's lessons in their order, with the times each lesson's own pages state (front matter `minutes`: the
// tutorial; the how-to, reference and explanation together as "reading") and its number of questions. The questions
// have no stated time. bim/tests/pilot-form.test.mjs keeps these equal to bim/lessons. `check`: the lesson file
// check's entry (bim/public/app/check/lessons.js), null for lesson 16 (it has no file check: its tutorial ends in a
// self-check list).
export const PILOT_LESSONS = [
  { n: "01", id: "01-levels-types", check: "01", est: { tutorial: 60, reading: 50 }, questions: 64, name: { tr: "Kotlar, akslar ve tipler", en: "Levels, grids and types" } },
  { n: "02", id: "02-openings-ceilings-components", check: "02", est: { tutorial: 50, reading: 45 }, questions: 25, name: { tr: "Boşluklar, tavanlar ve bileşenler", en: "Openings, ceilings and components" } },
  { n: "03", id: "03-roofs-attach", check: "03", est: { tutorial: 50, reading: 45 }, questions: 21, name: { tr: "Çatılar ve bağlanan duvarlar", en: "Roofs and attached walls" } },
  { n: "05", id: "05-columns-edit", check: "05", est: { tutorial: 45, reading: 30 }, questions: 20, name: { tr: "Kolonlar; taşı, kopyala, döndür", en: "Columns; move, copy, rotate" } },
  { n: "06", id: "06-stairs-ramps-railings", check: "06", est: { tutorial: 50, reading: 30 }, questions: 22, name: { tr: "Merdivenler, rampalar, korkuluklar", en: "Stairs, ramps, railings" } },
  { n: "07", id: "07-rooms-materials", check: "07", est: { tutorial: 40, reading: 30 }, questions: 14, name: { tr: "Mahaller ve malzemeler", en: "Rooms and materials" } },
  { n: "16", id: "16-openbim-ifc", check: null, optional: true, est: { tutorial: 45, reading: 30 }, questions: 15, name: { tr: "Açık BIM ve IFC (isteğe bağlı)", en: "openBIM and IFC (optional)" } },
  { n: "18", id: "18-capstone-projects", check: "18.1", optional: true, needsAll: true, est: { tutorial: 480, reading: 95 }, questions: 15, name: { tr: "Bitirme projesi, Proje 1 (isteğe bağlı)", en: "Capstone, Project 1 (optional)" } },
];
export const PARTS = ["tutorial", "reading", "questions"];
export const RESULTS = ["", "pass", "warn", "fail", "cannot"];
export const FORMAT = "compu-bim-pilot";
export const DRAFT_KEY = "compu-bim-pilot-taslak";
export const DRAFT_FORMAT = "compu-bim-pilot-draft";
export const EXT = { project: ".json", ifc: ".ifc", pdf: ".pdf", text: ".txt", csv: ".csv" };
export const MAX_TEXT = 2000;
export const estimateOf = (l) => l.est.tutorial + l.est.reading;

const timer = () => ({ ms: 0, since: null, typed: null });
export function newLesson() { return { parts: Object.fromEntries(PARTS.map(p => [p, timer()])), stuck: [], check: { result: "", text: "" }, difficulty: null, correct: null, comment: "" }; }
export function newState(lang = "tr") {
  return { lang: lang === "en" ? "en" : "tr", adult: null, noticeRead: false, consent: { quotes: false, core: false }, code: "", lessons: Object.fromEntries(PILOT_LESSONS.map(l => [l.n, newLesson()])), general: "" };
}
// "ö1", "O1", " Ö 1 " -> "Ö1"; anything else -> null
export function normCode(s) { const m = /^\s*[ÖöOo]\s*(\d{1,2})\s*$/.exec(String(s ?? "")); return m && +m[1] > 0 ? "Ö" + +m[1] : null; }
// what the page shows: the age question, the end for someone under 18, the notice, or the form
export function stage(s) { return s.adult === null ? "age" : s.adult === false ? "minor" : !s.noticeRead ? "notice" : "form"; }
export function canSave(s, core = CORE_CONSENT) {
  if (stage(s) !== "form") return { ok: false, why: "needAck" };
  if (core && s.consent.core !== true) return { ok: false, why: "needCore" };
  if (!normCode(s.code)) return { ok: false, why: "needCode" };
  return { ok: true };
}
// the draft may be written only from the form stage on (after 18+ and the notice)
export const canDraft = (s) => stage(s) === "form";

// timers: milliseconds counted while running; minutes typed win over the timer
export function start(t, now) { if (t.since === null) t.since = now; return t; }
export function stop(t, now) { if (t.since !== null) { t.ms += Math.max(0, now - t.since); t.since = null; } return t; }
export function elapsed(t, now) { return t.ms + (t.since === null ? 0 : Math.max(0, now - t.since)); }
const typedOf = (t) => (t.typed === null || t.typed === "" || !isFinite(t.typed) ? null : Math.min(6000, Math.max(0, Math.round(+t.typed))));
export function minutes(t, now) { const y = typedOf(t); return y !== null ? y : Math.round(elapsed(t, now) / 60000); }
export function clock(ms) { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); }
// one timer runs at a time: starting one stops the others
export function startOnly(s, n, part, now) {
  for (const l of Object.values(s.lessons)) for (const t of Object.values(l.parts)) stop(t, now);
  start(s.lessons[n].parts[part], now); return s;
}

export const dateOf = (now) => { const d = new Date(now); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const zipName = (code, now) => "pilot-" + fileSlug(normCode(code) || "kod", "kod") + "-" + dateOf(now) + ".zip";
export const labelOf = (lesson) => "L" + lesson;
const clip = (x) => String(x ?? "").slice(0, MAX_TEXT);
const num = (x, lo, hi) => (x === null || x === "" || !isFinite(x)) ? null : Math.min(hi, Math.max(lo, Math.round(+x)));
const lessonOf = (n) => PILOT_LESSONS.find(l => l.n === n);

// ---------- the draft (localStorage) ----------
// the state as stored: timers that run are stored with their start; restoreDraft stops them at the draft's own time,
// so the hours the page was closed are not counted
export function draftOf(s, now) {
  if (!canDraft(s)) return null;
  return JSON.stringify({ format: DRAFT_FORMAT, version: 1, savedAt: now, state: s });
}
export function restoreDraft(text) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || j.format !== DRAFT_FORMAT || j.version !== 1 || !j.state) return null;
  const x = j.state, s = newState(x.lang), at = +j.savedAt || 0;
  s.adult = x.adult === true ? true : null; s.noticeRead = s.adult === true && x.noticeRead === true;
  s.consent.quotes = x.consent?.quotes === true; s.consent.core = x.consent?.core === true; s.code = String(x.code ?? "").slice(0, 8); s.general = clip(x.general);
  for (const l of PILOT_LESSONS) {
    const a = x.lessons?.[l.n], y = s.lessons[l.n]; if (!a) continue;
    for (const p of PARTS) { const t = a.parts?.[p] || {}; y.parts[p] = { ms: Math.max(0, +t.ms || 0), since: null, typed: t.typed ?? null }; if (t.since != null && at) y.parts[p].ms += Math.max(0, at - +t.since); }
    y.stuck = (Array.isArray(a.stuck) ? a.stuck : []).slice(0, 30).map(r => ({ part: PARTS.includes(r.part) ? r.part : "tutorial", step: String(r.step ?? "").slice(0, 12), text: clip(r.text) }));
    y.check = { result: RESULTS.includes(a.check?.result) ? a.check.result : "", text: clip(a.check?.text) };
    y.difficulty = num(a.difficulty, 1, 5); y.correct = num(a.correct, 0, l.questions); y.comment = clip(a.comment);
  }
  return s;
}

// what a draft says about itself, before it is restored: when it was written, and which clocks were running then
// (restoreDraft stops them): {savedAt, stopped: [{n, part}]} | null
export function draftInfo(text) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || j.format !== DRAFT_FORMAT || j.version !== 1 || !j.state) return null;
  const stopped = [];
  for (const l of PILOT_LESSONS) for (const p of PARTS) if (j.state.lessons?.[l.n]?.parts?.[p]?.since != null) stopped.push({ n: l.n, part: p });
  return { savedAt: +j.savedAt || 0, stopped };
}

// ---------- the attached files (in memory) ----------
// a file as chosen: {lesson, kind, data (the bytes as chosen), found: people fields and the project name, clear}
// or {refused}. The student's own file name is not kept (it may carry their name).
export function attach(lesson, name, bytes) {
  const b = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes), k = kindOf(name, b);
  if (k.refused) return { refused: k.refused };
  let found = [];
  try { found = peopleOf(k.kind, b); } catch { return { refused: "notOurs" }; }
  return { lesson, kind: k.kind, data: b, found, clear: true };
}
// the zip's names for the files: files/01/L01-o1-1.ifc ...
export function fileNames(files, code) {
  const slug = fileSlug(normCode(code) || "kod", "kod"), count = {};
  return files.map(f => { const k = f.lesson; count[k] = (count[k] || 0) + 1; return "files/" + k + "/L" + k + "-" + slug + "-" + count[k] + EXT[f.kind]; });
}
// a file as it goes into the zip: cleared unless the student unticked it
export function prepared(f) { return f.clear ? clearFile(f.kind, f.data, labelOf(f.lesson)) : { data: f.data, cleared: [] }; }

// ---------- the answers and the zip ----------
export function answers(s, files, now) {
  const names = fileNames(files, s.code);
  return {
    format: FORMAT, version: 1, saved: dateOf(now), lang: s.lang,
    code: normCode(s.code), adult: s.adult === true,
    notice: { read: s.noticeRead === true, version: NOTICE_VERSION },
    consent: { quotes: s.consent.quotes === true, core: CORE_CONSENT ? s.consent.core === true : null },
    // a list, in the lessons' order (an object would put "16" and "18" first)
    lessons: PILOT_LESSONS.map(l => {
      const x = s.lessons[l.n];
      return {
        n: l.n, id: l.id, optional: !!l.optional, estimate: { ...l.est, questions: null },
        minutes: Object.fromEntries(PARTS.map(p => [p, minutes(x.parts[p], now)])),
        typed: Object.fromEntries(PARTS.map(p => [p, typedOf(x.parts[p]) !== null])),
        stuck: x.stuck.filter(r => String(r.text ?? "").trim() || String(r.step ?? "").trim()).map(r => ({ part: PARTS.includes(r.part) ? r.part : "tutorial", step: String(r.step ?? "").slice(0, 12), text: clip(r.text) })),
        check: { result: RESULTS.includes(x.check.result) ? x.check.result : "", text: clip(x.check.text) },
        difficulty: num(x.difficulty, 1, 5),
        questions: { correct: num(x.correct, 0, l.questions), total: l.questions },
        comment: clip(x.comment),
        files: files.map((f, i) => [f, names[i]]).filter(([f]) => f.lesson === l.n).map(([f, name]) => ({ name, kind: f.kind, cleared: f.clear })),
      };
    }),
    general: clip(s.general),
  };
}
// the notice and the consent text as the student saw them, with the boxes as they left them
const box = (on) => (on ? "[x] " : "[ ] ");
export const noticeText = (lang, s = null, core = CORE_CONSENT) => {
  const N = NOTICE[lang], C = CONSENT[lang], c = s?.consent || {};
  const intro = core ? [C.introCore, ...C.intro.slice(1)] : C.intro;
  return [N.title, N.draft, "", ...N.parts.flatMap(([h, ps]) => [h, ...ps.map(p => "- " + p), ""]), box(s ? s.noticeRead === true : true) + N.ack, "",
    core ? C.titleCore : C.title, ...intro, "", ...(core ? [box(c.core === true) + C.core] : []), box(c.quotes === true) + C.quotes, ""].join("\n");
};
// everything the zip holds, in order: answers.json, the notice the student read (both languages: their own copy of
// it), and the files
export function zipEntries(s, files, now) {
  const names = fileNames(files, s.code);
  return [
    { name: "answers.json", data: JSON.stringify(answers(s, files, now), null, 1) + "\n" },
    { name: "aydinlatma-metni.txt", data: noticeText("tr", s) + "\n" + noticeText("en", s) },
    ...files.map((f, i) => ({ name: names[i], data: prepared(f).data })),
  ];
}
// the plain list the student sees before saving (F-PREVIEW): [{name, what}]
export function preview(s, files, now) {
  return zipEntries(s, files, now).map((e, i) => ({ name: e.name, bytes: typeof e.data === "string" ? new TextEncoder().encode(e.data).length : e.data.length, file: i >= 2 ? files[i - 2] : null }));
}
export function saveZip(s, files, now) { return zip(zipEntries(s, files, now), { date: new Date(now) }); }
export { lessonOf };
