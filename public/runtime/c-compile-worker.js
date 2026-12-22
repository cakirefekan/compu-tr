// Compiles C with xcc's wcc (vendor/xcc/cc.wasm, itself WebAssembly) in an in-memory file system.
// Messages in:  {type:"init"} | {type:"compile", id, files:{name:text}, inputs:[name], extraArgs?}
// Messages out: {type:"ready"} | {type:"fatal", message} | {type:"result", id, ok, stderr, wasm}
// -Wl,--export-table (extraArgs replaces it): the terminal's kernel calls a program's signal handlers through its function
// table (public/app/kernel/proc-worker.js); it changes nothing else.
import { MemFS, loadBundle, makeWasi } from "./c-wasi.js";

let ready = null, ccModule = null, baseFs = null;

async function init() {
  const [cc, sys] = await Promise.all([
    fetch(new URL("./vendor/xcc/cc.wasm", import.meta.url)).then(r => { if (!r.ok) throw new Error(`cc.wasm: HTTP ${r.status}`); return r.arrayBuffer(); }),
    fetch(new URL("./vendor/xcc/sysroot.bin", import.meta.url)).then(r => { if (!r.ok) throw new Error(`sysroot.bin: HTTP ${r.status}`); return r.arrayBuffer(); }),
  ]);
  ccModule = await WebAssembly.compile(cc);
  baseFs = new MemFS();
  loadBundle(baseFs, sys);
  baseFs.mkdirp("/tmp"); baseFs.mkdirp("/work");
  postMessage({ type: "ready" });
}

async function compile(m) {
  await (ready = ready || init());
  const fs = baseFs.clone();
  for (const [name, text] of Object.entries(m.files)) fs.write("/work/" + name, text);
  let stderr = "";
  const dec = new TextDecoder();
  const wasi = makeWasi({
    fs, args: ["/usr/bin/cc", "--stack-size=1048576", ...(m.extraArgs || ["-Wl,--export-table"]), ...(m.objectOnly ? ["-c", "-o", "/work/a.o"] : ["-o", "/work/a.wasm"]), ...m.inputs.map(n => "/work/" + n)],
    onStdout: (b) => { stderr += dec.decode(b); }, onStderr: (b) => { stderr += dec.decode(b); },
  });
  const inst = await WebAssembly.instantiate(ccModule, wasi.imports);
  let code;
  try { code = wasi.start(inst); }
  catch (e) { stderr += `\nThe C compiler crashed: ${e.message || e}`; code = 1; }
  const wasm = code === 0 && !m.objectOnly ? fs.read("/work/a.wasm") : null;
  if (m.objectOnly) { postMessage({ type: "result", id: m.id, ok: code === 0, stderr, wasm: null }); return; }
  postMessage({ type: "result", id: m.id, ok: !!wasm, stderr, wasm }, wasm ? [wasm.buffer] : []);
}

let queue = Promise.resolve();
onmessage = (ev) => {
  const m = ev.data;
  if (m.type === "init") {
    ready = ready || init().catch(e => { postMessage({ type: "fatal", message: String(e.message || e) }); ready = null; });
  } else if (m.type === "compile") {
    queue = queue.then(() => compile(m)).catch(e =>
      postMessage({ type: "result", id: m.id, ok: false, stderr: "The C compiler failed: " + String(e.message || e), wasm: null }));
  }
};
