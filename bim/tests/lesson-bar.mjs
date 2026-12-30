// The lesson side of the done bar, shared by bim/tests/lesson-coverage.test.mjs and the one done-bar test in
// bim/tests/objectives.test.mjs: for every objective of docs/objectives.json (our curriculum), the lessons whose
// tutorial names it in its front matter, and how many questions are tied to it; and the problems found on the way
// (TR and EN front matter that differ, unknown objectives, a question's source that is not a section of our docs).
// Lesson 04 does not exist yet (it waits for the try-out session, bim/lessons/README.md): a folder 04-… is not counted,
// so its objectives are green only when another lesson covers them. Questions marked with a topic are not counted.
// A question's source is optional; when it is given it names a section of docs/behaviour-map.md or docs/ifc-map.md, or
// a row of a lesson's sources.md while that file is still there (where our rules came from is kept outside the repo).
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const here = (p) => new URL(p, import.meta.url);
export const objectives = JSON.parse(readFileSync(here("../docs/objectives.json"), "utf8")).map(o => o.id);
export const ID = /^K\d\d(\.[a-z])?$/;
export function lessonBar() {
  const lessons = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d) && !d.startsWith("04-"));
  const front = (file) => { const t = readFileSync(file, "utf8"), m = /^---\n([\s\S]*?)\n---/.exec(t); assert.ok(m, file + ": front matter"); const o = /^objectives:\s*\[(.*)\]\s*$/m.exec(m[1]); assert.ok(o, file + ": objectives"); return o[1].split(",").map(s => s.trim()).filter(Boolean); };
  const tutorials = new Map(), questions = new Map(), problems = [];
  for (const d of lessons) {
    const fe = here(`../lessons/${d}/en/1-tutorial.md`), ft = here(`../lessons/${d}/tr/1-ogretici.md`);
    if (existsSync(fe)) {
      const a = front(fe), b = front(ft);
      assert.deepEqual([...b].sort(), [...a].sort(), `${d}: en/1-tutorial.md and tr/1-ogretici.md name the same objectives`);
      for (const id of a) { if (!objectives.includes(id)) problems.push(`${d}/en/1-tutorial.md: unknown objective ${id}`); (tutorials.get(id) || tutorials.set(id, []).get(id)).push(d); }
    }
    const qf = here(`../lessons/${d}/questions.json`);
    if (!existsSync(qf)) continue;
    const sf = here(`../lessons/${d}/sources.md`), src = existsSync(sf) ? readFileSync(sf, "utf8") : null;
    for (const q of JSON.parse(readFileSync(qf, "utf8")).questions) {
      if (!objectives.includes(q.objective)) problems.push(`${q.id}: unknown objective ${q.objective}`);
      // (a question marked with a topic is about the plan's P2b row, not its objective: not counted, facts review P8)
      if (!q.topic) questions.set(q.objective, (questions.get(q.objective) || 0) + 1);
      for (const s of String(q.source || "").split(/[;,]\s*/).filter(Boolean)) {
        if (/^(ifc|behaviour)-map\.md §\d+$/.test(s.trim())) { const [file, sec] = s.trim().split(" §"); if (!new RegExp("^## " + sec + "\\.", "m").test(readFileSync(here("../docs/" + file), "utf8"))) problems.push(`${q.id}: ${s} is not a section`); continue; }
        const m = /^(?:\.\.\/([^/]+)\/)?sources\.md#([A-Z]\d+)$/.exec(s.trim());
        if (!m) { problems.push(`${q.id}: source "${s}" is not a section of our docs`); continue; }
        const other = m[1] ? here(`../lessons/${m[1]}/sources.md`) : null, text = other ? (existsSync(other) ? readFileSync(other, "utf8") : null) : src;
        if (text == null) { problems.push(`${q.id}: ${s}, but that sources.md is gone (drop the reference)`); continue; }
        if (!new RegExp("^\\| " + m[2] + " \\|", "m").test(text)) problems.push(`${q.id}: ${s} is not a row`);
      }
    }
  }
  const per = new Map(objectives.map(id => [id, { tutorials: tutorials.get(id) || [], questions: questions.get(id) || 0 }]));
  for (const [id, x] of per) {
    if (!x.tutorials.length) problems.push(`${id}: no tutorial`);
    if (x.questions < 4) problems.push(`${id}: ${x.questions} questions (4 needed)`);
  }
  return { lessons, per, problems, questions: [...questions.values()].reduce((a, b) => a + b, 0) };
}
