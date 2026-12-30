// Writes compu.tr's mark (brand/mark.js) where each site serves it from its own origin, and the sites'
// icons as still forms of it. Run after editing brand/mark.js:  node brand/sync.mjs [home|ide|3d|learn ...]
// (no argument: all of them). It changes nothing when nothing changed; node brand/sync.mjs --check fails
// when a copy differs from the source (for a test or a deploy step).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { iconFile } from "./mark.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "brand/mark.js"), "utf8");
const SITES = {
  home: { mark: "home/public/mark.js", icon: "home/public/icon.svg", kind: "compu" },
  ide: { mark: "public/app/mark.js", icon: "public/app/icon.svg", kind: "ide" },
  "3d": { mark: "3d/public/app/mark.js", icon: "3d/public/icon.svg", kind: "3d" },
  // learn.compu.tr draws the mark when it is built (learn/scripts/build.mjs): only its icon is a copy
  learn: { icon: "learn/site/icon.svg", kind: "learn" },
};
const args = process.argv.slice(2);
const check = args.includes("--check");
const which = args.filter((a) => !a.startsWith("--"));
let bad = 0;
for (const [name, s] of Object.entries(SITES)) {
  if (which.length && !which.includes(name)) continue;
  for (const [file, text] of [[s.mark, src], [s.icon, iconFile(s.kind)]]) {
    if (!file) continue;
    const path = join(root, file);
    const old = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (old === text) continue;
    if (check) { console.log("differs: " + file); bad++; continue; }
    writeFileSync(path, text);
    console.log("wrote " + file);
  }
}
if (check && bad) process.exit(1);
