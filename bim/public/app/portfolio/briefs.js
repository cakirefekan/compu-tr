// The capstone briefs a portfolio can show the check of (lesson 25). A brief is a plain list of requirements and the
// tool's own checks of them (check/*.js: the IFC checker, the schedule and sheet PDF checks); checking with IDS is a
// later level and comes later. A check gathers evidence; it gives no mark.
//   BRIEFS: [{id, name: key, requirements: [key], check(p, ev, {lang, date, fonts, ifcText}) -> Promise<{ok, results}>}]
//   briefById(id); registerBrief(brief): a later capstone adds its own (the list keeps one of each id)
//   runBrief(id, p, ev, opts) -> Promise<{id, name, requirements: [text], ok, results: [{ok, severity, text}],
//     evidence: {held, criteria: [{id, name, ok, checks}]} | null, notes: [text]}>
//   (a brief's requirements: keys of strings.js, or a function of the language; its check may give evidence and notes)
// The lesson 18 briefs ("18-1" … "18-4", check/checks-capstone.js): the capstone checker run on what the project
// exports now: the project file, its IFC4, all its sheets as one PDF and every schedule as text. The project checked
// is the one the student chose, before its people fields are emptied, since a brief asks for them to be filled; the
// checker only says whether a field is filled, never what it holds, so no name reaches the report. Interim saves and
// the portfolio page itself cannot be checked from inside the portfolio: a note says so and points to the lesson file
// check page.
// The lesson 15 brief: the checks of the lesson's file check page (TASK_15), run on what the project exports now: its
// IFC, its door schedule as text (the first schedule of doors) and all its sheets as one PDF.
import * as SC from "../schedule.js";
import { SM, EX } from "../sheets/index.js";
import { ifc } from "../ifc.js";
import { checkLessonP2b, TASKS_P2B } from "../check/checks-p2b.js";
import { t } from "../i18n.js";
import { S } from "../strings.js";
import { toJSON } from "../project-file.js";
import { evaluate } from "../evaluate.js";
import { BRIEFS as CAPSTONE, checkDeliverables, evidence as capEvidence, EVIDENCE } from "../check/checks-capstone.js";

const missing = (key) => ({ ok: false, results: [{ ok: false, severity: "error", msg: { tr: t(key, {}, "tr"), en: t(key, {}, "en") } }] });
const merge = (parts) => ({ ok: parts.every(r => r.ok), results: parts.flatMap(r => r.results) });
export const BRIEFS = [
  { id: "l15", name: "pf.brief.l15", requirements: ["pf.brief.l15.r1", "pf.brief.l15.r2", "pf.brief.l15.r3"],
    async check(p, ev, { lang = "tr", date = new Date(0), fonts, ifcText } = {}) {
      const task = TASKS_P2B["15-capstone"], parts = [];
      parts.push(await checkLessonP2b(ifcText || ifc(p, ev, { date, lang }), task));
      const doors = SC.schedules(p).find(s => s.category === "door");
      parts.push(doors ? await checkLessonP2b(SC.toText(SC.rows(p, ev, doors.id, { lang })), task) : missing("pf.brief.noSchedule"));
      const ids = SM.sheets(p).map(s => s.id);
      parts.push(ids.length ? await checkLessonP2b(await EX.sheetsPdfFile(p, ev, ids, { lang, date, fonts }), task) : missing("pf.brief.noSheets"));
      return merge(parts);
    } },
];
export const briefById = (id) => BRIEFS.find(b => b.id === id) || null;
export function registerBrief(b) { const i = BRIEFS.findIndex(x => x.id === b.id); if (i >= 0) BRIEFS[i] = b; else BRIEFS.push(b); return b; }
export async function runBrief(id, p, ev, opts = {}) {
  const b = briefById(id); if (!b) return null;
  const lang = opts.lang || "tr", r = await b.check(p, ev, opts);
  return { id, name: t(b.name, {}, lang), requirements: typeof b.requirements === "function" ? b.requirements(lang) : b.requirements.map(k => t(k, {}, lang)), ok: !!r.ok,
    results: r.results.map(x => ({ ok: x.severity === "ok", severity: x.severity, text: x.msg?.[lang] ?? x.msg?.tr ?? "" })),
    evidence: r.evidence || null, notes: r.notes || [] };
}

// ---------- the lesson 18 briefs ----------
// the brief's requirement list in plain words, written from its machine-readable list (the same that the checker runs)
const W = (lang, key, params) => t(key, params || {}, lang);
const field = (lang, k) => S[lang]["param." + k] ?? S[lang]["ui.sch.f." + k] ?? S[lang]["tb.f." + k] ?? k;
const cat = (lang, c) => S[lang]["cat." + c] ?? c;
const pick = (lang, names) => names[lang === "en" ? 1 : 0] ?? names[0];
export function capstoneRequirements(B, lang) {
  const out = [];
  if (B.levels.length) out.push(W(lang, "pf.cap.r.levels", { list: B.levels.map(l => pick(lang, l.names) + " (" + l.elevation + " cm)").join(", ") }));
  else if (B.levelsMin) out.push(W(lang, "pf.cap.r.levelsMin", { n: B.levelsMin }));
  out.push(W(lang, "pf.cap.r.walls", { n: B.walls.min }) + (B.walls.type ? "; " + W(lang, "pf.cap.r.wallType", { type: B.walls.type.names.join(" / "), n: B.walls.type.min }) : ""));
  const parts = [["floor", B.floors], ["roof", B.roofs], ["stair", B.stairs], ["railing", B.railings]].filter(([, x]) => x && x.min).map(([c, x]) => cat(lang, c) + " ≥ " + x.min);
  if (parts.length) out.push(parts.join(", "));
  const rooms = B.rooms.required || [];
  out.push(W(lang, "pf.cap.r.rooms", { n: B.rooms.min }) + (rooms.length ? ": " + rooms.map(r => r.number + " " + pick(lang, r.names) + " ≥ " + r.minArea + " m²").join(", ") : "")
    + (B.rooms.totalArea ? "; " + W(lang, "pf.cap.r.total", { lo: B.rooms.totalArea[0], hi: B.rooms.totalArea[1] }) : "")
    + (B.rooms.numbering === "storey" ? "; " + W(lang, "pf.cap.r.numbering") : ""));
  out.push(W(lang, "pf.cap.r.openings", { doors: B.doors.min, windows: B.windows.min })
    + (B.doors.typeParams ? "; " + W(lang, "pf.cap.r.doorParams", { list: B.doors.typeParams.map(k => field(lang, k)).join(", ") }) : "")
    + (B.doors.accessible ? "; " + W(lang, "pf.cap.r.accessible", { n: B.doors.accessible }) : ""));
  out.push(W(lang, "pf.cap.r.schedules", { list: B.schedules.map(x => cat(lang, x.category) + " (" + x.fields.map(k => field(lang, k)).join(", ") + ")" + (x.placed ? " " + W(lang, "pf.cap.r.placed") : "")).join("; ") }));
  out.push(W(lang, "pf.cap.r.sheets", { n: B.sheets.min }) + (B.sheets.required.length ? ": " + B.sheets.required.map(x => x.number).join(", ") : "") + "; " + W(lang, "pf.cap.r.sheetFields", { list: B.sheets.fields.map(k => field(lang, k)).join(", ") }));
  if (B.info.length) out.push(W(lang, "pf.cap.r.info", { list: B.info.map(k => field(lang, k)).join(", ") }) + (B.projectNumber ? " (" + B.projectNumber + ")" : ""));
  out.push(W(lang, "pf.cap.r.history", { revisions: B.revisions.min, issued: B.revisions.issued, clouds: B.revisions.clouds, journal: B.journal.min, saves: B.saves }));
  if (B.free) out.push(W(lang, "pf.cap.r.free"));
  return out;
}
// (a deliverable the portfolio cannot hold for itself: the interim saves are other files, the page is the portfolio)
const NOT_HERE = ["saves", "portfolio"];
function capstoneBrief(B) {
  return { id: B.id, name: "cap.b." + B.id, requirements: (lang) => capstoneRequirements(B, lang), capstone: true,
    async check(p, ev, { lang = "tr", date = new Date(0), fonts, ifcText, source } = {}) {
      const src = source || p, files = [{ name: "project.json", text: toJSON(src) }];
      files.push({ name: "model.ifc", text: ifcText || ifc(p, ev, { date, lang }) });
      const ids = SM.sheets(p).map(s => s.id);
      if (ids.length) files.push({ name: "sheets.pdf", bytes: await EX.sheetsPdfFile(p, ev, ids, { lang, date, fonts }) });
      const sev = src === p ? ev : evaluate(src);
      for (const s of SC.schedules(src)) files.push({ name: s.id + ".txt", text: SC.toText(SC.rows(src, sev, s.id, { lang })) });
      const r = await checkDeliverables(files, { ...B, deliver: B.deliver.filter(d => !NOT_HERE.includes(d)) });
      const e = capEvidence(r);
      return { ok: r.ok, results: r.results,
        evidence: { held: e.held, criteria: e.criteria.map(c => ({ id: c.id, name: t("pf.cap.c." + c.id, {}, lang), ok: c.ok, checks: c.checks })) },
        notes: [t("pf.cap.notHere", {}, lang)] };
    } };
}
for (const B of Object.values(CAPSTONE)) registerBrief(capstoneBrief(B));
// (the criteria named in strings.js are the checker's: lesson18 tests hold EVIDENCE equal to rubric.json)
export const CAPSTONE_CRITERIA = Object.keys(EVIDENCE);
