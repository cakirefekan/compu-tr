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
    optDelta: "OPT", evictPen: "friendly evicted",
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
    decayTitle: "1. Decay curve r(Δt) = d^Δt",
    trajTitle: "2. Two-phase weight trajectory (N=6)",
    phase1: "Phase 1: LFU-friendly", phase2: "Phase 2: LRU-friendly",
    stepLabel: "Step t", faultsShort: "faults", reroll: "Re-roll",
    arcT1: "T1 (recency)", arcT2: "T2 (frequency)",
    arcB1: "← B1 (ghost from T1)", arcB2: "B2 (ghost from T2) →",
    rripLabel: "Cache (RRIP 0..7)", rripHint: "0=keep · 7=evict first",
    dominoLabel: "Domino chain",
    ageRuler: "age ruler", refaultCheck: "Refault check",
    mrcTitle: "Miss Ratio Curve (ornekler.py)",
    mrcHint: "Click a point for exact faults and miss ratio.",
    mrcFrames: "Cache size (frames)", mrcFaults: "Faults",
    mrcWorkloads: {
      loop: "Loop & stream",
      twophase: "Two phases",
      zipf: "Zipf"
    },
    mrcTotal: function (n) { return n + " requests"; },
    mrcMissRate: function (f, tot) { return (100 * f / tot).toFixed(1) + "%"; }
  } : {
    hit: "İSABET", fault: "HATA", faults: "hata", frames: "çerçeve", apply: "Çalıştır",
    prev: "Önceki", next: "Sonraki", play: "Oynat", pause: "Duraklat", reset: "Başa",
    evicted: "çıkan", loaded: "eklenen", kept: "korundu", none: "–",
    hand: "ibre", tail: "kuyruk ucu", head: "baş", oldest: "en eski", newest: "en yeni",
    delay: "Geçmişte geçen süre (Δt)", reward: "Ödül", factor: "Çarpan",
    regretted: "Pişman olunan", other: "Öteki kural",
    friendly: "dost", averse: "düşman", optHit: "OPT İSABET", optMiss: "OPT ISKA", first: "ilk geliş",
    optDelta: "OPT", evictPen: "dost çıkarıldı",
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
    decayTitle: "1. Unutma eğrisi r(Δt) = d^Δt",
    trajTitle: "2. İki evreli ağırlık gidişatı (N=6)",
    phase1: "Evre 1: LFU dostu", phase2: "Evre 2: LRU dostu",
    stepLabel: "Adım t", faultsShort: "hata", reroll: "Yeni kura",
    arcT1: "T1 (yeni)", arcT2: "T2 (sık)",
    arcB1: "← B1 (T1 hayaletleri)", arcB2: "B2 (T2 hayaletleri) →",
    rripLabel: "Önbellek (RRIP 0..7)", rripHint: "0=tut · 7=ilk çıkar",
    dominoLabel: "Domino zinciri",
    ageRuler: "age cetveli", refaultCheck: "Geri-hata (refault) testi",
    mrcTitle: "Iska Oranı Eğrisi (ornekler.py)",
    mrcHint: "Kesin hata sayısı ve ıska oranı için bir noktaya tıklayın.",
    mrcFrames: "Bellek boyutu (çerçeve)", mrcFaults: "Hata",
    mrcWorkloads: {
      loop: "Döngü ve akış",
      twophase: "İki evre",
      zipf: "Zipf"
    },
    mrcTotal: function (n) { return n + " başvuru"; },
    mrcMissRate: function (f, tot) { return (100 * f / tot).toFixed(1) + "%"; }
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
    var occ = [], last = {}, counter = {}, cache = [], faults = 0, steps = [], seenPcs = [];
    for (var t = 0; t < refs.length; t++) {
      var x = refs[t], pc = pcs[t];
      if (seenPcs.indexOf(pc) < 0) seenPcs.push(pc);
      occ.push(0);
      var status = "first", t0 = null, pc0 = null, changes = [];
      if (Object.prototype.hasOwnProperty.call(last, x)) {
        t0 = last[x][0]; pc0 = last[x][1];
        var ok = true;
        for (var j = t0; j < t; j++) if (occ[j] >= c) { ok = false; break; }
        var oldVal = counter[pc0] !== undefined ? counter[pc0] : 4;
        if (ok) {
          for (var k = t0; k < t; k++) occ[k]++;
          counter[pc0] = Math.min(7, oldVal + 1);
          changes.push(T.optDelta + " +1: PC " + pc0 + " (" + oldVal + "→" + counter[pc0] + ")");
          status = "hit";
        } else {
          counter[pc0] = Math.max(0, oldVal - 1);
          changes.push(T.optDelta + " −1: PC " + pc0 + " (" + oldVal + "→" + counter[pc0] + ")");
          status = "miss";
        }
      }
      last[x] = [t, pc];
      var friendly = (counter[pc] !== undefined ? counter[pc] : 4) >= 4;
      var ci = -1, cacheHit = false, evicted = null;
      for (var m = 0; m < cache.length; m++) if (cache[m].page === x) { ci = m; break; }
      if (ci >= 0) {
        cacheHit = true;
        cache[ci] = { page: x, rrip: friendly ? 0 : 7, pc: pc };
      } else {
        faults++;
        if (cache.length === c) {
          var vi = -1;
          for (var m2 = 0; m2 < cache.length; m2++) if (cache[m2].rrip === 7) { vi = m2; break; }
          if (vi < 0) {
            vi = 0;
            for (var m3 = 1; m3 < cache.length; m3++) if (cache[m3].rrip > cache[vi].rrip) vi = m3;
            var vpc = cache[vi].pc;
            var oldV = counter[vpc] !== undefined ? counter[vpc] : 4;
            counter[vpc] = Math.max(0, oldV - 1);
            changes.push(T.evictPen + " " + cache[vi].page + ": PC " + vpc + " (" + oldV + "→" + counter[vpc] + ")");
          }
          evicted = cache.splice(vi, 1)[0].page;
        }
        if (friendly) {
          for (var m4 = 0; m4 < cache.length; m4++) if (cache[m4].rrip < 6) cache[m4].rrip++;
        }
        cache.push({ page: x, rrip: friendly ? 0 : 7, pc: pc });
      }
      steps.push({
        t: t, ref: x, pc: pc, pc0: pc0, t0: t0, status: status, hit: status === "hit",
        occ: occ.slice(), counter: Object.assign({}, counter), seenPcs: seenPcs.slice().sort(), changes: changes,
        cache: cache.map(function (it) { return { page: it.page, rrip: it.rrip, pc: it.pc }; }),
        cacheHit: cacheHit, evicted: evicted, friendly: friendly, faults: faults
      });
    }
    return { steps: steps, faults: faults };
  }

  function traceMarker(refs, preds, k) {
    var Hk = 0; for (var j = 1; j <= k; j++) Hk += 1 / j;
    var cache = new Set(), marked = new Set(), stale = new Set();
    var pred = {}, clen = {}, cof = {}, chainList = {}, faults = 0, steps = [];
    for (var i = 0; i < refs.length; i++) {
      var z = refs[i];
      pred[z] = preds[i];
      var hit = cache.has(z), kind = "cold", mode = null, ev = null, cl = 0, cid = null, chainMembers = [], unmarked = [];
      if (hit) { marked.add(z); kind = "hit"; }
      else {
        faults++;
        if (cache.size < k) { cache.add(z); marked.add(z); }
        else {
          if (marked.size === k) { marked = new Set(); stale = new Set(cache); clen = {}; cof = {}; chainList = {}; }
          unmarked = Array.from(cache).filter(function (q) { return !marked.has(q); }).sort();
          if (!stale.has(z)) { kind = "clean"; cid = z; clen[cid] = 1; chainList[cid] = [z]; }
          else {
            kind = "stale"; cid = cof[z] !== undefined ? cof[z] : z;
            clen[cid] = (clen[cid] || 0) + 1;
            if (!chainList[cid]) chainList[cid] = [cid];
            chainList[cid].push(z);
          }
          cl = clen[cid];
          chainMembers = chainList[cid].slice();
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
        ref: z, hit: hit, kind: kind, mode: mode, evicted: ev, clen: cl, cid: cid, chainMembers: chainMembers, Hk: Hk, faults: faults,
        cache: Array.from(cache).sort(), marked: Array.from(marked).sort(), stale: Array.from(stale).sort(), unmarked: unmarked,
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
      var refaultE = null, refaultR = null, refaultDist = null, activeAtCheck = null;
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
          refaultE = E; refaultR = age; refaultDist = dist; activeAtCheck = active.length;
          if (dist <= active.length) {
            active.push(p); age++; note = "R−E = " + dist + " ≤ " + activeAtCheck + " → active";
          } else {
            inactive.push(p); note = "R−E = " + dist + " > " + activeAtCheck + " → inactive";
          }
        } else {
          inactive.push(p); note = ev !== null ? (T.evicted + ": " + ev) : T.cold;
        }
      }
      while (active.length > activeMax) { demoted = active.shift(); inactive.push(demoted); }
      steps.push({
        ref: p, hit: hit, evicted: ev, demoted: demoted, age: age, faults: faults,
        inactive: inactive.slice(), active: active.slice(), shadow: Object.assign({}, shadow), note: note,
        refaultE: refaultE, refaultR: refaultR, refaultDist: refaultDist, activeAtCheck: activeAtCheck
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
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) {
      for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, String(attrs[k]));
    }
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

  function simLecarTwoPhase(lam, seedNum) {
    var n = 6, cap = Math.max(1, Math.floor(n / 2)), d = Math.pow(0.005, 1 / n);
    var refs = [], i, nextNew = 100;
    // Phase 1 (0..59): LFU-friendly hot set (1..4) interleaved with one-time stream
    for (i = 0; i < 30; i++) { refs.push((i % 4) + 1); refs.push(nextNew++); }
    // Phase 2 (60..119): LRU-friendly shifting working sets of 5
    for (i = 0; i < 4; i++) {
      var base = 200 + i * 10;
      for (var rep = 0; rep < 3; rep++) {
        for (var j = 0; j < 5; j++) refs.push(base + j);
      }
    }
    var seed = ((seedNum || 1) * 2654435761 + 17) >>> 0;
    function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    // LRU & LFU baselines
    var lruQ = [], lruF = 0, lruCum = [];
    var lfuM = {}, lfuOrder = [], lfuF = 0, lfuCum = [];
    // LeCaR
    var wLru = 0.5, wLfu = 0.5, cache = [], freq = {}, hist = { lru: {}, lfu: {} }, histOrder = { lru: [], lfu: [] };
    var lecarF = 0, lecarCum = [], wTrace = [];
    function removeFrom(arr, x) { var k = arr.indexOf(x); if (k >= 0) arr.splice(k, 1); }
    for (var t = 0; t < refs.length; t++) {
      var q = refs[t];
      // LRU step
      if (lruQ.indexOf(q) >= 0) { removeFrom(lruQ, q); lruQ.push(q); }
      else { lruF++; if (lruQ.length === n) lruQ.shift(); lruQ.push(q); }
      lruCum.push(lruF);
      // LFU step
      if (lfuOrder.indexOf(q) >= 0) { lfuM[q]++; removeFrom(lfuOrder, q); lfuOrder.push(q); }
      else {
        lfuF++;
        if (lfuOrder.length === n) {
          var lfuVic = lfuOrder[0];
          for (var u = 1; u < lfuOrder.length; u++) if (lfuM[lfuOrder[u]] < lfuM[lfuVic]) lfuVic = lfuOrder[u];
          removeFrom(lfuOrder, lfuVic); delete lfuM[lfuVic];
        }
        lfuOrder.push(q); lfuM[q] = 1;
      }
      lfuCum.push(lfuF);
      // LeCaR step
      var ci = cache.indexOf(q);
      if (ci >= 0) { freq[q]++; removeFrom(cache, q); cache.push(q); }
      else {
        lecarF++;
        var fq = 0, pair = [["lru", "lfu"], ["lfu", "lru"]];
        for (var pi = 0; pi < 2; pi++) {
          var nm = pair[pi][0], oth = pair[pi][1];
          if (Object.prototype.hasOwnProperty.call(hist[nm], q)) {
            var rec = hist[nm][q]; delete hist[nm][q]; removeFrom(histOrder[nm], q);
            fq = rec.freq;
            var rVal = Math.pow(d, t - rec.when);
            if (oth === "lfu") wLfu *= Math.exp(lam * rVal); else wLru *= Math.exp(lam * rVal);
            var sum = wLru + wLfu; wLru /= sum; wLfu /= sum;
            break;
          }
        }
        if (cache.length === n) {
          var act = rand() < wLru ? "lru" : "lfu", vic;
          if (act === "lru") vic = cache[0];
          else {
            vic = cache[0];
            for (var c2 = 1; c2 < cache.length; c2++) if (freq[cache[c2]] < freq[vic]) vic = cache[c2];
          }
          if (histOrder[act].length >= cap) { var oldH = histOrder[act].shift(); delete hist[act][oldH]; }
          hist[act][vic] = { when: t, freq: freq[vic] }; histOrder[act].push(vic);
          removeFrom(cache, vic); delete freq[vic];
        }
        cache.push(q); freq[q] = fq + 1;
      }
      lecarCum.push(lecarF);
      wTrace.push(wLru);
    }
    return { wTrace: wTrace, lruCum: lruCum, lfuCum: lfuCum, lecarCum: lecarCum, total: refs.length };
  }

  function mountLecar(host) {
    var initN = Number(host.dataset.frames) || 10, initLam = Number(host.dataset.lam) || 0.45;
    host.textContent = "";
    var top = el("div", "st-top");
    var titleEl = el("span", "st-title", "LeCaR · N=" + initN + ", λ=" + initLam.toFixed(2));
    var metaEl = el("span", "st-meta");
    top.appendChild(titleEl); top.appendChild(metaEl);
    host.appendChild(top);

    var grid = el("div", "st-lecar-grid");

    // Panel 1: Decay Curve r(Δt) = d^Δt
    var p1 = el("div", "st-lecar-panel");
    p1.appendChild(el("div", "st-box-lbl", T.decayTitle));
    var svg1 = svgEl("svg", { viewBox: "0 0 360 118", class: "st-svg-chart" });
    p1.appendChild(svg1);
    var rowN = el("div", "st-slider");
    rowN.appendChild(el("span", "", "N:"));
    var rngN = el("input"); rngN.type = "range"; rngN.min = "4"; rngN.max = "20"; rngN.value = String(initN);
    var valN = el("strong", "", String(initN));
    rowN.appendChild(rngN); rowN.appendChild(valN);
    var rowLam = el("div", "st-slider");
    rowLam.appendChild(el("span", "", "λ:"));
    var rngLam = el("input"); rngLam.type = "range"; rngLam.min = "0.10"; rngLam.max = "1.00"; rngLam.step = "0.05"; rngLam.value = String(initLam);
    var valLam = el("strong", "", initLam.toFixed(2));
    rowLam.appendChild(rngLam); rowLam.appendChild(valLam);
    var rowDt = el("div", "st-slider");
    rowDt.appendChild(el("span", "", T.delay + ":"));
    var rngDt = el("input"); rngDt.type = "range"; rngDt.min = "1"; rngDt.max = String(initN); rngDt.value = "1";
    var valDt = el("strong", "", "1");
    rowDt.appendChild(rngDt); rowDt.appendChild(valDt);
    var bar = el("div", "st-bar"), b1 = el("i"), b2 = el("i", "alt");
    bar.appendChild(b1); bar.appendChild(b2);
    var info1 = el("p", "st-note");
    p1.appendChild(rowDt); p1.appendChild(rowN); p1.appendChild(rowLam); p1.appendChild(bar); p1.appendChild(info1);

    // Panel 2: Live 2-Phase Weight Trajectory w_lru(t)
    var p2 = el("div", "st-lecar-panel");
    var p2Head = el("div", "st-box-lbl");
    p2Head.appendChild(el("span", "", T.trajTitle));
    var seedNum = 1;
    var seedBtn = el("button", "st-btn st-seed-btn", "🎲 " + T.reroll + " (seed=1)");
    seedBtn.type = "button";
    p2Head.appendChild(seedBtn);
    p2.appendChild(p2Head);
    var svg2 = svgEl("svg", { viewBox: "0 0 360 118", class: "st-svg-chart" });
    p2.appendChild(svg2);
    var rowT = el("div", "st-slider");
    rowT.appendChild(el("span", "", T.stepLabel + ":"));
    var rngT = el("input"); rngT.type = "range"; rngT.min = "1"; rngT.max = "120"; rngT.value = "120";
    var valT = el("strong", "", "120");
    rowT.appendChild(rngT); rowT.appendChild(valT);
    var info2 = el("p", "st-note");
    p2.appendChild(rowT); p2.appendChild(info2);

    grid.appendChild(p1); grid.appendChild(p2);
    host.appendChild(grid);

    var sim = simLecarTwoPhase(initLam, seedNum);

    function paintDecay() {
      var n = Number(rngN.value), lam = Number(rngLam.value);
      rngDt.max = String(n);
      if (Number(rngDt.value) > n) rngDt.value = String(n);
      var dt = Number(rngDt.value), d = Math.pow(0.005, 1 / n);
      var r = Math.pow(d, dt), mult = Math.exp(lam * r);
      var wReg = 0.5 / (0.5 + 0.5 * mult), wOth = 1 - wReg;

      titleEl.textContent = "LeCaR · N=" + n + ", λ=" + lam.toFixed(2);
      metaEl.textContent = "d = 0.005^(1/" + n + ") ≈ " + d.toFixed(3);
      valN.textContent = String(n); valLam.textContent = lam.toFixed(2); valDt.textContent = String(dt);
      b1.style.width = (wReg * 100).toFixed(1) + "%";
      b2.style.width = (wOth * 100).toFixed(1) + "%";
      info1.textContent = T.reward + " r = " + r.toFixed(3) + " · " + T.factor + " e^(λ·r) = " + mult.toFixed(3)
        + " · " + T.regretted + ": " + wReg.toFixed(3) + " / " + T.other + ": " + wOth.toFixed(3);

      // SVG curve
      while (svg1.firstChild) svg1.removeChild(svg1.firstChild);
      var L = 34, R = 346, Top = 14, Bot = 96, W = R - L, H = Bot - Top;
      svg1.appendChild(svgEl("line", { x1: L, y1: Bot, x2: R, y2: Bot, class: "st-axis" }));
      svg1.appendChild(svgEl("line", { x1: L, y1: Top, x2: L, y2: Bot, class: "st-axis" }));
      svg1.appendChild(svgEl("line", { x1: L, y1: Bot - 0.005 * H, x2: R, y2: Bot - 0.005 * H, class: "st-gridline" }));
      svg1.appendChild(svgEl("text", { x: L - 4, y: Top + 4, "text-anchor": "end", class: "st-svg-lbl" }, "1.0"));
      svg1.appendChild(svgEl("text", { x: L - 4, y: Bot, "text-anchor": "end", class: "st-svg-lbl" }, "0"));
      svg1.appendChild(svgEl("text", { x: R, y: Bot + 14, "text-anchor": "end", class: "st-svg-lbl" }, "Δt=" + n));
      svg1.appendChild(svgEl("text", { x: L, y: Bot + 14, "text-anchor": "start", class: "st-svg-lbl" }, "Δt=1"));
      var pts = [];
      for (var k = 1; k <= n; k++) {
        var px = L + (n > 1 ? (k - 1) / (n - 1) : 0) * W;
        var py = Bot - Math.pow(d, k) * H;
        pts.push(px.toFixed(1) + "," + py.toFixed(1));
      }
      svg1.appendChild(svgEl("polyline", { points: pts.join(" "), class: "st-curve-main" }));
      var cx = L + (n > 1 ? (dt - 1) / (n - 1) : 0) * W, cy = Bot - r * H;
      svg1.appendChild(svgEl("line", { x1: cx, y1: cy, x2: cx, y2: Bot, class: "st-crosshair" }));
      svg1.appendChild(svgEl("line", { x1: L, y1: cy, x2: cx, y2: cy, class: "st-crosshair" }));
      svg1.appendChild(svgEl("circle", { cx: cx, cy: cy, r: 4.5, class: "st-dot-main" }));
      svg1.appendChild(svgEl("text", { x: Math.min(R - 2, cx + 6), y: Math.max(Top + 9, cy - 6), class: "st-svg-val" }, r.toFixed(3)));
    }

    function paintTraj() {
      var step = Math.max(1, Math.min(sim.total, Number(rngT.value)));
      valT.textContent = String(step);
      while (svg2.firstChild) svg2.removeChild(svg2.firstChild);
      var L = 34, R = 346, Top = 18, Bot = 96, W = R - L, H = Bot - Top;
      var splitX = L + (60 / sim.total) * W;
      svg2.appendChild(svgEl("rect", { x: L, y: Top, width: splitX - L, height: H, class: "st-phase-bg1" }));
      svg2.appendChild(svgEl("rect", { x: splitX, y: Top, width: R - splitX, height: H, class: "st-phase-bg2" }));
      svg2.appendChild(svgEl("text", { x: (L + splitX) / 2, y: Top - 5, "text-anchor": "middle", class: "st-svg-lbl" }, T.phase1));
      svg2.appendChild(svgEl("text", { x: (splitX + R) / 2, y: Top - 5, "text-anchor": "middle", class: "st-svg-lbl" }, T.phase2));
      svg2.appendChild(svgEl("line", { x1: L, y1: Top + H / 2, x2: R, y2: Top + H / 2, class: "st-gridline" }));
      svg2.appendChild(svgEl("line", { x1: splitX, y1: Top, x2: splitX, y2: Bot, class: "st-gridline" }));
      svg2.appendChild(svgEl("line", { x1: L, y1: Bot, x2: R, y2: Bot, class: "st-axis" }));
      svg2.appendChild(svgEl("line", { x1: L, y1: Top, x2: L, y2: Bot, class: "st-axis" }));
      svg2.appendChild(svgEl("text", { x: L - 4, y: Top + 4, "text-anchor": "end", class: "st-svg-lbl" }, "1"));
      svg2.appendChild(svgEl("text", { x: L - 4, y: Top + H / 2 + 3, "text-anchor": "end", class: "st-svg-lbl" }, ".5"));
      svg2.appendChild(svgEl("text", { x: L - 4, y: Bot, "text-anchor": "end", class: "st-svg-lbl" }, "0"));
      var pLru = [], pLfu = [];
      for (var i = 0; i < sim.total; i++) {
        var px = L + ((i + 1) / sim.total) * W;
        pLru.push(px.toFixed(1) + "," + (Bot - sim.wTrace[i] * H).toFixed(1));
        pLfu.push(px.toFixed(1) + "," + (Bot - (1 - sim.wTrace[i]) * H).toFixed(1));
      }
      svg2.appendChild(svgEl("polyline", { points: pLfu.join(" "), class: "st-curve-alt" }));
      svg2.appendChild(svgEl("polyline", { points: pLru.join(" "), class: "st-curve-main" }));
      var headX = L + (step / sim.total) * W;
      var wNow = sim.wTrace[step - 1];
      svg2.appendChild(svgEl("line", { x1: headX, y1: Top, x2: headX, y2: Bot, class: "st-crosshair" }));
      svg2.appendChild(svgEl("circle", { cx: headX, cy: Bot - wNow * H, r: 4, class: "st-dot-main" }));
      svg2.appendChild(svgEl("circle", { cx: headX, cy: Bot - (1 - wNow) * H, r: 3.5, class: "st-dot-alt" }));
      info2.textContent = "seed=" + seedNum + " · t=" + step + " · w['lru']=" + wNow.toFixed(2) + " / w['lfu']=" + (1 - wNow).toFixed(2)
        + " · " + T.faultsShort + ": LeCaR " + sim.lecarCum[step - 1] + " / LRU " + sim.lruCum[step - 1] + " / LFU " + sim.lfuCum[step - 1];
    }

    seedBtn.addEventListener("click", function () {
      seedNum = (seedNum % 8) + 1;
      seedBtn.textContent = "🎲 " + T.reroll + " (seed=" + seedNum + ")";
      sim = simLecarTwoPhase(Number(rngLam.value), seedNum);
      paintTraj();
    });
    rngDt.addEventListener("input", paintDecay);
    rngN.addEventListener("input", paintDecay);
    rngLam.addEventListener("input", function () { sim = simLecarTwoPhase(Number(rngLam.value), seedNum); paintDecay(); paintTraj(); });
    rngT.addEventListener("input", paintTraj);
    paintDecay();
    paintTraj();
  }

  function mountMrc(host) {
    var datasets = {
      loop: {
        sizes: [4, 8, 16, 18], total: 600,
        series: [
          { id: "LRU", color: "#e05a47", dash: "", vals: [600, 600, 600, 406] },
          { id: "SIEVE", color: "#8a63d2", dash: "5,3", vals: [600, 600, 600, 406] },
          { id: "Hawkeye", color: "#2563eb", dash: "", vals: [554, 410, 408, 406] },
          { id: "OPT", color: "#16a34a", dash: "3,3", vals: [502, 406, 406, 406] }
        ]
      },
      twophase: {
        sizes: [10, 20, 40], total: 1698,
        series: [
          { id: "LRU", color: "#e05a47", dash: "", vals: [961, 606, 606] },
          { id: "ARC", color: "#16a34a", dash: "", vals: [613, 613, 613] },
          { id: "SIEVE", color: "#8a63d2", dash: "5,3", vals: [1326, 1302, 1230] },
          { id: "LeCaR", color: "#2563eb", dash: "", vals: [810, 628, 620] }
        ]
      },
      zipf: {
        sizes: [10, 50, 100], total: 3000,
        series: [
          { id: "LRU", color: "#e05a47", dash: "", vals: [2647, 1956, 1556] },
          { id: "ARC", color: "#16a34a", dash: "", vals: [2351, 1741, 1364] },
          { id: "SIEVE", color: "#8a63d2", dash: "5,3", vals: [2330, 1726, 1369] },
          { id: "LeCaR", color: "#2563eb", dash: "", vals: [2624, 1860, 1354] }
        ]
      }
    };
    var activeWl = "loop", hidden = {};
    host.textContent = "";
    var top = el("div", "st-top");
    top.appendChild(el("span", "st-title", T.mrcTitle));
    var metaEl = el("span", "st-meta");
    top.appendChild(metaEl);
    var controls = el("div", "st-controls");
    var algoRow = el("div", "st-mrc-algos");
    var chartWrap = el("div", "st-mrc-wrap");
    var svg = svgEl("svg", { viewBox: "0 0 420 185", class: "st-svg-chart st-mrc-svg" });
    chartWrap.appendChild(svg);
    var note = el("p", "st-note", T.mrcHint);
    host.appendChild(top); host.appendChild(controls); host.appendChild(algoRow); host.appendChild(chartWrap); host.appendChild(note);

    ["loop", "twophase", "zipf"].forEach(function (wk) {
      var b = el("button", "st-btn" + (wk === activeWl ? " active" : ""), T.mrcWorkloads[wk]);
      b.type = "button";
      b.dataset.wl = wk;
      b.onclick = function () {
        activeWl = wk;
        Array.prototype.forEach.call(controls.children, function (x) { x.classList.toggle("active", x.dataset.wl === wk); });
        note.textContent = T.mrcHint;
        paint();
      };
      controls.appendChild(b);
    });

    function paint() {
      var ds = datasets[activeWl];
      metaEl.textContent = T.mrcWorkloads[activeWl] + " · " + T.mrcTotal(ds.total);
      algoRow.textContent = "";
      ds.series.forEach(function (sr) {
        var chip = el("button", "st-mrc-chip" + (hidden[sr.id] ? " off" : ""));
        chip.type = "button";
        var sw = el("i", "st-sw"); sw.style.background = sr.color;
        chip.appendChild(sw); chip.appendChild(document.createTextNode(sr.id));
        chip.onclick = function () { hidden[sr.id] = !hidden[sr.id]; paint(); };
        algoRow.appendChild(chip);
      });
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var L = 48, R = 358, Top = 18, Bot = 148, W = R - L, H = Bot - Top;
      var minV = Infinity, maxV = -Infinity;
      ds.series.forEach(function (sr) {
        if (hidden[sr.id]) return;
        sr.vals.forEach(function (v) { if (v < minV) minV = v; if (v > maxV) maxV = v; });
      });
      if (!isFinite(minV)) { minV = 0; maxV = ds.total; }
      var pad = Math.max(20, (maxV - minV) * 0.14);
      var y0 = Math.max(0, Math.floor((minV - pad) / 10) * 10);
      var y1 = Math.ceil((maxV + pad) / 10) * 10;
      if (y1 === y0) y1 = y0 + 10;
      var ticks = 4;
      for (var ti = 0; ti <= ticks; ti++) {
        var tv = y0 + (y1 - y0) * ti / ticks, ty = Bot - (ti / ticks) * H;
        svg.appendChild(svgEl("line", { x1: L, y1: ty, x2: R, y2: ty, class: "st-gridline" }));
        svg.appendChild(svgEl("text", { x: L - 6, y: ty + 3, "text-anchor": "end", class: "st-svg-lbl" }, String(Math.round(tv))));
      }
      svg.appendChild(svgEl("line", { x1: L, y1: Bot, x2: R, y2: Bot, class: "st-axis" }));
      svg.appendChild(svgEl("line", { x1: L, y1: Top, x2: L, y2: Bot, class: "st-axis" }));
      ds.sizes.forEach(function (sz, si) {
        var sx = L + (ds.sizes.length > 1 ? si / (ds.sizes.length - 1) : 0.5) * W;
        svg.appendChild(svgEl("text", { x: sx, y: Bot + 16, "text-anchor": "middle", class: "st-svg-lbl" }, "c=" + sz));
      });
      svg.appendChild(svgEl("text", { x: (L + R) / 2, y: 178, "text-anchor": "middle", class: "st-svg-lbl" }, T.mrcFrames));
      svg.appendChild(svgEl("text", { x: 12, y: (Top + Bot) / 2, "text-anchor": "middle", transform: "rotate(-90 12 " + ((Top + Bot) / 2) + ")", class: "st-svg-lbl" }, T.mrcFaults));
      // Draw curves + endpoint labels (stagger slightly if close)
      var endLabels = [];
      ds.series.forEach(function (sr) {
        if (hidden[sr.id]) return;
        var pts = [], lastX = 0, lastY = 0;
        sr.vals.forEach(function (v, si) {
          var sx = L + (ds.sizes.length > 1 ? si / (ds.sizes.length - 1) : 0.5) * W;
          var sy = Bot - ((v - y0) / (y1 - y0)) * H;
          pts.push(sx.toFixed(1) + "," + sy.toFixed(1));
          lastX = sx; lastY = sy;
        });
        var plAttrs = { points: pts.join(" "), fill: "none", stroke: sr.color, "stroke-width": "2.2", "stroke-linejoin": "round", "stroke-linecap": "round" };
        if (sr.dash) plAttrs["stroke-dasharray"] = sr.dash;
        svg.appendChild(svgEl("polyline", plAttrs));
        endLabels.push({ id: sr.id, color: sr.color, y: lastY, x: lastX + 6 });
        sr.vals.forEach(function (v, si) {
          var sx = L + (ds.sizes.length > 1 ? si / (ds.sizes.length - 1) : 0.5) * W;
          var sy = Bot - ((v - y0) / (y1 - y0)) * H;
          var dot = svgEl("circle", { cx: sx, cy: sy, r: 4.5, fill: sr.color, class: "st-mrc-dot" });
          dot.addEventListener("click", function () {
            note.textContent = sr.id + " · " + T.mrcWorkloads[activeWl] + " · c=" + ds.sizes[si] + " → " + v + " " + T.faultsShort + " (" + T.mrcMissRate(v, ds.total) + ")";
          });
          dot.addEventListener("mouseenter", function () {
            note.textContent = sr.id + " · " + T.mrcWorkloads[activeWl] + " · c=" + ds.sizes[si] + " → " + v + " " + T.faultsShort + " (" + T.mrcMissRate(v, ds.total) + ")";
          });
          var tip = svgEl("title", null, sr.id + " c=" + ds.sizes[si] + ": " + v + " (" + T.mrcMissRate(v, ds.total) + ")");
          dot.appendChild(tip);
          svg.appendChild(dot);
        });
      });
      endLabels.sort(function (a, b) { return a.y - b.y; });
      for (var ei = 1; ei < endLabels.length; ei++) {
        if (endLabels[ei].y - endLabels[ei - 1].y < 11) endLabels[ei].y = endLabels[ei - 1].y + 11;
      }
      endLabels.forEach(function (lb) {
        svg.appendChild(svgEl("text", { x: lb.x, y: Math.min(Bot + 4, lb.y + 3), fill: lb.color, class: "st-mrc-end" }, lb.id));
      });
    }
    paint();
  }

  function mountStepper(host) {
    var algo = host.dataset.algo;
    if (algo === "lecar") { mountLecar(host); return; }
    if (algo === "mrc") { mountMrc(host); return; }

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
        var wrapC = el("div", "st-clock-wrap");
        var cSvg = svgEl("svg", { viewBox: "0 0 260 220", class: "st-clock-svg" });
        var cx = 130, cy = 110, R = 74, nodeR = frames <= 5 ? 22 : 17;
        cSvg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: R, class: "st-clock-ring" }));
        // Hand arrow pointing to s.hand
        var hAng = -Math.PI / 2 + (2 * Math.PI * s.hand) / frames;
        var tipR = R - nodeR - 6;
        var hx = cx + Math.cos(hAng) * tipR, hy = cy + Math.sin(hAng) * tipR;
        cSvg.appendChild(svgEl("line", { x1: cx, y1: cy, x2: hx.toFixed(1), y2: hy.toFixed(1), class: "st-clock-hand" }));
        var aw = 6, al = 9;
        var bx = hx - Math.cos(hAng) * al, by = hy - Math.sin(hAng) * al;
        var px = -Math.sin(hAng) * aw, py = Math.cos(hAng) * aw;
        cSvg.appendChild(svgEl("polygon", { points: hx.toFixed(1) + "," + hy.toFixed(1) + " " + (bx + px).toFixed(1) + "," + (by + py).toFixed(1) + " " + (bx - px).toFixed(1) + "," + (by - py).toFixed(1), class: "st-clock-tip" }));
        cSvg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: 12, class: "st-clock-hub" }));
        cSvg.appendChild(svgEl("text", { x: cx, y: cy + 4, "text-anchor": "middle", class: "st-clock-hub-txt" }, String(s.hand)));
        // Seats around circle
        s.slots.forEach(function (p, i) {
          var ang = -Math.PI / 2 + (2 * Math.PI * i) / frames;
          var nx = cx + Math.cos(ang) * R, ny = cy + Math.sin(ang) * R;
          var lx = cx + Math.cos(ang) * (R + nodeR + 12), ly = cy + Math.sin(ang) * (R + nodeR + 12);
          var cls = "st-clock-node" + (p === null ? " empty" : "") + (i === s.hand ? " hand" : "") + (p === s.ref && s.hit ? " hit" : "");
          cSvg.appendChild(svgEl("circle", { cx: nx.toFixed(1), cy: ny.toFixed(1), r: nodeR, class: cls }));
          cSvg.appendChild(svgEl("text", { x: nx.toFixed(1), y: (ny + 4).toFixed(1), "text-anchor": "middle", class: "st-clock-page" }, p === null ? T.none : String(p)));
          cSvg.appendChild(svgEl("text", { x: lx.toFixed(1), y: (ly + 3).toFixed(1), "text-anchor": "middle", class: "st-svg-lbl" }, "#" + i));
          if (p !== null) {
            var bitOn = s.bits[i] === 1;
            var ux = nx + nodeR * 0.72, uy = ny - nodeR * 0.72;
            cSvg.appendChild(svgEl("circle", { cx: ux.toFixed(1), cy: uy.toFixed(1), r: 8, class: "st-clock-bit" + (bitOn ? " on" : "") }));
            cSvg.appendChild(svgEl("text", { x: ux.toFixed(1), y: (uy + 3).toFixed(1), "text-anchor": "middle", class: "st-clock-bit-txt" + (bitOn ? " on" : "") }, String(s.bits[i])));
          }
        });
        wrapC.appendChild(cSvg);
        stage.appendChild(wrapC);
        var detail = s.evicted !== null ? T.evicted + ": " + s.evicted : s.hit ? T.loaded + " bit=1" : T.cold;
        if (s.cleared.length) detail += " · 1→0: [" + s.cleared.join(", ") + "]";
        setNote(s.hit ? "hit" : "fault", s.hit ? T.hit : T.fault, detail);
      } else if (algo === "arc") {
        metaEl.textContent = "p = " + Number(s.p.toFixed(2)) + " · " + s.faults + " " + T.faults;
        var arcWrap = el("div", "st-arc");
        var pPct = Math.max(0, Math.min(100, (100 * s.p / frames)));
        // Sliding p ruler
        var ruler = el("div", "st-arc-ruler");
        var rLine = el("div", "st-arc-p-pin"); rLine.style.left = pPct.toFixed(1) + "%";
        rLine.appendChild(el("span", "st-arc-p-badge", "p = " + Number(s.p.toFixed(2)) + " / " + frames));
        ruler.appendChild(el("span", "st-arc-edge l", "0"));
        ruler.appendChild(rLine);
        ruler.appendChild(el("span", "st-arc-edge r", String(frames)));
        arcWrap.appendChild(ruler);
        // Unified RAM track: [ T1 |◀ p ▶| T2 ]
        var ram = el("div", "st-arc-ram");
        var t1Pane = el("div", "st-arc-part");
        t1Pane.appendChild(el("div", "st-box-lbl", T.arcT1 + " · " + s.T1.length));
        var t1Sl = el("div", "st-slots");
        if (!s.T1.length) t1Sl.appendChild(el("span", "st-slot empty", T.none));
        else s.T1.forEach(function (q) { t1Sl.appendChild(slot(q)); });
        t1Pane.appendChild(t1Sl);
        var wall = el("div", "st-arc-wall");
        var t2Pane = el("div", "st-arc-part");
        t2Pane.appendChild(el("div", "st-box-lbl", T.arcT2 + " · " + s.T2.length));
        var t2Sl = el("div", "st-slots");
        if (!s.T2.length) t2Sl.appendChild(el("span", "st-slot empty", T.none));
        else s.T2.forEach(function (q) { t2Sl.appendChild(slot(q, q === s.ref && s.hit ? { cls: "hit" } : null)); });
        t2Pane.appendChild(t2Sl);
        ram.appendChild(t1Pane); ram.appendChild(wall); ram.appendChild(t2Pane);
        arcWrap.appendChild(ram);
        // Aligned ghost shelves: B1 ← ... B2 →
        var ghosts = el("div", "st-arc-ghosts");
        ghosts.appendChild(box(T.arcB1, String(s.B1.length), s.B1.map(function (q) { return slot(q, { cls: "ghost" }); })));
        ghosts.appendChild(box(T.arcB2, String(s.B2.length), s.B2.map(function (q) { return slot(q, { cls: "ghost" }); })));
        arcWrap.appendChild(ghosts);
        stage.appendChild(arcWrap);
        setNote(s.hit ? "hit" : "fault", T.caseNames[s.kase], "p = " + Number(s.p.toFixed(2)) + " / " + frames);
      } else if (algo === "hawkeye") {
        metaEl.textContent = "PC " + s.pc + " · c=" + frames + " · " + s.faults + " " + T.faults;
        if (s.t0 !== null && s.t > s.t0) {
          var br = el("div", "st-bracket");
          var span = el("div", "st-bracket-bar", "t0=" + s.t0 + " → t=" + s.t + " (" + (s.status === "hit" ? T.optHit : T.optMiss) + ")");
          span.classList.add(s.status === "hit" ? "ok" : "bad");
          var totalCols = s.occ.length || 1;
          span.style.marginLeft = (100 * s.t0 / totalCols).toFixed(1) + "%";
          span.style.width = Math.max(18, 100 * (s.t - s.t0) / totalCols).toFixed(1) + "%";
          br.appendChild(span);
          stage.appendChild(br);
        }
        var occ = el("div", "st-occ");
        occ.appendChild(el("span", "st-occ-cap", "c = " + frames));
        s.occ.forEach(function (v, j) {
          var isFull = v >= frames;
          var isIn = !isFull && s.t0 !== null && j >= s.t0 && j < s.t;
          var col = el("div", "st-occ-col"), brBar = el("div", "st-occ-bar" + (isFull ? " full" : (isIn ? " in" : "")));
          col.title = "t=" + j + ": occ=" + v;
          brBar.style.height = Math.round(100 * Math.min(v, frames) / frames) + "%";
          col.appendChild(el("div", "st-occ-val", String(v)));
          col.appendChild(brBar);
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
        var pcList = s.seenPcs && s.seenPcs.length ? s.seenPcs : Object.keys(s.counter).sort();
        pcList.forEach(function (k) {
          var val = s.counter[k] !== undefined ? s.counter[k] : 4;
          cRow.appendChild(slot("PC " + k + ": " + val + "/7 (" + (val >= 4 ? T.friendly : T.averse) + ")", { cls: val >= 4 ? "hit" : "" }));
        });
        if (cRow.children.length) stage.appendChild(cRow);
        // Live RRIP cache row
        stage.appendChild(box(T.rripLabel, T.rripHint, s.cache.map(function (it) {
          var rCls = it.rrip === 0 ? "rrip-0" : (it.rrip === 7 ? "rrip-7" : (it.rrip >= 6 ? "rrip-6" : "rrip-mid"));
          var sl = el("span", "st-slot " + rCls + (it.page === s.ref && s.cacheHit ? " hit" : ""));
          sl.appendChild(document.createTextNode(String(it.page)));
          sl.appendChild(el("span", "b " + rCls, "r=" + it.rrip));
          return sl;
        })));
        var pill = s.status === "hit" ? T.optHit : s.status === "miss" ? T.optMiss : T.first;
        var hDetail = "t=" + s.t + " · x=" + s.ref + (s.pc0 !== null ? " · pc0=" + s.pc0 : "") + (s.evicted !== null ? " · " + T.evicted + ": " + s.evicted : "") + (s.changes && s.changes.length ? " · " + s.changes.join(" · ") : "");
        setNote(s.status === "hit" ? "hit" : "fault", pill, hDetail);
      } else if (algo === "marker") {
        metaEl.textContent = "H_" + frames + "≈" + data.Hk.toFixed(2) + " · " + s.faults + " " + T.faults;
        stage.appendChild(box("Cache (" + frames + ")", T.marked + ": " + s.marked.length, s.cache.map(function (q) {
          var pval = s.preds && s.preds[q] !== undefined ? " (" + T.predShort + "=" + s.preds[q] + ")" : "";
          var sl = slot(q + pval, { cls: s.marked.indexOf(q) >= 0 ? "marked" : "" });
          if (s.stale && s.stale.indexOf(q) >= 0) sl.appendChild(el("span", "st-badge-stale", T.stale));
          return sl;
        })));
        if (s.clen > 0) {
          var chBox = el("div", "st-chain");
          chBox.appendChild(el("span", "st-chain-lbl", T.dominoLabel + ":"));
          var seq = s.chainMembers && s.chainMembers.length ? s.chainMembers.join(" → ") : String(s.cid);
          chBox.appendChild(el("span", "st-chain-seq", seq));
          var isRand = s.clen > data.Hk;
          chBox.appendChild(el("span", "st-chain-pill " + (isRand ? "rand" : "pred"),
            s.clen + " / " + data.Hk.toFixed(2) + " · " + (isRand ? T.randMode : T.predMode)));
          stage.appendChild(chBox);
        }
        var mp = s.hit ? T.hit : s.kind === "cold" ? T.cold : (s.kind === "clean" ? T.clean : T.stale);
        var md = s.mode ? (T.chain + ": " + s.clen + " · " + (s.mode === "pred" ? T.predMode : T.randMode) + " · " + T.evicted + ": " + s.evicted) : "x = " + s.ref;
        setNote(s.hit ? "hit" : "fault", mp, md);
      } else if (algo === "linux") {
        metaEl.textContent = "age=" + s.age + " · " + s.faults + " " + T.faults;
        var ruler = el("div", "st-ruler");
        var rTop = el("div", "st-ruler-top");
        rTop.appendChild(el("span", "st-ruler-lbl", T.ageRuler + " = " + s.age));
        if (s.refaultE !== null) {
          var okRef = s.refaultDist <= s.activeAtCheck;
          rTop.appendChild(el("span", "st-ruler-res " + (okRef ? "ok" : "bad"),
            T.refaultCheck + ": R−E = " + s.refaultR + "−" + s.refaultE + " = " + s.refaultDist + (okRef ? " ≤ " : " > ") + "active(" + s.activeAtCheck + ")"));
          ruler.appendChild(rTop);
          var maxSpan = Math.max(1, s.refaultDist, s.activeAtCheck);
          var bars = el("div", "st-ruler-bars");
          var bDist = el("div", "st-rbar-row");
          bDist.appendChild(el("span", "st-rbar-k", "R−E"));
          var trD = el("div", "st-rbar-tr"), flD = el("i", okRef ? "ok" : "bad");
          flD.style.width = Math.max(6, Math.round(100 * s.refaultDist / maxSpan)) + "%";
          trD.appendChild(flD); bDist.appendChild(trD); bDist.appendChild(el("span", "st-rbar-v", String(s.refaultDist)));
          var bAct = el("div", "st-rbar-row");
          bAct.appendChild(el("span", "st-rbar-k", "active"));
          var trA = el("div", "st-rbar-tr"), flA = el("i", "lim");
          flA.style.width = Math.max(s.activeAtCheck ? 6 : 0, Math.round(100 * s.activeAtCheck / maxSpan)) + "%";
          trA.appendChild(flA); bAct.appendChild(trA); bAct.appendChild(el("span", "st-rbar-v", String(s.activeAtCheck)));
          bars.appendChild(bDist); bars.appendChild(bAct);
          ruler.appendChild(bars);
        } else {
          ruler.appendChild(rTop);
        }
        stage.appendChild(ruler);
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
