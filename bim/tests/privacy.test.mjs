// node bim/tests/privacy.test.mjs: the terms and privacy page (public/sartlar, Turkish and English) has no script and
// loads nothing from elsewhere; every browser storage key the site's code uses is found by reading the code and is
// named on both pages; the placeholders are there; no other program's name; "Delete saved work" deletes exactly the
// tool's keys.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { names } from "./brand-words.mjs";

const pub = fileURLToPath(new URL("../public/", import.meta.url));
const read = (f) => readFileSync(join(pub, f), "utf8");
const pages = { tr: read("sartlar/index.html"), en: read("sartlar/en/index.html") };
const css = read("sartlar/sartlar.css");

for (const [l, html] of Object.entries(pages)) {
  assert.ok(html.includes(`<html lang="${l}">`), l + ": its language");
  assert.ok(!/<script|<iframe|<img|<form|\son\w+=|javascript:|\sstyle=/i.test(html), l + ": no script, frame, image, form or inline style");
  assert.ok(html.includes(`content="default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'"`), l + ": the strict policy");
  assert.ok(!/https?:|\/\/[a-z]/i.test(html), l + ": no address of another site");
  for (const [, h] of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
    if (h.startsWith("#")) { assert.ok(html.includes(`id="${h.slice(1)}"`), l + ": the anchor " + h); continue; }
    assert.ok(h.startsWith("/"), l + ": a path of this site: " + h);
    assert.ok(existsSync(join(pub, h.split("?")[0].replace(/\/$/, "/index.html"))), l + ": no file for " + h);
  }
  // contact, host and effective date filled in by the owner on publishing (30.12.2026)
  for (const p of ["merhaba@compu.tr", "Cloudflare", "30.12.2026"]) assert.ok(html.includes(p), l + ": " + p);
  for (const p of ["[İLETİŞİM]", "[BARINDIRMA SAĞLAYICISI]", "[YÜRÜRLÜK TARİHİ]"]) assert.ok(!html.includes(p), l + ": filled " + p);
  // the no-data stance: nothing is collected, so no data controller notice and no placeholders for one
  for (const p of ["[VERİ SORUMLUSU]", "[HUKUKİ SEBEP]", "[SÜRE]", "[RAPORU OKUYANLAR]", "[KATILIMCI KODU]", "id=\"kisisel\"", "pilot"]) assert.ok(!html.includes(p), l + ": no " + p);
  assert.ok(/data controller/.test(html.slice(0, html.indexOf("<html"))), l + ": the open question for a lawyer stays in the note");
  assert.ok(html.indexOf("DRAFT FOR A LAWYER") < html.indexOf("<html"), l + ": the lawyer's note on top");
  assert.ok(html.includes('<p class="draft">'), l + ": says it is a draft");
  assert.ok(!names(html), l + ": no other program's name");
}
assert.ok(pages.tr.includes('href="/?lang=tr"') && pages.en.includes('href="/?lang=en"'), "back to the tool in the page's language");
assert.ok(pages.tr.includes('href="/sartlar/en/"') && pages.en.includes('href="/sartlar/"'), "each language links the other");
const ids = (s) => [...s.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(ids(pages.en), ids(pages.tr), "the same sections in both languages");
assert.ok(!/url\(|@import|https?:/i.test(css), "the style loads nothing");

// ---- the keys, from the code
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== "vendor") walk(p); } else if (/\.(js|mjs|html)$/.test(f)) files.push(p); } };
walk(pub);
const src = new Map(files.map(f => [relative(pub, f), readFileSync(f, "utf8")]));
const consts = {};
for (const s of src.values()) for (const [, n, v] of s.matchAll(/\b([A-Z][A-Z_]*)\s*=\s*"(compu-bim[^"]*)"/g)) consts[n] = v;
const keys = new Set();
for (const [f, s] of src) {
  assert.ok(!/sessionStorage|indexedDB|document\.cookie|caches\.open|serviceWorker/.test(s), f + ": another kind of storage, not named on the page");
  for (const m of s.matchAll(/(?:\bstore\.(?:get|set|getItem|setItem|removeItem)|\blocalStorage\.(?:getItem|setItem|removeItem))\(\s*([^,()]+?)\s*[,)]/g)) {
    const arg = m[1];
    if (arg === "k") continue;   // (the small wrappers and the loop of Delete saved work)
    const x = arg.match(/^(?:([A-Z_]+)|"([^"]*)")(?:\s*\+\s*"([^"]*)")?$/);
    const key = x && (x[1] ? consts[x[1]] : x[2]);
    assert.ok(key, f + ": a storage key this test cannot read: " + arg);
    keys.add(key + (x[3] || ""));
  }
}
assert.ok(keys.size === 4 && keys.has("compu-bim:autosave:unreadable"), "the keys are found: " + [...keys].join(", "));
for (const k of keys) for (const [l, html] of Object.entries(pages)) assert.ok(html.includes(`<code>${k}</code>`), `${l}: the page names ${k}`);
for (const [l, html] of Object.entries(pages)) for (const [, k] of html.matchAll(/<code>(compu-bim[^<]*)<\/code>/g)) assert.ok(keys.has(k), `${l}: a key the code does not use: ${k}`);
// Delete saved work: every key of the tool
const list = src.get("app/ui/main.js").match(/const STORED = \[([^\]]*)\]/)[1].split(",").map(a => { const [n, suf] = a.trim().split(/\s*\+\s*/); return consts[n] + (suf ? JSON.parse(suf) : ""); });
assert.deepEqual(list.sort(), [...keys].sort(), "STORED is every key of the tool");
console.log(`privacy.test.mjs: ok (${keys.size} keys)`);
