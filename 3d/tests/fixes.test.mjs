// node 3d/tests/fixes.test.mjs: steps and notches that cancel, faces kept flat, the far side, zero
// pushes, inset with holes, edge-touching unions, taking edges and points away, a line across a
// face, mirrors
import assert from "node:assert/strict";
import * as M from "../public/core/mesh.js";
import { boolean, splitFace, cancelOpposite, splitFaceByLine, load } from "../public/core/boolean.js";
const near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const move = (m, d) => M.mapVerts(m, m.v.map((_, i) => i), p => M.add(p, d));
const facing = (m, n) => m.f.map((_, i) => i).filter(i => M.dot(M.faceNormal(m, i), n) > 0.999);
const areaAt = (m, n, k, at) => facing(m, n).filter(i => Math.abs(M.dot(M.faceCenter(m, i), n) - at) < 1e-6).reduce((s, i) => s + M.faceArea(m, i), 0) * (k || 1);
const topOf = (m) => m.f.findIndex((_, i) => M.faceNormal(m, i)[2] > 0.9);
// no two faces of one plane facing opposite ways share any area
const w = await load();
function overlaps(m) {
  for (let g = 0; g < m.f.length; g++) for (let h = g + 1; h < m.f.length; h++) {
    const n = M.faceNormal(m, g);
    if (M.dot(n, M.faceNormal(m, h)) > -0.999 || Math.abs(M.dot(m.v[m.f[g][0][0]], n) - M.dot(m.v[m.f[h][0][0]], n)) > 1e-6) continue;
    const [u, v] = M.basis(n), to2 = (i) => [M.dot(m.v[i], u), M.dot(m.v[i], v)];
    const G = new w.CrossSection(m.f[g].map(l => l.map(to2))), H = new w.CrossSection(m.f[h].map(l => l.map(to2).reverse()));
    const I = G.intersect(H), a = I.isEmpty() ? 0 : I.area();
    G.delete(); H.delete(); I.delete();
    if (a > 1e-6) return true;
  }
  return false;
}

// 1. a step at the top's front edge pushed down 100, and all the way through
{
  const b = M.box(200, 200, 200), s = await splitFace(b, topOf(b), [[-50, -100, 200], [50, -100, 200], [50, 0, 200], [-50, 0, 200]]);
  const pushed = M.pushPull(s.mesh, s.inside[0], -100).mesh;
  assert.ok(overlaps(pushed), "before: the step's side lies on the front face");
  const c = await cancelOpposite(pushed);
  assert.ok(M.isClosed(c), "step: closed");
  near(M.volume(c), 8e6 - 100 * 100 * 100, 1e-3);
  near(areaAt(c, [0, -1, 0], 1, 100), 30000);
  assert.equal(facing(c, [0, 1, 0]).filter(i => Math.abs(M.faceCenter(c, i)[1] + 100) < 1e-6).length, 0, "no face at the front looking in");
  assert.ok(!overlaps(c));
  const through = await cancelOpposite(M.pushPull(s.mesh, s.inside[0], -200).mesh);
  assert.ok(M.isClosed(through), "through: closed");
  near(M.volume(through), 8e6 - 100 * 100 * 200, 1e-3);
  near(areaAt(through, [0, -1, 0], 1, 100), 20000);
  near(areaAt(through, [0, 0, -1], 1, 0), 30000);
  assert.ok(!overlaps(through));
  // nothing to cancel: the same mesh back
  const plain = M.box(10, 10, 10);
  assert.equal(await cancelOpposite(plain), plain);
}

// 2. a face that is not flat: split into flat pieces, and drawing on it keeps the solid closed
{
  const b = M.box(200, 200, 200), top = topOf(b), corner = b.f[top][0][0];
  const lifted = M.mapVerts(b, [corner], p => M.add(p, [0, 0, 20]));
  const s0 = await splitFace(lifted, top, [[-50, -50, 205], [50, -50, 205], [50, 50, 205], [-50, 50, 205]]);
  assert.ok(M.isClosed(s0.mesh), "split on a face that is not flat stays closed");
  const door = await splitFace(lifted, top, [[-50, -100, 205], [50, -100, 205], [50, 0, 205], [-50, 0, 205]]);
  assert.ok(M.isClosed(door.mesh), "a cut from its edge too");
  assert.ok(M.faceWarp(lifted, top) > 1);
  const p = M.planarize(lifted);
  assert.ok(p.f.every((_, i) => M.faceWarp(p, i) < 1e-6), "all faces flat");
  assert.ok(M.isClosed(p)); near(M.volume(p), M.volume(lifted), 1e-3);
  assert.equal(M.planarize(b), b, "a flat mesh comes back as it is");
  const big = p.f.map((_, i) => i).filter(i => M.faceNormal(p, i)[2] > 0.9).sort((x, y) => M.faceArea(p, y) - M.faceArea(p, x))[0];
  const c = M.faceCenter(p, big), sq = [[-20, -20], [20, -20], [20, 20], [-20, 20]].map(([x, y]) => [c[0] / 3 + x - 30, c[1] / 3 + y - 30, 0]);
  const n = M.faceNormal(p, big), d = M.dot(p.v[p.f[big][0][0]], n);
  const onPlane = sq.map(q => [q[0], q[1], (d - n[0] * q[0] - n[1] * q[1]) / n[2]]);
  const s = await splitFace(p, big, onPlane);
  assert.ok(s && M.isClosed(s.mesh), "split on a planarized face: closed");
}

// 3. the far side, and a top pushed down to the bottom
{
  const b = M.box(200, 200, 200), top = topOf(b);
  near(M.farSide(b, top), 200);
  assert.equal(M.farSide(M.plane(10, 10), 0), null);
  const s = await splitFace(b, top, [[-50, -100, 200], [50, -100, 200], [50, 0, 200], [-50, 0, 200]]);
  const step = await cancelOpposite(M.pushPull(s.mesh, s.inside[0], -100).mesh);
  const low = step.f.map((_, i) => i).find(i => M.faceNormal(step, i)[2] > 0.9 && Math.abs(M.faceCenter(step, i)[2] - 100) < 1e-6);
  near(M.farSide(step, low), 100);
  // the top beside the step goes down to the bottom
  near(M.farSide(step, topOf(step)), 200);
  for (const d of [-200, -300]) {
    const r = M.pushPull(b, top, d);
    assert.equal(r.made, "flat"); assert.equal(r.mesh.f.length, 1); assert.equal(r.fi, 0);
    near(M.faceArea(r.mesh, 0), 40000); near(M.bounds(r.mesh.v).hi[2], 0);
  }
  const up = M.pushPull(M.plane(200, 200), 0, 100).mesh, back = M.pushPull(up, 0, -100);
  assert.equal(back.made, "flat"); assert.equal(back.mesh.f.length, 1);
  assert.ok(M.faceNormal(back.mesh, 0)[2] > 0.99, "the rectangle faces up again");
}

// 4. a push of 0 changes nothing
{
  const p = M.plane(100, 100), e = M.extrude(p, 0, 0);
  assert.equal(e.f.length, 1); assert.notEqual(e, p);
  const r = M.pushPull(M.box(10, 10, 10), 1, 1e-12);
  assert.equal(r.made, "none"); assert.equal(r.mesh.f.length, 6); near(M.volume(r.mesh), 1000);
}

// 5. inset on a face with a hole: the outline moves in, the hole grows
{
  const b = M.box(200, 200, 200), top = topOf(b);
  const s = await splitFace(b, top, [[-50, -50, 200], [50, -50, 200], [50, 50, 200], [-50, 50, 200]]);
  assert.equal(s.mesh.f[top].length, 2);
  const ins = M.inset(s.mesh, top, 10);
  assert.ok(ins, "inset on a face with a hole");
  assert.ok(M.isClosed(ins)); near(M.volume(ins), 8e6, 1e-3);
  near(M.faceArea(ins, top), 180 * 180 - 120 * 120);
  assert.equal(ins.f.length, s.mesh.f.length + 8);
  assert.equal(M.inset(s.mesh, top, 30), null, "outline and hole would cross");
  // a plain face still insets as before
  const plain = M.inset(b, top, 10);
  assert.ok(M.isClosed(plain)); near(M.faceArea(plain, top), 180 * 180);
}

// 6. two boxes that touch along one edge: the union is closed, and the next boolean works
{
  const a = M.box(100, 100, 100), e = move(M.box(100, 100, 100), [100, 100, 0]);
  const u = await boolean("union", [a, e]);
  assert.ok(M.isClosed(u), "edge-touching union closed"); near(M.volume(u), 2e6, 1e-3);
  const next = await boolean("difference", [u, move(M.box(300, 300, 20), [50, 50, 40])]);
  assert.ok(M.isClosed(next)); near(M.volume(next), 2e6 - 2 * 100 * 100 * 20, 1e-3);
}

// 7. edges and points taken away
{
  const b = M.box(200, 200, 200), top = topOf(b);
  const cut = await splitFaceByLine(b, top, [0, -100, 200], [0, 100, 200]);
  const mid = cut.mesh.v.findIndex(p => M.len(M.sub(p, [0, -100, 200])) < 1e-9), other = cut.mesh.v.findIndex(p => M.len(M.sub(p, [0, 100, 200])) < 1e-9);
  const de = M.dissolveEdge(cut.mesh, mid, other);
  assert.equal(de.merged, true); assert.equal(de.removed, 0);
  assert.equal(de.mesh.f.length, 6); assert.equal(de.mesh.v.length, 8); assert.ok(M.isClosed(de.mesh));
  near(M.volume(de.mesh), 8e6, 1e-3);
  // a window drawn in the top: one of its edges taken away, it goes back into the top
  const win = await splitFace(b, top, [[-50, -50, 200], [50, -50, 200], [50, 50, 200], [-50, 50, 200]]);
  const wl = win.mesh.f[win.inside[0]][0], dw = M.dissolveEdge(win.mesh, wl[0], wl[1]);
  assert.equal(dw.merged, true); assert.equal(dw.mesh.f.length, 6); assert.equal(dw.mesh.f.every(f => f.length === 1), true); assert.ok(M.isClosed(dw.mesh));
  // an edge of the box: its two faces go
  const be = M.dissolveEdge(b, b.f[top][0][0], b.f[top][0][1]);
  assert.equal(be.merged, false); assert.equal(be.removed, 2); assert.equal(be.mesh.f.length, 4); assert.ok(!M.isClosed(be.mesh));
  assert.equal(M.dissolveEdge(b, 0, 6), null, "not an edge");
  // a point in the middle of a straight edge leaves its loops
  const line = M.weldTJunctions({ v: [...b.v, [0, -100, 200]], f: b.f }, [8]);
  assert.equal(line.f.flat(2).filter(i => i === 8).length, 2, "the point is in the top and the front");
  const dm = M.dissolveVertex(line, 8);
  assert.equal(dm.merged, true); assert.equal(dm.mesh.v.length, 8); assert.ok(M.isClosed(dm.mesh));
  // a point of a flat area where four faces meet: one face again
  const four = { v: [[0,0,0],[5,0,0],[10,0,0],[10,5,0],[10,10,0],[5,10,0],[0,10,0],[0,5,0],[5,5,0]],
    f: [[[0,1,8,7]], [[1,2,3,8]], [[8,3,4,5]], [[7,8,5,6]]] };
  const df = M.dissolveVertex(four, 8);
  assert.equal(df.merged, true); assert.equal(df.mesh.f.length, 1); near(M.faceArea(df.mesh, 0), 100);
  // a corner of the box: the three faces round it go
  const dc = M.dissolveVertex(b, 0);
  assert.equal(dc.merged, false); assert.equal(dc.removed, 3);
}

// 8. a line across a face
{
  const sq = M.plane(10, 10);
  const diag = await splitFaceByLine(sq, 0, [-5, -5, 0], [5, 5, 0]);
  assert.equal(diag.mesh.f.length, 2); near(M.faceArea(diag.mesh, 0), 50); near(M.faceArea(diag.mesh, 1), 50);
  assert.equal(diag.mesh.v.length, 4);
  const half = await splitFaceByLine(sq, 0, [0, -5, 0], [0, 5, 0]);
  assert.equal(half.mesh.f.length, 2); assert.equal(half.mesh.v.length, 6); near(M.faceArea(half.mesh, 0) + M.faceArea(half.mesh, 1), 100);
  near(M.faceArea(half.mesh, 0), 50);
  assert.equal(await splitFaceByLine(sq, 0, [0, -5, 0], [0, 2, 0]), null, "an end inside the face");
  assert.equal(await splitFaceByLine(sq, 0, [-5, -5, 0], [5, -5, 0]), null, "along an edge");
  assert.equal(await splitFaceByLine(sq, 0, [-5, -5, 0], [-5, 5, 0]), null, "along an edge, corner to corner");
  const b = M.box(200, 200, 200), top = topOf(b);
  const cut = await splitFaceByLine(b, top, [-100, -50, 200], [100, 30, 200]);
  assert.ok(M.isClosed(cut.mesh), "the solid stays closed"); assert.equal(cut.mesh.f.length, 7); near(M.volume(cut.mesh), 8e6, 1e-3);
  // a face with a hole: a line on the outline that would cross the hole does not cut it
  const win = await splitFace(b, top, [[-50, -50, 200], [50, -50, 200], [50, 50, 200], [-50, 50, 200]]);
  assert.equal(await splitFaceByLine(win.mesh, top, [0, -100, 200], [0, 100, 200]), null);
  const side = await splitFaceByLine(win.mesh, top, [-75, -100, 200], [-75, 100, 200]);
  assert.ok(M.isClosed(side.mesh)); near(M.faceArea(side.mesh, side.faces[0]) + M.faceArea(side.mesh, side.faces[1]), 40000 - 10000);
}

// 9. a mirror turns the loops round; mirrorFix turns them back
{
  const b = move(M.box(100, 50, 20), [30, 0, 0]), m = M.mapVerts(b, b.v.map((_, i) => i), p => [-p[0], p[1], p[2]]);
  assert.ok(M.volume(m) < 0);
  const f = M.mirrorFix(m);
  near(M.volume(f), 100000); assert.ok(M.isClosed(f));
}
console.log("fixes: all good");
