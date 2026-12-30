// 3d.compu.tr: the language, changed in place. The page is not reloaded: the words on it are put in again and
// every part that draws words draws itself again, with all it holds (the scene, the selection, the open panel,
// the tool, the camera, the undo steps) left as it is. It knows no DOM of its own and no table of its own: ui.js
// gives it the tables (strings.js and the modules' WORDS), each part says what it draws.
//
//   initLang(v)                 the page's first language (main.js, before anything is drawn)
//   lang()                      "tr" | "en": the language now; read it when drawing, never keep it
//   live(byLang)                a view of {tr: {...}, en: {...}} that always reads the language now: live(S).help
//   addTable(name, src)         src {tr: {...}, en: {...}} or a function (key, lang) -> text; "s" is the default table
//   word(spec, L = lang())      "key" (table "s") or "name:key" -> the text, or "" when there is none
//   apply(root)                 the words of the marked elements under root put in again:
//                                 data-t="spec"            the element's text (only on an element whose whole text is the word)
//                                 data-t-title, data-t-placeholder, data-t-aria (aria-label), data-t-tipraw (data-tipraw),
//                                 data-t-label (the label attribute)
//   onLangChange(fn, {order, el}) -> unsubscribe()
//                               fn(lang, previous) after each change, in rising order (then in the order they came);
//                               el: fn belongs to that element and goes with it (dropped once it is out of the page)
//   setLang(v, {root})          the change: the language set, <html lang>, apply(root), then the callbacks; a
//                               callback that throws is said in the console and the others still run.
//                               -> {changed, ms, ran}
//   pending(), markPending(name), markLive(name)   the parts that cannot follow a change yet (main.js reloads then)
//   subscribers()               how many callbacks are held (the leak checks)
// Orders: ORDER.state (the parts' own variables), ORDER.shell (ui.js), ORDER.panel (the modules), ORDER.layout (last).
export const ORDER = { state: -100, shell: 0, panel: 10, layout: 100 };
const pick = (v) => (v === "en" ? "en" : "tr");
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
let cur = "tr", seq = 0;
const tables = new Map(), subs = [], waiting = new Set();
export const lang = () => cur;
export function initLang(v) { cur = pick(v); }
export function addTable(name, src) { tables.set(name, src); }
export function live(byLang) {
  const at = () => byLang[cur] || byLang.tr || {};
  return new Proxy({}, {
    get: (_, k) => at()[k],
    has: (_, k) => k in at(),
    ownKeys: () => Reflect.ownKeys(at()),
    getOwnPropertyDescriptor: (_, k) => (k in at() ? { value: at()[k], enumerable: true, configurable: true, writable: false } : undefined),
  });
}
export function word(spec, L = cur) {
  const i = spec.indexOf(":"), name = i < 0 ? "s" : spec.slice(0, i), key = i < 0 ? spec : spec.slice(i + 1), src = tables.get(name);
  if (!src) return "";
  const v = typeof src === "function" ? src(key, L) : (src[L] || src.tr || {})[key];
  return v == null ? "" : Array.isArray(v) ? String(v[0]) : String(v);
}
const ATTRS = [["tTitle", "title"], ["tPlaceholder", "placeholder"], ["tAria", "aria-label"], ["tTipraw", "data-tipraw"], ["tLabel", "label"]];
const SEL = "[data-t],[data-t-title],[data-t-placeholder],[data-t-aria],[data-t-tipraw],[data-t-label]";
export function apply(root) {
  if (!root || !root.querySelectorAll) return 0;
  let n = 0;
  const one = (el) => {
    const d = el.dataset;
    if (d.t) { const w = word(d.t); if (w && el.textContent !== w) { el.textContent = w; n++; } }
    for (const [k, a] of ATTRS) if (d[k]) { const w = word(d[k]); if (w && el.getAttribute(a) !== w) { el.setAttribute(a, w); n++; } }
  };
  if (root.matches?.(SEL)) one(root);
  root.querySelectorAll(SEL).forEach(one);
  return n;
}
export function onLangChange(fn, o = {}) {
  const s = { fn, order: Number(o.order) || 0, el: o.el || null, n: seq++ };
  subs.push(s); subs.sort((a, b) => a.order - b.order || a.n - b.n);
  return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
}
export function setLang(v, o = {}) {
  const t0 = now(), was = cur;
  v = pick(v);
  if (v === cur) return { changed: false, ms: 0, ran: 0 };
  cur = v;
  if (typeof document !== "undefined" && document.documentElement) document.documentElement.lang = v;
  if (o.root) apply(o.root);
  let ran = 0;
  // (on a copy: a callback may add callbacks or take them away)
  for (const s of subs.slice()) {
    if (!subs.includes(s)) continue;
    if (s.el && !s.el.isConnected) { subs.splice(subs.indexOf(s), 1); continue; }
    try { s.fn(v, was); ran++; } catch (e) { console.error("language:", e); }
  }
  return { changed: true, ms: now() - t0, ran };
}
export const markPending = (name) => { waiting.add(String(name)); };
export const markLive = (name) => { waiting.delete(String(name)); };
export const pending = () => [...waiting];
export const subscribers = () => subs.length;
