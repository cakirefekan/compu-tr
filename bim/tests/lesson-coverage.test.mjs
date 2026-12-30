// node bim/tests/lesson-coverage.test.mjs: the done bar for the lessons (bim/lessons/README.md): every objective of
// docs/objectives.json (our curriculum: 65, level 1's 6 of lessons 16 and 17, level 3's 6 of lessons 18 and 25) has a tutorial that teaches it in the tool and at least four questions
// tied to it (topic questions not counted); the TR and EN tutorials name the same objectives; a question's source,
// where one is given, is a section of docs/ifc-map.md or docs/behaviour-map.md (or a row of a sources.md that is still
// there). The work is in lesson-bar.mjs, which objectives.test.mjs's done-bar test uses too.
import assert from "node:assert/strict";
import { lessonBar, objectives } from "./lesson-bar.mjs";
import { readFileSync } from "node:fs";
const ALL = JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8")), L1 = ALL.filter(o => o.inL1).length, L3 = ALL.filter(o => o.inL3).length;
assert.equal(objectives.length, 65 + L1 + L3, "the curriculum holds 65 objectives, level 1's completion and level 3"); assert.equal(L1, 6, "level 1: lessons 16 and 17"); assert.equal(L3, 6, "level 3: lesson 18, the capstone, and lesson 25, the portfolio");
const bar = lessonBar();
assert.deepEqual(bar.problems, [], "the done bar (all objectives):\n" + bar.problems.join("\n"));
console.log(`lesson-coverage: ok (${objectives.length} objectives, ${bar.lessons.length} lessons, ${bar.questions} questions)`);
