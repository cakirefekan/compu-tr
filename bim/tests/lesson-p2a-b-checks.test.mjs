// node bim/tests/lesson-p2a-b-checks.test.mjs: the task checks of lessons 11, 12 and 13
// (bim/public/app/check/checks-p2a-b.js).
// - each lesson's check.mjs uses the checker's TASK_1n (the lessons have no expect.json any more);
// - the delimited-text reader finds the delimiter and the text qualifier, and reads numbers with units and either
//   decimal separator;
// - each hand-written passing fixture passes with no warning, and variants derived from it fail on the check they
//   break (or warn where the export's format, not the student, is the cause), with both languages in every message;
// - lesson 12: the tutorial's final walls, built with the P1 kernel and exported by the tool's own IFC writer, pass;
// - the check page's entries for these lessons, and the brand rule for checks-p2a-b.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readDelimited, number, checkSchedule, whichFile, checkScheduleLesson, checkTask12, wallLines, checkLessonP2aB,
  TASK_11, TASK_12, TASK_13, TASKS_P2A_B, LESSONS_P2A_B, report } from "../public/app/check/checks-p2a-b.js";
import { readStep } from "../public/app/check/ifccheck.js";
import { test, done, M, evaluate, typeNamed } from "./lib.mjs";
import { names } from "./brand-words.mjs";
const { ifc } = await import("../public/app/ifc.js");

const here = (p) => new URL(p, import.meta.url);
const fx = (lesson, name) => readFileSync(here(`../lessons/${lesson}/fixtures/${name}`), "utf8");
const errors = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
const warnings = (r) => r.results.filter(x => !x.ok && x.severity === "warning").map(x => x.id);
const msg = (r, id) => r.results.find(x => x.id === id)?.msg;
const sub = (text, a, b) => { assert.ok(text.includes(a), "fixture has " + a); return text.split(a).join(b); };
const both = (r) => { for (const x of r.results) { assert.ok(x.msg.tr && x.msg.en, x.id + " has both languages"); assert.notEqual(x.msg.tr, x.msg.en, x.id + " is translated"); } };
const clean = (r, what) => { assert.deepEqual(errors(r), [], what + "\n" + report(r, "en")); assert.deepEqual(warnings(r), [], what + "\n" + report(r, "en")); assert.ok(r.ok); both(r); };

const F = {
  d11: fx("11-text-tags", "task-11-doors-pass.txt"), r11: fx("11-text-tags", "task-11-rooms-pass.txt"),
  i12: fx("12-dimensions-details", "task-12-pass.ifc"),
  d13: fx("13-schedules", "task-13-doors-pass.txt"), w13: fx("13-schedules", "task-13-windows-pass.txt"),
};
const E11 = TASK_11, E13 = TASK_13;

test("check.mjs uses TASK_1n", () => {
  for (const lesson of Object.keys(TASKS_P2A_B)) assert.ok(readFileSync(here(`../lessons/${lesson}/check.mjs`), "utf8").includes(`const expect = TASKS_P2A_B["${lesson}"];`), lesson);
  assert.deepEqual(Object.keys(TASKS_P2A_B), ["11-text-tags", "12-dimensions-details", "13-schedules"]);
});

test("readDelimited finds the delimiter and the qualifier", () => {
  const rows = [["Mark", "Family and Type"], ["W-01", "Window: L13-W120"], ["W 02", "a, b; c"]];
  const write = (d, q) => rows.map(r => r.map(c => q + c.split(q).join(q + q) + q).join(d)).join("\r\n");
  for (const d of ["\t", ";", ","]) for (const q of ['"', "'"]) {
    const r = readDelimited(write(d, q));
    assert.equal(r.delimiter, d, JSON.stringify([d, q])); assert.equal(r.qualifier, q); assert.deepEqual(r.rows, rows);
  }
  // no qualifier: tab
  let r = readDelimited("Mark\tWidth\nD-01\t80\nD-02\t90\n"); assert.equal(r.delimiter, "\t"); assert.equal(r.qualifier, ""); assert.deepEqual(r.rows[2], ["D-02", "90"]);
  // space-delimited with quotes: a run of spaces is one delimiter, quoted spaces stay
  r = readDelimited('"Mark" "Family and Type"\n"W-01"  "Window: L13-W120"\n'); assert.equal(r.delimiter, " "); assert.deepEqual(r.rows[1], ["W-01", "Window: L13-W120"]);
  // a byte order mark and blank lines are dropped; a doubled qualifier is one quote
  r = readDelimited('\uFEFF"A"\t"B"\n\n"x ""y"""\t"2"\n'); assert.deepEqual(r.rows, [["A", "B"], ['x "y"', "2"]]);
});

test("number reads units and both decimal separators", () => {
  assert.equal(number("800"), 800); assert.equal(number("0,9"), 0.9); assert.equal(number("0.9 m"), 0.9);
  assert.equal(number("1 400 mm"), 1400); assert.equal(number("2.5 m²"), 2.5); assert.equal(number("1.234,5"), 1234.5);
  assert.equal(number("1,234.5"), 1234.5); assert.equal(number("90 cm"), 90); assert.equal(number("abc"), null); assert.equal(number(""), null);
});

test("the passing fixtures pass", () => {
  clean(checkScheduleLesson(F.d11, E11), "11 doors"); clean(checkScheduleLesson(F.r11, E11), "11 rooms");
  clean(checkTask12(F.i12), "12"); clean(checkScheduleLesson(F.d13, E13), "13 doors"); clean(checkScheduleLesson(F.w13, E13), "13 windows");
  assert.equal(whichFile(F.d11, E11).file, "doors"); assert.equal(whichFile(F.r11, E11).file, "rooms");
  assert.equal(whichFile(F.d13, E13).file, "doors"); assert.equal(whichFile(F.w13, E13).file, "windows");
  for (const [lesson, text] of [["11-text-tags", F.d11], ["12-dimensions-details", F.i12], ["13-schedules", F.w13]])
    assert.ok(checkLessonP2aB(text, TASKS_P2A_B[lesson]).ok, lesson + " via checkLessonP2aB");
  assert.throws(() => checkLessonP2aB(F.d11, { lesson: "99-none" }));
});

// ---------- lesson 11 ----------
test("11: variants fail where they should", () => {
  // a door number not typed into its tag
  let r = checkScheduleLesson(sub(F.d11, '"D-03"', '"3"'), E11);
  assert.ok(errors(r).includes("rows")); assert.match(msg(r, "rows").en, /Not found: D-03/); assert.match(msg(r, "rows").en, /Extra: 3/); assert.match(msg(r, "rows").tr, /etiketlerinde/);
  // a door drawn twice
  r = checkScheduleLesson(F.d11 + '"D-03"\n', E11); assert.ok(errors(r).includes("rows")); assert.match(msg(r, "rows").en, /4 row\(s\), 3 expected/);
  // room names swapped
  r = checkScheduleLesson(sub(sub(sub(F.r11, '"Office"', '"X"'), '"Store"', '"Office"'), '"X"', '"Store"'), E11);
  assert.ok(errors(r).includes("values")); assert.match(msg(r, "values").en, /row 101, Name is "Store"/);
  // Turkish names pass; a room number not changed fails
  clean(checkScheduleLesson(sub(sub(F.r11, '"Office"', '"Ofis"'), '"Store"', '"Depo"'), E11), "Turkish names");
  r = checkScheduleLesson(sub(F.r11, '"102"', '"2"'), E11); assert.ok(errors(r).includes("rows"));
  // the Name field not added
  r = checkScheduleLesson('"Number"\n"101"\n"102"\n', E11); assert.equal(whichFile('"Number"\n"101"\n"102"\n', E11).file, "rooms"); assert.ok(errors(r).includes("columns")); assert.match(msg(r, "columns").en, /Name/);
  // headings in another language: found by their values, a warning
  r = checkScheduleLesson(sub(sub(F.r11, '"Number"', '"Nummer"'), '"Name"', '"Bezeichnung"'), E11);
  assert.deepEqual(errors(r), [], report(r, "en")); assert.ok(warnings(r).includes("headings"));
  // not a schedule at all
  r = checkScheduleLesson("just one line", E11); assert.ok(errors(r).includes("read")); assert.equal(r.ok, false);
});

// ---------- lesson 13 ----------
test("13: variants fail where they should", () => {
  // itemized: five rows, each Count 1
  const itemized = '"Family and Type"\t"Width"\t"Count"\n' + ["D80", "D80", "D90", "D90", "D90"].map(t => `"Door: L13-${t}"\t"${t.slice(1)}0"\t"1"`).join("\n");
  let r = checkScheduleLesson(itemized, E13); assert.ok(errors(r).includes("rows")); assert.match(msg(r, "rows").en, /Itemize every instance off/);
  // the filter missing: counts 3 and 4
  r = checkScheduleLesson(sub(sub(F.d13, '"2"\t"Ground"', '"3"\t"Ground"'), '"3"\t"Ground"\n"Door: L13-D90"', '"3"\t"Ground"\n"Door: L13-D90"').replace('"900"\t"3"', '"900"\t"4"'), E13);
  assert.ok(errors(r).includes("values")); assert.match(msg(r, "values").en, /filter may be missing/); assert.match(msg(r, "values").tr, /süzgeç/);
  // descending order
  const lines = F.d13.trim().split("\n"), desc = [lines[0], lines[1], lines[3], lines[2]].join("\n");
  r = checkScheduleLesson(desc, E13); assert.ok(errors(r).includes("order")); assert.match(msg(r, "order").en, /ascending/);
  // widths in metres with a decimal comma, comma-delimited CSV: still right
  clean(checkScheduleLesson('"Family and Type","Width","Count"\n"Door: L13-D80","0,80","2"\n"Door: L13-D90","0,90","3"\n', E13), "CSV in metres");
  // a wrong width
  r = checkScheduleLesson(sub(F.d13, '"800"', '"850"'), E13); assert.ok(errors(r).includes("values")); assert.match(msg(r, "values").en, /Width is "850"/);
  // group headers and footers exported: skipped with a warning, still passing
  r = checkScheduleLesson(sub(sub(F.d13, '"Door: L13-D80"\t', '"Door: L13-D80"\n"Door: L13-D80"\t'), '"Door: L13-D90"\t', '"Door: L13-D90"\n"Door: L13-D90"\t'), E13);
  assert.deepEqual(errors(r), [], report(r, "en")); assert.ok(warnings(r).includes("skipped")); assert.ok(r.ok);
  // Turkish headings pass with no warning
  clean(checkScheduleLesson(sub(sub(sub(F.d13, '"Family and Type"', '"Aile ve tip"'), '"Width"', '"Genişlik"'), '"Count"', '"Adet"'), E13), "Turkish headings");
  // windows: marks given to the wrong types; marks not typed; not sorted
  r = checkScheduleLesson(sub(sub(sub(F.w13, '"W-02"\t"Window: L13-W120"', '"W-02"\t"Window: X"'), '"W-03"\t"Window: L13-W60"', '"W-03"\t"Window: L13-W120"'), '"Window: X"', '"Window: L13-W60"'), E13);
  assert.ok(errors(r).includes("values")); assert.match(msg(r, "values").en, /row W-02/);
  r = checkScheduleLesson(sub(F.w13, '"W-01"', '"1"'), E13); assert.ok(errors(r).includes("rows")); assert.match(msg(r, "rows").en, /cells/);
  const wl = F.w13.trim().split("\n");
  r = checkScheduleLesson([wl[0], wl[1], wl[3], wl[2], wl[4], wl[5]].join("\n"), E13); assert.ok(errors(r).includes("order"));
});

// ---------- lesson 12 ----------
const at = (text, i, x) => text.replace(new RegExp(`#${100 + 10 * i}=IFCCARTESIANPOINT\\(\\(\\d+\\.0,0\\.,0\\.\\)\\);`), `#${100 + 10 * i}=IFCCARTESIANPOINT((${x}.0,0.,0.));`);
test("12: wallLines reads axes and bodies", () => {
  const w = wallLines(readStep(F.i12));
  assert.equal(w.length, 6); assert.ok(w.every(x => x.from === "axis" && x.type.includes("L12-WALL")));
  assert.deepEqual(w.map(x => Math.round(x.line[0][0])), [0, 350, 700, 1050, 1400, 1500]);
  assert.deepEqual(w[0].line.map(p => p.map(Math.round)), [[0, 0], [0, 600]]);
  // without the axis representation the body's middle line gives the same positions (a warning)
  const noAxis = sub(F.i12, "#43=IFCPRODUCTDEFINITIONSHAPE($,$,(#36,#42));", "#43=IFCPRODUCTDEFINITIONSHAPE($,$,(#42));");
  const wb = wallLines(readStep(noAxis));
  assert.ok(wb.every(x => x.from === "body")); assert.deepEqual(wb.map(x => Math.round(x.line[0][0])), [0, 350, 700, 1050, 1400, 1500]);
  const r = checkTask12(noAxis); assert.deepEqual(errors(r), [], report(r, "en")); assert.ok(warnings(r).includes("axis"));
});
test("12: variants fail where they should", () => {
  // the sixth wall not locked: it stayed at 13 m while wall 5 moved to 14 m
  let r = checkTask12(at(F.i12, 5, 13000)); assert.ok(errors(r).length, report(r, "en"));
  // the value typed with wall 1 selected: everything 2 m to the left is the same model; a 12 m span is not
  r = checkTask12(at(at(at(at(F.i12, 1, 3000), 2, 6000), 3, 9000), 4, 12000).replace("((15000.0,0.,0.))", "((13000.0,0.,0.))"));
  assert.ok(errors(r).includes("span")); assert.match(msg(r, "span").en, /1200 cm, 1400 cm expected/);
  // EQ not clicked: 300, 300, 300, 500
  r = checkTask12(at(at(at(F.i12, 1, 3000), 2, 6000), 3, 9000)); assert.ok(errors(r).includes("equal")); assert.match(msg(r, "equal").en, /EQ/);
  assert.ok(!errors(r).includes("span"));
  // the lock lost: wall 6 at 1.2 m from wall 5
  r = checkTask12(at(F.i12, 5, 15200)); assert.ok(errors(r).includes("locked")); assert.match(msg(r, "locked").en, /120 cm/);
  // the type not renamed
  r = checkTask12(sub(F.i12, "L12-WALL", "Generic - 200mm")); assert.ok(errors(r).includes("walls")); assert.match(msg(r, "walls").en, /duplicate and name/);
  // a wall drawn twice
  r = checkTask12(F.i12.replace("#200=IFCRELDEFINESBYTYPE('0L12aaaaaaaaaaaaaaaa09',$,$,$,(#103,", "#160=IFCWALL('0L12aaaaaaaaaaaaaaaaW6',$,'x',$,$,#152,#43,'7',.STANDARD.);\n#200=IFCRELDEFINESBYTYPE('0L12aaaaaaaaaaaaaaaa09',$,$,$,(#160,#103,"));
  assert.ok(errors(r).includes("walls")); assert.match(msg(r, "walls").en, /twice/);
  // a wall at an angle
  r = checkTask12(sub(F.i12, "#151=IFCAXIS2PLACEMENT3D(#150,#32,#31);", "#151=IFCAXIS2PLACEMENT3D(#150,#32,#40b);\n#400=IFCDIRECTION((0.5,0.866,0.));").replace("#40b", "#400"));
  assert.ok(errors(r).includes("parallel"));
  // IFC2X3
  r = checkTask12(sub(F.i12, "FILE_SCHEMA(('IFC4'));", "FILE_SCHEMA(('IFC2X3'));")); assert.ok(errors(r).includes("schema"));
  // the same model in metres, mirrored (the short gap first): still right
  r = checkTask12(F.i12.replace("#3=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);", "#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);")
    .replace(/IFCCARTESIANPOINT\(\(([\d.]+),0\.(?:,0\.)?\)\)/g, (m0, x) => m0.replace(x, String(-Number(x) / 1000)))
    .replace("IFCRECTANGLEPROFILEDEF(.AREA.,$,#38,6000.,200.)", "IFCRECTANGLEPROFILEDEF(.AREA.,$,#38,6.,0.2)").replace("#41=IFCEXTRUDEDAREASOLID(#39,#40,#32,3000.);", "#41=IFCEXTRUDEDAREASOLID(#39,#40,#32,3.);"));
  assert.deepEqual(errors(r), [], report(r, "en"));
  // not IFC at all
  r = checkTask12("hello"); assert.equal(r.ok, false);
  both(checkTask12(at(F.i12, 5, 15200)));
});
test("12: the tutorial's walls, exported by the tool, pass", () => {
  let p = M.createProject({ name: "L12", guid: "g12", date: new Date(0) }), wt;
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, wt] = M.duplicateType(p, typeNamed(p, "wall", "type.wall.brick19plaster"), "L12-WALL");
  // where the dimensions of the tutorial put them (steps 2-4): 0, 350, 700, 1050, 1400, 1500
  for (const x of [0, 350, 700, 1050, 1400, 1500]) [p] = M.addWall(p, { type: wt, a: [x, 0], b: [x, 600], level: l0, values: { topConstraint: l1 } });
  const run = (q) => ifc(q, evaluate(q), { date: new Date(0), lang: "en" });
  const r = checkTask12(run(p)); assert.deepEqual(errors(r), [], report(r, "en"));
  // where they were drawn (step 1): equal bays and the 100 cm, but a 1200 cm span
  let q = M.createProject({ name: "L12", guid: "g12", date: new Date(0) });
  [q, wt] = M.duplicateType(q, typeNamed(q, "wall", "type.wall.brick19plaster"), "L12-WALL");
  for (const x of [0, 300, 600, 900, 1200, 1300]) [q] = M.addWall(q, { type: wt, a: [x, 0], b: [x, 600], level: l0, values: { topConstraint: l1 } });
  assert.deepEqual(errors(checkTask12(run(q))), ["span"]);
});

// ---------- the check page, the brand rule ----------
test("the check page's entries", () => {
  assert.deepEqual(LESSONS_P2A_B.map(l => l.id), Object.keys(TASKS_P2A_B));
  for (const l of LESSONS_P2A_B) { assert.equal(l.n, l.id.slice(0, 2)); assert.ok(l.name.tr && l.name.en && l.name.tr !== l.name.en); assert.match(l.accept, /^\.(ifc|txt)(,\.\w+)*$/); }
});
test("checks-p2a-b.js names no other program", () => {
  assert.ok(!(names(readFileSync(here("../public/app/check/checks-p2a-b.js"), "utf8")) || new RegExp(Buffer.from("c2tldGNodXB8dHJpbWJsZXxhcmNoaWNhZHxncmFwaGlzb2Z0", "base64").toString(), "i").test(readFileSync(here("../public/app/check/checks-p2a-b.js"), "utf8"))));
});
done("lesson-p2a-b-checks.test.mjs");
