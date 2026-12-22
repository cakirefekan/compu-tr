// UML class diagram of a project, drawn here (SVG; no outside service, works offline).
//  Java: classes, interfaces, enums and records with their fields and methods (+ public, - private,
//        # protected, ~ package; static underlined, abstract in italics), packages as frames;
//        generalization (extends), realization (implements), and associations from field types
//        (multiplicity * for arrays and collections, 0..1 for Optional), dependencies («use») when
//        a class's code uses another project class otherwise. Direct supertypes from the
//        class library (Exception, Runnable...) are shown as small grey boxes.
//  C:    structs with their fields (associations from struct fields), and each file with its
//        functions and globals (+ visible to other files, - static); #include "x.h" as a dependency,
//        and a file's use of a struct («use»).
// Also the same diagram as Mermaid and PlantUML text.
import { codeMask } from "/runtime/engine.js";
import { outline } from "./outline.js";

const VIS = { public: "+", private: "-", protected: "#", package: "~" };
const MANY = new Set(["List", "ArrayList", "LinkedList", "Set", "HashSet", "LinkedHashSet", "TreeSet", "SortedSet", "NavigableSet",
  "Collection", "Queue", "Deque", "ArrayDeque", "PriorityQueue", "Iterable", "Stack", "Vector", "CopyOnWriteArrayList", "BlockingQueue",
  "LinkedBlockingQueue", "ArrayBlockingQueue", "ConcurrentLinkedQueue", "Stream"]);
const MAPS = new Set(["Map", "HashMap", "LinkedHashMap", "TreeMap", "SortedMap", "NavigableMap", "ConcurrentHashMap", "ConcurrentMap", "EnumMap", "Hashtable"]);
const baseName = (p) => p.slice(p.lastIndexOf("/") + 1);
const dirName = (p) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");

// top-level generic arguments of "Map<String, List<Ogrenci>>" -> ["String", "List<Ogrenci>"]
function typeArgs(t) {
  const i = t.indexOf("<");
  if (i < 0) return [];
  const out = [];
  let depth = 0, cur = "";
  for (const ch of t.slice(i + 1, t.lastIndexOf(">"))) {
    if (ch === "<") depth++;
    if (ch === ">") depth--;
    if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.map(a => a.replace(/^\?\s*(extends|super)\s+/, ""));
}
const rawName = (t) => t.replace(/<.*$/s, "").replace(/\[\s*\]|\.\.\./g, "").trim().split(".").pop();
const stripGenerics = (t) => { let prev; do { prev = t; t = t.replace(/<[^<>]*>/g, ""); } while (t !== prev); return t; };
// the project type a field refers to, and how many: {name, mult}
function fieldTarget(type) {
  const t = type.replace(/\s+/g, " ").trim();
  const arrays = /(\[\s*\]|\.\.\.)\s*$/.test(t);
  const raw = rawName(t);
  if (arrays) return { name: raw, mult: "*" };
  if (MANY.has(raw)) { const a = typeArgs(t)[0]; return a ? { name: rawName(a), mult: "*", via: raw } : null; }
  if (MAPS.has(raw)) { const a = typeArgs(t)[1]; return a ? { name: rawName(a), mult: "*", via: raw } : null; }
  if (raw === "Optional") { const a = typeArgs(t)[0]; return a ? { name: rawName(a), mult: "0..1" } : null; }
  return { name: raw, mult: "1" };
}

// ---------- model ----------
// {nodes: [{id, name, stereo, abstract, external, group, path, line, members: [{text, vis, static, abstract, line}]}],
//  edges: [{from, to, kind: "extends"|"implements"|"assoc"|"include"|"use", label, mult}], groups: [name]}
export function model(files, lang) {
  return lang === "c" ? modelC(files) : modelJava(files);
}

function modelJava(files) {
  const nodes = [], edges = [], byName = new Map();
  const add = (n) => { nodes.push(n); if (!byName.has(n.simple)) byName.set(n.simple, []); byName.get(n.simple).push(n); return n; };
  for (const [path, code] of Object.entries(files)) {
    if (!/\.java$/.test(path) || /module-info\.java$/.test(path)) continue;
    const mask = codeMask(code);
    const pkg = (/^\s*package\s+([\w.]+)\s*;/m.exec(mask) || [])[1] || "";
    let list = [];
    try { list = outline(code, "java"); } catch { list = []; }
    const lines = mask.split("\n");
    const walk = (items, outer) => {
      for (const t of items) {
        if (!/^(class|interface|enum|record)$/.test(t.kind)) continue;
        // the declaration up to "{": supertypes, record components
        const lineStart = lines.slice(0, t.line - 1).join("\n").length + (t.line > 1 ? 1 : 0);
        const at = mask.slice(lineStart).search(new RegExp(`\\b${t.kind}\\s+${t.name.replace(/\$/g, "\\$")}\\b`));
        const start = lineStart + Math.max(0, at);
        const open = mask.indexOf("{", start);
        const head = mask.slice(start, open < 0 ? undefined : open);
        let close = open;
        if (open >= 0) { let depth = 0; for (; close < mask.length; close++) { if (mask[close] === "{") depth++; else if (mask[close] === "}" && --depth === 0) break; } }
        const body = open >= 0 ? mask.slice(open, close + 1) : "";
        const decl = new RegExp(`\\b${t.kind}\\s+${t.name.replace(/\$/g, "\\$")}\\b([\\s\\S]*)$`).exec(head);
        let rest = decl ? decl[1] : "";
        const comps = [];
        if (t.kind === "record") {
          const open = rest.indexOf("(");
          if (open >= 0) {
            let depth = 0, k = open;
            for (; k < rest.length; k++) { if (rest[k] === "(") depth++; else if (rest[k] === ")" && --depth === 0) break; }
            for (const c of stripGenerics(rest.slice(open + 1, k)).split(",").map(x => x.trim()).filter(Boolean)) {
              const m = /^(.*\S)\s+([\w$]+)$/.exec(c.replace(/@\w+\s*/g, ""));
              if (m) comps.push({ name: m[2], type: rest.slice(open + 1, k).split(",").find(x => x.trim().endsWith(m[2]))?.trim().replace(/\s+[\w$]+$/, "") || m[1] });
            }
            rest = rest.slice(k + 1);
          }
        }
        rest = rest.replace(/^\s*<[\s\S]*?>(?=\s*(extends|implements|permits|\{|$))/, "");
        const ext = [], impl = [];
        const ex = /\bextends\s+([\s\S]+?)(?=\bimplements\b|\bpermits\b|$)/.exec(rest);
        const im = /\bimplements\s+([\s\S]+?)(?=\bpermits\b|$)/.exec(rest);
        const split = (s) => { const out = []; let depth = 0, cur = ""; for (const ch of s) { if (ch === "<") depth++; if (ch === ">") depth--; if (ch === "," && !depth) { out.push(cur.trim()); cur = ""; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
        if (ex) ext.push(...split(ex[1]));
        if (im) impl.push(...split(im[1]));
        const name = outer ? `${outer}.${t.name}` : t.name;
        const members = [];
        for (const c of comps) members.push({ kind: "field", vis: "private", name: c.name, type: c.type, line: t.line, record: true });
        // in an interface (and an annotation type) a member without a modifier is public, a field
        // is also static (and final); enum constants are literals, shown without + or underline
        const iface = t.kind === "interface";
        for (const m of t.children || []) {
          if (/^(class|interface|enum|record)$/.test(m.kind)) continue;
          const vis = iface && (!m.vis || m.vis === "package") ? "public" : m.vis || "package";
          const isStatic = m.kind === "const" ? false : !!m.isStatic || (iface && m.kind === "field");
          members.push({ kind: m.kind, vis, static: isStatic, abstract: !!m.isAbstract, name: m.name, type: m.ret || "", params: m.detail ? m.detail.slice(1, -1) : "", line: m.line });
        }
        const isAbstract = t.kind === "class" && t.isAbstract;
        add({ id: `${pkg}.${name}`, simple: t.name, name, pkg, kind: t.kind, stereo: t.kind === "interface" ? "interface" : t.kind === "enum" ? "enumeration" : t.kind === "record" ? "record" : null,
          abstract: isAbstract, path, line: t.line, group: pkg, members, ext, impl, nested: !!outer, outer: outer ? `${pkg}.${outer}` : null, body });
        walk(t.children || [], name);
      }
    };
    walk(list, "");
  }
  // a name in the project, or a library type (a grey box) for direct supertypes
  const find = (name, from) => {
    const raw = rawName(name);
    const c = byName.get(raw) || [];
    return c.find(n => n.pkg === from.pkg) || c[0] || null;
  };
  const external = new Map();
  const ext = (name, kind) => {
    const raw = rawName(name), label = stripGenerics(name).split(".").pop() + (typeArgs(name).length ? `<${typeArgs(name).map(rawName).join(", ")}>` : "");
    if (!external.has(raw)) external.set(raw, { id: `lib:${raw}`, simple: raw, name: label, stereo: kind === "interface" ? "interface" : null, external: true, group: null, members: [], kind });
    return external.get(raw);
  };
  for (const n of [...nodes]) {
    for (const e of n.ext) {
      const p = find(e, n) || ext(e, n.kind === "interface" ? "interface" : "class");
      edges.push({ from: n.id, to: p.id, kind: n.kind === "interface" || p.kind !== "interface" ? "extends" : "implements" });
    }
    for (const i of n.impl) edges.push({ from: n.id, to: (find(i, n) || ext(i, "interface")).id, kind: "implements" });
    const seen = new Set();
    for (const m of n.members) {
      if (m.kind !== "field" || !m.type) continue;
      const ft = fieldTarget(m.type);
      const target = ft && find(ft.name, n);
      if (!target) continue;
      const key = `${target.id}:${m.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ from: n.id, to: target.id, kind: "assoc", label: m.name, mult: ft.mult });
    }
  }
  // dependencies: another project class named in a class's code, when nothing else links them
  for (const n of nodes) {
    for (const o of nodes) {
      if (o === n || o.outer === n.id || n.outer === o.id) continue;
      if (edges.some(e => e.from === n.id && e.to === o.id)) continue;
      if (!new RegExp(`(?<![\\w$.])${o.simple.replace(/\$/g, "\\$")}\\b`).test(n.body.replace(/\bimport\b[^;]*;/g, ""))) continue;
      if (find(o.simple, n) !== o) continue;
      edges.push({ from: n.id, to: o.id, kind: "use" });
    }
  }
  for (const n of nodes) delete n.body;
  for (const e of external.values()) nodes.push(e);
  const groups = [...new Set(nodes.filter(n => !n.external).map(n => n.group))].sort();
  return { lang: "java", nodes, edges, groups };
}

function modelC(files) {
  const nodes = [], edges = [], structs = new Map(), fileMasks = new Map();
  for (const [path, code] of Object.entries(files)) {
    if (!/\.[ch]$/.test(path)) continue;
    let mask = codeMask(code).replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length));
    const lineAt = (i) => code.slice(0, i).split("\n").length;
    // structs: struct Name { ... };  typedef struct [Name] { ... } Alias;
    const re = /\b(typedef\s+)?struct\s+(\w+)?\s*\{/g;
    let m;
    while ((m = re.exec(mask))) {
      const open = m.index + m[0].length - 1;
      let depth = 0, k = open;
      for (; k < mask.length; k++) { if (mask[k] === "{") depth++; else if (mask[k] === "}" && --depth === 0) break; }
      const body = mask.slice(open + 1, k);
      let name = m[2];
      if (m[1]) { const alias = /^\s*(\w+)\s*;/.exec(mask.slice(k + 1)); if (alias) name = alias[1]; }
      if (!name) continue;
      const members = [];
      for (const d of body.split(";").map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean)) {
        const dm = /^(.*?)([\w]+)\s*((?:\[[^\]]*\])*)$/.exec(d);
        if (!dm) continue;
        members.push({ kind: "field", vis: "public", name: dm[2], type: (dm[1].trim() + (dm[3] ? dm[3].replace(/\[[^\]]*\]/g, "[]") : "")).replace(/\s*\*/g, "*"), line: lineAt(open) });
      }
      const node = { id: `struct:${name}`, simple: name, name, stereo: "struct", path, line: lineAt(m.index), group: null, members, kind: "struct" };
      if (!structs.has(name)) { structs.set(name, node); nodes.push(node); if (m[2] && m[2] !== name) structs.set(m[2], node); }
      re.lastIndex = k;
    }
    // the file: functions and globals
    let list = [];
    try { list = outline(code, "c"); } catch { list = []; }
    const members = list.filter(x => x.kind === "function" || x.kind === "field").map(x => ({
      kind: x.kind === "function" ? "method" : "field", vis: x.vis === "private" ? "private" : "public", name: x.name,
      type: (x.ret || "").replace(/\b(static|extern|inline)\b\s*/g, "").trim(), params: x.detail ? x.detail.slice(1, -1) : "", line: x.line, static: false,
    }));
    // prototypes in headers
    if (/\.h$/.test(path)) {
      for (const p of mask.matchAll(/^[ \t]*([\w\s*]+?)\b(\w+)\s*\(([^()]*)\)\s*;/gm)) {
        if (/^\s*(return|typedef)\b/.test(p[1])) continue;
        members.push({ kind: "method", vis: "public", name: p[2], type: p[1].trim(), params: p[3].replace(/\s+/g, " ").trim(), line: lineAt(p.index) });
      }
    }
    fileMasks.set(path, mask);
    if (members.length || /\.c$/.test(path)) nodes.push({ id: `file:${path}`, simple: baseName(path), name: baseName(path), stereo: /\.h$/.test(path) ? "header" : "file", path, line: 1, group: dirName(path) || null, members, kind: "file" });
    for (const inc of code.matchAll(/^\s*#\s*include\s*"([^"]+)"/gm)) {
      const dir = dirName(path), target = [dir ? `${dir}/${inc[1]}` : inc[1], inc[1]].find(p => files[p] !== undefined);
      if (target) edges.push({ from: `file:${path}`, to: `file:${target}`, kind: "include" });
    }
  }
  for (const s of new Set(structs.values())) {
    const seen = new Set();
    for (const f of s.members) {
      const raw = f.type.replace(/\bstruct\s+/, "").replace(/\bconst\b/g, "").replace(/[*\[\]\s]/g, "");
      const target = structs.get(raw);
      if (!target || seen.has(target.id + f.name)) continue;
      seen.add(target.id + f.name);
      edges.push({ from: s.id, to: target.id, kind: "assoc", label: f.name, mult: /\[\]/.test(f.type) ? "*" : /\*/.test(f.type) ? "0..1" : "1" });
    }
  }
  for (const n of nodes.filter(x => x.kind === "file")) {
    const mask = fileMasks.get(n.path) || "";
    for (const st of new Set(structs.values())) {
      const names = [...new Set([st.name, ...[...structs.entries()].filter(([, v]) => v === st).map(([k]) => k)])];
      if (names.some(nm => new RegExp(`(?<![\\w])${nm}\\b`).test(mask.replace(/\bstruct\s+\w+\s*\{[\s\S]*?\}\s*\w*\s*;/g, "")))) edges.push({ from: n.id, to: st.id, kind: "use" });
    }
  }
  // the include targets exist as nodes
  const ids = new Set(nodes.map(n => n.id));
  return { lang: "c", nodes, edges: edges.filter(e => ids.has(e.from) && ids.has(e.to)), groups: [...new Set(nodes.map(n => n.group))].filter(Boolean).sort() };
}

// ---------- text of a box ----------
export function memberText(m, lang) {
  if (m.kind === "item") return m.text;
  if (m.kind === "const") return m.name;
  const v = VIS[m.vis] || "~";
  if (m.kind === "field") return `${v} ${m.name}: ${m.type}`;
  if (m.kind === "ctor") return `${v} ${m.name}(${m.params})`;
  return `${v} ${m.name}(${m.params})${m.type && m.type !== "void" ? ": " + m.type.replace(/^(?:public|private|protected|static|final|abstract|default|synchronized|\s)+/, "").replace(/^<[^>]*>\s*/, "") : ""}`;
}

// ---------- layout ----------
// options: {members: bool, library: bool, charW, lineH}
export function layout(m, opts) {
  const charW = opts.charW || 7.2, lineH = opts.lineH || 17, pad = 10, minW = 120;
  const maxChars = 64;
  const clip = (s) => (s.length > maxChars ? s.slice(0, maxChars - 1) + "…" : s);
  const nodes = m.nodes.filter(n => opts.library || !n.external).map(n => {
    const rows = opts.members && !n.external ? n.members.map(x => ({ ...x, text: clip(memberText(x, m.lang)) })) : [];
    const fields = rows.filter(r => r.kind === "field" || r.kind === "const"), methods = rows.filter(r => r.kind !== "field" && r.kind !== "const");
    const head = (n.stereo ? 1 : 0) + 1;
    const textW = Math.max(n.name.length * (charW + 0.6), n.stereo ? (n.stereo.length + 4) * charW : 0, ...rows.map(r => r.text.length * charW));
    const w = Math.max(minW, Math.ceil(textW + pad * 2));
    const comp = (k) => (k ? k * lineH + 8 : (n.external || !opts.members ? 0 : 10));
    // a package or a file lists its contents in one compartment; a method has none
    const single = !!m.flat;
    const h = head * lineH + 12 + (n.external || !opts.members ? 0 : single ? (rows.length ? comp(rows.length) : 0) : comp(fields.length) + comp(methods.length));
    return { ...n, rows, fields, methods, w, h, headH: head * lineH + 12, single };
  });
  const byId = new Map(nodes.map(n => [n.id, n]));
  const all = m.edges.filter(e => byId.has(e.from) && byId.has(e.to) && (opts.uses !== false || e.kind !== "use"));
  // a class's association to itself (a linked list's next) is a loop; it takes no part in the layout
  const loops = all.filter(e => e.from === e.to && (e.kind === "assoc" || e.kind === "call"));
  const edges = all.filter(e => e.from !== e.to);

  // layers: a supertype above its subtypes; then a whole above its parts when that keeps the order
  const layer = new Map(nodes.map(n => [n.id, 0]));
  const relax = (list, limit) => {
    for (let it = 0; it < limit; it++) {
      let changed = false;
      for (const e of list) {
        const [up, down] = e.kind === "extends" || e.kind === "implements" ? [e.to, e.from] : [e.from, e.to];
        if (layer.get(down) < layer.get(up) + 1) { layer.set(down, layer.get(up) + 1); changed = true; }
      }
      if (!changed) return true;
    }
    return false;
  };
  // each step is kept only if it leaves no cycle: supertypes, then associations, then dependencies
  // (a subtype stays right under its supertypes: associations and dependencies move only the others)
  const hier = edges.filter(e => e.kind === "extends" || e.kind === "implements");
  const subtypes = new Set(hier.map(e => e.from));
  const free = (e) => !subtypes.has(e.to);
  const steps = [hier, edges.filter(e => (e.kind === "assoc" || e.kind === "include") && free(e)), edges.filter(e => (e.kind === "use" || e.kind === "call" || e.kind === "dep") && free(e))];
  let active = [];
  for (const step of steps) {
    const saved = new Map(layer);
    if (relax([...active, ...step], nodes.length + 1)) active = [...active, ...step];
    else for (const [k, v] of saved) layer.set(k, v);
  }

  // groups (packages) laid out one by one, then side by side
  const groupKey = (n) => (n.external ? "\u0000lib" : n.group ?? "");
  const groups = new Map();
  for (const n of nodes) { const k = groupKey(n); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
  // the library boxes go with the group that uses them most
  if (groups.has("\u0000lib")) {
    for (const n of groups.get("\u0000lib")) {
      const users = edges.filter(e => e.to === n.id).map(e => byId.get(e.from)).filter(x => !x.external);
      const k = users.length ? groupKey(users[0]) : "";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(n);
    }
    groups.delete("\u0000lib");
  }
  const gapX = 36, gapY = 64, framePad = 22, frameHead = 26;
  const boxes = [];
  for (const [key, list] of groups) {
    const minL = Math.min(...list.map(n => layer.get(n.id)));
    const rows = [];
    for (const n of list) { const l = layer.get(n.id) - minL; (rows[l] ||= []).push(n); }
    const dense = rows.filter(Boolean);
    // order: by neighbours above (barycenter), a few sweeps
    const order = new Map();
    dense.forEach(r => r.forEach((n, i) => order.set(n.id, i)));
    for (let sweep = 0; sweep < 4; sweep++) {
      for (let r = 1; r < dense.length; r++) {
        const bc = (n) => {
          const ns = edges.filter(e => e.from === n.id || e.to === n.id).map(e => (e.from === n.id ? e.to : e.from)).filter(id => dense[r - 1].some(x => x.id === id));
          return ns.length ? ns.reduce((s, id) => s + order.get(id), 0) / ns.length : order.get(n.id);
        };
        dense[r].sort((a, b) => bc(a) - bc(b));
        dense[r].forEach((n, i) => order.set(n.id, i));
      }
    }
    // a box with a loop (a call to itself) needs room for it and its label on the right
    const extra = (n) => (loops.some(e => e.from === n.id) ? 40 + Math.max(...loops.filter(e => e.from === n.id).map(e => String(e.label || "").length * 6.6 + 20)) : 0);
    const rowW = dense.map(r => r.reduce((s, n) => s + n.w + extra(n), 0) + gapX * (r.length - 1));
    const width = Math.max(...rowW);
    let y = 0;
    dense.forEach((r, i) => {
      let x = (width - rowW[i]) / 2;
      const rh = Math.max(...r.map(n => n.h));
      for (const n of r) { n.x = x; n.y = y; x += n.w + extra(n) + gapX; }
      y += rh + gapY;
    });
    const named = key !== "" || m.lang === "c" && key;
    boxes.push({ key, list, w: width + (named ? framePad * 2 : 0), h: y - gapY + (named ? framePad + frameHead : 0), named });
  }
  // groups in rows, at most about 1500 px wide
  const maxRow = Math.max(1500, ...boxes.map(b => b.w));
  let gx = 0, gy = 0, rowH = 0;
  const frames = [];
  boxes.sort((a, b) => (a.key === "" ? -1 : b.key === "" ? 1 : a.key.localeCompare(b.key)));
  for (const b of boxes) {
    if (gx > 0 && gx + b.w > maxRow) { gx = 0; gy += rowH + 48; rowH = 0; }
    const ox = gx + (b.named ? framePad : 0), oy = gy + (b.named ? frameHead + 8 : 0);
    for (const n of b.list) { n.x += ox; n.y += oy; }
    if (b.named) frames.push({ name: b.key, x: gx, y: gy, w: b.w, h: b.h });
    gx += b.w + 48;
    rowH = Math.max(rowH, b.h);
  }
  const W = Math.max(...nodes.map(n => n.x + n.w), ...frames.map(f => f.x + f.w), 200) + 20;
  const H = Math.max(...nodes.map(n => n.y + n.h), ...frames.map(f => f.y + f.h), 100) + 20;
  return { nodes, edges, loops, frames, byId, W: W + (loops.length ? 40 : 0), H, lineH, pad };
}

// ---------- SVG ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function clipToBox(n, px, py) {
  // the point where the line from the box's centre towards (px, py) leaves the box
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2, dx = px - cx, dy = py - cy;
  if (!dx && !dy) return [cx, cy];
  const s = Math.min(dx ? (n.w / 2) / Math.abs(dx) : Infinity, dy ? (n.h / 2) / Math.abs(dy) : Infinity);
  return [cx + dx * s, cy + dy * s];
}

// colors: {bg, fg, muted, rule, accent, box, ext}; font: CSS font-family of the code
export function svg(L, { colors, font, labels }) {
  const out = [];
  // room above for a package's tab
  const top = L.nodes.some(n => n.shape === "package") ? 14 : 0;
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" class="uml-svg" viewBox="0 ${-top} ${L.W} ${L.H + top}" width="${L.W}" height="${L.H + top}" font-family="${esc(font)}" font-size="12" fill="none" stroke="none">`);
  out.push(`<style>
    .uml-svg text, .uml-svg .bgr{stroke:none}
    .uml-svg .frame{fill:none;stroke:${colors.rule};stroke-width:1}
    .uml-svg .ftab{fill:${colors.bg};stroke:${colors.rule}}
    .uml-svg .ftxt{fill:${colors.muted};font-size:12px}
    .uml-svg .box{fill:${colors.box};stroke:${colors.fg};stroke-width:1}
    .uml-svg .box.ext{fill:${colors.bg};stroke:${colors.muted};stroke-dasharray:4 3}
    .uml-svg .sep{stroke:${colors.fg};stroke-width:1}
    .uml-svg .name{fill:${colors.fg};font-weight:700;font-size:13px}
    .uml-svg .ext .name, .uml-svg .ext-name{fill:${colors.muted};font-weight:400}
    .uml-svg .stereo{fill:${colors.muted};font-size:11px}
    .uml-svg .mem{fill:${colors.fg}}
    .uml-svg .mem.static{text-decoration:underline}
    .uml-svg .italic{font-style:italic}
    .uml-svg .edge{fill:none;stroke:${colors.fg};stroke-width:1}
    .uml-svg .edge.dash{stroke-dasharray:6 4}
    .uml-svg .elabel{fill:${colors.muted};font-size:11px}
    .uml-svg .hit{cursor:pointer}
    .uml-svg .hit:hover .box{stroke:${colors.accent};stroke-width:2}
    .uml-svg .edge.cyc{stroke:${colors.fail || colors.accent};stroke-width:1.6}
    .uml-svg .elabel.cyc{fill:${colors.fail || colors.accent}}
    .uml-svg .box.entry{stroke:${colors.accent};stroke-width:2}
    .uml-svg .box.unused{fill:${colors.bg};stroke:${colors.muted};stroke-dasharray:4 3}
    .uml-svg .unused .name{fill:${colors.muted};font-weight:400}
    .uml-svg .ptab{fill:${colors.box};stroke:${colors.fg};stroke-width:1}
    .uml-svg .ext .ptab{fill:${colors.bg};stroke:${colors.muted};stroke-dasharray:4 3}
  </style>`);
  out.push(`<defs>
    <marker id="tri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11 Z" fill="${colors.bg}" stroke="${colors.fg}"/></marker>
    <marker id="open" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1,1 L11,6 L1,11" fill="none" stroke="${colors.fg}"/></marker>
  </defs>`);
  out.push(`<rect class="bgr" x="0" y="${-top}" width="100%" height="100%" fill="${colors.bg}"/>`);
  for (const f of L.frames) {
    const tw = Math.max(80, f.name.length * 7.4 + 16);
    out.push(`<rect class="frame" x="${f.x}" y="${f.y + 22}" width="${f.w}" height="${f.h - 22}"/>`);
    out.push(`<path class="ftab" d="M${f.x},${f.y + 22} V${f.y} H${f.x + tw} V${f.y + 22}"/>`);
    out.push(`<text class="ftxt" x="${f.x + 8}" y="${f.y + 15}">${esc(f.name)}</text>`);
  }
  // edges below the boxes (subtypes of one supertype share their line, as a tree)
  const across = [];
  for (const e of L.edges) {
    const a = L.byId.get(e.from), b = L.byId.get(e.to);
    const hier = e.kind === "extends" || e.kind === "implements";
    let pts;
    if (hier && b.y + b.h + 20 <= a.y) {
      // a subtype below its supertype: up, across, up (the usual tree), across at the height that
      // crosses the fewest other boxes (the gaps between rows, just above the subtype, just below
      // the supertype)
      const x1 = a.x + a.w / 2, y1 = a.y, x2 = b.x + b.w / 2, y2 = b.y + b.h;
      const others = L.nodes.filter(n => n !== a && n !== b);
      const hits = (ax, ay, bx, by) => others.filter(n => Math.max(ax, bx) > n.x && Math.min(ax, bx) < n.x + n.w && Math.max(ay, by) > n.y && Math.min(ay, by) < n.y + n.h).length;
      const base = [y1 - 14, y2 + 14, y2 + (y1 - y2) / 2];
      for (const n of L.nodes) { const g = n.y + n.h + 20; if (g > y2 && g < y1) base.push(g); }
      const cands = base.flatMap(y => [y, y - 7, y + 7]).filter(y => y > y2 + 4 && y < y1 - 4);
      // another line's horizontal part on the same height would read as one line
      const overlaps = (my) => across.filter(h => Math.abs(h.y - my) < 5 && Math.min(h.x2, Math.max(x1, x2)) - Math.max(h.x1, Math.min(x1, x2)) > 2 && !(h.to === e.to && h.kind === e.kind)).length;
      let best = null;
      for (const my of cands) {
        const score = (hits(x1, y1, x1, my) + hits(x1, my, x2, my) + hits(x2, my, x2, y2)) * 10 + overlaps(my) * 6;
        if (!best || score < best.score || score === best.score && Math.abs(my - (y1 - 14)) < Math.abs(best.my - (y1 - 14))) best = { my, score };
      }
      across.push({ y: best.my, x1: Math.min(x1, x2), x2: Math.max(x1, x2), to: e.to, kind: e.kind });
      pts = [[x1, y1], [x1, best.my], [x2, best.my], [x2, y2]];
    } else {
      const [x1, y1] = clipToBox(a, b.x + b.w / 2, b.y + b.h / 2), [x2, y2] = clipToBox(b, a.x + a.w / 2, a.y + a.h / 2);
      pts = [[x1, y1], [x2, y2]];
    }
    const d = "M" + pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" L");
    const dash = e.kind === "implements" || e.kind === "include" || e.kind === "use" || e.kind === "dep";
    out.push(`<path class="edge${dash ? " dash" : ""}${e.cycle ? " cyc" : ""}" d="${d}" marker-end="url(#${hier ? "tri" : "open"})"/>`);
    const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
    if (e.kind === "assoc") {
      // multiplicity near the target, the field's name along the line
      const ang = Math.atan2(ey - py, ex - px), nx = -Math.sin(ang), ny = Math.cos(ang);
      out.push(`<text class="elabel" x="${(ex - Math.cos(ang) * 16 + nx * 10).toFixed(1)}" y="${(ey - Math.sin(ang) * 16 + ny * 10 + 4).toFixed(1)}" text-anchor="middle">${esc(e.mult)}</text>`);
      const [sx, sy] = pts[0];
      out.push(`<text class="elabel" x="${((sx + ex) / 2 + nx * 9).toFixed(1)}" y="${((sy + ey) / 2 + ny * 9 + 4).toFixed(1)}" text-anchor="middle">${esc(e.label)}</text>`);
    } else if (e.kind === "include" || e.kind === "use" || e.kind === "call" || e.kind === "dep") {
      const [sx, sy] = pts[0];
      const text = [e.kind === "include" || e.kind === "use" ? `«${e.kind}»` : "", e.count > 1 ? `×${e.count}` : ""].filter(Boolean).join(" ");
      if (text) out.push(`<text class="elabel${e.cycle ? " cyc" : ""}" x="${((sx + ex) / 2 + 6).toFixed(1)}" y="${((sy + ey) / 2 - 4).toFixed(1)}">${text}</text>`);
    }
  }
  for (const e of L.loops || []) {
    const n = L.byId.get(e.from), x = n.x + n.w, y = n.y + Math.min(18, n.h / 3);
    out.push(`<path class="edge${e.kind === "call" ? " cyc" : ""}" d="M${x},${y} h28 v28 h-28" marker-end="url(#open)"/>`);
    out.push(`<text class="elabel" x="${x + 32}" y="${y + 18}">${esc([e.label, e.mult, e.count > 1 ? "×" + e.count : ""].filter(Boolean).join(" "))}</text>`);
  }
  for (const n of L.nodes) {
    const cls = [n.external ? "" : "hit", n.unused ? "unused" : "", n.external ? "ext" : ""].filter(Boolean).join(" ");
    const attrs = `${cls ? ` class="${cls}"` : ""}${n.external ? "" : ` data-path="${esc(n.path)}" data-line="${n.line}"`}${n.kind === "method" ? ` data-key="${esc(n.id)}"` : ""}`;
    out.push(`<g${attrs}><title>${esc(n.external ? n.name : (n.pkg ? n.pkg + "." : "") + n.name)}</title>`);
    if (n.shape === "package") out.push(`<path class="ptab" d="M${n.x},${n.y} v-10 h${Math.min(n.w * 0.45, 70)} v10"/>`);
    out.push(`<rect class="box${n.external ? " ext" : ""}${n.entry ? " entry" : ""}${n.unused ? " unused" : ""}" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}"/>`);
    let y = n.y + L.lineH;
    if (n.stereo) { out.push(`<text class="stereo" x="${n.x + n.w / 2}" y="${y}" text-anchor="middle">«${esc(labels?.[n.stereo] || n.stereo)}»</text>`); y += L.lineH; }
    out.push(`<text class="name${n.external ? " ext-name" : ""}${n.abstract ? " italic" : ""}" x="${n.x + n.w / 2}" y="${y}" text-anchor="middle">${esc(n.name)}</text>`);
    if (n.external || !n.rows.length && n.h <= n.headH) { out.push("</g>"); continue; }
    y = n.y + n.headH;
    for (const part of n.single ? [n.rows] : [n.fields, n.methods]) {
      out.push(`<line class="sep" x1="${n.x}" y1="${y}" x2="${n.x + n.w}" y2="${y}"/>`);
      let ty = y + 4;
      for (const r of part) {
        ty += L.lineH;
        out.push(`<text class="mem${r.static ? " static" : ""}${r.abstract ? " italic" : ""}" x="${n.x + L.pad}" y="${ty - 4}" data-line="${r.line}"${r.path ? ` data-path="${esc(r.path)}"` : ""}>${esc(r.text)}</text>`);
      }
      y += part.length ? part.length * L.lineH + 8 : 10;
    }
    out.push("</g>");
  }
  out.push("</svg>");
  return out.join("\n");
}

// ---------- Mermaid and PlantUML ----------
const mermaidId = (n) => n.name.replace(/[^\w]/g, "_");
const mType = (t) => t.replace(/</g, "~").replace(/>/g, "~");
export function mermaid(m) {
  const out = ["classDiagram"];
  for (const n of m.nodes) {
    const id = mermaidId(n);
    out.push(`  class ${id}${n.name !== id ? `["${n.name}"]` : ""} {`);
    if (n.stereo) out.push(`    <<${n.stereo}>>`);
    for (const x of n.members) {
      const v = x.kind === "const" ? "" : VIS[x.vis] || "~";
      const suffix = x.abstract ? "*" : x.static ? "$" : "";
      if (x.kind === "field" || x.kind === "const") out.push(`    ${v}${x.type ? mType(x.type) + " " : ""}${x.name}${suffix}`);
      else out.push(`    ${v}${x.name}(${mType(x.params || "")})${suffix}${x.kind === "method" && x.type && x.type !== "void" ? " " + mType(x.type) : ""}`);
    }
    out.push("  }");
  }
  const byId = new Map(m.nodes.map(n => [n.id, n]));
  for (const e of m.edges) {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    if (e.kind === "extends") out.push(`  ${mermaidId(b)} <|-- ${mermaidId(a)}`);
    else if (e.kind === "implements") out.push(`  ${mermaidId(b)} <|.. ${mermaidId(a)}`);
    else if (e.kind === "include" || e.kind === "use") out.push(`  ${mermaidId(a)} ..> ${mermaidId(b)} : ${e.kind}`);
    else out.push(`  ${mermaidId(a)} --> "${e.mult}" ${mermaidId(b)} : ${e.label}`);
  }
  return out.join("\n") + "\n";
}
export function plantuml(m) {
  const out = ["@startuml", "hide empty members", "skinparam classAttributeIconSize 0"];
  const pid = (n) => `"${n.name}"`.replace(/^"([\w$]+)"$/, "$1");
  const kw = (n) => (n.kind === "interface" ? "interface" : n.kind === "enum" ? "enum" : n.kind === "record" ? "class" : n.abstract ? "abstract class" : n.kind === "struct" ? "class" : n.kind === "file" ? "class" : "class");
  const box = (n, ind) => {
    const st = n.kind === "record" ? " <<record>>" : n.kind === "struct" ? " <<struct>>" : n.kind === "file" ? ` <<${n.stereo}>>` : "";
    out.push(`${ind}${kw(n)} ${pid(n)}${st} {`);
    for (const x of n.members) {
      const v = x.kind === "const" ? "" : VIS[x.vis] || "~";
      const mod = x.static ? "{static} " : x.abstract ? "{abstract} " : "";
      if (x.kind === "const") out.push(`${ind}  ${x.name}`);
      else if (x.kind === "field") out.push(`${ind}  ${v} ${mod}${x.name} : ${x.type}`);
      else out.push(`${ind}  ${v} ${mod}${x.name}(${x.params || ""})${x.kind === "method" && x.type && x.type !== "void" ? " : " + x.type : ""}`);
    }
    out.push(`${ind}}`);
  };
  const groups = new Map();
  for (const n of m.nodes) { const k = n.external ? "" : n.group || ""; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); }
  for (const [k, list] of groups) {
    if (k) { out.push(`package ${k} {`); list.forEach(n => box(n, "  ")); out.push("}"); } else list.forEach(n => box(n, ""));
  }
  const byId = new Map(m.nodes.map(n => [n.id, n]));
  for (const e of m.edges) {
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    if (e.kind === "extends") out.push(`${pid(b)} <|-- ${pid(a)}`);
    else if (e.kind === "implements") out.push(`${pid(b)} <|.. ${pid(a)}`);
    else if (e.kind === "include" || e.kind === "use") out.push(`${pid(a)} ..> ${pid(b)} : <<${e.kind}>>`);
    else out.push(`${pid(a)} --> "${e.mult}" ${pid(b)} : ${e.label}`);
  }
  out.push("@enduml");
  return out.join("\n") + "\n";
}
