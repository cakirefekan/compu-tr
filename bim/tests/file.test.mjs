// node bim/tests/file.test.mjs: the project file (p1-spec.md §6): a round trip gives the same project and the
// same evaluation; the errors NOT_JSON, NOT_OURS, TOO_NEW and INVALID with the path; derived values are not stored.
import { test, done, assert, near, evaluate, example } from "./lib.mjs";
const PF = await import("../public/app/project-file.js");
const err = (text) => { try { PF.fromJSON(text); } catch (e) { assert.ok(e instanceof PF.FileError); return e; } assert.fail("no error"); };

test("roundTrip", () => {
  const { p, ids } = example(), text = PF.toJSON(p), q = PF.fromJSON(text);
  assert.deepEqual(q, JSON.parse(JSON.stringify(p)));
  assert.equal(PF.toJSON(q), text);                         // keys sorted: the same text again
  assert.deepEqual(PF.validate(p), []);
  const a = evaluate(p), b = evaluate(q);
  for (const id of Object.values(ids).flat()) assert.deepEqual(b.values(id), a.values(id), id);
  near(b.values(ids.room).area, a.values(ids.room).area);
  assert.equal(b.issues.length, a.issues.length);
  // one space of indent, keys in order
  assert.match(text, /^\{\n "constraints"/);
});
test("errors", () => {
  const { p } = example(), o = JSON.parse(PF.toJSON(p));
  assert.equal(err("{not json").code, "NOT_JSON");
  assert.equal(err(JSON.stringify({ format: "other", version: 1 })).code, "NOT_OURS");
  assert.equal(err("[1, 2]").code, "NOT_OURS");
  assert.equal(err(JSON.stringify({ ...o, version: PF.VERSION + 1 })).code, "TOO_NEW");
  const broken = (fn) => { const x = JSON.parse(JSON.stringify(o)); fn(x); return err(JSON.stringify(x)); };
  let e = broken(x => { x.elements[5].type = "t9999"; });
  assert.equal(e.code, "INVALID"); assert.equal(e.args.path, "elements[5].type");
  e = broken(x => { x.elements.find(el => el.category === "wall").values.baseConstraint = "e9999"; }); assert.match(e.args.path, /^elements\[\d+\]\.values\.baseConstraint$/);
  e = broken(x => { x.families.find(f => f.category === "wall").types[0].layers[0].thickness = 0.1; }); assert.match(e.args.path, /types\[0\]\.layers$/);
  e = broken(x => { x.elements.find(el => el.category === "door").geom.host = "e9999"; }); assert.match(e.args.path, /geom\.host$/);
  e = broken(x => { x.elements.find(el => el.category === "wall").values.colour = "red"; }); assert.equal(e.args.why, "unknown parameter");
  e = broken(x => { x.elements[3].id = x.elements[4].id; }); assert.match(e.args.why, /twice/);
  e = broken(x => { x.next = 2; }); assert.match(e.args.why, /beyond next/);
  e = broken(x => { x.elements.find(el => el.category === "wall").values.baseOffset = "10"; }); assert.equal(e.args.why, "wrong kind");
  assert.equal(PF.migrate(o), o);                           // the current version: nothing to do
});
test("derivedNotStored", () => {
  const { p } = example(), text = PF.toJSON(p), o = JSON.parse(text);
  for (const e of o.elements) {
    const fam = o.families.find(f => f.id === e.family);
    for (const k of Object.keys(e.values)) { const d = fam.params.find(x => x.key === k); assert.ok(!d.readOnly || (e.category === "room" && k === "level"), e.id + " stores " + k); }
  }
  for (const k of ["area", "volume", "perimeter", "headHeight", "actualRiserHeight", "unboundedHeight"]) assert.ok(!new RegExp('"' + k + '": [0-9]').test(text), k);
});
done("file.test.mjs");
