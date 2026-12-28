/*! 3d.compu.tr embed: puts a 3D modeller with a scene (and a task) into any page.
 *  <script src="https://3d.compu.tr/embed.js" async></script>
 *  <div class="compu3d" data-ui="tr" data-title="Çek-it" data-task="Kutunun üst yüzünü çekerek yüksekliğini 2 yapın.">
 *    <script type="application/json" data-scene>{"objects": [{"name": "Kutu", "box": [2, 2, 1]}]}</script>
 *    <pre data-check>height(Kutu) = 2
 *  faces(Kutu) = 6</pre>
 *  </div>
 *  The scene: inline (a <script type="application/json" data-scene> in the block, or JSON in
 *  data-scene), or an address (data-scene="/sahneler/adim3.json", fetched by this script: one on the
 *  page's own site needs no CORS). Its format: 3d.compu.tr/app/scene.js.
 *  The task: data-task (text) and the checks, one a line, in <pre data-check> (or data-check);
 *  the rules: 3d.compu.tr/app/checks.js. The frame checks after every change and shows green when
 *  the task is done ("Check" shows what is missing, in red); the page hears it through the
 *  "compu3d:check" event on the block (detail: {ok}).
 *  Options: data-ui (tr | en; else the page's lang), data-theme (light | dark), data-height (px),
 *  data-tools (the tools to show, e.g. "move pushpull box union"; select, the modes and the views
 *  are always there), data-title (the file name for downloads, the title in 3d.compu.tr),
 *  data-nav="cad" (the middle button turns the view and a left drag selects with a box, as in CAD
 *  programs; "easy" by default: a left drag on empty space turns the view).
 *  The scene's "unit" (m, cm or mm) is the unit of its numbers, of the values the reader types and
 *  of the checks: an architecture lesson works in metres.
 *  "3d.compu.tr'de aç" opens the scene as the reader left it (with the task) in a new tab; the link
 *  carries it (#x=), so it works from pages that isolate themselves too.
 *  A page with many blocks keeps only those near the screen loaded (a browser allows few 3D views
 *  at once): one far away gives way to a picture of itself and keeps the reader's work, which comes
 *  back with it. At most 2 frames stay loaded, plus those on screen; data-live="5" on the script:
 *  another number, data-live="all": every frame stays. data-keep on a block: that one stays.
 *  For blocks added later: window.compu3d.scan().
 *  A lesson in steps, on the reader's own work: data-from="previous" (the block before it on the
 *  page) or data-from="#id" (another block). When that block's task is done, this one starts from
 *  the reader's scene there instead of its own, unless the reader has already changed this one.
 *  ("Start over" then goes back to the carried scene.) The page hears the scene too: the
 *  "compu3d:check" event's detail has it ({ok: true, scene}), to keep it for a later visit.
 *  Source and license (Apache-2.0): https://github.com/cakirefekan/compu-tr */
(function () {
  "use strict";
  if (window.compu3d && window.compu3d.scan) return;
  var script = document.currentScript;
  var ORIGIN = script && script.src ? new URL(script.src).origin : "https://3d.compu.tr";
  var HEIGHT = 500, TASK_PX = 46;
  var frames = {}, count = 0;
  var liveAttr = script && script.getAttribute("data-live");
  // (2: each 3D view holds tens of MB of the graphics card's memory; Safari closed a lesson page when the Mac ran short)
  var LIVE = liveAttr === "all" ? 0 : Math.max(1, Number(liveAttr) || 2);
  var virtual = LIVE > 0 && typeof IntersectionObserver === "function";

  function text(el) { return el ? el.textContent.replace(/^\s*\n/, "").replace(/\s+$/, "") : ""; }
  // the scene: {json} now, or a promise of it
  function sceneOf(el) {
    var inline = el.querySelector("script[data-scene], pre[data-scene], template[data-scene]");
    var src = inline ? (inline.tagName === "TEMPLATE" ? inline.innerHTML : inline.textContent) : (el.getAttribute("data-scene") || "");
    src = src.trim();
    if (!src) return Promise.resolve({ objects: [] });
    if (src.charAt(0) === "{" || src.charAt(0) === "[") {
      try { return Promise.resolve(JSON.parse(src)); } catch (e) { return Promise.resolve({ objects: [] }); }
    }
    return fetch(new URL(src, document.baseURI).href).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return { objects: [] }; });
  }
  function mount(el) {
    if (el.getAttribute("data-compu3d-done")) return;
    el.setAttribute("data-compu3d-done", "1");
    var id = "d" + (++count) + "-" + Math.random().toString(36).slice(2, 8);
    var task = el.getAttribute("data-task") || text(el.querySelector("[data-task]:not(.compu3d)"));
    var check = el.getAttribute("data-check") || text(el.querySelector("pre[data-check], [data-check]:not(.compu3d)"));
    var ui = el.getAttribute("data-ui") || (/^tr\b/i.test(document.documentElement.lang || "") ? "tr" : "en");
    var theme = el.getAttribute("data-theme");
    var height = Number(el.getAttribute("data-height")) || HEIGHT + (task || check ? TASK_PX + 19 * Math.floor((task || "").length / 90) : 0);
    var project = { task: task, check: check, title: el.getAttribute("data-title") || "", tools: el.getAttribute("data-tools") || "", nav: el.getAttribute("data-nav") || "" };
    var box = document.createElement("div");
    box.className = "compu3d-box";
    var f = frames[id] = { id: id, el: el, box: box, project: project, scene: sceneOf(el), height: height, ui: ui, from: el.getAttribute("data-from") || "",
      title: (ui === "tr" ? "3B modelleme: " : "3D modelling: ") + (project.title || task || "3d.compu.tr"),
      src: ORIGIN + "/embed/?id=" + id + "&ui=" + encodeURIComponent(ui) + (theme === "light" || theme === "dark" ? "&theme=" + theme : ""),
      frame: null, status: "out", ready: false, busy: false, saved: null, thumb: null, near: false, seen: false, lastSeen: 0, req: 0, quietUntil: 0, held: false,
      keep: !virtual || (el.hasAttribute("data-keep") && el.getAttribute("data-keep") !== "false") };
    el.parentNode.insertBefore(box, el);
    el.hidden = true;
    if (f.keep) { load(f); return; }
    box.appendChild(placeholder(f));
    var r = box.getBoundingClientRect(), h = window.innerHeight || 0;
    if (r.height > 0) { f.seen = r.bottom > 0 && r.top < h; f.near = r.bottom > -h && r.top < 2 * h; }
    if (f.seen) f.lastSeen = Date.now();
    nearObs.observe(box); seenObs.observe(box);
    plan();
  }
  function load(f) {
    if (f.frame) return;
    var frame = document.createElement("iframe");
    frame.src = f.src;
    frame.title = f.title;
    frame.allow = "clipboard-write";
    frame.className = "compu3d-frame";
    var s = frame.style;
    s.display = "block"; s.width = "100%"; s.height = f.height + "px"; s.margin = "1em 0"; s.border = "1px solid rgba(127,127,127,.3)"; s.borderRadius = "8px"; s.colorScheme = "normal";
    f.frame = frame; f.status = "live"; f.ready = false; f.busy = false;
    f.box.innerHTML = "";
    f.box.appendChild(frame);
  }
  // (a frame that was ready lets its 3D view go first, told to: its memory on the graphics card is free at once, not
  // when the browser gets round to the removed frame; it stays a moment, hidden and where it was, for the message to
  // reach it: taken out of the page and put back, a frame would load again)
  function unload(f) {
    if (!f.frame) return;
    var frame = f.frame, told = f.ready, ph = placeholder(f);
    f.frame = null; f.status = "out"; f.ready = false; f.busy = false; f.req = 0;
    if (told) { try { frame.contentWindow.postMessage({ type: "compu3d:release" }, ORIGIN); } catch (e) { told = false; } }
    if (!told || frame.parentNode !== f.box) { f.box.innerHTML = ""; f.box.appendChild(ph); return; }
    while (f.box.firstChild && f.box.firstChild !== frame) f.box.removeChild(f.box.firstChild);
    while (frame.nextSibling) f.box.removeChild(frame.nextSibling);
    frame.style.display = "none"; frame.setAttribute("aria-hidden", "true"); frame.tabIndex = -1;
    f.box.insertBefore(ph, frame);
    setTimeout(function () { if (frame.parentNode) frame.parentNode.removeChild(frame); }, 500);
  }
  // in its place: a box as tall as the frame, with a picture of the scene and a button
  function placeholder(f) {
    var tr = f.ui === "tr", ph = document.createElement("div");
    ph.className = "compu3d-placeholder";
    ph.setAttribute("role", "group");
    ph.setAttribute("aria-label", f.title);
    var s = ph.style;
    s.boxSizing = "border-box"; s.height = (f.height + 2) + "px"; s.margin = "1em 0"; s.position = "relative"; s.overflow = "hidden";
    s.border = "1px solid rgba(127,127,127,.3)"; s.borderRadius = "8px"; s.background = "rgba(127,127,127,.08)";
    s.display = "flex"; s.alignItems = "center"; s.justifyContent = "center"; s.flexDirection = "column"; s.gap = "10px";
    if (f.thumb) {
      var img = document.createElement("img");
      img.src = f.thumb; img.alt = "";
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55";
      ph.appendChild(img);
    }
    if (f.project.task) {
      var p = document.createElement("p");
      p.textContent = f.project.task;
      p.style.cssText = "position:relative;margin:0 16px;max-width:36em;text-align:center";
      ph.appendChild(p);
    }
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = tr ? "Sahneyi yükle" : "Load the scene";
    b.style.cssText = "position:relative;font:inherit;cursor:pointer;padding:5px 14px";
    b.onclick = function () { f.held = false; load(f); f.lastSeen = Date.now(); plan(); };
    ph.appendChild(b);
    return ph;
  }
  function free(f) {
    return f.status === "live" && !f.keep && !f.busy && f.quietUntil <= Date.now() && document.activeElement !== f.frame;
  }
  var asked = 0;
  function leave(f) {
    if (!f.ready) { unload(f); return; }
    var n = f.req = ++asked;
    f.status = "leaving";
    f.frame.contentWindow.postMessage({ type: "compu3d:state-request", n: n }, ORIGIN);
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
      if (!f.near && free(f)) leave(f);
      else if (f.seen && !f.frame && !f.held) load(f);
    }
    for (i = 0; i < all.length; i++) if (all[i].status === "live") live++;
    for (i = 0; i < all.length && live < LIVE; i++) if (all[i].near && !all[i].frame && !all[i].held) { load(all[i]); live++; }
    var gone = all.filter(function (x) { return !x.seen && free(x); }).sort(function (a, b) { return a.lastSeen - b.lastSeen; });
    for (i = 0; live > LIVE && i < gone.length; i++) { leave(gone[i]); live--; }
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
    window.addEventListener("focus", function () { setTimeout(plan, 0); });
  }
  // the block a block takes the reader's work from (data-from): "previous", or a selector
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
  // the reader has changed a scene put away (its kept state has steps to undo)
  function worked(saved) { return !!(saved && saved.history && saved.history.undo && saved.history.undo.length); }
  // a task done with this scene: the blocks that follow this one start from it
  function carry(src, scene) {
    for (var id in frames) {
      var g = frames[id];
      if (g === src || sourceOf(g) !== src) continue;
      if (g.frame && g.ready) { g.frame.contentWindow.postMessage({ type: "compu3d:carry", scene: scene }, ORIGIN); continue; }
      if (worked(g.saved)) continue;
      g.scene = Promise.resolve(scene);
      g.saved = null; g.thumb = null;
      if (!g.frame) { g.box.innerHTML = ""; g.box.appendChild(placeholder(g)); }
    }
  }
  function scan(root) {
    var list = (root || document).querySelectorAll("div.compu3d");
    for (var i = 0; i < list.length; i++) mount(list[i]);
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || !e.data || !frames[e.data.id]) return;
    var f = frames[e.data.id], frame = f.frame;
    if (!frame || e.source !== frame.contentWindow) return;
    var d = e.data;
    if (d.type === "compu3d:ready") {
      f.ready = true;
      f.scene.then(function (scene) {
        if (f.frame !== frame) return;
        var p = { scene: scene, task: f.project.task, check: f.project.check, title: f.project.title, tools: f.project.tools, nav: f.project.nav };
        frame.contentWindow.postMessage({ type: "compu3d:project", project: p, state: f.saved }, ORIGIN);
      });
    }
    else if (d.type === "compu3d:busy") { f.busy = !!d.busy; plan(); }
    // its 3D view was taken by the browser (short of memory) and did not come back: put away with the reader's work,
    // its picture and a button in its place; loaded again only by that button (not by a scroll: it could be taken again)
    else if (d.type === "compu3d:lost") { f.held = true; f.busy = false; f.quietUntil = 0; if (f.status === "live") leave(f); }
    else if (d.type === "compu3d:state" && d.n === f.req) {
      f.req = 0; f.status = "live";
      if (d.busy) { f.busy = true; return; }
      if (d.state && typeof d.state === "object") f.saved = d.state;
      if (typeof d.thumb === "string" && /^data:image\/(jpeg|png);base64,/.test(d.thumb)) f.thumb = d.thumb;
      if (document.activeElement === frame && !f.held) return;
      unload(f);
      plan();
    }
    else if (d.type === "compu3d:check") {
      var scene = d.ok && d.scene && typeof d.scene === "object" ? d.scene : null, ev;
      try { ev = new CustomEvent("compu3d:check", { bubbles: true, detail: { ok: !!d.ok, scene: scene } }); } catch (x) { ev = null; }
      if (ev) f.el.dispatchEvent(ev);
      if (scene) carry(f, scene);
    }
  });
  window.compu3d = { scan: scan, mount: mount, live: function () { var n = 0; for (var id in frames) if (frames[id].frame) n++; return n; } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { scan(); });
  else scan();
})();
