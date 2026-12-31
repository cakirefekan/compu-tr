/*! compu.tr embed: turns code on a page into compu.tr editors that run it.
 *  <script src="https://ide.compu.tr/embed.js" async></script>
 *  <pre class="computr" data-lang="java"><code>public class Main { ... }</code></pre>
 *  Several files: <div class="computr" data-lang="java"><pre data-file="Main.java">...</pre><pre data-file="Point.java">...</pre></div>
 *  Options (data-*): lang (java | c), file (a file's name), height (px), theme (light | dark),
 *  ui (tr | en; else the page's lang), release (Java 8 | 11 | 17 | 21 | 25), title (project name).
 *  <pre data-file="..." data-hidden>: a file that is compiled and run but has no tab (a helper class,
 *  a test's main), so that the reader works only on the files in view. data-hidden-pack="..." on
 *  the block: such files packed (ide.compu.tr/yerlestir/ makes it), so that the page shows no code for them.
 *  In a terminal, data-access="wc grep" on a hidden file: those commands may read it, nothing else.
 *  data-ai="true" on a terminal block: the computrai command (small language models in the browser)
 *  works there; it is off by default (an exercise page is not a place for an answer machine).
 *  A terminal over the files instead (a shell, coreutils, sed / awk / grep / find, gcc):
 *  <div class="computr" data-mode="terminal" data-cmd="sort notlar.txt | uniq -c"><pre data-file="notlar.txt">...</pre></div>
 *  (data-cmd: a command written at the prompt, not run; a terminal with no files is fine too).
 *  With code among the files (.c, .h, .sh, .java, .py) an editor stands above the terminal and Run types
 *  "gcc ... -o prog && ./prog" (or "python3 prog.py", "sh script.sh") into it; data-run: another command for Run,
 *  data-editor="false": no editor.
 *  A list of the terminal's files (name and size, read only, kept up to date after each command;
 *  hidden files are not in it) stands at its right, or above it in a narrow frame; data-files="false": none.
 *  data-explain="true" on a Java or C code block (not a terminal): every part of the code explains itself in a tooltip
 *  (on hover, or on tap with a finger), for readers who are new to Java.
 *  data-program="knock=/apps/knock.wasm image=apps/image.wasm" on a terminal block: compiled programs
 *  put in its folder (./knock runs one), so that a page can give a finished program without its
 *  source. This script fetches each address itself (one on the page's own site needs no CORS); a Java
 *  program is built with compu.tr's TeaVM, a C one with its xcc (scripts/build-app.mjs makes both).
 *  They have no tab, are not in share links and come back with Reset.
 *  An exercise: data-task="..." (the task's text) and, among the <pre>s, data-step="label" (a button
 *  that runs the command in it), data-expect (the output a command should print) or
 *  data-expect-file="name" (what that file should hold). The page gets computr:check {ok: true}
 *  through the "computr:check" event on the block when it is right ({ok: true, files}: the files as
 *  the reader had them, without the hidden ones).
 *  Exercises in steps, on the reader's own files: data-from="previous" (the block before it) or
 *  data-from="#id" on a terminal block. When that block's exercise is done, this one starts with the
 *  reader's files from there (over its own files of the same name; its hidden files stay its own),
 *  unless the reader has already worked in this one. Reset then brings back the carried files.
 *  Drafts: what the reader writes in a block (the files with a tab, never the hidden ones) is kept in
 *  this browser's localStorage, under the page's address and the block's place on it, and comes back
 *  when the page is opened again; the block's Reset (Sıfırla) forgets it. Nothing is sent anywhere.
 *  A draft wins over files carried in with data-from.
 *  The code stays in the page (readable without JavaScript, by search engines and screen readers);
 *  the editor is a frame of compu.tr placed before it. For code added later: window.computr.scan().
 *  A page with many blocks keeps only those near the screen loaded: one far away gives way to a box
 *  of the same height with its code (and the reader's edits, which come back with it). At most 3
 *  frames stay loaded, plus those on screen and those that must stay (a program runs, a terminal
 *  that has run a command, the frame with the focus). data-live="5" on the script: another number;
 *  data-live="all": every frame stays. data-keep on a block: that one stays.
 *  One block of a page runs at a time: while one runs (a program, a compiler; one waiting for input
 *  too), the others' Run buttons and terminal input are locked, with a note that shows the running
 *  one. When the running block is off screen a small note at the top or bottom edge points to it,
 *  with Stop. Under a sticky header: --computr-note-top: 120px (and --computr-note-bottom) in the
 *  page's CSS, on :root.
 *  Source and license (Apache-2.0): https://github.com/cakirefekan/compu-tr */
(function () {
  "use strict";
  if (window.computr && window.computr.scan) return;
  var script = document.currentScript;
  var ORIGIN = script && script.src ? new URL(script.src).origin : "https://ide.compu.tr";
  var CONSOLE_PX = 220, LINE_PX = 19.5, BAR_PX = 35, TERM_PX = 340, CODE_TERM_PX = 230;
  // a frame 420 px wide or less puts "compu.tr'de aç" in a strip at its bottom (app/embed-strip.js):
  // this much taller, until the frame says how tall the strip is (computr:strip)
  var STRIP_PX = 31, NARROW_PX = 420;
  var frames = {}, count = 0;
  // how many frames stay loaded (those on screen, and those that must stay, may go past it)
  var liveAttr = script && script.getAttribute("data-live");
  var LIVE = liveAttr === "all" ? 0 : Math.max(1, Number(liveAttr) || 3);
  var virtual = LIVE > 0 && typeof IntersectionObserver === "function";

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
      if (el.getAttribute("data-files") === "false") p.fileList = false;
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
  // ---------- drafts: the reader's edits, kept in this browser (localStorage) ----------
  // key: the page's address, the block's place among the page's blocks and its files' names (a block
  // that now has other files does not take an old draft)
  var DRAFT_MAX = 256 << 10;
  function draftKey(n, project) {
    var names = [];
    for (var name in project.files) if (project.hidden.indexOf(name) < 0) names.push(name);
    return "computr:draft:" + location.pathname + "#" + n + ":" + names.sort().join("|");
  }
  function readDraft(key, project) {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { d = null; }
    if (!d || typeof d.files !== "object" || !d.files) return null;
    var files = {}, any = false;
    for (var name in d.files) {
      if (typeof d.files[name] !== "string" || !(name in project.files) || project.hidden.indexOf(name) >= 0) continue;
      files[name] = d.files[name]; any = true;
    }
    return any ? { files: files, active: typeof d.active === "string" ? d.active : null, output: [], touched: true } : null;
  }
  function writeDraft(f, files, active) {
    try {
      if (!files) { localStorage.removeItem(f.draft); return; }
      var keep = {}, name;
      for (name in files) if (typeof files[name] === "string" && name in f.project.files && f.project.hidden.indexOf(name) < 0) keep[name] = files[name];
      var text = JSON.stringify({ files: keep, active: active || null, at: Date.now() });
      if (text.length <= DRAFT_MAX) localStorage.setItem(f.draft, text);
    } catch (e) { /* storage off or full: the draft stays in the frame only */ }
  }
  function mount(el) {
    if (el.getAttribute("data-computr-done")) return;
    el.setAttribute("data-computr-done", "1");
    var project = collect(el), id = "c" + (++count) + "-" + Math.random().toString(36).slice(2, 8);
    var term = isTerminal(el), lines = 0, code = false;
    for (var name in project.files) {
      if (project.hidden.indexOf(name) >= 0) continue;   // no tab: no room for it
      lines = Math.max(lines, project.files[name].split("\n").length);
      if (/\.(c|h|sh|java|py)$/i.test(name)) code = true;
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
    if (!term && el.getAttribute("data-explain") === "true") params += "&explain=1";   // tooltips explaining the code (Java, C)
    var title = term ? "Terminal" + (Object.keys(project.files).length ? ": " + Object.keys(project.files).join(", ") : "")
      : (ui === "tr" ? "Kod düzenleyici: " : "Code editor: ") + Object.keys(project.files).join(", ");
    var box = document.createElement("div");
    box.className = "computr-box";
    var f = frames[id] = { id: id, el: el, box: box, project: project, base: base, height: base, term: term, ui: ui, title: title, from: term ? el.getAttribute("data-from") || "" : "",
      src: ORIGIN + (term ? "/embed/terminal?" : "/embed/?") + params, frame: null, status: "out", ready: false, busy: false,
      saved: null, near: false, seen: false, lastSeen: 0, req: 0, quietUntil: 0, running: false, consoleOpen: false, strip: 0,
      keep: !virtual || (el.hasAttribute("data-keep") && el.getAttribute("data-keep") !== "false"),
      programs: term ? fetchPrograms(project.programs) : Promise.resolve(null) };
    if (term) delete project.programs;   // the addresses stay in this page
    f.draft = draftKey(count, project);
    f.saved = readDraft(f.draft, project);
    el.parentNode.insertBefore(box, el);
    el.hidden = true;           // the code stays in the page, for readers without the editor
    if (box.clientWidth && box.clientWidth <= NARROW_PX) { f.strip = STRIP_PX; f.height = base + STRIP_PX; }
    if (f.keep) { load(f); return; }
    box.appendChild(placeholder(f));
    // on screen now: loaded at once (the observers say so a moment later)
    var r = box.getBoundingClientRect(), h = window.innerHeight || 0;
    if (r.height > 0) { f.seen = r.bottom > 0 && r.top < h; f.near = r.bottom > -h && r.top < 2 * h; }
    if (f.seen) f.lastSeen = Date.now();
    nearObs.observe(box); seenObs.observe(box);
    plan();
  }
  // the frame's height: its own, the console's when it is open, the strip's when it is narrow
  function resize(f) {
    f.height = f.base + (f.consoleOpen ? CONSOLE_PX : 0) + f.strip;
    if (f.frame) f.frame.style.height = f.height + "px";
  }
  // ---------- frames near the screen ----------
  function load(f) {
    if (f.frame) return;
    var frame = document.createElement("iframe");
    frame.src = f.src;
    frame.title = f.title;
    if (!virtual) frame.loading = "lazy";
    frame.allow = "cross-origin-isolated; clipboard-write";
    frame.className = "computr-frame";
    var s = frame.style;
    s.display = "block"; s.width = "100%"; s.height = f.height + "px"; s.margin = "1em 0"; s.border = "1px solid rgba(127,127,127,.3)"; s.borderRadius = "6px"; s.colorScheme = "normal";
    f.frame = frame; f.status = "live"; f.ready = false; f.busy = false;
    f.box.innerHTML = "";
    f.box.appendChild(frame);
  }
  function unload(f) {
    if (!f.frame) return;
    f.frame = null; f.status = "out"; f.ready = false; f.busy = false; f.req = 0;
    setRunning(f, false);
    f.box.innerHTML = "";
    f.box.appendChild(placeholder(f));
  }
  // in its place: a box as tall as the frame, with the code as the reader left it and a button
  function placeholder(f) {
    var tr = f.ui === "tr", ph = document.createElement("div");
    ph.className = "computr-placeholder";
    ph.setAttribute("role", "group");
    ph.setAttribute("aria-label", f.title);
    var s = ph.style;
    s.boxSizing = "border-box"; s.height = (f.height + 2) + "px"; s.margin = "1em 0"; s.padding = "10px 14px"; s.overflow = "auto";
    s.border = "1px solid rgba(127,127,127,.3)"; s.borderRadius = "6px";
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = f.term ? (tr ? "Terminali yükle" : "Load the terminal") : (tr ? "Düzenleyiciyi yükle" : "Load the editor");
    b.style.font = "inherit"; b.style.cursor = "pointer"; b.style.padding = "3px 12px";
    b.onclick = function () { load(f); f.lastSeen = Date.now(); plan(); };
    ph.appendChild(b);
    var p = f.project, saved = f.saved && f.saved.files;
    for (var name in p.files) {
      if (p.hidden.indexOf(name) >= 0) continue;
      var label = document.createElement("div");
      label.textContent = name;
      label.style.cssText = "margin:.8em 0 .2em;font-size:.85em;opacity:.7";
      var pre = document.createElement("pre");
      pre.textContent = saved && typeof saved[name] === "string" ? saved[name] : p.files[name];
      pre.style.cssText = "margin:0;font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;overflow:visible";
      ph.appendChild(label);
      ph.appendChild(pre);
    }
    return ph;
  }
  // one that may go: loaded, asked nothing yet, not running, not the one the reader is in
  function free(f) {
    return f.status === "live" && !f.keep && !f.busy && !f.running && f.quietUntil <= Date.now() && document.activeElement !== f.frame;
  }
  // before it goes, the frame gives its files (and says whether it must stay); no answer: it stays
  var asked = 0;
  function leave(f) {
    if (!f.ready) { unload(f); return; }        // nothing given to it yet: nothing to keep
    var n = f.req = ++asked;
    f.status = "leaving";
    f.frame.contentWindow.postMessage({ type: "computr:state-request", n: n }, ORIGIN);
    setTimeout(function () {
      if (f.req !== n) return;
      f.req = 0; f.status = "live"; f.quietUntil = Date.now() + 10000;
    }, 1500);
  }
  function plan() {
    var all = [], i, f, now = Date.now(), live = 0;
    for (var id in frames) if (!frames[id].keep) all.push(frames[id]);
    for (i = 0; i < all.length; i++) {
      f = all[i];
      if (f.seen) f.lastSeen = now;
      if (!f.near && free(f)) leave(f);              // far from the screen
      else if (f.seen && !f.frame) load(f);          // on screen: loaded whatever the count
    }
    for (i = 0; i < all.length; i++) if (all[i].status === "live") live++;
    // near the screen: loaded while there is room
    for (i = 0; i < all.length && live < LIVE; i++) if (all[i].near && !all[i].frame) { load(all[i]); live++; }
    // too many: the one seen longest ago goes (not one on screen)
    var gone = all.filter(function (x) { return !x.seen && free(x); }).sort(function (a, b) { return a.lastSeen - b.lastSeen; });
    for (i = 0; live > LIVE && i < gone.length; i++) { leave(gone[i]); live--; }
  }
  // ---------- one block runs at a time ----------
  // the blocks that run, in the order they started (the first is "the" running one: two only by a
  // race); the others are locked (computr:page-busy {other})
  var runners = [];
  function current() { return runners.length ? frames[runners[0]] : null; }
  function setRunning(f, on) {
    var i = runners.indexOf(f.id);
    if (on === (i >= 0)) return;
    f.running = on;
    if (on) runners.push(f.id); else runners.splice(i, 1);
    for (var id in frames) tellPage(frames[id]);
    watchRunning();
  }
  function tellPage(f) {
    var cur = current();
    if (f.frame && f.ready && f.frame.contentWindow) f.frame.contentWindow.postMessage({ type: "computr:page-busy", other: !!cur && cur !== f }, ORIGIN);
  }
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function showRunning() {
    var f = current();
    if (f) f.box.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }
  // the note at the edge of the screen: where the running block is when it is off screen
  var note = null, noteGo, noteStop, noteSr, noteFor = null, noteTick = 0, noteCheck = 0;
  function makeNote() {
    var css = document.createElement("style");
    css.textContent = ".computr-note{position:fixed;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:2px;max-width:calc(100vw - 24px);padding:3px;border:1px solid rgba(0,0,0,.15);border-radius:999px;background:#fff;color:#131313;box-shadow:0 4px 16px rgba(0,0,0,.15);font:13px/1.2 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}"
      + ".computr-note[hidden]{display:none}"
      + ".computr-note-top{top:calc(var(--computr-note-top, 0px) + 10px)}"
      + ".computr-note-bottom{bottom:calc(var(--computr-note-bottom, 0px) + 10px + env(safe-area-inset-bottom, 0px))}"
      + ".computr-note button{margin:0;padding:6px 12px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}"
      + ".computr-note button:hover{background:rgba(127,127,127,.14)}"
      + ".computr-note button:focus-visible{outline:2px solid #1f44c4;outline-offset:1px}"
      + ".computr-note .computr-note-stop{color:#b3261e;font-weight:600}"
      + ".computr-note-sr{position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"
      + "@media (prefers-color-scheme:dark){.computr-note{border-color:rgba(255,255,255,.18);background:#1d1d1f;color:#e9e9e6}.computr-note .computr-note-stop{color:#ff8a80}.computr-note button:focus-visible{outline-color:#8db0ff}}";
    document.head.appendChild(css);
    note = document.createElement("div");
    note.className = "computr-note";
    note.hidden = true;
    noteGo = document.createElement("button");
    noteGo.type = "button";
    noteGo.onclick = showRunning;
    noteStop = document.createElement("button");
    noteStop.type = "button";
    noteStop.className = "computr-note-stop";
    noteStop.onclick = function () { var f = current(); if (f && f.frame && f.frame.contentWindow) f.frame.contentWindow.postMessage({ type: "computr:stop" }, ORIGIN); };
    note.appendChild(noteGo); note.appendChild(noteStop);
    // said once, when the note first shows for a run (not at each scroll)
    noteSr = document.createElement("div");
    noteSr.className = "computr-note-sr";
    noteSr.setAttribute("role", "status");
    noteSr.setAttribute("aria-live", "polite");
    document.body.appendChild(note); document.body.appendChild(noteSr);
  }
  function px(name) { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0; }
  function updateNote() {
    noteTick = 0;
    var f = current();
    // a running block that left the page (removed by the page): it runs no more
    if (f && (!f.frame || !f.frame.isConnected)) { setRunning(f, false); return; }
    var dir = 0;
    if (f) {
      var r = f.box.getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight;
      dir = r.bottom <= px("--computr-note-top") + 8 ? -1 : r.top >= h - px("--computr-note-bottom") - 8 ? 1 : 0;
    }
    if (!dir) { if (note) note.hidden = true; if (!f && noteSr) { noteSr.textContent = ""; noteFor = null; } return; }
    if (!note) makeNote();
    var tr = f.ui === "tr";
    note.lang = tr ? "tr" : "en";
    note.className = "computr-note " + (dir < 0 ? "computr-note-top" : "computr-note-bottom");
    noteGo.textContent = dir < 0 ? (tr ? "↑ Yukarıda çalışan bir program var" : "↑ A program is running above") : (tr ? "↓ Aşağıda çalışan bir program var" : "↓ A program is running below");
    noteStop.textContent = tr ? "Durdur" : "Stop";
    note.hidden = false;
    if (noteFor !== f.id) { noteFor = f.id; noteSr.textContent = tr ? "Sayfada çalışan bir program var." : "A program is running on this page."; }
  }
  function scheduleNote() { if (!noteTick) noteTick = (window.requestAnimationFrame || setTimeout)(updateNote); }
  function watchRunning() {
    var on = runners.length > 0;
    if (on && !noteCheck) {
      window.addEventListener("scroll", scheduleNote, { passive: true });
      window.addEventListener("resize", scheduleNote);
      noteCheck = setInterval(updateNote, 1000);    // also: the page removed the running block
    } else if (!on && noteCheck) {
      window.removeEventListener("scroll", scheduleNote);
      window.removeEventListener("resize", scheduleNote);
      clearInterval(noteCheck); noteCheck = 0;
    }
    updateNote();
  }
  var nearObs, seenObs;
  if (virtual) {
    var watch = function (key) {
      return function (entries) {
        for (var i = 0; i < entries.length; i++) {
          for (var id in frames) if (frames[id].box === entries[i].target) frames[id][key] = entries[i].isIntersecting;
        }
        plan();
      };
    };
    nearObs = new IntersectionObserver(watch("near"), { rootMargin: "100% 0px" });
    seenObs = new IntersectionObserver(watch("seen"), { rootMargin: "0px" });
    // the reader left a frame (a click in the page): it may go now
    window.addEventListener("focus", function () { setTimeout(plan, 0); });
  }
  // the block a terminal takes the reader's files from (data-from): "previous", or a selector
  function sourceOf(f) {
    if (!f.from) return null;
    var best = null, id;
    if (f.from === "previous") {
      for (id in frames) {
        var g = frames[id];
        if (g === f || !(g.el.compareDocumentPosition(f.el) & 4)) continue;   // g before f
        if (!best || (best.el.compareDocumentPosition(g.el) & 4)) best = g;
      }
      return best;
    }
    var el = null;
    try { el = document.querySelector(f.from); } catch (e) { return null; }
    for (id in frames) if (frames[id].el === el) return frames[id];
    return null;
  }
  // an exercise done with these files: the terminals that follow it start with them
  function carry(src, files) {
    for (var id in frames) {
      var g = frames[id];
      if (g === src || sourceOf(g) !== src) continue;
      if (g.frame && g.ready) { g.frame.contentWindow.postMessage({ type: "computr:carry", files: files }, ORIGIN); continue; }
      if (g.saved && g.saved.touched) continue;
      var own = g.project.files, merged = {}, name;
      for (name in own) merged[name] = own[name];
      for (name in files) if (typeof files[name] === "string" && g.project.hidden.indexOf(name) < 0) merged[name] = files[name];
      g.project.files = merged;
      g.saved = null;
      if (!g.frame) { g.box.innerHTML = ""; g.box.appendChild(placeholder(g)); }
    }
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
    var f = frames[e.data.id], frame = f.frame;
    if (!frame || e.source !== frame.contentWindow) return;
    if (e.data.type === "computr:ready") {
      f.ready = true;
      setRunning(f, false);               // a frame that loaded again runs nothing
      tellPage(f);
      // the programs, once fetched, go with the project (copies, moved to the frame: a frame that
      // loads again gets them again); so do the reader's edits from before it was unloaded
      f.programs.then(function (programs) {
        if (f.frame !== frame) return;
        var msg = { type: "computr:project", project: f.project }, moved = [];
        if (f.saved) msg.state = f.saved;
        if (programs) {
          msg.programs = {};
          for (var n in programs) {
            var b = programs[n] ? programs[n].slice(0) : null;
            msg.programs[n] = b;
            if (b) moved.push(b);
          }
        }
        frame.contentWindow.postMessage(msg, ORIGIN, moved);
      });
    }
    else if (e.data.type === "computr:console") { f.consoleOpen = !!e.data.open; resize(f); }
    else if (e.data.type === "computr:strip") { f.strip = Math.max(0, Math.min(80, Number(e.data.height) || 0)); resize(f); }
    else if (e.data.type === "computr:busy") { f.busy = !!e.data.busy; plan(); }
    else if (e.data.type === "computr:running") setRunning(f, !!e.data.running);
    else if (e.data.type === "computr:show-running") showRunning();
    // the reader's files changed (files: null: as the page gave them, after Reset): kept in this browser
    else if (e.data.type === "computr:draft") {
      var df = e.data.files && typeof e.data.files === "object" ? e.data.files : null;
      writeDraft(f, df, e.data.active);
      if (!df) f.saved = null;
    }
    else if (e.data.type === "computr:state" && e.data.n === f.req) {
      f.req = 0; f.status = "live";
      if (e.data.busy) { f.busy = true; return; }
      // files null: the frame had nothing yet (what was kept before stays)
      if (e.data.files && typeof e.data.files === "object") f.saved = { files: e.data.files, active: e.data.active, output: Array.isArray(e.data.output) ? e.data.output : [], touched: !!e.data.touched };
      if (document.activeElement === frame) return;   // the reader came back to it meanwhile
      unload(f);
      plan();
    }
    // an exercise is done: the page may listen on the block (el.addEventListener("computr:check", ...))
    else if (e.data.type === "computr:check") {
      var files = e.data.ok && e.data.files && typeof e.data.files === "object" ? e.data.files : null, ev;
      try { ev = new CustomEvent("computr:check", { bubbles: true, detail: { ok: !!e.data.ok, files: files } }); } catch (x) { ev = null; }
      if (ev) f.el.dispatchEvent(ev);
      if (files) carry(f, files);
    }
  });
  function setTheme(theme) {
    var th = theme === "light" || theme === "dark" ? theme : "";
    for (var id in frames) {
      var f = frames[id];
      f.src = f.src.replace(/&theme=(?:light|dark)/g, "") + (th ? "&theme=" + th : "");
      if (f.frame && f.ready && f.frame.contentWindow) f.frame.contentWindow.postMessage({ type: "computr:theme", theme: th }, ORIGIN);
    }
  }
  window.computr = { scan: scan, mount: mount, setTheme: setTheme, live: function () { var n = 0; for (var id in frames) if (frames[id].frame) n++; return n; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); });
  else scan();
})();
