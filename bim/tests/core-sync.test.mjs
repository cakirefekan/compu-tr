// node bim/tests/core-sync.test.mjs: bim/public/core/ is core/ (the repository's shared modules), byte for byte.
// If this fails, core/ changed and the copy did not follow: run node scripts/sync-core.mjs (from the repository's
// root) and commit both. Also: the placeholder page loads only core modules it can load without vendor files.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { differences, coreFiles } from "../../scripts/sync-core.mjs";
import { names } from "./brand-words.mjs";

const diff = differences("bim/public");
assert.deepEqual(diff, [], "bim/public/core/ is not core/: " + diff.map(d => d.file + " " + d.why).join(", ") + ". Run: node scripts/sync-core.mjs");
// the page's modules: in core, and none of them needs ../vendor/ (bim/public/vendor/ comes with the tool)
const page = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const want = JSON.parse(page.match(/const want = (\[[^\]]*\])/)[1]), files = coreFiles();
const needsVendor = (m, seen = new Set()) => { if (seen.has(m)) return false; seen.add(m); const s = readFileSync(new URL(`../public/core/${m}.js`, import.meta.url), "utf8"); return /from\s+["']\.\.\/vendor\/|import\(\s*["']\.\.\/vendor\//.test(s) || [...s.matchAll(/from\s+["']\.\/([a-z0-9]+)\.js["']/g)].some(x => needsVendor(x[1], seen)); };
for (const m of want) { assert.ok(files.includes(m + ".js"), "core has " + m); assert.ok(!needsVendor(m), m + " needs vendor files bim/public/ does not have yet"); }
const U = await import("../public/core/units.js");
assert.equal(U.parseLength("4,5 m", "cm"), 450);
// no other program's name or marks in the site's own files (bim/README.md: original interface; brand-words.mjs)
for (const f of ["public/index.html", "public/_headers", "wrangler.jsonc"]) assert.ok(!names(readFileSync(new URL("../" + f, import.meta.url), "utf8")), f + " names another program");
console.log("bim core sync: ok (" + files.length + " files)");
