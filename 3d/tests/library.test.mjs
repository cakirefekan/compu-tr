// node 3d/tests/library.test.mjs: every library item is made of closed solids, at its sizes
import * as M from "../public/app/mesh.js";
import * as L from "../public/app/library.js";
import assert from "node:assert/strict";
for (const type of L.TYPES) {
  const parts = L.make(type, {});
  assert.ok(parts.length >= 1, type);
  for (const p of parts) {
    assert.ok(M.isClosed(p.mesh), type + "/" + p.part + " closed");
    assert.ok(M.volume(p.mesh) > 0, type + "/" + p.part + " volume");
  }
}
const t = L.make("table", { width: 200, height: 90 });
const b = M.bounds(t.flatMap(p => p.mesh.v));
assert.equal(Math.round(b.hi[0] - b.lo[0]), 200); assert.equal(Math.round(b.hi[2]), 90);
const st = L.make("stairs", { steps: 10, rise: 200, run: 30 })[0].mesh;
assert.equal(Math.round(M.bounds(st.v).hi[2]), 200); assert.equal(Math.round(M.bounds(st.v).hi[1]), 300);
assert.equal(L.keyOf("chair", {}), L.keyOf("chair", { width: 45 }));
console.log("library: all good (" + L.TYPES.join(", ") + ")");
