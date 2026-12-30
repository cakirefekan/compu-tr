// 3d.compu.tr: what the view shows. In the view bar: Göster (which categories, which storeys: ed.setViewFilter, a look,
// never written on the things), Görünümler (saved views: scene.doc.views, {id, name, thumb, ...ed.captureView()}; P4's
// perspective sheets read them by id), and under it a chip for whatever is not as usual (a phase, the raw look, a
// section, a filter, hidden things, the storey the reader is in), each with a cross that puts it back.
//   filterText(filter, scene, words, ui) -> what a filter shows, in words; pure
//   nextFilter(filter, what, key, only, all) -> the filter after a chip was pressed; pure
import { CATS, classify } from "./classify.js";
import * as SC from "./scene.js";
import * as U from "../core/units.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place: the two buttons, an open panel (a name being typed kept), the chips
// (docs/live-language.md)
export const live = true;
export const MAX_VIEWS = 40;
export const WORDS = {
  tr: {
    show: "Göster", show_tip: "Görünümde neler dursun: kategoriler ve katlar. Yalnız bakışı değiştirir: plan çizimi (SVG), denetim ve dosya aynı kalır; PNG, görünümün kendisidir.",
    cats: "Kategoriler", cats_note: "Tıklayın: aç, kapat. Alt ile ya da çift tıklayın: yalnız o kalsın.", storeys: "Katlar", all: "Hepsi", none_on: "Katsız öğeler", only: "Yalnız {n}", back: "Hepsini göster", isolate: "Yalnız seçileni göster", hidden_line: "{n} nesne gizli", unhide: "Gizlenenleri göster",
    views: "Görünümler", views_tip: "Kamerayı, kesiti, duvar görünümünü, aşamayı, katı ve süzgeci birlikte saklar; tıklayınca aynısına döner.", save: "Bu görünümü sakla", empty: "Henüz saklanmış görünüm yok. Kamerayı ve kesiti ayarlayın, sonra saklayın.",
    name: "Görünüm {n}", update: "Güncelle", rename: "Yeniden adlandır", del: "Sil", menu: "{n}: güncelle, adlandır, sil", updated: "Görünüm güncellendi", full: "En çok 40 görünüm saklanır. Önce birini silin.", new_name: "Yeni ad", apply: "{n}: bu görünüme git", film: "Yapım sürecini izle",
    chips: "Görünümde olağan dışı olanlar", off: "Kaldır: {n}", phase: "Aşama {n} / {m}", section: "Kesit {a} {p}", maquette: "Maket", only_these: "Yalnız {n}", without: "{n} gizlendi", things: "{n} nesne", some_cats: "{n} kategori", hidden: "{n} nesne gizli", hidden_named: "Gizli: {n}", show_back: "Göster", show_back_tip: "Gizlenenleri yeniden göster: {n}", inside: "{n} içindesiniz",
    cmd_only: "Yalnız seçileni göster", cmd_hide: "Seçileni gizle ya da göster", cmd_all: "Her şeyi göster", group: "Görünüm",
  },
  en: {
    show: "Show", show_tip: "What stands in the view: categories and storeys. It changes the look only: the plan drawing (SVG), the checks and the file stay the same; a PNG is the view as it is.",
    cats: "Categories", cats_note: "Click: on, off. Alt+click or double click: only that one.", storeys: "Storeys", all: "All", none_on: "On no storey", only: "Only {n}", back: "Show everything", isolate: "Show only the selection", hidden_line: "{n} hidden", unhide: "Show the hidden ones",
    views: "Views", views_tip: "Keeps the camera, the section, the wall look, the phase, the storey and the filter together; a click goes back to the same.", save: "Save this view", empty: "No saved views yet. Set the camera and the section, then save.",
    name: "View {n}", update: "Update", rename: "Rename", del: "Delete", menu: "{n}: update, rename, delete", updated: "View updated", full: "At most 40 views are kept. Delete one first.", new_name: "New name", apply: "{n}: go to this view", film: "Watch the construction sequence",
    chips: "What is not as usual in the view", off: "Remove: {n}", phase: "Phase {n} / {m}", section: "Section {a} {p}", maquette: "Maquette", only_these: "Only {n}", without: "{n} left out", things: "{n} objects", some_cats: "{n} categories", hidden: "{n} hidden", hidden_named: "Hidden: {n}", show_back: "Show", show_back_tip: "Show the hidden ones again: {n}", inside: "Inside {n}",
    cmd_only: "Show only the selection", cmd_hide: "Hide or show the selection", cmd_all: "Show everything", group: "View",
  },
};

// a chip pressed: null is everything; with all of them on again it is null once more, and the last one cannot go
export function nextFilter(f, what, key, only, all) {
  const cur = f && f[what] ? f[what].filter(k => all.includes(k)) : all, was = cur.includes(key);
  let l = only ? (was && cur.length === 1 ? all : [key]) : was ? cur.filter(k => k !== key) : all.filter(k => k === key || cur.includes(k));
  if (!l.length) l = all;
  const next = { cats: f?.cats || null, storeys: f?.storeys || null, ids: f?.ids || null, [what]: l.length === all.length ? null : l };
  return next.cats || next.storeys || next.ids ? next : null;
}
export function filterText(f, scene, w, ui, present = Object.keys(CATS)) {
  if (!f) return "";
  const by = new Map(scene.objects.map(o => [o.id, o])), L = ui === "en" ? "en" : "tr", cat = (c) => CATS[c]?.[L] || c, out = [];
  if (f.ids) { const l = f.ids.filter(id => by.has(id)); out.push(w.only_these.replace("{n}", () => (l.length === 1 ? by.get(l[0]).name : U.one(w.things.replace("{n}", l.length))))); }
  if (f.cats) {
    const on = present.filter(c => f.cats.includes(c)), off = present.filter(c => !f.cats.includes(c));
    out.push(on.length <= 2 && on.length ? w.only_these.replace("{n}", on.map(cat).join(", ")) : off.length <= 2 && off.length ? w.without.replace("{n}", off.map(cat).join(", ")) : w.only_these.replace("{n}", w.some_cats.replace("{n}", on.length)));
  }
  if (f.storeys) { const n = f.storeys.map(id => (id ? by.get(id)?.name : w.none_on)).filter(Boolean).join(", "); out.push(out.length ? n : w.only_these.replace("{n}", () => n)); }
  return out.filter(Boolean).join(" · ");
}

export function mount(ctx) {
  const { ed, esc, icon, root } = ctx, w = I.live(WORDS), bar = root.querySelector(".c3-views"), top = root.querySelector(".c3-vtop"); if (!bar) return;
  I.addTable("views", WORDS);
  const obj = (id) => ed.scene.objects.find(o => o.id === id);
  let L = ctx.ui === "en" ? "en" : "tr";
  // (label, tip: keys of WORDS; their words put in again by i18n-live.js when the language changes)
  const button = (k, label, tip, ic) => { const b = document.createElement("button"); b.type = "button"; b.className = "c3-vwbtn"; b.dataset.vw = k; b.dataset.tipraw = w[tip]; b.dataset.tTipraw = "views:" + tip; b.setAttribute("aria-label", w[label]); b.dataset.tAria = "views:" + label; b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.innerHTML = icon(ic) + `<span data-t="views:${label}">${esc(w[label])}</span>`; bar.insertBefore(b, bar.querySelector('[data-act="frame"]')); return b; };
  const pop = (k, label) => { const p = document.createElement("div"); p.className = "c3-vwpop"; p.dataset.vwpop = k; p.hidden = true; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", w[label]); p.dataset.tAria = "views:" + label; root.append(p); return p; };
  const pops = { show: { b: button("show", "show", "show_tip", "filter"), p: pop("show", "show"), draw: drawShow }, views: { b: button("views", "views", "views_tip", "camera"), p: pop("views", "views"), draw: drawViews } };
  const chips = document.createElement("div"); chips.className = "c3-vwchips"; chips.setAttribute("role", "group"); chips.setAttribute("aria-label", w.chips); chips.dataset.tAria = "views:chips"; top.append(chips);

  // ---------- the two panels ----------
  let current = "", menuOf = "", naming = "", maquette = false;
  function open(k) {
    if (current) close(false);
    current = k; menuOf = naming = ""; const { b, p, draw } = pops[k];
    p.hidden = false; b.setAttribute("aria-expanded", "true"); draw();
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect(), vr = ctx.view.getBoundingClientRect();
    p.style.top = r.bottom - rr.top + 6 + "px"; p.style.maxHeight = vr.bottom - r.bottom - 16 + "px";
    p.style.left = Math.max(4, Math.min(r.left - rr.left, rr.width - p.offsetWidth - 6)) + "px";
    p.querySelector("button, input")?.focus({ preventScroll: true });
  }
  function close(back) {
    if (!current) return;
    const { b, p } = pops[current]; current = ""; p.hidden = true; b.setAttribute("aria-expanded", "false");
    if (back) b.focus({ preventScroll: true });
  }
  for (const [k, { b, p }] of Object.entries(pops)) {
    b.addEventListener("click", (e) => { e.stopPropagation(); if (current === k) close(!e.detail); else open(k); });
    p.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { if (naming || menuOf) { const id = naming || menuOf; naming = menuOf = ""; drawViews(); p.querySelector(`[data-vwid="${id}"] [data-v="menu"]`)?.focus(); } else close(true); }
      else if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key) && !e.target.matches("input")) { const l = [...p.querySelectorAll("button")], i = l.indexOf(document.activeElement); l[(i + (/Down|Right/.test(e.key) ? 1 : l.length - 1)) % l.length]?.focus(); }
      else return;
      e.preventDefault(); e.stopPropagation();
    });
  }
  // (Show stays open while the view is turned: chips are tried one after another)
  document.addEventListener("pointerdown", (e) => { if (!current) return; const { b, p } = pops[current]; if (p.contains(e.target) || b.contains(e.target) || (current === "show" && ctx.view.contains(e.target) && !e.target.closest("button, select"))) return; close(false); }, true);
  // drawn again, the focus stays on the button that had it
  const redraw = (p, html) => { const a = p.contains(document.activeElement) && document.activeElement, key = a && (a.dataset.k || a.dataset.v) && [a.dataset.v || "", a.dataset.k || "", a.closest("[data-vwid]")?.dataset.vwid || ""].join("|"); p.innerHTML = html; if (key) (([...p.querySelectorAll("[data-v]")].find(x => [x.dataset.v || "", x.dataset.k || "", x.closest("[data-vwid]")?.dataset.vwid || ""].join("|") === key)) || p.querySelector("button"))?.focus({ preventScroll: true }); };

  // ---------- Göster ----------
  const present = () => { const l = new Set([...classify(ed.scene).entries()].filter(([id]) => !["storey", "building"].includes(obj(id)?.kind)).map(([, c]) => c.cat)); return Object.keys(CATS).filter(c => l.has(c)); };
  const storeys = () => ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (b.elevation || 0) - (a.elevation || 0));
  const hiddenOnes = () => ed.scene.objects.filter(o => o.hidden);
  function drawShow() {
    if (current !== "show") return;
    const f = ed.viewFilter, st = storeys(), hid = hiddenOnes().length, on = (l, k) => !l || l.includes(k);
    const chip = (v, k, label, p) => `<button type="button" class="c3-vwchip" data-v="${v}" data-k="${esc(k)}" aria-pressed="${p}">${esc(label)}</button>`;
    redraw(pops.show.p, `<b>${esc(w.cats)}</b><p class="c3-muted">${esc(w.cats_note)}</p><div class="c3-vwset">${present().map(c => chip("cat", c, CATS[c][L], on(f?.cats, c))).join("")}</div>
      ${st.length ? `<b>${esc(w.storeys)}</b><div class="c3-vwset">${chip("st", "*", w.all, !f?.storeys)}${st.map(o => chip("st", o.id, o.name, !!f?.storeys && f.storeys.includes(o.id))).join("")}</div>` : ""}
      <div class="c3-vwset">${ed.selection.length ? `<button type="button" class="c3-mini" data-v="only">${esc(w.isolate)}</button>` : ""}${f ? `<button type="button" class="c3-mini" data-v="all">${esc(w.back)}</button>` : ""}</div>
      ${hid ? `<p class="c3-vwhid">${esc(w.hidden_line.replace("{n}", hid))} <button type="button" class="c3-mini" data-v="unhide">${esc(w.unhide)}</button></p>` : ""}`);
  }
  const showAll = () => { ed.setViewFilter(null); const l = hiddenOnes(); if (l.length) ed.setHiddenMany(l.map(o => o.id), false); };
  pops.show.p.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]"); if (!b) return;
    const f = ed.viewFilter, k = b.dataset.k;
    if (b.dataset.v === "cat") {
      // (a double tap does what Alt does: a phone has no Alt. The first tap has already turned it off or on)
      if (e.detail === 2 && !e.altKey) ed.setViewFilter({ storeys: f?.storeys, ids: f?.ids, cats: [k] });
      else ed.setViewFilter(nextFilter(f, "cats", k, e.altKey, present()));
    }
    else if (b.dataset.v === "st") {
      // a storey is chosen, not taken away: one is looked at; with Shift or Cmd a second one beside it
      const many = e.shiftKey || e.metaKey || e.ctrlKey, cur = f?.storeys || [], l = k === "*" ? null : many ? (cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k]) : [k];
      ed.setViewFilter({ cats: f?.cats, ids: f?.ids, storeys: l && l.length ? l : null });
    }
    else if (b.dataset.v === "only") only();
    else if (b.dataset.v === "all") ed.setViewFilter(null);
    else if (b.dataset.v === "unhide") ed.setHiddenMany(hiddenOnes().map(o => o.id), false);
    drawShow();
  });
  const only = () => { const ids = [...new Set(ed.selection.map(x => x.id))]; if (ids.length) ed.setViewFilter({ ids }); };
  const hideSel = () => { const l = [...new Set(ed.selection.map(x => x.id))].map(obj).filter(Boolean); if (l.length) ed.setHiddenMany(l.map(o => o.id), !l.every(o => o.hidden)); };

  // ---------- Görünümler ----------
  const views = () => (Array.isArray(ed.scene.doc?.views) ? ed.scene.doc.views.filter(v => v && typeof v === "object" && v.id) : []);
  // (a picture without the selection's orange lines)
  const thumb = () => { const o = ed._overlay, was = o.visible; o.visible = false; try { return ed.thumbnail(160); } finally { o.visible = was; ed.resize(); } };
  const record = () => ({ ...ed.captureView(), thumb: thumb() });
  const put = (list) => ed.setDoc("views", list);
  function save() {
    const l = views(); if (l.length >= MAX_VIEWS) { ctx.toast(w.full, true); return; }
    let n = l.length + 1; while (l.some(v => v.name === w.name.replace("{n}", n))) n++;
    const v = { id: SC.newId("v"), name: w.name.replace("{n}", n), ...record() };
    if (put([...l, v]) !== false) { naming = v.id; drawViews(); focusName(); }
  }
  const focusName = () => { const i = pops.views.p.querySelector("input"); i?.focus({ preventScroll: true }); i?.select(); };
  const picture = (v) => (typeof v.thumb === "string" && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v.thumb) ? `<img alt="" src="${v.thumb}">` : `<span class="c3-vwnopic">${icon("camera")}</span>`);
  function drawViews() {
    if (current !== "views") return;
    const l = views();
    // (the building's film is a way of looking too: it is looked for here)
    const film = ctx.film && !ctx.lesson && root.querySelector("[data-film]") ? `<button type="button" class="c3-mini c3-vwsave c3-vwfilm" data-v="film">${icon("film")}<span>${esc(w.film)}</span></button>` : "";
    redraw(pops.views.p, `${film}<button type="button" class="c3-mini c3-vwsave" data-v="save">+ ${esc(w.save)}</button>${l.length ? `<ul class="c3-vwlist">${l.map(v => `<li data-vwid="${esc(v.id)}">
      <button type="button" class="c3-vwgo" data-v="go" aria-label="${esc(w.apply.replace("{n}", () => v.name))}">${picture(v)}${naming === v.id ? "" : `<span>${esc(v.name)}</span>`}</button>
      ${naming === v.id ? `<input value="${esc(v.name)}" maxlength="60" aria-label="${esc(w.new_name)}">` : `<button type="button" class="c3-eye" data-v="menu" aria-expanded="${menuOf === v.id}" aria-label="${esc(w.menu.replace("{n}", () => v.name))}">⋯</button>`}
      ${menuOf === v.id ? `<div><button type="button" class="c3-mini" data-v="update">${esc(w.update)}</button><button type="button" class="c3-mini" data-v="rename">${esc(w.rename)}</button><button type="button" class="c3-mini" data-v="del">${esc(w.del)}</button></div>` : ""}</li>`).join("")}</ul>` : `<p class="c3-muted">${esc(w.empty)}</p>`}`);
  }
  const apply = (id) => { const v = views().find(x => x.id === id); if (v) ed.applyView(v); };
  pops.views.p.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]"), id = e.target.closest("[data-vwid]")?.dataset.vwid, l = views(); if (!b) return;
    const k = b.dataset.v;
    if (k === "save") save();
    else if (k === "film") { close(false); ctx.film?.play(); }
    else if (k === "go") { apply(id); close(!e.detail); if (e.detail) ed.canvas.focus({ preventScroll: true }); }
    else if (k === "menu") { menuOf = menuOf === id ? "" : id; drawViews(); }
    else if (k === "update") { menuOf = ""; if (put(l.map(v => (v.id === id ? { id, name: v.name, ...record() } : v))) !== false) ctx.toast(w.updated); drawViews(); }
    else if (k === "rename") { menuOf = ""; naming = id; drawViews(); focusName(); }
    else if (k === "del") { menuOf = ""; put(l.filter(v => v.id !== id)); drawViews(); }
  });
  const named = (inp) => { const id = inp.closest("[data-vwid]").dataset.vwid, n = inp.value.trim().slice(0, 60); if (naming !== id) return; naming = ""; if (n && n !== views().find(v => v.id === id)?.name) put(views().map(v => (v.id === id ? { ...v, name: n } : v))); };
  pops.views.p.addEventListener("keydown", (e) => { if (e.key !== "Enter" || !e.target.matches("input")) return; const id = e.target.closest("[data-vwid]").dataset.vwid; named(e.target); drawViews(); pops.views.p.querySelector(`[data-vwid="${CSS.escape(id)}"] [data-v="go"]`)?.focus(); e.preventDefault(); e.stopPropagation(); });
  // (left with the mouse: the press that took the focus away is let through first)
  // (not when it is only drawn again in the other language: a browser may say the field lost the focus then)
  let relabeling = false;
  pops.views.p.addEventListener("focusout", (e) => { if (e.target.matches("input") && naming && !relabeling) { named(e.target); setTimeout(drawViews, 150); } });

  // ---------- the chips ----------
  let now = [], queued = false;
  function state() {
    const out = [], N = ed.phaseList().length, f = ed.viewFilter, here = obj(ed.inside), hid = hiddenOnes().length, i = ed.section && !ed.planLock && ed.sectionInfo();
    if (ed.phase < N) out.push({ k: "phase", t: w.phase.replace("{n}", ed.phase).replace("{m}", N), go: () => ctx.dock.open("frame"), off: () => ed.setPhase(99) });
    if (ed.wallView !== "finished") out.push({ k: "wall", t: ctx.s["wv_" + ed.wallView], go: () => root.querySelector(".c3-wallview").focus(), off: () => { const x = root.querySelector(".c3-wallview"); x.value = "finished"; x.dispatchEvent(new Event("change", { bubbles: true })); } });
    if (maquette) out.push({ k: "maquette", t: w.maquette, go: () => root.querySelector('[data-act="settings"]')?.click(), off: () => ed.setMaquette(false) });
    if (i) out.push({ k: "section", t: w.section.replace("{a}", i.axis === "z" ? "Plan" : (i.axis || "").toUpperCase()).replace("{p}", U.show(i.pos, ed.unit, ctx.ui)), go: () => { const x = root.querySelector('[data-sec="pos"]'); x.focus(); x.select(); }, off: () => (ed.clearSection ? ed.clearSection() : ed.setSection(null)) });
    if (f) out.push({ k: "filter", t: filterText(f, ed.scene, w, ctx.ui, present()), go: () => { if (current !== "show") open("show"); }, off: () => ed.setViewFilter(null) });
    // (what is hidden, by name when it is one or two things; brought back with a word, not a cross that reads as delete)
    if (hid) { const l = hiddenOnes(), t = w.hidden_named.replace("{n}", () => (l.length <= 2 ? l.map(o => o.name).join(", ") : w.things.replace("{n}", l.length))); out.push({ k: "hidden", t, offText: w.show_back, offTip: w.show_back_tip.replace("{n}", () => t), go: () => { if (current !== "show") open("show"); }, off: () => ed.setHiddenMany(hiddenOnes().map(o => o.id), false) }); }
    if (here) out.push({ k: "inside", t: w.inside.replace("{n}", () => here.name), go: () => ctx.outliner?.reveal(here.id), off: () => ed.enter("") });
    return out;
  }
  function drawChips() {
    queued = false; if (ctx.lesson) { chips.innerHTML = ""; now = []; return; }
    const next = state(), html = next.map((c, n) => `<span class="c3-vwstate" data-n="${n}"><button type="button" data-v="chip">${esc(c.t)}</button><button type="button" data-v="off"${c.offText ? ` class="c3-vwword" data-tipraw="${esc(c.offTip)}"` : ""} aria-label="${esc(c.offTip || w.off.replace("{n}", () => c.t))}">${c.offText ? esc(c.offText) : "✕"}</button></span>`).join("");
    now = next;
    pops.show.b.classList.toggle("on", !!ed.viewFilter);
    if (chips.dataset.now === html) return;
    const a = chips.contains(document.activeElement) && document.activeElement, at = a && a.closest("[data-n]") && `[data-n="${a.closest("[data-n]").dataset.n}"] [data-v="${a.dataset.v}"]`;
    chips.innerHTML = html; chips.dataset.now = html;
    // (drawn again for the words of the other language: the focus stays on the same chip's button)
    if (a) ((relabeling && at && chips.querySelector(at)) || chips.querySelector('[data-v="off"]') || ed.canvas).focus({ preventScroll: true });
  }
  chips.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"), c = b && now[Number(b.parentElement.dataset.n)]; if (!c) return; if (b.dataset.v === "off") { c.off(); drawChips(); if (e.detail) ed.canvas.focus({ preventScroll: true }); } else c.go(); });
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { drawChips(); drawShow(); }); } };
  for (const k of ["change", "phase", "wallview", "section", "filter", "inside", "load", "view", "unit", "select", "lesson"]) ed.on(k, soon);
  ed.on("maquette", (on) => { maquette = !!on; soon(); });
  ed.on("doc", (k) => { if (k === "views" && !naming) drawViews(); });
  ed.on("load", () => close(false));

  // ---------- keys, commands ----------
  // H hides the selection, Shift+H leaves only it, Alt+H brings everything back (the last two: the filter's, and what is hidden)
  ctx.keys.push((e, inField) => {
    if (inField || e.metaKey || e.ctrlKey || ed.drawing || ed.dragging || e.code !== "KeyH" && !/^h$/i.test(e.key) || !ctx.allowed("hide")) return false;
    if (e.altKey) { showAll(); return true; }
    if (!ed.selection.length || ed.mode !== "object") return false;
    if (e.shiftKey) only(); else hideSel();
    return true;
  });
  const some = () => ed.selection.length > 0 && ed.mode === "object";
  ctx.commands.push({ id: "vw_hide", get title() { return w.cmd_hide; }, get group() { return w.group; }, key: "H", when: some, run: hideSel }, { id: "vw_only", get title() { return w.cmd_only; }, get group() { return w.group; }, key: "Shift+H", when: some, run: only },
    { id: "vw_all", get title() { return w.cmd_all; }, get group() { return w.group; }, key: "Alt+H", run: showAll }, { id: "vw_show", get title() { return w.show + ": " + w.cats.toLocaleLowerCase(ctx.ui) + ", " + w.storeys.toLocaleLowerCase(ctx.ui); }, get group() { return w.group; }, when: () => !ctx.lesson, run: () => open("show") },
    { id: "vw_save", get title() { return w.save; }, get group() { return w.group; }, when: () => !ctx.lesson, run: () => { open("views"); save(); } });
  // the language changed in place: the buttons' marked words are put in by i18n-live.js; the open panel, its focus,
  // and a view's name being typed (with its caret) stay; the chips at once
  ctx.onLang(() => {
    L = ctx.ui === "en" ? "en" : "tr";
    relabeling = true; try { drawChips(); } finally { relabeling = false; }
    drawShow();
    const inp = naming && pops.views.p.querySelector("input"), typed = inp ? [inp.value, inp.selectionStart, inp.selectionEnd, document.activeElement === inp] : null;
    relabeling = true; try { drawViews(); } finally { relabeling = false; }
    const i2 = typed && pops.views.p.querySelector("input");
    if (i2) { i2.value = typed[0]; if (typed[3]) { i2.focus({ preventScroll: true }); try { i2.setSelectionRange(typed[1], typed[2]); } catch { /* not now */ } } }
  }, { order: I.ORDER.panel, el: bar });
  soon();
}
