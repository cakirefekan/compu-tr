// node 3d/tests/dxf.test.mjs: reading 2D AutoCAD plans (ASCII DXF): units, joining lines, bulges,
// circles, blocks, and odd input
import { readDXF, dxfSummary } from "../public/core/dxf.js";
import assert from "node:assert/strict";
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " != " + b);
const ok = (s) => console.log("ok - " + s);

// a DXF from [code, value, code, value, ...]; sections wrap the entity pairs
const dxf = (...codes) => { const out = []; for (let i = 0; i < codes.length; i += 2) out.push(String(codes[i]), String(codes[i + 1])); return out.join("\n") + "\n"; };
const header = (u) => [0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1027", 9, "$INSUNITS", 70, u, 0, "ENDSEC"];
const entities = (...e) => [0, "SECTION", 2, "ENTITIES", ...e, 0, "ENDSEC", 0, "EOF"];
const line = (layer, x1, y1, x2, y2) => [0, "LINE", 8, layer, 10, x1, 20, y1, 30, 0, 11, x2, 21, y2, 31, 0];

// 1. four LINEs of a 4 × 3 m square in cm, drawn in any order and direction -> one closed polyline
{
  const r = readDXF(dxf(...header(5), ...entities(
    ...line("DUVAR", 0, 0, 400, 0), ...line("DUVAR", 400, 300, 0, 300),
    ...line("DUVAR", 400, 0, 400, 300), ...line("DUVAR", 0, 0, 0, 300.05))));
  assert.equal(r.unit, "cm"); assert.equal(r.scale, 1); assert.equal(r.guessed, false);
  assert.equal(r.polylines.length, 1);
  const p = r.polylines[0];
  assert.equal(p.layer, "DUVAR"); assert.equal(p.closed, true); assert.equal(p.pts.length, 4);
  assert.deepEqual(r.layers, [{ name: "DUVAR", count: 1 }]);
  // the 0.05 cm gap is snapped onto the first end seen
  assert.deepEqual(r.bounds, { min: [0, 0], max: [400, 300] });
  assert.equal(dxfSummary(r), "1 katman, 1 çizgi, birim: cm");
  ok("LINE square joins into one closed polyline");
}
// a T: three lines meeting at one point stay three; two lines far apart stay apart
{
  const r = readDXF(dxf(...header(5), ...entities(...line("A", 0, 0, 100, 0), ...line("A", 100, 0, 200, 0),
    ...line("A", 100, 0, 100, 100), ...line("A", 500, 0, 600, 0))));
  assert.equal(r.polylines.length, 4);
  assert.ok(r.polylines.every(p => !p.closed && p.pts.length === 2));
  ok("lines meeting three at a point are not joined");
}

// 2. LWPOLYLINE with a bulge of 1: a semicircle of radius 100 cm below the chord (0,0)-(200,0)
{
  const r = readDXF(dxf(...header(5), ...entities(0, "LWPOLYLINE", 8, "P", 90, 2, 70, 0, 10, 0, 20, 0, 42, 1, 10, 200, 20, 0)));
  const p = r.polylines[0];
  assert.equal(r.polylines.length, 1); assert.equal(p.closed, false);
  assert.deepEqual(p.pts[0], [0, 0]); assert.deepEqual(p.pts[p.pts.length - 1], [200, 0]);
  for (const [x, y] of p.pts) { near(Math.hypot(x - 100, y), 100, 1e-6); assert.ok(y <= 1e-9); }
  // chords within ~1 cm of the arc: 2 acos(1 - 1/100) per piece -> 12 pieces for a half turn
  assert.equal(p.pts.length, 13);
  near(r.bounds.min[1], -100, 1e-6);
  ok("LWPOLYLINE bulge makes a semicircle");
}
// a closed LWPOLYLINE (70 & 1)
{
  const r = readDXF(dxf(...header(6), ...entities(0, "LWPOLYLINE", 8, "P", 90, 3, 70, 1, 10, 0, 20, 0, 10, 4, 20, 0, 10, 4, 20, 3)));
  assert.equal(r.polylines[0].closed, true);
  assert.deepEqual(r.polylines[0].pts, [[0, 0], [400, 0], [400, 300]]);
  ok("closed LWPOLYLINE, metres");
}

// 3. CIRCLE of radius 50 cm: closed, every point on it, chord deviation <= 1 cm
{
  const r = readDXF(dxf(...header(5), ...entities(0, "CIRCLE", 8, "KOLON", 10, 10, 20, 20, 30, 0, 40, 50)));
  const p = r.polylines[0];
  assert.equal(p.closed, true); assert.equal(p.type, "CIRCLE");
  for (const [x, y] of p.pts) near(Math.hypot(x - 10, y - 20), 50);
  const n = p.pts.length, dev = 50 * (1 - Math.cos(Math.PI / n));
  assert.ok(n >= 8 && n <= 128 && dev <= 1 + 1e-9, n + " pieces, " + dev);
  // a tiny circle still has 8, a huge one at most 128
  const tiny = readDXF(dxf(...header(5), ...entities(0, "CIRCLE", 8, "0", 10, 0, 20, 0, 40, 0.5)));
  const huge = readDXF(dxf(...header(5), ...entities(0, "CIRCLE", 8, "0", 10, 0, 20, 0, 40, 1e6)));
  assert.equal(tiny.polylines[0].pts.length, 8); assert.equal(huge.polylines[0].pts.length, 128);
  ok("CIRCLE segmented within 1 cm, 8..128 pieces");
}
// ARC from 0 to 90 degrees
{
  const r = readDXF(dxf(...header(5), ...entities(0, "ARC", 8, "0", 10, 0, 20, 0, 40, 100, 50, 0, 51, 90)));
  const p = r.polylines[0];
  near(p.pts[0][0], 100); near(p.pts[0][1], 0); near(p.pts.at(-1)[0], 0); near(p.pts.at(-1)[1], 100);
  assert.equal(p.closed, false);
  ok("ARC");
}

// 4. INSERT of a block: base point (10, 0), a line (10,0)-(20,0) and a circle; inserted at (100, 100),
// turned 90 degrees, scaled 2 -> the line runs (100,100)-(100,120); the block's layer-0 line takes
// the INSERT's layer
{
  const r = readDXF(dxf(...header(5),
    0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, 2,
    0, "LAYER", 2, "0", 70, 0, 62, 7, 0, "LAYER", 2, "KAPI", 70, 0, 62, 1, 0, "LAYER", 2, "GIZLI", 70, 0, 62, -3,
    0, "ENDTAB", 0, "ENDSEC",
    0, "SECTION", 2, "BLOCKS",
    0, "BLOCK", 8, "0", 2, "K1", 70, 0, 10, 10, 20, 0, 30, 0,
    ...line("0", 10, 0, 20, 0),
    0, "CIRCLE", 8, "GIZLI", 10, 15, 20, 0, 40, 1,
    0, "ENDBLK", 8, "0",
    0, "ENDSEC",
    ...entities(0, "INSERT", 8, "KAPI", 2, "K1", 10, 100, 20, 100, 30, 0, 41, 2, 42, 2, 50, 90,
      0, "TEXT", 8, "KAPI", 10, 0, 20, 0, 1, "D1", 0, "MTEXT", 8, "KAPI", 1, "x", 0, "DIMENSION", 8, "OLCU")));
  const ln = r.polylines.find(p => p.type === "LINE"), c = r.polylines.find(p => p.type === "CIRCLE");
  assert.equal(ln.layer, "KAPI");
  near(ln.pts[0][0], 100); near(ln.pts[0][1], 100); near(ln.pts[1][0], 100); near(ln.pts[1][1], 120);
  // the circle (centre (15,0), r 1) becomes centre (100, 110), r 2, on a layer that is off
  assert.equal(c.layer, "GIZLI"); assert.equal(c.off, true);
  for (const [x, y] of c.pts) near(Math.hypot(x - 100, y - 110), 2);
  assert.ok(r.layers.some(l => l.name === "GIZLI" && l.off === true));
  assert.deepEqual(r.skipped, { TEXT: 1, MTEXT: 1, DIMENSION: 1 });
  ok("INSERT of a block, rotation 90, scale 2; layer 0 inherits; off layer flagged");
}
// nested blocks: a block that inserts itself stops at depth 8
{
  const r = readDXF(dxf(...header(5), 0, "SECTION", 2, "BLOCKS",
    0, "BLOCK", 2, "B", 10, 0, 20, 0, ...line("0", 0, 0, 1, 0), 0, "INSERT", 8, "0", 2, "B", 10, 5, 20, 0, 0, "ENDBLK",
    0, "ENDSEC", ...entities(0, "INSERT", 8, "X", 2, "B", 10, 0, 20, 0)));
  assert.equal(r.polylines.length, 8); assert.equal(r.skipped.DEEP, 1);
  ok("recursive INSERT stops at depth 8");
}

// 5. $INSUNITS 4: millimetres become centimetres
{
  const r = readDXF(dxf(...header(4), ...entities(...line("A", 0, 0, 5000, 0))));
  assert.equal(r.unit, "mm"); assert.equal(r.scale, 0.1);
  assert.deepEqual(r.polylines[0].pts, [[0, 0], [500, 0]]);
  // forced unit wins over the header
  const f = readDXF(dxf(...header(4), ...entities(...line("A", 0, 0, 5, 0))), { unit: "m" });
  assert.equal(f.unit, "m"); assert.deepEqual(f.polylines[0].pts, [[0, 0], [500, 0]]);
  ok("$INSUNITS 4 mm scaling; opts.unit forces");
}

// 6. no header (unitless): a 12 m plan drawn in metres, one in cm, one in mm
{
  const m = readDXF(dxf(...entities(...line("A", 0, 0, 12, 0), ...line("A", 0, 0, 0, 8))));
  assert.equal(m.unit, "m"); assert.equal(m.guessed, true); assert.equal(m.scale, 100);
  assert.deepEqual(m.bounds, { min: [0, 0], max: [1200, 800] });
  assert.equal(dxfSummary(m), "1 katman, 1 çizgi, birim: m (tahmin)");
  assert.equal(dxfSummary(m, "en"), "1 layer, 1 line, unit: m (guessed)");
  const cm = readDXF(dxf(...header(0), ...entities(...line("A", 0, 0, 1200, 0))));
  assert.equal(cm.unit, "cm"); assert.equal(cm.guessed, true);
  const mm = readDXF(dxf(...entities(...line("A", 0, 0, 120000, 0))));
  assert.equal(mm.unit, "mm"); assert.equal(mm.scale, 0.1);
  // a circle of r 0.5 m guessed as metres is cut for 1 cm, not for 1 m
  const c = readDXF(dxf(...entities(0, "CIRCLE", 8, "0", 10, 0, 20, 0, 40, 6)));
  assert.equal(c.unit, "m"); assert.ok(c.polylines[0].pts.length > 30);
  ok("unitless extent guess: m, cm, mm");
}

// 7. CRLF, leading spaces, POLYLINE/VERTEX/SEQEND, ELLIPSE, SPLINE
{
  const t = dxf(...header(5), ...entities(
    0, "POLYLINE", 8, "PL", 66, 1, 70, 1, 0, "VERTEX", 8, "PL", 10, 0, 20, 0, 0, "VERTEX", 8, "PL", 10, 100, 20, 0,
    0, "VERTEX", 8, "PL", 10, 100, 20, 100, 0, "SEQEND", 8, "PL",
    0, "ELLIPSE", 8, "E", 10, 0, 20, 0, 11, 200, 21, 0, 40, 0.5, 41, 0, 42, 6.283185307179586,
    0, "SPLINE", 8, "S", 70, 8, 71, 3, 72, 8, 73, 4, 74, 0, 40, 0, 40, 0, 40, 0, 40, 0, 40, 1, 40, 1, 40, 1, 40, 1,
    10, 0, 20, 0, 10, 100, 20, 100, 10, 200, 20, 100, 10, 300, 20, 0))
    .split("\n").map(s => "  " + s).join("\r\n");
  const r = readDXF(t);
  const pl = r.polylines.find(p => p.layer === "PL"), el = r.polylines.find(p => p.layer === "E"), sp = r.polylines.find(p => p.layer === "S");
  assert.deepEqual(pl.pts, [[0, 0], [100, 0], [100, 100]]); assert.equal(pl.closed, true);
  assert.equal(el.closed, true);
  for (const [x, y] of el.pts) near((x / 200) ** 2 + (y / 100) ** 2, 1);
  near(r.bounds.min[0], -200); near(r.bounds.min[1], -100);
  // a cubic Bezier as a spline: it starts and ends on the end control points, midpoint (150, 75)
  assert.deepEqual(sp.pts[0], [0, 0]); near(sp.pts.at(-1)[0], 300); near(sp.pts.at(-1)[1], 0);
  const mid = sp.pts[(sp.pts.length - 1) / 2]; near(mid[0], 150); near(mid[1], 75);
  ok("CRLF and leading spaces; POLYLINE, ELLIPSE, SPLINE");
}

// 8. garbage never throws and gives nothing
{
  for (const g of ["", "hello world", "0\nLINE\n10\nabc\n20\n", "\u0000\u0001binary?", null, undefined, 42, "0\nSECTION\n2",
    "AutoCAD Binary DXF\r\n\u001a\u0000", "999\ncomment\n0\nEOF\n", "0\nINSERT\n2\nNOPE\n"]) {
    const r = readDXF(g);
    assert.ok(Array.isArray(r.polylines) && Array.isArray(r.layers) && r.bounds && r.skipped);
    if (g !== "0\nLINE\n10\nabc\n20\n") assert.equal(r.polylines.length, 0);
  }
  assert.equal(dxfSummary(readDXF("junk")), "Okunabilir çizgi bulunamadı");
  assert.equal(dxfSummary(null, "en"), "No readable lines found");
  ok("garbage input returns empty without throwing");
}
console.log("dxf: all good");
