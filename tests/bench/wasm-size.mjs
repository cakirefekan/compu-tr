// Which functions and classes make a compiled program big: compiles one Java file in Node and
// lists the largest functions of the WebAssembly output (by the name section), grouped by class.
// Usage: node tests/bench/wasm-size.mjs File.java [top]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "../../public/runtime/vendor/teavm/compiler.wasm-runtime.js";

const vendor = join(dirname(fileURLToPath(import.meta.url)), "../../public/runtime/vendor/teavm");
const teavm = await load(join(vendor, "compiler.wasm"), { nodejs: true });
const c = teavm.exports.createCompiler();
for (const [f, set] of [["compile-classlib-teavm.bin", "setSdk"], ["runtime-classlib-teavm.bin", "setTeaVMClasslib"]]) {
  const b = readFileSync(join(vendor, f));
  c[set](new Int8Array(b.buffer, b.byteOffset, b.byteLength));
}
c.addSourceFile("Main.java", readFileSync(process.argv[2], "utf8"));
if (!c.compile() || !(await c.generateWebAssembly({ outputName: "app", mainClass: "Main", obfuscated: false, strictMode: true }))) throw new Error("compile failed");
const buf = new Uint8Array(c.getWebAssemblyOutputFile("app.wasm"));
let p = 8;
const leb = () => { let r = 0, s = 0, b; do { b = buf[p++]; r |= (b & 127) << s; s += 7; } while (b & 128); return r >>> 0; };
let imports = 0; const bodies = [], names = new Map(), sections = {};
while (p < buf.length) {
  const id = buf[p++], size = leb(), end = p + size;
  let label = id;
  if (id === 0) { const save = p; const nl = leb(); label = "custom:" + new TextDecoder().decode(buf.subarray(p, p + nl)); p = save; }
  sections[label] = (sections[label] || 0) + size;
  if (id === 2) { const n = leb(); for (let i = 0; i < n; i++) { let l = leb(); p += l; l = leb(); p += l; const k = buf[p++];
    if (k === 0) { leb(); imports++; } else if (k === 1) { p++; const f = leb(); leb(); if (f & 1) leb(); } else if (k === 2) { const f = leb(); leb(); if (f & 1) leb(); } else if (k === 3) { p += 2; } else if (k === 4) { p++; leb(); } } }
  if (id === 10) { const n = leb(); for (let i = 0; i < n; i++) { const sz = leb(); bodies.push(sz); p += sz; } }
  if (id === 0) { const nl = leb(); const nm = new TextDecoder().decode(buf.subarray(p, p + nl)); p += nl;
    if (nm === "name") { while (p < end) { const sid = buf[p++], ssz = leb(), send = p + ssz; if (sid === 1) { const n = leb(); for (let i = 0; i < n; i++) { const idx = leb(), l = leb(); names.set(idx, new TextDecoder().decode(buf.subarray(p, p + l))); p += l; } } p = send; } } }
  p = end;
}
const byClass = new Map();
const fns = bodies.map((sz, i) => [names.get(i + imports) || "#" + (i + imports), sz]);
for (const [n, sz] of fns) { const cls = n.split(/::|@/)[0]; byClass.set(cls, (byClass.get(cls) || 0) + sz); }
const top = +(process.argv[3] || 25);
console.log(`total ${Math.round(buf.length / 1024)} KiB; code ${Math.round((sections[10] || 0) / 1024)} KiB; data ${Math.round((sections[11] || 0) / 1024)} KiB; ${bodies.length} functions`);
console.log("sections " + JSON.stringify(Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, Math.round(v / 1024)]))));
console.log("-- classes");
for (const [n, sz] of [...byClass].sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(String(Math.round(sz / 1024)).padStart(5) + " KiB  " + n);
console.log("-- functions");
for (const [n, sz] of fns.sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(String(Math.round(sz / 1024)).padStart(5) + " KiB  " + n);
