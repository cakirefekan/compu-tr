// node bim/tests/brand.test.mjs [--tool]: the BIM path names no other program, its maker, a certification body or their
// sites, nor the program's own file types (the user's decision, 2026-12-29; the list is bim/tests/brand-words.mjs) in any
// file under bim/ and in no file name: the tool (bim/public, its settings), the docs, the tests, the READMEs and the
// lessons (the hidden practice exam included). Third-party files in public/vendor/ are left as their authors wrote
// them and are checked only for their names. Binary files (PDF and image fixtures) are read for the names only.
// Any hit fails the test, in bim/lessons as anywhere else. --tool checks only outside bim/lessons (a quicker check of
// the tool, the docs and the tests).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { brandCount, disguises } from "./brand-words.mjs";
// the check itself: every disguised form of a listed word is caught, and words that only look close are not
for (const d of disguises()) assert.ok(brandCount(d) > 0, "a disguised form is caught: " + JSON.stringify([...d].map(c => c.codePointAt(0).toString(16))));
for (const w of ["IFCMEASUREWITHUNIT", "revId", "revision", "certified", "persona", "acute", "cart", "Forte", "surfa", "rvalue"]) assert.equal(brandCount(w), 0, w);
const root = fileURLToPath(new URL("../", import.meta.url));
const vendor = join(root, "public", "vendor");
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== "node_modules") walk(p); } else files.push(p); } };
walk(root);
assert.ok(files.length > 300, "bim/ has its files");
const BINARY = /\.(pdf|png|jpe?g|gif|webp|ico|woff2?|ttf|otf|zip|gz|wasm)$/i;
const hits = new Map();
for (const f of files) {
  const rel = relative(root, f);
  const bin = BINARY.test(f), n = brandCount(rel) + (f.startsWith(vendor) ? 0 : brandCount(readFileSync(f, bin ? "latin1" : "utf8"), bin));
  if (n) hits.set(rel, n);
}
const lessons = [...hits].filter(([f]) => f.startsWith("lessons/")), tool = [...hits].filter(([f]) => !f.startsWith("lessons/"));
const list = (xs) => xs.map(([f, n]) => `  ${String(n).padStart(4)}  bim/${f}`).join("\n");
assert.ok(!tool.length, "outside bim/lessons, files that name them (count per file):\n" + list(tool));
console.log(`brand.test.mjs: outside bim/lessons clean (${files.length - files.filter(f => relative(root, f).startsWith("lessons/")).length} files)`);
if (process.argv.includes("--tool")) process.exit(0);
assert.ok(!lessons.length, `in bim/lessons, files that name them (${lessons.reduce((s, [, n]) => s + n, 0)} names, count per file):\n` + list(lessons));
console.log(`brand.test.mjs: ok (${files.length} files, bim/lessons included)`);
