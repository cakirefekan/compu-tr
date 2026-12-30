// The words of the language left behind, on the page after a change of language made in place (i18n-live.js).
// STALE(from, to) is evaluated in the page (Runtime.evaluate, awaitPromise): it reads the string tables the page
// itself loaded (strings.js, and every module's WORDS, by the same URLs: the same modules), takes each word that the
// two languages write differently (a word with {fills} in pieces; pieces under 4 letters and pieces the other
// language also writes are passed over), and looks for them in what can be seen in #app: its text, and the
// aria-label, title, placeholder and data-tipraw of what is shown. The names of the scene's things and of the
// project are the reader's (data, never translated): they are taken out of the text first.
// -> {found: [{text, word, owner, dom, where}], words: number of old words looked for, nodes: text nodes read}
// owner: "strings" (strings.js) or the module whose WORDS has it; dom: the module whose part of the page it is in
// (its dock panel or route button, or its class prefix: features.js), "" for the shell's; where: the element's class.
export const STALE = (from, to) => `(async () => {
  const from = ${JSON.stringify(from)}, to = ${JSON.stringify(to)};
  const S = await import("/app/strings.js"), F = await import("/app/features.js");
  const tables = [["strings", S.S], ["strings", { tr: Object.fromEntries(Object.entries(S.TIPS.tr).map(([k, v]) => [k + ".0", v[0]]).concat(Object.entries(S.TIPS.tr).map(([k, v]) => [k + ".1", v[1]]))), en: Object.fromEntries(Object.entries(S.TIPS.en).map(([k, v]) => [k + ".0", v[0]]).concat(Object.entries(S.TIPS.en).map(([k, v]) => [k + ".1", v[1]]))) }], ["strings", S.HINTS], ["strings", S.TOUCH]];
  for (const f of [...F.FEATURES, "film", "attrpanel", "quantity", "schedule", "rules"]) { try { const m = await import("/app/" + f + ".js"); if (m.WORDS && m.WORDS.tr && m.WORDS.en) tables.push([f, m.WORDS]); } catch { } }
  const flat = (o, out = []) => { for (const v of Object.values(o || {})) { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(x => typeof x === "string" ? out.push(x) : flat(x, out)); else if (v && typeof v === "object") flat(v, out); } return out; };
  const pieces = (w) => String(w).split(/\\{\\w+\\}|\\n/).map(x => x.trim().replace(/^[\\s:;,.·()–—-]+|[\\s:;,.·()–—-]+$/g, "")).filter(x => x.length >= 4);
  const newer = new Set(), old = new Map();
  for (const [, t] of tables) for (const w of flat(t[to])) { newer.add(w.trim()); pieces(w).forEach(p => newer.add(p)); }
  const big = [...newer].join("\u0001");
  for (const [owner, t] of tables) {
    const a = t[from] || {}, b = t[to] || {};
    for (const k of Object.keys(a)) { const x = a[k], y = b[k]; if (typeof x !== "string" || x === y) continue; for (const p of pieces(x)) if (!old.has(p) && !big.includes(p)) old.set(p, owner); }
  }
  const app = document.getElementById("app");
  const ed = window.compu3dTest && compu3dTest.ed, names = new Set([...(ed ? ed.scene.objects.map(o => o.name) : []), compu3dTest?.app?.ctx?.project?.current?.name].filter(x => typeof x === "string" && x.trim()).map(x => x.trim()));
  const longNames = [...names].sort((p, q) => q.length - p.length);
  const clean = (t) => { let x = " " + t + " "; for (const n of longNames) if (x.includes(n)) x = x.split(n).join(" "); return x.trim(); };
  const words = [...old.keys()].sort((p, q) => q.length - p.length);
  const hit = (t) => { t = clean(t); if (!t) return ""; if (old.has(t)) return t; for (const w of words) if (w.length >= 8 && t.includes(w)) return w; return ""; };
  const seen = (el) => !!el && (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0);
  const DOCK = { out: "exchange", frame: "" }, PRE = { prj: "project", set2: "setup", ol: "outliner", vw: "views", pal: "palette", aud: "audit", lst: "lists", sht: "sheets", out: "exchange", ctx: "context", tour: "tour" };
  const SHELL = new Set(["c3-old", "c3-views", "c3-vwwrap", "c3-vwtight"]);
  const domOf = (el) => {
    for (let e = el; e && e !== app; e = e.parentElement) {
      if (e.dataset.film) return "";
      const d = e.dataset.dock || e.dataset.panel; if (d) return d in DOCK ? DOCK[d] : d;
      for (const c of e.classList) { const m = !SHELL.has(c) && /^c3-(prj|set2|ol|vw|pal|aud|lst|sht|out|ctx|tour)/.exec(c); if (m) return PRE[m[1]]; }
    }
    return "";
  };
  const whereOf = (el) => { const p = el.closest("[data-panel]"); return p ? "panel:" + p.dataset.panel : (el.className && typeof el.className === "string" ? el.className.split(" ")[0] : el.tagName.toLowerCase()); };
  let nodes = 0; const found = [];
  const walk = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement; if (!seen(el) || el.closest("script,style,svg")) continue; nodes++;
    const w = hit(t); if (w) found.push({ text: t.slice(0, 120), word: w, owner: old.get(w), dom: domOf(el), where: whereOf(el) });
  }
  for (const el of app.querySelectorAll("[aria-label],[title],[placeholder],[data-tipraw]")) {
    if (!seen(el)) continue;
    for (const a of ["aria-label", "title", "placeholder", "data-tipraw"]) { const v = el.getAttribute(a); if (!v) continue; const w = hit(v.trim()); if (w) found.push({ text: a + "=" + v.slice(0, 100), word: w, owner: old.get(w), dom: domOf(el), where: whereOf(el) }); }
  }
  return { found, words: old.size, nodes };
})()`;
// the found ones that are a pending module's (by where they stand, else by whose word): reported, not failed;
// the others are the shell's or a live module's: failed
export function split(found, pending) {
  const wait = new Set(pending), mine = (f) => (f.dom ? wait.has(f.dom) : f.owner !== "strings" && wait.has(f.owner));
  return { stale: found.filter(f => !mine(f)), waiting: found.filter(mine) };
}
