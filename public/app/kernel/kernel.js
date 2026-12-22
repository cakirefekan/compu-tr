// compu.tr kernel (a Web Worker): processes, one file system, pipes, the terminal (tty), signals.
// See docs/kernel.md. Each process runs in its own worker (proc-worker.js) and makes synchronous
// system calls: it posts {t: "sys", op, a, bytes} here and waits (Atomics.wait) on its channel, a
// SharedArrayBuffer: Int32 ctrl[0] state (0 waiting, 1 answered), [1] result (>= 0, or -errno),
// [2] length of the answer's bytes, [3] signals to handle (a bit mask), then the bytes.
// The page talks to the kernel with messages (client.js): spawn, pipes, wait, kill, the tty, files.
import { VFS, E, FT, norm, parentOf } from "./vfs.js";

const CHAN_BYTES = 1 << 20;          // the most one answer carries (a read returns at most this)
const PIPE_CAP = 64 * 1024;          // bytes a pipe holds before its writer waits
const SIG = { HUP: 1, INT: 2, QUIT: 3, ILL: 4, TRAP: 5, ABRT: 6, BUS: 7, FPE: 8, KILL: 9, USR1: 10, SEGV: 11, USR2: 12, PIPE: 13, ALRM: 14,
  TERM: 15, CHLD: 17, CONT: 18, STOP: 19, TSTP: 20, TTIN: 21, TTOU: 22, URG: 23, WINCH: 28 };
const DEFAULT_IGNORE = new Set([SIG.CHLD, SIG.URG, SIG.WINCH, SIG.CONT]);
const DEFAULT_STOP = new Set([SIG.STOP, SIG.TSTP, SIG.TTIN, SIG.TTOU]);
// waitpid status words, as on Linux
const exited = (code) => (code & 0xff) << 8;
const signaled = (sig) => sig & 0x7f;
const stoppedBy = (sig) => ((sig & 0xff) << 8) | 0x7f;
const CONTINUED = 0xffff;

const enc = new TextEncoder(), dec = new TextDecoder();
let vfs = new VFS();
const procs = new Map();             // pid -> process
let nextPid = 2;                     // pid 1 is the page's shell
let fgPgid = 1;                      // the terminal's foreground process group
const programs = { builtins: new Map(), cache: new Map() };   // command name -> Module; path -> {mtime, module}
const blocked = [];                  // system calls waiting for something: {proc, retry(): boolean}
let changedPaths = new Set(), changeTimer = 0;
const workerUrl = new URL("./proc-worker.js", import.meta.url);
// Limits, so that a program (a fork bomb, a runaway malloc) cannot take the page down with it:
// - procs: running processes (zombies and pid 1 not counted); fork and spawn beyond it: EAGAIN
// - pagesPerProc: a program's memory can grow to at most this many 64 KiB pages (malloc then
//   returns NULL); set in the program's module when it is loaded
// - totalBytes: all processes' memory together. fork beyond it: ENOMEM; a process found over it
//   at a system call: the largest process is killed (SIGKILL), as Linux's out-of-memory killer does
// The page may set others: init(fs, builtins, { limits }).
const limits = { procs: 64, pagesPerProc: 4096, totalBytes: 1 << 30 };
// Files only some programs may read (access: [patterns] on the file, vfs.js). A program is known
// by what it runs: a command by name (exe.name: "wc", "grep", a kernel command) or a program file
// by its path (exe.path: "/sayac"). A pattern without "/" names commands ("wc", "*"); one with "/"
// matches program files ("./*": every program in the project, "./sayac"). fork keeps the program,
// exec changes it; the page (the shell's own work, the editor) is no program and may not read them.
let viewer = null;                   // the process (or {exe}) a file-system call is for
const exeOf = (prog) => (prog.path ? { path: prog.path } : { name: prog.argv0 || prog.command });
const globRe = (g) => new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
function mayRead(who, file) {
  const exe = who && who.exe;
  if (!exe) return false;
  return file.access.some((pat) => {
    if (!pat.includes("/")) return !!exe.name && globRe(pat).test(exe.name);
    return !!exe.path && globRe(norm(pat.replace(/^\.\//, "/"))).test(exe.path);
  });
}
vfs.may = (file) => mayRead(viewer, file);
// a file-system call made for `who`
function as(who, fn) {
  const was = viewer;
  viewer = who;
  try { return fn(); } finally { viewer = was; }
}
const live = () => [...procs.values()].filter(p => p.pid !== 1 && p.state !== "zombie");
const memoryInUse = () => live().reduce((s, p) => s + (p.mem || 0), 0);

// ---------- the page ----------
const page = (m, transfer) => postMessage(m, transfer || []);
const onChange = (p) => {
  changedPaths.add(p);
  if (!changeTimer) changeTimer = setTimeout(() => { changeTimer = 0; page({ t: "changed", paths: [...changedPaths] }); changedPaths = new Set(); }, 50);
};
vfs.onChange = onChange;

// pid 1: the page's shell. It has no worker; its children's exits are reported to the page.
procs.set(1, { pid: 1, ppid: 0, pgid: 1, sid: 1, state: "run", fds: new Map(), cwd: "/", children: new Set(), page: true, sig: new Map(), pending: new Set() });

onmessage = (ev) => {
  const m = ev.data;
  switch (m.t) {
    case "init":
      if (m.limits) Object.assign(limits, m.limits);
      vfs = new VFS(m.fs);
      vfs.onChange = onChange;
      vfs.may = (file) => mayRead(viewer, file);
      for (const [name, mod] of Object.entries(m.builtins || {})) programs.builtins.set(name, mod);
      page({ t: "ready" });
      break;
    case "builtins": for (const [name, mod] of Object.entries(m.builtins)) programs.builtins.set(name, mod); break;
    case "spawn":
      // r: a pid, -errno, or {errno, fd} when a redirection could not be opened
      spawnFromPage(m).then((r) => page(typeof r === "object" ? { t: "spawned", id: m.id, pid: 0, error: r.errno, fd: r.fd }
        : { t: "spawned", id: m.id, pid: r > 0 ? r : 0, error: r > 0 ? 0 : -r }));
      break;
    case "pipe": {
      // the page may hold an end itself: read: it reads the pipe (pipe-read), write: it writes (pipe-write)
      const id = newPipeId(), pipe = pipes.get(id);
      if (m.read) { pipe.readers++; pipe.pageRead = true; }
      if (m.write) { pipe.writers++; pipe.pageWrite = true; }
      page({ t: "pipe", id: m.id, pipe: id });
      break;
    }
    case "pipe-write": {
      const pipe = pipes.get(m.pipe);
      if (pipe && pipe.pageWrite) { pipe.chunks.push(m.bytes); pipe.size += m.bytes.length; wake(); }
      break;
    }
    case "pipe-close": {
      const pipe = pipes.get(m.pipe);
      if (!pipe) break;
      if (m.end === "w" && pipe.pageWrite) { pipe.pageWrite = false; pipe.writers--; }
      if (m.end === "r" && pipe.pageRead) {
        pipe.pageRead = false; pipe.readers--;
        if (pipe.readers === 0) { pipe.chunks = []; pipe.size = 0; }   // nobody will read it any more
      }
      if (!pipe.pageRead && !pipe.pageWrite && pipe.released) pipes.delete(m.pipe);
      wake();
      break;
    }
    case "pipe-read": {
      // everything until end of file (all writers closed), for $(...) and the like
      const pipe = pipes.get(m.pipe), parts = [];
      const attempt = () => {
        if (!pipe) { page({ t: "pipe-data", id: m.id, bytes: new Uint8Array(0) }); return true; }
        if (pipe.size) parts.push(pipeRead(pipe, pipe.size));
        if (pipe.writers > 0) return false;
        const n = parts.reduce((x, b) => x + b.length, 0), all = new Uint8Array(n);
        let o = 0; for (const b of parts) { all.set(b, o); o += b.length; }
        page({ t: "pipe-data", id: m.id, bytes: all }, [all.buffer]);
        return true;
      };
      if (!attempt()) blocked.push({ proc: procs.get(1), retry: attempt });
      else wake();
      break;
    }
    case "wait": waitFromPage(m); break;
    case "kill": page({ t: "killed", id: m.id, error: -kill(procs.get(1), m.pid, m.sig) }); break;
    case "fg": fgPgid = m.pgid || 1; break;
    case "tty-input": tty.input(m.bytes); break;
    case "tty-eof": tty.eof(); break;
    case "tty-take": {             // the terminal's unread input, back to the shell's line editor
      const bytes = tty.read(tty.size);
      tty.atEof = false;
      page({ t: "tty-taken", id: m.id, bytes }, [bytes.buffer]);
      break;
    }
    case "fs": page({ t: "fs", id: m.id, ...fsFromPage(m) }); break;
    case "file-set": {             // the page changed a project file (the editor)
      if (m.data === null) vfs.fs.files.delete(m.path);
      else {
        for (let d = parentOf(m.path); !vfs.isDir(d); d = parentOf(d)) vfs.fs.dirs.set(d, Date.now());
        // access: the programs that may read it (a restricted hidden file, vfs.js)
        vfs.fs.files.set(m.path, { data: m.data, mtime: Date.now(), ...(m.access ? { access: m.access } : {}) });
      }
      break;
    }
    case "page-proc": {
      // work the page's shell does itself (a subshell, loop or function run as a & job, a script):
      // a process with no worker, so it has a pid, a group and children; signals go to the page
      const parent = (m.ppid && procs.get(m.ppid)) || procs.get(1);
      const proc = newProc(parent, { cwd: m.cwd || "/", fds: new Map(), pgid: m.pgid, env: m.env || {} });
      proc.pageRun = true;
      proc.argv = m.argv || ["sh"];
      if (m.foreground) { fgPgid = proc.pgid; page({ t: "fg", pgid: fgPgid }); }
      page({ t: "page-proc", id: m.id, pid: proc.pid, pgid: proc.pgid });
      break;
    }
    case "page-exit": {
      const p = procs.get(m.pid);
      if (p && p.pageRun) terminate(p, m.signal ? signaled(m.signal) : exited(m.code || 0));
      break;
    }
    case "page-state": {            // the page stopped or continued its own work (its job control)
      const p = procs.get(m.pid);
      if (!p || !p.pageRun || p.state === "zombie") break;
      if (m.state === "stop" && p.state === "run") stop(p, m.sig || SIG.TSTP);
      else if (m.state === "run" && p.state === "stop") { p.state = "run"; p.changed = CONTINUED; notifyParent(p); }
      break;
    }
    case "worker-error": { const p = procs.get(m.pid); if (p && p.state !== "zombie") terminate(p, signaled(SIG.ABRT), m.message); break; }
        case "ps": page({ t: "ps", id: m.id, list: [...procs.values()].filter(p => !p.page).map(p => ({ pid: p.pid, ppid: p.ppid, pgid: p.pgid, state: p.state, argv: p.argv })) }); break;
  }
};

// ---------- pipes ----------
const pipes = new Map();             // id -> pipe (made by the page before it spawns a pipeline)
let nextPipe = 1;
function newPipe() { return { chunks: [], size: 0, readers: 0, writers: 0 }; }
function newPipeId() { const id = nextPipe++; pipes.set(id, newPipe()); return id; }
function pipeRead(pipe, len) {
  const out = new Uint8Array(Math.min(len, pipe.size));
  let o = 0;
  while (o < out.length) {
    const c = pipe.chunks[0], n = Math.min(c.length, out.length - o);
    out.set(c.subarray(0, n), o); o += n;
    if (n === c.length) pipe.chunks.shift(); else pipe.chunks[0] = c.subarray(n);
  }
  pipe.size -= out.length;
  return out;
}

// ---------- the terminal ----------
// The page does the line editing; a program reading the tty gets what the page sends, line by line.
const tty = {
  buf: [], size: 0, atEof: false,
  input(bytes) { this.buf.push(bytes); this.size += bytes.length; wake(); },
  eof() { this.atEof = true; wake(); },
  read(len) {
    if (this.size === 0 && this.atEof) { this.atEof = false; return new Uint8Array(0); }
    const out = new Uint8Array(Math.min(len, this.size));
    let o = 0;
    while (o < out.length) {
      const c = this.buf[0], n = Math.min(c.length, out.length - o);
      out.set(c.subarray(0, n), o); o += n;
      if (n === c.length) this.buf.shift(); else this.buf[0] = c.subarray(n);
    }
    this.size -= out.length;
    return out;
  },
  ready() { return this.size > 0 || this.atEof; },
  write(bytes) { page({ t: "tty-out", bytes }, [bytes.buffer]); },
};

// ---------- open files ----------
function ref(of) { of.refs++; if (of.kind === "pipe") { if (of.end === "r") of.pipe.readers++; else of.pipe.writers++; } return of; }
function unref(of) {
  of.refs--;
  if (of.kind === "pipe") {
    if (of.end === "r") of.pipe.readers--; else of.pipe.writers--;
    wake();
  }
}
const ttyFile = () => ({ kind: "tty", refs: 0 });
function lowestFd(proc, from = 0) { let fd = from; while (proc.fds.has(fd)) fd++; return fd; }
function setFd(proc, fd, of) {
  const old = proc.fds.get(fd);
  proc.fds.set(fd, ref(of));
  if (old) unref(old);
}
function closeFd(proc, fd) {
  const of = proc.fds.get(fd);
  if (!of) return E.BADF;
  proc.fds.delete(fd);
  unref(of);
  return E.SUCCESS;
}

// ---------- processes ----------
// fds given by the page: "tty" | {pipe, end: "r" | "w"} | {path, mode: "r" | "w" | "a"} | null
function fdFromSpec(spec, cwd) {
  if (spec === "tty") return ttyFile();
  if (spec && spec.pipe) { const pipe = pipes.get(spec.pipe); return pipe ? { kind: "pipe", pipe, end: spec.end, refs: 0 } : null; }
  if (spec && spec.path) {
    const p = norm(spec.path.startsWith("/") ? spec.path : cwd + "/" + spec.path);
    const of = vfs.open(p, spec.mode === "r" ? 0 : spec.mode === "a" ? 1 : 1 | 8, spec.mode === "a" ? 1 : 0);
    return typeof of === "number" ? of : of;
  }
  return null;
}
// the pipes the page made are now held by the processes' descriptors
function releasePipes(m) {
  if (m.releasePipes) for (const id of m.releasePipes) { const p = pipes.get(id); if (p && (p.pageRead || p.pageWrite)) p.released = true; else pipes.delete(id); }
}
async function spawnFromPage(m) {
  // ppid: a page process (pageProcess) whose child this is; otherwise the shell's (pid 1)
  const parent = (m.ppid && procs.get(m.ppid)?.pageRun && procs.get(m.ppid)) || procs.get(1);
  const env = m.env || {}, cwd = m.cwd || "/";
  const prog = await findProgram(m.path || m.argv[0], env, cwd);
  if (typeof prog === "number") { releasePipes(m); return -prog; }
  // the redirections (< file) are opened for the program, as its own opens would be
  const exe = exeOf(prog);
  const fds = new Map();
  for (let fd = 0; fd < (m.fds || []).length; fd++) {
    const of = as({ exe }, () => fdFromSpec(m.fds[fd], cwd));
    if (typeof of === "number") { for (const o of fds.values()) unref(o); releasePipes(m); return { errno: of, fd }; }
    if (of) fds.set(fd, ref(of));
  }
  releasePipes(m);
  return start(parent, { argv: m.argv, env, cwd, fds, pgid: m.pgid, prog, foreground: m.foreground });
}
function newProc(parent, { cwd, fds, pgid, env, fork = false }) {
  const pid = nextPid++;
  // pgid: none = the parent's group, 0 = a new group led by this process, n = join group n
  const proc = { pid, ppid: parent.pid, pgid: pgid === undefined ? parent.pgid : pgid === 0 ? pid : pgid, sid: parent.sid,
    state: "run", status: 0, fds, cwd, env, children: new Set(), sig: new Map(parent.sig), pending: new Set(), reported: false, argv: [] };
  // exec resets handled signals to their default (spawn is fork + exec); fork keeps them
  if (!fork) for (const [s, d] of proc.sig) if (typeof d === "number") proc.sig.delete(s);
  procs.set(pid, proc);
  parent.children.add(pid);
  return proc;
}
// commands the kernel's process worker does itself (coreutils' pwd cannot ask WASI for the folder)
const KERNEL_COMMANDS = new Set(["pwd"]);
// resolve a command to a WebAssembly module: a path in the file system, or a command by name.
// -> Promise<{module} | errno>
async function findProgram(name, env, cwd) {
  if (!name.includes("/")) {
    if (KERNEL_COMMANDS.has(name)) return { module: null, command: name };
    if (programs.builtins.has(name)) return { module: programs.builtins.get(name), argv0: name };
    for (const dir of (env.PATH || "/bin:/usr/bin:.").split(":")) {
      const p = norm((dir.startsWith("/") ? dir : cwd + "/" + dir) + "/" + name);
      if (vfs.isFile(p)) return loadProgram(p);
    }
    return E.NOENT;
  }
  return loadProgram(norm(name.startsWith("/") ? name : cwd + "/" + name));
}
async function loadProgram(p) {
  const f = vfs.fs.files.get(p);
  if (!f || f.access) return vfs.isDir(p) ? E.ACCES : E.NOENT;     // a restricted file is no program
  const d = f.data;
  if (d.length < 8 || d[0] !== 0 || d[1] !== 0x61 || d[2] !== 0x73 || d[3] !== 0x6d) return E.NOEXEC;
  const c = programs.cache.get(p);
  if (c && c.mtime === f.mtime && c.size === d.length) return { module: await c.module, path: p };
  const loading = (async () => {
    let bytes = fixBrk(capMemory(d.slice(), limits.pagesPerProc));
    let module = new WebAssembly.Module(bytes);
    if (WebAssembly.Module.imports(module).some(i => i.module === "computr" && i.name === "c_fork")) {
      bytes = await asyncify(bytes);
      module = new WebAssembly.Module(bytes);
    }
    return module;
  })();
  programs.cache.set(p, { mtime: f.mtime, size: d.length, module: loading });
  try { return { module: await loading, path: p }; }
  catch (e) { programs.cache.delete(p); console.error("kernel: loading", p, e); return E.NOEXEC; }
}
// fork(): the program learns to save its call stack and go on from it (Binaryen's asyncify,
// vendor/binaryen, loaded the first time); its mutable globals (the C stack pointer) are exported
// as __computr_g_<name> so the child gets their values
let binaryenP = null;
async function asyncify(bytes) {
  const binaryen = (await (binaryenP ||= import("../vendor/binaryen/binaryen.js"))).default;
  const F = binaryen.Features;
  const mod = binaryen.readBinary(bytes);
  try {
    mod.setFeatures(F.MutableGlobals | F.NontrappingFPToInt | F.BulkMemory | F.BulkMemoryOpt | F.SignExt | F.ExceptionHandling | F.ReferenceTypes | F.Multivalue | F.CallIndirectOverlong);
    const globals = [];
    for (let i = 0; i < mod.getNumGlobals(); i++) {
      const g = binaryen.getGlobalInfo(mod.getGlobalByIndex(i));
      if (g.mutable && !g.module) globals.push(g.name);
    }
    binaryen.setPassArgument("asyncify-imports", "computr.c_fork");
    mod.runPasses(["asyncify"]);
    for (const name of globals) mod.addGlobalExport(name, "__computr_g_" + name);
    if (!mod.validate()) throw new Error("asyncify: the program does not validate");
    return mod.emitBinary();
  } finally { mod.dispose(); }
}
// WASI programs look for preopened folders from fd 3 on: "/" (the project's folder) and "."
// (the working folder; it follows chdir)
function preopen(fds, cwd) {
  if (!fds.has(3)) fds.set(3, ref({ kind: "dir", path: "/", pre: "/", refs: 0 }));
  if (!fds.has(4)) fds.set(4, ref({ kind: "dir", path: cwd, pre: ".", cwdDir: true, refs: 0 }));
}
function start(parent, { argv, env, cwd, fds, pgid, prog, foreground }) {
  if (live().length >= limits.procs) { for (const o of fds.values()) unref(o); return -E.AGAIN; }
  preopen(fds, cwd);
  const proc = newProc(parent, { cwd, fds, pgid, env });
  proc.argv = argv;
  proc.exe = exeOf(prog);
  if (foreground) { fgPgid = proc.pgid; page({ t: "fg", pgid: fgPgid }); }
  run(proc, prog.module, argv, env, null, prog.command);
  return proc.pid;
}
// Process workers are started by the page (client.js), not here: some browsers do not load a worker
// started from inside a worker. The kernel and the process talk over a MessageChannel of their own,
// so system calls do not pass through the page.
function run(proc, module, argv, env, snapshot = null, command = null) {
  proc.module = module;
  const chan = new SharedArrayBuffer(16 + CHAN_BYTES);
  proc.chan = { ctrl: new Int32Array(chan, 0, 4), data: new Uint8Array(chan, 16) };
  const mc = new MessageChannel();
  const port = mc.port1;
  proc.port = port;
  port.onmessage = (ev) => { if (proc.port === port) fromProc(proc, ev.data); };
  proc.worker = { terminate: () => { port.close(); page({ t: "worker-stop", pid: proc.pid }); } };
  page({ t: "worker-start", pid: proc.pid, port: mc.port2,
    init: { t: "start", pid: proc.pid, module, argv, env, cwd: proc.cwd, chan, handlers: handlerTable(proc), snapshot, command } }, [mc.port2]);
}
const handlerTable = (proc) => Object.fromEntries([...proc.sig].filter(([, d]) => typeof d === "number"));

// all processes together have more memory than limits.totalBytes: the largest one is killed
function outOfMemory() {
  while (memoryInUse() > limits.totalBytes) {
    const p = live().filter(q => q.mem).sort((a, b) => b.mem - a.mem)[0];
    if (!p) return;
    terminate(p, signaled(SIG.KILL), `out of memory: killed process ${p.pid} (${p.argv[0] || "?"})`);
  }
}
// a program's memory may grow to at most `pages` 64 KiB pages: the maximum of its memory (the
// module's memory section) is set to that, or to its initial size if that is larger. A program
// that imports its memory, or has a shared or 64-bit one, is left as it is.
function capMemory(bytes, pages) {
  const leb = (b, i) => { let v = 0, sh = 0, c; do { c = b[i++]; v += (c & 0x7f) * 2 ** sh; sh += 7; } while (c & 0x80); return [v, i]; };
  const put = (v) => { const out = []; do { let c = v % 128; v = Math.floor(v / 128); if (v) c |= 0x80; out.push(c); } while (v); return out; };
  for (let i = 8; i < bytes.length;) {
    const id = bytes[i];
    const [len, start] = leb(bytes, i + 1);
    const end = start + len;
    if (id === 5) {
      let [count, j] = leb(bytes, start);
      const body = [...put(count)];
      for (let k = 0; k < count; k++) {
        const flags = bytes[j++];
        if (flags > 1) return bytes;
        let min, max = Infinity;
        [min, j] = leb(bytes, j);
        if (flags === 1) [max, j] = leb(bytes, j);
        body.push(1, ...put(min), ...put(Math.max(min, Math.min(max, pages))));
      }
      const out = new Uint8Array(bytes.length - (end - i) + 1 + put(body.length).length + body.length);
      out.set(bytes.subarray(0, i));
      out.set([5, ...put(body.length), ...body], i);
      out.set(bytes.subarray(end), i + 1 + put(body.length).length + body.length);
      return out;
    }
    i = end;
  }
  return bytes;
}

// xcc's C library grows the memory in brk() without looking at the answer, so when the memory
// cannot grow (the limit above), malloc returns a pointer past its end and the program crashes.
// This makes brk return -1 then (malloc returns NULL, as on Linux): in the one small function that
// has "memory.grow; drop", that becomes "memory.grow; if (it is -1) return -1".
function fixBrk(bytes) {
  const leb = (b, i) => { let v = 0, sh = 0, c; do { c = b[i++]; v += (c & 0x7f) * 2 ** sh; sh += 7; } while (c & 0x80); return [v, i]; };
  const put = (v) => { const out = []; do { let c = v % 128; v = Math.floor(v / 128); if (v) c |= 0x80; out.push(c); } while (v); return out; };
  const find = (b, pat, from = 0) => { for (let i = from; i + pat.length <= b.length; i++) { let k = 0; while (k < pat.length && b[i + k] === pat[k]) k++; if (k === pat.length) return i; } return -1; };
  const GROW_DROP = [0x40, 0x00, 0x1a], SIZE = [0x3f, 0x00];
  const CHECKED = [0x40, 0x00, 0x41, 0x7f, 0x46, 0x04, 0x40, 0x41, 0x7f, 0x0f, 0x0b];
  for (let i = 8; i < bytes.length;) {
    const id = bytes[i];
    const [len, start] = leb(bytes, i + 1);
    const end = start + len;
    if (id === 10) {
      let [count, j] = leb(bytes, start);
      const bodies = [];
      for (let k = 0; k < count; k++) { const [n, b0] = leb(bytes, j); bodies.push(bytes.subarray(b0, b0 + n)); j = b0 + n; }
      const hits = bodies.map((b, k) => [k, find(b, GROW_DROP)]).filter(([, at]) => at >= 0);
      if (hits.length !== 1) return bytes;
      const [k, at] = hits[0], b = bodies[k];
      if (b.length > 400 || find(b, SIZE) < 0 || find(b, GROW_DROP, at + 1) >= 0) return bytes;
      bodies[k] = Uint8Array.from([...b.subarray(0, at), ...CHECKED, ...b.subarray(at + GROW_DROP.length)]);
      const parts = [put(count), ...bodies.flatMap(x => [put(x.length), x])];
      const size = parts.reduce((s, x) => s + x.length, 0);
      const head = [10, ...put(size)];
      const out = new Uint8Array(i + head.length + size + (bytes.length - end));
      out.set(bytes.subarray(0, i));
      let o = i;
      out.set(head, o); o += head.length;
      for (const x of parts) { out.set(x, o); o += x.length; }
      out.set(bytes.subarray(end), o);
      return out;
    }
    i = end;
  }
  return bytes;
}

// a process ended: exit code or signal
function terminate(proc, status, error) {
  if (proc.state === "zombie") return;
  try { proc.worker?.terminate(); } catch { /* gone */ }
  proc.worker = null;
  proc.state = "zombie";             // its waiting calls leave the list at the next wake()
  for (const fd of [...proc.fds.keys()]) closeFd(proc, fd);
  proc.status = status;
  if (error) proc.error = error;
  // orphans go to pid 1
  const init = procs.get(1);
  for (const c of proc.children) { const ch = procs.get(c); if (ch) { ch.ppid = 1; init.children.add(c); } }
  proc.children.clear();
  const parent = procs.get(proc.ppid) || init;
  if (parent.page || parent.pageRun) page({ t: "exit", pid: proc.pid, ppid: parent.pid, status, error: proc.error || null });
  else signal(parent, SIG.CHLD);
  wake();
}

// ---------- signals ----------
// disposition: proc.sig.get(sig) = "ign" | handler index (a number, called by the process) | none
function signal(proc, sig) {
  if (!proc || proc.state === "zombie" || proc.page) {
    if (proc?.page && sig !== SIG.CHLD) page({ t: "signal", sig });
    return;
  }
  if (proc.pageRun) {
    // the shell's interpreter decides (traps, its own job control) and ends it with page-exit;
    // SIGKILL and the stop signals' state are the kernel's
    page({ t: "page-signal", pid: proc.pid, sig });
    if (sig === SIG.KILL) terminate(proc, signaled(SIG.KILL));
    else if (DEFAULT_STOP.has(sig)) stop(proc, sig);
    else if (sig === SIG.CONT && proc.state === "stop") { proc.state = "run"; proc.changed = CONTINUED; notifyParent(proc); }
    return;
  }
  if (sig === SIG.KILL) { terminate(proc, signaled(SIG.KILL)); return; }
  if (sig === SIG.CONT) {
    proc.pending.delete(SIG.STOP); proc.pending.delete(SIG.TSTP); proc.pending.delete(SIG.TTIN); proc.pending.delete(SIG.TTOU);
    if (proc.state === "stop") { proc.state = "run"; proc.changed = CONTINUED; notifyParent(proc); wake(); }
    if (typeof proc.sig.get(sig) !== "number") return;
  }
  const d = proc.sig.get(sig);
  if (d === "ign" && sig !== SIG.STOP) return;
  if (d === undefined || sig === SIG.STOP) {
    if (DEFAULT_IGNORE.has(sig)) return;
    if (DEFAULT_STOP.has(sig)) { stop(proc, sig); return; }
    terminate(proc, signaled(sig));
    return;
  }
  proc.pending.add(sig);       // a handler: run when the process next returns from a system call
  wake();
}
function stop(proc, sig) {
  if (proc.state !== "run") return;
  proc.state = "stop";
  proc.changed = stoppedBy(sig);
  notifyParent(proc);
}
function notifyParent(proc) {
  const parent = procs.get(proc.ppid);
  if (!parent) return;
  if (parent.page || parent.pageRun) page({ t: proc.state === "stop" ? "stopped" : "continued", pid: proc.pid, ppid: parent.pid, status: proc.changed });
  else signal(parent, SIG.CHLD);
  wake();
}
function targets(pid) {
  if (pid > 0) return [procs.get(pid)].filter(Boolean);
  const pgid = pid === 0 ? null : -pid;
  return [...procs.values()].filter(p => !p.page && p.state !== "zombie" && p.pgid === pgid);
}
function kill(from, pid, sig) {
  const list = pid === 0 ? [...procs.values()].filter(p => !p.page && p.state !== "zombie" && p.pgid === from.pgid) : targets(pid);
  if (!list.length) return -E.SRCH;
  if (sig < 0 || sig > 64) return -E.INVAL;
  if (sig) for (const p of list) signal(p, sig);
  return 0;
}

// ---------- waiting ----------
// waitpid(pid, options): WNOHANG 1, WUNTRACED 2, WCONTINUED 8. -> {pid, status} | null (wait more) | errno
function reap(parent, pid, options) {
  const kids = [...parent.children].map(c => procs.get(c)).filter(Boolean)
    .filter(c => pid === -1 || (pid > 0 ? c.pid === pid : pid === 0 ? c.pgid === parent.pgid : c.pgid === -pid));
  if (!kids.length) return E.CHILD;
  for (const c of kids) {
    if (c.state === "zombie") {
      parent.children.delete(c.pid); procs.delete(c.pid);
      return { pid: c.pid, status: c.status };
    }
    if ((options & 2) && c.state === "stop" && c.changed !== undefined && c.changed !== CONTINUED) { const s = c.changed; c.changed = undefined; return { pid: c.pid, status: s }; }
    if ((options & 8) && c.changed === CONTINUED) { c.changed = undefined; return { pid: c.pid, status: CONTINUED }; }
  }
  if (options & 1) return { pid: 0, status: 0 };
  return null;
}
function waitFromPage(m) {
  // as: wait for the children of that page process (default: the shell's, pid 1)
  const init = (m.as && procs.get(m.as)?.pageRun && procs.get(m.as)) || procs.get(1);
  const attempt = () => {
    const r = reap(init, m.pid, m.options | 2);
    if (r === null) return false;
    page(typeof r === "number" ? { t: "waited", id: m.id, error: r } : { t: "waited", id: m.id, pid: r.pid, status: r.status });
    return true;
  };
  if (!attempt()) blocked.push({ proc: procs.get(1), retry: attempt });
}

// ---------- system calls ----------
function answer(proc, ret, bytes) {
  const { ctrl, data } = proc.chan;
  let n = 0;
  if (bytes) { n = Math.min(bytes.length, data.length); data.set(bytes.subarray(0, n)); }
  let mask = 0;
  for (const s of proc.pending) if (typeof proc.sig.get(s) === "number" && s < 32) { mask |= 1 << s; }
  for (let s = 0; s < 32; s++) if (mask & (1 << s)) proc.pending.delete(s);
  ctrl[1] = ret; ctrl[2] = n; ctrl[3] = mask;
  Atomics.store(ctrl, 0, 1);
  Atomics.notify(ctrl, 0);
}
const json = (o) => enc.encode(JSON.stringify(o));
// retry every waiting call; one that can finish now answers and leaves the list
let waking = false, wakeAgain = false;
function wake() {
  if (waking) { wakeAgain = true; return; }
  waking = true;
  try {
    do {
      wakeAgain = false;
      for (const b of [...blocked]) {
        if (!blocked.includes(b)) continue;
        let done;
        try { done = b.proc.state === "zombie" && !b.proc.page ? true : as(b.proc, b.retry); }
        catch (e) { console.error("kernel:", e); done = true; if (b.proc.chan && b.proc.state !== "zombie") answer(b.proc, -E.INVAL); }
        if (done) blocked.splice(blocked.indexOf(b), 1);
      }
    } while (wakeAgain);
  } finally { waking = false; }
}
// a call that may wait: fn() -> undefined to wait more, or [ret, bytes]. A signal with a handler
// interrupts it (EINTR); a stopped process gets no answer until it continues.
function waitable(proc, fn, interruptible = true) {
  const attempt = () => {
    if (proc.state === "zombie") return true;
    if (proc.state === "stop") return false;
    if (interruptible && [...proc.pending].some(s => typeof proc.sig.get(s) === "number")) { answer(proc, -E.INTR); return true; }
    const r = fn();
    if (r === undefined) return false;
    answer(proc, r[0], r[1]);
    return true;
  };
  if (!attempt()) blocked.push({ proc, retry: attempt });
}

function fromProc(proc, m) {
  if (m.t === "exit") { terminate(proc, exited(m.code)); return; }
  if (m.t === "trap") { terminate(proc, signaled(m.sig || SIG.SEGV), m.error); return; }
  if (m.t !== "sys") return;
  if (proc.state === "zombie") return;
  if (m.mem && m.mem !== proc.mem) {
    proc.mem = m.mem;
    if (memoryInUse() > limits.totalBytes) outOfMemory();
    if (proc.state === "zombie") return;
  }
  // a stopped process waits at its next system call until SIGCONT
  if (proc.state === "stop") { waitable(proc, () => as(proc, () => syscall(proc, m)), false); return; }
  const r = as(proc, () => syscall(proc, m));
  if (r === undefined) return;          // answered later
  answer(proc, r[0], r[1]);
}

// -> [ret, bytes?] now, or undefined when the call waits (it answers itself)
function syscall(proc, m) {
  const a = m.a || {};
  const of = (fd) => proc.fds.get(fd);
  const path = (dirfd, p) => {
    if (p.startsWith("/")) return norm(p);
    const d = of(dirfd);
    const base = d && d.kind === "dir" && !d.cwdDir ? d.path : proc.cwd;
    return norm(base + "/" + p);
  };
  switch (m.op) {
    // -- files
    case "open": {
      const p = path(a.dirfd, a.path);
      const o = vfs.open(p, a.oflags, a.fdflags);
      if (typeof o === "number") return [-o];
      const fd = lowestFd(proc, 3);
      setFd(proc, fd, o);
      return [fd];
    }
    case "close": return [-closeFd(proc, a.fd)];
    case "prestat": { const f = of(a.fd); return f && f.pre ? [0, enc.encode(f.pre)] : [-E.BADF]; }
    case "read": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      const len = Math.min(a.len, CHAN_BYTES);
      if (f.kind === "file") return [0, vfs.read(f, len, a.at ?? null)];
      if (f.kind === "dir") return [-E.ISDIR];
      if (f.kind === "pipe") {
        if (f.end !== "r") return [-E.BADF];
        waitable(proc, () => (f.pipe.size > 0 ? [0, pipeRead(f.pipe, len)] : f.pipe.writers === 0 ? [0, new Uint8Array(0)] : undefined));
        wake();
        return undefined;
      }
      if (f.kind === "tty") {
        // only the foreground process group reads the terminal: a background one gets SIGTTIN (it
        // stops, and reads when it is brought to the foreground), or EIO if it ignores SIGTTIN
        if (proc.pgid !== fgPgid) {
          if (proc.sig.get(SIG.TTIN) === "ign") return [-E.IO];
          signal(proc, SIG.TTIN);
        }
        waitable(proc, () => (proc.pgid !== fgPgid ? undefined : tty.ready() ? [0, tty.read(len)] : undefined));
        return undefined;
      }
      return [-E.BADF];
    }
    case "write": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      const bytes = m.bytes || new Uint8Array(0);
      if (f.kind === "file") return [vfs.write(f, bytes, a.at ?? null)];
      if (f.kind === "tty") { tty.write(bytes.slice()); return [bytes.length]; }
      if (f.kind === "pipe") {
        if (f.end !== "w") return [-E.BADF];
        let off = 0;
        waitable(proc, () => {
          // no reader: SIGPIPE first (by default it ends the writer, status 128+13 in the shell), then EPIPE
          if (f.pipe.readers === 0) { signal(proc, SIG.PIPE); return [-E.PIPE]; }
          const room = PIPE_CAP - f.pipe.size;
          if (room <= 0) return undefined;
          const n = Math.min(room, bytes.length - off);
          f.pipe.chunks.push(bytes.slice(off, off + n)); f.pipe.size += n; off += n;
          wake();
          return off === bytes.length ? [off] : undefined;
        });
        return undefined;
      }
      return [-E.BADF];
    }
    case "seek": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      if (f.kind !== "file") return [-E.SPIPE];
      const size = vfs.fs.files.get(f.path)?.data.length || 0;
      const np = (a.whence === 0 ? 0 : a.whence === 1 ? f.pos : size) + a.offset;
      if (np < 0) return [-E.INVAL];
      f.pos = np;
      return [0, json({ pos: np })];
    }
    case "fdstat": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      const ft = f.kind === "dir" ? FT.DIR : f.kind === "file" ? FT.FILE : f.kind === "tty" ? FT.CHAR : FT.FIFO;
      return [0, json({ ft, append: !!f.append })];
    }
    case "setflags": { const f = of(a.fd); if (!f) return [-E.BADF]; f.append = !!(a.flags & 1); return [0]; }
    case "fstat": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      if (f.kind === "file" || f.kind === "dir") { const s = vfs.stat(f.path); return typeof s === "number" ? [-s] : [0, json(s)]; }
      return [0, json({ ft: f.kind === "tty" ? FT.CHAR : FT.FIFO, size: 0, mtime: Date.now(), ino: 1 })];
    }
    case "stat": { const s = vfs.stat(path(a.dirfd, a.path)); return typeof s === "number" ? [-s] : [0, json(s)]; }
    case "truncate": { const f = of(a.fd); return f && f.kind === "file" ? [-vfs.truncate(f, a.size)] : [-E.BADF]; }
    case "readdir": {
      const f = of(a.fd);
      if (!f || f.kind !== "dir") return [-E.BADF];
      return [0, json(vfs.readdir(f.path))];
    }
    case "unlink": return [-vfs.unlink(path(a.dirfd, a.path))];
    case "mkdir": return [-vfs.mkdir(path(a.dirfd, a.path))];
    case "rmdir": return [-vfs.rmdir(path(a.dirfd, a.path), [...procs.values()].map(p => p.cwd))];
    case "rename": return [-vfs.rename(path(a.dirfd, a.from), path(a.dirfd2, a.to))];
    case "utimes": return [-vfs.setTimes(path(a.dirfd, a.path), a.mtime)];
    case "chmod": return [-vfs.chmod(path(a.dirfd, a.path), a.mode)];
    // -- descriptors
    case "dup": { const f = of(a.fd); if (!f) return [-E.BADF]; const fd = lowestFd(proc, a.min || 0); setFd(proc, fd, f); return [fd]; }
    case "dup2": {
      const f = of(a.fd);
      if (!f) return [-E.BADF];
      if (a.fd === a.to) return [a.to];
      setFd(proc, a.to, f);
      return [a.to];
    }
    case "pipe": {
      const pipe = newPipe();
      const r = lowestFd(proc, 0); setFd(proc, r, { kind: "pipe", pipe, end: "r", refs: 0 });
      const w = lowestFd(proc, 0); setFd(proc, w, { kind: "pipe", pipe, end: "w", refs: 0 });
      return [0, json([r, w])];
    }
    case "isatty": { const f = of(a.fd); return [f ? (f.kind === "tty" ? 1 : 0) : -E.BADF]; }
    // -- the working folder
    case "chdir": {
      const p = path(-1, a.path);
      if (!vfs.isDir(p)) return [vfs.isFile(p) ? -E.NOTDIR : -E.NOENT];
      proc.cwd = p;
      return [0];
    }
    case "getcwd": return [0, enc.encode(proc.cwd)];
    // -- processes
    case "getpid": return [proc.pid];
    case "getppid": return [proc.ppid];
    case "getpgid": { const p = a.pid ? procs.get(a.pid) : proc; return p ? [p.pgid] : [-E.SRCH]; }
    case "setpgid": {
      const p = a.pid ? procs.get(a.pid) : proc;
      if (!p || (p !== proc && p.ppid !== proc.pid)) return [-E.SRCH];
      p.pgid = a.pgid || p.pid;
      return [0];
    }
    case "tcgetpgrp": return [fgPgid];
    case "tcsetpgrp": { fgPgid = a.pgid; page({ t: "fg", pgid: a.pgid }); return [0]; }
    case "waitpid": {
      const r = reap(proc, a.pid, a.options);
      if (typeof r === "number") return [-r];
      if (r) return [r.pid, json({ status: r.status })];
      waitable(proc, () => {
        const x = reap(proc, a.pid, a.options);
        return x === null ? undefined : typeof x === "number" ? [-x] : [x.pid, json({ status: x.status })];
      });
      return undefined;
    }
    case "kill": return [kill(proc, a.pid, a.sig)];
    case "sigaction": {
      // a.handler: 0 default, 1 ignore, -1 only ask, otherwise the program's function index + 2
      const old = proc.sig.get(a.sig);
      if (a.sig === SIG.KILL || a.sig === SIG.STOP) return [-E.INVAL];
      if (a.handler === 0) proc.sig.delete(a.sig); else if (a.handler === 1) proc.sig.set(a.sig, "ign"); else if (a.handler > 1) proc.sig.set(a.sig, a.handler);
      return [old === undefined ? 0 : old === "ign" ? 1 : old];
    }
    case "pause": waitable(proc, () => undefined); return undefined;
    case "sleep": {
      const until = performance.now() + a.ms;
      const t = setTimeout(wake, Math.max(0, a.ms));
      waitable(proc, () => (performance.now() >= until - 1 ? (clearTimeout(t), [0]) : undefined));
      return undefined;
    }
    case "alarm": {
      if (proc.alarm) clearTimeout(proc.alarm.timer);
      const left = proc.alarm ? Math.max(0, Math.ceil((proc.alarm.at - performance.now()) / 1000)) : 0;
      proc.alarm = a.sec > 0 ? { at: performance.now() + a.sec * 1000, timer: setTimeout(() => { proc.alarm = null; signal(proc, SIG.ALRM); }, a.sec * 1000) } : null;
      return [left];
    }
    case "exec": {
      const argv = a.argv, env = a.env || proc.env;
      findProgram(a.path, env, proc.cwd).then((prog) => {
        if (proc.state === "zombie") return;
        if (typeof prog === "number") { answer(proc, -prog); return; }
        // a new program in the same process: handlers go back to their defaults; descriptors stay
        for (const [s, d] of proc.sig) if (typeof d === "number") proc.sig.delete(s);
        proc.argv = argv; proc.env = env; proc.exe = exeOf(prog);
        const w = proc.worker;
        proc.worker = null;
        try { w.terminate(); } catch { /* gone */ }
        run(proc, prog.module, argv, env, null, prog.command);
      });
      return undefined;              // the old program does not return
    }
    case "fork": {
      // the child: the same program, a copy of the memory (m.snap), the same open files (shared
      // offsets), working folder, environment, process group and signal handlers
      if (live().length >= limits.procs) return [-E.AGAIN];
      const size = m.snap.memory.byteLength;
      if (memoryInUse() + size > limits.totalBytes) return [-E.NOMEM];
      const child = newProc(proc, { cwd: proc.cwd, fds: new Map(), pgid: proc.pgid, env: proc.env, fork: true });
      for (const [fd, o] of proc.fds) child.fds.set(fd, ref(o));
      child.argv = proc.argv;
      child.exe = proc.exe;
      child.mem = size;
      run(child, proc.module, proc.argv, proc.env, m.snap);
      return [child.pid];
    }
    case "procinfo": return [0, json({ pid: proc.pid, cwd: proc.cwd, handlers: handlerTable(proc) })];
    default: return [-E.NOSYS];
  }
}

// ---------- the page's file requests (the shell's builtins, the project's files) ----------
function fsFromPage(m) {
  const p = norm(m.path || "/");
  switch (m.op) {
    case "read": { const f = vfs.fs.files.get(p); return f && !vfs.hidden(p) ? { data: f.data.slice() } : { error: vfs.isDir(p) ? E.ISDIR : E.NOENT }; }
    case "write": {
      const of = vfs.open(p, 1 | 8, 0);
      if (typeof of === "number") return { error: of };
      vfs.write(of, m.data);
      return {};
    }
    case "stat": { const s = vfs.stat(p); return typeof s === "number" ? { error: s } : { stat: s }; }
    case "mkdir": {               // with its parents (mkdir -p)
      if (vfs.isFile(p)) return { error: E.EXIST };
      const missing = [];
      for (let d = p; !vfs.isDir(d); d = parentOf(d)) { if (vfs.isFile(d)) return { error: E.NOTDIR }; missing.unshift(d); }
      for (const d of missing) vfs.mkdir(d);
      return {};
    }
    case "remove": {              // a file, or a folder with everything in it (the editor's delete)
      if (p === "/") return { error: E.ACCES };
      if (vfs.isFile(p)) { vfs.unlink(p); return {}; }
      if (!vfs.isDir(p)) return { error: E.NOENT };
      const pre = p + "/";
      for (const k of [...vfs.fs.files.keys()]) if (k.startsWith(pre)) vfs.unlink(k);
      for (const k of [...vfs.fs.dirs.keys()].filter(k => k.startsWith(pre)).sort((a, b) => b.length - a.length)) vfs.fs.dirs.delete(k), vfs.changed(k);
      vfs.fs.dirs.delete(p); vfs.touchDir(p); vfs.changed(p);
      return {};
    }
    case "list": return vfs.isDir(p) ? { list: vfs.readdir(p).slice(2) } : { error: E.NOTDIR };
    case "snapshot": return { fs: vfs.fs };
    default: return { error: E.NOSYS };
  }
}
