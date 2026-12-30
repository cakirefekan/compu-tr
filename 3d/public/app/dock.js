// 3d.compu.tr: the docked panel between the tools and the view, and the route: the buttons in the top
// bar that open its panels in the order a project goes (Proje, Taşıyıcı, Denetim, Listeler, Pafta, İndir).
// One panel is open at a time; it stays open while the reader works in the view, which shrinks beside it.
//   dock.add({id, order, title, tip, mount(el), onOpen(), onClose()})   mount runs once, at the first opening
//   dock.has(id)      is that panel there? (a feature may be missing, or this is a frame, which has no route)
//   dock.open(id), dock.close(), dock.toggle(id), dock.current ("" when shut), dock.on(f(id))
//   dock.badge(id, "3", "bad" | "warn" | "ok" | "")   ("ok" with "✓": a step that is done)
//   dock.steps()      [{id, n, title, tip, badge, tone, open}] in their order: the narrow "Adımlar ▾" menu lists them;
//   dock.onSteps(f)   f() when a step is added or its badge changes
//   dock.retitle(id, {title, tip})   a panel's words put in again (the language changed: i18n-live.js); the shell's own
//                     name for it (names) still wins. dock.setCloseLabel(word): the panels' close button
// The route reads as numbered steps: 1 Proje › 2 Taşıyıcı › ...; names: a step's title and tip given by the shell
// (the word for a step whose module calls it otherwise: out is "Teslim"); a name may be a function () => {title, tip},
// read each time (the language now).
// Ids and orders: project 10, frame 30, audit 50, lists 60, sheets 70, out 80.
// Keys: opening puts the focus on the panel's heading; Escape inside shuts it and gives the focus back. A
// field or a list that has its own use for Escape or the arrows calls preventDefault and stopPropagation.
// While the focus is in the panel, keys that change the model (Delete, D, digits) do nothing (ui.js).
// In a lesson (class c3-lesson on the tool) the route and the panel are shut away and open() does nothing.
export function createDock(root, { resize, esc, closeLabel, names = {} }) {
  const route = root.querySelector(".c3-route"), box = root.querySelector(".c3-dock"), panels = new Map(), heard = [], stepsHeard = [];
  let current = "", opener = null, folded = false;   // folded: the class the dock put on root, or false
  const named = (id) => { const n = names[id]; return typeof n === "function" ? n() : n || null; };
  const button = (id) => route?.querySelector(`[data-dock="${id}"]`);
  const tell = () => heard.forEach(f => f(current));
  function add(p) {
    if (!route || panels.has(p.id)) return;
    if (named(p.id)) p = { ...p, ...named(p.id) };
    const el = document.createElement("div");
    el.className = "c3-dockpanel"; el.dataset.panel = p.id; el.hidden = true; el.setAttribute("role", "region"); el.setAttribute("aria-label", p.title);
    el.innerHTML = `<header><h2 tabindex="-1">${esc(p.title)}</h2><button type="button" class="c3-mini" data-dockclose aria-label="${esc(closeLabel)}" data-tipraw="${esc(closeLabel)}">✕</button></header><div class="c3-dockbody"></div>`;
    box.append(el); panels.set(p.id, { ...p, el, body: el.lastElementChild, mounted: false });
    const b = document.createElement("button");
    b.type = "button"; b.className = "c3-b"; b.dataset.dock = p.id; b.dataset.order = String(p.order || 0); b.dataset.tipraw = p.tip || p.title;
    b.setAttribute("aria-expanded", "false"); b.innerHTML = `<i class="c3-stepno" aria-hidden="true"></i><span>${esc(p.title)}</span><i class="c3-badge" hidden></i>`;
    route.insertBefore(b, [...route.children].find(x => Number(x.dataset.order) > (p.order || 0)) || null);
    // (numbered again: a module that comes late takes its place in the order)
    [...route.querySelectorAll("[data-dock]")].forEach((x, i) => { x.querySelector(".c3-stepno").textContent = String(i + 1); });
    stepsHeard.forEach(f => f());
  }
  function open(id) {
    const p = panels.get(id); if (!p || root.classList.contains("c3-lesson")) return;
    const head = p.el.querySelector("h2");
    if (current === id) { head.focus({ preventScroll: true }); return; }
    // (from one panel to the next, the way back is still where the first was opened from)
    if (current) shut(); else opener = document.activeElement;
    if (!p.mounted) { p.mounted = true; try { p.mount(p.body); } catch (e) { console.error("dock " + id, e); } }
    current = id; box.hidden = false; p.el.hidden = false; button(id).setAttribute("aria-expanded", "true");
    fold(true);
    head.focus({ preventScroll: true });
    p.onOpen?.(); resize(); tell();
  }
  function shut() { const p = panels.get(current); p.el.hidden = true; button(current).setAttribute("aria-expanded", "false"); current = ""; p.onClose?.(); }
  function close() {
    if (!current) return;
    const back = box.contains(document.activeElement);
    shut(); box.hidden = true; fold(false); resize();
    if (back && opener?.isConnected) opener.focus({ preventScroll: true });
    tell();
  }
  // Between 760 and 1200 px the view is too narrow for a panel on both sides: while the dock is open the tree folds
  // and the properties stay (a finding is fixed in them beside the panel that found it); under 900 px the whole
  // right panel folds. Both come back with the dock closed, unless the reader opened them again.
  function fold(on) {
    const w = root.clientWidth;
    if (on && w > 760 && w < 1200 && !root.classList.contains("c3-nopanel") && !root.classList.contains("c3-notree")) { folded = w < 900 ? "c3-nopanel" : "c3-notree"; root.classList.add(folded); }
    else if (!on && folded) { root.classList.remove(folded); folded = false; }
  }
  const toggle = (id) => (current === id ? close() : open(id));
  // its words again: the panel's heading and name, the route's button and its tooltip (its badge and number stay)
  function retitle(id, w = {}) {
    const p = panels.get(id); if (!p) return;
    Object.assign(p, w, named(id) || {});
    p.el.setAttribute("aria-label", p.title); p.el.querySelector("h2").textContent = p.title;
    const b = button(id); if (b) { b.dataset.tipraw = p.tip || p.title; b.querySelector("span").textContent = p.title; }
    stepsHeard.forEach(f => f());
  }
  function setCloseLabel(w) { closeLabel = w; box?.querySelectorAll("[data-dockclose]").forEach(b => { b.setAttribute("aria-label", w); b.dataset.tipraw = w; }); }
  function badge(id, text, tone = "") { const i = button(id)?.querySelector(".c3-badge"); if (i) { i.textContent = text || ""; i.hidden = !text; i.dataset.tone = tone; stepsHeard.forEach(f => f()); } }
  const steps = () => [...(route?.querySelectorAll("[data-dock]") || [])].map((b, i) => { const g = b.querySelector(".c3-badge"); return { id: b.dataset.dock, n: i + 1, title: b.querySelector("span").textContent, tip: b.dataset.tipraw || "", badge: g.hidden ? "" : g.textContent, tone: g.dataset.tone || "", open: b.dataset.dock === current }; });
  const onEscape = (e) => { if (e.key === "Escape" && !e.defaultPrevented && current) { close(); e.preventDefault(); e.stopPropagation(); } };
  route?.addEventListener("click", (e) => { const b = e.target.closest("[data-dock]"); if (b) toggle(b.dataset.dock); });
  route?.addEventListener("keydown", onEscape);
  box?.addEventListener("click", (e) => { if (e.target.closest("[data-dockclose]")) close(); });
  box?.addEventListener("keydown", onEscape);
  return { add, has: (id) => panels.has(id), open, close, toggle, badge, steps, retitle, setCloseLabel, onSteps: (f) => stepsHeard.push(f), on: (f) => heard.push(f), get current() { return current; } };
}
