// The terminal's command language: a small part of the POSIX shell.
//   words with '...', "..." and \ quoting; $NAME ${NAME} $? $# $@ $0-$9; ~; globs * ? [...]
//   a | b, a ; b, a && b, a || b, # comments
//   redirections: < f, > f, >> f, 2> f, 2>> f, &> f, 2>&1, >&2 (1>&2)
//   NAME=value (alone: a shell variable; before a command: only for that command)
// No subshells, functions, if/for/while or background jobs.

export class SyntaxError extends Error { }

// line -> [{op: null | ";" | "&&" | "||", pipeline: [command]}]
// command: {assigns: [[name, word]], words: [word], redirs: [{fd, op, target: word | number}]}
// word: [{t: text, q: 0 (unquoted) | 1 ('...') | 2 ("...")}]
export function parse(line) {
  const toks = tokenize(line);
  const list = [];
  let op = null, pipeline = [], cmd = newCmd(), afterPipe = false;
  const filled = () => cmd.words.length || cmd.assigns.length || cmd.redirs.length;
  for (let i = 0; i < toks.length; i++) {
    const k = toks[i];
    if (k.type === "op") {
      if (k.v === "|") {
        if (!filled()) throw new SyntaxError("|");
        pipeline.push(cmd); cmd = newCmd(); afterPipe = true;
        continue;
      }
      if (filled()) { pipeline.push(cmd); cmd = newCmd(); }
      else if (afterPipe) throw new SyntaxError(k.v);
      if (pipeline.length) { list.push({ op, pipeline }); pipeline = []; }
      else if (k.v !== ";") throw new SyntaxError(k.v);
      op = k.v; afterPipe = false;
      continue;
    }
    afterPipe = false;
    if (k.type === "redir") {
      const tgt = k.dup != null ? k.dup : toks[++i];
      if (tgt == null || (typeof tgt === "object" && tgt.type !== "word")) throw new SyntaxError(k.op);
      cmd.redirs.push({ fd: k.fd, op: k.op, target: typeof tgt === "number" ? tgt : tgt.parts });
      continue;
    }
    // a word: an assignment while no command word came yet
    const m = !cmd.words.length && k.parts[0]?.q === 0 && /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(k.parts[0].t);
    if (m) cmd.assigns.push([m[1], [{ t: k.parts[0].t.slice(m[0].length), q: 0 }, ...k.parts.slice(1)]]);
    else cmd.words.push(k.parts);
  }
  if (filled()) pipeline.push(cmd);
  else if (afterPipe) throw new SyntaxError("|");
  if (pipeline.length) list.push({ op, pipeline });
  else if (op === "&&" || op === "||") throw new SyntaxError(op);
  return list;
}
const newCmd = () => ({ assigns: [], words: [], redirs: [] });

function tokenize(s) {
  const toks = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "\n") { toks.push({ type: "op", v: ";" }); i++; continue; }
    if (c === "#") { while (i < n && s[i] !== "\n") i++; continue; }
    if (c === "|" || c === "&" || c === ";") {
      const two = s.slice(i, i + 2);
      if (two === "&&" || two === "||") { toks.push({ type: "op", v: two }); i += 2; continue; }
      if (two === "&>") {
        i += 2; const app = s[i] === ">"; if (app) i++;
        toks.push({ type: "redir", fd: "&", op: app ? ">>" : ">" }); continue;
      }
      if (c === "&") throw new SyntaxError("&");
      toks.push({ type: "op", v: c }); i++; continue;
    }
    // redirections, with an optional fd number right before them
    const r = /^(\d?)(>>|>&|<|>)(\d?)/.exec(s.slice(i));
    if (r) {
      const fd = r[1] ? +r[1] : r[2] === "<" ? 0 : 1;
      if (r[2] === ">&") {
        if (!r[3]) throw new SyntaxError(">&");
        toks.push({ type: "redir", fd, op: ">&", dup: +r[3] }); i += r[0].length; continue;
      }
      toks.push({ type: "redir", fd, op: r[2] }); i += r[1].length + r[2].length; continue;
    }
    // a word
    const parts = [];
    let cur = "";
    const flush = (q) => { if (cur || q) parts.push({ t: cur, q }); cur = ""; };
    while (i < n) {
      const d = s[i];
      if (" \t\r\n|&;<>".includes(d)) break;
      if (d === "\\") { cur += i + 1 < n ? s[i + 1] : ""; flush(1); i += 2; continue; }
      if (d === "'") {
        flush(0);
        const j = s.indexOf("'", i + 1);
        if (j < 0) throw new SyntaxError("'");
        cur = s.slice(i + 1, j); flush(1); i = j + 1; continue;
      }
      if (d === '"') {
        flush(0);
        i++;
        while (i < n && s[i] !== '"') {
          if (s[i] === "\\" && i + 1 < n && '$`"\\\n'.includes(s[i + 1])) { cur += s[i + 1]; i += 2; continue; }
          cur += s[i++];
        }
        if (i >= n) throw new SyntaxError('"');
        i++; flush(2); continue;
      }
      cur += d; i++;
    }
    flush(0);
    toks.push({ type: "word", parts: parts.length ? parts : [{ t: "", q: 1 }] });
  }
  return toks;
}

// word -> its fields after $ expansion, ~ and globbing.
// vars(name) -> string | undefined; glob(pattern) -> [paths] (pattern: [{t, q}] with the quoted
// characters marked); positional: [$0, $1, ...]
export function expand(word, { vars, glob, positional = [], status = 0 }) {
  const fields = [];
  let cur = [], any = false;
  const push = (t, q) => { cur.push({ t, q }); any = true; };
  const end = () => { if (any) fields.push(cur); cur = []; any = false; };
  word.forEach((part, k) => {
    let t = part.t;
    if (part.q === 1) { push(t, 1); return; }
    if (part.q === 0 && k === 0 && (t === "~" || t.startsWith("~/"))) t = (vars("HOME") || "/").replace(/\/$/, "") + t.slice(1) || "/";
    // $ expansion: a quoted result stays one field, an unquoted one splits at spaces
    const re = /\$(?:\{([A-Za-z_][A-Za-z0-9_]*|[0-9#?@*])\}|([A-Za-z_][A-Za-z0-9_]*|[0-9#?@*]))/g;
    let last = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > last) push(t.slice(last, m.index), part.q);
      const name = m[1] || m[2];
      let val;
      if (name === "?") val = String(status);
      else if (name === "#") val = String(Math.max(0, positional.length - 1));
      else if (name === "@" || name === "*") val = positional.slice(1).join(" ");
      else if (/^\d$/.test(name)) val = positional[+name] ?? "";
      else val = vars(name) ?? "";
      if (part.q === 2) push(val, 2);
      else {
        const pieces = val.split(/[ \t\n]+/);
        pieces.forEach((p, j) => { if (j > 0) end(); if (p) push(p, 2); });
      }
      last = re.lastIndex;
    }
    if (last < t.length) push(t.slice(last), part.q);
    else if (!t && part.q) push("", part.q);
  });
  end();
  const out = [];
  for (const f of fields) {
    const text = f.map(p => p.t).join("");
    if (f.some(p => p.q === 0 && /[*?[]/.test(p.t))) {
      const hits = glob(f);
      if (hits.length) { out.push(...hits); continue; }
    }
    out.push(text);
  }
  return out;
}

// a glob segment ([{t, q}]) -> RegExp for one name
export function segmentRegExp(parts) {
  let re = "";
  for (const { t, q } of parts) {
    if (q) { re += t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); continue; }
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === "*") re += "[^/]*";
      else if (c === "?") re += "[^/]";
      else if (c === "[") {
        const j = t.indexOf("]", i + 2);
        if (j < 0) { re += "\\["; continue; }
        let set = t.slice(i + 1, j);
        if (set[0] === "!") set = "^" + set.slice(1);
        re += "[" + set.replace(/\\/g, "\\\\") + "]"; i = j;
      } else re += c.replace(/[.+^${}()|\\]/g, "\\$&");
    }
  }
  return new RegExp("^" + re + "$");
}

// a glob pattern ([{t, q}]) split at its unquoted "/": [[{t, q}], ...]
export function splitSegments(parts) {
  const segs = [[]];
  for (const p of parts) {
    if (p.q) { segs[segs.length - 1].push(p); continue; }
    const bits = p.t.split("/");
    bits.forEach((b, i) => { if (i > 0) segs.push([]); if (b) segs[segs.length - 1].push({ t: b, q: 0 }); });
  }
  return segs;
}
