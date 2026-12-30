// 3d.compu.tr: the project, as the reader sees it: its name and whether it is saved (top bar), a strip that
// says when what is open is not an ordinary project of one's own (a shared model, one open in another tab, a
// lesson), the docked panel "Proje", and the card on an empty page. What it shows is session.js's
// (ctx.project); this module keeps nothing. It owns scene.doc.project (scene.js).
import * as U from "../core/units.js";
import { isScale } from "./make.js";
import * as R from "./recipes.js";
import * as AR from "./areas.js";
import { keyLabel } from "./palette.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place (i18n-live.js): what it shows is drawn again in the new words, the
// project, the open section, the field being typed and the open dialog as they were (docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    title: "Proje", tip: "Proje: bilgileri, akslar, bu tarayıcıdaki projeleriniz ve önceki sürümler. Ctrl+O",
    rename_tip: "Projenin adı. Değiştirmek için tıklayın.", name: "Proje adı",
    saved: "Bu tarayıcıda kaydedildi {t}", saving: "Kaydediliyor", failed: "Kaydedilemedi: dosya olarak indirin", unsaved: "Kaydedilmiyor", fresh: "Kaydedilmedi",
    saved_tip: "Proje bu tarayıcıda saklanır, her değişiklikten sonra kendiliğinden. Başka bilgisayara taşımak ve yedek için dosyasını indirin (Ctrl+S).",
    failed_tip: "Tarayıcı bu projeyi saklayamadı: yeri dolmuş ya da saklamaya izin verilmiyor olabilir. Sekmeyi kapatmadan dosyasını indirin.",
    unsaved_tip: "Bu hali saklanmıyor. Bir şey değiştirdiğinizde kendi projeniz olarak saklanır.", fresh_tip: "Boş sayfa. İlk çizdiğinizde saklanmaya başlar.",
    file_saved: "Dosya indirildi. Proje bu tarayıcıda zaten saklı.", file_only: "Dosya indirildi.",
    link_strip: "Paylaşılan bir model. Kendi projeniz duruyor.", link_kept: "Paylaşılan model Projelerim listesine eklendi. Önceki projeniz duruyor.", add_mine: "Projelerime ekle", go_home: "Kendi projeme dön", start_own: "Kendi projemi başlat",
    else_strip: "Bu proje başka bir sekmede açık. Burada yalnız bakılır.", taken_strip: "Bu proje artık başka bir sekmede. Burada yalnız bakılır.", take: "Buraya al", copy_open: "Kopyasını aç",
    cut_strip: "Projenin tamamı okunamadı. Saklanan hali olduğu gibi duruyor; burada değiştirirseniz kopyası saklanır.",
    copy_made: "Başka sekmede açık olduğu için değişikliğiniz yeni bir projeye yazılıyor: {n}", copy_cut: "Değişikliğiniz yeni bir projeye yazılıyor: {n}",
    lesson_strip: "Ders açık: araçlar dersin istediği kadar.", leave_lesson: "Dersten çık", left_lesson: "Dersten çıktınız. Çiziminiz duruyor, bütün araçlar açık.",
    n_broken: "Bağlantı eksik ya da bozuk.", n_missing: "Bu proje bu tarayıcıda yok; silinmiş ya da başka bir tarayıcıda yapılmış olabilir.", n_gone: "Bu proje başka bir sekmede silinmişti; buradaki hali yeniden saklandı.",
    n_cut: "Dosyada {t} nesne var, {r} tanesi açıldı.", n_newer: "Bu dosya aracın daha yeni bir sürümüyle yapılmış; bazı şeyler eksik görünebilir. Kopya olarak açıldı.", n_copied: "Proje başka bir sekmede kaydedildi; buradaki hali kopya olarak sürüyor.",
    n_unreadable: "Proje okunamadı.", n_take_fail: "Öteki sekme son değişiklikleri kaydedemedi. O sekmede projeyi dosya olarak indirin.", close: "Kapat",
    s_info: "Proje bilgileri", s_mine: "Projelerim", s_versions: "Önceki sürümler",
    owner: "Mal sahibi", address: "Adres", il: "İl", ilce: "İlçe", mahalle: "Mahalle", pafta: "Pafta no", ada: "Ada", parsel: "Parsel no", tapu: "Tapu alanı",
    imar_t: "İmar durumu", imar_n: "Parselin imar durumundaki değerler. Parsel nesnesine yazılır; Denetim bunlarla bakar.", plot_area: "Parsel alanı (çizilen)", plot_diff: "Tapu alanından %{p} farklı: parseli ya da tapu alanını gözden geçirin.", no_plot: "Henüz parsel çizilmedi: imar değerleri parsele yazılır.", draw_plot: "Parsel çiz", lim_none: "sınır yok", floors: "Kat adedi (en çok)", lift: "Asansör var", front_edge: "Yola bakan kenar", fe_none: "Seçilmedi (ilk kenar)", more_t: "Diğer bilgiler", filled: "{a}/{b} dolu", kot_ph: "araziden", architect: "Mimar", drawnBy: "Çizen", stage: "Aşama", date: "Tarih", revision: "Revizyon",
    stage_none: "Seçilmedi", stage_avan: "Avan", stage_ruhsat: "Ruhsat", stage_uygulama: "Uygulama", unit: "Birim", north: "Kuzey açısı", info_note: "Paftanın başlığına yazılır. Bağlantı da bu bilgileri taşır.", undone: "Proje bilgisi değişti: {k}",
    here_only: "Projeler yalnız bu tarayıcıda durur; yedek için dosya indirin.", save_file: "Proje dosyasını indir", none_yet: "Henüz saklanan proje yok. İlk çizginizle başlar.", n_objects: "{n} nesne", open_now: "açık",
    open: "Aç", duplicate: "Kopyala", rename: "Yeniden adlandır", remove: "Sil", cancel: "Vazgeç", remove_ask: "\"{n}\" ve önceki sürümleri silinsin mi? Geri alınamaz.", remove_open: "Bu proje başka bir sekmede açık; önce orada kapatın.",
    ver_none: "Çalıştıkça on dakikada bir, projenin o anki hali burada saklanır.", ver_note: "Bu projenin son 20 hali.", ver_open: "Bu sürümü kopya olarak aç", ver_auto: "Otomatik", ver_restore: "Geri dönmeden önce",
    card_t: "Yeni proje", card_setup: "Yeni bina kur", card_setup_n: "Katlar, akslar, kolonlar ve parsel tek adımda", card_blank: "Boş çizim", card_blank_n: "Duvar aracıyla (W) çizmeye başlayın", card_draw: "Çizimden başla", card_draw_n: "Bir .dxf ya da taranmış plan görseli", card_example: "Örnek ev", card_example_n: "İki katlı, arazisi ve paftasıyla", card_recent: "Son projeler",
    card_free: "Hesap yok, dosyanız sizde, bütün çıktılar ücretsiz.", card_lic: "Lisanslar",
    big_t: "Bu proje bağlantıya sığmayacak kadar büyük", big_n: "Dosyasını indirip gönderin: açan kişi Aç düğmesiyle aynı projeyi görür. Dosya proje bilgilerini de taşır.", copy_t: "Bağlantı", copy_n: "Tarayıcı kopyalamaya izin vermedi: seçili metni kopyalayın.",
    c_new: "Yeni proje", c_open: "Projelerim", c_save: "Proje dosyasını indir", c_info: "Proje bilgileri", group: "Proje",
  },
  en: {
    title: "Project", tip: "Project: its information, grid lines, the projects in this browser and earlier versions. Ctrl+O",
    rename_tip: "The project's name. Click to change it.", name: "Project name",
    saved: "Saved in this browser {t}", saving: "Saving", failed: "Not saved: download it as a file", unsaved: "Not kept", fresh: "Not saved",
    saved_tip: "The project is kept in this browser, by itself after every change. Download its file (Ctrl+S) for a backup or to take it to another computer.",
    failed_tip: "The browser could not keep this project: it may be out of room, or not allowed to store anything. Download the file before you close the tab.",
    unsaved_tip: "This is not being kept. When you change something it is kept as a project of your own.", fresh_tip: "An empty page. It is kept from the first thing you draw.",
    file_saved: "File downloaded. The project is already kept in this browser.", file_only: "File downloaded.",
    link_strip: "A shared model. Your own project is still there.", link_kept: "The shared model is now in My projects. Your former project is still there.", add_mine: "Add to my projects", go_home: "Back to my project", start_own: "Start my own project",
    else_strip: "This project is open in another tab. Here it can only be looked at.", taken_strip: "This project is now in another tab. Here it can only be looked at.", take: "Take it here", copy_open: "Open a copy",
    cut_strip: "Not all of this project could be read. What is stored stays as it is; if you change it here, a copy is kept.",
    copy_made: "It is open in another tab, so your change goes into a new project: {n}", copy_cut: "Your change goes into a new project: {n}",
    lesson_strip: "A lesson is open: only the tools it asks for are shown.", leave_lesson: "Leave the lesson", left_lesson: "You left the lesson. Your drawing stays, all tools are back.",
    n_broken: "The link is incomplete or broken.", n_missing: "This project is not in this browser; it was deleted, or made in another browser.", n_gone: "This project had been deleted in another tab; what you have here is kept again.",
    n_cut: "The file has {t} objects, {r} of them were opened.", n_newer: "This file was made with a newer version of the tool; some things may be missing. It was opened as a copy.", n_copied: "The project was saved in another tab; what you have here goes on as a copy.",
    n_unreadable: "The project could not be read.", n_take_fail: "The other tab could not save its last changes. Download the project as a file there.", close: "Close",
    s_info: "Project information", s_mine: "My projects", s_versions: "Earlier versions",
    owner: "Client", address: "Address", il: "Province", ilce: "District", mahalle: "Neighbourhood", pafta: "Map sheet", ada: "Block", parsel: "Plot no", tapu: "Deed area",
    imar_t: "Zoning", imar_n: "The values of the plot's zoning certificate. They are written on the Plot object; the checks use them.", plot_area: "Plot area (drawn)", plot_diff: "{p}% off the deed area: look at the plot or the deed area.", no_plot: "No plot drawn yet: the zoning values are kept on the plot.", draw_plot: "Draw the plot", lim_none: "no limit", floors: "Storeys (at most)", lift: "It has a lift", front_edge: "Edge on the road", fe_none: "None chosen (the first edge)", more_t: "More details", filled: "{a}/{b} filled", kot_ph: "from the ground", architect: "Architect", drawnBy: "Drawn by", stage: "Stage", date: "Date", revision: "Revision",
    stage_none: "Not chosen", stage_avan: "Concept", stage_ruhsat: "Permit", stage_uygulama: "Construction", unit: "Unit", north: "North angle", info_note: "Printed in the sheets' title block. A link carries it too.", undone: "Project information changed: {k}",
    here_only: "Projects are kept only in this browser; download the file for a backup.", save_file: "Download the project file", none_yet: "No project kept yet. It starts with your first line.", n_objects: "{n} objects", open_now: "open",
    open: "Open", duplicate: "Copy", rename: "Rename", remove: "Delete", cancel: "Cancel", remove_ask: "Delete \"{n}\" and its earlier versions? This cannot be undone.", remove_open: "This project is open in another tab; close it there first.",
    ver_none: "As you work, the project is put by here every ten minutes.", ver_note: "The last 20 states of this project.", ver_open: "Open this version as a copy", ver_auto: "Automatic", ver_restore: "Before going back",
    card_t: "New project", card_setup: "Set up a building", card_setup_n: "Storeys, grid lines, columns and plot in one step", card_blank: "Empty drawing", card_blank_n: "Start with the Wall tool (W)", card_draw: "Start from a drawing", card_draw_n: "A .dxf or a picture of a scanned plan", card_example: "Example house", card_example_n: "Two storeys, with its site and sheets", card_recent: "Recent projects",
    card_free: "No account, your file is yours, every output is free.", card_lic: "Licences",
    big_t: "This project is too large for a link", big_n: "Download its file and send that: whoever opens it with Open sees the same project. The file carries the project information too.", copy_t: "Link", copy_n: "The browser did not allow copying: copy the selected text.",
    c_new: "New project", c_open: "My projects", c_save: "Download the project file", c_info: "Project information", group: "Project",
  },
};
// the deed's identity first (il, ilçe, mahalle, pafta, ada, parsel), then the zoning; the rest folded
const TOP = [["name"], ["il", "ilce"], ["mahalle"], ["pafta", "ada", "parsel"]], MORE = [["owner"], ["address"], ["architect"], ["drawnBy"], ["stage", "date"], ["revision"]];
const FIELDS = [...TOP, ...MORE];
// the zoning values, written on the plot (its recipe's params; the same as its own properties and Denetim's table)
const IMAR = [["-taks", "-kaks"], ["-hmax", "-floors"], ["-front", "-side", "-rear"], ["-kot"]];
export const STAGES = ["avan", "ruhsat", "uygulama"];
const MAX = 120;
// Other modules' sections of the panel (setup.js): push {id, title, order, open?, mount(el), draw?(el)} before
// it is first opened. draw is called again when the panel is, and when another project is loaded
export const SECTIONS = [];

// The words of what is drawn already put in again, from the same thing drawn anew (html), node by node: the text and
// the attributes that carry words. The elements stay (a field keeps what is typed in it, its caret and the focus; a
// <details> stays open). values: a text field without the focus takes the new value too (a number written the other
// language's way: 2,5 / 2.5); skip: a selector of the parts drawn by something else, passed over in both.
// -> false when the two are not the same shape (then it must be drawn again)
const WORDY = ["placeholder", "aria-label", "title", "data-tipraw", "label"];
export function morph(box, html, { values = true, skip = "" } = {}) {
  const t = document.createElement("template"); t.innerHTML = html;
  const nodes = (r) => {
    const l = [], w = document.createTreeWalker(r, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => (skip && n.nodeType === 1 && n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n = w.nextNode(); n; n = w.nextNode()) l.push(n);
    return l;
  };
  const a = nodes(box), b = nodes(t.content);
  if (a.length !== b.length || a.some((n, i) => n.nodeName !== b[i].nodeName)) return false;
  a.forEach((n, i) => {
    const m = b[i];
    if (n.nodeType === 3) { if (n.nodeValue !== m.nodeValue) n.nodeValue = m.nodeValue; return; }
    for (const k of WORDY) { const v = m.getAttribute(k); if (v == null) { if (n.hasAttribute(k)) n.removeAttribute(k); } else if (n.getAttribute(k) !== v) n.setAttribute(k, v); }
    if (values && n.tagName === "INPUT" && n.type !== "checkbox" && n !== document.activeElement && m.hasAttribute("value") && n.value !== m.getAttribute("value")) n.value = m.getAttribute("value");
  });
  return true;
}

export function mount(ctx) {
  const { ed, root, view, esc, icon, dock } = ctx, w = I.live(WORDS), P = ctx.project;
  // (the keys in a sentence as this computer writes them: ⌘O on a Mac, Ctrl+O elsewhere)
  const keysIn = (t) => String(t || "").replace(/Ctrl\+[A-Z]/g, (k) => keyLabel(k));
  if (!P) return;
  I.addTable("project", WORDS);
  const el = (tag, cls, html = "") => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const mini = (k, label, more = "") => `<button type="button" class="c3-mini" data-prj="${k}"${more}>${esc(label)}</button>`;
  const when = (t, long) => new Date(t).toLocaleString(ctx.ui === "tr" ? "tr-TR" : "en-GB", long ? { day: "numeric", month: "short", year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : "numeric", hour: "2-digit", minute: "2-digit" } : { hour: "2-digit", minute: "2-digit" });
  const facts = () => (ed.scene.doc && ed.scene.doc.project) || {};
  const picture = (p) => (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.thumb || "") ? `<img src="${p.thumb}" alt="">` : `<i>${icon("roof")}</i>`);
  const isEmpty = () => ed.scene.objects.every(isScale) && !(ed.scene.guides || []).length;
  let now = P.current;

  // ---------- the top bar: the name, and is it saved ----------
  const bar = root.querySelector(".c3-project"), firstTitle = document.title;
  bar.innerHTML = `<button type="button" class="c3-prj-name" data-tipraw="${esc(w.rename_tip)}"></button><input class="c3-prj-in" maxlength="${MAX}" aria-label="${esc(w.name)}" hidden>
    <button type="button" class="c3-prj-state"><i aria-hidden="true"></i><span></span></button><span class="c3-prj-said" role="status"></span>`;
  const [nameB, nameIn, stateB, said] = bar.children;
  function drawBar() {
    const own = now.kind === "own", k = own ? now.state || "saving" : now.kind === "fresh" ? "fresh" : "unsaved";
    nameB.textContent = now.name; nameB.setAttribute("aria-label", w.name + ": " + now.name);
    stateB.dataset.state = k;
    const text = w[k].replace("{t}", now.at ? when(now.at) : "").trim();
    stateB.lastElementChild.textContent = text; stateB.dataset.tipraw = keysIn(w[k === "saving" ? "saved_tip" : k + "_tip"]); stateB.setAttribute("aria-label", text);
    // (read out only when it goes wrong, not at every save)
    if (said.textContent !== (k === "failed" ? text : "")) said.textContent = k === "failed" ? text : "";
    document.title = now.kind === "fresh" && !facts().name ? firstTitle : now.name + " · 3d.compu.tr";
  }
  nameB.addEventListener("click", () => { nameB.hidden = true; nameIn.hidden = false; nameIn.value = now.name; nameIn.focus(); nameIn.select(); });
  function renamed(keep) {
    if (nameIn.hidden) return;
    const back = document.activeElement === nameIn; nameIn.hidden = true; nameB.hidden = false;
    if (keep) P.rename(nameIn.value);
    if (back) nameB.focus({ preventScroll: true });
  }
  nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); renamed(e.key === "Enter"); } if (!(e.ctrlKey || e.metaKey)) e.stopPropagation(); });
  nameIn.addEventListener("blur", () => renamed(true));
  stateB.addEventListener("click", () => { if (now.state === "failed" || now.kind !== "own") { saveFile(); if (now.state === "failed") P.retry(); } else openAt("mine"); });
  function saveFile() { P.saveFile(); ctx.toast(P.dirtyState === "saved" ? w.file_saved : w.file_only); }

  // ---------- the strip ----------
  const strip = el("section", "c3-prj-strip"); strip.hidden = true; strip.setAttribute("role", "status"); root.querySelector(".c3-bar").after(strip);
  let shown = "", keptFor = "", relang = false;
  function drawStrip() {
    const has = !!now.home, back = mini("home", has ? w.go_home : w.start_own), lesson = now.lesson ? mini("leave", w.leave_lesson) : "";
    let tone = "", text = "", btns = "";
    if (now.kind === "elsewhere" || now.kind === "taken") { tone = "warn"; text = w[now.kind === "taken" ? "taken_strip" : "else_strip"]; btns = mini("take", w.take, " data-main") + mini("copy", w.copy_open); }
    else if (now.kind === "cut") { tone = "warn"; text = w.cut_strip; }
    else if (now.kind === "link") { text = w.link_strip; if (!has) text = text.split(". ")[0] + "."; btns = mini("keep", w.add_mine, " data-main") + back + lesson; }
    else if (now.came === "link" && keptFor !== now.id) { text = w.link_kept; if (!has) text = text.split(". ")[0] + "."; btns = (has ? back : "") + lesson + mini("ok", w.close); }
    else if (now.lesson) { text = w.lesson_strip; btns = lesson; }
    const n = now.note, note = n ? `<p class="c3-prj-note"><span>${esc(Object.entries(n.vars || {}).reduce((s, [k, v]) => s.replace("{" + k + "}", v), w["n_" + n.key] || ""))}</span>${mini("dismiss", w.close)}</p>` : "";
    const html = (text ? `<p data-tone="${tone}"><span>${esc(text)}</span>${btns}</p>` : "") + note;
    if (html === shown) return;
    const had = strip.contains(document.activeElement), hadK = had && relang && document.activeElement.dataset.prj;
    shown = html; strip.innerHTML = html;
    if (strip.hidden !== !html) { strip.hidden = !html; ed.resize(); }
    if (had) ((hadK && strip.querySelector(`[data-prj="${hadK}"]`)) || strip.querySelector("button") || ed.canvas).focus({ preventScroll: true });
  }
  strip.addEventListener("click", (e) => {
    const k = e.target.closest("[data-prj]")?.dataset.prj; if (!k) return;
    if (k === "keep") P.keep();
    if (k === "home") { if (now.home) P.goHome(); else { dock.close(); P.create(); } }
    if (k === "take") P.takeOver();
    if (k === "copy") P.openCopy();
    if (k === "ok") { keptFor = now.id; drawStrip(); }
    if (k === "dismiss") P.dismiss();
    if (k === "leave") { P.leaveLesson(); ctx.toast(w.left_lesson); }
  });

  // ---------- a small dialog (the browser's own: it keeps the focus and gives it back) ----------
  // (html: a function, called again when the language changes while it is open; then: what follows a drawing)
  const dialogs = new Set();
  function dialog(html, act, then) {
    const d = el("dialog", "c3-prj-dlg", html()); root.append(d);
    d.addEventListener("keydown", (e) => e.stopPropagation());
    d.addEventListener("click", (e) => { const b = e.target.closest("[data-dlg]"); if (e.target === d) d.close(); if (b) { d.close(); if (b.dataset.dlg) act(b.dataset.dlg); } });
    d.addEventListener("close", () => { dialogs.delete(d); d.remove(); });
    d.redraw = () => { const f = d.contains(document.activeElement) ? document.activeElement.dataset.dlg : null; d.innerHTML = html(); then?.(d); if (f != null) d.querySelector(`[data-dlg="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); };
    dialogs.add(d); d.showModal(); then?.(d); return d;
  }
  ctx.shareBox = (kind, url) => {
    const big = kind === "big";
    dialog(() => `<h2>${esc(big ? w.big_t : w.copy_t)}</h2><p>${esc(big ? w.big_n : w.copy_n)}</p>${big ? "" : `<input readonly value="${esc(url)}" aria-label="${esc(w.copy_t)}">`}
      <p class="c3-prj-dlgb"><button type="button" class="c3-mini" data-dlg="">${esc(w.close)}</button>${big ? `<button type="button" class="c3-checkbtn" data-dlg="save" autofocus>${esc(w.save_file)}</button>` : ""}</p>`, saveFile, big ? null : (d) => d.querySelector("input").select());
  };

  // ---------- the panel ----------
  let body = null;
  const own = [
    { id: "info", get title() { return w.s_info; }, order: 20, open: true, draw: drawInfo },
    { id: "mine", get title() { return w.s_mine; }, order: 40, open: true, draw: drawMine },
    { id: "versions", get title() { return w.s_versions; }, order: 50, draw: drawVersions },
  ];
  const all = () => [...own, ...SECTIONS].sort((a, b) => a.order - b.order);
  const part = (id) => body && body.querySelector(`[data-sec="${id}"]`);
  const isOpen = (id) => dock.current === "project" && part(id)?.open;
  dock.add({
    id: "project", order: 10, title: w.title, tip: keysIn(w.tip),
    mount(b) {
      body = b; b.classList.add("c3-prj");
      for (const s of all()) {
        const d = el("details", "c3-prj-sec", `<summary><h3>${esc(s.title)}</h3></summary><div></div>`); d.dataset.sec = s.id;
        d.open = s.id === "setup" ? isEmpty() : !!s.open; b.append(d); s.mount?.(d.lastElementChild);
        d.addEventListener("toggle", () => { if (d.open) s.draw?.(d.lastElementChild); });
      }
      b.append(el("p", "c3-muted c3-prj-foot", footHtml()));
    },
    onOpen: () => { drawPanel(); drawCard(); }, onClose: () => setTimeout(drawCard),
  });
  const footHtml = () => esc(w.here_only) + " " + mini("save", w.save_file);
  // (again: the language changed, every open section drawn in the new words, not only what it says)
  function drawPanel(again) { if (body && dock.current === "project") for (const s of all()) if (part(s.id).open) s.draw?.(part(s.id).lastElementChild, again); }
  // (field: one of the facts to fill in, the first of them still empty)
  function openAt(id, fields) {
    dock.open("project"); const d = part(id); if (!d || dock.current !== "project") return;
    d.open = true; d.scrollIntoView({ block: "start" }); d.querySelector("summary").focus({ preventScroll: true });
    if (fields) { if (id === "info") drawInfo(d.lastElementChild); const l = fields.map(f => d.querySelector(`[data-f="${f}"]`)).filter(Boolean), x = l.find(i => !i.value.trim()) || l[0]; x?.closest("details.c3-prj-more")?.setAttribute("open", ""); x?.focus({ preventScroll: true }); if (x?.select && x.type === "text") x.select(); x?.scrollIntoView({ block: "center" }); }
  }
  ctx.openProject = openAt;

  const plotObj = () => ed.scene.objects.find(o => o.kind === "parcel" && o.recipe);
  const filled = () => { const p = facts(); return FIELDS.flat().filter(k => (k === "name" ? now.kind !== "fresh" || !!p.name : typeof p[k] === "string" && p[k].trim())).length; };
  // what a field shows now: a fact, a unit, the north, or one of the plot's zoning values
  function valueOf(k) {
    const p = facts();
    if (k === "-unit") return ed.unit;
    if (k === "-north") return ed.northGiven ? U.show(ed.north, "cm", ctx.ui, 1) : "";
    if (k === "name") return now.kind === "fresh" && !p.name ? "" : now.name;
    if (k.startsWith("-")) {
      const q = plotObj()?.recipe.params || {}, x = q[k.slice(1)];
      if (k === "-lift") return !!(ed.scene.doc?.audit?.lift);
      if (k === "-frontEdge") return x == null ? "" : String([].concat(x)[0]);
      if (x == null || x === "") return "";
      return k === "-taks" || k === "-kaks" ? U.show(x, "cm", ctx.ui, 2) : k === "-floors" ? String(x) : U.show(x, ed.unit, ctx.ui);
    }
    return typeof p[k] === "string" ? p[k] : "";
  }
  function imarHtml() {
    const o = plotObj();
    if (!o) return `<p class="c3-muted">${esc(w.no_plot)}</p><p>${mini("drawplot", w.draw_plot)}</p>${lift()}`;
    const q = o.recipe.params, pts = AR.parcelOutline(o).pts, area = Math.abs(R.polyArea(pts)) / 1e4, tapu = U.parseNumber(facts().tapu || ""), diff = tapu > 0 ? Math.abs(area - tapu) / tapu * 100 : 0;
    const lab = (k) => ({ "-taks": ctx.s.p_taks, "-kaks": ctx.s.p_kaks, "-hmax": ctx.s.p_hmax, "-floors": w.floors, "-front": ctx.s.p_front, "-side": ctx.s.p_side, "-rear": ctx.s.p_rear, "-kot": ctx.s.p_kot }[k]);
    const len = (k) => ["-hmax", "-front", "-side", "-rear", "-kot"].includes(k);
    const f = (k) => `<label class="c3-row"><span>${esc(lab(k))}${len(k) ? ` <small>${esc(ed.unit)}</small>` : ""}</span><input data-f="${k}" inputmode="decimal" autocomplete="off" value="${esc(valueOf(k))}" placeholder="${esc(k === "-kot" ? w.kot_ph : ["-front", "-side", "-rear"].includes(k) ? "" : w.lim_none)}"${k === "-kot" ? ` data-tipraw="${esc(ctx.s.p_kot_tip)}"` : ""}></label>`;
    const fe = [].concat(q.frontEdge ?? [])[0];
    return `<label class="c3-row"><span>${esc(w.tapu)} <small>m²</small></span><input data-f="tapu" inputmode="decimal" autocomplete="off" value="${esc(facts().tapu || "")}"></label>
      <p class="c3-prj-plot"><span>${esc(w.plot_area)}</span><b>${esc(ctx.areaText(area * 1e4))}</b></p>${diff > 1 ? `<p class="c3-prj-warn" role="status">${esc(w.plot_diff.replace("{p}", U.show(diff, "cm", ctx.ui, 1)))}</p>` : ""}
      ${IMAR.map(r => `<div class="${r.length === 3 ? "c3-prj-three" : r.length === 2 ? "c3-prj-two" : ""}">${r.map(f).join("")}</div>`).join("")}
      <label class="c3-row"><span>${esc(w.front_edge)}</span><select data-f="-frontEdge"><option value="">${esc(w.fe_none)}</option>${pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return `<option value="${i}"${fe === i ? " selected" : ""}>${esc(ctx.s.edge_n.replace("{n}", i + 1).replace("{w}", AR.FACING[ctx.ui === "en" ? "en" : "tr"][AR.edgeFacing(pts, i, ed.north)]))} · ${U.show(Math.hypot(b[0] - a[0], b[1] - a[1]), ed.unit, ctx.ui)} ${esc(ed.unit)}</option>`; }).join("")}</select></label>${lift()}`;
  }
  const lift = () => `<label class="c3-check"><input type="checkbox" data-f="-lift"${ed.scene.doc?.audit?.lift ? " checked" : ""}> ${esc(w.lift)}</label>`;
  function drawInfo(box, again) {
    // (already there: only what it says is written again. A field left with Tab is saved before the next has the focus,
    // and a new set of fields would take that focus away. The zoning block is drawn again when the plot comes or goes,
    // and when the language changes: then the field being typed keeps its text, the caret and the focus)
    const plot = plotObj()?.id || "";
    // (the language: the words put in place, the fields themselves left alone, with what is typed in them and the focus)
    if (again && box.querySelector("[data-f]") && box.dataset.plot === plot && morph(box, infoHtml(box))) return;
    if (box.querySelector("[data-f]") && box.dataset.plot === plot && !again) {
      for (const x of box.querySelectorAll("[data-f]")) {
        if (x === document.activeElement) continue;
        const k = x.dataset.f, v = valueOf(k);
        if (x.type === "checkbox") x.checked = !!v; else if (x.value !== v) x.value = v;
        if (k === "name") x.placeholder = now.name;
      }
      const c = box.querySelector(".c3-prj-filled"); if (c) c.textContent = w.filled.replace("{a}", filled()).replace("{b}", FIELDS.flat().length);
      return;
    }
    box.dataset.plot = plot;
    box.innerHTML = infoHtml(box);
  }
  function infoHtml(box) {
    const was = box.querySelector(".c3-prj-more")?.open;
    const p = facts(), f = (k) => `<label class="c3-row"><span>${esc(w[k])}</span>${k === "stage" ? `<select data-f="stage"><option value="">${esc(w.stage_none)}</option>${STAGES.map(x => `<option value="${x}"${p.stage === x ? " selected" : ""}>${esc(w["stage_" + x])}</option>`).join("")}</select>`
      : `<input data-f="${k}" maxlength="${MAX}" autocomplete="off" value="${esc(valueOf(k))}"${k === "name" ? ` placeholder="${esc(now.name)}"` : ""}>`}</label>`;
    const rows = (l) => l.map(r => (r.length > 2 ? `<div class="c3-prj-three">${r.map(f).join("")}</div>` : r.length > 1 ? `<div class="c3-prj-two">${r.map(f).join("")}</div>` : f(r[0]))).join("");
    return rows(TOP)
      + `<section class="c3-prj-imar" data-imar><h4>${esc(w.imar_t)}</h4><p class="c3-muted">${esc(w.imar_n)}</p>${imarHtml()}</section>`
      + `<details class="c3-prj-more"${was ? " open" : ""}><summary>${esc(w.more_t)} <small class="c3-prj-filled">${esc(w.filled.replace("{a}", filled()).replace("{b}", FIELDS.flat().length))}</small></summary>${rows(MORE)}`
      + `<p class="c3-muted">${esc(w.info_note)}</p><div class="c3-prj-two"><label class="c3-row"><span>${esc(w.unit)}</span><select data-f="-unit">${["m", "cm", "mm"].map(u => `<option${ed.unit === u ? " selected" : ""}>${u}</option>`).join("")}</select></label>
      <label class="c3-row"><span>${esc(w.north)} <small>°</small></span><input data-f="-north" inputmode="decimal" value="${valueOf("-north")}" placeholder="${esc(ctx.s.north_none)}"></label></div></details>`;
  }
  // a zoning value typed: on the plot, one step to undo (the setbacks given are the reader's, not the general ones)
  function setImar(k, el) {
    const o = plotObj();
    if (k === "-lift") { const d = ed.scene.doc?.audit; ed.setDoc("audit", { ...(d && typeof d === "object" && !Array.isArray(d) ? d : {}), lift: el.checked }); return; }
    if (!o) return;
    const f = k.slice(1), raw = el.value.trim(), q = o.recipe.params;
    let v = null;
    if (f === "frontEdge") v = raw === "" ? null : Number(raw);
    else if (raw) {
      v = f === "taks" || f === "kaks" ? U.parseNumber(raw) : f === "floors" ? U.parseNumber(raw) : U.parseLength(raw, ed.unit);
      const ok = v != null && (f === "kot" || (["front", "side", "rear"].includes(f) ? v >= 0 : v > 0)) && (f !== "taks" || v <= 1) && (f !== "floors" || v % 1 === 0);
      if (!ok) { ctx.toast(ctx.s.bad_value || (ctx.ui === "tr" ? "Bu değer kullanılamadı." : "That value cannot be used."), true); el.value = valueOf(k); return; }
    } else if (["front", "side", "rear"].includes(f)) { el.value = valueOf(k); return; }
    const patch = { [f]: v, ...(["front", "side", "rear"].includes(f) ? { assumed: null } : {}) };
    if (Object.entries(patch).every(([a, b]) => (q[a] ?? null) === b)) { el.value = valueOf(k); return; }
    ed.setRecipeParams(o.id, patch);
  }
  let mine = false;
  function setFact(k, v) {
    v = v.trim().slice(0, MAX);
    if (k === "name") { if (v && v !== now.name) P.rename(v); return; }
    const p = { ...facts() }; if ((p[k] || "") === v) return;
    if (v) p[k] = v; else delete p[k];
    mine = true; try { ed.setDoc("project", p); } finally { mine = false; }
  }
  // a fact taken back by an undo is said: the reader is looking at a wall, not at this panel
  let factsWas = facts(), hist = { ...ed.history };
  ed.on("history", (h) => { hist = { ...h }; });
  ed.on("doc", (k) => {
    if (k !== "project") return;
    const p = facts(), h = ed.history, stepped = h.undo !== hist.undo && h.undo + h.redo === hist.undo + hist.redo;
    const ks = Object.keys({ ...p, ...factsWas }).filter(x => w[x] && p[x] !== factsWas[x]);
    factsWas = p; if (stepped && !mine && ks.length) ctx.toast(w.undone.replace("{k}", ks.map(x => w[x]).join(", ")));
    P.refresh(); if (isOpen("info")) drawInfo(part("info").lastElementChild);
  });
  const rowSmall = (p) => `${p.id === now.id ? `<em>${esc(w.open_now)}</em> · ` : ""}${esc(when(p.updated, true))} · ${esc(U.one(w.n_objects.replace("{n}", p.count)))}`;
  const rowBtns = (p) => `${p.id === now.id ? "" : mini("open", w.open, ` aria-label="${esc(w.open + ": " + p.name)}"`)}${mini("duplicate", w.duplicate)}${mini("rename", w.rename)}${mini("remove", w.remove)}`;
  async function drawMine(box) {
    const list = await P.list().catch(() => []);
    // (a name is being typed: that row stays as it is, the others' words are put in again)
    if (box.querySelector("input")) {
      for (const p of list) { const li = box.querySelector(`[data-id="${CSS.escape(p.id)}"]`); if (!li || li.querySelector("input")) continue; li.querySelector("small").innerHTML = rowSmall(p); li.querySelector("div > span").innerHTML = rowBtns(p); }
      return;
    }
    const at = box.contains(document.activeElement) && document.activeElement.closest("[data-id]"), key = at && [at.dataset.id, document.activeElement.dataset.prj];
    box.innerHTML = list.length ? `<ul class="c3-prj-list">${list.map(p => { const here = p.id === now.id; return `<li data-id="${esc(p.id)}"${here ? ' class="here"' : ""}><button type="button" class="c3-prj-pic" data-prj="open" tabindex="-1" aria-hidden="true">${picture(p)}</button>
      <div><b title="${esc(p.name)}">${esc(p.name)}</b><small>${rowSmall(p)}</small>
      <span>${rowBtns(p)}</span></div></li>`; }).join("")}</ul>` : `<p class="c3-muted">${esc(w.none_yet)}</p>`;
    if (key) box.querySelector(`[data-id="${CSS.escape(key[0])}"] [data-prj="${key[1]}"]`)?.focus({ preventScroll: true });
  }
  async function drawVersions(box) {
    const list = await P.versions().catch(() => []);
    const at = box.contains(document.activeElement) ? document.activeElement.dataset.v : "";
    box.innerHTML = list.length ? `<p class="c3-muted">${esc(w.ver_note)}</p><ul class="c3-prj-vers">${list.map(v => `<li><div><b>${esc(when(v.at, true))}</b><small>${esc(w["ver_" + v.reason] || w.ver_auto)} · ${esc(w.n_objects.replace("{n}", v.count))}</small></div>${mini("version", w.ver_open, ` data-v="${esc(v.id)}"`)}</li>`).join("")}</ul>` : `<p class="c3-muted">${esc(w.ver_none)}</p>`;
    if (at) box.querySelector(`[data-v="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  }
  root.addEventListener("change", (e) => {
    const k = e.target.dataset?.f; if (!k || !body?.contains(e.target)) return;
    if (k === "-unit") ed.setUnit(e.target.value);
    else if (/^-(taks|kaks|hmax|floors|front|side|rear|kot|frontEdge|lift)$/.test(k)) setImar(k, e.target);
    else if (k === "-north") { const v = e.target.value.trim() ? U.parseNumber(e.target.value) : null; if (v != null || !e.target.value.trim()) ed.setNorth(v); e.target.value = ed.northGiven ? U.show(ed.north, "cm", ctx.ui, 1) : ""; }
    else setFact(k, e.target.value);
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-prj]"); if (!b || !body?.contains(b)) return;
    const li = b.closest("[data-id]"), id = li?.dataset.id, k = b.dataset.prj;
    if (k === "save") saveFile();
    if (k === "drawplot") { ed.setTool("parcel"); dock.close(); ed.canvas.focus({ preventScroll: true }); }
    if (k === "version") P.openVersion(b.dataset.v);
    if (k === "open") P.open(id);
    if (k === "duplicate") P.duplicate(id);
    if (k === "rename") renameRow(li, id);
    if (k === "remove") {
      const name = li.querySelector("b").textContent;
      dialog(() => `<p>${esc(w.remove_ask.replace("{n}", name))}</p><p class="c3-prj-dlgb"><button type="button" class="c3-mini" data-dlg="" autofocus>${esc(w.cancel)}</button><button type="button" class="c3-mini c3-danger" data-dlg="yes">${esc(w.remove)}</button></p>`,
        async () => { if (!await P.remove(id)) ctx.toast(w.remove_open, true); else if (isOpen("mine")) { await drawMine(part("mine").lastElementChild); part("mine").querySelector("summary").focus({ preventScroll: true }); } });
    }
  });
  function renameRow(li, id) {
    const b = li.querySelector("b"), was = b.textContent, i = el("input", "c3-prj-in"); i.value = was; i.maxLength = MAX; i.setAttribute("aria-label", w.name);
    b.replaceWith(i); i.focus(); i.select();
    let done = false;
    const end = async (keep) => { if (done) return; done = true; const v = i.value.trim(); i.replaceWith(b); if (keep && v && v !== was) { b.textContent = v; await P.rename(v, id); } drawMine(li.closest("[data-sec] > div")); };
    i.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(e.key === "Enter").then(() => { }); li.querySelector('[data-prj="rename"]')?.focus({ preventScroll: true }); } });
    i.addEventListener("blur", () => end(true));
  }

  // ---------- the card on an empty page ----------
  const card = el("section", "c3-prj-card"); card.hidden = true; card.dataset.tour = "start"; card.setAttribute("aria-label", w.card_t); view.append(card);
  let gone = false, cardDrawn = "";
  const wantCard = () => !gone && !!now.id && (now.kind === "fresh" || now.kind === "own") && !ctx.lesson && ed.tool === "select" && !dock.current && isEmpty();
  async function drawCard() {
    if (!wantCard()) { card.hidden = true; return; }
    const list = (await P.list().catch(() => [])).filter(p => p.id !== now.id).slice(0, 3);
    if (!wantCard()) { card.hidden = true; return; }
    const one = (k, ic) => `<button type="button" data-card="${k}">${icon(ic)}<span><b>${esc(w["card_" + k])}</b><small>${esc(w["card_" + k + "_n"])}</small></span></button>`;
    const html = `<header><h2>${esc(w.card_t)}</h2><button type="button" class="c3-mini" data-card="close" aria-label="${esc(w.close)}">✕</button></header>
      <div class="c3-prj-ways">${one("setup", "structure")}${one("blank", "wall")}${one("draw", "import")}${one("example", "roof")}</div>
      ${list.length ? `<h3>${esc(w.card_recent)}</h3><div class="c3-prj-recent">${list.map(p => `<button type="button" data-card="open" data-id="${esc(p.id)}">${picture(p)}<b>${esc(p.name)}</b><small>${esc(when(p.updated, true))}</small></button>`).join("")}</div>` : ""}
      <p>${esc(w.card_free)} · <a href="/licenses/" target="_blank" rel="noopener">${esc(w.card_lic)}</a></p>`;
    if (html !== cardDrawn) {
      // (the language changed while it was shown: the focus stays on the same choice)
      const f = relang && card.contains(document.activeElement) ? document.activeElement : null, fk = f && f.dataset.card ? `[data-card="${f.dataset.card}"]` + (f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : "") : "";
      cardDrawn = html; card.innerHTML = html;
      if (fk) card.querySelector(fk)?.focus({ preventScroll: true });
    }
    const came = card.hidden; card.hidden = false;
    // (the keyboard starts at its first choice, unless the reader is already somewhere)
    if (came && [document.body, ed.canvas, null].includes(document.activeElement)) card.querySelector("[data-card=setup]").focus({ preventScroll: true });
  }
  card.addEventListener("click", (e) => {
    const b = e.target.closest("[data-card]"), k = b?.dataset.card; if (!k) return;
    if (k === "open") { P.open(b.dataset.id); return; }
    if (k === "example") { b.disabled = true; Promise.resolve(ctx.openExample(ctx.examples[0].file)).finally(() => { b.disabled = false; }); return; }
    if (k === "draw") { root.querySelector('[data-act="import"]').click(); return; }
    gone = true; card.hidden = true;
    if (k === "setup") openAt("setup"); else { if (k === "blank") ed.setTool("wall"); ed.canvas.focus({ preventScroll: true }); }
  });
  card.addEventListener("keydown", (e) => { if (e.key === "Escape") { gone = true; card.hidden = true; ed.canvas.focus({ preventScroll: true }); e.preventDefault(); e.stopPropagation(); } });
  for (const ev of ["change", "tool", "lesson"]) ed.on(ev, () => { if (!card.hidden || wantCard()) drawCard(); });
  // the plot changed (its values, here or in its properties, an undo): the zoning block follows
  let infoWait = 0;
  for (const ev of ["change", "doc"]) ed.on(ev, () => { clearTimeout(infoWait); infoWait = setTimeout(() => { if (isOpen("info")) drawInfo(part("info").lastElementChild); }, 80); });
  ed.on("load", () => { gone = false; queueMicrotask(() => { factsWas = facts(); drawPanel(); if (!card.hidden || wantCard()) drawCard(); }); });

  // ---------- keys, commands, and what changes ----------
  ctx.keys.push((e, inField) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return false;
    const k = e.key.toLowerCase();
    if (k === "s") { if (inField) e.target.blur?.(); saveFile(); return true; }
    if (k === "o") { if (ctx.lesson) root.querySelector('[data-act="open_json"]').click(); else openAt("mine"); return true; }
    return false;
  });
  const cmd = (id, title, run, key) => ctx.commands.push({ id: "project." + id, get title() { return w[title]; }, get group() { return w.group; }, key, when: () => !ctx.lesson, run });
  cmd("new", "c_new", () => { dock.close(); P.create(); }); cmd("open", "c_open", () => openAt("mine"), "Ctrl+O"); cmd("save", "c_save", saveFile, "Ctrl+S"); cmd("info", "c_info", () => openAt("info"));
  let listTimer = 0;
  P.onState((x) => {
    const was = now; now = x;
    drawBar(); drawStrip();
    if (x.kind === "own" && x.came && x.came !== "link" && was.kind !== "own" && was.id && was.id !== x.id) ctx.toast(w[x.came === "cut" ? "copy_cut" : "copy_made"].replace("{n}", x.name));
    if (was.id !== x.id || was.kind !== x.kind) { drawCard(); drawPanel(); }
    clearTimeout(listTimer); listTimer = setTimeout(() => { for (const [id, f] of [["mine", drawMine], ["versions", drawVersions]]) if (isOpen(id)) f(part(id).lastElementChild); }, 250);
  });
  drawCard();   // (the project may have been there before this module was)

  // ---------- the language changed in place: all of it in the new words, nothing else touched ----------
  // (relang: while it is drawn again for that, the focus is kept on the same button of the strip and of the card)
  ctx.onLang(() => {
    now = P.current;   // (an untitled project's name is the word of the language: not the reader's yet)
    dock.retitle("project", { title: w.title, tip: keysIn(w.tip) });
    nameB.dataset.tipraw = w.rename_tip; nameIn.setAttribute("aria-label", w.name);
    relang = true; try { drawBar(); drawStrip(); } finally { relang = false; }
    card.setAttribute("aria-label", w.card_t);
    if (!card.hidden) { relang = true; drawCard().finally(() => { relang = false; }); }
    if (body) {
      for (const s of all()) { const h = part(s.id)?.querySelector("summary h3"); if (h) h.textContent = s.title; }
      const f = body.querySelector(".c3-prj-foot"); if (f) f.innerHTML = footHtml();
      drawPanel(true);
    }
    for (const d of dialogs) d.redraw();
  }, { order: I.ORDER.panel });
}
