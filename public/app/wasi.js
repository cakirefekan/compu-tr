// WASI (preview1) for the terminal: runs coreutils (vendor/coreutils/coreutils.wasm) and the students'
// compiled C programs over the project's files, in a Web Worker (term-worker.js).
//
// The file system is a plain object that crosses postMessage: {files: Map<path, {data, mtime}>,
// dirs: Map<path, mtime>}, absolute paths ("/" is the project's folder), mtime in ms.
// Two preopened folders: "/" (the project's folder) and "." (the shell's working folder).
// wasi-libc (coreutils) takes the leading "/" and "./" away and so uses the last one, ".", for every
// path: relative paths ("a.txt", "../b") work from the working folder. xcc's libc (the students'
// C programs) opens relative paths in "." and absolute ones in "/".

export class Exit extends Error {
  constructor(code) { super(`exit ${code}`); this.code = code; }
}

const E = { SUCCESS: 0, ACCES: 2, BADF: 8, EXIST: 20, INVAL: 28, ISDIR: 31, NOENT: 44, NOSYS: 52, NOTDIR: 54, NOTEMPTY: 55, NOTSUP: 58, PERM: 63, SPIPE: 70, XDEV: 75 };
const FT = { UNKNOWN: 0, CHAR: 2, DIR: 3, FILE: 4 };
const ALL_RIGHTS = 0x1fffffffn;
const TTY_RIGHTS = ALL_RIGHTS & ~(4n | 32n);   // no FD_SEEK, no FD_TELL: isatty() says yes

export function norm(p) {
  const out = [];
  for (const part of p.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop(); else out.push(part);
  }
  return "/" + out.join("/");
}
export const parentOf = (p) => (p === "/" ? "/" : p.slice(0, p.lastIndexOf("/")) || "/");

// opts: {fs, cwd, args, env: {NAME: value}, stdin, stdout, stderr}
//   stdin: {read(): Uint8Array | null (end)}; null = empty
//   stdout/stderr: {write(bytes), tty: bool}
export function makeWasi(opts) {
  const { fs } = opts;
  const cwd = opts.cwd || "/";
  const args = opts.args || ["prog"];
  const env = Object.entries(opts.env || {}).map(([k, v]) => `${k}=${v}`);
  const enc = new TextEncoder(), dec = new TextDecoder();
  let memory = null;
  const dv = () => new DataView(memory.buffer);
  const u8 = () => new Uint8Array(memory.buffer);

  // inode numbers: stable per path within one run (cp and mv compare them)
  const inodes = new Map();
  let nextIno = 2;
  const ino = (p) => { if (!inodes.has(p)) inodes.set(p, nextIno++); return inodes.get(p); };

  const fds = new Map([
    [0, { kind: "in" }],
    [1, { kind: "out", sink: opts.stdout }],
    [2, { kind: "out", sink: opts.stderr }],
    [3, { kind: "dir", path: "/", pre: "/" }],
    [4, { kind: "dir", path: cwd, pre: "." }],
  ]);
  let nextFd = 5;
  let stdinBuf = new Uint8Array(0), stdinPos = 0, stdinEnd = !opts.stdin;

  const str = (ptr, len) => dec.decode(u8().subarray(ptr, ptr + len));
  const resolve = (dirfd, ptr, len) => {
    const d = fds.get(dirfd);
    if (!d || d.kind !== "dir") return null;
    const p = str(ptr, len);
    return norm(p.startsWith("/") ? p : d.path + "/" + p);
  };
  const isDir = (p) => fs.dirs.has(p);
  const isFile = (p) => fs.files.has(p);
  const setDirty = (p) => fs.dirs.set(parentOf(p), Date.now());

  const writeStat = (ptr, p, ft, size, mtime) => {
    const v = dv(), ns = BigInt(Math.round((mtime || 0) * 1e6));
    v.setBigUint64(ptr, 1n, true);
    v.setBigUint64(ptr + 8, BigInt(p ? ino(p) : 1), true);
    v.setUint8(ptr + 16, ft);
    for (let k = 17; k < 24; k++) v.setUint8(ptr + k, 0);
    v.setBigUint64(ptr + 24, 1n, true);
    v.setBigUint64(ptr + 32, BigInt(size), true);
    v.setBigUint64(ptr + 40, ns, true);
    v.setBigUint64(ptr + 48, ns, true);
    v.setBigUint64(ptr + 56, ns, true);
  };
  const statPath = (ptr, p) => {
    if (isDir(p)) { writeStat(ptr, p, FT.DIR, 4096, fs.dirs.get(p)); return E.SUCCESS; }
    const f = fs.files.get(p);
    if (!f) return E.NOENT;
    writeStat(ptr, p, FT.FILE, f.data.length, f.mtime);
    return E.SUCCESS;
  };
  const iovs = (ptr, cnt) => {
    const v = dv(), out = [];
    for (let k = 0; k < cnt; k++) out.push([v.getUint32(ptr + k * 8, true), v.getUint32(ptr + k * 8 + 4, true)]);
    return out;
  };
  const sizes = (list, countPtr, sizePtr) => {
    const v = dv();
    v.setUint32(countPtr, list.length, true);
    v.setUint32(sizePtr, list.reduce((s, a) => s + enc.encode(a).length + 1, 0), true);
    return E.SUCCESS;
  };
  const fill = (list, ptrsPtr, bufPtr) => {
    const v = dv(), m = u8();
    for (const a of list) {
      v.setUint32(ptrsPtr, bufPtr, true); ptrsPtr += 4;
      const b = enc.encode(a); m.set(b, bufPtr); m[bufPtr + b.length] = 0; bufPtr += b.length + 1;
    }
    return E.SUCCESS;
  };
  // a file's bytes grow in place; fs keeps the same object
  const ensure = (f, size) => {
    const file = fs.files.get(f.path);
    if (!file) return null;
    if (file.data.length < size) {
      const cap = file.buf && file.buf.length >= size ? file.buf : new Uint8Array(Math.max(size, (file.buf?.length || 0) * 2, 256));
      if (cap !== file.buf) cap.set(file.data);
      file.buf = cap;
      file.data = cap.subarray(0, size);
    }
    return file;
  };
  const writeAt = (f, bytes, pos) => {
    const file = ensure(f, Math.max(pos + bytes.length, fs.files.get(f.path)?.data.length || 0));
    if (!file) return E.BADF;
    file.data.set(bytes, pos);
    file.mtime = Date.now();
    return E.SUCCESS;
  };
  const readStdin = () => {
    if (stdinPos < stdinBuf.length || stdinEnd) return;
    const more = opts.stdin.read();
    if (more === null) { stdinEnd = true; return; }
    stdinBuf = more; stdinPos = 0;
  };
  const sleepBuf = new Int32Array(new SharedArrayBuffer(4));
  const sleep = (ms) => { if (ms > 0) Atomics.wait(sleepBuf, 0, 0, ms); };

  const imports = {
    args_sizes_get: (c, s) => sizes(args, c, s),
    args_get: (p, b) => fill(args, p, b),
    environ_sizes_get: (c, s) => sizes(env, c, s),
    environ_get: (p, b) => fill(env, p, b),
    proc_exit: (code) => { throw new Exit(code); },
    proc_raise: () => { throw new Exit(134); },
    sched_yield: () => E.SUCCESS,
    random_get: (ptr, len) => { crypto.getRandomValues(u8().subarray(ptr, ptr + len)); return E.SUCCESS; },
    clock_res_get: (_id, ptr) => { dv().setBigUint64(ptr, 1000n, true); return E.SUCCESS; },
    clock_time_get: (id, _prec, ptr) => {
      const ms = id === 0 ? Date.now() : performance.now();
      dv().setBigUint64(ptr, BigInt(Math.round(ms * 1e6)), true);
      return E.SUCCESS;
    },
    // only clock subscriptions (sleep); fd subscriptions are answered as ready
    poll_oneoff: (inPtr, outPtr, n, neventsPtr) => {
      const v = dv();
      let wait = Infinity, events = 0;
      for (let k = 0; k < n; k++) {
        const s = inPtr + k * 48, tag = v.getUint8(s + 8);
        if (tag === 0) {
          const timeout = Number(v.getBigUint64(s + 24, true)) / 1e6, abs = v.getUint16(s + 40, true) & 1;
          wait = Math.min(wait, abs ? timeout - Date.now() : timeout);
        }
      }
      if (wait !== Infinity) sleep(wait);
      for (let k = 0; k < n; k++) {
        const s = inPtr + k * 48, e = outPtr + events * 32;
        v.setBigUint64(e, v.getBigUint64(s, true), true);
        v.setUint16(e + 8, E.SUCCESS, true);
        v.setUint8(e + 10, v.getUint8(s + 8));
        for (let j = 16; j < 32; j++) v.setUint8(e + j, 0);
        events++;
      }
      v.setUint32(neventsPtr, events, true);
      return E.SUCCESS;
    },
    fd_prestat_get: (fd, ptr) => {
      const f = fds.get(fd);
      if (!f || !f.pre) return E.BADF;
      const v = dv(); v.setUint8(ptr, 0); v.setUint32(ptr + 4, f.pre.length, true);
      return E.SUCCESS;
    },
    fd_prestat_dir_name: (fd, ptr, len) => {
      const f = fds.get(fd);
      if (!f || !f.pre) return E.BADF;
      u8().set(enc.encode(f.pre).subarray(0, len), ptr);
      return E.SUCCESS;
    },
    fd_fdstat_get: (fd, ptr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      const v = dv();
      const tty = (f.kind === "out" && f.sink?.tty) || (f.kind === "in" && opts.stdinTty);
      v.setUint8(ptr, f.kind === "dir" ? FT.DIR : f.kind === "file" ? FT.FILE : tty ? FT.CHAR : FT.UNKNOWN);
      v.setUint16(ptr + 2, f.append ? 1 : 0, true);
      v.setBigUint64(ptr + 8, tty ? TTY_RIGHTS : ALL_RIGHTS, true);
      v.setBigUint64(ptr + 16, ALL_RIGHTS, true);
      return E.SUCCESS;
    },
    fd_fdstat_set_flags: (fd, flags) => { const f = fds.get(fd); if (!f) return E.BADF; f.append = !!(flags & 1); return E.SUCCESS; },
    fd_fdstat_set_rights: () => E.SUCCESS,
    fd_filestat_get: (fd, ptr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind === "file" || f.kind === "dir") return statPath(ptr, f.path);
      writeStat(ptr, null, f.kind === "out" && f.sink?.tty ? FT.CHAR : FT.UNKNOWN, 0, Date.now());
      return E.SUCCESS;
    },
    fd_filestat_set_size: (fd, size) => {
      const f = fds.get(fd);
      if (!f || f.kind !== "file") return E.BADF;
      const file = fs.files.get(f.path);
      if (!file) return E.BADF;
      const n = Number(size);
      if (n <= file.data.length) file.data = file.data.slice(0, n), file.buf = null;
      else ensure(f, n);
      file.mtime = Date.now();
      return E.SUCCESS;
    },
    fd_filestat_set_times: (fd, _a, mtim, flags) => {
      const f = fds.get(fd);
      if (!f || (f.kind !== "file" && f.kind !== "dir")) return E.BADF;
      setTimes(f.path, mtim, flags);
      return E.SUCCESS;
    },
    path_filestat_set_times: (dirfd, _lf, ptr, len, _a, mtim, flags) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (!isDir(p) && !isFile(p)) return E.NOENT;
      setTimes(p, mtim, flags);
      return E.SUCCESS;
    },
    fd_advise: () => E.SUCCESS,
    fd_allocate: () => E.SUCCESS,
    fd_sync: () => E.SUCCESS,
    fd_datasync: () => E.SUCCESS,
    path_filestat_get: (dirfd, _flags, ptr, len, out) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      return statPath(out, p);
    },
    path_open: (dirfd, _lookup, ptr, len, oflags, _rb, _ri, fdflags, outPtr) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (isDir(p)) {
        if ((oflags & 5) === 5) return E.EXIST;
        const fd = nextFd++; fds.set(fd, { kind: "dir", path: p });
        dv().setUint32(outPtr, fd, true); return E.SUCCESS;
      }
      if (oflags & 2) return isFile(p) ? E.NOTDIR : E.NOENT;
      let file = fs.files.get(p);
      if (file && (oflags & 4) && (oflags & 1)) return E.EXIST;
      if (!file) {
        if (!(oflags & 1)) return E.NOENT;
        const parent = parentOf(p);
        if (!isDir(parent)) return isFile(parent) ? E.NOTDIR : E.NOENT;
        file = { data: new Uint8Array(0), mtime: Date.now() };
        fs.files.set(p, file); setDirty(p);
      }
      if (oflags & 8) { file.data = new Uint8Array(0); file.buf = null; file.mtime = Date.now(); }
      const fd = nextFd++;
      fds.set(fd, { kind: "file", path: p, pos: 0, append: !!(fdflags & 1) });
      dv().setUint32(outPtr, fd, true);
      return E.SUCCESS;
    },
    fd_readdir: (fd, buf, bufLen, cookie, usedPtr) => {
      const f = fds.get(fd);
      if (!f || f.kind !== "dir") return E.BADF;
      const prefix = f.path === "/" ? "/" : f.path + "/";
      const names = [];
      for (const d of fs.dirs.keys()) if (d !== f.path && d.startsWith(prefix) && !d.slice(prefix.length).includes("/")) names.push([d.slice(prefix.length), FT.DIR, d]);
      for (const p of fs.files.keys()) if (p.startsWith(prefix) && !p.slice(prefix.length).includes("/")) names.push([p.slice(prefix.length), FT.FILE, p]);
      names.sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const all = [[".", FT.DIR, f.path], ["..", FT.DIR, parentOf(f.path)], ...names];
      const m = u8(), v = dv();
      let used = 0;
      for (let k = Number(cookie); k < all.length && used < bufLen; k++) {
        const [name, ft, p] = all[k];
        const nb = enc.encode(name);
        const ent = new Uint8Array(24 + nb.length), ev = new DataView(ent.buffer);
        ev.setBigUint64(0, BigInt(k + 1), true);
        ev.setBigUint64(8, BigInt(ino(p)), true);
        ev.setUint32(16, nb.length, true);
        ev.setUint8(20, ft);
        ent.set(nb, 24);
        const n = Math.min(ent.length, bufLen - used);
        m.set(ent.subarray(0, n), buf + used);
        used += n;
      }
      v.setUint32(usedPtr, used, true);
      return E.SUCCESS;
    },
    path_unlink_file: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (isDir(p)) return E.ISDIR;
      if (!fs.files.delete(p)) return E.NOENT;
      setDirty(p);
      return E.SUCCESS;
    },
    path_create_directory: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (isDir(p) || isFile(p)) return E.EXIST;
      if (!isDir(parentOf(p))) return E.NOENT;
      fs.dirs.set(p, Date.now()); setDirty(p);
      return E.SUCCESS;
    },
    path_remove_directory: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      if (isFile(p)) return E.NOTDIR;
      if (!isDir(p)) return E.NOENT;
      if (p === "/" || p === cwd) return E.ACCES;
      const pre = p + "/";
      for (const k of fs.files.keys()) if (k.startsWith(pre)) return E.NOTEMPTY;
      for (const k of fs.dirs.keys()) if (k.startsWith(pre)) return E.NOTEMPTY;
      fs.dirs.delete(p); setDirty(p);
      return E.SUCCESS;
    },
    path_rename: (fd1, p1, l1, fd2, p2, l2) => {
      const a = resolve(fd1, p1, l1), b = resolve(fd2, p2, l2);
      if (a === null || b === null) return E.BADF;
      if (a === b) return E.SUCCESS;
      if (!isDir(parentOf(b))) return E.NOENT;
      if (isFile(a)) {
        if (isDir(b)) return E.ISDIR;
        fs.files.set(b, fs.files.get(a)); fs.files.delete(a);
      } else if (isDir(a)) {
        if (b.startsWith(a + "/")) return E.INVAL;
        if (isFile(b)) return E.NOTDIR;
        const pre = a + "/";
        if (isDir(b)) for (const k of [...fs.files.keys(), ...fs.dirs.keys()]) if (k.startsWith(b + "/")) return E.NOTEMPTY;
        fs.dirs.set(b, fs.dirs.get(a)); fs.dirs.delete(a);
        for (const k of [...fs.dirs.keys()]) if (k.startsWith(pre)) { fs.dirs.set(b + k.slice(a.length), fs.dirs.get(k)); fs.dirs.delete(k); }
        for (const k of [...fs.files.keys()]) if (k.startsWith(pre)) { fs.files.set(b + k.slice(a.length), fs.files.get(k)); fs.files.delete(k); }
      } else return E.NOENT;
      if (inodes.has(a)) { inodes.set(b, inodes.get(a)); inodes.delete(a); }
      setDirty(a); setDirty(b);
      return E.SUCCESS;
    },
    path_link: () => E.NOTSUP,
    path_symlink: () => E.NOTSUP,
    path_readlink: (dirfd, ptr, len) => {
      const p = resolve(dirfd, ptr, len);
      if (p === null) return E.BADF;
      return isDir(p) || isFile(p) ? E.INVAL : E.NOENT;
    },
    fd_close: (fd) => {
      if (!fds.has(fd)) return E.BADF;
      if (fd > 4) fds.delete(fd);
      return E.SUCCESS;
    },
    fd_renumber: (from, to) => {
      const f = fds.get(from);
      if (!f || !fds.has(to)) return E.BADF;
      fds.set(to, f); fds.delete(from);
      return E.SUCCESS;
    },
    fd_seek: (fd, offset, whence, outPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind !== "file") return E.SPIPE;
      const size = fs.files.get(f.path)?.data.length || 0;
      const np = (whence === 0 ? 0 : whence === 1 ? f.pos : size) + Number(offset);
      if (np < 0) return E.INVAL;
      f.pos = np;
      dv().setBigUint64(outPtr, BigInt(np), true);
      return E.SUCCESS;
    },
    fd_tell: (fd, outPtr) => {
      const f = fds.get(fd);
      if (!f) return E.BADF;
      if (f.kind !== "file") return E.SPIPE;
      dv().setBigUint64(outPtr, BigInt(f.pos), true);
      return E.SUCCESS;
    },
    fd_read: (fd, iovPtr, iovCnt, nreadPtr) => read(fd, iovPtr, iovCnt, nreadPtr, null),
    fd_pread: (fd, iovPtr, iovCnt, offset, nreadPtr) => read(fd, iovPtr, iovCnt, nreadPtr, Number(offset)),
    fd_write: (fd, iovPtr, iovCnt, nPtr) => write(fd, iovPtr, iovCnt, nPtr, null),
    fd_pwrite: (fd, iovPtr, iovCnt, offset, nPtr) => write(fd, iovPtr, iovCnt, nPtr, Number(offset)),
  };
  function setTimes(p, mtim, flags) {
    const t = flags & 8 ? Date.now() : flags & 4 ? Number(mtim) / 1e6 : null;
    if (t === null) return;
    if (isDir(p)) fs.dirs.set(p, t); else fs.files.get(p).mtime = t;
  }
  function read(fd, iovPtr, iovCnt, nreadPtr, at) {
    const f = fds.get(fd);
    if (!f) return E.BADF;
    if (f.kind === "dir") return E.ISDIR;
    if (f.kind === "out") return E.BADF;
    let total = 0;
    if (f.kind === "in") {
      if (!opts.stdin) { dv().setUint32(nreadPtr, 0, true); return E.SUCCESS; }
      readStdin();
    }
    const m = u8();
    for (const [ptr, len] of iovs(iovPtr, iovCnt)) {
      let n;
      if (f.kind === "in") {
        n = Math.max(0, Math.min(len, stdinBuf.length - stdinPos));
        m.set(stdinBuf.subarray(stdinPos, stdinPos + n), ptr); stdinPos += n;
      } else {
        const data = fs.files.get(f.path)?.data || new Uint8Array(0);
        const pos = at ?? f.pos;
        n = Math.max(0, Math.min(len, data.length - pos));
        m.set(data.subarray(pos, pos + n), ptr);
        if (at === null) f.pos += n; else at += n;
      }
      total += n;
      if (n < len) break;
    }
    dv().setUint32(nreadPtr, total, true);
    return E.SUCCESS;
  }
  function write(fd, iovPtr, iovCnt, nPtr, at) {
    const f = fds.get(fd);
    if (!f) return E.BADF;
    if (f.kind === "dir") return E.ISDIR;
    if (f.kind === "in") return E.BADF;
    let total = 0;
    for (const [ptr, len] of iovs(iovPtr, iovCnt)) {
      const bytes = u8().slice(ptr, ptr + len);
      if (f.kind === "out") f.sink?.write(bytes);
      else {
        let pos = at ?? (f.append ? fs.files.get(f.path)?.data.length || 0 : f.pos);
        const r = writeAt(f, bytes, pos);
        if (r) return r;
        pos += len;
        if (at === null) f.pos = pos; else at = pos;
      }
      total += len;
    }
    dv().setUint32(nPtr, total, true);
    return E.SUCCESS;
  }
  // anything else the program imports answers "not supported"
  const wasi = new Proxy(imports, { get: (t, k) => t[k] || (() => E.NOSYS) });

  return {
    imports: { wasi_snapshot_preview1: wasi },
    // runs _start; returns the exit code (0 when main returns normally)
    start(instance) {
      memory = instance.exports.memory;
      try { instance.exports._start(); return 0; }
      catch (e) { if (e instanceof Exit) return e.code; throw e; }
    },
  };
}
