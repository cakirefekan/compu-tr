// Runs one compiled program (one check) in this worker. The page kills the worker on timeout.
// Output is capped so a program printing in an endless loop cannot flood the page; the
// checker's own ##CHECK-...## lines are always passed on.
import { load } from "./vendor/teavm/compiler.wasm-runtime.js";
import { seededRandom } from "./c-wasi.js";
import { stdinReader } from "./stdin-channel.js";
const MAX_LINES = 400;
onmessage = async (ev) => {
  const { wasm, args, seed, clockBase, stdinBuffer, locale, stdinText, replay, files } = ev.data;
  let out = "", err = "", sent = 0, truncated = false;
  const emit = (t, line) => {
    if (line.startsWith("##CHECK-") || line.startsWith("##OWN-RESULT##")) { postMessage({ t, line }); return; }
    if (sent < MAX_LINES) { sent++; postMessage({ t, line }); }
    else if (!truncated) { truncated = true; postMessage({ t: "out", line: "[output truncated]" }); }
  };
  const put = (which) => (ch) => {
    if (which === "out") {
      if (ch === 10) { emit("out", out); out = ""; } else if (out.length < 2000) out += String.fromCharCode(ch);
    } else {
      if (ch === 10) { emit("err", err); err = ""; } else if (err.length < 2000) err += String.fromCharCode(ch);
    }
  };
  // The program ends as on a JVM: when main has returned and no thread is left to run. TeaVM's
  // threads are green threads: every switch, sleep, timed wait and wake-up is a timer of this
  // worker (setTimeout, directly or through teavmAsync.offer), so the program is over once main
  // returned and no timer is pending. A program whose threads all wait forever (a deadlock) ends.
  const live = new Set();
  let mainReturned = false, finished = false;
  const finish = () => {
    if (finished || !mainReturned || live.size) return;
    finished = true;
    if (out) emit("out", out);
    if (err) emit("err", err);
    fsCommit();
    postMessage({ t: "done" });   // the Run button waits for this; checks ignore it
  };
  // checked once the current task is over (TeaVM cancels and sets timers inside a timer's callback)
  const finishSoon = () => queueMicrotask(finish);
  const setTimer = self.setTimeout.bind(self), clearTimer = self.clearTimeout.bind(self);
  self.setTimeout = (fn, ms, ...rest) => {
    const id = setTimer(() => {
      live.delete(id);
      try { if (typeof fn === "function") fn(...rest); } finally { finishSoon(); }
    }, ms);
    live.add(id);
    return id;
  };
  self.clearTimeout = (id) => { live.delete(id); clearTimer(id); finishSoon(); };
  // compu.tr classlib: the terminal's files (fs-files module). files: {cwd, entries: [[absPath,
  // Uint8Array]], dirs: [absPath]} from the page (terminal.js through project.js run), or none: then
  // the program has TeaVM's empty in-memory file system. The program reads and writes them here while
  // it runs; the changes go to the page as {t: "files", changed: [[path, Uint8Array | null | "dir"]]}
  // (null: removed) when a stream is closed or flushed and when the program ends.
  const fsFiles = new Map(), fsDirs = new Set(["/"]), fsMtime = new Map(), fsChanged = new Set();
  const fsParent = (p) => (p.lastIndexOf("/") <= 0 ? "/" : p.slice(0, p.lastIndexOf("/")));
  const addDirs = (p) => { for (let d = p; d !== "/" && !fsDirs.has(d); d = fsParent(d)) fsDirs.add(d); };
  if (files) {
    for (const [p, d] of files.entries || []) { fsFiles.set(p, { data: d, size: d.length }); fsMtime.set(p, Date.now()); addDirs(fsParent(p)); }
    for (const d of files.dirs || []) addDirs(d);
    addDirs(files.cwd || "/");
  }
  const fsCommit = () => {
    if (!fsChanged.size) return;
    const changed = [];
    for (const p of fsChanged) changed.push([p, fsFiles.has(p) ? fsFiles.get(p).data.slice(0, fsFiles.get(p).size) : fsDirs.has(p) ? "dir" : null]);
    fsChanged.clear();
    postMessage({ t: "files", changed });
  };
  try {
    const app = await load(wasm, {
      // System.exit (the launcher calls it once main and the non-daemon threads are done)
      onExit(code) {
        if (finished) return;
        finished = true;
        if (out) emit("out", out);
        if (err) emit("err", err);
        fsCommit();
        postMessage({ t: "exit", line: String(code) });
      },
      installImports(o) {
      o.teavmConsole.putcharStdout = put("out");
      o.teavmConsole.putcharStderr = put("err");
      // compu.tr: System.in is the page's console (TConsoleInputStream); before waiting, an
      // unfinished output line (a prompt such as "Name: ") is shown as it is
      const stdin = stdinBuffer ? stdinReader(stdinBuffer, () => {
        if (out) { postMessage({ t: "out", line: out, partial: true }); out = ""; }
        if (err) { postMessage({ t: "err", line: err, partial: true }); err = ""; }
      }) : null;
      // without a console channel: the input given (stdinText); with replay, using it up asks the
      // page for more input (it runs the program again with the longer input, see project.js run)
      const given = !stdin && stdinText != null ? new TextEncoder().encode(stdinText) : null;
      let givenPos = 0;
      const readGiven = () => {
        if (givenPos < given.length) return given[givenPos++];
        if (replay) {
          if (out) { postMessage({ t: "out", line: out, partial: true }); out = ""; }
          if (err) { postMessage({ t: "err", line: err, partial: true }); err = ""; }
          postMessage({ t: "need-input" });
        }
        return -1;
      };
      o.computrStdin = stdin ? { read: () => stdin.read(), available: () => stdin.available() }
        : given ? { read: readGiven, available: () => given.length - givenPos }
        : { read: () => -1, available: () => 0 };
      // compu.tr classlib: java.net.http (net-http module). HttpClient.send gives the request a
      // character at a time, then waits here: the page answers it (app/ai/http.js through
      // project.js run) into a SharedArrayBuffer [state, length, status, UTF-8 text]. Without one
      // (a page that is not cross-origin isolated) send fails with a message.
      let httpReq = "", httpText = "", httpBuf = null;
      o.computrHttp = {
        begin() { httpReq = ""; },
        put(c) { httpReq += String.fromCharCode(c); },
        send() {
          if (typeof SharedArrayBuffer !== "function" || !self.crossOriginIsolated) {
            httpText = "compu.tr: HttpClient needs a cross-origin isolated page (compu.tr itself, or a page that isolates itself)";
            return -3;
          }
          if (out) { postMessage({ t: "out", line: out, partial: true }); out = ""; }
          if (err) { postMessage({ t: "err", line: err, partial: true }); err = ""; }
          httpBuf ||= new SharedArrayBuffer(12 + (4 << 20));
          const ctrl = new Int32Array(httpBuf, 0, 3);
          Atomics.store(ctrl, 0, 0);
          postMessage({ t: "http", req: httpReq, buffer: httpBuf });
          Atomics.wait(ctrl, 0, 0);
          httpText = new TextDecoder().decode(new Uint8Array(httpBuf, 12, ctrl[1]).slice());
          return ctrl[2];
        },
        length: () => httpText.length,
        charAt: (i) => httpText.charCodeAt(i),
      };
      // compu.tr classlib: Unicode character names (unicode-character module), loaded on first use
      let names = null, byName = null, nameBuf = "", lookup = "";
      const loadNames = () => {
        if (names) return;
        names = new Map(); byName = new Map();
        const x = new XMLHttpRequest();
        x.open("GET", new URL("./data/unicode-names.txt", import.meta.url), false);   // workers may wait
        x.send();
        for (const line of x.responseText.split("\n")) {
          const i = line.indexOf(";");
          if (i > 0) { const cp = parseInt(line.slice(0, i), 16), n = line.slice(i + 1); names.set(cp, n); byName.set(n, cp); }
        }
      };
      o.computrUnicode = {
        nameLength(cp) { loadNames(); const n = names.get(cp); if (n === undefined) return -1; nameBuf = n; return n.length; },
        nameChar: (i) => nameBuf.charCodeAt(i),
        lookupBegin() { lookup = ""; },
        lookupChar(c) { lookup += String.fromCharCode(c); },
        lookupEnd() { loadNames(); const cp = byName.get(lookup); return cp === undefined ? -1 : cp; },
      };
      // compu.tr classlib: locale data of JDK 25 (locale-data module): a locale's file merged over
      // its parents' (the tag without its last subtag, then "und"), fetched the first time the
      // program uses the locale; the longest tag that has data is used
      const fetchText = (path) => {
        const x = new XMLHttpRequest();
        x.open("GET", new URL(path, import.meta.url), false);   // workers may wait
        x.send();
        return x.status === 200 ? x.responseText : null;
      };
      let localeIndex = null, localeTag = "", localeText = "";
      const localeFiles = new Map(), localeMerged = new Map();
      const tagsOf = () => localeIndex || (localeIndex = new Set((fetchText("./data/locale/index.txt") || "und").split("\n").filter(Boolean)));
      const parentOf = (t) => (t === "und" ? null : t.includes("-") ? t.slice(0, t.lastIndexOf("-")) : "und");
      const mergedOf = (tag) => {
        let t = tag;
        while (t && !tagsOf().has(t)) t = parentOf(t);
        t = t || "und";
        if (localeMerged.has(t)) return localeMerged.get(t);
        const chain = [];
        for (let c = t; c; c = parentOf(c)) chain.unshift(c);
        const lines = new Map();
        for (const c of chain) {
          if (!localeFiles.has(c)) localeFiles.set(c, fetchText(`./data/locale/${c}.txt`) || "");
          for (const line of localeFiles.get(c).split("\n")) {
            if (!line) continue;
            const tab = line.indexOf("\t");
            if (tab < 0) lines.delete(line); else lines.set(line.slice(0, tab), line);
          }
        }
        const text = [...lines.values()].join("\n");
        localeMerged.set(t, text);
        return text;
      };
      o.computrLocale = {
        begin() { localeTag = ""; },
        put(c) { localeTag += String.fromCharCode(c); },
        load() { localeText = mergedOf(localeTag); return localeText.length; },
        index() { localeText = [...tagsOf()].join("\n"); return localeText.length; },
        get: (i) => localeText.charCodeAt(i),
        // the program's default locale, as the page chose it ("" keeps TeaVM's)
        defaultTag() { localeText = locale || ""; return localeText.length; },
      };
      // compu.tr classlib: java.text.Normalizer (text-normalizer module) uses the browser's Unicode
      // normalization (String.prototype.normalize)
      let normIn = "", normOut = "";
      o.computrText = {
        normalizeBegin() { normIn = ""; },
        normalizeChar(c) { normIn += String.fromCharCode(c); },
        normalizeEnd(form) { normOut = normIn.normalize(["NFD", "NFC", "NFKD", "NFKC"][form]); return normOut.length; },
        normalizedChar: (i) => normOut.charCodeAt(i),
      };
      const fsPath = ["", ""];
      let fsBuf = new Uint8Array(0), fsBufLen = 0, fsNames = [], fsW = [];
      const fsKind = (p) => (fsFiles.has(p) ? 1 : fsDirs.has(p) ? 2 : 0);
      const fsTouch = (p) => { fsMtime.set(p, Date.now()); fsChanged.add(p); };
      const fsGrow = (f, n) => {
        if (n <= f.data.length) return;
        const d = new Uint8Array(Math.max(n, f.data.length * 2, 64));
        d.set(f.data.subarray(0, f.size)); f.data = d;
      };
      o.computrFs = {
        enabled: () => (files ? 1 : 0),
        cwdLength: () => (files?.cwd || "/").length,
        cwdChar: (i) => (files?.cwd || "/").charCodeAt(i),
        pathBegin(slot) { fsPath[slot] = ""; },
        pathChar(slot, c) { fsPath[slot] += String.fromCharCode(c); },
        kind: () => fsKind(fsPath[0]),
        size: () => (fsFiles.has(fsPath[0]) ? fsFiles.get(fsPath[0]).size : -1),
        mtime: () => fsMtime.get(fsPath[0]) ?? 0,
        setMtime(ms) { if (!fsKind(fsPath[0])) return 0; fsMtime.set(fsPath[0], ms); return 1; },
        list() {
          const dir = fsPath[0];
          if (!fsDirs.has(dir)) return -1;
          const pre = dir === "/" ? "/" : dir + "/", names = new Set();
          for (const p of fsFiles.keys()) if (p.startsWith(pre) && !p.slice(pre.length).includes("/")) names.add(p.slice(pre.length));
          for (const p of fsDirs) if (p !== dir && p.startsWith(pre) && !p.slice(pre.length).includes("/")) names.add(p.slice(pre.length));
          fsNames = [...names].sort();
          return fsNames.length;
        },
        nameLength: (i) => fsNames[i].length,
        nameChar: (i, j) => fsNames[i].charCodeAt(j),
        read(pos, len) {
          const f = fsFiles.get(fsPath[0]);
          if (!f) return -1;
          const n = Math.max(0, Math.min(len, f.size - pos));
          fsBuf = f.data.subarray(pos, pos + n); fsBufLen = n;
          return n;
        },
        byteAt: (i) => fsBuf[i],
        writeBegin() { fsW = []; },
        writeByte(b) { fsW.push(b & 255); },
        writeAt(pos) {
          const f = fsFiles.get(fsPath[0]);
          if (!f) return -1;
          fsGrow(f, pos + fsW.length);
          if (pos > f.size) f.data.fill(0, f.size, pos);
          f.data.set(fsW, pos);
          f.size = Math.max(f.size, pos + fsW.length);
          fsTouch(fsPath[0]);
          return fsW.length;
        },
        resize(n) {
          const f = fsFiles.get(fsPath[0]);
          if (!f) return -1;
          fsGrow(f, n);
          if (n > f.size) f.data.fill(0, f.size, n);
          f.size = n;
          fsTouch(fsPath[0]);
          return 1;
        },
        createFile() {
          const p = fsPath[0];
          if (fsFiles.has(p)) return 0;
          if (fsDirs.has(p) || !fsDirs.has(fsParent(p))) return -1;
          fsFiles.set(p, { data: new Uint8Array(0), size: 0 });
          fsTouch(p);
          return 1;
        },
        createDir() {
          const p = fsPath[0];
          if (fsDirs.has(p) || fsFiles.has(p) || !fsDirs.has(fsParent(p))) return 0;
          fsDirs.add(p); fsTouch(p);
          return 1;
        },
        remove() {
          const p = fsPath[0];
          if (fsFiles.delete(p)) { fsTouch(p); return 1; }
          if (p === "/" || !fsDirs.has(p)) return 0;
          const pre = p + "/";
          for (const x of fsFiles.keys()) if (x.startsWith(pre)) return 0;
          for (const x of fsDirs) if (x.startsWith(pre)) return 0;
          fsDirs.delete(p); fsTouch(p);
          return 1;
        },
        rename() {
          const [a, b] = fsPath;
          if (a === b) return fsKind(a) ? 1 : 0;
          if (!fsDirs.has(fsParent(b)) || fsDirs.has(b)) return 0;
          if (fsFiles.has(a)) { fsFiles.set(b, fsFiles.get(a)); fsFiles.delete(a); fsTouch(a); fsTouch(b); return 1; }
          if (!fsDirs.has(a) || a === "/" || b.startsWith(a + "/") || fsFiles.has(b)) return 0;
          const pre = a + "/";
          for (const x of [...fsFiles.keys()]) if (x.startsWith(pre)) { const y = b + x.slice(a.length); fsFiles.set(y, fsFiles.get(x)); fsFiles.delete(x); fsTouch(x); fsTouch(y); }
          for (const x of [...fsDirs]) if (x === a || x.startsWith(pre)) { const y = b + x.slice(a.length); fsDirs.delete(x); fsDirs.add(y); fsTouch(x); fsTouch(y); }
          return 1;
        },
        commit: fsCommit,
      };
      // A Run console session repeats the same randomness and clock on every run (see c-wasi.js).
      if (seed != null) o.teavmMath = Object.assign(Object.create(Math), { random: seededRandom(seed) });
      if (clockBase != null) {
        const runStart = Date.now();
        o.teavmDate = { ...o.teavmDate, currentTimeMillis: () => clockBase + (Date.now() - runStart) };
      }
    }});
    app.exports.main(args);
    mainReturned = true;
    finishSoon();
  } catch (e) {
    finished = true;
    if (out) emit("out", out);
    if (err) emit("err", err);
    fsCommit();
    postMessage({ t: "exc", line: String(e && e.message || e) });
  }
};
