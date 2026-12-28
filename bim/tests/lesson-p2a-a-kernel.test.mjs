// node bim/tests/lesson-p2a-a-kernel.test.mjs: lesson 08's tutorial (lessons/08-modify-tools/en/1-tutorial.md) built
// with the kernel's modify tools, step by step with the lesson's numbers, and exported by the tool's own IFC writer,
// passes lesson 08's mirror-task check (checks-p2a-a.js): the tutorial and the mirror task ask for the same model.
// The kernel is read from BIM_APP (a folder URL or path ending in /app/) when it is set, else from this branch's
// public/app/ (where modify.js is missing, as on an older branch, the test says so and passes).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import { checkMirror08, report } from "../public/app/check/checks-p2a-a.js";

const env = process.env.BIM_APP;
const APP = env ? (/^file:/.test(env) ? new URL(env) : pathToFileURL(env.replace(/\/?$/, "/"))) : new URL("../public/app/", import.meta.url);
if (!existsSync(fileURLToPath(new URL("modify.js", APP)))) {
  console.log("lesson-p2a-a-kernel: skipped (modify.js has not landed in " + fileURLToPath(APP) + ")");
} else {
  const M = await import(new URL("model.js", APP));
  const { evaluate } = await import(new URL("evaluate.js", APP));
  const { ifc } = await import(new URL("ifc.js", APP));
  const X = await import(new URL("modify.js", APP));
  const VM = M.VM || await import(new URL("views/model.js", APP));
  const tn = (p, c, k) => { for (const f of p.families) if (f.category === c) for (const t of f.types) if (t.name === k) return t.id; throw new Error(k); };
  const ev = (p) => evaluate(p);

  // 1. project, grids, a wall type
  let p = M.createProject({ name: "L08 Modify", guid: "g8", date: new Date(0) }), id, ids;
  const [l0, l1] = M.levels(p).map(l => l.id);
  const grid = {};
  for (const [n, x] of [["1", 0], ["2", 500], ["3", 1000]]) { [p, grid[n]] = M.addGrid(p, { a: [x, -100], b: [x, 700] }); p = M.setParam(p, grid[n], "name", n); }
  for (const [n, y] of [["A", 0], ["B", 600]]) { [p, grid[n]] = M.addGrid(p, { a: [-100, y], b: [1100, y] }); p = M.setParam(p, grid[n], "name", n); }
  const [p1, wt] = M.duplicateType(p, tn(p, "wall", "type.wall.brick19plaster"), "L08-WALL"); p = p1;
  const wall = (a, b, level = l0) => { const r = M.addWall(p, { type: wt, a, b, level, values: { topConstraint: level === l0 ? l1 : null, ...(level === l0 ? {} : { unconnectedHeight: 300 }) } }); p = r[0]; return r[1]; };

  // 2. trim/extend to a corner
  const bottom = wall([50, 0], [950, 0]), right = wall([1000, 50], [1000, 550]), top = wall([950, 600], [50, 600]), left = wall([0, 550], [0, 50]);
  p = X.trimExtend(p, ev(p), { mode: "corner", a: { id: bottom, keep: [500, 0] }, b: { id: right, keep: [1000, 300] } });
  p = X.trimExtend(p, ev(p), { mode: "corner", a: { id: right, keep: [1000, 300] }, b: { id: top, keep: [500, 600] } });
  p = X.trimExtend(p, ev(p), { mode: "corner", a: { id: top, keep: [500, 600] }, b: { id: left, keep: [0, 300] } });
  p = X.trimExtend(p, ev(p), { mode: "corner", a: { id: left, keep: [0, 300] }, b: { id: bottom, keep: [500, 0] } });

  // 3. align the inner wall's centre to grid 2
  const inner = wall([480, 150], [480, 450]);
  const plan = VM.views(p).find(v => v.kind === "plan" && v.level === l0).id;
  p = X.align(p, ev(p), { view: plan, reference: { el: grid["2"], kind: "grid" }, target: { el: inner, kind: "center" } });

  // 4. offset a copy 200 cm to the right; extend both to the top wall, the inner one to the bottom wall
  [p, ids] = X.offset(p, ev(p), { ids: [inner], dist: 200, side: [600, 300], copy: true }); const copy = ids[0];
  p = X.trimExtend(p, ev(p), { mode: "multiple", boundary: top, targets: [{ id: inner, keep: [500, 200] }, { id: copy, keep: [700, 200] }] });
  p = X.trimExtend(p, ev(p), { mode: "single", boundary: bottom, target: { id: inner, keep: [500, 400] } });

  // 5. mirror a turned column and an arm wall about y = 300
  p = M.loadFamily(p, "column.rect")[0];
  const colType = (code) => { const r = M.duplicateType(p, tn(p, "column", "type.column.40x40"), code); p = r[0]; return r[1]; };
  const mir = colType("L08-MIR"), lin = colType("L08-LIN"), rad = colType("L08-RAD");
  let c; [p, c] = M.addColumn(p, { type: mir, at: [1250, 150], level: l0 }); p = M.rotate(p, [c], [1250, 150], 30);
  const arm = wall([1100, 100], [1400, 100]);
  [p] = X.mirror(p, ev(p), [c, arm], { a: [1100, 300], b: [1400, 300] });

  // 6. split the right wall at its middle, the bottom wall with a 2 cm gap
  [p] = X.split(p, ev(p), right, [1000, 300]);
  [p] = X.split(p, ev(p), bottom, [250, 0], { gap: 2 });

  // 7. a linear array of 5 and a radial array of 6
  [p, c] = M.addColumn(p, { type: lin, at: [0, -200], level: l0 });
  [p] = X.array(p, ev(p), [c], { kind: "linear", vector: [300, 0], count: 5, moveTo: "second" });
  [p, c] = M.addColumn(p, { type: rad, at: [-300, 300], level: l0 });
  [p] = X.array(p, ev(p), [c], { kind: "radial", center: [-500, 300], angle: 60, count: 6, moveTo: "second" });

  // 8. scale a 300 cm wall by 2 about its start
  const sc = wall([200, 900], [500, 900]);
  p = X.scale(p, ev(p), [sc], [200, 900], 2);

  // 9. pin the left wall: a move is refused
  p = X.pin(p, [left]);
  assert.throws(() => M.move(p, [left], [10, 0]), (e) => e.code === "PINNED");

  // 10. the two inner walls pasted aligned to Level 1
  const cb = X.clip(p, [inner, copy], plan);
  [p] = X.pasteAligned(p, ev(p), cb, { mode: "levels", levels: [l1] });

  // 11. the tool's IFC passes lesson 08's check
  const r = checkMirror08(ifc(p, ev(p), { date: new Date(0), lang: "en" }));
  const bad = r.results.filter(x => !x.ok);
  assert.deepEqual(bad.filter(x => x.severity === "error").map(x => x.id), [], report(r, "en"));
  console.log("lesson-p2a-a-kernel: ok (lesson 08's tutorial built with the kernel passes its check" + (bad.length ? "; warnings: " + bad.map(x => x.id).join(", ") : "") + ")");
}
