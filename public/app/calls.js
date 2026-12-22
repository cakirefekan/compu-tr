// Who calls whom, read from the code (no run): the call sites of each method or function, each
// resolved like "go to definition" (navigate.js) to a method of the project or to the library.
// Used by the call graph, the package diagram and the sequence diagram (seq.js).
import * as Flow from "./flow.js";
import { resolveJava, resolveC } from "./navigate.js";
import { model as umlModel } from "./uml.js";

const NOT_CALLS = new Set(["if", "for", "while", "switch", "catch", "return", "synchronized", "sizeof", "assert", "throw", "do", "else", "case", "new", "_Alignof", "alignof", "defined", "typeof"]);
const OVERRIDDEN_BY_LIBRARY = new Set(["toString", "equals", "hashCode", "compareTo", "compare", "run", "call", "close", "iterator", "accept", "apply", "test", "get", "uncaughtException", "handle"]);

function matchParen(mask, i) {
  let depth = 0;
  for (let k = i; k < mask.length; k++) {
    if (mask[k] === "(") depth++;
    else if (mask[k] === ")" && --depth === 0) return k;
  }
  return -1;
}
export function countArgs(mask, open, close) {
  const inner = mask.slice(open + 1, close);
  if (!inner.trim()) return 0;
  let depth = 0, n = 1;
  for (const c of inner) {
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "," && depth === 0) n++;
  }
  return n;
}

// the calls in mask[a, b), in the order they run: a call's arguments before the call
// [{name, pos (of the name), open, close, isNew, args}]
export function callSites(mask, a, b) {
  const out = [];
  const re = /([A-Za-z_$][\w$]*)\s*(?:<[^<>()]*(?:<[^<>()]*>[^<>()]*)*>)?\s*\(/g;
  re.lastIndex = a;
  let m;
  while ((m = re.exec(mask)) && m.index < b) {
    const name = m[1];
    if (NOT_CALLS.has(name)) continue;
    const before = mask.slice(Math.max(0, m.index - 8), m.index);
    // super(...) and this(...) at the start of a constructor: the constructor they call
    if (name === "super" || name === "this") {
      if (!/(^|[;{}])\s*$/.test(mask.slice(Math.max(0, m.index - 40), m.index))) continue;
      const open = m.index + m[0].length - 1, close = matchParen(mask, open);
      if (close > 0 && close <= b) out.push({ name, pos: m.index, open, close, isNew: false, ctorCall: true, args: countArgs(mask, open, close) });
      continue;
    }
    if (/@\s*$/.test(before) || /::\s*$/.test(before)) continue;
    const open = m.index + m[0].length - 1;
    const close = matchParen(mask, open);
    if (close < 0 || close > b) continue;
    const isNew = /\bnew\s+(?:[\w$]+\s*\.\s*)*$/.test(mask.slice(Math.max(0, m.index - 60), m.index));
    // a method or function declared here (a local class): not a call
    if (!isNew && /[\w$>\]]\s+$/.test(before) && !/\b(return|else|case|throw|yield)\s+$/.test(before) && /\)\s*(throws[^{;]*)?\{/.test(mask.slice(close, close + 60).replace(/\s+/g, " ").slice(0, 60)) && !/[=(,]\s*$/.test(before)) continue;
    out.push({ name, pos: m.index, open, close, isNew, args: countArgs(mask, open, close) });
  }
  return out.sort((x, y) => x.close - y.close);
}

// ---------- resolving ----------
// One analysis of the project: methods, a way to resolve a call site, the code of each file.
export function analysis(files, lang, lib) {
  const methods = Flow.methods(files, lang);
  const byLine = new Map(methods.map(m => [`${m.path}:${m.line}`, m]));
  const cache = {};
  const masks = cache.masks = {};
  const maskOf = (path) => masks[path] ??= (lang === "c" ? Flow.cMask(files[path]) : Flow.mask(files[path]));
  // {kind: "method", m} | {kind: "type", name, path, line} (new of a class with no constructor) |
  // {kind: "lib", cls, name} | null
  const arity = (x) => { const d = (x.detail || "()").slice(1, -1).trim(); return d ? d.split(",").length : 0; };
  function resolve(path, site, caller) {
    if (site.ctorCall) {
      if (!caller || lang === "c") return null;
      let cls = caller.cls.split(".").pop();
      if (site.name === "super") {
        const ext = new RegExp(`\\b(?:class|record)\\s+${cls.replace(/\$/g, "\\$")}\\b[^{]*?\\bextends\\s+([\\w$.]+)`).exec(maskOf(caller.path));
        if (!ext) return null;
        cls = ext[1].split(".").pop();
      }
      const ctors = methods.filter(x => x.kind === "ctor" && x.name === cls);
      const c = ctors.find(x => arity(x) === site.args) || ctors[0];
      if (c) return { kind: "method", m: c };
      return site.name === "super" ? { kind: "lib", cls, name: "super" } : null;
    }
    if (lang === "c") {
      const r = resolveC(files, path, site.pos + 1, cache);
      if (!r) return null;
      if (r.kind === "source") { const m = byLine.get(`${r.path}:${r.line}`); return m ? { kind: "method", m } : null; }
      if (r.kind === "cdoc") return { kind: "lib", cls: null, name: site.name };
      return null;
    }
    const r = resolveJava(files, path, site.pos + 1, lib, cache);
    if (!r) return null;
    if (r.kind === "lib") {
      const simple = r.cls.slice(r.cls.lastIndexOf("/") + 1).replace(/\$/g, ".");
      return { kind: "lib", cls: simple, name: site.isNew ? "<init>" : site.name };
    }
    if (r.kind !== "source") return null;
    if (site.isNew) {
      // the constructor with that many parameters, else the class (its default constructor)
      const ctors = methods.filter(x => x.kind === "ctor" && x.path === r.path && x.name === site.name);
      const c = ctors.find(x => arity(x) === site.args) || ctors[0];
      return c ? { kind: "method", m: c } : { kind: "type", name: site.name, path: r.path, line: r.line };
    }
    const m = byLine.get(`${r.path}:${r.line}`);
    if (m) return { kind: "method", m };
    // a method with no body (abstract, interface): at run time one of the methods that implement
    // it, so all of them (same name and number of parameters)
    const impls = methods.filter(x => x.kind !== "ctor" && x.name === site.name && arity(x) === site.args);
    const declared = r.path.slice(r.path.lastIndexOf("/") + 1).replace(/\.java$/, "");
    return impls.length ? { kind: "abstract", impls, cls: declared, path: r.path, line: r.line } : null;
  }
  return { files, lang, methods, resolve, maskOf };
}

// the methods the library calls by itself (toString for println, compareTo for sort...)
function calledByLibrary(files, m) {
  if (m.kind === "ctor") return false;
  const code = files[m.path];
  const lines = code.split("\n").slice(Math.max(0, m.line - 4), m.line).join("\n");
  return /@Override\b/.test(lines) || OVERRIDDEN_BY_LIBRARY.has(m.name);
}

// ---------- call graph ----------
// {nodes, edges} in the class diagram's form (uml.js layout/svg): a node per method, grouped by
// class (Java) or file (C); an edge per caller and callee, with the number of call sites.
// scope: null for the whole project, or a method key: what can be reached from it
export function callGraph(A, { scope = null, labels = {} } = {}) {
  const { methods, files, lang } = A;
  const edges = new Map();
  for (const m of methods) {
    const mask = A.maskOf(m.path);
    for (const site of callSites(mask, m.open + 1, m.close)) {
      const r = A.resolve(m.path, site, m);
      const targets = r?.kind === "method" ? [r.m] : r?.kind === "abstract" ? r.impls : [];
      for (const T of targets) {
        const k = `${m.key}>${T.key}`;
        const e = edges.get(k) || { from: m.key, to: T.key, kind: "call", count: 0, line: 0 };
        e.count++;
        edges.set(k, e);
      }
    }
  }
  let list = [...edges.values()];
  // entry points: main; the library's own calls (toString, compareTo...) count as reached
  const entries = methods.filter(m => m.name === "main");
  const roots = scope ? methods.filter(m => m.key === scope) : [...entries, ...(lang === "java" ? methods.filter(m => calledByLibrary(files, m)) : [])];
  const reach = new Set();
  const stack = roots.map(m => m.key);
  while (stack.length) {
    const k = stack.pop();
    if (reach.has(k)) continue;
    reach.add(k);
    for (const e of list) if (e.from === k) stack.push(e.to);
  }
  let shown = methods;
  if (scope) { shown = methods.filter(m => reach.has(m.key)); list = list.filter(e => reach.has(e.from) && reach.has(e.to)); }
  // cycles: strongly connected parts with more than one method; recursion: a method calling itself
  const comp = scc(shown.map(m => m.key), list);
  for (const e of list) e.cycle = e.from !== e.to && comp.get(e.from) === comp.get(e.to);
  const nodes = shown.map(m => ({
    id: m.key, simple: m.name, name: `${m.kind === "ctor" ? "«create» " : ""}${lang === "c" ? "" : m.cls + "."}${m.kind === "ctor" ? m.cls.split(".").pop() : m.name}${shortParams(m.detail)}`,
    stereo: m.name === "main" ? labels.entry || "entry" : null, group: null,
    members: [], path: m.path, line: m.line, kind: "method",
    entry: m.name === "main" || (scope && m.key === scope), unused: !scope && !reach.has(m.key),
  }));
  for (const e of list) if (e.from === e.to) e.label = labels.recursion || "recursion";
  return { lang, nodes, edges: list, groups: [...new Set(nodes.map(n => n.group))], flat: true };
}
const shortParams = (d) => { const p = (d || "()").slice(1, -1).trim(); return p ? `(${p.split(",").length > 3 ? "…" : p.replace(/\b[\w$]+\./g, "")})` : "()"; };

// Tarjan: node -> component number
function scc(ids, edges) {
  const adj = new Map(ids.map(id => [id, []]));
  for (const e of edges) adj.get(e.from)?.push(e.to);
  let index = 0, c = 0;
  const idx = new Map(), low = new Map(), on = new Set(), st = [], comp = new Map();
  const visit = (v) => {
    idx.set(v, index); low.set(v, index); index++; st.push(v); on.add(v);
    for (const w of adj.get(v) || []) {
      if (!idx.has(w)) { if (!adj.has(w)) continue; visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
    }
    if (low.get(v) === idx.get(v)) { let w; do { w = st.pop(); on.delete(w); comp.set(w, c); } while (w !== v); c++; }
  };
  for (const id of ids) if (!idx.has(id)) visit(id);
  return comp;
}

// ---------- package / dependency diagram ----------
// Java: a node per package (its classes listed), an edge per pair of packages with the number of
// type dependencies (extends, implements, fields, uses) between them; library packages (from
// imports) when asked. C: a node per file (its functions listed), an edge per #include, and per
// pair of files where one calls the other's functions (with the number of calls).
export function packages(A, { library = false, labels = {} } = {}) {
  const { files, lang } = A;
  const nodes = new Map(), edges = new Map();
  const edge = (from, to, kind, n = 1, label) => {
    if (from === to) return;
    const k = `${from}>${to}>${kind}`;
    const e = edges.get(k) || { from, to, kind, count: 0, label };
    e.count += n;
    edges.set(k, e);
  };
  if (lang === "java") {
    const um = umlModel(files, "java");
    const pkgName = (p) => p || labels.defaultPkg || "(default package)";
    for (const n of um.nodes.filter(x => !x.external)) {
      const id = `pkg:${n.pkg}`;
      if (!nodes.has(id)) nodes.set(id, { id, simple: pkgName(n.pkg), name: pkgName(n.pkg), shape: "package", members: [], group: null, path: n.path, line: 1, kind: "package" });
      if (!n.nested) nodes.get(id).members.push({ kind: "item", text: n.name, line: n.line, path: n.path });
    }
    const byId = new Map(um.nodes.map(x => [x.id, x]));
    const pairs = new Set();
    for (const e of um.edges) {
      const a = byId.get(e.from), b = byId.get(e.to);
      if (!a || !b || a.external || b.external || a.pkg === b.pkg) continue;
      const key = `${a.id}>${b.id}`;
      if (pairs.has(key)) continue;
      pairs.add(key);
      edge(`pkg:${a.pkg}`, `pkg:${b.pkg}`, "dep");
    }
    if (library) {
      for (const [path, code] of Object.entries(files)) {
        if (!/\.java$/.test(path)) continue;
        const pkg = (/^\s*package\s+([\w.]+)\s*;/m.exec(code) || [])[1] || "";
        for (const im of code.matchAll(/^\s*import\s+(?:static\s+)?((?:java|javax)\.[\w.]+?)\.(?:[A-Z][\w$]*|\*)(?:\.[\w$*]+)*\s*;/gm)) {
          const id = `lib:${im[1]}`;
          if (!nodes.has(id)) nodes.set(id, { id, simple: im[1], name: im[1], shape: "package", external: true, members: [], group: null, kind: "package" });
          edge(`pkg:${pkg}`, id, "dep");
        }
      }
    }
  } else {
    for (const path of Object.keys(files).filter(p => /\.[ch]$/.test(p)).sort()) {
      const id = `file:${path}`;
      nodes.set(id, { id, simple: path, name: path, stereo: /\.h$/.test(path) ? "header" : "file", members: [], group: null, path, line: 1, kind: "file" });
    }
    for (const m of A.methods) nodes.get(`file:${m.path}`)?.members.push({ kind: "item", text: `${m.name}()`, line: m.line, path: m.path });
    for (const [path, code] of Object.entries(files)) {
      if (!/\.[ch]$/.test(path)) continue;
      for (const inc of code.matchAll(/^\s*#\s*include\s*([<"])([^>"]+)[>"]/gm)) {
        if (inc[1] === "<") {
          if (!library) continue;
          const id = `lib:${inc[2]}`;
          if (!nodes.has(id)) nodes.set(id, { id, simple: inc[2], name: `<${inc[2]}>`, stereo: "header", external: true, members: [], group: null, kind: "file" });
          edge(`file:${path}`, id, "include", 1, "«include»");
          continue;
        }
        const dir = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "";
        const target = [dir + inc[2], inc[2]].find(p => files[p] !== undefined);
        if (target) edge(`file:${path}`, `file:${target}`, "include", 1, "«include»");
      }
    }
    // calls from one file to the functions of another
    for (const m of A.methods) {
      for (const site of callSites(A.maskOf(m.path), m.open + 1, m.close)) {
        const r = A.resolve(m.path, site, m);
        if (r?.kind === "method" && r.m.path !== m.path) edge(`file:${m.path}`, `file:${r.m.path}`, "dep");
      }
    }
  }
  const list = [...edges.values()];
  const ids = [...nodes.keys()];
  const comp = scc(ids, list);
  for (const e of list) e.cycle = comp.get(e.from) === comp.get(e.to);
  return { lang, nodes: [...nodes.values()], edges: list, groups: [], flat: true };
}

// ---------- text forms of the graphs ----------
const mid = (s) => "n" + Math.abs([...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
export function graphMermaid(g) {
  const out = ["flowchart LR"];
  const q = (t) => `"${String(t).replace(/"/g, "#quot;")}"`;
  const groups = new Map();
  for (const n of g.nodes) { const k = n.group || ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
  for (const [k, list] of groups) {
    if (k) out.push(`  subgraph ${mid("g" + k)}[${q(k)}]`);
    for (const n of list) out.push(`  ${k ? "  " : ""}${mid(n.id)}${n.shape === "package" ? "[/" : "["}${q(n.name)}${n.shape === "package" ? "/]" : "]"}`);
    if (k) out.push("  end");
  }
  for (const e of g.edges) {
    const arrow = e.kind === "call" ? "-->" : "-.->";
    const lab = [e.label, e.count > 1 ? `×${e.count}` : ""].filter(Boolean).join(" ");
    out.push(`  ${mid(e.from)} ${arrow}${lab ? `|${lab.replace(/[|"]/g, "")}|` : ""} ${mid(e.to)}`);
  }
  const cyc = g.edges.map((e, i) => (e.cycle ? i : -1)).filter(i => i >= 0);
  if (cyc.length) out.push(`  linkStyle ${cyc.join(",")} stroke:#b3261e,stroke-width:2px`);
  return out.join("\n") + "\n";
}
export function graphPlantuml(g) {
  const out = ["@startuml"];
  const groups = new Map();
  for (const n of g.nodes) { const k = n.group || ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
  for (const [k, list] of groups) {
    if (k) out.push(`rectangle "${k}" {`);
    for (const n of list) out.push(`${k ? "  " : ""}${n.shape === "package" ? "package" : n.kind === "file" ? "file" : "rectangle"} "${n.name.replace(/"/g, "'")}" as ${mid(n.id)}${n.external ? " #lightgray" : ""}`);
    if (k) out.push("}");
  }
  for (const e of g.edges) {
    const lab = [e.label, e.count > 1 ? `×${e.count}` : ""].filter(Boolean).join(" ");
    const arrow = e.kind === "call" ? (e.cycle ? "-[#red]->" : "-->") : (e.cycle ? ".[#red].>" : "..>");
    out.push(`${mid(e.from)} ${arrow} ${mid(e.to)}${lab ? ` : ${lab}` : ""}`);
  }
  out.push("@enduml");
  return out.join("\n") + "\n";
}
