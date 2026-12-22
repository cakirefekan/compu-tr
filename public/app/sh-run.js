// Runs the shell language (shell.js parses it): expansions, arithmetic, tests, builtins, functions,
// control flow, pipelines and redirections. Programs (coreutils, compiled C and Java, javac, gcc)
// are the terminal's: sys.external() starts them (terminal.js).
//
// sys: {
//   fs: {abs(path, cwd), isDir(a), isFile(a), read(a) -> Uint8Array | null, write(a, data, append),
//        list(dir) -> [[name, isDir]], mtime(a), size(a), remove(a)}
//   external(argv, io, sh) -> Promise<status> | null (no such command)
//   t(key, vars), tty: {in: Source, out: Sink, err: Sink}
//   jobs: the job control of the interactive shell (sh-jobs in terminal.js), optional
//   pipe() -> {source, sink}: a pipe for a pipeline (the kernel's), optional
//   noBuiltins: names the terminal runs as programs instead of builtins (sleep), optional
// }
// io: {0: Source, 1: Sink, 2: Sink, ...} (file descriptors; sh-streams.js)
import { parse, ParseError, heredocParts, patternSource, hasGlob } from "./shell.js";
import { Pipe, EPIPE, bytesSource, nullSource, nullSink, collector, readLine, readChars, readAll } from "./sh-streams.js";

const enc = new TextEncoder(), dec = new TextDecoder();

// control flow
export class ExitSignal { constructor(code) { this.code = code; } }
class ReturnSignal { constructor(code) { this.code = code; } }
class LoopSignal { constructor(n, cont) { this.n = n; this.cont = cont; } }
export class Interrupted { constructor(sig = 2) { this.sig = sig; } }
class ShellError extends Error { }    // an error that ends the command (and a script: exit 1 or 2)

let lastYield = 0;
const SIG_NAMES = { 1: "HUP", 2: "INT", 3: "QUIT", 9: "KILL", 10: "USR1", 12: "USR2", 13: "PIPE", 14: "ALRM", 15: "TERM", 17: "CHLD", 18: "CONT", 19: "STOP", 20: "TSTP", 21: "TTIN", 22: "TTOU" };
const SPECIAL_BUILTINS = new Set([":", ".", "break", "continue", "eval", "exec", "exit", "export", "readonly", "return", "set", "shift", "source", "trap", "unset"]);

export class Shell {
  constructor(sys, { name = "sh", args = [], parent = null, pid = 0 } = {}) {
    this.sys = sys;
    this.name = name;                // $0
    this.positional = args;          // $1 ...
    this.vars = new Map();           // name -> {value: string | string[], exported, readonly, integer}
    this.locals = [];                // function scopes: [Map]
    this.funcs = new Map();
    this.aliases = new Map();
    this.opts = { e: false, u: false, x: false, f: false, C: false, pipefail: false };
    this.traps = new Map();          // "EXIT" | signal name -> command text
    this.cwd = "/";
    this.status = 0;
    this.lastBg = "";
    this.pid = pid;
    this.ppid = 0;
    this.parent = parent;
    this.interactive = false;
    this.noErrexit = 0;              // inside if/while conditions, && || lists, !
    this.loopDepth = 0;
    this.funcDepth = 0;
    this.getoptsState = { ind: 1, sub: 0 };
    // shared by a command line (or a job) and its subshells: Ctrl+C, Ctrl+Z, kill
    //   cancelled: Interrupted that ends it; signal: a signal for the shell that runs now (a trap may take it)
    //   paused: a promise while it is stopped; kids: the programs it runs ({cancel(sig), stop(), cont()})
    this.ctl = { cancelled: null, signal: null, paused: null, kids: new Set() };
    this.persistFds = null;          // exec 3<file
    this.started = Date.now();
  }

  // ---------- variables ----------
  scopeOf(name) {
    for (let i = this.locals.length - 1; i >= 0; i--) if (this.locals[i].has(name)) return this.locals[i];
    return this.vars;
  }
  getVar(name) {
    const v = this.scopeOf(name).get(name);
    if (v) return v.value;
    switch (name) {
      case "RANDOM": return String(Math.floor(Math.random() * 32768));
      case "SECONDS": return String(Math.floor((Date.now() - this.started) / 1000));
      case "PWD": return this.cwd;
      case "PPID": return String(this.ppid);
      case "UID": case "EUID": return "1000";
      case "BASHPID": return String(this.pid);
    }
    return undefined;
  }
  get(name) {
    const v = this.getVar(name);
    return Array.isArray(v) ? v[0] ?? "" : v;
  }
  setVar(name, value, { local = false, exported, readonly, integer } = {}) {
    const scope = local && this.locals.length ? this.locals[this.locals.length - 1] : this.scopeOf(name);
    const old = scope.get(name);
    if (old?.readonly) throw new ShellError(`${name}: readonly variable`);
    const rec = old || { value: "", exported: false, readonly: false, integer: false };
    if (rec.integer && typeof value === "string" && value !== "") value = String(this.arith(value));
    rec.value = value;
    if (exported !== undefined) rec.exported = exported;
    if (readonly !== undefined) rec.readonly = readonly;
    if (integer !== undefined) rec.integer = integer;
    scope.set(name, rec);
    if (name === "PWD" && typeof value === "string") { /* cd keeps it */ }
  }
  set(name, value) { this.setVar(name, value); }
  unsetVar(name) {
    const scope = this.scopeOf(name), rec = scope.get(name);
    if (rec?.readonly) throw new ShellError(`unset: ${name}: cannot unset: readonly variable`);
    scope.delete(name);
  }
  exportedEnv() {
    const env = {};
    const all = new Map(this.vars);
    for (const scope of this.locals) for (const [k, v] of scope) all.set(k, v);
    for (const [k, v] of all) if (v.exported) env[k] = Array.isArray(v.value) ? v.value[0] ?? "" : v.value;
    env.PWD = this.cwd;
    return env;
  }

  // a copy for a subshell, a pipeline stage, a command substitution or a background job
  clone() {
    const c = new Shell(this.sys, { name: this.name, args: [...this.positional], parent: this, pid: this.pid });
    const copy = (m) => new Map([...m].map(([k, v]) => [k, { ...v, value: Array.isArray(v.value) ? [...v.value] : v.value }]));
    c.vars = copy(this.vars);
    c.locals = this.locals.map(copy);
    c.funcs = new Map(this.funcs);
    c.aliases = new Map(this.aliases);
    c.opts = { ...this.opts };
    c.traps = new Map([...this.traps].filter(([k]) => k !== "EXIT"));
    c.cwd = this.cwd;
    c.status = this.status;
    c.lastBg = this.lastBg;
    c.ppid = this.ppid;
    c.started = this.started;
    c.root = this.root || this;
    c.ctl = this.ctl;
    c.proc = this.proc;
    c.persistFds = this.persistFds;
    return c;
  }

  // ---------- running text ----------
  // text: a command line or a script. Throws ParseError (err.incomplete: more lines needed).
  async run(text, io) {
    const tree = parse(text);
    return this.runList(tree, io);
  }
  // a script in this shell (sh file, ./file): exit ends it here
  async runScript(text, io) {
    let code;
    try {
      code = await this.run(text.replace(/^#![^\n]*\n?/, ""), io);
    } catch (e) {
      if (e instanceof ExitSignal) code = e.code;
      else if (e instanceof Interrupted) { await this.runExitTrap(io, 128 + e.sig); throw e; }
      else if (e instanceof ParseError) { await this.err(io, `${this.name}: ${e.incomplete ? "syntax error: unexpected end of file" : e.message}\n`); code = 2; }
      else if (e instanceof ShellError) { await this.err(io, `${this.name}: ${e.message}\n`); code = 1; }
      else throw e;
    }
    code = await this.runExitTrap(io, code);
    return code;
  }
  async runExitTrap(io, code) {
    const t = this.traps.get("EXIT");
    if (t) {
      this.traps.delete("EXIT");
      this.status = code;
      try { await this.run(t, io); } catch (e) { if (e instanceof ExitSignal) code = e.code; else if (!(e instanceof ShellError)) throw e; }
    }
    return code;
  }

  // between commands: stopped (Ctrl+Z) waits, interrupted (Ctrl+C, kill) ends here
  async gate() {
    // a loop of builtins never waits for anything: let the page draw and take keys (Ctrl+C) now and then
    if (performance.now() - lastYield > 25) { await new Promise((r) => setTimeout(r)); lastYield = performance.now(); }
    while (this.ctl.paused) await this.ctl.paused;
    if (this.ctl.signal) {
      // a signal: the trap the script set for it, or the end
      const sig = this.ctl.signal;
      const name = SIG_NAMES[sig] || String(sig);
      this.ctl.signal = null;
      if (this.traps.has(name)) {
        const action = this.traps.get(name);
        if (action) await this.runTrap(action);
      } else this.ctl.cancelled = new Interrupted(sig);
    }
    if (this.ctl.cancelled) throw this.ctl.cancelled;
  }
  async runTrap(action) {
    const saved = this.status;
    try { await this.run(action, this.trapIo || this.sys.tty && { 0: this.sys.tty.in, 1: this.sys.tty.out, 2: this.sys.tty.err }); }
    catch (e) { if (e instanceof ExitSignal) throw e; if (!(e instanceof ShellError) && !(e instanceof ParseError)) throw e; }
    this.status = saved;
  }

  async runList(list, io) {
    let status = this.status;
    for (const { node, bg } of list.items) {
      await this.gate();
      if (this.persistFds) io = { ...io, ...this.persistFds };
      if (bg) { status = await this.background(node, io); continue; }
      status = await this.runAndOr(node, io);
    }
    return status;
  }
  async runAndOr(node, io) {
    if (node.type !== "andor") return this.runPipelineNode(node, io, false);
    let status;
    this.noErrexit++;
    try { status = await this.runPipelineNode(node.first, io, true); }
    finally { this.noErrexit--; }
    for (let i = 0; i < node.rest.length; i++) {
      const { op, node: n } = node.rest[i];
      if ((op === "&&") !== (status === 0)) continue;
      const last = i === node.rest.length - 1;
      if (!last) this.noErrexit++;
      try { status = await this.runPipelineNode(n, io, !last); }
      finally { if (!last) this.noErrexit--; }
    }
    return status;
  }
  async runPipelineNode(node, io, inCondition) {
    let status;
    if (node.type === "pipeline") {
      if (node.bang) this.noErrexit++;
      try { status = await this.runPipeline(node, io); }
      finally { if (node.bang) this.noErrexit--; }
      if (node.bang) status = status === 0 ? 1 : 0;
      this.status = status;
      return status;
    }
    status = await this.exec(node, io);
    this.status = status;
    if (status !== 0 && this.opts.e && !this.noErrexit && !inCondition) throw new ExitSignal(status);
    return status;
  }
  async runPipeline(node, io) {
    if (node.cmds.length === 1) return this.exec(node.cmds[0], io);
    const n = node.cmds.length;
    // each stage is a subshell, as a process would be: their number is bounded (a pipe bomb such as
    // :(){ :|: };: stops here, as it stops at the process limit in a real shell)
    const live = this.sys.subshells ||= { n: 0, max: this.sys.maxSubshells || 256 };
    if (live.n + n > live.max) throw new ShellError("fork: Resource temporarily unavailable");
    live.n += n;
    try { return await this.pipelineStages(node, io, n); }
    finally { live.n -= n; }
  }
  async pipelineStages(node, io, n) {
    const pipes = await Promise.all(Array.from({ length: n - 1 }, () => (this.sys.pipe ? this.sys.pipe() : new Pipe())));
    const stages = node.cmds.map((cmd, i) => {
      const sh = this.clone();
      const sio = { ...io };
      if (i > 0) sio[0] = pipes[i - 1].source;
      if (i < n - 1) { sio[1] = pipes[i].sink; if (node.errs[i]) sio[2] = pipes[i].sink; }
      return { sh, sio, cmd, i };
    });
    const results = await Promise.all(stages.map(async ({ sh, sio, cmd, i }) => {
      let code;
      try { code = await sh.execIsolated(cmd, sio); }
      finally {
        if (i < n - 1) pipes[i].sink.close();
        if (i > 0) pipes[i - 1].source.close();
      }
      return code;
    }));
    this.setVar("PIPESTATUS", results.map(String));
    const status = this.opts.pipefail ? [...results].reverse().find(c => c !== 0) ?? 0 : results[n - 1];
    if (status !== 0 && this.opts.e && !this.noErrexit) throw new ExitSignal(status);
    return status;
  }
  // a command in its own subshell: exit and errors end only it
  async execIsolated(node, io) {
    try { return await this.exec(node, io); }
    catch (e) {
      if (e instanceof ExitSignal) return e.code;
      if (e instanceof EPIPE) return 141;
      if (e instanceof ShellError) { await this.err(io, `${this.name}: ${e.message}\n`); return 1; }
      if (e instanceof ReturnSignal) return e.code;
      if (e instanceof LoopSignal) return 0;
      throw e;
    }
  }
  async background(node, io) {
    if (this.sys.jobs) return this.sys.jobs.background(this, node, io);
    const sh = this.clone();
    const bio = { ...io, 0: nullSource() };
    sh.execIsolated(node.type === "andor" ? { type: "group", body: { type: "list", items: [{ node, bg: false }] }, redirs: [] } : node, bio).catch(() => { });
    return 0;
  }

  // ---------- commands ----------
  async exec(node, io) {
    switch (node.type) {
      case "simple": return this.simple(node, io);
      case "andor": return this.runAndOr(node, io);
      case "pipeline": return this.runPipelineNode(node, io, false);
      case "list": return this.runList(node, io);
      case "func": this.funcs.set(node.name, node.body); return 0;
    }
    // compound commands: their redirections apply to the whole
    const rio = await this.redirect(node.redirs || [], io);
    if (rio === null) return 1;
    try {
      switch (node.type) {
        case "group": return await this.runList(node.body, rio.io);
        case "subshell": return await this.clone().execIsolated({ type: "list", items: node.body.items }, rio.io);
        case "if": {
          for (const c of node.clauses) {
            this.noErrexit++;
            let ok;
            try { ok = (await this.runList(c.cond, rio.io)) === 0; } finally { this.noErrexit--; }
            if (ok) return await this.runList(c.body, rio.io);
          }
          return node.else ? await this.runList(node.else, rio.io) : 0;
        }
        case "while": case "until": return await this.loop(async () => {
          this.noErrexit++;
          let st;
          try { st = await this.runList(node.cond, rio.io); } finally { this.noErrexit--; }
          return (st === 0) === (node.type === "while");
        }, () => this.runList(node.body, rio.io));
        case "for": {
          let items;
          if (node.words === null) items = [...this.positional];
          else { items = []; for (const w of node.words) items.push(...await this.expand(w, rio.io)); }
          let i = 0;
          return await this.loop(async () => {
            if (i >= items.length) return false;
            this.setVar(node.name, items[i++]);
            return true;
          }, () => this.runList(node.body, rio.io));
        }
        case "cfor": {
          if (node.init) await this.arithText(node.init, rio.io);
          let first = true;
          return await this.loop(async () => {
            if (!first && node.step) await this.arithText(node.step, rio.io);
            first = false;
            return !node.cond || (await this.arithText(node.cond, rio.io)) !== 0;
          }, () => this.runList(node.body, rio.io));
        }
        case "case": {
          const word = (await this.expandString(node.word, rio.io));
          let status = 0, fall = false;
          for (let i = 0; i < node.items.length; i++) {
            const it = node.items[i];
            let hit = fall;
            if (!hit) for (const p of it.patterns) if (await this.matchPattern(word, p, rio.io)) { hit = true; break; }
            if (!hit) continue;
            status = await this.runList(it.body, rio.io);
            if (it.term === ";;") return status;
            fall = it.term === ";&";
          }
          return status;
        }
        case "arith": {
          const v = await this.arithText(node.src, rio.io);
          return v !== 0 ? 0 : 1;
        }
        case "dbracket": return (await this.dbracket(node.parts, rio.io)) ? 0 : 1;
      }
      throw new ShellError(`unknown command ${node.type}`);
    } finally { await rio.close(); }
  }
  async loop(next, body) {
    let status = 0;
    this.loopDepth++;
    try {
      while (await next()) {
        await this.gate();
        try { status = await body(); }
        catch (e) {
          if (!(e instanceof LoopSignal)) throw e;
          if (e.n > 1) { e.n--; throw e; }
          if (e.cont) continue;
          break;
        }
      }
    } finally { this.loopDepth--; }
    return status;
  }

  async simple(node, io) {
    await this.gate();
    this.lastSubst = undefined;
    // words first (bash expands them before the assignments of the same command take effect)
    let argv = [];
    for (const w of node.words) argv.push(...await this.expand(w, io));
    // aliases: the first word, unquoted
    if (argv.length && this.aliases.has(argv[0]) && node.words[0].length === 1 && node.words[0][0].k === "lit" && !node.words[0][0].q) {
      const tree = parse(this.aliases.get(argv[0]));
      const first = tree.items[0]?.node;
      if (first?.type === "simple") {
        const more = [];
        for (const w of first.words) more.push(...await this.expand(w, io));
        argv = [...more, ...argv.slice(1)];
      }
    }
    const assigns = [];
    for (const a of node.assigns) {
      if (a.array) {
        const items = [];
        for (const w of a.array) items.push(...await this.expand(w, io));
        assigns.push([a, items]);
      } else assigns.push([a, await this.expandString(a.value, io, { assign: true })]);
    }
    if (!argv.length) {
      // only assignments (and redirections): to the shell
      for (const [a, v] of assigns) this.assign(a, v);
      const rio = await this.redirect(node.redirs, io);
      if (rio === null) return 1;
      await rio.close();
      return this.lastSubst ?? 0;
    }
    if (this.opts.x) await this.err(io, "+ " + [...assigns.map(([a, v]) => `${a.name}=${Array.isArray(v) ? "(" + v.join(" ") + ")" : v}`), ...argv].map(shellQuote).join(" ") + "\n");
    const rio = await this.redirect(node.redirs, io);
    if (rio === null) return 1;
    if (argv.length === 1 && argv[0] === "exec") {
      const keep = {};
      for (const [k, v] of Object.entries(rio.io)) if (io[k] !== v) keep[k] = v;
      for (const k of Object.keys(io)) if (!(k in rio.io)) keep[k] = undefined;
      this.persistFds = { ...(this.persistFds || {}), ...keep };
      return 0;
    }
    try {
      const name = argv[0];
      // assignments before a function or builtin: only for it (special builtins keep them)
      const fn = this.funcs.get(name);
      const builtin = this.sys.noBuiltins?.has(name) ? null : BUILTINS[name];
      if (fn || builtin) {
        const saved = [];
        if (!SPECIAL_BUILTINS.has(name)) for (const [a] of assigns) saved.push([a.name, this.scopeOf(a.name).get(a.name)]);
        for (const [a, v] of assigns) this.assign(a, v, !SPECIAL_BUILTINS.has(name));
        try {
          if (fn) return await this.callFunction(name, fn, argv.slice(1), rio.io);
          return await builtin.call(this, argv.slice(1), rio.io, name);
        } finally {
          for (const [n, rec] of saved) { if (rec) this.scopeOf(n).set(n, rec); else this.scopeOf(n).delete(n); }
        }
      }
      const env = this.exportedEnv();
      for (const [a, v] of assigns) env[a.name] = Array.isArray(v) ? v[0] ?? "" : v;
      return await this.external(argv, rio.io, env);
    } finally { await rio.close(); }
  }
  assign(a, v, exportIt = false) {
    if (a.sub !== null && a.sub !== undefined) {
      const idx = this.arith(a.sub);
      let arr = this.getVar(a.name);
      arr = Array.isArray(arr) ? [...arr] : arr === undefined ? [] : [arr];
      arr[idx] = a.append ? (arr[idx] ?? "") + v : v;
      this.setVar(a.name, arr);
      return;
    }
    if (Array.isArray(v)) {
      const old = this.getVar(a.name);
      this.setVar(a.name, a.append ? [...(Array.isArray(old) ? old : old === undefined ? [] : [old]), ...v] : v);
      return;
    }
    const old = this.getVar(a.name);
    const rec = this.scopeOf(a.name).get(a.name);
    if (a.append && rec?.integer) v = String(this.arith(String(Array.isArray(old) ? old[0] : old || 0)) + this.arith(v));
    else if (a.append) v = (Array.isArray(old) ? old[0] ?? "" : old ?? "") + v;
    if (Array.isArray(old) && !a.append) { const arr = [...old]; arr[0] = v; this.setVar(a.name, arr); }
    else this.setVar(a.name, v, exportIt ? { exported: true } : {});
  }
  // a command given as words (xargs, find -exec): a function, a builtin or a program
  async execArgv(argv, io) {
    await this.gate();
    const name = argv[0];
    if (this.funcs.has(name)) return this.callFunction(name, this.funcs.get(name), argv.slice(1), io);
    if (BUILTINS[name] && !this.sys.noBuiltins?.has(name)) return BUILTINS[name].call(this, argv.slice(1), io, name);
    return this.external(argv, io, this.exportedEnv());
  }
  async callFunction(name, body, args, io) {
    if (this.funcDepth > 1000) throw new ShellError(`${name}: maximum function nesting level exceeded`);
    const savedPos = this.positional;
    this.positional = args;
    this.locals.push(new Map());
    this.funcDepth++;
    try { return await this.exec(body, io); }
    catch (e) { if (e instanceof ReturnSignal) return e.code; throw e; }
    finally { this.funcDepth--; this.locals.pop(); this.positional = savedPos; }
  }
  async external(argv, io, env) {
    const name = argv[0];
    // a script: a text file with a path (./x.sh), not a compiled program
    if (name.includes("/")) {
      const a = this.sys.fs.abs(name, this.cwd);
      const data = this.sys.fs.read(a);
      if (data && !isBinary(data)) {
        if (this.sys.fs.executable && !this.sys.fs.executable(a)) { await this.err(io, `${this.name}: ${name}: ${this.sys.t("term_perm")}\n`); return 126; }
        const text = dec.decode(data);
        const m = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(text);
        const interp = m ? (m[1].endsWith("/env") ? m[2] : m[1].split("/").pop()) : "sh";
        if (interp && !/^(sh|bash|dash|zsh|ksh)$/.test(interp)) { await this.err(io, `${name}: ${this.sys.t("term_interp", { name: interp })}\n`); return 126; }
        return this.script(text, name, argv.slice(1), io, env);
      }
    }
    const r = this.sys.external(argv, io, this, env);
    if (r === null) {
      await this.err(io, `${this.name === "sh" ? "sh" : this.name}: ${name}: ${this.sys.t("term_not_found")}\n`);
      return 127;
    }
    return r;
  }
  // a script in a new shell: exported variables only
  async script(text, name, args, io, env) {
    const sh = new Shell(this.sys, { name, args, pid: this.pid });
    for (const [k, v] of Object.entries(env || this.exportedEnv())) sh.setVar(k, v, { exported: true });
    sh.cwd = this.cwd;
    sh.ppid = this.pid;
    sh.proc = this.proc;
    sh.ctl = this.ctl;
    sh.trapIo = io;
    // a script is a process of its own ($$ is its pid)
    const proc = await this.sys.spawnScript?.(this, [name, ...args]);
    if (proc) sh.pid = proc.pid;
    let code;
    try { code = await sh.runScript(text, io); }
    finally { proc?.end(code ?? 1); }
    return code;
  }

  // ---------- redirections ----------
  // returns {io, close()} or null after an error (already printed)
  async redirect(redirs, io) {
    if (!redirs.length) return { io, close: async () => { } };
    const out = { ...io };
    const closers = [];
    for (const r of redirs) {
      if (r.op === ">&dup" || r.op === "<&dup") {
        if (r.dup === "-") { delete out[r.fd]; continue; }
        if (!(r.dup in out)) { await this.err(io, `${this.name}: ${r.dup}: Bad file descriptor\n`); return null; }
        out[r.fd] = out[r.dup];
        continue;
      }
      if (r.op === "<<") { out[r.fd] = bytesSource(await this.expandString(r.body, io, { heredoc: true })); continue; }
      if (r.op === "<<<") { out[r.fd] = bytesSource((await this.expandString(r.target, io)) + "\n"); continue; }
      const names = await this.expand(r.target, io);
      if (names.length !== 1) { await this.err(io, `${this.name}: ${dec.decode(enc.encode(r.target.map(p => p.v ?? "").join("")))}: ambiguous redirect\n`); return null; }
      const file = names[0];
      const dev = devFile(file, out, this.sys.tty);
      if (dev !== undefined) {
        if (r.op === "<") out[r.fd] = dev.src || nullSource();
        else if (r.fd === "&") { out[1] = dev.sink || nullSink(); out[2] = out[1]; }
        else out[r.fd] = dev.sink || nullSink();
        continue;
      }
      const a = this.sys.fs.abs(file, this.cwd);
      const fs = this.sys.fs;
      // a file only some programs may read (sys.fs.restricted): not the shell's to open; a program
      // started with it opens it in the kernel, with its own rights
      if (fs.restricted?.(a)) {
        if (r.op !== "<") { await this.err(io, `${this.name}: ${file}: Permission denied\n`); return null; }
        const name = file;
        out[r.fd] = Object.assign(nullSource(), { file: a, read: async () => { throw new ShellError(`${name}: ${this.sys.t("term_no_file")}`); } });
        continue;
      }
      if (r.op === "<") {
        const d = fs.read(a);
        if (!d) { await this.err(io, `${this.name}: ${file}: ${fs.isDir(a) ? this.sys.t("term_is_dir") : this.sys.t("term_no_file")}\n`); return null; }
        out[r.fd] = Object.assign(bytesSource(d), { file: a });
        continue;
      }
      if (fs.isDir(a)) { await this.err(io, `${this.name}: ${file}: ${this.sys.t("term_is_dir")}\n`); return null; }
      if (!fs.isDir(fs.parent(a))) { await this.err(io, `${this.name}: ${file}: ${this.sys.t("term_no_file")}\n`); return null; }
      if (r.op === ">" && this.opts.C && fs.isFile(a)) { await this.err(io, `${this.name}: ${file}: cannot overwrite existing file\n`); return null; }
      const append = r.op === ">>" || r.op === "&>>";
      if (r.op === "<>") { if (!fs.isFile(a)) fs.write(a, new Uint8Array(0)); out[r.fd] = bytesSource(fs.read(a)); continue; }
      if (!append) fs.write(a, new Uint8Array(0));
      else if (!fs.isFile(a)) fs.write(a, new Uint8Array(0));
      // file: a program in the kernel writes the file itself (appending: the shell emptied it already)
      const sink = { file: a, write: (b) => { fs.write(a, typeof b === "string" ? enc.encode(b) : b, true); } };
      if (r.fd === "&") { out[1] = sink; out[2] = sink; }
      else out[r.fd] = sink;
    }
    return { io: out, close: async () => { for (const c of closers) await c(); } };
  }

  // ---------- output helpers ----------
  async out(io, s) { if (io[1]) await io[1].write(typeof s === "string" ? enc.encode(s) : s); }
  async err(io, s) { if (io[2]) await io[2].write(typeof s === "string" ? enc.encode(s) : s); }

  // ---------- expansion ----------
  // a word -> fields (braces, split, globbed)
  async expand(word, io) {
    const words = braceExpand(word);
    if (words.length > 1 || words[0] !== word) {
      const out = [];
      for (const w of words) out.push(...await this.expand1(w, io));
      return out;
    }
    return this.expand1(word, io);
  }
  async expand1(word, io) {
    const pieces = await this.expandPieces(word, io);
    const out = [];
    for (const f of pieces) {
      if (!this.opts.f && hasGlob(f)) {
        const hits = this.glob(f);
        if (hits.length) { out.push(...hits); continue; }
      }
      out.push(f.map(p => p.v).join(""));
    }
    return out;
  }
  // a word -> one string (assignments, here-documents, case words, redirection targets)
  async expandString(word, io, { assign = false, heredoc = false } = {}) {
    const pieces = await this.expandPieces(word, io, { split: false, assign, heredoc });
    return pieces.map(f => f.map(p => p.v).join("")).join(" ");
  }
  // a word -> one pattern ([{v, q}])
  async expandPattern(word, io) {
    const pieces = await this.expandPieces(word, io, { split: false });
    return pieces.flat();
  }
  // the core: fields as lists of {v, q} pieces (q: quoted, so not a glob character)
  async expandPieces(word, io, { split = true, assign = false } = {}) {
    const fields = [];
    let cur = [], has = false;
    const push = (v, q) => { cur.push({ v, q }); has = true; };
    const end = () => { if (has) fields.push(cur); cur = []; has = false; };
    const ifs = this.get("IFS") ?? " \t\n";
    const white = [...ifs].filter(c => " \t\n".includes(c)).join(""), other = [...ifs].filter(c => !" \t\n".includes(c)).join("");
    const sepRe = ifs ? new RegExp((white ? `[${esc(white)}]*` : "") + (other ? `[${esc(other)}]` : "") + (white ? `[${esc(white)}]*` : "") + (white && other ? `|[${esc(white)}]+` : ""), "g") : null;
    // an unquoted expansion: split at IFS (an empty one adds nothing)
    const splitPush = (val) => {
      if (!split || !sepRe) { if (val) push(val, 0); return; }
      let last = 0, m;
      sepRe.lastIndex = 0;
      while ((m = sepRe.exec(val))) {
        if (m[0] === "") { sepRe.lastIndex++; continue; }
        if (m.index > last) push(val.slice(last, m.index), 0);
        end();
        if (other && new RegExp(`[${esc(other)}]`).test(m[0])) has = true;   // a:b::c keeps the empty field
        last = m.index + m[0].length;
      }
      if (last < val.length) push(val.slice(last), 0);
    };
    for (let i = 0; i < word.length; i++) {
      const part = word[i];
      if (part.k === "lit") {
        let v = part.v;
        if (part.q === 0 && i === 0 && v[0] === "~") {
          const m = /^~([^/:]*)/.exec(v);
          const home = m[1] === "" ? this.get("HOME") ?? "/" : m[1] === "+" ? this.cwd : m[1] === "-" ? this.get("OLDPWD") ?? this.cwd : null;
          if (home !== null) { push(home, 1); v = v.slice(m[0].length); }
        }
        if (part.q === 0 && assign) v = v.replace(/(^|:)~(?=\/|:|$)/g, (_, a) => a + (this.get("HOME") ?? "/"));
        if (v || part.q) push(v, part.q);
        continue;
      }
      if (part.k === "array") continue;
      // $@ and ${a[@]} in "...": one field per element
      if (part.k === "param" && part.q === 2 && !part.op && (part.name === "@" || part.sub === "@")) {
        const list = part.name === "@" ? this.positional : this.arrayOf(part.name);
        list.forEach((v, j) => { if (j > 0) end(); push(v, 2); });
        if (!list.length) { /* "$@" with nothing: no field */ }
        continue;
      }
      let val;
      if (part.k === "param") val = await this.param(part, io);
      else if (part.k === "cmd") val = await this.commandSubst(part.src, io);
      else if (part.k === "arith") val = String(await this.arithText(part.src, io));
      if (Array.isArray(val)) {
        // unquoted $@ / ${a[@]}: each element split on its own
        val.forEach((v, j) => { if (j > 0) end(); if (part.q) push(v, 2); else splitPush(v); });
        continue;
      }
      if (part.q) push(val, 2);
      else splitPush(val);
    }
    end();
    return fields;
  }
  arrayOf(name) {
    const v = this.getVar(name);
    return v === undefined ? [] : Array.isArray(v) ? v.filter(x => x !== undefined) : [v];
  }
  async param(p, io) {
    const name = p.name;
    let val;
    // special parameters
    const special = () => {
      switch (name) {
        case "?": return String(this.status);
        case "$": return String(this.root?.pid ?? this.pid);
        case "!": return String(this.lastBg);
        case "#": return String(this.positional.length);
        case "0": return this.name;
        case "-": return Object.entries(this.opts).filter(([k, v]) => v && k.length === 1).map(([k]) => k).join("") + (this.interactive ? "i" : "");
        case "@": case "*": return null;
      }
      if (/^\d+$/.test(name)) return this.positional[+name - 1];
      return undefined;
    };
    let list = null;
    if (name === "@" || name === "*") list = this.positional;
    else if (p.sub === "@" || p.sub === "*") list = this.arrayOf(name);
    if (p.op === "len") {
      if (list) return String(list.length);
      const v = p.sub !== null && p.sub !== undefined ? this.element(name, p.sub) : special() ?? this.get(name);
      return String([...(v ?? "")].length);
    }
    if (p.op === "keys") { const v = this.getVar(name); return Array.isArray(v) ? v.map((x, i) => (x === undefined ? null : String(i))).filter(x => x !== null) : v === undefined ? [] : ["0"]; }
    if (p.op === "indirect") { const target = this.get(name) ?? ""; return this.get(target) ?? ""; }
    if (list) {
      val = list;
      if (!p.op) return p.q === 2 && (name === "*" || p.sub === "*") ? list.join((this.get("IFS") ?? " \t\n")[0] ?? "") : list;
    } else {
      val = p.sub !== null && p.sub !== undefined ? this.element(name, p.sub) : special() ?? this.get(name);
    }
    const unset = val === undefined || val === null;
    if (!p.op) {
      if (unset && this.opts.u && !/^[@*]$/.test(name)) throw new ShellError(`${name}: unbound variable`);
      return val ?? "";
    }
    const empty = unset || val === "";
    const arg = async () => (p.arg ? await this.expandString(p.arg, io) : "");
    switch (p.op) {
      case ":-": return empty ? arg() : val;
      case "-": return unset ? arg() : val;
      case ":=": case "=": {
        if (p.op === ":=" ? empty : unset) { const v = await arg(); this.setVar(name, v); return v; }
        return val;
      }
      case ":?": case "?": {
        if (p.op === ":?" ? empty : unset) {
          const msg = (await arg()) || "parameter null or not set";
          throw new ShellError(`${name}: ${msg}`);
        }
        return val;
      }
      case ":+": return empty ? "" : arg();
      case "+": return unset ? "" : arg();
    }
    const each = async (f) => (Array.isArray(val) ? Promise.all(val.map(f)) : f(val ?? ""));
    switch (p.op) {
      case "#": case "##": case "%": case "%%": {
        const pat = new RegExp("^(?:" + patternSource(await this.expandPattern(p.arg, io)) + ")$");
        return each(async (s) => {
          const n = s.length;
          if (p.op === "#") { for (let i = 0; i <= n; i++) if (pat.test(s.slice(0, i))) return s.slice(i); }
          if (p.op === "##") { for (let i = n; i >= 0; i--) if (pat.test(s.slice(0, i))) return s.slice(i); }
          if (p.op === "%") { for (let i = n; i >= 0; i--) if (pat.test(s.slice(i))) return s.slice(0, i); }
          if (p.op === "%%") { for (let i = 0; i <= n; i++) if (pat.test(s.slice(i))) return s.slice(0, i); }
          return s;
        });
      }
      case "/": case "//": case "/#": case "/%": {
        const src = patternSource(await this.expandPattern(p.arg, io));
        const rep = await this.expandString(p.rep || [], io);
        const re = new RegExp(p.op === "/#" ? "^(?:" + src + ")" : p.op === "/%" ? "(?:" + src + ")$" : src, p.op === "//" ? "g" : "");
        return each(async (s) => (src === "" ? s : s.replace(re, () => rep)));
      }
      case "^": return each(async (s) => s.slice(0, 1).toLocaleUpperCase("tr") + s.slice(1));
      case "^^": return each(async (s) => s.toLocaleUpperCase(this.caseLocale()));
      case ",": return each(async (s) => s.slice(0, 1).toLocaleLowerCase("tr") + s.slice(1));
      case ",,": return each(async (s) => s.toLocaleLowerCase(this.caseLocale()));
      case "substr": {
        const off = this.arith(await this.expandString(heredocParts(p.off), io));
        const len = p.len === null ? null : this.arith(await this.expandString(heredocParts(p.len), io));
        if (Array.isArray(val)) {
          const start = off < 0 ? Math.max(0, val.length + off) : off;
          return val.slice(start, len === null ? undefined : len < 0 ? val.length + len : start + len);
        }
        const chars = [...(val ?? "")];
        const start = off < 0 ? Math.max(0, chars.length + off) : Math.min(off, chars.length);
        const stop = len === null ? chars.length : len < 0 ? chars.length + len : start + len;
        return chars.slice(start, Math.max(start, stop)).join("");
      }
    }
    return val ?? "";
  }
  caseLocale() { return /^tr/i.test(this.get("LANG") || "") ? "tr" : "en"; }
  element(name, sub) {
    const v = this.getVar(name);
    const i = this.arith(sub);
    if (Array.isArray(v)) return v[i < 0 ? v.length + i : i];
    return i === 0 ? v : undefined;
  }
  async commandSubst(src, io) {
    const sh = this.clone();
    const c = collector();
    let code;
    try {
      code = await sh.execIsolated({ type: "list", items: parse(src).items }, { ...io, 1: c });
    } catch (e) {
      if (e instanceof ParseError) { await this.err(io, `${this.name}: ${e.message}\n`); code = 2; }
      else throw e;
    }
    this.lastSubst = code;
    this.status = code;
    return c.text().replace(/\n+$/, "");
  }
  glob(pieces) {
    // split at unquoted "/"
    const segs = [[]];
    for (const p of pieces) {
      if (p.q) { segs[segs.length - 1].push(p); continue; }
      p.v.split("/").forEach((b, i) => { if (i > 0) segs.push([]); if (b) segs[segs.length - 1].push({ v: b, q: 0 }); });
    }
    const absolute = pieces[0] && !pieces[0].q && pieces[0].v.startsWith("/");
    let found = [{ dir: absolute ? "/" : this.cwd, name: absolute ? "/" : "" }];
    const fs = this.sys.fs;
    segs.forEach((seg, si) => {
      if (!seg.length) return;
      const text = seg.map(p => p.v).join("");
      const wild = hasGlob(seg);
      const next = [];
      for (const { dir, name } of found) {
        const join = (n) => (name === "" ? n : name.endsWith("/") ? name + n : name + "/" + n);
        if (!wild) {
          const a = fs.abs(text, dir);
          if (fs.isDir(a) || (si === segs.length - 1 && fs.isFile(a))) next.push({ dir: a, name: join(text) });
          continue;
        }
        if (!fs.isDir(dir)) continue;
        const re = new RegExp("^(?:" + patternSource(seg, { path: true }) + ")$");
        for (const [n] of fs.list(dir)) {
          if (n.startsWith(".") && !text.startsWith(".")) continue;
          if (re.test(n)) next.push({ dir: fs.abs(n, dir), name: join(n) });
        }
      }
      found = next;
    });
    return found.map(f => f.name).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }
  async matchPattern(s, word, io) {
    const pat = await this.expandPattern(word, io);
    return new RegExp("^(?:" + patternSource(pat) + ")$").test(s);
  }

  // ---------- arithmetic ----------
  async arithText(src, io) { return this.arith(await this.expandString(heredocParts(src), io)); }
  arith(text) { return arith(text, this); }

  // ---------- [[ ]] ----------
  async dbracket(parts, io) {
    let k = 0;
    const peek = () => parts[k];
    const isOp = (p, v) => p && p.op === v;
    const word = async (p) => (p.word ? this.expandString(p.word, io) : p.op);
    const or = async () => { let v = await and(); while (isOp(peek(), "||")) { k++; const r = await and(); v = v || r; } return v; };
    const and = async () => { let v = await not(); while (isOp(peek(), "&&")) { k++; const r = await not(); v = v && r; } return v; };
    const not = async () => {
      if (peek()?.word && peek().plain && peek().text === "!") { k++; return !(await not()); }
      return prim();
    };
    const prim = async () => {
      const p = peek();
      if (!p) throw new ShellError("[[: syntax error");
      if (isOp(p, "(")) { k++; const v = await or(); if (!isOp(peek(), ")")) throw new ShellError("[[: expected `)'"); k++; return v; }
      // unary
      if (p.word && p.plain && /^-[a-zA-Z]$/.test(p.text) && parts[k + 1] && !(parts[k + 2] && isBinary2(parts[k + 1]))) {
        k++;
        const a = await word(parts[k++]);
        return unaryTest(p.text, a, this);
      }
      const left = await word(parts[k++]);
      const opP = peek();
      if (opP && (isOp(opP, "<") || isOp(opP, ">") || (opP.word && opP.plain && BINARY.has(opP.text)))) {
        k++;
        const op = opP.op || opP.text;
        const rp = parts[k++];
        if (!rp) throw new ShellError("[[: syntax error");
        if (op === "==" || op === "=" || op === "!=") {
          const pat = await this.expandPattern(rp.word, io);
          const hit = new RegExp("^(?:" + patternSource(pat) + ")$").test(left);
          return op === "!=" ? !hit : hit;
        }
        if (op === "=~") {
          const re = rp.word.map(x => (x.k === "lit" ? (x.q ? x.v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : x.v) : "")).join("");
          const expanded = rp.word.some(x => x.k !== "lit") ? await this.expandString(rp.word, io) : re;
          let m;
          try { m = new RegExp(expanded).exec(left); } catch { return false; }
          this.setVar("BASH_REMATCH", m ? [...m].map(x => x ?? "") : []);
          return !!m;
        }
        return binaryTest(op, left, await word(rp), this);
      }
      return left !== "";
    };
    const v = await or();
    if (k < parts.length) throw new ShellError("[[: syntax error");
    return v;
  }
}

// {a,b,c} and {1..10} {a..e} {01..10..2} in the unquoted text of a word
function braceExpand(word) {
  for (let pi = 0; pi < word.length; pi++) {
    const part = word[pi];
    if (part.k !== "lit" || part.q || !part.v.includes("{")) continue;
    const r = braceOnce(part.v);
    if (!r) continue;
    const out = [];
    for (const v of r) out.push(...braceExpand([...word.slice(0, pi), { ...part, v }, ...word.slice(pi + 1)]));
    return out;
  }
  return [word];
}
function braceOnce(t) {
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== "{" || (i > 0 && t[i - 1] === "$")) continue;
    // the matching }
    let depth = 0, j = i, commas = [];
    for (; j < t.length; j++) {
      if (t[j] === "{") depth++;
      else if (t[j] === "}") { if (--depth === 0) break; }
      else if (t[j] === "," && depth === 1) commas.push(j);
    }
    if (j >= t.length) return null;
    const pre = t.slice(0, i), inner = t.slice(i + 1, j), post = t.slice(j + 1);
    if (commas.length) {
      const alts = [];
      let from = i + 1;
      for (const c of [...commas, j]) { alts.push(t.slice(from, c)); from = c + 1; }
      return alts.map(a => pre + a + post);
    }
    const m = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])(?:\.\.(-?\d+))?$/.exec(inner);
    if (m) {
      const step = Math.abs(Number(m[3] || 1)) || 1;
      const num = /\d/.test(m[1]) && /\d/.test(m[2]);
      const a = num ? Number(m[1]) : m[1].charCodeAt(0), b = num ? Number(m[2]) : m[2].charCodeAt(0);
      const width = num && (/^-?0\d/.test(m[1]) || /^-?0\d/.test(m[2])) ? Math.max(m[1].length, m[2].length) : 0;
      const out = [];
      for (let v = a; a <= b ? v <= b : v >= b; v += a <= b ? step : -step) {
        const s = num ? (width ? (v < 0 ? "-" + String(-v).padStart(width - 1, "0") : String(v).padStart(width, "0")) : String(v)) : String.fromCharCode(v);
        out.push(pre + s + post);
        if (out.length > 100000) break;
      }
      return out;
    }
  }
  return null;
}

const BINARY = new Set(["==", "=", "!=", "=~", "<", ">", "-eq", "-ne", "-lt", "-le", "-gt", "-ge", "-nt", "-ot", "-ef"]);
const isBinary2 = (p) => p.op === "<" || p.op === ">" || (p.word && p.plain && BINARY.has(p.text));
const esc = (s) => s.replace(/[\]\\^-]/g, "\\$&");
const isBinary = (d) => d.length >= 4 && ((d[0] === 0 && d[1] === 0x61 && d[2] === 0x73 && d[3] === 0x6d) || (d[0] === 0xca && d[1] === 0xfe)) || d.subarray(0, 512).includes(0);
export function shellQuote(s) {
  if (s === "") return "''";
  if (/^[\w@%+=:,./-]+$/.test(s)) return s;
  return "'" + s.replace(/'/g, "'\\''") + "'";
}
// /dev files in redirections
function devFile(name, io, tty) {
  switch (name) {
    case "/dev/null": return { src: nullSource(), sink: nullSink() };
    case "/dev/stdin": return { src: io[0], sink: null };
    case "/dev/stdout": return { src: null, sink: io[1] };
    case "/dev/stderr": return { src: null, sink: io[2] };
    case "/dev/tty": return { src: tty?.in, sink: tty?.out };
  }
  const m = /^\/dev\/fd\/(\d+)$/.exec(name);
  if (m) return { src: io[+m[1]], sink: io[+m[1]] };
  return undefined;
}

// ---------- test ----------
function unaryTest(op, a, sh) {
  const fs = sh.sys.fs, p = () => fs.abs(a, sh.cwd);
  switch (op) {
    case "-n": return a !== "";
    case "-z": return a === "";
    case "-e": case "-a": return a !== "" && (fs.isFile(p()) || fs.isDir(p()) || /^\/dev\/(null|tty|stdin|stdout|stderr)$/.test(a));
    case "-f": return a !== "" && fs.isFile(p());
    case "-d": return a !== "" && fs.isDir(p());
    case "-s": return a !== "" && fs.isFile(p()) && fs.size(p()) > 0;
    case "-w": return a !== "" && (fs.isFile(p()) || fs.isDir(p())) && (!fs.mode || (fs.mode(p()) & 0o222) !== 0);
    case "-x": return a !== "" && (fs.isDir(p()) || (fs.isFile(p()) && fs.executable(p())));
    case "-r": return a !== "" && (fs.isFile(p()) || fs.isDir(p())) && (!fs.mode || (fs.mode(p()) & 0o444) !== 0);
    case "-L": case "-h": case "-p": case "-S": case "-b": case "-c": case "-g": case "-u": case "-k": return a === "/dev/null" && op === "-c";
    case "-t": return sh.sys.isatty?.(+a) ?? false;
    case "-v": return sh.getVar(a) !== undefined;
    case "-o": return !!sh.opts[a];
  }
  throw new ShellError(`${op}: unary operator expected`);
}
function binaryTest(op, a, b, sh) {
  const num = (x) => {
    const t = x.trim();
    if (!/^[+-]?\d+$/.test(t)) throw new ShellError(`${x}: integer expression expected`);
    return Number(t);
  };
  const fs = sh.sys.fs;
  switch (op) {
    case "=": case "==": return a === b;
    case "!=": return a !== b;
    case "<": return a < b;
    case ">": return a > b;
    case "-eq": return num(a) === num(b);
    case "-ne": return num(a) !== num(b);
    case "-lt": return num(a) < num(b);
    case "-le": return num(a) <= num(b);
    case "-gt": return num(a) > num(b);
    case "-ge": return num(a) >= num(b);
    case "-nt": return (fs.mtime(fs.abs(a, sh.cwd)) ?? -1) > (fs.mtime(fs.abs(b, sh.cwd)) ?? -1);
    case "-ot": return (fs.mtime(fs.abs(a, sh.cwd)) ?? Infinity) < (fs.mtime(fs.abs(b, sh.cwd)) ?? -1);
    case "-ef": return fs.abs(a, sh.cwd) === fs.abs(b, sh.cwd);
  }
  throw new ShellError(`${op}: binary operator expected`);
}
// test / [ (POSIX rules for 0-4 arguments, then -a -o ! ( ) )
function testArgs(args, sh) {
  const n = args.length;
  if (n === 0) return false;
  if (n === 1) return args[0] !== "";
  if (n === 2) {
    if (args[0] === "!") return args[1] === "";
    return unaryTest(args[0], args[1], sh);
  }
  if (n === 3) {
    if (BINARY.has(args[1]) || args[1] === "-a" || args[1] === "-o") {
      if (args[1] === "-a") return args[0] !== "" && args[2] !== "";
      if (args[1] === "-o") return args[0] !== "" || args[2] !== "";
      return binaryTest(args[1], args[0], args[2], sh);
    }
    if (args[0] === "!") return !testArgs(args.slice(1), sh);
    if (args[0] === "(" && args[2] === ")") return args[1] !== "";
  }
  if (n === 4 && args[0] === "!") return !testArgs(args.slice(1), sh);
  // general: -o lowest, then -a, then !, then ( )
  let k = 0;
  const or = () => { let v = and(); while (args[k] === "-o") { k++; const r = and(); v = v || r; } return v; };
  const and = () => { let v = not(); while (args[k] === "-a") { k++; const r = not(); v = v && r; } return v; };
  const not = () => { if (args[k] === "!") { k++; return !not(); } return prim(); };
  const prim = () => {
    if (args[k] === "(") { k++; const v = or(); if (args[k] !== ")") throw new ShellError("test: `)' expected"); k++; return v; }
    if (/^-[a-zA-Z]$/.test(args[k]) && k + 1 < n && !BINARY.has(args[k + 1])) { const op = args[k++]; return unaryTest(op, args[k++], sh); }
    const a = args[k++];
    if (k < n && BINARY.has(args[k])) { const op = args[k++]; return binaryTest(op, a, args[k++], sh); }
    return a !== "" && a !== undefined;
  };
  const v = or();
  if (k < n) throw new ShellError("test: too many arguments");
  return v;
}

// ---------- arithmetic ----------
// $(( )), (( )), let, array indexes: C integer expressions with shell variables
export function arith(text, sh) {
  const s = text;
  let i = 0;
  const ws = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const varValue = (name, sub) => {
    const v = sub !== null ? sh.element(name, String(sub)) : sh.get(name);
    if (v === undefined || v === "") { if (sh.opts.u && v === undefined) throw new ShellError(`${name}: unbound variable`); return 0; }
    if (/^\s*[+-]?\d+\s*$/.test(v)) return Number(v);
    if (/^\s*0x[0-9a-f]+\s*$/i.test(v)) return parseInt(v, 16);
    // a name in a variable: evaluated again (as bash does)
    if (sh._arithDepth > 50) throw new ShellError("expression recursion level exceeded");
    sh._arithDepth = (sh._arithDepth || 0) + 1;
    try { return arith(v, sh); } finally { sh._arithDepth--; }
  };
  const setValue = (ref, v) => {
    if (ref.sub !== null) sh.assign({ name: ref.name, sub: String(ref.sub) }, String(v));
    else sh.setVar(ref.name, String(v));
    return v;
  };
  const fail = (msg) => { throw new ShellError(`${text.trim()}: ${msg || "syntax error in expression"} (error token is "${s.slice(i).trim()}")`); };

  // returns {value} or {ref, value} for lvalues
  function primary() {
    ws();
    const c = s[i];
    if (c === "(") { i++; const v = comma(); ws(); if (s[i] !== ")") fail("missing `)'"); i++; return { value: v }; }
    let m = /^(0[xX][0-9a-fA-F]+|\d+#[0-9a-zA-Z@_]+|0[0-7]*|[1-9]\d*)/.exec(s.slice(i));
    if (m) {
      i += m[0].length;
      const t = m[0];
      let v;
      if (/^0[xX]/.test(t)) v = parseInt(t, 16);
      else if (t.includes("#")) { const [b, d] = t.split("#"); v = parseInt(d, +b); }
      else if (t.length > 1 && t[0] === "0") v = parseInt(t, 8);
      else v = Number(t);
      if (Number.isNaN(v)) fail("value too great for base");
      return { value: v };
    }
    m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
    if (m) {
      i += m[0].length;
      let sub = null;
      ws();
      if (s[i] === "[") { i++; sub = comma(); ws(); if (s[i] !== "]") fail("missing `]'"); i++; }
      const ref = { name: m[0], sub };
      return { ref, get value() { return varValue(ref.name, ref.sub); } };
    }
    if (c === undefined) fail("operand expected");
    fail();
  }
  function postfix() {
    const p = primary();
    ws();
    if (p.ref && (s.startsWith("++", i) || s.startsWith("--", i))) {
      const up = s[i] === "+"; i += 2;
      const v = p.value;
      setValue(p.ref, v + (up ? 1 : -1));
      return { value: v };
    }
    return p;
  }
  function unary() {
    ws();
    if (s.startsWith("++", i) || s.startsWith("--", i)) {
      const up = s[i] === "+"; i += 2;
      const p = unary();
      if (!p.ref) fail("assignment requires a variable");
      return { value: setValue(p.ref, p.value + (up ? 1 : -1)) };
    }
    const c = s[i];
    if (c === "!" && s[i + 1] !== "=") { i++; return { value: unary().value ? 0 : 1 }; }
    if (c === "~") { i++; return { value: ~unary().value }; }
    if (c === "-") { i++; return { value: -unary().value }; }
    if (c === "+") { i++; return { value: +unary().value }; }
    return postfix();
  }
  function power() {
    const b = unary();
    ws();
    if (s.startsWith("**", i)) {
      i += 2;
      const e = power().value;
      if (e < 0) fail("exponent less than 0");
      return { value: Math.trunc(b.value ** e) };
    }
    return b;
  }
  const levels = [
    [["*", (a, b) => a * b], ["/", (a, b) => { if (b === 0) fail("division by 0"); return Math.trunc(a / b); }], ["%", (a, b) => { if (b === 0) fail("division by 0"); return a % b; }]],
    [["+", (a, b) => a + b], ["-", (a, b) => a - b]],
    [["<<", (a, b) => a << b], [">>", (a, b) => a >> b]],
    [["<=", (a, b) => +(a <= b)], [">=", (a, b) => +(a >= b)], ["<", (a, b) => +(a < b)], [">", (a, b) => +(a > b)]],
    [["==", (a, b) => +(a === b)], ["!=", (a, b) => +(a !== b)]],
    [["&", (a, b) => a & b]],
    [["^", (a, b) => a ^ b]],
    [["|", (a, b) => a | b]],
  ];
  function binary(level) {
    if (level < 0) return power();
    let left = binary(level - 1);
    for (;;) {
      ws();
      const hit = levels[level].find(([op]) => opAt(op));
      if (!hit) return left;
      i += hit[0].length;
      const right = binary(level - 1);
      left = { value: hit[1](left.value, right.value) };
    }
  }
  // op at i, and not the start of a longer operator (<= <<= && *= ** ...)
  function opAt(op) {
    if (!s.startsWith(op, i)) return false;
    const after = s[i + op.length], two = s.slice(i, i + 2);
    if (op.length === 1 && ["&&", "||", "<<", ">>", "**"].includes(two)) return false;
    if (op.length === 1 && "<>".includes(op) && after === "=") return false;
    if (!["<=", ">=", "==", "!="].includes(op) && after === "=") return false;
    return true;
  }
  function logicAnd() {
    let left = binary(levels.length - 1);
    for (;;) { ws(); if (!s.startsWith("&&", i)) return left; i += 2; const r = binary(levels.length - 1); left = { value: +(!!left.value && !!r.value) }; }
  }
  function logicOr() {
    let left = logicAnd();
    for (;;) { ws(); if (!s.startsWith("||", i)) return left; i += 2; const r = logicAnd(); left = { value: +(!!left.value || !!r.value) }; }
  }
  function ternary() {
    const c = logicOr();
    ws();
    if (s[i] === "?") {
      i++;
      const a = assignment(); ws();
      if (s[i] !== ":") fail("`:' expected");
      i++;
      const b = assignment();
      return { value: c.value ? a.value : b.value };
    }
    return c;
  }
  function assignment() {
    ws();
    const save = i;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)/.exec(s.slice(i));
    if (m) {
      i += m[0].length;
      let sub = null;
      ws();
      if (s[i] === "[") { i++; sub = comma(); ws(); if (s[i] !== "]") fail("missing `]'"); i++; }
      ws();
      const op = /^(<<=|>>=|\*\*=|[+\-*/%&^|]=|=(?!=))/.exec(s.slice(i));
      if (op) {
        i += op[0].length;
        const v = assignment().value;
        const ref = { name: m[0], sub };
        if (op[0] === "=") return { value: setValue(ref, v) };
        const cur = varValue(ref.name, ref.sub);
        const f = { "+=": (a, b) => a + b, "-=": (a, b) => a - b, "*=": (a, b) => a * b, "/=": (a, b) => { if (b === 0) fail("division by 0"); return Math.trunc(a / b); }, "%=": (a, b) => { if (b === 0) fail("division by 0"); return a % b; }, "<<=": (a, b) => a << b, ">>=": (a, b) => a >> b, "&=": (a, b) => a & b, "^=": (a, b) => a ^ b, "|=": (a, b) => a | b, "**=": (a, b) => a ** b }[op[0]];
        return { value: setValue(ref, f(cur, v)) };
      }
      i = save;
    }
    return ternary();
  }
  function comma() {
    let v = assignment();
    for (;;) { ws(); if (s[i] !== ",") return v.value; i++; v = assignment(); }
  }
  ws();
  if (i >= s.length) return 0;
  const v = comma();
  ws();
  if (i < s.length) fail();
  return Number.isFinite(v) ? v : 0;
}

// ---------- printf ----------
export function printfFormat(fmt, args) {
  let out = "", k = 0, guard = 0;
  const next = () => (k < args.length ? args[k++] : undefined);
  const num = (x) => {
    if (x === undefined || x === "") return 0;
    if (/^['"]/.test(x)) return x.codePointAt(1) ?? 0;
    const t = x.trim();
    if (/^[+-]?0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
    if (/^[+-]?0[0-7]+$/.test(t)) return parseInt(t, 8);
    const n = Number(t);
    if (Number.isNaN(n)) { printfFormat.error = `printf: ${x}: invalid number`; return 0; }
    return n;
  };
  do {
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (c === "\\") { const r = escapeAt(fmt, i); out += r.text; i = r.end - 1; continue; }
      if (c !== "%") { out += c; continue; }
      if (fmt[i + 1] === "%") { out += "%"; i++; continue; }
      const m = /^%([-+ #0]*)(\*|\d+)?(?:\.(\*|\d*))?([diouxXfFeEgGcsbq])/.exec(fmt.slice(i));
      if (!m) { out += c; continue; }
      i += m[0].length - 1;
      const flags = m[1];
      const width = m[2] === "*" ? Math.trunc(num(next())) : m[2] ? +m[2] : 0;
      const prec = m[3] === undefined ? null : m[3] === "*" ? Math.trunc(num(next())) : +(m[3] || 0);
      const conv = m[4];
      const arg = next();
      let s;
      switch (conv) {
        case "d": case "i": { const n = Math.trunc(num(arg)); s = String(Math.abs(n)); if (prec !== null) s = s.padStart(prec, "0"); s = (n < 0 ? "-" : flags.includes("+") ? "+" : flags.includes(" ") ? " " : "") + s; break; }
        case "u": s = String(Math.abs(Math.trunc(num(arg)))); break;
        case "o": s = (flags.includes("#") ? "0" : "") + Math.trunc(num(arg)).toString(8); break;
        case "x": s = (flags.includes("#") ? "0x" : "") + (Math.trunc(num(arg)) >>> 0).toString(16); break;
        case "X": s = (flags.includes("#") ? "0X" : "") + (Math.trunc(num(arg)) >>> 0).toString(16).toUpperCase(); break;
        case "f": case "F": { const n = num(arg); s = n.toFixed(prec ?? 6); if (n >= 0 && flags.includes("+")) s = "+" + s; break; }
        case "e": case "E": { s = num(arg).toExponential(prec ?? 6).replace(/e([+-])(\d)$/, "e$10$2"); if (conv === "E") s = s.toUpperCase(); break; }
        case "g": case "G": { const n = num(arg); s = n === 0 ? "0" : String(Number(n.toPrecision(prec || 6))); if (conv === "G") s = s.toUpperCase(); break; }
        case "c": s = (arg ?? "").slice(0, 1); break;
        case "s": s = arg ?? ""; if (prec !== null) s = [...s].slice(0, prec).join(""); break;
        case "b": { let t = "", a = arg ?? ""; for (let j = 0; j < a.length; j++) { if (a[j] === "\\") { if (a[j + 1] === "c") { out += t; return out; } const r = escapeAt(a, j, true); t += r.text; j = r.end - 1; } else t += a[j]; } s = t; break; }
        case "q": s = shellQuote(arg ?? ""); break;
      }
      const len = [...s].length;
      if (len < width) {
        if (flags.includes("-")) s += " ".repeat(width - len);
        else if (flags.includes("0") && /[diouxXfFeEgG]/.test(conv) && (prec === null || /[fFeEgG]/.test(conv))) { const sign = /^[+-]/.test(s) ? s[0] : ""; s = sign + s.slice(sign.length).padStart(width - sign.length, "0"); }
        else s = " ".repeat(width - len) + s;
      }
      out += s;
    }
    guard++;
  } while (k < args.length && k > 0 && guard < 10000);
  return out;
}
function escapeAt(s, i, echo = false) {
  const d = s[i + 1];
  const map = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", f: "\f", v: "\v", "\\": "\\", '"': '"', "'": "'" };
  if (d in map) return { text: map[d], end: i + 2 };
  let m;
  const rest = s.slice(i + 1);
  if (echo && (m = /^0([0-7]{0,3})/.exec(rest))) return { text: String.fromCharCode(parseInt(m[1] || "0", 8)), end: i + 1 + m[0].length };
  if ((m = /^[0-7]{1,3}/.exec(rest))) return { text: String.fromCharCode(parseInt(m[0], 8)), end: i + 1 + m[0].length };
  if ((m = /^x([0-9a-fA-F]{1,2})/.exec(rest))) return { text: String.fromCharCode(parseInt(m[1], 16)), end: i + 1 + m[0].length };
  if ((m = /^u([0-9a-fA-F]{1,4})/.exec(rest))) return { text: String.fromCodePoint(parseInt(m[1], 16)), end: i + 1 + m[0].length };
  return { text: "\\" + (d ?? ""), end: i + (d === undefined ? 1 : 2) };
}

// ---------- builtins ----------
// each: async function (args, io, name) -> status, with this = the shell
const BUILTINS = {
  ":": async () => 0,
  true: async () => 0,
  false: async () => 1,
  async echo(args, io) {
    let i = 0, nl = true, esc = false;
    while (i < args.length && /^-[neE]+$/.test(args[i])) {
      for (const f of args[i].slice(1)) { if (f === "n") nl = false; else if (f === "e") esc = true; else esc = false; }
      i++;
    }
    let text = args.slice(i).join(" ");
    if (esc) {
      let t = "";
      for (let j = 0; j < text.length; j++) {
        if (text[j] !== "\\") { t += text[j]; continue; }
        if (text[j + 1] === "c") { await this.out(io, t); return 0; }
        const r = escapeAt(text, j, true); t += r.text; j = r.end - 1;
      }
      text = t;
    }
    await this.out(io, text + (nl ? "\n" : ""));
    return 0;
  },
  async printf(args, io) {
    let i = 0, varName = null;
    if (args[0] === "-v") { varName = args[1]; i = 2; }
    if (args[i] === "--") i++;
    if (i >= args.length) { await this.err(io, "printf: usage: printf [-v var] format [arguments]\n"); return 2; }
    printfFormat.error = null;
    const s = printfFormat(args[i], args.slice(i + 1));
    if (varName) this.setVar(varName, s); else await this.out(io, s);
    if (printfFormat.error) { await this.err(io, printfFormat.error + "\n"); return 1; }
    return 0;
  },
  async cd(args, io) {
    let to = args.filter(a => a !== "-L" && a !== "-P")[0];
    if (to === undefined) to = this.get("HOME") ?? "/";
    if (to === "-") { to = this.get("OLDPWD") ?? this.cwd; await this.out(io, to + "\n"); }
    const a = this.sys.fs.abs(to, this.cwd);
    if (!this.sys.fs.isDir(a)) { await this.err(io, `cd: ${to}: ${this.sys.fs.isFile(a) ? this.sys.t("term_not_dir") : this.sys.t("term_no_file")}\n`); return 1; }
    this.setVar("OLDPWD", this.cwd);
    this.cwd = a;
    this.setVar("PWD", a);
    return 0;
  },
  async pwd(args, io) { await this.out(io, this.cwd + "\n"); return 0; },
  async export(args, io) {
    const flags = args.filter(a => /^-[pfn]+$/.test(a)).join("");
    const names = args.filter(a => !/^-[pfn]+$/.test(a));
    if (!names.length) {
      for (const [k, v] of [...this.vars].sort()) if (v.exported) await this.out(io, `declare -x ${k}="${Array.isArray(v.value) ? v.value[0] : v.value}"\n`);
      return 0;
    }
    for (const a of names) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=([\s\S]*))?$/.exec(a);
      if (!m) { await this.err(io, `export: \`${a}': not a valid identifier\n`); return 1; }
      if (m[2] !== undefined) this.setVar(m[1], m[2], { exported: !flags.includes("n") });
      else if (this.getVar(m[1]) !== undefined) this.setVar(m[1], this.getVar(m[1]), { exported: !flags.includes("n") });
      else this.setVar(m[1], "", { exported: true });
    }
    return 0;
  },
  async readonly(args, io) {
    for (const a of args.filter(x => !x.startsWith("-"))) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)(?:=([\s\S]*))?$/.exec(a);
      if (!m) { await this.err(io, `readonly: \`${a}': not a valid identifier\n`); return 1; }
      this.setVar(m[1], m[2] ?? this.getVar(m[1]) ?? "", { readonly: true });
    }
    return 0;
  },
  async unset(args, io) {
    let funcs = false;
    for (const a of args) {
      if (a === "-f") { funcs = true; continue; }
      if (a === "-v") { funcs = false; continue; }
      if (funcs) { this.funcs.delete(a); continue; }
      const m = /^([A-Za-z_]\w*)\[(.+)\]$/.exec(a);
      try {
        if (m) { const v = this.getVar(m[1]); if (Array.isArray(v)) { const arr = [...v]; delete arr[this.arith(m[2])]; this.setVar(m[1], arr); } }
        else if (this.getVar(a) !== undefined) this.unsetVar(a);
        else this.funcs.delete(a);
      } catch (e) { if (e instanceof ShellError) { await this.err(io, e.message + "\n"); return 1; } throw e; }
    }
    return 0;
  },
  async local(args, io) {
    if (!this.locals.length) { await this.err(io, "local: can only be used in a function\n"); return 1; }
    return declare.call(this, args, io, true);
  },
  async declare(args, io) { return declare.call(this, args, io, this.locals.length > 0); },
  async typeset(args, io) { return declare.call(this, args, io, this.locals.length > 0); },
  async set(args, io) {
    if (!args.length) {
      const all = new Map(this.vars);
      for (const s of this.locals) for (const [k, v] of s) all.set(k, v);
      for (const [k, v] of [...all].sort(([a], [b]) => (a < b ? -1 : 1))) await this.out(io, `${k}=${Array.isArray(v.value) ? "(" + v.value.map(shellQuote).join(" ") + ")" : shellQuote(v.value)}\n`);
      return 0;
    }
    let i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === "--") { i++; this.positional = args.slice(i); return 0; }
      if (a === "-o" || a === "+o") {
        const name = args[++i];
        if (name === undefined) { for (const [k, v] of Object.entries({ errexit: this.opts.e, nounset: this.opts.u, xtrace: this.opts.x, noglob: this.opts.f, noclobber: this.opts.C, pipefail: this.opts.pipefail })) await this.out(io, `${k.padEnd(15)}${v ? "on" : "off"}\n`); continue; }
        const key = { errexit: "e", nounset: "u", xtrace: "x", noglob: "f", noclobber: "C", pipefail: "pipefail" }[name];
        if (!key) { await this.err(io, `set: ${name}: invalid option name\n`); return 1; }
        this.opts[key] = a === "-o";
        continue;
      }
      if (/^[-+][euxfCvhmbB]+$/.test(a)) { for (const f of a.slice(1)) if (f in this.opts) this.opts[f] = a[0] === "-"; continue; }
      break;
    }
    if (i < args.length) this.positional = args.slice(i);
    return 0;
  },
  async shift(args, io) {
    const n = args.length ? this.arith(args[0]) : 1;
    if (n > this.positional.length || n < 0) { if (args.length) await this.err(io, `shift: ${args[0]}: shift count out of range\n`); return 1; }
    this.positional = this.positional.slice(n);
    return 0;
  },
  async return(args) {
    if (!this.locals.length && this.funcDepth === 0 && !this.sourcing) throw new ShellError("return: can only `return' from a function or sourced script");
    throw new ReturnSignal(args.length ? (this.arith(args[0]) & 255) : this.status);
  },
  async break(args) { if (!this.loopDepth) return 0; throw new LoopSignal(Math.min(args.length ? this.arith(args[0]) : 1, this.loopDepth), false); },
  async continue(args) { if (!this.loopDepth) return 0; throw new LoopSignal(Math.min(args.length ? this.arith(args[0]) : 1, this.loopDepth), true); },
  async exit(args, io) {
    let code = this.status;
    if (args.length) {
      if (!/^[+-]?\d+$/.test(args[0])) { await this.err(io, `exit: ${args[0]}: numeric argument required\n`); code = 2; }
      else code = Number(args[0]) & 255;
    }
    throw new ExitSignal(code);
  },
  async eval(args, io) {
    const text = args.join(" ");
    if (!text.trim()) return 0;
    try { return await this.run(text, io); }
    catch (e) { if (e instanceof ParseError) { await this.err(io, `eval: ${e.message}\n`); return 2; } throw e; }
  },
  async source(args, io, name) {
    if (!args.length) { await this.err(io, `${name}: filename argument required\n`); return 2; }
    const a = this.sys.fs.abs(args[0], this.cwd), d = this.sys.fs.read(a);
    if (!d) { await this.err(io, `${name}: ${args[0]}: ${this.sys.t("term_no_file")}\n`); return 1; }
    const saved = this.positional;
    if (args.length > 1) this.positional = args.slice(1);
    const wasSourcing = this.sourcing;
    this.sourcing = true;
    try { return await this.run(dec.decode(d), io); }
    catch (e) {
      if (e instanceof ReturnSignal) return e.code;
      if (e instanceof ParseError) { await this.err(io, `${args[0]}: ${e.message}\n`); return 2; }
      throw e;
    } finally { this.sourcing = wasSourcing; if (args.length > 1) this.positional = saved; }
  },
  async exec(args, io) {
    if (!args.length) return 0;
    const code = await this.external(args, io, this.exportedEnv());
    throw new ExitSignal(code);
  },
  async test(args, io) {
    try { return testArgs(args, this) ? 0 : 1; }
    catch (e) { if (e instanceof ShellError) { await this.err(io, `test: ${e.message}\n`); return 2; } throw e; }
  },
  async "["(args, io) {
    if (args[args.length - 1] !== "]") { await this.err(io, "[: missing `]'\n"); return 2; }
    try { return testArgs(args.slice(0, -1), this) ? 0 : 1; }
    catch (e) { if (e instanceof ShellError) { await this.err(io, `[: ${e.message}\n`); return 2; } throw e; }
  },
  async let(args, io) {
    if (!args.length) { await this.err(io, "let: expression expected\n"); return 1; }
    let v = 0;
    for (const a of args) v = this.arith(a);
    return v !== 0 ? 0 : 1;
  },
  async read(args, io) {
    let raw = false, prompt = null, arr = null, n = null, delim = "\n", fd = 0, silent = false, timeout = null;
    const names = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "--") { names.push(...args.slice(i + 1)); break; }
      if (/^-[rsa-z]/.test(a) && a.length > 1 && names.length === 0) {
        for (let j = 1; j < a.length; j++) {
          const f = a[j];
          const val = () => (j + 1 < a.length ? a.slice(j + 1) : args[++i]);
          if (f === "r") raw = true;
          else if (f === "s") silent = true;
          else if (f === "p") { prompt = val(); break; }
          else if (f === "a") { arr = val(); break; }
          else if (f === "n" || f === "N") { n = Number(val()); break; }
          else if (f === "d") { delim = val() || "\0"; break; }
          else if (f === "u") { fd = Number(val()); break; }
          else if (f === "t") { timeout = Number(val()); break; }
          else if (f === "e") continue;
          else { await this.err(io, `read: -${f}: invalid option\n`); return 2; }
        }
        continue;
      }
      names.push(a);
    }
    void silent; void timeout;
    const src = io[fd];
    if (!src || !src.read) { await this.err(io, `read: ${fd}: invalid file descriptor\n`); return 1; }
    if (prompt !== null && src.tty) await this.err(io, prompt);
    let line, ended;
    if (n !== null) { line = await readChars(src, n); ended = line.length > 0; if (!line && n > 0) return 1; }
    else {
      const r = await readLine(src, delim.charCodeAt(0));
      if (r === null) { for (const nm of names.length ? names : ["REPLY"]) this.setVar(nm, ""); return 1; }
      line = r.text; ended = r.ended;
    }
    if (!raw) line = line.replace(/\\(.)/g, "$1").replace(/\\$/, "");
    const ifs = this.get("IFS") ?? " \t\n";
    if (arr) {
      const fields = splitIfs(line, ifs, Infinity);
      this.setVar(arr, fields);
      return ended ? 0 : 1;
    }
    if (!names.length) { this.setVar("REPLY", line); return ended ? 0 : 1; }
    const fields = splitIfs(line, ifs, names.length);
    names.forEach((nm, i) => this.setVar(nm, fields[i] ?? ""));
    return ended ? 0 : 1;
  },
  async getopts(args, io) {
    const [spec, name, ...rest] = args;
    if (!spec || !name) { await this.err(io, "getopts: usage: getopts optstring name [arg ...]\n"); return 2; }
    const list = rest.length ? rest : this.positional;
    const st = this.getoptsState;
    const ind = Number(this.get("OPTIND") || 1);
    if (ind !== st.ind) { st.ind = ind; st.sub = 0; }
    const silent = spec[0] === ":";
    const opts = silent ? spec.slice(1) : spec;
    const done = () => { this.setVar("OPTIND", String(st.ind)); this.setVar(name, "?"); return 1; };
    let arg = list[st.ind - 1];
    if (arg === undefined || !/^-./.test(arg)) return done();
    if (arg === "--") { st.ind++; return done(); }
    const c = arg[1 + st.sub];
    st.sub++;
    const next = () => { if (1 + st.sub >= arg.length) { st.ind++; st.sub = 0; } };
    const k = opts.indexOf(c);
    if (k < 0 || c === ":") {
      next();
      this.setVar("OPTIND", String(st.ind));
      this.setVar(name, "?");
      if (silent) this.setVar("OPTARG", c);
      else { this.unsetVarQuiet("OPTARG"); await this.err(io, `${this.name}: illegal option -- ${c}\n`); }
      return 0;
    }
    if (opts[k + 1] === ":") {
      let val;
      if (1 + st.sub < arg.length) val = arg.slice(1 + st.sub);
      else { st.ind++; val = list[st.ind - 1]; }
      st.ind++; st.sub = 0;
      if (val === undefined) {
        this.setVar("OPTIND", String(st.ind));
        if (silent) { this.setVar(name, ":"); this.setVar("OPTARG", c); }
        else { this.setVar(name, "?"); await this.err(io, `${this.name}: option requires an argument -- ${c}\n`); }
        return 0;
      }
      this.setVar("OPTARG", val);
    } else { next(); this.unsetVarQuiet("OPTARG"); }
    this.setVar("OPTIND", String(st.ind));
    this.setVar(name, c);
    return 0;
  },
  async trap(args, io) {
    if (!args.length || args[0] === "-p") {
      for (const [k, v] of this.traps) await this.out(io, `trap -- ${shellQuote(v)} ${k}\n`);
      return 0;
    }
    if (args[0] === "-l") return BUILTINS.kill.call(this, ["-l"], io);
    let action = args[0], sigs = args.slice(1);
    if (/^\d+$/.test(action) || (sigs.length === 0)) { sigs = args; action = "-"; }
    for (const s of sigs) {
      const name = normSig(s);
      if (!name) { await this.err(io, `trap: ${s}: invalid signal specification\n`); return 1; }
      if (action === "-") this.traps.delete(name); else this.traps.set(name, action);
      this.trapIo ||= io;
      this.sys.jobs?.trapChanged?.(this, name, action);
    }
    return 0;
  },
  async type(args, io, name) {
    let code = 0;
    const quiet = args.includes("-t") || args.includes("-P");
    for (const a of args.filter(x => !x.startsWith("-"))) {
      const kind = this.aliases.has(a) ? "alias" : this.funcs.has(a) ? "function" : BUILTINS[a] ? "builtin" : this.sys.has?.(a) ? "file" : null;
      if (!kind) { if (name !== "which") await this.err(io, `${name}: ${a}: not found\n`); code = 1; continue; }
      if (name === "which" || args.includes("-P")) { if (kind === "file") await this.out(io, this.sys.pathOf(a) + "\n"); else if (name === "which") code = 1; continue; }
      if (quiet) { await this.out(io, kind + "\n"); continue; }
      const text = kind === "alias" ? `${a} is aliased to \`${this.aliases.get(a)}'` : kind === "function" ? `${a} is a function` : kind === "builtin" ? `${a} is a shell builtin` : `${a} is ${this.sys.pathOf(a)}`;
      await this.out(io, text + "\n");
    }
    return code;
  },
  async which(args, io) { return BUILTINS.type.call(this, args, io, "which"); },
  async command(args, io) {
    if (args[0] === "-v" || args[0] === "-V") {
      let code = 0;
      for (const a of args.slice(1)) {
        if (this.funcs.has(a) || BUILTINS[a] || this.aliases.has(a)) await this.out(io, a + "\n");
        else if (this.sys.has?.(a)) await this.out(io, this.sys.pathOf(a) + "\n");
        else code = 1;
      }
      return code;
    }
    if (!args.length) return 0;
    if (BUILTINS[args[0]]) return BUILTINS[args[0]].call(this, args.slice(1), io, args[0]);
    return this.external(args, io, this.exportedEnv());
  },
  async builtin(args, io) {
    if (!BUILTINS[args[0]]) { await this.err(io, `builtin: ${args[0]}: not a shell builtin\n`); return 1; }
    return BUILTINS[args[0]].call(this, args.slice(1), io, args[0]);
  },
  async alias(args, io) {
    if (!args.length) { for (const [k, v] of this.aliases) await this.out(io, `alias ${k}=${shellQuote(v)}\n`); return 0; }
    let code = 0;
    for (const a of args) {
      const i = a.indexOf("=");
      if (i < 0) { if (this.aliases.has(a)) await this.out(io, `alias ${a}=${shellQuote(this.aliases.get(a))}\n`); else { await this.err(io, `alias: ${a}: not found\n`); code = 1; } continue; }
      this.aliases.set(a.slice(0, i), a.slice(i + 1));
    }
    return code;
  },
  async unalias(args) { if (args[0] === "-a") this.aliases.clear(); else for (const a of args) this.aliases.delete(a); return 0; },
  async sleep(args, io) {
    let total = 0;
    for (const a of args) {
      const m = /^(\d*\.?\d+)([smhd]?)$/.exec(a);
      if (!m) { await this.err(io, `sleep: invalid time interval '${a}'\n`); return 1; }
      total += Number(m[1]) * { "": 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2]];
    }
    if (!args.length) { await this.err(io, "sleep: missing operand\n"); return 1; }
    const until = Date.now() + total * 1000;
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, Math.min(100, until - Date.now())));
      await this.gate();
    }
    return 0;
  },
  async env(args, io) {
    const env = this.exportedEnv();
    let i = 0;
    if (args[0] === "-i") { for (const k of Object.keys(env)) delete env[k]; i++; }
    for (; i < args.length; i++) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(args[i]);
      if (!m) break;
      env[m[1]] = m[2];
    }
    if (i >= args.length) { await this.out(io, Object.entries(env).map(([k, v]) => `${k}=${v}\n`).join("")); return 0; }
    const argv = args.slice(i);
    if (BUILTINS[argv[0]] && argv[0] !== "env") return BUILTINS[argv[0]].call(this, argv.slice(1), io, argv[0]);
    return this.external(argv, io, env);
  },
  // sh / bash: a new shell: sh file [args], sh -c 'commands' [name args], or commands from the input
  async sh(args, io, name) {
    const opts = [];
    let i = 0, cmd = null;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === "-c") { cmd = args[++i] ?? ""; i++; break; }
      if (/^[-+][euxfv]+$/.test(a)) { opts.push(a); continue; }
      if (a === "--") { i++; break; }
      break;
    }
    const env = this.exportedEnv();
    let text, scriptName, rest;
    if (cmd !== null) { text = cmd; scriptName = args[i] ?? name; rest = args.slice(i + 1); }
    else if (i < args.length) {
      const a = this.sys.fs.abs(args[i], this.cwd), d = this.sys.fs.read(a);
      if (!d) { await this.err(io, `${name}: ${args[i]}: ${this.sys.t("term_no_file")}\n`); return 127; }
      text = dec.decode(d); scriptName = args[i]; rest = args.slice(i + 1);
    } else {
      if (io[0]?.tty) { await this.err(io, `${name}: ${this.sys.t("term_sh_file")}\n`); return 2; }
      text = dec.decode(await readAll(io[0])); scriptName = name; rest = [];
    }
    if (opts.length) text = `set ${opts.join(" ")}\n` + text;
    return this.script(text, scriptName, rest, io, env);
  },
  // xargs: the input's words as arguments of a command (WASI programs cannot start others, so the shell does)
  async xargs(args, io) {
    let n = Infinity, repl = null, zero = false, delim = null, trace = false, noEmpty = false, maxLines = null, i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === "-0" || a === "--null") zero = true;
      else if (a === "-t" || a === "--verbose") trace = true;
      else if (a === "-r" || a === "--no-run-if-empty") noEmpty = true;
      else if (a === "-n") n = Number(args[++i]);
      else if (/^-n\d+$/.test(a)) n = Number(a.slice(2));
      else if (a === "-L") maxLines = Number(args[++i]);
      else if (a === "-I" || a === "-i") { repl = a === "-i" ? "{}" : args[++i]; maxLines = 1; }
      else if (/^-I.+/.test(a)) { repl = a.slice(2); maxLines = 1; }
      else if (a === "-d") delim = args[++i]?.replace(/^\\n$/, "\n").replace(/^\\t$/, "\t");
      else if (a === "-P" || a === "-s" || a === "-E") i++;
      else if (a === "--") { i++; break; }
      else if (a.startsWith("-") && a.length > 1) { await this.err(io, `xargs: ${a}: ${this.sys.t("term_bad_option")}\n`); return 1; }
      else break;
    }
    const cmd = args.slice(i).length ? args.slice(i) : ["echo"];
    const text = dec.decode(await readAll(io[0]));
    // the items: by NUL, by the given delimiter, by lines (-I, -L), or words with quotes
    let items;
    if (zero) items = text.split("\0").filter(x => x !== "");
    else if (delim !== null) items = text.split(delim).filter((x, k, arr) => !(k === arr.length - 1 && x === "") );
    else if (maxLines !== null) items = text.split("\n").map(x => x.trim()).filter(Boolean);
    else {
      items = [];
      const re = /"([^"]*)"|'([^']*)'|\\(.)|(\S)|(\s+)/g;
      let cur = null, m;
      while ((m = re.exec(text))) {
        if (m[5] !== undefined) { if (cur !== null) items.push(cur); cur = null; continue; }
        cur = (cur ?? "") + (m[1] ?? m[2] ?? m[3] ?? m[4]);
      }
      if (cur !== null) items.push(cur);
    }
    if (!items.length && noEmpty) return 0;
    const per = repl !== null ? 1 : maxLines !== null ? maxLines : n;
    let code = 0;
    const batches = [];
    if (!items.length) batches.push([]);
    for (let k = 0; k < items.length; k += per === Infinity ? items.length : per) batches.push(items.slice(k, per === Infinity ? undefined : k + per));
    for (const b of batches) {
      const argv = repl !== null ? cmd.map(x => x.split(repl).join(b[0] ?? "")) : [...cmd, ...b];
      if (trace) await this.err(io, argv.map(shellQuote).join(" ") + "\n");
      const c = await this.execArgv(argv, { ...io, 0: nullSource() });
      if (c === 255) return 124;
      if (c !== 0) code = 123;
    }
    return code;
  },
  async chmod(args, io) {
    const fs = this.sys.fs;
    if (!fs.setMode) { await this.err(io, `chmod: ${this.sys.t("term_not_found")}\n`); return 1; }
    let recursive = false, i = 0;
    for (; i < args.length && /^-[Rvcf]+$/.test(args[i]); i++) if (args[i].includes("R")) recursive = true;
    const spec = args[i], files = args.slice(i + 1);
    if (!spec || !files.length) { await this.err(io, "chmod: missing operand\n"); return 1; }
    const apply = (mode, isDir) => {
      if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
      for (const part of spec.split(",")) {
        const m = /^([ugoa]*)([-+=])([rwxX]*)$/.exec(part);
        if (!m) return null;
        const who = m[1] || "a";
        let bits = 0;
        for (const c of m[3]) bits |= c === "r" ? 4 : c === "w" ? 2 : c === "x" || (c === "X" && (isDir || mode & 0o111)) ? 1 : 0;
        let mask = 0;
        for (const w of who === "a" ? "ugo" : who) mask |= { u: 0o700, g: 0o070, o: 0o007 }[w];
        const val = (bits << 6 | bits << 3 | bits) & mask;
        if (m[2] === "+") mode |= val; else if (m[2] === "-") mode &= ~val; else mode = (mode & ~mask) | val;
      }
      return mode;
    };
    let code = 0;
    const visit = async (a, shown) => {
      if (!fs.isFile(a) && !fs.isDir(a)) { await this.err(io, `chmod: cannot access '${shown}': ${this.sys.t("term_no_file")}\n`); code = 1; return; }
      const mode = apply(fs.mode(a), fs.isDir(a));
      if (mode === null) { await this.err(io, `chmod: invalid mode: '${spec}'\n`); code = 1; return; }
      fs.setMode(a, mode);
      if (recursive && fs.isDir(a)) for (const [name] of fs.list(a)) await visit(fs.abs(name, a), shown + "/" + name);
    };
    for (const f of files) await visit(fs.abs(f, this.cwd), f);
    return code;
  },
  async times(args, io) { const s = (Date.now() - this.started) / 1000; await this.out(io, `0m${s.toFixed(3)}s 0m0.000s\n0m0.000s 0m0.000s\n`); return 0; },
  async umask(args, io) { if (!args.length) await this.out(io, "0022\n"); return 0; },
  async help(args, io) { await this.out(io, this.sys.t("term_help") + "\n"); return 0; },
  async history(args, io) { return this.sys.history ? this.sys.history(args, io, this) : 0; },
  async clear(args, io) { await this.out(io, "\x1b[2J\x1b[3J\x1b[H"); return 0; },
  async true_() { return 0; },
};
delete BUILTINS.true_;
BUILTINS["."] = BUILTINS.source;
BUILTINS.bash = BUILTINS.sh;
for (const name of ["jobs", "fg", "bg", "wait", "kill", "disown", "ps", "open"]) {
  BUILTINS[name] = async function (args, io) {
    const f = this.sys.builtins?.[name];
    if (!f) return this.external([name, ...args], io, this.exportedEnv());
    return f(args, io, this);
  };
}
export const BUILTIN_NAMES = Object.keys(BUILTINS);

Shell.prototype.unsetVarQuiet = function (name) { try { this.unsetVar(name); } catch { /* readonly */ } };

async function declare(args, io, local) {
  const flags = new Set();
  const names = [];
  for (const a of args) {
    if (/^[-+][aAirxpgfFlut]+$/.test(a)) { for (const f of a.slice(1)) flags.add((a[0] === "+" ? "+" : "") + f); continue; }
    names.push(a);
  }
  if (flags.has("p") || !names.length) {
    for (const [k, v] of [...this.vars].sort()) await this.out(io, `declare ${v.exported ? "-x" : "--"} ${k}=${Array.isArray(v.value) ? "(" + v.value.map(shellQuote).join(" ") + ")" : shellQuote(v.value)}\n`);
    return 0;
  }
  if (flags.has("f")) { for (const n of names) if (!this.funcs.has(n)) return 1; return 0; }
  for (const a of names) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)(\+?=)?([\s\S]*)$/.exec(a);
    if (!m) { await this.err(io, `declare: \`${a}': not a valid identifier\n`); return 1; }
    const name = m[1];
    let value = m[2] ? m[3] : undefined;
    const opt = { local: local && !flags.has("g") };
    if (flags.has("x")) opt.exported = true;
    if (flags.has("+x")) opt.exported = false;
    if (flags.has("r")) opt.readonly = true;
    if (flags.has("i")) opt.integer = true;
    if (value !== undefined && /^\(.*\)$/s.test(value) && (flags.has("a") || true)) {
      const inner = value.slice(1, -1);
      const tree = parse("x=(" + inner + ")");
      const items = [];
      for (const w of tree.items[0].node.assigns[0].array) items.push(...await this.expand(w, io));
      this.setVar(name, items, opt);
      continue;
    }
    if (value === undefined) value = opt.local ? (flags.has("a") ? [] : "") : this.getVar(name) ?? (flags.has("a") ? [] : "");
    else if (m[2] === "+=") value = (this.get(name) ?? "") + value;
    if (opt.integer && typeof value === "string" && value !== "") value = String(this.arith(value));
    this.setVar(name, value, opt);
  }
  return 0;
}
function splitIfs(line, ifs, max) {
  const white = [...ifs].filter(c => " \t\n".includes(c)), other = [...ifs].filter(c => !" \t\n".includes(c));
  let s = line;
  if (white.length) s = s.replace(new RegExp(`^[${esc(white.join(""))}]+|[${esc(white.join(""))}]+$`, "g"), "");
  const fields = [];
  const re = new RegExp(`[${esc(white.join(""))}]*[${esc(other.join(""))}][${esc(white.join(""))}]*|[${esc(white.join(""))}]+`, "g");
  if (!white.length && !other.length) return [s];
  let last = 0, m;
  while ((m = re.exec(s)) && fields.length < max - 1) {
    if (m[0] === "") { re.lastIndex++; continue; }
    fields.push(s.slice(last, m.index));
    last = m.index + m[0].length;
  }
  fields.push(s.slice(last));
  return fields;
}
function normSig(s) {
  if (s === "0" || /^EXIT$/i.test(s)) return "EXIT";
  if (/^(ERR|DEBUG|RETURN)$/i.test(s)) return s.toUpperCase();
  const names = { 1: "HUP", 2: "INT", 3: "QUIT", 9: "KILL", 10: "USR1", 12: "USR2", 13: "PIPE", 14: "ALRM", 15: "TERM", 17: "CHLD", 18: "CONT", 19: "STOP", 20: "TSTP" };
  if (/^\d+$/.test(s)) return names[s] || null;
  const t = s.toUpperCase().replace(/^SIG/, "");
  return Object.values(names).includes(t) || ["USR1", "USR2", "WINCH", "TTIN", "TTOU"].includes(t) ? t : null;
}
export { ShellError, ParseError, readAll };
