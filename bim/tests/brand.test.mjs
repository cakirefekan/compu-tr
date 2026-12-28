// node bim/tests/brand.test.mjs: the tool's own files never name the program it prepares for or its maker
// (bim/README.md, p1-spec.md): no "bimapp" or "vendor", in any case, in any file under bim/public (a lessons/
// folder, if lessons are ever served from it, is learning material and may name them), nor in the site's settings.
// Third-party files in vendor/ are left as their authors wrote them (three.js's comments link to a renderer's blog)
// and are checked only for their names.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../public/", import.meta.url));
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== "lessons") walk(p); } else files.push(p); } };
const vendor = join(root, "vendor");
walk(root);
assert.ok(files.length > 20);
const bad = /bimapp|vendor/i;
for (const f of files) { assert.ok(!bad.test(f.slice(root.length)), "a file name: " + f); if (!f.startsWith(vendor)) assert.ok(!bad.test(readFileSync(f, "latin1")), "names the program: " + f.slice(root.length)); }
for (const f of ["../wrangler.jsonc", "../public/_headers"]) assert.ok(!bad.test(readFileSync(new URL(f, import.meta.url), "utf8")), f);
console.log("brand.test.mjs: ok (" + files.length + " files)");
