// node bim/tests/lesson-capstone.test.mjs: the capstone (bim/lessons/15-capstone) built through the kernel with the
// calls lessons 01-03, 11 and 13 make: two levels, four walls, a floor, a ceiling, a table and a box, a gable roof
// with the two gable walls attached, two doors of two duplicated types numbered D-01 and D-02 (the south and the north wall), a window, a door schedule. The
// tool's own IFC4 export and the schedule's text (as Export TXT writes it) pass the capstone's checker
// (checks-p2b.js, MIRROR_15) with no error and no warning, and so do the lesson's fixtures. The sheet PDF part waits
// for the tool's sheets (P2b engineer A): its fixture is checked in lesson-p2b-checks.test.mjs.
// WRITE_FIXTURES=1 node bim/tests/lesson-capstone.test.mjs writes the IFC and TXT fixtures from this model.
import { readFileSync, writeFileSync } from "node:fs";
import { test, done, assert, M, evaluate, typeNamed } from "./lib.mjs";
const { ifc } = await import("../public/app/ifc.js");
const SC = await import("../public/app/schedule.js");
const C = await import("../public/app/check/checks-p2b.js");
const here = (p) => new URL(p, import.meta.url);
const expect = JSON.parse(readFileSync(here("../lessons/15-capstone/expect.json"), "utf8"));

function capstone(lang = "en") {
  let p = M.createProject({ name: "L15 Capstone", guid: "lesson-15", date: new Date(0) });
  const [l0, l1] = M.levels(p).map(l => l.id), wt = typeNamed(p, "wall", "type.wall.brick19plaster");
  const loop = [[0, 0], [0, 600], [800, 600], [800, 0]], walls = [];
  for (let i = 0; i < 4; i++) { let id; [p, id] = M.addWall(p, { type: wt, a: loop[i], b: loop[(i + 1) % 4], level: l0, values: { topConstraint: l1 } }); walls.push(id); }
  const at = (x0, y0, x1, y1) => walls.find(w => { const g = M.element(p, w).geom; return (g.a[0] === x0 && g.a[1] === y0 && g.b[0] === x1 && g.b[1] === y1) || (g.b[0] === x0 && g.b[1] === y0 && g.a[0] === x1 && g.a[1] === y1); });
  const south = at(0, 0, 800, 0), north = at(0, 600, 800, 600), east = at(800, 0, 800, 600), west = at(0, 0, 0, 600);
  let ev = evaluate(p), id;
  [p] = M.addFloor(p, { loop: M.roofFromWalls(p, ev, { wallIds: walls }).map(e => e.a), level: l0 });
  // the ceiling (lesson 02 §5)
  ev = evaluate(p);
  [p] = M.addCeiling(p, { type: typeNamed(p, "ceiling", "type.ceiling.suspended2"), loop: M.autoCeilingLoop(p, ev, { level: l0, point: [200, 300] }), level: l0 });
  // a table on the ground floor, a box upstairs (lesson 02 §6)
  p = M.loadFamily(p, "component.table")[0]; [p] = M.addComponent(p, { type: typeNamed(p, "component", "type.table.160x80"), at: [300, 300], level: l0 });
  p = M.loadFamily(p, "component.box")[0]; [p] = M.addComponent(p, { type: typeNamed(p, "component", "type.box.60x60"), at: [200, 200], level: l1 });
  // two door types and two doors (lessons 01, 13), numbered in the tags' Mark (lesson 11)
  let d90, d80, a, b;
  [p, d90] = M.duplicateType(p, typeNamed(p, "door", "type.door.90x210"), "L15-D90");
  [p, d80] = M.duplicateType(p, typeNamed(p, "door", "type.door.80x210"), "L15-D80");
  [p, a] = M.addDoor(p, { type: d90, host: south, t: 400 });
  [p, b] = M.addDoor(p, { type: d80, host: north, t: 200 });
  // a window in the east wall (lesson 01; not checked)
  [p] = M.addWindow(p, { type: typeNamed(p, "window", "type.window.120x150"), host: east, t: 300 });
  p = M.setParam(p, a, "mark", "D-01"); p = M.setParam(p, b, "mark", "D-02");
  // the gable roof, its gable walls attached (lesson 03 §2-4)
  ev = evaluate(p);
  const edges = M.roofFromWalls(p, ev, { wallIds: walls, overhang: 50, slope: 30 }), v = ev.values(walls[0]);
  let r; [p, r] = M.addRoof(p, { type: typeNamed(p, "roof", "type.roof.timber20"), edges, level: v.topConstraint, values: { baseOffset: v.topOffset, slope: 30 } });
  const edge = (x, y) => M.element(p, r).geom.edges.findIndex(e => Math.abs(e.a[0] - x) < 1e-6 && Math.abs(e.a[1] - y) < 1e-6);
  p = M.setRoofEdge(p, r, edge(811.5, -11.5), { definesSlope: false }); p = M.setRoofEdge(p, r, edge(-11.5, 611.5), { definesSlope: false });
  p = M.attach(p, east, "top", r); p = M.attach(p, west, "top", r);
  // the door schedule (lesson 13): Mark and Family and type, itemized, sorted by Mark
  let ds; [p, ds] = SC.addSchedule(p, { category: "door", name: "L15 Doors", fields: ["mark", "familyType"], lang }); p = SC.setSchedule(p, ds, { sort: [{ key: "mark" }] });
  return { p, ds, l0, l1, roof: r };
}
const issuesFree = (p) => { const ev = evaluate(p); return p.elements.filter(e => ev.issuesOf(e.id).length).map(e => e.category + " " + ev.issuesOf(e.id).map(i => i.key).join(",")); };

for (const lang of ["en", "tr"]) test("the capstone's model passes its checker (" + lang + ")", () => {
  const { p, ds } = capstone(lang), ev = evaluate(p);
  assert.deepEqual(issuesFree(p), [], "no issues in the model");
  const ifcText = ifc(p, ev, { date: new Date(0), lang });
  const ri = C.checkLessonP2b(ifcText, expect);
  assert.ok(ri.ok, C.report(ri, "en")); assert.deepEqual(ri.results.filter(x => !x.ok).map(x => x.id), [], C.report(ri, "en"));
  const txt = SC.toText(SC.rows(p, ev, ds, { lang }), { delimiter: "\t", qualifier: '"' });
  const rs = C.checkLessonP2b(txt, expect);
  assert.ok(rs.ok, C.report(rs, "en") + "\n" + txt); assert.deepEqual(rs.results.filter(x => !x.ok).map(x => x.id), [], C.report(rs, "en"));
  if (process.env.WRITE_FIXTURES && lang === "en") {
    writeFileSync(here("../lessons/15-capstone/fixtures/mirror-15-pass.ifc"), ifcText);
    writeFileSync(here("../lessons/15-capstone/fixtures/mirror-15-doors-pass.txt"), txt);
  }
});

test("the capstone's fixtures pass and are the tool's own export of this model", () => {
  const { p, ds } = capstone("en"), ev = evaluate(p);
  assert.equal(readFileSync(here("../lessons/15-capstone/fixtures/mirror-15-pass.ifc"), "utf8"), ifc(p, ev, { date: new Date(0), lang: "en" }), "the IFC fixture is this model's export (WRITE_FIXTURES=1 to refresh)");
  assert.equal(readFileSync(here("../lessons/15-capstone/fixtures/mirror-15-doors-pass.txt"), "utf8"), SC.toText(SC.rows(p, ev, ds, { lang: "en" }), { delimiter: "\t", qualifier: '"' }));
});

test("the capstone: the model before the attach step, or with a door unnumbered, fails", () => {
  const { p, ds } = capstone("en");
  const loose = p.elements.filter(e => e.category === "wall" && evaluate(p).values(e.id).topAttached).reduce((q, e) => M.detach(q, e.id, "top"), p);
  const r = C.checkLessonP2b(ifc(loose, evaluate(loose), { date: new Date(0) }), expect);
  assert.ok(!r.ok && r.results.some(x => x.id === "attached" && !x.ok));
  const d = p.elements.find(e => e.category === "door" && evaluate(p).values(e.id).mark === "D-02");
  const q = M.setParam(p, d.id, "mark", ""), t = SC.toText(SC.rows(q, evaluate(q), ds, { lang: "en" }), { delimiter: "\t", qualifier: '"' });
  assert.ok(!C.checkLessonP2b(t, expect).ok);
});

done("lesson-capstone.test.mjs");
