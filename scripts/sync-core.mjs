// node scripts/sync-core.mjs [--check]
// compu.tr core (core/ at the repository's root) is the source of the modules more than one tool uses. A site is
// deployed alone from its own public/ folder (a Worker serves only its own assets), so each site carries a copy:
// this script writes core/ into every site's public/core/, byte for byte, and removes what core/ no longer has.
// No build step: the copy is the same files. core/README.md stays in core/ (the copies are served, the notes are not).
// Sites: 3d/public/core/ (3d.compu.tr) and bim/public/core/ (the BIM tool, not deployed yet) where bim/public/ exists.
// The modules find their vendor files beside them (../vendor/ from import.meta.url), so a site's public/vendor/ must
// hold what core/README.md lists. --check: writes nothing, says what differs, exit 1 when anything does.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["README.md"]);
export const SITES = ["3d/public", "bim/public"];
// the files of core/ that go to the sites: [relative name], sorted
export function coreFiles(dir = join(root, "core")) {
  const out = [];
  const walk = (d, rel) => { for (const f of readdirSync(d).sort()) { const p = join(d, f), r = rel ? rel + "/" + f : f; if (statSync(p).isDirectory()) walk(p, r); else if (!(rel === "" && SKIP.has(f)) && !f.startsWith(".")) out.push(r); } };
  walk(dir, ""); return out;
}
// what differs between core/ and a site's copy: [{file, why: "missing" | "changed" | "extra"}]
export function differences(site, base = root) {
  const src = join(base, "core"), dst = join(base, site, "core"), want = coreFiles(src), out = [];
  for (const f of want) { const d = join(dst, f); if (!existsSync(d)) out.push({ file: f, why: "missing" }); else if (!readFileSync(d).equals(readFileSync(join(src, f)))) out.push({ file: f, why: "changed" }); }
  if (existsSync(dst)) for (const f of coreFiles(dst)) if (!want.includes(f)) out.push({ file: f, why: "extra" });
  return out;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes("--check"); let bad = 0;
  for (const site of SITES.filter(s => existsSync(join(root, s)))) {
    const diff = differences(site);
    if (check) { for (const d of diff) console.log(`${site}/core/${d.file}: ${d.why}`); bad += diff.length; continue; }
    for (const d of diff) {
      const to = join(root, site, "core", d.file);
      if (d.why === "extra") rmSync(to); else { mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, readFileSync(join(root, "core", d.file))); }
      console.log(`${site}/core/${d.file}: ${d.why === "extra" ? "removed" : "written"}`);
    }
    console.log(`${site}/core: ${diff.length ? diff.length + " file(s) synced" : "already the same"} (core ${readFileSync(join(root, "core", "VERSION"), "utf8").trim()})`);
  }
  if (check && bad) { console.log("run: node scripts/sync-core.mjs"); process.exit(1); }
}
