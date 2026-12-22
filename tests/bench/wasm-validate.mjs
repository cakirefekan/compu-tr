// Compiles one Java file in Node and checks the WebAssembly TeaVM produces; on an invalid module,
// names the function that fails (from the name section). Usage: node tests/bench/wasm-validate.mjs File.java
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
const errors = [];
c.onDiagnostic(d => errors.push(String(d.message)));
c.addSourceFile("Main.java", readFileSync(process.argv[2], "utf8"));
if (!c.compile() || !(await c.generateWebAssembly({ outputName: "app", mainClass: "Main", obfuscated: false, strictMode: process.env.STRICT !== "0" }))) {
  console.log("compile failed", errors.slice(0, 5));
  process.exit(1);
}
const buf = new Uint8Array(c.getWebAssemblyOutputFile("app.wasm"));
try {
  await WebAssembly.compile(buf, { builtins: ["js-string"] });
  console.log("valid", buf.length);
} catch (e) {
  console.log(String(e.message));
  const m = /function #(\d+)/.exec(e.message);
  if (m) {
    let p = 8, imports = 0; const names = new Map();
    const leb = () => { let r = 0, s = 0, b; do { b = buf[p++]; r |= (b & 127) << s; s += 7; } while (b & 128); return r >>> 0; };
    while (p < buf.length) {
      const id = buf[p++], size = leb(), end = p + size;
      if (id === 2) { const n = leb(); for (let i = 0; i < n; i++) { let l = leb(); p += l; l = leb(); p += l; const k = buf[p++];
        if (k === 0) { leb(); imports++; } else if (k === 1) { p++; const f = leb(); leb(); if (f & 1) leb(); } else if (k === 2) { const f = leb(); leb(); if (f & 1) leb(); } else if (k === 3) { p += 2; } else if (k === 4) { p++; leb(); } } }
      if (id === 0) { const nl = leb(); const nm = new TextDecoder().decode(buf.subarray(p, p + nl)); p += nl;
        if (nm === "name") { while (p < end) { const sid = buf[p++], ssz = leb(), send = p + ssz; if (sid === 1) { const n = leb(); for (let i = 0; i < n; i++) { const idx = leb(), l = leb(); names.set(idx, new TextDecoder().decode(buf.subarray(p, p + l))); p += l; } } p = send; } } }
      p = end;
    }
    console.log("failing function:", names.get(+m[1]) || names.get(+m[1] + imports) || "?");
  }
}
