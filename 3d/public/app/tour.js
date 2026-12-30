// 3d.compu.tr: the tour of a first visit. Seven short cards, one idea each, each pointing at the real control
// with a spotlight: what the tool is, the start card, the tools, Plan and 3D with the storeys, the properties,
// the steps from Project to Hand in, and where help is (with one next action, never forced).
//   Shown once: localStorage compu3d:tour ("1" once it was shown). Again from the "?" menu (ctx.tour.label(),
//   ctx.tour.start()) and from the command search ("tur", "tutorial", "tanıtım"). Never in /embed/ (features
//   load only in the full tool) nor in a lesson (ctx.lesson). A visitor who came with a project (?p=) or a shared
//   link (#x=) is not stopped: a small "Tanıtım turu" chip offers it instead.
//   Words: tour-words.js, one table per language of the tool (the page's <html lang>), the same keys in each; a
//   missing key comes from en, then tr (and says so with its own lang). Placeholders {x} (numbers by
//   Intl.NumberFormat), plurals {one, other} by Intl.PluralRules, **x** a control's name in bold; _meta.dir lays it
//   out (the "5 / 7" counter kept left to right inside rtl text).
//   Targets: data-tour="..." on the controls (ui.js, project.js), never their text or place. A step whose
//   control is hidden at this size uses its narrow one (the phone's bottom tabs), or is left out. A step's words
//   may need a control to be there (need: the storey buttons), else it says how they come.
//   The language changed while it is open (its first card, the settings): the card is drawn again at the same step in
//   the new words, the focus where it was (i18n-live.js, no reload). A reload while it is open comes back to the same
//   step: sessionStorage compu3d:tour-resume {step, at}, its own key (written for the language only when the change
//   reloads the page after all).
// It changes nothing in the tool: it opens no panel, only points (a press on the dimmed page nudges the card); on
// closing the focus goes back where it was, and a tour skipped says where it can be found again.
import { TOUR } from "./tour-words.js";
import { S } from "./strings.js";
import * as I from "./i18n-live.js";

export const WORDS = TOUR;
export const css = true;
export const live = true;
const ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M9 21h6M12 5h6.5l2 2.5-2 2.5H12M12 12H5.5l-2 2.5 2 2.5H12"/></svg>`;
const SEEN = "compu3d:tour", RESUME = "compu3d:tour-resume", RESUME_MS = 120000;

// ---------- words (no DOM: tests/tour.test.mjs) ----------
// the table chain for a language: requested (and its base, "pt-BR" > "pt"), then en, then tr
export function chain(lang, table = TOUR) {
  const l = String(lang || "").toLowerCase(), base = l.split("-")[0];
  return [...new Set([l, base, "en", "tr"])].filter(k => table[k]);
}
// one string and the table it came from: the first table that has the key; {x} filled (a number in that
// language's digits); a plural by its count (vars.n)
export function sayAt(lang, key, vars = {}, table = TOUR) {
  const tabs = chain(lang, table), at = tabs.find(k => table[k][key] != null);
  let v = at ? table[at][key] : key;
  if (v && typeof v === "object") {
    let cat = "other"; try { cat = new Intl.PluralRules(at).select(Number(vars.n)); } catch { /* an unknown code: other */ }
    v = v[cat] ?? v.other ?? Object.values(v)[0];
  }
  const num = (x) => { if (typeof x !== "number") return String(x); try { return new Intl.NumberFormat(at).format(x); } catch { return String(x); } };
  return { text: String(v).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? num(vars[k]) : m)), lang: at || "" };
}
export const say = (lang, key, vars, table) => sayAt(lang, key, vars, table).text;
// "5 / 7" kept left to right wherever it stands (in rtl text a bare "5 / 7" shows as "7 / 5"): each run of
// numbers joined by / : - is isolated (U+2066 … U+2069)
export const isoNums = (t) => String(t).replace(/\p{Nd}+(?:\s*[/:\-–]\s*\p{Nd}+)+/gu, (m) => "\u2066" + m + "\u2069");
// a control's name in bold: **x** > <b>x</b>, after escaping
export const rich = (t, esc) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
export const dirOf = (lang, table = TOUR) => { const t = chain(lang, table).map(k => table[k]._meta).find(m => m && m.dir); return t ? t.dir : "ltr"; };
// the seen flag, in a storage given (localStorage in the page)
export const seen = (store) => { try { return store.getItem(SEEN) === "1"; } catch { return true; } };
export const markSeen = (store) => { try { store.setItem(SEEN, "1"); } catch { /* private mode: shown again next time */ } };
// what a page load does: "start", "chip" or "" (lesson: nothing; seen: nothing; came with a project or link: the chip)
export function arrival({ seen: was, lesson, url }) {
  if (lesson || was) return "";
  const u = new URL(url, "http://x/");
  return u.searchParams.has("p") || /^#x=/.test(u.hash) ? "chip" : "start";
}
// a resume written before a reload, if it is young
// (written by the language's change: always; written as the page went away: only when this load is a reload, not
// a visit to another address in the same tab)
export function resumeOf(text, now = Date.now(), reload = true) {
  try { const r = JSON.parse(text); return r && typeof r.step === "string" && now - r.at >= 0 && now - r.at < RESUME_MS && (r.why === "lang" || reload) ? r.step : ""; } catch { return ""; }
}

// The steps, in their order: each with the controls it may point at, the first one that shows wins. t / b are
// the keys of its title and text; a step with no control (the welcome) stands in the middle.
export const STEPS = [
  // (the welcome points at nothing, but stands beside the start card where it can, not over it)
  { id: "welcome", t: "welcome_t", b: "welcome_b", near: ["start"] },
  { id: "start", at: [{ sel: ["start"], t: "start_t", b: "start_b" }, { sel: ["file"], t: "file_t", b: "file_b" }] },
  { id: "tools", at: [{ sel: ["tools"], t: "tools_t", b: "tools_b" }, { sel: ["nb-tools"], t: "tools_t", b: "tools_phone_b" }] },
  // (the storey buttons show only in Plan, and only once there are storeys: else the words say how they come)
  { id: "views", at: [{ sel: ["views", "storeys"], need: "storeys", t: "views_t", b: "views_b" }, { sel: ["views"], t: "views_t", b: "views_plain_b" }] },
  { id: "panel", at: [{ sel: ["panel"], t: "panel_t", b: "panel_b" }, { sel: ["nb-props"], t: "panel_t", b: "panel_phone_b" }] },
  { id: "route", at: [{ sel: ["route"], t: "route_t", b: "route_b" }, { sel: ["route-menu"], t: "route_t", b: "route_menu_b" }, { sel: ["nb-steps"], t: "route_t", b: "route_phone_b" }] },
  // (the last stays without its control: it carries the next actions)
  { id: "help", last: true, at: [{ sel: ["help"], t: "help_t", b: "help_b" }], t: "help_t", b: "help_alone_b" },
];

// ---------- the page ----------
export function mount(ctx) {
  const { root, esc } = ctx;
  const doc = root.ownerDocument, win = doc.defaultView;
  const lang = () => doc.documentElement.lang || ctx.ui || "tr";
  const w = (k, v) => say(lang(), k, v);
  // the same as HTML: escaped, **x** in bold, and in its own lang when it fell back to another table
  const base = (l) => String(l || "").toLowerCase().split("-")[0];
  const hw = (k, v, fmt = esc) => { const r = sayAt(lang(), k, v), h = fmt === esc ? esc(r.text) : fmt(r.text); return r.lang && base(r.lang) !== base(lang()) ? `<span lang="${esc(r.lang)}">${h}</span>` : h; };
  const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
  const ls = (() => { try { return win.localStorage; } catch { return null; } })(), ss = (() => { try { return win.sessionStorage; } catch { return null; } })();

  let placed = "", box = null, hole = null, card = null, at = 0, steps = [], back = null, timer = 0, raf = 0, chip = null;
  const isOpen = () => !!box;
  const touch = () => win.matchMedia?.("(pointer: coarse)").matches && !win.matchMedia("(any-pointer: fine)").matches;

  // a control by its data-tour, if it is on the screen at this size
  function shown(el) {
    if (!el || !el.isConnected || el.closest("[hidden]")) return null;
    const r = el.getBoundingClientRect(), vw = win.innerWidth, vh = win.innerHeight;
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) return null;
    const cs = win.getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return null;
    return r;
  }
  function find(at1) {
    const of = (k) => [...root.querySelectorAll(`[data-tour="${k}"]`)].map(shown).filter(Boolean);
    if (at1.need && !of(at1.need).length) return null;
    const rs = at1.sel.flatMap(of);
    if (!rs.length) return null;
    const r = { left: Math.min(...rs.map(x => x.left)), top: Math.min(...rs.map(x => x.top)), right: Math.max(...rs.map(x => x.right)), bottom: Math.max(...rs.map(x => x.bottom)) };
    return { ...r, width: r.right - r.left, height: r.bottom - r.top };
  }
  // the steps that can be shown now, each with its control and words
  function plan() {
    const out = [];
    for (const st of STEPS) {
      if (!st.at) { out.push({ id: st.id, t: st.t, b: st.b, rect: null, near: st.near ? find({ sel: st.near }) : null, last: st.last }); continue; }
      let got = null;
      for (const a of st.at) { const r = find(a); if (r) { got = { id: st.id, t: a.t, b: a.b, rect: r, last: st.last }; break; } }
      if (!got && st.last) got = { id: st.id, t: st.t, b: st.b, rect: null, last: true };
      // (a touch screen has no keyboard to speak of: the help card leaves the keys out)
      if (got && got.b === "help_b" && touch()) got.b = "help_touch_b";
      if (got) out.push(got);
    }
    return out;
  }

  // ---------- open, move, close ----------
  // (asked: opened from the "?" menu or the command search, which the person already knows; else, by itself or from
  // the chip that goes away, a skip says where it is)
  let asked = false, live = null, inner = null;
  function start(from = "welcome", opener, ask = false) {
    hideChip(true);
    if (isOpen()) { go(from); return; }
    if (ctx.lesson) return;
    if (ls) markSeen(ls);
    asked = ask;
    back = opener || (doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null);
    box = doc.createElement("div"); box.className = "c3-tour";
    // (the card's words are drawn into its inner part; the live line beside them stays, so that a step changed by
    // a key, with the focus kept on the card, is read out too)
    box.innerHTML = `<div class="c3-tour-hole" aria-hidden="true"></div><div class="c3-tour-card" role="dialog" aria-modal="true" tabindex="-1"><div class="c3-tour-in"></div><p class="c3-tour-sr" role="status" aria-live="polite"></p></div>`;
    hole = box.firstElementChild; card = box.lastElementChild; inner = card.firstElementChild; live = card.lastElementChild;
    // (a press on the dimmed page, or on the control the light shows, neither closes the tour nor takes the focus
    // from the card: the card nudges, so the press is not lost without a word)
    box.addEventListener("pointerdown", (e) => { if (!card.contains(e.target)) { e.preventDefault(); card.focus({ preventScroll: true }); nudge(); } });
    card.addEventListener("keydown", onKey);
    card.addEventListener("click", onClick);
    card.addEventListener("change", onChange);
    root.append(box);
    win.addEventListener("resize", soon); win.addEventListener("scroll", soon, true);
    timer = win.setInterval(follow, 400);
    steps = plan(); at = Math.max(0, steps.findIndex(x => x.id === from));
    draw(true);
  }
  function nudge() {
    card.classList.remove("c3-tour-nudge"); void card.offsetWidth; card.classList.add("c3-tour-nudge");
    win.clearTimeout(nudge.t); nudge.t = win.setTimeout(() => card?.classList.remove("c3-tour-nudge"), 700);
  }
  function close(why) {
    if (!box) return;
    // (skipped before its end, not asked for: where to find it again, once, in the tool's own message line)
    const tell = why === "skip" && !asked && ctx.toast ? w(find({ sel: ["help"] }) ? "skipped" : "skipped_alone") : "";
    win.removeEventListener("resize", soon); win.removeEventListener("scroll", soon, true);
    win.clearInterval(timer); win.cancelAnimationFrame(raf);
    box.remove(); box = hole = card = null;
    try { ss?.removeItem(RESUME); } catch { /* none */ }
    const to = back && back.isConnected && !back.closest("[hidden]") ? back : ctx.ed?.canvas;
    back = null;
    to?.focus?.({ preventScroll: true });
    if (tell) ctx.toast(tell);
  }
  function go(id) { steps = plan(); const i = steps.findIndex(x => x.id === id); at = i < 0 ? Math.min(at, steps.length - 1) : i; draw(true); }
  const move = (d) => { const cur = steps[at]?.id; steps = plan(); const i = Math.max(0, steps.findIndex(x => x.id === cur)); const j = i + d; if (j < 0) return; if (j >= steps.length) { close("done"); return; } at = j; draw(true); };
  function soon() { win.cancelAnimationFrame(raf); raf = win.requestAnimationFrame(follow); }
  // the size or the screen changed: the same step, its control looked for again (or the narrow one), placed again
  function follow() {
    if (!box) return;
    const cur = steps[at]?.id, next = plan(), i = next.findIndex(x => x.id === cur);
    const same = next.length === steps.length && i === at && JSON.stringify(next[at]?.rect) === JSON.stringify(steps[at]?.rect) && JSON.stringify(next[at]?.near) === JSON.stringify(steps[at]?.near) && next[at]?.b === steps[at]?.b;
    // (the card's own size may change too: a touch screen's larger buttons, a font loaded late)
    if (same) { if (card.offsetWidth + "x" + card.offsetHeight !== placed) place(steps[at], dirOf(lang()) === "rtl"); return; }
    const words = next[i]?.b !== steps[at]?.b || next.length !== steps.length;
    steps = next; at = i < 0 ? Math.min(at, steps.length - 1) : i;
    draw(words);
  }

  // ---------- the card ----------
  function draw(words) {
    const st = steps[at]; if (!st) { close("done"); return; }
    const n = steps.length, rtl = dirOf(lang()) === "rtl", key = mac ? "⌘K" : "Ctrl+K";
    if (words) {
      const title = w(st.t), langs = Object.keys(S);
      card.setAttribute("dir", rtl ? "rtl" : "ltr"); card.setAttribute("lang", lang());
      card.setAttribute("aria-label", w("dialog", { t: title }));
      const kept = doc.activeElement === card;
      const btn = (k, cls, label) => `<button type="button" data-tour-do="${k}" class="${cls}">${hw(label)}</button>`;
      inner.innerHTML = `<i class="c3-tour-arrow" aria-hidden="true"></i>
        <header><h2 id="c3-tour-t">${hw(st.t)}</h2><button type="button" class="c3-tour-x" data-tour-do="skip" aria-label="${esc(w("close"))}">✕</button></header>
        <p id="c3-tour-b">${hw(st.b, { key }, (t) => rich(t, esc))}</p>
        ${st.id === "welcome" ? `<p class="c3-tour-meta"><span>${hw("length", { n })}</span>${langs.length > 1 && !new URLSearchParams(win.location.search).has("ui") ? `<label>${hw("lang")} <select data-tour-lang>${langs.map(l => `<option value="${esc(l)}" lang="${esc(l)}"${l === lang() ? " selected" : ""}>${esc(TOUR[l]?._meta?.name || l)}</option>`).join("")}</select></label>` : ""}</p>` : ""}
        ${st.last ? `<div class="c3-tour-next">${ctx.openExample && ctx.examples?.length ? btn("example", "c3-tour-go", "go_example") : ""}${ctx.openProject ? btn("setup", "c3-tour-go", "go_setup") : ""}</div>` : ""}
        <footer><span class="c3-tour-dots" aria-hidden="true">${steps.map((x, i) => `<i${i === at ? ' class="on"' : ""}></i>`).join("")}</span><span class="c3-tour-count"><span aria-hidden="true">${esc(isoNums(w("count", { i: at + 1, n })))}</span><span class="c3-tour-sr" id="c3-tour-n">${esc(w("step_of", { i: at + 1, n }))}</span></span>
          <span class="c3-tour-btns">${st.last ? "" : btn("skip", "c3-tour-skip", "skip")}${at ? btn("back", "c3-tour-back", "back") : ""}${btn("next", "c3-tour-primary", st.last ? "done" : "next")}</span></footer>`;
      card.setAttribute("aria-describedby", "c3-tour-n c3-tour-b");
      // (the focus stays on the card: its new name is not read out by every screen reader, the live line is)
      live.textContent = "";
      if (kept) { const say1 = `${w("step_of", { i: at + 1, n })}. ${title}. ${inner.querySelector("#c3-tour-b").textContent}`; win.setTimeout(() => { if (live) live.textContent = say1; }, 60); }
    }
    place(st, rtl);
    if (words) card.focus({ preventScroll: true });
  }
  // where the card goes: beside its control, never over it, inside the window; on a phone docked at the bottom
  // (or at the top, when the control is down there)
  function place(st, rtl) {
    const vw = win.innerWidth, vh = win.innerHeight, M = 8, G = 12, phone = vw < 620;
    card.style.maxHeight = ""; card.style.width = phone ? `${vw - 2 * M}px` : "";
    let cw = card.offsetWidth, ch = card.offsetHeight, x, y, side = "";
    const sidesOf = (r) => {
      const cy = (r.top + r.bottom) / 2, end = rtl ? "left" : "right", start = rtl ? "right" : "left";
      return phone ? (cy > vh / 2 ? ["top", "bottom"] : ["bottom", "top"]) : ["bottom", "top", end, start];
    };
    const roomOf = (r) => ({ bottom: vh - M - (r.bottom + G), top: r.top - G - M, right: vw - M - (r.right + G), left: r.left - G - M });
    const fitsIn = (room, s) => (s === "bottom" || s === "top" ? room[s] >= ch && vw - 2 * M >= cw : room[s] >= cw && vh - 2 * M >= ch);
    // (the welcome: beside the start card if it fits whole there, else in the middle as before)
    let r = st.rect, near = false;
    if (!r && st.near) { const room = roomOf(st.near); if (sidesOf(st.near).some(s => fitsIn(room, s))) { r = st.near; near = true; } }
    if (r) {
      if (near) { Object.assign(hole.style, { left: vw / 2 + "px", top: vh / 2 + "px", width: "0px", height: "0px" }); hole.classList.add("c3-tour-none"); }
      else {
        const pad = 4, hx = Math.max(2, r.left - pad), hy = Math.max(2, r.top - pad);
        Object.assign(hole.style, { left: hx + "px", top: hy + "px", width: Math.min(vw - 2, r.right + pad) - hx + "px", height: Math.min(vh - 2, r.bottom + pad) - hy + "px" });
        hole.classList.remove("c3-tour-none");
      }
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, sides = sidesOf(r), room = roomOf(r);
      const fits = (s) => fitsIn(room, s);
      side = sides.find(fits);
      // (long words, a tall control: a wider card is shorter, and may fit above or below it whole)
      if (!side && !phone) {
        for (const wide of [480, 560]) {
          if (wide > vw - 2 * M) break;
          card.style.width = wide + "px"; cw = card.offsetWidth; ch = card.offsetHeight;
          side = sides.filter(s => s === "top" || s === "bottom").find(fits);
          if (side) break;
        }
        if (!side) { card.style.width = ""; cw = card.offsetWidth; ch = card.offsetHeight; }
      }
      if (!side) {
        // nothing fits whole: the side with most room, the card scrolls inside it
        side = sides.slice().sort((a, b) => (room[b] / (b === "top" || b === "bottom" ? ch : cw)) - (room[a] / (a === "top" || a === "bottom" ? ch : cw)))[0];
        if (side === "top" || side === "bottom") { card.style.maxHeight = Math.max(120, room[side]) + "px"; ch = card.offsetHeight; }
      }
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      if (side === "bottom") { y = r.bottom + G; x = clamp(cx - cw / 2, M, vw - cw - M); }
      else if (side === "top") { y = r.top - G - ch; x = clamp(cx - cw / 2, M, vw - cw - M); }
      else if (side === "right") { x = r.right + G; y = clamp(cy - ch / 2, M, vh - ch - M); }
      else { x = r.left - G - cw; y = clamp(cy - ch / 2, M, vh - ch - M); }
      if (phone) x = M;
      // the arrow: on the side facing the control, as near its middle as the card allows
      const a = card.querySelector(".c3-tour-arrow");
      a.dataset.side = near ? "" : side;
      if (side === "top" || side === "bottom") { a.style.left = clamp(cx - x, 18, cw - 18) + "px"; a.style.top = ""; }
      else { a.style.top = clamp(cy - y, 18, ch - 18) + "px"; a.style.left = ""; }
    } else {
      Object.assign(hole.style, { left: vw / 2 + "px", top: vh / 2 + "px", width: "0px", height: "0px" });
      hole.classList.add("c3-tour-none");
      const nav = phone ? root.querySelector(".c3-narrow")?.getBoundingClientRect() : null;
      x = phone ? M : (vw - cw) / 2;
      y = phone ? (nav && nav.height ? nav.top : vh) - ch - G : Math.max(M, (vh - ch) / 2);
      card.querySelector(".c3-tour-arrow").dataset.side = "";
    }
    card.style.left = Math.round(x) + "px"; card.style.top = Math.round(Math.max(M, y)) + "px";
    placed = card.offsetWidth + "x" + card.offsetHeight;
    card.dataset.side = side;
  }

  // ---------- keys, presses ----------
  function onKey(e) {
    const rtl = card.getAttribute("dir") === "rtl";
    // (Esc on the language list goes back to the card first: a popup the list has open may let it through)
    if (e.key === "Escape") { if (e.target.closest("select")) card.focus({ preventScroll: true }); else close("skip"); }
    else if (e.key === "Tab") {
      const f = [...card.querySelectorAll("button, select, a[href]")].filter(x => !x.disabled);
      if (!f.length) return;
      const i = f.indexOf(doc.activeElement);
      if (e.shiftKey && (i <= 0)) { f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); }
      else if (i < 0) { (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
      else return e.stopPropagation();
    }
    else if (e.target.closest("select")) { e.stopPropagation(); return; }
    else if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) move(1);
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) move(-1);
    else if (e.key === "Enter" && e.target === card) move(1);
    else { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  }
  function onClick(e) {
    const k = e.target.closest("[data-tour-do]")?.dataset.tourDo; if (!k) return;
    if (k === "skip") close("skip");
    else if (k === "back") move(-1);
    else if (k === "next") move(1);
    else if (k === "example") { close("done"); ctx.openExample(ctx.examples[0].file); }
    else if (k === "setup") { close("done"); ctx.openProject("setup"); }
  }
  function onChange(e) {
    const s = e.target.closest("[data-tour-lang]"); if (!s || s.value === lang()) return;
    // the language changes in place: the card is drawn again by onLang below. Should the change reload the page after
    // all (main.js: a part that cannot follow yet), the tour comes back at this step: the mark is written first, and
    // taken away again once the language has changed with the page still here
    const v = s.value;
    try { ss?.setItem(RESUME, JSON.stringify({ step: steps[at]?.id || "welcome", at: Date.now(), why: "lang" })); } catch { /* none */ }
    // (no switch after all: the picker and the resume mark go back)
    if (ctx.setLang) ctx.setLang(v, () => { if (s.isConnected) s.value = lang(); try { ss?.removeItem(RESUME); } catch { /* none */ } });
    if (lang() === v) try { ss?.removeItem(RESUME); } catch { /* none */ }
  }
  // a reload by some other way while it is open (the settings' language): back at this step too
  win.addEventListener("pagehide", () => { if (isOpen() && !ss?.getItem(RESUME)) try { ss?.setItem(RESUME, JSON.stringify({ step: steps[at]?.id || "welcome", at: Date.now(), why: "hide" })); } catch { /* none */ } });
  // while it is open no key reaches the tool (a W typed must not start a wall behind the card)
  ctx.keys.unshift((e) => { if (!isOpen()) return false; if (!box.contains(e.target)) card.focus({ preventScroll: true }); return true; });

  // ---------- the chip: offered, not forced ----------
  function showChip() {
    if (chip || isOpen()) return;
    const view = ctx.view;
    chip = doc.createElement("div"); chip.className = "c3-tour-chip";
    chip.innerHTML = `<button type="button" data-chip="go" title="${esc(w("chip_tip"))}">${ctx.icon ? ctx.icon("help") : ""}<span>${esc(w("chip"))}</span></button><button type="button" data-chip="x" aria-label="${esc(w("chip_close"))}">✕</button>`;
    chip.addEventListener("click", (e) => { const k = e.target.closest("[data-chip]")?.dataset.chip; if (k === "go") start(); else if (k === "x") { if (ls) markSeen(ls); hideChip(); } });
    // (it stays until it is taken or dismissed: no time limit to reach it by keyboard)
    view.append(chip);
  }
  function hideChip(taken) { if (!chip) return; chip.remove(); chip = null; if (taken && ls) markSeen(ls); }

  // ---------- the language changed in place: the same step in the new words, the focus kept ----------
  I.onLangChange(() => {
    if (chip) { const g = chip.querySelector('[data-chip="go"]'); g.title = w("chip_tip"); g.querySelector("span").textContent = w("chip"); chip.querySelector('[data-chip="x"]').setAttribute("aria-label", w("chip_close")); }
    if (!box) return;
    const a = doc.activeElement, onSel = !!a?.closest?.("[data-tour-lang]"), onBtn = card.contains(a) ? a.dataset?.tourDo || "" : "", cur = steps[at]?.id;
    steps = plan(); const i = steps.findIndex(x => x.id === cur); at = i < 0 ? Math.min(at, steps.length - 1) : i;
    draw(true);
    const back1 = onSel ? inner.querySelector("[data-tour-lang]") : onBtn ? inner.querySelector(`[data-tour-do="${onBtn}"]`) : null;
    back1?.focus({ preventScroll: true });
  }, { order: I.ORDER.panel });

  // ---------- the menu, the command search ----------
  ctx.commands.push({ id: "tour", get title() { return w("label"); }, get group() { return ctx.s?.help || w("label"); }, get more() { return w("more"); }, when: () => !ctx.lesson, run: () => win.setTimeout(() => start("welcome", null, true), 60) });
  // (opened from a menu: the focus goes back to the menu's button afterwards, not to the item that is gone)
  let menuBtn = null;
  root.addEventListener("click", (e) => { const b = e.target.closest?.("[aria-haspopup][aria-expanded]"); if (b) menuBtn = b; }, true);
  const opener = () => { const a = doc.activeElement; return (a?.closest?.("[role=menu]") || a === doc.body || a === menuBtn) && menuBtn?.isConnected ? menuBtn : null; };
  // (icon: its own, a signpost, for the "?" menu: the eye means shown / hidden elsewhere in the tool)
  ctx.tour = { label: () => w("label"), icon: ICON, start: (step) => { const o = opener(); win.setTimeout(() => start(step || "welcome", o, true), 60); }, close, get open() { return isOpen(); }, get step() { return steps[at]?.id || ""; } };

  // ---------- the first visit: when the project is there and the tool is ready ----------
  const nav = (() => { try { return win.performance.getEntriesByType("navigation")[0] || null; } catch { return null; } })(), firstUrl = nav?.name || win.location.href;
  let decided = false;
  function decide() {
    if (decided) return;
    const p = ctx.project?.current;
    if (ctx.project && !(p && (p.id || p.kind === "link"))) return;
    decided = true;
    let again = ""; try { again = resumeOf(ss?.getItem(RESUME), Date.now(), nav?.type === "reload"); ss?.removeItem(RESUME); } catch { /* none */ }
    // (after the frame has drawn: the start card and the steps have found their places)
    const later = (f) => win.setTimeout(f, 700);
    if (again && !ctx.lesson) { later(() => start(again)); return; }
    const what = arrival({ seen: ls ? seen(ls) : true, lesson: ctx.lesson, url: firstUrl });
    if (what === "start") later(() => { if (!ctx.lesson && !isOpen() && !ctx.dock?.current) start(); else if (!ctx.lesson) showChip(); });
    else if (what === "chip") later(showChip);
  }
  Promise.resolve(ctx.loading).then(() => { if (ctx.project?.onState) ctx.project.onState(() => decide()); else decide(); });
  ctx.ed?.on?.("lesson", (on) => { if (on) { close(); hideChip(); } });
}
