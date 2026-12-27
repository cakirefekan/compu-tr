// node 3d/tests/words.test.mjs: each feature module (features.js) keeps its own words, WORDS = {tr, en}:
// the same keys in both, none empty; and it can be read without a page (its DOM work is in mount). And
// strings.js: no key twice in one list (the later one wins without a word: the heading "Özellikler" once
// read "Kalıp dikmeleri"), the same keys in both languages
import { FEATURES } from "../public/app/features.js";
import * as STR from "../public/app/strings.js";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
for (const f of FEATURES) {
  const url = new URL(`../public/app/${f}.js`, import.meta.url);
  assert.ok(existsSync(url), "a feature module is missing: " + f);
  const m = await import(url);
  assert.equal(typeof m.mount, "function", f + ": mount");
  assert.equal(!!m.css, existsSync(new URL(`../public/app/${f}.css`, import.meta.url)), f + ": css = true with app/" + f + ".css, and only then");
  assert.ok(m.WORDS && m.WORDS.tr && m.WORDS.en, f + ": WORDS");
  assert.deepEqual(Object.keys(m.WORDS.tr).sort(), Object.keys(m.WORDS.en).sort(), f + ": the same words in both languages");
  for (const l of ["tr", "en"]) for (const [k, v] of Object.entries(m.WORDS[l])) assert.ok(String(v).trim(), `${f}: ${l}.${k} is empty`);
}
// the keys of every { } of a source, as written: strings, comments and values stepped over
export function twice(src) {
  const re = /\/\/[^\n]*|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|[{}]|[A-Za-z_$][\w$]*/g, open = [], out = [];
  for (let m; (m = re.exec(src));) {
    const x = m[0];
    if (x === "{") open.push(new Set());
    else if (x === "}") open.pop();
    else if (/^["\w$]/.test(x) && /^\s*:/.test(src.slice(re.lastIndex, re.lastIndex + 9)) && open.length) {
      const key = x.replace(/^"|"$/g, ""), seen = open.at(-1);
      if (seen.has(key)) out.push(key + " (line " + src.slice(0, m.index).split("\n").length + ")");
      seen.add(key);
    }
  }
  return out;
}
assert.deepEqual(twice('x = { a: "b: 1, a: 2", "c": 1, d: { a: 1 }, c: 2 }'), ["c (line 1)"]);
assert.deepEqual(twice(readFileSync(new URL("../public/app/strings.js", import.meta.url), "utf8")), [], "a key twice in strings.js");
for (const n of ["S", "TIPS", "HINTS", "TOUCH"]) assert.deepEqual(Object.keys(STR[n].tr).sort(), Object.keys(STR[n].en).sort(), n + ": the same words in both languages");
// a hint for a finger is one of the hints, and names no key
for (const l of ["tr", "en"]) for (const [k, v] of Object.entries(STR.TOUCH[l])) { assert.ok(STR.HINTS[l][k], "TOUCH." + k); assert.ok(!/Enter|Esc|Shift|Tab\b|Alt\b|Backspace|ok tuş|arrow/.test(v), "TOUCH." + k + " names a key"); }
console.log("words ok");
