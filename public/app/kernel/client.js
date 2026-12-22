// compu.tr kernel: the page's side (docs/kernel.md). Starts the kernel worker and talks to it.
//   const k = new Kernel({ onTty(bytes), onChanged(paths), onExit(pid, status), onStopped(pid, status), onFg(pgid) });
//   await k.init(fs, { ls: module, ... });            // the file system and the built-in commands
//   const p = await k.pipe();                          // a pipe for a pipeline ({read|write: true}: the page holds that end)
//   k.writePipe(p, bytes); k.closePipe(p, "w"); await k.readPipe(p)   // the page's ends
//   const pid = await k.spawn({ argv, env, cwd, fds: ["tty", { pipe: p, end: "w" }, "tty"], pgid: 0, foreground: true });
//   const { pid, status } = await k.wait(pid);         // status as waitpid's (WIFEXITED ...)
//   k.kill(-pgid, 2); k.fg(pgid); k.input(bytes); k.eof(); await k.takeInput()
//   await k.readFile(path), k.writeFile(path, bytes), k.stat(path), k.list(path), k.mkdir(path), k.remove(path), k.ps()
export class Kernel {
  constructor(on = {}) {
    this.on = on;
    this.seq = 0;
    this.pending = new Map();
    this.workers = new Map();          // pid -> the process's worker
    this.worker = new Worker(new URL("./kernel.js", import.meta.url), { type: "module" });
    this.worker.onmessage = (ev) => this.message(ev.data);
    this.worker.onerror = (e) => { console.error("kernel:", e.message || e); };
  }
  message(m) {
    switch (m.t) {
      case "tty-out": this.on.onTty?.(m.bytes); return;
      case "changed": this.on.onChanged?.(m.paths); return;
      case "exit": this.on.onExit?.(m.pid, m.status, m.error, m.ppid); return;
      case "stopped": this.on.onStopped?.(m.pid, m.status, m.ppid); return;
      case "continued": this.on.onContinued?.(m.pid); return;
      case "fg": this.on.onFg?.(m.pgid); return;
      // the kernel's processes run in workers the page starts (see kernel.js run())
      case "worker-start": {
        const w = new Worker(new URL("./proc-worker.js", import.meta.url), { type: "module" });
        this.workers.set(m.pid, w);
        w.onerror = (e) => { e.preventDefault?.(); this.workers.delete(m.pid); w.terminate(); this.worker.postMessage({ t: "worker-error", pid: m.pid, message: e.message || "the process could not start" }); };
        w.postMessage({ ...m.init, port: m.port }, [m.port]);
        return;
      }
      case "worker-stop": { const w = this.workers.get(m.pid); if (w) { w.terminate(); this.workers.delete(m.pid); } return; }
      case "signal": this.on.onSignal?.(m.sig); return;
      case "page-signal": this.on.onPageSignal?.(m.pid, m.sig); return;
      case "ready": { const p = this.pending.get("ready"); this.pending.delete("ready"); p?.(m); return; }
    }
    const p = this.pending.get(m.id);
    if (p) { this.pending.delete(m.id); p(m); }
  }
  request(m, transfer) {
    const id = ++this.seq;
    return new Promise((resolve) => { this.pending.set(id, resolve); this.worker.postMessage({ ...m, id }, transfer || []); });
  }
  // limits (optional): { procs, pagesPerProc, totalBytes } (kernel.js)
  init(fs, builtins = {}, { limits } = {}) {
    return new Promise((resolve) => { this.pending.set("ready", resolve); this.worker.postMessage({ t: "init", fs, builtins, limits }); });
  }
  addBuiltins(builtins) { this.worker.postMessage({ t: "builtins", builtins }); }
  // a pipe for a pipeline; {read: true} / {write: true}: the page holds that end itself
  async pipe(o = {}) { return (await this.request({ t: "pipe", read: !!o.read, write: !!o.write })).pipe; }
  writePipe(pipe, bytes) { this.worker.postMessage({ t: "pipe-write", pipe, bytes }); }
  closePipe(pipe, end) { this.worker.postMessage({ t: "pipe-close", pipe, end }); }
  // all the bytes until every writer has closed (the page's read end is then closed)
  async readPipe(pipe) { const r = await this.request({ t: "pipe-read", pipe }); this.closePipe(pipe, "r"); return r.bytes; }
  // -> pid; throws an Error with .errno (WASI numbers) when the command cannot start
  async spawn(o) {
    const r = await this.request({ t: "spawn", ...o });
    if (!r.pid) {
      // a redirection that could not be opened (r.fd), or the command itself
      const text = { 2: "Permission denied", 20: "File exists", 31: "Is a directory", 44: "No such file or directory", 54: "Not a directory" }[r.error] || `errno ${r.error}`;
      const e = new Error(r.fd !== undefined ? `${o.fds?.[r.fd]?.path ?? r.fd}: ${text}`
        : r.error === 44 ? "command not found" : r.error === 45 ? "not a program" : r.error === 6 ? "fork: Resource temporarily unavailable" : `errno ${r.error}`);
      e.errno = r.error;
      if (r.fd !== undefined) e.fd = r.fd;
      throw e;
    }
    return r.pid;
  }
  // options: WNOHANG 1, WUNTRACED 2 (always on for the page), WCONTINUED 8; as: a page process
  // whose children to wait for (default the shell's)
  async wait(pid = -1, options = 0, as = 0) { return this.request({ t: "wait", pid, options, as }); }
  // the shell's own work as a process (a & job of builtins, a subshell, a script): -> {pid, pgid}.
  // Signals to it come as onPageSignal(pid, sig); end it with pageExit. o: {argv, pgid, ppid, cwd, env, foreground}
  async pageProcess(o = {}) { const r = await this.request({ t: "page-proc", ...o }); return { pid: r.pid, pgid: r.pgid }; }
  pageExit(pid, code = 0, signal = 0) { this.worker.postMessage({ t: "page-exit", pid, code, signal }); }
  pageState(pid, state, sig) { this.worker.postMessage({ t: "page-state", pid, state, sig }); }   // "stop" | "run"
  kill(pid, sig) { return this.request({ t: "kill", pid, sig }); }
  fg(pgid) { this.worker.postMessage({ t: "fg", pgid }); }
  input(bytes) { this.worker.postMessage({ t: "tty-input", bytes }); }
  eof() { this.worker.postMessage({ t: "tty-eof" }); }
  // the bytes typed for the terminal that no program has read (they go back to the shell's prompt)
  async takeInput() { return (await this.request({ t: "tty-take" })).bytes; }
  // access (optional): the programs that may read the file, e.g. ["wc", "grep", "./*"]; to every
  // other program and to the page it does not exist (kernel.js, vfs.js). init's fs takes it too.
  setFile(path, data, { access } = {}) { this.worker.postMessage({ t: "file-set", path, data, access: access || null }); }
  async readFile(path) { const r = await this.request({ t: "fs", op: "read", path }); return r.error ? null : r.data; }
  async writeFile(path, data) { return (await this.request({ t: "fs", op: "write", path, data })).error || 0; }
  async mkdir(path) { return (await this.request({ t: "fs", op: "mkdir", path })).error || 0; }   // with parents
  async remove(path) { return (await this.request({ t: "fs", op: "remove", path })).error || 0; } // file or whole folder
  async stat(path) { const r = await this.request({ t: "fs", op: "stat", path }); return r.error ? null : r.stat; }
  async list(path) { const r = await this.request({ t: "fs", op: "list", path }); return r.error ? null : r.list; }
  async ps() { return (await this.request({ t: "ps" })).list; }
  terminate() { for (const w of this.workers.values()) w.terminate(); this.workers.clear(); this.worker.terminate(); }
}
// waitpid status words
export const WIFEXITED = (s) => (s & 0x7f) === 0;
export const WEXITSTATUS = (s) => (s >> 8) & 0xff;
export const WIFSIGNALED = (s) => ((((s & 0x7f) + 1) << 24) >> 25) > 0;
export const WTERMSIG = (s) => s & 0x7f;
export const WIFSTOPPED = (s) => (s & 0xff) === 0x7f;
export const WSTOPSIG = (s) => (s >> 8) & 0xff;
