// learn.compu.tr: the reader's progress, kept in this browser only (no account). A tutorial is done
// when every exercise on it is solved (an embed of ide.compu.tr that checks an output, or of 3d.compu.tr
// that checks the model: their blocks send "computr:check" / "compu3d:check" with detail.ok), or when
// the reader says so with the button at its end. This runs before the embeds' scripts (async), so the
// blocks are counted as the page wrote them.
(function () {
  "use strict";
  var KEY = "learn:progress";
  // the page's language: tr, or en under /en/ (progress is kept by the Turkish addresses, one in both)
  var L = document.documentElement.lang === "en" ? {
    confirmReset: "Delete all the progress kept in this browser?", deleted: "Deleted",
    done: "You have finished this tutorial.", solved: function (k, n) { return "Exercises: " + k + " / " + n + " solved."; },
    mark: "Mark it when you have finished; your progress is kept in this browser.",
    unmark: "Unmark", markAnyway: "Mark as done anyway", markDone: "Mark as done",
    goOn: "Continue", review: "Review from the start", tutorials: function (n, m) { return n + " / " + m + " tutorials"; },
    carried: "This step starts from your own work in the step before.",
    carriedPage: "This step starts from your own work in the tutorial before.",
    draftLoaded: "Saved draft restored.",
    nextDone: "Completed!", nextGo: "Next",
    revealClosed: "Open after solving: What you saw", revealOpen: "What you saw",
    themeLight: "Switch to light theme", themeDark: "Switch to dark theme"
  } : {
    confirmReset: "Bu tarayıcıdaki bütün ilerleme silinsin mi?", deleted: "Silindi",
    done: "Bu öğreticiyi tamamladınız.", solved: function (k, n) { return "Alıştırmalar: " + k + " / " + n + " çözüldü."; },
    mark: "Bitirdiyseniz işaretleyin; ilerlemeniz bu tarayıcıda saklanır.",
    unmark: "İşareti kaldır", markAnyway: "Yine de tamamladım", markDone: "Tamamladım",
    goOn: "Devam et", review: "Baştan gözden geçir", tutorials: function (n, m) { return n + " / " + m + " öğretici"; },
    carried: "Bu adım, önceki adımdaki kendi çalışmanızla başlıyor.",
    carriedPage: "Bu adım, önceki öğreticideki kendi çalışmanızla başlıyor.",
    draftLoaded: "Kaydedilmiş taslak yüklendi.",
    nextDone: "Tamamlandı!", nextGo: "Sonraki",
    revealClosed: "Alıştırmayı çözdükten sonra açın: Ne gördünüz?", revealOpen: "Ne gördünüz",
    themeLight: "Açık temaya geç", themeDark: "Koyu temaya geç"
  };
  // the language switch: the choice is kept (shared with compu.tr and the IDE)
  Array.prototype.forEach.call(document.querySelectorAll("[data-set-lang]"), function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("computr:ui-lang", a.getAttribute("data-set-lang")); } catch (e) { } });
  });
  // theme toggle (shared with compu.tr and the IDE via computr:theme)
  var themeBtn = document.querySelector("[data-theme-toggle]");
  function currentTheme() {
    var d = document.documentElement.dataset.theme;
    if (d === "light" || d === "dark") return d;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function paintTheme() {
    if (!themeBtn) return;
    var dark = currentTheme() === "dark";
    themeBtn.textContent = dark ? "☀" : "☾";
    var label = dark ? L.themeLight : L.themeDark;
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
  }
  if (themeBtn) {
    paintTheme();
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("computr:theme", next); } catch (e) { }
      paintTheme();
      if (window.computr && window.computr.setTheme) window.computr.setTheme(next);
      Array.prototype.forEach.call(document.querySelectorAll("iframe.computr-frame"), function (fr) {
        try { if (fr.contentWindow) fr.contentWindow.postMessage({ type: "computr:theme", theme: next }, "*"); } catch (e) { }
      });
    });
  }
  // the course's menu: hidden or shown, kept in this browser
  var navBtn = document.querySelector("[data-nav-toggle]");
  function paintNav() {
    var hidden = document.documentElement.classList.contains("nav-hidden"), label = navBtn.getAttribute(hidden ? "data-show" : "data-hide");
    navBtn.setAttribute("aria-expanded", String(!hidden));
    navBtn.setAttribute("aria-label", label);
    navBtn.title = label;
  }
  if (navBtn) {
    paintNav();
    navBtn.addEventListener("click", function () {
      var hidden = document.documentElement.classList.toggle("nav-hidden");
      try { if (hidden) localStorage.setItem("learn:nav", "hidden"); else localStorage.removeItem("learn:nav"); } catch (e) { }
      paintNav();
    });
  }
  var store = (function () {
    try { var s = JSON.parse(localStorage.getItem(KEY) || "{}"); return { pages: s.pages || {}, ex: s.ex || {} }; } catch (e) { return { pages: {}, ex: {} }; }
  })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } }

  // the exercises of this page: blocks that check what the reader made
  var lesson = document.querySelector("[data-page]");
  var page = lesson && lesson.getAttribute("data-page");
  var blocks = Array.prototype.slice.call(document.querySelectorAll(".computr, .compu3d")).filter(function (el) {
    return el.classList.contains("compu3d")
      ? !!(el.getAttribute("data-check") || el.querySelector("[data-check]"))
      : !!el.querySelector("[data-expect], [data-expect-file]");
  });
  blocks.forEach(function (el, i) { el.setAttribute("data-exercise", i); });

  // The reader's work in an exercise once it was right (the 3D scene, the terminal's files), kept by
  // page and exercise: a step marked data-from="previous" (the exercise before it here) or
  // data-learn-from="<page>#<n>" (another page's) starts from it on a later visit too. The embeds
  // carry it on the page as it happens (data-from); this puts it in place before they start.
  var WORK = "learn:work";
  var work = (function () { try { return JSON.parse(localStorage.getItem(WORK) || "{}") || {}; } catch (e) { return {}; } })();
  function keep(key, value) {
    work[key] = value;
    try { localStorage.setItem(WORK, JSON.stringify(work)); }
    catch (e) {        // full: keep this page's work only
      var mine = {};
      for (var k in work) if (k.indexOf(page + "#") === 0) mine[k] = work[k];
      work = mine;
      try { localStorage.setItem(WORK, JSON.stringify(work)); } catch (x) { }
    }
  }
  var is3d = function (el) { return el.classList.contains("compu3d"); };
  function sourceKey(el, i) {
    var from = el.getAttribute("data-learn-from");
    if (from) return from;
    if (el.getAttribute("data-from") !== "previous") return null;
    for (var j = i - 1; j >= 0; j--) if (is3d(blocks[j]) === is3d(el)) return page + "#" + j;
    return null;
  }
  function putScene(el, scene) {
    var s = el.querySelector("script[data-scene]");
    if (!s) { s = document.createElement("script"); s.type = "application/json"; s.setAttribute("data-scene", ""); el.insertBefore(s, el.firstChild); }
    s.textContent = JSON.stringify(scene).replace(/<\//g, "<\\/");
    el.removeAttribute("data-scene");
  }
  function putFiles(el, files) {
    for (var name in files) {
      if (typeof files[name] !== "string") continue;
      var pre = null, all = el.querySelectorAll("pre[data-file]");
      for (var k = 0; k < all.length; k++) if (all[k].getAttribute("data-file") === name) pre = all[k];
      if (pre && pre.hasAttribute("data-hidden")) continue;
      if (!pre) { pre = document.createElement("pre"); pre.setAttribute("data-file", name); el.insertBefore(pre, el.firstChild); }
      pre.textContent = files[name];
    }
  }
  var DRAFTS = "learn:drafts";
  var drafts = (function () { try { return JSON.parse(localStorage.getItem(DRAFTS) || "{}") || {}; } catch (e) { return {}; } })();
  function saveDrafts() {
    try { localStorage.setItem(DRAFTS, JSON.stringify(drafts)); }
    catch (e) {
      var mine = {};
      for (var k in drafts) if (page && k.indexOf(page + "#") === 0) mine[k] = drafts[k];
      drafts = mine;
      try { localStorage.setItem(DRAFTS, JSON.stringify(drafts)); } catch (x) { }
    }
  }
  if (page) blocks.forEach(function (el, i) {
    var dkey = page + "#" + i;
    if (!is3d(el) && drafts[dkey] && typeof drafts[dkey] === "object") {
      putFiles(el, drafts[dkey]);
      var dn = document.createElement("p");
      dn.className = "draft-note";
      dn.textContent = L.draftLoaded;
      el.parentNode.insertBefore(dn, el);
      return;
    }
    var key = sourceKey(el, i), w = key && work[key];
    if (!w) return;
    if (is3d(el) && w.scene) putScene(el, w.scene);
    else if (!is3d(el) && w.files) putFiles(el, w.files);
    else return;
    var note = document.createElement("p");
    note.className = "carried";
    note.textContent = el.hasAttribute("data-learn-from") ? L.carriedPage : L.carried;
    el.parentNode.insertBefore(note, el);
  });

  // spoiler guard on "## Ne gördünüz" / "## What you saw" when the page has exercises
  var revealEl = null;
  if (page && blocks.length) {
    Array.prototype.forEach.call(document.querySelectorAll(".lesson h2"), function (h) {
      if (revealEl) return;
      var txt = (h.textContent || "").trim();
      if (!/^(Ne gördünüz|What you saw)$/i.test(txt)) return;
      var parent = h.parentNode, nodes = [], cur = h.nextSibling;
      while (cur && !(cur.nodeType === 1 && cur.tagName === "H2")) { nodes.push(cur); cur = cur.nextSibling; }
      if (!nodes.length) return;
      var det = document.createElement("details"), sum = document.createElement("summary"), body = document.createElement("div");
      det.className = "reveal"; body.className = "reveal-body";
      var done = !!store.pages[page];
      det.open = done;
      sum.textContent = done ? L.revealOpen : L.revealClosed;
      det.addEventListener("toggle", function () { sum.textContent = det.open ? L.revealOpen : L.revealClosed; });
      nodes.forEach(function (n) { body.appendChild(n); });
      det.appendChild(sum); det.appendChild(body);
      parent.insertBefore(det, cur);
      revealEl = det;
    });
  }

  function showNextToast() {
    if (document.querySelector(".next-toast")) return;
    var next = document.querySelector(".pager .next");
    if (!next) return;
    var titleEl = next.cloneNode(true), sp = titleEl.querySelector("span");
    if (sp) sp.remove();
    var toast = document.createElement("div");
    toast.className = "next-toast"; toast.setAttribute("role", "status");
    var msg = document.createElement("span"); msg.className = "nt-msg"; msg.textContent = "✓ " + L.nextDone;
    var go = document.createElement("a"); go.className = "btn"; go.href = next.getAttribute("href");
    go.textContent = L.nextGo + ": " + titleEl.textContent.trim() + " →";
    var x = document.createElement("button"); x.type = "button"; x.className = "nt-x"; x.textContent = "×"; x.setAttribute("aria-label", "Close");
    x.onclick = function () { toast.remove(); };
    toast.appendChild(msg); toast.appendChild(go); toast.appendChild(x);
    document.body.appendChild(toast);
  }

  function onDraft(e) {
    if (!page || !e.detail) return;
    var el = e.target && e.target.closest && e.target.closest("[data-exercise]");
    if (!el) return;
    var dkey = page + "#" + el.getAttribute("data-exercise");
    if (e.detail.files) drafts[dkey] = e.detail.files;
    else {
      delete drafts[dkey];
      var dn = el.parentNode && el.parentNode.querySelector(".draft-note");
      if (dn) dn.remove();
    }
    saveDrafts();
  }
  document.addEventListener("computr:draft", onDraft);

  function solved() { return (page && store.ex[page]) || []; }
  function onCheck(e) {
    if (!page || !e.detail || !e.detail.ok) return;
    var el = e.target && e.target.closest && e.target.closest("[data-exercise]");
    if (!el) return;
    var i = Number(el.getAttribute("data-exercise")), list = solved(), wasDone = !!store.pages[page];
    if (e.detail.scene || e.detail.files) keep(page + "#" + i, e.detail.scene ? { scene: e.detail.scene } : { files: e.detail.files });
    delete drafts[page + "#" + i]; saveDrafts();
    var dn = el.parentNode && el.parentNode.querySelector(".draft-note");
    if (dn) dn.remove();
    if (list.indexOf(i) < 0) list.push(i);
    store.ex[page] = list;
    if (list.length >= blocks.length) {
      store.pages[page] = true;
      if (revealEl) revealEl.open = true;
      if (!wasDone) showNextToast();
    }
    save();
    paint();
  }
  document.addEventListener("computr:check", onCheck);
  document.addEventListener("compu3d:check", onCheck);

  var box = document.querySelector("[data-done-box]");
  if (box) {
    box.hidden = false;
    box.querySelector("[data-mark-done]").addEventListener("click", function () {
      if (store.pages[page]) delete store.pages[page]; else store.pages[page] = true;
      save();
      paint();
    });
  }
  var reset = document.querySelector("[data-reset-progress]");
  if (reset) reset.addEventListener("click", function () {
    if (!confirm(L.confirmReset)) return;
    store = { pages: {}, ex: {} };
    drafts = {}; saveDrafts();
    save();
    paint();
    reset.textContent = L.deleted;
  });

  // draggable split between lesson prose and embedded tool (.duo)
  var DUO_KEY = "learn:duo-left";
  function applyDuoWidth(px, persist) {
    var minW = 300, maxW = Math.round(window.innerWidth * 0.58);
    var w = Math.max(minW, Math.min(maxW, Math.round(px)));
    document.documentElement.style.setProperty("--duo-left", w + "px");
    document.documentElement.style.setProperty("--duo-sep-x", (w + 10) + "px");
    if (persist) try { localStorage.setItem(DUO_KEY, String(w)); } catch (e) { }
  }
  try { var savedDuo = Number(localStorage.getItem(DUO_KEY)); if (savedDuo >= 300) applyDuoWidth(savedDuo, false); } catch (e) { }
  Array.prototype.forEach.call(document.querySelectorAll(".duo"), function (duo) {
    var sep = document.createElement("div");
    sep.className = "duo-sep"; sep.setAttribute("role", "separator"); sep.setAttribute("aria-orientation", "vertical");
    duo.appendChild(sep);
    var dragging = false;
    sep.addEventListener("pointerdown", function (e) {
      dragging = true; document.body.classList.add("duo-dragging"); sep.setPointerCapture(e.pointerId); e.preventDefault();
    });
    sep.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var rect = duo.getBoundingClientRect();
      applyDuoWidth(e.clientX - rect.left, false);
    });
    var end = function (e) {
      if (!dragging) return;
      dragging = false; document.body.classList.remove("duo-dragging");
      var rect = duo.getBoundingClientRect();
      applyDuoWidth(e.clientX - rect.left, true);
    };
    sep.addEventListener("pointerup", end);
    sep.addEventListener("pointercancel", end);
    sep.addEventListener("dblclick", function () {
      document.documentElement.style.removeProperty("--duo-left");
      document.documentElement.style.removeProperty("--duo-sep-x");
      try { localStorage.removeItem(DUO_KEY); } catch (e) { }
    });
  });

  function paint() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-progress]"), function (a) {
      a.classList.toggle("done", !!store.pages[a.getAttribute("data-progress")]);
    });
    if (box) {
      var done = !!store.pages[page], n = blocks.length, k = solved().length;
      box.classList.toggle("is-done", done);
      box.querySelector("[data-done-text]").textContent = done ? L.done : n ? L.solved(k, n) : L.mark;
      box.querySelector("[data-mark-done]").textContent = done ? L.unmark : n && k < n ? L.markAnyway : L.markDone;
    }
    // a course's bar: how many of its tutorials are done (the course cards, path cards and course page)
    Array.prototype.forEach.call(document.querySelectorAll("[data-tutorials]"), function (bar) {
      var urls = bar.getAttribute("data-tutorials").split(" ").filter(Boolean);
      if (!urls.length) return;
      var n = urls.filter(function (u) { return store.pages[u]; }).length;
      bar.hidden = n === 0;
      bar.firstChild.style.width = Math.round(100 * n / urls.length) + "%";
      bar.title = L.tutorials(n, urls.length);
      var pp = bar.closest && bar.closest("[data-path-progress]");
      if (pp) { pp.hidden = n === 0; var c = pp.querySelector("[data-path-count]"); if (c) c.textContent = L.tutorials(n, urls.length); }
    });
    // a course's start button: once a tutorial is done, it goes on with the first one not done
    Array.prototype.forEach.call(document.querySelectorAll("[data-start]"), function (a) {
      var bar = a.parentNode.querySelector("[data-tutorials]");
      var urls = bar ? bar.getAttribute("data-tutorials").split(" ").filter(Boolean) : [];
      var any = urls.some(function (u) { return store.pages[u]; });
      var next = urls.filter(function (u) { return !store.pages[u]; })[0];
      if (!a.dataset.first) { a.dataset.first = a.textContent; a.dataset.firstHref = a.getAttribute("href"); }
      // progress is kept by the Turkish addresses; the button goes to the page in this page's language,
      // the address the course's list of tutorials links to
      var hrefOf = function (u) { var l = u && document.querySelector("a[data-progress='" + u + "']"); return (l && l.getAttribute("href")) || a.dataset.firstHref; };
      if (!any) { a.textContent = a.dataset.first; a.href = a.dataset.firstHref; return; }
      var link = next && document.querySelector("a[data-progress='" + next + "'] .t");
      a.href = next ? hrefOf(next) : a.dataset.firstHref;
      a.textContent = next ? L.goOn + (link ? ": " + link.textContent : "") : L.review;
    });
  }
  paint();
  // another tab of the site may change the progress
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    try { var s = JSON.parse(e.newValue || "{}"); store = { pages: s.pages || {}, ex: s.ex || {} }; } catch (x) { }
    paint();
  });
})();
