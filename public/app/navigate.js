// Go to definition (Ctrl/Cmd + click, F3): what a name in the code refers to.
//  Java: the project's classes, methods, fields and variables -> {kind: "source", path, line};
//        the class library's classes and members -> {kind: "lib", cls, member?} (shown from the
//        class files of the chosen Java version, javalib.js). Chains are followed through declared
//        types: System.out.println, sc.nextLine().trim(), list.size().
//  C:    the project's functions, structs and globals; #include "x.h"; library functions ->
//        {kind: "cdoc", name}.
// A light reading of the code (no type inference beyond declarations); javac stays the judge.
import { codeMask, topLevelTypes } from "/runtime/engine.js";
import { outline } from "./outline.js";
import { typeClass } from "./javalib.js";

const ID = /[\w$]/;
const KEYWORDS = new Set("abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null var record yield sealed permits".split(" "));
const IMPLICIT_PKGS = ["java/util", "java/util/function", "java/util/stream", "java/io", "java/math"];
const PKG_RANK = ["java/lang/", "java/util/", "java/io/", "java/time/", "java/math/", "java/text/", "java/util/function/", "java/util/stream/", "java/util/concurrent/", "java/nio/"];
const escapeRe = (s) => s.replace(/[$]/g, "\\$");

function lineOf(code, index) {
  let line = 1;
  for (let i = 0; i < index && i < code.length; i++) if (code.charCodeAt(i) === 10) line++;
  return line;
}

// the identifier at pos: {from, to, name}
function wordAt(mask, pos) {
  if (!ID.test(mask[pos] || "") && !ID.test(mask[pos - 1] || "")) return null;
  let from = pos, to = pos;
  while (from > 0 && ID.test(mask[from - 1])) from--;
  while (to < mask.length && ID.test(mask[to])) to++;
  const name = mask.slice(from, to);
  return name && !/^\d/.test(name) ? { from, to, name } : null;
}
export function identifierAt(code, pos) {
  return wordAt(codeMask(code || ""), pos);
}

// number of arguments of the call whose "(" is at open
function countArgs(mask, open) {
  let depth = 0, n = 0, any = false;
  for (let i = open; i < mask.length; i++) {
    const c = mask[i];
    if (c === "(" || c === "[" || c === "{" || c === "<" && false) depth++;
    else if (c === ")" || c === "]" || c === "}") { depth--; if (depth === 0) return any ? n + 1 : 0; }
    else if (depth === 1) { if (c === ",") n++; else if (!/\s/.test(c)) any = true; }
  }
  return any ? n + 1 : 0;
}
const skipSpaceBack = (mask, j) => { while (j >= 0 && /\s/.test(mask[j])) j--; return j; };
function matchBack(mask, j, open, close) {
  let depth = 0;
  for (; j >= 0; j--) {
    if (mask[j] === close) depth++;
    else if (mask[j] === open) { depth--; if (depth === 0) return j; }
  }
  return -1;
}
// a.b().c before the name at from: [{name, call, args, ctor}]
function chainBefore(mask, from) {
  const segs = [];
  let j = skipSpaceBack(mask, from - 1);
  while (j >= 0 && mask[j] === ".") {
    j = skipSpaceBack(mask, j - 1);
    let call = false, args, index = false;
    if (mask[j] === ")") {
      const open = matchBack(mask, j, "(", ")");
      if (open < 0) return null;
      args = countArgs(mask, open);
      call = true;
      j = skipSpaceBack(mask, open - 1);
    } else if (mask[j] === "]") {
      const open = matchBack(mask, j, "[", "]");
      if (open < 0) return null;
      index = true;
      j = skipSpaceBack(mask, open - 1);
    }
    let end = j + 1;
    while (j >= 0 && ID.test(mask[j])) j--;
    const name = mask.slice(j + 1, end);
    if (!name) return null;   // ("x").length(), (a + b).foo: not followed
    const before = mask.slice(Math.max(0, j - 5), j + 1);
    const ctor = call && /\bnew\s+$/.test(before);
    segs.unshift({ name, call, args, index, ctor });
    if (ctor) break;
    j = skipSpaceBack(mask, j);
  }
  return segs;
}

// ---------- the project's Java types ----------
function projectIndex(files) {
  const types = new Map();   // simple name -> [{path, node, pkg, qname, ext}]
  for (const [path, code] of Object.entries(files)) {
    if (!/\.java$/.test(path) || /module-info\.java$/.test(path)) continue;
    const mask = codeMask(code);
    const pkg = (/^\s*package\s+([\w.]+)\s*;/m.exec(mask) || [])[1] || "";
    let nodes = [];
    try { nodes = outline(code, "java"); } catch { nodes = []; }
    const walk = (list, outer) => {
      for (const n of list) {
        if (!/^(class|interface|enum|record)$/.test(n.kind)) continue;
        const ext = new RegExp(`\\b(?:class|record)\\s+${escapeRe(n.name)}\\b[^{]*?\\bextends\\s+([\\w.$]+)`).exec(mask);
        const t = { path, node: n, pkg, qname: (pkg ? pkg + "." : "") + (outer ? outer + "." : "") + n.name, ext: ext ? ext[1] : null };
        if (!types.has(n.name)) types.set(n.name, []);
        types.get(n.name).push(t);
        walk(n.children || [], (outer ? outer + "." : "") + n.name);
      }
    };
    walk(nodes, "");
  }
  return types;
}

function fileContext(code, mask, path, files) {
  const imports = { single: [], wild: [], staticSingle: [], staticWild: [] };
  for (const m of mask.matchAll(/^\s*import\s+(static\s+)?([\w.]+)(\.\*)?\s*;/gm)) {
    const name = m[2];
    if (m[1]) (m[3] ? imports.staticWild : imports.staticSingle).push(name);
    else (m[3] ? imports.wild : imports.single).push(name);
  }
  const pkg = (/^\s*package\s+([\w.]+)\s*;/m.exec(mask) || [])[1] || "";
  const compact = topLevelTypes(code).length === 0;
  return { imports, pkg, compact, path, files };
}

// a variable or field declared in this file: {type (text), index}, closest before pos first
function findDecl(code, mask, name, pos) {
  const re = new RegExp(String.raw`(?:^|[^\w$.])((?:[A-Za-z_$][\w$]*\s*\.\s*)*[A-Za-z_$][\w$]*(?:\s*<(?:[^<>;{}=]|<(?:[^<>;{}=]|<[^<>;{}=]*>)*>)*>)?(?:\s*\[\s*\])*(?:\s*\.\.\.)?)\s+(${escapeRe(name)})\s*(?=[=;,:)\[]|$)`, "gm");
  let before = null, after = null;
  for (const m of mask.matchAll(re)) {
    const type = m[1].trim();
    if (KEYWORDS.has(type.split(/[\s<\[.]/)[0]) && type !== "var" && !/^(int|long|double|float|boolean|char|byte|short)\b/.test(type)) continue;
    const index = m.index + m[0].lastIndexOf(m[2], m[0].length);
    let t = type;
    if (t === "var") {
      const rhs = code.slice(index + name.length);
      const nm = /^\s*=\s*new\s+([\w.$]+)/.exec(rhs);
      t = nm ? nm[1] : /^\s*=\s*"/.test(rhs) ? "String" : null;
    }
    const d = { type: t, index };
    if (index <= pos) before = d; else if (!after) after = d;
  }
  return before || after;
}

// ---------- Java ----------
// cache: an object kept by a caller that asks about many places of the same files (diagrams)
export function resolveJava(files, path, pos, lib, cache = null) {
  const code = files[path];
  if (code == null) return null;
  const masks = cache ? (cache.masks ||= {}) : {};
  const mask = masks[path] ??= codeMask(code);
  const w = wordAt(mask, pos);
  if (!w || KEYWORDS.has(w.name)) return null;
  const ctxs = cache ? (cache.ctxs ||= {}) : {};
  const ctx = ctxs[path] ??= fileContext(code, mask, path, files);
  const index = cache ? (cache.index ||= projectIndex(files)) : projectIndex(files);

  let k = w.to;
  while (/\s/.test(mask[k])) k++;
  const call = mask[k] === "(";
  const target = { name: w.name, call, args: call ? countArgs(mask, k) : undefined, ctor: call && /\bnew\s+$/.test(mask.slice(Math.max(0, w.from - 5), w.from)) };
  const chain = chainBefore(mask, w.from);
  if (chain === null) return null;

  const resolveType = (name) => {
    if (!name) return null;
    const base = name.replace(/<.*$/s, "").replace(/\s|\[\]|\.\.\./g, "");
    if (/^(int|long|double|float|boolean|char|byte|short|void)$/.test(base)) return null;
    if (base.includes(".")) {
      // Map.Entry, java.util.List
      const parts = base.split(".");
      if (/^[a-z]/.test(parts[0])) {
        const internal = parts.join("/");
        if (lib?.has(internal)) return { lib: internal };
        const proj = (index.get(parts[parts.length - 1]) || []).find(t => t.qname === base);
        return proj ? { proj } : null;
      }
      let t = resolveType(parts[0]);
      for (const p of parts.slice(1)) t = t && nestedType(t, p);
      return t;
    }
    const cands = index.get(base) || [];
    if (cands.length) {
      const imp = ctx.imports.single.find(i => i.split(".").pop() === base);
      return { proj: (imp && cands.find(c => c.qname === imp)) || cands.find(c => c.pkg === ctx.pkg) || cands[0] };
    }
    if (!lib) return null;
    const single = ctx.imports.single.find(i => i.split(".").pop() === base);
    if (single) {
      const internal = single.replace(/\./g, "/");
      if (lib.has(internal)) return { lib: internal };
      const nested = internal.replace(/\/([A-Z][\w$]*)\/([A-Z][\w$]*)$/, "/$1$$$2");
      if (lib.has(nested)) return { lib: nested };
    }
    const pkgs = ["java/lang", ...ctx.imports.wild.map(w => w.replace(/\./g, "/")), ...(ctx.compact ? IMPLICIT_PKGS : [])];
    for (const p of pkgs) if (lib.has(`${p}/${base}`)) return { lib: `${p}/${base}` };
    const rank = (n) => { const i = PKG_RANK.findIndex(p => n.startsWith(p) && !n.slice(p.length).includes("/")); return i < 0 ? 99 : i; };
    const all = lib.bySimple(base).filter(n => !n.includes("$")).sort((a, b) => rank(a) - rank(b));
    if (all.length) return { lib: all[0] };
    // a JDK class the library does not have (yet)
    const gap = (lib.gapClassBySimple?.(base) || []).sort((a, b) => rank(a) - rank(b));
    return gap.length ? { gap: gap[0] } : null;
  };
  const nestedType = (t, name) => {
    if (t.lib) return lib.has(`${t.lib}$${name}`) ? { lib: `${t.lib}$${name}` } : null;
    const n = (t.proj.node.children || []).find(c => c.name === name && /^(class|interface|enum|record)$/.test(c.kind));
    return n ? { proj: (index.get(name) || []).find(x => x.node === n) } : null;
  };
  const superOf = (t) => {
    if (t.lib) { const c = lib.cls(t.lib); return c?.superName ? { lib: c.superName } : null; }
    return t.proj.ext ? resolveType(t.proj.ext) : lib?.has("java/lang/Object") ? { lib: "java/lang/Object" } : null;
  };
  // a member of a type: {loc (where to go), result (its type, for a chain)}
  const memberOf = (t, seg, depth = 0) => {
    if (!t || depth > 8) return null;
    if (t.gap) return null;
    if (t.lib) {
      const found = lib.member(t.lib, seg.name, { call: seg.call, args: seg.args });
      if (!found) {
        // in this version's JDK, not (yet) in the library
        const gm = (lib.gapMembers?.(t.lib) || []).filter(m => m.name === (seg.ctor ? "<init>" : seg.name) && (seg.call ? m.kind !== "field" : m.kind === "field"));
        const pick = gm.find(m => seg.args === undefined || (m.params || []).length === seg.args) || gm[0];
        if (pick) return { loc: { kind: "lib", cls: t.lib, member: { name: pick.name, call: seg.call, args: seg.args, desc: pick.desc, gap: true } }, result: null };
      }
      if (!found) return !seg.call && /^[A-Z]/.test(seg.name) && lib.has(`${t.lib}$${seg.name}`)
        ? { loc: { kind: "lib", cls: `${t.lib}$${seg.name}` }, result: { lib: `${t.lib}$${seg.name}` } } : null;
      const m = found.member;
      const rt = typeClass(seg.call ? m.erasedRet : m.erased);
      const owner = found.owner.flags & 1 ? found.owner.name : t.lib;
      return { loc: { kind: "lib", cls: owner, member: { name: seg.name, call: seg.call, args: seg.args, desc: m.desc } }, result: rt ? { lib: rt } : null };
    }
    const kids = t.proj.node.children || [];
    let n;
    if (seg.call) {
      const ms = kids.filter(c => (c.kind === "method" || c.kind === "ctor") && c.name === seg.name);
      const arity = (c) => { const d = (c.detail || "()").slice(1, -1).trim(); return d ? d.split(",").length : 0; };
      n = ms.find(c => seg.args === undefined || arity(c) === seg.args) || ms[0];
    } else n = kids.find(c => (c.kind === "field" || c.kind === "const") && c.name === seg.name)
      || kids.find(c => /^(class|interface|enum|record)$/.test(c.kind) && c.name === seg.name);
    if (n) {
      const result = /^(class|interface|enum|record)$/.test(n.kind) ? nestedType(t, n.name) : n.kind === "const" ? t : n.ret ? resolveType(n.ret) : null;
      return { loc: { kind: "source", path: t.proj.path, line: n.line }, result };
    }
    return memberOf(superOf(t), seg, depth + 1);
  };
  const enclosing = () => {
    const top = topLevelTypes(code).find(t => t.start <= pos && pos <= t.end);
    const name = top?.name || (ctx.compact ? path.slice(path.lastIndexOf("/") + 1).replace(/\.java$/, "") : null);
    const cands = name ? (index.get(name) || []).filter(c => c.path === path) : [];
    return cands.length ? { proj: cands[0] } : null;
  };
  const staticImport = (seg) => {
    if (!lib) return null;
    for (const s of ctx.imports.staticSingle) {
      const cls = s.slice(0, s.lastIndexOf(".")).replace(/\./g, "/"), member = s.slice(s.lastIndexOf(".") + 1);
      if (member === seg.name) { const r = memberOf({ lib: cls }, seg); if (r) return r; }
    }
    for (const s of ctx.imports.staticWild) { const r = memberOf({ lib: s.replace(/\./g, "/") }, seg); if (r) return r; }
    return null;
  };
  const typeLoc = (t) => (t.gap ? { kind: "lib", cls: t.gap, gap: true } : t.lib ? { kind: "lib", cls: t.lib } : { kind: "source", path: t.proj.path, line: t.proj.node.line });

  // the clicked name alone
  if (!chain.length) {
    if (target.ctor || (!call && /^[A-Z]/.test(w.name) && !findDecl(code, mask, w.name, pos))) {
      const t = resolveType(w.name);
      return t ? typeLoc(t) : null;
    }
    if (call) {
      const r = memberOf(enclosing(), target) || staticImport(target);
      return r ? r.loc : null;
    }
    const d = findDecl(code, mask, w.name, pos);
    if (d) return { kind: "source", path, line: lineOf(code, d.index) };
    const r = memberOf(enclosing(), target) || staticImport(target);
    if (r) return r.loc;
    const t = /^[A-Z]/.test(w.name) ? resolveType(w.name) : null;
    return t ? typeLoc(t) : null;
  }

  // a.b.c: the first part, then each member's type
  let t = null, i = 0;
  const head = chain[0];
  if (head.name === "this" && !head.call) t = enclosing();
  else if (head.name === "super" && !head.call) t = enclosing() && superOf(enclosing());
  else if (head.ctor) t = resolveType(head.name);
  else if (head.call) t = (memberOf(enclosing(), head) || staticImport(head))?.result || null;
  else {
    const d = findDecl(code, mask, head.name, w.from);
    if (d && !head.index) t = resolveType(d.type);
    else if (/^[A-Z]/.test(head.name)) t = resolveType(head.name);
    else if (lib) {
      // a package: java.util.List.of
      let pkg = head.name;
      for (i = 1; i < chain.length; i++) {
        if (lib.has(`${pkg}/${chain[i].name}`)) { t = { lib: `${pkg}/${chain[i].name}` }; break; }
        pkg += "/" + chain[i].name;
      }
      if (!t) {
        if (lib.has(`${pkg}/${w.name}`)) return { kind: "lib", cls: `${pkg}/${w.name}` };
        t = (memberOf(enclosing(), head) || {}).result || null;
        i = 0;
      }
    }
  }
  for (i = i + 1; t && i < chain.length; i++) {
    const seg = chain[i];
    if (seg.index) { t = null; break; }
    const r = memberOf(t, seg);
    t = r ? r.result : null;
  }
  if (!t) return null;
  const r = memberOf(t, target);
  return r ? r.loc : null;
}

// ---------- C ----------
export function resolveC(files, path, pos, cache = null) {
  const code = files[path];
  if (code == null) return null;
  // #include "x.h"
  const lineStart = code.lastIndexOf("\n", pos - 1) + 1, lineEnd = code.indexOf("\n", pos);
  const line = code.slice(lineStart, lineEnd < 0 ? code.length : lineEnd);
  const inc = /^\s*#\s*include\s*"([^"]+)"/.exec(line);
  if (inc) {
    const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
    const cand = [dir + inc[1], inc[1]].find(p => files[p] !== undefined);
    return cand ? { kind: "source", path: cand, line: 1 } : null;
  }
  const masks = cache ? (cache.masks ||= {}) : {};
  const mask = masks[path] ??= codeMask(code);
  const w = wordAt(mask, pos);
  if (!w || KEYWORDS.has(w.name) && !/^(main)$/.test(w.name)) return null;
  // the project's own functions, structs and globals (definitions)
  for (const [p, text] of Object.entries(files)) {
    if (!/\.[ch]$/.test(p)) continue;
    let nodes = [];
    const outs = cache ? (cache.outlines ||= {}) : {};
    try { nodes = outs[p] ??= outline(text, "c"); } catch { nodes = []; }
    const n = nodes.find(x => x.name === w.name);
    if (n) return { kind: "source", path: p, line: n.line };
  }
  // a local variable: its declaration above
  const decl = new RegExp(String.raw`\b(?:int|long|short|char|float|double|unsigned|signed|size_t|bool|struct\s+\w+|[A-Za-z_]\w*_t)\b[\w\s*]*?\b${escapeRe(w.name)}\b\s*(?=[=;,\[)])`, "g");
  let found = null;
  for (const m of mask.matchAll(decl)) if (m.index <= pos) found = m;
  if (found) return { kind: "source", path, line: lineOf(code, found.index) };
  return /^[a-z_]\w*$/.test(w.name) ? { kind: "cdoc", name: w.name } : null;
}
