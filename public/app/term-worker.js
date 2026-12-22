// Runs one WASI program for the terminal (terminal.js): a coreutils command or a compiled C program.
// The page sends {module, args, env, cwd, fs, stdin, stdinBuffer, ttyOut, ttyErr, cap} and gets
//   {t: "out", fd, bytes}   output, sent in batches; the page takes their sizes off credit[0] (an
//                           Int32Array on a SharedArrayBuffer) once it has shown them, and the
//                           program waits while more than LAG bytes are not shown yet
//   {t: "stdin"}            the program waits for a line typed in the terminal (stdin-channel.js)
//   {t: "exit", code, fs, trap?}
// stdin: Uint8Array (a pipe or a file), null (nothing: end of input at once), or "tty" with
// stdinBuffer. cap: the most bytes a program may write (a pipe's reader takes no more); past it
// the program stops with 141, as on SIGPIPE.
import { makeWasi } from "./wasi.js";
import { stdinReader } from "/runtime/stdin-channel.js";

const LAG = 256 * 1024;

onmessage = async (ev) => {
  const { module, args, env, cwd, fs, stdin, stdinBuffer, ttyOut, ttyErr, cap = Infinity, credit } = ev.data;
  const lag = credit ? new Int32Array(credit) : null;
  const pending = { 1: [], 2: [] };
  let size = 0, last = performance.now(), written = 0;
  const flush = () => {
    for (const fd of [1, 2]) {
      if (!pending[fd].length) continue;
      const n = pending[fd].reduce((s, b) => s + b.length, 0), all = new Uint8Array(n);
      let o = 0;
      for (const b of pending[fd]) { all.set(b, o); o += b.length; }
      pending[fd] = [];
      if (lag) Atomics.add(lag, 0, n);
      postMessage({ t: "out", fd, bytes: all }, [all.buffer]);
      // the page is behind: wait until it has shown most of it
      if (lag) for (let v = Atomics.load(lag, 0); v > LAG; v = Atomics.load(lag, 0)) Atomics.wait(lag, 0, v, 50);
    }
    size = 0; last = performance.now();
  };
  class Full extends Error { }
  const sink = (fd, tty) => ({
    tty,
    write(bytes) {
      written += bytes.length;
      if (written > cap) { flush(); throw new Full(); }
      pending[fd].push(bytes); size += bytes.length;
      if (size > 65536 || performance.now() - last > 40) flush();
    },
  });
  let input = null;
  if (stdin === "tty") {
    const reader = stdinReader(stdinBuffer, flush);
    input = { read: () => reader.readChunk() };
  } else if (stdin instanceof Uint8Array) {
    let given = false;
    input = { read: () => { if (given) return null; given = true; return stdin; } };
  }
  const wasi = makeWasi({ fs, cwd, args, env, stdin: input, stdinTty: stdin === "tty", stdout: sink(1, ttyOut), stderr: sink(2, ttyErr) });
  let code, trap = null, error = null;
  try {
    const inst = await WebAssembly.instantiate(module, wasi.imports);
    code = wasi.start(inst);
  } catch (e) {
    if (e instanceof Full) code = 141;
    else { trap = trapKind(e); error = String(e && e.message || e); code = trap === "oob" ? 139 : trap === "div0" ? 136 : 134; }
  }
  flush();
  // files that grew in place keep spare room: send only their bytes
  for (const f of fs.files.values()) if (f.buf) { f.data = f.data.slice(); delete f.buf; }
  postMessage({ t: "exit", code, fs, trap, error });
};

function trapKind(e) {
  const m = String(e && e.message || e);
  if (/out of bounds/i.test(m)) return "oob";
  if (/divide by zero|division by zero|integer overflow/i.test(m)) return "div0";
  if (/call stack|stack overflow|too much recursion/i.test(m)) return "stack";
  if (/unreachable/i.test(m)) return "unreachable";
  return "other";
}
