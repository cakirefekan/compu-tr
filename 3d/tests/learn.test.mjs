// node 3d/tests/learn.test.mjs: the "?" menu and the command search send the lessons to learn.compu.tr on the
// published site; the dev server's test pages (/__tests/, not deployed) are offered only on localhost.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { LEARN, devHost } from "../public/app/strings.js";
for (const k of ["tr", "en"]) assert.match(LEARN[k], /^https:\/\/learn\.compu\.tr\//, "lessons link " + k);
assert.equal(devHost(), false, "node is no dev host");
const src = (f) => readFileSync(new URL("../public/app/" + f, import.meta.url), "utf8");
for (const f of ["ui.js", "palette.js"]) {
  const s = src(f);
  for (const m of s.matchAll(/__tests\//g)) {
    const before = s.slice(Math.max(0, m.index - 600), m.index);
    assert.ok(/devHost\(\)/.test(before), f + ": a /__tests/ link outside devHost()");
  }
  assert.ok(/LEARN\[ui\]/.test(s), f + ": uses LEARN");
}
console.log("learn: ok");
