// Code completion for the practice editor, IDE-like and offline. Nothing is a fixed list:
//  - the Java class library is read from the class files javac compiles against (library.js), so
//    after "x." come the real public members of x's type (inherited ones and generic types
//    included: list.get(0). on a List<String> offers String's members), and class names come from
//    java.lang, the file's imports, and (with an automatic import) the rest of the library;
//  - C functions, macros and types come from the C compiler's own headers: the ones the file
//    #includes, and (with an automatic #include) the other standard headers;
//  - the student's code is read on every request from all the lab's files: classes, methods,
//    fields, functions, structs and variables (after "." / "->" too).
// Types are found by reading declarations ("Scanner in = ...", "Image *img"), not by compiling, so
// a chain the reader cannot follow simply gets no member list.
import { snippetCompletion } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import { loadLibrary, typeText } from "./library.js";

// ---------- helpers ----------

// Blank comments and string/char literals (same length, newlines kept).
function mask(code) {
  let out = "", i = 0;
  const n = code.length;
  while (i < n) {
    const c = code[i], d = code[i + 1];
    if (c === "/" && d === "/") { while (i < n && code[i] !== "\n") { out += " "; i++; } continue; }
    if (c === "/" && d === "*") {
      out += "  "; i += 2;
      while (i < n && !(code[i] === "*" && code[i + 1] === "/")) { out += code[i] === "\n" ? "\n" : " "; i++; }
      if (i < n) { out += "  "; i += 2; }
      continue;
    }
    if (c === '"' || c === "'") {
      out += c; i++;
      while (i < n && code[i] !== c && code[i] !== "\n") {
        if (code[i] === "\\" && i + 1 < n) { out += "  "; i += 2; continue; }
        out += " "; i++;
      }
      if (i < n && code[i] === c) { out += c; i++; }
      continue;
    }
    out += c; i++;
  }
  return out;
}

// Keep only the text at brace depth `want` (deeper blocks become spaces, braces stay).
function atDepth(text, want) {
  let depth = 0, out = "";
  for (const ch of text) {
    if (ch === "{") { out += depth === want ? "{" : " "; depth++; continue; }
    if (ch === "}") { depth--; out += depth === want ? "}" : " "; continue; }
    out += depth === want || ch === "\n" ? ch : " ";
  }
  return out;
}

function matchBrace(text, open) {
  let depth = 0;
  for (let k = open; k < text.length; k++) {
    if (text[k] === "{") depth++;
    else if (text[k] === "}" && --depth === 0) return k;
  }
  return text.length;
}

const baseType = (t) => (t || "").replace(/<.*>/s, "").replace(/\s+/g, "").replace(/^(?:final|const|struct|unsigned|signed)/, "");
const paramsText = (p) => p.replace(/\s+/g, " ").trim();
// "charAt(int index)" -> snippet "charAt(${index})"
function callSnippet(name, params) {
  const names = params ? params.split(",").map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+/).pop().replace(/[^\w.]/g, "") || "x") : [];
  return `${name}(${names.map(n => "${" + n + "}").join(", ")})`;
}
const method = (name, params, ret, info, boost = 0) => snippetCompletion(callSnippet(name, params), { label: name, detail: `(${params}) → ${ret}`, info, type: "method", boost });
const field = (name, ret, info) => ({ label: name, detail: ret, info, type: "property" });

// ---------- Java ----------

const JAVA_KEYWORDS = "abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch synchronized this throw throws try void volatile while true false var".split(" ");

const JAVA_SNIPPETS = [
  snippetCompletion("System.out.println(${});", { label: "sout", detail: "System.out.println(…)", type: "keyword", boost: 3 }),
  snippetCompletion("System.out.printf(\"${}%n\");", { label: "souf", detail: "System.out.printf(…)", type: "keyword" }),
  snippetCompletion("public static void main(String[] args) {\n\t${}\n}", { label: "main", detail: "public static void main(String[] args)", type: "keyword", boost: 2 }),
  snippetCompletion("for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}", { label: "fori", detail: "for (int i = 0; i < n; i++)", type: "keyword" }),
  snippetCompletion("for (${Type} ${item} : ${items}) {\n\t${}\n}", { label: "foreach", detail: "for (Type item : items)", type: "keyword" }),
  snippetCompletion("if (${condition}) {\n\t${}\n}", { label: "if", detail: "if (…) { }", type: "keyword" }),
  snippetCompletion("if (${condition}) {\n\t${}\n} else {\n\t\n}", { label: "ifelse", detail: "if (…) { } else { }", type: "keyword" }),
  snippetCompletion("while (${condition}) {\n\t${}\n}", { label: "while", detail: "while (…) { }", type: "keyword" }),
  snippetCompletion("try {\n\t${}\n} catch (${Exception} e) {\n\t\n}", { label: "try", detail: "try { } catch (…) { }", type: "keyword" }),
  snippetCompletion("Scanner ${in} = new Scanner(System.in);", { label: "scanner", detail: "Scanner in = new Scanner(System.in);", type: "keyword" }),
];

// The student's Java types: {name: {kind, ext, members: [{name, params, type, isMethod, isStatic, isPrivate}]}}
const JAVA_DECL = /((?:\b(?:public|protected|private|static|final|abstract|synchronized|default|native)\s+)*)((?:[\w$]+(?:\s*<[^;(){}]*?>)?(?:\s*\[\s*\])*\s+))([\w$]+)\s*(\(([^()]*)\)\s*(?:throws\s+[\w.,\s]+)?(?=[{;])|(?==|;|,))/g;
const NOT_TYPE = new Set(["return", "new", "else", "case", "throw", "package", "import", "if", "while", "for", "switch", "catch", "do", "try", "synchronized"]);
function javaTypes(sources) {
  const types = {};
  for (const code of sources) {
    const mk = mask(code);
    const re = /\b(class|interface|enum|record)\s+([\w$]+)(?:\s*<[^{]*?>)?(?:\s+extends\s+([\w$.]+))?[^{;]*\{/g;
    let m;
    while ((m = re.exec(mk))) {
      const open = mk.indexOf("{", m.index + m[0].length - 1);
      const close = matchBrace(mk, open);
      const body = atDepth(mk.slice(open, close + 1), 1);
      const members = [];
      for (const d of body.matchAll(JAVA_DECL)) {
        const ret = d[2].trim();
        if (NOT_TYPE.has(baseType(ret))) continue;
        members.push({ name: d[3], params: d[5] !== undefined ? paramsText(d[5]) : null, type: ret, isMethod: d[5] !== undefined,
          isStatic: /\bstatic\b/.test(d[1]), isPrivate: /\bprivate\b/.test(d[1]) });
      }
      if (m[1] === "enum") {
        const consts = /^\s*\{\s*([\w$\s,]+?)\s*[;}]/.exec(body);
        if (consts) for (const c of consts[1].split(",").map(s => s.trim()).filter(Boolean)) members.push({ name: c, params: null, type: m[2], isMethod: false, isStatic: true });
      }
      types[m[2]] = { kind: m[1], ext: m[3] || null, members, start: open, end: close, code };
      re.lastIndex = open + 1;  // nested classes are found too
    }
  }
  return types;
}
// Variables declared in a piece of code: name -> type (locals, parameters, fields; the last wins).
function javaVars(mk) {
  const vars = {};
  const re = /\b((?:[A-Z][\w$]*(?:\.[A-Z][\w$]*)?|int|long|double|float|char|boolean|byte|short|var)(?:\s*<[^;(){}=]*?>)?(?:\s*\[\s*\])*)\s+([\w$]+)\s*(?=[=;,):])/g;
  for (const m of mk.matchAll(re)) if (!NOT_TYPE.has(m[1])) vars[m[2]] = m[1];
  return vars;
}
// ---------- C ----------

const C_KEYWORDS = "auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while".split(" ");
const C_SNIPPETS = [
  snippetCompletion("int main(void) {\n\t${}\n\treturn 0;\n}", { label: "main", detail: "int main(void)", type: "keyword", boost: 2 }),
  snippetCompletion("for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}", { label: "fori", detail: "for (int i = 0; i < n; i++)", type: "keyword" }),
  snippetCompletion("printf(\"${}\\n\");", { label: "printf", detail: "printf(\"…\\n\");", type: "keyword", boost: 1 }),
  snippetCompletion("if (${condition}) {\n\t${}\n}", { label: "if", detail: "if (…) { }", type: "keyword" }),
  snippetCompletion("while (${condition}) {\n\t${}\n}", { label: "while", detail: "while (…) { }", type: "keyword" }),
  snippetCompletion("#include <${stdio.h}>", { label: "include", detail: "#include <…>", type: "keyword" }),
];

// The student's C code: functions, structs (name -> fields) and variable types.
function cModel(sources) {
  const funcs = [], structs = {}, vars = {};
  for (const code of sources) {
    const mk = mask(code);
    const top = atDepth(mk, 0);
    for (const m of top.matchAll(/\b([\w]+(?:\s*\*+)?)\s+\**\s*([\w]+)\s*\(([^()]*)\)\s*\{/g)) {
      if (["if", "while", "for", "switch", "return", "else"].includes(m[2])) continue;
      funcs.push(method(m[2], paramsText(m[3]), m[1].replace(/\s+/g, "")));
    }
    // struct Name { ... };  typedef struct [Name] { ... } Alias;
    for (const m of mk.matchAll(/(typedef\s+)?struct\s*([\w]*)\s*\{/g)) {
      const open = mk.indexOf("{", m.index);
      const close = matchBrace(mk, open);
      const body = atDepth(mk.slice(open, close + 1), 1);
      const fields = [];
      for (const d of body.matchAll(/([\w]+(?:\s*\*+)?)\s+([^;{}]+);/g)) {
        for (const part of d[2].split(",")) {
          const fm = /(\**)\s*([\w]+)\s*(\[[^\]]*\])*/.exec(part.trim());
          if (fm) fields.push(field(fm[2], `${d[1]}${fm[1]}${fm[3] || ""}`.replace(/\s+/g, "")));
        }
      }
      if (m[2]) structs[m[2]] = fields;
      const alias = m[1] ? /^\s*([\w]+)\s*;/.exec(mk.slice(close + 1)) : null;
      if (alias) structs[alias[1]] = fields;
    }
    for (const m of mk.matchAll(/\b(?:struct\s+)?([A-Za-z_]\w*)\s*(\*+)?\s*([A-Za-z_]\w*)\s*(?=[=;,)\[])/g)) {
      if (C_KEYWORDS.includes(m[3]) || m[1] === "return") continue;
      vars[m[3]] = { type: m[1], ptr: !!m[2] };
    }
  }
  return { funcs, structs, vars };
}

// ---------- shared ----------

const WORD = /[\w$]+/;
function inCommentOrString(context) {
  const node = syntaxTree(context.state).resolveInner(context.pos, -1);
  return /Comment|String|Char/.test(node.type.name);
}
// words of the other files (and this one) for plain word completion
function words(sources, skip, typing = "") {
  // the word being typed is in the text too: it is not a suggestion (unless it appears elsewhere)
  const counts = new Map();
  for (const code of sources) for (const m of mask(code).matchAll(/[A-Za-z_$][\w$]{2,}/g)) counts.set(m[0], (counts.get(m[0]) || 0) + 1);
  const set = new Set();
  for (const [word, n] of counts) if (!skip.has(word) && !(word === typing && n < 2)) set.add(word);
  return [...set].map(w => ({ label: w, type: "text", boost: -2 }));
}

// ---------- Java: names, types and members from the class library ----------

const PRIM = new Set(["int", "long", "double", "float", "char", "boolean", "byte", "short", "void"]);
// "Map<String, List<Integer>>[]" -> {name, args, dims}
function parseSrcType(text) {
  let i = 0;
  const t = text.replace(/\s+/g, "");
  const one = () => {
    let name = "";
    while (i < t.length && /[\w$.?]/.test(t[i])) name += t[i++];
    const args = [];
    if (t[i] === "<") { i++; while (i < t.length && t[i] !== ">") { args.push(one()); if (t[i] === ",") i++; } i++; }
    let dims = 0;
    while (t.startsWith("[]", i)) { dims++; i += 2; }
    if (t.startsWith("...", i)) { dims++; i += 3; }
    return { name: name.replace(/^\?(extends|super)?/, "") || "Object", args, dims };
  };
  return one();
}
// The names a Java file can use: java.lang, its imports, the student's classes.
function javaScope(lib, doc, types) {
  const single = {}, wild = ["java/lang"];
  for (const m of mask(doc).matchAll(/^\s*import\s+(static\s+)?([\w.]+?)(\.\*)?\s*;/gm)) {
    if (m[1]) continue;
    const path = m[2].replace(/\./g, "/");
    if (m[3]) { wild.push(path); continue; }
    let internal = path;   // java.util.Map.Entry is a nested class: java/util/Map$Entry
    if (lib && !lib.has(internal)) { const k = path.lastIndexOf("/"); if (lib.has(path.slice(0, k) + "$" + path.slice(k + 1))) internal = path.slice(0, k) + "$" + path.slice(k + 1); }
    single[internal.slice(internal.lastIndexOf("/") + 1).replace(/^.*\$/, "")] = internal;
  }
  const resolve = (name) => {
    if (!name) return null;
    if (types[name]) return { student: name };
    const [head, ...rest] = name.split(".");
    if (types[head] || !lib) return null;
    let internal = single[head] || null;
    if (!internal) for (const pkg of wild) if (lib.has(pkg + "/" + head)) { internal = pkg + "/" + head; break; }
    if (!internal) return null;
    for (const r of rest) { if (lib.has(internal + "$" + r)) internal += "$" + r; else return null; }
    return { cls: internal };
  };
  // a source type -> {student} | {cls, args} | {prim}, with dims
  const toType = (src) => {
    const st = typeof src === "string" ? parseSrcType(src) : src;
    if (PRIM.has(st.name)) return { prim: st.name, dims: st.dims };
    if (st.name === "var") return null;
    const r = resolve(st.name);
    if (!r) return null;
    return r.student ? { student: r.student, dims: st.dims }
      : { cls: r.cls, args: st.args.map(a => toType(a) || { cls: "java/lang/Object", args: [] }), dims: st.dims };
  };
  return { single, wild, resolve, toType };
}
// one option per method name; the overloads are listed in its info
function libMethodOption(name, entry) {
  const sig = (o) => `(${o.params.map((p, i) => (o.varargs && i === o.params.length - 1 ? typeText(p).replace(/\[\]$/, "...") : typeText(p))).join(", ")}) → ${typeText(o.ret)}`;
  const ovs = [...entry.overloads].sort((a, b) => a.params.length - b.params.length);
  return snippetCompletion(ovs.some(o => o.params.length) ? `${name}(\${})` : `${name}()`, {
    label: name, type: "method", detail: sig(ovs[0]) + (ovs.length > 1 ? `  +${ovs.length - 1}` : ""),
    info: ovs.length > 1 ? ovs.map(o => name + sig(o)).join("\n") : undefined,
  });
}
function memberOptions(type, ctx, { statics = false, inside = false } = {}) {
  if (!type) return [];
  if (type.dims) return [field("length", "int", "Number of elements")];
  if (type.student) {
    const own = ctx.types[type.student];
    if (!own) return [];
    const out = [];
    for (const mb of own.members) {
      if ((statics && !mb.isStatic) || (mb.isPrivate && !inside)) continue;
      out.push(mb.isMethod ? method(mb.name, mb.params, mb.type) : field(mb.name, mb.type));
    }
    const sup = own.ext ? ctx.scope.toType(own.ext) : { cls: "java/lang/Object", args: [] };
    if (sup && !(statics && !own.ext)) out.push(...memberOptions(sup, ctx, { statics }));
    return out;
  }
  if (!type.cls || !ctx.lib) return [];
  const out = [];
  for (const [name, e] of ctx.lib.members(type, { statics })) out.push(e.kind === "field" ? field(name, typeText(e.type)) : libMethodOption(name, e));
  if (statics) for (const n of ctx.lib.nested(type.cls)) out.push({ label: n, type: "class", detail: "nested class" });
  return out;
}
// the type of a member: a field, or a method (the overload with as many arguments)
function memberType(type, name, call, nargs, ctx) {
  if (!type) return null;
  if (type.student) {
    const own = ctx.types[type.student];
    const mb = own?.members.find(x => x.name === name && x.isMethod === call);
    if (mb) return ctx.scope.toType(mb.type);
    return memberType(own?.ext ? ctx.scope.toType(own.ext) : { cls: "java/lang/Object", args: [] }, name, call, nargs, ctx);
  }
  if (!type.cls || !ctx.lib) return null;
  for (const statics of [false, true]) {
    const e = ctx.lib.members(type, { statics }).get(name);
    if (!e) continue;
    if (e.kind === "field" && !call) return e.type.tvar ? null : e.type;
    if (e.kind === "method" && call) {
      const o = e.overloads.find(x => x.params.length === nargs) || e.overloads[0];
      return o.ret.tvar || o.ret.prim === "void" ? null : o.ret;
    }
  }
  return null;
}
const argCount = (call) => { const inner = call.slice(call.indexOf("(") + 1, -1).trim(); return inner ? inner.split(",").length : 0; };
// "in", "this", "doc.getTitle()", "System.out", "\"\"" -> {type, statics, inside}
function receiver(expr, ctx) {
  const parts = expr.split(".");
  let cur = null;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const call = /^([\w$]+)\(.*\)$/.exec(p);
    const name = call ? call[1] : p;
    if (i === 0) {
      if (p === '""') { cur = { type: { cls: "java/lang/String", args: [] } }; continue; }
      if (p === "this" && ctx.here) { cur = { type: { student: ctx.here }, inside: true }; continue; }
      if (p === "super" && ctx.here) { const e = ctx.types[ctx.here].ext; cur = { type: e ? ctx.scope.toType(e) : { cls: "java/lang/Object", args: [] } }; if (!cur.type) return null; continue; }
      if (!call && ctx.vars[name]) { const t = ctx.scope.toType(ctx.vars[name]); if (!t) return null; cur = { type: t }; continue; }
      if (ctx.here) {   // a field or method of this class
        const t = memberType({ student: ctx.here }, name, !!call, call ? argCount(p) : 0, ctx);
        if (t) { cur = { type: t }; continue; }
        if (call) return null;
      }
      const r = ctx.scope.resolve(name);
      if (r) { cur = { type: r.student ? { student: r.student } : { cls: r.cls, args: [] }, statics: true }; continue; }
      return null;
    }
    if (cur.statics && cur.type.cls && !call && ctx.lib?.has(cur.type.cls + "$" + name)) { cur = { type: { cls: cur.type.cls + "$" + name, args: [] }, statics: true }; continue; }
    const t = memberType(cur.type, name, !!call, call ? argCount(p) : 0, ctx);
    if (!t) return null;
    cur = { type: t };
  }
  return cur;
}
// packages not offered for automatic imports (internal, or not useful in these exercises)
const HIDDEN_PKGS = /^java\/(lang\/(invoke|reflect|ref|runtime|annotation)|awt|security|net|nio\/(channels|charset|file\/(spi|impl|attribute))|util\/(jar|logging|zip|random)|.*\/impl)(\/|$)/;
// where a new import / #include goes: after the last one (or the package line), else at the top
function insertPos(text, re, fallbackRe) {
  let at = -1;
  for (const r of [re, fallbackRe]) {
    if (!r || at >= 0) continue;
    for (const m of text.matchAll(r)) at = m.index + m[0].length + (text[m.index + m[0].length] === "\n" ? 1 : 0);
  }
  return at;
}
// apply: insert `label` (or run `inner`), adding `line` (an import / #include) when the file lacks it
function withLine(line, re, fallbackRe, inner) {
  return (view, completion, from, to) => {
    const text = view.state.doc.toString();
    if (!text.split("\n").some(l => l.trim() === line)) {
      const found = insertPos(text, re, fallbackRe);
      const at = found < 0 ? 0 : found;
      const ins = line + "\n" + (found < 0 && text.trim() ? "\n" : "");
      view.dispatch({ changes: { from: at, insert: ins }, userEvent: "input.complete" });
      if (at <= from) { from += ins.length; to += ins.length; }
    }
    if (inner) inner(view, completion, from, to);
    else view.dispatch({ changes: { from, to, insert: completion.label }, selection: { anchor: from + completion.label.length }, userEvent: "input.complete" });
  };
}
const IMPORT_RE = /^[ \t]*import\s+[^;\n]+;/gm, PACKAGE_RE = /^[ \t]*package\s+[^;\n]+;/gm, INCLUDE_RE = /^[ \t]*#\s*include[^\n]*/gm;

// ---------- the completion source ----------

export function codeCompletion(language, getFiles, libraryUrl) {
  const library = () => (libraryUrl ? loadLibrary(language, libraryUrl).catch(() => null) : Promise.resolve(null));
  return async (context) => {
    if (inCommentOrString(context)) return null;
    const doc = context.state.doc.toString();
    const before = doc.slice(0, context.pos);
    const others = Object.values(getFiles ? getFiles() || {} : {}).filter(t => typeof t === "string" && t !== doc);
    const sources = [doc, ...others];
    const dot = /((?:[\w$]+(?:\([^()]*\))?|"[^"\n]*")(?:\s*\.\s*[\w$]+(?:\([^()]*\))?)*)\s*(\.|->)\s*([\w$]*)$/.exec(before);
    const w = dot ? null : context.matchBefore(/[\w$#]+/);
    if (!dot && (!w || (w.from === w.to && !context.explicit))) return null;
    const lib = await library();
    return language === "c" ? cCompletions(context, lib, sources, dot, w) : javaCompletions(context, lib, sources, doc, dot, w);
  };
}

function javaCompletions(context, lib, sources, doc, dot, w) {
  const types = javaTypes(sources);
  const here = Object.entries(types).find(([, t]) => t.code === doc && t.start <= context.pos && context.pos <= t.end)?.[0] || null;
  const scope = javaScope(lib, doc, types);
  const vars = javaVars(mask(doc).slice(0, context.pos));
  const ctx = { lib, types, here, scope, vars };

  if (dot) {   // members after "."
    if (dot[2] !== ".") return null;
    const r = receiver(dot[1].replace(/"[^"\n]*"/g, '""').replace(/\s+/g, ""), ctx);
    if (!r) return null;
    const options = memberOptions(r.type, ctx, { statics: !!r.statics, inside: !!r.inside || (!!r.type.student && r.type.student === here) });
    return options.length ? { from: context.pos - dot[3].length, options, validFor: WORD } : null;
  }

  const options = [...JAVA_SNIPPETS,
    ...Object.entries(vars).map(([n, ty]) => ({ label: n, detail: ty.replace(/\s+/g, ""), type: "variable", boost: 2 })),
    ...(here ? memberOptions({ student: here }, ctx, { inside: true }).filter(o => !["getClass", "wait", "notify", "notifyAll"].includes(o.label)) : []),
    ...Object.keys(types).map(n => ({ label: n, type: "class", boost: 1 }))];
  const seen = new Set(options.map(o => o.label));
  if (lib) {
    const offer = (pkg, simple, imported) => {
      if (seen.has(simple)) return;
      seen.add(simple);
      const fq = pkg.replace(/\//g, ".") + "." + simple;
      options.push(imported ? { label: simple, type: "class", detail: pkg.replace(/\//g, ".") }
        : { label: simple, type: "class", detail: "import " + fq, boost: -1, apply: withLine(`import ${fq};`, IMPORT_RE, PACKAGE_RE) });
    };
    for (const [simple, internal] of Object.entries(scope.single)) offer(internal.slice(0, internal.lastIndexOf("/")), simple, true);
    for (const pkg of scope.wild) for (const n of lib.packages.get(pkg) || []) offer(pkg, n, true);
    if (/^[A-Z]/.test(w.text)) {   // the rest of the library, with an automatic import
      for (const [pkg, names] of lib.packages) {
        if (!pkg.startsWith("java/") || HIDDEN_PKGS.test(pkg)) continue;
        for (const n of names) if (n[0] === w.text[0]) offer(pkg, n, false);
      }
    }
  }
  for (const k of JAVA_KEYWORDS) if (!seen.has(k)) { seen.add(k); options.push({ label: k, type: "keyword", boost: -1 }); }
  return { from: w.from, options: [...options, ...words(sources, seen, w.text)], validFor: WORD };
}

function cCompletions(context, lib, sources, dot, w) {
  const { funcs, structs, vars } = cModel(sources);
  if (dot) {   // struct fields after "." / "->"
    const v = vars[dot[1].trim()];
    const fields = v ? structs[v.type] : null;
    return fields && fields.length ? { from: context.pos - dot[3].length, options: fields, validFor: WORD } : null;
  }
  const options = [...C_SNIPPETS, ...funcs,
    ...Object.keys(structs).map(n => ({ label: n, type: "type" })),
    ...Object.entries(vars).map(([n, v]) => ({ label: n, type: "variable", detail: v.type + (v.ptr ? " *" : ""), boost: 1 }))];
  const seen = new Set(options.map(o => o.label));
  if (lib) {
    const included = [];
    for (const src of sources) for (const m of mask(src).matchAll(/^\s*#\s*include\s*<([^>]+)>/gm)) included.push(m[1]);
    const visible = new Set(lib.closure(included));
    const add = (h, auto) => {
      const hd = lib.header(h);
      const inc = `#include <${h}>`;
      const where = auto ? inc : `<${h}>`;
      for (const f of hd.funcs) {
        if (seen.has(f.name)) continue;
        seen.add(f.name);
        const o = method(f.name, f.params, f.ret, where);
        if (auto) { o.boost = -1; o.apply = withLine(inc, INCLUDE_RE, null, o.apply); }
        options.push(o);
      }
      for (const m of hd.macros) {
        if (seen.has(m.name)) continue;
        seen.add(m.name);
        const o = m.params !== null ? method(m.name, m.params, "macro", where) : { label: m.name, type: "constant", detail: where };
        if (auto) { o.boost = -1; o.apply = withLine(inc, INCLUDE_RE, null, typeof o.apply === "function" ? o.apply : null); }
        options.push(o);
      }
      for (const t of hd.types) if (!seen.has(t)) { seen.add(t); options.push({ label: t, type: "type", detail: where }); }
    };
    for (const h of visible) add(h, false);
    if (w.text.length >= 2) for (const h of lib.common()) if (!visible.has(h)) add(h, true);
  }
  for (const k of C_KEYWORDS) if (!seen.has(k)) { seen.add(k); options.push({ label: k, type: "keyword", boost: -1 }); }
  return { from: w.from, options: [...options, ...words(sources, seen, w.text)], validFor: WORD };
}
