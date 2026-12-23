// compu.tr terminal on a phone or tablet. The on-screen keyboard has no arrows, Tab or Ctrl, and a
// finger cannot select text in xterm.js: a row of keys sits right above the keyboard while it is up
// for this terminal (and is gone when it is not), and its Copy key opens the terminal's text as
// plain text, where the phone's own selection and copy menu work.
// Usage (terminal.js): touchKeys(xt, send, t): xt the xterm.js Terminal, send(data) as if typed,
// t(key) the interface's texts. Nothing happens on a device with a mouse.

const KEYS = [   // [label, what it sends, repeats while held, the name a screen reader says]
  ["↑", "\x1b[A", true, "term_key_up"],
  ["↓", "\x1b[B", true, "term_key_down"],
  ["←", "\x1b[D", true, "term_key_left"],
  ["→", "\x1b[C", true, "term_key_right"],
  ["Tab", "\t", false, "term_key_tab"],
  ["^C", "\x03", false, "term_key_c"],
  ["^D", "\x04", false, "term_key_d"],
];

export function touchKeys(xt, send, t) {
  if (!matchMedia("(pointer: coarse)").matches || !xt.textarea) return null;
  const vv = window.visualViewport;
  // in an iframe the page's keyboard is not seen in the frame's viewport: the row shows while the
  // terminal is being typed in, at the bottom of the frame (the phone scrolls it into view)
  const inFrame = window !== window.top;

  const bar = document.createElement("div");
  bar.className = "term-keys";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", t("term_keys"));
  bar.hidden = true;
  const button = (label, name, cls = "") => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.className = cls;
    b.setAttribute("aria-label", t(name)); b.title = t(name);
    b.tabIndex = -1;
    bar.append(b);
    return b;
  };

  // a key works on touch without taking the focus from the terminal (the keyboard stays up)
  const keep = (e) => e.preventDefault();
  bar.addEventListener("touchstart", keep, { passive: false });
  bar.addEventListener("mousedown", keep);

  let repeat = 0;
  const stopRepeat = () => { clearTimeout(repeat); clearInterval(repeat); repeat = 0; };
  for (const [label, data, repeats, name] of KEYS) {
    const b = button(label, name);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      send(data);
      stopRepeat();
      if (repeats) repeat = setTimeout(() => { repeat = setInterval(() => send(data), 70); }, 420);
    });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, stopRepeat);
  }
  // copy and paste need the browser's permission of a finished tap: they act when the finger lifts
  button(t("term_copy"), "term_copy", "word").addEventListener("pointerup", () => openSheet());
  button(t("term_paste"), "term_paste", "word").addEventListener("pointerup", () => {
    navigator.clipboard?.readText?.().then((text) => { if (text) xt.paste(text); }, () => { });
  });
  document.body.append(bar);

  // ---------- shown above the keyboard ----------
  let full = vv ? vv.height : innerHeight, sheet = null;
  const typing = () => document.activeElement === xt.textarea && !sheet;
  function place() {
    if (vv && !inFrame) full = Math.max(full, vv.height);
    // the keyboard is up when the visible part of the page is clearly shorter than the whole
    const keyboard = inFrame || !vv || vv.height < full - 120;
    const show = typing() && keyboard;
    bar.hidden = !show;
    if (!show) return;
    if (vv && !inFrame) {
      bar.style.left = vv.offsetLeft + "px";
      bar.style.width = vv.width + "px";
      bar.style.top = vv.offsetTop + vv.height - bar.offsetHeight + "px";
      bar.style.bottom = "auto";
    } else {
      bar.style.left = "0"; bar.style.width = "100%"; bar.style.top = "auto"; bar.style.bottom = "0";
    }
  }
  xt.textarea.addEventListener("focus", () => requestAnimationFrame(place));
  xt.textarea.addEventListener("blur", () => { stopRepeat(); place(); });
  vv?.addEventListener("resize", place);
  vv?.addEventListener("scroll", place);
  // a turned phone has another height: measured again
  addEventListener("orientationchange", () => { full = 0; setTimeout(place, 300); });

  // ---------- the terminal's text, to copy ----------
  function screenText() {
    const b = xt.buffer.active, lines = [];
    for (let i = 0; i < b.length; i++) {
      const line = b.getLine(i);
      if (!line) continue;
      const s = line.translateToString(true);
      if (line.isWrapped && lines.length) lines[lines.length - 1] += s;
      else lines.push(s);
    }
    return lines.join("\n").replace(/\s+$/, "");
  }
  function openSheet() {
    if (sheet) return;
    const text = screenText();
    sheet = document.createElement("div");
    sheet.className = "term-copy";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", t("term_copy_title"));
    const head = document.createElement("div");
    head.className = "term-copy-head";
    const title = document.createElement("span");
    title.textContent = t("term_copy_hint");
    const all = document.createElement("button");
    all.type = "button"; all.textContent = t("term_copy_all");
    const copied = () => {
      all.textContent = t("term_copied");
      setTimeout(() => { all.textContent = t("term_copy_all"); }, 1500);
    };
    // where the clipboard API is refused, the text is selected and copied the old way (the
    // selection also stays, for the phone's own Copy menu)
    const selectAll = () => {
      const r = document.createRange();
      r.selectNodeContents(pre);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      try { if (document.execCommand("copy")) copied(); } catch { /* the menu is there */ }
    };
    all.addEventListener("click", () => {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(copied, selectAll);
      else selectAll();
    });
    const close = document.createElement("button");
    close.type = "button"; close.textContent = t("term_close");
    close.addEventListener("click", closeSheet);
    head.append(title, all, close);
    const pre = document.createElement("pre");
    pre.textContent = text;
    sheet.append(head, pre);
    sheet.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
    document.body.append(sheet);
    xt.textarea.blur();
    place();
    pre.scrollTop = pre.scrollHeight;   // the latest lines first in view
  }
  function closeSheet() {
    sheet?.remove();
    sheet = null;
    xt.focus();
  }

  return { dispose() { stopRepeat(); bar.remove(); sheet?.remove(); } };
}
