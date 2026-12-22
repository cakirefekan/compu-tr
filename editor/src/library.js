// The libraries the in-browser compilers really have, read on demand for code completion:
//  - Java: compile-classlib-teavm.bin, the class files javac compiles against (TeaVM's class
//    library, so exactly what compiles and runs here). Each class file is parsed when it is first
//    needed: public fields and methods, generic signatures, superclass and interfaces.
//  - C: sysroot.bin, the C compiler's own headers (usr/include/*.h): function prototypes,
//    macros and typedefs.
// Both archives are lists of [u16 name length][name][u32 size][bytes]; the Java one is gzipped.

const dec = new TextDecoder();

async function fetchArchive(url, gzipped) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  let bytes;
  if (gzipped && typeof DecompressionStream === "function") {
    bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  } else {
    bytes = new Uint8Array(await res.arrayBuffer());
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const map = new Map();
  let i = 0;
  while (i + 2 <= bytes.length) {
    const n = dv.getUint16(i); i += 2;
    const name = dec.decode(bytes.subarray(i, i + n)); i += n;
    const size = dv.getUint32(i); i += 4;
    map.set(name, bytes.subarray(i, i + size)); i += size;
  }
  return map;
}

// ---------- Java types ----------
// A type: {prim: "int"} | {cls: "java/util/List", args: [type...]} | {tvar: "E"} | {wild: true},
// each with dims (array depth).

const PRIMS = { B: "byte", C: "char", D: "double", F: "float", I: "int", J: "long", S: "short", Z: "boolean", V: "void" };

// Parses a descriptor/signature type at s[i]; returns [type, next index].
function parseSig(s, i) {
  let dims = 0;
  while (s[i] === "[") { dims++; i++; }
  const c = s[i];
  if (PRIMS[c]) return [{ prim: PRIMS[c], dims }, i + 1];
  if (c === "T") { const end = s.indexOf(";", i); return [{ tvar: s.slice(i + 1, end), dims }, end + 1]; }
  if (c === "*") return [{ wild: true, dims }, i + 1];
  if (c === "+" || c === "-") return parseSig(s, i + 1);
  if (c === "L") {
    let name = "", args = [];
    i++;
    while (i < s.length && s[i] !== ";") {
      if (s[i] === "<") {
        i++; args = [];
        while (s[i] !== ">") { const [t, j] = parseSig(s, i); args.push(t); i = j; }
        i++;
      } else if (s[i] === ".") { name += "$"; i++; args = []; }
      else name += s[i++];
    }
    return [{ cls: name, args, dims }, i + 1];
  }
  return [{ prim: "?", dims }, i + 1];
}
// "<K:Ljava/lang/Object;V::Ljava/lang/Comparable<TV;>;>" at s[i] -> [[names], next index]
function parseTypeParams(s, i) {
  const names = [];
  if (s[i] !== "<") return [names, i];
  i++;
  while (i < s.length && s[i] !== ">") {
    const colon = s.indexOf(":", i);
    names.push(s.slice(i, colon));
    i = colon;
    while (s[i] === ":") {        // class bound (may be empty), then interface bounds
      i++;
      if (s[i] === "L" || s[i] === "T" || s[i] === "[") { const [, j] = parseSig(s, i); i = j; }
    }
  }
  return [names, i + 1];
}
function parseMethodSig(s) {
  let [, i] = parseTypeParams(s, 0);
  const params = [];
  i++; // (
  while (s[i] !== ")") { const [t, j] = parseSig(s, i); params.push(t); i = j; }
  const [ret] = parseSig(s, i + 1);
  return { params, ret };
}

export const simpleName = (internal) => internal.slice(internal.lastIndexOf("/") + 1).replace(/\$/g, ".");
export function typeText(t) {
  if (!t) return "?";
  const base = t.prim || t.tvar || (t.wild ? "?" : simpleName(t.cls) + (t.args && t.args.length ? `<${t.args.map(typeText).join(", ")}>` : ""));
  return base + "[]".repeat(t.dims || 0);
}
// Replaces type variables using env {E: type}.
export function subst(t, env) {
  if (!t) return t;
  if (t.tvar && env[t.tvar]) { const r = env[t.tvar]; return { ...r, dims: (r.dims || 0) + (t.dims || 0) }; }
  if (t.cls && t.args && t.args.length) return { ...t, args: t.args.map(a => subst(a, env)) };
  return t;
}

function parseClass(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let p = 8;
  const n = dv.getUint16(p); p += 2;
  const cp = new Array(n);
  for (let k = 1; k < n; k++) {
    const tag = b[p++];
    switch (tag) {
      case 1: { const len = dv.getUint16(p); p += 2; cp[k] = dec.decode(b.subarray(p, p + len)); p += len; break; }
      case 7: case 8: case 16: case 19: case 20: cp[k] = { ref: dv.getUint16(p) }; p += 2; break;
      case 3: case 4: case 9: case 10: case 11: case 12: case 17: case 18: p += 4; break;
      case 5: case 6: p += 8; k++; break;
      case 15: p += 3; break;
      default: throw new Error("class file: constant tag " + tag);
    }
  }
  const utf = (i) => cp[i];
  const cls = (i) => (i ? cp[cp[i].ref] : null);
  const attrs = () => {
    const out = {};
    const count = dv.getUint16(p); p += 2;
    for (let a = 0; a < count; a++) {
      const name = utf(dv.getUint16(p)); const len = dv.getUint32(p + 2); p += 6;
      if (name === "Signature") out.signature = utf(dv.getUint16(p));
      p += len;
    }
    return out;
  };
  const access = dv.getUint16(p); const self = cls(dv.getUint16(p + 2)); const sup = cls(dv.getUint16(p + 4)); p += 6;
  const ifCount = dv.getUint16(p); p += 2;
  const interfaces = [];
  for (let k = 0; k < ifCount; k++) { interfaces.push(cls(dv.getUint16(p))); p += 2; }
  const members = (isMethod) => {
    const out = [];
    const count = dv.getUint16(p); p += 2;
    for (let k = 0; k < count; k++) {
      const acc = dv.getUint16(p), name = utf(dv.getUint16(p + 2)), desc = utf(dv.getUint16(p + 4)); p += 6;
      const at = attrs();
      if (!(acc & 0x0001) || (acc & 0x1000) || (isMethod && (acc & 0x0040)) || name === "<clinit>") continue;  // public, not synthetic/bridge
      out.push({ name, desc, sig: at.signature || null, isStatic: !!(acc & 0x0008), varargs: isMethod && !!(acc & 0x0080) });
    }
    return out;
  };
  const fields = members(false), methods = members(true);
  const at = attrs();
  // generic class signature: type parameters, superclass and interfaces with their arguments
  let typeParams = [], supers = [sup, ...interfaces].filter(Boolean).map(c => ({ cls: c, args: [] }));
  if (at.signature) {
    let [names, i] = parseTypeParams(at.signature, 0);
    typeParams = names; supers = [];
    while (i < at.signature.length) { const [t, j] = parseSig(at.signature, i); supers.push(t); i = j; }
  }
  return { name: self, access, isInterface: !!(access & 0x0200), isPublic: !!(access & 0x0001), typeParams, supers, fields, methods };
}

export class JavaLibrary {
  constructor(entries) {
    this.entries = entries;
    this.parsed = new Map();
    this.packages = new Map();   // "java/util" -> ["ArrayList", ...] (top-level classes)
    for (const name of entries.keys()) {
      if (!name.endsWith(".class")) continue;
      const internal = name.slice(0, -6);
      const slash = internal.lastIndexOf("/");
      const pkg = internal.slice(0, slash), simple = internal.slice(slash + 1);
      if (simple.includes("$")) continue;
      if (!this.packages.has(pkg)) this.packages.set(pkg, []);
      this.packages.get(pkg).push(simple);
    }
  }
  has(internal) { return this.entries.has(internal + ".class"); }
  cls(internal) {
    if (!this.parsed.has(internal)) {
      const b = this.entries.get(internal + ".class");
      let c = null;
      try { c = b ? parseClass(b) : null; } catch { c = null; }
      this.parsed.set(internal, c);
    }
    return this.parsed.get(internal);
  }
  // public nested classes of a class: ["Entry", ...]
  nested(internal) {
    const pre = internal + "$", out = [];
    for (const name of this.entries.keys()) {
      if (name.startsWith(pre) && name.endsWith(".class")) {
        const rest = name.slice(pre.length, -6);
        if (!rest.includes("$") && !/^\d/.test(rest) && this.cls(internal + "$" + rest)?.isPublic) out.push(rest);
      }
    }
    return out;
  }
  // Members of a type (with its type arguments), inherited ones included:
  // Map name -> {kind: "field" | "method", isStatic, overloads: [{params, ret, varargs}], type}
  members(type, { statics = false } = {}) {
    const out = new Map();
    const seen = new Set();
    const visit = (t) => {
      if (!t || !t.cls || seen.has(t.cls)) return;
      seen.add(t.cls);
      const c = this.cls(t.cls);
      if (!c) return;
      const env = {};
      c.typeParams.forEach((p, i) => { env[p] = t.args && t.args[i] && !t.args[i].wild ? t.args[i] : { cls: "java/lang/Object", args: [] }; });
      for (const f of c.fields) {
        if (f.isStatic !== statics || out.has(f.name)) continue;
        const [ft] = parseSig(f.sig || f.desc, 0);
        out.set(f.name, { kind: "field", isStatic: f.isStatic, type: subst(ft, env) });
      }
      for (const m of c.methods) {
        if (m.name === "<init>" || m.isStatic !== statics) continue;
        const sig = parseMethodSig(m.sig || m.desc);
        const o = { params: sig.params.map(p => subst(p, env)), ret: subst(sig.ret, env), varargs: m.varargs };
        const key = o.params.map(typeText).join(",");
        const entry = out.get(m.name);
        if (entry && entry.kind !== "method") continue;
        if (!entry) out.set(m.name, { kind: "method", isStatic: m.isStatic, overloads: [o], keys: new Set([key]) });
        else if (!entry.keys.has(key)) { entry.overloads.push(o); entry.keys.add(key); }
      }
      if (!statics) for (const s of c.supers) visit(subst(s, env));
      if (!statics && c.isInterface) visit({ cls: "java/lang/Object", args: [] });
    };
    visit(type);
    return out;
  }
}

// ---------- C headers ----------

function maskC(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/\/\/[^\n]*/g, m => " ".repeat(m.length));
}
export class CLibrary {
  constructor(entries) {
    this.headers = new Map();
    for (const [name, bytes] of entries) if (name.startsWith("usr/include/") && name.endsWith(".h")) this.headers.set(name.slice(12), dec.decode(bytes));
    this.parsed = new Map();
  }
  // {funcs: [{name, params, ret}], macros: [{name, params}], types: [name], includes: [header]}
  header(name) {
    if (this.parsed.has(name)) return this.parsed.get(name);
    const text = this.headers.get(name);
    const out = { funcs: [], macros: [], types: [], includes: [] };
    if (text) {
      const code = maskC(text);
      for (const m of code.matchAll(/^\s*#\s*include\s*<([^>]+)>/gm)) out.includes.push(m[1]);
      for (const m of code.matchAll(/^\s*#\s*define\s+([A-Za-z_]\w*)(\(([^)]*)\))?/gm)) {
        if (!m[1].startsWith("_") && !out.macros.some(x => x.name === m[1])) out.macros.push({ name: m[1], params: m[2] ? m[3].trim() : null });
      }
      for (const m of code.matchAll(/typedef\s+[^;{]*?\b([A-Za-z_]\w*)\s*;/g)) if (!m[1].startsWith("_")) out.types.push(m[1]);
      // prototypes: "char *strcpy(char *dst, const char *src);" (also over several lines)
      const flat = code.replace(/^\s*#.*$/gm, "").replace(/\s+/g, " ");
      for (const m of flat.matchAll(/(?<=^|[;}])\s*((?:extern\s+)?(?:static\s+)?(?:inline\s+)?[A-Za-z_][\w\s\*]*?)\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(?:__attribute__\s*\(\([^)]*\)\))?(?=\s*;)/g)) {
        const ret = m[1].replace(/\b(extern|static|inline|_Noreturn|noreturn)\b/g, "").replace(/\s+/g, " ").trim();
        if (!ret || m[2].startsWith("_") || /\btypedef\b/.test(ret)) continue;
        out.funcs.push({ name: m[2], params: m[3].replace(/\s+/g, " ").trim(), ret: ret.replace(/\s*\*\s*/g, " *").trim() });
      }
    }
    this.parsed.set(name, out);
    return out;
  }
  // a header and the headers it includes
  closure(names) {
    const seen = new Set();
    const walk = (h) => { if (seen.has(h) || !this.headers.has(h)) return; seen.add(h); for (const i of this.header(h).includes) walk(i); };
    for (const n of names) walk(n);
    return [...seen];
  }
  // headers worth offering with an automatic #include
  common() { return [...this.headers.keys()].filter(h => !h.includes("/") && !/^(elf|ar|alloca|fcntl|libgen|setjmp|signal|unistd|wchar|stdnoreturn|strings|inttypes)\.h$/.test(h)); }
}

const cache = new Map();
export function loadLibrary(kind, url) {
  const key = kind + "|" + url;
  if (!cache.has(key)) {
    const p = fetchArchive(url, kind === "java").then(e => (kind === "java" ? new JavaLibrary(e) : new CLibrary(e)));
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key);
}
