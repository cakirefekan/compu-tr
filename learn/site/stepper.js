// learn.compu.tr: interactive step-by-step visualizer for the page replacement courses (:::stepper).
// Vanilla JS, zero dependencies, TR/EN via document.documentElement.lang, bit-for-bit faithful to
// learn/notlar/sayfa-degistirme/sayfa.py.
(function (root) {
  "use strict";

  var isEn = typeof document !== "undefined" && document.documentElement.lang === "en";
  var T = isEn ? {
    hit: "HIT", fault: "FAULT", faults: "faults", frames: "frames", apply: "Run",
    prev: "Prev", next: "Next", play: "Play", pause: "Pause", reset: "Start",
    evicted: "evicted", loaded: "loaded", kept: "kept", none: "–",
    hand: "hand", tail: "tail", head: "head", oldest: "oldest", newest: "newest",
    delay: "Delay in history (Δt)", reward: "Reward", factor: "Factor",
    regretted: "Regretted rule", other: "Other rule",
    friendly: "friendly", averse: "averse", optHit: "OPT HIT", optMiss: "OPT MISS", first: "first seen",
    clean: "clean", stale: "stale", marked: "marked", unmarked: "unmarked",
    chain: "chain len", predMode: "prediction", randMode: "random fallback",
    demoted: "demoted", promoted: "promoted", refaultHit: "refault ≤ active → active", refaultMiss: "refault > active → inactive",
    cold: "cold load", refsLabel: "Refs:", framesLabel: "Frames:",
    caseNames: { I: "Case I (hit → T2)", II: "Case II (B1 → p↑)", III: "Case III (B2 → p↓)", IV: "Case IV (new → T1)" },
    fifoNames: { fifo: "FIFO", opt: "OPT", lru: "LRU" },
    emptyQueue: "empty",
    occFree: "< c (fits)", occIn: "[t0..t-1] checked", occFull: "= c (full)",
    predShort: "pred",
    predictBtn: "Predict", predictAsk: "Next request", predictOk: "Correct!", predictNo: "Not quite — actual:",
    predictScore: function (k, n) { return "🎯 " + k + " / " + n; },
    hitChoice: "Hit", missLoad: "Miss (empty slot)",
    evictChoice: function (p) { return "Evict " + p; },
    bothHit: "Both hit", optOnly: "Only OPT hits", lruOnly: "Only LRU hits", bothMiss: "Both miss",
    stepOf: function (i, n) { return i + " / " + n; },
    frameBtn: function (c) { return c + " frames"; },
  } : {
    hit: "İSABET", fault: "HATA", faults: "hata", frames: "çerçeve", apply: "Çalıştır",
    prev: "Önceki", next: "Sonraki", play: "Oynat", pause: "Duraklat", reset: "Başa",
    evicted: "çıkan", loaded: "eklenen", kept: "korundu", none: "–",
    hand: "ibre", tail: "kuyruk ucu", head: "baş", oldest: "en eski", newest: "en yeni",
    delay: "Geçmişte geçen süre (Δt)", reward: "Ödül", factor: "Çarpan",
    regretted: "Pişman olunan", other: "Öteki kural",
    friendly: "dost", averse: "düşman", optHit: "OPT İSABET", optMiss: "OPT ISKA", first: "ilk geliş",
    clean: "temiz", stale: "bayat", marked: "işaretli", unmarked: "işaretsiz",
    chain: "zincir boyu", predMode: "tahmin", randMode: "rastgele",
    demoted: "inactive'e indi", promoted: "active'e geçti", refaultHit: "R−E ≤ active → active", refaultMiss: "R−E > active → inactive",
    cold: "soğuk yükleme", refsLabel: "Dizi:", framesLabel: "Çerçeve:",
    caseNames: { I: "Durum I (isabet → T2)", II: "Durum II (B1 → p↑)", III: "Durum III (B2 → p↓)", IV: "Durum IV (yeni → T1)" },
    fifoNames: { fifo: "FIFO", opt: "OPT", lru: "LRU" },
    emptyQueue: "boş",
    occFree: "< c (sığar)", occIn: "[t0..t-1] aralık", occFull: "= c (dolu)",
    predShort: "tahmin",
    predictBtn: "Tahmin et", predictAsk: "Sıradaki başvuru", predictOk: "Doğru!", predictNo: "Yanlış — gerçek sonuç:",
    predictScore: function (k, n) { return "🎯 " + k + " / " + n; },
    hitChoice: "İsabet", missLoad: "Hata (boş yere)",
    evictChoice: function (p) { return "Çıkar: " + p; },
    bothHit: "İkisi de isabet", optOnly: "Yalnız OPT isabet", lruOnly: "Yalnız LRU isabet", bothMiss: "İkisi de hata",
    stepOf: function (i, n) { return i + " / " + n; },
    frameBtn: function (c) { return c + " çerçeve"; },
  };

  function parseRefs(str) {
    return String(str || "").split(/[\s,;]+/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
      return /^-?\d+$/.test(s) ? Number(s) : s;
    });
  }

  // ---------- Pure trace generators (exact match with sayfa.py) ----------
  function traceFifo(refs, frames) {
    var q = [], inside = new Set(), faults = 0, steps = [];
    for (var i = 0; i < refs.length; i++) {
      var p = refs[i], hit = inside.has(p), ev = null;
      if (!hit) {
        faults++;
        if (q.length === frames) { ev = q.shift(); inside.delete(ev); }
        q.push(p); inside.add(p);
      }
      steps.push({ ref: p, hit: hit, evicted: ev, faults: faults, queue: q.slice() });
    }
    return { steps: steps, faults: faults };
  }

  function traceOptLru(refs, frames) {
    var lru = [], opt = new Set(), lf = 0, of = 0, steps = [];
    for (var i = 0; i < refs.length; i++) {
      var p = refs[i], lHit = lru.indexOf(p) >= 0, lEv = null;
      if (lHit) { lru.splice(lru.indexOf(p), 1); lru.push(p); }
      else { lf++; if (lru.length === frames) lEv = lru.shift(); lru.push(p); }
      var oHit = opt.has(p), oEv = null;
      if (!oHit) {
        of++;
        if (opt.size === frames) {
          var arr = Array.from(opt).sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
          var best = arr[0], bestNext = -1;
          for (var a = 0; a < arr.length; a++) {
            var nu = Infinity;
            for (var j = i + 1; j < refs.length; j++) if (refs[j] === arr[a]) { nu = j; break; }
            if (nu > bestNext) { bestNext = nu; best = arr[a]; }
          }
          opt.delete(best); oEv = best;
        }
        opt.add(p);
      }
      steps.push({
        ref: p, hit: lHit && oHit, lruHit: lHit, lruEv: lEv, lruQueue: lru.slice(), lruFaults: lf,
        optHit: oHit, optEv: oEv, optSet: Array.from(opt).sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }), optFaults: of
      });
    }
    return { steps: steps, lruFaults: lf, optFaults: of };
  }

  function traceClock(refs, frames) {
    var slots = new Array(frames).fill(null), bits = new Array(frames).fill(0), hand = 0, where = new Map(), faults = 0, steps = [];
    for (var r = 0; r < refs.length; r++) {
      var p = refs[r], hit = where.has(p), ev = null, cleared = [];
      if (hit) { bits[where.get(p)] = 1; }
      else {
        faults++;
        var idx;
        if (slots.indexOf(null) >= 0) { idx = slots.indexOf(null); }
        else {
          while (bits[hand]) { bits[hand] = 0; cleared.push(slots[hand]); hand = (hand + 1) % frames; }
          idx = hand; ev = slots[idx]; where.delete(ev); hand = (hand + 1) % frames;
        }
        slots[idx] = p; bits[idx] = 1; where.set(p, idx);
      }
      steps.push({ ref: p, hit: hit, evicted: ev, cleared: cleared, faults: faults, slots: slots.slice(), bits: bits.slice(), hand: hand });
    }
    return { steps: steps, faults: faults };
  }

  function traceArc(refs, c) {
    var T1 = [], T2 = [], B1 = [], B2 = [], p = 0, faults = 0, steps = [];
    function del(arr, x) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }
    function replace(x) {
      if (T1.length && (T1.length > p || (B2.indexOf(x) >= 0 && T1.length === p))) { B1.push(T1.shift()); }
      else { B2.push(T2.shift()); }
    }
    for (var r = 0; r < refs.length; r++) {
      var x = refs[r], kase = "IV", hit = false;
      if (T1.indexOf(x) >= 0 || T2.indexOf(x) >= 0) {
        kase = "I"; hit = true;
        del(T1, x); del(T2, x); T2.push(x);
      } else {
        faults++;
        if (B1.indexOf(x) >= 0) {
          kase = "II";
          p = Math.min(p + (B1.length >= B2.length ? 1 : B2.length / B1.length), c);
          replace(x); del(B1, x); T2.push(x);
        } else if (B2.indexOf(x) >= 0) {
          kase = "III";
          p = Math.max(p - (B2.length >= B1.length ? 1 : B1.length / B2.length), 0);
          replace(x); del(B2, x); T2.push(x);
        } else {
          if (T1.length + B1.length === c) {
            if (T1.length < c) { B1.shift(); replace(x); }
            else T1.shift();
          } else if (T1.length + B1.length < c) {
            var total = T1.length + T2.length + B1.length + B2.length;
            if (total >= c) { if (total === 2 * c) B2.shift(); replace(x); }
          }
          T1.push(x);
        }
      }
      steps.push({ ref: x, hit: hit, kase: kase, faults: faults, T1: T1.slice(), T2: T2.slice(), B1: B1.slice(), B2: B2.slice(), p: p });
    }
    return { steps: steps, faults: faults };
  }

  function traceHawkeye(refs, pcs, c) {
    var occ = [], last = {}, counter = {}, steps = [];
    for (var t = 0; t < refs.length; t++) {
      var x = refs[t], pc = pcs[t];
      occ.push(0);
      var status = "first", t0 = null, pc0 = null;
      if (Object.prototype.hasOwnProperty.call(last, x)) {
        t0 = last[x][0]; pc0 = last[x][1];
        var ok = true;
        for (var j = t0; j < t; j++) if (occ[j] >= c) { ok = false; break; }
        if (ok) {
          for (var k = t0; k < t; k++) occ[k]++;
          counter[pc0] = Math.min(7, (counter[pc0] !== undefined ? counter[pc0] : 4) + 1);
          status = "hit";
        } else {
          counter[pc0] = Math.max(0, (counter[pc0] !== undefined ? counter[pc0] : 4) - 1);
          status = "miss";
        }
      }
      last[x] = [t, pc];
      steps.push({
        t: t, ref: x, pc: pc, pc0: pc0, t0: t0, status: status, hit: status === "hit",
        occ: occ.slice(), counter: Object.assign({}, counter)
      });
    }
    return { steps: steps };
  }

  function traceMarker(refs, preds, k) {
    var Hk = 0; for (var j = 1; j <= k; j++) Hk += 1 / j;
    var cache = new Set(), marked = new Set(), stale = new Set();
    var pred = {}, clen = {}, cof = {}, faults = 0, steps = [];
    for (var i = 0; i < refs.length; i++) {
      var z = refs[i];
      pred[z] = preds[i];
      var hit = cache.has(z), kind = "cold", mode = null, ev = null, cl = 0, unmarked = [];
      if (hit) { marked.add(z); kind = "hit"; }
      else {
        faults++;
        if (cache.size < k) { cache.add(z); marked.add(z); }
        else {
          if (marked.size === k) { marked = new Set(); stale = new Set(cache); clen = {}; cof = {}; }
          unmarked = Array.from(cache).filter(function (q) { return !marked.has(q); }).sort();
          var cid;
          if (!stale.has(z)) { kind = "clean"; cid = z; clen[cid] = 1; }
          else { kind = "stale"; cid = cof[z] !== undefined ? cof[z] : z; clen[cid] = (clen[cid] || 0) + 1; }
          cl = clen[cid];
          if (cl <= Hk) {
            mode = "pred";
            ev = unmarked.reduce(function (a, b) { return pred[b] > pred[a] ? b : a; });
          } else {
            mode = "rand";
            // deterministic preview mirroring Python Random(1) first choice on [0, 2] -> 0
            ev = unmarked[0];
          }
          cof[ev] = cid; cache.delete(ev); cache.add(z); marked.add(z);
        }
      }
      steps.push({
        ref: z, hit: hit, kind: kind, mode: mode, evicted: ev, clen: cl, Hk: Hk, faults: faults,
        cache: Array.from(cache).sort(), marked: Array.from(marked).sort(), unmarked: unmarked,
        preds: Object.assign({}, pred)
      });
    }
    return { steps: steps, faults: faults, Hk: Hk };
  }

  function traceLinux(refs, c, activeMax) {
    if (activeMax == null) activeMax = Math.floor(c / 2);
    var inactive = [], active = [], shadow = {}, age = 0, faults = 0, steps = [];
    function del(arr, x) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); }
    for (var r = 0; r < refs.length; r++) {
      var p = refs[r], hit = false, ev = null, demoted = null, note = "";
      if (active.indexOf(p) >= 0) {
        hit = true; del(active, p); active.push(p); note = "active hit";
      } else if (inactive.indexOf(p) >= 0) {
        hit = true; del(inactive, p); active.push(p); age++; note = T.promoted;
      } else {
        faults++;
        if (inactive.length + active.length === c) {
          ev = inactive.length ? inactive.shift() : active.shift();
          shadow[ev] = age; age++;
        }
        if (Object.prototype.hasOwnProperty.call(shadow, p)) {
          var E = shadow[p]; delete shadow[p];
          var dist = age - E;
          if (dist <= active.length) {
            active.push(p); age++; note = "R−E = " + dist + " ≤ " + (active.length - 1) + " → active";
          } else {
            inactive.push(p); note = "R−E = " + dist + " > " + active.length + " → inactive";
          }
        } else {
          inactive.push(p); note = ev !== null ? (T.evicted + ": " + ev) : T.cold;
        }
      }
      while (active.length > activeMax) { demoted = active.shift(); inactive.push(demoted); }
      steps.push({
        ref: p, hit: hit, evicted: ev, demoted: demoted, age: age, faults: faults,
        inactive: inactive.slice(), active: active.slice(), shadow: Object.assign({}, shadow), note: note
      });
    }
    return { steps: steps, faults: faults };
  }

  function traceSieve(refs, c) {
    var queue = [], visited = {}, hand = null, faults = 0, steps = [];
    for (var r = 0; r < refs.length; r++) {
      var x = refs[r], hit = Object.prototype.hasOwnProperty.call(visited, x), ev = null, cleared = [];
      if (hit) { visited[x] = 1; }
      else {
        faults++;
        if (queue.length === c) {
          var i = hand === null ? 0 : hand;
          while (visited[queue[i]] === 1) { visited[queue[i]] = 0; cleared.push(queue[i]); i = i + 1 < queue.length ? i + 1 : 0; }
          ev = queue.splice(i, 1)[0]; delete visited[ev];
          hand = i < queue.length ? i : null;
        }
        queue.push(x); visited[x] = 0;
      }
      steps.push({
        ref: x, hit: hit, evicted: ev, cleared: cleared, faults: faults,
        queue: queue.map(function (q) { return { page: q, bit: visited[q] }; }), hand: hand
      });
    }
    return { steps: steps, faults: faults };
  }

  var api = { traceFifo: traceFifo, traceOptLru: traceOptLru, traceClock: traceClock, traceArc: traceArc, traceHawkeye: traceHawkeye, traceMarker: traceMarker, traceLinux: traceLinux, traceSieve: traceSieve };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.LearnStepper = api;
  if (typeof document === "undefined") return;

  // ---------- DOM helpers ----------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function slot(text, opts) {
    var s = el("span", "st-slot" + (opts && opts.cls ? " " + opts.cls : ""));
    if (opts && opts.hand) s.appendChild(el("span", "h", "→"));
    s.appendChild(document.createTextNode(String(text)));
    if (opts && opts.bit !== undefined) s.appendChild(el("span", "b" + (opts.bit ? " on" : ""), String(opts.bit)));
    return s;
  }
  function box(label, right, nodes) {
    var b = el("div", "st-box"), h = el("div", "st-box-lbl");
    h.appendChild(el("span", "", label));
    if (right) h.appendChild(el("span", "", right));
    b.appendChild(h);
    var sl = el("div", "st-slots");
    if (!nodes.length) sl.appendChild(el("span", "st-slot empty", T.none));
    else nodes.forEach(function (n) { sl.appendChild(n); });
    b.appendChild(sl);
    return b;
  }

  function mountLecar(host) {
    var n = Number(host.dataset.frames) || 10, lam = Number(host.dataset.lam) || 0.45;
    var d = Math.pow(0.005, 1 / n);
    host.innerHTML = "";
    var top = el("div", "st-top");
    top.appendChild(el("span", "st-title", "LeCaR · N=" + n + ", λ=" + lam));
    top.appendChild(el("span", "st-meta", "d = 0.005^(1/" + n + ") ≈ " + d.toFixed(3)));
    host.appendChild(top);

    var slRow = el("div", "st-slider");
    slRow.appendChild(el("span", "", T.delay + ":"));
    var rng = el("input"); rng.type = "range"; rng.min = "1"; rng.max = String(n); rng.value = "1";
    var val = el("strong", "", "1");
    slRow.appendChild(rng); slRow.appendChild(val);
    host.appendChild(slRow);

    var bar = el("div", "st-bar"), b1 = el("i"), b2 = el("i", "alt");
    bar.appendChild(b1); bar.appendChild(b2);
    host.appendChild(bar);

    var info = el("p", "st-note");
    host.appendChild(info);

    function paint() {
      var dt = Number(rng.value), r = Math.pow(d, dt), mult = Math.exp(lam * r);
      var wReg = 0.5 / (0.5 + 0.5 * mult), wOth = 1 - wReg;
      val.textContent = String(dt);
      b1.style.width = (wReg * 100).toFixed(1) + "%";
      b2.style.width = (wOth * 100).toFixed(1) + "%";
      info.textContent = T.reward + " r = " + r.toFixed(3) + " · " + T.factor + " e^(λ·r) = " + mult.toFixed(3)
        + " · " + T.regretted + ": " + wReg.toFixed(3) + " / " + T.other + ": " + wOth.toFixed(3);
    }
    rng.addEventListener("input", paint);
    paint();
  }

  function mountStepper(host) {
    var algo = host.dataset.algo;
    if (algo === "lecar") { mountLecar(host); return; }

    var defaultRefs = host.dataset.refs || "1,2,3,4,1,2,5,1,2,3,4,5";
    var refs = parseRefs(defaultRefs);
    var frames = Number(host.dataset.frames) || 3;
    var pcs = host.dataset.pcs ? parseRefs(host.dataset.pcs) : null;
    var preds = host.dataset.preds ? parseRefs(host.dataset.preds) : null;
    var data, idx = 0, timer = 0;

    function compute() {
      if (algo === "fifo") data = traceFifo(refs, frames);
      else if (algo === "opt-lru") data = traceOptLru(refs, frames);
      else if (algo === "clock") data = traceClock(refs, frames);
      else if (algo === "arc") data = traceArc(refs, frames);
      else if (algo === "hawkeye") data = traceHawkeye(refs, pcs || refs.map(function () { return 1; }), frames);
      else if (algo === "marker") data = traceMarker(refs, preds || refs.map(function () { return 0; }), frames);
      else if (algo === "linux") data = traceLinux(refs, frames, host.dataset.active ? Number(host.dataset.active) : Math.floor(frames / 2));
      else if (algo === "sieve") data = traceSieve(refs, frames);
      if (idx >= data.steps.length) idx = Math.max(0, data.steps.length - 1);
    }
    compute();

    var top = el("div", "st-top");
    var titleEl = el("span", "st-title", algo.toUpperCase());
    var countEl = el("span", "st-count");
    var scoreEl = el("span", "st-score"); scoreEl.hidden = true;
    var metaEl = el("span", "st-meta");
    top.appendChild(titleEl); top.appendChild(countEl); top.appendChild(scoreEl); top.appendChild(metaEl);

    var controls = el("div", "st-controls");
    var bReset = el("button", "st-btn", "⏮"); bReset.type = "button"; bReset.title = T.reset;
    var bPrev = el("button", "st-btn", "◀ " + T.prev); bPrev.type = "button";
    var bNext = el("button", "st-btn", T.next + " ▶"); bNext.type = "button";
    var bPlay = el("button", "st-btn", "⏵ " + T.play); bPlay.type = "button";
    var bPredict = el("button", "st-btn st-pred-toggle", "🎯 " + T.predictBtn); bPredict.type = "button";
    controls.appendChild(bReset); controls.appendChild(bPrev); controls.appendChild(bNext); controls.appendChild(bPlay); controls.appendChild(bPredict);

    var rIn = null, fIn = null;
    if (algo === "fifo") {
      [3, 4].forEach(function (c) {
        var fb = el("button", "st-btn" + (c === frames ? " active" : ""), T.frameBtn(c));
        fb.type = "button";
        fb.onclick = function () {
          stopPlay(); frames = c;
          if (fIn) fIn.value = String(c);
          controls.querySelectorAll("[data-fbtn]").forEach(function (x) { x.classList.toggle("active", Number(x.dataset.fbtn) === c); });
          awaitingNext = false; lastFeedback = null;
          compute(); paint();
        };
        fb.dataset.fbtn = String(c);
        controls.appendChild(fb);
      });
    }
    if (algo === "fifo" || algo === "clock" || algo === "arc" || algo === "linux" || algo === "sieve" || algo === "opt-lru") {
      var custom = el("div", "st-custom");
      custom.appendChild(el("span", "", T.refsLabel));
      rIn = el("input", "st-refs-in"); rIn.type = "text"; rIn.value = refs.join(" "); rIn.setAttribute("aria-label", T.refsLabel);
      custom.appendChild(rIn);
      custom.appendChild(el("span", "", T.framesLabel));
      fIn = el("input", "st-num-in"); fIn.type = "number"; fIn.min = "1"; fIn.max = "8"; fIn.value = String(frames); fIn.setAttribute("aria-label", T.framesLabel);
      custom.appendChild(fIn);
      var go = el("button", "st-btn", T.apply); go.type = "button";
      go.onclick = function () {
        var nr = parseRefs(rIn.value);
        if (!nr.length) return;
        stopPlay(); refs = nr.slice(0, 24); frames = Math.max(1, Math.min(8, Number(fIn.value) || frames));
        if (algo === "fifo") controls.querySelectorAll("[data-fbtn]").forEach(function (x) { x.classList.toggle("active", Number(x.dataset.fbtn) === frames); });
        idx = 0; awaitingNext = false; lastFeedback = null; compute(); buildStrip(); paint();
      };
      custom.appendChild(go);
      controls.appendChild(custom);
    }

    var strip = el("div", "st-strip");
    var stage = el("div", "st-stage");
    var predBox = el("div", "st-predict"); predBox.hidden = true;
    var note = el("p", "st-note");

    host.textContent = "";
    host.appendChild(top); host.appendChild(controls); host.appendChild(strip); host.appendChild(stage); host.appendChild(predBox); host.appendChild(note);

    var predictMode = false, awaitingNext = false, pCorrect = 0, pTotal = 0, lastFeedback = null;

    function residentOf(s) {
      if (algo === "fifo") return s.queue.slice();
      if (algo === "clock") return s.slots.filter(function (x) { return x !== null; });
      if (algo === "sieve") return s.queue.map(function (it) { return it.page; });
      if (algo === "linux") return s.inactive.concat(s.active);
      if (algo === "marker") return s.cache.slice();
      return [];
    }

    function renderPredict() {
      predBox.textContent = "";
      if (lastFeedback) {
        predBox.hidden = false;
        predBox.appendChild(el("div", "st-fb " + (lastFeedback.ok ? "ok" : "bad"), lastFeedback.text));
      }
      if (!predictMode || !awaitingNext || idx >= data.steps.length - 1) {
        if (!lastFeedback) predBox.hidden = true;
        return;
      }
      predBox.hidden = false;
      var cur = data.steps[idx], nxt = data.steps[idx + 1];
      var askTxt = T.predictAsk + ": x = " + nxt.ref + (algo === "hawkeye" ? " · PC " + nxt.pc : "");
      predBox.appendChild(el("div", "st-pred-head", askTxt));
      var btns = el("div", "st-pred-btns");
      var options = [], correctKey = "", correctLabel = "";
      if (algo === "arc") {
        ["I", "II", "III", "IV"].forEach(function (k) { options.push({ key: k, label: T.caseNames[k] }); });
        correctKey = nxt.kase; correctLabel = T.caseNames[nxt.kase];
      } else if (algo === "hawkeye") {
        options = [
          { key: "hit", label: T.optHit },
          { key: "miss", label: T.optMiss },
          { key: "first", label: T.first }
        ];
        correctKey = nxt.status;
        correctLabel = nxt.status === "hit" ? T.optHit : nxt.status === "miss" ? T.optMiss : T.first;
      } else if (algo === "opt-lru") {
        options = [
          { key: "bothHit", label: T.bothHit },
          { key: "optOnly", label: T.optOnly },
          { key: "lruOnly", label: T.lruOnly },
          { key: "bothMiss", label: T.bothMiss }
        ];
        correctKey = nxt.optHit && nxt.lruHit ? "bothHit" : nxt.optHit ? "optOnly" : nxt.lruHit ? "lruOnly" : "bothMiss";
        correctLabel = T[correctKey];
      } else {
        var res = residentOf(cur);
        options.push({ key: "hit", label: T.hitChoice });
        if (res.length < frames) {
          options.push({ key: "miss", label: T.missLoad });
          correctKey = nxt.hit ? "hit" : "miss";
          correctLabel = nxt.hit ? T.hitChoice : T.missLoad;
        } else {
          res.forEach(function (pg) { options.push({ key: "ev:" + pg, label: T.evictChoice(pg) }); });
          correctKey = nxt.hit ? "hit" : ("ev:" + nxt.evicted);
          correctLabel = nxt.hit ? T.hitChoice : T.evictChoice(nxt.evicted);
        }
      }
      options.forEach(function (opt) {
        var btn = el("button", "st-pred-btn", opt.label);
        btn.type = "button";
        btn.onclick = function () {
          var ok = opt.key === correctKey;
          pTotal++; if (ok) pCorrect++;
          scoreEl.hidden = false;
          scoreEl.textContent = T.predictScore(pCorrect, pTotal);
          lastFeedback = { ok: ok, text: ok ? "✓ " + T.predictOk + " (" + correctLabel + ")" : "✗ " + T.predictNo + " " + correctLabel };
          awaitingNext = false;
          idx++;
          paint();
        };
        btns.appendChild(btn);
      });
      predBox.appendChild(btns);
    }

    function buildStrip() {
      strip.textContent = "";
      refs.forEach(function (r, i) {
        var ch = el("button", "st-chip", String(r));
        ch.type = "button";
        ch.onclick = function () { stopPlay(); idx = i; awaitingNext = false; lastFeedback = null; paint(); };
        strip.appendChild(ch);
      });
    }
    buildStrip();

    function stopPlay() {
      if (timer) { clearInterval(timer); timer = 0; }
      bPlay.textContent = "⏵ " + T.play;
      bPlay.classList.remove("active");
    }
    bPredict.onclick = function () {
      stopPlay();
      predictMode = !predictMode;
      bPredict.classList.toggle("active", predictMode);
      lastFeedback = null;
      awaitingNext = predictMode && idx < data.steps.length - 1;
      renderPredict();
    };
    bPlay.onclick = function () {
      if (timer) { stopPlay(); return; }
      if (predictMode) { predictMode = false; bPredict.classList.remove("active"); awaitingNext = false; lastFeedback = null; }
      if (idx >= data.steps.length - 1) idx = -1;
      bPlay.textContent = "⏸ " + T.pause;
      bPlay.classList.add("active");
      timer = setInterval(function () {
        if (idx < data.steps.length - 1) { idx++; paint(); }
        else stopPlay();
      }, 900);
    };
    bReset.onclick = function () { stopPlay(); idx = 0; awaitingNext = false; lastFeedback = null; paint(); };
    bPrev.onclick = function () { stopPlay(); if (idx > 0) { idx--; awaitingNext = false; lastFeedback = null; paint(); } };
    bNext.onclick = function () {
      stopPlay();
      if (idx >= data.steps.length - 1) return;
      if (predictMode) {
        lastFeedback = null;
        awaitingNext = true;
        renderPredict();
        return;
      }
      idx++; paint();
    };

    function setNote(pillCls, pillText, rest) {
      note.textContent = "";
      if (pillText) note.appendChild(el("span", "pill " + pillCls, pillText));
      note.appendChild(document.createTextNode(rest));
    }

    function paint() {
      var s = data.steps[idx];
      if (!s) return;
      countEl.textContent = T.stepOf(idx + 1, data.steps.length);
      bPrev.disabled = idx <= 0;
      bNext.disabled = idx >= data.steps.length - 1;
      Array.prototype.forEach.call(strip.children, function (ch, i) {
        ch.classList.toggle("cur", i === idx);
        ch.classList.toggle("past", i < idx);
        var st = data.steps[i];
        ch.classList.toggle("hit", i <= idx && !!st.hit);
        ch.classList.toggle("fault", i <= idx && !st.hit);
      });
      stage.textContent = "";

      if (algo === "fifo") {
        metaEl.textContent = s.faults + " / " + data.faults + " " + T.faults;
        stage.appendChild(box(T.oldest + " → " + T.newest, frames + " " + T.frames, s.queue.map(function (p) { return slot(p, p === s.ref ? { cls: s.hit ? "hit" : "" } : null); })));
        setNote(s.hit ? "hit" : "fault", s.hit ? T.hit : T.fault, s.hit ? s.ref : (s.evicted !== null ? T.evicted + ": " + s.evicted + ", " : "") + T.loaded + ": " + s.ref);
      } else if (algo === "opt-lru") {
        metaEl.textContent = "LRU " + s.lruFaults + " · OPT " + s.optFaults;
        var g = el("div", "st-grid");
        g.appendChild(box("LRU (" + s.lruFaults + ")", T.oldest + " → " + T.newest, s.lruQueue.map(function (p) { return slot(p, p === s.ref && s.lruHit ? { cls: "hit" } : null); })));
        g.appendChild(box("OPT (" + s.optFaults + ")", frames + " " + T.frames, s.optSet.map(function (p) { return slot(p, p === s.ref && s.optHit ? { cls: "hit" } : null); })));
        stage.appendChild(g);
        setNote(s.optHit ? "hit" : "fault", "LRU " + (s.lruHit ? T.hit : T.fault) + " / OPT " + (s.optHit ? T.hit : T.fault),
          (s.lruEv !== null ? "LRU " + T.evicted + ": " + s.lruEv + " · " : "") + (s.optEv !== null ? "OPT " + T.evicted + ": " + s.optEv : ""));
      } else if (algo === "clock") {
        metaEl.textContent = s.faults + " / " + data.faults + " " + T.faults;
        stage.appendChild(box(T.hand + " → " + s.hand, frames + " " + T.frames, s.slots.map(function (p, i) {
          return p === null ? el("span", "st-slot empty", T.none) : slot(p, { bit: s.bits[i], hand: i === s.hand, cls: (i === s.hand ? "hand " : "") + (p === s.ref && s.hit ? "hit" : "") });
        })));
        var detail = s.evicted !== null ? T.evicted + ": " + s.evicted : s.hit ? T.loaded + " bit=1" : T.cold;
        if (s.cleared.length) detail += " · 1→0: [" + s.cleared.join(", ") + "]";
        setNote(s.hit ? "hit" : "fault", s.hit ? T.hit : T.fault, detail);
      } else if (algo === "arc") {
        metaEl.textContent = "p = " + Number(s.p.toFixed(2)) + " · " + s.faults + " " + T.faults;
        var ga = el("div", "st-grid");
        ga.appendChild(box("T1", s.T1.length, s.T1.map(function (q) { return slot(q); })));
        ga.appendChild(box("T2", s.T2.length, s.T2.map(function (q) { return slot(q, q === s.ref && s.hit ? { cls: "hit" } : null); })));
        ga.appendChild(box("B1", s.B1.length, s.B1.map(function (q) { return slot(q, { cls: "ghost" }); })));
        ga.appendChild(box("B2", s.B2.length, s.B2.map(function (q) { return slot(q, { cls: "ghost" }); })));
        stage.appendChild(ga);
        var pb = el("div", "st-bar"), pi = el("i"); pi.style.width = Math.round(100 * s.p / frames) + "%"; pb.appendChild(pi);
        stage.appendChild(pb);
        setNote(s.hit ? "hit" : "fault", T.caseNames[s.kase], "p = " + Number(s.p.toFixed(2)) + " / " + frames);
      } else if (algo === "hawkeye") {
        metaEl.textContent = "PC " + s.pc + " · c=" + frames;
        var occ = el("div", "st-occ");
        occ.appendChild(el("span", "st-occ-cap", "c = " + frames));
        s.occ.forEach(function (v, j) {
          var isFull = v >= frames;
          var isIn = !isFull && s.t0 !== null && j >= s.t0 && j < s.t;
          var col = el("div", "st-occ-col"), br = el("div", "st-occ-bar" + (isFull ? " full" : (isIn ? " in" : "")));
          col.title = "t=" + j + ": occ=" + v;
          br.style.height = Math.round(100 * Math.min(v, frames) / frames) + "%";
          col.appendChild(el("div", "st-occ-val", String(v)));
          col.appendChild(br);
          col.appendChild(el("div", "st-occ-lbl", "t" + j));
          occ.appendChild(col);
        });
        stage.appendChild(occ);
        var leg = el("div", "st-legend");
        function legItem(cls, txt) {
          var sp = el("span", "st-leg-item");
          sp.appendChild(el("i", "st-sw " + cls));
          sp.appendChild(document.createTextNode(txt));
          return sp;
        }
        leg.appendChild(legItem("sw-free", T.occFree));
        leg.appendChild(legItem("sw-in", T.occIn));
        leg.appendChild(legItem("sw-full", T.occFull));
        stage.appendChild(leg);
        var cRow = el("div", "st-row");
        Object.keys(s.counter).sort().forEach(function (k) {
          var val = s.counter[k];
          cRow.appendChild(slot("PC " + k + ": " + val + "/7 (" + (val >= 4 ? T.friendly : T.averse) + ")", { cls: val >= 4 ? "hit" : "" }));
        });
        if (cRow.children.length) stage.appendChild(cRow);
        var pill = s.status === "hit" ? T.optHit : s.status === "miss" ? T.optMiss : T.first;
        setNote(s.status === "hit" ? "hit" : "fault", pill, "t=" + s.t + " · x=" + s.ref + (s.pc0 !== null ? " · pc0=" + s.pc0 : ""));
      } else if (algo === "marker") {
        metaEl.textContent = "H_" + frames + "≈" + data.Hk.toFixed(2) + " · " + s.faults + " " + T.faults;
        stage.appendChild(box("Cache (" + frames + ")", T.marked + ": " + s.marked.length, s.cache.map(function (q) {
          var pval = s.preds && s.preds[q] !== undefined ? " (" + T.predShort + "=" + s.preds[q] + ")" : "";
          return slot(q + pval, { cls: s.marked.indexOf(q) >= 0 ? "marked" : "" });
        })));
        var mp = s.hit ? T.hit : s.kind === "cold" ? T.cold : (s.kind === "clean" ? T.clean : T.stale);
        var md = s.mode ? (T.chain + ": " + s.clen + " · " + (s.mode === "pred" ? T.predMode : T.randMode) + " · " + T.evicted + ": " + s.evicted) : "x = " + s.ref;
        setNote(s.hit ? "hit" : "fault", mp, md);
      } else if (algo === "linux") {
        metaEl.textContent = "age=" + s.age + " · " + s.faults + " " + T.faults;
        var gl = el("div", "st-grid");
        gl.appendChild(box("inactive", s.inactive.length, s.inactive.map(function (q) { return slot(q); })));
        gl.appendChild(box("active", s.active.length, s.active.map(function (q) { return slot(q, q === s.ref && s.hit ? { cls: "hit" } : null); })));
        gl.appendChild(box("shadow (E)", Object.keys(s.shadow).length, Object.keys(s.shadow).map(function (k) { return slot(k + ":" + s.shadow[k], { cls: "ghost" }); })));
        stage.appendChild(gl);
        setNote(s.hit ? "hit" : "fault", s.hit ? T.hit : T.fault, s.note + (s.demoted !== null ? " · " + s.demoted + " → inactive" : ""));
      } else if (algo === "sieve") {
        metaEl.textContent = s.faults + " / " + data.faults + " " + T.faults;
        stage.appendChild(box(T.oldest + " → " + T.newest, s.hand === null ? T.hand + ": 0 (" + T.oldest + ")" : T.hand + " → " + s.hand, s.queue.map(function (item, i) {
          return slot(item.page, { bit: item.bit, hand: s.hand === i, cls: (s.hand === i ? "hand " : "") + (item.page === s.ref && s.hit ? "hit" : "") });
        })));
        var sd = s.evicted !== null ? T.evicted + ": " + s.evicted : s.hit ? "bit=1 (" + T.kept + ")" : T.cold;
        if (s.cleared.length) sd += " · 1→0: [" + s.cleared.join(", ") + "]";
        setNote(s.hit ? "hit" : "fault", s.hit ? T.hit : T.fault, sd);
      }
      renderPredict();
    }
    paint();
  }

  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".stepper[data-algo]"), mountStepper);
  });
  if (document.readyState !== "loading") {
    Array.prototype.forEach.call(document.querySelectorAll(".stepper[data-algo]"), mountStepper);
  }
})(typeof window !== "undefined" ? window : globalThis);
