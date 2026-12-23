// compu.tr kernel: one process (docs/kernel.md). Runs a WASI program (a coreutils command or a
// student's compiled C program) and turns its system calls into synchronous calls to the kernel
// (kernel.js): post {t: "sys", op, a, bytes} on the kernel's port, then wait on the channel for the
// answer. The page starts this worker and hands it the port ({t: "start", port, ...}).
// Besides WASI (wasi_snapshot_preview1) a program may import "computr" (names c_fork, c_execve ...): the process calls that WASI
// lacks (fork, exec, waitpid, pipe, dup2, kill, signals, process groups), used by the C library's
// unistd.h, sys/wait.h and signal.h (scripts/xcc-posix.py).
// Signal handlers run when a system call returns: the kernel answers with the signals to handle,
// and their handlers are called through the program's function table (compiled with --export-table).

const E = { SUCCESS: 0, BADF: 8, INTR: 27, INVAL: 28, NOSYS: 52 };
const FT = { DIR: 3 };
const ALL_RIGHTS = 0x1fffffffn;
const TTY_RIGHTS = ALL_RIGHTS & ~(4n | 32n);   // no FD_SEEK, no FD_TELL: isatty() says yes

class Exit extends Error { constructor(code) { super(`exit ${code}`); this.code = code; } }
const enc = new TextEncoder(), dec = new TextDecoder();
const dirLists = new Map();      // fd -> the folder's listing, from fd_readdir's cookie 0 to fd_close

let ctrl, chanData, memory = null, instance = null, handlers = {};
const dv = () => new DataView(memory.buffer);
const u8 = () => new Uint8Array(memory.buffer);
const str = (ptr, len) => dec.decode(u8().subarray(ptr, ptr + len));
const cstr = (ptr) => { const m = u8(); let e = ptr; while (m[e]) e++; return dec.decode(m.subarray(ptr, e)); };

// one system call: -> {ret, out (Uint8Array | null)}
let kernel = null;                   // the MessageChannel port to the kernel
const toKernel = (m, transfer = []) => kernel.postMessage(m, transfer);
function sys(op, a = {}, bytes = null, snap = null) {
  Atomics.store(ctrl, 0, 0);
  // mem: how much memory the program has now (the kernel's limits, docs/kernel.md)
  toKernel({ t: "sys", op, a, bytes, snap, mem: memory ? memory.buffer.byteLength : 0 }, [...(bytes ? [bytes.buffer] : []), ...(snap ? [snap.memory.buffer] : [])]);
  Atomics.wait(ctrl, 0, 0);
  const ret = ctrl[1], n = ctrl[2], mask = ctrl[3];
  const out = n ? chanData.slice(0, n) : null;
  if (mask) runHandlers(mask);
  return { ret, out };
}
const sysJson = (op, a) => { const r = sys(op, a); return { ret: r.ret, v: r.out ? JSON.parse(dec.decode(r.out)) : null }; };
// WASI calls return an errno; the kernel's negative results are -errno
const errno = (ret) => (ret < 0 ? -ret : E.SUCCESS);

function runHandlers(mask) {
  const table = instance?.exports.__indirect_function_table;
  for (let s = 1; s < 32; s++) {
    if (!(mask & (1 << s))) continue;
    const h = handlers[s];
    if (table && typeof h === "number") table.get(h - 2)?.(s);     // code = function index + 2
  }
}

onmessage = (ev) => {
  const m = ev.data;
  if (m.t !== "start") return;
  kernel = m.port;
  ctrl = new Int32Array(m.chan, 0, 4);
  chanData = new Uint8Array(m.chan, 16);
  handlers = m.handlers || {};
  if (m.command) { command(m); return; }
  run(m);
};

// the kernel's own commands
function command(m) {
  if (m.command === "pwd") {
    const r = sys("getcwd");
    const line = new Uint8Array((r.out?.length || 0) + 1);
    if (r.out) line.set(r.out);
    line[line.length - 1] = 10;
    const w = sys("write", { fd: 1 }, line);
    toKernel({ t: "exit", code: w.ret < 0 ? 1 : 0 });
  }
}
// fork (a program the kernel ran through asyncify): fork() saves the call stack into a buffer of
// the program's (fork.buf) and returns; _start then returns here. The memory and the mutable
// globals go to the kernel, which starts the child from them; both then rewind into fork(), which
// returns the child's pid here and 0 in the child.
const fork = { buf: 0, result: 0 };
function globalsOf(exports) {
  const g = {};
  for (const [k, v] of Object.entries(exports)) if (k.startsWith("__computr_g_") && v instanceof WebAssembly.Global) g[k] = v.value;
  return g;
}
function restore(snap) {
  const need = snap.memory.length - memory.buffer.byteLength;
  if (need > 0) memory.grow(Math.ceil(need / 65536));
  u8().set(snap.memory);
  for (const [k, v] of Object.entries(snap.globals)) { const g = instance.exports[k]; if (g instanceof WebAssembly.Global) g.value = v; }
}
function run(m) {
  const args = m.argv, env = Object.entries(m.env || {}).map(([k, v]) => `${k}=${v}`);
  const imports = { wasi_snapshot_preview1: wasi(args, env), computr: computr() };
  try {
    instance = new WebAssembly.Instance(m.module, new Proxy(imports, {
      get: (t, k) => t[k] || new Proxy({}, { get: () => () => -E.NOSYS }),
    }));
    memory = instance.exports.memory;
    const ex = instance.exports;
    if (m.snapshot) {                // a forked child: continue from the parent's fork()
      restore(m.snapshot);
      fork.buf = m.snapshot.buf;
      fork.result = 0;
      ex.asyncify_start_rewind(fork.buf);
    }
    for (;;) {
      ex._start();
      if (!ex.asyncify_get_state || ex.asyncify_get_state() !== 1) break;
      ex.asyncify_stop_unwind();     // fork(): the stack is saved
      const snap = { memory: u8().slice(), globals: globalsOf(ex), buf: fork.buf };
      fork.result = sys("fork", {}, null, snap).ret;
      ex.asyncify_start_rewind(fork.buf);
    }
    toKernel({ t: "exit", code: 0 });
  } catch (e) {
    if (e instanceof Exit) toKernel({ t: "exit", code: e.code });
    else toKernel({ t: "trap", sig: trapSignal(e), error: String(e && e.message || e) });
  }
}
// what a WebAssembly trap is on a real machine: SIGSEGV for memory, SIGFPE for arithmetic
function trapSignal(e) {
  const s = String(e && e.message || "");
  if (/divi|remainder|integer overflow/i.test(s)) return 8;
  if (/unreachable/i.test(s)) return 6;
  return 11;
}

// ---------- WASI preview1 ----------
function wasi(args, env) {
  const writeStat = (ptr, s) => {
    const v = dv(), ns = BigInt(Math.round((s.mtime || 0) * 1e6));
    v.setBigUint64(ptr, 1n, true);
    v.setBigUint64(ptr + 8, BigInt(s.ino || 1), true);
    v.setUint8(ptr + 16, s.ft);
    for (let k = 17; k < 24; k++) v.setUint8(ptr + k, 0);
    v.setBigUint64(ptr + 24, 1n, true);
    v.setBigUint64(ptr + 32, BigInt(s.size || 0), true);
    v.setBigUint64(ptr + 40, ns, true);
    v.setBigUint64(ptr + 48, ns, true);
    v.setBigUint64(ptr + 56, ns, true);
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
  function read(fd, iovPtr, iovCnt, nreadPtr, at) {
    let total = 0;
    for (const [ptr, len] of iovs(iovPtr, iovCnt)) {
      if (!len) continue;
      const r = sys("read", { fd, len, at: at === null ? undefined : at + total });
      if (r.ret < 0) { if (total) break; return errno(r.ret); }
      const n = r.out ? r.out.length : 0;
      if (n) u8().set(r.out, ptr);
      total += n;
      if (n < len) break;        // a short read: what there is now
    }
    dv().setUint32(nreadPtr, total, true);
    return E.SUCCESS;
  }
  function write(fd, iovPtr, iovCnt, nPtr, at) {
    // one call for all the pieces
    const parts = iovs(iovPtr, iovCnt);
    const n = parts.reduce((s, [, l]) => s + l, 0);
    const bytes = new Uint8Array(n);
    let o = 0;
    for (const [ptr, len] of parts) { bytes.set(u8().subarray(ptr, ptr + len), o); o += len; }
    const r = sys("write", { fd, at: at === null ? undefined : at }, bytes);
    if (r.ret < 0) return errno(r.ret);
    dv().setUint32(nPtr, r.ret, true);
    return E.SUCCESS;
  }
  return {
    args_sizes_get: (c, s) => sizes(args, c, s),
    args_get: (p, b) => fill(args, p, b),
    environ_sizes_get: (c, s) => sizes(env, c, s),
    environ_get: (p, b) => fill(env, p, b),
    proc_exit: (code) => { throw new Exit(code); },
    proc_raise: (sig) => { sys("kill", { pid: ctrlPid(), sig }); return E.SUCCESS; },
    sched_yield: () => E.SUCCESS,
    random_get: (ptr, len) => { crypto.getRandomValues(u8().subarray(ptr, ptr + len)); return E.SUCCESS; },
    clock_res_get: (_id, ptr) => { dv().setBigUint64(ptr, 1000n, true); return E.SUCCESS; },
    clock_time_get: (id, _prec, ptr) => {
      const ms = id === 0 ? Date.now() : performance.now();
      dv().setBigUint64(ptr, BigInt(Math.round(ms * 1e6)), true);
      return E.SUCCESS;
    },
    // clock subscriptions sleep in the kernel (a signal interrupts them); fd ones are answered as ready
    poll_oneoff: (inPtr, outPtr, n, neventsPtr) => {
      const v = dv();
      let wait = Infinity;
      for (let k = 0; k < n; k++) {
        const s = inPtr + k * 48;
        if (v.getUint8(s + 8) === 0) {
          const timeout = Number(v.getBigUint64(s + 24, true)) / 1e6, abs = v.getUint16(s + 40, true) & 1;
          wait = Math.min(wait, abs ? timeout - Date.now() : timeout);
        }
      }
      if (wait !== Infinity && wait > 0) sys("sleep", { ms: wait });
      let events = 0;
      for (let k = 0; k < n; k++) {
        const s = inPtr + k * 48, e = outPtr + events * 32;
        dv().setBigUint64(e, dv().getBigUint64(s, true), true);
        dv().setUint16(e + 8, E.SUCCESS, true);
        dv().setUint8(e + 10, dv().getUint8(s + 8));
        for (let j = 16; j < 32; j++) dv().setUint8(e + j, 0);
        events++;
      }
      dv().setUint32(neventsPtr, events, true);
      return E.SUCCESS;
    },
    fd_prestat_get: (fd, ptr) => {
      const r = sys("prestat", { fd });
      if (r.ret < 0) return errno(r.ret);
      dv().setUint8(ptr, 0); dv().setUint32(ptr + 4, r.out.length, true);
      return E.SUCCESS;
    },
    fd_prestat_dir_name: (fd, ptr, len) => {
      const r = sys("prestat", { fd });
      if (r.ret < 0) return errno(r.ret);
      u8().set(r.out.subarray(0, len), ptr);
      return E.SUCCESS;
    },
    fd_fdstat_get: (fd, ptr) => {
      const r = sysJson("fdstat", { fd });
      if (r.ret < 0) return errno(r.ret);
      const v = dv(), tty = r.v.ft === 2;
      v.setUint8(ptr, r.v.ft === 6 ? 0 : r.v.ft);
      v.setUint16(ptr + 2, r.v.append ? 1 : 0, true);
      v.setBigUint64(ptr + 8, tty ? TTY_RIGHTS : ALL_RIGHTS, true);
      v.setBigUint64(ptr + 16, ALL_RIGHTS, true);
      return E.SUCCESS;
    },
    fd_fdstat_set_flags: (fd, flags) => errno(sys("setflags", { fd, flags }).ret),
    fd_fdstat_set_rights: () => E.SUCCESS,
    fd_filestat_get: (fd, ptr) => {
      const r = sysJson("fstat", { fd });
      if (r.ret < 0) return errno(r.ret);
      writeStat(ptr, r.v);
      return E.SUCCESS;
    },
    fd_filestat_set_size: (fd, size) => errno(sys("truncate", { fd, size: Number(size) }).ret),
    fd_filestat_set_times: () => E.SUCCESS,
    path_filestat_set_times: (dirfd, _lf, ptr, len, _a, mtim, flags) => {
      const t = flags & 8 ? Date.now() : flags & 4 ? Number(mtim) / 1e6 : null;
      if (t === null) return E.SUCCESS;
      return errno(sys("utimes", { dirfd, path: str(ptr, len), mtime: t }).ret);
    },
    fd_advise: () => E.SUCCESS,
    fd_allocate: () => E.SUCCESS,
    fd_sync: () => E.SUCCESS,
    fd_datasync: () => E.SUCCESS,
    path_filestat_get: (dirfd, _flags, ptr, len, out) => {
      const r = sysJson("stat", { dirfd, path: str(ptr, len) });
      if (r.ret < 0) return errno(r.ret);
      writeStat(out, r.v);
      return E.SUCCESS;
    },
    path_open: (dirfd, _lookup, ptr, len, oflags, _rb, _ri, fdflags, outPtr) => {
      const r = sys("open", { dirfd, path: str(ptr, len), oflags, fdflags });
      if (r.ret < 0) return errno(r.ret);
      dv().setUint32(outPtr, r.ret, true);
      return E.SUCCESS;
    },
    // the listing is taken at cookie 0 and kept until the folder is closed, so that the cookies stay
    // the same while the program removes what it read (rm -rf: a new listing at each call skipped
    // half of the entries)
    fd_readdir: (fd, buf, bufLen, cookie, usedPtr) => {
      let all = Number(cookie) ? dirLists.get(fd) : null;
      if (!all) {
        const r = sysJson("readdir", { fd });
        if (r.ret < 0) return errno(r.ret);
        all = r.v;
        dirLists.set(fd, all);
      }
      const m = u8();
      let used = 0;
      for (let k = Number(cookie); k < all.length && used < bufLen; k++) {
        const [name, ft, ino] = all[k];
        const nb = enc.encode(name);
        const ent = new Uint8Array(24 + nb.length), ev = new DataView(ent.buffer);
        ev.setBigUint64(0, BigInt(k + 1), true);
        ev.setBigUint64(8, BigInt(ino), true);
        ev.setUint32(16, nb.length, true);
        ev.setUint8(20, ft);
        ent.set(nb, 24);
        const n = Math.min(ent.length, bufLen - used);
        m.set(ent.subarray(0, n), buf + used);
        used += n;
      }
      dv().setUint32(usedPtr, used, true);
      return E.SUCCESS;
    },
    path_unlink_file: (dirfd, ptr, len) => errno(sys("unlink", { dirfd, path: str(ptr, len) }).ret),
    path_create_directory: (dirfd, ptr, len) => errno(sys("mkdir", { dirfd, path: str(ptr, len) }).ret),
    path_remove_directory: (dirfd, ptr, len) => errno(sys("rmdir", { dirfd, path: str(ptr, len) }).ret),
    path_rename: (fd1, p1, l1, fd2, p2, l2) => errno(sys("rename", { dirfd: fd1, from: str(p1, l1), dirfd2: fd2, to: str(p2, l2) }).ret),
    path_link: () => 58,
    path_symlink: () => 58,
    path_readlink: () => E.INVAL,
    fd_close: (fd) => { dirLists.delete(fd); return errno(sys("close", { fd }).ret); },
    fd_renumber: (from, to) => { dirLists.delete(from); dirLists.delete(to); const r = sys("dup2", { fd: from, to }); if (r.ret < 0) return errno(r.ret); sys("close", { fd: from }); return E.SUCCESS; },
    fd_seek: (fd, offset, whence, outPtr) => {
      const r = sysJson("seek", { fd, offset: Number(offset), whence });
      if (r.ret < 0) return errno(r.ret);
      dv().setBigUint64(outPtr, BigInt(r.v.pos), true);
      return E.SUCCESS;
    },
    fd_tell: (fd, outPtr) => {
      const r = sysJson("seek", { fd, offset: 0, whence: 1 });
      if (r.ret < 0) return errno(r.ret);
      dv().setBigUint64(outPtr, BigInt(r.v.pos), true);
      return E.SUCCESS;
    },
    fd_read: (fd, iovPtr, iovCnt, nreadPtr) => read(fd, iovPtr, iovCnt, nreadPtr, null),
    fd_pread: (fd, iovPtr, iovCnt, offset, nreadPtr) => read(fd, iovPtr, iovCnt, nreadPtr, Number(offset)),
    fd_write: (fd, iovPtr, iovCnt, nPtr) => write(fd, iovPtr, iovCnt, nPtr, null),
    fd_pwrite: (fd, iovPtr, iovCnt, offset, nPtr) => write(fd, iovPtr, iovCnt, nPtr, Number(offset)),
  };
}
let myPid = 0;
const ctrlPid = () => (myPid ||= sys("getpid").ret);

// ---------- computr: the process calls (return >= 0, or -errno) ----------
// Strings and arrays are C pointers: char *, char *const argv[] (NULL-terminated).
// WASI errno -> Linux errno (xcc's errno.h)
const LINUX = { 1: 7, 2: 13, 6: 11, 48: 12, 8: 9, 10: 10, 20: 17, 27: 4, 28: 22, 29: 5, 31: 21, 33: 24, 44: 2, 45: 8, 52: 38, 54: 20, 55: 39, 58: 95,
  59: 25, 63: 1, 64: 32, 68: 34, 70: 29, 71: 3, 75: 18 };
const linux = (ret) => (ret < 0 ? -(LINUX[-ret] || -ret) : ret);
// import names start with c_ (scripts/xcc-posix.py)
function computr() {
  const calls = computrCalls(), out = {};
  for (const k of Object.keys(calls)) { const f = calls[k]; out["c_" + k] = (...a) => linux(f(...a)); }
  return out;
}
function computrCalls() {
  const strv = (ptr) => {
    const out = [];
    if (!ptr) return out;
    for (let k = 0; ; k += 4) { const p = dv().getUint32(ptr + k, true); if (!p) break; out.push(cstr(p)); }
    return out;
  };
  const envOf = (ptr) => Object.fromEntries(strv(ptr).map(s => { const i = s.indexOf("="); return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 1)]; }));
  return {
    getpid: () => ctrlPid(),
    getppid: () => sys("getppid").ret,
    getpgid: (pid) => sys("getpgid", { pid }).ret,
    setpgid: (pid, pgid) => sys("setpgid", { pid, pgid }).ret,
    tcgetpgrp: () => sys("tcgetpgrp").ret,
    tcsetpgrp: (pgid) => sys("tcsetpgrp", { pgid }).ret,
    isatty: (fd) => sys("isatty", { fd }).ret,
    dup: (fd) => sys("dup", { fd }).ret,
    dup2: (fd, to) => sys("dup2", { fd, to }).ret,
    // pipe(int fds[2])
    pipe: (ptr) => {
      const r = sysJson("pipe", {});
      if (r.ret < 0) return r.ret;
      dv().setInt32(ptr, r.v[0], true); dv().setInt32(ptr + 4, r.v[1], true);
      return 0;
    },
    chdir: (ptr) => sys("chdir", { path: cstr(ptr) }).ret,
    // getcwd(char *buf, size_t size) -> length or -errno
    getcwd: (ptr, size) => {
      const r = sys("getcwd");
      const b = r.out || enc.encode("/");
      if (b.length + 1 > size) return -68;    // ERANGE
      u8().set(b, ptr); u8()[ptr + b.length] = 0;
      return b.length;
    },
    // waitpid(pid, int *status, options) -> pid
    waitpid: (pid, statusPtr, options) => {
      const r = sysJson("waitpid", { pid, options });
      if (r.ret > 0 && statusPtr) dv().setInt32(statusPtr, r.v.status, true);
      if (r.ret === 0 && statusPtr) dv().setInt32(statusPtr, 0, true);
      return r.ret;
    },
    kill: (pid, sig) => sys("kill", { pid, sig }).ret,
    // sigaction-like: handler 0 = SIG_DFL, 1 = SIG_IGN, else a function index; returns the old one
    signal: (sig, handler) => {
      const r = sys("sigaction", { sig, handler });
      if (r.ret >= 0 && handler >= 0) { if (handler > 1) handlers[sig] = handler; else delete handlers[sig]; }
      return r.ret;
    },
    pause: () => sys("pause").ret,
    alarm: (sec) => sys("alarm", { sec }).ret,
    sleep_ms: (ms) => sys("sleep", { ms }).ret,
    // execve(path, argv, envp); envp 0 = this process's environment. Returns only on failure.
    execve: (pathPtr, argvPtr, envPtr) => {
      const a = { path: cstr(pathPtr), argv: strv(argvPtr) };
      if (envPtr) a.env = envOf(envPtr);
      return sys("exec", a).ret;
    },
    // fork(buf, size): on the way down, save the stack into buf; on the way back (rewinding), return
    fork: (buf, size) => {
      const ex = instance.exports;
      if (!ex.asyncify_start_unwind) return -E.NOSYS;
      if (ex.asyncify_get_state() === 2) { ex.asyncify_stop_rewind(); return fork.result; }
      dv().setInt32(buf, buf + 8, true);          // asyncify's data: [current, end], then the stack
      dv().setInt32(buf + 4, buf + size, true);
      fork.buf = buf;
      ex.asyncify_start_unwind(buf);
      return 0;
    },
  };
}
