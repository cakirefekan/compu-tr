import { makeT, explainException } from "./i18n.js";
import { plan as mutationPlan, apply as applyMutation, verdict as mutationVerdict, classify as classifyMutant } from "./mutate.js";
// Practice checker engine: prepares student files like the course grader does, compiles them
// in the browser (compile-worker.js, TeaVM javac) and runs each check in its own worker with a
// time limit (run-worker.js). Nothing is sent to a server.

// ---------- source preprocessing (mirrors grader.py) ----------

// Blank out comments, string/char/text-block literals (keeping newlines and positions), so
// regexes and brace matching only see real code.
export function codeMask(code) {
  let out = "";
  let i = 0;
  const n = code.length;
  const blank = (ch) => (ch === "\n" ? "\n" : " ");
  while (i < n) {
    const c = code[i], d = code[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && code[i] !== "\n") { out += " "; i++; }
      continue;
    }
    if (c === "/" && d === "*") {
      out += "  "; i += 2;
      while (i < n && !(code[i] === "*" && code[i + 1] === "/")) { out += blank(code[i]); i++; }
      if (i < n) { out += "  "; i += 2; }
      continue;
    }
    if (c === '"' && code.startsWith('"""', i)) {
      out += "   "; i += 3;
      while (i < n && !code.startsWith('"""', i)) {
        if (code[i] === "\\" && i + 1 < n) { out += " " + blank(code[i + 1]); i += 2; continue; }
        out += blank(code[i]); i++;
      }
      if (i < n) { out += "   "; i += 3; }
      continue;
    }
    if (c === '"' || c === "'") {
      out += " "; i++;
      while (i < n && code[i] !== c && code[i] !== "\n") {
        if (code[i] === "\\" && i + 1 < n && code[i + 1] !== "\n") { out += "  "; i += 2; continue; }
        out += " "; i++;
      }
      if (i < n && code[i] === c) { out += " "; i++; }
      continue;
    }
    out += c; i++;
  }
  return out;
}

function matchBrace(mask, open) {
  let depth = 0;
  for (let k = open; k < mask.length; k++) {
    if (mask[k] === "{") depth++;
    else if (mask[k] === "}") { depth--; if (depth === 0) return k; }
  }
  return -1;
}

const MODS = "public|protected|private|final|synchronized|strictfp";
const MAIN_RE = new RegExp(
  "(?:@[\\w.]+\\s*(?:\\([^()]*\\))?\\s*)*(?:\\b(?:" + MODS + ")\\s+)*\\bstatic\\s+(?:(?:" + MODS + ")\\s+)*void\\s+main\\s*\\(" +
  "\\s*(?:final\\s+)?String\\s*(?:\\[\\s*\\]\\s*\\w+|\\.\\.\\.\\s*\\w+|\\w+\\s*\\[\\s*\\])\\s*\\)\\s*(?:throws\\s+[\\w.,\\s]+)?\\{",
  "g");

// Remove every `static void main(String[])` method (your own main is not used for checking,
// and a main that uses other classes would stop this file from compiling on its own).
export function stripMainMethods(code) {
  const mask = codeMask(code);
  const spans = [];
  for (const m of mask.matchAll(MAIN_RE)) {
    const open = m.index + m[0].length - 1;
    const close = matchBrace(mask, open);
    if (close > 0) spans.push([m.index, close + 1]);
  }
  for (const [s, e] of spans.reverse()) {
    code = code.slice(0, s) + code.slice(s, e).replace(/[^\n]/g, "") + code.slice(e);
  }
  return { code, count: spans.length };
}

export function stripPackage(code) {
  const mask = codeMask(code);
  const m = /^\s*package\s+[\w.]+\s*;/m.exec(mask);
  if (!m) return code;
  return code.slice(0, m.index) + code.slice(m.index, m.index + m[0].length).replace(/[^\n]/g, "") + code.slice(m.index + m[0].length);
}

const TYPE_RE = /((?:@\w+(?:\s*\([^)]*\))?\s*)*(?:\b(?:public|protected|private|abstract|final|static|sealed|non-sealed|strictfp)\s+)*)\b(class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/y;

// Top-level types: [{name, pub, start, end}]
export function topLevelTypes(code) {
  const mask = codeMask(code);
  const res = [];
  let depth = 0;
  for (let i = 0; i < mask.length; i++) {
    const ch = mask[i];
    if (ch === "{") { depth++; continue; }
    if (ch === "}") { depth--; continue; }
    if (depth !== 0 || !/[A-Za-z@_$]/.test(ch) || (i > 0 && /[\w$@]/.test(mask[i - 1]))) continue;
    TYPE_RE.lastIndex = i;
    const m = TYPE_RE.exec(mask);
    if (!m) continue;
    const open = mask.indexOf("{", TYPE_RE.lastIndex);
    if (open < 0) break;
    const close = matchBrace(mask, open);
    if (close < 0) break;
    res.push({ name: m[3], pub: /\bpublic\b/.test(m[1]), start: i, end: close + 1 });
    i = close;
  }
  return res;
}

// A NON-public copy of a class that another file also declares is dropped (e.g. BoundedBuffer
// pasted into Producer.java while BoundedBuffer.java is there too). One file at a time against
// the current state, so a class is never removed from every file.
export function dropDuplicateTypes(files) {
  const names = Object.keys(files);
  const notes = [];
  for (const f of names) {
    const others = new Set();
    for (const g of names) if (g !== f) for (const t of topLevelTypes(files[g])) others.add(t.name);
    let code = files[f];
    for (const t of topLevelTypes(code).sort((a, b) => b.start - a.start)) {
      if (!t.pub && others.has(t.name)) {
        code = code.slice(0, t.start) + code.slice(t.start, t.end).replace(/[^\n]/g, "") + code.slice(t.end);
        const kept = names.find(g => g !== f && topLevelTypes(files[g]).some(x => x.name === t.name));
        notes.push(`The extra copy of class ${t.name} inside ${f} was ignored; the one in ${kept} was used.`);
      }
    }
    files[f] = code;
  }
  return notes;
}

// ---------- compiling ----------

let compileWorker = null;
let compileSeq = 0;
const pending = new Map();
let readyPromise = null;

function failPending(message) {
  for (const [, resolve] of pending) {
    resolve({ ok: false, wasm: null, diagnostics: [{ type: "internal", severity: "error", file: null, line: -1, message }] });
  }
  pending.clear();
}

export function startCompiler() {
  if (readyPromise) return readyPromise;
  const w = new Worker(new URL("./compile-worker.js", import.meta.url), { type: "module" });
  compileWorker = w;
  readyPromise = new Promise((resolve, reject) => {
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === "ready") resolve();
      else if (m.type === "fatal") reject(new Error(m.message));
      else if (m.type === "result") { const p = pending.get(m.id); pending.delete(m.id); p && p(m); }
    };
    w.onerror = (e) => {
      const msg = e.message || "the Java compiler stopped";
      reject(new Error(msg));
      failPending(`The Java compiler stopped (${msg}). Press "Check my code" again; if it keeps happening, reload the page.`);
      w.terminate();
      if (compileWorker === w) { compileWorker = null; readyPromise = null; }  // next check starts a new one
    };
  });
  readyPromise.catch(() => { if (compileWorker === w) { w.terminate(); compileWorker = null; readyPromise = null; } });
  w.postMessage({ type: "init" });
  return readyPromise;
}

// The compiler on this page's main thread, for a compilation that overflowed the worker's stack:
// Safari gives workers a smaller stack than TeaVM needs for some programs (it fails with "Maximum
// call stack size exceeded"); the main thread's is larger. The page waits while it compiles.
let local = null;
const localPending = new Map();
function localCompiler() {
  local = local || import("./compile-core.js").then(({ createService }) => {
    const service = createService((m) => {
      if (m.type === "result") { const p = localPending.get(m.id); localPending.delete(m.id); p && p(m); }
    });
    service.handle({ type: "init", warmUp: false });
    return service;
  });
  return local;
}
const overflowed = (r) => !r.ok && (r.diagnostics || []).some(d => d.type === "internal" && /Maximum call stack size exceeded|too much recursion/i.test(d.message || ""));

// release: the Java version to compile for (8, 11, 17, 21, 25; none: the whole library)
// extra: {wantClasses, classes} (compile-core.js): class files out of javac, or given as input
async function compile(sources, mainClass, checkOnly = false, release = undefined, extra = {}) {
  const r = await compileInWorker(sources, mainClass, checkOnly, release, extra);
  if (!overflowed(r)) return r;
  await new Promise((done) => setTimeout(done, 30));   // let the page show that it is compiling first
  const service = await localCompiler();
  const id = ++compileSeq;
  return new Promise((resolve) => {
    localPending.set(id, resolve);
    service.handle({ type: "compile", id, sources, mainClass, checkOnly, release, ...extra });
  });
}
function compileInWorker(sources, mainClass, checkOnly, release, extra = {}) {
  const id = ++compileSeq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      resolve({ ok: false, wasm: null, diagnostics: [{ type: "internal", severity: "error", file: null, line: -1, message: "Compiling took longer than 90 s and was stopped. Reload the page and try again." }] });
    }, 90000);
    pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
    compileWorker.postMessage({ type: "compile", id, sources, mainClass, checkOnly, release, ...extra });
  });
}

// ---------- running ----------

function runCheck(wasm, testId, limitSec, lang = "en") {
  return new Promise((resolve) => {
    const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
    const lines = [];
    let verdict = null, own = null;
    const finish = (r) => { clearTimeout(timer); w.terminate(); resolve({ ...r, own }); };
    const timer = setTimeout(() => finish({ status: "timeout", lines, verdict }), limitSec * 1000);
    w.onmessage = (ev) => {
      const { t, line } = ev.data;
      if (t === "done") return;   // the harness ends with ##CHECK-DONE##
      if (t === "out" && line.startsWith("##OWN-RESULT##")) {
        const m = /pass=(\d+)\s+fail=(\d+)\s+crashed=(\d)/.exec(line);
        if (m) own = { pass: +m[1], fail: +m[2], crashed: m[3] === "1" };
        return;
      }
      if (t === "out" && line.startsWith("##CHECK-")) {
        const m = /^##CHECK-(PASS|FAIL)## (\S+)\s?(.*)$/.exec(line);
        if (m && m[2] === testId && !verdict) verdict = { pass: m[1] === "PASS", message: m[3] };
        else if (line === "##CHECK-DONE##") finish({ status: "done", lines, verdict });
      } else if (t === "exc") {
        finish({ status: "crash", lines, verdict, error: line });
      } else if (lines.length < 300) {
        lines.push((t === "err" ? "[err] " : "") + line);
      }
    };
    w.onerror = (e) => finish({ status: "crash", lines, verdict, error: e.message });
    w.postMessage({ wasm, args: [testId, lang] });
  });
}

// ---------- one full check of a lab ----------

const harnessCache = new Map();
async function harnessSource(labBase, name) {
  const key = `${labBase}|${name}`;  // same check name in different labs/parts
  if (!harnessCache.has(key)) {
    const p = fetch(`${labBase}/checks/${name}.java`).then(r => {
      if (!r.ok) throw new Error(`could not load the check ${name}.java (HTTP ${r.status})`);
      return r.text();
    });
    p.catch(() => harnessCache.delete(key));
    harnessCache.set(key, p);
  }
  return harnessCache.get(key);
}

const FILE_RE = /^([\w$]+)\.java$/;

// Masked body of the top-level type `name` (main methods removed); the whole file if not found.
export function classMask(code, name, keepMain = false) {
  const stripped = keepMain ? code : stripMainMethods(code).code;
  const t = topLevelTypes(stripped).find(x => x.name === name);
  const mask = codeMask(stripped);
  return t ? mask.slice(t.start, t.end) : mask;
}

// wait() whose innermost guard is an `if` rather than a `while` (braced or not).
export function waitInIf(mask) {
  // Start of the statement/head that ends at `end`: walk back to the previous ; { or },
  // jumping over (...) so the ;'s of a for (;;) header do not stop the walk.
  const headStart = (end) => {
    let k = end - 1;
    while (k >= 0) {
      const ch = mask[k];
      if (ch === ")") {
        let d = 0;
        for (; k >= 0; k--) {
          if (mask[k] === ")") d++;
          else if (mask[k] === "(") { d--; if (d === 0) break; }
        }
        k--;
        continue;
      }
      if (";{}".includes(ch)) break;
      k--;
    }
    return k + 1;
  };
  // Heads of the blocks around position pos, innermost first ("if (x) ", "while (y) ", ...).
  const heads = (pos) => {
    const out = [];
    let depth = 0;
    for (let j = pos - 1; j >= 0; j--) {
      if (mask[j] === "}") depth++;
      else if (mask[j] === "{") {
        if (depth > 0) { depth--; continue; }
        out.push(mask.slice(headStart(j), j));
      }
    }
    return out;
  };
  const isLoop = (h) => /\b(while|for)\s*\(|\bdo\s*$/.test(h);
  const isIf = (h) => /\bif\s*\(/.test(h) && !/\belse\s*$/.test(h);
  for (const m of mask.matchAll(/\bwait\s*\(/g)) {
    const stmt = mask.slice(headStart(m.index), m.index);  // "if (c) " in: if (c) wait();
    const hs = heads(m.index);
    if (hs.some(isLoop) || isLoop(stmt)) continue;       // some loop re-checks the condition
    // skip plain wrapper blocks (try, synchronized (x)) to reach the real guard
    const guard = hs.find(h => !/^\s*(try|synchronized\s*\([^)]*\))\s*$/.test(h));
    if (isIf(stmt) || (guard !== undefined && isIf(guard))) return true;
  }
  return false;
}
const HINT_CHECKS = { wait_in_if: waitInIf };

// Classes every check program may use (labs/_common): PracticeIO runs a main with keyboard
// input. java.util.Scanner itself was added to the browser's Java library (vendor/teavm/src).
const SUPPORT_FILES = ["PracticeIO"];
const supportCache = new Map();
function supportSource(labBase, name) {
  if (!supportCache.has(name)) {
    const p = fetch(`${labBase}/../_common/${name}.java`).then(r => {
      if (!r.ok) throw new Error(`could not load ${name}.java (HTTP ${r.status})`);
      return r.text();
    });
    p.catch(() => supportCache.delete(name));
    supportCache.set(name, p);
  }
  return supportCache.get(name);
}

// The student files a check group compiles with, prepared like the grader does: no package
// line, main methods removed (unless the group runs main: keep_main), pasted duplicate classes
// dropped. Returns {sources: {file: code}, notes: [text]}.
export function prepareSources(lab, g, files, opts = {}) {
  const sources = {};
  const notes = [];
  for (const f of g.files) {
    let code = files[f] || "";
    if (!code.trim()) {
      const cls = FILE_RE.exec(f)[1];
      const home = lab.files.find(o => o !== f && topLevelTypes(files[o] || "").some(t => t.name === cls));
      notes.push(home
        ? `${f} is empty, but class ${cls} was found inside ${home}, so it was used here. Submit it in its own file ${f}: a missing file can get no points.`
        : `${f} is empty.`);
      if (home && !g.files.includes(home)) {
        let hc = stripPackage(files[home]);
        if (!g.keep_main) hc = stripMainMethods(hc).code;
        sources[home] = hc;
      }
      continue;
    }
    code = stripPackage(code);
    if (!g.keep_main) code = stripMainMethods(code).code;
    sources[f] = code;
  }
  if (opts.keepOwn) {
    // Fallback like the grader's: the group's own file (its last file) keeps the classes pasted
    // into it, and a separate dependency file whose classes all live in that copy is left out.
    const own = g.files[g.files.length - 1];
    if (sources[own]) {
      const ownTypes = new Set(topLevelTypes(sources[own]).map(t => t.name));
      for (const f of Object.keys(sources)) {
        if (f === own) continue;
        const types = topLevelTypes(sources[f]).map(t => t.name);
        if (types.length && types.every(t => ownTypes.has(t))) {
          delete sources[f];
          notes.push(`${own} uses its own pasted copy of ${types.join(", ")}, so that copy was used here instead of ${f}. Better: remove the copy and use the class from ${f}.`);
        }
      }
    }
  }
  notes.push(...dropDuplicateTypes(sources));
  // A public class must sit in a file with its name: rename the file if the student's public
  // class is called differently (javac would refuse it otherwise).
  for (const f of Object.keys(sources)) {
    const pub = topLevelTypes(sources[f]).find(t => t.pub);
    const want = FILE_RE.exec(f)[1];
    if (pub && pub.name !== want) {
      notes.push(`${f} declares public class ${pub.name}; it should be public class ${want}.`);
      if (!sources[pub.name + ".java"]) { sources[pub.name + ".java"] = sources[f]; delete sources[f]; }
    }
  }
  return { sources, notes };
}

// files: {"Stack.java": "...source..."}. onUpdate(groupId, state) is called as results come in.
export async function checkLab(lab, labBase, files, onUpdate, opts = {}) {
  const t = opts.t || makeT("en"), lang = opts.lang || "en";
  await startCompiler();
  // Static checks and hints look only at the class the file is about (its body, with main
  // methods removed and comments/strings masked), not at extra classes pasted into the file.
  const maskedNoMain = {}, maskedWithMain = {};
  for (const f of lab.files) {
    maskedNoMain[f] = classMask(files[f] || "", FILE_RE.exec(f)[1]);
    maskedWithMain[f] = classMask(files[f] || "", FILE_RE.exec(f)[1], true);
  }
  const rawMasked = {};
  for (const f of lab.files) rawMasked[f] = codeMask(files[f] || "");

  const groupRuns = lab.groups.map(async (g) => {
    const state = { status: "compiling", tests: {}, statics: [], hints: [], notes: [], diagnostics: [], output: [] };
    for (const tc of g.tests) state.tests[tc.id] = { status: "waiting" };
    const push = () => onUpdate(g.id, state);
    try {
      await runGroup(g, state, push);
    } catch (e) {
      state.status = "compile_error";
      state.diagnostics = [];
      state.apiProblem = null;
      state.loadError = t("load_error", { msg: e.message });
      for (const tc of g.tests) state.tests[tc.id] = { status: "skipped" };
      push();
    }
  });
  await Promise.all(groupRuns);

  async function runGroup(g, state, push) {
    // groups that run main (keep_main) look at main too
    const masked = g.keep_main ? maskedWithMain : maskedNoMain;

    for (const s of g.static || []) {
      const ok = new RegExp(s.pattern).test(masked[s.file] || "");
      state.statics.push({ id: s.id, title: s.title, pass: ok, message: ok ? "" : s.message });
    }
    for (const h of g.hints || []) {
      const m = masked[h.file] || "";
      const hit = h.check ? (HINT_CHECKS[h.check] || (() => false))(m) : new RegExp(h.pattern, "m").test(m);
      if (hit) state.hints.push(h.message);
    }
    if (lab.forbidden_imports) {
      const fi = lab.forbidden_imports;
      for (const f of g.files) if (fi.files.includes(f) && new RegExp(fi.pattern, "m").test(rawMasked[f] || "")) {
        state.hints.push(`${f}: ${fi.message}`);
      }
    }

    const { sources, notes } = prepareSources(lab, g, files);
    state.notes.push(...notes);
    for (const sup of SUPPORT_FILES) if (!sources[sup + ".java"]) sources[sup + ".java"] = await supportSource(labBase, sup);
    sources[g.harness + ".java"] = await harnessSource(labBase, g.harness);
    push();

    let res = await compile(sources, g.harness);
    if ((!res.ok || !res.wasm) && !g.composite && notes.some(n => n.startsWith("The extra copy of class"))) {
      // dropping the pasted copy broke the file (it calls methods only the copy has): try again
      // with the copy kept, as the grader does
      const alt = prepareSources(lab, g, files, { keepOwn: true });
      for (const sup of SUPPORT_FILES) alt.sources[sup + ".java"] = sources[sup + ".java"];
      alt.sources[g.harness + ".java"] = sources[g.harness + ".java"];
      const res2 = await compile(alt.sources, g.harness);
      if (res2.ok && res2.wasm) {
        res = res2;
        state.notes = state.notes.filter(n => !n.startsWith("The extra copy of class")).concat(alt.notes.filter(n => !state.notes.includes(n)));
      }
    }
    const errors = res.diagnostics.filter(d => d.severity === "error");
    if (!res.ok || !res.wasm) {
      const harnessFile = g.harness + ".java";
      const studentErrors = errors.filter(d => d.file && d.file !== harnessFile);
      const apiErrors = errors.filter(d => !d.file || d.file === harnessFile);
      state.status = "compile_error";
      state.diagnostics = studentErrors.map(d => ({ file: d.file, line: d.line, message: d.message }));
      if (!studentErrors.length) {
        state.apiProblem = { hint: g.api_hint, details: apiErrors.map(d => d.message) };
      }
      for (const tc of g.tests) state.tests[tc.id] = { status: "skipped" };
      push();
      return;
    }
    state.status = "running";
    for (const tc of g.tests) state.tests[tc.id] = { status: "running" };
    push();

    await Promise.all(g.tests.filter(tc => tc.kind !== "mutation").map(async (tc) => {
      const r = await runCheck(res.wasm, tc.id, tc.limit, lang);
      let st;
      if (r.verdict) st = { status: r.verdict.pass ? "pass" : "fail", message: r.verdict.message };
      else if (r.status === "timeout") st = { status: "timeout", message: t("timeout", { s: tc.limit, hint: tc.timeout_hint || g.timeout_hint || lab.timeout_hint || t("timeout_default") }) };
      else st = { status: "fail", message: r.error ? t("crashed", { err: r.error }) + (explainException(r.error, t) ? " " + explainException(r.error, t) : "") : t("no_result") };
      if (st.status === "fail" && r.verdict) { const x = explainException(st.message, t); if (x && !st.message.includes(x)) st.message += " " + x; }
      state.tests[tc.id] = st;
      if (g.show_output && r.lines.length) state.output = r.lines.slice(0, 200);
      push();
    }));
    // mutation test: the student's own tests must notice deliberate bugs in the student's code
    for (const tc of g.tests.filter(x => x.kind === "mutation")) {
      const cfg = g.mutation || {};
      const others = g.tests.filter(x => x.kind !== "mutation");
      if (!others.every(x => state.tests[x.id]?.status === "pass") || state.statics.some(x => !x.pass)) {
        state.tests[tc.id] = { status: "fail", message: t("mut_skipped") }; push(); continue;
      }
      const cands = mutationPlan(cfg, files), max = cfg.max || 8, tried = [], dropped = [];
      for (const m of cands) {
        if (tried.length >= max || tried.length + dropped.length >= 3 * max) break;
        state.tests[tc.id] = { status: "running", message: t("mut_running", { k: tried.length + 1, n: Math.min(max, cands.length) }) }; push();
        const mf = { ...files, [m.file]: applyMutation(files[m.file], m) };
        const prep = prepareSources(lab, g, mf);
        for (const sup of SUPPORT_FILES) if (!prep.sources[sup + ".java"]) prep.sources[sup + ".java"] = sources[sup + ".java"];
        prep.sources[g.harness + ".java"] = sources[g.harness + ".java"];
        const mr = await compile(prep.sources, g.harness);
        if (!mr.ok || !mr.wasm) continue;                  // this change does not compile: try another
        const rr = await runCheck(mr.wasm, cfg.test, cfg.limit || 8, lang);
        const how = classifyMutant(cfg, rr);
        if (how === "dropped") { dropped.push(m); continue; }
        tried.push({ m, killed: how === "killed" });
      }
      state.tests[tc.id] = mutationVerdict(cfg, tried, t, dropped); push();
    }
    state.status = "done";
    push();
  }
}

// Errors while the student types: javac only (no WebAssembly), on the files as they are written.
// Returns [{line, message, severity}] for fileName. Duplicate-class errors are left out (the
// checks drop pasted copies), and so are errors in other files.
export async function diagnose(files, fileName) {
  await startCompiler();
  const sources = {};
  for (const [f, code] of Object.entries(files)) if (f.endsWith(".java") && code.trim()) sources[f] = code;
  if (!sources[fileName]) return [];
  const res = await compile(sources, null, true);
  return (res.diagnostics || []).filter(d => d.file === fileName && d.line > 0 && !/duplicate class/i.test(d.message))
    .map(d => ({ line: d.line, message: d.message, severity: d.severity === "error" ? "error" : "warning" }));
}

// ---------- the student's own program (the "Run" button) ----------
// Not a check: the student's main runs with the input they typed, and its output is shown.

// The class whose main Run starts: the file open in the editor (prefer) if it has a main method,
// otherwise the first file in the lab's order that has one.
export function findMain(lab, files, prefer = null) {
  for (const f of prefer && lab.files.includes(prefer) ? [prefer, ...lab.files.filter(x => x !== prefer)] : lab.files) {
    const code = files[f] || "";
    const m = /\bstatic\b[^;{}()=]*\bvoid\s+main\s*\(\s*(?:final\s+)?String\b/.exec(codeMask(code));
    if (!m) continue;
    const type = topLevelTypes(code).find(x => m.index >= x.start && m.index < x.end);
    if (type) return { file: f, cls: type.name };
  }
  return null;
}

const RUN_CLASS = "PracticeRunMain";
let lastRun = { key: "", res: null };
// Compiles the student's files with their main methods and a small launcher that gives the
// typed input to Scanner(System.in). The result is reused while the code does not change.
// Returns {noMain} | {ok, wasm, diagnostics: [{file, line, message}], target}.
export async function compileMain(lab, labBase, files, _t = null, prefer = null) {
  const target = findMain(lab, files, prefer);
  if (!target) return { noMain: true };
  await startCompiler();
  const g = { files: lab.files.filter(f => (files[f] || "").trim()), keep_main: true };
  const { sources } = prepareSources(lab, g, files);
  for (const sup of SUPPORT_FILES) if (!sources[sup + ".java"]) sources[sup + ".java"] = await supportSource(labBase, sup);
  sources[RUN_CLASS + ".java"] = `public class ${RUN_CLASS} {
    public static void main(String[] args) throws Exception {
        java.util.Scanner.practiceSetInput(args.length > 0 ? args[0] : "");
        try {
            ${target.cls}.main(new String[0]);
        } catch (Throwable e) {
            // the browser's WebAssembly error does not carry the exception's name: report it here,
            // on stderr, so it never joins an unfinished output line such as a prompt "Name: "
            System.out.flush();
            System.err.println("##RUN-EXC## " + e);
        }
    }
}
`;
  const key = JSON.stringify(sources);
  if (lastRun.key === key) return lastRun.res;
  const res = await compile(sources, RUN_CLASS);
  const diagnostics = (res.diagnostics || []).filter(d => d.severity === "error")
    .map(d => ({ file: d.file === RUN_CLASS + ".java" ? null : d.file, line: d.line, message: d.message }));
  const out = { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics, target };
  if (out.ok) lastRun = { key, res: out };
  return out;
}

// Runs a compiled program; returns {promise, stop}. onLine({t, text}) gets each line as it is printed. The promise resolves to
// {status: "done" | "timeout" | "stopped" | "crash", lines: [{t: "out" | "err", text}], error}.
export function runMain(wasm, stdin, limitSec = 10, onLine = null, session = {}) {
  const w = new Worker(new URL("./run-worker.js", import.meta.url), { type: "module" });
  const lines = [];
  let finish, exc = null;
  const promise = new Promise((resolve) => {
    let done = false;
    finish = (r) => { if (done) return; done = true; clearTimeout(timer); w.terminate(); resolve({ lines, ...r }); };
    const timer = setTimeout(() => finish({ status: "timeout" }), limitSec * 1000);
    w.onmessage = (ev) => {
      const { t, line } = ev.data;
      if (t === "done") finish(exc ? { status: "crash", error: exc } : { status: "done" });
      else if (t === "exc") finish({ status: "crash", error: exc || line });
      else if (t === "err" && line.startsWith("##RUN-EXC## ")) exc = line.slice(12);
      else { const l = { t: t === "err" ? "err" : "out", text: line }; lines.push(l); onLine?.(l); }
    };
    w.onerror = (e) => finish({ status: "crash", error: e.message });
  });
  w.postMessage({ wasm, args: [stdin || ""], seed: session.seed, clockBase: session.clockBase });
  return { promise, stop: () => finish({ status: "stopped" }) };
}

// ---------- compu.tr: whole projects (packages kept, any main class) ----------
// sources: {"com/ex/Main.java": text}; mainClass: "com.ex.Main" (null: check only).
export { compile as compileJava };
