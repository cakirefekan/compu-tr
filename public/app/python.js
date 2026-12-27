// What the IDE reads from Python source without running it: the outline (classes, functions, names
// at the top), the files that start a program, and where a name is defined. CPython itself finds
// the errors (/runtime/py-worker.js).

export const isPy = (p) => /\.py$/i.test(p);

// The code with strings and comments blanked out; every position stays.
export function pyMask(code) {
  return String(code || "").replace(/#[^\n]*|("""|''')(?:\\[\s\S]|(?!\1)[\s\S])*(?:\1|$)|"(?:\\[\s\S]|[^"\\\n])*(?:"|(?=\n)|$)|'(?:\\[\s\S]|[^'\\\n])*(?:'|(?=\n)|$)/g,
    (m) => m.replace(/[^\n]/g, " "));
}

// The logical lines of a mask: a statement in brackets or continued with \ is one. [{text, line, indent}]
function logicalLines(mask) {
  const out = [];
  let depth = 0, joined = false;
  mask.split("\n").forEach((raw, i) => {
    if (depth > 0 || joined) out[out.length - 1].text += " " + raw.trim().replace(/\\$/, "");
    else if (raw.trim()) out.push({ text: raw.trim().replace(/\\$/, ""), line: i + 1, indent: /^\s*/.exec(raw)[0].replace(/\t/g, "        ").length });
    for (const ch of raw) { if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth = Math.max(0, depth - 1); }
    joined = depth === 0 && /\\\s*$/.test(raw) && out.length > 0;
  });
  return out;
}

const DEF = /^(?:async\s+)?def\s+([^\W\d]\w*)\s*(?:\[[^\]]*\])?\s*\((.*)\)\s*(?:->\s*(.+?))?\s*:/u;
const CLASS = /^class\s+([^\W\d]\w*)/u;
const ASSIGN = /^([^\W\d]\w*)\s*(?::\s*([^=]+?))?\s*=(?!=)/u;
// "self, ad: str = ..., *args" -> "ad, *args"
const params = (s) => {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of s + ",") {
    if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth--;
    if (ch === "," && !depth) { out.push(cur); cur = ""; } else cur += ch;
  }
  return out.map(x => x.replace(/[:=][\s\S]*$/, "").trim()).filter(x => x && x !== "self" && x !== "cls" && x !== "/").join(", ");
};
const vis = (name) => (/^_/.test(name) && !/^__\w+__$/.test(name) ? "private" : "public");

// the same shape as outline.js: [{kind, name, detail, ret, vis, line, children}]
export function pyOutline(code) {
  const root = { children: [] }, stack = [{ node: root, indent: -1, type: "file" }];
  for (const { text, line, indent } of logicalLines(pyMask(code))) {
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const top = stack[stack.length - 1];
    let m, node = null;
    if ((m = CLASS.exec(text))) {
      node = { kind: "class", name: m[1], detail: "", vis: vis(m[1]), line, children: [] };
      stack.push({ node, indent, type: "class" });
    } else if ((m = DEF.exec(text))) {
      node = { kind: top.type === "class" ? "method" : "function", name: m[1], detail: `(${params(m[2])})`, ret: m[3] || "", vis: vis(m[1]), line, children: [] };
      stack.push({ node, indent, type: "def" });
    } else if (top.type !== "def" && (top.type === "class" || indent === 0) && (m = ASSIGN.exec(text)) && !top.node.children.some(c => c.name === m[1])) {
      node = { kind: "field", name: m[1], detail: "", ret: m[2]?.trim() || "", vis: vis(m[1]), line, children: [] };
    }
    if (node) top.node.children.push(node);
  }
  return root.children;
}

// A file starts a program when it does something at the top level: an `if __name__ == "__main__":`,
// or a statement other than imports, definitions and simple assignments. A file with only
// definitions is a module for the others.
function startsProgram(code) {
  if (/^if\s+(?:__name__\s*==|["']__main__["']\s*==)/m.test(code)) return true;
  return logicalLines(pyMask(code)).some(({ text, indent }) => indent === 0 && text
    && !/^(?:import|from|def|class|async\s+def|@|pass\b|type\s|else\b|elif\b|except\b|finally\b|try\b|if\b)/.test(text)
    && (!ASSIGN.test(text) || /\binput\s*\(/.test(text)));
}
// [{path, cls}]; with none that starts anything, every .py file (Python runs any of them)
export function pyMains(files) {
  const all = Object.keys(files).filter(isPy).map(path => ({ path, cls: path }));
  const some = all.filter(m => startsProgram(files[m.path]));
  return some.length ? some : all;
}
export function pickPyMain(files, openPath) {
  const all = pyMains(files).sort((a, b) => a.path.localeCompare(b.path));
  return all.find(m => m.path === openPath) || all.find(m => /^(?:main|__main__|app)\.py$/i.test(m.path)) || all[0] || null;
}

// go to definition: {kind: "source", path, line} of the name at pos, or null
export function resolvePy(files, path, pos) {
  const code = files[path] || "", mask = pyMask(code);
  if (!/[\p{L}\p{N}_]/u.test(mask.slice(Math.max(0, pos - 1), pos + 1))) return null;
  let a = pos, b = pos;
  while (a > 0 && /[\p{L}\p{N}_]/u.test(code[a - 1])) a--;
  while (b < code.length && /[\p{L}\p{N}_]/u.test(code[b])) b++;
  const name = code.slice(a, b), member = /\.\s*$/.test(mask.slice(0, a));
  const at = mask.slice(0, a).split("\n").length;
  const flat = (list, inClass = false) => list.flatMap(n => [{ ...n, inClass }, ...flat(n.children, n.kind === "class")]);
  const find = (p) => {
    const hits = flat(pyOutline(files[p])).filter(n => n.name === name);
    return hits.find(n => n.inClass === member) || hits[0];
  };
  const others = Object.keys(files).filter(p => isPy(p) && p !== path).sort();
  // a module's name: its file
  const line = mask.split("\n")[at - 1] || "";
  if (/^\s*(?:from|import)\b/.test(line)) {
    const mod = others.find(p => p === name + ".py" || p.endsWith("/" + name + ".py") || p.endsWith("/" + name + "/__init__.py") || p === name + "/__init__.py");
    if (mod) return { kind: "source", path: mod, line: 1 };
  }
  // a parameter or a local name: its first assignment above, in this file
  const here = find(path);
  if (here && here.kind !== "field") return { kind: "source", path, line: here.line };
  if (!here) for (const p of others) { const n = find(p); if (n) return { kind: "source", path: p, line: n.line }; }
  if (here) return { kind: "source", path, line: here.line };
  const esc = name.replace(/[$]/g, "\\$&"), lines = mask.split("\n");
  const re = new RegExp(`(?:^|[^\\w.])${esc}\\s*(?::[^=]+)?=(?!=)|\\bfor\\b[^:]*\\b${esc}\\b[^:]*\\bin\\b|\\bas\\s+${esc}\\b|\\bdef\\b.*[(,]\\s*\\**${esc}\\b`, "u");
  for (let i = at - 1; i >= 0; i--) if (re.test(lines[i] || "") && i !== at - 1) return { kind: "source", path, line: i + 1 };
  return null;
}
