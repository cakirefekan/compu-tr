// node 3d/tests/zoning-en.test.mjs: the English UI says the zoning figures in English words (site coverage, floor
// area ratio, maximum height), never the Turkish acronyms TAKS, KAKS, Hmax; the Turkish UI keeps them. The check
// functions taks() / kaks() / hmax() and the data keys stay as they are.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as STR from "../public/app/strings.js";
import * as RU from "../public/app/rules.js";
import * as LI from "../public/app/lists.js";
import * as AU from "../public/app/audit.js";
import * as SE from "../public/app/setup.js";
import { STYLES } from "../public/app/styles.js";
import { parseRules, evaluate, prepare } from "../public/app/checks.js";
import { siteSVG } from "../public/app/sitesvg.js";
import * as SC from "../public/app/scene.js";
import * as AR from "../public/app/areas.js";

const BAD = /\b(TAKS|KAKS|Hmax)\b/;
const walk = (x, path, out) => {
  if (typeof x === "string") { if (BAD.test(x)) out.push(path + ": " + x); }
  else if (Array.isArray(x)) x.forEach((v, i) => walk(v, path + "[" + i + "]", out));
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, path + "." + k, out);
  else if (typeof x === "function") { try { walk(x(1, false), path + "()", out); } catch { } }
  return out;
};
const tables = { "strings.S": STR.S, "strings.TIPS": STR.TIPS, "strings.HINTS": STR.HINTS, "rules": RU.WORDS, "lists": LI.WORDS, "audit": AU.WORDS, "setup": SE.WORDS };
for (const [name, t] of Object.entries(tables)) {
  assert.deepEqual(walk(t.en, name + ".en", []), [], "English entries with a Turkish acronym");
  if (["strings.S", "rules", "lists", "audit", "setup"].includes(name)) assert.ok(walk(t.tr, name + ".tr", []).length, name + ": the Turkish keeps TAKS / KAKS");
}
assert.deepEqual(STYLES.flatMap((s, i) => walk(s.en, `styles[${i}].en`, [])), []);

// the checks: English labels, same functions
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
const rules = parseRules("taks() <= 0.01\nkaks() <= 0.01\nhmax() <= 1");
await prepare(rules);
const state = { scene: ex, unit: "m", selected: [], view: "", views: new Set(), exported: new Set() };
const en = evaluate(rules, state, "en").results.map(r => r.text), tr = evaluate(rules, state, "tr").results.map(r => r.text);
assert.deepEqual(en.map(t => t.split(":")[0]), ["Site coverage", "Floor area ratio", "Maximum height"]);
assert.deepEqual(tr.map(t => t.split(":")[0]), ["TAKS", "KAKS", "Bina yüksekliği (Hmax)"]);

// Alan / Emsal: the rows' labels follow the language
const te = await LI.areaTable(ex, "en"), tt = await LI.areaTable(ex, "tr");
const lab = (t, k) => t.rows.find(r => r.key === k).cells.storey;
assert.equal(lab(te, "taks"), "Site coverage"); assert.equal(lab(te, "kaks"), "Floor area ratio");
assert.equal(lab(tt, "taks"), "TAKS"); assert.equal(lab(tt, "kaks"), "KAKS");
assert.ok(!BAD.test(LI.areaCSV(te, "en")), "the English CSV");

// the site sheet's text in English
const svg = siteSVG(ex, { scale: 200, paper: "A3", lang: "en", imar: AR.imar(ex) });
assert.ok(!BAD.test(svg.replace(/<[^>]*>/g, " ")), "the English site sheet");
console.log("zoning-en: ok");
