// Lesson 18's reference solutions, built with the kernel (no interface): for each brief of
// bim/public/app/check/checks-capstone.js a project that meets it, made in the order a student works (levels, walls,
// floors, rooms, doors and windows, stairs, roof; schedules; sheets; revisions and the journal), with interim saves
// taken on the way, and the deliverables the package holds: the project file, the IFC4 export, the sheets' PDF, each
// required schedule's text and a small offline portfolio page. Used by lesson18-capstone.test.mjs (and the capstone
// browser check, through the files it writes with WRITE_FIXTURES=1).
//   reference(briefId, lang) -> {p, ev, saves: [json], sheets: [ids], schedules: {category: id}}
//   deliverables(ref, lang) -> Promise<[{name, text | bytes}]>
import { M, evaluate, typeNamed } from "./lib.mjs";
const X = await import("../public/app/sheets/index.js");
const SC = await import("../public/app/schedule.js");
const { toJSON } = await import("../public/app/project-file.js");
const { ifc } = await import("../public/app/ifc.js");
const { BRIEFS } = await import("../public/app/check/checks-capstone.js");
const { SM, RV, ST, EX } = X, VM = M.VM;
const D0 = new Date(0);

// one storey of a rectangular block: exterior walls of `ext` round W x D (drawn so that their outer faces look out),
// inner walls of the partition type, a floor from the exterior walls, the rooms, doors and windows
function storey(p, { lv, up, W, D, ext, inner, rooms, doors, windows, doorType, windowType, marks }) {
  const loop = [[0, 0], [0, D], [W, D], [W, 0]], outer = [], ids = { inner: [] };
  for (let i = 0; i < 4; i++) { let id; [p, id] = M.addWall(p, { type: ext, a: loop[i], b: loop[(i + 1) % 4], level: lv, values: { topConstraint: up } }); outer.push(id); }
  const side = { west: outer[0], north: outer[1], east: outer[2], south: outer[3] };
  const part = typeNamed(p, "wall", "type.wall.partition10");
  for (const [a, b] of inner) { let id; [p, id] = M.addWall(p, { type: part, a, b, level: lv, values: { topConstraint: up } }); ids.inner.push(id); }
  const ev = evaluate(p);
  [p] = M.addFloor(p, { loop: M.roofFromWalls(p, ev, { wallIds: outer }).map(e => e.a), level: lv });
  for (const [x, y, number, name] of rooms) [p] = M.addRoom(p, { point: [x, y], level: lv, values: { number, name } });
  const host = (k) => (typeof k === "number" ? ids.inner[k] : side[k]);
  for (const [k, t, ty] of doors) { let id; [p, id] = M.addDoor(p, { type: ty || doorType, host: host(k), t, values: { mark: "D-" + String(++marks.d).padStart(2, "0") } }); }
  for (const [k, t] of windows) [p] = M.addWindow(p, { type: windowType, host: host(k), t, values: { mark: "W-" + String(++marks.w).padStart(2, "0") } });
  return { p, outer };
}
const planOf = (p, lv) => VM.views(p).find(v => v.kind === "plan" && v.level === lv && !v.primary).id;
const nm = (lang, tr, en) => (lang === "tr" ? tr : en);

// the levels of a brief, named and at their elevations (a new project has two: 0 and 300)
function levels(p, brief, lang) {
  const ls = M.levels(p).map(l => l.id), out = [];
  for (const [i, want] of brief.levels.entries()) {
    const name = nm(lang, ...want.names);
    if (i < ls.length) { p = M.setParam(p, ls[i], "name", name); p = M.setParam(p, ls[i], "elevation", want.elevation); out.push(ls[i]); }
    else { let id; [p, id] = M.addLevel(p, { name, elevation: want.elevation, lang }); out.push(id); }
  }
  return [p, out];
}
function sheetsOf(p, list, tb, lang, values) {
  const ids = {};
  for (const [number, tr, en, place] of list) {
    let s; [p, s] = SM.addSheet(p, { number, name: nm(lang, tr, en), titleblockType: tb, lang });
    p = SM.setSheet(p, s, values); ids[number] = s;
    for (const pl of place) {
      if (pl.view) [p] = SM.placeView(p, evaluate(p), { sheet: s, view: pl.view, at: pl.at || [200, 150] });
      if (pl.schedule) [p] = SM.placeSchedule(p, { sheet: s, schedule: pl.schedule, at: pl.at || [30, 280] });
    }
  }
  return [p, ids];
}

export function reference(briefId, lang = "en") {
  const saves = [], save = () => saves.push(toJSON(p));
  let p = M.createProject({ name: "Capstone " + briefId, guid: "capstone-" + briefId, date: D0, lang }), lv;
  p = { ...p, units: { ...p.units, length: "cm" } };
  const b = briefId === "18-4" ? { levels: [{ elevation: 0, names: ["Zemin kat", "Ground floor"] }, { elevation: 300, names: ["Çatı", "Roof"] }] } : null;
  const brief = b || BRIEFS[briefId];
  [p, lv] = levels(p, brief, lang);
  const marks = { d: 0, w: 0 };
  const win = typeNamed(p, "window", "type.window.120x150");
  let ext, top;
  const schedules = {}, roofOn = (lvl, walls) => { const ev = evaluate(p); const edges = M.roofFromWalls(p, ev, { wallIds: walls, overhang: 50, slope: 30 }); [p] = M.addRoof(p, { type: typeNamed(p, "roof", "type.roof.timber20"), edges, level: lvl }); };
  const door90 = typeNamed(p, "door", "type.door.90x210");
  if (briefId === "18-1" || briefId === "18-4") {
    [p, ext] = M.duplicateType(p, typeNamed(p, "wall", "type.wall.brick19plaster"), briefId === "18-1" ? "B1-DIS" : "P4-EXT");
    const four = briefId === "18-4";
    let r = storey(p, { lv: lv[0], up: lv[1], W: 1000, D: 800, ext, doorType: door90, windowType: win, marks,
      inner: [[[600, 0], [600, 800]], [[600, 400], [1000, 400]], ...(four ? [[[0, 400], [600, 400]]] : [])],
      rooms: [[300, four ? 200 : 400, "01", nm(lang, "Salon", "Living room")], [800, 600, "02", nm(lang, "Yatak odası", "Bedroom")], [800, 200, "03", nm(lang, "Banyo", "Bathroom")], ...(four ? [[300, 600, "04", nm(lang, "Çalışma odası", "Study")]] : [])],
      doors: [["south", 700], [0, 600], [0, 200]], windows: [["west", 400], ["north", 800], ["east", 600]] });
    p = r.p; save();
    roofOn(lv[1], r.outer); top = r.outer;
  } else if (briefId === "18-2") {
    [p, ext] = M.duplicateType(p, typeNamed(p, "wall", "type.wall.brick19plaster"), "B2-DIS");
    const inner = [[[600, 0], [600, 800]], [[600, 400], [1000, 400]]];
    let r = storey(p, { lv: lv[0], up: lv[1], W: 1000, D: 800, ext, doorType: door90, windowType: win, marks, inner,
      rooms: [[300, 400, "001", nm(lang, "Salon", "Living room")], [800, 600, "002", nm(lang, "Mutfak", "Kitchen")], [800, 200, "003", "WC"]],
      doors: [["south", 700], [0, 600], [0, 200]], windows: [["west", 400], ["north", 800], ["east", 600]] });
    p = r.p; save();
    r = storey(p, { lv: lv[1], up: lv[2], W: 1000, D: 800, ext, doorType: door90, windowType: win, marks, inner,
      rooms: [[300, 400, "101", nm(lang, "Yatak odası 1", "Bedroom 1")], [800, 600, "102", nm(lang, "Yatak odası 2", "Bedroom 2")], [800, 200, "103", nm(lang, "Banyo", "Bathroom")]],
      doors: [[0, 600], [0, 200]], windows: [["west", 400], ["north", 800], ["east", 600]] });
    p = r.p;
    let s; [p, s] = M.addStair(p, { a: [100, 150], b: [100, 700], level: lv[0], values: { width: 100 } }); [p] = M.addRailing(p, { host: s });
    roofOn(lv[2], r.outer); save();
  } else if (briefId === "18-3") {
    [p, ext] = M.duplicateType(p, typeNamed(p, "wall", "type.wall.brick19plaster"), "B3-DIS");
    let d1, d2; [p, d1] = M.duplicateType(p, door90, "B3-D90"); [p, d2] = M.duplicateType(p, typeNamed(p, "door", "type.door.80x210"), "B3-D80");
    p = M.setTypeParam(p, d1, "fireRating", "FR-1"); p = M.setTypeParam(p, d1, "accessible", true); p = M.setTypeParam(p, d2, "fireRating", "FR-2");
    const inner = [[[500, 0], [500, 1200]], [[1000, 0], [1000, 1200]], [[1500, 0], [1500, 1200]]];
    const names = [[nm(lang, "Giriş holü", "Entrance hall"), nm(lang, "Ofis", "Office"), nm(lang, "Ofis", "Office"), nm(lang, "Arşiv", "Archive")],
      [nm(lang, "Ofis", "Office"), nm(lang, "Ofis", "Office"), nm(lang, "Ofis", "Office"), nm(lang, "Çay ocağı", "Kitchenette")],
      [nm(lang, "Toplantı odası", "Meeting room"), nm(lang, "Ofis", "Office"), nm(lang, "Ofis", "Office"), nm(lang, "Depo", "Store")]];
    let r;
    for (let i = 0; i < 3; i++) {
      r = storey(p, { lv: lv[i], up: lv[i + 1], W: 2000, D: 1200, ext, doorType: d2, windowType: win, marks, inner,
        rooms: [0, 1, 2, 3].map(k => [250 + 500 * k, 600, i + "0" + (k + 1), names[i][k]]),
        doors: [...(i === 0 ? [["south", 1750, d1], ["north", 1750, d1]] : []), [0, 300], [0, 900], [1, 300], [2, 300]],
        windows: [["south", 300], ["south", 750], ["south", 1250], ["south", 1700], ["north", 1250], ["north", 750]] });
      p = r.p;
      if (i < 2) { let s; [p, s] = M.addStair(p, { a: [150, 100], b: [150, 750], level: lv[i], values: { width: 120 } }); [p] = M.addRailing(p, { host: s }); }
      save();
    }
    roofOn(lv[3], r.outer);
  }
  // schedules
  const want = BRIEFS[briefId].schedules;
  for (const w of want) { let id; [p, id] = SC.addSchedule(p, { category: w.category, fields: w.fields, lang }); schedules[w.category] = id; }
  // project information (the brief's own made-up values: no real person, place or firm)
  p = X.INFO.setInfo(p, { projectNumber: briefId === "18-4" ? "P4-001" : brief.projectNumber, clientName: nm(lang, "Örnek İşveren", "Example Client"), projectAddress: nm(lang, "Ders 18 arsası", "Lesson 18 plot"),
    ...(briefId === "18-3" ? { projectStatus: nm(lang, "Ön proje", "Concept"), buildingName: nm(lang, "B3 Ofis", "B3 Office") } : {}) });
  // sheets
  let tb; [p, tb] = SM.titleblockType(p, "type.tb.A3");
  let secId; [p, secId] = VM.addSection(p, { a: [300, -200], b: [300, 1400], lang });
  const sec = () => secId;
  const elev = VM.views(p).find(v => v.kind === "elevation").id;
  const people = { drawnBy: "P1", checkedBy: "P2", issueDate: "2027-01-15" };
  let sh;
  if (briefId === "18-1") [p, sh] = sheetsOf(p, [["A101", "Zemin kat planı", "Ground floor plan", [{ view: planOf(p, lv[0]) }]], ["A102", "Kesit", "Section", [{ view: sec() }]]], tb, lang, { drawnBy: "P1" });
  else if (briefId === "18-4") [p, sh] = sheetsOf(p, [["S1", "Plan", "Plan", [{ view: planOf(p, lv[0]) }]], ["S2", "Kesit", "Section", [{ view: sec() }]], ["S3", "Görünüş", "Elevation", [{ view: elev }]]], tb, lang, { drawnBy: "P1" });
  else if (briefId === "18-2") [p, sh] = sheetsOf(p, [["A101", "Zemin kat planı", "Ground floor plan", [{ view: planOf(p, lv[0]) }, { schedule: schedules.room }]], ["A102", "1. kat planı", "First floor plan", [{ view: planOf(p, lv[1]) }]],
    ["A201", "Kesit", "Section", [{ view: sec() }]], ["A202", "Görünüş", "Elevation", [{ view: elev }]]], tb, lang, { drawnBy: "P1", checkedBy: "P2" });
  else [p, sh] = sheetsOf(p, [["A001", "Kapak ve pafta listesi", "Cover and sheet list", [{ schedule: schedules.sheet }]], ["A101", "Zemin kat planı", "Ground floor plan", [{ view: planOf(p, lv[0]) }]],
    ["A102", "1. kat planı", "First floor plan", [{ view: planOf(p, lv[1]) }, { schedule: schedules.room }]], ["A103", "2. kat planı", "Second floor plan", [{ view: planOf(p, lv[2]) }]],
    ["A201", "Kesit", "Section", [{ view: sec() }]], ["A301", "Görünüş", "Elevation", [{ view: elev }]]], tb, lang, people);
  // revisions, clouds, the journal
  const r0 = p.revisions[0].id, plan0 = planOf(p, lv[0]), cloud = (rev) => { [p] = RV.addCloud(p, { view: plan0, loops: [[[100, 100], [300, 100], [300, 300], [100, 300]]], revision: rev }); };
  p = RV.setRevision(p, r0, { description: nm(lang, "İlk teslim", "First issue"), date: "2027-01-10" });
  if (briefId === "18-2" || briefId === "18-3") { cloud(r0); p = RV.setRevision(p, r0, { issued: true }); }
  if (briefId === "18-2") { let r1; [p, r1] = RV.addRevision(p, { description: nm(lang, "Mutfak büyüdü", "Kitchen enlarged"), date: "2027-01-20" }); }
  if (briefId === "18-3") {
    let r1, r2; [p, r1] = RV.addRevision(p, { description: nm(lang, "Merdiven genişledi", "Stair widened"), date: "2027-01-20" }); p = RV.setRevision(p, r1, { issued: true });
    [p, r2] = RV.addRevision(p, { description: nm(lang, "Toplantı odası", "Meeting room"), date: "2027-01-25" }); cloud(r2);
  }
  const move = (s, to, date) => { p = ST.moveSheet(p, sh[s], to, { date, note: nm(lang, "İşveren için", "For the client") }); };
  if (briefId === "18-2") move("A101", "shared", "2027-01-12");
  if (briefId === "18-3") { move("A101", "shared", "2027-01-12"); move("A101", "published", "2027-01-14"); move("A102", "shared", "2027-01-14"); }
  if (briefId === "18-4") move("S1", "shared", "2027-01-12");
  return { p, ev: evaluate(p), saves, sheets: Object.values(sh), schedules, lv };
}

// (a small stand-in for the page portfolio/html.js makes: the tool's generator mark and one project's section)
export const PORTFOLIO = "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"generator\" content=\"bim.compu.tr portfolio\"><title>Portfolio</title><style>body{font:16px system-ui}</style></head>\n<body><h1>Capstone</h1><p>Made in a teaching tool that runs in the browser.</p><section class=\"project\" id=\"p1\"><h2>1. Capstone</h2></section></body></html>\n";
export async function deliverables(ref, lang = "en") {
  const { p, ev } = ref, files = [{ name: "project.json", text: toJSON(p) }, { name: "project.ifc", text: ifc(p, ev, { date: D0, lang }) }];
  files.push({ name: "sheets.pdf", bytes: await EX.sheetsPdfFile(p, ev, ref.sheets, { lang, date: D0 }) });
  for (const [c, id] of Object.entries(ref.schedules)) files.push({ name: c + ".txt", text: SC.toText(SC.rows(p, ev, id, { lang }), { delimiter: "\t", qualifier: '"' }) });
  ref.saves.forEach((s, i) => files.push({ name: `save-${i + 1}.json`, text: s }));
  files.push({ name: "portfolio.html", text: PORTFOLIO });
  return files;
}
