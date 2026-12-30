// 3d.compu.tr: everything by its name. Cmd/Ctrl+K: a search over the tools, actions, steps of the frame, views,
// library items, panels, storeys and what the modules put in ctx.commands. "?": the shortcut sheet, made from the
// key map in use and the tooltips, so it cannot go stale. And the keys that work on the whole selection:
// Cmd/Ctrl+A, G, and copy and paste, which go over the clipboard as text and so between two tabs too.
//   rank(list, text, ui) -> [item]                     the search's order; pure
//   clipText(scene, ids) -> string | ""                the things with their parts and guests, as text; pure
//   fromClip(text, scene, storeyId) -> {objects, tops, lost} | null    ready for ed.addObjects; pure
import { classify } from "./classify.js";
import { KINDS, kindOf } from "./kinds.js";
import { ITEMS } from "./library.js";
import { KEYMAPS, LEARN, devHost } from "./strings.js";
import * as SC from "./scene.js";
import { plain } from "./outliner.js";
import * as ZIP from "../core/zip.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place (i18n-live.js, docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    title: "Komut ara", ph: "Araç, komut, görünüm ya da kütüphane öğesi", none: "Bulunamadı", sheet: "Klavye kısayolları", sheet_ph: "Kısayollarda ara", pdf: "PDF indir", pdf_failed: "PDF yazılamadı.", close: "Kapat", map: "Tuş düzeni: {n}", map_default: "compu.tr", map_blender: "Blender", no_key: "tuşu yok",
    g_tool: "Araçlar", g_action: "İşlemler", g_frame: "Taşıyıcı", g_view: "Görünüm", g_saved: "Saklanan görünümler", g_lib: "Kütüphane", g_panel: "Paneller", g_storey: "Katlar", g_bar: "Dosya ve ayarlar", g_edit: "Düzenleme", g_mode: "Seçim türü", g_mouse: "Fare",
    enter: "{n}: içine gir", undo: "Geri al", redo: "Yinele", all: "Görünen her şeyi seç", copy: "Panoya kopyala", paste: "Yapıştır", group: "Grup yap", value: "Sayı yazmak: tam ölçü (değer kutusu)", esc: "Vazgeç; bir üst düzeye çık", lock_axis: "Çizerken ve taşırken: eksene kilitle", array: "Kopyadan sonra: diziye çoğalt ya da araya böl",
    m_orbit: "Görünümü döndür", m_pan: "Kaydır", m_zoom: "Yaklaş, uzaklaş", m_add: "Seçime ekle", m_enter: "Grubun ya da katın içine gir", k_drag: "Boş yere sürükle", k_pan: "Sağ tuş ya da Shift ile sürükle", k_wheel: "Tekerlek", k_shift: "Shift ile tıkla", k_dbl: "Çift tıkla",
    help: "Yardım", lessons: "Dersler: 3B modelleme", lessons2: "Dersler: mimari", learn: "Dersler (learn.compu.tr)", plan_of: "{n} planı", foot: "Komut ara", foot_keys: "Kısayollar: ?",
    more_dup: "kopyala kopya eş", more_help: "yardım kısayol tuş klavye nasıl", more_lessons: "ders dersler öğren eğitim yardım nasıl", more_plan: "kat plan geç",
    copied: "{n} nesne kopyalandı", pasted: "{n} nesne yapıştırıldı", pasted_alone: "{n} nesne yapıştırıldı. Duvarıyla kopyalanmayan kapı ve pencereler altlarında duvar yoksa boşta kalır.", nothing: "Önce bir şey seçin.", empty_clip: "Panoda yapıştırılacak nesne yok. Önce Cmd+C ya da Ctrl+C ile kopyalayın.",
  },
  en: {
    title: "Search commands", ph: "A tool, command, view or library item", none: "Nothing found", sheet: "Keyboard shortcuts", sheet_ph: "Search the shortcuts", pdf: "Download PDF", pdf_failed: "The PDF could not be written.", close: "Close", map: "Key map: {n}", map_default: "compu.tr", map_blender: "Blender", no_key: "no key",
    g_tool: "Tools", g_action: "Actions", g_frame: "Structure", g_view: "View", g_saved: "Saved views", g_lib: "Library", g_panel: "Panels", g_storey: "Storeys", g_bar: "File and settings", g_edit: "Editing", g_mode: "Selection kind", g_mouse: "Mouse",
    enter: "Go into {n}", undo: "Undo", redo: "Redo", all: "Select everything in view", copy: "Copy to the clipboard", paste: "Paste", group: "Group", value: "Typing a number: the exact size (value box)", esc: "Give up; one level out", lock_axis: "While drawing and moving: lock to an axis", array: "After a copy: repeat it, or divide the gap",
    m_orbit: "Turn the view", m_pan: "Pan", m_zoom: "Zoom", m_add: "Add to the selection", m_enter: "Go into a group or a storey", k_drag: "Drag on empty ground", k_pan: "Drag with the right button or Shift", k_wheel: "Wheel", k_shift: "Shift+click", k_dbl: "Double click",
    help: "Help", lessons: "Lessons: 3D modelling", lessons2: "Lessons: architecture", learn: "Lessons (learn.compu.tr)", plan_of: "{n} plan", foot: "Search commands", foot_keys: "Shortcuts: ?",
    more_dup: "copy duplicate clone", more_help: "help shortcuts keys keyboard how", more_lessons: "lessons learn tutorial course help how", more_plan: "storey floor plan go",
    copied: "{n} objects copied", pasted: "{n} objects pasted", pasted_alone: "{n} objects pasted. Doors and windows copied without their wall stand free where there is no wall under them.", nothing: "Select something first.", empty_clip: "Nothing on the clipboard to paste. Copy first with Cmd+C or Ctrl+C.",
  },
};

// ---------- pure ----------
// A key as this computer writes it: on a Mac the glyphs (⌘Z, ⇧⌘Z, ⌥H), elsewhere words joined by + (Ctrl+Z,
// Ctrl+Shift+Z, Alt+H). Ctrl, Cmd and ⌘ are all the main modifier (the keys here take either). What is not a key
// (words, "X  Y  Z", "0-9 , -") comes back as it is; two keys side by side are split on two spaces
const IS_MAC = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || "");
const GLYPH = { "⌘": "mod", "⌃": "mod", "⇧": "shift", "⌥": "alt" };
export function keyLabel(k, mac = IS_MAC) {
  if (k == null || k === "") return "";
  const str = String(k);
  if (str.includes("  ")) return str.split("  ").map(x => keyLabel(x, mac)).join("  ");
  let rest = str; const mods = new Set();
  while (rest.length > 1 && GLYPH[rest[0]]) { mods.add(GLYPH[rest[0]]); rest = rest.slice(1); }
  const parts = rest.split("+"); let key = parts.pop();
  if (key === "" && parts.length) { parts.pop(); key = "+"; }
  for (const p of parts) {
    const m = { cmd: "mod", ctrl: "mod", control: "mod", meta: "mod", mod: "mod", shift: "shift", alt: "alt", option: "alt", opt: "alt" }[p.trim().toLowerCase()];
    if (!m) return str;
    mods.add(m);
  }
  if (/\s/.test(key) && !mods.size) return str;
  if (key.length === 1) key = key.toLocaleUpperCase("en");
  if (mac) return (mods.has("alt") ? "⌥" : "") + (mods.has("shift") ? "⇧" : "") + (mods.has("mod") ? "⌘" : "") + key;
  return [mods.has("mod") && "Ctrl", mods.has("alt") && "Alt", mods.has("shift") && "Shift", key].filter(Boolean).join("+");
}
// the words in the title come before those found only in the group's name; the title's beginning before its middle;
// what does something before what only is one of many (a library's items)
export function rank(list, text, ui = "tr") {
  const q = plain(text, ui).trim(), words = q.split(/\s+/).filter(Boolean); if (!words.length) return list.slice();
  const out = [];
  list.forEach((c, i) => {
    const t = plain(c.title, ui), all = t + " \n " + plain(c.group || "", ui) + " \n " + plain(c.more || "", ui); if (!words.every(w => all.includes(w))) return;
    const starts = (w) => t.startsWith(w) || t.includes(" " + w);
    out.push([(t === q ? 0 : t.startsWith(q) ? 1 : words.every(starts) ? 2 : words.every(w => t.includes(w)) ? 3 : 4) + (c.weight || 0), i, c]);
  });
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
const CLIP = "3d.compu.tr/clip";
export function clipText(scene, ids) {
  const all = SC.withAll(scene, ids.filter(id => scene.objects.some(o => o.id === id && o.kind !== "storey"))); if (!all.length) return "";
  const st = all.map(o => SC.storeyOf(scene, o)).find(Boolean), has = new Set(all.map(o => o.id));
  // (cuts are kept: a wall comes with the openings of the guests that come with it)
  const objects = all.map(o => { const c = SC.cloneObject(o); if (!has.has(c.parent)) c.parent = ""; if (c.host && !has.has(c.host)) delete c.host; if (c.cut) c.cut = c.cut.filter(x => has.has(x.guest)); return c; });
  return JSON.stringify({ app: CLIP, floor: st ? (st.elevation || 0) : 0, scene: SC.toJSON({ unit: scene.unit, objects }) });
}
export function fromClip(text, scene, storeyId = "") {
  if (typeof text !== "string" || !text.includes(CLIP)) return null;
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || j.app !== CLIP || !j.scene) return null;
  const s = SC.parse(j.scene), list = s.objects.filter(o => o.kind !== "storey"); if (!list.length) return null;
  const st = scene.objects.find(o => o.id === storeyId && o.kind === "storey"), dz = st ? (st.elevation || 0) - (Number(j.floor) || 0) : 0, map = new Map(list.map(o => [o.id, SC.newId()])), objects = [], tops = [];
  let lost = 0;
  for (const o of list) {
    const c = SC.cloneObject(o), top = !map.has(o.parent) && !map.has(o.host); c.id = map.get(o.id);
    if (c.data) { for (const k of SC.DATA_OWN) delete c.data[k]; if (!Object.keys(c.data).length) delete c.data; }
    c.parent = map.get(o.parent) || storeyId || ""; if (o.host && map.has(o.host)) c.host = map.get(o.host); else delete c.host;
    if (c.cut) c.cut = c.cut.map(x => ({ ...x, guest: map.get(x.guest) || x.guest }));
    c.pos = [c.pos[0], c.pos[1], Math.round((c.pos[2] + dz) * 1e4) / 1e4]; delete c.locked;
    if (top) { c.name = SC.uniqueName(scene.objects.concat(objects), c.name); tops.push(c.id); if (KINDS[kindOf(c.kind)].guest) lost++; }
    objects.push(c);
  }
  return { objects, tops, lost };
}

export function mount(ctx) {
  // (the words of the language now: ctx.ui, ctx.s, ctx.tips and w read it when they are drawn)
  const { ed, esc, root, dock } = ctx, w = I.live(WORDS), mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), CMD = mac ? "Cmd" : "Ctrl";
  const map = () => { let m = ""; try { m = localStorage.getItem("compu3d:keys") || ""; } catch { /* no store: the usual keys */ } return m === "blender" ? "blender" : "default"; };
  const NAMES = () => ({ " ": ctx.ui === "tr" ? "Boşluk" : "Space", Delete: ctx.ui === "tr" ? "Delete ya da ⌫" : "Delete or ⌫" });
  const keyOf = (act, m = KEYMAPS[map()]) => { const k = m[act]; return !k ? "" : NAMES()[k] || (k.length === 1 ? (k !== k.toLowerCase() ? "Shift+" : "") + k.toLocaleUpperCase("en") : k); };
  const press = (sel) => () => { const b = root.querySelector(sel); if (b) b.click(); };
  const short = (k) => ctx.tips[k][0].replace(/ \(.*\)$/, "");
  // (the context menu's copy and paste, when it is there, are the ones listed: not twice)
  const hasCtxClip = () => ctx.commands.some(c => c.id === "ctx_copy");
  const acts = (sel) => [...root.querySelectorAll(sel)].map(b => b.dataset.act).filter((a, i, l) => a && ctx.tips[a] && l.indexOf(a) === i && ctx.allowed(a));

  // ---------- what there is to do ----------
  function commands() {
    const out = [], add = (group, title, run, o = {}) => out.push({ group, title, run, ...o }), full = !ctx.lesson, { ui, s, tips } = ctx;
    const toView = (f) => () => { f(); ed.canvas.focus({ preventScroll: true }); };
    if (full || ctx.allowed("structure")) for (const [k, t] of [["found:pad", s.st_found + ": " + s.found_pad], ["found:strip", s.st_found + ": " + s.found_strip], ["found:raft", s.st_found + ": " + s.found_raft], ["bars", s.st_bars_show], ["ground", s.st_ground_do], ["beams", s.st_beams_do], ["slab", s.st_slab_do], ["stair", s.st_stair_do], ["walls", s.st_walls_do], ["lintels", s.st_lintels_do], ["layers", s.st_layers_do], ["suggest", s.st_suggest_do], ["watch", s.tl_watch], ["video", s.tl_video_cmd]]) add(w.g_frame, t, toView(() => ctx.runStep(k)));
    for (const a of acts(".c3-tools .c3-tool")) add(w.g_tool, short(a), a === "library" ? press('[data-act="library"]') : toView(() => ed.setTool(a)), { key: keyOf(a), more: tips[a][0] });
    for (const a of acts(".c3-tools .c3-shape, .c3-tools .c3-action")) add(w.g_action, short(a), press(`.c3-tools [data-act="${a}"]`), { key: keyOf(a), more: tips[a][0] + (a === "duplicate" ? " " + w.more_dup : "") });
    add(w.g_edit, w.undo, () => ed.undo(), { key: CMD + "+Z" }); add(w.g_edit, w.redo, () => ed.redo(), { key: CMD + "+Shift+Z" });
    if (ctx.allowed("duplicate") && !hasCtxClip()) { add(w.g_edit, w.copy, copyNow, { key: CMD + "+C" }); add(w.g_edit, w.paste, pasteNow, { key: CMD + "+V" }); }
    add(w.g_edit, w.all, all, { key: CMD + "+A" });
    for (const v of ["plan", "top", "front", "right", "persp"]) add(w.g_view, s["view_" + v], toView(() => ed.setView(v)), { key: keyOf("view_" + v) });
    for (const v of ["finished", "plaster", "raw"]) add(w.g_view, s.wv_label + ": " + s["wv_" + v], () => { const x = root.querySelector(".c3-wallview"); x.value = v; x.dispatchEvent(new Event("change", { bubbles: true })); });
    add(w.g_view, short("frame"), toView(() => ed.frameNext()), { key: keyOf("frame") });
    if (full) for (const v of ed.scene.doc?.views || []) if (v && v.name) add(w.g_saved, String(v.name), toView(() => ed.applyView(v)));
    for (const o of ed.scene.objects) if (o.kind === "storey") add(w.g_storey, w.enter.replace("{n}", () => o.name), toView(() => ed.enter(o.id)));
    // a storey's plan, by its name: "1. kat planı" goes into it, in Plan, fitted
    if (full) for (const o of ed.scene.objects) if (o.kind === "storey") add(w.g_storey, w.plan_of.replace("{n}", () => o.name), toView(() => { if (!ed.sectionInfo()?.plan) ed.setView("plan"); ctx.goStorey ? ctx.goStorey(o.id) : ed.enter(o.id); }), { more: w.more_plan });
    if (full) for (const b of root.querySelectorAll(".c3-route [data-dock]")) add(w.g_panel, b.querySelector("span").textContent, () => dock.open(b.dataset.dock));
    for (const a of acts(".c3-bar [data-act]")) if (a !== "undo" && a !== "redo" && root.querySelector(`.c3-bar [data-act="${a}"]`).closest("[hidden]") == null) add(w.g_bar, short(a), press(`.c3-bar [data-act="${a}"]`), { more: tips[a][0] });
    for (const c of ctx.commands) { let on = true; try { on = !c.when || c.when(); } catch { on = false; } if (on) out.push({ ...c, key: c.key || "" }); }
    add(w.g_bar, w.sheet, sheet, { key: "?", more: w.more_help });
    if (full) {
      add(w.g_bar, w.learn, () => window.open(LEARN[ui] || LEARN.tr, "_blank", "noopener"), { more: w.more_lessons });
      if (devHost()) { add(w.g_bar, w.lessons, () => window.open("/__tests/dersler.html", "_blank", "noopener"), { more: w.more_lessons }); add(w.g_bar, w.lessons2, () => window.open("/__tests/mimari.html", "_blank", "noopener"), { more: w.more_lessons }); }
    }
    if (ctx.allowed("library")) for (const k of Object.keys(ITEMS)) if (s["lib_" + k]) add(w.g_lib, s["lib_" + k], toView(() => ed.startPlace(k)), { weight: 0.5 });
    return out;
  }

  // ---------- the box ----------
  const box = document.createElement("div"); box.className = "c3-pal"; box.hidden = true; root.append(box);
  let list = [], shown = [], at = 0, from = null;
  function show(html, label) {
    if (box.hidden) from = document.activeElement;
    box.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`; box.hidden = false;
    box.querySelector("input").focus({ preventScroll: true });
  }
  function close(back = true) { if (box.hidden) return; box.hidden = true; box.classList.remove("c3-palsheet"); box.innerHTML = ""; if (back) (from?.isConnected && from !== document.body && from.offsetParent ? from : ed.canvas).focus({ preventScroll: true }); }
  function palette() {
    list = commands(); at = 0;
    show(`<input type="search" role="combobox" aria-expanded="true" aria-controls="c3pallist" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${esc(w.ph)}" aria-label="${esc(w.title)}"><div id="c3pallist" role="listbox" aria-label="${esc(w.title)}"></div><p class="c3-palfoot"><span>${esc(w.foot)} <kbd>${mac ? "⌘K" : "Ctrl+K"}</kbd></span><span>${esc(w.foot_keys)}</span></p>`, w.title);
    draw();
  }
  function draw() {
    const inp = box.querySelector("input"), el = box.querySelector("#c3pallist"); shown = rank(list, inp.value, ctx.ui).slice(0, 60); at = Math.max(0, Math.min(at, shown.length - 1));
    el.innerHTML = shown.length ? shown.map((c, i) => `<div role="option" id="c3pal${i}" data-i="${i}" aria-selected="${i === at}"><span>${esc(c.title)}</span><small>${esc(c.group || "")}</small>${c.key ? `<kbd>${esc(keyLabel(c.key))}</kbd>` : ""}</div>`).join("") : `<p class="c3-muted">${esc(w.none)}</p>`;
    if (shown.length) { inp.setAttribute("aria-activedescendant", "c3pal" + at); el.children[at].scrollIntoView({ block: "nearest" }); } else inp.removeAttribute("aria-activedescendant");
  }
  // (the box gives the focus back first: a command that opens something takes it from there)
  const run = (c) => { if (!c) return; close(); try { c.run(); } catch (e) { console.error(e); } };
  box.addEventListener("input", (e) => { if (box.classList.contains("c3-palsheet")) filterSheet(e.target.value); else { at = 0; draw(); } });
  box.addEventListener("click", (e) => {
    if (e.target === box) { close(); return; }
    const o = e.target.closest("[data-i]"); if (o) { run(shown[Number(o.dataset.i)]); return; }
    const k = e.target.closest("[data-pal]")?.dataset.pal; if (k === "close") close(); else if (k === "pdf") pdf(e.target.closest("[data-pal]"));
  });
  box.addEventListener("keydown", (e) => {
    const sheetOn = box.classList.contains("c3-palsheet");
    if (e.key === "Escape" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) close();
    else if (e.key === "Tab") { const l = [...box.querySelectorAll("input, button, [tabindex='0']")], i = l.indexOf(document.activeElement); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
    else if (!sheetOn && (e.key === "ArrowDown" || e.key === "ArrowUp")) { at = (at + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % Math.max(1, shown.length); draw(); }
    else if (!sheetOn && e.key === "Enter") run(shown[at]);
    else { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  });

  // ---------- the shortcut sheet ----------
  function rows() {
    const s = ctx.s, m = KEYMAPS[map()], tool = acts(".c3-tools .c3-tool"), act = acts(".c3-tools .c3-shape, .c3-tools .c3-action"), key = (a) => (a === "duplicate" ? [keyOf(a, m), CMD + "+D"].filter(Boolean).join("  ") : keyOf(a, m) || (a === "assembly" ? CMD + "+G" : ""));
    const line = (a) => [short(a), key(a)];
    return [
      [w.g_tool, tool.map(line)], [w.g_action, act.map(line).filter(x => x[1])],
      [w.g_edit, [[w.undo, CMD + "+Z"], [w.redo, CMD + "+Shift+Z"], [w.all, CMD + "+A"], ...(hasCtxClip() ? [] : [[w.copy, CMD + "+C"], [w.paste, CMD + "+V"]]), [w.value, "0-9 , -"], [w.lock_axis, "X  Y  Z"], [w.array, "x5  /5"], [w.esc, "Esc"], ...ctx.commands.filter(c => c.key).map(c => [c.title, c.key])]],
      [w.g_mode, ["object", "face", "edge", "vertex"].map(k => [s["mode_" + k], keyOf("mode_" + k, m)])],
      [w.g_view, [...["plan", "top", "front", "right", "persp"].map(v => [s["view_" + v], keyOf("view_" + v, m)]), [short("frame"), keyOf("frame", m)], [w.title, CMD + "+K"], [w.sheet, "?"]]],
      [w.g_mouse, [[w.m_orbit, w.k_drag], [w.m_pan, w.k_pan], [w.m_zoom, w.k_wheel], [w.m_add, w.k_shift], [w.m_enter, w.k_dbl]]],
    ];
  }
  const labelled = () => rows().map(([g, l]) => [g, g === w.g_mouse ? l : l.map(([t, k]) => [t, keyLabel(k)])]);
  function sheet() {
    box.classList.add("c3-palsheet");
    show(`<header><h2>${esc(w.sheet)}</h2><small class="c3-muted">${esc(w.map.replace("{n}", w["map_" + map()]))}</small><button type="button" class="c3-mini" data-pal="pdf">${esc(w.pdf)}</button><button type="button" class="c3-mini" data-pal="close" aria-label="${esc(w.close)}">✕</button></header>
      <input type="search" autocomplete="off" spellcheck="false" placeholder="${esc(w.sheet_ph)}" aria-label="${esc(w.sheet_ph)}">
      <div class="c3-palcols" tabindex="0" role="region" aria-label="${esc(w.sheet)}">${labelled().map(([g, l]) => `<section><h3>${esc(g)}</h3><dl>${l.map(([t, k]) => `<div data-find="${esc(plain(t + " " + k + " " + g, ctx.ui))}"><dt>${esc(t)}</dt><dd>${k ? `<kbd>${esc(k)}</kbd>` : `<small role="img" aria-label="${esc(w.no_key)}">–</small>`}</dd></div>`).join("")}</dl></section>`).join("")}<p class="c3-muted" hidden>${esc(w.none)}</p></div>`, w.sheet);
  }
  function filterSheet(text) {
    const l = plain(text, ctx.ui).split(/\s+/).filter(Boolean); let any = false;
    box.querySelectorAll("section").forEach(x => { let on = false; x.querySelectorAll("[data-find]").forEach(r => { r.hidden = !l.every(q => r.dataset.find.includes(q)); on ||= !r.hidden; }); x.hidden = !on; any ||= on; });
    box.querySelector(".c3-palcols > p").hidden = any;
  }
  // the sheet as a PDF file made here (pdf.js): a table a group, every command with its key
  async function pdf(btn) {
    if (btn?.disabled) return; if (btn) btn.disabled = true;
    // (the file is made in the language it was asked in, whatever happens meanwhile)
    const ui = ctx.ui, W = WORDS[ui] || WORDS.tr, blocks = [{ h: 1, text: W.sheet }, { small: W.map.replace("{n}", W["map_" + map()]) }];
    for (const [g, l] of labelled()) blocks.push({ h: 3, text: g }, { table: { rows: l.map(([t, k]) => [t, k || "–"]), widths: [3, 1] } });
    try {
      const P = await import("./pdf.js");
      const f = (ZIP.fileSlug ? ZIP.fileSlug(`3d-compu-tr-${W.sheet}`) : ZIP.safeName(`3d-compu-tr-${W.sheet}`)) + ".pdf", bytes = await P.docPdf({ title: W.sheet + " · 3d.compu.tr", lang: ui, blocks }, { footer: `${W.sheet} · 3d.compu.tr` });
      ctx.download(new Blob([bytes], { type: "application/pdf" }), f); ctx.toast(ctx.s.exported.replace("{f}", f) + P.lostNote(ui));
    } catch (e) { console.error(e); ctx.toast(w.pdf_failed, true); }
    finally { if (btn) btn.disabled = false; }
  }

  // ---------- the whole selection ----------
  function all() {
    const kinds = classify(ed.scene); if (ed.mode !== "object") ed.setMode("object");
    ed.select(ed.scene.objects.filter(o => { const c = kinds.get(o.id); return !c.part && o.kind !== "storey" && o.kind !== "building" && (o.mesh.v.length || KINDS[kindOf(o.kind)].container) && ed.insideOf(o) && o.id !== ed.inside && !ed.isHidden(o) && ed.passes(o) && !ed.isLocked(o); }).map(o => o.id));
  }
  // the clipboard is the browser's own: its copy and paste events ask for no permission, and carry text to another tab.
  // What was copied last stays here too, for the command search and a browser that keeps the clipboard to itself
  let last = "";
  const ids = () => (ed.mode === "object" ? [...new Set(ed.selection.map(x => x.id))] : []);
  const said = () => ctx.toast(w.copied.replace("{n}", ids().length));
  function copyNow() { last = clipText(ed.scene, ids()); if (!last) { ctx.toast(w.nothing, true); return; } navigator.clipboard?.writeText(last).catch(() => {}); said(); }
  function paste(text) {
    const here = ed.scene.objects.find(o => o.id === ed.inside), st = here && (here.kind === "storey" ? here : SC.storeyOf(ed.scene, here)), r = fromClip(text, ed.scene, st ? st.id : ""); if (!r) return false;
    ed.addObjects(r.objects, { enter: st ? st.id : "", select: r.tops });
    ctx.toast((r.lost ? w.pasted_alone : w.pasted).replace("{n}", r.tops.length)); return true;
  }
  async function pasteNow() { let t = ""; try { t = await navigator.clipboard.readText(); } catch { /* not allowed: the last copy made here */ } if (!paste(t) && !paste(last)) ctx.toast(w.empty_clip, true); }
  const free = (e) => { const t = e.target.closest ? e.target : document.activeElement; return !t?.closest?.("input, select, textarea, [contenteditable]") && !t?.closest?.(".c3-dock") && !String(document.getSelection() || "") && box.hidden && ctx.allowed("duplicate"); };
  document.addEventListener("copy", (e) => { if (!free(e) || !ids().length) return; last = clipText(ed.scene, ids()); if (!last) return; e.clipboardData.setData("text/plain", last); e.preventDefault(); said(); });
  document.addEventListener("paste", (e) => { if (!free(e) || ed.drawing || ed.dragging) return; if (paste(e.clipboardData.getData("text/plain"))) e.preventDefault(); });

  // ---------- the language changed (i18n-live.js) ----------
  // The box open stays open in the new words: the search, the row it was on (palette) or the filter and the scroll
  // (the shortcut sheet) and the focus are kept; where it gives the focus back to on closing is kept too.
  ctx.onLang?.(() => {
    if (box.hidden) return;
    const inp = box.querySelector("input"), text = inp ? inp.value : "", act = document.activeElement, focus = act && box.contains(act) ? (act.dataset.pal ? `[data-pal="${act.dataset.pal}"]` : act.matches("input") ? "input" : act.classList.contains("c3-palcols") ? ".c3-palcols" : "") : "";
    if (box.classList.contains("c3-palsheet")) {
      const top = box.querySelector(".c3-palcols")?.scrollTop || 0;
      sheet(); const i = box.querySelector("input"); i.value = text; if (text) filterSheet(text);
      box.querySelector(".c3-palcols").scrollTop = top;
    } else {
      const keep = at; list = commands();
      show(`<input type="search" role="combobox" aria-expanded="true" aria-controls="c3pallist" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${esc(w.ph)}" aria-label="${esc(w.title)}"><div id="c3pallist" role="listbox" aria-label="${esc(w.title)}"></div><p class="c3-palfoot"><span>${esc(w.foot)} <kbd>${mac ? "⌘K" : "Ctrl+K"}</kbd></span><span>${esc(w.foot_keys)}</span></p>`, w.title);
      box.querySelector("input").value = text; at = keep; draw();
    }
    if (focus) box.querySelector(focus)?.focus({ preventScroll: true });
    else if (act && !box.contains(act)) act.focus?.({ preventScroll: true });
    // (after the modules: the panels' names it lists are theirs, put in again at ORDER.panel)
  }, { order: I.ORDER.panel + 5 });

  ctx.palette = { open: palette, sheet }; ctx.keyLabel = (k) => keyLabel(k);
  ctx.keys.push((e, inField) => {
    const mod = (e.metaKey || e.ctrlKey) && !e.altKey, k = e.key.toLowerCase();
    if (mod && !e.shiftKey && k === "k") { if (box.hidden) palette(); else close(); return true; }
    if (inField || !box.hidden) return false;
    if (e.key === "?" && !mod) { sheet(); return true; }
    if (!mod || e.shiftKey || ed.drawing || ed.dragging) return false;
    if (e.target.closest?.(".c3-dock")) return false;
    if (k === "a") { all(); return true; }
    if (k === "g" && ctx.allowed("assembly")) { root.querySelector('.c3-tools [data-act="assembly"]')?.click(); return true; }
    return false;
  });
}
