// node bim/tests/view3d-props.test.mjs: 3D views' properties on the kernel side (p2a-spec.md §2.1, §4.4; no WebGL):
// the section box and the camera stored and validated; the default 3D view reused.
import { test, done, assert, M, house } from "./lib.mjs";
const VM = M.VM;
const PF = await import("../public/app/project-file.js");
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return null; };

test("section box", () => {
  let { p } = house();
  const id = VM.views(p).find(v => v.kind === "3d").id;
  assert.equal(VM.view(p, id).box3d.on, false);
  p = VM.setView(p, id, { box3d: { on: true, lo: [0, 0, -10], hi: [300, 400, 250] } });
  assert.deepEqual(VM.view(p, id).box3d, { on: true, lo: [0, 0, -10], hi: [300, 400, 250] });
  assert.equal(code(() => VM.setView(p, id, { box3d: { on: true, lo: [0, 0, 0], hi: [0, 10, 10] } })), "VIEW_FIELD");
  const plan = VM.views(p).find(v => v.kind === "plan").id;
  assert.equal(code(() => VM.setView(p, plan, { box3d: { on: true, lo: [0, 0, 0], hi: [1, 1, 1] } })), "VIEW_FIELD", "only 3D views");
  assert.deepEqual(PF.validate(JSON.parse(PF.toJSON(p))), []);
});
test("camera", () => {
  let { p } = house(), c;
  [p, c] = VM.add3D(p, { camera: { eye: [-500, -500, 160], target: [250, 200, 120], persp: true } });
  p = VM.setView(p, c, { camera: { eye: [-600, -400, 170], target: [250, 200, 100], persp: false, fov: 50 } });
  assert.equal(VM.view(p, c).camera.persp, false);
  assert.equal(code(() => VM.setView(p, c, { camera: { eye: [0, 0, 0], target: [0, 0, 0] } })), "VIEW_FIELD");
  assert.equal(code(() => VM.add3D(p, { camera: { eye: [0, 0], target: [1, 1, 1] } })), "VIEW_FIELD");
});
test("the default 3D view is one per project", () => {
  let { p } = house();
  const n = p.views.length, [q, id] = VM.add3D(p);
  assert.equal(q.views.length, n); assert.equal(VM.view(q, id).subtype, "default");
  const gone = VM.removeView(p, id), [r, id2] = VM.add3D(gone);
  assert.equal(VM.view(r, id2).subtype, "default", "made again when missing");
});
done("view3d-props.test.mjs");
