// node bim/tests/file-v3.test.mjs: project file version 3 (p2b-spec.md §10): a version-2 file of the example migrates
// (one revision, empty project information, no sheets) and validates; a version-1 file goes through both steps; a
// version-3 file with sheets, viewports, revisions and clouds round-trips deep-equal; invalid files are refused at the
// right path (two viewports of one view, a dangling sheet, a sheet number twice, two title blocks).
import { test, done, assert, M, evaluate, example } from "./lib.mjs";
import { SM, RV, INFO, sheetProject } from "./sheets-lib.mjs";
const PF = await import("../public/app/project-file.js");
const err = (text) => { try { PF.fromJSON(text); } catch (e) { return e; } return null; };
const VM_plan = (p, level) => M.VM.views(p).find(v => v.kind === "plan" && v.level === level && !v.primary).id;
const asV2 = (p) => { const o = JSON.parse(PF.toJSON(p)); o.version = 2; for (const k of ["sheets", "info", "revisions", "revisionSettings", "sheetSets"]) delete o[k]; return o; };

test("a version-2 file migrates", () => {
  const { p } = example(), o = asV2(p), q = PF.fromJSON(JSON.stringify(o));
  assert.equal(q.version, 3); assert.deepEqual(q.sheets, []); assert.deepEqual(q.sheetSets, []);
  assert.equal(q.revisions.length, 1); assert.equal(q.revisions[0].numbering, "numeric"); assert.equal(q.revisions[0].show, "cloudtag"); assert.equal(q.revisions[0].issued, false);
  assert.ok(Object.values(q.info).every(x => x === "") && Object.keys(q.info).length === M.INFO_KEYS.length);
  assert.deepEqual(q.revisionSettings, { by: "project", arcLength: 6 });
  assert.deepEqual(PF.validate(q), []);
  assert.equal(q.next, o.next, "the counter is untouched"); assert.equal(q.revisions[0].id, M.DEFAULT_REVISION_ID, "the default revision's id is outside the counter");
});
test("a version-1 file migrates through both steps", () => {
  const { p } = example(), o = asV2(p);
  o.version = 1; for (const k of ["views", "templates", "schedules", "constraints"]) delete o[k];
  o.elements = o.elements.filter(e => e.category !== "tag"); o.families = o.families.filter(f => f.category !== "tag");
  const room = o.families.find(f => f.template === "room");
  room.params.splice(6, 0, { builtin: true, default: true, group: "identity", key: "tag", kind: "yesno", scope: "instance" });
  const q = PF.fromJSON(JSON.stringify(o));
  assert.equal(q.version, 3); assert.ok(q.views.length > 4); assert.equal(q.revisions.length, 1); assert.deepEqual(PF.validate(q), []);
});
const full = () => {
  let { p, a, b, plan, ids } = sheetProject(), vp, rc;
  [p, vp] = SM.placeView(p, evaluate(p), { sheet: a, view: plan });
  [p, rc] = RV.addCloud(p, { view: plan, loops: [[[0, 0], [300, 0], [300, 200]]] });
  let sc; [p, sc] = RV.addCloud(p, { sheet: a, loops: [[[30, 30], [60, 30], [60, 60]]] });
  [p] = RV.addSheetTag(p, { sheet: a, host: sc, at: [70, 70] });
  let r2; [p, r2] = RV.addRevision(p, { description: "İkinci" });
  p = SM.setSheet(p, b, { revisions: [r2], drawnBy: "EÇ" });
  p = INFO.setInfo(p, { clientName: "İşveren A.Ş." });
  [p] = SM.saveSheetSet(p, { name: "Hepsi", sheets: [a, b] });
  return { p, a, b, vp, rc, plan, ids };
};
test("a version-3 file round-trips", () => {
  const { p } = full(), text = PF.toJSON(p), q = PF.fromJSON(text);
  assert.deepEqual(q, JSON.parse(text)); assert.equal(PF.toJSON(q), text); assert.deepEqual(PF.validate(q), []);
});
test("invalid version-3 files", () => {
  const { p, ids } = full();
  let q; [q] = SM.placeView(p, evaluate(p), { sheet: SM.sheets(p)[1].id, view: VM_plan(p, ids.l1) });
  const o = JSON.parse(PF.toJSON(q));
  const broken = (fn) => { const x = JSON.parse(JSON.stringify(o)); fn(x); return err(JSON.stringify(x)); };
  const vps = o.elements.filter(e => e.category === "viewport");
  let e = broken(x => { x.elements.find(el => el.id === vps[1].id).geom.placed = vps[0].geom.placed; }); assert.match(e.args.why, /twice/); assert.match(e.args.path, /geom\.placed$/);
  e = broken(x => { x.elements.find(el => el.category === "viewport").geom.sheet = "sh9999"; }); assert.match(e.args.path, /geom\.sheet$/);
  e = broken(x => { x.sheets[1].number = x.sheets[0].number; }); assert.equal(e.args.path, "sheets[1].number");
  e = broken(x => { const tb = x.elements.find(el => el.category === "titleblock"); x.elements.push({ ...tb, id: "e" + (x.next++) , geom: { ...tb.geom } }); }); assert.match(e.args.why, /second title block/);
  e = broken(x => { x.revisions = []; }); assert.equal(e.args.path, "revisions");
  e = broken(x => { x.elements.find(el => el.category === "revcloud").values.revision = "r9999"; }); assert.match(e.args.path, /values\.revision$/);
  e = broken(x => { x.sheets[1].revisions = ["r9999"]; }); assert.equal(e.args.path, "sheets[1].revisions");
  e = broken(x => { x.info.nope = ""; }); assert.equal(e.args.path, "info.nope");
});
done("file-v3.test.mjs");
