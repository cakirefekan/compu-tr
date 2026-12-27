// node 3d/tests/areatable.test.mjs: Alan / Emsal (lists.js areaTable): per storey gross, in or out of FAR, net; the
// plot's figures against the allowed ones; the CSV keeps every row. And a room label's spot is tested in plan2d.test.
import { areaTable, areaCSV } from "../public/app/lists.js";
import { setupObjects, START } from "../public/app/setup.js";
import * as SC from "../public/app/scene.js";
import assert from "node:assert/strict";
const N = { ground: "Zemin Kat", storey: "{n}. Kat", basement: "Bodrum Kat", column: "Kolon", parcel: "Parsel" };
const scene = (spec) => { const s = SC.parse({ unit: "m", objects: [] }); s.objects = setupObjects({ ...START, ...spec }, N).objects; return s; };
// 10 x 8 m (slabs out to the columns' faces: 10,30 x 8,30), two storeys and a basement, on a 20 x 30 plot, TAKS 0,30 KAKS 0,60
{
  const t = await areaTable(scene({ basement: true, taks: 0.3, kaks: 0.6, pw: 2000, pd: 3000 }), "tr"), row = (k) => t.rows.find(r => r.cells.storey === k || r.key === k);
  assert.deepEqual(t.cols.map(c => c.key), ["storey", "gross", "in", "out", "net"]);
  const g = 10.3 * 8.3;
  for (const n of ["Zemin Kat", "1. Kat"]) { const r = row(n); assert.ok(Math.abs(r.values[1] - g) < 0.01, n + " " + r.values[1]); assert.equal(r.values[2], r.values[1]); assert.equal(r.values[3], 0); }
  // the basement is under the plot's level: out of FAR
  const b = row("Bodrum Kat"); assert.equal(b.values[2], 0); assert.ok(Math.abs(b.values[3] - g) < 0.01);
  const sum = t.rows.find(r => r.kind === "sub"); assert.ok(Math.abs(sum.values[2] - 2 * g) < 0.02 && Math.abs(sum.values[3] - g) < 0.02);
  assert.ok(Math.abs(row("plot").values[1] - 600) < 1e-6); assert.ok(Math.abs(row("foot").values[2] - 180) < 1e-6); assert.ok(Math.abs(row("floor").values[2] - 360) < 1e-6);
  assert.ok(Math.abs(row("floor").values[3] - (360 - 2 * g)) < 0.02, "what is left of the allowed floor area");
  const csv = areaCSV(t, "tr"); assert.match(csv, /^\ufeffKat;Brüt alan \(m²\);Emsale dahil \(m²\);Emsal harici \(m²\);Net alan \(m²\)\r\n/); assert.match(csv, /\r\nToplam;/); assert.match(csv, /\r\nEmsal alanı;[\d,]+;360;/);
  assert.match(areaCSV(t, "en"), /^\ufeffKat,Brüt alan \(m²\),/, "English: commas and points");
}
// no plot: the storeys only, and why there is no TAKS
{ const t = await areaTable(scene({ plot: false }), "en"); assert.ok(t.rows.every(r => r.kind !== "group")); assert.ok(t.notes.some(x => /No plot drawn/.test(x))); }
// nothing at all
{ const t = await areaTable(SC.parse({ unit: "m", objects: [] }), "tr"); assert.equal(t.rows.length, 0); assert.match(t.empty, /Henüz kat yok/); }
console.log("areatable ok");
