// Minimal WASI (preview1) for the C checker: an in-memory file system, stdin from a string and
// stdout/stderr passed to callbacks. Used both to run the C compiler (vendor/xcc/cc.wasm) and to
// run the students' compiled programs. Works in Web Workers and in Node.

export class WasiExit extends Error {
  constructor(code) { super(`exit ${code}`); this.code = code; }
}

const E = { SUCCESS: 0, BADF: 8, EXIST: 20, INVAL: 28, ISDIR: 31, NOENT: 44, NOSYS: 52, NOTDIR: 54, SPIPE: 70 };
const FT = { CHAR: 2, DIR: 3, FILE: 4 };

// Simple file system: absolute paths -> Uint8Array; directories are a Set of paths.
export class MemFS {
  constructor() { this.files = new Map(); this.dirs = new Set(["/"]); }
  static norm(p) {
    const out = [];
    for (const part of p.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") out.pop(); else out.push(part);
    }
    return "/" + out.join("/");
  }
  mkdirp(p) {
    p = MemFS.norm(p);
    let cur = "";
    for (const part of p.split("/").filter(Boolean)) { cur += "/" + part; this.dirs.add(cur); }
  }
  write(p, data) {
    p = MemFS.norm(p);
    this.mkdirp(p.slice(0, p.lastIndexOf("/")) || "/");
    this.files.set(p, typeof data === "string" ? new TextEncoder().encode(data) : data);
  }
  read(p) { return this.files.get(MemFS.norm(p)); }
  clone() {
    const c = new MemFS();
    c.dirs = new Set(this.dirs);
    for (const [k, v] of this.files) c.files.set(k, v);  // files are replaced on write, not mutated
    return c;
  }
}

// Reads the sysroot bundle: [u16 name length][name][u32 size][bytes]... (big-endian, uncompressed)
export function loadBundle(fs, buf, prefix = "/") {
  const b = new Uint8Array(buf), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const dec = new TextDecoder();
  let i = 0;
  while (i < b.length) {
    const n = dv.getUint16(i); i += 2;
    const name = dec.decode(b.subarray(i, i + n)); i += n;
    const size = dv.getUint32(i); i += 4;
    fs.write(prefix + name, b.slice(i, i + size)); i += size;
  }
}

// opts: { fs, args, stdin (string|Uint8Array), onStdout(bytes), onStderr(bytes) }
export function makeWasi(opts) {
  // A session (the Run button's console) fixes the randomness and the wall clock, so that running
  // the same program again with more input repeats what it printed before: opts.seed seeds
  // random_get, and the wall clock starts at opts.clockBase at every run of the session.
  const rand = opts.seed != null ? seededRandom(opts.seed) : Math.random;
  const runStart = Date.now();
  const wallClock = opts.clockBase != null ? () => opts.clockBase + (Date.now() - runStart) : () => Date.now();
  const fs = opts.fs || new MemFS();
  const args = opts.args || ["a.out"];
  let stdin = typeof opts.stdin === "string" ? new TextEncoder().encode(opts.stdin) : (opts.stdin || new Uint8Array(0));
  let stdinPos = 0;
  const enc = new TextEncoder();
  let memory = null;
  const mem = () => new DataView(memory.buffer);
  const u8 = () => new Uint8Array(memory.buffer);

  // fd table: 0-2 stdio, 3 = preopened "/"
  const fds = new Map([[0, { kind: "stdin" }], [1, { kind: "out", cb: opts.onStdout }], [2, { kind: "out", cb: opts.onStderr }], [3, { kind: "dir", path: "/" }]]);
  let nextFd = 4;

  const str = (ptr, len) => new TextDecoder().decode(u8().subarray(ptr, ptr + len));
  const resolve = (dirfd, ptr, len) => {
    const d = fds.get(dirfd);
    if (!d || d.kind !== "dir") return null;
    const p = str(ptr, len);
    return MemFS.norm(p.startsWith("/") ? p : d.path + "/" + p);
  };
  const writeStat = (ptr, ft, size) => {
    const v = mem();
    for (let k = 0; k < 64; k += 8) v.setBigUint64(ptr + k, 0n, true);
    v.setUint8(ptr + 16, ft);
    v.setBigUint64(ptr + 24, 1n, true);
    v.setBigUint64(ptr + 32, BigInt(size), true);
  };
  const iovs = (ptr, cnt) => {
    const v = mem(), out = [];
    for (let k = 0; k < cnt; k++) out.push([v.getUint32(ptr + k * 8, true), v.getUint32(ptr + k * 8 + 4, true)]);
    return out;
  };
  const sizes = (list, countPtr, sizePtr) => {
    const v = mem();
    v.setUint32(countPtr, list.length, true);
    v.setUint32(sizePtr, list.reduce((s, a) => s + enc.encode(a).length + 1, 0), true);
    return E.SUCCESS;
  };
  const fill = (list, ptrsPtr, bufPtr) => {
    const v = mem(), m = u8();
    for (const a of list) {
      v.setUint32(ptrsPtr, bufPtr, true); ptrsPtr += 4;
      const b = enc.encode(a); m.set(b, bufPtr); m[bufPtr + b.length] = 0; bufPtr += b.length + 1;
    }
    return E.SUCCESS;
  };

  const imports = {
    args_sizes_get: (c, s) => sizes(args, c, s),
    args_get: (p, b) => fill(args, p, b),
    environ_sizes_get: (c, s) => sizes([], c, s),
    environ_get: () => E.SUCCESS,
    proc_exit: (code) => { throw new WasiExit(code); },
    sched_yield: () => E.SUCCESS,
    random_get: (ptr, len) => {
      const m = u8();
      for (let k = 0; k < len; k++) m[ptr + k] = (rand() * 256) | 0;
      return E.SUCCESS;
    },
    clock_res_get: (_id, ptr) => { mem().setBigUint64(ptr, 1000n, true); return E.SUCCESS; },
    clock_time_get: (id, _prec, ptr) => {
      const ms = id === 0 ? wallClock() : performance.now();
      mem().setBigUint64(ptr, BigInt(Math.round(ms * 1e6)), true);
      return E.SUCCESS;
    },
    fd_prestat_get: (fd, ptr) => {
      if (fd !== 3) return E.BADF;
      const v = mem(); v.setUint8(ptr, 0); v.setUint32(ptr + 4, 1, true);
      return E.SUCCESS;
    },
    fd_prestat_dir_name: (fd, ptr, len) => {
      if (fd !== 3) return E.BADF;
      if (len >= 1) u8()[ptr] = 47;  // "/"
      return E.SUCCESS;
    },
    fd_fdstat_get: (fd, ptr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      const v = mem();
      v.setUint8(ptr, f.kind === "dir" ? FT.DIR : f.kind === "file" ? FT.FILE : FT.CHAR);
      v.setUint16(ptr + 2, 0, true);
      v.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
      v.setBigUint64(ptr + 16, 0xffffffffffffffffn, true);
      return E.SUCCESS;
    },
    fd_fdstat_set_flags: () => E.SUCCESS,
    fd_filestat_get: (fd, ptr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind === "file") writeStat(ptr, FT.FILE, f.data.length);
      else writeStat(ptr, f.kind === "dir" ? FT.DIR : FT.CHAR, 0);
      return E.SUCCESS;
    },
    path_filestat_get: (dirfd, _flags, ptr, len, out) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (fs.dirs.has(p)) { writeStat(out, FT.DIR, 0); return E.SUCCESS; }
      const d = fs.files.get(p);
      if (!d) return E.NOENT;
      writeStat(out, FT.FILE, d.length);
      return E.SUCCESS;
    },
    path_open: (dirfd, _dirflags, ptr, len, oflags, _rb, _ri, fdflags, outPtr) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (fs.dirs.has(p)) {
        const fd = nextFd++; fds.set(fd, { kind: "dir", path: p });
        mem().setUint32(outPtr, fd, true); return E.SUCCESS;
      }
      if (oflags & 2) return E.NOTDIR;
      let data = fs.files.get(p);
      if (data && (oflags & 4) && (oflags & 1)) return E.EXIST;
      if (!data) {
        if (!(oflags & 1)) return E.NOENT;
        const parent = p.slice(0, p.lastIndexOf("/")) || "/";
        if (!fs.dirs.has(parent)) return E.NOENT;
        data = new Uint8Array(0); fs.files.set(p, data);
      }
      if (oflags & 8) { data = new Uint8Array(0); fs.files.set(p, data); }
      const fd = nextFd++;
      fds.set(fd, { kind: "file", path: p, data, pos: 0, append: !!(fdflags & 1), dirty: false });
      mem().setUint32(outPtr, fd, true);
      return E.SUCCESS;
    },
    path_unlink_file: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (fs.dirs.has(p)) return E.ISDIR;
      return fs.files.delete(p) ? E.SUCCESS : E.NOENT;
    },
    path_create_directory: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (fs.dirs.has(p) || fs.files.has(p)) return E.EXIST;
      fs.dirs.add(p); return E.SUCCESS;
    },
    path_remove_directory: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      return fs.dirs.delete(p) ? E.SUCCESS : E.NOENT;
    },
    path_rename: (fd1, p1, l1, fd2, p2, l2) => {
      const a = resolve(fd1, p1, l1), b = resolve(fd2, p2, l2);
      if (a === null || b === null) return E.BADF;
      const d = fs.files.get(a);
      if (!d) return E.NOENT;
      fs.files.delete(a); fs.files.set(b, d); return E.SUCCESS;
    },
    fd_close: (fd) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind === "file" && f.dirty) fs.files.set(f.path, f.data);
      if (fd > 3) fds.delete(fd);
      return E.SUCCESS;
    },
    fd_seek: (fd, offset, whence, outPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind !== "file") return E.SPIPE;
      const base = whence === 0 ? 0 : whence === 1 ? f.pos : f.data.length;
      const np = base + Number(offset);
      if (np < 0) return E.INVAL;
      f.pos = np;
      mem().setBigUint64(outPtr, BigInt(np), true);
      return E.SUCCESS;
    },
    fd_tell: (fd, outPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      mem().setBigUint64(outPtr, BigInt(f.pos || 0), true);
      return E.SUCCESS;
    },
    fd_read: (fd, iovPtr, iovCnt, nreadPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      let total = 0;
      // compu.tr: when the given input is used up, wait for the console (opts.readStdin blocks
      // until the user types; null = end of input)
      if (f.kind === "stdin" && stdinPos >= stdin.length && opts.readStdin) {
        const more = opts.readStdin();
        if (more && more.length) { stdin = more; stdinPos = 0; }
      }
      const m = u8();
      for (const [ptr, len] of iovs(iovPtr, iovCnt)) {
        let src, pos;
        if (f.kind === "stdin") { src = stdin; pos = stdinPos; }
        else if (f.kind === "file") { src = f.data; pos = f.pos; }
        else return E.BADF;
        const n = Math.max(0, Math.min(len, src.length - pos));
        m.set(src.subarray(pos, pos + n), ptr);
        if (f.kind === "stdin") stdinPos += n; else f.pos += n;
        total += n;
        if (n < len) break;
      }
      mem().setUint32(nreadPtr, total, true);
      return E.SUCCESS;
    },
    fd_write: (fd, iovPtr, iovCnt, nwrittenPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      let total = 0;
      for (const [ptr, len] of iovs(iovPtr, iovCnt)) {
        const bytes = u8().slice(ptr, ptr + len);
        if (f.kind === "out") { if (f.cb) f.cb(bytes); }
        else if (f.kind === "file") {
          if (f.append) f.pos = f.data.length;
          const end = f.pos + len;
          if (end > f.data.length) { const g = new Uint8Array(Math.max(end, f.data.length * 2)); g.set(f.data); f.data = g.subarray(0, end); }
          f.data.set(bytes, f.pos); f.pos = end; f.dirty = true;
          fs.files.set(f.path, f.data);
        } else return E.BADF;
        total += len;
      }
      mem().setUint32(nwrittenPtr, total, true);
      return E.SUCCESS;
    },
  };
  // anything else the program imports answers "not supported"
  const wasi = new Proxy(imports, { get: (t, k) => t[k] || (() => E.NOSYS) });

  return {
    fs,
    imports: { wasi_snapshot_preview1: wasi },
    // runs _start; returns the exit code (0 when main returns normally)
    start(instance) {
      memory = instance.exports.memory;
      try { instance.exports._start(); return 0; }
      catch (e) { if (e instanceof WasiExit) return e.code; throw e; }
    },
  };
}

// Kind of a WebAssembly trap, so the page can explain it in the student's language.
export function trapKind(e) {
  const m = String(e && e.message || e);
  if (/out of bounds/i.test(m)) return "oob";
  if (/divide by zero|division by zero/i.test(m)) return "div0";
  if (/call stack|stack overflow|too much recursion/i.test(m)) return "stack";
  if (/unreachable/i.test(m)) return "unreachable";
  return "";
}

// mulberry32: a small seeded generator in [0, 1)
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
