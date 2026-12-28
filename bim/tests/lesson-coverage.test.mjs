// node bim/tests/lesson-coverage.test.mjs: the P1 and P2a done bars for the lessons (bim/lessons/README.md): every
// in-P1 and in-P2a objective of docs/objectives.json has a tutorial that teaches it in the tool, a mirror task in the other program
// whose front matter names it, and at least four questions tied to it; the TR and EN files of a part name the same
// objectives; every question's source is a row of its lesson's sources.md (or of a lesson it names) or a section of docs/ifc-map.md
// or docs/behaviour-map.md.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
const here = (p) => new URL(p, import.meta.url);
const objectives = JSON.parse(readFileSync(here("../docs/objectives.json"), "utf8")).filter(o => o.inP1 || o.inP2a).map(o => o.id);
const lessons = readdirSync(here("../lessons/")).filter(d => /^\d\d-/.test(d));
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
    questions.set(q.objective, (questions.get(q.objective) || 0) + 1);
    for (const s of String(q.source || "").split(/[;,]\s*/).filter(Boolean)) {
      if (/^(ifc|behaviour)-map\.md §\d+$/.test(s.trim())) { const [file, sec] = s.trim().split(" §"); if (!new RegExp("^## " + sec + "\\.", "m").test(readFileSync(here("../docs/" + file), "utf8"))) problems.push(`${q.id}: ${s} is not a section`); continue; }
      const m = /^(?:\.\.\/([^/]+)\/)?sources\.md#([A-Z]\d+)$/.exec(s.trim());
      if (!m) { problems.push(`${q.id}: source "${s}" is not sources.md#<row>`); continue; }
      const text = m[1] ? readFileSync(here(`../lessons/${m[1]}/sources.md`), "utf8") : src;
      if (!new RegExp("^\\| " + m[2] + " \\|", "m").test(text)) problems.push(`${q.id}: ${s} is not a row`);
    }
  }
}
for (const id of objectives) {
  if (!has.tutorial.get(id)) problems.push(`${id}: no tutorial`);
  if (!has.mirror.get(id)) problems.push(`${id}: no mirror task`);
  if ((questions.get(id) || 0) < 4) problems.push(`${id}: ${questions.get(id) || 0} questions (4 needed)`);
}
assert.deepEqual(problems, [], "the done bar (P1, P2a):\n" + problems.join("\n"));
console.log(`lesson-coverage: ok (${objectives.length} objectives, ${lessons.length} lessons, ${[...questions.values()].reduce((a, b) => a + b, 0)} questions)`);
