// 3d.compu.tr: the clipboard and the right-click menu of the full tool.
//   Cmd/Ctrl+C takes the selection into a clipboard of the page (and as text onto the system's, which palette.js pastes in
//   another tab when nothing was copied here); Cmd/Ctrl+V puts it
//   into the storey the reader is in, at the same XY and as high over its floor as it stood over its own (the ArchiCAD
//   habit), Shift+Cmd/Ctrl+V at the pointer; Cmd/Ctrl+X cuts. In a text field, or with text selected on the page, the keys
//   stay the browser's.
//   A right click (or the Menu key, Shift+F10) opens a menu: on a thing Kopyala, Yapıştır, Çoğalt, Başka kata kopyala ▸,
//   Başka kata taşı ▸, Gizle, Sil, Özellikler; on empty space Yapıştır, Hepsini sığdır, Kata geç ▸. Arrow keys, Enter and
//   Esc work in it. Never in a lesson (nor in /embed/, where the feature modules do not load).
//   say(ctx, text, {tone, action}) -> a toast in the words of the shell: with its action when the shell can show one
import { clipText, keyLabel } from "./palette.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place: an open menu is built again where it stands (its submenu and the
// focus kept), its toasts and commands follow (docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    menu: "Nesne menüsü", copy: "Kopyala", paste: "Yapıştır", paste_here: "Buraya yapıştır", cut: "Kes", dup: "Çoğalt", copy_to: "Başka kata kopyala", move_to: "Başka kata taşı",
    hide: "Gizle", del: "Sil", props: "Özellikler", fit: "Hepsini sığdır", go: "Kata geç", here: "(buradasınız)",
    copied: "Panoya alındı: {n}. Bir kata geçip Ctrl+V ile yapıştırın.", cutd: "Kesildi: {n}. Bir kata geçip Ctrl+V ile yapıştırın.", pasted: "Yapıştırıldı: {n}{s}.", into: " → {s}", nothing: "Panoda bir şey yok: önce bir şey seçip Ctrl+C.",
    things: "{n} nesne", undo: "Geri al", group: "Düzen", cmd_copy: "Seçileni panoya kopyala", cmd_cut: "Seçileni kes", cmd_paste: "Panodakini bu kata yapıştır", cmd_paste_at: "Panodakini imlecin yerine yapıştır",
    cmd_copy_to: "Seçileni {s} katına kopyala", cmd_move_to: "Seçileni {s} katına taşı", cmd_menu: "Nesne menüsünü aç",
  },
  en: {
    menu: "Object menu", copy: "Copy", paste: "Paste", paste_here: "Paste here", cut: "Cut", dup: "Duplicate", copy_to: "Copy to storey", move_to: "Move to storey",
    hide: "Hide", del: "Delete", props: "Properties", fit: "Fit all", go: "Go to storey", here: "(you are here)",
    copied: "On the clipboard: {n}. Go to a storey and press Ctrl+V.", cutd: "Cut: {n}. Go to a storey and press Ctrl+V.", pasted: "Pasted: {n}{s}.", into: " → {s}", nothing: "The clipboard is empty: select something and press Ctrl+C first.",
    things: "{n} objects", undo: "Undo", group: "Edit", cmd_copy: "Copy the selection to the clipboard", cmd_cut: "Cut the selection", cmd_paste: "Paste into this storey", cmd_paste_at: "Paste at the pointer",
    cmd_copy_to: "Copy the selection to {s}", cmd_move_to: "Move the selection to {s}", cmd_menu: "Open the object menu",
  },
};
// a toast with a tone and an action when the shell knows them (toast(text, {tone, action})); else the old toast(text, bad)
export function say(ctx, text, o = {}) {
  if (!ctx || !ctx.toast) return;
  if (/tone/.test(String(ctx.toast))) ctx.toast(text, o);
  else ctx.toast(text, o.tone === "bad");
}
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");

export function mount(ctx) {
  const { ed, esc, root } = ctx, w = I.live(WORDS), view = ed.canvas;
  if (ctx.opts?.embed) return;
  const mod = isMac ? "⌘" : "Ctrl+";
  let board = null, menu = null, at = null;
  const off = () => ctx.lesson;
  const obj = (id) => ed.scene.objects.find(o => o.id === id);
  const storeys = () => ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (b.elevation || 0) - (a.elevation || 0));
  const here = () => { const o = obj(ed.inside); if (!o) return null; if (o.kind === "storey") return o; let p = o; for (let g = 0; p && p.kind !== "storey" && g < 100; g++) p = obj(p.parent); return p || null; };
  const some = () => ed.selection.length > 0;
  const count = (n) => (n === 1 ? (obj(ed.selection[0]?.id)?.name || w.things.replace("{n}", 1)) : w.things.replace("{n}", n));
  const undoAction = { label: () => w.undo, run: () => ed.undo() };

  function copy(cut) {
    if (!some() || (cut && !ctx.allowed("delete"))) return false;
    const c = ed.clip(ed.selection.map(x => x.id)); if (!c) return false;
    board = c;
    // the same things as text on the system clipboard too (palette.js reads it back in another tab); the key itself is ours
    try { const t = clipText(ed.scene, ed.selection.map(x => x.id)); if (t) navigator.clipboard?.writeText(t).catch(() => {}); } catch { /* no clipboard: the page keeps it */ }
    const n = c.tops.length, name = n === 1 ? obj(c.tops[0])?.name || "" : w.things.replace("{n}", n);
    if (cut) ed.deleteSelection();
    say(ctx, () => (cut ? w.cutd : w.copied).replace("{n}", () => (n === 1 ? name : w.things.replace("{n}", n))).replace("Ctrl+V", () => keyLabel("Ctrl+V")), { tone: "ok" });
    return true;
  }
  function paste(atPointer) {
    if (!board) { say(ctx, () => w.nothing, { tone: "warn" }); return true; }
    const r = ed.paste(board, { at: atPointer && at ? ed.floorAt(at.x, at.y) : null });
    if (r && r.n) { const st = here(), what = count(r.n), one = r.n === 1; say(ctx, () => w.pasted.replace("{n}", () => (one ? what : w.things.replace("{n}", r.n))).replace("{s}", () => (st ? w.into.replace("{s}", st.name) : "")), { tone: "ok", action: undoAction }); }
    return true;
  }
  function toStorey(id, move) {
    if (!ed.copyToStorey || !some()) return;
    const st = obj(id), r = ed.copyToStorey(ed.selection.map(x => x.id), id, { move });
    // (the editor's own sentence is said in the words of the moment; the rest follows a change of the language)
    if (r && r.n) { const what = count(r.n), one = r.n === 1, said = ed.copyToStorey.said && !move ? ed.copyToStorey.said : ""; say(ctx, said || (() => w.pasted.replace("{n}", () => (one ? what : w.things.replace("{n}", r.n))).replace("{s}", () => w.into.replace("{s}", st.name))), { tone: "ok", action: undoAction }); }
    else if (typeof r === "string") say(ctx, () => ctx.s[r] || r, { tone: "warn" });
  }
  function showProps() {
    if (root.classList.contains("c3-nopanel")) { root.classList.remove("c3-nopanel"); ed.resize(); }
    if (root.clientWidth <= 620) root.querySelector('.c3-narrow [data-sheet="props"]')?.click();
    const box = root.querySelector(".c3-props"); box?.scrollIntoView?.({ block: "nearest" });
    box?.querySelector("input, select, button")?.focus({ preventScroll: true });
  }

  // ---------- the menu ----------
  function items(onThing) {
    const sts = storeys(), cur = here(), list = [];
    const subOf = (f) => sts.map(st => ({ label: st.name + (cur && st.id === cur.id ? " " + w.here : ""), run: () => f(st.id), off: !!(cur && st.id === cur.id && f !== goTo) }));
    const goTo = (id) => { ed.enter(id); };
    if (onThing) {
      list.push({ label: w.copy, key: mod + "C", run: () => copy(false) });
      if (ctx.allowed("delete")) list.push({ label: w.cut, key: mod + "X", run: () => copy(true) });
      list.push({ label: w.paste, key: mod + "V", run: () => paste(false), off: !board });
      if (ctx.allowed("duplicate")) list.push({ label: w.dup, key: "D", run: () => ed.duplicate() });
      if (sts.length > 1 && ed.copyToStorey) { list.push({ label: w.copy_to, sub: subOf((id) => toStorey(id, false)) }); list.push({ label: w.move_to, sub: subOf((id) => toStorey(id, true)) }); }
      list.push("-");
      list.push({ label: w.hide, key: "H", run: () => ed.setHiddenMany(ed.selection.map(x => x.id), true) });
      if (ctx.allowed("delete")) list.push({ label: w.del, key: isMac ? "⌫" : "Del", run: () => ed.deleteSelection(), bad: true });
      list.push("-");
      list.push({ label: w.props, run: showProps });
    } else {
      list.push({ label: w.paste_here, key: "⇧" + mod + "V", run: () => paste(true), off: !board });
      list.push({ label: w.fit, key: "F", run: () => ed.frameNext() });
      if (sts.length) list.push({ label: w.go, sub: sts.map(st => ({ label: st.name + (cur && st.id === cur.id ? " " + w.here : ""), run: () => goTo(st.id) })) });
    }
    return list;
  }
  function close(back) {
    if (!menu) return;
    // (with its submenus: they hang in the page of their own)
    for (const m of root.querySelectorAll(".c3-ctx")) m.remove();
    menu = null;
    document.removeEventListener("pointerdown", outside, true);
    if (back) view.focus({ preventScroll: true });
  }
  const outside = (e) => { if (menu && !e.target.closest?.(".c3-ctx")) close(false); };
  // the language changed with the menu open: built again where it stood, about the same things, its submenu open
  // again and the focus on the same line
  let menuAt = null;
  function relabel() {
    if (!menu || !menuAt) return;
    const a = document.activeElement, inSub = a && a.closest?.(".c3-ctx") && a.closest(".c3-ctx") !== menu, fi = a && a.closest?.(".c3-ctx") ? a.dataset.i : null;
    const ex = menu.querySelector('[aria-expanded="true"]')?.dataset.i;
    for (const m of root.querySelectorAll(".c3-ctx")) m.remove();
    menu = build(items(menuAt.thing), menuAt.x, menuAt.y, null);
    let sub = null;
    if (ex != null) { const b = menu.querySelector(`[data-i="${ex}"]`); if (b) { menu.openSub(b, false); sub = [...root.querySelectorAll(".c3-ctx")].find(m => m !== menu) || null; } }
    const there = inSub ? sub : menu, f = fi != null && there ? there.querySelector(`[data-i="${fi}"]:not([disabled])`) : null;
    (f || menu.querySelector("button:not([disabled])"))?.focus({ preventScroll: true });
  }
  ctx.onLang(relabel, { order: I.ORDER.panel });
  function build(list, x, y, parent) {
    const m = document.createElement("div"); m.className = "c3-ctx"; m.setAttribute("role", "menu"); m.setAttribute("aria-label", w.menu); m.tabIndex = -1;
    m.innerHTML = list.map((it, i) => it === "-" ? `<hr role="separator">` : `<button type="button" role="menuitem" data-i="${i}"${it.off ? " disabled aria-disabled=\"true\"" : ""}${it.sub ? ` aria-haspopup="menu" aria-expanded="false"` : ""} class="${it.bad ? "bad" : ""}"><span>${esc(it.label)}</span>${it.sub ? "<kbd>▸</kbd>" : it.key ? `<kbd>${esc(it.key)}</kbd>` : ""}</button>`).join("");
    root.append(m);
    const rr = root.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x - rr.left, rr.width - m.offsetWidth - 4)) + "px";
    m.style.top = Math.max(4, Math.min(y - rr.top, rr.height - m.offsetHeight - 4)) + "px";
    m.openSub = (b, focus) => openSub(b, focus);
    const btns = () => [...m.querySelectorAll("button:not([disabled])")];
    let sub = null;
    const closeSub = () => { if (sub) { sub.remove(); sub = null; m.querySelector('[aria-expanded="true"]')?.setAttribute("aria-expanded", "false"); } };
    const openSub = (b, focus) => {
      closeSub(); const it = list[b.dataset.i]; if (!it || !it.sub) return;
      const r = b.getBoundingClientRect(); b.setAttribute("aria-expanded", "true");
      sub = build(it.sub, r.right - 2, r.top - 5, m);
      if (r.right + sub.offsetWidth > rr.right) sub.style.left = Math.max(4, r.left - rr.left - sub.offsetWidth + 2) + "px";
      if (focus) sub.querySelector("button:not([disabled])")?.focus({ preventScroll: true });
    };
    m.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]"); if (!b || b.disabled) return;
      const it = list[b.dataset.i];
      if (it.sub) { openSub(b, !e.detail); return; }
      close(true); it.run();
    });
    m.addEventListener("pointerover", (e) => { const b = e.target.closest("button[data-i]"); if (!b) return; if (list[b.dataset.i]?.sub) { if (b.getAttribute("aria-expanded") !== "true") openSub(b, false); } else if (sub && !sub.contains(b)) closeSub(); });
    m.addEventListener("keydown", (e) => {
      if (e.target.closest(".c3-ctx") !== m) return;
      const l = btns(), i = l.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length]?.focus({ preventScroll: true });
      else if (e.key === "Home") l[0]?.focus(); else if (e.key === "End") l.at(-1)?.focus();
      else if (e.key === "ArrowRight" && document.activeElement?.getAttribute("aria-haspopup")) openSub(document.activeElement, true);
      else if ((e.key === "ArrowLeft" || e.key === "Escape") && parent) { const p = parent.querySelector('[aria-expanded="true"]'); m.remove(); p?.setAttribute("aria-expanded", "false"); p?.focus({ preventScroll: true }); }
      else if (e.key === "Escape" || e.key === "Tab") close(true);
      else return;
      e.preventDefault(); e.stopPropagation();
    });
    return m;
  }
  function open(x, y, viaKey) {
    if (off()) return;
    close(false);
    // what is under the pointer is what the menu is about: picked first, unless it is in the selection already
    // (the ground and the plot are the empty space of a site: a right click there is about the view)
    let id = viaKey ? null : ed.pickAt(x, y); if (id && ["terrain", "parcel"].includes(obj(id)?.kind)) id = null;
    if (id && !ed.selection.some(s => s.id === id || ed.topOf(s.id)?.id === id)) ed.select([id]);
    else if (!id && !viaKey && ed.selection.length) ed.select([]);
    at = { x, y }; menuAt = { x, y, thing: some() };
    menu = build(items(menuAt.thing), x, y, null);
    document.addEventListener("pointerdown", outside, true);
    menu.querySelector("button:not([disabled])")?.focus({ preventScroll: true });
  }
  // a right click that does not pan: Chrome on a Mac sends contextmenu on the press, others on the release
  let rdown = null;
  view.addEventListener("pointerdown", (e) => { if (e.button === 2) rdown = { x: e.clientX, y: e.clientY }; }, true);
  view.addEventListener("pointermove", (e) => { at = { x: e.clientX, y: e.clientY }; });
  view.addEventListener("contextmenu", (e) => {
    e.preventDefault(); if (off() || ed.drawing || ed.dragging) return;
    const x = e.clientX, y = e.clientY;
    if (e.buttons & 2) {
      const up = (u) => { window.removeEventListener("pointerup", up, true); if (Math.hypot(u.clientX - x, u.clientY - y) <= 4) open(x, y); };
      window.addEventListener("pointerup", up, true);
    } else if (!rdown || Math.hypot(rdown.x - x, rdown.y - y) <= 4) open(x, y);
    rdown = null;
  });
  ed.on("select", () => { if (menu && !document.activeElement?.closest?.(".c3-ctx")) close(false); });
  ed.on("load", () => close(false));

  // ---------- keys and commands ----------
  const textChosen = () => { const s = window.getSelection?.(); return !!s && !s.isCollapsed && String(s).trim().length > 0; };
  ctx.keys.push((e, inField) => {
    if (off()) return false;
    if (menu && e.key === "Escape") { close(true); return true; }
    const cmd = (e.metaKey || e.ctrlKey) && !e.altKey, k = (e.key || "").toLowerCase();
    if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
      if (inField || e.target.closest?.(".c3-dock")) return false;
      const r = view.getBoundingClientRect(), p = at && at.x >= r.left && at.x <= r.right && at.y >= r.top && at.y <= r.bottom ? at : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      open(p.x, p.y, true); return true;
    }
    if (!cmd || inField || e.target.closest?.(".c3-dock, .c3-ctx") || ed.drawing || ed.dragging) return false;
    if (k === "c" && !e.shiftKey && some() && !textChosen()) return copy(false);
    if (k === "x" && !e.shiftKey && some() && !textChosen()) return copy(true);
    // nothing copied here yet: the browser's paste goes on, and palette.js takes things copied in another tab
    if (k === "v") return board ? paste(e.shiftKey) : false;
    return false;
  });
  ctx.commands.push(
    { id: "ctx_copy", get title() { return w.cmd_copy; }, get group() { return w.group; }, key: mod + "C", when: () => some() && !off(), run: () => copy(false) },
    { id: "ctx_cut", get title() { return w.cmd_cut; }, get group() { return w.group; }, key: mod + "X", when: () => some() && !off() && ctx.allowed("delete"), run: () => copy(true) },
    { id: "ctx_paste", get title() { return w.cmd_paste; }, get group() { return w.group; }, key: mod + "V", when: () => !!board && !off(), run: () => paste(false) },
    { id: "ctx_paste_at", get title() { return w.cmd_paste_at; }, get group() { return w.group; }, key: "⇧" + mod + "V", when: () => !!board && !off(), run: () => paste(true) },
    { id: "ctx_menu", get title() { return w.cmd_menu; }, get group() { return w.group; }, key: "Shift+F10", when: () => !off(), run: () => { const r = view.getBoundingClientRect(); open(r.left + r.width / 2, r.top + r.height / 2, true); } },
  );
  // one command per storey, to copy and to move the selection there
  const storeyCmds = [];
  function refreshStoreyCmds() {
    for (const c of storeyCmds.splice(0)) { const i = ctx.commands.indexOf(c); if (i >= 0) ctx.commands.splice(i, 1); }
    if (!ed.copyToStorey) return;
    for (const st of storeys()) for (const move of [false, true]) {
      const c = { id: (move ? "ctx_move_to_" : "ctx_copy_to_") + st.id, get title() { return (move ? w.cmd_move_to : w.cmd_copy_to).replace("{s}", () => st.name); }, get group() { return w.group; }, when: () => some() && !off() && here()?.id !== st.id, run: () => toStorey(st.id, move) };
      storeyCmds.push(c); ctx.commands.push(c);
    }
  }
  let names = "";
  const follow = () => { const n = storeys().map(s => s.id + s.name).join(); if (n !== names) { names = n; refreshStoreyCmds(); } };
  ed.on("change", follow); ed.on("load", follow); follow();
  ctx.clipboard = { copy: () => copy(false), cut: () => copy(true), paste, get has() { return !!board; }, open };
}
