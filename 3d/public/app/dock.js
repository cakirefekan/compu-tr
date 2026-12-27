// 3d.compu.tr: the docked panel between the tools and the view, and the route: the buttons in the top
// bar that open its panels in the order a project goes (Proje, Taşıyıcı, Denetim, Listeler, Pafta, İndir).
// One panel is open at a time; it stays open while the reader works in the view, which shrinks beside it.
//   dock.add({id, order, title, tip, mount(el), onOpen(), onClose()})   mount runs once, at the first opening
//   dock.has(id)      is that panel there? (a feature may be missing, or this is a frame, which has no route)
//   dock.open(id), dock.close(), dock.toggle(id), dock.current ("" when shut), dock.on(f(id))
//   dock.badge(id, "3", "bad" | "warn" | "")
// Ids and orders: project 10, frame 30, audit 50, lists 60, sheets 70, out 80.
// Keys: opening puts the focus on the panel's heading; Escape inside shuts it and gives the focus back. A
// field or a list that has its own use for Escape or the arrows calls preventDefault and stopPropagation.
// While the focus is in the panel, keys that change the model (Delete, D, digits) do nothing (ui.js).
// In a lesson (class c3-lesson on the tool) the route and the panel are shut away and open() does nothing.
export function createDock(root, { resize, esc, closeLabel }) {
  const route = root.querySelector(".c3-route"), box = root.querySelector(".c3-dock"), panels = new Map(), heard = [];
  let current = "", opener = null, folded = false;
  const button = (id) => route?.querySelector(`[data-dock="${id}"]`);
  const tell = () => heard.forEach(f => f(current));
  function add(p) {
    if (!route || panels.has(p.id)) return;
    const el = document.createElement("div");
    el.className = "c3-dockpanel"; el.dataset.panel = p.id; el.hidden = true; el.setAttribute("role", "region"); el.setAttribute("aria-label", p.title);
    el.innerHTML = `<header><h2 tabindex="-1">${esc(p.title)}</h2><button type="button" class="c3-mini" data-dockclose aria-label="${esc(closeLabel)}" data-tipraw="${esc(closeLabel)}">✕</button></header><div class="c3-dockbody"></div>`;
    box.append(el); panels.set(p.id, { ...p, el, body: el.lastElementChild, mounted: false });
    const b = document.createElement("button");
    b.type = "button"; b.className = "c3-b"; b.dataset.dock = p.id; b.dataset.order = String(p.order || 0); b.dataset.tipraw = p.tip || p.title;
    b.setAttribute("aria-expanded", "false"); b.innerHTML = `<span>${esc(p.title)}</span><i class="c3-badge" hidden></i>`;
    route.insertBefore(b, [...route.children].find(x => Number(x.dataset.order) > (p.order || 0)) || null);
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
  // Between 760 and 1200 px the view is too narrow for a panel on both sides: the properties fold while the
  // dock is open, and come back with it, unless the reader opened them again.
  function fold(on) {
    if (on && root.clientWidth > 760 && root.clientWidth < 1200 && !root.classList.contains("c3-nopanel")) { root.classList.add("c3-nopanel"); folded = true; }
    else if (!on && folded) { root.classList.remove("c3-nopanel"); folded = false; }
  }
  const toggle = (id) => (current === id ? close() : open(id));
  function badge(id, text, tone = "") { const i = button(id)?.querySelector(".c3-badge"); if (i) { i.textContent = text || ""; i.hidden = !text; i.dataset.tone = tone; } }
  const onEscape = (e) => { if (e.key === "Escape" && !e.defaultPrevented && current) { close(); e.preventDefault(); e.stopPropagation(); } };
  route?.addEventListener("click", (e) => { const b = e.target.closest("[data-dock]"); if (b) toggle(b.dataset.dock); });
  route?.addEventListener("keydown", onEscape);
  box?.addEventListener("click", (e) => { if (e.target.closest("[data-dockclose]")) close(); });
  box?.addEventListener("keydown", onEscape);
  return { add, has: (id) => panels.has(id), open, close, toggle, badge, on: (f) => heard.push(f), get current() { return current; } };
}
