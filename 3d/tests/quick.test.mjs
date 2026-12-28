// node 3d/tests/quick.test.mjs: small defects once found in the whole tool, kept from coming back. What
// needs a page (keys, menus, the film) was tried in the browser; here is what can be read without one
import * as M from "../public/core/mesh.js";
import * as L from "../public/app/library.js";
import { S, TIPS } from "../public/app/strings.js";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const src = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const editor = src("app/editor.js"), ui = src("app/ui.js");

// a big model: the corners of all its things are never spread into the arguments of a call (a RangeError at some 120,000)
{
  const z = Array.from({ length: 300000 }, (_, i) => (i * 7919) % 300007 - 1000);
  assert.throws(() => Math.min(...z), RangeError);
  assert.equal(M.minOf(z), z.reduce((a, b) => Math.min(a, b))); assert.equal(M.maxOf(z), z.reduce((a, b) => Math.max(a, b)));
  assert.equal(M.minOf([]), Infinity); assert.equal(M.maxOf([]), -Infinity);
  // (a list named W, ds, pts, ss, zs, or made from worldV or .v, holds corners)
  const list = String.raw`(?:(?:W|wv|ds|ss|zs|pts|m\.v|src\.v)(?=\)|\.map\((?!\(q, k\)))|(?:scene\.objects|objs)\.flatMap|worldV\([^)]*\)(?!\[))`;
  const spread = new RegExp(String.raw`(?:Math\.(?:min|max)|push)\(\.\.\.` + list + String.raw`[^\n]{0,50}`, "g");
  const few = /\.\.\.s[s]\) > across|\.\.\.ds\) > 0 \|\|/;   // (a column's four corners, a stair's outline)
  for (const f of ["editor.js", "shape.js"]) {
    const bad = [...src("app/" + f).matchAll(spread)].map(x => x[0]).filter(x => !few.test(x));
    assert.deepEqual(bad, [], f + ": corners spread into a call");
  }
}
// an item is drawn from the mesh its object has now, or left for the next time (its edges name its faces)
assert.match(editor, /it\.of !== o\.mesh\) continue/);
assert.doesNotMatch(editor, /PCFSoftShadowMap/);
// a storey's copy: what crowns the building (roof, its slab, a chimney) is left out of it and goes up instead
{
  const f = editor.slice(editor.indexOf("function copyStorey("), editor.indexOf("function addStoreyBelow("));
  assert.match(f, /copyTree\(\[st\], \[0, 0, dz\], \[\.\.\.crown,/); assert.equal((f.match(/raiseCrown\(/g) || []).length, 2);
}
// a section or a saved flat view is framed as it is; the film alone turns to the perspective (two functions of
// one name in one file: the later one wins without a word)
{
  const names = [...editor.matchAll(/^  (?:async )?function (\w+)\(/gm)].map(x => x[1]), twice = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(twice, [], "a function twice in the editor");
}
// every size the panel shows has its words, and every item its heading, in both languages
for (const l of ["tr", "en"]) {
  for (const [type, item] of Object.entries(L.ITEMS)) {
    for (const k of L.shownSizes(L.paramsOf(type, {}))) {
      assert.ok(S[l]["p_" + k], `${l}: no label for ${type}.${k}`);
      for (const v of L.DOOR_OPTIONS[k] || []) assert.ok(S[l][`opt_${k}_${v}`], `${l}: no word for ${k} = ${v}`);
    }
    assert.ok(S[l]["lib_" + type], l + ": no name for " + type);
  }
  for (const [g] of L.LIB_GROUPS) assert.ok(S[l]["libg_" + g], l + ": no heading for " + g);
  // no two tools of one name on the toolbar (the part in brackets is not shown there)
  const TOOLS = ["select", "move", "rotate", "scale", "wall", "slab", "room", "column", "axis", "parcel", "rect", "circle", "line", "spline", "offset", "trim", "extend", "fillet", "pushpull", "extrude", "inset", "measure", "sculpt", "section", "library"];
  const shown = TOOLS.map(k => TIPS[l][k][0].replace(/ \(.*\)$/, "")); assert.equal(new Set(shown).size, shown.length, l + ": two tools of one name");
}
assert.equal(S.tr.props, "Özellikler");
assert.deepEqual(L.LIB_GROUPS.flatMap(g => g[1]).sort(), Object.keys(L.ITEMS).sort(), "every item under one heading");
// text on the accent, accent text on the soft accent, text on the red: 4.5:1 or more in both themes
{
  const lum = (h) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const css = src("app/style.css"), blocks = [css.slice(css.indexOf(":root {"), css.indexOf("}")), css.slice(css.indexOf(':root[data-theme="dark"] {'))];
  blocks.forEach((b, i) => { const v = (n) => b.match(new RegExp("--" + n + ": (#[0-9a-f]{6})"))[1];
    for (const [a, c] of [["on-accent", "accent"], ["accent-ink", "accent-soft"], ["on-bad", "bad"]]) assert.ok(ratio(v(a), v(c)) >= 4.5, `${i ? "dark" : "light"}: ${a} on ${c} ${ratio(v(a), v(c)).toFixed(2)}`); });
}
// the page's preview: absolute address, the size it states, light enough for the sites that show it
{
  const html = src("index.html"), png = readFileSync(new URL("../public/og.png", import.meta.url));
  assert.match(html, /property="og:image" content="https:\/\/3d\.compu\.tr\/og\.png"/); assert.match(html, /rel="canonical" href="https:\/\/3d\.compu\.tr\/"/);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]); assert.ok(png.length < 250000, "og.png " + png.length);
}
console.log("quick ok");
