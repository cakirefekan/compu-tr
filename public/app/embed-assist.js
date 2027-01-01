// The IDE's help while writing, for the embedded editors (embed.js, embed-term.js): the compiler's
// check in the background (error marks a moment after each edit, as in the IDE's runCheck), go to
// definition (Ctrl/Cmd + click, F3 or F12) within the embed's own files, and for Python jedi's
// completion and what a name is on hover.
// Nothing heavy loads with the page: Python (Pyodide) and the compilers start with the reader's
// first edit, run or go to definition (warm()); until then a check waits and a hover shows nothing.
// Hidden files are read (an import, a header, a class the code uses) but never opened.
//   makeAssist({ui, files, hidden, release, active, open}) -> {complete, hover, edited(path), warm(),
//     shown(path, ed), goto(path, pos), attach(box, view)}
//   files(): {path: text}, every file, the hidden ones too; hidden(): Set of paths; release(): Java's;
//   active(): the file in the editor; open(path, line): show that file at that line.
import * as P from "/app/project.js";
import { makeT as engineT } from "/runtime/i18n.js";

const langOf = (path) => (/\.java$/i.test(path) ? "java" : /\.c$/i.test(path) ? "c" : /\.py$/i.test(path) ? "py" : null);
const pySources = (files) => Object.fromEntries(Object.entries(files).filter(([p, x]) => /\.py$/i.test(p) && typeof x === "string"));

export function makeAssist({ ui, files, hidden, release, active, open }) {
  let hot = false;                  // Python and the compiler may load
  let ed = null, edPath = null;     // the editor and the file it shows
  let lessonSymbols = null;         // domain glossary sent from learn.compu.tr
  const diags = new Map();          // path -> the compiler's marks
  const py = () => import("/runtime/py-engine.js");
  const opts = () => (release() ? { release: release() } : undefined);

  function symbolHover(text, pos) {
    if (!lessonSymbols || typeof text !== "string" || pos == null) return null;
    if (!/\.py$/i.test(active() || "")) return null;
    const keys = Object.keys(lessonSymbols);
    if (!keys.length) return null;
    // 1. Compound keys first (e.g. w['lru'], hist['lru'], queue[0], cache.popitem(last=False))
    const lo = Math.max(0, pos - 32), hi = Math.min(text.length, pos + 32);
    const slice = text.slice(lo, hi);
    const normSlice = slice.replace(/"/g, "'");
    let bestKey = "", bestEntry = null;
    for (const k of keys) {
      if (!/[.\[(]/.test(k)) continue;
      const nk = k.replace(/"/g, "'");
      let idx = 0;
      while ((idx = normSlice.indexOf(nk, idx)) >= 0) {
        const start = lo + idx, end = start + nk.length;
        if (pos >= start && pos <= end && nk.length > bestKey.length) {
          bestKey = nk;
          bestEntry = lessonSymbols[k];
        }
        idx += 1;
      }
    }
    if (bestEntry && bestEntry.def) {
      return `${bestEntry.title || bestKey}\n\n${bestEntry.def}`;
    }
    // 2. Plain identifier at pos
    let a = pos, b = pos;
    const isId = (ch) => /[A-Za-z0-9_]/.test(ch);
    if (a < text.length && !isId(text[a]) && a > 0 && isId(text[a - 1])) a--;
    if (a < text.length && isId(text[a])) {
      while (a > 0 && isId(text[a - 1])) a--;
      while (b < text.length && isId(text[b])) b++;
      const word = text.slice(a, b);
      const entry = Object.prototype.hasOwnProperty.call(lessonSymbols, word) ? lessonSymbols[word] : null;
      if (entry && entry.def) {
        return `${entry.title || word}\n\n${entry.def}`;
      }
    }
    return null;
  }

  // ---------- the compiler's check ----------
  let timer = 0;
  function schedule(path, ms = 900) {
    clearTimeout(timer);
    if (!hot || !path || !langOf(path) || /module-info\.java$/.test(path)) return;
    timer = setTimeout(() => run(path), ms);
  }
  async function run(path) {
    const all = files(), text = all[path];
    if (typeof text !== "string") return;
    let list;
    try { list = await P.check(langOf(path), { ...all }, path, engineT(ui), opts()); } catch { return; }
    if (files()[path] !== text) return;      // changed since: the next check will say
    diags.set(path, list || []);
    if (edPath === path) ed?.setCompilerDiagnostics(list || []);
  }

  // ---------- Python: jedi ----------
  const ask = (fn) => async (text, pos) => {
    const path = active();
    if (!hot || !path || !/\.py$/i.test(path)) return null;
    const M = await py();
    return M[fn]({ text, pos, path, files: pySources(files()) });
  };

  // ---------- go to definition ----------
  async function goto(path, pos) {
    const all = files(), code = all[path];
    if (typeof code !== "string" || pos == null) return;
    warm();
    const hide = hidden();
    const shown = Object.fromEntries(Object.entries(all).filter(([p]) => !hide.has(p)));
    const N = await import("/app/navigate.js");
    let r = null;
    if (/\.py$/i.test(path)) {
      const M = await py();
      const found = await M.goto({ text: code, pos, path, files: pySources(all) }).catch(() => null);
      const own = M.PROJECT_ROOT + "/";
      for (const g of found || []) {
        if (!g.path?.startsWith(own)) continue;
        const rel = g.path.slice(own.length);
        if (rel in shown) { open(rel, g.line); return; }
      }
      if (found?.some(g => g.path)) return;    // a library's or a hidden file's: nothing to open here
      const { resolvePy } = await import("/app/python.js");
      r = resolvePy(shown, path, pos);
    } else if (/\.java$/i.test(path)) {
      let lib = null;
      try { lib = await (await import("/app/javalib.js")).library(release() || 25); } catch { lib = null; }
      try { r = N.resolveJava(shown, path, pos, lib); } catch { r = null; }
    } else if (/\.[ch]$/i.test(path)) {
      // every file, so that a function of a hidden one is not taken for the library's; a hidden
      // file is not opened: its declaration in a file in view (a header's prototype), if there is one
      try { r = N.resolveC(all, path, pos); } catch { r = null; }
      if (r?.kind === "source" && !(r.path in shown)) {
        const w = N.identifierAt(code, pos);
        // a line that starts with its type: "int add(int a, int b);" (not a call: "x = add(1, 2);")
        const proto = w && new RegExp(String.raw`^[ \t]*(?!return\b)(?:[A-Za-z_]\w*[ \t*]+)+${w.name}[ \t]*\([^\n;{]*\)[ \t]*;`, "m");
        r = null;
        // the headers first
        for (const [p, text] of Object.entries(shown).sort(([a], [b]) => /\.h$/i.test(b) - /\.h$/i.test(a))) {
          const m = proto && /\.[ch]$/i.test(p) ? proto.exec(text) : null;
          if (m) { r = { kind: "source", path: p, line: text.slice(0, m.index).split("\n").length }; break; }
        }
      }
    }
    if (r?.kind === "source" && r.path in shown) open(r.path, r.line);
    else if (r?.kind === "cdoc") window.open(`https://en.cppreference.com/mwiki/index.php?search=${encodeURIComponent(r.name)}`, "_blank", "noopener");
  }
  // Ctrl/Cmd + click in the editor (before CodeMirror, which would add a cursor), F3 / F12 at the cursor
  function attach(box, view) {
    const mod = (e) => (/Mac|iP(hone|ad)/.test(navigator.platform) ? e.metaKey : e.ctrlKey);
    box.addEventListener("mousedown", (e) => {
      const v = view();
      if (!v || !mod(e) || e.button !== 0 || e.shiftKey || e.altKey || !(e.target instanceof Element) || !e.target.closest(".cm-content")) return;
      const pos = v.posAtCoords({ x: e.clientX, y: e.clientY });
      if (pos == null) return;
      e.preventDefault(); e.stopPropagation();
      goto(active(), pos);
    }, true);
    box.addEventListener("keydown", (e) => {
      const v = view();
      if (!v || (e.key !== "F3" && e.key !== "F12") || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); e.stopPropagation();
      goto(active(), v.state.selection.main.head);
    }, true);
    // the pointer says a name can be followed while Ctrl/Cmd is held
    const linking = (on) => box.classList.toggle("linking", on);
    addEventListener("keydown", (e) => { if (e.key === "Meta" || e.key === "Control") linking(true); });
    addEventListener("keyup", (e) => { if (e.key === "Meta" || e.key === "Control") linking(false); });
    addEventListener("blur", () => linking(false));
  }

  function warm() {
    if (hot) return;
    hot = true;
    schedule(active(), 200);
  }
  const askDescribe = ask("describe");
  return {
    complete: ask("complete"),
    hover: async (text, pos) => symbolHover(text, pos) || askDescribe(text, pos),
    setSymbols(map) { lessonSymbols = map && typeof map === "object" ? map : null; },
    // the reader changed the file: Python and the compiler may load now, and it is checked again
    edited(path) { warm(); schedule(path); },
    warm,
    // the editor shows this file now (setValue clears the marks): its marks, or a check
    shown(path, editor) {
      ed = editor; edPath = path;
      if (diags.has(path)) editor.setCompilerDiagnostics(diags.get(path));
      else schedule(path, 200);
    },
    // a file changed outside the editor (a command, the files carried in, Reset): its marks are old
    forget() { diags.clear(); ed?.setCompilerDiagnostics([]); schedule(edPath, 300); },
    goto, attach,
  };
}
