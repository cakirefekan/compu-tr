// The console input channel between the page and a running program (compu.tr).
// A SharedArrayBuffer: Int32 [0] state (0 = empty, 1 = data, 2 = end of input), [1] length,
// then the bytes. The worker asks for input and blocks in Atomics.wait until the page answers,
// so the program really waits at Scanner.nextLine() / scanf.
export const HEADER = 8, SIZE = 1 << 16;

// worker side: returns {read(): byte | -1, available(): n, readChunk(): Uint8Array | null}
export function stdinReader(buffer, beforeWait) {
  const ctrl = new Int32Array(buffer, 0, 2);
  let chunk = new Uint8Array(0), pos = 0, eof = false;
  const wait = () => {
    if (eof) return;
    if (beforeWait) beforeWait();
    postMessage({ t: "stdin" });
    Atomics.wait(ctrl, 0, 0);
    if (Atomics.load(ctrl, 0) === 2) eof = true;
    else { chunk = new Uint8Array(buffer, HEADER, ctrl[1]).slice(); pos = 0; }
    Atomics.store(ctrl, 0, 0);
  };
  return {
    read() { if (pos >= chunk.length) { wait(); if (pos >= chunk.length) return -1; } return chunk[pos++]; },
    available() { return chunk.length - pos; },
    readChunk() { if (pos >= chunk.length) { wait(); if (pos >= chunk.length) return null; } const c = chunk.subarray(pos); pos = chunk.length; return c; },
  };
}

// page side
export function stdinWriter(buffer) {
  const ctrl = new Int32Array(buffer, 0, 2);
  const bytes = new Uint8Array(buffer, HEADER);
  return {
    send(data) { const n = Math.min(data.length, SIZE - HEADER); bytes.set(data.subarray(0, n)); ctrl[1] = n; Atomics.store(ctrl, 0, 1); Atomics.notify(ctrl, 0); },
    end() { Atomics.store(ctrl, 0, 2); Atomics.notify(ctrl, 0); },
  };
}
