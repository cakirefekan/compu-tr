// node 3d/tests/sitesvg.test.mjs : the site plan and the roof plan
import assert from "node:assert";
import { readFileSync } from "node:fs";
import * as SC from "../public/app/scene.js";
import * as R from "../public/app/recipes.js";
import * as AR from "../public/app/areas.js";
import { siteSVG, roofSVG } from "../public/app/sitesvg.js";
import { ROLES } from "../public/app/sheetframe.js";
const ex = SC.parse(JSON.parse(readFileSync(new URL("../public/examples/iki-katli-ev.json", import.meta.url), "utf8")), {});
await AR.ready();
const texts = (s, c) => [...s.matchAll(new RegExp(`class="${c}"[^>]*>([^<]+)<`, "g"))].map(m => m[1]);
const roles = (s) => { for (const m of s.matchAll(/<(?:path|line|polygon|circle|text)[^>]* class="([^"]+)"/g)) assert.ok(m[1].split(" ").some(c => ROLES[c] || c === "halo"), "no role for " + m[1]); };

// 1 the site plan: the plot's edges, the setbacks, how far the building stands, the areas
{
  let w = null; const s = siteSVG(ex, { scale: 200, paper: "A3", imar: AR.imar(ex), onWarn: (l) => (w = l) }); assert.deepEqual(w, []);
  const d = texts(s, "dim-text"); for (const x of ["24,00", "30,00", "12,00", "7,00", "10,00"]) assert.ok(d.includes(x), `${x} is measured: ${d}`);
  assert.ok(s.includes('class="parcel"') && s.includes('class="setback"') && s.includes('class="building"') && s.includes('class="plant"') && s.includes('class="contour"') && s.includes('class="north"'));
  for (const x of ["Parsel alanı", "720,00 m²", "80,00 m²", "160,00 m²", "0,11 (en çok 0,30)", "2 KATLI", "Mahya +7,57"]) assert.ok(s.includes(x), x);
  roles(s); assert.ok(!siteSVG(ex, { trees: false }).includes('class="plant"'));
  // no upright figure stands on its head or reads from the left
  for (const m of s.matchAll(/class="dim-text" transform="translate\([^)]*\) rotate\((-?[\d.]+)\)/g)) assert.ok(+m[1] >= -90.1 && +m[1] < 89, "turned " + m[1]);
  siteSVG(ex, { scale: 50, paper: "A4", onWarn: (l) => (w = l) }); assert.equal(w[0].type, "fit");
  const none = { ...ex, objects: ex.objects.filter(o => o.kind !== "parcel") }; assert.ok(siteSVG(none, {}).includes('class="building"'), "no plot: the building all the same");
  assert.ok(siteSVG({ objects: [] }, {}).includes("</svg>"));
}
// 2 the roof plan: four slopes of 18 degrees (32 %), each away from the ridge; the eaves measured
{
  let w = null; const s = roofSVG(ex, { onWarn: (l) => (w = l) }); assert.deepEqual(w, []);
  assert.deepEqual(texts(s, "slope-text").filter(x => x.startsWith("%")), ["%32", "%32", "%32", "%32"]);
  const d = texts(s, "dim-text"); assert.equal(d.filter(x => x === "50").length, 4, "four eaves of 50: " + d); for (const x of ["1000", "800", "1100", "900"]) assert.ok(d.includes(x), x);
  assert.ok(s.includes("Mahya +7,57") && s.includes("Saçak +6,02")); assert.equal([...s.matchAll(/<circle class="pipe"/g)].length, 4, "four downpipes"); roles(s);
  // every arrow points from the middle outwards
  for (const m of s.matchAll(/class="slope" d="M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)"/g)) { const [a, b, c, e] = m.slice(1).map(Number), k = 0.1, cx = +s.match(/data-ox="([-\d.]+)/)[1] + 500 * k, cy = +s.match(/data-oy="([-\d.]+)/)[1] - 400 * k; assert.ok(Math.hypot(c - cx, e - cy) > Math.hypot(a - cx, b - cy), "it runs down to the eave"); }
}
// 2b an L-shaped house: the wall under the roof and the roof's edge go into the notch, five downpipe corners
{
  const L = [[0, 0], [1000, 0], [1000, 450], [500, 450], [500, 900], [0, 900]], o = (id, kind, recipe, pos) => ({ id, name: id, kind, color: "#888888", type: id, made: "", pos, rot: [0, 0, 0], parent: "g", recipe, mesh: R.make(recipe) });
  const sc = { unit: "cm", objects: [{ id: "g", name: "Zemin Kat", kind: "storey", elevation: 0, height: 300, pos: [0, 0, 0], rot: [0, 0, 0], parent: "", color: "#888888", mesh: { v: [], f: [] } },
    o("w", "wall", { type: "wall", params: { path: L, closed: true, thickness: 20, height: 280 } }, [0, 0, 0]), o("r", "roof", { type: "roof", params: { outline: L, form: "hip", pitch: 18, overhang: 50, thickness: 8 } }, [0, 0, 300])] };
  const pts = (s, c) => { const d = s.match(new RegExp(`class="${c}" d="([^"]+)Z"`))[1]; return d.split(/[ML]/).filter(Boolean).length; };
  assert.equal(pts(roofSVG(sc, {}), "below"), 6); const s = siteSVG(sc, {}); assert.equal(pts(s, "building"), 6); assert.equal(pts(s, "outline"), 6);
}
// 3 a flat roof, no roof, nothing at all
{
  const flat = { ...ex, objects: ex.objects.filter(o => o.kind !== "roofpart").map(o => (o.kind === "roof" ? { ...o, recipe: { ...o.recipe, params: { ...o.recipe.params, form: "flat" } }, mesh: R.make({ type: "roof", params: { ...o.recipe.params, form: "flat" } }) } : o)) };
  assert.ok(roofSVG(flat, {}).includes("Düz çatı"));
  assert.ok(roofSVG({ ...ex, objects: ex.objects.filter(o => !["roof", "roofpart"].includes(o.kind)) }, { lang: "en" }).includes("Flat roof"));
  assert.ok(roofSVG({ objects: [] }, {}).includes("</svg>"));
}
// 4 an L-shaped house stays an L: the notch is open on the site plan, its eaves and the roof plan; what is drawn is the table's area
{
  const L = [[0, 0], [1100, 0], [1100, 850], [600, 850], [600, 400], [0, 400]], st = { id: "s", name: "Zemin Kat", kind: "storey", elevation: 0, height: 300, pos: [0, 0, 0], rot: [0, 0, 0], mesh: { v: [], f: [] }, parent: "" };
  const thing = (id, kind, recipe, pos) => ({ id, name: id, kind, color: "#888888", pos, rot: [0, 0, 0], recipe, mesh: R.make(recipe), type: "t" + id, parent: "s", made: "" });
  const sc = { unit: "cm", objects: [st, thing("w", "wall", { type: "wall", params: { path: L, closed: true, thickness: 20, height: 280 } }, [0, 0, 0]), thing("r", "roof", { type: "roof", params: { form: "flat", outline: L, overhang: 50, thickness: 20 } }, [0, 0, 300])] };
  const ringsOf = (s, c) => [...s.matchAll(new RegExp(`class="${c}" d="([^"]+)"`, "g"))].flatMap(m => m[1].split("M").filter(Boolean).map(r => r.replace(/Z/g, "").split("L").map(p => p.trim().split(/[ ,]+/).map(Number))));
  const area = (s, c, mm) => ringsOf(s, c).reduce((a, r) => a + AR.polyArea(r), 0) * (mm / 1000) ** 2;
  const s = siteSVG(sc, { scale: 100 }), ro = roofSVG(sc, { scale: 100 }), gross = AR.grossArea(sc, "s") / 1e4;
  for (const [svg, c] of [[s, "building"], [ro, "below"]]) { assert.equal(ringsOf(svg, c)[0].length, 6, c); assert.ok(Math.abs(area(svg, c, 100) - gross) < 0.1, `${c}: ${area(svg, c, 100)} drawn, ${gross} in the table`); }
  assert.equal(ringsOf(s, "outline")[0].length, 6, "the eaves too");
}
console.log("sitesvg.test.mjs: ok");
