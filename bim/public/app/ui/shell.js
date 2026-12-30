// The shell around the drawing (tasarim.md §2–§3): the works (Model · Notes and dimensions · Sheets and schedules),
// the left rail of the work's tools with their digit keys and "All", the bottom bar on a phone, the menus kept in the
// page (File under the project name, Help, ＋ View, the view chip's box), the "All tools" sheet, the command search,
// the start card, the tour, the toast.
//   installShell(ctx) once, with ctx = {tools, useTool(id), offered() -> Set of tool ids, drawAs(), render()};
//   renderShell() after every render; openPop(id) / closePops(); setWork(w); openAll(); openPalette(); openCard();
//   startTour(); toast(text); railItems() (the rail as {id, tool | cmd, key}); setPanel(tab | true | false | "toggle").
// For the parts that plug in (the selection bar, the inspector, the sheets):
//   onRender(fn(what)): called on every render, after the tool's options are drawn and before the slot is settled
//     and the drawing is framed (the panel is drawn after); onKey(fn(event) -> true when it used the key): keys not taken by a dialog, a field, the menus or a
//     tool that is drawing, before the digits; updateSlot(): shows the tool's options while a tool is on, else #selbar
//     when it has children and data-on="1" (call it after filling #selbar outside a render).
// The menus and boxes are in index.html with data-opener="<the button that opens them>" (the browser checks open a
// closed menu through it before they click inside).
import { h, $, $$ } from "./dom.js";
import { S } from "./state.js";
import { t, lang } from "../i18n.js";
import { withTerm } from "../terms.js";
import { TOOLS } from "../tools.js";
import { GROUPS, RAIL, register, byId, commands, search, labelOf, text, run } from "./commands.js";

let C = null;
export const CARD = "compu-bim:card";
// the terms and privacy page in the tool's language
export const termsHref = () => (lang() === "en" ? "/sartlar/en/" : "/sartlar/");
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const app = () => $("#app");
export const narrow = () => innerWidth <= 1100;
export const phone = () => innerWidth <= 620;

// ---- the menus and boxes
const OPENERS = new Map();   // pop id -> the button that opened it
export function openPop(id, anchor = $(`[data-pop="${id}"]`), { fill } = {}) {
  const pop = $("#" + id); if (!pop) return;
  closePops(id);
  if (fill) fill(pop);
  pop.hidden = false;
  hideToast();
  OPENERS.set(id, anchor);
  if (anchor) anchor.setAttribute("aria-expanded", "true");
  place(pop, anchor);
  const first = pop.querySelector("button:not(:disabled), select, input");
  if (first && pop.classList.contains("pmenu")) first.focus({ preventScroll: true });
}
function place(pop, anchor) {
  if (phone()) { pop.style.left = pop.style.top = ""; return; }
  const r = anchor ? anchor.getBoundingClientRect() : { left: 8, right: 8, bottom: 50, top: 50 }, w = pop.offsetWidth, hgt = pop.offsetHeight;
  let x = r.left, y = r.bottom + 4;
  if (x + w > innerWidth - 8) x = Math.max(8, Math.min(r.right - w, innerWidth - w - 8));
  if (y + hgt > innerHeight - 8) y = Math.max(8, r.top - hgt - 4);
  pop.style.left = Math.round(x) + "px"; pop.style.top = Math.round(y) + "px";
}
export function closePops(except, { focus = false } = {}) {
  for (const pop of $$(".pop")) {
    if (pop.id === except || pop.hidden) continue;
    const had = pop.contains(document.activeElement);
    pop.hidden = true;
    const a = OPENERS.get(pop.id); if (a) a.setAttribute("aria-expanded", "false");
    // (focus that was in the menu goes back to the button that opened it; Esc asks for it even from outside)
    if (a && a.isConnected && (had || focus)) a.focus({ preventScroll: true });
  }
}
// the arrow keys in a menu: up and down move through its items, Home and End to the first and the last
function menuKeys(e) {
  const pop = e.target.closest && e.target.closest(".pop.pmenu"); if (!pop) return;
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  const items = [...pop.querySelectorAll("button.mi:not(:disabled), a.mi, .mi button:not(:disabled), .mi select, .mi input")].filter(x => x.getClientRects().length);
  if (!items.length) return;
  e.preventDefault(); e.stopPropagation();
  const i = items.indexOf(document.activeElement), n = items.length;
  const j = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n;
  items[j].focus({ preventScroll: true });
}
export const anyPop = () => $$(".pop").some(p => !p.hidden);
function togglePop(id, anchor, opts) { const pop = $("#" + id); if (pop && !pop.hidden) closePops(); else openPop(id, anchor, opts); }

// ---- the works
export function setWork(w, { follow = true } = {}) {
  if (!RAIL[w] || S.work === w) { renderShell(); return; }
  S.work = w;
  if (follow) C.followWork(w);
  if (!railTools().includes(S.tool) && S.tool !== "select" && !TOOLS[S.tool]?.sel) C.tools.setTool("select");
  C.render("tool");
}
const railTools = () => RAIL[S.work].filter(x => !x.startsWith("cmd:"));

// ---- the rail: the work's tools in the order of their digits; in a ceiling plan the ceiling tools in place of the
// floor and the roof; a tool the view does not offer is greyed (its digit stays)
export function railItems() {
  const drawAs = C.drawAs();
  let ids = RAIL[S.work].slice();
  if (S.work === "model" && drawAs === "ceiling") ids = ids.map(x => (x === "floor" ? "ceiling" : x === "roof" ? "grid" : x));
  return ids.map((x, i) => {
    const cmd = x.startsWith("cmd:") ? byId(x.slice(4)) : null;
    const pdf = cmd && cmd.id === "file.sheetPdf";
    return { id: x, tool: cmd ? null : x, cmd, key: pdf ? "Ctrl P" : String(i + 1), pri: pdf };
  });
}
function railButton(r, { small = true } = {}) {
  const off = r.tool ? !C.offered().has(r.tool) : r.cmd && r.cmd.enabled ? !r.cmd.enabled() : false;
  const name = r.tool ? t("tool." + r.tool) : r.cmd.rail ? t(r.cmd.rail) : labelOf(r.cmd), desc = r.tool ? t("tip." + r.tool) : text(r.cmd.desc);
  const attrs = { type: "button", class: "t" + (r.pri ? " pri" : ""), disabled: off, title: withTerm(`${name} (${r.key}): ${desc}`, r.tool ? "tool." + r.tool : r.cmd.rail || r.cmd.label), "aria-keyshortcuts": r.key.length === 1 ? r.key : null };
  if (r.tool) Object.assign(attrs, { "data-tool": r.tool, "aria-pressed": String(S.tool === r.tool), onclick: () => C.useTool(r.tool) });
  else Object.assign(attrs, { "data-cmd": r.cmd.id, onclick: () => run(r.cmd) });
  const lw = Math.max(...String(name).split(/[\s/-]+/).map(w => w.length)) > 8;   // (a long word: a size smaller, never cut)
  return h("button", attrs, h("span", { class: "nm" + (lw ? " lw" : "") }, name), small ? h("small", {}, r.key.length === 1 ? r.key : "") : null);
}
function renderRail() {
  const it = railItems(), all = (cls) => h("button", { type: "button", class: "t " + cls, "data-act": "all", title: t("shell.all.title"), "aria-keyshortcuts": "0", onclick: () => openAll() }, t("shell.all") + " ▸", h("small", {}, "0"));
  $("#tools").replaceChildren(railButton(it[0]), h("hr"), ...it.slice(1).map(r => railButton(r)), h("hr"), all("all"));
  const few = it.filter(r => !r.pri).slice(0, 4), pdf = it.find(r => r.pri);
  $("#bottom").replaceChildren(...few.map(r => railButton(r, { small: false })), ...(pdf ? [railButton(pdf, { small: false })] : []),
    h("button", { type: "button", class: "t", "data-act": "all-phone", onclick: () => openAll() }, t("shell.all")));
}

// ---- where a command lives, in words
export function whereOf(c) {
  if (c.tool) {
    for (const w of ["model", "not", "pafta"]) if (RAIL[w].includes(c.tool)) return t("shell.where.rail", { work: t("shell.work." + w + ".full") });
    return t("shell.where.all", { group: t("shell.g." + c.group) });
  }
  for (const w of ["pafta"]) if (RAIL[w].includes("cmd:" + c.id)) return t("shell.where.rail", { work: t("shell.work.pafta.full") });
  return c.where ? text(c.where) : t("shell.where.all", { group: t("shell.g." + c.group) });
}

// ---- All tools: every command, grouped, described; the work's own group first
export function openAll() {
  closePops(); closePalette();
  const sheet = $("#allsheet"), q = h("input", { type: "text", "data-key": "all-filter", placeholder: t("shell.all.filter"), oninput: () => fillAll(grid, q.value) });
  const grid = h("div", { class: "grid" });
  sheet.replaceChildren(h("header", {}, h("h2", {}, t("shell.all.head")), q, h("button", { type: "button", class: "x", "data-act": "all-close", "aria-label": t("ui.close"), onclick: closeAll }, "×")), grid);
  fillAll(grid, "");
  sheet.hidden = false; $("#scrim").hidden = false; hideToast();
  setTimeout(() => { if (!phone()) q.focus({ preventScroll: true }); });
}
export const closeAll = () => { $("#allsheet").hidden = true; $("#scrim").hidden = true; };
function fillAll(grid, filter) {
  const list = filter ? search(filter, { limit: 200 }).filter(c => !c.dynamic) : commands();
  const first = S.work === "not" ? "not" : S.work === "pafta" ? "sheet" : "model";
  const order = [first, ...GROUPS.filter(g => g !== first)];
  grid.replaceChildren(...order.map(g => {
    const cs = list.filter(c => c.group === g && !c.hiddenInAll); if (!cs.length) return null;
    return h("section", { class: "grp", "data-group": g }, h("h3", {}, t("shell.g." + g), h("small", {}, t("shell.g." + g + ".sub"))), cs.map(c => allButton(c)));
  }).filter(Boolean));
}
function allButton(c) {
  const off = c.tool ? !C.offered().has(c.tool) : c.enabled ? !c.enabled() : false;
  const attrs = { type: "button", class: (c.adv ? "adv" : "") + (c.tool && S.tool === c.tool ? " on" : ""), disabled: off, title: withTerm(whereOf(c), c.label), onclick: () => { closeAll(); run(c); } };
  if (c.tool) attrs["data-tool"] = c.tool; else attrs["data-cmd"] = c.id;
  const was = c.former ? t(c.former) : "", d = [text(c.desc), was && was !== labelOf(c) ? t("shell.formerly", { name: was }) : ""].filter(Boolean).join(" · ");
  return h("button", attrs, h("span", {}, h("span", { class: "nm" }, labelOf(c)), d ? h("small", {}, d) : null), c.adv ? h("em", {}, t("shell.adv")) : null, c.key ? h("kbd", {}, c.key) : null);
}

// ---- the command search
let palIndex = 0, palList = [];
export function openPalette(q = "") {
  closePops(); closeAll();
  const pal = $("#palette"), input = $("#palette-q");
  input.placeholder = t("shell.search.ph"); input.value = q;
  pal.hidden = false; fillPalette(); input.focus();
}
export const closePalette = () => { $("#palette").hidden = true; };
export const paletteOpen = () => !$("#palette").hidden;
function fillPalette() {
  palList = search($("#palette-q").value); palIndex = 0;
  const ul = $("#palette-list");
  if (!palList.length) { ul.replaceChildren(h("li", { class: "empty" }, t("shell.search.none"))); return; }
  ul.replaceChildren(...palList.map((c, i) => {
    const off = c.tool ? !C.offered().has(c.tool) : c.enabled ? !c.enabled() : false, d = text(c.desc);
    return h("li", { role: "option", class: (i === palIndex ? "act" : "") + (off ? " off" : ""), "data-cmd": c.id, onclick: () => runPal(i), onmousemove: () => markPal(i) },
      h("span", {}, labelOf(c), h("small", {}, whereOf(c) + (d ? " · " + d : ""))), c.key ? h("kbd", {}, c.key) : null);
  }));
}
function markPal(i) { palIndex = i; $$("#palette-list li").forEach((li, j) => li.classList.toggle("act", j === i)); }
function runPal(i) {
  const c = palList[i]; if (!c) return;
  const off = c.tool ? !C.offered().has(c.tool) : c.enabled ? !c.enabled() : false;
  if (off) { toast(c.tool ? t("shell.notHere", { tool: labelOf(c) }) : whereOf(c)); return; }
  closePalette(); run(c);
}

// ---- the start card: on the first visit, and from Help
export function openCard() {
  closePops();
  const card = $("#card"), go = (fn) => () => { closeCard(); fn(); };
  const way = (cls, act, title, sub, fn) => h("button", { type: "button", class: cls, "data-card": act, onclick: go(fn) }, h("b", {}, title), h("small", {}, sub));
  card.replaceChildren(
    h("h2", {}, t("shell.card.title"), h("button", { type: "button", class: "x", "data-act": "card-close", "aria-label": t("ui.close"), onclick: closeCard }, "×")),
    h("p", {}, t("shell.card.lead")),
    h("div", { class: "ways" },
      way("first", "lesson01", t("shell.card.l01"), t("shell.card.l01.sub"), () => run("help.lesson01")),
      way("", "sample", t("shell.help.sample"), t("shell.card.sample.sub"), () => run("help.sample")),
      way("", "blank", t("shell.card.blank"), t("shell.card.blank.sub"), () => run("help.blank")),
      way("", "levels", t("shell.card.levels"), t("shell.card.levels.sub"), () => run("file.levels"))),
    h("div", { class: "foot" }, h("span", {}, t("shell.card.first") + " ", h("button", { type: "button", class: "link", "data-act": "card-tour", onclick: go(startTour) }, t("shell.card.tour"))),
      h("span", {}, h("button", { type: "button", class: "link", onclick: go(() => run("help.keys")) }, t("shell.help.keys")), " · ", h("a", { href: "/licenses/" }, t("ui.licences")), " · ", h("a", { href: termsHref(), "data-terms": "" }, t("shell.terms")))));
  card.hidden = false;
  store.set(CARD, "seen");
  card.querySelector(".ways .first").focus({ preventScroll: true });
}
export const closeCard = () => { const card = $("#card"), had = card.contains(document.activeElement); card.hidden = true; store.set(CARD, "seen"); if (had) $("#plan-svg").focus({ preventScroll: true }); };
export const cardOpen = () => !$("#card").hidden;
export const firstVisit = () => !store.get(CARD);

// ---- the tour: one tip at a time beside the part it names
const TOUR = [["#tools", "rail"], ["#works", "works"], ["#view-tabs", "tabs"], ["#view-chip", "chip"], ["#pip-btn", "pip"], ["#panel", "panel"], ["#search-btn", "search"], ["#file-btn", "file"]];
let tourAt = -1;
export function startTour() { closePops(); closeAll(); closePalette(); tourAt = -1; tourStep(1); }
export const tourOpen = () => !$("#tour").hidden;
export function endTour() { $$(".tour-on").forEach(n => n.classList.remove("tour-on")); $("#tour").hidden = true; tourAt = -1; }
function tourStep(d) {
  $$(".tour-on").forEach(n => n.classList.remove("tour-on"));
  let i = tourAt + d;
  while (i < TOUR.length && !visible($(TOUR[i][0]))) i++;
  if (i >= TOUR.length) { endTour(); return; }
  tourAt = i;
  const [sel, k] = TOUR[i], el = $(sel), tip = $("#tour"), last = !TOUR.slice(i + 1).some(([s]) => visible($(s)));
  el.classList.add("tour-on");
  tip.replaceChildren(h("b", {}, t("shell.tour." + k)), h("p", {}, t("shell.tour." + k + ".t")),
    h("div", { class: "acts" }, h("span", {}, t("shell.tour.of", { i: i + 1, n: TOUR.length })),
      last ? null : h("button", { type: "button", "data-act": "tour-skip", onclick: endTour }, t("shell.tour.skip")),
      h("button", { type: "button", class: "next", "data-act": "tour-next", onclick: () => tourStep(1) }, t(last ? "shell.tour.done" : "shell.tour.next"))));
  tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight;
  let x = r.right + 10, y = r.top;
  if (x + w > innerWidth - 8) { x = Math.min(Math.max(8, r.left), innerWidth - w - 8); y = r.bottom + 10; }
  if (y + hh > innerHeight - 8) y = Math.max(8, r.top - hh - 10);
  tip.style.left = Math.round(x) + "px"; tip.style.top = Math.round(Math.max(8, y)) + "px";
  tip.querySelector(".next").focus({ preventScroll: true });
}
const visible = (el) => !!(el && el.getClientRects().length);

// ---- the toast: a short word that goes by itself
let toastTimer = null;
export function toast(msg, ms = 3200) {
  const el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}
// (a menu, the panel or All tools opening over the toast's place hides it: it never covers what was asked for)
export function hideToast() { clearTimeout(toastTimer); const el = $("#toast"); if (el) el.hidden = true; }

// ---- the right panel: Properties | Project; under 1100 px a drawer (closed until asked for)
export function setPanel(what, { open = true } = {}) {
  const a = app();
  if (what === "props" || what === "tree") {
    for (const b of $$("[data-ptab]")) b.setAttribute("aria-selected", String(b.dataset.ptab === what));
    $("#props").hidden = what !== "props"; $("#tree").hidden = what !== "tree";
    if (!open) return;
    what = true;
  }
  const show = what === "toggle" ? (narrow() ? !a.classList.contains("panel-on") : a.classList.contains("panel-hide")) : !!what;
  a.classList.toggle("panel-on", show && narrow());
  a.classList.toggle("panel-hide", !show);
  $("#panel-btn").setAttribute("aria-pressed", String(show));
  if (show && phone()) hideToast();
  wasNarrow = narrow();
}
// crossing 1100 px: the wide window shows the panel, the narrow one closes its drawer (review P3 of the regression)
let wasNarrow = null;
function panelOnResize() { if (wasNarrow === null || narrow() === wasNarrow) return; setPanel(!narrow()); }

// ---- the hooks for the parts that plug in, and the slot under the drawing
export const renderHooks = [], keyHooks = [];
export const onRender = (fn) => { renderHooks.push(fn); };
export const onKey = (fn) => { keyHooks.push(fn); };
export function updateSlot() {
  const opts = $("#tool-options"), bar = $("#selbar"), tool = S.tool !== "select" && opts.childElementCount > 0;
  opts.hidden = !tool;
  const sel = !tool && bar.childElementCount > 0 && bar.dataset.on === "1";
  bar.hidden = !sel;
  app().classList.toggle("slot-on", tool || sel);
  if (tool) foldBar(opts); else if (sel) foldBar(bar);
}
// A bar under the drawing that does not fit folds its [data-fold] items, the lowest number first, until it fits
// (measured, so it holds in every language and width); a folded item is shown in the bar's "More" menu instead:
// the menu's [data-fold-for="<the item's data-fold-id>"] (the selection bar), or the item itself moved into the menu's
// .fold-zone (the tool's options). The More button ([data-fold-more]) shows only while it has something to show.
export function foldBar(bar) {
  if (bar.hidden || !bar.childElementCount) return;
  const items = [...bar.querySelectorAll(":scope > [data-fold]")].sort((a, b) => a.dataset.fold - b.dataset.fold);
  const more = bar.querySelector(":scope > [data-fold-more]"), menu = more && $("#" + more.dataset.pop), zone = menu && menu.querySelector(".fold-zone");
  const fits = () => bar.scrollWidth <= bar.clientWidth + 1;
  [...bar.children].forEach((c, i) => { if (c._ord == null) c._ord = i; });
  // (the items a fold before moved into the menu come back to their places first)
  if (zone) for (const el of [...zone.children]) { bar.insertBefore(el, [...bar.children].find(c => c._ord > el._ord) || null); items.push(el); }
  items.sort((a, b) => a.dataset.fold - b.dataset.fold);
  for (const el of items) el.classList.remove("folded");
  if (menu) for (const m of menu.querySelectorAll("[data-fold-for]")) m.hidden = true;
  const folded = [];
  if (more) more.hidden = !more.hasAttribute("data-keep");
  for (const el of items) {
    if (fits()) break;
    if (more && more.hidden) { more.hidden = false; if (fits()) break; }
    el.classList.add("folded"); folded.push(el);
  }
  if (!menu) return;
  // (in the menu in the bar's own order; a name is only hidden: the menu's items say what they are)
  for (const el of folded.sort((a, b) => a._ord - b._ord)) {
    const id = el.dataset.foldId, twin = id && menu.querySelector(`[data-fold-for="${id}"]`);
    if (twin) twin.hidden = false;
    else if (zone && !el.classList.contains("nm")) { el.classList.remove("folded"); zone.append(el); }
  }
  const shown = zone ? zone.childElementCount : folded.length;
  for (const hr of menu.querySelectorAll("hr.fold-hr")) hr.hidden = !shown;
  if (more) more.hidden = !(more.hasAttribute("data-keep") || folded.some(el => !el.classList.contains("nm")));
}

// ---- once
export function installShell(ctx) {
  C = ctx;
  // menus: open from their buttons; a click outside (or Esc) closes them; a menu item closes its menu
  for (const b of $$("[data-pop]")) b.addEventListener("click", () => togglePop(b.dataset.pop, b, { fill: b.dataset.pop === "menu-views" ? C.fillViewsMenu : null }));
  for (const item of $$(".pmenu [data-cmd]")) item.addEventListener("click", (e) => { if (item.tagName === "A") { closePops(); return; } e.preventDefault(); closePops(); run(item.dataset.cmd); });
  document.addEventListener("pointerdown", (e) => {
    const inPop = e.target.closest && e.target.closest(".pop, [data-pop]");
    if (!inPop) closePops();
    if (!$("#allsheet").hidden && !e.target.closest(".sheet, [data-act^='all']")) closeAll();
    if (paletteOpen() && !e.target.closest(".pal, #search-btn")) closePalette();
  }, true);
  addEventListener("resize", () => { for (const pop of $$(".pop")) if (!pop.hidden) place(pop, OPENERS.get(pop.id)); panelOnResize(); });
  // (the bars under the drawing fold again when the drawing changes width: the window, the panel, the 3D window)
  if (typeof ResizeObserver !== "undefined") { let w = 0; new ResizeObserver(([en]) => { const nw = Math.round(en.contentRect.width); if (nw !== w) { w = nw; updateSlot(); } }).observe($("#canvas")); }
  document.addEventListener("keydown", menuKeys, true);
  $("#scrim").addEventListener("pointerdown", () => closeAll());
  // (a button in the view chip's box does its work and closes the box; its fields and the temporary menu keep it open)
  $("#pop-view").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.closest(".menu-list") && !b.closest(".seg")) setTimeout(() => closePops()); });
  for (const b of $$("[data-work]")) b.addEventListener("click", () => setWork(b.dataset.work));
  $("#search-btn").addEventListener("click", () => (paletteOpen() ? closePalette() : openPalette()));
  const input = $("#palette-q");
  input.addEventListener("input", fillPalette);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); markPal((palIndex + (e.key === "ArrowDown" ? 1 : -1) + palList.length) % Math.max(1, palList.length)); $("#palette-list .act")?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter") { e.preventDefault(); runPal(palIndex); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePalette(); }
  });
  for (const b of $$("[data-ptab]")) b.addEventListener("click", () => setPanel(b.dataset.ptab));
  $("#panel-btn").addEventListener("click", () => setPanel("toggle"));
  $("#panel-close").addEventListener("click", () => setPanel(false));
  if (narrow()) setPanel(false); else wasNarrow = false;
  if (/Mac|iPhone|iPad/.test(navigator.platform)) for (const k of $$("kbd")) k.textContent = k.textContent.replace("Ctrl", "⌘");
}
// after every render: the works, the rail, the bottom bar
export function renderShell() {
  for (const b of $$("[data-work]")) { b.setAttribute("aria-selected", String(b.dataset.work === S.work)); b.title = t("shell.work." + b.dataset.work + ".tip"); }
  renderRail();
}
export { register };
