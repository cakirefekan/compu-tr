// node bim/tests/objectives.test.mjs: bim/docs/objectives.json is well formed (ids unique, every entry with its
// domain, our own short text, its source, inP1 and why), and every objective P1 takes on is mapped in
// bim/tests/coverage.json to at least one test that exists ("file#name": the file has test("name", ...)) and to at
// least one browser check that does it through the interface ("bench/file.mjs#message": the file has ok(..., "message")).
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const list = JSON.parse(readFileSync(new URL("../docs/objectives.json", import.meta.url), "utf8"));
const cov = JSON.parse(readFileSync(new URL("coverage.json", import.meta.url), "utf8"));
assert.ok(Array.isArray(list) && list.length > 40);
const ids = new Set();
for (const o of list) {
  assert.ok(typeof o.id === "string" && /^\d\.\d+(\.[a-z])?$/.test(o.id), "id " + o.id); assert.ok(!ids.has(o.id), "twice: " + o.id); ids.add(o.id);
  for (const k of ["domain", "text", "why"]) assert.ok(typeof o[k] === "string" && o[k].trim(), o.id + " " + k);
  assert.match(o.source, /^https:\/\//, o.id + " source"); assert.equal(typeof o.inP1, "boolean", o.id + " inP1");
}
const inP1 = list.filter(o => o.inP1).map(o => o.id);
assert.equal(inP1.length, 28);
for (const id of inP1) assert.ok(Array.isArray(cov[id]) && cov[id].length, "no test for " + id);
for (const id of Object.keys(cov)) assert.ok(inP1.includes(id), "coverage of an objective not in P1: " + id);
const files = new Map();
for (const [id, tests] of Object.entries(cov)) for (const ref of tests) {
  const [file, name] = ref.split("#"), url = new URL(file, import.meta.url);
  assert.ok(existsSync(url), id + ": no file " + file);
  if (!files.has(file)) files.set(file, readFileSync(url, "utf8"));
  if (file.startsWith("bench/")) assert.ok(files.get(file).includes(JSON.stringify(name)), `${id}: ${file} has no check "${name}"`);
  else assert.ok(files.get(file).includes(`test(${JSON.stringify(name)}`), `${id}: ${file} has no test "${name}"`);
}
for (const id of inP1) {
  assert.ok(cov[id].some(r => !r.startsWith("bench/")), "no kernel test for " + id);
  assert.ok(cov[id].some(r => r.startsWith("bench/")), "no browser check for " + id);
}
console.log(`objectives.test.mjs: ok (${inP1.length} objectives in P1, ${Object.values(cov).flat().length} test references)`);
