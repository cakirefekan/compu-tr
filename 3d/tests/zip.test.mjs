// node 3d/tests/zip.test.mjs: the zip writer: known sums, read back by its own directory and by the system's unzip
import { zip, crc32, safeName } from "../public/core/zip.js";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const b = (s) => new TextEncoder().encode(s);
assert.equal(crc32(b("123456789")), 0xcbf43926); assert.equal(crc32(b("")), 0);
const files = [{ name: "01_paftalar/M-02_çatı-planı.svg", data: "<svg>ğüşıöç</svg>" }, { name: "boş.txt", data: "" }, { name: "04_model/ev.glb", data: Uint8Array.from({ length: 1000 }, (_, i) => i % 256) }, { name: "a.txt", data: "1" }, { name: "A.txt", data: "2" }, { name: "../../dışarı.txt", data: "x" }];
const z = zip(files, { date: new Date(2026, 11, 26, 14, 30, 8) }), v = new DataView(z.buffer);
// read by the directory at its end
function read(z) {
  const v = new DataView(z.buffer, z.byteOffset, z.length), e = z.length - 22, out = new Map(); assert.equal(v.getUint32(e, true), 0x06054b50); let p = v.getUint32(e + 16, true); assert.equal(p + v.getUint32(e + 12, true), e);
  for (let i = 0; i < v.getUint16(e + 10, true); i++) { assert.equal(v.getUint32(p, true), 0x02014b50); assert.ok(v.getUint16(p + 8, true) & 0x800, "UTF-8 names"); const n = v.getUint16(p + 28, true), size = v.getUint32(p + 24, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(z.subarray(p + 46, p + 46 + n)); assert.equal(v.getUint32(at, true), 0x04034b50); const d = z.subarray(at + 30 + v.getUint16(at + 26, true), at + 30 + v.getUint16(at + 26, true) + size); assert.equal(crc32(d), v.getUint32(p + 16, true)); out.set(name, d); p += 46 + n; }
  return out;
}
const back = read(z); assert.deepEqual([...back.keys()], ["01_paftalar/M-02_çatı-planı.svg", "boş.txt", "04_model/ev.glb", "a.txt", "A-2.txt", "dışarı.txt"]);
assert.equal(new TextDecoder().decode(back.get("01_paftalar/M-02_çatı-planı.svg")), "<svg>ğüşıöç</svg>"); assert.deepEqual([...back.get("04_model/ev.glb")], [...files[2].data]);
assert.equal(v.getUint16(12, true), (46 << 9) | (12 << 5) | 26, "its day");
assert.equal(read(zip([])).size, 0);
assert.equal(safeName(' Işık: "Köşk" / A*B? '), "Işık-Köşk-A-B"); assert.equal(safeName("..."), "dosya"); assert.equal(safeName("con"), "con_"); assert.equal(safeName("1. Kat planı"), "1.-Kat-planı");
if (process.platform !== "win32") {
  const d = mkdtempSync(join(tmpdir(), "zip-")); try { const f = join(d, "t.zip"); writeFileSync(f, z); assert.match(execFileSync("unzip", ["-t", f], { encoding: "utf8" }), /No errors detected/); } finally { rmSync(d, { recursive: true, force: true }); }
}
console.log("zip ok");
