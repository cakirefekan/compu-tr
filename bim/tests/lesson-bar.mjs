// The lesson side of the done bar, shared by bim/tests/lesson-coverage.test.mjs and the one "CERTU-ready" test in
// bim/tests/objectives.test.mjs: for every objective of docs/objectives.json, the lessons whose tutorial and whose
// mirror task (in the other program) name it in their front matter, and how many questions are tied to it; and the
// problems found on the way (TR and EN front matter that differ, unknown objectives, sources that are not rows).
// Lesson 04 does not exist yet (it waits for the student pilot, bim/lessons/README.md): a folder 04-… is not counted,
// so its objectives are green only when another lesson covers them. Questions marked with a topic are not counted.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const here = (p) => new URL(p, import.meta.url);
export const objectives = JSON.parse(readFileSync(here("../docs/objectives.json"), "utf8")).map(o => o.id);
export function lessonBar() {
  const lessons = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && !d.startsWith("04-"));
  const PARTS = { tutorial: ["en/1-tutorial.md", "tr/1-ogretici.md"], mirror: ["en/5-mirror-task.md", "tr/5-ayna-gorevi.md"] };
  const front = (file) => { const t = readFileSync(file, "utf8"), m = /^---\n([\s\S]*?)\n---/.exec(t); assert.ok(m, file + ": front matter"); const o = /^objectives:\s*\[(.*)\]\s*$/m.exec(m[1]); assert.ok(o, file + ": objectives"); return o[1].split(",").map(s => s.trim()).filter(Boolean); };
  const has = { tutorial: new Map(), mirror: new Map() }, questions = new Map(), problems = [];
  for (const d of lessons) {
    for (const [part, [en, tr]] of Object.entries(PARTS)) {
      const fe = here(`../lessons/${d}/${en}`), ft = here(`../lessons/${d}/${tr}`);
      if (!existsSync(fe)) continue;
      const a = front(fe), b = front(ft);
      assert.deepEqual([...b].sort(), [...a].sort(), `${d}: ${en} and ${tr} name the same objectives`);
      for (const id of a) { if (!objectives.includes(id) && !/^\d\.\d+(\.[a-z])?$/.test(id)) problems.push(`${d}/${en}: unknown objective ${id}`); (has[part].get(id) || has[part].set(id, []).get(id)).push(d); }
    }
    const qf = here(`../lessons/${d}/questions.json`);
    if (!existsSync(qf)) continue;
    const src = readFileSync(here(`../lessons/${d}/sources.md`), "utf8");
    for (const q of JSON.parse(readFileSync(qf, "utf8")).questions) {
      // (a question marked with a topic is about the plan's P2b row, not its objective: not counted, facts review P8)
      if (!q.topic) questions.set(q.objective, (questions.get(q.objective) || 0) + 1);
      for (const s of String(q.source || "").split(/[;,]\s*/).filter(Boolean)) {
        if (/^(ifc|behaviour)-map\.md §\d+$/.test(s.trim())) { const [file, sec] = s.trim().split(" §"); if (!new RegExp("^## " + sec + "\\.", "m").test(readFileSync(here("../docs/" + file), "utf8"))) problems.push(`${q.id}: ${s} is not a section`); continue; }
        const m = /^(?:\.\.\/([^/]+)\/)?sources\.md#([A-Z]\d+)$/.exec(s.trim());
        if (!m) { problems.push(`${q.id}: source "${s}" is not sources.md#<row>`); continue; }
        const text = m[1] ? readFileSync(here(`../lessons/${m[1]}/sources.md`), "utf8") : src;
        if (!new RegExp("^\\| " + m[2] + " \\|", "m").test(text)) problems.push(`${q.id}: ${s} is not a row`);
      }
    }
  }

  const per = new Map(objectives.map(id => [id, { tutorials: has.tutorial.get(id) || [], mirrors: has.mirror.get(id) || [], questions: questions.get(id) || 0 }]));
  for (const [id, x] of per) {
    if (!x.tutorials.length) problems.push(`${id}: no tutorial`);
    if (!x.mirrors.length) problems.push(`${id}: no mirror task`);
    if (x.questions < 4) problems.push(`${id}: ${x.questions} questions (4 needed)`);
  }
  return { lessons, per, problems, questions: [...questions.values()].reduce((a, b) => a + b, 0) };
}
