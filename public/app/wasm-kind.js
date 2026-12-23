// What kind of program a WebAssembly file is (terminal.js, embed-term.js): "java" (TeaVM: it imports "teavm", "teavmMemory",
// "computrStdin", ...; it runs on the page engine, like java) or "wasi" (a C program, gcc's output
// or a page's: the kernel runs it). Read from its import section, once for each file's bytes.
const dec = new TextDecoder();
const kinds = new WeakMap();
export function wasmKind(d) {
  let kind = kinds.get(d);
  if (!kind) { kind = importModules(d).some(m => m === "teavm" || m.startsWith("teavm")) ? "java" : "wasi"; kinds.set(d, kind); }
  return kind;
}
function importModules(b) {
  const mods = new Set();
  try {
    let i = 8;
    const leb = () => { let r = 0, sh = 0, x; do { x = b[i++]; r += (x & 0x7f) * 2 ** sh; sh += 7; } while (x & 0x80 && i < b.length); return r; };
    const name = () => { const n = leb(), x = dec.decode(b.subarray(i, i + n)); i += n; return x; };
    while (i < b.length) {
      const id = b[i++], size = leb(), end = i + size;
      if (id === 2) {
        for (let n = leb(); n > 0 && i < end; n--) {
          const m = name();
          if (m.startsWith("teavm")) return [m];
          mods.add(m); name();
          const kd = b[i++];
          const ref = () => (b[i] === 0x63 || b[i] === 0x64 ? (i++, leb()) : i++);   // a value type (a GC reference: and its heap type)
          if (kd === 0) leb();                                  // a function: its type
          else if (kd === 1) { ref(); const fl = leb(); leb(); if (fl & 1) leb(); }   // a table
          else if (kd === 2) { const fl = leb(); leb(); if (fl & 1) leb(); }          // a memory
          else if (kd === 3) { ref(); i++; }                    // a global: its type, mutable
          else if (kd === 4) { i++; leb(); }                    // a tag
          else break;
        }
        break;
      }
      i = end;
    }
  } catch { /* a broken file: what was read */ }
  return [...mods];
}
const strictDec = new TextDecoder("utf-8", { fatal: true });
