// node bim/tests/file-v2.test.mjs: project file version 2 (p2a-spec.md §10): a version-1 file of the P1 example
// migrates (views, room tags, the rooms' tag parameter gone, marks given) and validates; a version-2 file round-trips
// deep-equal; invalid version-2 files are refused at the right path.
import { test, done, assert, M, evaluate, example } from "./lib.mjs";
const VM = M.VM;
const PF = await import("../public/app/project-file.js");
const ANNOT = await import("../public/app/annot/model.js");
const err = (text) => { try { PF.fromJSON(text); } catch (e) { return e; } return null; };
// the example written as P1 wrote it: version 1, no views, rooms with their tag parameter, doors and windows unmarked
function v1() {
  const { p, ids } = example(), o = JSON.parse(PF.toJSON(p));
  o.version = 1;
  for (const k of ["views", "templates", "schedules", "constraints"]) delete o[k];
  o.elements = o.elements.filter(e => e.category !== "tag");
  o.families = o.families.filter(f => f.category !== "tag");
  const room = o.families.find(f => f.template === "room");
  room.params.splice(6, 0, { builtin: true, default: true, group: "identity", key: "tag", kind: "yesno", scope: "instance" });
  for (const e of o.elements) { if (e.category === "room") e.values.tag = e.id !== ids.room2; if (e.values.mark) e.values.mark = ""; }
  return { o, ids };
}

test("a version-1 file migrates", () => {
  const { o, ids } = v1(), p = PF.fromJSON(JSON.stringify(o));
  assert.equal(p.version, 3);   // (P2b: through both migrations, file-v3.test.mjs)
  const kinds = VM.views(p).map(v => v.kind);
  assert.equal(kinds.filter(k => k === "plan").length, 2, "a floor plan for each level that makes plans");
  assert.equal(kinds.filter(k => k === "ceiling").length, 2);
  assert.equal(kinds.filter(k => k === "elevation").length, 4); assert.equal(kinds.filter(k => k === "3d").length, 1);
  // the four elevations stand round the model (+3 m)
  const north = VM.views(p).find(v => v.kind === "elevation" && v.section.dir === -90);
  assert.ok(north.section.at[1] >= 600 + 300 - 1, "north of the model");
  const tags = p.elements.filter(e => e.category === "tag");
  assert.deepEqual(tags.map(t => t.geom.host), [ids.room], "a room tag for the room whose tag was on");
  assert.equal(tags[0].geom.view, VM.views(p).find(v => v.kind === "plan" && v.level === ids.l0).id);
  assert.ok(!p.families.find(f => f.template === "room").params.some(d => d.key === "tag"), "the parameter goes");
  assert.ok(p.elements.filter(e => e.category === "room").every(r => !("tag" in r.values)));
  const marks = p.elements.filter(e => e.category === "door" || e.category === "window").map(e => [e.category, e.values.mark]);
  assert.deepEqual(marks, [["door", "1"], ["window", "1"], ["window", "2"]], "the next numbers of each category, in element order");
  assert.deepEqual(PF.validate(p), []);
  const ev = evaluate(p); assert.ok(ev.values(ids.room).area > 0);
  // a migrated file tags doors and windows as a new project does (review: no tag family was loaded)
  const A = ANNOT, door = p.elements.find(e => e.category === "door");
  const [q] = A.addTag(p, ev, { view: tags[0].geom.view, host: door.id });
  assert.ok(q.elements.some(e => e.category === "tag" && e.geom.host === door.id));
  assert.ok(["tag.door", "tag.window", "tag.room"].every(l => p.families.some(f => f.libraryId === l)));
  assert.ok(north.section.fit, "the four elevations follow the model");
});
test("a version-2 file round-trips", () => {
  let { p, ids } = example(), s, tp;
  [p, s] = VM.addSection(p, { a: [-100, 300], b: [900, 300] });
  [p, tp] = VM.addTemplate(p, { name: "T", for: "plan" });
  p = VM.assignTemplate(p, [VM.views(p)[0].id], tp);
  p = VM.setOverride(p, s, { el: ids.walls[0] }, { halftone: true });
  [p] = VM.placeTag(p, { view: VM.views(p)[0].id, host: ids.room });
  const text = PF.toJSON(p), q = PF.fromJSON(text);
  assert.deepEqual(q, JSON.parse(text)); assert.equal(PF.toJSON(q), text);
  assert.deepEqual(PF.validate(q), []);
});
test("invalid version-2 files", () => {
  let { p, ids } = example();
  [p] = VM.placeTag(p, { view: VM.views(p)[0].id, host: ids.room });
  const o = JSON.parse(PF.toJSON(p));
  const broken = (fn) => { const x = JSON.parse(JSON.stringify(o)); fn(x); return err(JSON.stringify(x)); };
  let e = broken(x => { x.views[0].level = "e9999"; }); assert.equal(e.code, "INVALID"); assert.equal(e.args.path, "views[0].level");
  e = broken(x => { x.views[0].scale = 0; }); assert.equal(e.args.path, "views[0].scale");
  e = broken(x => { x.views[0].range.cut.offset = 999; }); assert.match(e.args.why, /not in order/);
  e = broken(x => { x.views[0].template = "v9999"; }); assert.equal(e.args.path, "views[0].template");
  e = broken(x => { x.schedules = [{ id: "s1", name: "S", category: "door", fields: [], filters: Array(9).fill({ key: "mark", op: "eq", value: "" }), sort: [], itemize: true, grandTotals: false }]; });
  assert.equal(e.args.path, "schedules[0].filters");
  e = broken(x => { x.elements.find(el => el.category === "tag").geom.host = "e9999"; }); assert.match(e.args.path, /geom\.host$/);
  e = broken(x => { x.elements.find(el => el.category === "tag").geom.view = "v9999"; }); assert.match(e.args.path, /geom\.view$/);
  e = broken(x => { x.views[1].id = x.views[0].id; }); assert.match(e.args.why, /twice/);
});
done("file-v2.test.mjs");
