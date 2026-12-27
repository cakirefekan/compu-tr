// Jupyter notebooks as files: nbformat 4 read into cells and written back, as Jupyter writes them (text as
// lists of lines, an id on every cell, nbformat_minor at least 5). No browser APIs: app/notebook.js uses it,
// and so do the tests (tests/notebook-format.test.mjs, against notebooks Jupyter itself wrote).
//   parseNotebook(text) -> {meta, cells: [{id, type, source, outputs, count, metadata, attachments}]} | null
//   serializeNotebook(meta, cells, images = true) -> text (images: false leaves figures out)
//   emptyNotebook() -> a new notebook's text;  notebookOutline(text) -> its Markdown headings
const KERNELSPEC = { display_name: "Python 3 (Pyodide)", language: "python", name: "python3" };
const LANGUAGE = { codemirror_mode: { name: "ipython", version: 3 }, file_extension: ".py", mimetype: "text/x-python", name: "python", nbconvert_exporter: "python", pygments_lexer: "ipython3", version: "3.14" };
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);

export function emptyNotebook() {
  return JSON.stringify(sortKeys({ cells: [{ cell_type: "code", execution_count: null, id: newId(), metadata: {}, outputs: [], source: [] }],
    metadata: { kernelspec: KERNELSPEC, language_info: LANGUAGE }, nbformat: 4, nbformat_minor: 5 }), null, 1) + "\n";
}

export const joined = (x) => (Array.isArray(x) ? x.join("") : typeof x === "string" ? x : "");
// nbformat writes text as a list of lines, each with its end, split as Python's str.splitlines(True) splits
// (at \r too: a progress bar's "\r" ends a line in Jupyter's files)
const lines = (s) => (s ? s.split(/(?<=\r\n|\n|[\x0b\x0c\x1c-\x1e\x85\u2028\u2029])|(?<=\r)(?!\n)/) : []);
const TEXTUAL = (mime) => mime.startsWith("text/") || mime === "image/svg+xml";

function readOutput(o) {
  const out = { ...o };
  if (o.output_type === "stream") out.text = joined(o.text);
  if (o.data) out.data = Object.fromEntries(Object.entries(o.data).map(([m, v]) => [m, Array.isArray(v) ? v.join("") : v]));
  if (o.output_type === "error") out.traceback = Array.isArray(o.traceback) ? o.traceback : [];
  return out;
}
function writeOutput(o, images) {
  const out = { output_type: o.output_type };
  if (o.output_type === "stream") return { ...out, name: o.name, text: lines(o.text) };
  if (o.output_type === "error") return { ...out, ename: o.ename, evalue: o.evalue, traceback: o.traceback };
  const data = {};
  for (const [m, v] of Object.entries(o.data || {})) {
    if (!images && m.startsWith("image/") && m !== "image/svg+xml") continue;
    data[m] = typeof v === "string" ? (TEXTUAL(m) ? lines(v) : v) : v;
  }
  if (!Object.keys(data).length) data["text/plain"] = ["[figure not saved]"];
  const md = images ? o.metadata || {} : {};
  if (o.output_type === "execute_result") return { ...out, data, execution_count: o.execution_count ?? null, metadata: md };
  return { ...out, data, metadata: md };
}

export function parseNotebook(text) {
  let nb = null;
  try { nb = JSON.parse(text || ""); } catch { nb = null; }
  if (!text || !text.trim()) nb = JSON.parse(emptyNotebook());
  if (!nb || typeof nb !== "object" || !Array.isArray(nb.cells)) return null;
  const cells = nb.cells.map((c) => ({
    id: typeof c.id === "string" && c.id ? c.id : newId(),
    type: c.cell_type === "markdown" ? "markdown" : c.cell_type === "raw" ? "raw" : "code",
    source: joined(c.source),
    outputs: c.cell_type === "code" && Array.isArray(c.outputs) ? c.outputs.map(readOutput) : [],
    count: c.cell_type === "code" ? c.execution_count ?? null : null,
    metadata: c.metadata && typeof c.metadata === "object" ? c.metadata : {},
    attachments: c.attachments,
  }));
  const { cells: _drop, ...rest } = nb;
  return { meta: rest, cells };
}
export function serializeNotebook(meta, cells, images = true) {
  const metadata = { ...(meta.metadata || {}) };
  metadata.kernelspec ||= KERNELSPEC;
  metadata.language_info = { ...LANGUAGE, ...(metadata.language_info || {}) };
  const nb = {
    ...meta,
    cells: cells.map((c) => {
      const cell = { cell_type: c.type, id: c.id, metadata: c.metadata, source: lines(c.source) };
      if (c.attachments) cell.attachments = c.attachments;
      if (c.type === "code") { cell.execution_count = c.count ?? null; cell.outputs = c.outputs.filter(o => !o._note).map(o => writeOutput(o, images)); }
      return cell;
    }),
    metadata, nbformat: 4, nbformat_minor: Math.max(5, meta.nbformat_minor | 0),
  };
  return JSON.stringify(sortKeys(nb), null, 1) + "\n";
}
// keys in order, as Jupyter writes them (json.dumps(sort_keys=True)): a notebook saved here and there differs
// only where it changed
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (!v || typeof v !== "object") return v;
  const out = {};
  for (const k of Object.keys(v).sort()) out[k] = sortKeys(v[k]);
  return out;
}

// the Markdown headings, nested by level: [{kind: "heading", name, line (the cell's number), children}]
export function notebookOutline(text) {
  const nb = parseNotebook(text);
  if (!nb) return [];
  const root = { children: [], level: 0 }, stack = [root];
  nb.cells.forEach((c, i) => {
    if (c.type !== "markdown") return;
    for (const m of c.source.matchAll(/^(#{1,6})\s+(.+?)\s*#*\s*$/gm)) {
      const level = m[1].length, node = { kind: "heading", name: m[2].replace(/[*_`]/g, ""), detail: "", line: i + 1, children: [], level };
      while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
      stack[stack.length - 1].children.push(node);
      stack.push(node);
    }
  });
  return root.children;
}
