// Byte streams between the shell, its builtins and the programs it starts (sh-run.js, terminal.js).
//   Source: {read(): Promise<Uint8Array | null>, unread(bytes), tty?, close?()}   null = end of input
//   Sink:   {write(bytes | string): Promise | undefined, tty?, close?()}  throws EPIPE when no one reads
// A pipe is both: what one command writes, the next reads, with room for 64 KiB in between.

export class EPIPE extends Error { constructor() { super("Broken pipe"); this.code = "EPIPE"; } }
const enc = new TextEncoder();
const bytes = (b) => (typeof b === "string" ? enc.encode(b) : b);

// adds unread() and readLine() to a source that has read()
function withUnread(src) {
  let back = [];
  const read = src.read.bind(src);
  src.read = async () => (back.length ? back.shift() : read());
  src.unread = (b) => { if (b && b.length) back.unshift(b); };
  return src;
}

export function bytesSource(data) {
  let left = bytes(data);
  return withUnread({ async read() { const d = left; left = null; return d && d.length ? d : null; } });
}
export const nullSource = () => bytesSource(new Uint8Array(0));
export const nullSink = () => ({ write() { } });

// collects what is written (command substitution)
export function collector() {
  const parts = [];
  let n = 0;
  return {
    write(b) { b = bytes(b); parts.push(b); n += b.length; },
    bytes() { const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return all; },
    text() { return new TextDecoder().decode(this.bytes()); },
  };
}

export class Pipe {
  constructor(cap = 65536) {
    this.cap = cap;
    this.chunks = [];
    this.size = 0;
    this.writers = 1;          // open write ends
    this.readerOpen = true;
    this.waitRead = null;      // a reader waiting for data
    this.waitWrite = [];       // writers waiting for room
    const self = this;
    this.source = withUnread({
      read: () => self._read(),
      close() { self.readerOpen = false; self.chunks = []; self.size = 0; for (const w of self.waitWrite.splice(0)) w(); },
    });
    this.sink = { write: (b) => self._write(bytes(b)), close: () => self._closeWrite(), dup: () => { self.writers++; return self.sink; } };
  }
  async _write(b) {
    if (!b.length) return;
    while (this.readerOpen && this.size >= this.cap) await new Promise((r) => this.waitWrite.push(r));
    if (!this.readerOpen) throw new EPIPE();
    this.chunks.push(b); this.size += b.length;
    const r = this.waitRead; this.waitRead = null; if (r) r();
  }
  _closeWrite() {
    if (this.writers > 0 && --this.writers === 0) { const r = this.waitRead; this.waitRead = null; if (r) r(); }
  }
  async _read() {
    while (!this.chunks.length) {
      if (this.writers <= 0) return null;
      await new Promise((r) => { this.waitRead = r; });
    }
    const b = this.chunks.shift();
    this.size -= b.length;
    for (const w of this.waitWrite.splice(0)) w();
    return b;
  }
}

// reads one line (without the "\n"; null at the end of input; the delimiter can be another byte)
export async function readLine(src, delim = 10) {
  const parts = [];
  for (;;) {
    const b = await src.read();
    if (b === null) {
      if (!parts.length) return null;
      break;
    }
    const i = b.indexOf(delim);
    if (i >= 0) {
      parts.push(b.subarray(0, i));
      src.unread(b.subarray(i + 1));
      return { text: new TextDecoder().decode(concat(parts)), ended: true };
    }
    parts.push(b);
  }
  return { text: new TextDecoder().decode(concat(parts)), ended: false };
}
// reads n characters (read -n)
export async function readChars(src, n) {
  const dec = new TextDecoder();
  let out = "";
  while ([...out].length < n) {
    const b = await src.read();
    if (b === null) break;
    const text = dec.decode(b, { stream: true });
    const chars = [...text];
    const need = n - [...out].length;
    out += chars.slice(0, need).join("");
    if (chars.length > need) src.unread(enc.encode(chars.slice(need).join("")));
  }
  return out;
}
export async function readAll(src) {
  const parts = [];
  for (;;) { const b = await src.read(); if (b === null) break; parts.push(b); }
  return concat(parts);
}
export function concat(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0), all = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { all.set(p, o); o += p.length; }
  return all;
}
