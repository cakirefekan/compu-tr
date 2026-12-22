// Runs one compiled C program (one check) in this worker; the page kills the worker on timeout.
// Output is capped so an endless printing loop cannot flood the page; ##CHECK-...## lines always pass.
import { makeWasi, trapKind } from "./c-wasi.js";
import { stdinReader } from "./stdin-channel.js";
const MAX_LINES = 400;


onmessage = async (ev) => {
  const { wasm, args, stdin, seed, clockBase, stdinBuffer, replay } = ev.data;
  let sent = 0, truncated = false;
  const emit = (t, line) => {
    if (line.startsWith("##CHECK-") || line.startsWith("##OWN-RESULT##")) { postMessage({ t, line }); return; }
    if (sent < MAX_LINES) { sent++; postMessage({ t, line }); }
    else if (!truncated) { truncated = true; postMessage({ t: "out", line: "[output truncated]" }); }
  };
  const stream = (t) => {
    const dec = new TextDecoder();
    let buf = "";
    return {
      write(bytes) {
        buf += dec.decode(bytes, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) { emit(t, buf.slice(0, i)); buf = buf.slice(i + 1); }
        if (buf.length > 4000) { emit(t, buf.slice(0, 4000)); buf = ""; }
      },
      flush() { if (buf) emit(t, buf); buf = ""; },
      partial() { if (buf) { postMessage({ t, line: buf, partial: true }); buf = ""; } },
    };
  };
  const out = stream("out"), err = stream("err");
  // compu.tr: stdin is the page's console; an unfinished output line (a prompt) is shown before waiting
  const reader = stdinBuffer ? stdinReader(stdinBuffer, () => { out.partial(); err.partial(); }) : null;
  const wasi = makeWasi({ args: ["prog", ...(args || [])], stdin: stdin || "", seed, clockBase, onStdout: b => out.write(b), onStderr: b => err.write(b),
    // with replay (no console channel), using up the given input asks the page for more (project.js run)
    readStdin: reader ? () => reader.readChunk() : replay ? () => { out.partial(); err.partial(); postMessage({ t: "need-input" }); return null; } : null });
  try {
    const inst = await WebAssembly.instantiate(await WebAssembly.compile(wasm), wasi.imports);
    const code = wasi.start(inst);
    out.flush(); err.flush();
    postMessage({ t: "exit", line: String(code) });
  } catch (e) {
    out.flush(); err.flush();
    postMessage({ t: "exc", line: String(e && e.message || e), kind: trapKind(e) });
  }
};
