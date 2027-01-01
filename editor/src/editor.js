// Code editor for the practice checker: CodeMirror 6 with Java/C/SQL highlighting, syntax-error marks
// from the parser while typing, compiler errors pushed in by the page, IDE-like completion
// (completions.js), search, and Esc-then-Tab to leave the editor. Built into vendor/editor/editor.js
// (see ../README.md).
import { EditorState, Compartment, Prec } from "@codemirror/state";
import { EditorView, hoverTooltip, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, highlightSpecialChars, rectangularSelection } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { indentOnInput, bracketMatching, foldGutter, foldKeymap, syntaxHighlighting, syntaxTree, ensureSyntaxTree, indentUnit, language } from "@codemirror/language";
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { searchKeymap, highlightSelectionMatches } from "@codemirror/search";
import { lintGutter, lintKeymap, setDiagnostics } from "@codemirror/lint";
import { classHighlighter, highlightCode } from "@lezer/highlight";
import { java } from "@codemirror/lang-java";
import { cpp } from "@codemirror/lang-cpp";
import { sql, SQLite, keywordCompletionSource, schemaCompletionSource } from "@codemirror/lang-sql";

import { codeCompletion } from "./completions.js";
import { explainTooltips } from "./explain.js";

// SQL (SQLite): completion of its keywords, and of the tables and columns the project's .sql files
// create (CREATE TABLE / CREATE VIEW, read again on each request, so a table just written is offered)
const sqlKeywords = keywordCompletionSource(SQLite, true);
function sqlSchema(files) {
  const schema = {};
  for (const [path, text] of Object.entries(files || {})) {
    if (!/\.sql$/i.test(path) || typeof text !== "string") continue;
    const code = text.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, " ");
    for (const m of code.matchAll(/\bcreate\s+(?:temp(?:orary)?\s+)?(table|view)\s+(?:if\s+not\s+exists\s+)?["`\[]?(\w+)["`\]]?\s*(\(|as\b)/gi)) {
      const cols = [];
      if (m[3] === "(") {
        // the columns: the first word of each part at the top level of the brackets (not constraints)
        let depth = 0, part = "";
        const parts = [];
        for (const ch of code.slice(m.index + m[0].length)) {
          if (ch === "(") depth++;
          else if (ch === ")") { if (!depth) { parts.push(part); break; } depth--; }
          else if (ch === "," && !depth) { parts.push(part); part = ""; continue; }
          part += ch;
        }
        for (const x of parts) {
          const w = /^\s*["`\[]?(\w+)/.exec(x);
          if (w && !/^(primary|foreign|unique|check|constraint)$/i.test(w[1])) cols.push(w[1]);
        }
      }
      schema[m[2]] = cols;
    }
  }
  return schema;
}
function sqlCompletion(getFiles) {
  return (ctx) => {
    const fromSchema = schemaCompletionSource({ dialect: SQLite, schema: sqlSchema(getFiles?.()), upperCaseKeywords: true })(ctx);
    const words = sqlKeywords(ctx);
    if (!fromSchema) return words;
    if (!words) return fromSchema;
    return { ...fromSchema, options: [...fromSchema.options, ...words.options.filter(o => !fromSchema.options.some(s => s.label === o.label))] };
  };
}

// Parser error nodes -> "syntax error" marks (only the first few, so a half-typed line is quiet).
function syntaxDiagnostics(state, label, source, tree = syntaxTree(state)) {
  const out = [];
  tree.iterate({
    enter(n) {
      if (!n.type.isError) return;
      const from = Math.max(0, Math.min(n.from, state.doc.length));
      let to = Math.max(from, Math.min(n.to, state.doc.length));
      if (to === from) to = Math.min(from + 1, state.doc.length);
      // one mark, on the first line that goes wrong: the errors after it are mostly the parser's
      // recovery from that one (a missing word marks the next lines too); errors on that line are
      // one mark (one message), spanning them all
      const last = out[0];
      if (last && state.doc.lineAt(last.from).number === state.doc.lineAt(from).number) { last.to = Math.max(last.to, to); return; }
      if (last) return;
      out.push({ from, to, severity: "warning", message: label, source });
    },
  });
  return out;
}

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "13px", backgroundColor: "var(--ed-bg)", color: "var(--ed-fg)" },
  ".cm-scroller": { fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", lineHeight: "1.55" },
  ".cm-content": { caretColor: "var(--ed-fg)" },
  // drawSelection() draws its own cursor (the native caret is hidden): the base theme's is black, unseen
  // on a dark background
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--ed-fg)" },
  ".cm-gutters": { backgroundColor: "var(--ed-bg)", color: "var(--ed-muted)", border: "none" },
  ".cm-activeLine": { backgroundColor: "var(--ed-active)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--ed-active)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "var(--ed-sel) !important" },
  ".cm-tooltip": { backgroundColor: "var(--ed-bg)", color: "var(--ed-fg)", border: "1px solid var(--ed-line)" },
  ".cm-tooltip-lint": { maxWidth: "36rem", whiteSpace: "pre-wrap" },
  ".cm-py-doc": { whiteSpace: "pre-wrap", maxHeight: "18rem", overflowY: "auto", fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", fontSize: "12px", lineHeight: "1.45" },
  ".cm-tooltip.cm-completionInfo": { maxWidth: "44rem" },
  ".cm-tooltip-hover .cm-py-doc": { maxWidth: "44rem", padding: "6px 9px" },
  ".cm-panels": { backgroundColor: "var(--ed-bg)", color: "var(--ed-fg)" },
});

// indent: spaces per level (2, 4, 8...) or "tab" (a tab per level, shown 4 wide); setIndent changes it
const indentExt = (i) => (i === "tab" ? [indentUnit.of("\t"), EditorState.tabSize.of(4)]
  : [indentUnit.of(" ".repeat(Math.max(1, Math.min(8, +i || 4)))), EditorState.tabSize.of(Math.max(1, Math.min(8, +i || 4)))]);
// Python's, and the web's and data files' languages (any project may hold them: a page and its json, a README): colours,
// their own completion (tags and attributes, CSS properties, JavaScript names), folding. Their support is a
// chunk of its own (web-langs.js), loaded when the first such file opens: a Java or C student never loads it.
const WEB_NAMES = ["py", "html", "css", "js", "ts", "json", "md", "xml", "yaml"];
let WEB = null, webLoading = null, pyFallback = null;
const loadWeb = () => (webLoading ||= import("./web-langs.js").then((m) => { WEB = m.WEB; pyFallback = m.pyFallback; return WEB; }));

// Python: completion from Python itself (opts.complete: jedi for a script, the notebook's kernel for a
// cell), asked when a word starts, after a dot, or with Ctrl+Space; while the reader goes on typing the
// same word the list is filtered here. When Python has nothing to give (it loads, or runs a program) the
// names of the file, the built-ins and the keywords (pyFallback).
const PY_TYPES = { module: "namespace", class: "class", function: "function", instance: "variable", statement: "variable",
  param: "variable", keyword: "keyword", property: "property", path: "text", magic: "keyword" };
const PY_WORD = /[\w\u00a1-\uffff]*$/;
function pyDoc(text) {
  const box = document.createElement("div");
  box.className = "cm-py-doc";
  box.textContent = text;
  return box;
}
// Python: what the name under the pointer is (opts.hover: its signature or type, and its documentation)
function pyHover(hover) {
  return hoverTooltip(async (view, pos, side) => {
    const line = view.state.doc.lineAt(pos), text = line.text, at = pos - line.from;
    const word = /[\w\u00a1-\uffff]/;
    let a = at, b = at;
    while (a > 0 && word.test(text[a - 1])) a--;
    while (b < text.length && word.test(text[b])) b++;
    if (a === b || (a === at && side < 0) || (b === at && side > 0) || /^\d/.test(text.slice(a, b))) return null;
    const name = syntaxTree(view.state).resolveInner(line.from + a, 1).name;
    if (name === "Comment" || name === "String" || name === "FormatString") return null;
    let info = null;
    try { info = await hover(view.state.doc.toString(), line.from + a); } catch { info = null; }
    if (!info) return null;
    return { pos: line.from + a, end: line.from + b, above: true, create: () => ({ dom: pyDoc(info) }) };
  }, { hoverTime: 450 });
}
function pyCompletion(complete) {
  return async (ctx) => {
    const word = ctx.matchBefore(PY_WORD);
    const from = word ? word.from : ctx.pos;
    const before = ctx.state.sliceDoc(from - 1, from);
    const node = syntaxTree(ctx.state).resolveInner(ctx.pos, -1).name;
    const quiet = node === "Comment" || node === "String" || node === "FormatString";
    if (!ctx.explicit && (quiet || (from === ctx.pos && before !== "."))) return null;
    // a number's decimal point (1.) is no attribute
    if (!ctx.explicit && from === ctx.pos && /\d/.test(ctx.state.sliceDoc(from - 2, from - 1)) && !/[\w]/.test(ctx.state.sliceDoc(from - 3, from - 2))) return null;
    const fallback = () => (quiet ? null : pyFallback?.(ctx) ?? null);
    let r = null;
    try { r = await complete(ctx.state.doc.toString(), ctx.pos, ctx.explicit); } catch { r = null; }
    if (ctx.aborted) return null;
    if (!r || !r.items.length) return fallback();
    const prefix = ctx.state.sliceDoc(r.start, ctx.pos);
    const options = r.items.map(([label, type, detail], i) => ({
      label, type: PY_TYPES[type] || "variable", detail: detail || undefined,
      boost: label.startsWith("__") ? -2 : label.startsWith("_") ? -1 : 0,
      info: r.doc ? () => r.doc(i).then((text) => (text ? pyDoc(text) : null)) : undefined,
    }));
    // the same list while the word grows; a new one when it shrinks below what was asked for
    return { from: r.start, options, validFor: (text) => text.startsWith(prefix) && /^[\w\u00a1-\uffff]*$/.test(text.slice(prefix.length)) };
  };
}
// the languages whose parse marks syntax errors (HTML and Markdown are forgiving by design: no marks;
// Python: its own compiler marks them)
const MARKS = new Set(["java", "c", "sql", "css", "js", "ts", "json", "xml", "yaml"]);
export const WEB_LANGS = WEB_NAMES;
export function createEditor(parent, opts = {}) {
  const langConf = new Compartment(), indentConf = new Compartment();
  const labels = Object.assign({ syntax: "Syntax error (the code is not complete or a bracket/semicolon is missing here)", syntaxSource: "syntax", compilerSource: "compiler" }, opts.labels || {});
  let compilerDiags = [], syntaxDiags = [], timer = null, silent = false;
  // opts.getFiles(): {fileName: text} of all the lab's files (what the other files declare);
  // opts.libraryUrls: {java, c}: the compilers' class library / headers, read for completion
  // opts.complete(text, pos, explicit) (Python): -> Promise<{start, items: [[label, type, detail]], doc(i)} | null>
  // opts.hover(text, pos) (Python): -> Promise<text | null>: what the name starting at pos is
  // opts.readOnly: shown, not edited (a library's source)
  const langExt = (l) => {
    if (WEB_NAMES.includes(l)) {
      if (WEB && l === "py" && (opts.complete || opts.hover)) return [WEB.py(),
        ...(opts.hover ? [pyHover(opts.hover)] : []),
        autocompletion(opts.complete ? { override: [pyCompletion(opts.complete)], activateOnTyping: true, maxRenderedOptions: 80 } : { activateOnTyping: true, maxRenderedOptions: 80 })];
      if (WEB) return [WEB[l](), autocompletion({ activateOnTyping: true, maxRenderedOptions: 80 })];
      // not loaded yet: plain text now, the language once its chunk is here (if the file still has it)
      loadWeb().then(() => { if (lang === l) { view.dispatch({ effects: langConf.reconfigure(langExt(l)) }); schedule(50); } }, () => { });
      return [];
    }
    if (l === "sql") return [sql({ dialect: SQLite, upperCaseKeywords: true }),
      autocompletion({ override: [sqlCompletion(opts.getFiles)], activateOnTyping: true, maxRenderedOptions: 80 })];
    const kind = l === "c" ? "c" : "java";
    return [kind === "c" ? cpp() : java(),
      // opts.explain ("tr" | "en"): every part of the Java or C code explains itself in a tooltip (for beginners)
      ...(opts.explain ? [explainTooltips(opts.explain, kind)] : []),
      autocompletion({ override: [codeCompletion(kind, opts.getFiles, opts.libraryUrls?.[kind])], activateOnTyping: true, maxRenderedOptions: 80 })];
  };
  let lang = opts.language || "java";

  const push = (view) => {
    const len = view.state.doc.length;
    const clip = (d) => ({ ...d, from: Math.min(d.from, len), to: Math.min(Math.max(d.to, d.from), len) });
    view.dispatch(setDiagnostics(view.state, [...syntaxDiags, ...compilerDiags].map(clip)));
  };
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: opts.doc || "",
      extensions: [
        // opts.gutters === false: no line numbers, folds or lint gutter (a notebook's cells)
        ...(opts.gutters === false ? [] : [lineNumbers(), highlightActiveLineGutter(), foldGutter()]), highlightSpecialChars(), history(), drawSelection(),
        EditorState.allowMultipleSelections.of(true), indentOnInput(), indentConf.of(indentExt(opts.indent ?? 4)),
        syntaxHighlighting(classHighlighter), bracketMatching(), closeBrackets(), rectangularSelection(),
        ...(opts.gutters === false ? [] : [highlightActiveLine()]), highlightSelectionMatches(), ...(opts.gutters === false ? [] : [lintGutter()]),
        // opts.keys: [{key, run}] before every other binding (a notebook cell's Shift-Enter)
        ...(opts.keys ? [Prec.highest(keymap.of(opts.keys))] : []),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap, ...completionKeymap, ...lintKeymap, indentWithTab,
          ...(opts.onFormat ? [{ key: "Shift-Alt-f", run: () => { opts.onFormat(); return true; } }] : [])]),
        langConf.of(langExt(lang)), theme,
        ...(opts.readOnly ? [EditorState.readOnly.of(true)] : []),
        EditorView.contentAttributes.of({ "aria-label": opts.ariaLabel || "Code editor", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
        EditorView.updateListener.of((u) => {
          if (!u.docChanged) return;
          compilerDiags = [];           // they describe the old text
          clearTimeout(timer);
          schedule(700);
          if (!silent && opts.onChange) opts.onChange(u.state.doc.toString());
        }),
      ],
    }),
  });

  // the syntax marks come from the whole text's parse: when the page is busy the parser stops part
  // of the way and goes on later, and a tree cut short would mark correct code
  // marks only from a fresh parse: the incremental tree (kept between edits) can carry errors of the
  // text before an edit; a fresh parse of a student's file takes a few milliseconds
  function check() {
    if (!MARKS.has(lang)) { syntaxDiags = []; push(view); return; }
    const state = view.state;
    let tree = ensureSyntaxTree(state, state.doc.length, 150);
    if (!tree) { schedule(300); return; }
    if (hasError(tree)) { const lang = state.facet(language); if (lang) tree = lang.parser.parse(state.doc.toString()); }
    syntaxDiags = syntaxDiagnostics(state, labels.syntax, labels.syntaxSource, tree);
    push(view);
  }
  const hasError = (tree) => { let found = false; tree.iterate({ enter: (n) => { if (found) return false; if (n.type.isError) found = true; } }); return found; };
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(check, ms); }
  schedule(400);                       // the text it opens with is checked too
  return {
    view,
    getValue: () => view.state.doc.toString(),
    setIndent(i) { view.dispatch({ effects: indentConf.reconfigure(indentExt(i)) }); },
    // replace the whole text (switching files); does not call onChange and starts a fresh undo history
    setValue(text, language) {
      silent = true;
      compilerDiags = []; syntaxDiags = [];
      if (language && language !== lang) { lang = language; view.dispatch({ effects: langConf.reconfigure(langExt(lang)) }); }
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
      silent = false;
      push(view);
    },
    // replace the text as one undoable edit (formatting); calls onChange
    replaceAll(text) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    },
    // [{line (1-based), message, severity: "error"|"warning"}]
    setCompilerDiagnostics(list) {
      const doc = view.state.doc;
      compilerDiags = (list || []).filter(d => d.line >= 1 && d.line <= doc.lines).map(d => {
        const ln = doc.line(d.line);
        const lead = ln.text.length - ln.text.trimStart().length;
        return { from: ln.from + lead, to: ln.to > ln.from + lead ? ln.to : ln.from + lead, severity: d.severity || "error", message: d.message, source: labels.compilerSource };
      });
      push(view);
    },
    focus: () => view.focus(),
    errorCount: () => syntaxDiags.length + compilerDiags.filter(d => d.severity === "error").length,
  };
}

// Static colouring of code shown in lab sheets: every <pre> (and code-like inline <code>) that
// looks like Java/C source gets the same tok-* classes as the editor. Console sessions, program
// output and ASCII pictures are left alone.
const CODE_HINT = /[;{}]|\b(?:public|private|class|interface|static|void|int|double|char|boolean|String|return|new|struct|#include|#define|const|long|float|throws|extends|implements)\b/;
const SIGNATURE = /^[\w<>\[\],.\s*&]+\s+\**\w+\s*\([^)]*\)\s*(?:throws\s+[\w.,\s]+)?;?$/;
function looksLikeCode(text) {
  const lines = text.split("\n").filter(l => l.trim());
  if (!lines.length) return false;
  const codey = lines.filter(l => CODE_HINT.test(l) || /^\s*(?:\/\/|\/\*|\*)/.test(l)).length;
  const prompts = lines.filter(l => /^\s*(?:>|\$|Image \d|OK\b|Bye\b)/.test(l)).length;
  return codey / lines.length >= 0.5 && prompts < lines.length / 3;
}
function paint(el, text, parser) {
  const tree = parser.parse(text);
  const frag = document.createDocumentFragment();
  highlightCode(text, tree, classHighlighter,
    (t, cls) => { if (cls) { const s = document.createElement("span"); s.className = cls; s.textContent = t; frag.appendChild(s); } else frag.appendChild(document.createTextNode(t)); },
    () => frag.appendChild(document.createTextNode("\n")));
  el.textContent = "";
  el.appendChild(frag);
  el.classList.add("tok-painted");
}
export function highlightIn(root, language) {
  if (!root) return 0;
  const parser = (WEB?.[language] ? WEB[language]() : language === "c" ? cpp() : language === "sql" ? sql({ dialect: SQLite }) : java()).language.parser;
  let n = 0;
  for (const pre of root.querySelectorAll("pre")) {
    const el = pre.querySelector(":scope > code") || pre;
    if (el.classList.contains("tok-painted") || el.querySelector("b, i, strong, em, a, span")) continue;
    const text = el.textContent;
    if (!looksLikeCode(text)) continue;
    paint(el, text, parser); n++;
  }
  for (const code of root.querySelectorAll("code")) {
    if (code.closest("pre") || code.classList.contains("tok-painted") || code.children.length) continue;
    const text = code.textContent.trim();
    if (text.length < 8 || !(SIGNATURE.test(text) || /^(?:public|private|static|struct|#include|#define)\b/.test(text))) continue;
    paint(code, code.textContent, parser); n++;
  }
  return n;
}
