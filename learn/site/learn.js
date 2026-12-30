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
    carriedPage: "This step starts from your own work in the tutorial before."
  } : {
    confirmReset: "Bu tarayıcıdaki bütün ilerleme silinsin mi?", deleted: "Silindi",
    done: "Bu öğreticiyi tamamladınız.", solved: function (k, n) { return "Alıştırmalar: " + k + " / " + n + " çözüldü."; },
    mark: "Bitirdiyseniz işaretleyin; ilerlemeniz bu tarayıcıda saklanır.",
    unmark: "İşareti kaldır", markAnyway: "Yine de tamamladım", markDone: "Tamamladım",
    goOn: "Devam et", review: "Baştan gözden geçir", tutorials: function (n, m) { return n + " / " + m + " öğretici"; },
    carried: "Bu adım, önceki adımdaki kendi çalışmanızla başlıyor.",
    carriedPage: "Bu adım, önceki öğreticideki kendi çalışmanızla başlıyor."
  };
  // the language switch: the choice is kept (shared with compu.tr and the IDE)
  Array.prototype.forEach.call(document.querySelectorAll("[data-set-lang]"), function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("computr:ui-lang", a.getAttribute("data-set-lang")); } catch (e) { } });
  });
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
  if (page) blocks.forEach(function (el, i) {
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

  function solved() { return (page && store.ex[page]) || []; }
  function onCheck(e) {
    if (!page || !e.detail || !e.detail.ok) return;
    var el = e.target && e.target.closest && e.target.closest("[data-exercise]");
    if (!el) return;
    var i = Number(el.getAttribute("data-exercise")), list = solved();
    if (e.detail.scene || e.detail.files) keep(page + "#" + i, e.detail.scene ? { scene: e.detail.scene } : { files: e.detail.files });
    if (list.indexOf(i) < 0) list.push(i);
    store.ex[page] = list;
    if (list.length >= blocks.length) store.pages[page] = true;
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
    save();
    paint();
    reset.textContent = L.deleted;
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
    // a course's bar: how many of its tutorials are done (the course cards and the course page)
    Array.prototype.forEach.call(document.querySelectorAll("[data-tutorials]"), function (bar) {
      var urls = bar.getAttribute("data-tutorials").split(" ").filter(Boolean);
      if (!urls.length) return;
      var n = urls.filter(function (u) { return store.pages[u]; }).length;
      bar.hidden = n === 0;
      bar.firstChild.style.width = Math.round(100 * n / urls.length) + "%";
      bar.title = L.tutorials(n, urls.length);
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
