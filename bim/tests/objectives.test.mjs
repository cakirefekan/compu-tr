// node bim/tests/objectives.test.mjs: bim/docs/objectives.json, our curriculum, is well formed (ids of our own scheme,
// K + two-digit topic, then "." + a letter when the topic has several items; unique; every entry with its topic in
// both languages, domain, our own text in both languages, inP1, inP2a, inP2b and why; no source field), and every
// objective (all 65, each in exactly one of P1, P2a and P2b) is mapped in bim/tests/coverage.json to at least one test
// that exists ("file#name": the file has test("name", ...)) and to at least one browser check that does it through the
// interface ("bench/file.mjs#message": the file has ok(..., "message")).
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const list = JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8"));
const cov = JSON.parse(readFileSync(new URL("coverage.json", import.meta.url), "utf8"));
assert.ok(Array.isArray(list) && list.length > 40);
const ids = new Set();
for (const o of list) {
  assert.ok(typeof o.id === "string" && /^K\d\d(\.[a-z])?$/.test(o.id), "id " + o.id); assert.ok(!ids.has(o.id), "twice: " + o.id); ids.add(o.id);
  for (const k of ["topic", "topicTr", "domain", "text", "tr", "why"]) assert.ok(typeof o[k] === "string" && o[k].trim(), o.id + " " + k);
  assert.deepEqual(Object.keys(o).sort(), ["domain", "id", "inP1", "inP2a", "inP2b", "text", "topic", "topicTr", "tr", "why"], o.id + ": only our own fields");
  assert.equal(typeof o.inP1, "boolean", o.id + " inP1"); assert.equal(typeof o.inP2a, "boolean", o.id + " inP2a"); assert.equal(typeof o.inP2b, "boolean", o.id + " inP2b");
  assert.equal([o.inP1, o.inP2a, o.inP2b].filter(Boolean).length, 1, o.id + " in exactly one of P1, P2a, P2b");
}
const inP1 = list.filter(o => o.inP1).map(o => o.id), inP2a = list.filter(o => o.inP2a).map(o => o.id), inP2b = list.filter(o => o.inP2b).map(o => o.id);
assert.equal(inP1.length, 28); assert.equal(inP2a.length, 35); assert.deepEqual(inP2b, ["K18.a", "K18.b"]); assert.equal(list.length, 65);
// P2a's objectives of engineer B (text, tags, dimensions, schedules, detail items: p2a-spec.md §13) come with B's
// merge; until then their coverage may be missing. B empties this list when its coverage lands.
const PENDING_B = new Set();   // (engineer B's 17 objectives merged: none waiting)
const required = [...inP1, ...inP2a.filter(id => !PENDING_B.has(id)), ...inP2b];
assert.equal(required.length, 65, "every objective is required");
for (const id of required) assert.ok(Array.isArray(cov[id]) && cov[id].length, "no test for " + id);
for (const id of Object.keys(cov)) assert.ok(required.includes(id), "coverage of an objective not in the list: " + id);
const files = new Map();
for (const [id, tests] of Object.entries(cov)) for (const ref of tests) {
  const [file, name] = ref.split("#"), url = new URL(file, import.meta.url);
  assert.ok(existsSync(url), id + ": no file " + file);
  if (!files.has(file)) files.set(file, readFileSync(url, "utf8"));
  if (file.startsWith("bench/")) assert.ok(files.get(file).includes(JSON.stringify(name)), `${id}: ${file} has no check "${name}"`);
  else assert.ok(files.get(file).includes(`test(${JSON.stringify(name)}`), `${id}: ${file} has no test "${name}"`);
}
for (const id of required) {
  assert.ok(cov[id].some(r => !r.startsWith("bench/")), "no kernel test for " + id);
  assert.ok(cov[id].some(r => r.startsWith("bench/")), "no browser check for " + id);
}
// ---------- the done bar: the one test of the whole bar ----------
// every one of the 65 objectives is green on both sides: the tool (a kernel test and a browser check through the
// interface, coverage.json, checked above) and the lessons (a tutorial in the tool and at least four counted questions:
// lesson-bar.mjs; lesson 04's objectives count only where another lesson covers them).
const { lessonBar } = await import("./lesson-bar.mjs");
const bar = lessonBar(), red = [];
for (const o of list) {
  const c = cov[o.id] || [], l = bar.per.get(o.id), miss = [];
  if (!c.some(r => !r.startsWith("bench/"))) miss.push("kernel test");
  if (!c.some(r => r.startsWith("bench/"))) miss.push("browser check");
  if (!l || !l.tutorials.length) miss.push("tutorial");
  if (!l || l.questions < 4) miss.push(`questions (${l ? l.questions : 0} of 4)`);
  if (miss.length) red.push(o.id + ": " + miss.join(", "));
}
assert.deepEqual(red, [], "the done bar: every objective green\n" + red.join("\n"));
assert.deepEqual(bar.problems, [], "the lessons' own problems:\n" + bar.problems.join("\n"));
console.log(`objectives.test.mjs: done bar: all ${list.length} objectives green (kernel test, browser check, tutorial, >= 4 questions)`);
console.log(`objectives.test.mjs: ok (${inP1.length} objectives in P1, ${inP2a.length} in P2a, ${inP2b.length} in P2b: all ${required.length} covered${PENDING_B.size ? ", " + PENDING_B.size + " of them waiting for engineer B's merge" : ""}, ${Object.values(cov).flat().length} test references)`);
