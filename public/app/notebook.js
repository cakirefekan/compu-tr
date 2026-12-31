// Jupyter notebooks (.ipynb) in the Python workspace: a notebook opens as cells, not as text.
// Code cells run in a kernel of their own (IPython, kept between cells: /runtime/py-engine.js kernel()),
// Markdown cells show as text. The file stays an nbformat 4 notebook, so it opens in Jupyter, VS Code and
// Colab, and theirs open here. Outputs: text, errors, figures (matplotlib-inline), HTML (pandas tables,
// cleaned by DOMPurify and shown in a shadow root, so their styles stay theirs), Markdown, JSON, and math
// (Markdown's $...$ and text/latex outputs such as sympy's, typeset by KaTeX, loaded when first needed).
// No widgets (ipywidgets) and no JavaScript outputs: nothing a notebook carries runs as code in the page.
//   notebookView(pane, opts) -> the IDE's editor wrapper (see ide.js makeNotebook)
//   notebookOutline(text): its Markdown headings, for the outline; emptyNotebook(): a new file's text
//   view.park(): its kernel waits for the next view of the same notebook (opts.kernelKey) instead of
//   ending with the view: the IDE builds its editors again when the interface's language changes;
//   shutdownParked(key): ends a kernel that waits (its tab was closed before a new view came)
import { createEditor } from "/runtime/vendor/editor/editor.js";
import { kernel as startKernel } from "/runtime/py-engine.js";
import { marked } from "./vendor/marked/marked.esm.js";
import DOMPurify from "./vendor/dompurify/purify.es.mjs";
import { parseNotebook as parse, serializeNotebook as serialize, emptyNotebook, notebookOutline, joined } from "./nbformat.js";

export { emptyNotebook, notebookOutline };

const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 8);
export const isNotebook = (p) => /\.ipynb$/i.test(p);

const parked = new Map();    // kernelKey -> {k, hooks, last}: kernels between two views of their notebook
export function shutdownParked(key) { const p = parked.get(key); if (p) { parked.delete(key); p.k.shutdown(); } }

// ---------- showing outputs ----------
// A stream's text as a console shows it: a carriage return starts its line again (progress bars)
function overstrike(text) {
  if (!text.includes("\r")) return text;
  return text.replace(/\r\n/g, "\n").split("\n").map((line) => line.slice(line.lastIndexOf("\r") + 1)).join("\n");
}

// ANSI colours (IPython's tracebacks, colourful prints) as spans; other escape codes are left out
const ANSI_RE = /\x1b\[([\d;]*)m|\x1b\[[\d;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g;
function ansi(text) {
  const frag = document.createDocumentFragment();
  let fg = null, bg = null, bold = false, last = 0;
  const put = (s) => {
    if (!s) return;
    if (fg === null && bg === null && !bold) { frag.append(s); return; }
    const span = document.createElement("span");
    span.textContent = s;
    const cls = [];
    if (typeof fg === "number") cls.push("ansi-fg-" + fg); else if (fg) span.style.color = fg;
    if (typeof bg === "number") cls.push("ansi-bg-" + bg); else if (bg) span.style.background = bg;
    if (bold) cls.push("ansi-bold");
    span.className = cls.join(" ");
    frag.append(span);
  };
  for (const m of text.matchAll(ANSI_RE)) {
    put(text.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[1] === undefined) continue;
    const codes = (m[1] || "0").split(";").map(Number);
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (c === 0) { fg = bg = null; bold = false; }
      else if (c === 1) bold = true;
      else if (c === 22) bold = false;
      else if (c >= 30 && c <= 37) fg = c - 30;
      else if (c >= 90 && c <= 97) fg = c - 90 + 8;
      else if (c === 39) fg = null;
      else if (c >= 40 && c <= 47) bg = c - 40;
      else if (c >= 100 && c <= 107) bg = c - 100 + 8;
      else if (c === 49) bg = null;
      else if ((c === 38 || c === 48) && codes[i + 1] === 2) { const rgb = `rgb(${codes[i + 2] | 0},${codes[i + 3] | 0},${codes[i + 4] | 0})`; if (c === 38) fg = rgb; else bg = rgb; i += 4; }
      else if ((c === 38 || c === 48) && codes[i + 1] === 5) { const n = codes[i + 2] | 0; const v = n < 16 ? n : null; if (c === 38) fg = v; else bg = v; i += 2; }
    }
  }
  put(text.slice(last));
  return frag;
}

// links open in a new tab; nothing a notebook carries runs as code
let purifyReady = false;
function clean(html, forbid = []) {
  if (!purifyReady) {
    purifyReady = true;
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A" && node.getAttribute("href")) { node.setAttribute("target", "_blank"); node.setAttribute("rel", "noopener noreferrer"); }
    });
  }
  return DOMPurify.sanitize(html, { FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "button", "textarea", "select", "link", "meta", "base", ...forbid] });
}

// ---------- math ----------
// What Jupyter reads as math: $$...$$, \[...\], an environment (\begin{align}...), \(...\), $...$
const MATH_RE = /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\begin\{([a-zA-Z]+\*?)\}[\s\S]+?\\end\{\1\}|\\\([\s\S]+?\\\)|\$[^\s$](?:[^$\n]*[^\s$])?\$/g;
let katex = null;
function loadKatex() {
  return (katex ||= (async () => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("./vendor/katex/katex.min.css", import.meta.url).href });
    document.head.append(link);
    return (await import("./vendor/katex/katex.min.mjs")).default;
  })().catch((e) => { katex = null; throw e; }));
}
// the math left as code.nb-math (its source, with its delimiters) becomes typeset math; while KaTeX loads,
// or if it cannot, the source stays as written
function typeset(root) {
  const nodes = [...root.querySelectorAll("code.nb-math")];
  if (!nodes.length) return;
  loadKatex().then((k) => {
    for (const node of nodes) {
      const tex = node.textContent;
      const env = /^\\begin\{/.test(tex), display = env || /^(\$\$|\\\[)/.test(tex);
      const body = env ? tex : tex.startsWith("$$") || tex.startsWith("\\[") || tex.startsWith("\\(") ? tex.slice(2, -2) : tex.slice(1, -1);
      const out = document.createElement(display ? "div" : "span");
      out.className = "nb-tex" + (display ? " display" : "");
      try { out.innerHTML = k.renderToString(body, { displayMode: display, throwOnError: false, output: "htmlAndMathml" }); } catch { continue; }
      node.replaceWith(out);
    }
  }, () => { });
}

// Markdown: math kept as it is written (marked would read its _ and * as emphasis, its \( as an escape),
// behind private-use placeholders (marked turns NUL into U+FFFD), then typeset; images attached to the cell (attachment:name) shown from the cell
function markdown(src, attachments) {
  const math = [];
  let text = src.replace(MATH_RE, (m) => { math.push(m); return `\uE000${math.length - 1}\uE001`; });
  if (attachments) {
    text = text.replace(/attachment:([^\s)"']+)/g, (m, name) => {
      const a = attachments[decodeURIComponent(name)];
      const mime = a && Object.keys(a).find(k => k.startsWith("image/"));
      return mime ? `data:${mime};base64,${joined(a[mime]).replace(/\s/g, "")}` : m;
    });
  }
  const div = document.createElement("div");
  div.className = "nb-md";
  div.innerHTML = clean(marked.parse(text, { gfm: true }), ["style"]);
  const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.includes("\uE000")) hits.push(walker.currentNode);
  for (const node of hits) {
    const frag = document.createDocumentFragment();
    node.nodeValue.split(/\uE000(\d+)\uE001/).forEach((part, i) => {
      if (i % 2) { const code = document.createElement("code"); code.className = "nb-math"; code.textContent = math[+part] ?? ""; frag.append(code); }
      else if (part) frag.append(part);
    });
    node.replaceWith(frag);
  }
  typeset(div);
  return div;
}

const HTML_CSS = `:host { display: block; overflow-x: auto; color: inherit; font: 13px/1.45 var(--sans, system-ui, sans-serif); }
table { border-collapse: collapse; border-spacing: 0; border: 0; font: 12.5px/1.45 var(--mono, ui-monospace, monospace); }
th, td { padding: .25em .7em; text-align: right; vertical-align: top; border: 0; white-space: nowrap; }
thead th { border-bottom: 1px solid var(--rule, #8884); font-weight: 650; }
tbody th { font-weight: 650; }
tbody tr:nth-child(odd) { background: rgba(127, 127, 127, .07); }
tbody tr:hover { background: rgba(127, 127, 127, .15); }
img { max-width: 100%; }
a { color: var(--accent, #1f44c4); }`;

// the best of an output's representations: what Jupyter shows first that we can show safely
const ORDER = ["text/html", "text/markdown", "image/svg+xml", "image/png", "image/jpeg", "image/gif", "text/latex", "application/json", "text/plain"];
function richNode(data, metadata) {
  const mime = ORDER.find(m => data[m] !== undefined) || Object.keys(data).find(m => typeof data[m] === "string");
  if (!mime) return null;
  const v = data[mime], md = (metadata && metadata[mime]) || {};
  if (mime === "text/html") {
    const host = document.createElement("div");
    host.className = "nb-html";
    host.attachShadow({ mode: "open" }).innerHTML = `<style>${HTML_CSS}</style>${clean(String(v))}`;
    return host;
  }
  if (mime === "text/markdown") return markdown(String(v));
  // text/latex (sympy, IPython.display.Math): one formula shown on its own line, or text with math in it
  if (mime === "text/latex") {
    const tex = String(v).trim();
    const one = tex.match(/^\$\$([\s\S]*)\$\$$|^\$([\s\S]*)\$$|^\\\[([\s\S]*)\\\]$/);
    if (one || /^\\begin\{/.test(tex)) {
      const div = document.createElement("div");
      div.className = "nb-md nb-latex";
      const code = document.createElement("code");
      code.className = "nb-math";
      code.textContent = one ? `$$${one[1] ?? one[2] ?? one[3]}$$` : tex;
      div.append(code);
      typeset(div);
      return div;
    }
    return markdown(tex);
  }
  if (mime.startsWith("image/")) {
    const img = document.createElement("img");
    img.className = "nb-img";
    img.alt = joined(data["text/plain"]) || mime;
    img.src = mime === "image/svg+xml" ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(String(v)) : `data:${mime};base64,${String(v).replace(/\s/g, "")}`;
    if (md.width) img.style.width = md.width + "px";
    return img;
  }
  const pre = document.createElement("pre");
  pre.className = "nb-text";
  pre.append(ansi(mime === "application/json" ? JSON.stringify(v, null, 2) : String(v)));
  return pre;
}
function outputNode(o) {
  if (o._note) { const d = document.createElement("div"); d.className = "nb-note" + (o.bad ? " bad" : ""); d.textContent = o.text; return d; }
  if (o.output_type === "stream") {
    const pre = document.createElement("pre");
    pre.className = "nb-stream " + (o.name === "stderr" ? "err" : "out");
    pre.append(ansi(overstrike(o.text || "")));
    return pre;
  }
  if (o.output_type === "error") {
    const pre = document.createElement("pre");
    pre.className = "nb-error";
    pre.append(ansi(o.traceback?.length ? o.traceback.join("\n") : `${o.ename}: ${o.evalue}`));
    return pre;
  }
  const node = richNode(o.data || {}, o.metadata);
  if (!node) return null;
  if (o.output_type !== "execute_result") return node;
  const row = document.createElement("div");
  row.className = "nb-result";
  const p = document.createElement("span");
  p.className = "nb-out-prompt";
  p.textContent = `Out[${o.execution_count ?? " "}]:`;
  row.append(p, node);
  return row;
}

// ---------- the view ----------
const ICONS = {
  run: '<path d="M5 3.5v9l7-4.5z" class="fill"/>',
  runall: '<path d="M2.5 3.5v9l5.5-4.5zM8.5 3.5v9l5.5-4.5z" class="fill"/>',
  stop: '<rect x="4" y="4" width="8" height="8" rx="1" class="fill"/>',
  restart: '<path d="M12.5 8a4.5 4.5 0 11-1.3-3.2M12.5 3v2.5H10"/>',
  restartall: '<path d="M12.5 8a4.5 4.5 0 11-1.3-3.2M12.5 3v2.5H10"/><path d="M6.6 5.8v4.4L10 8z" class="fill"/>',
  up: '<path d="M8 12.5v-9M4.5 7L8 3.5 11.5 7"/>',
  down: '<path d="M8 3.5v9M4.5 9L8 12.5 11.5 9"/>',
  trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>',
  plus: '<path d="M8 3.5v9M3.5 8h9"/>',
  clear: '<path d="M3 13h10M4.5 10.5l6-6 2 2-6 6H4.5z"/>',
};
const svgIcon = (d) => { const s = document.createElement("span"); s.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`; return s.firstChild; };

// opts: {path, text, t, ui, indent, libraryUrls, onChange(text), getFiles(), onFiles(changed), toast(text, bad),
//   complete(text, pos): jedi's completions (py-engine.js complete), for cells the kernel has not seen;
//   hover(text, pos), goto(text, pos): jedi's (py-engine.js describe, goto), for the cells above as one script
//   whose file is pyRoot + "/" + ownPath; openTarget(target): a place goto found outside the notebook}
export function notebookView(pane, opts) {
  const { t } = opts;
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids) if (c != null && c !== false) e.append(c);
    return e;
  };
  const btn = (icon, label, title, act, cls = "") => el("button", { type: "button", class: "btn sm " + cls, title, "aria-label": title || label, onclick: act }, icon ? svgIcon(ICONS[icon]) : null, label ? el("span", { text: label }) : null);

  let nb = parse(opts.text);
  let lastText = opts.text;
  let indent = opts.indent ?? 4;
  pane.classList.add("nb-pane");
  if (!nb) {
    // not a notebook this view can read: shown, never overwritten
    pane.append(el("div", { class: "nb-invalid" }, el("p", { text: t("nb_invalid") }), el("pre", { text: (opts.text || "").slice(0, 20000) })));
    return { getValue: () => lastText, focus() { }, replaceAll(text) { lastText = text; }, goto() { }, destroy() { pane.remove(); }, refresh() { }, setIndent() { }, runActive() { }, runAll() { }, interrupt() { }, flush() { } };
  }

  // ---------- saving ----------
  let saveTimer = 0, warnedImages = false;
  function save() {
    clearTimeout(saveTimer); saveTimer = 0;
    let text = serialize(nb.meta, nb.cells);
    // figures can outgrow what this browser keeps for a project: they are left out of the file then
    if (text.length > 1_500_000) {
      text = serialize(nb.meta, nb.cells, false);
      if (!warnedImages) { warnedImages = true; opts.toast?.(t("nb_images_dropped"), true); }
    }
    if (text === lastText) return;
    lastText = text;
    opts.onChange?.(text);
  }
  const changed = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); };
  const onHide = () => { if (saveTimer) save(); };
  addEventListener("pagehide", onHide);
  document.addEventListener("visibilitychange", onHide);

  // ---------- the kernel ----------
  // the kernel's callbacks go through hooks, so that a parked kernel reaches the view that takes it
  let k = null, hooks = { status: null, files: null }, last = ["none"];
  const status = el("span", { class: "nb-kernel", "data-s": "none", title: t("nb_kernel_t") });
  const setStatus = (s, detail) => {
    last = [s, detail];
    status.dataset.s = s;
    status.textContent = s === "none" ? t("nb_k_none") : s === "starting" ? t("nb_k_starting") : s === "busy" ? t("nb_k_busy")
      : s === "dead" ? (detail === "shut down" ? t("nb_k_none") : t("nb_k_dead")) : t("nb_k_idle");
    if (s === "idle" && detail) status.title = detail;
    if (s === "dead" && detail && detail !== "shut down") status.title = detail;
    stopBtn.disabled = s !== "busy";
  };
  function kernel() {
    if (!k || k.dead) {
      const h = hooks = { status: setStatus, files: (ch) => opts.onFiles?.(ch) };
      k = startKernel({ files: opts.getFiles?.(), lang: opts.ui, onStatus: (s, d) => h.status?.(s, d), onFiles: (ch) => h.files?.(ch) });
    }
    return k;
  }

  // ---------- toolbar ----------
  const stopBtn = btn("stop", t("stop"), t("nb_stop_t"), () => interrupt());
  let undoBox = null;
  const bar = el("div", { class: "nb-bar", role: "toolbar" },
    btn("run", t("nb_run"), t("nb_run_t"), () => runActive({ advance: true })),
    btn("runall", t("nb_run_all"), t("nb_run_all_t"), () => runAll()),
    stopBtn,
    btn("restart", t("nb_restart"), t("nb_restart_t"), () => restart(false)),
    btn("restartall", t("nb_restart_all"), t("nb_restart_all_t"), () => restart(true)),
    el("span", { class: "tsep" }),
    btn("plus", t("nb_add_code"), t("nb_add_code_t"), () => insertAfter(active, "code")),
    btn("plus", t("nb_add_md"), t("nb_add_md_t"), () => insertAfter(active, "markdown")),
    btn("clear", t("nb_clear"), t("nb_clear_t"), () => clearAll()),
    el("span", { class: "grow" }),
    status);
  const list = el("div", { class: "nb-cells" });
  const tail = el("div", { class: "nb-tail" },
    btn("plus", t("nb_add_code"), t("nb_add_code_t"), () => insertAfter(nb.cells[nb.cells.length - 1], "code")),
    btn("plus", t("nb_add_md"), t("nb_add_md_t"), () => insertAfter(nb.cells[nb.cells.length - 1], "markdown")));
  const scroller = el("div", { class: "nb-scroll" }, list, tail);
  pane.append(bar, scroller);
  // Ctrl/Cmd + click on a name in a code cell: its definition (before the editor adds a cursor there)
  scroller.addEventListener("mousedown", (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.button !== 0 || e.shiftKey || e.altKey) return;
    if (!(e.target instanceof Element) || !e.target.closest(".cm-content")) return;
    const cell = nb.cells.find((c) => c.id === e.target.closest(".nb-cell")?.dataset.id);
    const ed = cell && cell.type === "code" && views.get(cell)?.editor;
    const pos = ed && ed.view.posAtCoords({ x: e.clientX, y: e.clientY });
    if (pos == null) return;
    e.preventDefault(); e.stopPropagation();
    gotoIn(cell, pos);
  }, true);
  setStatus("none");
  // a kernel this notebook had in its last view (the interface's language changed): its variables stay
  const kept = opts.kernelKey && parked.get(opts.kernelKey);
  if (kept) {
    parked.delete(opts.kernelKey);
    if (!kept.k.dead) { k = kept.k; hooks = kept.hooks; hooks.status = setStatus; hooks.files = (ch) => opts.onFiles?.(ch); setStatus(...kept.last); }
  }

  // ---------- cells ----------
  let active = null;
  const views = new Map();   // cell -> {root, prompt, input, outputs, editor, mdView, nodes}
  const index = (cell) => nb.cells.indexOf(cell);

  function promptText(cell) {
    if (cell.type !== "code") return "";
    return cell.running ? "[*]:" : `[${cell.count ?? " "}]:`;
  }
  function setActive(cell, focus = false) {
    if (active && views.get(active)) views.get(active).root.classList.remove("active");
    active = cell;
    const v = views.get(cell);
    if (!v) return;
    v.root.classList.add("active");
    if (focus) {
      if (cell.type === "markdown" && !v.editing) v.root.focus({ preventScroll: true });
      else v.editor?.focus();
      v.root.scrollIntoView({ block: "nearest" });
    }
  }
  const keys = (cell) => [
    { key: "Shift-Enter", run: () => { runCell(cell, { advance: true }); return true; } },
    { key: "Alt-Enter", run: () => { runCell(cell); insertAfter(cell, "code"); return true; } },
    { key: "F3", run: (view) => { if (cell.type !== "code") return false; gotoIn(cell, view.state.selection.main.head); return true; } },
    { key: "F12", run: (view) => { if (cell.type !== "code") return false; gotoIn(cell, view.state.selection.main.head); return true; } },
    { key: "Escape", run: () => { if (cell.type === "markdown") { render(cell); views.get(cell).root.focus(); return true; } return false; } },
    { key: "ArrowUp", run: (view) => { const s = view.state; if (s.selection.main.empty && s.doc.lineAt(s.selection.main.head).number === 1 && index(cell) > 0) { enter(nb.cells[index(cell) - 1], "end"); return true; } return false; } },
    { key: "ArrowDown", run: (view) => { const s = view.state; if (s.selection.main.empty && s.doc.lineAt(s.selection.main.head).number === s.doc.lines && index(cell) < nb.cells.length - 1) { enter(nb.cells[index(cell) + 1], "start"); return true; } return false; } },
  ];
  // moves the cursor into a cell (from the one above or below)
  function enter(cell, where) {
    const v = views.get(cell);
    if (cell.type === "markdown" && !v.editing) edit(cell);
    setActive(cell);
    const ed = views.get(cell).editor;
    if (!ed) return;
    const pos = where === "end" ? ed.view.state.doc.length : 0;
    ed.view.dispatch({ selection: { anchor: pos }, scrollIntoView: true });
    ed.focus();
  }
  function makeEditorIn(cell, host) {
    const ed = createEditor(host, {
      doc: cell.source, language: cell.type === "code" ? "py" : "md", gutters: false, keys: keys(cell), indent,
      libraryUrls: opts.libraryUrls,
      complete: cell.type === "code" ? (text, pos) => completeIn(cell, text, pos) : undefined,
      hover: cell.type === "code" && opts.hover ? (text, pos) => describeIn(cell, text, pos) : undefined,
      labels: { syntax: t("syntax"), syntaxSource: t("src_syntax"), compilerSource: t("src_compiler") },
      ariaLabel: `${cell.type === "code" ? t("nb_code_cell") : t("nb_md_cell")} ${index(cell) + 1}`,
      onChange: (text) => { cell.source = text; changed(); },
    });
    return ed;
  }
  // Completion in a code cell: the kernel's (IPython: the objects the cells made) when it is up and
  // waiting; else, or when it knows nothing there, jedi's from the code cells above and this one (their
  // magics and ! commands left out)
  async function completeIn(cell, text, pos) {
    if (k && !k.dead) {
      const r = await k.complete(text, pos).catch(() => null);
      if (r?.items.length) return r;
    }
    const { head } = asScript(cell);
    const r = await opts.complete?.(head + text, head.length + pos);
    return r && r.start >= head.length ? { ...r, start: r.start - head.length } : null;
  }
  // The code cells above a cell as one script for jedi (their magics and ! commands left as empty lines),
  // and the line where each cell starts in it (the cell itself starts where head ends)
  function asScript(cell) {
    const plain = (src) => (/^\s*%%/.test(src) ? src.replace(/[^\n]/g, "") : src.replace(/^[ \t]*[%!].*$/gm, ""));
    let head = "", line = 1;
    const starts = [];
    for (const c of nb.cells.slice(0, index(cell))) {
      if (c.type !== "code") continue;
      const src = plain(c.source);
      starts.push({ cell: c, line });
      head += src + "\n\n";
      line += src.split("\n").length + 1;
    }
    starts.push({ cell, line });
    return { head, starts };
  }
  // what the name at pos in a cell is (hover)
  async function describeIn(cell, text, pos) {
    const { head } = asScript(cell);
    return (await opts.hover?.(head + text, head.length + pos)) || null;
  }
  // Ctrl/Cmd + click, F3: a name defined in a cell above opens there; a library's or a project file's opens
  async function gotoIn(cell, pos) {
    const v = views.get(cell);
    const text = v?.editor?.getValue();
    if (text == null || !opts.goto) return;
    const { head, starts } = asScript(cell);
    const found = await opts.goto(head + text, head.length + pos).catch(() => null);
    const target = found?.find((g) => g.path);
    if (!target) {
      const line = v.editor.view.state.doc.lineAt(pos), at = pos - line.from;
      const name = (/[\w\u00a1-\uffff]*$/.exec(line.text.slice(0, at))?.[0] || "") + (/^[\w\u00a1-\uffff]*/.exec(line.text.slice(at))?.[0] || "");
      if (name) opts.toast?.(t("def_not_found", { name }), true);
      return;
    }
    if (target.path === opts.pyRoot + "/" + opts.ownPath) {
      const at = starts.filter((s) => s.line <= target.line).pop();
      if (at) showLine(at.cell, target.line - at.line + 1);
      return;
    }
    opts.openTarget?.(target);
  }
  function showLine(cell, lineNo) {
    const v = views.get(cell);
    if (!v?.editor) return;
    setActive(cell);
    const doc = v.editor.view.state.doc, ln = doc.line(Math.max(1, Math.min(lineNo, doc.lines)));
    v.editor.view.dispatch({ selection: { anchor: ln.from, head: ln.to }, scrollIntoView: true });
    v.root.scrollIntoView({ block: "center" });
    v.editor.focus();
  }
  // a Markdown cell: shown as text, or edited
  function render(cell) {
    const v = views.get(cell);
    if (cell.type !== "markdown" || !v) return;
    if (!cell.source.trim()) return;      // an empty one stays in its editor
    v.editing = false;
    v.editor?.view.destroy(); v.editor = null;
    v.input.replaceChildren(markdown(cell.source, cell.attachments));
    v.root.classList.remove("editing");
  }
  function edit(cell) {
    const v = views.get(cell);
    if (!v || v.editing) return;
    v.editing = true;
    v.input.replaceChildren();
    v.editor = makeEditorIn(cell, v.input);
    v.root.classList.add("editing");
    v.editor.focus();
  }
  function renderOutputs(cell) {
    const v = views.get(cell);
    if (!v) return;
    v.nodes = cell.outputs.map(outputNode);
    v.outputs.replaceChildren(...v.nodes.filter(Boolean));
    v.outputs.hidden = !cell.outputs.length && !v.stdin;
  }
  function cellView(cell) {
    const prompt = el("span", { class: "nb-prompt", text: promptText(cell) });
    const input = el("div", { class: "nb-input" });
    const outputs = el("div", { class: "nb-outputs", "aria-live": "polite" });
    const tools = el("div", { class: "nb-tools" },
      cell.type === "code" ? btn("run", null, t("nb_cell_run_t"), () => runCell(cell)) : null,
      btn("up", null, t("nb_move_up"), () => move(cell, -1)),
      btn("down", null, t("nb_move_down"), () => move(cell, 1)),
      btn(null, cell.type === "code" ? "M" : "{ }", cell.type === "code" ? t("nb_to_md") : t("nb_to_code"), () => convert(cell)),
      btn("trash", null, t("nb_delete"), () => remove(cell)));
    const root = el("div", { class: `nb-cell ${cell.type}`, tabindex: "-1", "data-id": cell.id },
      el("div", { class: "nb-gutter" }, prompt), el("div", { class: "nb-main" }, input, outputs), tools);
    root.addEventListener("focusin", () => setActive(cell));
    root.addEventListener("mousedown", () => setActive(cell));
    const v = { root, prompt, input, outputs, editor: null, editing: false, nodes: [], stdin: null };
    views.set(cell, v);
    if (cell.type === "markdown") {
      // double click (or Enter on the cell) to edit; Shift+Enter or Esc shows it again
      root.addEventListener("dblclick", (e) => { if (!e.target.closest("a, .nb-tools")) edit(cell); });
      root.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === root) { e.preventDefault(); edit(cell); } });
    }
    if (cell.type === "markdown" && cell.source.trim()) input.append(markdown(cell.source, cell.attachments));
    else {
      if (cell.type === "markdown") { v.editing = true; root.classList.add("editing"); }
      v.editor = makeEditorIn(cell, input);
    }
    renderOutputs(cell);
    return root;
  }
  function renderAll() {
    for (const v of views.values()) v.editor?.view.destroy();
    views.clear();
    list.replaceChildren(...nb.cells.map(cellView));
    if (!active || !nb.cells.includes(active)) active = nb.cells[0] || null;
    if (active) views.get(active).root.classList.add("active");
  }

  // ---------- editing the list ----------
  function insertAfter(cell, type, source = "") {
    const c = { id: newId(), type, source, outputs: [], count: null, metadata: {} };
    const i = cell ? index(cell) + 1 : nb.cells.length;
    nb.cells.splice(i, 0, c);
    const root = cellView(c);
    list.insertBefore(root, list.children[i] || null);
    setActive(c, true);
    changed();
    return c;
  }
  function move(cell, d) {
    const i = index(cell), j = i + d;
    if (j < 0 || j >= nb.cells.length) return;
    nb.cells.splice(i, 1); nb.cells.splice(j, 0, cell);
    const root = views.get(cell).root;
    list.insertBefore(root, d < 0 ? list.children[j] : list.children[j + 1] || null);
    setActive(cell, true);
    changed();
  }
  function convert(cell) {
    const i = index(cell);
    const v = views.get(cell);
    v.editor?.view.destroy();
    cell.type = cell.type === "code" ? "markdown" : "code";
    cell.outputs = []; cell.count = null;
    views.delete(cell);
    const root = cellView(cell);
    list.replaceChild(root, list.children[i]);
    setActive(cell, true);
    changed();
  }
  function remove(cell) {
    const i = index(cell);
    if (i < 0) return;
    if (cell.running) return;
    views.get(cell)?.editor?.view.destroy();
    views.get(cell)?.root.remove();
    views.delete(cell);
    nb.cells.splice(i, 1);
    if (!nb.cells.length) insertAfter(null, "code");
    setActive(nb.cells[Math.min(i, nb.cells.length - 1)], true);
    changed();
    // a deleted cell can be brought back for a while
    undoBox?.remove();
    const back = btn(null, t("nb_undo_delete"), "", () => {
      nb.cells.splice(Math.min(i, nb.cells.length), 0, cell);
      const root = cellView(cell);
      list.insertBefore(root, list.children[Math.min(i, nb.cells.length - 1)] || null);
      setActive(cell, true); changed(); undoBox?.remove(); undoBox = null;
    }, "nb-undo");
    undoBox = back;
    bar.insertBefore(back, status);
    setTimeout(() => { if (undoBox === back) { back.remove(); undoBox = null; } }, 10000);
  }
  function clearAll() {
    for (const c of nb.cells) if (c.type === "code" && !c.running) { c.outputs = []; c.count = null; renderOutputs(c); views.get(c).prompt.textContent = promptText(c); }
    changed();
  }

  // ---------- running ----------
  function note(cell, text, bad = false) { addOutput(cell, { _note: true, text, bad }); }
  // an output as it comes: streams run on in their last block, display updates replace theirs
  function addOutput(cell, o) {
    const v = views.get(cell);
    if (cell.clearNext && o.output_type !== "clear_output") { cell.clearNext = false; cell.outputs = []; renderOutputs(cell); }
    if (o.output_type === "clear_output") { if (o.wait) cell.clearNext = true; else { cell.outputs = cell.outputs.filter(x => x._note); renderOutputs(cell); } return; }
    if (o.output_type === "update_display_data") {
      const id = o.transient?.display_id;
      for (const c of nb.cells) {
        const j = c.outputs.findIndex(x => x.transient?.display_id === id);
        if (j >= 0) { c.outputs[j] = { ...c.outputs[j], data: o.data, metadata: o.metadata }; renderOutputs(c); }
      }
      changed();
      return;
    }
    const last = cell.outputs[cell.outputs.length - 1];
    if (o.output_type === "stream" && last?.output_type === "stream" && last.name === o.name) {
      last.text += o.text;
      const node = v?.nodes[v.nodes.length - 1];
      if (node) node.replaceChildren(ansi(overstrike(last.text)));
    } else {
      cell.outputs.push(o);
      const node = outputNode(o);
      if (v) { v.nodes.push(node); if (node) v.outputs.append(node); v.outputs.hidden = false; }
    }
    changed();
  }
  // the cell waits for a line of input: a box under its outputs (Enter sends it, Ctrl+D ends the input)
  function askInput(cell) {
    const v = views.get(cell);
    if (!v) return;
    const box = el("input", { class: "nb-stdin-box", "aria-label": t("nb_input"), placeholder: t("nb_input"), autocomplete: "off", spellcheck: "false" });
    const wrap = el("div", { class: "nb-stdin" }, box);
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const text = box.value + "\n";
        wrap.remove(); v.stdin = null;
        addOutput(cell, { output_type: "stream", name: "stdout", text });
        k?.input(text);
      } else if ((e.key === "d" || e.key === "D") && e.ctrlKey) { e.preventDefault(); wrap.remove(); v.stdin = null; k?.endInput(); }
    });
    v.stdin = wrap;
    v.outputs.hidden = false;
    v.outputs.append(wrap);
    box.focus();
  }
  function runCell(cell, { advance = false, stopOnError = false } = {}) {
    let done = Promise.resolve({ status: "ok" });
    if (cell.type === "markdown") render(cell);
    else if (cell.type === "code" && !cell.running) {
      const kk = kernel();
      const v = views.get(cell);
      cell.running = true;
      v.prompt.textContent = promptText(cell);
      v.root.classList.add("queued");
      done = kk.exec(cell.source, {
        cellId: cell.id, files: () => opts.getFiles?.(), stopOnError,
        onStart: () => { cell.outputs = []; cell.clearNext = false; renderOutputs(cell); v.root.classList.remove("queued"); v.root.classList.add("running"); },
        onOutput: (o) => addOutput(cell, o),
        onInput: () => askInput(cell),
        onPackages: (names) => note(cell, t("py_loading", { names: names.join(", ") })),
        onPackagesFailed: (f) => note(cell, (f.offline || !navigator.onLine) ? t("py_pkg_offline", { names: f.names.join(", ") }) : t("py_pkg_failed", { names: f.names.join(", "), msg: f.message }), true),
      }).then((r) => {
        cell.running = false;
        v.root.classList.remove("queued", "running");
        v.stdin?.remove(); v.stdin = null;
        if (r.status === "ok" || r.status === "error") cell.count = r.count;
        if (r.status === "dead" && r.message !== "shut down") note(cell, t("nb_died", { msg: r.message || "" }), true);
        if (r.missing) note(cell, t("py_missing", { name: r.missing }));
        v.prompt.textContent = promptText(cell);
        changed();
        return r;
      });
    }
    if (advance) {
      const i = index(cell);
      if (i === nb.cells.length - 1) insertAfter(cell, "code");
      else enter(nb.cells[i + 1], "start");
    }
    return done;
  }
  function runActive({ advance = false } = {}) { if (active) runCell(active, { advance }); }
  // every cell in order; a cell that fails stops the ones after it (as Jupyter does)
  async function runAll() {
    for (const c of nb.cells) if (c.type === "markdown") render(c);
    // the kernel drops the cells after one that fails (stopOnError), before it sends the next
    await Promise.all(nb.cells.filter(c => c.type === "code" && c.source.trim()).map(c => runCell(c, { stopOnError: true })));
  }
  function interrupt() { k?.interrupt(); }
  function restart(all) {
    if (k) { k.shutdown(); k = null; }
    for (const c of nb.cells) if (c.running) { c.running = false; views.get(c)?.root.classList.remove("queued", "running"); }
    kernel();
    if (all) runAll();
  }

  renderAll();
  return {
    getValue: () => { if (saveTimer) save(); return lastText; },
    focus: () => { if (active) setActive(active, true); },
    // the file changed elsewhere (the terminal, another tab): read again, the kernel stays
    replaceAll(text) {
      if (text === lastText) return;
      const next = parse(text);
      if (!next) return;
      nb = next; lastText = text;
      renderAll();
    },
    goto(line) { const c = nb.cells[Math.max(0, Math.min(nb.cells.length - 1, line - 1))]; if (c) setActive(c, true); },
    setIndent(i) { indent = i; for (const v of views.values()) v.editor?.setIndent(i); },
    refresh() { for (const v of views.values()) v.editor?.view.requestMeasure(); },
    runActive, runAll, interrupt,
    flush: () => { if (saveTimer) save(); },
    park() {
      if (!k || k.dead || !opts.kernelKey) return;
      hooks.status = hooks.files = null;
      parked.set(opts.kernelKey, { k, hooks, last });
      k = null;
    },
    destroy() {
      if (saveTimer) save();
      removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      k?.shutdown();
      for (const v of views.values()) v.editor?.view.destroy();
      pane.remove();
    },
  };
}
