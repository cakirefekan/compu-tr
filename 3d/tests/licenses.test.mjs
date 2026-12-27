// node 3d/tests/licenses.test.mjs: the licences page (public/licenses/index.html, https://3d.compu.tr/licenses/).
// Every link of it leads to a file the site has (the licence texts beside it, the tool), every
// component of public/vendor/ is on it with the version its VERSION file gives, and the "?" menu and the
// start card open it.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import assert from "node:assert/strict";
const pub = new URL("../public/", import.meta.url), dir = new URL("licenses/", pub);
const html = readFileSync(new URL("index.html", dir), "utf8");
const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map(m => m[1]);
assert.ok(hrefs.length > 10, "links on the page");
let texts = 0;
for (const h of hrefs) {
  if (/^https:\/\//.test(h)) { assert.match(h, /^https:\/\/(github\.com|musl\.libc\.org)\//, "a link to an unknown site: " + h); continue; }
  assert.ok(!/^[a-z]+:/i.test(h) && !h.includes(".."), "a link the site cannot answer: " + h);
  const path = h.replace(/[?#].*$/, ""); // "/x": from the site's root; "x": beside the page
  let f = path.startsWith("/") ? new URL("." + path, pub) : new URL(path, new URL("index.html", dir));
  assert.ok(f.href.startsWith(pub.href), "outside the site: " + h);
  if (f.pathname.endsWith("/")) f = new URL("index.html", f);
  assert.ok(existsSync(f) && statSync(f).isFile(), "no file for the link " + h);
  if (/\.txt$/.test(h)) { texts++; assert.ok(readFileSync(f, "utf8").trim().length > 500, "a licence text is empty: " + h); }
}
assert.ok(texts >= 6, "the licence texts are linked");
// every licence text beside the page is linked from it (none left over)
for (const f of readdirSync(dir)) if (f !== "index.html") assert.ok(hrefs.includes("/licenses/" + f), "a licence text the page does not link: " + f);
// every vendor component, with its version
for (const v of readdirSync(new URL("vendor/", pub))) {
  const line = readFileSync(new URL(`vendor/${v}/VERSION`, pub), "utf8");
  const [, ver] = line.match(/ (\d+\.\d+\.\d+) /) || [];
  assert.ok(ver, v + ": VERSION");
  const name = { three: "three.js", "three-mesh-bvh": "three-mesh-bvh", manifold: "manifold-3d", liberation: "Liberation Sans" }[v];
  assert.ok(name, "a vendor folder the page does not know: " + v);
  assert.equal(html.split(`${name} ${ver}`).length - 1, 2, `${name} ${ver} in both languages`);
}
// the source repository, as the main site's page links it; the projects belong to their authors
assert.ok(hrefs.includes("https://github.com/cakirefekan/compu-tr"), "the repository");
assert.match(html, /projeler size aittir/); assert.match(html, /projects you make with 3d\.compu\.tr are yours/);
// the "?" menu of the tool links it, in its own words
const ui = readFileSync(new URL("app/ui.js", pub), "utf8");
assert.match(ui, /href="\/licenses\/"[^>]*data-help="licences"/);
const { S } = await import(new URL("app/strings.js", pub));
assert.ok(S.tr.help_licences && S.en.help_licences);
// and the start card's last line (project.js)
assert.match(readFileSync(new URL("app/project.js", pub), "utf8"), /<a href="\/licenses\/"[^>]*>\$\{esc\(w\.card_lic\)\}<\/a>/);
console.log("licenses ok");
