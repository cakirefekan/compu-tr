// C checking engine: same interface and result shape as engine.js (Java), used for labs whose
// lab.json has "language": "c".
//
// A group either
//  - has a "harness" (checks/<harness>.c): the harness #includes the student's files after
//    `#define main student_main`, calls their functions and prints ##CHECK-PASS## / ##CHECK-FAIL##
//    lines and always ##CHECK-DONE##, like the Java checks; it runs once per test with the
//    test id as argv[1] (and the test's "stdin", if any), or
//  - has no harness: the student's own program is compiled and run once per test with the test's
//    "stdin", and the test's "expect" rules are checked against what it prints.
import { codeMask } from "./engine.js";
import { makeT } from "./i18n.js";
import { plan as mutationPlan, apply as applyMutation, verdict as mutationVerdict, classify as classifyMutant } from "./mutate.js";

export const LANG_NAME = "C";

let compileWorker = null, compileSeq = 0, readyPromise = null;
const pending = new Map();

function failPending(stderr) {
  for (const [id, p] of pending) { pending.delete(id); p({ ok: false, stderr, wasm: null }); }
}

// Node test runner (practice_devtest/c_check.mjs) replaces compiling and running.
let backend = null;
export function _setBackend(b) { backend = b; }

export function startCompiler() {
  if (backend) return Promise.resolve();
  if (readyPromise) return readyPromise;
  const w = new Worker(new URL("./c-compile-worker.js", import.meta.url), { type: "module" });
  compileWorker = w;
  readyPromise = new Promise((resolve, reject) => {
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === "ready") resolve();
      else if (m.type === "fatal") reject(new Error(m.message));
      else if (m.type === "result") { const p = pending.get(m.id); pending.delete(m.id); p && p(m); }
    };
    w.onerror = (e) => {
      const msg = e.message || "the C compiler stopped";
      reject(new Error(msg));
      failPending(`The C compiler stopped (${msg}). Press "Check my code" again; if it keeps happening, reload the page.`);
      w.terminate();
      if (compileWorker === w) { compileWorker = null; readyPromise = null; }
    };
  });
  readyPromise.catch(() => { if (compileWorker === w) { w.terminate(); compileWorker = null; readyPromise = null; } });
  w.postMessage({ type: "init" });
  return readyPromise;
}

function compile(files, inputs, objectOnly = false) {
  if (backend) return backend.compile(files, inputs, objectOnly);
  const id = ++compileSeq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      resolve({ ok: false, wasm: null, stderr: "Compiling took longer than 60 s and was stopped. Reload the page and try again." });
    }, 60000);
    pending.set(id, (m) => { clearTimeout(timer); resolve(m); });
    compileWorker.postMessage({ type: "compile", id, files, inputs, objectOnly });
  });
}

// The #include that names a header the compiler could not open (xcc says only `Cannot open file:
// "y.h"`, with no place): the first file whose `#include "y.h"` (or <y.h>) does not lead to a file
// of the build, looked up from that file's own folder as the compiler does.
function missingInclude(files, name) {
  const norm = (p) => { const o = []; for (const x of p.split("/")) { if (!x || x === ".") continue; if (x === "..") o.pop(); else o.push(x); } return o.join("/"); };
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^\\s*#\\s*include\\s*["<]${esc}[">]`);
  const paths = Object.keys(files).sort((a, b) => (b.endsWith(".c") - a.endsWith(".c")) || a.localeCompare(b));
  for (const p of paths) {
    const dir = p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "";
    if (norm(dir + name) in files) continue;
    const lines = String(files[p] ?? "").split("\n");
    for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) return { file: p, line: i + 1, src: lines[i] };
  }
  return null;
}

// "/work/grades.c(12): `;' expected" + the source line and the ^ marker under it.
// files (optional): the sources of the build, to place errors xcc gives no place for.
export function parseDiagnostics(stderr, t = makeT("en"), files = null) {
  const out = [];
  for (const raw of stderr.split("\n")) {
    const line = raw.replace(/\r$/, "");
    const m = /^(?:\/work\/)?([^\s()]+)\((\d+)\): (.*)$/.exec(line);
    const inc = !m && files && /^Cannot open file: "(.+)"$/.exec(line.trim());
    const at = inc && missingInclude(files, inc[1]);
    if (at) {
      out.push({ file: at.file, line: at.line, severity: "error", message: line.trim(), context: [at.src] });
    } else if (m) {
      const warning = /^warning: /.test(m[3]);
      out.push({ file: m[1], line: +m[2], message: m[3].replace(/^warning: /, ""), severity: warning ? "warning" : "error", context: [] });
    } else if (/^Unresolved: env\.(\w+)/.test(line)) {
      const name = /^Unresolved: env\.(\w+)/.exec(line)[1];
      out.push({ file: null, line: -1, severity: "error", context: [], unresolved: name,
        message: t("undefined_fn", { name }) });
    } else if (line.trim() && out.length && out[out.length - 1].context.length < 2) {
      out[out.length - 1].context.push(line);
    } else if (line.trim() && !out.length) {
      out.push({ file: null, line: -1, severity: "error", message: line, context: [] });
    }
  }
  return out;
}

// ---------- running ----------

function runProgram(wasm, args, stdin, limitSec) {
  if (backend) return backend.runProgram(wasm, args, stdin, limitSec);
  return new Promise((resolve) => {
    const w = new Worker(new URL("./c-run-worker.js", import.meta.url), { type: "module" });
    const lines = [], errLines = [];
    let verdict = null, exitCode = null, own = null;
    const finish = (r) => { clearTimeout(timer); w.terminate(); resolve({ lines, errLines, verdict, exitCode, own, ...r }); };
    const timer = setTimeout(() => finish({ status: "timeout" }), limitSec * 1000);
    w.onmessage = (ev) => {
      const { t, line } = ev.data;
      if (t === "out" && line.startsWith("##OWN-RESULT##")) {
        const m = /pass=(\d+)\s+fail=(\d+)\s+crashed=(\d)/.exec(line);
        if (m) own = { pass: +m[1], fail: +m[2], crashed: m[3] === "1" };
        return;
      }
      if (t === "out" && line.startsWith("##CHECK-")) {
        const m = /^##CHECK-(PASS|FAIL)## (\S+)\s?(.*)$/.exec(line);
        if (m && args[0] === m[2] && !verdict) verdict = { pass: m[1] === "PASS", message: m[3] };
        else if (line === "##CHECK-DONE##") { /* wait for exit, so the output is complete */ }
      } else if (t === "exit") {
        exitCode = +line;
        finish({ status: "done" });
      } else if (t === "exc") {
        finish({ status: "crash", error: line, trap: ev.data.kind });
      } else if (t === "err") {
        if (errLines.length < 300) errLines.push(line);
      } else if (lines.length < 300) {
        lines.push(line);
      }
    };
    w.onerror = (e) => finish({ status: "crash", error: e.message });
    w.postMessage({ wasm, args, stdin });
  });
}

// ---------- expected output (groups without a harness) ----------

const show = (s) => JSON.stringify(s.length > 160 ? s.slice(0, 160) + "…" : s);
const firstNumberAfter = (text, label) => {
  const i = label ? text.indexOf(label) : 0;
  if (i < 0) return null;
  const m = /[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/.exec(text.slice(i + (label ? label.length : 0)));
  return m ? parseFloat(m[0]) : null;
};

// Returns null when every rule holds, otherwise the message of the first rule that fails.
export function checkExpect(rules, lines, exitCode, t = makeT("en")) {
  const text = lines.join("\n");
  const fold = (s, r) => r.ignore_case ? s.toLowerCase() : s;
  const trimmed = lines.map(l => l.replace(/\s+$/, ""));
  for (const r of rules || []) {
    let ok = true, why = "";
    if (r.contains !== undefined) {
      ok = fold(text, r).includes(fold(r.contains, r));
      why = t("exp_contains", { x: show(r.contains) });
    } else if (r.not_contains !== undefined) {
      ok = !fold(text, r).includes(fold(r.not_contains, r));
      why = t("exp_not_contains", { x: show(r.not_contains) });
    } else if (r.line !== undefined) {
      ok = trimmed.some(l => fold(l.trim(), r) === fold(r.line.trim(), r));
      why = t("exp_line", { x: show(r.line) });
    } else if (r.lines !== undefined) {
      const want = r.lines.map(s => s.replace(/\s+$/, ""));
      const got = trimmed.filter(l => l.trim() !== "" || !r.skip_blank);
      ok = got.join("\n").includes(want.join("\n"));
      why = t("exp_lines", { x: want.join("\n") });
    } else if (r.number !== undefined) {
      const v = firstNumberAfter(text, r.after || "");
      ok = v !== null && Math.abs(v - r.number) <= (r.tol ?? 1e-9);
      why = t("exp_number", { what: r.after ? t("exp_number_after", { x: show(r.after) }) : t("exp_number_first"), v: r.number, tol: r.tol ? ` (±${r.tol})` : "", got: v === null ? t("exp_no_number") : v });
    } else if (r.regex !== undefined) {
      ok = new RegExp(r.regex, r.flags || "").test(text);
      why = t("exp_regex");
    } else if (r.exit !== undefined) {
      ok = exitCode === r.exit;
      why = t("exp_exit", { v: r.exit, got: exitCode });
    }
    if (!ok) return r.message ? `${r.message}` : why;
  }
  return null;
}

// ---------- one full check of a lab ----------

const harnessCache = new Map();
function harnessSource(labBase, name) {
  const key = `${labBase}|${name}`;  // same check name in different labs/parts
  if (!harnessCache.has(key)) {
    const p = fetch(`${labBase}/checks/${name}.c`).then(r => {
      if (!r.ok) throw new Error(`could not load the check ${name}.c (HTTP ${r.status})`);
      return r.text();
    });
    p.catch(() => harnessCache.delete(key));
    harnessCache.set(key, p);
  }
  return harnessCache.get(key);
}

const HINT_CHECKS = {};

// files: {"grades.c": "...source..."}. onUpdate(groupId, state) is called as results come in.
export async function checkLab(lab, labBase, files, onUpdate, opts = {}) {
  const t = opts.t || makeT("en"), lang = opts.lang || "en";
  await startCompiler();
  const masked = {};
  for (const f of lab.files) masked[f] = codeMask(files[f] || "");

  await Promise.all(lab.groups.map(async (g) => {
    const state = { status: "compiling", tests: {}, statics: [], hints: [], notes: [], diagnostics: [], output: [] };
    for (const tc of g.tests) state.tests[tc.id] = { status: "waiting" };
    const push = () => onUpdate(g.id, state);
    try {
      await runGroup(g, state, push);
    } catch (e) {
      state.status = "compile_error";
      state.diagnostics = []; state.apiProblem = null;
      state.loadError = t("load_error", { msg: e.message });
      for (const tc of g.tests) state.tests[tc.id] = { status: "skipped" };
      push();
    }
  }));

  async function runGroup(g, state, push) {
    for (const s of g.static || []) {
      const ok = new RegExp(s.pattern, s.flags || "").test(masked[s.file] || "");
      state.statics.push({ id: s.id, title: s.title, pass: ok, message: ok ? "" : s.message });
    }
    for (const h of g.hints || []) {
      const m = masked[h.file] || "";
      const hit = h.check ? (HINT_CHECKS[h.check] || (() => false))(m) : new RegExp(h.pattern, "m").test(m);
      if (hit) state.hints.push(h.message);
    }

    const sources = {};
    for (const f of g.files) sources[f] = files[f] || "";
    let inputs;
    if (g.harness) {
      sources[g.harness + ".c"] = await harnessSource(labBase, g.harness);
      inputs = [g.harness + ".c"];
    } else {
      inputs = g.files.filter(f => f.endsWith(".c"));
    }
    push();

    const res = await compile(sources, inputs);
    const diags = parseDiagnostics(res.stderr || "", t, sources);
    const isStudent = (d) => d.file && g.files.includes(d.file);
    if (!res.ok || !res.wasm) {
      const errors = diags.filter(d => d.severity === "error");
      const studentErrors = errors.filter(isStudent);
      state.status = "compile_error";
      state.diagnostics = studentErrors.map(d => ({ file: d.file, line: d.line, message: [d.message, ...d.context].join("\n") }));
      if (!studentErrors.length) {
        const other = errors.length ? errors : [{ message: res.stderr || "unknown error", context: [] }];
        if (g.harness || other.some(d => d.unresolved)) {
          state.apiProblem = { hint: g.api_hint || "", details: other.map(d => d.message) };
        } else {
          state.diagnostics = other.map(d => ({ file: d.file || "", line: d.line ?? -1, message: d.message }));
        }
      }
      for (const tc of g.tests) state.tests[tc.id] = { status: "skipped" };
      push();
      return;
    }
    const warnings = diags.filter(d => d.severity === "warning" && isStudent(d));
    for (const w of warnings.slice(0, 5)) state.notes.push(t("c_warning", { file: w.file, line: w.line, msg: w.message }));

    state.status = "running";
    for (const tc of g.tests) state.tests[tc.id] = { status: "running" };
    push();

    await Promise.all(g.tests.filter(tc => tc.kind !== "mutation").map(async (tc) => {
      const r = await runProgram(res.wasm, g.harness ? [tc.id, lang] : (tc.args || []), tc.stdin || "", tc.limit || 5);
      let st;
      const timeoutMsg = () => t("timeout", { s: tc.limit || 5, hint: tc.timeout_hint || g.timeout_hint || lab.timeout_hint || t("timeout_default") });
      if (g.harness) {
        if (r.verdict) st = { status: r.verdict.pass ? "pass" : "fail", message: r.verdict.message };
        else if (r.status === "timeout") st = { status: "timeout", message: timeoutMsg() };
        else if (r.status === "crash") st = { status: "fail", message: t("crashed", { err: r.trap ? `${r.error}: ${t("trap_" + r.trap)}` : r.error }) };
        else st = { status: "fail", message: r.exitCode ? t("exited_early", { code: r.exitCode }) : t("no_result") };
      } else {
        if (r.status === "timeout") st = { status: "timeout", message: timeoutMsg() };
        else if (r.status === "crash") st = { status: "fail", message: t("prog_crashed", { err: r.trap ? `${r.error}: ${t("trap_" + r.trap)}` : r.error }) };
        else {
          const why = checkExpect(tc.expect, r.lines, r.exitCode, t);
          const input = tc.stdin ? t("exp_input", { x: show(tc.stdin.replace(/\n$/, "").replace(/\n/g, " ⏎ ")) }) : "";
          st = why ? { status: "fail", message: why + input + t("exp_printed", { x: show(r.lines.join(" ⏎ ") || t("nothing")) }) } : { status: "pass" };
        }
      }
      state.tests[tc.id] = st;
      if (g.show_output && (r.lines.length || r.errLines.length)) state.output = r.lines.concat(r.errLines.map(l => "[err] " + l)).slice(0, 200);
      push();
    }));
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
        const ms = { ...sources, [m.file]: applyMutation(sources[m.file], m) };
        const mr = await compile(ms, inputs);
        if (!mr.ok || !mr.wasm) continue;
        const rr = await runProgram(mr.wasm, g.harness ? [cfg.test, lang] : [], "", cfg.limit || 5);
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

// Errors of one file while the student types: compile it alone (no linking, no checks).
// Returns [{line, message, severity}] for that file.
export async function diagnose(files, fileName, t = makeT("en")) {
  await startCompiler();
  if (!fileName.endsWith(".c")) return [];
  const res = await compile(files, [fileName], true);
  return parseDiagnostics(res.stderr || "", t, files).filter(d => d.file === fileName && d.line > 0)
    .map(d => ({ line: d.line, message: [d.message, ...d.context.slice(0, 0)].join("\n"), severity: d.severity }));
}

// ---------- the student's own program (the "Run" button) ----------
// Not a check: the student's main runs with the input they typed, and its output is shown.

// The .c file whose main Run starts: the file open in the editor (prefer) if it has a main
// function, otherwise the first one in the lab's order that has one.
export function findMain(lab, files, prefer = null) {
  for (const f of prefer && lab.files.includes(prefer) ? [prefer, ...lab.files.filter(x => x !== prefer)] : lab.files) {
    if (!f.endsWith(".c")) continue;
    if (/\b(?:int|void)\s+main\s*\(/.test(codeMask(files[f] || ""))) return { file: f };
  }
  return null;
}

let lastRun = { key: "", res: null };
// Compiles the file with main (the other files are there for #include). The result is reused
// while the code does not change. Returns {noMain} | {ok, wasm, diagnostics, target}.
export async function compileMain(lab, labBase, files, t = makeT("en"), prefer = null) {
  const target = findMain(lab, files, prefer);
  if (!target) return { noMain: true };
  await startCompiler();
  const sources = {};
  for (const f of lab.files) sources[f] = files[f] || "";
  const key = JSON.stringify([target.file, sources]);
  if (lastRun.key === key) return lastRun.res;
  const res = await compile(sources, [target.file]);
  const diagnostics = parseDiagnostics(res.stderr || "", t, sources).filter(d => d.severity === "error")
    .map(d => ({ file: d.file, line: d.line, message: [d.message, ...d.context].join("\n") }));
  const out = { ok: !!(res.ok && res.wasm), wasm: res.wasm, diagnostics, target };
  if (out.ok) lastRun = { key, res: out };
  return out;
}

// Runs a compiled program; returns {promise, stop}. onLine({t, text}) gets each line as it is printed. The promise resolves to
// {status: "done" | "timeout" | "stopped" | "crash", lines: [{t, text}], exitCode, error}.
export function runMain(wasm, stdin, limitSec = 10, onLine = null, session = {}) {
  const w = new Worker(new URL("./c-run-worker.js", import.meta.url), { type: "module" });
  const lines = [];
  let finish;
  const promise = new Promise((resolve) => {
    let done = false;
    finish = (r) => { if (done) return; done = true; clearTimeout(timer); w.terminate(); resolve({ lines, ...r }); };
    const timer = setTimeout(() => finish({ status: "timeout" }), limitSec * 1000);
    w.onmessage = (ev) => {
      const { t, line } = ev.data;
      if (t === "exit") finish({ status: "done", exitCode: +line });
      else if (t === "exc") finish({ status: "crash", error: line, trap: ev.data.kind });
      else { const l = { t: t === "err" ? "err" : "out", text: line }; lines.push(l); onLine?.(l); }
    };
    w.onerror = (e) => finish({ status: "crash", error: e.message });
  });
  w.postMessage({ wasm, args: [], stdin: stdin || "", seed: session.seed, clockBase: session.clockBase });
  return { promise, stop: () => finish({ status: "stopped" }) };
}

// ---------- compu.tr: whole projects (every .c file is compiled and linked) ----------
export { compile as compileC };
