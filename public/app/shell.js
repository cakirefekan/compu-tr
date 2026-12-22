// The terminal's command language: the POSIX shell (sh), with the bash additions that course
// scripts use. This file reads the text into a tree; sh-run.js runs it.
//
//   lists:      a ; b   a & b   a && b   a || b   ! a   a | b   a |& b
//   compound:   { list; }  ( list )  if/elif/else/fi  while/until ... do ... done
//               for x in w...; do ... done   for ((i=0; i<n; i++)); do ... done
//               case w in p1|p2) ... ;; esac   name() { ... }   function name { ... }
//               (( arithmetic ))   [[ test ]]
//   words:      '...'  "..."  $'...'  \x  $name ${name...}  $(...)  `...`  $((...))  ~  globs
//               a=(x y) arrays, ${a[i]} ${a[@]} ${#a[@]}
//   redirects:  < > >> >| <> <& >& &> &>> 2>&1 <<EOF <<-EOF <<<word
//
// parse(text) -> tree, or throws ParseError; err.incomplete is true when the text only needs more
// lines (an open quote, an unfinished if, a here-document without its end line, a trailing |).

export class ParseError extends Error {
  constructor(msg, incomplete = false) { super(msg); this.incomplete = incomplete; }
}
const incomplete = (what) => new ParseError(what, true);

export const RESERVED = new Set(["if", "then", "else", "elif", "fi", "do", "done", "case", "esac", "while", "until", "for", "in", "{", "}", "!", "function", "[[", "]]", "time"]);
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const META = " \t\n;&|<>()";

// ---------- words ----------
// A word is a list of parts:
//   {k: "lit", v, q}           text; q: 0 unquoted, 1 quoted literally ('..', \x, $'..'), 2 in "..."
//   {k: "param", name, sub, op, arg, rep, off, len, q}
//                              $x ${x} ${x:-w} ${#x} ${x%p} ${x/p/r} ${x:1:2} ${a[i]} ${!x}
//   {k: "cmd", src, q}         $(...) `...`
//   {k: "arith", src, q}       $((...))
//   {k: "array", src}          the (...) of a=(...)

// reads one word from s at i; returns {parts, end}
function readWord(s, i) {
  const parts = [];
  let lit = "";
  const flush = () => { if (lit) { parts.push({ k: "lit", v: lit, q: 0 }); lit = ""; } };
  while (i < s.length) {
    const c = s[i];
    if (META.includes(c)) {
      // a=( ... ): an array, read whole
      if (c === "(" && parts.length === 0 && /^[A-Za-z_][A-Za-z0-9_]*(\[[^\]]*\])?\+?=$/.test(lit)) {
        const end = matchParen(s, i + 1);
        flush();
        parts.push({ k: "array", src: s.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
      break;
    }
    if (c === "\\") {
      if (i + 1 >= s.length) throw incomplete("\\");
      if (s[i + 1] === "\n") { i += 2; continue; }
      flush(); parts.push({ k: "lit", v: s[i + 1], q: 1 }); i += 2; continue;
    }
    if (c === "'") {
      const j = s.indexOf("'", i + 1);
      if (j < 0) throw incomplete("'");
      flush(); parts.push({ k: "lit", v: s.slice(i + 1, j), q: 1 }); i = j + 1; continue;
    }
    if (c === "$" && s[i + 1] === "'") {
      const { text, end } = ansiC(s, i + 2);
      flush(); parts.push({ k: "lit", v: text, q: 1 }); i = end; continue;
    }
    if (c === '"') {
      flush();
      const r = readDquote(s, i + 1);
      parts.push(...r.parts);
      if (!r.parts.length) parts.push({ k: "lit", v: "", q: 2 });
      i = r.end; continue;
    }
    if (c === "$" || c === "`") {
      const r = readDollar(s, i, 0);
      if (r) { flush(); parts.push(r.part); i = r.end; continue; }
    }
    lit += c; i++;
  }
  flush();
  return { parts, end: i };
}

// "..." contents from i (after the opening quote); returns {parts, end (after the closing quote)}
function readDquote(s, i) {
  const parts = [];
  let lit = "";
  const flush = () => { if (lit) { parts.push({ k: "lit", v: lit, q: 2 }); lit = ""; } };
  for (;;) {
    if (i >= s.length) throw incomplete('"');
    const c = s[i];
    if (c === '"') { flush(); return { parts, end: i + 1 }; }
    if (c === "\\") {
      const d = s[i + 1];
      if (d === undefined) throw incomplete('"');
      if (d === "\n") { i += 2; continue; }
      if ("$`\"\\".includes(d)) { lit += d; i += 2; continue; }
      lit += c; i++; continue;
    }
    if (c === "$" || c === "`") {
      const r = readDollar(s, i, 2);
      if (r) { flush(); parts.push(r.part); i = r.end; continue; }
    }
    lit += c; i++;
  }
}

// a here-document's body: only \ $ ` are special
export function heredocParts(body) {
  const parts = [];
  let lit = "", i = 0;
  const flush = () => { if (lit) { parts.push({ k: "lit", v: lit, q: 2 }); lit = ""; } };
  while (i < body.length) {
    const c = body[i];
    if (c === "\\" && i + 1 < body.length && "$`\\\n".includes(body[i + 1])) {
      if (body[i + 1] !== "\n") lit += body[i + 1];
      i += 2; continue;
    }
    if (c === "$" || c === "`") {
      const r = readDollar(body, i, 2);
      if (r) { flush(); parts.push(r.part); i = r.end; continue; }
    }
    lit += c; i++;
  }
  flush();
  return parts;
}

// $... or `...` at i; null when the $ is only a $
function readDollar(s, i, q) {
  if (s[i] === "`") {
    let j = i + 1, src = "";
    for (;;) {
      if (j >= s.length) throw incomplete("`");
      if (s[j] === "\\" && j + 1 < s.length && "`$\\".includes(s[j + 1])) { src += s[j + 1]; j += 2; continue; }
      if (s[j] === "`") break;
      src += s[j++];
    }
    return { part: { k: "cmd", src, q }, end: j + 1 };
  }
  const d = s[i + 1];
  if (d === "(" && s[i + 2] === "(") {
    // $(( ... )): arithmetic, unless it is $( (subshell) )
    const end = matchArith(s, i + 3);
    if (end >= 0) return { part: { k: "arith", src: s.slice(i + 3, end), q }, end: end + 2 };
  }
  if (d === "(") {
    const end = matchParen(s, i + 2);
    return { part: { k: "cmd", src: s.slice(i + 2, end), q }, end: end + 1 };
  }
  if (d === "{") {
    const end = matchBrace(s, i + 2);
    return { part: paramExpr(s.slice(i + 2, end), q), end: end + 1 };
  }
  if (d !== undefined && /[A-Za-z_]/.test(d)) {
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i + 1));
    return { part: { k: "param", name: m[0], q }, end: i + 1 + m[0].length };
  }
  if (d !== undefined && /[0-9@*#?$!-]/.test(d)) return { part: { k: "param", name: d, q }, end: i + 2 };
  return null;
}

// the inside of ${...}
function paramExpr(t, q) {
  let m = /^#([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*#?$!-])(\[[^\]]*\])?$/.exec(t);
  if (m && t !== "#") return { k: "param", name: m[1], sub: m[2] ? m[2].slice(1, -1) : null, op: "len", q };
  m = /^!([A-Za-z_][A-Za-z0-9_]*)(\[[@*]\])?$/.exec(t);
  if (m) return m[2] ? { k: "param", name: m[1], op: "keys", q } : { k: "param", name: m[1], op: "indirect", q };
  m = /^([A-Za-z_][A-Za-z0-9_]*|[0-9]+|[@*#?$!-])(\[[^\]]*\])?/.exec(t);
  if (!m) throw new ParseError("${" + t + "}: bad substitution");
  const name = m[1], sub = m[2] ? m[2].slice(1, -1) : null;
  const rest = t.slice(m[0].length);
  if (!rest) return { k: "param", name, sub, q };
  for (const op of [":-", ":=", ":?", ":+", "-", "=", "?", "+", "%%", "%", "##", "#", "//", "/#", "/%", "/", "^^", "^", ",,", ","]) {
    if (!rest.startsWith(op)) continue;
    const argText = rest.slice(op.length);
    if (op[0] === "/") {
      // pattern/replacement: the first unescaped / splits them
      let k = 0, pat = "";
      for (; k < argText.length; k++) {
        if (argText[k] === "\\" && k + 1 < argText.length) { pat += argText[k] + argText[k + 1]; k++; continue; }
        if (argText[k] === "/") break;
        pat += argText[k];
      }
      return { k: "param", name, sub, op, arg: wordOf(pat), rep: k < argText.length ? wordOf(argText.slice(k + 1)) : [], q };
    }
    return { k: "param", name, sub, op, arg: wordOf(argText), q };
  }
  if (rest[0] === ":") {
    // ${x:off} ${x:off:len}
    const i = rest.indexOf(":", 1);
    return { k: "param", name, sub, op: "substr", off: i < 0 ? rest.slice(1) : rest.slice(1, i), len: i < 0 ? null : rest.slice(i + 1), q };
  }
  throw new ParseError("${" + t + "}: bad substitution");
}
// the text of an operand inside ${...} as a word (quotes and $ work there)
function wordOf(text) {
  const parts = [];
  let i = 0, lit = "";
  const flush = () => { if (lit) { parts.push({ k: "lit", v: lit, q: 0 }); lit = ""; } };
  while (i < text.length) {
    const c = text[i];
    if (c === "\\" && i + 1 < text.length) { flush(); parts.push({ k: "lit", v: text[i + 1], q: 1 }); i += 2; continue; }
    if (c === "'") { const j = text.indexOf("'", i + 1); if (j < 0) throw new ParseError("'"); flush(); parts.push({ k: "lit", v: text.slice(i + 1, j), q: 1 }); i = j + 1; continue; }
    if (c === '"') { flush(); const r = readDquote(text, i + 1); parts.push(...r.parts); if (!r.parts.length) parts.push({ k: "lit", v: "", q: 2 }); i = r.end; continue; }
    if (c === "$" || c === "`") { const r = readDollar(text, i, 0); if (r) { flush(); parts.push(r.part); i = r.end; continue; } }
    lit += c; i++;
  }
  flush();
  return parts;
}

// $'...' with C escapes; returns {text, end}
function ansiC(s, i) {
  let out = "";
  for (;;) {
    if (i >= s.length) throw incomplete("$'");
    const c = s[i];
    if (c === "'") return { text: out, end: i + 1 };
    if (c !== "\\") { out += c; i++; continue; }
    const d = s[i + 1];
    const map = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", E: "\x1b", f: "\f", v: "\v", "\\": "\\", "'": "'", '"': '"', "?": "?" };
    if (d in map) { out += map[d]; i += 2; continue; }
    let m;
    const rest = s.slice(i + 1);
    if ((m = /^x([0-9a-fA-F]{1,2})/.exec(rest))) { out += String.fromCharCode(parseInt(m[1], 16)); i += 1 + m[0].length; continue; }
    if ((m = /^u([0-9a-fA-F]{1,4})/.exec(rest))) { out += String.fromCodePoint(parseInt(m[1], 16)); i += 1 + m[0].length; continue; }
    if ((m = /^[0-7]{1,3}/.exec(rest))) { out += String.fromCharCode(parseInt(m[0], 8)); i += 1 + m[0].length; continue; }
    out += "\\" + (d ?? ""); i += 2;
  }
}

// the index of the ) closing a ( whose inside starts at i (quotes, nesting, comments)
function matchParen(s, i) {
  let depth = 1;
  const start = i;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") { i += 2; continue; }
    if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw incomplete("'"); i = j + 1; continue; }
    if (c === '"') { i = readDquote(s, i + 1).end; continue; }
    if (c === "`") { i = readDollar(s, i, 0).end; continue; }
    if (c === "$" && s[i + 1] === "'") { i = ansiC(s, i + 2).end; continue; }
    if (c === "#" && (i === 0 || " \t\n;&|(".includes(s[i - 1]))) { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "(") depth++;
    else if (c === ")" && --depth === 0) {
      // a case pattern "a)" inside $( ... ) is not the end: the text up to here must parse
      if (!/\bcase\b/.test(s.slice(start, i)) || parsesWhole(s.slice(start, i))) return i;
      depth = 1;
    }
    i++;
  }
  throw incomplete("(");
}
function parsesWhole(text) {
  try { parse(text); return true; } catch { return false; }
}
function matchBrace(s, i) {
  let depth = 1;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") { i += 2; continue; }
    if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw incomplete("'"); i = j + 1; continue; }
    if (c === '"') { i = readDquote(s, i + 1).end; continue; }
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i;
    i++;
  }
  throw incomplete("${");
}
// the index of the )) closing (( from i, or -1 when it is "( ( ... ) )"
function matchArith(s, i) {
  let depth = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "(") depth++;
    else if (c === ")") {
      if (depth === 0) return s[i + 1] === ")" ? i : -1;
      depth--;
    } else if (c === "\\") i++;
    else if (c === "\n" && depth === 0) return -1;
    i++;
  }
  throw incomplete("((");
}

// ---------- tokens ----------
const OPS = ["&&", "||", ";;&", ";;", ";&", "|&", "&>>", "&>", "<<<", "<<-", "<<", ">>", "<&", ">&", "<>", ">|", "|", "&", ";", "(", ")", "<", ">"];

function tokenize(s) {
  const toks = [];
  const pending = [];          // here-documents waiting for their bodies (after the next newline)
  let i = 0;
  const atCommand = () => {
    const t = toks[toks.length - 1];
    return !t || t.type === "nl" || (t.type === "op" && !["<", ">", ">>", "<<", "<<-", "<<<", "<&", ">&", "<>", ">|", "&>", "&>>"].includes(t.v))
      || (t.type === "word" && t.plain && ["then", "else", "do", "{", "!", "if", "elif", "while", "until"].includes(t.text));
  };
  while (i < s.length) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "\\" && s[i + 1] === "\n") { i += 2; continue; }
    if (c === "#") { while (i < s.length && s[i] !== "\n") i++; continue; }
    if (c === "\n") {
      toks.push({ type: "nl", pos: i });
      i++;
      // here-document bodies follow the line that asked for them
      for (const h of pending.splice(0)) {
        const lines = [];
        for (;;) {
          if (i >= s.length) throw incomplete("<<" + h.delim);
          let j = s.indexOf("\n", i);
          const last = j < 0;
          if (last) j = s.length;
          let ln = s.slice(i, j);
          i = j + 1;
          if (h.strip) ln = ln.replace(/^\t+/, "");
          if (ln === h.delim) break;
          if (last) throw incomplete("<<" + h.delim);
          lines.push(ln);
        }
        const body = lines.length ? lines.join("\n") + "\n" : "";
        h.tok.body = h.quoted ? [{ k: "lit", v: body, q: 1 }] : heredocParts(body);
      }
      continue;
    }
    // (( arithmetic )) as a command, and for (( ... ))
    if (c === "(" && s[i + 1] === "(" && (atCommand() || (toks.length && toks[toks.length - 1].text === "for" && toks[toks.length - 1].plain))) {
      const end = matchArith(s, i + 2);
      if (end >= 0) { toks.push({ type: "arith", src: s.slice(i + 2, end), pos: i, end: end + 2 }); i = end + 2; continue; }
    }
    // an fd number right before a redirection: 2>file
    const io = /^(\d+)(?=[<>])/.exec(s.slice(i, i + 12));
    if (io) {
      const op = OPS.find(o => s.startsWith(o, i + io[1].length));
      toks.push({ type: "op", v: op, fd: +io[1], pos: i });
      i += io[1].length + op.length;
      if (op === "<<" || op === "<<-") readHeredocDelim();
      continue;
    }
    const op = OPS.find(o => s.startsWith(o, i));
    if (op) {
      toks.push({ type: "op", v: op, pos: i });
      i += op.length;
      if (op === "<<" || op === "<<-") readHeredocDelim();
      continue;
    }
    const start = i;
    const w = readWord(s, i);
    i = w.end;
    toks.push({ type: "word", parts: w.parts, text: s.slice(start, i), plain: w.parts.every(p => p.k === "lit" && p.q === 0), pos: start, end: i });
  }
  if (pending.length) throw incomplete("<<" + pending[0].delim);
  return toks;

  function readHeredocDelim() {
    while (s[i] === " " || s[i] === "\t") i++;
    const start = i;
    const w = readWord(s, i);
    if (w.end === start) throw (i >= s.length ? incomplete("<<") : new ParseError("syntax error near unexpected token `newline'"));
    i = w.end;
    const tok = toks[toks.length - 1];
    pending.push({ tok, delim: w.parts.map(p => p.v ?? "").join(""), quoted: w.parts.some(p => p.q), strip: tok.v === "<<-" });
  }
}

// ---------- the tree ----------
// list     {type: "list", items: [{node, bg}]}
// andor    {type: "andor", first, rest: [{op: "&&" | "||", node}]}
// pipeline {type: "pipeline", bang, cmds: [node], errs: [bool (|&)]}
// simple   {type: "simple", assigns: [{name, sub, append, value: word | null, array: [word] | null}], words: [word], redirs}
// subshell {type: "subshell", body}       group {type: "group", body}
// if       {type: "if", clauses: [{cond, body}], else}
// while / until {type, cond, body}        for {type: "for", name, words: [word] | null, body}
// cfor     {type: "cfor", init, cond, step, body}  (arithmetic texts)
// case     {type: "case", word, items: [{patterns: [word], body, term: ";;" | ";&" | ";;&"}]}
// func     {type: "func", name, body}     arith {type: "arith", src}    dbracket {type: "dbracket", parts}
// redirs   [{op: "<" ">" ">>" ">|" "<>" "&>" "&>>" "<<<", fd, target: word} | {op: ">&dup" | "<&dup", fd, dup: n | "-"}
//           | {op: "<<", fd, body: word (filled once its lines are read)}]
// Every node of a list has text: its source text (for job lists).
export function parse(text) {
  const toks = tokenize(text);
  let k = 0;
  const peek = () => toks[k];
  const isWord = (t, w) => t && t.type === "word" && t.plain && t.text === w;
  const isOp = (t, v) => t && t.type === "op" && t.v === v;
  const skipNl = () => { while (peek()?.type === "nl") k++; };
  const fail = (t) => {
    if (!t) throw incomplete("end");
    throw new ParseError(`syntax error near unexpected token \`${t.type === "nl" ? "newline" : t.type === "arith" ? "((" : t.v ?? t.text}'`);
  };
  const expectWord = (w) => { skipNl(); if (!isWord(peek(), w)) fail(peek()); k++; };
  const END = new Set(["then", "else", "elif", "fi", "do", "done", "esac", "}"]);
  const closes = (t) => t && ((t.type === "word" && t.plain && END.has(t.text)) || (t.type === "op" && [")", ";;", ";&", ";;&"].includes(t.v)));

  function list() {
    const items = [];
    for (;;) {
      skipNl();
      const t = peek();
      if (!t || closes(t)) break;
      const start = t.pos;
      const node = andOr();
      const sep = peek();
      let bg = false;
      if (isOp(sep, "&")) { bg = true; k++; }
      else if (isOp(sep, ";")) k++;
      else if (sep && sep.type !== "nl" && !closes(sep)) fail(sep);
      node.text = text.slice(start, sep ? sep.pos : text.length).trim();
      items.push({ node, bg });
    }
    return { type: "list", items };
  }
  function andOr() {
    const first = pipeline();
    const rest = [];
    while (isOp(peek(), "&&") || isOp(peek(), "||")) {
      const op = toks[k++].v;
      skipNl();
      if (!peek()) throw incomplete(op);
      rest.push({ op, node: pipeline() });
    }
    return rest.length ? { type: "andor", first, rest } : first;
  }
  function pipeline() {
    let bang = false;
    if (isWord(peek(), "time")) k++;
    while (isWord(peek(), "!")) { bang = !bang; k++; }
    const cmds = [command()];
    const errs = [];
    while (isOp(peek(), "|") || isOp(peek(), "|&")) {
      errs.push(toks[k++].v === "|&");
      skipNl();
      if (!peek()) throw incomplete("|");
      cmds.push(command());
    }
    if (cmds.length === 1 && !bang) return cmds[0];
    return { type: "pipeline", bang, cmds, errs };
  }
  function command() {
    const t = peek();
    if (!t) throw incomplete("command");
    let node = null;
    if (t.type === "arith") { k++; node = { type: "arith", src: t.src }; }
    else if (isOp(t, "(")) {
      k++;
      const body = list();
      if (!isOp(peek(), ")")) fail(peek());
      k++;
      node = { type: "subshell", body };
    } else if (t.type === "word" && t.plain) {
      switch (t.text) {
        case "{": { k++; const body = list(); expectWord("}"); node = { type: "group", body }; break; }
        case "if": node = ifClause(); break;
        case "while": case "until": {
          k++;
          const cond = list(); expectWord("do"); const body = list(); expectWord("done");
          node = { type: t.text, cond, body }; break;
        }
        case "for": node = forClause(); break;
        case "case": node = caseClause(); break;
        case "function": {
          k++;
          const n = peek();
          if (!n || n.type !== "word") fail(n);
          k++;
          if (isOp(peek(), "(")) { k++; if (!isOp(peek(), ")")) fail(peek()); k++; }
          skipNl();
          return { type: "func", name: n.text, body: command() };
        }
        case "[[": node = dbracket(); break;
        case "then": case "else": case "elif": case "fi": case "do": case "done": case "esac": case "}":
          fail(t);
      }
    }
    if (!node) {
      // name() compound
      if (t.type === "word" && t.plain && isOp(toks[k + 1], "(") && isOp(toks[k + 2], ")") && /^[A-Za-z_][\w.:-]*$/.test(t.text)) {
        k += 3; skipNl();
        if (!peek()) throw incomplete("function");
        return { type: "func", name: t.text, body: command() };
      }
      return simple();
    }
    node.redirs = redirs();
    return node;
  }
  const isRedir = (t) => t && t.type === "op" && ["<", ">", ">>", "<&", ">&", "<>", ">|", "&>", "&>>", "<<", "<<-", "<<<"].includes(t.v);
  function redirs() {
    const out = [];
    while (isRedir(peek())) out.push(redir());
    return out;
  }
  function redir() {
    const t = toks[k++];
    const op = t.v;
    if (op === "<<" || op === "<<-") return { op: "<<", fd: t.fd ?? 0, get body() { return t.body; } };
    const target = peek();
    if (!target || target.type !== "word") { if (!target) throw incomplete(op); fail(target); }
    k++;
    const fd = t.fd ?? (op[0] === "<" ? 0 : op[0] === "&" ? "&" : 1);
    if ((op === ">&" || op === "<&") && /^(\d+|-)$/.test(target.text)) return { op: op + "dup", fd, dup: target.text === "-" ? "-" : +target.text };
    if (op === ">&" && t.fd == null) return { op: "&>", fd: "&", target: target.parts };   // >&file
    return { op, fd, target: target.parts };
  }
  function simple() {
    const assigns = [], words = [], rds = [];
    for (;;) {
      const t = peek();
      if (!t) break;
      if (isRedir(t)) { rds.push(redir()); continue; }
      if (t.type !== "word") break;
      if (!words.length) {
        const m = /^([A-Za-z_][A-Za-z0-9_]*)(\[[^\]]*\])?(\+?)=/.exec(t.text);
        if (m && t.parts[0]?.k === "lit" && t.parts[0].q === 0) {
          k++;
          const arr = t.parts.find(p => p.k === "array");
          assigns.push({ name: m[1], sub: m[2] ? m[2].slice(1, -1) : null, append: !!m[3],
            value: arr ? null : stripPrefix(t.parts, m[0].length), array: arr ? arrayWords(arr.src) : null });
          continue;
        }
      }
      words.push(t.parts); k++;
    }
    if (!assigns.length && !words.length && !rds.length) fail(peek());
    return { type: "simple", assigns, words, redirs: rds };
  }
  function ifClause() {
    k++;
    const clauses = [];
    let cond = list(); expectWord("then"); let body = list();
    clauses.push({ cond, body });
    let els = null;
    for (;;) {
      skipNl();
      const t = peek();
      if (isWord(t, "elif")) { k++; cond = list(); expectWord("then"); body = list(); clauses.push({ cond, body }); continue; }
      if (isWord(t, "else")) { k++; els = list(); expectWord("fi"); break; }
      if (isWord(t, "fi")) { k++; break; }
      fail(t);
    }
    return { type: "if", clauses, else: els };
  }
  function forClause() {
    k++;
    const t = peek();
    if (t?.type === "arith") {
      k++;
      const [init, cond, step] = splitArith(t.src);
      if (isOp(peek(), ";")) k++;
      skipNl(); expectWord("do"); const body = list(); expectWord("done");
      return { type: "cfor", init, cond, step, body };
    }
    if (!t || t.type !== "word" || !NAME.test(t.text)) fail(t);
    k++;
    let words = null;
    skipNl();
    if (isWord(peek(), "in")) {
      k++;
      words = [];
      while (peek()?.type === "word") words.push(toks[k++].parts);
      if (isOp(peek(), ";")) k++;
      else if (peek() && peek().type !== "nl") fail(peek());
    } else if (isOp(peek(), ";")) k++;
    expectWord("do"); const body = list(); expectWord("done");
    return { type: "for", name: t.text, words, body };
  }
  function caseClause() {
    k++;
    const w = peek();
    if (!w || w.type !== "word") fail(w);
    k++;
    expectWord("in");
    const items = [];
    for (;;) {
      skipNl();
      if (isWord(peek(), "esac")) { k++; break; }
      if (!peek()) throw incomplete("case");
      if (isOp(peek(), "(")) k++;
      const patterns = [];
      for (;;) {
        const p = peek();
        if (!p || p.type !== "word") fail(p);
        patterns.push(p.parts); k++;
        if (isOp(peek(), "|")) { k++; continue; }
        break;
      }
      if (!isOp(peek(), ")")) fail(peek());
      k++;
      const body = list();
      let term = ";;";
      skipNl();
      const e = peek();
      if (e && e.type === "op" && [";;", ";&", ";;&"].includes(e.v)) { term = e.v; k++; }
      else if (!isWord(e, "esac")) { if (!e) throw incomplete("case"); fail(e); }
      items.push({ patterns, body, term });
    }
    return { type: "case", word: w.parts, items };
  }
  // [[ expression ]]: words and the operators && || ! ( ) < >
  function dbracket() {
    k++;
    const parts = [];
    for (;;) {
      const t = peek();
      if (!t) throw incomplete("[[");
      if (t.type === "nl") { k++; continue; }
      if (isWord(t, "]]")) { k++; break; }
      if (t.type === "op") {
        if (["&&", "||", "(", ")", "<", ">"].includes(t.v)) { parts.push({ op: t.v }); k++; continue; }
        fail(t);
      }
      if (t.type === "arith") { parts.push({ op: "(" }, { op: "(" }); k++; continue; }
      parts.push({ word: t.parts, text: t.text, plain: t.plain }); k++;
      // the right side of =~ is a regular expression: ( ) | are part of it, up to a blank
      if (t.plain && t.text === "=~" && peek()) {
        const from = peek().pos;
        let j = from, depth = 0;
        while (j < text.length) {
          const c = text[j];
          if (c === "\\") { j += 2; continue; }
          if (c === "'" || c === '"') { const e = text.indexOf(c, j + 1); j = e < 0 ? text.length : e + 1; continue; }
          if (c === "(") depth++;
          else if (c === ")") { if (depth === 0) break; depth--; }
          else if ((c === " " || c === "\t" || c === "\n") && depth === 0) break;
          j++;
        }
        const raw = text.slice(from, j);
        while (peek() && peek().pos < j) k++;
        parts.push({ word: wordOf(raw), text: raw, plain: false, regex: true });
      }
    }
    return { type: "dbracket", parts };
  }

  const tree = list();
  if (k < toks.length) fail(toks[k]);
  return tree;
}

function stripPrefix(parts, n) {
  const out = parts.map(p => ({ ...p }));
  let left = n;
  while (left > 0 && out.length) {
    const p = out[0];
    if (p.v.length <= left) { left -= p.v.length; out.shift(); } else { p.v = p.v.slice(left); left = 0; }
  }
  return out.length ? out : [{ k: "lit", v: "", q: 1 }];
}
// the words of a=( ... )
function arrayWords(src) {
  return tokenize(src).filter(t => t.type === "word").map(t => t.parts);
}
function splitArith(src) {
  const out = [];
  let depth = 0, cur = "";
  for (const c of src) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (c === ";" && depth === 0) { out.push(cur.trim()); cur = ""; continue; }
    cur += c;
  }
  out.push(cur.trim());
  while (out.length < 3) out.push("");
  return out;
}

// ---------- patterns ----------
// a glob pattern ([{v, q}] text pieces: q marks quoted text) -> RegExp source. path: true for file
// names, where * and ? do not match "/".
export function patternSource(pieces, { path = false } = {}) {
  const esc = (c) => c.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  let re = "";
  for (const { v, q } of pieces) {
    const t = v ?? "";
    if (q) { re += esc(t); continue; }
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === "\\" && i + 1 < t.length) { re += esc(t[i + 1]); i++; }
      else if (c === "*") re += path ? "[^/]*" : "[\\s\\S]*";
      else if (c === "?") re += path ? "[^/]" : "[\\s\\S]";
      else if (c === "[") {
        let j = i + 1;
        if (t[j] === "!" || t[j] === "^") j++;
        if (t[j] === "]") j++;
        while (j < t.length && t[j] !== "]") j = t.startsWith("[:", j) && t.indexOf(":]", j + 2) > 0 ? t.indexOf(":]", j + 2) + 2 : j + 1;
        if (j >= t.length) j = -1;
        if (j < 0) { re += "\\["; continue; }
        let set = t.slice(i + 1, j);
        const neg = set[0] === "!" || set[0] === "^";
        if (neg) set = set.slice(1);
        const classes = { alpha: "A-Za-z", digit: "0-9", alnum: "A-Za-z0-9", upper: "A-Z", lower: "a-z", space: "\\s", blank: " \\t", punct: "!-\\/:-@\\[-`{-~", xdigit: "0-9A-Fa-f", word: "\\w" };
        const named = [];
        set = set.replace(/\[:(\w+):\]/g, (_, n) => { named.push(classes[n] ?? ""); return "\u0000"; })
          .replace(/[\\\]\[]/g, "\\$&").replace(/\u0000/g, () => named.shift());
        re += "[" + (neg ? "^" : "") + set + "]"; i = j;
      } else re += esc(c);
    }
  }
  return re;
}
export const hasGlob = (pieces) => pieces.some(p => !p.q && /[*?[]/.test(p.v ?? ""));
