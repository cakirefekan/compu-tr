// node bim/tests/lesson-p2a-b-tool.test.mjs: the tool's own schedule exports of lessons 11 and 13 pass their mirror
// tasks' checker (bim/public/app/check/checks-p2a-b.js checkScheduleLesson), in both languages: the lesson models are
// built with the kernel as the tutorials build them (11: door marks and room numbers typed into tags; 13: four types,
// a filter, a sort, itemize off, marks typed into schedule cells), the schedules computed with schedule.js rows and
// written with toText as the panel's Export TXT writes them. (Facts review P2: no test ran the tool's TXT through the
// checker.)
import { test, done, assert, M, evaluate, house, typeNamed } from "./lib.mjs";
const SC = await import("../public/app/schedule.js");
const A = await import("../public/app/annot/model.js");
const CH = await import("../public/app/check/checks-p2a-b.js");
const VM = M.VM;
const errors = (r) => r.results.filter(x => !x.ok && x.level !== "warning").map(x => JSON.stringify(x));
const txt = (p, s, lang) => SC.toText(SC.rows(p, evaluate(p), s, { lang }), { delimiter: "\t", qualifier: '"' });

function lesson13(lang) {
  let { p, l0, l1, walls } = house({ type: "type.wall.brick19plaster", w: 1000, d: 600 });
  const up = []; for (const [a, b] of [[[0, 0], [1000, 0]], [[1000, 0], [1000, 600]], [[1000, 600], [0, 600]], [[0, 600], [0, 0]]]) { let id; [p, id] = M.addWall(p, { a, b, level: l1 }); up.push(id); }
  let d80, d90, w120, w60;
  [p, d80] = M.duplicateType(p, typeNamed(p, "door", "type.door.80x210"), "L13-D80");
  [p, d90] = M.duplicateType(p, typeNamed(p, "door", "type.door.90x210"), "L13-D90");
  [p, w120] = M.duplicateType(p, typeNamed(p, "window", "type.window.120x150"), "L13-W120");
  [p, w60] = M.duplicateType(p, typeNamed(p, "window", "type.window.60x60"), "L13-W60");
  const door = (type, host, t) => { [p] = M.addDoor(p, { type, host, t }); };
  door(d80, walls[0], 200); door(d80, walls[0], 400); door(d90, walls[0], 700); door(d90, walls[2], 300); door(d90, walls[2], 700);
  door(d80, up[0], 300); door(d90, up[0], 700);
  for (const [ty, t] of [[w120, 150], [w120, 450]]) [p] = M.addWindow(p, { type: ty, host: walls[3], t });
  for (const [ty, t] of [[w60, 150], [w60, 450]]) [p] = M.addWindow(p, { type: ty, host: walls[1], t });
  let ds, ws;
  [p, ds] = SC.addSchedule(p, { category: "door", name: "L13 Doors", fields: ["familyType", "width", "count", "level"], lang });
  const ev0 = evaluate(p), lv = SC.rows(p, ev0, ds, { lang }).rows.find(r => r.kind === "item" && Object.values(ev0.values(r.ids[0]) || {}).includes(l0));
  const levelText = lv.cells[3].text;
  p = SC.setSchedule(p, ds, { filters: [{ key: "level", op: "eq", value: levelText }], sort: [{ key: "familyType" }], itemize: false });
  [p, ws] = SC.addSchedule(p, { category: "window", name: "L13 Windows", fields: ["mark", "familyType"], lang });
  p = SC.setSchedule(p, ws, { sort: [{ key: "mark" }] });
  const marks = ["W-01", "W-02", "W-03", "W-04"];
  // (the cell that reads 1 becomes W-01, and so on: the rows sort again after each edit)
  for (let i = 0; i < 4; i++) { const R = SC.rows(p, evaluate(p), ws, { lang }), row = R.rows.find(r => r.kind === "item" && r.cells[0].text === String(i + 1)); p = SC.setCell(p, evaluate(p), ws, row.ids, "mark", marks[i]); }
  return { p, ds, ws };
}
for (const lang of ["tr", "en"]) {
  test("lesson 13 (" + lang + "): the tool's door and window schedules pass the checker", () => {
    const { p, ds, ws } = lesson13(lang), E = CH.MIRRORS_P2A_B["13-schedules"];
    for (const [s, file] of [[ds, "doors"], [ws, "windows"]]) {
      const text = txt(p, s, lang), r = CH.checkScheduleLesson(text, E);
      assert.equal(r.facts.file, file, "the checker knows the file");
      assert.deepEqual(errors(r), [], file + ":\n" + text);
      assert.ok(r.ok, file + " passes");
    }
  });
  test("lesson 11 (" + lang + "): door marks and room numbers typed into tags, scheduled, pass the checker", () => {
    let { p, l0, walls } = house({ type: "type.wall.brick19plaster", w: 1000, d: 600 }), iw;
    const plan = VM.views(p).find(v => v.kind === "plan" && v.level === l0 && !v.primary).id;
    [p, iw] = M.addWall(p, { a: [600, 0], b: [600, 600], level: l0 });
    const dt = typeNamed(p, "door", "type.door.90x210"), doors = [];
    for (const [host, t] of [[walls[0], 300], [iw, 300], [walls[0], 800]]) { let id; [p, id] = M.addDoor(p, { type: dt, host, t }); doors.push(id); }
    let r1, r2;
    [p, r1] = M.addRoom(p, { point: [300, 300], level: l0, values: { name: lang === "tr" ? "Ofis" : "Office" } });
    [p, r2] = M.addRoom(p, { point: [800, 300], level: l0, values: { name: lang === "tr" ? "Depo" : "Store" } });
    const tag = (host) => { let id; [p, id] = A.addTag(p, evaluate(p), { view: plan, host }); return id; };
    doors.forEach((d, i) => { const t = tag(d); p = A.setTagValue(p, evaluate(p), t, "mark", "D-0" + (i + 1)); });
    for (const [r, n] of [[r1, "101"], [r2, "102"]]) { let t; [p, t] = A.tagRoom(p, evaluate(p), { view: plan, point: M.element(p, r).geom.point }); p = A.setTagValue(p, evaluate(p), t, "number", n); }
    assert.deepEqual(doors.map(d => M.element(p, d).values.mark), ["D-01", "D-02", "D-03"], "the tags wrote the doors' marks");
    let ds, rs;
    [p, ds] = SC.addSchedule(p, { category: "door", fields: ["mark"], lang }); p = SC.setSchedule(p, ds, { sort: [{ key: "mark" }] });
    [p, rs] = SC.addSchedule(p, { category: "room", fields: ["number", "name"], lang }); p = SC.setSchedule(p, rs, { sort: [{ key: "number" }] });
    const E = CH.MIRRORS_P2A_B["11-text-tags"];
    for (const [s, file] of [[ds, "doors"], [rs, "rooms"]]) {
      const text = txt(p, s, lang), r = CH.checkScheduleLesson(text, E);
      assert.equal(r.facts.file, file); assert.deepEqual(errors(r), [], file + ":\n" + text); assert.ok(r.ok, file + " passes");
    }
  });
}
done("lesson-p2a-b-tool.test.mjs");
