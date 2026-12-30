// The capstone checker of lesson 18 (bim/lessons/18-capstone-projects): what the tool checks automatically on a
// capstone's deliverables, for each of the lesson's briefs. Pure JS, no DOM: runs in node (the lesson's check.mjs and
// the tests), in the tool (the Capstone check dialog, on the open project) and on the lesson file check page (the
// files dropped together), with the shape of the other checkers: {ok, results: [{id, ok, severity, msg: {tr, en}}],
// facts}. Errors fail; warnings (!) do not.
//
//   BRIEFS                        -> the briefs' machine-readable requirement lists, by id ("18-1" … "18-4")
//   checkProject(p, brief)        -> the project (an object): levels and their names, walls and the named wall type,
//                                    floors, roofs, stairs and railings, rooms (named, numbered, enclosed, with areas,
//                                    the brief's rooms and numbering rule), door and window marks (filled, unique), door
//                                    types' required parameters, no errors in the model, schedules (category, fields,
//                                    placed), sheets (numbers, the views on them, Drawn by and the other sheet fields),
//                                    project information, and the change history the project carries: revisions with a
//                                    description and a date, issued revisions, clouds, the journal of sheet moves
//   checkProjectFile(text, brief) -> the same from a saved project file (.json)
//   checkIfc(text, brief, p?)     -> the IFC4 export: building storeys, spaces with an area quantity, doors and windows
//                                    with a Tag (the mark), stairs; given the delivered project, also that the IFC is
//                                    its export (the IfcProject GlobalId the tool writes from the project's GUID, and
//                                    the storeys at the project's level elevations)
//   checkSaves(texts, final, brief) -> the interim saves (earlier project files of the same project: same GUID, the
//                                    id counter grows from save to save, the final file last)
//   checkScheduleTexts(texts, p, brief) -> each required schedule's text export is in the package: a text whose
//                                    heading row and number of rows are those of the project's schedule
//   checkPortfolioPage(html)      -> the portfolio page (made with the portfolio tool): the tool's mark and at least one
//                                    project's part (portfolio:made); one HTML file that loads nothing from the network
//                                    and needs no other file: no script, no address other than data: or its own anchors
//                                    in what the page loads (src, srcset, a style sheet, url(), a meta refresh); a
//                                    hyperlink (<a href>) loads nothing and is allowed (portfolio:offline)
//   checkPdfOf(bytes[], p)        -> the sheets' PDF is this project's: its title is the project's name and its page
//                                    labels carry every sheet number of the project (pdf:project)
//   checkDeliverables(files, brief) -> Promise: every deliverable of the package at once (files: [{name, bytes | text}]),
//                                    each sorted by its content; a missing deliverable is an error (the portfolio page a
//                                    warning, but then the evidence is not complete)
//   evidence(result)              -> {complete, partial, held, criteria: [{id, ok, checks}]}: the rubric's automatic
//                                    evidence (the route "automatic evidence only" ends in "evidence complete", never
//                                    in a grade); partial: some criteria had no checks (the project alone), held: every
//                                    criterion that had checks holds; a package without its portfolio page holds the
//                                    package criterion back (the warning deliver:portfolio counts there)
//   CAPSTONE_LESSONS              -> the check page's entries (lessons.js adds them)
//
// What it does not check (the rubric's reviewer judges it): whether the design answers the brief well, the drawings'
// quality and legibility, the student's decisions and their defence, which door gets which of brief 3's fire labels
// (only that every door type in use carries one of them), whether the portfolio page holds personal data, and how
// meaningful an interim save is (a save of a nearly empty project with the same GUID counts). Requirements here use the tool's own checks and
// a plain requirement list; machine-readable information requirements (IDS) come with level 2.
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import * as M from "../model.js";
import { evaluate } from "../evaluate.js";
import { fromJSON } from "../project-file.js";
import * as VM from "../views/model.js";
import * as SC from "../schedule.js";
import { SM, RV, INFO, ST } from "../sheets/index.js";
import { S } from "../strings.js";
import { readStep, ifcModel, report } from "./ifccheck.js";
import { globalId } from "../../core/ifcstep.js";
import { readPdfInfo, isPdf } from "./checks-p2b.js";
import { readDelimited } from "./checks-p2a-b.js";
export { report };

const item = (id, ok, severity, tr, en) => ({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
const finish = (results, facts = {}) => ({ ok: results.every(r => r.ok || r.severity !== "error"), results, facts });
const fold = (s) => String(s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
const filled = (s) => String(s ?? "").trim() !== "";
const m2 = (cm2) => cm2 / 10000;
const f1 = (x) => (Math.round(x * 10) / 10).toString(), f1tr = (x) => f1(x).replace(".", ",");
const list = (xs) => xs.join(", ");
const DEFAULT_ROOM = [S.tr["room.default"], S.en["room.default"]].map(fold);
const nameIs = (got, names) => names.map(fold).includes(fold(got));
const both = (names) => names.join(" / ");
// the tool's own words for a field and a category (strings.js), so that a message says what the interface says
const L = (lang, key) => S[lang]["tb.f." + key] ?? S[lang]["param." + key] ?? key;
const Lf = (lang, key) => S[lang]["param." + key] ?? S[lang]["ui.sch.f." + key] ?? S[lang]["tb.f." + key] ?? key;
const Ls = (lang, keys, f = L) => keys.map(k => f(lang, k)).join(", ");
const C = (lang, c) => S[lang]["cat." + c] ?? c;

// ---------- the briefs ----------
// levels: [{elevation (cm), names: [accepted names], rooms: true when it is a storey with rooms (numbering rule)}]
// rooms.numbering "storey": a room's number is three digits and its first digit is its storey's index (0, 1, 2 …)
const B1 = {
  id: "18-1", n: "18.1", projectNumber: "B1-2027",
  name: { tr: "Proje 1: tek katlı ev", en: "Project 1: a single-storey house" },
  levels: [{ elevation: 0, names: ["Zemin kat", "Ground floor"], rooms: true }, { elevation: 300, names: ["Çatı", "Roof"] }],
  walls: { min: 6, type: { names: ["B1-DIS"], min: 4 } },
  floors: { min: 1 }, roofs: { min: 1 },
  rooms: { min: 3, totalArea: [50, 90], required: [
    { number: "01", names: ["Salon", "Living room"], minArea: 20 },
    { number: "02", names: ["Yatak odası", "Bedroom"], minArea: 9 },
    { number: "03", names: ["Banyo", "Bathroom"], minArea: 3 }] },
  doors: { min: 3 }, windows: { min: 3 },
  schedules: [{ category: "door", fields: ["mark", "familyType"] }, { category: "room", fields: ["number", "name", "area"] }],
  sheets: { min: 2, fields: ["drawnBy"], required: [{ number: "A101", views: [{ kind: "plan", elevation: 0 }] }, { number: "A102", views: [{ kind: ["section", "elevation"] }] }] },
  info: ["projectNumber", "clientName", "projectAddress"],
  revisions: { min: 1, issued: 0, clouds: 0 },
  journal: { min: 0 }, saves: 1,
  deliver: ["project", "ifc", "pdf", "schedules", "saves", "portfolio"],
};
const B2 = {
  id: "18-2", n: "18.2", projectNumber: "B2-2027",
  name: { tr: "Proje 2: merdivenli iki katlı ev ve pafta takımı", en: "Project 2: a two-storey house with a stair and a sheet set" },
  levels: [{ elevation: 0, names: ["Zemin kat", "Ground floor"], rooms: true }, { elevation: 300, names: ["1. kat", "First floor"], rooms: true }, { elevation: 600, names: ["Çatı", "Roof"] }],
  walls: { min: 10, type: { names: ["B2-DIS"], min: 8 } },
  floors: { min: 2 }, roofs: { min: 1 }, stairs: { min: 1 }, railings: { min: 1 },
  rooms: { min: 6, numbering: "storey", perStorey: 3, required: [
    { number: "001", names: ["Salon", "Living room"], minArea: 18 },
    { number: "002", names: ["Mutfak", "Kitchen"], minArea: 6 },
    { number: "101", names: ["Yatak odası 1", "Bedroom 1"], minArea: 10 },
    { number: "102", names: ["Yatak odası 2", "Bedroom 2"], minArea: 8 },
    { number: "103", names: ["Banyo", "Bathroom"], minArea: 3 }] },
  doors: { min: 5 }, windows: { min: 6 },
  schedules: [{ category: "door", fields: ["mark", "familyType"] }, { category: "window", fields: ["mark", "familyType"] }, { category: "room", fields: ["number", "name", "area", "level"], placed: true }],
  sheets: { min: 4, fields: ["drawnBy", "checkedBy"], required: [
    { number: "A101", views: [{ kind: "plan", elevation: 0 }] }, { number: "A102", views: [{ kind: "plan", elevation: 300 }] },
    { number: "A201", views: [{ kind: "section" }] }, { number: "A202", views: [{ kind: "elevation" }] }] },
  info: ["projectNumber", "clientName", "projectAddress"],
  revisions: { min: 2, issued: 1, clouds: 1 },
  journal: { min: 1, shared: 1 }, saves: 2,
  deliver: ["project", "ifc", "pdf", "schedules", "saves", "portfolio"],
};
const B3 = {
  id: "18-3", n: "18.3", projectNumber: "B3-2027",
  name: { tr: "Proje 3: üç katlı küçük ofis bloğu, bilgi gereksinimleriyle", en: "Project 3: a small three-storey office block, with information requirements" },
  levels: [{ elevation: 0, names: ["Zemin kat", "Ground floor"], rooms: true }, { elevation: 350, names: ["1. kat", "First floor"], rooms: true },
    { elevation: 700, names: ["2. kat", "Second floor"], rooms: true }, { elevation: 1050, names: ["Çatı", "Roof"] }],
  walls: { min: 18, type: { names: ["B3-DIS"], min: 12 } },
  floors: { min: 3 }, roofs: { min: 1 }, stairs: { min: 2 }, railings: { min: 2 },
  rooms: { min: 12, numbering: "storey", perStorey: 4, required: [
    { number: "001", names: ["Giriş holü", "Entrance hall"], minArea: 15 },
    { number: "101", names: ["Ofis", "Office"], minArea: 15 },
    { number: "201", names: ["Toplantı odası", "Meeting room"], minArea: 15 }] },
  doors: { min: 12, typeParams: ["fireRating"], typeValues: { fireRating: ["FR-1", "FR-2"] }, accessible: 1 }, windows: { min: 18 },
  schedules: [{ category: "door", fields: ["mark", "familyType", "fireRating"] }, { category: "window", fields: ["mark", "familyType"] },
    { category: "room", fields: ["number", "name", "area", "level"], placed: true }, { category: "sheet", fields: ["number", "name", "currentRevision"], placed: true }],
  sheets: { min: 6, fields: ["drawnBy", "checkedBy", "issueDate"], required: [
    { number: "A001", schedule: "sheet" },
    { number: "A101", views: [{ kind: "plan", elevation: 0 }] }, { number: "A102", views: [{ kind: "plan", elevation: 350 }] }, { number: "A103", views: [{ kind: "plan", elevation: 700 }] },
    { number: "A201", views: [{ kind: "section" }] }, { number: "A301", views: [{ kind: "elevation" }] }] },
  info: ["projectNumber", "clientName", "projectAddress", "projectStatus", "buildingName"],
  revisions: { min: 3, issued: 2, clouds: 1 },
  journal: { min: 3, shared: 1, published: 1 }, saves: 3,
  deliver: ["project", "ifc", "pdf", "schedules", "saves", "portfolio"],
};
// the free brief: the student writes its requirement list (the reference's template); the checker holds the floor
// every capstone keeps, at least brief 1's counts where both have one (walls, doors, windows; rooms and sheets above
// it; a roof is not asked, since a free brief may be an interior), and the reviewer judges the student's own list
const B4 = {
  id: "18-4", n: "18.4", projectNumber: null, free: true,
  name: { tr: "Proje 4 (isteğe bağlı): serbest proje", en: "Project 4 (optional): a free brief" },
  levels: [], levelsMin: 2,
  walls: { min: 6 }, floors: { min: 1 }, roofs: { min: 0 },
  rooms: { min: 4 },
  doors: { min: 3 }, windows: { min: 3 },
  schedules: [{ category: "door", fields: ["mark", "familyType"] }, { category: "room", fields: ["number", "name", "area"] }],
  sheets: { min: 3, fields: ["drawnBy"], required: [] },
  info: ["projectNumber"],
  revisions: { min: 1, issued: 0, clouds: 0 },
  journal: { min: 1 }, saves: 1,
  deliver: ["project", "ifc", "pdf", "schedules", "saves", "portfolio"],
};
export const BRIEFS = { "18-1": B1, "18-2": B2, "18-3": B3, "18-4": B4 };
export const briefById = (id) => BRIEFS[id] || Object.values(BRIEFS).find(b => b.n === String(id)) || null;

// ---------- the project ----------
const levelName = (l) => l.values.name;
const cat = (p, c) => p.elements.filter(e => e.category === c);
const typeName = (p, id) => { for (const f of p.families) for (const t of f.types) if (t.id === id) return t.name; return ""; };

export function checkProject(p, brief) {
  const R = [], facts = {}, add = (...a) => R.push(item(...a));
  const ev = evaluate(p);
  const ls = M.levels(p).slice().sort((a, b) => a.values.elevation - b.values.elevation);
  facts.levels = ls.map(l => [levelName(l), l.values.elevation]);
  // levels and their names
  if (brief.levelsMin) add("levels", ls.length >= brief.levelsMin, "error", `Katlar: ${ls.length} kat (en az ${brief.levelsMin}).`, `Levels: ${ls.length} level(s) (at least ${brief.levelsMin}).`);
  const storeyOf = new Map();   // level id -> storey index (the brief's levels with rooms)
  let si = 0;
  for (const want of brief.levels) {
    const l = ls.find(x => Math.abs(x.values.elevation - want.elevation) <= 1);
    if (want.rooms && l) storeyOf.set(l.id, si);
    if (want.rooms) si++;
    const ok = !!l && nameIs(levelName(l), want.names);
    add("level:" + want.elevation, ok, "error",
      ok ? `Kat ${want.elevation} cm: "${levelName(l)}".` : l ? `${want.elevation} cm'deki katın adı "${levelName(l)}"; brif "${both(want.names)}" istiyor.` : `${want.elevation} cm'de kat yok; brif orada "${both(want.names)}" katını istiyor.`,
      ok ? `Level at ${want.elevation} cm: "${levelName(l)}".` : l ? `The level at ${want.elevation} cm is named "${levelName(l)}"; the brief asks for "${both(want.names)}".` : `No level at ${want.elevation} cm; the brief asks for "${both(want.names)}" there.`);
  }
  // no errors in the model (warnings allowed)
  const errs = p.elements.filter(e => ev.issuesOf(e.id).some(i => i.severity === "error"));
  add("model:errors", !errs.length, "error", errs.length ? `Modelde ${errs.length} öğede hata var (ör. ${errs.slice(0, 3).map(e => e.category).join(", ")}). Hata panelini açıp düzeltin.` : "Modelde hata yok.",
    errs.length ? `${errs.length} element(s) of the model have errors (e.g. ${errs.slice(0, 3).map(e => e.category).join(", ")}). Open the issues and fix them.` : "No errors in the model.");
  // walls and the named wall type
  const walls = cat(p, "wall");
  add("walls", walls.length >= brief.walls.min, "error", `Duvarlar: ${walls.length} (en az ${brief.walls.min}).`, `Walls: ${walls.length} (at least ${brief.walls.min}).`);
  if (brief.walls.type) {
    const n = walls.filter(w => nameIs(typeName(p, w.type), brief.walls.type.names)).length;
    const ok = n >= brief.walls.type.min;
    add("walltype", ok, "error", `${both(brief.walls.type.names)} tipinde ${n} duvar (en az ${brief.walls.type.min}).` + (ok ? "" : " Dış duvar tipini çoğaltıp brifteki adı verin."),
      `${n} wall(s) of type ${both(brief.walls.type.names)} (at least ${brief.walls.type.min}).` + (ok ? "" : " Duplicate the exterior wall type and give it the brief's name."));
  }
  for (const [k, c, tr, en] of [["floors", "floor", "Döşemeler", "Floors"], ["roofs", "roof", "Çatılar", "Roofs"], ["stairs", "stair", "Merdivenler", "Stairs"], ["railings", "railing", "Korkuluklar", "Railings"]]) {
    if (!brief[k] || !brief[k].min) continue;
    const n = cat(p, c).length;
    add(k, n >= brief[k].min, "error", `${tr}: ${n} (en az ${brief[k].min}).`, `${en}: ${n} (at least ${brief[k].min}).`);
  }
  // rooms
  const rooms = cat(p, "room").map(r => ({ r, v: ev.values(r.id) }));
  facts.rooms = rooms.map(({ v }) => [String(v.number), v.name, Math.round(m2(v.area) * 10) / 10]);
  add("rooms", rooms.length >= brief.rooms.min, "error", `Mahaller: ${rooms.length} (en az ${brief.rooms.min}).`, `Rooms: ${rooms.length} (at least ${brief.rooms.min}).`);
  const unnamed = rooms.filter(({ v }) => !filled(v.name) || DEFAULT_ROOM.includes(fold(v.name)) || !filled(v.number));
  add("rooms:named", !unnamed.length, "error", unnamed.length ? `Adı ya da numarası verilmemiş mahaller: ${list(unnamed.map(({ v }) => `${v.number || "?"} ${v.name}`))}.` : "Her mahalin adı ve numarası var.",
    unnamed.length ? `Rooms without a name or a number of their own: ${list(unnamed.map(({ v }) => `${v.number || "?"} ${v.name}`))}.` : "Every room has a name and a number.");
  const open = rooms.filter(({ v }) => !v.enclosed || v.redundant || !(v.area > 0));
  add("rooms:area", !open.length, "error", open.length ? `Alanı olmayan (kapanmamış ya da fazla) mahaller: ${list(open.map(({ v }) => String(v.number)))}.` : "Her mahal kapalı ve bir alanı var.",
    open.length ? `Rooms with no area (not enclosed, or redundant): ${list(open.map(({ v }) => String(v.number)))}.` : "Every room is enclosed and has an area.");
  if (brief.rooms.totalArea) {
    const tot = m2(rooms.reduce((s, { v }) => s + (v.area || 0), 0)), [lo, hi] = brief.rooms.totalArea, ok = tot >= lo && tot <= hi;
    add("rooms:total", ok, "error", `Mahallerin toplam alanı ${f1tr(tot)} m² (brif ${lo}–${hi} m²).`, `The rooms' total area is ${f1(tot)} m² (the brief: ${lo}–${hi} m²).`);
  }
  for (const want of brief.rooms.required || []) {
    const x = rooms.find(({ v }) => String(v.number ?? "").trim() === want.number), a = x ? m2(x.v.area) : 0;
    const ok = !!x && nameIs(x.v.name, want.names) && a >= want.minArea;
    add("room:" + want.number, ok, "error",
      !x ? `${want.number} numaralı mahal yok (brif: ${both(want.names)}).` : !nameIs(x.v.name, want.names) ? `${want.number} numaralı mahalin adı "${x.v.name}"; brif "${both(want.names)}" istiyor.` : a < want.minArea ? `${want.number} ${x.v.name}: ${f1tr(a)} m², brif en az ${want.minArea} m² istiyor.` : `${want.number} ${x.v.name}: ${f1tr(a)} m².`,
      !x ? `No room numbered ${want.number} (the brief: ${both(want.names)}).` : !nameIs(x.v.name, want.names) ? `Room ${want.number} is named "${x.v.name}"; the brief asks for "${both(want.names)}".` : a < want.minArea ? `${want.number} ${x.v.name}: ${f1(a)} m², the brief asks for at least ${want.minArea} m².` : `${want.number} ${x.v.name}: ${f1(a)} m².`);
  }
  if (brief.rooms.numbering === "storey") {
    const bad = rooms.filter(({ v }) => { const s = storeyOf.get(v.level); return s == null || !new RegExp("^" + s + "\\d\\d$").test(String(v.number ?? "").trim()); });
    add("rooms:numbering", !bad.length, "error", bad.length ? `Kat kuralına uymayan numaralar (üç hane, ilki katın sırası: 0, 1, 2 …): ${list(bad.map(({ v }) => String(v.number)))}.` : "Mahal numaraları kat kuralına uyuyor (üç hane, ilki katın sırası).",
      bad.length ? `Numbers that break the storey rule (three digits, the first the storey's index: 0, 1, 2 …): ${list(bad.map(({ v }) => String(v.number)))}.` : "Room numbers follow the storey rule (three digits, the first the storey's index).");
  }
  if (brief.rooms.perStorey) {
    const few = [...storeyOf.entries()].filter(([id]) => rooms.filter(({ v }) => v.level === id).length < brief.rooms.perStorey).map(([id]) => levelName(M.element(p, id)));
    add("rooms:perStorey", !few.length, "error", few.length ? `En az ${brief.rooms.perStorey} mahali olmayan katlar: ${list(few)}.` : `Her katta en az ${brief.rooms.perStorey} mahal var.`,
      few.length ? `Storeys with fewer than ${brief.rooms.perStorey} rooms: ${list(few)}.` : `Every storey has at least ${brief.rooms.perStorey} rooms.`);
  }
  // doors and windows: counts and marks
  for (const [k, tr, en] of [["door", "Kapılar", "Doors"], ["window", "Pencereler", "Windows"]]) {
    const want = brief[k + "s"], els = cat(p, k), marks = els.map(e => String(ev.values(e.id).mark ?? "").trim());
    add(k + "s", els.length >= want.min, "error", `${tr}: ${els.length} (en az ${want.min}).`, `${en}: ${els.length} (at least ${want.min}).`);
    const empty = marks.filter(x => !x).length, dup = [...new Set(marks.filter((x, i) => x && marks.indexOf(x) !== i))];
    add(k + "s:marks", !empty && !dup.length, "error",
      !empty && !dup.length ? `${tr}: her birinin kendi işareti var.` : `${tr}: ` + [empty ? `${empty} tanesinin işareti boş` : "", dup.length ? `aynı işaret birden çok kez: ${list(dup)}` : ""].filter(Boolean).join("; ") + ".",
      !empty && !dup.length ? `${en}: each has a mark of its own.` : `${en}: ` + [empty ? `${empty} without a mark` : "", dup.length ? `the same mark more than once: ${list(dup)}` : ""].filter(Boolean).join("; ") + ".");
  }
  if (brief.doors.typeParams) {
    const used = [...new Set(cat(p, "door").map(e => e.type))];
    for (const key of brief.doors.typeParams) {
      const miss = used.filter(id => !filled(M.typeValuesOf(p, id)[key])).map(id => typeName(p, id));
      add("doors:" + key, !miss.length, "error", miss.length ? `Kullanılan kapı tiplerinde ${L("tr", key)} boş: ${list(miss)}.` : `Kullanılan her kapı tipinde ${L("tr", key)} dolu.`,
        miss.length ? `${L("en", key)} is empty on door types in use: ${list(miss)}.` : `${L("en", key)} is filled on every door type in use.`);
      // the brief's own labels: every filled value is one of them (which door gets which is the reviewer's to judge)
      const allowed = brief.doors.typeValues && brief.doors.typeValues[key];
      if (allowed) {
        const off = used.filter(id => filled(M.typeValuesOf(p, id)[key]) && !allowed.includes(String(M.typeValuesOf(p, id)[key]).trim())).map(id => `${typeName(p, id)} ("${M.typeValuesOf(p, id)[key]}")`);
        add("doors:" + key + ":labels", !off.length, "error", off.length ? `${L("tr", key)} brifin etiketlerinden biri değil (${list(allowed)}): ${list(off)}.` : `Kullanılan her kapı tipinde ${L("tr", key)} brifin etiketlerinden biri (${list(allowed)}); hangi kapının hangisini aldığına değerlendirici bakar.`,
          off.length ? `${L("en", key)} is not one of the brief's labels (${list(allowed)}): ${list(off)}.` : `${L("en", key)} is one of the brief's labels (${list(allowed)}) on every door type in use; which door gets which is for the reviewer.`);
      }
    }
  }
  if (brief.doors.accessible) {
    const n = cat(p, "door").filter(e => M.typeValuesOf(p, e.type).accessible === true).length;
    add("doors:accessible", n >= brief.doors.accessible, "error", `Erişilebilir tipte ${n} kapı (en az ${brief.doors.accessible}).`, `${n} door(s) of an accessible type (at least ${brief.doors.accessible}).`);
  }
  // schedules
  const placedSchedules = new Set(p.elements.filter(e => e.category === "schedview").map(e => e.geom && e.geom.schedule));
  for (const want of brief.schedules) {
    const s = SC.schedules(p).find(x => x.category === want.category && want.fields.every(f => (x.fields || []).some(y => (y && y.key) === f)));
    const ok = !!s && (!want.placed || placedSchedules.has(s.id));
    add("schedule:" + want.category, ok, "error",
      !s ? `${C("tr", want.category)} kategorisinde ${Ls("tr", want.fields, Lf)} alanlarını taşıyan bir liste yok.` : !ok ? `"${s.name}" listesi bir paftaya konmamış.` : `"${s.name}" listesi var (${Ls("tr", want.fields, Lf)})${want.placed ? " ve paftada" : ""}.`,
      !s ? `No ${C("en", want.category).toLowerCase()} schedule with the fields ${Ls("en", want.fields, Lf)}.` : !ok ? `The schedule "${s.name}" is not placed on a sheet.` : `The schedule "${s.name}" is there (${Ls("en", want.fields, Lf)})${want.placed ? " and on a sheet" : ""}.`);
  }
  // sheets
  const sheets = SM.sheets(p);
  facts.sheets = sheets.map(s => s.number);
  add("sheets", sheets.length >= brief.sheets.min, "error", `Paftalar: ${sheets.length} (en az ${brief.sheets.min}).`, `Sheets: ${sheets.length} (at least ${brief.sheets.min}).`);
  const bare = sheets.filter(s => !SM.viewportsOf(p, s.id).length && !SM.schedulesOn(p, s.id).length).map(s => s.number);
  add("sheets:content", !bare.length && sheets.length > 0, "error", bare.length ? `Üstünde görünüm ya da liste olmayan paftalar: ${list(bare)}.` : sheets.length ? "Her paftada bir görünüm ya da liste var." : "Pafta yok.",
    bare.length ? `Sheets with no view and no schedule on them: ${list(bare)}.` : sheets.length ? "Every sheet carries a view or a schedule." : "No sheets.");
  for (const want of brief.sheets.required) {
    const s = sheets.find(x => x.number === want.number);
    let ok = !!s, why = { tr: "", en: "" };
    if (s) for (const v of want.views || []) {
      const kinds = [].concat(v.kind);
      const hit = SM.viewportsOf(p, s.id).map(vp => VM.view(p, vp.geom.placed)).filter(Boolean).find(x => kinds.includes(x.kind) && (v.elevation == null || Math.abs((M.element(p, VM.levelOfView(p, x))?.values.elevation ?? NaN) - v.elevation) <= 1));
      if (!hit) { ok = false; why = { tr: ` üstünde ${kinds.join(" ya da ")}${v.elevation != null ? ` (${v.elevation} cm'deki kat)` : ""} görünümü yok`, en: ` carries no ${kinds.join(" or ")} view${v.elevation != null ? ` (of the level at ${v.elevation} cm)` : ""}` }; }
    }
    if (s && want.schedule) {
      const on = SM.schedulesOn(p, s.id).map(e => SC.schedule(p, e.geom.schedule)).filter(Boolean);
      if (!on.some(x => x.category === want.schedule)) { ok = false; why = { tr: ` üstünde ${want.schedule} listesi yok`, en: ` carries no ${want.schedule} schedule` }; }
    }
    add("sheet:" + want.number, ok, "error", !s ? `${want.number} paftası yok.` : ok ? `${want.number} "${s.name}" paftası istenenleri taşıyor.` : `${want.number}${why.tr}.`,
      !s ? `No sheet ${want.number}.` : ok ? `Sheet ${want.number} "${s.name}" carries what is asked.` : `${want.number}${why.en}.`);
  }
  for (const key of brief.sheets.fields) {
    const miss = sheets.filter(s => !filled(s.values && s.values[key])).map(s => s.number);
    add("sheets:" + key, !miss.length && sheets.length > 0, "error", miss.length ? `${L("tr", key)} alanı boş paftalar: ${list(miss)}.` + (key.endsWith("By") ? " Adınızı yazmak zorunda değilsiniz: baş harfleriniz ya da uydurma bir etiket (ör. Ö1) yeterlidir." : "") : sheets.length ? `Her paftada ${L("tr", key)} dolu.` : "Pafta yok.",
      miss.length ? `Sheets with ${L("en", key)} empty: ${list(miss)}.` + (key.endsWith("By") ? " You need not write your name: your initials or a made-up label (e.g. P1) will do." : "") : sheets.length ? `${L("en", key)} is filled on every sheet.` : "No sheets.");
  }
  // project information
  const inf = INFO.info(p), missInfo = brief.info.filter(k => !filled(inf[k]));
  add("info", !missInfo.length, "error", missInfo.length ? `Proje bilgilerinde boş alanlar: ${Ls("tr", missInfo)}.` : `Proje bilgileri dolu (${Ls("tr", brief.info)}).`,
    missInfo.length ? `Empty project information fields: ${Ls("en", missInfo)}.` : `The project information is filled (${Ls("en", brief.info)}).`);
  if (brief.projectNumber) {
    const ok = String(inf.projectNumber).trim() === brief.projectNumber;
    add("info:number", ok, "error", ok ? `Proje numarası ${brief.projectNumber}.` : `Proje numarası "${inf.projectNumber}"; brif ${brief.projectNumber} istiyor.`, ok ? `Project number ${brief.projectNumber}.` : `The project number is "${inf.projectNumber}"; the brief asks for ${brief.projectNumber}.`);
  }
  // the change history the project carries
  const revs = RV.revisions(p), described = revs.filter(r => filled(r.description) && ST.isDate(r.date)), issued = revs.filter(r => r.issued);
  facts.revisions = revs.map(r => [r.description, r.date, !!r.issued]);
  add("history:revisions", described.length >= brief.revisions.min, "error", `Açıklaması ve tarihi (YYYY-AA-GG) olan ${described.length} revizyon (en az ${brief.revisions.min}).`, `${described.length} revision(s) with a description and a date (YYYY-MM-DD) (at least ${brief.revisions.min}).`);
  if (brief.revisions.issued) add("history:issued", issued.length >= brief.revisions.issued, "error", `Verilmiş (Verildi) ${issued.length} revizyon (en az ${brief.revisions.issued}).`, `${issued.length} issued revision(s) (at least ${brief.revisions.issued}).`);
  if (brief.revisions.clouds) { const n = cat(p, "revcloud").length; add("history:clouds", n >= brief.revisions.clouds, "error", `Revizyon bulutu: ${n} (en az ${brief.revisions.clouds}).`, `Revision clouds: ${n} (at least ${brief.revisions.clouds}).`); }
  const j = ST.journal(p);
  facts.journal = j.length;
  if (brief.journal.min) add("history:journal", j.length >= brief.journal.min, "error", `Paftaların geçiş kaydında ${j.length} kayıt (en az ${brief.journal.min}).`, `${j.length} entr${j.length === 1 ? "y" : "ies"} in the journal of sheet moves (at least ${brief.journal.min}).`);
  for (const st of ["shared", "published"]) if (brief.journal[st]) {
    const n = new Set(j.filter(x => x.to === st).map(x => x.sheet)).size;
    add("history:" + st, n >= brief.journal[st], "error", `${st === "shared" ? "Paylaşılmış" : "Yayımlanmış"} pafta: ${n} (en az ${brief.journal[st]}).`, `Sheets ${st}: ${n} (at least ${brief.journal[st]}).`);
  }
  return finish(R, facts);
}

export function checkProjectFile(text, brief) {
  let p;
  try { p = fromJSON(typeof text === "string" ? text : new TextDecoder("utf-8").decode(text)); }
  catch (e) { return finish([item("project:read", false, "error", `Proje dosyası okunamadı (${e.message}). Dosyaya kaydet ile kaydedilmiş .json dosyasını verin.`, `The project file could not be read (${e.message}). Give the .json file saved with Save to file.`)]); }
  const r = checkProject(p, brief);
  r.results.unshift(item("project:read", true, "error", `Proje dosyası okundu: "${p.name}".`, `The project file was read: "${p.name}".`));
  r.project = p;
  return r;
}

// ---------- the IFC export ----------
export function checkIfc(text, brief, p = null) {
  const R = [], add = (...a) => R.push(item(...a));
  let st, x;
  try { st = readStep(text); if (!/^IFC4/i.test(st.schema || "")) throw new Error("schema " + st.schema); x = ifcModel(st); }
  catch (e) { return finish([item("ifc:read", false, "error", `IFC dosyası okunamadı (${e.message}). Dosya menüsünden IFC4 olarak dışa aktarın.`, `The IFC file could not be read (${e.message}). Export it as IFC4 from the File menu.`)]); }
  add("ifc:read", true, "error", "IFC4 dosyası okundu.", "The IFC4 file was read.");
  const needStoreys = brief.levels.length || brief.levelsMin;
  add("ifc:storeys", x.storeys.length >= needStoreys, "error", `IFC'de ${x.storeys.length} kat (IfcBuildingStorey; en az ${needStoreys}).`, `${x.storeys.length} storey(s) in the IFC (IfcBuildingStorey; at least ${needStoreys}).`);
  const withArea = x.spaces.filter(s => Object.values(s.quantities).some(q => q.m2 > 0));
  add("ifc:spaces", x.spaces.length >= brief.rooms.min && withArea.length === x.spaces.length, "error", `IFC'de ${x.spaces.length} mahal (IfcSpace), ${withArea.length} tanesinin alan miktarı var (en az ${brief.rooms.min}, hepsinin alanı olmalı).`,
    `${x.spaces.length} space(s) in the IFC (IfcSpace), ${withArea.length} with an area quantity (at least ${brief.rooms.min}, all with an area).`);
  for (const [k, ent, tr, en] of [["doors", "IFCDOOR", "kapı", "door"], ["windows", "IFCWINDOW", "pencere", "window"]]) {
    const els = st.all(ent), tagged = els.filter(e => typeof e.args[7] === "string" && e.args[7].trim());
    add("ifc:" + k, els.length >= brief[k].min && tagged.length === els.length, "error", `IFC'de ${els.length} ${tr}, ${tagged.length} tanesinin işareti (Tag) var (en az ${brief[k].min}, hepsinin işareti olmalı).`,
      `${els.length} ${en}(s) in the IFC, ${tagged.length} with a Tag (the mark) (at least ${brief[k].min}, all tagged).`);
  }
  if (brief.stairs && brief.stairs.min) { const n = st.all("IFCSTAIR").length; add("ifc:stairs", n >= brief.stairs.min, "error", `IFC'de ${n} merdiven (IfcStair; en az ${brief.stairs.min}).`, `${n} stair(s) in the IFC (IfcStair; at least ${brief.stairs.min}).`); }
  // the delivered project's own export: the tool writes the IfcProject's GlobalId from the project's GUID, and a storey
  // at each level's elevation (an export of another project, or one made before a level changed, does not match)
  if (p) {
    const want = globalId(p.guid + ":project"), got = st.all("IFCPROJECT")[0]?.args[0] ?? "";
    add("ifc:project", got === want, "error", got === want ? `IFC bu projenin dışa aktarımı ("${p.name}").` : `IFC bu projenin değil: IfcProject kimliği (GlobalId) teslim edilen proje dosyasınınkiyle uyuşmuyor. Son proje dosyasından yeniden IFC indirin.`,
      got === want ? `The IFC is this project's export ("${p.name}").` : `The IFC is not this project's: the IfcProject's GlobalId does not match the delivered project file. Download the IFC again from the final project.`);
    const lv = M.levels(p).map(l => l.values.elevation).sort((a, b) => a - b), ifcLv = x.storeys.map(s => s.elevation);
    const same = lv.length === ifcLv.length && lv.every((e, i) => Math.abs(e - ifcLv[i]) <= 1);
    add("ifc:levels", same, "error", same ? `IFC'nin katları projenin katlarıyla aynı (${lv.length}).` : `IFC'nin katları (${ifcLv.map(Math.round).join(", ")} cm) projenin katlarıyla (${lv.join(", ")} cm) uyuşmuyor: IFC projenin son hâlinden alınmamış.`,
      same ? `The IFC's storeys are the project's levels (${lv.length}).` : `The IFC's storeys (${ifcLv.map(Math.round).join(", ")} cm) do not match the project's levels (${lv.join(", ")} cm): the IFC was not exported from the project as it is now.`);
  }
  return finish(R, { storeys: x.storeys.length, spaces: x.spaces.length });
}

// ---------- interim saves (the change history between files) ----------
export function checkSaves(texts, final, brief) {
  const saves = [];
  for (const t of texts) { try { saves.push(fromJSON(t)); } catch { /* not a project: not a save */ } }
  const same = saves.filter(s => final && s.guid === final.guid && s.next < final.next).sort((a, b) => a.next - b.next);
  const distinct = same.filter((s, i) => i === 0 || s.next > same[i - 1].next);
  const ok = distinct.length >= brief.saves, stray = saves.length > same.length;
  return finish([item("history:saves", ok, "error",
    ok ? `Aynı projenin ${distinct.length} ara kaydı var, sırası tutarlı; teslim dosyası en son kayıt.` : `Aynı projenin ${distinct.length} ara kaydı var (en az ${brief.saves}). Ara kayıtlar aynı projenin daha önce kaydedilmiş dosyalarıdır (aynı proje kimliği, daha az adım).` + (stray ? " Bazı dosyalar başka bir projeye ait ya da teslim dosyasından sonra." : ""),
    ok ? `${distinct.length} interim save(s) of the same project, in a consistent order; the delivered file is the last one.` : `${distinct.length} interim save(s) of the same project (at least ${brief.saves}). Interim saves are earlier files of the same project (the same project GUID, fewer steps).` + (stray ? " Some files belong to another project or come after the delivered file." : ""))], { saves: distinct.length });
}

// ---------- schedules as text ----------
const headOf = (text) => { const { rows } = readDelimited(text); const i = rows.findIndex(r => r.filter(c => c !== "").length >= 2); return i < 0 ? null : { head: rows[i].map(c => c.trim()), rows: rows.slice(i + 1).filter(r => r.some(c => c !== "")) }; };
export function checkScheduleTexts(texts, p, brief) {
  const R = [], ev = evaluate(p), got = texts.map(headOf).filter(Boolean);
  for (const want of brief.schedules) {
    const s = SC.schedules(p).find(x => x.category === want.category && want.fields.every(f => (x.fields || []).some(y => (y && y.key) === f)));
    if (!s) { R.push(item("txt:" + want.category, false, "error", `${C("tr", want.category)} listesi projede yok; metni de denetlenemez.`, `No ${C("en", want.category).toLowerCase()} schedule in the project, so its text cannot be checked either.`)); continue; }
    const forms = ["tr", "en"].map(lang => { const r = SC.rows(p, ev, s.id, { lang }); return { head: r.head.map(h => h.trim()), n: r.rows.filter(x => x.kind !== "blank").length }; });
    const hit = got.find(g => forms.some(f => f.head.length === g.head.length && f.head.every((h, i) => fold(h) === fold(g.head[i])) && g.rows.length === f.n));
    R.push(item("txt:" + want.category, !!hit, "error", hit ? `"${s.name}" listesinin metni pakette.` : `"${s.name}" listesinin metni pakette yok ya da projenin şimdiki listesiyle uyuşmuyor (başlıklar ve satır sayısı).`,
      hit ? `The text of the schedule "${s.name}" is in the package.` : `The text of the schedule "${s.name}" is missing from the package, or does not match the project's schedule as it is now (headings and number of rows).`));
  }
  return finish(R);
}

// ---------- the portfolio page ----------
const GENERATOR = "bim.compu.tr portfolio";   // portfolio/html.js writes it in the page's <meta name="generator">
const ENT = { amp: "&", colon: ":", sol: "/", quot: '"', apos: "'", lt: "<", gt: ">", tab: "\t", newline: "\n", period: "." };
const unent = (v) => v.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));?/gi, (m, d, x, n) => (d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16)) : ENT[n.toLowerCase()] ?? m));
// what an address in the page needs: nothing (data:, its own anchor, about:blank, blob:, mailto: …), the network
// (http, https, ws, wss, ftp, an address starting with //) or another file (a relative address, file:)
const needs = (raw) => {
  const v = unent(raw).replace(/[\s\u0000-\u001f]+/g, "");
  if (!v || /^(?:data:|#|about:blank$)/i.test(v)) return null;
  if (/^(?:https?|wss?|ftp):|^\/\//i.test(v)) return "net";
  if (/^file:/i.test(v) || !/^[a-z][a-z0-9+.-]*:/i.test(v)) return "file";
  return null;
};
const RESOURCE = ["src", "href", "poster", "data", "background", "action", "formaction", "xlink:href", "manifest", "ping", "codebase", "longdesc", "cite"];
export function checkPortfolioPage(html) {
  const t = String(html), net = [], file = [], R = [];
  const see = (v) => { const k = needs(v); if (k === "net") net.push(v.trim()); else if (k === "file") file.push(v.trim()); };
  let script = /<script\b/i.test(t);
  for (const m of t.matchAll(/<([a-z][a-z0-9:-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const tag = m[1].toLowerCase(), attrs = {};
    for (const a of m[2].matchAll(/([^\s"'=<>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
    for (const [k, v] of Object.entries(attrs)) {
      if (/^on/.test(k) || /^(?:javascript|vbscript):/i.test(unent(v).replace(/[\s\u0000-\u001f]+/g, ""))) script = true;
      if (k === "style") for (const u of v.matchAll(/url\(\s*["']?([^"')]*)/gi)) see(u[1]);
      // (a hyperlink loads nothing until it is followed: allowed; on any other element href and the like load)
      if ((tag === "a" || tag === "area") && (k === "href" || k === "ping")) { if (k === "ping") see(v); continue; }
      if (k === "action" || k === "formaction") { if (needs(v) === "net") net.push(v); continue; }
      if (RESOURCE.includes(k)) see(v);
      if (k === "srcset" || k === "imagesrcset") for (const c of v.split(/,(?=\s*\S)/)) see(c.trim().split(/\s+/)[0] || "");
    }
    if (tag === "meta" && /refresh/i.test(attrs["http-equiv"] || "")) { const u = /url\s*=\s*['"]?([^'";]+)/i.exec(attrs.content || ""); if (u) see(u[1]); }
  }
  for (const st of t.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    for (const u of st[1].matchAll(/url\(\s*["']?([^"')]*)/gi)) see(u[1]);
    for (const u of st[1].matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi)) see(u[1]);
  }
  const made = new RegExp(`<meta\\s+name=["']generator["']\\s+content=["']${GENERATOR}["']`, "i").test(t) && /<section\b[^>]*class=["'][^"']*\bproject\b/i.test(t);
  R.push(item("portfolio:made", made, "error", made ? "Portfolyo sayfası portfolyo aracıyla yapılmış ve en az bir projeyi gösteriyor." : "Bu sayfa portfolyo aracının yaptığı sayfa değil ya da hiçbir proje göstermiyor. Dosya › Portfolyo ile yapıp pakete ekleyin (ders 25).",
    made ? "The portfolio page was made with the portfolio tool and shows at least one project." : "This page is not one the portfolio tool made, or it shows no project. Make it with File › Portfolio and add it to the package (lesson 25)."));
  const ok = !net.length && !file.length && !script, what = [...net, ...file].slice(0, 3);
  R.push(item("portfolio:offline", ok, "error", ok ? "Portfolyo sayfası ağdan ve başka dosyalardan hiçbir şey yüklemiyor." :
    `Portfolyo sayfası tek başına açılmıyor: ${[net.length ? "ağa bağlanıyor" : "", file.length ? "başka dosyalara dayanıyor" : "", script ? "bir betik çalıştırıyor" : ""].filter(Boolean).join(", ")}${what.length ? " (" + list(what) + ")" : ""}. Portfolyo tek başına açılan, çevrimdışı bir dosya olmalı.`,
    ok ? "The portfolio page loads nothing from the network or from other files." :
    `The portfolio page does not open on its own: ${[net.length ? "it reaches the network" : "", file.length ? "it relies on other files" : "", script ? "it runs a script" : ""].filter(Boolean).join(", ")}${what.length ? " (" + list(what) + ")" : ""}. The portfolio must be one file that opens on its own, offline.`));
  return finish(R);
}

// ---------- the sheets' PDF belongs to the project ----------
// a PDF text string: (literal) with its escapes, or <hex> (UTF-16BE with its byte order mark, as core/pdf.js writes)
function pdfText(s) {
  if (s[0] === "<") {
    const hex = s.slice(1, -1).replace(/\s+/g, ""), b = hex.match(/../g)?.map(h => parseInt(h, 16)) ?? [];
    if (b[0] === 0xfe && b[1] === 0xff) { let o = ""; for (let i = 2; i + 1 < b.length; i += 2) o += String.fromCharCode((b[i] << 8) | b[i + 1]); return o; }
    return String.fromCharCode(...b);
  }
  return s.slice(1, -1).replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (m, c) => ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" }[c] ?? (/^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) : c)));
}
const PDFSTR = String.raw`(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>)`;
export function checkPdfOf(pdfs, p) {
  const titles = [], labels = new Set();
  for (const bytes of pdfs) {
    const s = new TextDecoder("latin1").decode(bytes);
    for (const m of s.matchAll(new RegExp(String.raw`<<\s*/Title\s*` + PDFSTR + String.raw`\s*/Creator`, "g"))) titles.push(pdfText(m[1]));
    for (const m of s.matchAll(new RegExp(String.raw`/P\s*` + PDFSTR + String.raw`\s*>>`, "g"))) labels.add(pdfText(m[1]));
  }
  const numbers = SM.sheets(p).map(s => s.number), miss = numbers.filter(n => !labels.has(n)), named = titles.some(x => x === p.name);
  const ok = named && !miss.length;
  return finish([item("pdf:project", ok, "error",
    ok ? `PDF bu projenin paftaları ("${p.name}": ${list(numbers)}).` : !named ? `PDF'in başlığı proje adı ("${p.name}") değil: başka bir projenin ya da araç dışında yapılmış bir PDF. Son projeden Paftaları PDF indir ile yeniden alın.` : `PDF'te şu paftalar yok: ${list(miss)}. Son projeden bütün paftaları PDF olarak yeniden indirin.`,
    ok ? `The PDF holds this project's sheets ("${p.name}": ${list(numbers)}).` : !named ? `The PDF's title is not the project's name ("${p.name}"): a PDF of another project, or not made with the tool. Download it again with Download sheets as PDF from the final project.` : `These sheets are not in the PDF: ${list(miss)}. Download all the sheets as PDF again from the final project.`)]);
}

// ---------- the whole package ----------
const asBytes = (f) => (f.bytes instanceof Uint8Array ? f.bytes : f.bytes ? Uint8Array.from(f.bytes) : new TextEncoder().encode(f.text ?? ""));
const asText = (f) => (typeof f.text === "string" ? f.text : new TextDecoder("utf-8").decode(asBytes(f)));
export function sortFiles(files) {
  const out = { projects: [], ifc: [], pdf: [], texts: [], html: [], other: [] };
  for (const f of files) {
    const b = asBytes(f);
    if (isPdf(b)) { out.pdf.push({ ...f, bytes: b }); continue; }
    const t = asText(f).replace(/^\uFEFF/, "");
    if (/^\s*ISO-10303-21;/.test(t)) out.ifc.push({ ...f, text: t });
    else if (/^\s*\{/.test(t) && /"format"\s*:\s*"compu-bim"/.test(t)) out.projects.push({ ...f, text: t });
    else if (/^\s*<(!doctype html|html)/i.test(t)) out.html.push({ ...f, text: t });
    else if (t.trim() && !/[\u0000-\u0008]/.test(t)) out.texts.push({ ...f, text: t });
    else out.other.push(f);
  }
  return out;
}
export async function checkDeliverables(files, brief) {
  const F = sortFiles(files), R = [], facts = { files: files.length };
  const miss = (id, tr, en, sev = "error") => R.push(item("deliver:" + id, false, sev, tr, en));
  const have = (id, tr, en) => R.push(item("deliver:" + id, true, "error", tr, en));
  // the delivered project: the file of the project with the most steps; the others are its interim saves
  const parsed = F.projects.map(f => { try { return { f, p: fromJSON(f.text) }; } catch { return { f, p: null }; } });
  const good = parsed.filter(x => x.p).sort((a, b) => b.p.next - a.p.next), last = good[0] || null;
  let p = null;
  if (!F.projects.length) miss("project", "Proje dosyası (.json) yok.", "No project file (.json).");
  else {
    const r = checkProjectFile(last ? last.f.text : F.projects[0].text, brief); p = r.project || null;
    have("project", `Proje dosyası: ${(last && last.f.name) || "?"}.`, `Project file: ${(last && last.f.name) || "?"}.`);
    R.push(...r.results); Object.assign(facts, r.facts);
  }
  if (brief.deliver.includes("ifc")) {
    if (!F.ifc.length) miss("ifc", "IFC4 dosyası yok.", "No IFC4 file.");
    else { have("ifc", "IFC4 dosyası var.", "An IFC4 file is there."); R.push(...checkIfc(F.ifc[0].text, brief, p).results); }
  }
  if (brief.deliver.includes("pdf")) {
    if (!F.pdf.length) miss("pdf", "Paftaların PDF'i yok.", "No PDF of the sheets.");
    else {
      let pages = 0;
      for (const f of F.pdf) { try { pages += (await readPdfInfo(f.bytes)).pages.length; } catch { /* no pages */ } }
      const want = p ? Math.max(brief.sheets.min, SM.sheets(p).length) : brief.sheets.min;
      have("pdf", `${F.pdf.length} PDF dosyası.`, `${F.pdf.length} PDF file(s).`);
      R.push(item("pdf:pages", pages >= want, "error", `PDF'lerde ${pages} sayfa; ${want} pafta için en az ${want} sayfa gerekir.`, `${pages} page(s) in the PDFs; ${want} sheet(s) need at least ${want} pages.`));
      if (p) R.push(...checkPdfOf(F.pdf.map(f => f.bytes), p).results);
    }
  }
  if (brief.deliver.includes("schedules")) {
    if (!p) miss("schedules", "Listelerin metinleri proje dosyası olmadan denetlenemez.", "The schedules' texts cannot be checked without the project file.");
    else R.push(...checkScheduleTexts(F.texts.map(f => f.text), p, brief).results);
  }
  if (brief.deliver.includes("saves")) {
    if (!p) miss("saves", "Ara kayıtlar proje dosyası olmadan denetlenemez.", "The interim saves cannot be checked without the project file.");
    else R.push(...checkSaves(good.slice(1).map(x => x.f.text), p, brief).results);
  }
  if (brief.deliver.includes("portfolio")) {
    if (!F.html.length) miss("portfolio", "Portfolyo sayfası (.html) yok. Portfolyo aracıyla yapıp pakete ekleyin (bu bir uyarıdır).", "No portfolio page (.html). Make it with the portfolio tool and add it to the package (this is a warning).", "warning");
    else { have("portfolio", "Portfolyo sayfası var.", "The portfolio page is there."); R.push(...checkPortfolioPage(F.html[0].text).results); }
  }
  if (F.other.length) R.push(item("deliver:other", false, "warning", `Tanınmayan dosyalar: ${list(F.other.map(f => f.name || "?"))}.`, `Files not recognised: ${list(F.other.map(f => f.name || "?"))}.`));
  return finish(R, facts);
}

// ---------- the rubric's automatic evidence ----------
// which check ids are the evidence of which rubric criterion (rubric.json's criteria carry the same ids in "auto")
export const EVIDENCE = {
  model: ["level:", "levels", "walls", "walltype", "floors", "roofs", "stairs", "railings", "model:errors"],
  information: ["rooms", "room:", "doors", "windows", "info"],
  documentation: ["schedule:", "sheets", "sheet:", "pdf:", "txt:"],
  exchange: ["ifc:"],
  history: ["history:"],
  package: ["deliver:", "project:read", "portfolio:"],
};
const matches = (id, x) => (x.endsWith(":") ? id.startsWith(x) : id === x || id.startsWith(x + ":"));
export function evidence(result) {
  const criteria = Object.entries(EVIDENCE).map(([id, prefixes]) => {
    const rs = result.results.filter(r => prefixes.some(x => matches(r.id, x)));
    // (a missing portfolio page is only a warning for the package's ok, but the package's evidence is not complete without it)
    return { id, checks: rs.length, ok: rs.length > 0 && rs.every(r => r.ok || (r.severity !== "error" && r.id !== "deliver:portfolio")) };
  });
  // (the in-tool check of the project alone has no IFC, PDF or package checks: its evidence is "partial", complete
  // for the criteria it has checks for)
  const had = criteria.filter(c => c.checks > 0);
  return { complete: result.ok && criteria.every(c => c.ok), partial: had.length < criteria.length, held: result.ok && had.every(c => c.ok), criteria };
}

// ---------- the check page's entries (lessons.js adds them to its list) ----------
// (one lesson folder, four entries: "18-capstone-projects:1" … ":4", ?lesson=18.1 … 18.4; ?lesson=18 is brief 1)
export const CAPSTONE_LESSONS = Object.values(BRIEFS).map(b => ({ id: "18-capstone-projects:" + b.n.slice(3), n: b.n, brief: b.id, multi: true, accept: ".json,.ifc,.pdf,.txt,.csv,.html", name: b.name }));
