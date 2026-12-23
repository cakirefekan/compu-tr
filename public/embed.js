/*! compu.tr embed: turns code on a page into compu.tr editors that run it.
 *  <script src="https://compu.tr/embed.js" async></script>
 *  <pre class="computr" data-lang="java"><code>public class Main { ... }</code></pre>
 *  Several files: <div class="computr" data-lang="java"><pre data-file="Main.java">...</pre><pre data-file="Point.java">...</pre></div>
 *  Options (data-*): lang (java | c), file (a file's name), height (px), theme (light | dark),
 *  ui (tr | en; else the page's lang), release (Java 8 | 11 | 17 | 21 | 25), title (project name).
 *  <pre data-file="..." data-hidden>: a file that is compiled and run but has no tab (a helper class,
 *  a test's main), so that the reader works only on the files in view. data-hidden-pack="..." on
 *  the block: such files packed (compu.tr/yerlestir/ makes it), so that the page shows no code for them.
 *  In a terminal, data-access="wc grep" on a hidden file: those commands may read it, nothing else.
 *  data-ai="true" on a terminal block: the computrai command (small language models in the browser)
 *  works there; it is off by default (an exercise page is not a place for an answer machine).
 *  A terminal over the files instead (a shell, coreutils, sed / awk / grep / find, gcc):
 *  <div class="computr" data-mode="terminal" data-cmd="sort notlar.txt | uniq -c"><pre data-file="notlar.txt">...</pre></div>
 *  (data-cmd: a command written at the prompt, not run; a terminal with no files is fine too).
 *  With code among the files (.c, .h, .sh, .java) an editor stands above the terminal and Run types
 *  "gcc ... -o prog && ./prog" (or "sh script.sh") into it; data-run: another command for Run,
 *  data-editor="false": no editor.
 *  data-program="knock=/apps/knock.wasm image=apps/image.wasm" on a terminal block: compiled programs
 *  put in its folder (./knock runs one), so that a page can give a finished program without its
 *  source. This script fetches each address itself (one on the page's own site needs no CORS); a Java
 *  program is built with compu.tr's TeaVM, a C one with its xcc (scripts/build-app.mjs makes both).
 *  They have no tab, are not in share links and come back with Reset.
 *  An exercise: data-task="..." (the task's text) and, among the <pre>s, data-step="label" (a button
 *  that runs the command in it), data-expect (the output a command should print) or
 *  data-expect-file="name" (what that file should hold). The page gets computr:check {ok: true}
 *  through the "computr:check" event on the block when it is right.
 *  The code stays in the page (readable without JavaScript, by search engines and screen readers);
 *  the editor is a frame of compu.tr placed before it. For code added later: window.computr.scan().
 *  Source and license (Apache-2.0): https://github.com/cakirefekan/compu-tr */
(function () {
  "use strict";
  if (window.computr && window.computr.scan) return;
  var script = document.currentScript;
  var ORIGIN = script && script.src ? new URL(script.src).origin : "https://compu.tr";
  var CONSOLE_PX = 220, LINE_PX = 19.5, BAR_PX = 35, TERM_PX = 340, CODE_TERM_PX = 230;
  var frames = {}, count = 0;

  function langOf(el) {
    var l = (el.getAttribute("data-lang") || "").toLowerCase();
    if (l === "c" || l === "java") return l;
    var code = el.querySelector("code");
    return /\blang(?:uage)?-c\b/.test(el.className + " " + (code ? code.className : "")) ? "c" : "java";
  }
  function codeOf(el) {
    var text = (el.querySelector("code") || el).textContent;
    return text.replace(/^\r?\n/, "").replace(/\s+$/, "") + "\n";
  }
  function nameFor(lang, code, taken) {
    var name;
    if (lang === "c") name = "main.c";
    else {
      var m = /\bpublic\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code)
        || /\b(?:class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/.exec(code);
      name = (m ? m[1] : "Main") + ".java";
    }
    for (var i = 2; taken[name]; i++) name = name.replace(/(\d*)(\.\w+)$/, i + "$2");
    return name;
  }
  var isTerminal = function (el) { return (el.getAttribute("data-mode") || "").toLowerCase() === "terminal"; };
  // a terminal's file with no data-file: dosya.txt, dosya2.txt, ...
  function textName(taken) {
    var name = "dosya.txt";
    for (var i = 2; taken[name]; i++) name = "dosya" + i + ".txt";
    return name;
  }
  function collect(el) {
    var term = isTerminal(el), lang = term && !el.getAttribute("data-lang") ? "" : langOf(el), files = {}, first = null;   // a terminal's: from its files
    var parts = el.tagName === "PRE" ? [el] : el.querySelectorAll("pre");
    if (!parts.length) parts = term ? [] : [el];
    var steps = [], expect = null, expectFile = null, hidden = [], access = {};
    for (var i = 0; i < parts.length; i++) {
      var code = codeOf(parts[i]);
      // an exercise's parts are not files: a step (a command for a button), the expected output or file
      if (term && parts[i].hasAttribute("data-step")) { steps.push({ label: parts[i].getAttribute("data-step"), cmd: code.replace(/\s+$/, "") }); continue; }
      if (term && parts[i].hasAttribute("data-expect")) { expect = code; continue; }
      if (term && parts[i].getAttribute("data-expect-file")) { expectFile = { name: parts[i].getAttribute("data-expect-file"), text: code }; continue; }
      var name = parts[i].getAttribute("data-file") || (parts[i] === el && el.getAttribute("data-file")) || (term ? textName(files) : nameFor(lang, code, files));
      if (parts[i] !== el && (parts[i].hasAttribute("data-hidden") || parts[i].getAttribute("data-access"))) hidden.push(name);
      if (term && parts[i].getAttribute("data-access")) access[name] = parts[i].getAttribute("data-access").split(/[\s,]+/).filter(Boolean);
      files[name] = code;
      if (!first && hidden.indexOf(name) < 0) first = name;
    }
    var p = { name: el.getAttribute("data-title") || document.title || "", lang: lang, files: files, active: first, release: Number(el.getAttribute("data-release")) || null, hidden: hidden };
    if (el.getAttribute("data-hidden-pack")) p.hiddenPack = el.getAttribute("data-hidden-pack");
    if (term) {
      p.cmd = el.getAttribute("data-cmd") || "";
      p.run = el.getAttribute("data-run") || "";
      p.editor = el.getAttribute("data-editor") !== "false";
      p.access = access;
      p.ai = el.getAttribute("data-ai") === "true";
      p.programs = programsOf(el.getAttribute("data-program") || "");
      p.task = el.getAttribute("data-task") || "";
      p.steps = steps;
      if (expect !== null) p.expect = expect;
      if (expectFile) p.expectFile = expectFile;
    }
    return p;
  }
  // data-program="name=url name2=url2": [{name, url}] (at most 8)
  function programsOf(text) {
    var out = [], parts = text.split(/\s+/);
    for (var i = 0; i < parts.length && out.length < 8; i++) {
      var eq = parts[i].indexOf("=");
      if (eq > 0 && eq < parts[i].length - 1) out.push({ name: parts[i].slice(0, eq), url: parts[i].slice(eq + 1) });
    }
    return out;
  }
  var MAX_PROGRAM = 64 << 20;
  // the programs' bytes: {name: ArrayBuffer | null (it could not be fetched)}
  function fetchPrograms(list) {
    if (!list.length || !window.fetch) return Promise.resolve(null);
    return Promise.all(list.map(function (pr) {
      return fetch(new URL(pr.url, document.baseURI).href).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      }).then(function (b) { return b.byteLength <= MAX_PROGRAM ? b : null; }, function () { return null; });
    })).then(function (bufs) {
      var out = {};
      for (var i = 0; i < list.length; i++) out[list[i].name] = bufs[i];
      return out;
    });
  }
  function mount(el) {
    if (el.getAttribute("data-computr-done")) return;
    el.setAttribute("data-computr-done", "1");
    var project = collect(el), id = "c" + (++count) + "-" + Math.random().toString(36).slice(2, 8);
    var term = isTerminal(el), lines = 0, code = false;
    for (var f in project.files) {
      if (project.hidden.indexOf(f) >= 0) continue;   // no tab: no room for it
      lines = Math.max(lines, project.files[f].split("\n").length);
      if (/\.(c|h|sh|java)$/i.test(f)) code = true;
    }
    // a terminal with code: the editor (as tall as the code, within limits) above the terminal
    var withCode = term && code && project.editor;
    // an exercise: its task strip (the text, a row of buttons)
    var taskPx = term && (project.task || project.steps.length || project.expect != null || project.expectFile) ? 44 + (project.task ? 19 * Math.ceil(project.task.length / 80) : 0) : 0;
    var base = Number(el.getAttribute("data-height")) || taskPx + (withCode ? Math.round(BAR_PX + Math.min(320, Math.max(110, 16 + lines * LINE_PX)) + CODE_TERM_PX)
      : term ? TERM_PX : Math.round(Math.min(520, Math.max(150, BAR_PX + 16 + lines * LINE_PX))));
    var ui = el.getAttribute("data-ui") || (/^tr\b/i.test(document.documentElement.lang || "") ? "tr" : "en");
    var params = "id=" + id + "&lang=" + (project.lang || "c") + "&ui=" + encodeURIComponent(ui);
    var theme = el.getAttribute("data-theme");
    if (theme === "light" || theme === "dark") params += "&theme=" + theme;
    if (project.release) params += "&release=" + project.release;
    var frame = document.createElement("iframe");
    frame.src = ORIGIN + (term ? "/embed/terminal?" : "/embed/?") + params;
    frame.title = term ? "Terminal" + (Object.keys(project.files).length ? ": " + Object.keys(project.files).join(", ") : "")
      : (ui === "tr" ? "Kod düzenleyici: " : "Code editor: ") + Object.keys(project.files).join(", ");
    frame.loading = "lazy";
    frame.allow = "cross-origin-isolated; clipboard-write";
    frame.className = "computr-frame";
    var s = frame.style;
    s.display = "block"; s.width = "100%"; s.height = base + "px"; s.margin = "1em 0"; s.border = "1px solid rgba(127,127,127,.3)"; s.borderRadius = "6px"; s.colorScheme = "normal";
    frames[id] = { frame: frame, project: project, base: base, el: el, programs: term ? fetchPrograms(project.programs) : Promise.resolve(null) };
    if (term) delete project.programs;   // the addresses stay in this page
    el.parentNode.insertBefore(frame, el);
    el.hidden = true;           // the code stays in the page, for readers without the editor
  }
  function scan(root) {
    var list = (root || document).querySelectorAll("pre.computr, div.computr");
    for (var i = 0; i < list.length; i++) {
      var el = list[i];       // a <pre> in a several-file block belongs to that block
      if (el.tagName === "PRE" && el.parentElement && el.parentElement.closest("div.computr")) continue;
      mount(el);
    }
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || !e.data || !frames[e.data.id]) return;
    var f = frames[e.data.id];
    if (e.source !== f.frame.contentWindow) return;
    if (e.data.type === "computr:ready") {
      // the programs, once fetched, go with the project (copies, moved to the frame: a frame that
      // loads again gets them again)
      f.programs.then(function (programs) {
        var msg = { type: "computr:project", project: f.project }, moved = [];
        if (programs) {
          msg.programs = {};
          for (var n in programs) {
            var b = programs[n] ? programs[n].slice(0) : null;
            msg.programs[n] = b;
            if (b) moved.push(b);
          }
        }
        f.frame.contentWindow.postMessage(msg, ORIGIN, moved);
      });
    }
    else if (e.data.type === "computr:console") f.frame.style.height = (f.base + (e.data.open ? CONSOLE_PX : 0)) + "px";
    // an exercise is done: the page may listen on the block (el.addEventListener("computr:check", ...))
    else if (e.data.type === "computr:check") {
      var ev;
      try { ev = new CustomEvent("computr:check", { bubbles: true, detail: { ok: !!e.data.ok } }); } catch (x) { ev = null; }
      if (ev) f.el.dispatchEvent(ev);
    }
  });
  window.computr = { scan: scan, mount: mount };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); });
  else scan();
})();
