// Flowchart (UML activity diagram) of one method or function, Java or C, drawn here as SVG.
// The method's statements are read from its code (comments and strings blanked, engine.js
// codeMask) into a tree: if/else, while, for, for-each, do-while, switch (old and arrow form),
// try/catch/finally, return, throw, break, continue, plain statements. The tree is laid out as a
// structured flowchart: a decision's two paths side by side and joined below, loops with their way
// back on the left and their exit on the right.
// Shapes, as taught: Başla/Bitir rounded, input/output a parallelogram (print, Scanner, scanf...),
// a decision a diamond, a call of the project's own method a box with double sides (click it to
// see that method's flowchart), a plain step a box.
// Also the same flowchart as Mermaid and PlantUML (activity) text.
import { codeMask } from "/runtime/engine.js";
import { outline } from "./outline.js";

// the code with comments and strings blanked (C: also the preprocessor lines), positions kept
export const mask = (code) => codeMask(code || "");
export const cMask = (code) => codeMask(code || "").replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length));

// ---------- the project's methods ----------
// [{key, label, path, name, cls, line, open, close}]: open/close are the body's braces
export function methods(files, lang) {
  const out = [];
  for (const [path, code] of Object.entries(files)) {
    if (lang === "c" ? !/\.c$/.test(path) : !/\.java$/.test(path) || /module-info\.java$/.test(path)) continue;
    let mask = codeMask(code);
    if (lang === "c") mask = mask.replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length));
    let nodes = [];
    try { nodes = outline(code, lang); } catch { nodes = []; }
    const lineStart = (n) => { let i = 0; for (let k = 1; k < n; k++) i = code.indexOf("\n", i) + 1; return i; };
    const walk = (list, owner) => {
      for (const n of list) {
        if (/^(class|interface|enum|record)$/.test(n.kind)) { walk(n.children || [], owner ? `${owner}.${n.name}` : n.name); continue; }
        if (!(n.kind === "method" || n.kind === "ctor" || n.kind === "function")) continue;
        // from the name on its line: the parameters, then the body
        const from = lineStart(n.line);
        const nameAt = mask.indexOf(n.name, from);
        const pOpen = mask.indexOf("(", nameAt);
        const pClose = match(mask, pOpen, "(", ")");
        if (pClose < 0) continue;
        let k = pClose + 1;
        while (k < mask.length && mask[k] !== "{" && mask[k] !== ";") k++;
        if (mask[k] !== "{") continue;   // abstract or interface method: no body
        const close = match(mask, k, "{", "}");
        if (close < 0) continue;
        const cls = lang === "c" ? path.slice(path.lastIndexOf("/") + 1) : owner;
        out.push({ key: `${path}#${n.name}${n.detail || ""}@${n.line}`, label: `${cls}.${n.name}${n.detail || "()"}`.replace(/^(.*?)\.c\./, "$1.c: "),
          path, name: n.name, cls, line: n.line, open: k, close, kind: n.kind, ret: n.ret || "", detail: n.detail || "()", isStatic: !!n.isStatic });
      }
    };
    walk(nodes, "");
  }
  return out;
}
function match(s, i, open, close) {
  let depth = 0;
  for (let k = i; k < s.length; k++) {
    if (s[k] === open) depth++;
    else if (s[k] === close && --depth === 0) return k;
  }
  return -1;
}
// the method whose body holds pos
export function methodAt(list, path, pos) {
  return list.filter(m => m.path === path && m.open <= pos && pos <= m.close).sort((a, b) => (a.close - a.open) - (b.close - b.open))[0] || null;
}

// ---------- statements ----------
// {type: "simple"|"io"|"call"|"if"|"while"|"for"|"foreach"|"do"|"switch"|"try"|"return"|"throw"|"break"|"continue",
//  text, line, cond, then, else, body, init, update, cases: [{label, body, line}], catches: [{label, body, line}], fin, target}
export function parse(code, lang, m, projectNames = new Set()) {
  let mask = codeMask(code);
  if (lang === "c") mask = mask.replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length));
  const lineOf = (i) => { let n = 1; for (let k = 0; k < i; k++) if (code.charCodeAt(k) === 10) n++; return n; };
  const text = (a, b) => code.slice(a, b).replace(/\s+/g, " ").trim();
  const ws = (i) => { while (i < m.close && /\s/.test(mask[i])) i++; return i; };
  const word = (i) => (/^[A-Za-z_$][\w$]*/.exec(mask.slice(i, i + 40)) || [""])[0];

  // a plain statement: to the ";" outside every bracket (lambdas and array initializers inside)
  const simpleEnd = (i, end) => {
    let depth = 0;
    for (let k = i; k < end; k++) {
      const c = mask[k];
      if (c === "(" || c === "{" || c === "[") depth++;
      else if (c === ")" || c === "}" || c === "]") { if (depth === 0) return k; depth--; }
      else if (c === ";" && depth === 0) return k + 1;
    }
    return end;
  };
  const classify = (t) => {
    if (lang === "c") {
      if (/\b(printf|puts|putchar|fputs|fprintf)\s*\(/.test(t) && !/\bs(n)?printf\b/.test(t)) return "io";
      if (/\b(scanf|gets|fgets|getchar|getline|fscanf)\s*\(/.test(t)) return "io";
    } else {
      if (/\bSystem\.(out|err)\.(print|println|printf|format|write)\s*\(/.test(t) || /\bIO\.(print|println|readln)\s*\(/.test(t)) return "io";
      if (/\.(next|nextLine|nextInt|nextDouble|nextLong|nextFloat|nextBoolean|nextByte|nextShort|nextBigInteger|nextBigDecimal|readLine|read)\s*\(/.test(t)) return "io";
    }
    // a call of the project's own method, alone or assigned
    const call = /^(?:[\w$<>\[\],.\s]+?\s*[+\-*/%]?=\s*)?(?:(?:this|[\w$]+)\.)?([A-Za-z_$][\w$]*)\s*\(.*\)\s*;?$/s.exec(t);
    if (call && projectNames.has(call[1]) && !/^(if|while|for|switch|return|new)$/.test(call[1])) return "call";
    return "simple";
  };
  const callTarget = (t) => (/^(?:[\w$<>\[\],.\s]+?\s*[+\-*/%]?=\s*)?(?:(?:this|[\w$]+)\.)?([A-Za-z_$][\w$]*)\s*\(/s.exec(t) || [])[1];

  // one statement at i: [stmt, next index]; each statement knows where it is in the code
  // (start, end; condAt, initAt, updAt for the parts in parentheses), for the sequence diagram
  function statement(i, end) {
    const s0 = ws(i);
    const [st, k] = statement0(i, end);
    if (st) { st.start ??= s0; st.end ??= k; }
    return [st, k];
  }
  function statement0(i, end) {
    i = ws(i);
    if (i >= end) return [null, end];
    const c = mask[i];
    if (c === ";") return [null, i + 1];
    if (c === "{") {
      const close = match(mask, i, "{", "}");
      return [{ type: "block", body: block(i + 1, close), line: lineOf(i) }, close + 1];
    }
    const w = word(i);
    const line = lineOf(i);
    const paren = (k) => { const o = mask.indexOf("(", k); const cl = match(mask, o, "(", ")"); return [o, cl]; };
    // a label (outer:) before a loop
    if (w && /^\s*:(?!:)/.test(mask.slice(i + w.length, i + w.length + 3)) && !/^(case|default)$/.test(w)) {
      return statement(i + w.length + mask.slice(i + w.length).indexOf(":") + 1, end);
    }
    if (w === "if") {
      const [o, cl] = paren(i);
      const [then, k1] = statement(cl + 1, end);
      let k = ws(k1), els = null;
      if (word(k) === "else") { const [e, k2] = statement(k + 4, end); els = e; k = k2; } else k = k1;
      return [{ type: "if", cond: text(o + 1, cl), condAt: [o + 1, cl], then, else: els, line }, k];
    }
    if (w === "while") {
      const [o, cl] = paren(i);
      const [body, k] = statement(cl + 1, end);
      return [{ type: "while", cond: text(o + 1, cl), condAt: [o + 1, cl], body, line }, k];
    }
    if (w === "for") {
      const [o, cl] = paren(i);
      const head = mask.slice(o + 1, cl);
      const [body, k] = statement(cl + 1, end);
      // for (T x : list) or for (init; cond; update)
      let depth = 0, colon = -1;
      for (let q = 0; q < head.length; q++) { const ch = head[q]; if ("(<[".includes(ch)) depth++; else if (")>]".includes(ch)) depth--; else if (ch === ":" && depth === 0 && head[q + 1] !== ":" && head[q - 1] !== ":") { colon = q; break; } }
      if (colon >= 0 && !head.includes(";")) {
        return [{ type: "foreach", cond: text(o + 1, o + 1 + colon) + " : " + text(o + 2 + colon, cl), condAt: [o + 1, cl], body, line }, k];
      }
      const parts = []; let last = 0; depth = 0;
      for (let q = 0; q < head.length; q++) { const ch = head[q]; if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth--; else if (ch === ";" && depth === 0) { parts.push([last, q]); last = q + 1; } }
      parts.push([last, head.length]);
      const part = (n) => (parts[n] ? text(o + 1 + parts[n][0], o + 1 + parts[n][1]) : "");
      const at = (n) => (parts[n] ? [o + 1 + parts[n][0], o + 1 + parts[n][1]] : null);
      return [{ type: "for", init: part(0), cond: part(1) || "true", update: part(2), initAt: at(0), condAt: at(1), updAt: at(2), body, line }, k];
    }
    if (w === "do") {
      const [body, k1] = statement(i + 2, end);
      const k = ws(k1);
      const [o, cl] = paren(k);
      let after = ws(cl + 1);
      if (mask[after] === ";") after++;
      return [{ type: "do", cond: text(o + 1, cl), condAt: [o + 1, cl], body, line, condLine: lineOf(k) }, after];
    }
    if (w === "switch" && mask[ws(paren(i)[1] + 1)] === "{") {
      const [o, cl] = paren(i);
      const bo = ws(cl + 1), bc = match(mask, bo, "{", "}");
      const cases = [];
      let k = bo + 1, cur = null;
      while ((k = ws(k)) < bc) {
        const cw = word(k);
        if (cw === "case" || cw === "default") {
          // labels up to ":" or "->"
          let q = k, depth = 0;
          for (; q < bc; q++) { const ch = mask[q]; if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth--; else if (depth === 0 && (ch === ":" && mask[q + 1] !== ":" && mask[q - 1] !== ":" || ch === "-" && mask[q + 1] === ">")) break; }
          const label = text(k, q).replace(/^case\s+/, "");
          const arrow = mask[q] === "-";
          k = q + (arrow ? 2 : 1);
          if (cur && !cur.body.length && !arrow) { cur.label += ", " + label; continue; }   // case 1: case 2:
          cur = { label, body: [], line: lineOf(q), arrow };
          cases.push(cur);
          if (arrow) {
            const [st, k2] = statement(k, bc);
            if (st) cur.body.push(st);
            k = k2;
            cur = null;
          }
          continue;
        }
        const [st, k2] = statement(k, bc);
        if (st && cur) cur.body.push(st);
        k = k2;
      }
      // break ends a case here (its path goes on below the switch)
      for (const cs of cases) {
        cs.body = flatten(cs.body);
        if (cs.body.length && cs.body[cs.body.length - 1].type === "break" && !cs.body[cs.body.length - 1].label) cs.body.pop();
      }
      return [{ type: "switch", cond: text(o + 1, cl), condAt: [o + 1, cl], cases, line }, bc + 1];
    }
    if (w === "try") {
      let k = ws(i + 3), res = "";
      if (mask[k] === "(") { const cl = match(mask, k, "(", ")"); res = text(k + 1, cl); k = ws(cl + 1); }
      const bc = match(mask, k, "{", "}");
      const body = block(k + 1, bc);
      k = ws(bc + 1);
      const catches = [];
      let fin = null;
      while (word(k) === "catch") {
        const [o, cl] = paren(k);
        const b1 = ws(cl + 1), b2 = match(mask, b1, "{", "}");
        catches.push({ label: text(o + 1, cl), body: block(b1 + 1, b2), line: lineOf(k) });
        k = ws(b2 + 1);
      }
      if (word(k) === "finally") {
        const b1 = ws(k + 7), b2 = match(mask, b1, "{", "}");
        fin = block(b1 + 1, b2);
        k = b2 + 1;
      }
      return [{ type: "try", res, body, catches, fin, line }, k];
    }
    if (w === "synchronized" && mask[ws(i + w.length)] === "(") {
      const [, cl] = paren(i);
      return statement(cl + 1, end);
    }
    if (w === "return" || w === "throw" || w === "break" || w === "continue" || w === "yield") {
      const e = simpleEnd(i, end);
      const t = text(i, e).replace(/;$/, "");
      return [{ type: w === "yield" ? "simple" : w, text: t, value: t.slice(w.length).trim(), line }, e];
    }
    if (/^(class|interface|enum|record)$/.test(w)) {   // a local class: one step
      const bo = mask.indexOf("{", i), bc = match(mask, bo, "{", "}");
      return [{ type: "simple", text: text(i, bo).trim(), line }, bc + 1];
    }
    const e = simpleEnd(i, end);
    const t = text(i, e).replace(/;$/, "");
    if (!t) return [null, e > i ? e : i + 1];
    const kind = classify(t);
    return [{ type: kind, text: t, line, target: kind === "call" ? callTarget(t) : undefined }, e];
  }
  function block(i, end) {
    const out = [];
    while (i < end) {
      const [st, k] = statement(i, end);
      if (st) out.push(st);
      if (k <= i) break;
      i = k;
    }
    return flatten(out);
  }
  // { ... } inside a block is just its statements
  function flatten(list) { return list.flatMap(s => (s.type === "block" ? s.body : [s])); }
  return block(m.open + 1, m.close);
}

// ---------- layout ----------
const GAP = 22;
const wrap = (t, max) => {
  const words = String(t).split(/(?<=[\s,(])/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + w).length > max && cur) { lines.push(cur.trimEnd()); cur = ""; }
    cur += w;
    while (cur.length > max * 1.6) { lines.push(cur.slice(0, max)); cur = cur.slice(max); }
  }
  if (cur.trim()) lines.push(cur.trimEnd());
  if (lines.length > 4) return [...lines.slice(0, 3), lines[3].slice(0, max - 1) + "…"];
  return lines.length ? lines : [""];
};

// A block: {w, h, cx (axis from its left), falls (the path goes on below), items: [shape | edge]}
// shapes: {shape, x, y, w, h, lines, line, target?}; edges: {pts, label?, dash?}; all relative.
export function layout(tree, opts) {
  const cw = opts.charW || 7.2, lh = opts.lineH || 16;
  const box = (shape, lines, line, extra = {}) => {
    const tw = Math.max(...lines.map(l => l.length)) * cw;
    let w, h;
    if (shape === "decision") { const a = tw / 2, b = lines.length * lh / 2; w = Math.max(90, (a * 1.5 + 14) * 2); h = Math.max(46, (b * 2 + 10) * 2); }
    else { w = Math.max(shape === "term" ? 70 : 90, tw + (shape === "io" ? 44 : shape === "call" ? 36 : 24)); h = lines.length * lh + 16; }
    return { w, h, cx: w / 2, falls: shape !== "end", items: [{ shape, x: 0, y: 0, w, h, lines, line, ...extra }] };
  };
  // the parts of a block moved by (dx, dy)
  const shift = (items, dx, dy) => items.map(it => {
    if (it.dot) return { ...it, dot: [it.dot[0] + dx, it.dot[1] + dy] };
    const o = it.pts ? { ...it, pts: it.pts.map(([x, y]) => [x + dx, y + dy]) } : { ...it, x: it.x + dx, y: it.y + dy };
    if (it.at) o.at = [it.at[0] + dx, it.at[1] + dy];
    return o;
  });
  const seq = (blocks) => {
    blocks = blocks.filter(Boolean);
    if (!blocks.length) return { w: 40, h: 0, cx: 20, falls: true, items: [], empty: true };
    const L = Math.max(...blocks.map(b => b.cx)), R = Math.max(...blocks.map(b => b.w - b.cx));
    const items = [];
    let y = 0, prev = null;
    for (const b of blocks) {
      if (prev) { if (prev.falls) items.push({ pts: [[L, y - GAP], [L, y]], arrow: true }); }
      items.push(...shift(b.items, L - b.cx, y));
      y += b.h + GAP;
      prev = b;
    }
    return { w: L + R, h: y - GAP, cx: L, falls: blocks[blocks.length - 1].falls, items };
  };
  const yes = opts.yes || "Evet", no = opts.no || "Hayır";
  const flat = (list) => list.filter(Boolean).flatMap(x => (x.type === "block" ? flat(x.body) : [x]));
  const stmts = (list) => seq(merge(flat(list)).map(node));
  // consecutive plain steps (or input/output steps) as one box, when asked
  const merge = (list) => {
    if (!opts.merge) return list;
    const out = [];
    for (const s of list) {
      const last = out[out.length - 1];
      if (last && (s.type === "simple" || s.type === "io") && last.type === s.type && (last.texts || [last.text]).length < 4) {
        last.texts = [...(last.texts || [last.text]), s.text];
      } else out.push(s.type === "simple" || s.type === "io" ? { ...s } : s);
    }
    return out;
  };
  function node(s) {
    switch (s.type) {
      case "simple": case "io": case "call": {
        const lines = (s.texts || [s.text]).flatMap(t => wrap(t, 34));
        return box(s.type === "simple" ? "process" : s.type, lines, s.line, s.type === "call" ? { target: s.target } : {});
      }
      case "return": case "throw": {
        const b = box("end", wrap(s.text || s.type, 30), s.line, { kind: s.type });
        b.falls = false;
        return b;
      }
      case "break": case "continue": {
        const b = box("jump", [s.text + (s.type === "break" ? "  ↓" : "  ↺")], s.line, { kind: s.type });
        b.falls = false;
        return b;
      }
      case "if": return ifBlock(s);
      case "while": return loop(s, s.cond, stmts(s.body ? [s.body] : []), null);
      case "foreach": return loop(s, s.cond, stmts(s.body ? [s.body] : []), null, true);
      case "for": return seq([s.init ? box("process", wrap(s.init, 34), s.line) : null, loop(s, s.cond, stmts(s.body ? [s.body] : []), s.update)]);
      case "do": return doLoop(s);
      case "switch": return switchBlock(s);
      case "try": return tryBlock(s);
      default: return box("process", wrap(s.text || s.type, 34), s.line);
    }
  }
  function ifBlock(s) {
    const d = box("decision", wrap(s.cond, 24), s.line);
    const T = stmts(s.then ? [s.then] : []);
    const E = s.else ? stmts([s.else]) : null;
    const A = 0, dw = d.w / 2, dh = d.h;
    const xT = Math.min(A - GAP / 2 - (T.w - T.cx), A - dw - 12);
    const xE = E ? Math.max(A + GAP / 2 + E.cx, A + dw + 12) : A + dw + 18;
    const top = dh + 26;
    const bottom = top + Math.max(T.h, E ? E.h : 0) + 20;
    const items = [...shift(d.items, A - dw, 0)];
    items.push({ pts: [[A - dw, dh / 2], [xT, dh / 2], [xT, top]], arrow: true, label: yes, at: [A - dw - 6, dh / 2 - 6], anchor: "end" });
    items.push(...shift(T.items, xT - T.cx, top));
    if (T.falls) items.push({ pts: [[xT, top + T.h], [xT, bottom], [A, bottom]] });
    if (E) {
      items.push({ pts: [[A + dw, dh / 2], [xE, dh / 2], [xE, top]], arrow: true, label: no, at: [A + dw + 6, dh / 2 - 6] });
      items.push(...shift(E.items, xE - E.cx, top));
      if (E.falls) items.push({ pts: [[xE, top + E.h], [xE, bottom], [A, bottom]] });
    } else {
      items.push({ pts: [[A + dw, dh / 2], [xE, dh / 2], [xE, bottom], [A, bottom]], label: no, at: [A + dw + 6, dh / 2 - 6] });
    }
    const falls = T.falls || !E || E.falls;
    if (falls) items.push({ dot: [A, bottom] });
    return normalize(items, A, bottom, falls);
  }
  function loop(s, cond, B, update, each) {
    const d = box("decision", wrap(cond, 24), s.line, each ? { each: true } : {});
    const body = update ? seq([B.empty ? null : B, box("process", wrap(update, 34), s.line)]) : B;
    const A = 0, dw = d.w / 2, dh = d.h, top0 = 14;
    const items = [{ pts: [[A, 0], [A, top0]], arrow: true }, ...shift(d.items, A - dw, top0)];
    const bTop = top0 + dh + 26;
    items.push({ pts: [[A, top0 + dh], [A, bTop]], arrow: true, label: yes, at: [A + 6, top0 + dh + 14] });
    items.push(...shift(body.items, A - body.cx, bTop));
    const bBottom = bTop + body.h;
    const left = Math.min(A - dw, A - body.cx) - 22, right = Math.max(A + dw, A - body.cx + body.w) + 22;
    // back to the condition (left), out when it is false (right)
    if (body.falls) items.push({ pts: [[A, bBottom], [A, bBottom + 14], [left, bBottom + 14], [left, 6], [A, 6]], arrow: true });
    const exitY = bBottom + 34;
    items.push({ pts: [[A + dw, top0 + dh / 2], [right, top0 + dh / 2], [right, exitY], [A, exitY]], label: no, at: [A + dw + 6, top0 + dh / 2 - 6] });
    items.push({ dot: [A, exitY] });
    return normalize(items, A, exitY, true, 0);
  }
  function doLoop(s) {
    const B = stmts(s.body ? [s.body] : []);
    const d = box("decision", wrap(s.cond, 24), s.condLine || s.line);
    const A = 0, dw = d.w / 2, dh = d.h, top0 = 14;
    const items = [{ pts: [[A, 0], [A, top0]] }, ...shift(B.items, A - B.cx, top0)];
    const dTop = top0 + B.h + GAP;
    if (B.falls) items.push({ pts: [[A, top0 + B.h], [A, dTop]], arrow: true });
    items.push(...shift(d.items, A - dw, dTop));
    const left = Math.min(A - dw, A - B.cx) - 22;
    items.push({ pts: [[A - dw, dTop + dh / 2], [left, dTop + dh / 2], [left, 6], [A, 6]], arrow: true, label: yes, at: [A - dw - 6, dTop + dh / 2 - 6], anchor: "end" });
    const exitY = dTop + dh + 22;
    items.push({ pts: [[A, dTop + dh], [A, exitY]], label: no, at: [A + 6, dTop + dh + 14] });
    return normalize(items, A, exitY, true, 0);
  }
  function switchBlock(s) {
    const d = box("decision", wrap(`switch (${s.cond})`, 24), s.line);
    const cols = s.cases.map(c => ({ c, b: stmts(c.body) }));
    if (!cols.length) return d;
    const A = 0, dh = d.h, bus = dh + 16, top = bus + 34;
    const total = cols.reduce((sum, x) => sum + Math.max(x.b.w, x.c.label.length * 6.6 + 16), 0) + GAP * (cols.length - 1);
    let x = A - total / 2;
    const items = [...shift(d.items, A - d.w / 2, 0), { pts: [[A, dh], [A, bus]] }];
    const axes = [];
    let maxH = 0;
    for (const { c, b } of cols) {
      const cw2 = Math.max(b.w, c.label.length * 6.6 + 16);
      const ax = x + cw2 / 2;
      axes.push({ ax, b, c });
      maxH = Math.max(maxH, b.h);
      x += cw2 + GAP;
    }
    const bottom = top + maxH + 20;
    items.push({ pts: [[axes[0].ax, bus], [axes[axes.length - 1].ax, bus]] });
    let falls = false;
    for (const { ax, b, c } of axes) {
      items.push({ pts: [[ax, bus], [ax, top]], arrow: true, label: c.label, at: [ax + 5, bus + 14], small: true });
      items.push(...shift(b.items, ax - b.cx, top));
      if (b.falls) { items.push({ pts: [[ax, top + b.h], [ax, bottom]] }); falls = true; }
    }
    const hasDefault = cols.some(x2 => /^default\b/.test(x2.c.label));
    if (!hasDefault) falls = true;
    items.push({ pts: [[Math.min(...axes.map(a => a.ax)), bottom], [Math.max(...axes.map(a => a.ax)), bottom]] });
    if (falls) items.push({ dot: [A, bottom] });
    return normalize(items, A, bottom, falls);
  }
  function tryBlock(s) {
    const T = stmts(s.res ? [{ type: "simple", text: s.res, line: s.line }, ...s.body] : s.body);
    const A = 0, pad = 12, head = 18;
    const gx = A - T.cx - pad, gw = T.w + pad * 2, gy = 0, gh = T.h + pad + head + 10;
    const items = [{ group: true, x: gx, y: gy, w: gw, h: gh, label: "try", line: s.line }];
    if (!T.empty) items.push({ pts: [[A, 0], [A, head + 6]], arrow: true });
    items.push(...shift(T.items, A - T.cx, head + 6));
    const bottom0 = gh;
    let falls = T.falls;
    if (T.falls) items.push({ pts: [[A, head + 6 + T.h], [A, bottom0]] });
    // each catch beside the try, entered from the try's right side (an exception)
    let x = gx + gw + 30, maxH = 0, mergeY;
    const cs = s.catches.map(c => ({ c, b: stmts(c.body) }));
    const catchTop = 34;
    for (const { c, b } of cs) {
      const ax = Math.max(x + b.cx, x + c.label.length * 3.4);
      items.push({ pts: [[gx + gw, catchTop / 2 + 4], [ax, catchTop / 2 + 4], [ax, catchTop + head]], arrow: true, dash: true, label: `catch (${c.label})`, at: [ax + 5, catchTop + head - 6], small: true });
      items.push(...shift(b.items, ax - b.cx, catchTop + head));
      c.ax = ax; c.bottom = catchTop + head + b.h; c.falls = b.falls;
      maxH = Math.max(maxH, c.bottom);
      x = ax - b.cx + Math.max(b.w, c.label.length * 6.8 + 20) + 30;
      if (b.falls) falls = true;
    }
    mergeY = Math.max(bottom0, maxH) + 20;
    if (T.falls) items.push({ pts: [[A, bottom0], [A, mergeY]] });
    for (const { c } of cs) if (c.falls) items.push({ pts: [[c.ax, c.bottom], [c.ax, mergeY], [A, mergeY]] });
    if (falls) items.push({ dot: [A, mergeY] });
    let out = normalize(items, A, mergeY, falls);
    if (s.fin) {
      const F = stmts(s.fin);
      const fh = 18, fpad = 10;
      const fitems = [{ group: true, x: -F.cx - fpad, y: 0, w: F.w + fpad * 2, h: F.h + fh + fpad + 6, label: "finally", line: s.line }, { pts: [[0, 0], [0, fh + 6]], arrow: true }, ...shift(F.items, -F.cx, fh + 6)];
      const fb = normalize(fitems, 0, F.h + fh + fpad + 6, F.falls);
      out = seq([out, fb]);
    }
    return out;
  }
  // a block's items moved so that its left edge is 0; axis A, bottom (exit) y
  function normalize(items, A, bottom, falls, top = 0) {
    let minX = Infinity, maxX = -Infinity, maxY = bottom;
    for (const it of items) {
      const pts = it.pts || (it.dot ? [it.dot] : [[it.x, it.y], [it.x + it.w, it.y + it.h]]);
      for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
      if (it.label && it.at) { const lw = it.label.length * 6.6; const lx = it.anchor === "end" ? it.at[0] - lw : it.at[0]; minX = Math.min(minX, lx); maxX = Math.max(maxX, lx + lw); }
    }
    const moved = shift(items, -minX, 0);
    return { w: maxX - minX, h: Math.max(maxY, bottom) - top, cx: A - minX, falls, items: moved };
  }

  const startBox = box("term", [opts.startLabel || "Başla"], opts.line);
  const body = stmts(tree);
  const endBox = box("term", [opts.endLabel || "Bitir"], opts.endLine || opts.line);
  const all = seq([startBox, body.empty ? null : body, body.empty || body.falls ? endBox : null]);
  const M = 20;
  return { ...all, W: all.w + M * 2, H: all.h + M * 2, M, lh };
}

// ---------- SVG ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export function svg(L, { colors, font }) {
  const out = [];
  const M = L.M;
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" class="flow-svg" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" font-family="${esc(font)}" font-size="12" fill="none" stroke="none">`);
  out.push(`<style>
    .flow-svg text, .flow-svg .bgr{stroke:none}
    .flow-svg .shape{fill:${colors.box};stroke:${colors.fg};stroke-width:1.2}
    .flow-svg .shape.term{fill:${colors.bg}}
    .flow-svg .shape.end{fill:${colors.bg};stroke-width:1.6}
    .flow-svg .shape.end.throw{stroke:${colors.fail}}
    .flow-svg .shape.jump{fill:${colors.bg};stroke-dasharray:4 3}
    .flow-svg .shape.decision{fill:${colors.dec}}
    .flow-svg .shape.io{fill:${colors.io}}
    .flow-svg .group{fill:none;stroke:${colors.muted};stroke-dasharray:5 4}
    .flow-svg .glabel{fill:${colors.muted};font-size:11px}
    .flow-svg .t{fill:${colors.fg}}
    .flow-svg .edge{fill:none;stroke:${colors.fg};stroke-width:1.1}
    .flow-svg .edge.dash{stroke-dasharray:5 4;stroke:${colors.fail}}
    .flow-svg .lbl{fill:${colors.muted};font-size:11px}
    .flow-svg .lbl.small{font-size:10.5px}
    .flow-svg .dot{fill:${colors.fg}}
    .flow-svg .hit{cursor:pointer}
    .flow-svg .hit:hover .shape{stroke:${colors.accent};stroke-width:2}
  </style>`);
  out.push(`<defs><marker id="farrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto" markerUnits="userSpaceOnUse"><path d="M1,1 L9,5 L1,9 Z" fill="${colors.fg}"/></marker></defs>`);
  out.push(`<rect class="bgr" width="100%" height="100%" fill="${colors.bg}"/>`);
  const items = L.items;
  // groups (try, finally) first, then lines, then shapes on top
  for (const it of items.filter(i => i.group)) {
    out.push(`<rect class="group" x="${M + it.x}" y="${M + it.y}" width="${it.w}" height="${it.h}" rx="6"/>`);
    out.push(`<text class="glabel" x="${M + it.x + 8}" y="${M + it.y + 13}">${esc(it.label)}</text>`);
  }
  for (const it of items.filter(i => i.pts)) {
    const d = "M" + it.pts.map(([x, y]) => `${(M + x).toFixed(1)},${(M + y).toFixed(1)}`).join(" L");
    out.push(`<path class="edge${it.dash ? " dash" : ""}" d="${d}"${it.arrow ? ' marker-end="url(#farrow)"' : ""}/>`);
    if (it.label) out.push(`<text class="lbl${it.small ? " small" : ""}" x="${(M + it.at[0]).toFixed(1)}" y="${(M + it.at[1]).toFixed(1)}"${it.anchor ? ` text-anchor="${it.anchor}"` : ""}>${esc(it.label)}</text>`);
  }
  for (const it of items.filter(i => i.dot)) out.push(`<circle class="dot" cx="${M + it.dot[0]}" cy="${M + it.dot[1]}" r="2.5"/>`);
  for (const it of items.filter(i => i.shape)) {
    const x = M + it.x, y = M + it.y, w = it.w, h = it.h;
    const attrs = ` class="hit" data-line="${it.line || ""}"${it.target ? ` data-target="${esc(it.target)}"` : ""}`;
    out.push(`<g${attrs}><title>${esc(it.lines.join(" "))}</title>`);
    if (it.shape === "decision") out.push(`<polygon class="shape decision" points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}"/>`);
    else if (it.shape === "io") out.push(`<polygon class="shape io" points="${x + 12},${y} ${x + w},${y} ${x + w - 12},${y + h} ${x},${y + h}"/>`);
    else if (it.shape === "term" || it.shape === "end" || it.shape === "jump") out.push(`<rect class="shape ${it.shape}${it.kind === "throw" ? " throw" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(h / 2, 18)}"/>`);
    else if (it.shape === "call") out.push(`<rect class="shape" x="${x}" y="${y}" width="${w}" height="${h}"/><line class="edge" x1="${x + 7}" y1="${y}" x2="${x + 7}" y2="${y + h}"/><line class="edge" x1="${x + w - 7}" y1="${y}" x2="${x + w - 7}" y2="${y + h}"/>`);
    else out.push(`<rect class="shape" x="${x}" y="${y}" width="${w}" height="${h}"/>`);
    const ty = y + h / 2 - (it.lines.length - 1) * L.lh / 2 + 4;
    it.lines.forEach((ln, i) => out.push(`<text class="t" x="${x + w / 2}" y="${(ty + i * L.lh).toFixed(1)}" text-anchor="middle">${esc(ln)}</text>`));
    out.push("</g>");
  }
  out.push("</svg>");
  return out.join("\n");
}

// ---------- Mermaid and PlantUML ----------
export function mermaid(tree, { name, yes = "Evet", no = "Hayır", start = "Başla", end = "Bitir" }) {
  let n = 0;
  const id = () => `n${++n}`;
  const q = (t) => `"${String(t).replace(/"/g, "#quot;")}"`;
  const lines = ["flowchart TD"];
  // returns [entry id, exit ids (falling through)]
  const one = (s) => {
    const k = id();
    switch (s.type) {
      case "io": lines.push(`  ${k}[/${q(s.text)}/]`); return [k, [k]];
      case "call": lines.push(`  ${k}[[${q(s.text)}]]`); return [k, [k]];
      case "return": case "throw": lines.push(`  ${k}([${q(s.text)}])`); return [k, []];
      case "break": case "continue": lines.push(`  ${k}([${q(s.text)}])`); return [k, []];
      case "if": {
        lines.push(`  ${k}{${q(s.cond)}}`);
        const [te, tx] = list(s.then ? [s.then] : []);
        const outs = [];
        if (te) { lines.push(`  ${k} -->|${yes}| ${te}`); outs.push(...tx); } else outs.push(`${k}|${yes}`);
        if (s.else) { const [ee, ex] = list([s.else]); if (ee) { lines.push(`  ${k} -->|${no}| ${ee}`); outs.push(...ex); } } else outs.push(`${k}|${no}`);
        return [k, outs];
      }
      case "while": case "foreach": case "for": {
        let entry = k;
        if (s.type === "for" && s.init) { const i0 = id(); lines.push(`  ${i0}[${q(s.init)}]`); lines.push(`  ${i0} --> ${k}`); entry = i0; }
        lines.push(`  ${k}{${q(s.cond)}}`);
        const body = [...(s.body ? [s.body] : [])];
        const [be, bx] = list(body);
        let tail = bx;
        if (s.type === "for" && s.update) { const u = id(); lines.push(`  ${u}[${q(s.update)}]`); for (const x of bx) link(x, u); if (!be) lines.push(`  ${k} -->|${yes}| ${u}`); tail = [u]; }
        if (be) lines.push(`  ${k} -->|${yes}| ${be}`);
        for (const x of tail) link(x, k);
        return [entry, [`${k}|${no}`]];
      }
      case "do": {
        const [be, bx] = list(s.body ? [s.body] : []);
        lines.push(`  ${k}{${q(s.cond)}}`);
        for (const x of bx) link(x, k);
        if (be) lines.push(`  ${k} -->|${yes}| ${be}`);
        return [be || k, [`${k}|${no}`]];
      }
      case "switch": {
        lines.push(`  ${k}{${q("switch (" + s.cond + ")")}}`);
        const outs = [];
        for (const c of s.cases) {
          const [ce, cx] = list(c.body);
          if (ce) { lines.push(`  ${k} -->|${c.label.replace(/\|/g, "/")}| ${ce}`); outs.push(...cx); } else outs.push(`${k}|${c.label}`);
        }
        if (!s.cases.some(c => /^default\b/.test(c.label))) outs.push(k);
        return [k, outs];
      }
      case "try": {
        const [te, tx] = list(s.body);
        const outs = [...tx];
        for (const c of s.catches) {
          const [ce, cx] = list(c.body);
          if (ce && te) lines.push(`  ${te} -.->|catch ${c.label.replace(/\|/g, "/")}| ${ce}`);
          outs.push(...cx);
        }
        if (s.fin) { const [fe, fx] = list(s.fin); if (fe) { for (const x of outs) link(x, fe); return [te || fe, fx]; } }
        return [te || k, outs];
      }
      default: lines.push(`  ${k}[${q(s.text)}]`); return [k, [k]];
    }
  };
  const link = (from, to) => {
    const [f, lab] = String(from).split("|");
    lines.push(lab ? `  ${f} -->|${lab}| ${to}` : `  ${f} --> ${to}`);
  };
  const list = (stmts) => {
    let entry = null, exits = null;
    for (const s of stmts.flatMap(x => (x.type === "block" ? x.body : [x]))) {
      const [e, x] = one(s);
      if (entry === null) entry = e; else for (const p of exits) link(p, e);
      exits = x;
    }
    return [entry, exits || []];
  };
  const s0 = id(); lines.push(`  ${s0}([${q(start + (name ? ": " + name : ""))}])`);
  const [e, x] = list(tree);
  if (e) lines.push(`  ${s0} --> ${e}`);
  const z = id(); lines.push(`  ${z}([${q(end)}])`);
  if (e) for (const p of x) link(p, z); else lines.push(`  ${s0} --> ${z}`);
  return lines.join("\n") + "\n";
}
export function plantuml(tree, { name, yes = "Evet", no = "Hayır" }) {
  const out = ["@startuml", `title ${name || ""}`.trim(), "start"];
  const t = (s) => String(s).replace(/;/g, "；");
  const put = (stmts, ind) => {
    for (const s of stmts.flatMap(x => (x.type === "block" ? x.body : [x]))) {
      switch (s.type) {
        case "io": out.push(`${ind}:${t(s.text)}/`); break;
        case "call": out.push(`${ind}:${t(s.text)}|`); break;
        case "return": out.push(`${ind}:${t(s.text)};`, `${ind}stop`); break;
        case "throw": out.push(`${ind}:${t(s.text)};`, `${ind}end`); break;
        case "break": out.push(`${ind}break`); break;
        case "continue": out.push(`${ind}:continue;`); break;
        case "if":
          out.push(`${ind}if (${t(s.cond)}) then (${yes})`);
          put(s.then ? [s.then] : [], ind + "  ");
          if (s.else) {
            const e = s.else.type === "block" && s.else.body.length === 1 ? s.else.body[0] : s.else;
            out.push(`${ind}else (${no})`); put([e], ind + "  ");
          }
          out.push(`${ind}endif`);
          break;
        case "while": case "foreach":
          out.push(`${ind}while (${t(s.cond)}) is (${yes})`); put(s.body ? [s.body] : [], ind + "  "); out.push(`${ind}endwhile (${no})`); break;
        case "for":
          if (s.init) out.push(`${ind}:${t(s.init)};`);
          out.push(`${ind}while (${t(s.cond)}) is (${yes})`); put(s.body ? [s.body] : [], ind + "  ");
          if (s.update) out.push(`${ind}  :${t(s.update)};`);
          out.push(`${ind}endwhile (${no})`); break;
        case "do":
          out.push(`${ind}repeat`); put(s.body ? [s.body] : [], ind + "  "); out.push(`${ind}repeat while (${t(s.cond)}) is (${yes}) not (${no})`); break;
        case "switch":
          out.push(`${ind}switch (${t(s.cond)})`);
          for (const c of s.cases) { out.push(`${ind}case (${t(c.label)})`); put(c.body, ind + "  "); }
          out.push(`${ind}endswitch`); break;
        case "try":
          out.push(`${ind}partition try {`); put(s.body, ind + "  "); out.push(`${ind}}`);
          for (const c of s.catches) { out.push(`${ind}partition "catch (${t(c.label)})" {`); put(c.body, ind + "  "); out.push(`${ind}}`); }
          if (s.fin) { out.push(`${ind}partition finally {`); put(s.fin, ind + "  "); out.push(`${ind}}`); }
          break;
        default: out.push(`${ind}:${t(s.text)};`);
      }
    }
  };
  put(tree, "");
  out.push("stop", "@enduml");
  return out.join("\n") + "\n";
}
