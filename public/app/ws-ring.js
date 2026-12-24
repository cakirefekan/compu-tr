// The workspace picker as a drum: one window showing one language (its file-icon badge and its name), with
// an up/down mark. It turns in detents, the way the lead-grade window of a mechanical pencil does: drag it
// (up/down or sideways), scroll over it, click above or below its middle, or use the arrow keys. While it is
// pointed at, focused or turning, the drum itself shows behind the box: a cylinder a little longer than the
// box, with grip studs round both rims that run past as it turns (round in the middle, flattened and crowded
// towards the top and bottom), and the neighbours faintly above and below. It
// switches only once it has settled and been left alone for a moment, so a stray wheel tick that is turned
// back costs nothing.
// The buttons stay the radiogroup's own (index.html): they are the labels on the drum. Under
// prefers-reduced-motion and on narrow screens the flat segmented control is kept.
const FLAT = "(prefers-reduced-motion: reduce), (max-width: 760px)";
const STEP = 36 * Math.PI / 180;     // angle between two labels on the sleeve
const R = 30;                           // sleeve radius in px: the neighbours peek in at the window's edges
const PX_PER_STEP = 18;              // drag distance for one detent
const WHEEL_STEP = 40;               // trackpad travel for one detent
const QUIET_MS = 380;                // settled and untouched this long: switch

export function wsRing(seg, { pick, current }) {
  const buttons = [...seg.querySelectorAll("[data-ws]")];
  const n = buttons.length;
  const idx = (w) => Math.max(0, buttons.findIndex((b) => b.dataset.ws === w));
  const mod = (i) => ((i % n) + n) % n;
  let on = false, rot = 0, vel = 0, target = 0, raf = 0, timer = 0, lastT = 0, last = current();
  let drag = null, moved = false, pending = false, holdUntil = 0, wheelAcc = 0, wheelT = 0;
  const win = document.createElement("span");
  win.className = "dial-win";
  const chev = document.createElement("span");
  chev.className = "dial-chev";
  chev.setAttribute("aria-hidden", "true");
  chev.innerHTML = '<svg viewBox="0 0 8 14" width="8" height="14"><path d="M1 5l3-3 3 3M1 9l3 3 3-3"/></svg>';
  let hover = false;
  // the drum behind the box, with grip studs round both rims: a pair every half step round the cylinder
  const drum = document.createElement("span");
  drum.className = "dial-drum";
  drum.setAttribute("aria-hidden", "true");
  const STUD = STEP / 2, studs = [];
  for (let k = 0; k < Math.ceil(Math.PI / STUD) + 1; k++) {
    const l = document.createElement("i"), r = document.createElement("i");
    l.className = "l"; r.className = "r";
    drum.append(l, r);
    studs.push([l, r]);
  }
  const DRUM_HALF = 24;                  // px from the centre to the drum's ends

  // a detent's pull while dragging: the barrel sticks near each step and jumps between them
  const notch = (x) => { const k = Math.round(x), f = x - k; return k + 4 * f * f * f; };

  function layout() {
    let best = 0, bestCos = -2;
    // a mouse click leaves the label focused: only keyboard focus (focus-visible) keeps the drum open
    const peek = hover || !!drag || rot !== target || !!seg.querySelector(":focus-visible");
    buttons.forEach((b, i) => {
      let a = (i - rot) * STEP;
      const span = n * STEP;                        // the labels repeat round the sleeve
      a = ((a + span / 2) % span + span) % span - span / 2;
      const c = Math.cos(a);
      b.style.transform = `translateY(${(R * Math.sin(a)).toFixed(2)}px) scaleY(${Math.max(0, c).toFixed(3)})`;
      // full at the front, a faint peek for the neighbours (cos 36 deg = .81), nothing further round
      let o = c <= 0.55 ? 0 : c < 0.81 ? (c - 0.55) / 0.26 * 0.5 : 0.5 + 0.5 * ((c - 0.81) / 0.19) ** 2;
      if (!peek && c < 0.97) o = 0;                 // at rest: the window shows its language alone
      b.style.opacity = o.toFixed(3);
      b.style.visibility = c > 0.55 ? "" : "hidden";
      if (c > bestCos) { bestCos = c; best = i; }
    });
    buttons.forEach((b, i) => { b.classList.toggle("front", i === best); b.tabIndex = i === best ? 0 : -1; });
    seg.classList.toggle("peek", peek);
    // studs at angles k*STUD - rot*STEP on the facing half, flattened by the curve; none past the ends
    const off = ((rot * STEP) % STUD + STUD) % STUD;
    studs.forEach(([l, r], k) => {
      const a = -Math.PI / 2 + k * STUD - off;
      const y = R * Math.sin(a), c = Math.cos(a);
      const t = `translateY(${y.toFixed(2)}px) scaleY(${Math.max(0.05, c).toFixed(3)})`;
      const o = c > 0 && Math.abs(y) < DRUM_HALF - 2 ? (0.25 + 0.75 * c).toFixed(3) : "0";
      l.style.transform = r.style.transform = t;
      l.style.opacity = r.style.opacity = o;
    });
  }
  // a stiff spring with a little overshoot, integrated in small steps so any frame rate looks the same
  function frame(now) {
    raf = 0;
    let dt = Math.min(0.1, lastT ? (now - lastT) / 1000 : 1 / 60);
    lastT = now;
    if (!drag) {
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        vel += ((target - rot) * 700 - vel * 38) * h;
        rot += vel * h;
        dt -= h;
      }
      if (Math.abs(target - rot) < 0.001 && Math.abs(vel) < 0.01) { rot = target; vel = 0; }
    }
    layout();
    if (rot !== target && !drag) raf = requestAnimationFrame(frame);
    else lastT = 0;
    if (pending && !drag && rot === target) {
      const wait = holdUntil - performance.now();
      clearTimeout(timer);
      if (wait > 0) timer = setTimeout(kick, wait); else commit();
    }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function commit() {
    pending = false;
    const w = buttons[mod(Math.round(target))].dataset.ws;
    if (w !== current()) pick(w);
    last = null;                       // the switch may not happen: turn to whatever is current now
    sync(current());
  }
  function step(d) {                   // one or more detents, then a quiet moment before switching
    target = Math.round(target) + d;
    pending = true;
    holdUntil = performance.now() + QUIET_MS;
    kick();
  }
  // an outside change (menu, link, refused switch): turn there; only a real change counts, and never over
  // a choice in the making (the texts are applied again for many reasons)
  function sync(w) {
    if (w === last) return;
    last = w;
    if (!on || drag || pending) return;
    const i = idx(w), from = Math.round(target);
    let d = mod(i - from);
    if (d > n / 2) d -= n;
    target = from + d;
    kick();
  }

  function onDown(e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, rot: target, id: e.pointerId, axis: null, k: Math.round(target) };
    moved = false;
    pending = false;
    clearTimeout(timer);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    if (!moved) {
      moved = true;
      drag.axis = Math.abs(dy) >= Math.abs(dx) ? "y" : "x";
      seg.setPointerCapture(e.pointerId);
      seg.classList.add("dragging");
      cancelAnimationFrame(raf); raf = 0; vel = 0;
    }
    // down turns the label above into the window (the one before); right brings the next one
    const raw = drag.rot + (drag.axis === "y" ? -dy : dx) / PX_PER_STEP;
    target = raw;
    rot = notch(raw);
    const k = Math.round(raw);
    if (k !== drag.k) { drag.k = k; if (e.pointerType === "touch") navigator.vibrate?.(4); }
    layout();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    seg.classList.remove("dragging");
    if (moved) { vel = 0; step(0); }
  }
  // a click on the barrel or the window: the upper half turns back, the lower half forward
  function onClick(e) {
    if (moved) { moved = false; return; }
    if (e.detail === 0) return;                       // Enter/Space on the label: already chosen
    const r = seg.getBoundingClientRect();
    step(e.clientY < r.top + r.height / 2 ? -1 : 1);
  }
  function onWheel(e) {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? -e.deltaX : e.deltaY;
    if (!d) return;
    e.preventDefault();
    const px = e.deltaMode === 1 ? d * 33 : e.deltaMode === 2 ? d * 400 : d;
    const now = performance.now();
    if (now - wheelT > 200) wheelAcc = 0;
    wheelT = now;
    if (Math.abs(px) >= 50) { step(Math.sign(px)); return; }     // a mouse wheel notch: one detent
    wheelAcc += px;                                               // a trackpad: one detent per stretch
    while (Math.abs(wheelAcc) >= WHEEL_STEP) { const s = Math.sign(wheelAcc); wheelAcc -= s * WHEEL_STEP; step(s); }
  }
  function onKey(e) {
    const k = e.key, cur = mod(Math.round(target));
    const near = (to) => { const d = mod(to - cur); return d > n / 2 ? d - n : d; };
    let d = k === "ArrowDown" || k === "ArrowRight" ? 1 : k === "ArrowUp" || k === "ArrowLeft" ? -1 : 0;
    if (k === "Home") d = near(0);
    else if (k === "End") d = near(n - 1);
    else if (!d) return;
    e.preventDefault();
    step(d);
    buttons[mod(cur + d)].focus({ preventScroll: true });
  }

  // the drum lingers a moment after the pointer leaves, then folds away
  let leaveTimer = 0;
  const onEnter = () => { clearTimeout(leaveTimer); hover = true; layout(); };
  const onLeave = () => { clearTimeout(leaveTimer); leaveTimer = setTimeout(() => { hover = false; layout(); }, 500); };
  const onFocus = () => setTimeout(layout);
  function enable() {
    on = true;
    seg.classList.add("dial");
    seg.append(drum, win, chev);
    for (const b of buttons) win.append(b);
    rot = target = idx(current()); vel = 0;
    last = current();
    layout();
    seg.addEventListener("pointerdown", onDown);
    seg.addEventListener("pointermove", onMove);
    seg.addEventListener("pointerup", onUp);
    seg.addEventListener("pointercancel", onUp);
    seg.addEventListener("click", onClick);
    seg.addEventListener("wheel", onWheel, { passive: false });
    seg.addEventListener("keydown", onKey);
    seg.addEventListener("pointerenter", onEnter);
    seg.addEventListener("pointerleave", onLeave);
    seg.addEventListener("focusin", onFocus);
    seg.addEventListener("focusout", onFocus);
  }
  function disable() {
    on = false;
    cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); clearTimeout(leaveTimer); pending = false; hover = false;
    seg.classList.remove("dial", "dragging");
    for (const b of buttons) {
      seg.append(b);
      b.style.transform = b.style.opacity = b.style.visibility = "";
      b.classList.remove("front");
      b.tabIndex = 0;
    }
    drum.remove(); win.remove(); chev.remove();
    seg.removeEventListener("pointerdown", onDown);
    seg.removeEventListener("pointermove", onMove);
    seg.removeEventListener("pointerup", onUp);
    seg.removeEventListener("pointercancel", onUp);
    seg.removeEventListener("click", onClick);
    seg.removeEventListener("wheel", onWheel);
    seg.removeEventListener("keydown", onKey);
    seg.removeEventListener("pointerenter", onEnter);
    seg.removeEventListener("pointerleave", onLeave);
    seg.removeEventListener("focusin", onFocus);
    seg.removeEventListener("focusout", onFocus);
    seg.classList.remove("peek");
  }
  const mq = matchMedia(FLAT);
  const apply = () => (mq.matches ? on && disable() : !on && enable());
  mq.addEventListener("change", apply);
  apply();
  return {
    get active() { return on; },
    click: () => true,               // the dial's own click handler turns it (onClick)
    sync,
    remeasure() { },                 // fixed sizes: nothing to measure
  };
}
