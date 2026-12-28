// node 3d/tests/core-sync.test.mjs: 3d/public/core/ (and bim/public/core/) is core/ (the repository's shared modules), byte for byte, and
// the old paths in app/ still give the same modules. If this fails, core/ changed and the copy did not follow:
// run node scripts/sync-core.mjs (from the repository's root) and commit both.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { differences, coreFiles, SITES } from "../../scripts/sync-core.mjs";

// every site's copy (3d/public, and bim/public where it exists), so the usual test loop catches a stale one too
for (const site of SITES.filter(s => s === "3d/public" || existsSync(new URL("../../" + s, import.meta.url)))) {
  const diff = differences(site);
  assert.deepEqual(diff, [], site + "/core/ is not core/: " + diff.map(d => d.file + " " + d.why).join(", ") + ". Run: node scripts/sync-core.mjs");
}
const files = coreFiles();
for (const f of ["VERSION", "mesh.js", "boolean.js", "pdf.js", "dxfout.js", "ifcstep.js", "zip.js", "units.js"]) assert.ok(files.includes(f), "core has " + f);
assert.match(readFileSync(new URL("../../core/VERSION", import.meta.url), "utf8"), /^\d+\.\d+\.\d+\n$/);

// core knows nothing of the tool: no import from app/, no page, no storage of its own
for (const f of files.filter(f => f.endsWith(".js"))) {
  const s = readFileSync(new URL("../../core/" + f, import.meta.url), "utf8");
  for (const m of s.matchAll(/(?:from\s+|import\()\s*["']([^"']+)["']/g)) assert.ok(/^\.\/[a-z0-9]+\.js$|^\.\.\/vendor\/|^node:/.test(m[1]), `core/${f} imports ${m[1]}: only other core modules, ../vendor/ and node: (in node only)`);
  assert.ok(!/\b(document|window|localStorage|sessionStorage|indexedDB)\b\s*[.[]/.test(s.replace(/\/\/.*$/gm, "")), `core/${f} uses the page`);
}

// the moved modules' old paths (a tab still running an older copy asks for them): the same module
const moved = ["units", "mesh", "curve", "shape", "boolean", "zip", "mp4", "dxf", "dxfout", "plan2d", "roofplan"];
for (const m of moved) {
  const [a, b] = await Promise.all([import(`../public/app/${m}.js`), import(`../public/core/${m}.js`)]);
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), m + ": the same names");
  for (const k of Object.keys(b)) assert.equal(a[k], b[k], m + "." + k + " is the core's");
}
// pdf.js stays the tool's: the core's writer with the tool's layers and name
const [P, CP] = [await import("../public/app/pdf.js"), await import("../public/core/pdf.js")];
for (const k of Object.keys(CP)) if (k !== "sheetsPdf" && k !== "docPdf") assert.equal(P[k], CP[k], "pdf." + k);
assert.equal(P.PDF_ROLES["ink-hatch"], "hatch"); assert.ok(!("PDF_ROLES" in CP), "the core knows no tool's classes");
// ifc.js keeps exporting what it exported
const I = await import("../public/app/ifc.js"), IS = await import("../public/core/ifcstep.js");
for (const k of ["globalId", "stepText", "prism"]) assert.equal(I[k], IS[k], "ifc." + k);
console.log("core sync: ok (" + files.length + " files)");
