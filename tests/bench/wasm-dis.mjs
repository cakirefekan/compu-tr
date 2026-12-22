// Prints the instructions of one function of a compiled program (WebAssembly with GC), to see
// what TeaVM generated where a module does not validate.
// Usage: node tests/bench/wasm-dis.mjs File.java <function name part>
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
c.compile();
await c.generateWebAssembly({ outputName: "app", mainClass: "Main", obfuscated: false, strictMode: true });
const buf = new Uint8Array(c.getWebAssemblyOutputFile("app.wasm"));
let p = 8;
const leb = () => { let r = 0, s = 0, b; do { b = buf[p++]; r += (b & 127) * 2 ** s; s += 7; } while (b & 128); return r; };
const sleb = () => { let r = 0, s = 0, b; do { b = buf[p++]; r |= (b & 127) << s; s += 7; } while (b & 128); if (s < 32 && (b & 0x40)) r |= -1 << s; return r; };
let imports = 0; const bodies = [], names = new Map();
while (p < buf.length) {
  const id = buf[p++], size = leb(), end = p + size;
  if (id === 2) { const n = leb(); for (let i = 0; i < n; i++) { let l = leb(); p += l; l = leb(); p += l; const k = buf[p++];
    if (k === 0) { leb(); imports++; } else if (k === 1) { p++; const f = leb(); leb(); if (f & 1) leb(); } else if (k === 2) { const f = leb(); leb(); if (f & 1) leb(); } else if (k === 3) { p += 2; } else if (k === 4) { p++; leb(); } } }
  if (id === 10) { const n = leb(); for (let i = 0; i < n; i++) { const sz = leb(); bodies.push([p, p + sz]); p += sz; } }
  if (id === 0) { const nl = leb(); const nm = new TextDecoder().decode(buf.subarray(p, p + nl)); p += nl;
    if (nm === "name") { while (p < end) { const sid = buf[p++], ssz = leb(), send = p + ssz; if (sid === 1) { const n = leb(); for (let i = 0; i < n; i++) { const idx = leb(), l = leb(); names.set(idx, new TextDecoder().decode(buf.subarray(p, p + l))); p += l; } } p = send; } } }
  p = end;
}
// "=name" matches the whole name, else a part of it
const want = process.argv[3];
const target = [...names].find(([, n]) => (want.startsWith("=") ? n === want.slice(1) : n.includes(want)));
if (!target) throw new Error("no such function");
const [fi, fname] = target;
const [start, stop] = bodies[fi - imports];
console.log(fname, "function", fi, "body", start, "-", stop);
p = start;
const groups = leb();
for (let g = 0; g < groups; g++) { const n = leb(); const t = buf[p++]; if (t === 0x63 || t === 0x64) sleb(); console.log(`  locals ${n} x 0x${t.toString(16)}`); }
const bt = () => { const b = buf[p]; if (b === 0x40) { p++; return "[]"; } if (b === 0x63 || b === 0x64) { p++; return (b === 0x63 ? "ref null " : "ref ") + sleb(); } if (b >= 0x6a) { p++; return "0x" + b.toString(16); } return "type " + sleb(); };
const heap = () => { const b = buf[p]; if (b >= 0x69 && b <= 0x74) { p++; return "0x" + b.toString(16); } return String(sleb()); };
let depth = 1;
const out = (s) => console.log(String(p).padStart(8) + " " + "  ".repeat(Math.max(0, depth)) + s);
while (p < stop) {
  const at = p, op = buf[p++];
  const line = (s) => console.log(String(at).padStart(8) + " " + "  ".repeat(Math.max(0, depth)) + s);
  switch (op) {
    case 0x02: line("block " + bt()); depth++; break;
    case 0x03: line("loop " + bt()); depth++; break;
    case 0x04: line("if " + bt()); depth++; break;
    case 0x05: depth--; line("else"); depth++; break;
    case 0x0b: depth--; line("end"); break;
    case 0x0c: line("br " + leb()); break;
    case 0x0d: line("br_if " + leb()); break;
    case 0x0e: { const n = leb(); const ls = []; for (let i = 0; i <= n; i++) ls.push(leb()); line("br_table " + ls.join(" ")); break; }
    case 0x0f: line("return"); break;
    case 0x00: line("unreachable"); break;
    case 0x01: line("nop"); break;
    case 0x10: { const f = leb(); line("call " + (names.get(f) || f)); break; }
    case 0x14: line("call_ref " + leb()); break;
    case 0x11: line("call_indirect " + leb() + " " + leb()); break;
    case 0x1a: line("drop"); break;
    case 0x1b: line("select"); break;
    case 0x08: line("throw " + leb()); break;
    case 0x1f: { const b = bt(); const n = leb(); const cs = []; for (let i = 0; i < n; i++) { const k = buf[p++]; if (k === 0 || k === 1) cs.push(k + ":" + leb() + "->" + leb()); else cs.push(k + "->" + leb()); } line("try_table " + b + " " + cs.join(",")); depth++; break; }
    case 0x06: line("try " + bt()); depth++; break;
    case 0x07: depth--; line("catch " + leb()); depth++; break;
    case 0x19: depth--; line("catch_all"); depth++; break;
    case 0x20: line("local.get " + leb()); break;
    case 0x21: line("local.set " + leb()); break;
    case 0x22: line("local.tee " + leb()); break;
    case 0x23: line("global.get " + leb()); break;
    case 0x24: line("global.set " + leb()); break;
    case 0x41: line("i32.const " + sleb()); break;
    case 0x42: { let r = 0n, s = 0n, b; do { b = buf[p++]; r |= BigInt(b & 127) << s; s += 7n; } while (b & 128); line("i64.const " + r); break; }
    case 0x43: p += 4; line("f32.const"); break;
    case 0x44: p += 8; line("f64.const"); break;
    case 0xd0: line("ref.null " + heap()); break;
    case 0xd1: line("ref.is_null"); break;
    case 0xd2: line("ref.func " + leb()); break;
    case 0xd3: line("ref.eq"); break;
    case 0xd4: line("ref.as_non_null"); break;
    case 0xd5: line("br_on_null " + leb()); break;
    case 0xd6: line("br_on_non_null " + leb()); break;
    case 0xfb: {
      const sub = leb();
      const two = [2, 3, 4, 5, 17], one = [0, 1, 6, 7, 11, 12, 13, 14, 16];
      if (two.includes(sub)) line(`gc.${sub} ${leb()} ${leb()}`);
      else if (one.includes(sub)) line(`gc.${sub} ${leb()}`);
      else if (sub === 8 || sub === 9 || sub === 10 || sub === 18 || sub === 19) line(`gc.${sub} ${leb()} ${leb()}`);
      else if (sub >= 20 && sub <= 23) line(`gc.${sub === 22 || sub === 23 ? "ref.cast" : "ref.test"} ${heap()}`);
      else if (sub === 24 || sub === 25) { const fl = buf[p++]; line(`gc.br_on_cast${sub === 25 ? "_fail" : ""} ${leb()} ${heap()} ${heap()} (${fl})`); }
      else line(`gc.${sub}`);
      break;
    }
    case 0xfc: { const sub = leb(); if (sub >= 8) { leb(); if (sub === 8 || sub === 10 || sub === 12 || sub === 14) leb(); } line("misc." + sub); break; }
    default:
      if (op >= 0x28 && op <= 0x3e) { leb(); leb(); line("mem 0x" + op.toString(16)); }
      else if (op === 0x3f || op === 0x40) { p++; line("memory 0x" + op.toString(16)); }
      else line("op 0x" + op.toString(16));
  }
}
