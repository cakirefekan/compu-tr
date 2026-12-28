// node bim/tests/views-render.test.mjs: views drawn from the model (p2a-spec.md §4): plan items at each detail level,
// a section's cut and projection, far clip, an elevation without a cut, crop and annotation crop, underlay, markers
// of other views, the PDF of views; and the time a 300-element plan and section take (reported).
import { test, done, assert, near, M, evaluate, house, example } from "./lib.mjs";
const VM = M.VM;
const R = await import("../public/app/views/render.js");
const SVG = await import("../public/app/views/svg.js");
const X = await import("../public/app/views/export.js");
const { area } = await import("../public/app/geom/util.js");
const planOf = (p, l) => VM.views(p).find(v => v.kind === "plan" && (!l || v.level === l)).id;
const of = (d, id, layer) => d.items.filter(it => it.el === id && (!layer || it.layer === layer));

test("plans: walls at each detail level", () => {
  let { p, walls, l0 } = house({ type: "type.wall.brick19plaster" });
  const id = planOf(p, l0);
  let d = R.drawing(p, evaluate(p), id);
  assert.ok(of(d, walls[0], "cut").some(it => it.cls === "wall-layer"), "medium: layer lines");
  p = VM.setView(p, id, { detail: "coarse" });
  d = R.drawing(p, evaluate(p), id);
  const c = of(d, walls[0], "cut");
  assert.ok(!c.some(it => it.cls === "wall-layer"), "coarse: no layers"); assert.equal(c[0].fill, R.CUT_FILL); assert.equal(c[0].w, 6);
  p = VM.setOverride(p, id, { cat: "wall" }, { detail: "fine" });
  d = R.drawing(p, evaluate(p), id);
  assert.ok(of(d, walls[0], "cut").some(it => it.cls === "wall-layer" && it.w === 2), "a category's detail override: fine");
});
test("plans: what each category draws", () => {
  const { p, ids } = example(), ev = evaluate(p), d = R.drawing(p, ev, planOf(p, ids.l0));
  for (const k of ["door", "window", "column", "table", "stair", "room", "sep", "gridA", "floor", "shaft"]) assert.ok(of(d, ids[k]).length, k);
  assert.equal(of(d, ids.ceiling).length, 0, "a ceiling is not in a floor plan");
  const up = R.drawing(p, ev, VM.views(p).find(v => v.kind === "ceiling" && v.level === ids.l0).id);
  assert.ok(of(up, ids.ceiling).length, "but in the ceiling plan"); assert.equal(of(up, ids.table).length, 0);
  assert.ok(of(up, ids.door).every(it => it.cls !== "swing"), "doors as the wall's gap only");
});
test("a wall lower than 2 m is drawn as projection", () => {
  let { p, l0 } = house(), low;
  [p, low] = M.addWall(p, { a: [100, 100], b: [300, 100], level: l0, values: { unconnectedHeight: 150 } });
  const d = R.drawing(p, evaluate(p), planOf(p, l0));
  assert.equal(of(d, low, "cut").length, 0); assert.equal(of(d, low, "proj")[0].w, 3);
});
test("a section: cut areas, projection in front only, far clip", () => {
  let { p, walls, l0 } = house({ type: "type.wall.brick19plaster", w: 500, d: 400 }), s, far;
  [p, far] = M.addWall(p, { a: [0, 2000], b: [500, 2000], level: l0 });
  // through the middle of the room, looking north (+y): the left and right walls are cut, the far wall is projection
  [p, s] = VM.addSection(p, { a: [-100, 200], b: [600, 200], far: 1000 });
  const ev = evaluate(p), d = R.drawing(p, ev, s);
  const cut = of(d, walls[3], "cut").filter(it => it.cls === "cut");
  // the west wall (x = 0) of 23 cm (2 + 19 + 2) and 300 cm high: cut areas add up to 23 × 300
  near(cut.reduce((a, it) => a + Math.abs(area(it.loop)), 0), 23 * 300, 1);
  assert.equal(cut.length, 3, "one loop per layer");
  assert.ok(of(d, walls[2], "proj").length, "the north wall, beyond the line, in projection");
  assert.equal(of(d, walls[0]).length, 0, "the south wall, behind the line, is not drawn");
  assert.equal(of(d, far).length, 0, "beyond the far clip offset");
  const q = VM.setView(p, s, { farClip: "none" }), d2 = R.drawing(q, evaluate(q), s);
  assert.ok(of(d2, far).length, "far clipping off: drawn");
  assert.ok(d.items.some(it => it.cls === "level-line"), "levels drawn across");
});
test("an elevation has no cut", () => {
  const { p, ids } = example(), ev = evaluate(p);
  const south = VM.views(p).find(v => v.kind === "elevation" && v.section.dir === 90).id, d = R.drawing(p, ev, south);
  assert.equal(d.items.filter(it => it.layer === "cut").length, 0);
  assert.ok(of(d, ids.walls[0], "proj").length || of(d, ids.walls[3], "proj").length);
});
test("crop and annotation crop", () => {
  let { p, l0 } = house(), room, tag;
  const id = planOf(p, l0);
  [p, room] = M.addRoom(p, { point: [250, 200], level: l0 });
  [p, tag] = VM.placeTag(p, { view: id, host: room, at: [250, 200] });
  p = VM.setView(p, id, { crop: { on: true, visible: true, annotation: true, box: [0, 0, 260, 400], pad: 0 } });
  let d = R.drawing(p, evaluate(p), id);
  assert.deepEqual(d.crop.model, [0, 0, 260, 400]);
  assert.equal(of(d, tag).length, 0, "a tag that crosses the annotation crop is dropped");
  p = VM.setView(p, id, { crop: { on: true, visible: true, annotation: true, box: [0, 0, 260, 400], pad: 30 } });
  d = R.drawing(p, evaluate(p), id);
  assert.equal(of(d, tag).length, 1, "a wider annotation crop keeps it");
  assert.ok(d.items.some(it => it.layer === "crop"), "the crop region is drawn while visible");
  assert.ok(!R.drawing(p, evaluate(p), id, { forExport: true }).items.some(it => it.layer === "crop"), "not in an export");
});
test("underlay", () => {
  let { p, l0, l1, walls } = house();
  const up = planOf(p, l1);
  p = VM.setView(p, up, { underlay: { base: l0, top: null, orient: "down" } });
  const d = R.drawing(p, evaluate(p), up), u = d.items.filter(it => it.layer === "underlay");
  assert.ok(u.length && u.every(it => it.halftone), "the level below in halftone");
  assert.ok(u.some(it => it.el === walls[0]));
});
test("markers: sections in plans whose range they meet", () => {
  let { p, l0, l1 } = house(), s, low;
  [p, s] = VM.addSection(p, { a: [-100, 200], b: [600, 200] });
  [p, low] = VM.addSection(p, { a: [-100, 100], b: [600, 100], z0: -100, z1: 50 });
  const ev = evaluate(p), d0 = R.drawing(p, ev, planOf(p, l0)), d1 = R.drawing(p, ev, planOf(p, l1));
  assert.ok(of(d0, s, "marker").length && of(d1, s, "marker").length);
  assert.ok(of(d0, low, "marker").length, "meets level 0's range"); assert.equal(of(d1, low, "marker").length, 0, "not level 1's");
  assert.ok(d0.items.some(it => it.cls === "marker elevation-mark"), "elevation marks");
});
// (lib.mjs's test() is synchronous: the PDF bytes are made first)
const pdfCase = await (async () => { try { const { p, ids } = example(); const ev = evaluate(p); return { p, ids, ev, bytes: await X.viewsPdf(p, ev, [planOf(p, ids.l0)], { date: new Date(0) }) }; } catch (e) { return { error: e }; } })();
test("PDF of views", () => {
  if (pdfCase.error) throw pdfCase.error;
  const { p, ids, ev, bytes } = pdfCase;
  const plan = planOf(p, ids.l0), d = R.drawing(p, ev, plan, { forExport: true });
  const { svg, paper, size } = SVG.toSvgString(d, { title: "Kat 0" });
  const w = (d.extent[2] - d.extent[0]) / 10, h = (d.extent[3] - d.extent[1]) / 10;
  assert.ok(size[0] >= w + 24 && size[1] >= h + 34, "the view at 1:100 fits its paper");
  const smaller = { A1: [594, 420], A2: [420, 297], A3: [297, 210] }[paper];
  assert.ok(!smaller || !(smaller[0] >= w + 24 && smaller[1] >= h + 34), "the smallest landscape paper that fits");
  assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="\d+mm" height="\d+mm"/);
  assert.match(svg, /stroke-width="0.5"/, "cut lines 0.5 mm");
  const big = VM.setView(p, plan, { scale: 5 });
  assert.throws(() => SVG.toSvgString(R.drawing(big, ev, plan), {}), { code: "SCALE_TOO_LARGE" });
  const sheets = X.viewSheets(p, ev, [plan, VM.views(p).find(v => v.kind === "elevation").id]);
  assert.equal(sheets.length, 2);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), "%PDF-");
  assert.throws(() => X.viewSheets(p, ev, [VM.views(p).find(v => v.kind === "3d").id]), { code: "VIEW_KIND" });
});
test("timing", () => {
  let { p, l0 } = house(), id;
  for (let i = 0; i < 74; i++) for (let k = 0; k < 4; k++) { const x = (i % 10) * 600, y = Math.floor(i / 10) * 500, pts = [[x, y], [x + 500, y], [x + 500, y + 400], [x, y + 400]]; [p, id] = M.addWall(p, { a: pts[k], b: pts[(k + 1) % 4], level: l0 }); }
  const ev = evaluate(p), n = p.elements.filter(e => e.category === "wall").length;
  let s; [p, s] = VM.addSection(p, { a: [-100, 1700], b: [6100, 1700], far: 5000 });
  const ev2 = evaluate(p);
  let t0 = performance.now(); R.drawing(p, ev2, planOf(p, l0)); const tp = performance.now() - t0;
  t0 = performance.now(); R.drawing(p, ev2, s); const ts = performance.now() - t0;
  console.log(`  ${n} walls at 1:100: plan ${tp.toFixed(0)} ms, section ${ts.toFixed(0)} ms (target 150, fails above 500)`);
  assert.ok(tp < 500 && ts < 500);
  void ev;
});
done("views-render.test.mjs");
