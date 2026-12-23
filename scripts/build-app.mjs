// Builds a finished program into a compu.tr program file (WebAssembly), with the same compilers and
// settings the IDE uses, so that a page can hand compu.tr a program to run without its source.
//   Java (TeaVM, strict mode, no names section; runs on the page engine like `java`):
//     node scripts/build-app.mjs java <source-dir> <MainClass> <out.wasm>
//   C (xcc and compu.tr's libc; runs in the kernel like a gcc output):
//     node scripts/build-app.mjs c <source-dir> <out.wasm> [file.c ...]   (default: every .c file)
// Needs Node >= 22 (WasmGC). Every .java / .c / .h file of <source-dir> is compiled.
import fs from "fs";
import path from "path";

const RT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../public/runtime");
const [lang, dir, ...rest] = process.argv.slice(2);
const files = (ext) => fs.readdirSync(dir).filter((f) => ext.some((e) => f.endsWith(e))).sort();

async function java(mainClass, out) {
  const { load } = await import(path.join(RT, "vendor/teavm/compiler.wasm-runtime.js"));
  const teavm = await load(path.join(RT, "vendor/teavm/compiler.wasm"), { nodejs: true });
  const c = teavm.exports.createCompiler();
  c.setSdk(new Int8Array(fs.readFileSync(path.join(RT, "vendor/teavm/compile-classlib-teavm.bin"))));
  c.setTeaVMClasslib(new Int8Array(fs.readFileSync(path.join(RT, "vendor/teavm/runtime-classlib-teavm.bin"))));
  const diags = [];
  const reg = c.onDiagnostic((d) => diags.push(`${d.severity} ${d.fileName}:${d.lineNumber} ${d.message}`));
  for (const f of files([".java"])) c.addSourceFile(f, fs.readFileSync(path.join(dir, f), "utf8"));
  let ok = c.compile();
  if (ok) ok = await c.generateWebAssembly({ outputName: "app", mainClass, strictMode: true, obfuscated: true });
  reg.destroy();
  if (!ok) throw new Error("Java build failed\n" + diags.join("\n"));
  const wasm = c.getWebAssemblyOutputFile("app.wasm");
  fs.writeFileSync(out, Buffer.from(wasm.buffer, wasm.byteOffset, wasm.byteLength));
  return wasm.byteLength;
}

async function c(out, only) {
  const { MemFS, loadBundle, makeWasi } = await import(path.join(RT, "c-wasi.js"));
  const mfs = new MemFS();
  loadBundle(mfs, fs.readFileSync(path.join(RT, "vendor/xcc/sysroot.bin")));
  mfs.mkdirp("/tmp");
  mfs.mkdirp("/work");
  const inputs = [];
  for (const f of files([".c", ".h"])) {
    mfs.write("/work/" + f, fs.readFileSync(path.join(dir, f), "utf8"));
    if (f.endsWith(".c") && (!only.length || only.includes(f))) inputs.push("/work/" + f);
  }
  let log = "";
  const dec = new TextDecoder();
  // the same arguments as runtime/c-compile-worker.js
  const wasi = makeWasi({ fs: mfs, args: ["/usr/bin/cc", "--stack-size=1048576", "-Wl,--export-table", "-o", "/work/a.wasm", ...inputs],
    onStderr: (b) => (log += dec.decode(b)), onStdout: (b) => (log += dec.decode(b)) });
  const cc = await WebAssembly.compile(fs.readFileSync(path.join(RT, "vendor/xcc/cc.wasm")));
  const code = wasi.start(await WebAssembly.instantiate(cc, wasi.imports));
  if (code !== 0) throw new Error("C build failed\n" + log);
  const wasm = stripNames(mfs.read("/work/a.wasm"));
  fs.writeFileSync(out, wasm);
  return wasm.length;
}

// drops the custom "name" section, so that the function names of the program are not shipped
function stripNames(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const keep = [b.subarray(0, 8)];
  let i = 8;
  const leb = () => { let r = 0, s = 0, x; do { x = b[i++]; r |= (x & 0x7f) << s; s += 7; } while (x & 0x80); return r >>> 0; };
  while (i < b.length) {
    const start = i, id = b[i++], size = leb(), body = i;
    i = body + size;
    if (id === 0) {
      let j = body, n = 0, s = 0, x;
      do { x = b[j++]; n |= (x & 0x7f) << s; s += 7; } while (x & 0x80);
      if (new TextDecoder().decode(b.subarray(j, j + n)) === "name") continue;
    }
    keep.push(b.subarray(start, i));
  }
  return Buffer.concat(keep.map((x) => Buffer.from(x)));
}

const size = lang === "java" ? await java(rest[0], rest[1]) : lang === "c" ? await c(rest[0], rest.slice(1)) : null;
if (size === null) { console.error("usage: build-app.mjs java <dir> <MainClass> <out.wasm> | c <dir> <out.wasm>"); process.exit(2); }
console.log(`${lang === "java" ? rest[1] : rest[0]}: ${size} bytes`);
