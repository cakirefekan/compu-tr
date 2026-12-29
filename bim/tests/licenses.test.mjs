// node bim/tests/licenses.test.mjs: every component in bim/public/vendor has its licence file beside it and an
// entry, with its version, on the licences page (public/licenses/index.html) in both languages; every link of the
// page leads to a file the site has or to the source repository; the page names exactly the vendor files shipped.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { names } from "./brand-words.mjs";
const pub = new URL("../public/", import.meta.url), dir = new URL("licenses/", pub);
const html = readFileSync(new URL("index.html", dir), "utf8");
const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(m => m[1]);
for (const h of hrefs) {
  if (/^https:\/\//.test(h)) { assert.match(h, /^https:\/\/github\.com\//, "a link to an unknown site: " + h); continue; }
  assert.ok(!/^[a-z]+:/i.test(h) && !h.includes(".."), "a link the site cannot answer: " + h);
  if (h === "/") continue;
  let f = h.startsWith("/") ? new URL("." + h, pub) : new URL(h, new URL("index.html", dir));
  if (f.pathname.endsWith("/")) f = new URL("index.html", f);
  assert.ok(existsSync(f) && statSync(f).isFile(), "no file for the link " + h);
  if (/\.txt$/.test(h)) assert.ok(readFileSync(f, "utf8").trim().length > 500, "an empty licence text: " + h);
}
for (const f of readdirSync(dir)) if (f !== "index.html") assert.ok(hrefs.includes("/licenses/" + f), "a licence text the page does not link: " + f);
assert.ok(hrefs.includes("/licenses/Apache-2.0.txt"), "our own code's licence");
const NAMES = { three: ["three.js", "three.js-MIT.txt"], liberation: ["Liberation Sans", "LiberationSans-OFL-1.1.txt"] };
for (const v of readdirSync(new URL("vendor/", pub))) {
  const vd = new URL(`vendor/${v}/`, pub), files = readdirSync(vd);
  assert.ok(files.some(f => /^(LICENSE|COPYING|OFL\.txt|.*LICEN[SC]E.*)$/i.test(f)), v + ": its licence file in vendor/" + v);
  const [, ver] = readFileSync(new URL("VERSION", vd), "utf8").match(/ (\d+\.\d+\.\d+) /) || [];
  assert.ok(ver, v + ": VERSION");
  const [name, text] = NAMES[v] || []; assert.ok(name, "a vendor folder the page does not know: " + v);
  assert.equal(html.split(`${name} ${ver}`).length - 1, 2, `${name} ${ver} in both languages`);
  assert.ok(hrefs.includes("/licenses/" + text), v + ": its licence text linked");
}
// exactly the files shipped: every vendor file (but its licence and VERSION) named on the page in both languages,
// and every vendor file the page names is there
const shipped = readdirSync(new URL("vendor/", pub)).flatMap(v => readdirSync(new URL(`vendor/${v}/`, pub)).filter(f => !/^(LICENSE|COPYING|VERSION|OFL\.txt)$|LICEN[SC]E/i.test(f)).map(f => `vendor/${v}/${f}`));
for (const f of shipped) assert.equal(html.split(`<code>${f}</code>`).length - 1, 2, f + " named on the page in both languages");
for (const [, f] of html.matchAll(/<code>(vendor\/[^<]+)<\/code>/g)) assert.ok(shipped.includes(f), "the page names a file that is not shipped: " + f);
assert.ok(!names(html));
console.log("licenses.test.mjs: ok");
