// node bim/tests/lesson-b-checks.test.mjs: the IFC4 checks of lessons 05, 06 and 07 (bim/public/app/check/checks-b.js).
// - each lesson's expect.json holds the same values as the checker's MIRROR_0n;
// - each hand-written passing fixture passes, and variants derived from it fail on the check they break, with both
//   languages in every message;
// - the tutorial's model, built with the kernel and exported by the tool's own IFC writer, passes its lesson's check
//   (the tutorial and the mirror task ask for the same model);
// - questions (at least 4 per objective of the lesson, each tied to an objective and a source row), sources (every
//   Vendor link of the lesson listed in sources.md), front matter, and the brand rule for checks-b.js.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { checkMirror05, checkMirror06, checkMirror07, checkLessonB, MIRROR_05, MIRROR_06, MIRROR_07, report, modelB } from "../public/app/check/checks-b.js";
import { readStep } from "../public/app/check/ifccheck.js";
import { test, done, M, evaluate } from "./lib.mjs";
const { ifc } = await import("../public/app/ifc.js");

const here = (p) => new URL(p, import.meta.url);
const L = { "05-columns-edit": [checkMirror05, MIRROR_05, "05"], "06-stairs-ramps-railings": [checkMirror06, MIRROR_06, "06"], "07-rooms-materials": [checkMirror07, MIRROR_07, "07"] };
const fixture = (lesson) => readFileSync(here(`../lessons/${lesson}/fixtures/mirror-${L[lesson][2]}-pass.ifc`), "utf8");
const errors = (r) => r.results.filter(x => !x.ok && x.severity === "error").map(x => x.id);
const warnings = (r) => r.results.filter(x => !x.ok && x.severity === "warning").map(x => x.id);
const msg = (r, id) => r.results.find(x => x.id === id)?.msg;
const sub = (text, a, b) => { assert.ok(text.includes(a), "fixture has " + a); return text.split(a).join(b); };
const both = (r) => { for (const x of r.results) { assert.ok(x.msg.tr && x.msg.en, x.id + " has both languages"); assert.notEqual(x.msg.tr, x.msg.en, x.id + " is translated"); } };

test("expect.json equals MIRROR_0n", () => {
  for (const [lesson, [, want]] of Object.entries(L)) assert.deepEqual(JSON.parse(readFileSync(here(`../lessons/${lesson}/expect.json`), "utf8")), JSON.parse(JSON.stringify(want)), lesson);
});

test("the passing fixtures pass", () => {
  for (const [lesson, [check, want]] of Object.entries(L)) {
    const r = check(fixture(lesson));
    assert.deepEqual(errors(r), [], lesson + "\n" + report(r, "en"));
    assert.deepEqual(warnings(r), [], lesson + "\n" + report(r, "en"));
    assert.ok(r.ok); both(r);
    assert.deepEqual(errors(checkLessonB(fixture(lesson), want)), [], lesson + " via checkLessonB");
  }
});

// ---------- lesson 05 ----------
const F5 = fixture("05-columns-edit");
test("05: the model reads positions, turns, heights", () => {
  const m = modelB(readStep(F5));
  assert.equal(m.columns.length, 6);
  assert.deepEqual(m.columns[0].at.map(Math.round), [1000, 2000]);
  assert.equal(Math.round(m.columns[5].turn), 45);
  assert.equal(Math.round(m.columns[0].height), 300);
  assert.deepEqual(m.columns[0].materials, ["Concrete"]);
});
test("05: variants fail where they should", () => {
  // a column off its crossing (B/2 copied 1 m too far)
  let r = checkMirror05(sub(F5, "#85=IFCCARTESIANPOINT((15000.,26000.,0.));", "#85=IFCCARTESIANPOINT((16000.,26000.,0.));"));
  assert.ok(errors(r).includes("pattern"), report(r, "en")); assert.match(msg(r, "pattern").en, /500 and 600 cm/);
  // the type not renamed
  r = checkMirror05(sub(F5, "Rectangular Column:L05-COL", "Rectangular Column:450 x 450mm"));
  assert.ok(errors(r).includes("columns")); assert.match(msg(r, "columns").tr, /L05-COL/);
  // a seventh column (a copy made twice)
  r = checkMirror05(sub(F5, "#96=IFCCOLUMN(", "#99=IFCCOLUMN('0L05aaaaaaaaaaaaaaaa99',$,'x',$,$,#66,#46,'7',.COLUMN.);\n#96=IFCCOLUMN(").replace("(#91,#92,#93,#94,#95,#96),#30", "(#91,#92,#93,#94,#95,#96,#99),#30"));
  assert.ok(errors(r).includes("columns")); assert.match(msg(r, "columns").en, /made twice/);
  // the rotate step skipped: a warning, not an error
  r = checkMirror05(sub(F5, "#76=IFCAXIS2PLACEMENT3D(#86,#40,#51);", "#76=IFCAXIS2PLACEMENT3D(#86,#40,#50);"));
  assert.deepEqual(errors(r), []); assert.ok(warnings(r).includes("turn")); assert.match(msg(r, "turn").en, /skipped/);
  // a column one level short: a height warning; a 30 cm section: a size warning
  r = checkMirror05(sub(F5, "#44=IFCEXTRUDEDAREASOLID(#41,#6,#40,3000.);", "#44=IFCEXTRUDEDAREASOLID(#41,#6,#40,2700.);"));
  assert.ok(warnings(r).includes("height"));
  r = checkMirror05(sub(F5, "#41=IFCRECTANGLEPROFILEDEF(.AREA.,$,#42,400.,400.);", "#41=IFCRECTANGLEPROFILEDEF(.AREA.,$,#42,300.,300.);"));
  assert.ok(warnings(r).includes("size")); assert.deepEqual(errors(r), []);
  // a grid not renamed
  r = checkMirror05(sub(F5, "#104=IFCGRIDAXIS('A'", "#104=IFCGRIDAXIS('4'"));
  assert.ok(warnings(r).includes("grids")); assert.match(msg(r, "grids").en, /A/);
  // the same model in metres, and written with mapped items instead of a shared body
  r = checkMirror05(F5.replace("#3=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);", "#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);").replace(/\(\((\d+)\.,(\d+)\.,0\.\)\)/g, (_, x, y) => `((${x / 1000},${y / 1000},0.))`).replace("400.,400.);", "0.4,0.4);").replace("#40,3000.);", "#40,3.);"));
  assert.deepEqual(errors(r), [], report(r, "en"));
  r = checkMirror05(sub(F5, "#46=IFCPRODUCTDEFINITIONSHAPE($,$,(#45));", "#46=IFCPRODUCTDEFINITIONSHAPE($,$,(#47));\n#47=IFCSHAPEREPRESENTATION(#5,'Body','MappedRepresentation',(#48));\n#48=IFCMAPPEDITEM(#49,#140);\n#49=IFCREPRESENTATIONMAP(#6,#45);\n#140=IFCCARTESIANTRANSFORMATIONOPERATOR3D($,$,#7,1.,$);"));
  assert.deepEqual(errors(r), [], report(r, "en"));
  assert.deepEqual(warnings(r), [], report(r, "en"));
});

// ---------- lesson 06 ----------
const F6 = fixture("06-stairs-ramps-railings");
test("06: variants fail where they should", () => {
  let r = checkMirror06(sub(F6, "IFCCOUNTMEASURE(17.)", "IFCCOUNTMEASURE(16.)"));
  assert.ok(errors(r).includes("risers")); assert.match(msg(r, "risers").en, /17/);
  // no property set: a warning
  r = checkMirror06(sub(F6, "#42=IFCRELDEFINESBYPROPERTIES('0L06aaaaaaaaaaaaaaaa13',$,$,$,(#31),#37);", ""));
  assert.deepEqual(errors(r), []); assert.ok(warnings(r).includes("risers"));
  // the same set on the stair itself, as Pset_StairCommon, is read too
  r = checkMirror06(sub(F6, "(#31),#37);", "(#30),#37);").replace("'Pset_StairFlightCommon'", "'Pset_StairCommon'"));
  assert.deepEqual(errors(r), []); assert.deepEqual(warnings(r), [], report(r, "en"));
  // two stairs
  r = checkMirror06(sub(F6, "#31=IFCSTAIRFLIGHT(", "#29=IFCSTAIR('0L06aaaaaaaaaaaaaaaa99',$,'Stair 2',$,$,#22,$,$,.STRAIGHT_RUN_STAIR.);\n#31=IFCSTAIRFLIGHT("));
  assert.ok(errors(r).includes("stair"));
  // no ramp
  r = checkMirror06(sub(F6, "#45=IFCRAMP(", "#45=IFCSLAB("));
  assert.ok(errors(r).includes("ramp"));
  // the ramp's top left at the level above (rises 3 m): a warning
  r = checkMirror06(sub(F6, "(3600.,6000.,500.),(2400.,6000.,500.)", "(3600.,6000.,3000.),(2400.,6000.,3000.)"));
  assert.ok(warnings(r).includes("ramp:rise")); assert.match(msg(r, "ramp:rise").en, /top offset 50 cm/);
  // railings of the default type: an error that names the type
  r = checkMirror06(sub(F6, "'Railing:L06-RAIL'", "'Railing:Handrail - Rectangular'").split("Railing:L06-RAIL:").join("Railing:"));
  assert.ok(errors(r).includes("railings")); assert.match(msg(r, "railings").en, /give them the L06-RAIL type/);
  // four railings: a warning only (how another program splits railings is not confirmed)
  r = checkMirror06(sub(F6, "(#60,#61,#62,#63,#64),#55", "(#60,#61,#62,#63),#55").replace("'Railing:L06-RAIL:5'", "'x'"));
  assert.deepEqual(errors(r), []); assert.ok(warnings(r).includes("railings"));
  // two railings: an error
  r = checkMirror06(sub(F6, "(#60,#61,#62,#63,#64),#55", "(#60,#61),#55").replace(/'Railing:L06-RAIL:[345]'/g, "'x'"));
  assert.ok(errors(r).includes("railings"));
  // railing height 110 cm: a warning
  r = checkMirror06(sub(F6, "IFCPOSITIVELENGTHMEASURE(1000.)", "IFCPOSITIVELENGTHMEASURE(1100.)"));
  assert.ok(warnings(r).includes("railing:height"));
  // the stair's railings are not part of its height
  const m = modelB(readStep(F6));
  assert.equal(Math.round(m.stairs[0].z[1]), 282);
});

// ---------- lesson 07 ----------
const F7 = fixture("07-rooms-materials");
test("07: variants fail where they should", () => {
  // the material changed on the exterior layer instead of the interior one: still exactly one gypsum finish, passes;
  // both finishes gypsum: fails; none: fails and says what to do
  let r = checkMirror07(sub(F7, "#34=IFCMATERIALLAYER(#31,", "#34=IFCMATERIALLAYER(#33,"));
  assert.ok(errors(r).includes("material:layer")); assert.match(msg(r, "material:layer").en, /Both finish layers/);
  r = checkMirror07(sub(F7, "#36=IFCMATERIALLAYER(#33,", "#36=IFCMATERIALLAYER(#31,"));
  assert.ok(errors(r).includes("material:layer")); assert.match(msg(r, "material:layer").tr, /L07-GYPSUM/);
  // no separation line: one big room
  r = checkMirror07(sub(F7, "(#71,#72));", "(#71));").replace("IFCQUANTITYAREA('NetFloorArea',$,$,33.96,$)", "IFCQUANTITYAREA('NetFloorArea',$,$,56.37,$)").replace("#72=IFCSPACE(", "#72=IFCBUILDINGELEMENTPROXY("));
  assert.ok(errors(r).includes("rooms")); assert.match(msg(r, "rooms").en, /separation line is missing/);
  // the line 50 cm off: both rooms out of their band
  r = checkMirror07(sub(F7, ",33.96,$)", ",31.07,$)").replace(",22.42,$)", ",25.30,$)"));
  assert.ok(errors(r).includes("room:1") && errors(r).includes("room:2"));
  // rooms swapped in number: names warn, areas fail
  r = checkMirror07(sub(F7, "'Living'", "'Mutfak'"));
  assert.ok(warnings(r).includes("room:1:name"));
  // the door of the default type
  r = checkMirror07(sub(F7, "'Single-Flush:L07-DOOR'", "'Single-Flush:0915 x 2134mm'").replace("'Single-Flush:L07-DOOR:1'", "'d'"));
  assert.ok(errors(r).includes("door"));
  // the door's material not set: a warning; a material on the occurrence as a plain IfcMaterial: read
  r = checkMirror07(sub(F7, "#51=IFCMATERIAL('L07-WOOD',$,$);", "#51=IFCMATERIAL('Door - Frame',$,$);"));
  assert.deepEqual(errors(r), []); assert.ok(warnings(r).includes("material:door"));
  r = checkMirror07(sub(F7, "(#50),#53);", "(#60),#51);"));
  assert.deepEqual(errors(r), []); assert.deepEqual(warnings(r), [], report(r, "en"));
  // wrong layer thickness
  r = checkMirror07(sub(F7, "#35=IFCMATERIALLAYER(#32,190.,", "#35=IFCMATERIALLAYER(#32,240.,"));
  assert.ok(errors(r).includes("layers"));
});

test("not IFC4, not STEP", () => {
  for (const check of [checkMirror05, checkMirror06, checkMirror07]) {
    let r = check("hello"); assert.ok(!r.ok); assert.equal(r.results[0].id, "read"); both(r);
    r = check(F5.replace("FILE_SCHEMA(('IFC4'));", "FILE_SCHEMA(('IFC2X3'));")); assert.ok(errors(r).includes("schema"));
  }
});

// ---------- the tutorials' models, exported by the tool itself ----------
const tn = (p, c, k) => { for (const f of p.families) if (f.category === c) for (const t of f.types) if (t.name === k) return t.id; throw new Error(k); };
const run = (p) => ifc(p, evaluate(p), { date: new Date(0), lang: "en" });
test("05: the tutorial's model passes", () => {
  let p = M.createProject({ name: "L05", guid: "g5", date: new Date(0) }), id, c1, row, cs;
  const [l0] = M.levels(p).map(l => l.id);
  for (const x of [0, 500, 1000]) [p] = M.addGrid(p, { a: [x, -100], b: [x, 700] });
  [p, id] = M.addGrid(p, { a: [-100, 0], b: [1100, 0] }); p = M.setParam(p, id, "name", "A"); [p] = M.addGrid(p, { a: [-100, 600], b: [1100, 600] });
  p = M.loadFamily(p, "column.rect")[0];
  [p, id] = M.duplicateType(p, tn(p, "column", "type.column.40x40"), "L05-COL");
  [p, c1] = M.addColumn(p, { type: id, at: [0, 0], level: l0 });
  [p, cs] = M.copy(p, [c1], [500, 0]); const c2 = cs[0]; [p, cs] = M.copy(p, [c2], [500, 0]); const c3 = cs[0];
  [p, row] = M.copy(p, [c1, c2, c3], [0, 600]);
  p = M.rotate(p, [row[2]], [1000, 600], 45);
  const moved = M.move(p, [c2], [100, 0]); assert.notDeepEqual(M.element(moved, c2).geom.at, M.element(p, c2).geom.at);
  const r = checkMirror05(run(p));
  assert.deepEqual(errors(r), [], report(r, "en")); assert.deepEqual(warnings(r), [], report(r, "en"));
  assert.ok(errors(checkMirror05(run(moved))).includes("pattern"), "the moved column is caught");
});
test("06: the tutorial's model passes", () => {
  let p = M.createProject({ name: "L06", guid: "g6", date: new Date(0) }), st, rp, rt, id;
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, st] = M.addStair(p, { a: [0, 0], b: [0, 448], level: l0 });
  let ev = evaluate(p); assert.equal(ev.values(st).desiredRisers, 17); assert.deepEqual(ev.issuesOf(st), []);
  p = M.setParam(p, st, "landingAfter", 8); ev = evaluate(p); assert.ok(ev.issuesOf(st).some(i => i.key === "issue.STAIR_SHORT"));
  p = M.reshape(p, st, { b: [0, 568] }); assert.deepEqual(evaluate(p).issuesOf(st), []);
  p = M.setParam(p, st, "landingAfter", 0); p = M.reshape(p, st, { b: [0, 448] });
  [p, rp] = M.addRamp(p, { a: [300, 0], b: [300, 600], level: l0 });
  assert.ok(evaluate(p).issuesOf(rp).some(i => i.key === "issue.RAMP_SLOPE"));
  p = M.setParam(p, rp, "topLevel", l0); p = M.setParam(p, rp, "topOffset", 50); assert.deepEqual(evaluate(p).issuesOf(rp), []);
  [p, rt] = M.duplicateType(p, tn(p, "railing", "type.railing.steel100"), "L06-RAIL");
  for (const host of [st, rp]) for (const side of ["left", "right"]) [p] = M.addRailing(p, { type: rt, host, side });
  [p, id] = M.addRailing(p, { type: rt, path: [[-60, 448], [-60, 600], [60, 600]], level: l1 });
  p = M.reshape(p, id, { path: [[-60, 448], [-60, 600], [160, 600]] });
  const r = checkMirror06(run(p));
  assert.deepEqual(errors(r), [], report(r, "en")); assert.deepEqual(warnings(r), [], report(r, "en"));
});
test("07: the tutorial's model passes", () => {
  let p = M.createProject({ name: "L07", guid: "g7", date: new Date(0) }), wt, r1, r2, s, dt, id;
  const [l0, l1] = M.levels(p).map(l => l.id);
  [p, wt] = M.duplicateType(p, tn(p, "wall", "type.wall.brick19plaster"), "L07-WALL");
  const gyp = p.materials.find(m => m.libKey === "gypsum").id, L7 = M.type(p, wt).layers;
  p = M.setLayers(p, wt, L7.map((l, i) => (i === L7.length - 1 ? { ...l, material: gyp } : l)));
  const pts = [[0, 600], [1000, 600], [1000, 0], [0, 0]], walls = [];   // the rectangle tool's clockwise order
  for (let i = 0; i < 4; i++) { [p, id] = M.addWall(p, { type: wt, a: pts[i], b: pts[(i + 1) % 4], level: l0, values: { topConstraint: l1 } }); walls.push(id); }
  [p, r1] = M.addRoom(p, { point: [300, 300], level: l0, values: { name: "Living" } });
  assert.equal(Math.round(evaluate(p).values(r1).area / 100) / 100, 56.37);
  [p, s] = M.addSeparation(p, { a: [600, 0], b: [600, 600], level: l0 });
  [p, r2] = M.addRoom(p, { point: [800, 300], level: l0, values: { name: "Kitchen" } });
  let ev = evaluate(p); assert.equal(ev.values(r2).number, "2");
  assert.equal(Math.round(ev.values(r1).area / 100) / 100, 33.96); assert.equal(Math.round(ev.values(r2).area / 100) / 100, 22.42);
  const moved = M.move(p, [s], [-50, 0]); ev = evaluate(moved);
  assert.equal(Math.round(ev.values(r1).area / 100) / 100, 31.07); assert.equal(Math.round(ev.values(r2).area / 100) / 100, 25.3);
  [p, dt] = M.duplicateType(p, tn(p, "door", "type.door.90x210"), "L07-DOOR");
  p = M.setTypeParam(p, dt, "material", p.materials.find(m => m.libKey === "timber").id);
  [p] = M.addDoor(p, { type: dt, host: walls[0], t: 300 });
  const r = checkMirror07(run(p));
  assert.deepEqual(errors(r), [], report(r, "en")); assert.deepEqual(warnings(r), [], report(r, "en"));
  assert.ok(errors(checkMirror07(run(moved))).includes("room:1"), "the moved line is caught");
});

// ---------- questions, sources, front matter ----------
const objectives = new Set(JSON.parse(readFileSync(here("../docs/objectives.json"), "utf8")).map(o => o.id));
test("questions: at least 4 per objective, sourced", () => {
  for (const lesson of Object.keys(L)) {
    const q = JSON.parse(readFileSync(here(`../lessons/${lesson}/questions.json`), "utf8"));
    const src = readFileSync(here(`../lessons/${lesson}/sources.md`), "utf8");
    assert.equal(q.lesson, lesson);
    const fm = readFileSync(here(`../lessons/${lesson}/en/1-tutorial.md`), "utf8").match(/objectives: \[([^\]]+)\]/)[1].split(",").map(s => s.trim());
    const count = {}, ids = new Set();
    for (const x of q.questions) {
      assert.ok(!ids.has(x.id), "unique " + x.id); ids.add(x.id);
      assert.ok(objectives.has(x.objective), x.id + " objective " + x.objective);
      for (const lang of ["tr", "en"]) { assert.ok(x.q[lang] && x.why[lang], x.id + " " + lang); assert.equal(x.options[lang].length, x.options.tr.length); assert.ok(x.options[lang].length >= 2); }
      assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.tr.length, x.id + " answer");
      assert.match(x.source, /^sources\.md#[AC]\d+$/, x.id + " source");
      assert.ok(src.includes("| " + x.source.split("#")[1] + " |"), x.id + ": sources.md has row " + x.source);
      count[x.objective] = (count[x.objective] || 0) + 1;
    }
    for (const o of fm) if (o !== "2.4.b" || lesson === "05-columns-edit") assert.ok((count[o] || 0) >= 4, `${lesson}: ${o} has ${count[o] || 0} questions`);
    assert.ok(q.questions.some(x => x.scenario), lesson + " has scenario questions");
    // the right answer is not always in the same place
    assert.ok(new Set(q.questions.map(x => x.answer)).size >= 3, lesson + " answers spread");
  }
});
test("sources: every Vendor link is listed, front matter complete", () => {
  for (const lesson of Object.keys(L)) {
    const dir = here(`../lessons/${lesson}/`), src = readFileSync(new URL("sources.md", dir), "utf8");
    for (const lang of ["tr", "en"]) {
      const files = readdirSync(new URL(lang + "/", dir));
      assert.equal(files.length, 5, lesson + "/" + lang + " has the five parts");
      for (const f of files) {
        const t = readFileSync(new URL(lang + "/" + f, dir), "utf8");
        assert.match(t, new RegExp(`^---\\nlesson: ${lesson}\\nkind: (tutorial|how-to|reference|explanation|mirror-task)\\nlang: ${lang}\\n[\\s\\S]*?objectives: \\[[^\\]]+\\][\\s\\S]*?minutes: \\d+[\\s\\S]*?\\n---\\n`), lesson + "/" + lang + "/" + f + " front matter");
        for (const u of t.match(/https:\/\/help\.vendor\.com\/[^\s)>\]]+/g) ?? []) assert.ok(src.includes(u), `${lesson} sources.md lists ${u} (${lang}/${f})`);
      }
    }
    assert.ok(existsSync(new URL("check.mjs", dir)) && existsSync(new URL("expect.json", dir)));
  }
});
test("brand: checks-b.js names no program", () => {
  const t = readFileSync(here("../public/app/check/checks-b.js"), "utf8");
  assert.ok(!/bimapp|vendor|modeller|modeller/i.test(t));
});

done("lesson-b-checks.test.mjs");
