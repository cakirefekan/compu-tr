// node bim/tests/ifc.test.mjs: the IFC4 export (p1-spec.md §7, ifc-map.md) of a project with one of everything:
// STEP sanity (header, every #n once, every reference resolves), the count of each entity and relationship, types
// and what they type, property sets (only the listed ones, on the type or the occurrence by scope), material
// layer sets and their usages, voids and fills, the spatial tree, and the same GlobalIds on a second export.
import { test, done, assert, near, M, evaluate, example } from "./lib.mjs";
import { names } from "./brand-words.mjs";
const { ifc } = await import("../public/app/ifc.js");
const { parseStep: parse, stepProblems } = await import("./step.mjs");

const { p, ids } = example(), ev = evaluate(p);
const text = ifc(p, ev, { date: new Date(Date.UTC(2026, 0, 2)), lang: "en" });
const E = parse(text), all = [...E.values()];
const of = (ent) => [...E].filter(([, x]) => x.ent === ent);
const refs = (s) => [...String(s).matchAll(/#(\d+)/g)].map(m => +m[1]);
const count = (ent) => of(ent).length;
const str = (s) => (s === "$" ? null : s.slice(1, -1).replace(/''/g, "'"));

test("stepSanity", () => {
  assert.deepEqual(stepProblems(text), []);
  assert.match(text, /^ISO-10303-21;\r\nHEADER;\r\nFILE_DESCRIPTION\(\('ViewDefinition \[DesignTransferView_V1\.0\]'\),'2;1'\);/);
  assert.match(text, /FILE_SCHEMA\(\('IFC4'\)\);/); assert.ok(text.endsWith("END-ISO-10303-21;\r\n"));
  assert.ok(!names(text));
  const n = Math.max(...E.keys()); assert.equal(E.size, n, "numbered from 1 without gaps");
  for (const [k, x] of E) for (const r of refs(x.raw)) assert.ok(E.has(r), `#${k} ${x.ent} refers to #${r}`);
  // GlobalIds: 22 characters, none twice
  const gids = all.filter(x => /^'[0-9A-Za-z_$]{22}'$/.test(x.args[0])).map(x => x.args[0]);
  assert.equal(new Set(gids).size, gids.length);
});
test("entityCounts", () => {
  const roofCells = ev.geom(ids.roof).roof.body.cells.length;
  const want = { IFCPROJECT: 1, IFCSITE: 1, IFCBUILDING: 1, IFCBUILDINGSTOREY: 2, IFCWALL: 5, IFCDOOR: 1, IFCWINDOW: 2, IFCROOF: 1, IFCSLAB: 1 + roofCells,
    IFCCOVERING: 1, IFCCOLUMN: 1, IFCFURNITURE: 1, IFCSTAIR: 1, IFCRAMP: 1, IFCRAILING: 2, IFCSPACE: 2, IFCGRID: 1, IFCGRIDAXIS: 2 };
  for (const [k, n] of Object.entries(want)) assert.equal(count(k), n, k);
  // openings: one per door, window and wall opening, one per slab or roof plane a shaft cuts
  const shaftCuts = [ids.floor, ids.ceiling].filter(id => ev.geom(id).slab.holes.length).length + ev.geom(ids.roof).roof.body.cells.filter(c => c.holes.length).length;
  assert.ok(shaftCuts >= 1);
  assert.equal(count("IFCOPENINGELEMENT"), 4 + shaftCuts); assert.equal(count("IFCRELVOIDSELEMENT"), 4 + shaftCuts); assert.equal(count("IFCRELFILLSELEMENT"), 3);
  // the reference level is not a storey
  assert.ok(of("IFCBUILDINGSTOREY").every(([, x]) => str(x.args[2]) !== "Parapet"));
  // the grid: one axis each way, tagged with the grid's name
  const [, grid] = of("IFCGRID")[0]; assert.equal(refs(grid.args[7]).length, 1); assert.equal(refs(grid.args[8]).length, 1);
  assert.deepEqual(of("IFCGRIDAXIS").map(([, x]) => str(x.args[0])).sort(), ["1", "A"]);
});
test("typesAndRelations", () => {
  const typed = new Map();
  for (const [, x] of of("IFCRELDEFINESBYTYPE")) {
    const t = E.get(refs(x.args[5])[0]), objs = refs(x.args[4]).map(r => E.get(r).ent);
    assert.ok(t.ent.endsWith("TYPE"), t.ent);
    for (const o of objs) assert.equal(o + "TYPE", t.ent, "a " + o + " typed by " + t.ent);
    typed.set(t, objs.length);
  }
  // one IFC type per kernel type in use
  const used = new Set(p.elements.filter(e => ["wall", "floor", "ceiling", "roof", "door", "window", "column", "component", "stair", "ramp", "railing"].includes(e.category)).map(e => e.type));
  assert.equal(typed.size, used.size); assert.equal(count("IFCRELDEFINESBYTYPE"), used.size);
  // the two windows share their type; type names are "Family: Type"
  const winType = [...typed].find(([t]) => t.ent === "IFCWINDOWTYPE"); assert.equal(winType[1], 2); assert.equal(str(winType[0].args[2]), "Fixed window: 120 × 150 cm".replace("×", "\\X2\\00D7\\X0\\"));
  // declared in the project
  const [, dec] = of("IFCRELDECLARES")[0]; assert.equal(E.get(refs(dec.args[4])[0]).ent, "IFCPROJECT"); assert.equal(refs(dec.args[5]).length, used.size);
  // every element is in exactly one storey (roof planes are parts of their roof instead)
  const held = new Map();
  for (const [, x] of of("IFCRELCONTAINEDINSPATIALSTRUCTURE")) { assert.equal(E.get(refs(x.args[5])[0]).ent, "IFCBUILDINGSTOREY"); for (const r of refs(x.args[4])) held.set(r, (held.get(r) || 0) + 1); }
  for (const ent of ["IFCWALL", "IFCDOOR", "IFCWINDOW", "IFCROOF", "IFCCOVERING", "IFCCOLUMN", "IFCFURNITURE", "IFCSTAIR", "IFCRAMP", "IFCRAILING", "IFCGRID"]) for (const [k] of of(ent)) assert.equal(held.get(k), 1, ent + " #" + k);
  const roofParts = of("IFCRELAGGREGATES").find(([, x]) => E.get(refs(x.args[4])[0]).ent === "IFCROOF");
  assert.equal(refs(roofParts[1].args[5]).length, count("IFCSLAB") - 1);
  for (const r of refs(roofParts[1].args[5])) assert.ok(!held.has(r));
  // spaces aggregated into their storey
  const sp = of("IFCRELAGGREGATES").filter(([, x]) => refs(x.args[5]).some(r => E.get(r).ent === "IFCSPACE"));
  assert.equal(sp.length, 1); assert.equal(E.get(refs(sp[0][1].args[4])[0]).ent, "IFCBUILDINGSTOREY");
  // voids and fills point at the right things
  for (const [, x] of of("IFCRELVOIDSELEMENT")) { assert.ok(["IFCWALL", "IFCSLAB", "IFCCOVERING"].includes(E.get(refs(x.args[4])[0]).ent)); assert.equal(E.get(refs(x.args[5])[0]).ent, "IFCOPENINGELEMENT"); }
  for (const [, x] of of("IFCRELFILLSELEMENT")) { assert.equal(E.get(refs(x.args[4])[0]).ent, "IFCOPENINGELEMENT"); assert.ok(["IFCDOOR", "IFCWINDOW"].includes(E.get(refs(x.args[5])[0]).ent)); }
  // a ceiling inside one room covers it
  const [, cov] = of("IFCRELCOVERSSPACES")[0]; assert.equal(E.get(refs(cov.args[4])[0]).ent, "IFCSPACE"); assert.equal(E.get(refs(cov.args[5])[0]).ent, "IFCCOVERING");
});
test("propertySets", () => {
  // the standard sets and the properties ifc-map.md lists for each, nothing else
  const LISTED = {
    Pset_WallCommon: ["Reference", "IsExternal", "LoadBearing", "FireRating"], Pset_SlabCommon: ["Reference", "IsExternal", "LoadBearing", "FireRating", "PitchAngle"],
    Pset_RoofCommon: ["Reference", "IsExternal", "FireRating"], Pset_CoveringCommon: ["Reference", "IsExternal", "FireRating"],
    Pset_DoorCommon: ["Reference", "IsExternal", "FireRating", "HandicapAccessible"], Pset_WindowCommon: ["Reference", "IsExternal", "FireRating"],
    Pset_StairCommon: ["Reference", "NumberOfRiser", "NumberOfTreads", "RiserHeight", "TreadLength"], Pset_RampCommon: ["Reference"],
    Pset_RailingCommon: ["Reference", "Height", "Diameter"], Pset_SpaceCommon: ["Reference", "IsExternal"], Pset_BuildingStoreyCommon: ["Reference", "AboveGround"],
  };
  const where = new Map();           // pset id -> "type" | entity of what it is on
  for (const [k, x] of E) if (x.ent.endsWith("TYPE") && x.args[5] !== "$") for (const r of refs(x.args[5])) where.set(r, x.ent);
  for (const [, x] of of("IFCRELDEFINESBYPROPERTIES")) { const ps = refs(x.args[5])[0]; for (const o of refs(x.args[4])) { assert.ok(E.has(o)); assert.ok(!E.get(o).ent.endsWith("TYPE")); } assert.ok(["IFCPROPERTYSET", "IFCELEMENTQUANTITY"].includes(E.get(ps).ent)); where.set(ps, E.get(refs(x.args[4])[0]).ent); }
  const seen = new Set();
  for (const [k, x] of of("IFCPROPERTYSET")) {
    const n = str(x.args[2]); seen.add(n); assert.ok(where.has(k), n + " is attached");
    const props = refs(x.args[4]).map(r => E.get(r)); assert.ok(props.every(q => q.ent === "IFCPROPERTYSINGLEVALUE"));
    if (n === "compu_Parameters") continue;
    assert.ok(LISTED[n], "a set ifc-map.md does not list: " + n);
    for (const q of props) assert.ok(LISTED[n].includes(str(q.args[0])), n + "." + str(q.args[0]));
  }
  for (const n of ["Pset_WallCommon", "Pset_SlabCommon", "Pset_RoofCommon", "Pset_CoveringCommon", "Pset_DoorCommon", "Pset_WindowCommon", "Pset_StairCommon", "Pset_RampCommon", "Pset_RailingCommon", "Pset_SpaceCommon", "Pset_BuildingStoreyCommon", "compu_Parameters"]) assert.ok(seen.has(n), n);
  // a type value on the type, an instance value on the occurrence
  const setsOn = (ent) => [...of("IFCPROPERTYSET")].filter(([k]) => where.get(k) === ent).map(([, x]) => ({ name: str(x.args[2]), props: refs(x.args[4]).map(r => str(E.get(r).args[0])) }));
  assert.ok(setsOn("IFCWALLTYPE").some(s => s.name === "Pset_WallCommon" && s.props.includes("LoadBearing")));
  assert.ok(!setsOn("IFCWALL").some(s => s.name === "Pset_WallCommon"));
  assert.ok(setsOn("IFCDOOR").some(s => s.name === "Pset_DoorCommon" && s.props.join() === "IsExternal"));
  assert.ok(setsOn("IFCDOORTYPE").some(s => s.name === "Pset_DoorCommon" && s.props.includes("HandicapAccessible")));
  assert.ok(setsOn("IFCWALL").some(s => s.name === "compu_Parameters" && s.props.includes("Base level") && s.props.includes("Volume")));
  assert.ok(!setsOn("IFCWALL").some(s => s.props.includes("Width")));
  assert.ok(setsOn("IFCWALLTYPE").some(s => s.name === "compu_Parameters" && s.props.includes("Width")));
  // the family parameter with a formula: its value on the type, the formula as the description
  const clear = all.find(x => x.ent === "IFCPROPERTYSINGLEVALUE" && str(x.args[0]) === "Clear width");
  assert.equal(str(clear.args[1]), "width - 2 * frameWidth"); assert.equal(clear.args[2], "IFCLENGTHMEASURE(0.8)");
  // the stair's numbers, the room's quantities
  const riser = all.find(x => x.ent === "IFCPROPERTYSINGLEVALUE" && str(x.args[0]) === "NumberOfRiser"); assert.equal(riser.args[2], `IFCCOUNTMEASURE(${ev.values(ids.stair).desiredRisers}.)`);
  const qto = of("IFCELEMENTQUANTITY"); assert.equal(qto.length, 2);
  const area = all.filter(x => x.ent === "IFCQUANTITYAREA").map(x => Number(x.args[3]));
  near(Math.max(...area), Math.max(ev.values(ids.room).area, ev.values(ids.room2).area) / 1e4, 1e-6);
  assert.deepEqual(all.filter(x => x.ent.startsWith("IFCQUANTITY")).map(x => str(x.args[0])).slice(0, 4), ["Height", "NetFloorArea", "NetVolume", "NetPerimeter"]);
});
test("materialLayers", () => {
  const sets = of("IFCMATERIALLAYERSET").map(([, x]) => ({ name: str(x.args[1]), th: refs(x.args[0]).map(r => Number(E.get(r).args[1])) }));
  const brick = sets.find(s => s.name.endsWith("Brick 19 + plaster 2+2")); near(brick.th.reduce((a, b) => a + b, 0), 0.23, 1e-9); assert.deepEqual(brick.th, [0.02, 0.19, 0.02]);
  // every wall, floor and ceiling has a usage; walls along AXIS2 with the location line's offset, slabs along AXIS3
  const usages = of("IFCMATERIALLAYERSETUSAGE").map(([k, x]) => ({ k, axis: x.args[1], sense: x.args[2], off: Number(x.args[3]) }));
  assert.equal(usages.filter(u => u.axis === ".AXIS2.").length, 5); assert.equal(usages.filter(u => u.axis === ".AXIS3.").length, 2);
  // (the walls stand on their centre lines: half of 23 cm, half of the partition's 10 cm)
  assert.deepEqual(usages.filter(u => u.axis === ".AXIS2.").map(u => Math.abs(u.off)).sort(), [0.05, 0.115, 0.115, 0.115, 0.115]);
  for (const [, x] of of("IFCRELASSOCIATESMATERIAL")) { const mat = E.get(refs(x.args[5])[0]).ent; assert.ok(["IFCMATERIALLAYERSET", "IFCMATERIALLAYERSETUSAGE", "IFCMATERIAL"].includes(mat)); for (const o of refs(x.args[4])) { const e = E.get(o).ent; if (mat === "IFCMATERIALLAYERSETUSAGE") assert.ok(["IFCWALL", "IFCSLAB", "IFCCOVERING"].includes(e)); } }
  // the layer names and categories
  const layer = all.find(x => x.ent === "IFCMATERIALLAYER"); assert.ok(["'Structure'", "'Finish 1'", "'Thermal'"].includes(layer.args[3]));
});
test("sameGlobalIds", () => {
  const again = ifc(p, evaluate(p), { date: new Date(Date.UTC(2027, 5, 1)), lang: "en" });
  assert.equal(again.slice(again.indexOf("DATA;")), text.slice(text.indexOf("DATA;")));
  // an edit keeps the other elements' GlobalIds, and the edited one's
  const q = M.setParam(p, ids.walls[0], "baseOffset", 10), other = ifc(q, evaluate(q), { lang: "en" });
  const gidOf = (t, ent) => [...t.matchAll(new RegExp(`=${ent}\\('([^']+)'`, "g"))].map(m => m[1]).sort();
  assert.deepEqual(gidOf(other, "IFCWALL"), gidOf(text, "IFCWALL")); assert.deepEqual(gidOf(other, "IFCSPACE"), gidOf(text, "IFCSPACE"));
  // Turkish names in the Turkish export
  const tr = ifc(p, ev, { lang: "tr" }); assert.match(tr, /IFCWALLTYPE\('[^']+',\$,'Duvar: Tu\\X2\\011F\\X0\\la 19 \+ s\\X2\\0131\\X0\\va 2\+2'/);
});
done("ifc.test.mjs");
