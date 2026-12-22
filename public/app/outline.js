// Outline of a source file: the types, fields and methods of a Java file, the functions, structs
// and globals of a C file. A light scan of the code with comments and strings blanked out
// (engine.js codeMask keeps every position), good enough for a side panel; javac stays the judge.
import { codeMask } from "/runtime/engine.js";

const KEYWORDS = new Set(["if", "for", "while", "switch", "catch", "synchronized", "return", "new", "throw", "else", "do", "try", "sizeof", "case"]);
const TYPE_RE = /\b(class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/;
const METHOD_RE = /([A-Za-z_$][\w$]*)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*(?:throws\s+[\w.$,\s<>]+)?(?:default\s*.*)?$/;

const vis = (seg) => (/\bpublic\b/.test(seg) ? "public" : /\bprivate\b/.test(seg) ? "private" : /\bprotected\b/.test(seg) ? "protected" : "package");
const stripGenerics = (s) => { let prev; do { prev = s; s = s.replace(/<[^<>]*>/g, ""); } while (s !== prev); return s; };
const clean = (s) => s.replace(/@[\w.$]+(?:\s*\([^)]*\))?/g, " ").replace(/\s+/g, " ").trim();
// "int a, String b" -> "int, String"
const paramTypes = (p) => stripGenerics(p).split(",").map(x => x.trim()).filter(Boolean)
  .map(x => clean(x.replace(/\bfinal\b/g, "")).replace(/\s+[\w$]+(\s*\[\s*\])*$/, (m, br) => (br ? "[]" : "")).trim()).join(", ");

// [{kind: "class"|"interface"|"enum"|"record"|"method"|"ctor"|"field"|"const"|"function"|"struct", name, detail, vis, isStatic, line, children}]
export function outline(code, lang) {
  let mask = codeMask(code || "");
  if (lang === "c") mask = mask.replace(/^[ \t]*#.*$/gm, (l) => " ".repeat(l.length));
  const lineAt = (() => {
    const starts = [0];
    for (let i = 0; i < code.length; i++) if (code[i] === "\n") starts.push(i + 1);
    return (pos) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
  })();
  const root = { kind: "file", children: [] };
  const stack = [{ node: root, body: 0, type: lang === "c" ? "c" : "file" }];
  let depth = 0, segStart = 0, skipTo = -1;
  // position of the last match of a name inside the segment, for its line
  const posOf = (start, seg, name) => { const k = seg.lastIndexOf(name); return start + (k < 0 ? 0 : k); };

  const declare = (seg, start, end, opening) => {
    const top = stack[stack.length - 1];
    const s = seg.trim();
    if (!s) return null;
    const lead = start + seg.indexOf(s);
    if (lang === "c") {
      if (top.type !== "c") return null;
      const m = /^(?:typedef\s+)?(struct|union|enum)\s+([A-Za-z_]\w*)\s*$/.exec(s);
      if (m && opening) return { kind: "struct", name: m[2], detail: m[1], vis: "public", line: lineAt(posOf(lead, s, m[2])), children: [] };
      const f = /([A-Za-z_]\w*)\s*\(([^()]*)\)\s*$/.exec(s);
      if (f && !KEYWORDS.has(f[1]) && opening) {
        return { kind: "function", name: f[1], detail: `(${f[2].replace(/\s+/g, " ").trim()})`, ret: s.slice(0, f.index).replace(/\s+/g, " ").trim(), vis: /\bstatic\b/.test(s.slice(0, f.index)) ? "private" : "public", line: lineAt(posOf(lead, s, f[1])), children: [] };
      }
      if (!opening && !f && !/^(?:typedef|extern)\b/.test(s) && /^[A-Za-z_][\w\s*]*\s\**[A-Za-z_]\w*(\s*\[[^\]]*\])*\s*(=.*)?$/.test(s.replace(/,.*$/, ""))) {
        const name = /([A-Za-z_]\w*)(\s*\[[^\]]*\])*\s*(=.*)?$/.exec(s.replace(/,.*$/, ""))[1];
        return { kind: "field", name, detail: "", vis: "public", line: lineAt(posOf(lead, s, name)), children: [] };
      }
      return null;
    }
    // Java: inside a type body or at file level
    if (top.type === "file" || top.type === "type") {
      const tm = TYPE_RE.exec(s);
      if (tm && opening && !/[=(]/.test(s.slice(0, tm.index))) {
        return { kind: tm[1], name: tm[2], vis: vis(s.slice(0, tm.index)), isStatic: /\bstatic\b/.test(s.slice(0, tm.index)), isAbstract: /\babstract\b/.test(s.slice(0, tm.index)), line: lineAt(posOf(lead, s, tm[2])), children: [] };
      }
      if (top.type !== "type") return null;
      // enum constants: the first part of an enum body
      if (top.node.kind === "enum" && !top.constantsDone) {
        top.constantsDone = true;
        if (!opening && s.split(",").every(x => /^[A-Za-z_$][\w$]*\s*(\(.*\))?$/.test(x.trim()))) {
          return s.split(",").map(x => x.trim()).filter(x => /^[A-Za-z_$][\w$]*/.test(x)).map(x => {
            const name = /^[A-Za-z_$][\w$]*/.exec(x)[0];
            return { kind: "const", name, vis: "public", isStatic: true, line: lineAt(posOf(lead, s, name)), children: [] };
          });
        }
      }
      const mm = METHOD_RE.exec(s);
      const beforeEq = s.split("=")[0];
      if (mm && !KEYWORDS.has(mm[1]) && (!s.includes("=") || /\bdefault\b/.test(s) || s.indexOf("=") > mm.index)) {
        const before = clean(s.slice(0, mm.index));
        const ret = stripGenerics(before).replace(/\b(public|private|protected|static|final|abstract|synchronized|native|default|strictfp)\b/g, "").replace(/<.*>/, "").trim();
        const isCtor = !ret;
        return { kind: isCtor ? "ctor" : "method", isAbstract: /\babstract\b/.test(before) || (top.node.kind === "interface" && !opening && !/\b(static|default|private)\b/.test(before)), name: mm[1], detail: `(${paramTypes(mm[2])})`, ret: isCtor ? "" : clean(before.replace(/\b(public|private|protected|static|final|abstract|synchronized|native|default|strictfp)\b/g, "")).replace(/^<[^>]*>\s*/, ""), vis: vis(before), isStatic: /\bstatic\b/.test(before), line: lineAt(posOf(lead, s, mm[1] + "(") ), children: [] };
      }
      if (!opening || s.includes("=")) {
        const decl = stripGenerics(clean(beforeEq));
        if (!/^[\w$.\s\[\],]+$/.test(decl)) return null;
        const mods = /\b(public|private|protected|static|final|transient|volatile)\b/g;
        const typeAndNames = decl.replace(mods, "").trim();
        const parts = typeAndNames.split(/\s+/);
        if (parts.length < 2) return null;
        const type = clean(s.split("=")[0].replace(/\b(public|private|protected|static|final|transient|volatile)\b/g, "")).replace(/\s+[\w$]+(?:\s*\[\s*\])*(?:\s*,\s*[\w$]+(?:\s*\[\s*\])*)*\s*$/, "").trim();
        // several declarators: "double en, boy" (initializers are not split here)
        const names = (s.includes("=") ? [parts[parts.length - 1]] : stripGenerics(clean(s)).replace(mods, "").trim().replace(/^\S+\s+/, "").split(",").map(x => x.trim().replace(/\[\s*\]/g, "")))
          .filter(n => /^[A-Za-z_$][\w$]*$/.test(n));
        return names.map(name => ({ kind: "field", name, ret: type, vis: vis(beforeEq), isStatic: /\bstatic\b/.test(beforeEq), isFinal: /\bfinal\b/.test(beforeEq), line: lineAt(posOf(lead, s, name)), children: [] }));
      }
    }
    return null;
  };
  const add = (n) => { const top = stack[stack.length - 1]; for (const x of [].concat(n)) top.node.children.push(x); };

  for (let i = 0; i < mask.length; i++) {
    const ch = mask[i];
    if (skipTo >= 0) {
      if (ch === "{") depth++;
      else if (ch === "}") { depth--; if (depth === skipTo) { skipTo = -1; } }
      continue;
    }
    if (ch === "{") {
      const top = stack[stack.length - 1];
      if (depth === top.body) {
        const seg = mask.slice(segStart, i);
        // an initializer with braces (int[] a = {1, 2};) is part of the field: keep reading it
        if (lang !== "c" && top.type === "type" && seg.includes("=") && !TYPE_RE.test(seg) && !/\)\s*$/.test(seg.trim())) {
          skipTo = depth; depth++; continue;
        }
        if (lang === "c" && /=\s*$/.test(seg)) { skipTo = depth; depth++; continue; }
        const n = declare(seg, segStart, i, true);
        depth++;
        segStart = i + 1;
        if (n && !Array.isArray(n)) {
          add(n);
          if (/^(class|interface|enum|record)$/.test(n.kind)) stack.push({ node: n, body: depth, type: "type" });
          else if (n.kind === "struct") stack.push({ node: n, body: depth, type: "struct" });
        } else if (n) add(n);
        continue;
      }
      depth++;
      continue;
    }
    if (ch === "}") {
      depth--;
      const top = stack[stack.length - 1];
      if (stack.length > 1 && depth < top.body) {
        if (top.node.kind === "enum" && !top.constantsDone) { const n = declare(mask.slice(segStart, i), segStart, i, false); if (n) add(n); }
        stack.pop();
      }
      if (depth === stack[stack.length - 1].body) segStart = i + 1;
      continue;
    }
    if (ch === ";") {
      const top = stack[stack.length - 1];
      if (depth === top.body) {
        const n = declare(mask.slice(segStart, i), segStart, i, false);
        if (n) add(n);
        segStart = i + 1;
      }
    }
  }
  return root.children;
}
