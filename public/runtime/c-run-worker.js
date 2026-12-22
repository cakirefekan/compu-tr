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
    const inst = await WebAssembly.instantiate(await WebAssembly.compile(wasm), { ...wasi.imports, computr: computrAlone() });
    const code = wasi.start(inst);
    out.flush(); err.flush();
    postMessage({ t: "exit", line: String(code) });
  } catch (e) {
    out.flush(); err.flush();
    postMessage({ t: "exc", line: String(e && e.message || e), kind: trapKind(e) });
  }
};

// The process calls of compu.tr's C headers (scripts/xcc-posix.py) come from the terminal's kernel
// (public/app/kernel/proc-worker.js). A program run here, with the Run button, is one process with no
// kernel: sleep waits, getpid answers, isatty looks at the console; fork, exec, pipe, kill and the
// like fail with ENOSYS (38), and a message says to use the terminal.
function computrAlone() {
  const wait = new Int32Array(new SharedArrayBuffer(4));
  let told = false;
  const nosys = (name) => () => {
    if (!told) { told = true; postMessage({ t: "err", line: `${name}(): processes run in the terminal (Terminal tab): ./program there.` }); }
    return -38;
  };
  const calls = {
    getpid: () => 2, getppid: () => 1, getpgid: () => 2, setpgid: () => 0, tcgetpgrp: () => 2, tcsetpgrp: () => 0,
    isatty: (fd) => (fd <= 2 ? 1 : 0),
    sleep_ms: (ms) => { if (ms > 0) Atomics.wait(wait, 0, 0, ms); return 0; },
    alarm: () => 0,
    signal: () => 0,
    chdir: () => -38, getcwd: () => -38,
  };
  // import names start with c_ (scripts/xcc-posix.py)
  return new Proxy(calls, { get: (t, k) => t[String(k).replace(/^c_/, "")] || nosys(String(k).replace(/^c_/, "")) });
}
