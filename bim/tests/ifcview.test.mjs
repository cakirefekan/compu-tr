// node bim/tests/ifcview.test.mjs: the IFC inspector's kernel (public/app/ifcview/read.js, geom.js; lesson 16, K19.a-c)
// on the open sample files in tests/fixtures/openbim (buildingSMART, CC BY 4.0 and CC BY-SA 4.0: README there) and on
// the tool's own export. Every IFC4 and IFC 4.3 sample parses with stable counts and a spatial tree; an element's
// GlobalId, type, material, property sets and quantities are read; what can be drawn is drawn and what cannot is said;
// the tool's own export opens with the project's GlobalIds, which stay from one export to the next; IFC2X3 is read; a
// file that is not STEP is refused; a 2 MB file opens in well under 5 s.
import { readFileSync, readdirSync } from "node:fs";
import { test, done, assert, M, evaluate, example, house } from "./lib.mjs";
const { inspect, entityName, StepError } = await import("../public/app/ifcview/read.js");
const { shapes } = await import("../public/app/ifcview/geom.js");
const { ifc } = await import("../public/app/ifc.js");
const { globalId } = await import("../public/core/ifcstep.js");

const FX = new URL("fixtures/openbim/ifc-samples/", import.meta.url);
const V4 = "IFC 4.0.2.1 (IFC 4 ADD2 TC1)/", V43 = "IFC 4.3.2.0 (IFC 4.3 ADD2)/";
const read = (rel) => readFileSync(new URL(encodeURI(rel), FX), "latin1");
const samples = [];
for (const v of [V4, V43]) for (const d of readdirSync(new URL(encodeURI(v), FX))) for (const f of readdirSync(new URL(encodeURI(v + d + "/"), FX))) if (f.endsWith(".ifc")) samples.push(v + d + "/" + f);
const open = (rel) => { const m = inspect(read(rel)); return { m, g: shapes(m) }; };
const pick = (m, ...types) => Object.fromEntries(types.map(t => [t, m.counts.find(([x]) => x === t)?.[1] ?? 0]));

test("every IFC4 and IFC 4.3 sample parses, with its schema", () => {
  assert.equal(samples.length, 11);
  for (const s of samples) {
    const { m } = open(s);
    assert.equal(m.schema, s.startsWith(V43) ? "IFC4X3_ADD2" : "IFC4", s);
    assert.equal(m.schemaLabel, s.startsWith(V43) ? "IFC 4.3" : "IFC4", s);
    assert.ok(m.known && m.entities > 20 && m.rooted >= 5, s);
    assert.equal(m.tree.length, 1, s + ": one project");
    assert.equal(m.item(m.tree[0].id).type, "IFCPROJECT", s);
  }
});
test("the counts per entity are stable", () => {
  const want = {
    [V4 + "Simple-Scene/Building-Architecture.ifc"]: [371, 93, { IFCWALL: 4, IFCSLAB: 3, IFCSPACE: 2, IFCBUILDINGSTOREY: 1, IFCROOF: 1, IFCBUILDINGELEMENTPROXY: 3 }],
    [V43 + "Simple-Scene/Building-Architecture.ifc"]: [369, 91, { IFCWALL: 4, IFCSLAB: 3, IFCSPACE: 2, IFCBUILDINGSTOREY: 1, IFCROOF: 1, IFCBUILDINGELEMENTPROXY: 2 }],
    [V4 + "Simple-Scene/Building-Structural.ifc"]: [339, 79, { IFCBEAM: 6, IFCWALL: 4, IFCFOOTING: 1, IFCROOF: 1 }],
    [V43 + "Simple-Scene/Building-Structural.ifc"]: [339, 79, { IFCBEAM: 6, IFCWALL: 4, IFCFOOTING: 1, IFCROOF: 1 }],
    [V4 + "Simple-Scene/Building-Hvac.ifc"]: [152, 39, { IFCAIRTERMINAL: 2, IFCDUCTSEGMENT: 1, IFCBUILDINGSTOREY: 1 }],
    [V43 + "Simple-Scene/Building-Hvac.ifc"]: [152, 39, { IFCAIRTERMINAL: 2, IFCDUCTSEGMENT: 1, IFCBUILDINGSTOREY: 1 }],
    [V4 + "ISO Spec - ReferenceView_V1.2/wall-with-opening-and-window.ifc"]: [127, 24, { IFCWALL: 1, IFCWINDOW: 1, IFCOPENINGELEMENT: 1, IFCBUILDINGSTOREY: 1 }],
  };
  for (const [s, [entities, rooted, counts]] of Object.entries(want)) {
    const { m } = open(s);
    assert.equal(m.entities, entities, s); assert.equal(m.rooted, rooted, s);
    assert.deepEqual(pick(m, ...Object.keys(counts)), counts, s);
    // twice the same
    assert.deepEqual(open(s).m.counts, m.counts, s + ": the same counts on a second reading");
  }
});
test("the spatial tree: project, site, building, storey, elements", () => {
  for (const v of [V4, V43]) {
    const { m } = open(v + "Simple-Scene/Building-Architecture.ifc");
    const path = [], find = (n, type, trail = []) => { const t = [...trail, m.item(n.id).type]; if (m.item(n.id).type === type) { path.push(t); return true; } return n.children.some(c => find(c, type, t)); };
    find(m.tree[0], "IFCWALL");
    assert.deepEqual(path[0].filter(t => /PROJECT|SITE|BUILDING$|STOREY|WALL$/.test(t)).filter((t, i, a) => a.indexOf(t) === i), ["IFCPROJECT", "IFCSITE", "IFCBUILDING", "IFCBUILDINGSTOREY", "IFCWALL"], v);
    const storey = m.step.all("IFCBUILDINGSTOREY")[0].id, under = (id) => { const walk = (n) => (n.id === id ? n : n.children.map(walk).find(Boolean)); return walk(m.tree[0]); };
    const kids = under(storey).children.map(c => m.item(c.id).type);
    assert.equal(kids.filter(t => t === "IFCWALL").length, 4, v + ": four walls in the storey");
    assert.equal(kids.filter(t => t === "IFCSPACE").length, 2, v + ": two spaces in the storey");
    assert.deepEqual(m.loose, [], v + ": nothing outside the tree");
  }
});
test("an element's details: GlobalId, attributes, type, material, quantities", () => {
  const { m } = open(V43 + "Simple-Scene/Building-Architecture.ifc");
  const id = m.byGlobalId("1AQAupaRP1txwK1AGiN61V"), D = m.details(id);
  assert.equal(D.type, "IFCWALL"); assert.equal(D.entity, "IfcWall"); assert.equal(D.globalId, "1AQAupaRP1txwK1AGiN61V");
  assert.equal(D.name, "house - outer wall - house right front");
  assert.equal(D.typeObject.type, "IFCWALLTYPE");
  assert.deepEqual(D.materials.map(x => x.materials).flat(), ["stone_sand-lime"]);
  assert.equal(D.container.type, "IFCBUILDINGSTOREY");
  const q = D.quantities.find(s => s.name === "Qto_WallBaseQuantities");
  assert.ok(q && q.entries.find(e => e.name === "Length").value === "1800" && q.entries.find(e => e.name === "Length").unit === "mm");
  assert.deepEqual(D.attributes.slice(0, 8).map(a => a.name), ["GlobalId", "OwnerHistory", "Name", "Description", "ObjectType", "ObjectPlacement", "Representation", "Tag"]);
  assert.equal(D.attributes[8].name, "", "a position we have no name for shows its number only");
  // the wall with an opening and a window: voids and fills both ways
  const w = open(V4 + "ISO Spec - ReferenceView_V1.2/wall-with-opening-and-window.ifc").m;
  const wall = w.step.all("IFCWALL")[0].id, win = w.step.all("IFCWINDOW")[0].id, hole = w.step.all("IFCOPENINGELEMENT")[0].id;
  assert.deepEqual(w.details(wall).openings.map(x => x.id), [hole]);
  assert.equal(w.details(hole).voids.id, wall); assert.equal(w.details(hole).filledBy.id, win); assert.equal(w.details(win).fills.id, hole);
  assert.ok(w.details(wall).psets.some(s => s.name === "Pset_WallCommon" && s.entries.some(e => e.name === "IsExternal" && e.value === "TRUE")));
});
test("geometry: what can be drawn is drawn, the rest is said", () => {
  for (const s of samples) {
    const { g } = open(s);
    assert.equal(g.tally.none, 0, s + ": nothing left undrawn");
    for (const p of g.products.values()) if (p.status === "drawn") assert.ok(p.parts.length && p.parts.every(x => x.pos.length % 9 === 0 && x.pos.length > 0), s);
  }
  assert.deepEqual(open(V43 + "Simple-Scene/Building-Architecture.ifc").g.tally, { drawn: 14, partial: 0, none: 0, opening: 0 });
  // the first fit (main) leaves out the geo-reference marker standing about 30 m away, keeps the one at the origin
  { const { g } = open(V43 + "Simple-Scene/Building-Architecture.ifc"), r = (b) => [...b.lo, ...b.hi].map(x => Math.round(x) + 0);
    assert.deepEqual(r(g.box), [-30, -15, -1, 9, 9, 6]); assert.deepEqual(r(g.main), [0, 0, -1, 9, 9, 6]); }
  // the mapped item (a basin placed by a transformation operator) and the coloured face set are drawn
  assert.equal(open(V4 + "ISO Spec - ReferenceView_V1.2/basin-tessellation.ifc").g.tally.drawn, 1);
  // the wall with the opening: the opening is a void (not drawn), the wall drawn without its cut, and it says so
  const { m, g } = open(V4 + "ISO Spec - ReferenceView_V1.2/wall-with-opening-and-window.ifc");
  const wall = g.products.get(m.step.all("IFCWALL")[0].id), hole = g.products.get(m.step.all("IFCOPENINGELEMENT")[0].id);
  assert.equal(wall.status, "partial"); assert.deepEqual(wall.reasons, ["openings"]);
  assert.equal(hole.status, "opening"); assert.equal(hole.parts.length, 0);
  // the wall's box: 3 m x 0.3 m x 2 m (the file's lengths in mm, read in metres)
  assert.deepEqual(g.box.lo.map(x => Math.round(x * 100) / 100), [0, 0, 0]);
  assert.deepEqual(g.box.hi.map(x => Math.round(x * 100) / 100), [3, 0.3, 2]);
});
test("geometry: an item it cannot read is named, never guessed", () => {
  const text = `ISO-10303-21;HEADER;FILE_SCHEMA(('IFC4'));ENDSEC;DATA;
#1=IFCPROJECT('0YvctVUKr0kugbFTf53O9L',$,'P',$,$,$,$,$,#9);
#9=IFCUNITASSIGNMENT((#10));#10=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#2=IFCWALL('1YvctVUKr0kugbFTf53O9L',$,'W',$,$,#3,#5,$,$);
#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);#6=IFCCARTESIANPOINT((0.,0.,0.));
#5=IFCPRODUCTDEFINITIONSHAPE($,$,(#7));#7=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#8,#11));
#8=IFCSWEPTDISKSOLID($,0.1,$,$,$);
#11=IFCEXTRUDEDAREASOLID(#12,$,#13,3.);#12=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,2.,0.2);#13=IFCDIRECTION((0.,0.,1.));
#20=IFCRELCONTAINEDINSPATIALSTRUCTURE('2YvctVUKr0kugbFTf53O9L',$,$,$,(#2),#1);
ENDSEC;END-ISO-10303-21;`;
  const m = inspect(text), g = shapes(m), w = g.products.get(2);
  assert.equal(w.status, "partial"); assert.deepEqual(w.reasons, ["item:IFCSWEPTDISKSOLID"]);
  assert.deepEqual(g.box.hi.map(x => Math.round(x * 100) / 100), [1, 0.1, 3]);
});
// a small file: one wall #2 whose placement is #3 and whose body items are given (each test fills them in)
const tiny = (place, items, more = "") => `ISO-10303-21;HEADER;FILE_SCHEMA(('IFC4'));ENDSEC;DATA;
#1=IFCPROJECT('0YvctVUKr0kugbFTf53O9L',$,'P',$,$,$,$,$,#9);
#9=IFCUNITASSIGNMENT((#10));#10=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#2=IFCWALL('1YvctVUKr0kugbFTf53O9L',$,'W',$,$,#3,#5,$,$);
#6=IFCCARTESIANPOINT((0.,0.,0.));#13=IFCDIRECTION((0.,0.,1.));
#11=IFCEXTRUDEDAREASOLID(#12,$,#13,3.);#12=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,2.,0.2);
${place}
#5=IFCPRODUCTDEFINITIONSHAPE($,$,(#7));#7=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(${items}));
${more}
#20=IFCRELCONTAINEDINSPATIALSTRUCTURE('2YvctVUKr0kugbFTf53O9L',$,$,$,(#2),#1);
ENDSEC;END-ISO-10303-21;`;
test("geometry: a mapped item that holds itself does not hang the reader, and says so", () => {
  for (const b of [3, 8, 40]) {
    // map #31's representation #32 lists the mapped item #30 b times: #30 -> #31 -> #32 -> #30 ...
    const text = tiny("#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);", "#11,#30",
      `#30=IFCMAPPEDITEM(#31,#33);#31=IFCREPRESENTATIONMAP(#4,#32);#32=IFCSHAPEREPRESENTATION($,'Body','MappedRepresentation',(${Array(b).fill("#30").join(",")}));#33=IFCCARTESIANTRANSFORMATIONOPERATOR3D($,$,#6,$,$);`);
    const t0 = performance.now(), g = shapes(inspect(text)), ms = performance.now() - t0, w = g.products.get(2);
    assert.ok(ms < 500, b + ": " + Math.round(ms) + " ms");
    assert.equal(w.status, "partial", "b=" + b); assert.ok(w.reasons.includes("loop"), w.reasons.join());
  }
  // a mapped item may still be used twice side by side (no loop): both are drawn
  const two = tiny("#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);", "#30,#34",
    `#30=IFCMAPPEDITEM(#31,#33);#34=IFCMAPPEDITEM(#31,#33);#31=IFCREPRESENTATIONMAP(#4,#32);#32=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#11));#33=IFCCARTESIANTRANSFORMATIONOPERATOR3D($,$,#6,$,$);`);
  const w2 = shapes(inspect(two)).products.get(2);
  assert.equal(w2.status, "drawn"); assert.equal(w2.parts.length, 2);
});
test("geometry: a placement it cannot read, or one that loops, is not drawn at a guessed place", () => {
  // an unsupported relative placement inside a local placement
  const lin = shapes(inspect(tiny("#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENTLINEAR(#6,$,$);", "#11"))).products.get(2);
  assert.equal(lin.status, "none"); assert.deepEqual(lin.reasons, ["placement:IFCAXIS2PLACEMENTLINEAR"]); assert.equal(lin.parts.length, 0);
  // a placement chain that loops: #3 -> #40 -> #3
  const loop = shapes(inspect(tiny("#3=IFCLOCALPLACEMENT(#40,#4);#40=IFCLOCALPLACEMENT(#3,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);", "#11"))).products.get(2);
  assert.equal(loop.status, "none"); assert.deepEqual(loop.reasons, ["loop"]);
  // a placement that points at nothing
  const gone = shapes(inspect(tiny("#3=IFCLOCALPLACEMENT(#99,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);", "#11"))).products.get(2);
  assert.equal(gone.status, "none"); assert.deepEqual(gone.reasons, ["placement:none"]);
  // two products sharing a placement that cannot be read: both say why (the cache keeps the reason)
  const shared = tiny("#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENTLINEAR(#6,$,$);", "#11",
    "#50=IFCWALL('3YvctVUKr0kugbFTf53O9L',$,'W2',$,$,#3,#5,$,$);#51=IFCRELCONTAINEDINSPATIALSTRUCTURE('4YvctVUKr0kugbFTf53O9L',$,$,$,(#50),#1);");
  const gs = shapes(inspect(shared));
  for (const id of [2, 50]) { assert.equal(gs.products.get(id).status, "none", "#" + id); assert.deepEqual(gs.products.get(id).reasons, ["placement:IFCAXIS2PLACEMENTLINEAR"], "#" + id); }
  assert.equal(gs.tally.drawn, 0);
});
test("geometry: a transformation operator's Axis2 is read: it may mirror the shape", () => {
  const op = (axis2) => tiny("#3=IFCLOCALPLACEMENT($,#4);#4=IFCAXIS2PLACEMENT3D(#6,$,$);", "#30",
    `#30=IFCMAPPEDITEM(#31,#33);#31=IFCREPRESENTATIONMAP(#4,#32);#32=IFCSHAPEREPRESENTATION($,'Body','SweptSolid',(#36));
#36=IFCEXTRUDEDAREASOLID(#12,#37,#13,3.);#37=IFCAXIS2PLACEMENT3D(#38,$,$);#38=IFCCARTESIANPOINT((0.,1.,0.));
#33=IFCCARTESIANTRANSFORMATIONOPERATOR3D($,${axis2},#6,$,$);#34=IFCDIRECTION((0.,-1.,0.));#35=IFCDIRECTION((0.,1.,0.));`);
  const ys = (t) => { const g = shapes(inspect(t)); return [g.box.lo[1], g.box.hi[1]].map(x => Math.round(x * 100) / 100); };
  assert.deepEqual(ys(op("$")), [0.9, 1.1]);     // no Axis2: y keeps its sense
  assert.deepEqual(ys(op("#35")), [0.9, 1.1]);   // Axis2 along y: the same
  assert.deepEqual(ys(op("#34")), [-1.1, -0.9]); // Axis2 against y: mirrored
});
test("round trip: the tool's own export opens with the project's GlobalIds, which stay after a change", () => {
  let { p, ids } = example();
  const text = ifc(p, evaluate(p), { date: new Date(0) }), m = inspect(text), g = shapes(m);
  assert.equal(m.schema, "IFC4");
  const walls = M.elementsOf(p, "wall");
  assert.deepEqual(pick(m, "IFCWALL").IFCWALL, walls.length);
  for (const e of walls) { const id = m.byGlobalId(globalId(p.guid + ":" + e.id)); assert.ok(id != null, e.id); assert.equal(m.item(id).type, "IFCWALL"); }
  // a wall's data as the lessons use it: its type and Pset_WallCommon, its storey
  const D = m.details(m.byGlobalId(globalId(p.guid + ":" + ids.walls[0])));
  assert.equal(D.typeObject.type, "IFCWALLTYPE"); assert.ok(D.psets.some(s => s.name === "Pset_WallCommon"));
  assert.equal(D.container.type, "IFCBUILDINGSTOREY"); assert.ok(D.materials.length > 0);
  assert.equal(g.tally.none, 0, "every shape of our own export is drawn");
  // changed and exported again: the same walls, the same GlobalIds; a new wall a new one
  const before = new Set(m.globalIds());
  p = M.move(p, [ids.walls[1]], [0, 30]);
  let w; [p, w] = M.addWall(p, { type: walls[0].type, a: [0, 900], b: [400, 900], level: ids.l0 });
  const m2 = inspect(ifc(p, evaluate(p), { date: new Date(0) }));
  for (const e of walls) assert.ok(m2.byGlobalId(globalId(p.guid + ":" + e.id)) != null, "kept: " + e.id);
  const fresh = globalId(p.guid + ":" + w);
  assert.ok(m2.byGlobalId(fresh) != null && !before.has(fresh), "the new wall has a GlobalId of its own");
});
test("IFC2X3 is read, and every IDS test file parses", () => {
  const root = new URL("fixtures/openbim/ids/Tests/", import.meta.url);
  let n = 0, x3 = 0;
  for (const d of readdirSync(root)) for (const f of readdirSync(new URL(d + "/", root))) if (f.endsWith(".ifc")) {
    const m = inspect(readFileSync(new URL(d + "/" + encodeURIComponent(f), root), "latin1")); shapes(m); n++;
    if (m.schema === "IFC2X3") { x3++; assert.equal(m.schemaLabel, "IFC2x3"); }
  }
  assert.ok(n > 300 && x3 > 5, n + " files, " + x3 + " IFC2X3");
});
test("a file that is not STEP text is refused, a broken one too", () => {
  assert.throws(() => inspect("hello"), (e) => e instanceof StepError && e.key === "STEP_NOT_STEP");
  assert.throws(() => inspect("ISO-10303-21;HEADER;ENDSEC;DATA;#1=IFCWALL('x',$;ENDSEC;"), StepError);
  const m = inspect("ISO-10303-21;HEADER;FILE_SCHEMA(('IFC9'));ENDSEC;DATA;#1=IFCPROJECT('0YvctVUKr0kugbFTf53O9L',$,'P',$,$,$,$,$,$);ENDSEC;");
  assert.equal(m.known, false); assert.equal(m.schemaLabel, "IFC9"); assert.deepEqual(shapes(m).tally, { drawn: 0, partial: 0, none: 0, opening: 0 });
});
test("entity names are written as IFC writes them", () => {
  assert.equal(entityName("IFCWALL"), "IfcWall"); assert.equal(entityName("IFCBUILDINGSTOREY"), "IfcBuildingStorey");
  assert.equal(entityName("IFCRELCONTAINEDINSPATIALSTRUCTURE"), "IfcRelContainedInSpatialStructure");
  assert.equal(entityName("IFCPROPERTYSINGLEVALUE"), "IfcPropertySingleValue"); assert.equal(entityName("IFCXYZQQ"), "IFCXYZQQ");
});
test("a 2 MB file opens in under 5 s (read and drawn)", () => {
  let { p } = house();
  const l0 = M.levels(p)[0].id, wt = p.families.find(f => f.category === "wall").types[0].id;
  for (let i = 0; i < 1200; i++) p = M.addWall(p, { type: wt, a: [i * 100, 2000], b: [i * 100 + 80, 2600], level: l0 })[0];
  const text = ifc(p, evaluate(p), { date: new Date(0) });
  assert.ok(text.length > 2e6, String(text.length));
  const t0 = Date.now(), m = inspect(text), g = shapes(m), ms = Date.now() - t0;
  assert.ok(ms < 5000, ms + " ms");
  assert.equal(pick(m, "IFCWALL").IFCWALL, 1204); assert.equal(g.tally.drawn, 1204);
});
done("ifcview.test.mjs");
