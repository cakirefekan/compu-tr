// Mutation testing of the student's own tests: small, deliberate bugs ("mutants") are made in the
// student's OWN code (never in a reference solution). Good tests notice some of them (a FAIL line,
// a crash or a hang); fake PASS lines and checks that are always true notice none.
//
// config (on a check group): {"test": "<harness test that fails when a student test fails>",
//   "targets": [{"file": "X.java", "methods": ["m1", "m2"]}], "max": 8, "min_killed": 3, "limit": 8}
import { codeMask } from "./engine.js";

// Operators: [name, regex on masked code (match = the text to replace), replacement]
const OPS = [
  ["rel", /<=/g, "<"], ["rel", />=/g, ">"],
  ["rel", /(?<![<\-=!])<(?![<=])(?=\s*[\w(-])/g, "<="], ["rel", /(?<![>\-=!])>(?![>=])(?=\s*[\w(-])/g, ">="],
  ["eq", /==/g, "!="], ["eq", /!=/g, "=="],
  ["logic", /&&/g, "||"], ["logic", /\|\|/g, "&&"],
  ["arith", /(?<=[\w)\]]\s*)\+(?![+=])(?=\s*[\w(])/g, "-"], ["arith", /(?<=[\w)\]]\s*)-(?![-=>])(?=\s*[\w(])/g, "+"],
  ["arith", /(?<=[\w)\]]\s*)\*(?!=)(?=\s*[\w(])/g, "/"], ["arith", /\+=/g, "-="], ["arith", /-=/g, "+="],
  ["const", /(?<![\w.])0(?![\w.])/g, "1"], ["const", /(?<![\w.])1(?![\w.])/g, "0"],
  ["const", /\btrue\b/g, "false"], ["const", /\bfalse\b/g, "true"],
];

// [start, end) ranges of the bodies of the named methods/functions (whole file if none named;
// for C, main is left out: the tests do not run it).
function regions(mask, methods, isC) {
  const out = [];
  const bodyAt = (open) => {
    let depth = 0;
    for (let i = open; i < mask.length; i++) {
      if (mask[i] === "{") depth++;
      else if (mask[i] === "}" && --depth === 0) return [open + 1, i];
    }
    return null;
  };
  if (methods && methods.length) {
    for (const name of methods) {
      const re = new RegExp(`\\b${name}\\s*\\(`, "g");
      let m;
      while ((m = re.exec(mask))) {
        // a definition: (...) then optional "throws X" then "{"
        let i = m.index + m[0].length, depth = 1;
        while (i < mask.length && depth) { if (mask[i] === "(") depth++; else if (mask[i] === ")") depth--; i++; }
        const rest = /^\s*(?:throws\s+[\w.,\s<>]+)?\{/.exec(mask.slice(i, i + 200));
        if (!rest) continue;
        const b = bodyAt(i + rest[0].length - 1);
        if (b) out.push({ name, from: b[0], to: b[1] });
      }
    }
  } else {
    out.push({ name: "", from: 0, to: mask.length });
    if (isC) {
      const m = /\bmain\s*\([^)]*\)\s*\{/.exec(mask);
      if (m) { const b = bodyAt(m.index + m[0].length - 1); if (b) { out.length = 0; out.push({ name: "", from: 0, to: m.index }, { name: "", from: b[1] + 1, to: mask.length }); } }
    }
  }
  return out;
}

const lineOf = (code, pos) => code.slice(0, pos).split("\n").length;

// All candidate mutations of one file, spread over operator kinds and positions.
export function mutantsOf(code, file, methods) {
  const isC = /\.(c|h)$/.test(file);
  let mask = codeMask(code);
  if (isC) mask = mask.replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length)); // no #include/#define
  const cands = [];
  for (const r of regions(mask, methods, isC)) {
    const part = mask.slice(r.from, r.to);
    for (const [kind, re, rep] of OPS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(part))) {
        const at = r.from + m.index;
        cands.push({ file, kind, at, len: m[0].length, from: code.slice(at, at + m[0].length), to: rep, method: r.name, line: lineOf(code, at) });
        if (m[0].length === 0) re.lastIndex++;
      }
    }
  }
  // the same position may match two operators (e.g. "<=" and "<"): keep the first
  const seen = new Set();
  return cands.filter(c => { const k = c.at; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.at - b.at);
}

// Deterministic selection: round-robin over operator kinds, spread over the file.
export function pickMutants(cands, n) {
  const byKind = {};
  for (const c of cands) (byKind[c.kind] ||= []).push(c);
  const kinds = Object.keys(byKind);
  const pick = [], idx = Object.fromEntries(kinds.map(k => [k, 0]));
  // spread inside each kind: take every step-th candidate
  const order = Object.fromEntries(kinds.map(k => {
    const a = byKind[k], step = Math.max(1, Math.floor(a.length / Math.ceil(n / kinds.length + 1)));
    const spread = [];
    for (let i = 0; i < a.length; i += step) spread.push(a[i]);
    for (const c of a) if (!spread.includes(c)) spread.push(c);
    return [k, spread];
  }));
  while (pick.length < n && kinds.some(k => idx[k] < order[k].length)) {
    for (const k of kinds) if (pick.length < n && idx[k] < order[k].length) pick.push(order[k][idx[k]++]);
  }
  return pick;
}

export function apply(code, m) {
  return code.slice(0, m.at) + m.to + code.slice(m.at + m.len);
}

// Candidates for a group's mutation config, in trying order (more than max: some may not compile).
export function plan(cfg, files) {
  const all = [];
  for (const tg of cfg.targets || []) {
    const code = files[tg.file] || "";
    if (code.trim()) all.push(...mutantsOf(code, tg.file, tg.methods));
  }
  const max = cfg.max || 8;
  const first = pickMutants(all, max);
  return first.concat(all.filter(c => !first.includes(c)));
}

// How a mutant run counts. With the harness's "##OWN-RESULT## pass=P fail=F crashed=C" line, a
// mutant is caught only when one of the student's own tests printed FAIL; a mutant that just
// makes the code crash or hang is dropped (any test that calls the code would "catch" it, so it
// says nothing about the tests). Without that line (old harnesses: cfg.evidence = "verdict") the
// harness verdict decides.
export function classify(cfg, rr) {
  if (cfg.evidence === "verdict") return rr.verdict && rr.verdict.pass ? "survived" : "killed";
  const own = rr.own;
  if (!own) return "dropped";                       // timeout or crash before the tests finished
  if (own.fail > 0) return "killed";
  return own.crashed ? "dropped" : "survived";
}

// Turns the results into a check result {status, message}.
export function verdict(cfg, tried, t, dropped = []) {
  const k = tried.filter(x => x.killed).length, n = tried.length, min = Math.min(cfg.min_killed || 3, n);
  const note = dropped.length ? " " + t("mut_dropped", { d: dropped.length }) : "";
  if (!n) return { status: "fail", message: t(dropped.length ? "mut_all_dropped" : "mut_none", { where: (cfg.targets || []).map(x => x.file).join(", "), d: dropped.length }) };
  if (k >= min) return { status: "pass", message: t("mut_ok", { k, n }) + note };
  const missed = tried.filter(x => !x.killed).slice(0, 5).map(x => "• " + t("mut_change", { line: x.m.line, m: x.m.method ? t("mut_in", { m: x.m.method }) : "", from: x.m.from, to: x.m.to }) + (x.m.file && (cfg.targets || []).length > 1 ? ` [${x.m.file}]` : ""));
  return { status: "fail", message: `${t("mut_fail", { k, n, min })}${note}\n${t("mut_missed")}\n${missed.join("\n")}\n${t("mut_advice")}` };
}
