// 3d.compu.tr: the tree (Ağaç) of the full tool: storeys from the top down, then the site and what belongs to the
// whole building; in each its categories (classify.js: drawn, never stored: the file keeps one tree), in those the
// things themselves, and under a thing what stands on it (a column's starter bars, a wall's windows and lintels) and
// its parts. An eye and a lock on every row, on a category's or a storey's for all of it in one step. A search over it.
//   treeOf(scene, ui) -> {roots, at}         the whole tree, once per change; pure
//   rowsOf(tree, open) -> [row]              the rows to be seen with the keys in open unfolded; pure
//   searchOf(scene, text, ui) -> [object]    the things that hold every word; pure
// A row's key is its path ("s:stg/c:structure/k:column/o12"): a window is in its category and under its wall, and
// each of the two folds for itself. Only the rows in sight are in the page, so 5000 things scroll as 50 do.
// The tree itself has the focus, and says which row is the active one (aria-activedescendant): however often the
// rows are drawn again, the focus stays.
import { CATS, classify } from "./classify.js";
import { KINDS, kindOf, label } from "./kinds.js";
import * as SC from "./scene.js";
import * as U from "../core/units.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place: the rows are drawn again in the new words, with the branches
// unfolded, the scroll, the active row, the search and a name being typed as they were (docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    site: "Arazi ve çevre", building: "Bina geneli", search: "Ağaçta ara: pencere 1. kat", search_tip: "Ada, türe, kategoriye, kata ya da numaraya göre arar; bütün sözcükler tutmalı. Kısayol: /", clear: "Aramayı temizle",
    found: "{n} sonuç", none: "Bulunamadı", all: "Hepsini seç", tree: "Ağaç", group: "Grup",
    show: "Göster", hide: "Gizle", lock: "Kilitle", unlock: "Kilidi aç", pick_all: "{n} öğenin hepsini seç", fold: "Aç ya da kapat",
    empty: "Sahne boş. Bir araç seçin ya da bir dosya açın.", rename: "Yeni ad", enter_tip: "Tıklayın: bu kata geçin; yeni nesneler buraya konur.",
    cmd_search: "Ağaçta ara", cmd_rename: "Seçileni yeniden adlandır", cmd_lock: "Seçileni kilitle ya da kilidini aç", group_nav: "Ağaç",
  },
  en: {
    site: "Site and surroundings", building: "Whole building", search: "Search: window 1st floor", search_tip: "By name, kind, category, storey or number; every word must match. Shortcut: /", clear: "Clear the search",
    found: "{n} found", none: "Nothing found", all: "Select all", tree: "Outline", group: "Group",
    show: "Show", hide: "Hide", lock: "Lock", unlock: "Unlock", pick_all: "Select all {n}", fold: "Fold or unfold",
    empty: "The scene is empty. Pick a tool or open a file.", rename: "New name", enter_tip: "Click: go to this storey; new things are put there.",
    cmd_search: "Search the outline", cmd_rename: "Rename the selection", cmd_lock: "Lock or unlock the selection", group_nav: "Outline",
  },
};

// ---------- the tree, without a page ----------
const ORDER = Object.keys(CATS), KIND_ORDER = Object.keys(KINDS);
const plainGroup = (o) => o.kind === "assembly" && !o.recipe;
const byName = (a, b) => a.name.localeCompare(b.name, "tr", { numeric: true });
// The categories whose things are many and of several kinds are split once more by kind: a storey's eighteen
// columns, their bars and the beams would be one long list
const SPLIT = new Set(["structure", "finishes"]);

export function treeOf(scene, ui = "tr") {
  const kinds = classify(scene), by = new Map(scene.objects.map(o => [o.id, o])), w = WORDS[ui], L = ui === "en" ? "en" : "tr";
  const storeys = scene.objects.filter(o => o.kind === "storey").sort((a, b) => (b.elevation || 0) - (a.elevation || 0));
  // what folds beneath what: parts under their thing, guests and lintels under their wall, a group's things under it
  const under = new Map(), upOf = (o) => { const p = by.get(o.parent), c = kinds.get(o.id); return p && plainGroup(p) ? p.id : c.under; };
  for (const o of scene.objects) { const u = upOf(o); if (u) (under.get(u) || under.set(u, []).get(u)).push(o); }
  // a group is of its things' category when they are all of one
  const catOf = (o, deep = 0) => { if (!plainGroup(o)) return kinds.get(o.id).cat; const cs = new Set((under.get(o.id) || []).map(x => (deep < 20 ? catOf(x, deep + 1) : "other"))); return cs.size === 1 ? [...cs][0] : "other"; };
  const inGroup = (o) => { const p = by.get(o.parent); return !!p && plainGroup(p); };
  // the lists: place (a storey, the site, the building) -> category -> things
  const places = new Map();
  for (const o of scene.objects) {
    if (o.kind === "storey" || o.kind === "building") continue;
    const c = kinds.get(o.id), cat = catOf(o), place = c.storeyId ? "s:" + c.storeyId : storeys.length ? (cat === "site" || cat === "drawing" ? "g:site" : "g:building") : "";
    const p = places.get(place) || places.set(place, new Map()).get(place), l = p.get(cat) || p.set(cat, { all: [], rows: [] }).get(cat);
    l.all.push(o.id);
    // (its row: not a part's, nor of what is in a group; bars and rafters are in their own kind's list, and under their column)
    if (!c.part && !inGroup(o)) l.rows.push(o);
  }
  const at = new Map();      // key -> node
  const add = (n) => { at.set(n.key, n); return n; };
  const things = (list, key, depth) => list.slice().sort(byName).map(o => thing(o, key, depth));
  const thing = (o, key, depth) => add({ key: key + "/" + o.id, type: "thing", o, id: o.id, depth, name: o.name, ids: [o.id], get kids() { return depth < 24 ? kidsOf(o, this) : []; }, has: !!under.get(o.id) });
  const memo = new Map();
  const kidsOf = (o, n) => { if (!memo.has(n.key)) memo.set(n.key, (under.get(o.id) || []).filter(x => !n.key.split("/").includes(x.id)).map(x => thing(x, n.key, n.depth + 1))); return memo.get(n.key); };
  const kindRows = (list, all, key, depth) => {
    const g = new Map(); for (const o of list) { const k = kindOf(o.kind); (g.get(k) || g.set(k, []).get(k)).push(o); }
    return [...g].sort((a, b) => KIND_ORDER.indexOf(a[0]) - KIND_ORDER.indexOf(b[0])).map(([k, l]) => add({ key: key + "/k:" + k, type: "kind", depth, name: label(k, ui), count: l.length, ids: all.filter(id => kindOf(by.get(id).kind) === k), kids: things(l, key + "/k:" + k, depth + 1), has: true }));
  };
  const cats = (place, key, depth) => ORDER.filter(c => places.get(place)?.has(c)).map(c => {
    const { all, rows } = places.get(place).get(c), k = (key ? key + "/" : "") + "c:" + c, split = SPLIT.has(c) && new Set(rows.map(o => o.kind)).size > 1;
    return add({ key: k, type: "cat", cat: c, depth, name: CATS[c][L], count: rows.length, ids: all, has: rows.length > 0, kids: split ? kindRows(rows, all, k, depth + 1) : things(rows.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)), k, depth + 1) });
  });
  // the storey's own eye and lock are its object's: what is put in it later is hidden and locked with it
  const roots = storeys.map(o => add({ key: "s:" + o.id, type: "storey", o, id: o.id, depth: 0, name: o.name, ids: [o.id], kids: cats("s:" + o.id, "s:" + o.id, 1), has: true }));
  for (const g of ["site", "building"]) {
    const m = places.get("g:" + g); if (!m) continue;
    const all = [...m.values()].flatMap(x => x.all), rows = [...m.values()].flatMap(x => x.rows), key = "g:" + g;
    roots.push(add({ key, type: "group", depth: 0, name: w[g], count: rows.length, ids: all, has: true, kids: g === "site" ? kindRows(rows, all, key, 1) : cats(key, key, 1) }));
  }
  roots.push(...cats("", "", 0));
  return { roots, at, kinds };
}
export function rowsOf(tree, open) {
  const out = [], walk = (n) => { out.push(n); if (n.has && open.has(n.key)) n.kids.forEach(walk); };
  tree.roots.forEach(walk);
  return out;
}
// the keys to unfold so that a thing's row shows, and the row's own key ([] when it has none)
export function pathTo(tree, id) {
  const chain = [], seen = new Set();
  // up to something that has a row of its own in a category (a part's thing, a group's group)
  const own = () => { const l = []; for (const [k, n] of tree.at) if (n.id === id && !k.slice(0, -id.length - 1).split("/").some(x => !/^[sgck]:/.test(x))) l.push(k); return l[0]; };
  for (let key = own(); ; key = own()) {
    if (key) { let k = key; for (const c of chain.reverse()) k += "/" + c; const parts = k.split("/"); return parts.map((_, i) => parts.slice(0, i + 1).join("/")); }
    if (seen.has(id)) return [];
    seen.add(id); chain.push(id);
    const up = tree.up(id); if (!up) return [];
    id = up;
  }
}
// ---------- the search ----------
export const plain = (x, ui = "tr") => String(x).toLocaleLowerCase(ui === "en" ? "en" : "tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
const stem = (w) => (w.length > 5 ? w.replace(/(lari|leri|lar|ler)$/, "") : w), ordinal = (x) => x.replace(/\b(\d+)(st|nd|rd|th)\b/g, "$1.");
export function searchOf(scene, text, ui = "tr", kinds = classify(scene)) {
  const words = ordinal(plain(text, ui)).split(/\s+/).filter(Boolean).map(w => (/^[a-z]/.test(w) ? stem(w) : w)); if (!words.length) return [];
  const names = new Map(scene.objects.map(o => [o.id, o])), labels = Object.keys(KINDS).filter(k => k !== "storey" && k !== "building").map(k => plain(label(k, ui), ui));
  // (a word that names a kind means that kind: "pencere" is not every door in "Kapı ve pencereler")
  const asKind = words.map(w => /^[a-z]/.test(w) && labels.some(l => l.split(/\s+/).some(x => x === w || stem(x) === w)));
  return scene.objects.filter(o => {
    const c = kinds.get(o.id); if (c.part || o.kind === "storey" || o.kind === "building") return false;
    const kind = plain(label(o.kind, ui), ui), st = names.get(c.storeyId), own = [plain(o.name, ui), kind, st ? ordinal(plain(st.name, ui)) : "", plain((o.data && o.data.mark) || "", ui)].join(" \n "), cat = plain(CATS[c.cat][ui === "en" ? "en" : "tr"], ui);
    // a kind's word: the thing's kind; or its name, unless the name speaks of another thing (a "Pencere" render)
    return words.every((w, i) => (asKind[i] ? kind.includes(w) || (o.kind === "shape" && plain(o.name, ui).includes(w)) : own.includes(w) || cat.includes(w)));
  });
}

// ---------- on the page ----------
const ROW = 26;
// a count pressed with Shift: its things with those selected already; with Cmd or Ctrl also away again, when all were in
export const withThese = (cur, ids, out) => (out && ids.every(id => cur.includes(id)) ? cur.filter(id => !ids.includes(id)) : [...new Set([...cur, ...ids])]);
export function mount(ctx) {
  const { ed, esc, icon, root } = ctx, w = I.live(WORDS), box = root.querySelector(".c3-treebox"); if (!box) return;
  I.addTable("outliner", WORDS);
  const head = document.createElement("div"); head.className = "c3-olfind"; head.innerHTML = `<div>${icon("search")}<input type="search" autocomplete="off" spellcheck="false" placeholder="${esc(w.search)}" aria-label="${esc(w.search)}" data-tipraw="${esc(w.search_tip)}" data-t-placeholder="outliner:search" data-t-aria="outliner:search" data-t-tipraw="outliner:search_tip"></div><p hidden></p>`;
  const el = document.createElement("div"); el.className = "c3-ol"; el.tabIndex = 0; el.setAttribute("role", "tree"); el.setAttribute("aria-label", w.tree); el.dataset.tAria = "outliner:tree"; el.setAttribute("aria-multiselectable", "true");
  el.innerHTML = "<div></div>";
  box.append(head, el); box.classList.add("c3-hasol");
  const find = head.querySelector("input"), bar = head.querySelector("p"), pad = el.firstElementChild;
  // unfolded by the reader; and by a selection made in the view, folded again at the next one
  const open = new Set(), shownFor = new Set(), seen = new Set();
  let tree = null, rows = [], active = "", anchor = "", queued = false, renaming = null, mine = false, results = null;
  const obj = (id) => ed.scene.objects.find(o => o.id === id);
  const fresh = () => { if (!tree) { tree = treeOf(ed.scene, ctx.ui); const by = new Map(ed.scene.objects.map(o => [o.id, o])); tree.up = (id) => { const o = by.get(id), p = o && by.get(o.parent); return p && plainGroup(p) ? p.id : tree.kinds.get(id)?.under || ""; }; } return tree; };
  function layout() {
    fresh();
    // a storey is open when it first comes; so are the categories of a small scene without storeys (a lesson's two boxes)
    for (const r of tree.roots) if (!seen.has(r.key)) { seen.add(r.key); if (r.type === "storey" || (r.type === "cat" && ed.scene.objects.length <= 60)) open.add(r.key); }
    const words = find.value.trim();
    results = words ? searchOf(ed.scene, words, ctx.ui, tree.kinds) : null;
    rows = results ? results.map(o => ({ key: "?" + o.id, type: "thing", o, id: o.id, depth: 0, name: o.name, ids: [o.id], has: false, kids: [], place: tree.kinds.get(o.id).storeyId })) : rowsOf(tree, new Set([...open, ...shownFor]));
    if (active && !rows.some(r => r.key === active)) { const up = active.split("/"); while (up.length && !rows.some(r => r.key === up.join("/"))) up.pop(); active = up.join("/"); }
    if (!active && rows.length) active = rows[0].key;
  }
  function draw() { queued = false; layout(); paint(); }
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const state = (r, f) => { const n = r.ids.reduce((a, id) => a + (f(obj(id)) ? 1 : 0), 0); return n === 0 ? "" : n === r.ids.length ? "all" : "some"; };
  function rowHtml(r, i, picked) {
    const hidden = state(r, o => o && (r.type === "thing" ? ed.isHidden(o) : o.hidden)), locked = state(r, o => o && (r.type === "thing" ? ed.isLocked(o) : o.locked));
    const on = r.type === "thing" && picked.has(r.id), here = r.type === "storey" && r.id === ed.inside, isOpen = r.has && !results && (open.has(r.key) || shownFor.has(r.key));
    const mark = r.o?.data?.mark, small = r.type === "storey" ? storeyText(r.o) : r.type === "thing" ? [r.place && obj(r.place)?.name, ctx.sizeText(r.o)].filter(Boolean).join(" · ") : "";
    const b = (k, st, a, off) => `<button type="button" tabindex="-1" class="c3-eye${st ? " " + st : ""}" data-ol="${k}" aria-label="${esc(st === "all" ? a : off)}">${icon(k === "eye" ? (st === "all" ? "eye_off" : "eye") : st ? "lock" : "unlock")}</button>`;
    return `<div role="treeitem" id="c3ol${i}" data-i="${i}" class="c3-olrow ${r.type}${on ? " on" : ""}${here ? " here" : ""}${r.key === active ? " act" : ""}${hidden === "all" ? " dim" : ""}${r.type === "thing" && !ed.passes(r.o) ? " dim" : ""}" style="top:${i * ROW}px;padding-left:${4 + r.depth * 12}px" aria-level="${r.depth + 1}"${r.has && !results ? ` aria-expanded="${isOpen}"` : ""} aria-selected="${on}"${r.type === "storey" ? ` title="${esc(w.enter_tip)}"` : ""}>`
      + `<button type="button" tabindex="-1" class="c3-olfold" data-ol="fold" aria-label="${esc(w.fold)}"${r.has && !results ? "" : " disabled"}>${r.has && !results ? (isOpen ? "▾" : "▸") : ""}</button>`
      + (r.type === "thing" ? `<i style="background:${esc(r.o.color)}"></i>` : "")
      + (renaming === r.key ? `<input class="c3-olname" value="${esc(r.name)}" maxlength="60" aria-label="${esc(w.rename)}">` : `<span title="${esc(r.name)}">${mark ? `<b>${esc(mark)}</b> ` : ""}${esc(r.name)}</span>`)
      + (r.count != null ? `<button type="button" tabindex="-1" class="c3-olcount" data-ol="count" title="${esc(w.pick_all.replace("{n}", r.count))}">${r.count}</button>` : `<small>${esc(small)}</small>`)
      + b("eye", hidden, w.show, w.hide) + b("lock", locked, w.unlock, w.lock) + `</div>`;
  }
  // a storey's row: its level and its height, "+3,00 · 3,00 m"
  const storeyText = (o) => { const h = o.height || 300; return ctx.kotText(o.elevation || 0) + " · " + (ed.unit === "m" ? (h / 100).toLocaleString(ctx.ui === "en" ? "en" : "tr", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : U.show(h, ed.unit, ctx.ui)) + " " + ed.unit; };
  let drawn = "";
  function paint() {
    if (!el.clientHeight) return;
    const picked = new Set(ed.selection.map(x => x.id)), n = rows.length, h = el.clientHeight, i0 = Math.max(0, Math.floor(el.scrollTop / ROW) - 6), i1 = Math.min(n, Math.ceil((el.scrollTop + h) / ROW) + 6);
    pad.style.height = n * ROW + "px";
    const html = n ? rows.slice(i0, i1).map((r, k) => rowHtml(r, i0 + k, picked)).join("") : results ? "" : `<p class="c3-empty">${esc(w.empty)}</p>`;
    // (a name being typed is not drawn over)
    if (renaming && pad.querySelector(".c3-olname")) return;
    if (html !== drawn) { pad.innerHTML = html; drawn = html; }
    const a = rows.findIndex(r => r.key === active);
    if (a >= i0 && a < i1) el.setAttribute("aria-activedescendant", "c3ol" + a); else el.removeAttribute("aria-activedescendant");
    bar.hidden = !results;
    if (results) {
      const ids = results.map(o => o.id), gone = ids.length && results.every(o => o.hidden), shut = ids.length && results.every(o => o.locked);
      const t = `<span role="status">${esc(n ? w.found.replace("{n}", n) : w.none)}</span>${n ? `<button type="button" class="c3-mini" data-olall="pick">${esc(w.all)}</button><button type="button" class="c3-eye" data-olall="eye" aria-label="${esc(gone ? w.show : w.hide)}" data-tipraw="${esc(gone ? w.show : w.hide)}">${icon(gone ? "eye_off" : "eye")}</button><button type="button" class="c3-eye" data-olall="lock" aria-label="${esc(shut ? w.unlock : w.lock)}" data-tipraw="${esc(shut ? w.unlock : w.lock)}">${icon(shut ? "lock" : "unlock")}</button>` : ""}`;
      const had = bar.contains(document.activeElement) && document.activeElement.dataset.olall;
      if (bar.dataset.now !== t) { bar.innerHTML = t; bar.dataset.now = t; if (had) bar.querySelector(`[data-olall="${had}"]`)?.focus({ preventScroll: true }); }
    }
  }
  function see(key) {
    const i = rows.findIndex(r => r.key === key); if (i < 0) return;
    pad.style.height = rows.length * ROW + "px"; const y = i * ROW; if (y < el.scrollTop) el.scrollTop = y; else if (y + ROW > el.scrollTop + el.clientHeight) el.scrollTop = y + ROW - el.clientHeight;
  }
  // a thing's row, wherever it is folded away
  function reveal(id) {
    if (find.value) { draw(); return; }
    fresh(); shownFor.clear();
    const path = pathTo(tree, id); if (!path.length) return;
    for (const k of path.slice(0, -1)) if (!open.has(k)) shownFor.add(k);
    active = anchor = path.at(-1); layout(); see(active); paint();
  }
  // ---------- choosing ----------
  function pick(ids) {
    const l = ids.map(obj).filter(Boolean); if (!l.length) return;
    // out of the place the reader is in: into the thing's own (a part's is its thing), or out to the whole scene
    if (l.some(o => !ed.insideOf(o) && o.id !== ed.inside)) { const st = new Set(l.map(o => (SC.storeyOf(ed.scene, o) || {}).id || "")); ed.enter(st.size === 1 ? [...st][0] : ""); }
    mine = true; try { ed.select(l.map(o => o.id)); } finally { mine = false; }
  }
  function choose(r, e = {}) {
    active = r.key;
    if (r.type !== "thing") { anchor = r.key; soon(); return; }
    const cur = ed.mode === "object" ? ed.selection.map(x => x.id) : [];
    if (e.shiftKey && anchor) {
      const a = rows.findIndex(x => x.key === anchor), b = rows.indexOf(r), [i, j] = a < 0 ? [b, b] : a < b ? [a, b] : [b, a];
      pick([...new Set(rows.slice(i, j + 1).filter(x => x.type === "thing").map(x => x.id))]);
    } else if (e.metaKey || e.ctrlKey) { anchor = r.key; const l = cur.includes(r.id) ? cur.filter(x => x !== r.id) : [...cur, r.id]; if (l.length) pick(l); else ed.select([]); }
    else { anchor = r.key; pick([r.id]); }
    soon();
  }
  // owners only: a part goes with its thing
  const owners = (r) => r.ids.filter(id => !fresh().kinds.get(id).part);
  const fold = (r, on) => { if (on) open.add(r.key); else { open.delete(r.key); shownFor.delete(r.key); } soon(); };
  const isOpen = (r) => open.has(r.key) || shownFor.has(r.key);
  const eye = (r) => ed.setHiddenMany(owners(r), state(r, o => o?.hidden) !== "all"), lock = (r) => ed.setLockedMany(owners(r), state(r, o => o?.locked) !== "all");
  const enter = (r) => { if (r.type === "storey") { ed.enter(r.id); open.add(r.key); } else if (r.type === "thing") { if (r.o.kind === "assembly" && !r.o.recipe) ed.enter(r.id); else { if (!ed.selection.some(x => x.id === r.id)) pick([r.id]); ed.frameAll(); } } };
  const rowAt = (e) => { const x = e.target.closest?.(".c3-olrow"); return x ? rows[Number(x.dataset.i)] : null; };
  el.addEventListener("click", (e) => {
    const r = rowAt(e), k = e.target.closest("[data-ol]")?.dataset.ol; if (!r || e.target.matches("input")) return;
    if (k === "eye") eye(r); else if (k === "lock") lock(r);
    else if (k === "fold") { active = r.key; fold(r, !isOpen(r)); }
    else if (k === "count") { active = r.key; const more = (e.shiftKey || e.metaKey || e.ctrlKey) && ed.mode === "object", l = more ? withThese(ed.selection.map(x => x.id), owners(r), !e.shiftKey) : owners(r); if (l.length) pick(l); else ed.select([]); }
    else if (r.type === "thing") choose(r, e);
    // a storey: one click goes into it (its plan, its properties, where new things go); the arrow alone folds it
    else if (r.type === "storey") { active = anchor = r.key; if (e.detail < 2 && ed.inside !== r.id) enter(r); else { if (e.detail < 2 && ed.selection.length) ed.select([]); open.add(r.key); } soon(); }
    else if (e.detail < 2) { active = anchor = r.key; fold(r, !isOpen(r)); }
    el.focus({ preventScroll: true });
  });
  el.addEventListener("dblclick", (e) => { const r = rowAt(e); if (r && !e.target.closest("[data-ol]") && !e.target.matches("input")) enter(r); });
  el.addEventListener("scroll", paint, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => paint()).observe(el);
  // ---------- keys ----------
  function rename(r) {
    if (!r?.o || (r.type !== "thing" && r.type !== "storey")) return;
    active = r.key; layout(); see(r.key); renaming = r.key; drawn = ""; pad.innerHTML = ""; paint();
    const inp = pad.querySelector(".c3-olname"); if (!inp) { renaming = null; return; }
    inp.focus({ preventScroll: true }); inp.select();
    let over = false;
    const done = (keep, back) => {
      if (over) return; over = true; renaming = null; drawn = "";
      const n = inp.value.trim().slice(0, 60);
      if (back) el.focus({ preventScroll: true });
      if (keep && n && n !== r.o.name) ed.edit(r.id, (x) => { x.name = SC.uniqueName(ed.scene.objects.filter(y => y !== x), n); });
      soon();
    };
    inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); done(e.key === "Enter", true); } });
    inp.addEventListener("blur", () => done(true, false));
  }
  el.addEventListener("keydown", (e) => {
    if (e.target !== el || e.altKey) return;
    const i = rows.findIndex(r => r.key === active), r = rows[i], mod = e.metaKey || e.ctrlKey;
    const go = (j) => { const x = rows[Math.max(0, Math.min(rows.length - 1, j))]; if (!x) return; if (e.shiftKey) choose(x, { shiftKey: true }); active = x.key; if (!e.shiftKey) anchor = active; see(active); paint(); };
    if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0); else if (e.key === "End") go(rows.length - 1);
    else if (e.key === "PageDown") go(i + 10); else if (e.key === "PageUp") go(i - 10);
    else if (e.key === "ArrowRight") { if (r?.has && !results) { if (!isOpen(r)) fold(r, true); else go(i + 1); } }
    else if (e.key === "ArrowLeft") { if (r && r.has && isOpen(r)) fold(r, false); else if (r && r.key.includes("/")) { active = r.key.slice(0, r.key.lastIndexOf("/")); see(active); paint(); } }
    else if ((e.key === "Enter" || e.key === " ") && r) { if (r.type === "thing") choose(r, { metaKey: mod }); else if (r.type === "storey" && e.key === "Enter") enter(r); else fold(r, !isOpen(r)); }
    else if (e.key === "F2" && r) rename(r);
    // the eye and the lock of the row the keyboard is on (on a row that is selected: of the selection, as anywhere)
    else if (!mod && r && /^h$/i.test(e.key) && !e.shiftKey && !(r.type === "thing" && ed.selection.some(x => x.id === r.id))) eye(r);
    else if (!mod && r && e.key === "L" && !(r.type === "thing" && ed.selection.some(x => x.id === r.id))) lock(r);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  function clear() { find.value = ""; active = ""; el.scrollTop = 0; draw(); if (ed.selection.length) reveal(ed.selection[0].id); find.focus({ preventScroll: true }); }
  // (from the results and their buttons too)
  box.addEventListener("keydown", (e) => { if (e.key === "Escape" && find.value && e.target !== find && !e.target.matches(".c3-olname")) { clear(); e.preventDefault(); e.stopPropagation(); } });
  find.addEventListener("input", () => { el.scrollTop = 0; active = ""; soon(); });
  find.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (find.value) clear(); else ed.canvas.focus({ preventScroll: true }); }
    else if (e.key === "ArrowDown") { layout(); el.focus({ preventScroll: true }); paint(); }
    else if (e.key === "Enter") { layout(); const r = rows.find(x => x.type === "thing"); if (r && results) { choose(r); el.focus({ preventScroll: true }); } }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  bar.addEventListener("click", (e) => {
    const k = e.target.closest("[data-olall]")?.dataset.olall, ids = (results || []).map(o => o.id); if (!k || !ids.length) return;
    if (k === "pick") pick(ids); else if (k === "eye") ed.setHiddenMany(ids, !results.every(o => o.hidden)); else ed.setLockedMany(ids, !results.every(o => o.locked));
  });
  // the panel may be folded away, or on a phone be shut
  function openPanel() { if (root.clientWidth <= 620) { if (root.dataset.sheet !== "tree") root.querySelector('.c3-narrow [data-sheet="tree"]')?.click(); } else if (root.classList.contains("c3-nopanel")) { root.classList.remove("c3-nopanel"); ed.resize(); } }
  function search(text) { openPanel(); if (text != null) { find.value = text; draw(); } find.focus({ preventScroll: true }); find.select(); }
  const lockSel = () => { const l = ed.selection.map(x => obj(x.id)).filter(Boolean); ed.setLockedMany(l.map(o => o.id), !l.every(o => o.locked)); };
  function renameSel() { if (ed.selection.length !== 1 || ed.mode !== "object") return; openPanel(); if (find.value) { find.value = ""; } reveal(ed.selection[0].id); rename(rows.find(r => r.key === active)); }
  ctx.keys.push((e, inField) => {
    const mod = (e.metaKey || e.ctrlKey) && !e.altKey;
    if (mod && !e.shiftKey && e.key.toLowerCase() === "f") { search(); return true; }
    if (inField || mod || e.altKey || ed.drawing || ed.dragging) return false;
    // ("/" after a copy divides it: ui.js)
    if (e.key === "/" && !ed.hasCopy) { search(); return true; }
    if (e.key === "F2" && ed.selection.length === 1 && ed.mode === "object") { renameSel(); return true; }
    if (e.key === "L" && ed.selection.length && ed.mode === "object" && ctx.allowed("lock")) { lockSel(); return true; }
    return false;
  });
  const some = () => ed.selection.length > 0 && ed.mode === "object";
  ctx.commands.push({ id: "ol_search", get title() { return w.cmd_search; }, get group() { return w.group_nav; }, key: "/", run: () => search() },
    { id: "ol_rename", get title() { return w.cmd_rename; }, get group() { return w.group_nav; }, key: "F2", when: () => some() && ed.selection.length === 1, run: renameSel },
    { id: "ol_lock", get title() { return w.cmd_lock; }, get group() { return w.group_nav; }, key: "Shift+L", when: some, run: lockSel });
  // ---------- following the scene ----------
  ed.on("change", () => { tree = null; soon(); });
  // (the language changed: the kinds' names in the tree, the rows' words; at once, not at the next frame. The marked
  // words of the search field are put in by i18n-live.js. A row whose name is being typed is left as it is: paint())
  ctx.onLang(() => { tree = null; drawn = ""; bar.dataset.now = ""; draw(); }, { order: I.ORDER.panel, el: box });
  ed.on("load", () => { tree = null; find.value = ""; open.clear(); shownFor.clear(); seen.clear(); active = ""; soon(); });
  // chosen in the view: the way to its row unfolds (one thing's; of many, the first one's)
  let last = "";
  ed.on("select", () => { const now = ed.selection.map(x => x.id).join(); if (!mine && now && now !== last && ed.mode === "object") { last = now; tree = null; reveal(ed.selection[0].id); } else { last = now; soon(); } });
  for (const k of ["inside", "filter", "unit", "mode"]) ed.on(k, soon);
  ctx.outliner = { reveal, search, draw };
  // (over a reload of the page: the branches the reader unfolded, and folded, and those unfolded for the selection)
  ctx.keep?.("outliner", { get: () => ({ open: [...open], seen: [...seen], shown: [...shownFor] }), set(x) { if (!x || !Array.isArray(x.open)) return; open.clear(); x.open.forEach(k => open.add(String(k))); (x.seen || []).forEach(k => seen.add(String(k))); if (Array.isArray(x.shown)) { shownFor.clear(); x.shown.forEach(k => shownFor.add(String(k))); } tree = null; draw(); } });
  draw();
}
