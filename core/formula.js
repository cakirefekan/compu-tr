// compu.tr core: a small formula language (from the BIM tool's family parameters, bim/docs/p1-spec.md §3): a
// tokenizer, a parser, a unit checker, an evaluator and the dependency/cycle analysis. Pure (no page, no state); runs
// in node. Both tools use it: the BIM tool for family parameters, 3d.compu.tr for a group's attributes.
//   parse(text, ctx)        -> Ast (throws FormulaError); ctx.names: Map(name or label or key -> key)
//   check(ast, ctx)         -> dim ("L0".."L3", "angle", "bool", "text"); ctx: {kindOf(key), scopeOf(key), derived(key), scope, self}
//   evaluate(ast, scope)    -> {v, dim}; scope: key -> {v, dim} (a function, a Map or an object); throws DOMAIN
//   deps(ast)               -> Set of keys
//   order(defs)             -> {order: keys (dependencies first), cycles: [[a, b, a], ...]}; defs: [{key, deps}]
//   canonical(ast)          -> the stored text (keys, numbers with units, "yes"/"no")
//   display(ast, labelOf, lang) -> the shown text
//   compile(text, ctx)      -> {ast, canonical, deps, dim}; ctx.kind: the value's kind, the result must fit it
// Values: lengths in cm (2 m -> 200), angles in degrees. A number without a unit is a plain number: it is never given
// one ("Width + 10" is a UNITS error that suggests "10 cm").
// A kind (what a named value is) -> the dimension a formula value of it has; a kind not here takes no formulas
// (a tool may have more kinds: the BIM tool's material, level and choice)
export const DIM = { length: "L1", area: "L2", volume: "L3", angle: "angle", number: "L0", integer: "L0", yesno: "bool", text: "text" };

export class FormulaError extends Error {
  constructor(code, pos = 0, len = 0, args = {}) {
    super(code + (args.name ? " " + args.name : "") + (args.hint ? " (" + args.hint + ")" : ""));
    this.name = "FormulaError"; this.code = code; this.pos = pos; this.len = len; this.key = "err.formula." + code; this.args = args;
  }
}
const fail = (code, node, args) => { throw new FormulaError(code, node?.pos ?? 0, node?.len ?? 0, args); };

// name -> arity (-1: one or more)
export const FUNCTIONS = { sqrt: 1, abs: 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, round: 1, roundup: 1, rounddown: 1, pi: 0, if: 3, and: -1, or: -1, not: 1 };
const LATER = new Set(["log", "ln", "exp"]);            // the program has these; ours does not (yet)
const BOOLS = { yes: true, no: false, evet: true, "hayır": false, hayir: false };
const WORD = /[\p{L}\p{N}_]/u;
export const RESERVED = new Set([...Object.keys(FUNCTIONS), ...LATER, ...Object.keys(BOOLS)]);

// ---------- tokens ----------
function tokens(text, names) {
  const out = [], list = [...names.keys()].sort((a, b) => b.length - a.length);
  let i = 0;
  const at = (k) => text[k] ?? "", word = (k) => WORD.test(at(k));
  while (i < text.length) {
    const c = text[i];
    if (/\s/.test(c)) { i++; continue; }
    const two = text.slice(i, i + 2);
    if (["<=", ">=", "<>", "!="].includes(two)) throw new FormulaError("NOT_IMPLEMENTED", i, 2, { name: two, hint: two === "<=" ? "not(a > b)" : two === ">=" ? "not(a < b)" : "not(a = b)" });
    if ("+-*/^(),;<>=".includes(c)) { out.push({ t: "op", v: c, pos: i, len: 1 }); i++; continue; }
    if (c === '"') { const j = text.indexOf('"', i + 1); if (j < 0) throw new FormulaError("SYNTAX", i, text.length - i, { hint: '"' }); out.push({ t: "str", v: text.slice(i + 1, j), pos: i, len: j - i + 1 }); i = j + 1; continue; }
    if (/\d/.test(c) || (c === "." && /\d/.test(at(i + 1)))) {
      const m = /^\d*(?:\.\d+)?/.exec(text.slice(i)); let j = i + m[0].length;
      if (text[j] === "." ) throw new FormulaError("SYNTAX", j, 1);
      const v = Number(m[0]); let unit = null, k = j;
      while (/[ \t]/.test(at(k))) k++;
      const u = /^(mm|cm|m|deg|°)/.exec(text.slice(k));
      if (u && (u[1] === "°" || !word(k + u[1].length))) { unit = u[1] === "deg" ? "°" : u[1]; j = k + u[1].length; }
      out.push({ t: "num", v, unit, pos: i, len: j - i }); i = j; continue;
    }
    if (word(i)) {
      let j = i; while (word(j)) j++;
      const w = text.slice(i, j), lw = w.toLocaleLowerCase("en");
      let name = null;
      for (const n of list) if (text.startsWith(n, i) && !word(i + n.length)) { name = n; break; }
      let k = j; while (/\s/.test(at(k))) k++;
      const call = at(k) === "(";
      const kw = lw in FUNCTIONS || lw in BOOLS || lw === "hayır";
      // (a parameter may not be called like a function or a yes/no word: model.js refuses such names)
      if (name && (name.length > w.length || !kw)) { out.push({ t: "name", key: names.get(name), text: name, pos: i, len: name.length }); i += name.length; continue; }
      if (kw) { out.push(lw in BOOLS ? { t: "bool", v: BOOLS[lw], pos: i, len: w.length } : { t: "fn", v: lw, pos: i, len: w.length }); i = j; continue; }
      if (call) throw new FormulaError(LATER.has(lw) ? "NOT_IMPLEMENTED" : "UNKNOWN_FUNCTION", i, w.length, { name: w });
      throw new FormulaError("UNKNOWN_NAME", i, w.length, { name: w });
    }
    throw new FormulaError("SYNTAX", i, 1, { name: c });
  }
  out.push({ t: "end", pos: text.length, len: 0 });
  return out;
}

// ---------- parser ----------
const span = (a, b) => ({ pos: a.pos, len: b.pos + b.len - a.pos });
export function parse(text, ctx = {}) {
  const names = ctx.names instanceof Map ? ctx.names : new Map(Object.entries(ctx.names || {}));
  const T = tokens(String(text), names);
  if (T.length === 1) throw new FormulaError("SYNTAX", 0, 0, { hint: "empty" });
  let k = 0;
  const peek = () => T[k], next = () => T[k++];
  const isOp = (v) => peek().t === "op" && peek().v === v;
  const isFn = (v) => peek().t === "fn" && peek().v === v;
  const expect = (v) => { if (!isOp(v)) fail("SYNTAX", peek(), { hint: v }); return next(); };
  function logic(word, sub) {
    let a = sub();
    while (isFn(word) && !(T[k + 1].t === "op" && T[k + 1].v === "(")) {
      next(); const b = sub();
      a = a.t === "call" && a.f === word && a.infix ? { ...a, args: [...a.args, b], ...span(a, b) } : { t: "call", f: word, args: [a, b], infix: true, ...span(a, b) };
    }
    return a;
  }
  const or = () => logic("or", and), and = () => logic("and", cmp);
  function cmp() {
    const a = sum();
    if (isOp("<") || isOp(">") || isOp("=")) { const op = next().v, b = sum(); if (isOp("<") || isOp(">") || isOp("=")) fail("SYNTAX", peek()); return { t: "cmp", op, a, b, ...span(a, b) }; }
    return a;
  }
  function sum() { let a = prod(); while (isOp("+") || isOp("-")) { const op = next().v, b = prod(); a = { t: "bin", op, a, b, ...span(a, b) }; } return a; }
  function prod() { let a = unary(); while (isOp("*") || isOp("/")) { const op = next().v, b = unary(); a = { t: "bin", op, a, b, ...span(a, b) }; } return a; }
  function unary() { if (isOp("-")) { const m = next(), a = unary(); return { t: "neg", a, ...span(m, a) }; } return pow(); }
  function pow() { const a = atom(); if (isOp("^")) { next(); const b = unary(); return { t: "bin", op: "^", a, b, ...span(a, b) }; } return a; }
  function atom() {
    const x = peek();
    if (x.t === "num") { next(); return { t: "num", v: x.v, unit: x.unit, pos: x.pos, len: x.len }; }
    if (x.t === "name") { next(); return { t: "name", key: x.key, pos: x.pos, len: x.len }; }
    if (x.t === "bool") { next(); return { t: "bool", v: x.v, pos: x.pos, len: x.len }; }
    if (x.t === "str") { next(); return { t: "str", v: x.v, pos: x.pos, len: x.len }; }
    if (x.t === "op" && x.v === "(") { next(); const e = or(); const close = expect(")"); return { ...e, paren: true, pos: x.pos, len: close.pos + 1 - x.pos, inner: { pos: e.pos, len: e.len } }; }
    if (x.t === "fn") {
      next();
      if (x.v === "pi" && !isOp("(")) return { t: "call", f: "pi", args: [], pos: x.pos, len: x.len };
      if (!isOp("(")) fail("SYNTAX", x, { hint: x.v + "(...)" });
      next(); const args = [];
      if (!isOp(")")) { args.push(or()); while (isOp(",") || isOp(";")) { next(); args.push(or()); } }
      const close = expect(")"), want = FUNCTIONS[x.v], node = { t: "call", f: x.v, args, pos: x.pos, len: close.pos + 1 - x.pos };
      if (want >= 0 ? args.length !== want : args.length < 1) fail("ARITY", node, { name: x.v, want: want >= 0 ? want : 1 });
      return node;
    }
    fail("SYNTAX", x, x.t === "end" ? { hint: "end" } : { name: x.v });
  }
  const ast = or();
  if (peek().t !== "end") fail("SYNTAX", peek(), { name: peek().v });
  return ast;
}

// ---------- dimensions ----------
const L = (d) => (typeof d === "string" && d[0] === "L" ? Number(d.slice(1)) : null);
const isNum = (d) => L(d) !== null;
const bare = (n) => n.t === "num" && !n.unit ? n : n.t === "neg" ? bare(n.a) : null;
// the hint for a bare number next to a dimension: "10 cm", "30°"
function hint(n, other) { const b = bare(n); if (!b) return {}; return other === "L1" ? { hint: b.v + " cm" } : other === "angle" ? { hint: b.v + "°" } : {}; }
function opDim(node, da, db) {
  const { op, a, b } = node;
  const units = (extra = {}) => fail("UNITS", node, { op, a: da, b: db, ...extra });
  switch (op) {
    case "+": case "-":
      if (da === db && (isNum(da) || da === "angle")) return da;
      return units(isNum(da) && L(da) === 0 ? hint(a, db) : isNum(db) && L(db) === 0 ? hint(b, da) : {});
    case "*":
      if (isNum(da) && isNum(db)) { const s = L(da) + L(db); return s <= 3 ? "L" + s : units(); }
      if ((da === "angle" && db === "L0") || (da === "L0" && db === "angle")) return "angle";
      return units();
    case "/":
      if (isNum(da) && isNum(db)) { const s = L(da) - L(db); return s >= 0 ? "L" + s : units(); }
      if (da === "angle" && db === "L0") return "angle";
      if (da === "angle" && db === "angle") return "L0";
      return units();
    case "^": {
      if (da === "L0" && db === "L0") return "L0";
      const e = constInt(b);
      if (isNum(da) && e !== null) { const s = L(da) * e; return s >= 0 && s <= 3 ? "L" + s : units(); }
      return units();
    }
  }
}
const constInt = (n) => (n.t === "num" && !n.unit && Number.isInteger(n.v) ? n.v : n.t === "neg" ? (constInt(n.a) === null ? null : -constInt(n.a)) : null);
function callDim(node, ds) {
  const { f, args } = node, units = (extra = {}) => fail("UNITS", node, { name: f, ...extra });
  switch (f) {
    case "sqrt": { const l = L(ds[0]); if (l === null || l % 2) return units(); return "L" + l / 2; }
    case "abs": case "round": case "roundup": case "rounddown": return isNum(ds[0]) || ds[0] === "angle" ? ds[0] : units();
    case "sin": case "cos": case "tan": return ds[0] === "angle" ? "L0" : units(hint(args[0], "angle"));
    case "asin": case "acos": case "atan": return ds[0] === "L0" ? "angle" : units();
    case "pi": return "L0";
    case "and": case "or": case "not": return ds.every(d => d === "bool") ? "bool" : units();
    case "if":
      if (ds[0] !== "bool") return units();
      if (ds[1] !== ds[2]) return units(isNum(ds[1]) && L(ds[1]) === 0 ? hint(args[1], ds[2]) : isNum(ds[2]) && L(ds[2]) === 0 ? hint(args[2], ds[1]) : {});
      return ds[1];
  }
  fail("UNKNOWN_FUNCTION", node, { name: f });
}
const numDim = (n) => (n.unit === "°" ? "angle" : n.unit ? "L1" : "L0");
export function check(ast, ctx = {}) {
  const walk = (n) => {
    switch (n.t) {
      case "num": return numDim(n);
      case "bool": return "bool";
      case "str": return "text";
      case "name": {
        if (ctx.self !== undefined && n.key === ctx.self) fail("SELF", n, { name: n.key });
        const kind = ctx.kindOf ? ctx.kindOf(n.key) : "number";
        if (kind === undefined) fail("UNKNOWN_NAME", n, { name: n.key });
        const d = DIM[kind]; if (!d) fail("KIND", n, { name: n.key, kind });
        if (ctx.derived && ctx.derived(n.key)) fail("DERIVED", n, { name: n.key });
        if (ctx.scope === "type" && ctx.scopeOf && ctx.scopeOf(n.key) === "instance") fail("SCOPE", n, { name: n.key });
        return d;
      }
      case "neg": { const d = walk(n.a); return isNum(d) || d === "angle" ? d : fail("UNITS", n, { op: "-" }); }
      case "bin": return opDim(n, walk(n.a), walk(n.b));
      case "cmp": {
        const da = walk(n.a), db = walk(n.b);
        if (da !== db) fail("UNITS", n, { op: n.op, a: da, b: db, ...(isNum(da) && L(da) === 0 ? hint(n.a, db) : isNum(db) && L(db) === 0 ? hint(n.b, da) : {}) });
        if (da === "bool" || (da === "text" && n.op !== "=")) fail("UNITS", n, { op: n.op });
        return "bool";
      }
      case "call": return callDim(n, n.args.map(walk));
    }
    fail("SYNTAX", n);
  };
  return walk(ast);
}

// ---------- values ----------
const CM = { mm: 0.1, cm: 1, m: 100 };
const RAD = Math.PI / 180;
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
// round half away from zero: round(3.5) = 4, round(-3.7) = -4 (behaviour-map.md §3)
const roundAway = (x) => Math.sign(x) * Math.round(Math.abs(x));
export function evaluate(ast, scope) {
  const get = typeof scope === "function" ? scope : scope instanceof Map ? (k) => scope.get(k) : (k) => scope?.[k];
  const domain = (n, why) => fail("DOMAIN", n, { why });
  const fin = (n, x) => (Number.isFinite(x) ? x : domain(n, "finite"));
  const walk = (n) => {
    switch (n.t) {
      case "num": return { v: n.unit && n.unit !== "°" ? n.v * CM[n.unit] : n.v, dim: numDim(n) };
      case "bool": return { v: n.v, dim: "bool" };
      case "str": return { v: n.v, dim: "text" };
      case "name": { const x = get(n.key); if (!x || x.v === undefined || x.v === null) domain(n, "missing"); return x; }
      case "neg": { const a = walk(n.a); return { v: -a.v, dim: a.dim }; }
      case "bin": {
        const a = walk(n.a), b = walk(n.b), dim = opDim(n, a.dim, b.dim);
        switch (n.op) {
          case "+": return { v: fin(n, a.v + b.v), dim };
          case "-": return { v: fin(n, a.v - b.v), dim };
          case "*": return { v: fin(n, a.v * b.v), dim };
          case "/": if (b.v === 0) domain(n, "zero"); return { v: fin(n, a.v / b.v), dim };
          case "^": return { v: fin(n, a.v ** b.v), dim };
        }
        break;
      }
      case "cmp": {
        const a = walk(n.a), b = walk(n.b);
        const v = n.op === "=" ? (typeof a.v === "number" ? close(a.v, b.v) : a.v === b.v) : n.op === "<" ? a.v < b.v && !close(a.v, b.v) : a.v > b.v && !close(a.v, b.v);
        return { v, dim: "bool" };
      }
      case "call": {
        if (n.f === "if") { const c = walk(n.args[0]); return walk(n.args[c.v ? 1 : 2]); }
        if (n.f === "and") { const xs = n.args.map(walk); return { v: xs.every(x => x.v), dim: "bool" }; }
        if (n.f === "or") { const xs = n.args.map(walk); return { v: xs.some(x => x.v), dim: "bool" }; }
        if (n.f === "not") return { v: !walk(n.args[0]).v, dim: "bool" };
        if (n.f === "pi") return { v: Math.PI, dim: "L0" };
        const a = walk(n.args[0]), dim = callDim(n, [a.dim]), x = a.v;
        switch (n.f) {
          case "sqrt": if (x < 0) domain(n, "negative"); return { v: Math.sqrt(x), dim };
          case "abs": return { v: Math.abs(x), dim };
          case "round": return { v: roundAway(x), dim };
          case "roundup": return { v: Math.ceil(x - 1e-12), dim };
          case "rounddown": return { v: Math.floor(x + 1e-12), dim };
          case "sin": return { v: Math.sin(x * RAD), dim };
          case "cos": return { v: Math.cos(x * RAD), dim };
          case "tan": { const v = Math.tan(x * RAD); if (Math.abs(Math.cos(x * RAD)) < 1e-12) domain(n, "tan"); return { v, dim }; }
          case "asin": if (x < -1 || x > 1) domain(n, "range"); return { v: Math.asin(x) / RAD, dim };
          case "acos": if (x < -1 || x > 1) domain(n, "range"); return { v: Math.acos(x) / RAD, dim };
          case "atan": return { v: Math.atan(x) / RAD, dim };
        }
      }
    }
    fail("SYNTAX", n);
  };
  return walk(ast);
}
// a stored parameter value as the evaluator wants it
export const valueOf = (kind, v) => ({ v, dim: DIM[kind] });

// ---------- dependencies ----------
export function deps(ast, out = new Set()) {
  if (ast.t === "name") out.add(ast.key);
  for (const c of [ast.a, ast.b, ...(ast.args || [])]) if (c) deps(c, out);
  return out;
}
// Tarjan's strongly connected components over defs [{key, deps}]; keys not in defs are values (no edge)
export function order(defs) {
  const by = new Map(defs.map(d => [d.key, [...(d.deps || [])].filter(k => k !== undefined)]));
  const keys = defs.map(d => d.key), index = new Map(), low = new Map(), on = new Set(), stack = [], sccs = [];
  let n = 0;
  const strong = (v) => {
    index.set(v, n); low.set(v, n); n++; stack.push(v); on.add(v);
    for (const w of by.get(v)) {
      if (!by.has(w)) continue;
      if (!index.has(w)) { strong(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (low.get(v) === index.get(v)) { const c = []; let w; do { w = stack.pop(); on.delete(w); c.push(w); } while (w !== v); sccs.push(c); }
  };
  for (const k of keys) if (!index.has(k)) strong(k);
  const bad = new Set(), cycles = [];
  for (const c of sccs) {
    if (c.length === 1 && !by.get(c[0]).includes(c[0])) continue;
    const inC = new Set(c); c.forEach(k => bad.add(k));
    const start = keys.find(k => inC.has(k));
    // a path from start back to start inside the component
    const path = [start], seen = new Set([start]);
    const go = (v) => { for (const w of by.get(v)) { if (w === start) { path.push(start); return true; } if (inC.has(w) && !seen.has(w)) { seen.add(w); path.push(w); if (go(w)) return true; path.pop(); } } return false; };
    go(start); cycles.push(path);
  }
  // dependencies first, in the order of defs where free to choose
  const done = new Set(), out = [];
  const visit = (k) => { if (done.has(k) || bad.has(k) || !by.has(k)) return; done.add(k); for (const w of by.get(k)) visit(w); if (![...by.get(k)].some(w => bad.has(w))) out.push(k); else bad.add(k); };
  for (const k of keys) visit(k);
  return { order: out, cycles };
}

// ---------- text ----------
const PREC = { or: 1, and: 2, cmp: 3, "+": 4, "-": 4, "*": 5, "/": 5, neg: 6, "^": 7, atom: 8 };
const precOf = (n) => (n.t === "bin" ? PREC[n.op] : n.t === "cmp" ? PREC.cmp : n.t === "neg" ? PREC.neg : n.t === "call" && n.infix ? PREC[n.f] : PREC.atom);
// a number as the tokenizer reads it back: digits and a point, never an exponent (1e-7 -> "0.0000001")
export function fmtNum(v) {
  const x = Math.round(v * 1e9) / 1e9, s = String(x);
  if (!/e/i.test(s)) return s;
  if (Math.abs(x) >= 1e21) return BigInt(Math.round(x)).toString();
  return x.toFixed(9).replace(/0+$/, "").replace(/\.$/, "");
}
function print(n, nameOf, lang) {
  const p = (c, min) => { const s = print(c, nameOf, lang); return precOf(c) < min ? "(" + s + ")" : s; };
  switch (n.t) {
    case "num": return fmtNum(n.v) + (n.unit === "°" ? "°" : n.unit ? " " + n.unit : "");
    case "bool": return lang === "tr" ? (n.v ? "evet" : "hayır") : n.v ? "yes" : "no";
    case "str": return '"' + n.v + '"';
    case "name": return nameOf(n.key);
    case "neg": return "-" + p(n.a, PREC.neg);
    case "bin": {
      const q = PREC[n.op];
      if (n.op === "^") return p(n.a, PREC.atom) + " ^ " + p(n.b, PREC.neg);
      return p(n.a, q) + " " + n.op + " " + p(n.b, q + 1);
    }
    case "cmp": return p(n.a, PREC.cmp + 1) + " " + n.op + " " + p(n.b, PREC.cmp + 1);
    case "call":
      if (n.infix) return n.args.map(a => p(a, PREC[n.f] + 1)).join(" " + n.f + " ");
      if (n.f === "pi") return "pi()";
      return n.f + "(" + n.args.map(a => print(a, nameOf, lang)).join(", ") + ")";
  }
  return "";
}
export const canonical = (ast) => print(ast, (k) => k, "en");
export const display = (ast, labelOf = (k) => k, lang = "en") => print(ast, labelOf, lang);

// parse + check + the result's kind
export function compile(text, ctx = {}) {
  const ast = parse(text, ctx), dim = check(ast, ctx);
  if (ctx.kind) {
    const want = DIM[ctx.kind];
    if (!want) throw new FormulaError("KIND", 0, String(text).length, { kind: ctx.kind });
    if (want !== dim) throw new FormulaError("KIND", ast.pos, ast.len, { want, got: dim, ...(dim === "L0" ? hint(ast, want) : {}) });
  }
  return { ast, canonical: canonical(ast), deps: deps(ast), dim };
}
// a value computed for a parameter of this kind (integer: rounded)
export function toKind(kind, x) {
  if (kind === "integer") return Math.round(x.v);
  return x.v;
}
