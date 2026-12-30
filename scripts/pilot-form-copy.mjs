// node scripts/pilot-form-copy.mjs --out <folder> [--set "[VERİ SORUMLUSU]=…"]... [--core-consent] : the instructor's local copy of the
// tool and the pilot form (bim/pilot/egitmen-rehberi.md §2; legal-requirements.json N-CONTROLLER, G-SERVE-LOCAL).
// Copies bim/public into <folder> and fills the notice's placeholders there (bim/public/pilot/strings.js), so that
// the real names and contacts are only in that copy, never in the repository. <folder> must be outside this
// repository and any git working tree (the same rule as scripts/pilot-import.mjs). --core-consent: the lawyer bases
// the pilot itself on explicit consent; the copy's form then shows the second consent box (strings.js CORE_CONSENT).
// Serve the copy with a local server (bim/pilot/egitmen-rehberi.md §2); opened as a file, the browser blocks it.
import { cpSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { refuseFolder, REPO } from "./pilot-import.mjs";
import { PLACEHOLDERS } from "../bim/public/pilot/strings.js";

export function copyForm(out, values = {}, { coreConsent = false } = {}) {
  const why = refuseFolder(out); if (why) throw new Error(why);
  for (const k of Object.keys(values)) if (!PLACEHOLDERS.includes(k)) throw new Error("not a placeholder of the notice: " + k + " (" + PLACEHOLDERS.join(", ") + ")");
  const dir = resolve(out);
  cpSync(join(REPO, "bim", "public"), dir, { recursive: true });
  const f = join(dir, "pilot", "strings.js");
  let s = readFileSync(f, "utf8");
  // a value goes into a JS string in double quotes: no quote, backslash or line break
  for (const [k, v] of Object.entries(values)) { if (/["\\\n\r]/.test(v)) throw new Error("a value may not hold \", \\ or a line break: " + k); s = s.split(k).join(v); }
  if (coreConsent) { if (!s.includes("export const CORE_CONSENT = false;")) throw new Error("strings.js: CORE_CONSENT not found"); s = s.replace("export const CORE_CONSENT = false;", "export const CORE_CONSENT = true;"); }
  writeFileSync(f, s);
  return { dir, left: PLACEHOLDERS.filter(p => s.includes(p)) };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), values = {}; let out = null, coreConsent = false;
  for (let i = 0; i < a.length; i++) { if (a[i] === "--out") out = a[++i]; else if (a[i] === "--core-consent") coreConsent = true; else if (a[i] === "--set") { const [k, ...v] = a[++i].split("="); values[k] = v.join("="); } }
  try { const r = copyForm(out, values, { coreConsent }); console.error(`pilot-form-copy: copied to ${r.dir}${r.left.length ? "; still to fill: " + r.left.join(", ") : ""}`); }
  catch (e) { console.error("pilot-form-copy: refused: " + e.message); process.exitCode = 2; }
}
