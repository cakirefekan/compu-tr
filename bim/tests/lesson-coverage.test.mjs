// node bim/tests/lesson-coverage.test.mjs: the done bar for the lessons (bim/lessons/README.md), since P2b for all of
// them ("CERTU-ready", p2b-spec.md): every objective of docs/objectives.json (P1, P2a and P2b: all 65) has a tutorial
// that teaches it in the tool, a mirror task in the other program whose front matter names it, and at least four
// questions tied to it (topic questions not counted); the TR and EN files of a part name the same objectives; every
// question's source is a row of its lesson's sources.md (or of a lesson it names) or a section of docs/ifc-map.md or
// docs/behaviour-map.md. The work is in lesson-bar.mjs, which objectives.test.mjs's CERTU-ready test uses too.
import assert from "node:assert/strict";
import { lessonBar, objectives } from "./lesson-bar.mjs";
assert.equal(objectives.length, 65, "the objectives record holds the 65 objectives");
const bar = lessonBar();
assert.deepEqual(bar.problems, [], "the done bar (all objectives):\n" + bar.problems.join("\n"));
console.log(`lesson-coverage: ok (${objectives.length} objectives, ${bar.lessons.length} lessons, ${bar.questions} questions)`);
