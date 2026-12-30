// The portfolio's first step (lesson 25; bim/README.md, "Portfolyo"): what one chosen project shows, read from the
// project with the tool's own parts and nothing else. Pure, no DOM: runs in node and in the browser.
//   PEOPLE = {sheet, info, revision}: the people fields of a project (who drew, checked, designed, approved a sheet;
//     the author, the client, the address and the organisation; who a revision was issued by and to)
//   peopleIn(p) -> [[where, key, value]] the people fields that hold something
//   withoutPeople(p) -> p with every people field empty (the project itself is not changed: a copy)
//   ifcSummary(ifcText) -> {schema, entities, counts: [[IfcName, n]], storeys: [{name, elevation (m)}]}
//   collect(entry, {lang, date, stripPeople}) -> the project's part of the portfolio (below)
// entry: {project, sheets: [ids], sheetPdf: bool, views: [ids] (2D views; a 3D view comes as a snapshot), snapshots:
//   [{view, name, dataUrl, w, h}] (pictures of 3D views taken in the browser; in node a test gives them), schedules:
//   [ids], ifc: bool, brief: id | null, history: bool, undo: [{at, n}] | null (this session's undo steps, oldest
//   first: when, and how many elements then), reflection: text}
// The part: {name, project, ev, sheets: [{id, number, name, svg, paper, size}], views: [{id, name, kind, svg, paper}],
//   snapshots, schedules: [{id, name, head, rows: [{kind, cells}], text}], ifc: {text, summary} | null, brief,
//   history: {undo, revisions, journal} | null, reflection, sheetPdf, problems: [text]} (a view that cannot be put on
//   paper, a picture that could not be taken: said, not dropped silently)
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import { evaluate } from "../evaluate.js";
import { SM, RV, ST, EX } from "../sheets/index.js";
import { viewSheets } from "../views/export.js";
import { ifc } from "../ifc.js";
import { inspect, entityName } from "../ifcview/read.js";
import { t, say } from "../i18n.js";

export const PEOPLE = {
  sheet: ["drawnBy", "checkedBy", "designedBy", "approvedBy"],
  info: ["author", "clientName", "projectAddress", "organizationName", "organizationDescription"],
  revision: ["issuedTo", "issuedBy"],
};
const filled = (v) => typeof v === "string" && v.trim() !== "";
export function peopleIn(p) {
  const out = [];
  for (const s of p.sheets || []) for (const k of PEOPLE.sheet) if (filled(s.values?.[k])) out.push(["sheet:" + s.number, k, s.values[k]]);
  for (const k of PEOPLE.info) if (filled(p.info?.[k])) out.push(["project", k, p.info[k]]);
  for (const r of p.revisions || []) for (const k of PEOPLE.revision) if (filled(r[k])) out.push(["revision:" + r.id, k, r[k]]);
  return out;
}
const blank = (o, keys) => ({ ...o, ...Object.fromEntries(keys.filter(k => k in o).map(k => [k, ""])) });
export function withoutPeople(p) {
  return { ...p, sheets: (p.sheets || []).map(s => ({ ...s, values: blank(s.values || {}, PEOPLE.sheet) })),
    info: blank(p.info || {}, PEOPLE.info), revisions: (p.revisions || []).map(r => blank(r, PEOPLE.revision)) };
}

const IMAGE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
const textOf = (x, max) => String(x ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);

// the IFC inspector's summary: the schema, the elements counted by class (relationships, types, property sets and the
// spatial structure left out: the storeys are listed apart), the storeys with their elevations in metres (lesson 16's
// reader, ifcview/read.js, which reads Elevation as IfcBuildingStorey's 10th attribute)
const NOT_ELEMENTS = /^IFC(REL|OWNERHISTORY|PROJECT$|SITE$|BUILDING$|BUILDINGSTOREY$|PROPERTYSET|ELEMENTQUANTITY|.*TYPE$)/;
export function ifcSummary(text) {
  const f = inspect(text), num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && typeof v.value === "number" ? v.value : null);
  const counts = f.counts.filter(([e]) => !NOT_ELEMENTS.test(e)).map(([e, n]) => [entityName(e), n]);
  const storeys = f.step.all("IFCBUILDINGSTOREY").map(e => ({ name: typeof e.args[2] === "string" ? e.args[2] : "", elevation: num(e.args[9]) == null ? null : Math.round(num(e.args[9]) * f.units.length * 1000) / 1000 }))
    .sort((a, b) => (a.elevation ?? 0) - (b.elevation ?? 0));
  return { schema: f.schemaLabel, entities: f.entities, counts, storeys };
}

// this session's undo steps, the revisions entered (a revision with a date, a description, a cloud or issued) and the
// sheets' journal of states (lesson 17)
function historyOf(p, undo) {
  const steps = Array.isArray(undo) ? undo.filter(s => s && Number.isFinite(s.n)) : [];
  const revs = RV.revisions(p).filter(r => filled(r.date) || filled(r.description) || r.issued || RV.cloudsOf(p, r.id).length)
    .map(r => ({ no: String(RV.revisionNumber(p, r.id) || RV.sequenceOf(p, r.id)), date: r.date || "", description: r.description || "", issued: !!r.issued }));
  return { undo: steps.length ? { steps: steps.length, from: steps[0].n, to: p.elements.length } : null, revisions: revs, journal: ST.journal(p).map(j => ({ ...j })) };
}

export function collect(entry, { lang = "tr", date = new Date(0), stripPeople = true } = {}) {
  if (!entry || !entry.project || !Array.isArray(entry.project.elements)) throw new Error("portfolio: an entry without a project");
  const p = stripPeople ? withoutPeople(entry.project) : entry.project, ev = evaluate(p), problems = [];
  const list = (ids) => (Array.isArray(ids) ? ids : []);
  const sheets = list(entry.sheets).filter(id => SM.sheet(p, id)).map(id => { const s = SM.sheet(p, id), [pg] = EX.sheetPages(p, ev, [id], { lang }); return { id, number: s.number, name: s.name, svg: pg.svg, paper: pg.paper, size: pg.size }; });
  const views = [];
  for (const id of list(entry.views)) {
    const v = VM.view(p, id); if (!v || v.kind === "3d" || v.template) continue;
    try { const [pg] = viewSheets(p, ev, [id], { lang }); views.push({ id, name: v.name, kind: v.kind, svg: pg.svg, paper: pg.paper }); }
    catch (e) { problems.push(v.name + ": " + (e.key ? t(e.key, e.args, lang) : e.message)); }
  }
  const snapshots = [];
  for (const s of list(entry.snapshots)) {
    const name = String(s?.name || VM.view(p, s?.view)?.name || "");
    if (s && IMAGE.test(String(s.dataUrl || ""))) snapshots.push({ view: s.view, name, dataUrl: s.dataUrl, w: s.w || 1600, h: s.h || 1000 });
    else problems.push(t("pf.doc.noPicture", { name }, lang));
  }
  const schedules = list(entry.schedules).filter(id => SC.schedule(p, id)).map(id => {
    const R = SC.rows(p, ev, id, { lang });
    return { id, name: say(SC.schedule(p, id).name, lang), head: R.head, rows: R.rows.map(r => ({ kind: r.kind, cells: r.cells.map(c => String(c.text ?? "")) })), text: SC.toText(R) };
  });
  let ifcPart = null;
  if (entry.ifc) { const text = ifc(p, ev, { date, lang }); ifcPart = { text, summary: ifcSummary(text) }; }
  return { name: p.name, project: p, ev, sheets, views, snapshots, schedules, ifc: ifcPart, brief: entry.brief || null,
    history: entry.history === false ? null : historyOf(p, entry.undo), reflection: textOf(entry.reflection, 4000), sheetPdf: !!entry.sheetPdf && sheets.length > 0, problems };
}
