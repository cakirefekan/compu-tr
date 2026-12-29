// node bim/tests/lesson-coverage.test.mjs: the done bar for the lessons (bim/lessons/README.md): every objective of
// docs/objectives.json (our curriculum, all 65) has a tutorial that teaches it in the tool and at least four questions
// tied to it (topic questions not counted); the TR and EN tutorials name the same objectives; a question's source,
// where one is given, is a section of docs/ifc-map.md or docs/behaviour-map.md (or a row of a sources.md that is still
// there). The work is in lesson-bar.mjs, which objectives.test.mjs's done-bar test uses too.
import assert from "node:assert/strict";
import { lessonBar, objectives } from "./lesson-bar.mjs";
assert.equal(objectives.length, 65, "the curriculum holds 65 objectives");
const bar = lessonBar();
assert.deepEqual(bar.problems, [], "the done bar (all objectives):\n" + bar.problems.join("\n"));
console.log(`lesson-coverage: ok (${objectives.length} objectives, ${bar.lessons.length} lessons, ${bar.questions} questions)`);
