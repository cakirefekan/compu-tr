// Compile-time benchmark outside the browser (no tab throttling, no other pages): TeaVM's
// in-browser compiler run in Node. Usage: node tests/bench/compile-bench.mjs [file.java ...]
// Each program is compiled in a new compiler ("cold") and again in the same one ("warm").
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "../../public/runtime/vendor/teavm/compiler.wasm-runtime.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const vendor = join(root, "public/runtime/vendor/teavm");
const sdk = readFileSync(join(vendor, "compile-classlib-teavm.bin"));
const rt = readFileSync(join(vendor, "runtime-classlib-teavm.bin"));
const options = JSON.parse(process.env.TEAVM_OPTIONS || '{"strictMode": true}');

// a new compiler module per program (one module serves one compiler, as in a browser worker)
async function newCompiler() {
  const t = performance.now();
  const teavm = await load(join(vendor, "compiler.wasm"), { nodejs: true });
  const c = teavm.exports.createCompiler();
  c.setSdk(new Int8Array(sdk.buffer, sdk.byteOffset, sdk.byteLength));
  c.setTeaVMClasslib(new Int8Array(rt.buffer, rt.byteOffset, rt.byteLength));
  return { c, ms: performance.now() - t };
}

async function compile(c, src) {
  const errors = [];
  const reg = c.onDiagnostic(d => { if (d.severity === "error") errors.push(String(d.message)); });
  c.clearSourceFiles(); c.clearInputClassFiles(); c.clearOutputFiles();
  c.addSourceFile("Main.java", src);
  const t0 = performance.now();
  let ok = c.compile();
  const t1 = performance.now();
  if (ok) ok = await c.generateWebAssembly({ outputName: "app", mainClass: "Main", obfuscated: false, ...options });
  const t2 = performance.now();
  reg.destroy();
  const size = ok ? c.getWebAssemblyOutputFile("app.wasm").byteLength : 0;
  return { ok, javac: Math.round(t1 - t0), teavm: Math.round(t2 - t1), kb: Math.round(size / 1024), errors: errors.slice(0, 2) };
}

const files = process.argv.slice(2);
const programs = files.length ? files.map(f => [f, readFileSync(f, "utf8")]) : [
  ["hello", 'public class Main { public static void main(String[] a) { System.out.println("hi"); } }'],
  ["scanner", 'import java.util.*; public class Main { public static void main(String[] a) { Scanner s = new Scanner(System.in); System.out.println(s.nextInt()); } }'],
  ["regex", 'public class Main { public static void main(String[] a) { System.out.println("a1b2".replaceAll("[0-9]", "#")); } }'],
  ["executor", 'import java.util.concurrent.*; public class Main { public static void main(String[] a) throws Exception { ExecutorService p = Executors.newFixedThreadPool(2); System.out.println(p.submit(() -> 42).get()); p.shutdown(); } }'],
];
// WARMUP=file: compile that program first (as the page does at start), then measure
const warmup = process.env.WARMUP ? readFileSync(process.env.WARMUP, "utf8") : null;
for (const [name, src] of programs) {
  const { c, ms } = await newCompiler();
  if (warmup) await compile(c, warmup);
  const cold = await compile(c, src);
  const warm = await compile(c, src + "\n// again");
  console.log(`${name.padEnd(12)} setup ${Math.round(ms)} ms | cold javac ${cold.javac} teavm ${cold.teavm} ms | warm javac ${warm.javac} teavm ${warm.teavm} ms | ${cold.kb} KiB${cold.ok ? "" : " FAILED " + cold.errors.join("; ")}`);
}
