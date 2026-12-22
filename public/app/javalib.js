// The Java class library as the IDE shows it: the classes of the compile class library of a Java
// version (what javac sees, so exactly what the project can use), read from their class files:
// supertypes, fields, constructors and methods with their generic signatures. Also the address of
// a class or member in Oracle's documentation of that version.
//
// The archives are gzip-compressed lists of [u16 name length][name][u32 size][bytes] entries.

const ARCHIVE = (release) => `/runtime/vendor/teavm/compile-classlib-teavm-${release || 25}.bin`;
const GAPS = (release) => `/runtime/vendor/teavm/api-gaps-${release || 25}.json`;

const archives = new Map();   // url -> Promise<Map<name, bytes>>
function archive(release) {
  const url = ARCHIVE(release);
  if (!archives.has(url)) {
    archives.set(url, (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      const bytes = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      const dv = new DataView(bytes.buffer), dec = new TextDecoder(), map = new Map();
      let i = 0;
      while (i + 2 <= bytes.length) {
        const n = dv.getUint16(i); i += 2;
        const name = dec.decode(bytes.subarray(i, i + n)); i += n;
        const size = dv.getUint32(i); i += 4;
        if (name.endsWith(".class")) map.set(name.slice(0, -6), bytes.subarray(i, i + size));
        i += size;
      }
      return map;
    })().catch((e) => { archives.delete(url); throw e; }));
  }
  return archives.get(url);
}

// A view of one release's library: {has(internal), find(simple, packages), cls(internal)}
const gapFiles = new Map();   // url -> Promise<{members, classes} | null>
function gapsOf(release) {
  const url = GAPS(release);
  if (!gapFiles.has(url)) gapFiles.set(url, fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null));
  return gapFiles.get(url);
}

export async function library(release) {
  const [map, gaps] = await Promise.all([archive(release), gapsOf(release)]);
  const gapClasses = new Set(gaps?.classes || []);
  const parsed = new Map();
  let bySimple = null;
  const lib = {
    release: release || 25,
    has: (internal) => map.has(internal),
    // internal names of public classes with this simple name (java/util/List for "List")
    bySimple(simple) {
      if (!bySimple) {
        bySimple = new Map();
        for (const name of map.keys()) {
          if (!/^(java|javax)\//.test(name)) continue;
          const s = name.slice(name.lastIndexOf("/") + 1).replace(/^.*\$/, "");
          if (!bySimple.has(s)) bySimple.set(s, []);
          bySimple.get(s).push(name);
        }
      }
      return bySimple.get(simple) || [];
    },
    // what this version's JDK has and the library does not (yet): members of a class, as
    // {kind, name, ctor, params, ret | type, erasedParams, varargs: false}
    gapMembers(internal) {
      return (gaps?.members?.[internal] || []).map((k) => {
        if (!k.includes("(")) {
          const [name, desc] = k.split(":");
          const t = descType(desc, { i: 0 });
          return { kind: "field", name, type: t, erased: t, flags: 1 };
        }
        const name = k.slice(0, k.indexOf("(")), d = methodDesc(k.slice(name.length));
        return { kind: name === "<init>" ? "ctor" : "method", name, ctor: name === "<init>", params: d.params, ret: d.ret, erasedParams: d.params, erasedRet: d.ret, typeParams: [], flags: 1, varargs: false, desc: k.slice(name.length) };
      });
    },
    isGapClass: (internal) => gapClasses.has(internal),
    gapClassBySimple(simple) {
      const out = [];
      for (const c of gapClasses) if (c.slice(c.lastIndexOf("/") + 1).replace(/^.*\$/, "") === simple) out.push(c);
      return out;
    },
    cls(internal) {
      if (!map.has(internal)) return null;
      if (!parsed.has(internal)) parsed.set(internal, parseClass(map.get(internal)));
      return parsed.get(internal);
    },
    // a field or method by name, in the class or its supertypes: {owner, member}
    // (a call: the overload with that many arguments, searched through the supertypes first)
    member(internal, name, { call, args } = {}) {
      const seen = new Set(), queue = [internal], found = [];
      while (queue.length) {
        const c = this.cls(queue.shift());
        if (!c || seen.has(c.name)) continue;
        seen.add(c.name);
        const list = call ? c.methods.filter(m => m.name === name && !m.ctor) : c.fields.filter(f => f.name === name);
        for (const m of list) found.push({ owner: c, member: m });
        if (list.length && !call) break;
        if (call && args !== undefined && list.some(m => m.params.length === args)) break;
        if (c.superName) queue.push(c.superName);
        queue.push(...c.interfaces);
        if (call && c.isInterface) queue.push("java/lang/Object");
      }
      if (!found.length) return null;
      if (!call || args === undefined) return found[0];
      return found.find(f => f.member.params.length === args) || found.find(f => f.member.varargs) || found[0];
    },
  };
  return lib;
}

// ---------- class files ----------

const ACC = { PUBLIC: 1, PRIVATE: 2, PROTECTED: 4, STATIC: 8, FINAL: 0x10, VOLATILE: 0x40, BRIDGE: 0x40, VARARGS: 0x80, INTERFACE: 0x200, ABSTRACT: 0x400, SYNTHETIC: 0x1000, ANNOTATION: 0x2000, ENUM: 0x4000 };
const utf8 = new TextDecoder();

function parseClass(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 8;
  const u2 = () => { const v = dv.getUint16(p); p += 2; return v; };
  const u4 = () => { const v = dv.getUint32(p); p += 4; return v; };
  const count = u2(), cp = new Array(count);
  for (let i = 1; i < count; i++) {
    const tag = bytes[p++];
    if (tag === 1) { const n = u2(); cp[i] = utf8.decode(bytes.subarray(p, p + n)); p += n; }
    else if (tag === 7) cp[i] = { cls: u2() };
    else if (tag === 5 || tag === 6) { p += 8; i++; }
    else if (tag === 3 || tag === 4 || tag === 9 || tag === 10 || tag === 11 || tag === 12 || tag === 17 || tag === 18) p += 4;
    else if (tag === 15) p += 3;
    else if (tag === 8 || tag === 16 || tag === 19 || tag === 20) p += 2;
    else throw new Error("bad constant pool tag " + tag);
  }
  const className = (i) => (i ? cp[cp[i].cls] : null);
  const attrs = () => {
    const out = {};
    for (let n = u2(); n > 0; n--) {
      const name = cp[u2()], len = u4();
      if (name === "Signature") out.signature = cp[dv.getUint16(p)];
      else if (name === "InnerClasses") {
        out.inner = [];
        for (let k = dv.getUint16(p), q = p + 2; k > 0; k--, q += 8) {
          out.inner.push({ inner: className(dv.getUint16(q)), outer: className(dv.getUint16(q + 2)), flags: dv.getUint16(q + 6) });
        }
      } else if (name === "ConstantValue") out.constant = true;
      p += len;
    }
    return out;
  };
  let flags = u2();
  const name = className(u2()), superName = className(u2());
  const interfaces = [];
  for (let n = u2(); n > 0; n--) interfaces.push(className(u2()));
  const members = () => {
    const out = [];
    for (let n = u2(); n > 0; n--) {
      const f = u2(), mname = cp[u2()], desc = cp[u2()], a = attrs();
      out.push({ flags: f, name: mname, desc, signature: a.signature });
    }
    return out;
  };
  const fields = members(), methods = members(), a = attrs();
  // a nested class's own flags (static, protected...) are in InnerClasses
  const self = (a.inner || []).find(x => x.inner === name);
  if (self) flags = self.flags | (flags & ACC.INTERFACE);
  const visible = (m) => (m.flags & (ACC.PUBLIC | ACC.PROTECTED)) && !(m.flags & ACC.SYNTHETIC);
  const cls = {
    name, superName: superName === "java/lang/Object" && flags & ACC.INTERFACE ? null : superName, interfaces, flags,
    simple: name.slice(name.lastIndexOf("/") + 1).replace(/\$/g, "."),
    pkg: name.includes("/") ? name.slice(0, name.lastIndexOf("/")).replace(/\//g, ".") : "",
    isInterface: !!(flags & ACC.INTERFACE),
    kind: flags & ACC.ANNOTATION ? "@interface" : flags & ACC.INTERFACE ? "interface" : flags & ACC.ENUM ? "enum" : superName === "java/lang/Record" ? "record" : "class",
    signature: a.signature,
    nested: (a.inner || []).filter(x => x.outer === name && (x.flags & (ACC.PUBLIC | ACC.PROTECTED))).map(x => x.inner),
    fields: fields.filter(visible).map(f => ({ name: f.name, flags: f.flags, kind: "field", type: f.signature ? sigType(f.signature, { i: 0 }) : descType(f.desc, { i: 0 }), erased: descType(f.desc, { i: 0 }) })),
    methods: [],
  };
  for (const m of methods) {
    if (!visible(m) || m.flags & ACC.BRIDGE || m.name === "<clinit>") continue;
    const erased = methodDesc(m.desc);
    let typeParams = [], params = erased.params, ret = erased.ret;
    if (m.signature) {
      try {
        const s = methodSig(m.signature);
        if (s.params.length === erased.params.length) { params = s.params; ret = s.ret; typeParams = s.typeParams; }
        else { ret = s.ret; typeParams = s.typeParams; }
      } catch { /* keep the erased form */ }
    }
    cls.methods.push({
      name: m.name, ctor: m.name === "<init>", flags: m.flags, kind: m.name === "<init>" ? "ctor" : "method",
      varargs: !!(m.flags & ACC.VARARGS), typeParams, params, ret, erasedParams: erased.params, erasedRet: erased.ret, desc: m.desc,
    });
  }
  if (a.signature) { try { cls.generic = classSig(a.signature); } catch { cls.generic = null; } }
  return cls;
}

// ---------- types ----------
// A type: {prim: "int"} | {cls: "java/util/List", args: [type | {wild: "?"|"extends"|"super", bound}], outer?} |
// {tvar: "T"}, each with dims (array depth).
const PRIMS = { B: "byte", C: "char", D: "double", F: "float", I: "int", J: "long", S: "short", Z: "boolean", V: "void" };

function descType(s, at) {
  let dims = 0;
  while (s[at.i] === "[") { dims++; at.i++; }
  const c = s[at.i];
  if (PRIMS[c]) { at.i++; return { prim: PRIMS[c], dims }; }
  const end = s.indexOf(";", at.i);
  const t = { cls: s.slice(at.i + 1, end), args: [], dims };
  at.i = end + 1;
  return t;
}
function methodDesc(desc) {
  const at = { i: 1 }, params = [];
  while (desc[at.i] !== ")") params.push(descType(desc, at));
  at.i++;
  return { params, ret: descType(desc, at) };
}
function sigType(s, at) {
  let dims = 0;
  while (s[at.i] === "[") { dims++; at.i++; }
  const c = s[at.i];
  if (PRIMS[c]) { at.i++; return { prim: PRIMS[c], dims }; }
  if (c === "T") { const end = s.indexOf(";", at.i); const t = { tvar: s.slice(at.i + 1, end), dims }; at.i = end + 1; return t; }
  // L pkg/Name<args>.Inner<args>;
  at.i++;
  let name = "", t = null;
  for (;;) {
    let j = at.i;
    while (s[j] !== "<" && s[j] !== ";" && s[j] !== ".") j++;
    name += (t ? "$" : "") + s.slice(at.i, j);
    at.i = j;
    const args = [];
    if (s[at.i] === "<") {
      at.i++;
      while (s[at.i] !== ">") {
        if (s[at.i] === "*") { args.push({ wild: "?" }); at.i++; }
        else if (s[at.i] === "+") { at.i++; args.push({ wild: "extends", bound: sigType(s, at) }); }
        else if (s[at.i] === "-") { at.i++; args.push({ wild: "super", bound: sigType(s, at) }); }
        else args.push(sigType(s, at));
      }
      at.i++;
    }
    t = { cls: name, args, outer: t };
    if (s[at.i] === ".") { at.i++; continue; }
    at.i++;   // ;
    t.dims = dims;
    return t;
  }
}
function typeParams(s, at) {
  const out = [];
  if (s[at.i] !== "<") return out;
  at.i++;
  while (s[at.i] !== ">") {
    const colon = s.indexOf(":", at.i);
    const tp = { name: s.slice(at.i, colon), bounds: [] };
    at.i = colon;
    while (s[at.i] === ":") {
      at.i++;
      if (s[at.i] === ":") continue;   // no class bound
      tp.bounds.push(sigType(s, at));
    }
    out.push(tp);
  }
  at.i++;
  return out;
}
function methodSig(s) {
  const at = { i: 0 };
  const tps = typeParams(s, at);
  at.i++;   // (
  const params = [];
  while (s[at.i] !== ")") params.push(sigType(s, at));
  at.i++;
  return { typeParams: tps, params, ret: sigType(s, at) };
}
function classSig(s) {
  const at = { i: 0 };
  const tps = typeParams(s, at);
  const superclass = sigType(s, at);
  const interfaces = [];
  while (at.i < s.length) interfaces.push(sigType(s, at));
  return { typeParams: tps, superclass, interfaces };
}

// ---------- showing types ----------
// Parts of a type as shown in Java: [{text, ref?}] (ref: the internal name of a class to link to).
const simpleOf = (internal) => internal.slice(internal.lastIndexOf("/") + 1).replace(/\$/g, ".");
export function typeParts(t, out = []) {
  if (!t) return out;
  if (t.wild) {
    if (t.wild === "?") out.push({ text: "?" });
    else { out.push({ text: `? ${t.wild} ` }); typeParts(t.bound, out); }
    return out;
  }
  if (t.prim) out.push({ text: t.prim });
  else if (t.tvar) out.push({ text: t.tvar });
  else {
    out.push({ text: simpleOf(t.cls), ref: t.cls });
    if (t.args?.length) {
      out.push({ text: "<" });
      t.args.forEach((a, i) => { if (i) out.push({ text: ", " }); typeParts(a, out); });
      out.push({ text: ">" });
    }
  }
  for (let d = 0; d < (t.dims || 0); d++) out.push({ text: "[]" });
  return out;
}
export function typeParamParts(tps) {
  if (!tps?.length) return [];
  const out = [{ text: "<" }];
  tps.forEach((tp, i) => {
    if (i) out.push({ text: ", " });
    out.push({ text: tp.name });
    const bounds = tp.bounds.filter(b => !(b.cls === "java/lang/Object" && !b.args?.length));
    bounds.forEach((b, k) => { out.push({ text: k ? " & " : " extends " }); typeParts(b, out); });
  });
  out.push({ text: ">" });
  return out;
}
export const modifiers = (flags, { iface } = {}) => {
  const m = [];
  if (flags & ACC.PUBLIC) m.push("public"); else if (flags & ACC.PROTECTED) m.push("protected");
  if (flags & ACC.STATIC) m.push("static");
  if (flags & ACC.ABSTRACT && !iface) m.push("abstract");
  if (flags & ACC.FINAL) m.push("final");
  return m;
};
export const isStatic = (flags) => !!(flags & ACC.STATIC);

// the internal name of a type for navigation (an erased type of a field or a method's result)
export const typeClass = (t) => (t && !t.prim && !t.dims && t.cls ? t.cls : null);

// ---------- documentation ----------

const MODULES = [
  [/^java\/util\/logging\//, "java.logging"], [/^java\/sql\//, "java.sql"], [/^javax\/sql\//, "java.sql"],
  [/^(java\/awt|javax\/swing|java\/beans|java\/applet|javax\/imageio|javax\/sound|javax\/print)\//, "java.desktop"],
  [/^java\/util\/prefs\//, "java.prefs"], [/^java\/net\/http\//, "java.net.http"], [/^javax\/script\//, "java.scripting"],
  [/^java\/rmi\//, "java.rmi"], [/^(javax\/xml|org\/w3c|org\/xml)\//, "java.xml"], [/^java\/lang\/management\//, "java.management"],
];
const moduleOf = (internal) => (MODULES.find(([re]) => re.test(internal)) || [, "java.base"])[1];
const erasedName = (t) => (t.prim ? t.prim : t.cls.replace(/[/$]/g, ".")) + "[]".repeat(t.dims || 0);

// Oracle's documentation page of a class (and the place of a member in it) for a Java version
export function docUrl(release, cls, member) {
  const r = release && release < 25 ? release : 25;
  const page = cls.name.replace(/\$/g, ".");
  let anchor = "";
  if (member) {
    if (member.kind === "field") anchor = member.name;
    else {
      const ps = member.erasedParams.map(erasedName);
      if (member.varargs && ps.length) ps[ps.length - 1] = ps[ps.length - 1].replace(/\[\]$/, "...");
      const name = member.ctor ? (r <= 8 ? cls.simple.replace(/^.*\./, "") : "<init>") : member.name;
      anchor = r <= 8 ? `${name}-${ps.map(p => p.replace(/\[\]/g, ":A")).join("-")}-` : `${name}(${ps.join(",")})`;
    }
  }
  const base = r <= 8
    ? `https://docs.oracle.com/javase/8/docs/api/${page}.html`
    : `https://docs.oracle.com/en/java/javase/${r}/docs/api/${moduleOf(cls.name)}/${page}.html`;
  return anchor ? `${base}#${encodeURI(anchor)}` : base;
}
