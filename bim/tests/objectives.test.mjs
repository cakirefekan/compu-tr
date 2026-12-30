// node bim/tests/objectives.test.mjs: bim/docs/objectives.json, our curriculum, is well formed (ids of our own scheme,
// K + two-digit topic, then "." + a letter when the topic has several items; unique; every entry with its topic in
// both languages, domain, our own text in both languages, inP1, inP2a, inP2b and why; no source field; inL1, inL3 and
// concept when true), and every objective (77: 65 in P1, P2a and P2b, 6 of level 1, lessons 16 and 17, and 6 of level
// 3, lesson 18 the capstone and lesson 25 the portfolio; each in exactly one) is mapped in bim/tests/coverage.json to at least one test
// that exists ("file#name": the file has test("name", ...)) and to at least one browser check that does it through the
// interface ("bench/file.mjs#message": the file has ok(..., "message")).
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const list = JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8"));
const OPTIONAL = ["inL1", "inL3", "concept"];
const cov = JSON.parse(readFileSync(new URL("coverage.json", import.meta.url), "utf8"));
assert.ok(Array.isArray(list) && list.length > 40);
const ids = new Set();
for (const o of list) {
  assert.ok(typeof o.id === "string" && /^K\d\d(\.[a-z])?$/.test(o.id), "id " + o.id); assert.ok(!ids.has(o.id), "twice: " + o.id); ids.add(o.id);
  for (const k of ["topic", "topicTr", "domain", "text", "tr", "why"]) assert.ok(typeof o[k] === "string" && o[k].trim(), o.id + " " + k);
  // (level 1's completion, lessons 16-17: "inL1": true; "concept": true marks an objective of knowledge only, which
  // the tool does not do: its kernel side is a test of the lesson's text and it has no browser check)
  for (const k of OPTIONAL) if (k in o) assert.equal(o[k], true, o.id + " " + k + " is true when given");
  assert.deepEqual(Object.keys(o).filter(k => !OPTIONAL.includes(k)).sort(), ["domain", "id", "inP1", "inP2a", "inP2b", "text", "topic", "topicTr", "tr", "why"], o.id + ": only our own fields");
  assert.equal(typeof o.inP1, "boolean", o.id + " inP1"); assert.equal(typeof o.inP2a, "boolean", o.id + " inP2a"); assert.equal(typeof o.inP2b, "boolean", o.id + " inP2b");
  // (level 3: "inL3": true; lesson 18's capstone K21.a to K21.c, lesson 25's portfolio K21.p to K21.r)
  assert.equal([o.inP1, o.inP2a, o.inP2b, !!o.inL1, !!o.inL3].filter(Boolean).length, 1, o.id + " in exactly one of P1, P2a, P2b, L1, L3");
  assert.ok(!o.concept || o.inL1 || o.inL3, o.id + ": only levels 1 and 3 have objectives of knowledge only");
}
const inP1 = list.filter(o => o.inP1).map(o => o.id), inP2a = list.filter(o => o.inP2a).map(o => o.id), inP2b = list.filter(o => o.inP2b).map(o => o.id), inL1 = list.filter(o => o.inL1).map(o => o.id), inL3 = list.filter(o => o.inL3).map(o => o.id);
const concept = new Set(list.filter(o => o.concept).map(o => o.id));
assert.equal(inP1.length, 28); assert.equal(inP2a.length, 35); assert.deepEqual(inP2b, ["K18.a", "K18.b"]); assert.equal(list.length, 65 + inL1.length + inL3.length);
// level 1: lesson 16 (openBIM and IFC) and lesson 17 (ISO 19650)
assert.deepEqual(inL1, ["K19.a", "K19.b", "K19.c", "K20.a", "K20.b", "K20.c"]); assert.deepEqual([...concept], ["K20.a", "K20.b", "K21.c", "K21.r"]);
// level 3: lesson 18 (the capstone projects) and lesson 25 (the portfolio)
assert.deepEqual(inL3, ["K21.a", "K21.b", "K21.c", "K21.p", "K21.q", "K21.r"]);
// P2a's objectives of engineer B (text, tags, dimensions, schedules, detail items: p2a-spec.md §13) come with B's
// merge; until then their coverage may be missing. B empties this list when its coverage lands.
const PENDING_B = new Set();   // (engineer B's 17 objectives merged: none waiting)
const required = [...inP1, ...inP2a.filter(id => !PENDING_B.has(id)), ...inP2b, ...inL1, ...inL3];
assert.equal(required.length, list.length, "every objective is required");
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
  if (concept.has(id)) assert.ok(!cov[id].some(r => r.startsWith("bench/")), id + ": knowledge only, so no browser check is claimed");
  else assert.ok(cov[id].some(r => r.startsWith("bench/")), "no browser check for " + id);
}
// ---------- the done bar: the one test of the whole bar ----------
// every one of the 77 objectives is green on both sides: the tool (a kernel test and a browser check through the
// interface, coverage.json, checked above) and the lessons (a tutorial in the tool and at least four counted questions:
// lesson-bar.mjs; lesson 04's objectives count only where another lesson covers them).
const { lessonBar } = await import("./lesson-bar.mjs");
const bar = lessonBar(), red = [];
for (const o of list) {
  const c = cov[o.id] || [], l = bar.per.get(o.id), miss = [];
  if (!c.some(r => !r.startsWith("bench/"))) miss.push("kernel test");
  if (!o.concept && !c.some(r => r.startsWith("bench/"))) miss.push("browser check");
  if (!l || !l.tutorials.length) miss.push("tutorial");
  if (!l || l.questions < 4) miss.push(`questions (${l ? l.questions : 0} of 4)`);
  if (miss.length) red.push(o.id + ": " + miss.join(", "));
}
assert.deepEqual(red, [], "the done bar: every objective green\n" + red.join("\n"));
assert.deepEqual(bar.problems, [], "the lessons' own problems:\n" + bar.problems.join("\n"));
console.log(`objectives.test.mjs: done bar: all ${list.length} objectives green (kernel test, browser check unless knowledge only, tutorial, >= 4 questions)`);
console.log(`objectives.test.mjs: ok (${inP1.length} objectives in P1, ${inP2a.length} in P2a, ${inP2b.length} in P2b, ${inL1.length} in level 1's completion, ${inL3.length} in level 3, ${concept.size} of knowledge only in all: all ${required.length} covered${PENDING_B.size ? ", " + PENDING_B.size + " of them waiting for engineer B's merge" : ""}, ${Object.values(cov).flat().length} test references)`);
