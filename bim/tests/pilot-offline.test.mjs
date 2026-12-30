// node bim/tests/pilot-offline.test.mjs: a static scan of the pilot form (bim/public/pilot/) and of the instructor's
// scripts. F-OFFLINE: the page and every module it loads (followed from pilot.js) use no network API (fetch,
// XMLHttpRequest, sendBeacon, WebSocket, EventSource, a worker, a dynamic import) and name no other site; no form
// action; a strict Content-Security-Policy (default-src 'none', connect-src 'none', form-action 'none'); no external
// font or script. F-DRAFT-LOCAL: no cookie, sessionStorage or IndexedDB; localStorage only under the one draft key.
// F-SPECIAL-DATA-WARNING: a warning above every free-text field. F-NO-BRAND: the form and the scripts name no other
// program (bim/tests/brand-words.mjs). I-LOCAL: the import and its helpers load no network module. The form's look
// uses the tool's own tokens (app/ui/style.css), and the tool links nowhere to it (only the instructor's guide does).
import { readFileSync, readdirSync } from "node:fs";
import { test, done, assert } from "./lib.mjs";
import { here } from "./pilot-lib.mjs";
import { brandCount } from "./brand-words.mjs";
const pub = here("../public/"), read = (u) => readFileSync(u, "utf8");
const pilot = readdirSync(new URL("pilot/", pub)).map(f => new URL("pilot/" + f, pub));
const html = read(new URL("pilot/index.html", pub)), js = read(new URL("pilot/pilot.js", pub)), css = read(new URL("pilot/pilot.css", pub));
// the module graph from pilot.js: every static import, followed
function graph(start) {
  const seen = new Map(), todo = [start];
  while (todo.length) {
    const u = todo.pop(); if (seen.has(u.href)) continue;
    const t = read(u); seen.set(u.href, t);
    for (const m of t.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm)) todo.push(new URL(m[1] || m[2], u));
  }
  return seen;
}
const mods = graph(new URL("pilot/pilot.js", pub));
const NET = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|new\s+(Shared)?Worker\s*\(|serviceWorker|\bimport\s*\(|importScripts|navigator\.connection|\.src\s*=\s*["'`]https?:/;
test("F-OFFLINE: the page loads only its own modules and core/zip.js", () => {
  const rel = [...mods.keys()].map(h => h.slice(pub.href.length)).sort();
  assert.deepEqual(rel, ["core/zip.js", "pilot/files.js", "pilot/form.js", "pilot/pilot.js", "pilot/strings.js"]);
  assert.deepEqual([...html.matchAll(/<(?:script|link)[^>]*(?:src|href)="([^"]+)"/g)].map(m => m[1]), ["pilot.css", "pilot.js"], "one stylesheet, one script, both its own");
});
test("F-OFFLINE: no network API, no other site, no form action, in any of them", () => {
  for (const [u, t] of [...mods, [new URL("pilot/index.html", pub).href, html], [new URL("pilot/pilot.css", pub).href, css]]) {
    const code = t.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "");
    assert.ok(!NET.test(code), u + ": " + (NET.exec(code) || [""])[0]);
    assert.ok(!/(https?:)?\/\/[a-z0-9-]+\.[a-z]/i.test(code.replace(/bim\.compu\.tr/g, "")), u + ": names no other site: " + (/(https?:)?\/\/[a-z0-9-]+\.[a-z][^\s"')]*/i.exec(code.replace(/bim\.compu\.tr/g, "")) || [""])[0]);
    assert.ok(!/@import|url\(\s*["']?(https?:|\/\/)/i.test(code), u + ": no outside stylesheet or font");
    assert.ok(!/<form\b|action\s*=/i.test(code), u + ": no form that submits");
  }
});
test("F-OFFLINE: a strict Content-Security-Policy", () => {
  const csp = (/http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html) || [])[1] || "";
  const d = Object.fromEntries(csp.split(";").map(x => x.trim().split(/\s+/)).filter(x => x[0]).map(([k, ...v]) => [k, v.join(" ")]));
  assert.equal(d["default-src"], "'none'"); assert.equal(d["connect-src"], "'none'"); assert.equal(d["form-action"], "'none'");
  assert.equal(d["script-src"], "'self'"); assert.equal(d["style-src"], "'self'"); assert.equal(d["font-src"], "'none'"); assert.equal(d["base-uri"], "'none'");
  assert.ok(!/unsafe-inline|unsafe-eval|https?:|\*/.test(csp), "no inline code, no other site, no wildcard");
  assert.ok(!/<script>(?!<\/script>)|\son[a-z]+=/i.test(html), "no inline script or handler");
});
test("F-DRAFT-LOCAL: localStorage only under the one draft key; no cookie, sessionStorage or IndexedDB", () => {
  for (const [u, t] of mods) {
    assert.ok(!/document\.cookie|sessionStorage|indexedDB|caches\.|openDatabase/.test(t), u);
    if (!u.endsWith("pilot.js")) assert.ok(!/localStorage|\bstore\./.test(t.replace(/^\s*\/\/.*$/gm, "")), u + ": only pilot.js touches the browser's storage");
  }
  const calls = [...js.matchAll(/store(?:\s*&&\s*store)?\.(\w+)\(([^,)]*)/g)].map(m => m[1] + "(" + m[2].trim() + ")");
  assert.ok(calls.length >= 3);
  for (const c of calls) assert.ok(/^(setItem|getItem|removeItem)\(DRAFT_KEY\)$/.test(c), "a storage call with the draft key: " + c);
  assert.equal((js.replace(/^\s*\/\/.*$/gm, "").match(/localStorage/g) || []).length, 1, "localStorage is named once in the code (the store)");
  assert.match(js, /function writeDraft\(\) \{ if \(!store \|\| !canDraft\(st\)\) return;/, "the draft is written only from the form stage");
  assert.match(js, /function wipe\(\) \{[\s\S]*?store\.removeItem\(DRAFT_KEY\)[\s\S]*?st = newState/, "Verilerimi sil removes the entry and empties the form");
  assert.match(js, /\$\("wipe"\)\.onclick = [^\n]*wipe\(\)/); assert.match(js, /\$\("after-wipe"\)\.onclick = \(\) => wipe\(\)/, "after saving, one press deletes the draft");
  // F-SHARED-COMPUTER: a draft found on opening waits for "it is mine"; "no" deletes it unseen; after saving, one press
  assert.match(js, /const g = pendingDraft \? "draft" : stage\(st\);/);
  assert.match(js, /\$\("draft-not"\)\.onclick = \(\) => \{ if \(store\) store\.removeItem\(DRAFT_KEY\)/, "a draft that is not theirs is deleted unseen");
});
test("F-SPECIAL-DATA-WARNING: a warning above every free-text field", () => {
  const areas = [...html.matchAll(/<textarea/g)].length;
  assert.equal(areas, 1);
  assert.match(html, /<p class="free-warn"><\/p>\s*<textarea id="general"/);
  const made = js.split("\n").filter(l => /el\("textarea"/.test(l));
  assert.equal(made.length, 3, "three made by the script: stuck, the check's note, the comment");
  for (const l of made) { const before = l.slice(0, l.indexOf('el("textarea"')); assert.ok(/free-warn[^]*$/.test(before) && before.lastIndexOf("free-warn") > before.lastIndexOf("el(\"h"), "warned right above: " + l.trim().slice(0, 80)); }
  assert.ok(!/type="(email|tel)"|autocomplete="(name|email|tel|given-name|family-name)"/.test(html + js), "no field for a name, an e-mail or a phone (F-NO-NAME)");
  assert.ok(!/accept="[^"]*(image|png|jpe?g)/.test(html + js), "the file input takes no picture (F-NO-SCREENSHOTS)");
});
test("F-NO-BRAND: the form, the scripts and the import name no other program", () => {
  const files = [...pilot, here("../../scripts/pilot-import.mjs"), here("../../scripts/unzip.mjs"), here("../../scripts/pilot-form-copy.mjs"), ...readdirSync(here("../pilot/")).map(f => here("../pilot/" + f))];
  for (const f of files) assert.equal(brandCount(read(f)) + brandCount(f.pathname), 0, f.pathname);
});
test("I-LOCAL: the import and its helpers load no network module and call no network API", () => {
  for (const f of ["../../scripts/pilot-import.mjs", "../../scripts/unzip.mjs", "../../scripts/pilot-form-copy.mjs", "../public/pilot/files.js", "../public/pilot/form.js"]) {
    const t = read(here(f));
    assert.ok(!/["']node:(https?|http2|net|tls|dgram|dns)["']|["'](https?|net|tls|dgram|dns|http2)["']|\bfetch\s*\(|WebSocket|child_process/.test(t), f);
  }
});
test("the tool's own tokens, and no link to the form from the tool", () => {
  const style = read(new URL("app/ui/style.css", pub)), root = (/:root\s*\{([\s\S]*?)\}/.exec(style) || [])[1];
  const tok = (s) => Object.fromEntries([...s.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  const mine = tok((/:root\s*\{([\s\S]*?)\}/.exec(css) || [])[1]), tool = tok(root);
  assert.ok(Object.keys(mine).length >= 15);
  for (const [k, v] of Object.entries(mine)) assert.equal(v, tool[k], k + " is the tool's");
  const walk = (u) => readdirSync(u, { withFileTypes: true }).flatMap(d => d.isDirectory() ? (d.name === "pilot" || d.name === "vendor" ? [] : walk(new URL(d.name + "/", u))) : [new URL(d.name, u)]);
  for (const f of walk(pub).filter(f => /\.(html|js|css)$/.test(f.pathname))) assert.ok(!/["'`(/]pilot\//.test(read(f)), f.pathname + " links to the pilot form");
  assert.match(read(here("../pilot/egitmen-rehberi.md")), /\/pilot\//, "the instructor's guide gives its address");
});
done("pilot-offline.test.mjs");
