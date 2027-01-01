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
    nextDone: "Completed!", nextGo: "Next",
    revealClosed: "Open after solving: What you saw", revealOpen: "What you saw",
    themeLight: "Switch to light theme", themeDark: "Switch to dark theme",
    intro: "Intro", wrapUp: "Wrap-up",
    modeAll: "Show all", modeSteps: "Step by step",
    symbols: "Symbols", symbolsClose: "Close symbols",
    stepTable: "Show full step table", stepTableOpen: "Hide step table",
    prevStep: "Previous", nextStep: "Next",
    focusIde: "Expand workspace", showLesson: "Show lesson",
    checklistTitle: "Coding checklist",
    phaseIdea: "Idea", phaseModel: "Model", phaseTrace: "Trace", phaseCode: "Code", phasePost: "Results",
    goCode: "Open IDE →", nextToResults: "View Results & Try It →",
    solGuard: "Try running your code at least once before opening the solution.",
    solOpenAnyway: "Show solution anyway",
    tierIndep: "★ Solved independently", tierGuided: "Solved with solution",
    jumpTodo: "Go to code", jumpTodoTitle: "Focus the matching # TODO line in the editor",
    checkOk: "Correct!", checkNo: "Not quite — the right answer is highlighted."
  } : {
    confirmReset: "Bu tarayıcıdaki bütün ilerleme silinsin mi?", deleted: "Silindi",
    done: "Bu öğreticiyi tamamladınız.", solved: function (k, n) { return "Alıştırmalar: " + k + " / " + n + " çözüldü."; },
    mark: "Bitirdiyseniz işaretleyin; ilerlemeniz bu tarayıcıda saklanır.",
    unmark: "İşareti kaldır", markAnyway: "Yine de tamamladım", markDone: "Tamamladım",
    goOn: "Devam et", review: "Baştan gözden geçir", tutorials: function (n, m) { return n + " / " + m + " öğretici"; },
    carried: "Bu adım, önceki adımdaki kendi çalışmanızla başlıyor.",
    carriedPage: "Bu adım, önceki öğreticideki kendi çalışmanızla başlıyor.",
    nextDone: "Tamamlandı!", nextGo: "Sonraki",
    revealClosed: "Alıştırmayı çözdükten sonra açın: Ne gördünüz?", revealOpen: "Ne gördünüz",
    themeLight: "Açık temaya geç", themeDark: "Koyu temaya geç",
    intro: "Giriş", wrapUp: "Sonuç",
    modeAll: "Tümü", modeSteps: "Adım adım",
    symbols: "Semboller", symbolsClose: "Sembolleri kapat",
    stepTable: "Tam adım tablosunu göster", stepTableOpen: "Adım tablosunu gizle",
    prevStep: "Önceki", nextStep: "Sonraki",
    focusIde: "Çalışma alanını büyüt", showLesson: "Dersi göster",
    checklistTitle: "Kodlama adımları",
    phaseIdea: "Fikir", phaseModel: "Model", phaseTrace: "İzle", phaseCode: "Kodla", phasePost: "Sonuç",
    goCode: "Kodla →", nextToResults: "Sonuç ve Deneyin'e geç →",
    solGuard: "Çözümü açmadan önce kodunuzu en az 1 kez çalıştırmanız önerilir.",
    solOpenAnyway: "Yine de çözümü göster",
    tierIndep: "★ Bağımsız çözüldü", tierGuided: "Çözüm yardımıyla çözüldü",
    jumpTodo: "Koda git", jumpTodoTitle: "Editörde ilgili # TODO satırına odaklan",
    checkOk: "Doğru!", checkNo: "Tam değil — doğru yanıt işaretlendi."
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
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "{}");
      return { pages: s.pages || {}, ex: s.ex || {}, attempts: s.attempts || {}, peeked: s.peeked || {}, tiers: s.tiers || {} };
    } catch (e) {
      return { pages: {}, ex: {}, attempts: {}, peeked: {}, tiers: {} };
    }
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

  // Sync theme & lesson symbol glossary to embedded IDE frames as soon as they report ready
  var plainSymCache = null;
  function buildPlainSymbolMap() {
    if (plainSymCache) return plainSymCache;
    var out = {};
    var scratch = document.createElement("div");
    function txtOf(html) {
      scratch.innerHTML = html || "";
      return (scratch.textContent || "").replace(/\s+/g, " ").trim();
    }
    var keys = Object.keys(symMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], entry = symMap[k];
      if (!entry) continue;
      out[k] = { title: txtOf(entry.keyHtml) || k, def: txtOf(entry.defHtml) };
    }
    plainSymCache = out;
    return out;
  }
  function sendSymbolsToFrame(fr) {
    if (!fr || !fr.contentWindow || !Object.keys(symMap).length) return;
    try { fr.contentWindow.postMessage({ type: "computr:symbols", map: buildPlainSymbolMap() }, "*"); } catch (err) { }
  }
  window.addEventListener("message", function (e) {
    if (!e.data || e.data.type !== "computr:ready") return;
    var theme = currentTheme();
    Array.prototype.forEach.call(document.querySelectorAll("iframe.computr-frame"), function (fr) {
      try {
        if (fr.contentWindow === e.source) {
          fr.contentWindow.postMessage({ type: "computr:theme", theme: theme }, "*");
          sendSymbolsToFrame(fr);
        }
      } catch (err) { }
    });
  });

  // spoiler guard on "## Ne gördünüz" / "## What you saw" / "## Belady anomalisi" when the page has exercises
  var revealEl = null;
  if (page && blocks.length) {
    Array.prototype.forEach.call(document.querySelectorAll(".lesson h2"), function (h) {
      if (revealEl) return;
      var txt = (h.textContent || "").trim();
      if (!/^(Ne gördünüz|What you saw|Belady anomalisi|Belady's anomaly)$/i.test(txt)) return;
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

  // 2. Parse symbol glossary cards (.sym-card / .sym-grid) + build symMap for inline hover tooltips
  var pageSymGrid = null;
  var symTitle = "";
  var symCards = [];
  var symMap = {};
  var symMultiKeys = [];
  var duoBarHasSym = false;
  function registerSymToken(tok, entry) {
    if (!tok) return;
    var norm = tok.replace(/\u2212/g, "-");
    if (!symMap[tok]) symMap[tok] = entry;
    if (norm !== tok && !symMap[norm]) symMap[norm] = entry;
    if (/[\s=(\[.]/.test(tok)) {
      if (symMultiKeys.indexOf(tok) < 0) symMultiKeys.push(tok);
      if (norm !== tok && symMultiKeys.indexOf(norm) < 0) symMultiKeys.push(norm);
    }
    if (/^[A-Za-z_]\w*\s*-\s*[A-Za-z_]\w*$/.test(norm)) {
      var compact = norm.replace(/\s+/g, "");
      if (compact !== norm) {
        if (!symMap[compact]) symMap[compact] = entry;
        if (symMultiKeys.indexOf(compact) < 0) symMultiKeys.push(compact);
      }
    }
    var idxMatch = /^([A-Za-z_][A-Za-z0-9_]*)\[([A-Za-z_][A-Za-z0-9_]*)\]$/.exec(norm);
    if (idxMatch && !symMap[idxMatch[1]]) symMap[idxMatch[1]] = entry;
    var fnMatch = /^([A-Za-z_][A-Za-z0-9_.]*[A-Za-z0-9_])\([^)]*\)$/.exec(norm);
    if (fnMatch) {
      if (!symMap[fnMatch[1]]) symMap[fnMatch[1]] = entry;
      if (/\./.test(fnMatch[1]) && symMultiKeys.indexOf(fnMatch[1]) < 0) symMultiKeys.push(fnMatch[1]);
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll(".lesson .prose h3"), function (h) {
    var txt = (h.textContent || "").trim();
    if (!/^(Semboller ve değişkenler|Symbols and variables)$/i.test(txt)) return;
    var next = h.nextElementSibling, intro = null, ul = null;
    if (next && next.tagName === "P") { intro = next; next = next.nextElementSibling; }
    if (next && next.tagName === "UL") ul = next;
    if (!ul) return;
    var card = document.createElement("div");
    card.className = "sym-card";
    var dl = document.createElement("dl");
    dl.className = "sym-grid";
    Array.prototype.forEach.call(ul.children, function (li) {
      if (li.tagName !== "LI") return;
      var first = li.firstElementChild;
      if (first && first.tagName === "STRONG") {
        var dt = document.createElement("dt");
        dt.className = "sym-k";
        var dd = document.createElement("dd");
        dd.className = "sym-v";
        while (first.firstChild) dt.appendChild(first.firstChild);
        // Strip trailing colon/whitespace inside <dt>
        for (var c = dt.lastChild; c; c = c.previousSibling) {
          if (c.nodeType === 3) {
            c.nodeValue = c.nodeValue.replace(/[:：\s]+$/, "");
            if (c.nodeValue) break;
          } else if (c.nodeType === 1) {
            break;
          }
        }
        li.removeChild(first);
        while (li.firstChild) dd.appendChild(li.firstChild);
        // Strip leading colon/whitespace inside <dd>
        while (dd.firstChild && dd.firstChild.nodeType === 3) {
          var v = dd.firstChild.nodeValue.replace(/^[:：\s]+/, "");
          if (v) { dd.firstChild.nodeValue = v; break; }
          dd.removeChild(dd.firstChild);
        }
        var entry = { keyHtml: dt.innerHTML, defHtml: dd.innerHTML };
        Array.prototype.forEach.call(dt.querySelectorAll("code"), function (codeEl) {
          registerSymToken((codeEl.textContent || "").trim(), entry);
        });
        dl.appendChild(dt);
        dl.appendChild(dd);
      } else {
        var ddFull = document.createElement("dd");
        ddFull.className = "sym-v sym-full";
        while (li.firstChild) ddFull.appendChild(li.firstChild);
        dl.appendChild(ddFull);
      }
    });
    h.classList.add("sym-head");
    ul.parentNode.insertBefore(card, h);
    card.appendChild(h);
    if (intro) { intro.classList.add("sym-intro"); card.appendChild(intro); }
    card.appendChild(dl);
    ul.parentNode.removeChild(ul);
    symCards.push(card);
    if (!pageSymGrid) { pageSymGrid = dl; symTitle = txt; }
  });

  // 2b. Inline hover/focus/tap symbol tooltips (.sym-ref & .sym-tip)
  if (Object.keys(symMap).length > 0) {
    (function setupSymTooltips() {
      symMultiKeys.sort(function (a, b) { return b.length - a.length; });
      function matchSymbols(raw) {
        var s = String(raw || "").trim();
        if (!s || s.length > 60) return [];
        if (/^[A-Za-z0-9_.\-\/]+\.(?:py|c|h|js|mjs|json|md|txt|html|css)$/i.test(s) || /^[\w.-]+\/[\w./-]+$/.test(s)) return [];
        var norm = s.replace(/\u2212/g, "-");
        if (Object.prototype.hasOwnProperty.call(symMap, s)) return [symMap[s]];
        if (Object.prototype.hasOwnProperty.call(symMap, norm)) return [symMap[norm]];
        var found = [];
        function addEntry(entry) {
          if (!entry || found.length >= 6) return;
          if (found.indexOf(entry) < 0) found.push(entry);
        }
        var work = norm;
        for (var i = 0; i < symMultiKeys.length && found.length < 6; i++) {
          var mk = symMultiKeys[i];
          var pos = 0;
          var needLeft = /^[A-Za-z0-9_]/.test(mk);
          var needRight = /[A-Za-z0-9_]$/.test(mk);
          while (pos <= work.length - mk.length && found.length < 6) {
            var idx = work.indexOf(mk, pos);
            if (idx < 0) break;
            var end = idx + mk.length;
            var okLeft = !needLeft || idx === 0 || !/[A-Za-z0-9_]/.test(work.charAt(idx - 1));
            var okRight = !needRight || end === work.length || !/[A-Za-z0-9_]/.test(work.charAt(end));
            if (okLeft && okRight) {
              addEntry(symMap[mk]);
              work = work.slice(0, idx) + Array(mk.length + 1).join(" ") + work.slice(end);
            }
            pos = end;
          }
        }
        var stripped = work.replace(/'[^']*'|"[^"]*"/g, " ");
        var re = /(^|[^A-Za-z_Δλση])(Δ[A-Za-z0-9_]+|[A-Za-z_][A-Za-z0-9_]*|[λΔση])(?![A-Za-z0-9_])/g;
        var m;
        while ((m = re.exec(stripped)) && found.length < 6) {
          var tok = m[2];
          if (tok.length === 1 && /\d$/.test(m[1])) continue;
          if (Object.prototype.hasOwnProperty.call(symMap, tok)) addEntry(symMap[tok]);
        }
        return found;
      }

      var tagged = 0;
      var blockSeen = [];
      function seenInBlock(block, key) {
        for (var bi = 0; bi < blockSeen.length; bi++) {
          if (blockSeen[bi].el === block) {
            if (blockSeen[bi].map[key]) return true;
            blockSeen[bi].map[key] = true;
            return false;
          }
        }
        var m = {}; m[key] = true;
        blockSeen.push({ el: block, map: m });
        return false;
      }
      Array.prototype.forEach.call(document.querySelectorAll(".lesson .prose code"), function (codeEl) {
        if (codeEl.closest("pre, .sym-card, .sym-pop, .stepper")) return;
        var rawTxt = (codeEl.textContent || "").trim();
        if (!rawTxt || rawTxt.length > 24) return;
        var matches = matchSymbols(rawTxt);
        if (!matches.length || matches.length > 2) return;
        var block = codeEl.closest("p, li, td, blockquote") || codeEl.parentNode;
        var key = matches.map(function (en) { return en.keyHtml; }).join("|");
        if (seenInBlock(block, key)) return;
        codeEl.classList.add("sym-ref");
        codeEl._symMatches = matches;
        tagged++;
      });
      if (!tagged) return;

      var tip = document.createElement("div");
      tip.className = "sym-tip";
      tip.setAttribute("role", "tooltip");
      tip.hidden = true;
      document.body.appendChild(tip);

      var activeAnchor = null, pinned = false, hideTimer = null, showTimer = null;

      function clearShow() {
        if (showTimer) { clearTimeout(showTimer); showTimer = null; }
      }
      function clearHide() {
        if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      }
      function hideTip() {
        clearShow();
        clearHide();
        tip.hidden = true;
        tip.style.visibility = "";
        if (activeAnchor) {
          activeAnchor.classList.remove("sym-active");
          activeAnchor = null;
        }
        pinned = false;
      }
      function scheduleHide() {
        clearShow();
        if (pinned) return;
        clearHide();
        hideTimer = setTimeout(hideTip, 120);
      }
      function positionTip(el) {
        var rect = el.getBoundingClientRect();
        var vw = window.innerWidth, vh = window.innerHeight;
        var tipW = tip.offsetWidth, tipH = tip.offsetHeight;
        var top = rect.top - tipH - 8;
        if (top < 12) top = rect.bottom + 8;
        if (top + tipH > vh - 12) top = Math.max(12, vh - tipH - 12);
        var left = rect.left + (rect.width / 2) - (tipW / 2);
        left = Math.max(12, Math.min(vw - tipW - 12, left));
        tip.style.top = Math.round(top) + "px";
        tip.style.left = Math.round(left) + "px";
      }
      function showTip(el, isPin) {
        clearHide();
        if (activeAnchor && activeAnchor !== el) activeAnchor.classList.remove("sym-active");
        activeAnchor = el;
        if (isPin) pinned = true;
        el.classList.add("sym-active");
        var dl = document.createElement("dl");
        dl.className = "sym-tip-list";
        el._symMatches.forEach(function (entry) {
          var dt = document.createElement("dt");
          dt.className = "sym-k";
          dt.innerHTML = entry.keyHtml;
          var dd = document.createElement("dd");
          dd.className = "sym-v";
          dd.innerHTML = entry.defHtml;
          dl.appendChild(dt);
          dl.appendChild(dd);
        });
        tip.innerHTML = "";
        tip.appendChild(dl);
        tip.style.visibility = "hidden";
        tip.hidden = false;
        positionTip(el);
        tip.style.visibility = "visible";
      }

      var proseEls = document.querySelectorAll(".lesson .prose");
      Array.prototype.forEach.call(proseEls, function (prose) {
        prose.addEventListener("mouseover", function (e) {
          var ref = e.target.closest && e.target.closest("code.sym-ref");
          if (!ref || !ref._symMatches) return;
          if (pinned && activeAnchor !== ref) return;
          clearHide();
          if (activeAnchor === ref && !tip.hidden) return;
          clearShow();
          showTimer = setTimeout(function () { showTip(ref, false); }, 200);
        });
        prose.addEventListener("mouseout", function (e) {
          var ref = e.target.closest && e.target.closest("code.sym-ref");
          if (!ref) return;
          var rel = e.relatedTarget;
          if (rel && (ref.contains(rel) || tip.contains(rel))) return;
          clearShow();
          scheduleHide();
        });
        prose.addEventListener("focusin", function (e) {
          var ref = e.target.closest && e.target.closest("code.sym-ref");
          if (!ref || !ref._symMatches) return;
          showTip(ref, false);
        });
        prose.addEventListener("focusout", function (e) {
          var ref = e.target.closest && e.target.closest("code.sym-ref");
          if (!ref) return;
          var rel = e.relatedTarget;
          if (rel && tip.contains(rel)) return;
          scheduleHide();
        });
        prose.addEventListener("click", function (e) {
          var ref = e.target.closest && e.target.closest("code.sym-ref");
          if (!ref || !ref._symMatches) return;
          if (ref.closest("a, button, summary")) return;
          e.stopPropagation();
          if (pinned && activeAnchor === ref) hideTip();
          else showTip(ref, true);
        });
      });

      tip.addEventListener("mouseenter", clearHide);
      tip.addEventListener("mouseleave", scheduleHide);
      document.addEventListener("click", function (e) {
        if (tip.hidden) return;
        if (tip.contains(e.target) || (e.target.closest && e.target.closest("code.sym-ref"))) return;
        hideTip();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !tip.hidden) hideTip();
      });
      window.addEventListener("scroll", function () { if (!tip.hidden) hideTip(); }, { passive: true });
      window.addEventListener("resize", function () { if (!tip.hidden) hideTip(); });
      Array.prototype.forEach.call(document.querySelectorAll("iframe.computr-frame"), sendSymbolsToFrame);
    })();
  }

  // 3. Collapse duplicate static trace tables immediately after .stepper
  Array.prototype.forEach.call(document.querySelectorAll(".lesson .stepper"), function (st) {
    var next = st.nextElementSibling;
    if (!next || next.tagName !== "DIV" || !next.classList.contains("table")) return;
    var det = document.createElement("details"), sum = document.createElement("summary"), body = document.createElement("div");
    det.className = "trace-table"; body.className = "trace-table-body";
    sum.textContent = L.stepTable;
    det.addEventListener("toggle", function () { sum.textContent = det.open ? L.stepTableOpen : L.stepTable; });
    st.parentNode.insertBefore(det, next);
    body.appendChild(next);
    det.appendChild(sum);
    det.appendChild(body);
  });

  // 4. (Removed auto-collapse of "Why?" / "Neden?" h3 sections so causal explanations stay visible)

  // 4b. Inline active-recall quick checks (:::check / .mcheck)
  Array.prototype.forEach.call(document.querySelectorAll(".lesson .mcheck"), function (box) {
    var opts = Array.prototype.slice.call(box.querySelectorAll(".mc-opt"));
    var fb = box.querySelector(".mc-fb");
    var why = box.querySelector(".mc-why");
    opts.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ok = btn.getAttribute("data-ok") === "1";
        opts.forEach(function (b) {
          b.classList.remove("is-ok", "is-bad");
          if (b.getAttribute("data-ok") === "1") b.classList.add("is-ok");
        });
        if (!ok) btn.classList.add("is-bad");
        if (fb) {
          fb.hidden = false;
          fb.className = "mc-fb " + (ok ? "ok" : "bad");
          fb.textContent = (ok ? "✓ " : "✗ ") + (ok ? L.checkOk : L.checkNo);
        }
        if (why) why.hidden = false;
      });
    });
  });

  // 5. Interactive coding checklist (.todo-list) persisted in localStorage
  var CHECKS_KEY = "learn:checks";
  var checksStore = (function () {
    try { return JSON.parse(localStorage.getItem(CHECKS_KEY) || "{}") || {}; } catch (e) { return {}; }
  })();
  function saveChecks() { try { localStorage.setItem(CHECKS_KEY, JSON.stringify(checksStore)); } catch (e) { } }
  if (page) {
    var todoCounter = 0;
    Array.prototype.forEach.call(document.querySelectorAll(".lesson .duo"), function (duo) {
      var stage = duo.querySelector(".duo-stage");
      var pre = duo.querySelector(".duo-pre");
      if (!stage || !pre || !stage.querySelector(".computr")) return;
      var h2s = pre.querySelectorAll("h2");
      var lastH2 = h2s.length ? h2s[h2s.length - 1] : null;
      var ols = pre.querySelectorAll("ol");
      var target = null;
      for (var k = 0; k < ols.length; k++) {
        var ol = ols[k];
        if (ol.closest(".deep-dive, .sym-card")) continue;
        if (lastH2 && !(lastH2.compareDocumentPosition(ol) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        var directLis = Array.prototype.filter.call(ol.children, function (el) { return el.tagName === "LI"; });
        if (directLis.length >= 2) { target = ol; break; }
      }
      if (!target) return;
      target.classList.add("todo-list");
      target.setAttribute("aria-label", L.checklistTitle);
      var pageChecks = checksStore[page] || {};
      Array.prototype.forEach.call(target.children, function (li) {
        if (li.tagName !== "LI") return;
        var idx = todoCounter++;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "todo-chk";
        var body = document.createElement("div");
        body.className = "todo-body";
        while (li.firstChild) body.appendChild(li.firstChild);
        var jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "todo-jump";
        jumpBtn.textContent = "↳ " + L.jumpTodo;
        jumpBtn.title = L.jumpTodoTitle;
        jumpBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          var fr = duo.querySelector("iframe.computr-frame");
          if (fr && fr.contentWindow) {
            try { fr.contentWindow.postMessage({ type: "computr:jump-todo", index: idx }, "*"); } catch (err) { }
          }
        });
        li.appendChild(btn);
        li.appendChild(body);
        li.appendChild(jumpBtn);
        function paintItem(checked) {
          li.classList.toggle("is-checked", checked);
          btn.setAttribute("aria-pressed", String(checked));
          btn.textContent = checked ? "✓" : String(idx + 1);
        }
        function toggleItem() {
          var next = !li.classList.contains("is-checked");
          paintItem(next);
          if (!checksStore[page]) checksStore[page] = {};
          if (next) checksStore[page][idx] = true; else delete checksStore[page][idx];
          saveChecks();
        }
        paintItem(!!pageChecks[idx]);
        btn.addEventListener("click", function (e) { e.stopPropagation(); toggleItem(); });
        li.addEventListener("click", function (e) {
          if (e.target.closest("a, button, summary, input")) return;
          var sel = window.getSelection && String(window.getSelection());
          if (sel && sel.trim().length) return;
          toggleItem();
        });
      });
    });
  }

  // 6. Single-.duo stepped/tabbed left column + sticky .duo-bar + symbols popover + focus mode
  var postTabBtn = null, goToPostStep = null, isAtPostStep = null;
  var duoList = document.querySelectorAll(".lesson .duo");
  if (duoList.length === 1) {
    (function setupSteppedDuo(duo) {
      var pre = duo.querySelector(".duo-pre");
      var stage = duo.querySelector(".duo-stage");
      var post = duo.querySelector(".duo-post");
      if (!pre || !stage || !post) return;

      var steps = [];
      function makePane(nodes, kind, h2El) {
        var pane = document.createElement("div");
        pane.className = "step-pane";
        pane.setAttribute("data-step-idx", String(steps.length));
        pane.setAttribute("data-step-kind", kind);
        nodes.forEach(function (n) { pane.appendChild(n); });
        var title = kind === "intro" ? L.intro : kind === "post" ? L.wrapUp : "";
        if (h2El) title = (h2El.textContent || "").trim() || title;
        steps.push({ label: title, title: title, el: pane, kind: kind });
        return pane;
      }

      // Group .duo-pre children by H2
      var preGroups = [];
      var curNodes = [], curH2 = null;
      var preChildren = Array.prototype.slice.call(pre.childNodes);
      preChildren.forEach(function (n) {
        if (n.nodeType === 1 && n.tagName === "H2") {
          if (curH2 || curNodes.some(function (x) { return x.nodeType === 1; })) {
            preGroups.push({ nodes: curNodes, h2: curH2 });
          }
          curH2 = n; curNodes = [n];
        } else {
          curNodes.push(n);
        }
      });
      if (curH2 || curNodes.some(function (x) { return x.nodeType === 1; })) {
        preGroups.push({ nodes: curNodes, h2: curH2 });
      }
      var prePanes = preGroups.map(function (g, idx) {
        var isLast = idx === preGroups.length - 1;
        var kind = !g.h2 ? "intro" : (isLast ? "code" : "concept");
        return makePane(g.nodes, kind, g.h2);
      });
      prePanes.forEach(function (p) { pre.appendChild(p); });

      // Group .duo-post children: hints stay attached to the code step; H2+ becomes wrap-up pane
      var postChildren = Array.prototype.slice.call(post.childNodes);
      var hintNodes = [], postNodes = [], seenPostH2 = false, firstPostH2 = null;
      postChildren.forEach(function (n) {
        if (!seenPostH2 && n.nodeType === 1 && (n.tagName === "H2" || n.classList.contains("reveal"))) {
          seenPostH2 = true;
          if (n.tagName === "H2") firstPostH2 = n;
        }
        if (seenPostH2) postNodes.push(n); else hintNodes.push(n);
      });
      var hintsWrap = null;
      if (hintNodes.some(function (x) { return x.nodeType === 1; })) {
        hintsWrap = document.createElement("div");
        hintsWrap.className = "step-hints";
        hintNodes.forEach(function (n) { hintsWrap.appendChild(n); });
        post.appendChild(hintsWrap);
      }
      if (postNodes.some(function (x) { return x.nodeType === 1; })) {
        var postPane = makePane(postNodes, "post", firstPostH2);
        // Prefer short "Wrap-up" / "Sonuç" label for tab; keep full heading as tooltip
        steps[steps.length - 1].label = L.wrapUp;
        if (!firstPostH2) steps[steps.length - 1].title = L.wrapUp;
        post.appendChild(postPane);
      }

      if (steps.length < 3) {
        // Restore normal flow if fewer than 3 steps
        return;
      }

      // Number every h2 phase badge
      steps.forEach(function (st, idx) {
        var h2 = st.el.querySelector(":scope > h2");
        if (h2) h2.setAttribute("data-step-num", (idx + 1 < 10 ? "0" : "") + (idx + 1));
      });

      // Split study panes that contain 2+ direct H3 sub-sections into 1-idea micro-cards
      steps.forEach(function (st) {
        if (st.kind === "code" || st.kind === "post") return;
        if (st.el.querySelector(".stepper")) return;
        var kids = Array.prototype.slice.call(st.el.childNodes);
        var h3Positions = [];
        for (var ki = 0; ki < kids.length; ki++) {
          if (kids[ki].nodeType === 1 && kids[ki].tagName === "H3") h3Positions.push(ki);
        }
        if (h3Positions.length < 2) return;
        var trailingNodes = [];
        var firstH3Pos = h3Positions[0];
        var cards = [], labels = [];
        for (var hi = 0; hi < h3Positions.length; hi++) {
          var start = h3Positions[hi];
          var end = hi + 1 < h3Positions.length ? h3Positions[hi + 1] : kids.length;
          var h3El = kids[start];
          var rawTitle = (h3El.textContent || "").trim().replace(/^\d+\.\s*/, "");
          var words = rawTitle.split(/\s+/).filter(Boolean);
          var pillLabel = words.slice(0, 3).join(" ").replace(/[:?,.;]+$/, "");
          if (pillLabel.length > 22) pillLabel = words.slice(0, 2).join(" ").replace(/[:?,.;]+$/, "");
          labels.push(pillLabel || rawTitle);
          var card = document.createElement("div");
          card.className = "micro-card";
          card.setAttribute("data-sub-idx", String(hi));
          for (var ci = start; ci < end; ci++) {
            var nd = kids[ci];
            if (nd.nodeType === 1 && nd.classList.contains("sym-card")) {
              trailingNodes.push(nd);
            } else {
              card.appendChild(nd);
            }
          }
          cards.push(card);
        }
        var bar = document.createElement("div");
        bar.className = "micro-bar";
        var pillsWrap = document.createElement("div");
        pillsWrap.className = "micro-pills";
        var btns = labels.map(function (lb, bi) {
          var pb = document.createElement("button");
          pb.type = "button";
          pb.className = "micro-pill";
          pb.textContent = (bi + 1) + " · " + lb;
          pillsWrap.appendChild(pb);
          return pb;
        });
        var countEl = document.createElement("span");
        countEl.className = "micro-count";
        bar.appendChild(pillsWrap);
        bar.appendChild(countEl);
        // Append bar, cards, and any trailing .sym-card after fixed intro nodes
        st.el.appendChild(bar);
        cards.forEach(function (c) { st.el.appendChild(c); });
        trailingNodes.forEach(function (t) { st.el.appendChild(t); });
        st.sub = {
          cards: cards, btns: btns, labels: labels, bar: bar, countEl: countEl, idx: 0,
          set: function (k) {
            k = Math.max(0, Math.min(cards.length - 1, k));
            st.sub.idx = k;
            cards.forEach(function (c, i) { c.hidden = (i !== k); });
            btns.forEach(function (b, i) {
              b.classList.toggle("active", i === k);
              b.setAttribute("aria-pressed", String(i === k));
            });
            countEl.textContent = (k + 1) + " / " + cards.length;
          }
        };
        btns.forEach(function (b, bi) {
          b.addEventListener("click", function () {
            st.sub.set(bi);
            updateFootNav(activeIdx);
          });
        });
      });

      // Short canonical phase labels for single-row tab strip (full title remains in tooltip + H2)
      function shortLabel(st, idx) {
        if (st.kind === "code") return L.phaseCode;
        if (st.kind === "post") return L.phasePost;
        if (st.el.querySelector(".stepper")) return L.phaseTrace;
        if (idx === 0) return L.phaseIdea;
        if (idx === 1) return L.phaseModel;
        var words = (st.title || "").split(/\s+/).filter(Boolean);
        var out = words.slice(0, 2).join(" ").replace(/[:?,.;]+$/, "");
        if (out.length > 15) out = words[0].replace(/[:?,.;]+$/, "");
        return out || st.label;
      }

      // Build compact single-row .duo-bar
      var bar = document.createElement("div");
      bar.className = "duo-bar";

      var tabsEl = document.createElement("div");
      tabsEl.className = "duo-tabs";
      tabsEl.setAttribute("role", "tablist");
      var codeStepIdx = -1, postStepIdx = -1;
      var tabBtns = steps.map(function (st, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "duo-tab" + (st.kind === "code" ? " is-code" : st.kind === "post" ? " is-post" : "");
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", "false");
        b.title = st.title;
        var n = document.createElement("span"); n.className = "dt-n"; n.textContent = String(idx + 1);
        var t = document.createElement("span"); t.className = "dt-t"; t.textContent = shortLabel(st, idx);
        b.appendChild(n); b.appendChild(t);
        if (st.kind === "code") codeStepIdx = idx;
        if (st.kind === "post") {
          postStepIdx = idx;
          postTabBtn = b;
          if (page && store.pages[page]) b.classList.add("is-ready");
        }
        tabsEl.appendChild(b);
        return b;
      });
      bar.appendChild(tabsEl);

      var acts = document.createElement("div");
      acts.className = "duo-acts";

      var goCodeBtn = null;
      if (codeStepIdx >= 0) {
        goCodeBtn = document.createElement("button");
        goCodeBtn.type = "button";
        goCodeBtn.className = "duo-act duo-go-code";
        goCodeBtn.textContent = L.goCode;
        acts.appendChild(goCodeBtn);
      }

      var symBtn = null, symPop = null;
      if (pageSymGrid) {
        duoBarHasSym = true;
        symBtn = document.createElement("button");
        symBtn.type = "button";
        symBtn.className = "duo-act duo-sym-btn";
        symBtn.setAttribute("aria-expanded", "false");
        symBtn.textContent = "Σ " + L.symbols;
        acts.appendChild(symBtn);

        symPop = document.createElement("div");
        symPop.className = "sym-pop";
        symPop.hidden = true;
        var popHead = document.createElement("div");
        popHead.className = "sym-pop-head";
        var popTitle = document.createElement("span");
        popTitle.textContent = symTitle || L.symbols;
        var popClose = document.createElement("button");
        popClose.type = "button";
        popClose.className = "sym-pop-x";
        popClose.textContent = "×";
        popClose.setAttribute("aria-label", L.symbolsClose);
        popHead.appendChild(popTitle);
        popHead.appendChild(popClose);
        symPop.appendChild(popHead);
        symPop.appendChild(pageSymGrid.cloneNode(true));

        function setSymOpen(open) {
          symPop.hidden = !open;
          symBtn.setAttribute("aria-expanded", String(open));
          symBtn.classList.toggle("active", open);
        }
        symBtn.addEventListener("click", function (e) { e.stopPropagation(); setSymOpen(symPop.hidden); });
        popClose.addEventListener("click", function () { setSymOpen(false); });
        document.addEventListener("click", function (e) {
          if (!symPop.hidden && !symPop.contains(e.target) && e.target !== symBtn) setSymOpen(false);
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && !symPop.hidden) setSymOpen(false);
        });
      }

      var modeBtn = document.createElement("button");
      modeBtn.type = "button";
      modeBtn.className = "duo-act duo-mode-btn";
      acts.appendChild(modeBtn);

      var focusBtn = document.createElement("button");
      focusBtn.type = "button";
      focusBtn.className = "duo-act duo-focus-btn";
      focusBtn.title = L.focusIde;
      focusBtn.setAttribute("aria-label", L.focusIde);
      focusBtn.textContent = "⤢";
      acts.appendChild(focusBtn);

      bar.appendChild(acts);
      if (symPop) bar.appendChild(symPop);
      duo.insertBefore(bar, pre);

      // Focus toggle button inside stage (visible only when .duo.duo-focus)
      var unfocusBtn = document.createElement("button");
      unfocusBtn.type = "button";
      unfocusBtn.className = "duo-unfocus";
      unfocusBtn.textContent = "← " + L.showLesson;
      stage.insertBefore(unfocusBtn, stage.firstChild);

      focusBtn.addEventListener("click", function () { duo.classList.toggle("duo-focus"); });
      unfocusBtn.addEventListener("click", function () { duo.classList.remove("duo-focus"); });

      // Footer prev/next nav
      var foot = document.createElement("div");
      foot.className = "duo-foot";
      var prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "duo-nav prev";
      var nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "duo-nav next";
      foot.appendChild(prevBtn);
      foot.appendChild(nextBtn);
      duo.appendChild(foot);

      var MODE_KEY = "learn:step-mode";
      var POS_KEY = "learn:step-pos";
      var mode = (function () {
        try { var m = localStorage.getItem(MODE_KEY); return m === "all" ? "all" : "steps"; } catch (e) { return "steps"; }
      })();
      var posStore = (function () {
        try { return JSON.parse(localStorage.getItem(POS_KEY) || "{}") || {}; } catch (e) { return {}; }
      })();
      var savedIdx = (page && typeof posStore[page] === "number") ? posStore[page] : 0;
      var activeIdx = Math.max(0, Math.min(steps.length - 1, savedIdx));

      function savePos(idx) {
        if (!page) return;
        posStore[page] = idx;
        try { localStorage.setItem(POS_KEY, JSON.stringify(posStore)); } catch (e) { }
      }

      function paintTabs(idx) {
        tabBtns.forEach(function (b, i) {
          var on = i === idx;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        });
      }

      function updateFootNav(idx) {
        var cur = steps[idx];
        if (cur && cur.sub && cur.sub.idx > 0) {
          prevBtn.hidden = false;
          prevBtn.textContent = "← " + L.prevStep + ": " + cur.sub.idx + "/" + cur.sub.cards.length + " " + cur.sub.labels[cur.sub.idx - 1];
        } else if (idx > 0) {
          prevBtn.hidden = false;
          prevBtn.textContent = "← " + L.prevStep + ": " + shortLabel(steps[idx - 1], idx - 1);
        } else {
          prevBtn.hidden = true;
        }
        if (cur && cur.sub && cur.sub.idx < cur.sub.cards.length - 1) {
          nextBtn.hidden = false;
          nextBtn.textContent = L.nextStep + ": " + (cur.sub.idx + 2) + "/" + cur.sub.cards.length + " " + cur.sub.labels[cur.sub.idx + 1] + " →";
        } else if (idx < steps.length - 1) {
          nextBtn.hidden = false;
          nextBtn.textContent = L.nextStep + ": " + shortLabel(steps[idx + 1], idx + 1) + " →";
        } else {
          nextBtn.hidden = true;
        }
      }

      function setStep(idx, opts) {
        idx = Math.max(0, Math.min(steps.length - 1, idx));
        activeIdx = idx;
        savePos(idx);
        paintTabs(idx);
        var isStudy = (mode === "steps" && steps[idx].kind !== "code" && steps[idx].kind !== "post");
        duo.classList.toggle("duo-study", isStudy);
        if (isStudy) duo.classList.remove("duo-focus");
        if (mode === "steps") {
          steps.forEach(function (st, i) { st.el.hidden = (i !== idx); });
          var cur = steps[idx];
          if (cur.sub) {
            cur.sub.bar.hidden = false;
            var wantSub = (opts && opts.sub === "last") ? cur.sub.cards.length - 1
              : (opts && typeof opts.sub === "number") ? opts.sub : 0;
            cur.sub.set(wantSub);
          }
          if (hintsWrap) hintsWrap.hidden = (cur.kind !== "code");
          foot.hidden = false;
          updateFootNav(idx);
          if (opts && opts.scroll) {
            var top = duo.getBoundingClientRect().top;
            if (top < 0) duo.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        } else {
          steps.forEach(function (st) {
            st.el.hidden = false;
            if (st.sub) {
              st.sub.bar.hidden = true;
              st.sub.cards.forEach(function (c) { c.hidden = false; });
            }
          });
          if (hintsWrap) hintsWrap.hidden = false;
          foot.hidden = true;
          if (opts && opts.scroll) {
            steps[idx].el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }

      if (goCodeBtn) goCodeBtn.addEventListener("click", function () { setStep(codeStepIdx, { scroll: true }); });
      if (postStepIdx >= 0) {
        goToPostStep = function () {
          if (mode === "steps" && activeIdx !== postStepIdx) {
            setStep(postStepIdx, { scroll: true });
            return true;
          }
          return false;
        };
        isAtPostStep = function () { return mode !== "steps" || activeIdx === postStepIdx; };
      }

      function applyMode(newMode) {
        mode = newMode;
        duo.classList.toggle("duo-stepped", mode === "steps");
        modeBtn.textContent = mode === "steps" ? L.modeAll : L.modeSteps;
        try { localStorage.setItem(MODE_KEY, mode); } catch (e) { }
        setStep(activeIdx, { scroll: false });
      }

      tabBtns.forEach(function (b, idx) {
        b.addEventListener("click", function () { setStep(idx, { scroll: true, sub: 0 }); });
      });
      prevBtn.addEventListener("click", function () {
        var cur = steps[activeIdx];
        if (mode === "steps" && cur && cur.sub && cur.sub.idx > 0) {
          cur.sub.set(cur.sub.idx - 1);
          updateFootNav(activeIdx);
          var top = duo.getBoundingClientRect().top;
          if (top < 0) duo.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          setStep(activeIdx - 1, { scroll: true, sub: "last" });
        }
      });
      nextBtn.addEventListener("click", function () {
        var cur = steps[activeIdx];
        if (mode === "steps" && cur && cur.sub && cur.sub.idx < cur.sub.cards.length - 1) {
          cur.sub.set(cur.sub.idx + 1);
          updateFootNav(activeIdx);
          var top = duo.getBoundingClientRect().top;
          if (top < 0) duo.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          setStep(activeIdx + 1, { scroll: true, sub: 0 });
        }
      });
      modeBtn.addEventListener("click", function () { applyMode(mode === "steps" ? "all" : "steps"); });

      // Scroll-spy active tab in "all" mode
      if ("IntersectionObserver" in window) {
        var obs = new IntersectionObserver(function (entries) {
          if (mode !== "all") return;
          var best = null;
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              var i = Number(en.target.getAttribute("data-step-idx"));
              if (best === null || i < best) best = i;
            }
          });
          if (best !== null) { activeIdx = best; paintTabs(best); }
        }, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
        steps.forEach(function (st) { obs.observe(st.el); });
      }

      // Hash / anchor navigation
      function openHash(hash) {
        if (!hash || hash.length < 2) return;
        var id;
        try { id = decodeURIComponent(hash.slice(1)); } catch (e) { id = hash.slice(1); }
        var target = document.getElementById(id);
        if (!target) return;
        var pane = target.closest(".step-pane");
        if (pane) {
          var idx = Number(pane.getAttribute("data-step-idx"));
          var mc = target.closest(".micro-card");
          var subIdx = mc ? Number(mc.getAttribute("data-sub-idx")) : 0;
          if (!isNaN(idx)) setStep(idx, { scroll: false, sub: isNaN(subIdx) ? 0 : subIdx });
        }
        var anc = target;
        while (anc && anc !== document.body) {
          if (anc.tagName === "DETAILS") anc.open = true;
          anc = anc.parentElement;
        }
        if (target.tagName === "DETAILS") target.open = true;
        setTimeout(function () { target.scrollIntoView({ behavior: "smooth", block: "start" }); }, 30);
      }

      applyMode(mode);
      if (location.hash) openHash(location.hash);
      window.addEventListener("hashchange", function () { openHash(location.hash); });
      document.addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a) return;
        var h = a.getAttribute("href");
        if (h && h.length > 1) openHash(h);
      });
    })(duoList[0]);
  }

  // Hide inline symbol cards when Σ Semboller popover is available; collapse otherwise
  if (symCards.length) {
    symCards.forEach(function (card) {
      if (duoBarHasSym) {
        card.hidden = true;
      } else {
        var det = document.createElement("details");
        det.className = "deep-dive sym-collapse";
        var sum = document.createElement("summary");
        var head = card.querySelector(".sym-head");
        sum.textContent = (head && head.textContent.trim()) || symTitle || L.symbols;
        if (head) head.parentNode.removeChild(head);
        var body = document.createElement("div");
        body.className = "deep-dive-body";
        card.parentNode.insertBefore(det, card);
        body.appendChild(card);
        det.appendChild(sum);
        det.appendChild(body);
      }
    });
  }

  function showNextToast() {
    if (document.querySelector(".next-toast")) return;
    var toast = document.createElement("div");
    toast.className = "next-toast"; toast.setAttribute("role", "status");
    var msg = document.createElement("span"); msg.className = "nt-msg"; msg.textContent = "✓ " + L.nextDone;
    var go;
    if (goToPostStep && isAtPostStep && !isAtPostStep()) {
      go = document.createElement("button"); go.type = "button"; go.className = "btn";
      go.textContent = L.nextToResults;
      go.onclick = function () { toast.remove(); goToPostStep(); };
    } else {
      var next = document.querySelector(".pager .next");
      if (!next) return;
      var titleEl = next.cloneNode(true), sp = titleEl.querySelector("span");
      if (sp) sp.remove();
      go = document.createElement("a"); go.className = "btn"; go.href = next.getAttribute("href");
      go.textContent = L.nextGo + ": " + titleEl.textContent.trim() + " →";
    }
    var x = document.createElement("button"); x.type = "button"; x.className = "nt-x"; x.textContent = "×"; x.setAttribute("aria-label", "Close");
    x.onclick = function () { toast.remove(); };
    toast.appendChild(msg); toast.appendChild(go); toast.appendChild(x);
    document.body.appendChild(toast);
  }

  // Gentle friction on :::hint Çözüm / Solution before the learner runs their code once
  if (page && blocks.length) {
    Array.prototype.forEach.call(document.querySelectorAll(".lesson details.hint.hint-sol"), function (det) {
      var body = det.querySelector(".hint-body");
      if (!body) return;
      det.addEventListener("toggle", function () {
        if (!det.open || store.pages[page]) return;
        if ((store.attempts[page] || 0) === 0 && !det.dataset.unlocked) {
          body.hidden = true;
          if (!det.querySelector(".sol-guard")) {
            var guard = document.createElement("div");
            guard.className = "sol-guard";
            var p = document.createElement("p");
            p.textContent = L.solGuard;
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn ghost sol-reveal-btn";
            btn.textContent = L.solOpenAnyway;
            btn.addEventListener("click", function () {
              det.dataset.unlocked = "1";
              guard.remove();
              body.hidden = false;
              store.peeked[page] = true;
              save();
            });
            guard.appendChild(p);
            guard.appendChild(btn);
            det.appendChild(guard);
          }
        } else {
          store.peeked[page] = true;
          save();
        }
      });
    });
  }

  function solved() { return (page && store.ex[page]) || []; }
  function onCheck(e) {
    if (!page || !e.detail) return;
    if (!e.detail.ok) {
      store.attempts[page] = (store.attempts[page] || 0) + 1;
      save();
      return;
    }
    var el = e.target && e.target.closest && e.target.closest("[data-exercise]");
    if (!el) return;
    var i = Number(el.getAttribute("data-exercise")), list = solved(), wasDone = !!store.pages[page];
    if (e.detail.scene || e.detail.files) keep(page + "#" + i, e.detail.scene ? { scene: e.detail.scene } : { files: e.detail.files });
    if (list.indexOf(i) < 0) list.push(i);
    store.ex[page] = list;
    if (list.length >= blocks.length) {
      store.pages[page] = true;
      if (!store.tiers[page]) store.tiers[page] = store.peeked[page] ? "guided" : "independent";
      if (revealEl) revealEl.open = true;
      if (postTabBtn) postTabBtn.classList.add("is-ready");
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
      var dtEl = box.querySelector("[data-done-text]");
      dtEl.textContent = done ? L.done : n ? L.solved(k, n) : L.mark;
      var oldTier = box.querySelector(".tier-badge");
      if (oldTier) oldTier.remove();
      if (done && store.tiers[page]) {
        var tb = document.createElement("span");
        tb.className = "tier-badge tier-" + store.tiers[page];
        tb.textContent = store.tiers[page] === "independent" ? L.tierIndep : L.tierGuided;
        dtEl.appendChild(document.createTextNode(" "));
        dtEl.appendChild(tb);
      }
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
    try { var s = JSON.parse(e.newValue || "{}"); store = { pages: s.pages || {}, ex: s.ex || {}, attempts: s.attempts || {}, peeked: s.peeked || {}, tiers: s.tiers || {} }; } catch (x) { }
    paint();
  });
})();
