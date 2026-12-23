// One block of a page runs at a time (embed.js decides): while another block of the page runs, an
// embed's Run buttons and terminal input are locked (aria-disabled: still focusable, the reason
// readable) and a note says so, with a link that shows the running block on the page. Editing
// stays open. The page tells the frame computr:page-busy {other}; the frame asks computr:show-running.
const TEXT = {
  tr: { note: "Sayfada başka bir blok çalışıyor", show: "göster", show_title: "Çalışan bloğu sayfada göster" },
  en: { note: "Another block on this page is running", show: "show", show_title: "Show the running block on the page" },
};

// tell: posts to the page; apply(locked): the frame locks or unlocks its own controls
export function makePageLock(ui, tell, apply) {
  const T = TEXT[ui] || TEXT.en;
  let locked = false, note = null;
  function make() {
    note = document.createElement("div");
    note.className = "page-busy";
    note.id = "pageBusy";
    note.setAttribute("role", "status");
    const text = document.createElement("span");
    text.textContent = T.note + " ";
    const show = document.createElement("button");
    show.type = "button";
    show.textContent = `(${T.show})`;
    show.title = T.show_title;
    show.onclick = () => tell({ type: "computr:show-running" });
    note.append(text, show);
  }
  function set(on) {
    on = !!on;
    if (on === locked) return;
    locked = on;
    if (on) { if (!note) make(); document.body.append(note); }
    else note?.remove();
    apply(on);
  }
  // a control that runs: aria-disabled and described by the note while locked
  function mark(el, on) {
    if (!el) return;
    if (on) { el.setAttribute("aria-disabled", "true"); el.setAttribute("aria-describedby", "pageBusy"); }
    else { el.removeAttribute("aria-disabled"); el.removeAttribute("aria-describedby"); }
  }
  return { set, mark, get locked() { return locked; } };
}
