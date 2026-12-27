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
    goOn: "Continue", review: "Review from the start", tutorials: function (n, m) { return n + " / " + m + " tutorials"; }
  } : {
    confirmReset: "Bu tarayıcıdaki bütün ilerleme silinsin mi?", deleted: "Silindi",
    done: "Bu öğreticiyi tamamladınız.", solved: function (k, n) { return "Alıştırmalar: " + k + " / " + n + " çözüldü."; },
    mark: "Bitirdiyseniz işaretleyin; ilerlemeniz bu tarayıcıda saklanır.",
    unmark: "İşareti kaldır", markAnyway: "Yine de tamamladım", markDone: "Tamamladım",
    goOn: "Devam et", review: "Baştan gözden geçir", tutorials: function (n, m) { return n + " / " + m + " öğretici"; }
  };
  // the language switch: the choice is kept (shared with compu.tr and the IDE)
  Array.prototype.forEach.call(document.querySelectorAll("[data-set-lang]"), function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("computr:ui-lang", a.getAttribute("data-set-lang")); } catch (e) { } });
  });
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

  function solved() { return (page && store.ex[page]) || []; }
  function onCheck(e) {
    if (!page || !e.detail || !e.detail.ok) return;
    var el = e.target && e.target.closest && e.target.closest("[data-exercise]");
    if (!el) return;
    var i = Number(el.getAttribute("data-exercise")), list = solved();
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
      if (!a.dataset.first) a.dataset.first = a.textContent;
      if (!any) { a.textContent = a.dataset.first; a.href = urls[0] || a.href; return; }
      var link = next && document.querySelector("a[data-progress='" + next + "'] .t");
      a.href = next || urls[0];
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
