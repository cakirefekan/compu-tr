// node bim/tests/lesson-ifccheck.test.mjs: the IFC4 checker of lesson 01's mirror task (bim/public/app/check/ifccheck.js).
// One hand-written passing file (bim/lessons/01-levels-types/fixtures/mirror-01-pass.ifc) and variants of it that fail
// in different ways, each with the check that must fail and a word its message must carry (TR and EN). Also: the
// STEP reader on the hard parts of the syntax, units other than millimetres, the lesson's questions and sources, and
// the brand rule for the checker's files (they are served by the tool's site).
// If an IFC produced by the kernel (branch p1) exists, run it too: BIM_KERNEL_IFC=path/to/file.ifc.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { readStep, ifcModel, checkMirror, report, MIRROR_01, StepError } from "../public/app/check/ifccheck.js";

const here = (p) => new URL(p, import.meta.url);
const pass = readFileSync(here("../lessons/01-levels-types/fixtures/mirror-01-pass.ifc"), "utf8");
const failed = (r) => r.results.filter(x => !x.ok).map(x => x.id);
const msgOf = (r, id) => r.results.find(x => x.id === id)?.msg;
const sub = (text, a, b) => { assert.ok(text.includes(a), "fixture has " + a); return text.replace(a, b); };

// ---------- the reader ----------
{
  const s = readStep(pass);
  assert.equal(s.schema, "IFC4");
  assert.equal(s.all("IFCWALL").length, 4);
  assert.equal(s.get({ ref: 3 }).args[2].enum, "MILLI");
  assert.deepEqual(s.byId.get(7).args[0], [0, 0, 0]);
  assert.equal(s.byId.get(81).args[2].type, "IFCBOOLEAN");
  // strings: '' quotes, \X2\ UTF-16, \X\ one byte, a comment and a semicolon inside a string, a complex instance,
  // exponents, a typed value with a list
  const t = readStep(`ISO-10303-21;
HEADER; FILE_SCHEMA(('IFC4')); ENDSEC;
DATA;
#1=IFCLABELLED('it''s','Kat \\X2\\00C7\\X0\\at\\X2\\0131\\X0\\','caf\\X\\E9','a /* not a comment */ b;c',1.5E-3,-2.,.T.,*,$,(#2,#3),IFCLENGTHMEASURE(0.3048));
/* a comment */ #2 = ( IFCA(1) IFCB('x') );
#3=IFCC(());
ENDSEC; END-ISO-10303-21;`);
  const a = t.byId.get(1).args;
  assert.equal(a[0], "it's");
  assert.equal(a[1], "Kat Çatı");
  assert.equal(a[2], "café");
  assert.equal(a[3], "a /* not a comment */ b;c");
  assert.equal(a[4], 0.0015);
  assert.equal(a[5], -2);
  assert.deepEqual(a[6], { enum: "T" });
  assert.equal(a[7], "*"); assert.equal(a[8], null);
  assert.deepEqual(a[9], [{ ref: 2 }, { ref: 3 }]);
  assert.deepEqual(a[10], { type: "IFCLENGTHMEASURE", value: 0.3048 });
  assert.equal(t.byId.get(2).type, "IFCA"); assert.equal(t.byId.get(2).parts[1].args[0], "x");
  assert.deepEqual(t.byId.get(3).args, [[]]);
  assert.throws(() => readStep("hello"), (e) => e instanceof StepError && e.key === "STEP_NOT_STEP");
  assert.throws(() => readStep("ISO-10303-21;\nDATA;\n#1=IFCA(1);\n#1=IFCB(2);\nENDSEC;"), (e) => e.key === "STEP_DUPLICATE");
  assert.throws(() => readStep("ISO-10303-21;\nDATA;\n#1=IFCA(1,,2);\nENDSEC;"), (e) => e.key === "STEP_SYNTAX");
}

// ---------- the model ----------
{
  const M = ifcModel(readStep(pass));
  assert.equal(M.facts.lengthFactor, 0.001);
  assert.deepEqual(M.storeys.map(s => s.elevation), [0, 300]);
  assert.equal(M.walls.length, 4);
  assert.equal(M.walls[0].type.name, "Wall:L01-EXT");
  assert.deepEqual(M.walls[0].layerSet.layers.map(l => l.thickness), [3, 8, 19, 2]);
  assert.equal(M.walls[0].layerSet.total, 32);
  assert.ok(M.walls[0].psets.includes("Pset_WallCommon"), "the type's HasPropertySets reach the wall");
  assert.equal(M.walls[0].storey, 20);
  assert.equal(M.doors[0].width, 90); assert.equal(M.doors[0].height, 210);
  assert.equal(M.doors[0].opening, 66); assert.equal(M.doors[0].host, 60);
  assert.equal(M.spaces[0].storey, 20);
  assert.equal(M.spaces[0].quantities.NetFloorArea.m2, 43.62);
}

// ---------- the passing file ----------
{
  const r = checkMirror(pass);
  assert.deepEqual(failed(r), [], report(r, "en"));
  assert.ok(r.ok);
  assert.ok(report(r, "tr").startsWith("Model görevle uyuşuyor."));
  assert.ok(report(r, "en").startsWith("The model matches the task."));
  for (const x of r.results) { assert.ok(x.msg.tr && x.msg.en, x.id + " has both languages"); assert.notEqual(x.msg.tr, x.msg.en, x.id + " is translated"); }
}

// the same model in metres, and in feet (a conversion-based unit: 0.3048 m)
{
  let m = sub(pass, "#3=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);", "#3=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);");
  for (const [a, b] of [["$,3000.);", "$,3.);"], ["(0.,0.,3000.)", "(0.,0.,3.)"], ["#40,30.,", "#40,0.03,"], ["#41,80.,", "#41,0.08,"], ["#42,190.,", "#42,0.19,"], ["#43,20.,", "#43,0.02,"], ["'D1',2100.,900.", "'D1',2.1,0.9"], ["'W1',1200.,1200.", "'W1',1.2,1.2"], ["#200,3000.);", "#200,3.);"], ["#200,3600.);", "#200,3.6);"]]) m = sub(m, a, b);
  const r = checkMirror(m);
  assert.deepEqual(failed(r), [], report(r, "en"));
  const ft = 1 / 0.3048, f = (mm) => String(mm / 1000 * ft);
  let k = sub(pass, "#3=IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.);", "#3=IFCCONVERSIONBASEDUNIT(#8,.LENGTHUNIT.,'FOOT',#9);\n#8=IFCDIMENSIONALEXPONENTS(1,0,0,0,0,0,0);\n#9=IFCMEASUREWITHUNIT(IFCLENGTHMEASURE(0.3048),#19);\n#19=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);");
  for (const [a, b] of [["$,3000.);", `$,${f(3000)});`], ["(0.,0.,3000.)", `(0.,0.,${f(3000)})`], ["#40,30.,", `#40,${f(30)},`], ["#41,80.,", `#41,${f(80)},`], ["#42,190.,", `#42,${f(190)},`], ["#43,20.,", `#43,${f(20)},`], ["'D1',2100.,900.", `'D1',${f(2100)},${f(900)}`], ["'W1',1200.,1200.", `'W1',${f(1200)},${f(1200)}`], ["#200,3000.);", `#200,${f(3000)});`], ["#200,3600.);", `#200,${f(3600)});`]]) k = sub(k, a, b);
  const rk = checkMirror(k);
  assert.deepEqual(failed(rk), [], report(rk, "en"));
  assert.ok(Math.abs(ifcModel(readStep(k)).storeys[1].elevation - 300) < 1e-6);
}

// the instance difference (step 11): every wall 300 cm fails; no readable body is only a warning
{
  const r = checkMirror(sub(pass, "#200,3600.);", "#200,3000.);"));
  assert.deepEqual(failed(r), ["instance"]);
  assert.match(msgOf(r, "instance").en, /top constraint of the wall on grid B/);
  assert.match(msgOf(r, "instance").tr, /B aksındaki duvarın/);
  const nb = checkMirror(sub(sub(pass, "#22,#209,'3'", "#22,$,'3'"), "#22,#208,'1'", "#22,$,'1'"));
  assert.ok(nb.ok, report(nb, "en"));
  assert.equal(nb.results.find(x => x.id === "instance").severity, "warning");
  // a wall drawn as triangles: the z range of its points
  const tri = sub(pass, "#204=IFCEXTRUDEDAREASOLID(#203,#202,#200,3000.);", "#204=IFCTRIANGULATEDFACESET(#210,$,$,((1,2,3)),$);\n#210=IFCCARTESIANPOINTLIST3D(((0.,0.,0.),(100.,0.,0.),(0.,0.,3000.)));");
  assert.deepEqual(failed(checkMirror(tri)), []);
}
// the room's number and name are warnings; a gross area alone is not taken for the net one
{
  const r = checkMirror(sub(pass, ",'Salon',$,.INTERNAL.", ",'Kitchen',$,.INTERNAL."));
  assert.ok(r.ok); assert.equal(r.results.find(x => x.id === "space:name").severity, "warning");
  const g = checkMirror(pass.replace(/'NetFloorArea'/g, "'GrossFloorArea'"));
  assert.ok(failed(g).includes("space:area"));
  assert.match(msgOf(g, "space:area").en, /GrossFloorArea/);
  const big = checkMirror(pass.replace(/(IFCQUANTITYAREA\('NetFloorArea',[^,]*,[^,]*,)[0-9.E+-]+/, "$148.0"));
  assert.match(msgOf(big, "space:area").en, /At wall center/);
}

// a storey without its Elevation: read from its placement
{
  const r = checkMirror(sub(pass, "$,$,$,3000.);", "$,$,$,$);"));
  assert.deepEqual(failed(r), []);
}

// ---------- files that fail, each in its own way ----------
const cases = [
  { why: "not a STEP file", text: "PK\u0003\u0004 a zipped file", fails: ["read"], word: ["ISO-10303-21", "ISO-10303-21"] },
  { why: "IFC2X3", text: sub(pass, "FILE_SCHEMA(('IFC4'));", "FILE_SCHEMA(('IFC2X3'));"), fails: ["schema"], word: ["IFC4", "IFC4"] },
  { why: "storey at 2.80 m", text: sub(pass, "$,$,$,3000.);", "$,$,$,2800.);"), fails: ["storey:300"], word: ["2,8", "2.8"] },
  { why: "type change skipped (insulation 5 cm)", text: sub(pass, "#41,80.,", "#41,50.,"), fails: ["layers"], word: ["5 cm", "5 cm"] },
  { why: "three layers", text: sub(pass, "(#44,#45,#46,#47)", "(#44,#46,#47)"), fails: ["layers"], word: ["Katman sayısı 3", "3 layers"] },
  { why: "type not named", text: sub(pass, "'Wall:L01-EXT'", "'Wall:Generic 200'"), fails: ["walltype"], word: ["Generic 200", "Duplicate"] },
  { why: "five walls of the type", text: sub(sub(pass, "(#60,#61,#62,#63),#30);", "(#60,#61,#62,#63,#96),#30);"), "#95=IFCSLAB", "#96=IFCWALL('3MxV8lCJn0dPuEwBqXyQ32',$,'Wall X',$,$,#22,$,'5',.STANDARD.);\n#95=IFCSLAB"), fails: ["wallcount"], word: ["bölünmüş", "split"] },
  { why: "door fills no opening", text: sub(pass, "#71=IFCRELFILLSELEMENT('3MxV8lCJn0dPuEwBqXyQ23',$,$,$,#66,#70);\n", ""), fails: ["door:fill"], word: ["IfcRelFillsElement", "IfcRelFillsElement"] },
  { why: "window's opening cuts no wall", text: sub(pass, "#69=IFCRELVOIDSELEMENT('3MxV8lCJn0dPuEwBqXyQ21',$,$,$,#61,#67);\n", ""), fails: ["window:fill"], word: ["IfcRelVoidsElement", "IfcRelVoidsElement"] },
  { why: "no space", text: sub(sub(pass, "#90=IFCRELAGGREGATES('3MxV8lCJn0dPuEwBqXyQ27',$,$,$,#20,(#91));\n", ""), "#91=IFCSPACE(", "#91=IFCPROXYTHING("), fails: ["space"], word: ["IfcSpace", "IfcSpace"] },
  { why: "space without quantities", text: sub(pass, "#94=IFCRELDEFINESBYPROPERTIES('3MxV8lCJn0dPuEwBqXyQ30',$,$,$,(#91),#93);\n", ""), fails: ["space:area"], word: ["temel miktar", "base quantities"] },
  { why: "space too big (room leaks)", text: sub(pass, "'NetFloorArea',$,$,43.62,$", "'NetFloorArea',$,$,48.,$"), fails: ["space:area"], word: ["48", "48"] },
  { why: "no Pset_WallCommon", text: sub(pass, "'Pset_WallCommon'", "'Other_Set'"), fails: ["pset"], word: ["ortak özellik", "common property"] },
];
for (const c of cases) {
  const r = checkMirror(c.text);
  assert.equal(r.ok, false, c.why + ": should fail");
  const f = failed(r).filter(id => r.results.find(x => x.id === id).severity === "error");
  assert.deepEqual(f, c.fails, c.why + ": failed " + f.join(", ") + "\n" + report(r, "en"));
  const msg = msgOf(r, c.fails[0]);
  assert.ok(msg.tr.includes(c.word[0]), c.why + " (tr): " + msg.tr);
  assert.ok(msg.en.includes(c.word[1]), c.why + " (en): " + msg.en);
}
// warnings do not fail the task: a door of another size
{
  const r = checkMirror(sub(pass, "'D1',2100.,900.", "'D1',2134.,915."));
  assert.ok(r.ok);
  assert.equal(r.results.find(x => x.id === "door:size").severity, "warning");
}

// ---------- the expectation agrees with the lesson ----------
{
  const total = MIRROR_01.layers.reduce((a, b) => a + b, 0);
  assert.equal(total, 32);
  const inner = (8 - total / 100) * (6 - total / 100);                         // inner finish faces
  const core = (8 - 2 * (total / 2 - MIRROR_01.layers[3]) / 100) * (6 - 2 * (total / 2 - MIRROR_01.layers[3]) / 100); // inner core faces
  assert.ok(Math.abs(inner - 43.6224) < 1e-9 && Math.abs(core - 44.1584) < 1e-9);
  assert.ok(MIRROR_01.space.min < inner && core < MIRROR_01.space.max);
  for (const lang of ["tr", "en"]) {
    const dir = here(`../lessons/01-levels-types/${lang}/`);
    const all = readdirSync(dir).map(f => readFileSync(new URL(f, dir), "utf8")).join("\n");
    assert.ok(all.includes("L01-EXT"), lang + " lessons name the type code");
  }
}

// ---------- the questions ----------
{
  const q = JSON.parse(readFileSync(here("../lessons/01-levels-types/questions.json"), "utf8"));
  const objectivesFile = here("../docs/objectives.json");
  const known = existsSync(objectivesFile) ? new Set(JSON.parse(readFileSync(objectivesFile, "utf8")).map(o => o.id)) : null;
  assert.ok(q.questions.length >= 20, "20+ questions");
  const ids = new Set();
  for (const x of q.questions) {
    assert.ok(!ids.has(x.id), "unique id " + x.id); ids.add(x.id);
    assert.match(x.objective, /^\d\.\d(\.[a-h])?$/, x.id + " objective");
    if (known) assert.ok(known.has(x.objective), x.id + ": " + x.objective + " is in objectives.json");
    for (const lang of ["tr", "en"]) {
      assert.ok(x.q[lang] && x.why[lang], x.id + " has " + lang);
      assert.ok(Array.isArray(x.options[lang]) && x.options[lang].length >= 2, x.id + " options " + lang);
      assert.equal(x.options[lang].length, x.options.tr.length);
    }
    const ans = Array.isArray(x.answer) ? x.answer : [x.answer];
    for (const a of ans) assert.ok(Number.isInteger(a) && a >= 0 && a < x.options.tr.length, x.id + " answer");
    assert.match(x.source, /^behaviour-map\.md#|^ifc-map\.md#|^sources\.md#/, x.id + " cites the map");
  }
}

// ---------- sources: every Vendor help link in the lessons is listed as verified ----------
{
  const lessonDir = here("../lessons/01-levels-types/");
  const src = readFileSync(new URL("sources.md", lessonDir), "utf8");
  const files = ["tr", "en"].flatMap(l => readdirSync(new URL(l + "/", lessonDir)).map(f => new URL(l + "/" + f, lessonDir)));
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    assert.match(t, /^---\n[\s\S]*?objectives: \[[^\]]+\][\s\S]*?minutes: \d+[\s\S]*?\n---\n/, f.pathname + " front matter");
    for (const u of t.match(/https:\/\/help\.vendor\.com\/[^\s)>\]]+/g) ?? []) assert.ok(src.includes(u), "sources.md lists " + u + " (" + f.pathname.split("/").slice(-2).join("/") + ")");
  }
}

// ---------- brand: the checker is served by the tool's site ----------
for (const f of readdirSync(here("../public/app/check/"))) {
  const t = readFileSync(here("../public/app/check/" + f), "utf8");
  assert.ok(!/bimapp|vendor/i.test(t), "bim/public/app/check/" + f + " names a program's marks");
}

// ---------- optional: an IFC written by the kernel ----------
if (process.env.BIM_KERNEL_IFC) {
  const r = checkMirror(readFileSync(process.env.BIM_KERNEL_IFC, "utf8"));
  console.log(report(r, "en"));
  assert.deepEqual(failed(r).filter(id => r.results.find(x => x.id === id).severity === "error"), []);
}

console.log("lesson ifccheck: ok (" + cases.length + " failing files)");
