// node bim/tests/lesson-a-ifccheck.test.mjs: checkLesson (bim/public/app/check/ifccheck.js) against the tasks of
// lessons 02 and 03. One hand-written passing file per lesson (bim/lessons/NN-slug/fixtures/) and variants of it that
// fail, or warn, in different ways: each names the check that must fail, its severity, and a word its message must
// carry in Turkish and English. The tool's own exports are checked in lesson-a-kernel.test.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLesson, report, ifcModel, readStep } from "../public/app/check/ifccheck.js";
import { EXPECT } from "../public/app/check/lessons.js";

const here = (p) => new URL(p, import.meta.url);
const L2 = "../lessons/02-openings-ceilings-components/", L3 = "../lessons/03-roofs-attach/";
const pass2 = readFileSync(here(L2 + "fixtures/task-02-pass.ifc"), "utf8"), pass3 = readFileSync(here(L3 + "fixtures/task-03-pass.ifc"), "utf8");
const exp2 = EXPECT["02-openings-ceilings-components"], exp3 = EXPECT["03-roofs-attach"];   // the check page's expectations
const sub = (text, a, b) => { assert.ok(text.includes(a), "fixture has " + a); return text.split(a).join(b); };
const notOk = (r) => r.results.filter(x => !x.ok).map(x => x.id + ":" + x.severity);

// ---------- the passing files ----------
for (const [text, exp, n] of [[pass2, exp2, 14], [pass3, exp3, 8]]) {
  const r = checkLesson(text, exp);
  assert.ok(r.ok, report(r, "en"));
  assert.deepEqual(notOk(r), [], report(r, "en"));
  assert.equal(r.results.length, n, report(r, "en"));
  for (const lang of ["tr", "en"]) assert.ok(report(r, lang).split("\n").length === n + 1);
}

// ---------- what the model reader sees ----------
{
  const M = ifcModel(readStep(pass2));
  const wallOpening = M.openingsAll.find(o => o.hostEntity === "IFCWALL");
  assert.deepEqual(wallOpening.sizes, [100, 23, 120]); assert.equal(wallOpening.filled, false);
  assert.deepEqual(M.coverings.map(c => [c.predefined, c.bottom, c.storeyElevation]), [["CEILING", 260, 0]]);
  assert.deepEqual(M.furniture.map(f => f.storeyElevation).sort((a, b) => a - b), [0, 300]);
  const R = ifcModel(readStep(pass3));
  assert.equal(R.facts.angleUnitKnown, true);
  assert.deepEqual(R.roofs.map(r => [r.predefined, r.parts.length, r.pitches.map(v => Math.round(v * 1e6) / 1e6)]), [["GABLE_ROOF", 2, [30, 30]]]);
  assert.deepEqual(R.walls.map(w => Math.round(w.height * 10) / 10), [300, 485.6, 300, 485.6]);   // two extrusions, two boundary representations
}

// ---------- variants: [lesson, name, text, check id, severity, tr word, en word] ----------
const cases = [
  [2, "IFC2X3", sub(pass2, "FILE_SCHEMA(('IFC4'))", "FILE_SCHEMA(('IFC2X3'))"), "schema", "error", "IFC4", "IFC4"],
  [2, "storey at 2.80", sub(pass2, "'Level 1',$,$,#23,$,$,$,3000.", "'Level 1',$,$,#23,$,$,$,2800."), "storey:300", "error", "kat", "storey"],
  [2, "no wall opening (the opening voids a slab)", sub(pass2, "#47=IFCRELVOIDSELEMENT('2MxV8lCJn0dPuEwBqXyQ17',$,$,$,#30,#46)", "#47=IFCRELVOIDSELEMENT('2MxV8lCJn0dPuEwBqXyQ17',$,$,$,#41,#46)"), "wallopening", "warning", "boşluk aracıyla", "opening tool"],
  [2, "a window fills the wall opening", sub(pass2, "ENDSEC;\nEND-ISO", "#99=IFCWINDOW('2MxV8lCJn0dPuEwBqXyQ98',$,'W',$,$,#22,$,$,1200.,1000.,$,$,$);\n#98=IFCRELFILLSELEMENT('2MxV8lCJn0dPuEwBqXyQ97',$,$,$,#46,#99);\nENDSEC;\nEND-ISO"), "wallopening", "warning", "doldurulmayan", "nothing fills"],
  [2, "opening 90 wide", sub(pass2, "#36,1000.,230.", "#36,940.,230."), "wallopening:size", "warning", "100 × 120", "100 × 120"],
  [2, "shaft writes no openings in the floors", sub(sub(pass2, "$,$,$,#40,#48)", "$,$,$,#30,#48)"), "$,$,$,#41,#49)", "$,$,$,#30,#49)"), "shaft:slabs", "warning", "gövdesinden", "body"],
  [2, "shaft misses the ceiling", sub(pass2, "$,$,$,#50,#51)", "$,$,$,#40,#51)"), "shaft:ceiling", "warning", "Asma tavan", "ceiling"],
  [2, "one floor only", sub(pass2, "#41=IFCSLAB(", "#41=IFCBEAM("), "slabs", "error", "döşeme", "floor"],
  [2, "no ceiling", sub(pass2, "#50=IFCCOVERING(", "#50=IFCMEMBER("), "ceiling", "error", "tavan aracıyla", "ceiling tool"],
  [2, "covering kind not written", sub(pass2, "#73,$,.CEILING.)", "#73,$,$)"), "ceiling:kind", "warning", "CEILING", "CEILING"],
  [2, "ceiling at 2.50", sub(pass2, "#60=IFCCARTESIANPOINT((0.,0.,2600.))", "#60=IFCCARTESIANPOINT((0.,0.,2500.))"), "ceiling:height", "warning", "Seviyeden yüksekliğine", "height offset"],
  [2, "both pieces of furniture on Level 0", sub(pass2, "(#41,#71),#21)", "(#41),#21)").replace("(#30,#31,#32,#33,#40,#50,#70),#20)", "(#30,#31,#32,#33,#40,#50,#70,#71),#20)"), "furniture:300", "error", "planında", "plan"],
  [2, "the second table is a generic model", sub(pass2, "#71=IFCFURNITURE(", "#71=IFCBUILDINGELEMENTPROXY("), "furniture", "error", "kategori", "category"],
  [3, "no roof (written as a slab)", sub(pass3, "#70=IFCROOF(", "#70=IFCSLAB("), "roof", "error", "döşeme gibi", "such as a slab"],
  [3, "a hip roof", sub(pass3, ".GABLE_ROOF.", ".HIP_ROOF."), "roof:form", "warning", "Kısa kenarların", "short edges"],
  [3, "pitch 35°", sub(pass3, "IFCPLANEANGLEMEASURE(30.)", "IFCPLANEANGLEMEASURE(35.)"), "roof:pitch", "warning", "30°", "30°"],
  [3, "no PitchAngle", sub(pass3, "'PitchAngle'", "'Slope'"), "roof:pitch", "warning", "ortak özellik", "common property"],
  [3, "gable walls not attached", sub(pass3, "#22,#51,'2'", "#22,#35,'2'").replace("#22,#51,'4'", "#22,#35,'4'"), "attached", "error", "bağlama adımını", "attaching"],
  [3, "every wall attached", sub(pass3, "#22,#35,'1'", "#22,#51,'1'").replace("#22,#35,'3'", "#22,#51,'3'"), "attached", "error", "Saçak duvarları", "eaves walls"],
  [3, "walls without bodies", sub(pass3, "#22,#51,'2'", "#22,$,'2'"), "attached", "warning", "okunamadı", "could not be read"],
];
for (const [n, name, text, id, severity, tr, en] of cases) {
  const r = checkLesson(text, n === 2 ? exp2 : exp3), hit = r.results.find(x => x.id === id && !x.ok);
  assert.ok(hit, `${name}: ${id} should not pass\n${report(r, "en")}`);
  assert.equal(hit.severity, severity, `${name}: ${id} severity`);
  assert.ok(hit.msg.tr.includes(tr), `${name}: TR message has "${tr}": ${hit.msg.tr}`);
  assert.ok(hit.msg.en.includes(en), `${name}: EN message has "${en}": ${hit.msg.en}`);
  assert.equal(r.ok, severity === "warning" && r.results.every(x => x.ok || x.severity === "warning"), `${name}: overall`);
}

// ---------- plane angles in radians (the SI unit) read the same ----------
{
  const rad = sub(sub(pass3, "#2=IFCUNITASSIGNMENT((#3,#4,#90));", "#2=IFCUNITASSIGNMENT((#3,#4,#93));"), "IFCPLANEANGLEMEASURE(30.)", "IFCPLANEANGLEMEASURE(0.523598775598)");
  const r = checkLesson(rad, exp3); assert.ok(r.ok && !notOk(r).length, report(r, "en"));
  const none = sub(pass3, "#2=IFCUNITASSIGNMENT((#3,#4,#90));", "#2=IFCUNITASSIGNMENT((#3,#4));");
  const w = checkLesson(none, exp3).results.find(x => x.id === "roof:pitch");
  assert.ok(!w.ok && w.msg.en.includes("radians assumed"), "no angle unit: radians assumed");
}

// ---------- the expectations agree with the lessons ----------
{
  // lesson 02: the tutorial's sizes
  assert.deepEqual(exp2.wallOpening.size, [100, 120]); assert.equal(exp2.ceilings.height, 260); assert.deepEqual(exp2.furniture.storeys, [0, 300]);
  // lesson 03: the tool's own gable walls (about 486 cm) inside the band, the attached eaves wall (about 312) outside it
  assert.ok(exp3.attachedWalls.highMin < 486 && 486 < exp3.attachedWalls.highMax && 312 < exp3.attachedWalls.highMin);
  for (const [dir, words] of [[L2, ["100", "120", "260"]], [L3, ["30", "50", "GABLE_ROOF"]]]) for (const lang of ["tr", "en"]) {
    // (the tutorial, whose export the check reads, names the numbers the check asks for)
    const f = lang === "tr" ? "1-ogretici.md" : "1-tutorial.md";
    const t = readFileSync(here(dir + lang + "/" + f), "utf8");
    for (const w of words) assert.ok(t.includes(w), dir + lang + "/" + f + " names " + w);
  }
}

console.log("lesson-a ifccheck: ok (" + cases.length + " variants)");
