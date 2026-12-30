// 3d.compu.tr: the lists panel (Listeler): rooms, doors, windows and quantities of the model, read by schedule.js,
// one tab each. A click on a row selects its things and brings them into view; what is selected in the model is
// marked in the table. Marks, room numbers and names are typed in the table. Each list goes out as CSV, by copying,
// or on a sheet (sheets.js, when it is there). Open, the panel follows the model, in idle time.
import * as S from "./schedule.js";
import { ADDS_UP, isHidden } from "./quantity.js";
import { uniqueName, pointsOf, storeyOf, withAll, worldMesh } from "./scene.js";
import * as M from "../core/mesh.js";
import * as AR from "./areas.js";
import { fileSlug } from "../core/zip.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place (i18n-live.js, docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    title: "Listeler", tip: "Mahal, kapı ve pencere listeleri, metraj: modelden okunur, CSV olarak iner.", tabs: "Listeler",
    t_rooms: "Mahaller", t_doors: "Kapılar", t_windows: "Pencereler", t_quantities: "Metraj", t_areas: "Alan / Emsal",
    a_title: "Alan ve emsal hesabı", a_storey: "Kat", a_gross: "Brüt alan", a_in: "Emsale dahil", a_out: "Emsal harici", a_net: "Net alan", a_total: "Toplam", a_far: "Emsal hesabı", a_have: "Projede", a_may: "İzin verilen", a_left: "Kalan",
    a_plot: "Parsel alanı", a_foot: "Taban alanı", a_floor: "Emsal alanı", a_none: "sınır yok", a_empty: "Henüz kat yok: Yeni bina kur ya da Kat ekle.", a_taks: "TAKS", a_kaks: "KAKS", a_noplot: "Parsel çizilmedi: TAKS ve KAKS hesaplanamaz.", a_note: "Brüt alan: duvarlarıyla birlikte katın kapladığı alan. Kat içindeki emsal harici alanlar (merdiven, asansör, tesisat) ayrıca düşülmedi.",
    storey: "Kat", search: "Ara", search_in: "Listede ara", side: "Sağda {n} sütun daha", wide: "Genişlet", narrow: "Daralt", csv: "CSV indir", copy: "Panoya kopyala", sheet: "Paftaya koy",
    csv_tip: "Excel ya da Numbers ile açılır: noktalı virgülle ayrılmış, ondalık virgüllü.", copy_tip: "Bir hesap tablosuna yapıştırılır.", sheet_tip: "Bu liste için bir pafta açar.",
    busy: "Hesaplanıyor…", failed: "Liste hesaplanamadı. Modeldeki bozuk bir gövde buna yol açmış olabilir: Taşıyıcıyı denetle ya da Gövdeyi onar.", nothing: "Aramaya uyan satır yok.", copied: "Liste kopyalandı.", copy_no: "Kopyalanamadı: tarayıcı izin vermedi.", sheeted: "Liste paftalara eklendi.", sheet_no: "Paftaya konamadı.",
    long: "En çok 6 karakter.", taken: "Bu ad başka bir yerde kullanılıyor.", mark_of: "Poz: {n}", no_of: "Mahal numarası: {n}", name_of: "Mahal adı: {n}", approx: "≈ serbest biçimden ölçüldü, yaklaşık.",
    mark: "Poz", no: "Mahal no", same: "Bu tipten {n} adet", in_list: "Listede göster", group: "Listeler", cmd: "{t} listesini aç",
  },
  en: {
    title: "Lists", tip: "Room, door and window schedules and quantities: read from the model, saved as CSV.", tabs: "Lists",
    t_rooms: "Rooms", t_doors: "Doors", t_windows: "Windows", t_quantities: "Quantities", t_areas: "Areas",
    a_title: "Areas and floor area ratio", a_storey: "Storey", a_gross: "Gross area", a_in: "Counts in FAR", a_out: "Not in FAR", a_net: "Net area", a_total: "Total", a_far: "Zoning", a_have: "In the project", a_may: "Allowed", a_left: "Left",
    a_plot: "Plot area", a_foot: "Footprint", a_floor: "Counted floor area", a_none: "no limit", a_empty: "No storeys yet: set up a building or add a storey.", a_taks: "Site coverage", a_kaks: "Floor area ratio", a_noplot: "No plot drawn: the site coverage and the floor area ratio cannot be worked out.", a_note: "Gross area: what the storey covers, its walls included. Areas inside a storey that are left out of the floor area ratio (stairs, lift, services) are not taken off.",
    storey: "Storey", search: "Search", search_in: "Search the list", side: "{n} more columns to the right", wide: "Widen", narrow: "Narrow", csv: "Save CSV", copy: "Copy to clipboard", sheet: "Put on a sheet",
    csv_tip: "Opens in Excel or Numbers: comma separated, decimal points.", copy_tip: "To paste into a spreadsheet.", sheet_tip: "Makes a sheet for this list.",
    busy: "Working it out…", failed: "The list could not be worked out. A broken solid in the model may be the cause: check the structure or repair the solid.", nothing: "No row matches the search.", copied: "List copied.", copy_no: "Not copied: the browser did not allow it.", sheeted: "The list is on the sheets.", sheet_no: "It could not be put on a sheet.",
    long: "At most 6 characters.", taken: "This is already used for another.", mark_of: "Mark: {n}", no_of: "Room number: {n}", name_of: "Room name: {n}", approx: "≈ measured from a free shape, approximate.",
    mark: "Mark", no: "Room no.", same: "{n} of this type", in_list: "Show in the list", group: "Lists", cmd: "Open the list: {t}",
  },
};
const TABS = ["rooms", "doors", "windows", "quantities", "areas"], KIND = { door: "doors", window: "windows", room: "rooms" };
const FILES = { tr: { rooms: "mahal-listesi", doors: "kapi-listesi", windows: "pencere-listesi", quantities: "metraj", areas: "alan-hesabi" }, en: { rooms: "room-schedule", doors: "door-schedule", windows: "window-schedule", quantities: "quantities", areas: "area-table" } };
export const AREA_FILE = FILES;
// a file name anyone's computer takes: "Ömer Evi" -> "omer-evi"
export const slug = (x) => fileSlug(x, "");

// is a face of this body crossed by the line from c along n (level, an axis or not), before "far"?
function crossed(m, c, n, far) {
  const u = [-n[1], n[0], 0], at = (v) => [M.dot(M.sub(v, c), u), v[2] - c[2], M.dot(M.sub(v, c), n)], v = m.v.map(at);
  if (M.maxOf(v.map(p => p[2])) < 1 || v.every(p => p[0] > 0) || v.every(p => p[0] < 0) || v.every(p => p[1] > 0) || v.every(p => p[1] < 0)) return false;
  return m.f.some(face => {
    let inside = false;
    for (const r of face) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = v[r[i]], b = v[r[j]]; if ((a[1] > 0) !== (b[1] > 0) && 0 < ((b[0] - a[0]) * -a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
    if (!inside) return false;
    const f = face[0].map(i => v[i]), k = M.norm(newell(f)); if (Math.abs(k[2]) < 1e-6) return false;
    const d = M.dot(k, f[0]) / k[2]; return d > 1 && d < far;
  });
}
const newell = (f) => f.reduce((s, a, i) => { const b = f[(i + 1) % f.length]; return [s[0] + (a[1] - b[1]) * (a[2] + b[2]), s[1] + (a[2] - b[2]) * (a[0] + b[0]), s[2] + (a[0] - b[0]) * (a[1] + b[1])]; }, [0, 0, 0]);

// ---------- Alan / Emsal: the area table a municipality asks for ----------
// Per storey its gross area (brüt), counted in FAR or not (emsale dahil / harici: a basement under the plot's level is
// not), and the rooms' net area; then the plot's figures: TAKS and KAKS, the project's and the allowed, the allowed
// footprint (TAKS x plot) and floor area (KAKS x plot) and what is left of them. Waits for the area engine.
// -> a table as schedule.js gives them ({id: "areas", cols, rows (cells by key), notes}), and areaCSV(t, lang) its file
export async function areaTable(scene, lang = "tr") {
  await AR.ready();
  const L = lang === "en" ? "en" : "tr", w = WORDS[L], n = (x) => S.fmt(x, L, 2), sts = scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
  const im = scene.objects.some(o => o.kind === "parcel") ? AR.imar(scene) : null, plotLevel = im ? im.level : 0;
  const cols = [{ key: "storey", title: w.a_storey }, { key: "gross", title: w.a_gross, unit: "m²", align: "right" }, { key: "in", title: w.a_in, unit: "m²", align: "right" }, { key: "out", title: w.a_out, unit: "m²", align: "right" }, { key: "net", title: w.a_net, unit: "m²", align: "right" }];
  const row = (texts, values, ids = [], more = {}) => { const cells = texts.slice(); cols.forEach((c, i) => { cells[c.key] = texts[i]; }); return { cells, values, ids, kind: "", storeyId: "", ...more }; };
  const counted = new Map((im ? im.all : AR.countedStoreys(scene, plotLevel).map(({ st, counted }) => ({ id: st.id, area: AR.grossArea(scene, st.id), counted }))).map(x => [x.id, x]));
  const rows = [], tot = { gross: 0, in: 0, out: 0, net: 0 };
  for (const st of sts) {
    const c = counted.get(st.id) || { area: AR.grossArea(scene, st.id), counted: true }, g = c.area / 1e4;
    const net = scene.objects.filter(o => o.kind === "room" && !isHidden(scene, o) && storeyOf(scene, o)?.id === st.id).reduce((a, o) => { try { return a + AR.roomArea(o) / 1e4; } catch { return a; } }, 0);
    const v = [st.name, g, c.counted ? g : 0, c.counted ? 0 : g, net];
    tot.gross += v[1]; tot.in += v[2]; tot.out += v[3]; tot.net += v[4];
    rows.push(row([st.name, n(g), n(v[2]), n(v[3]), n(net)], v, [st.id], { storeyId: st.id }));
  }
  if (sts.length) rows.push(row([w.a_total, n(tot.gross), n(tot.in), n(tot.out), n(tot.net)], [w.a_total, tot.gross, tot.in, tot.out, tot.net], sts.map(s => s.id), { kind: "sub" }));
  const notes = [];
  if (im) {
    const P = im.parcelArea / 1e4, lim = im.limits, may = (k) => (lim[k] != null ? lim[k] * P : null), foot = im.footprint / 1e4, area = im.gross / 1e4, left = (a, b) => (b == null ? "" : n(b - a));
    rows.push(row([w.a_far, w.a_have, w.a_may, w.a_left, ""], [w.a_far, w.a_have, w.a_may, w.a_left, ""], [], { kind: "group" }));
    rows.push(row([w.a_plot, n(P), "", "", ""], [w.a_plot, P, "", "", ""], [im.parcelId], { key: "plot" }));
    rows.push(row([w.a_taks, n(im.taks), lim.taks != null ? n(lim.taks) : w.a_none, lim.taks != null ? n(lim.taks - im.taks) : "", ""], [w.a_taks, im.taks, lim.taks ?? "", lim.taks != null ? lim.taks - im.taks : "", ""], [im.parcelId], { key: "taks" }));
    rows.push(row([w.a_foot, n(foot), may("taks") != null ? n(may("taks")) : w.a_none, left(foot, may("taks")), ""], [w.a_foot, foot, may("taks") ?? "", may("taks") != null ? may("taks") - foot : "", ""], [im.parcelId], { key: "foot" }));
    rows.push(row([w.a_kaks, n(im.kaks), lim.kaks != null ? n(lim.kaks) : w.a_none, lim.kaks != null ? n(lim.kaks - im.kaks) : "", ""], [w.a_kaks, im.kaks, lim.kaks ?? "", lim.kaks != null ? lim.kaks - im.kaks : "", ""], [im.parcelId], { key: "kaks" }));
    rows.push(row([w.a_floor, n(area), may("kaks") != null ? n(may("kaks")) : w.a_none, left(area, may("kaks")), ""], [w.a_floor, area, may("kaks") ?? "", may("kaks") != null ? may("kaks") - area : "", ""], [im.parcelId], { key: "floor" }));
  } else if (sts.length) notes.push(w.a_noplot);
  if (sts.length) notes.push(w.a_note);
  return { id: "areas", title: w.a_title, empty: w.a_empty, cols, rows, sum: null, notes, all: true };
}
// the area table as a file: every row (the totals and the plot's figures too), then its notes
export function areaCSV(t, lang = "tr") {
  const en = lang === "en", sep = en ? "," : ";", cell = (x) => { if (typeof x === "number") { const v = String(Math.round(x * 1000) / 1000); return en ? v : v.replace(".", ","); } const s = String(x ?? "").replace(/[\t\r\n]+/g, " "); return s.includes(sep) || s.includes('"') ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lines = [t.cols.map(c => c.title + (c.unit ? ` (${c.unit})` : "")), ...t.rows.map(r => r.values), ...(t.notes.length ? [[], ...t.notes.map(x => [x])] : [])];
  return "\ufeff" + lines.map(l => l.map(cell).join(sep)).join("\r\n") + "\r\n";
}

export function mount(ctx) {
  // (the words of the language now: ctx.ui and w read it when they are drawn)
  const { ed, esc, dock } = ctx, w = I.live(WORDS), low = (x) => String(x).toLocaleLowerCase(ctx.ui);
  let el = null, tab = "rooms", storey = "", query = "", wide = false, now = null, stale = true, turn = 0, timer = 0, busyTimer = 0, failed = false;
  const open = new Set(["concrete"]), $ = (q) => el.querySelector(q), shownNow = () => el && dock.current === "lists";

  // ---------- the panel ----------
  function build(body) {
    el = body; el.classList.add("c3-lst");
    // (marked: the words are put in again when the language changes, i18n-live.js)
    el.innerHTML = `<div class="c3-lst-tabs" role="tablist" aria-label="${esc(w.tabs)}" data-t-aria="lists:tabs">${TABS.map(t => `<button type="button" role="tab" id="c3-lst-t-${t}" data-lst-tab="${t}" aria-controls="c3-lst-table" data-t="lists:t_${t}">${esc(w["t_" + t])}</button>`).join("")}</div>
      <div class="c3-lst-find"><select data-lst="storey" aria-label="${esc(w.storey)}" data-t-aria="lists:storey"></select><input data-lst="find" type="search" placeholder="${esc(w.search)}" aria-label="${esc(w.search_in)}" data-t-placeholder="lists:search" data-t-aria="lists:search_in"><button type="button" class="c3-mini" data-lst="wide" aria-pressed="false">${esc(w.wide)}</button></div>
      <p class="c3-lst-say" role="status" hidden></p>
      <div class="c3-lst-more"><div class="c3-lst-scroll" id="c3-lst-table" role="tabpanel" tabindex="-1"></div><button type="button" class="c3-lst-side" data-lst="side" hidden></button></div>
      <div class="c3-lst-out"><button type="button" class="c3-lst-go" data-lst="csv" data-tipraw="${esc(w.csv_tip)}" data-t="lists:csv" data-t-tipraw="lists:csv_tip">${esc(w.csv)}</button><button type="button" class="c3-mini" data-lst="copy" data-tipraw="${esc(w.copy_tip)}" data-t="lists:copy" data-t-tipraw="lists:copy_tip">${esc(w.copy)}</button><button type="button" class="c3-mini" data-lst="sheet" data-tipraw="${esc(w.sheet_tip)}" data-t="lists:sheet" data-t-tipraw="lists:sheet_tip" hidden>${esc(w.sheet)}</button></div>`;
    el.addEventListener("click", onClick); el.addEventListener("keydown", onKey); el.addEventListener("change", onChange);
    $(".c3-lst-scroll").addEventListener("scroll", sideways, { passive: true }); new ResizeObserver(sideways).observe($(".c3-lst-scroll"));
    $("[data-lst=find]").addEventListener("input", (e) => { query = e.target.value.trim(); draw(); });
    // (a field being typed in keeps its row: the table waits, and is drawn again when the field is left)
    el.addEventListener("focusout", () => setTimeout(() => { if (stale) later(); }));
  }
  // columns that wait to the right: the edge says so, and how many
  function sideways() {
    const box = $(".c3-lst-scroll"), end = box.getBoundingClientRect().right, n = [...box.querySelectorAll("thead th")].filter(h => h.getBoundingClientRect().right > end + 4).length, b = $("[data-lst=side]");
    $(".c3-lst-more").classList.toggle("more", n > 0); b.hidden = !n; b.textContent = w.side.replace("{n}", n) + " →";
  }
  let said = "";
  const say = (k, bad) => { said = k || ""; const p = $(".c3-lst-say"); p.hidden = !k; p.textContent = k ? w[k] : ""; p.classList.toggle("bad", !!bad); };
  const typing = () => { const a = document.activeElement; return !!a && el.contains(a) && a.matches("[data-lst-edit]") && a.value !== a.defaultValue; };
  function later(ms = 200) { stale = true; if (!shownNow()) return; clearTimeout(timer); timer = setTimeout(refresh, ms); }
  async function refresh() {
    if (!shownNow() || !stale) return;
    if (ed.dragging || ed.settling || typing()) { clearTimeout(timer); timer = setTimeout(refresh, 250); return; }
    stale = false; const mine = ++turn, id = tab;
    // (only a wait worth telling is told: the first reading of the quantities, which loads the geometry engine)
    clearTimeout(busyTimer); busyTimer = setTimeout(() => { if (mine === turn) say("busy"); }, 150);
    let t = null; failed = false; const L = ctx.ui;
    try { if (id === "areas") t = await areaTable(ed.scene, L); else { if (id !== "quantities") S.keepMarks(ed, L); stale = false; [t] = await S.tables(ed.scene, L, { only: [id] }); } if (t) t.lang = L; } catch (e) { console.error("lists", e); failed = true; }
    if (mine !== turn) return;
    clearTimeout(busyTimer); say(failed ? "failed" : "", failed);
    now = t; draw();
    // (changed while it was being read: once more)
    if (stale) later();
  }
  function go(id, focus) {
    if (tab !== id) { tab = id; now = null; if (el) { query = $("[data-lst=find]").value = ""; $(".c3-lst-scroll").innerHTML = ""; } }
    drawTabs(); stale = true; refresh();
    if (focus) $(`[data-lst-tab=${id}]`).focus();
  }
  function drawTabs() {
    for (const b of el.querySelectorAll("[data-lst-tab]")) { const on = b.dataset.lstTab === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on) $(".c3-lst-scroll").setAttribute("aria-labelledby", b.id); }
    const sts = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0)), sel = $("[data-lst=storey]");
    if (!sts.some(s => s.id === storey)) storey = "";
    sel.innerHTML = `<option value="">${esc(S.WORDS[ctx.ui].all)}</option>` + sts.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join(""); sel.value = storey; sel.hidden = sts.length < 2 || tab === "areas";
    $("[data-lst=sheet]").hidden = !dock.has("sheets");
    // (the area table is the whole building's: nothing to search; it widens like the others)
    $("[data-lst=find]").hidden = tab === "areas";
  }

  // ---------- the table ----------
  const onStorey = (r) => !storey || (r.storeys ? r.storeys.includes(storey) : r.storeyId === storey);
  const passes = (r) => onStorey(r) && (!query || low([...r.cells, r.tradeName || ""].join(" ")).includes(low(query)));
  const idsOf = (r) => (storey && r.storeys ? r.ids.filter(id => inStorey(id)) : r.ids);
  const inStorey = (id) => { for (let o = ed.scene.objects.find(x => x.id === id); o; o = ed.scene.objects.find(x => x.id === o.parent)) if (o.id === storey) return true; return false; };
  function draw() {
    if (!el) return;
    drawTabs();
    const box = $(".c3-lst-scroll"), act = document.activeElement, back = box.contains(act) ? { row: act.closest("tr")?.dataset.k, edit: act.dataset.lstEdit } : null, at = [box.scrollLeft, box.scrollTop];
    for (const b of el.querySelectorAll("[data-lst=csv], [data-lst=copy], [data-lst=sheet]")) b.disabled = !now || !now.rows.length;
    if (!now) return;
    const any = now.rows.some(r => !r.kind && passes(r));
    box.innerHTML = !now.rows.length ? `<p class="c3-lst-none">${esc(now.empty)}</p>` : now.id === "areas" ? areas() : !any ? `<p class="c3-lst-none">${esc(w.nothing)}</p>` : now.id === "quantities" ? metraj() : listed();
    box.scrollLeft = at[0]; box.scrollTop = at[1]; sideways();
    if (back && back.row) { const tr = [...box.querySelectorAll("tr[data-k]")].find(x => x.dataset.k === back.row); ((back.edit && tr?.querySelector(`[data-lst-edit=${back.edit}]`)) || tr?.querySelector("button") || tr)?.focus({ preventScroll: true }); }
    markSelected();
  }
  const th = (c) => `<th scope="col" class="${c.align === "right" ? "r" : ""}"${c.tip ? ` data-tipraw="${esc(c.tip)}"` : ""}>${esc(c.title).replace(/\(.*\)/, (x) => x.replace(/ /g, "\u00a0")).replace(/^(\d+\.) /, "$1\u00a0")}${c.unit ? ` <small>${esc(c.unit)}</small>` : ""}</th>`;
  // a row that can be pressed: one stop of the Tab key for the table, the arrows go on from it
  const tr = (r, i, inner, more = "") => `<tr class="c3-lst-row" data-i="${i}" data-k="${esc(r.key || r.ids[0] + "|" + r.cells.join("|"))}" tabindex="-1"${more}>${inner}</tr>`;
  const edit = (what, val, label, max) => `<input data-lst-edit="${what}" value="${esc(val)}" maxlength="${max}" aria-label="${esc(label)}" spellcheck="false" autocomplete="off">`;
  function listed() {
    // (the rooms stand under their storey's name, which needs no column then)
    const rooms = now.id === "rooms", cols = now.cols.map((c, i) => ({ ...c, i })).filter(c => !(rooms && c.key === "storey"));
    // (how many there are stands beside the size: the panel is narrow, the rest is a scroll away)
    if (!rooms) cols.splice(3, 0, ...cols.splice(cols.findIndex(c => c.key === "total"), 1));
    let st = null, body = "";
    now.rows.forEach((r, i) => {
      if (r.kind === "sub") { if (onStorey(r) && !query) body += `<tr class="sub">${cols.map(c => `<td class="${c.align === "right" ? "r" : ""}">${esc(r.cells[c.i])}</td>`).join("")}</tr>`; return; }
      if (!passes(r)) return;
      if (rooms && r.storeyId !== st) { st = r.storeyId; body += `<tr class="head"><th scope="rowgroup" colspan="${cols.length}"><span>${esc(r.cells.storey)}</span></th></tr>`; }
      body += tr(r, i, cols.map(c => {
        const x = r.cells[c.i], cls = c.align === "right" ? ' class="r"' : c.key === "where" ? ' class="long"' : "";
        if (c.key === "mark" || c.key === "no") return `<td class="mk">${edit(c.key, x, w[c.key === "no" ? "no_of" : "mark_of"].replace("{n}", x), 6)}</td>`;
        if (c.key === "name") return `<td class="nm">${edit("name", x, w.name_of.replace("{n}", x), 60)}</td>`;
        if (c.key === "draw") return `<td class="dr">${picture(r.draw)}</td>`;
        return `<td${cls}>${esc(x)}</td>`;
      }).join(""));
    });
    const sum = now.sum && !storey && !query ? `<tfoot><tr>${cols.map(c => `<td class="${c.align === "right" ? "r" : ""}">${esc(now.sum[c.i])}</td>`).join("")}</tr></tfoot>` : "";
    return `<table class="${rooms ? "rooms" : "types"}"><thead><tr>${cols.map(th).join("")}</tr></thead><tbody>${body}</tbody>${sum}</table>`;
  }
  // the area table: storeys, their total, then the plot's figures under their own heading
  function areas() {
    const cols = now.cols, cell = (c, x) => `<td class="${c.align === "right" ? "r" : ""}">${esc(x)}</td>`;
    const body = now.rows.map((r, i) => r.kind === "group" ? `<tr class="head"><th scope="rowgroup">${esc(r.cells[0])}</th>${cols.slice(1).map((c, k) => `<th scope="col" class="r">${esc(r.cells[k + 1])}</th>`).join("")}</tr>`
      : r.kind === "sub" ? `<tr class="sub">${cols.map((c, k) => cell(c, r.cells[k])).join("")}</tr>` : tr(r, i, cols.map((c, k) => cell(c, r.cells[k])).join(""))).join("");
    return `<table class="areas"><thead><tr>${cols.map(th).join("")}</tr></thead><tbody>${body}</tbody></table>${now.notes.map(x => `<p class="c3-lst-note">${esc(x)}</p>`).join("")}`;
  }
  // the elevations all at one scale: 2,40 m is 52 px
  const picture = (d) => (d ? `<svg viewBox="-14 -4 ${d.w + 28} ${d.h + 8}" width="${Math.round((d.w + 28) * 0.21)}" height="${Math.round((d.h + 8) * 0.21)}" aria-hidden="true">${d.body}</svg>` : "");
  const amount = (list) => [...new Set(list.map(r => r.unit))].map(u => { const same = list.filter(r => r.unit === u), q = same.reduce((a, r) => a + r.values[2], 0), whole = same.every(r => Number.isInteger(r.values[2])) && !/^m/.test(u); return (same.some(r => r.approx) ? "≈ " : "") + (whole ? String(q) : S.fmt(q, ctx.ui)) + " " + u; }).join(" · ");
  function metraj() {
    const trades = [...new Set(now.rows.map(r => r.trade))], cols = now.cols;
    let body = "";
    for (const t of trades) {
      const rows = now.rows.map((r, i) => ({ r, i })).filter(x => x.r.trade === t && !x.r.kind && passes(x.r)); if (!rows.length) continue;
      const on = open.has(t) || !!query, list = rows.map(x => x.r), one = new Set(list.map(r => r.cells.item)).size === 1;
      // (layers over one another, and pipes with gutters, are not added up)
      const total = one || (ADDS_UP.has(t) && !["roof", "railing"].includes(t)) ? amount(list) : "";
      body += `<tr class="head" data-k="t|${t}"><th scope="rowgroup" colspan="${cols.length}"><button type="button" data-lst-fold="${t}" aria-expanded="${on}"><i aria-hidden="true"></i><span>${esc(list[0].tradeName)}</span><b>${esc(total)}</b></button></th></tr>`;
      if (on) body += rows.map(({ r, i }) => tr(r, i, `<td>${esc(r.cells.item)}</td><td>${esc(r.cells.storey)}</td><td class="r">${esc(r.cells.qty)}</td><td>${esc(r.cells.unit)}</td>`, ` data-tipraw="${esc(r.rule)}"`)).join("");
    }
    return `<table class="qty"><thead><tr>${cols.map(th).join("")}</tr></thead><tbody>${body}</tbody></table>${[...now.notes, ...(now.rows.some(r => r.approx) ? [w.approx] : [])].map(n => `<p class="c3-lst-note">${esc(n)}</p>`).join("")}`;
  }
  // the Tab key stops at one row (and the cells typed in on it), not at every one
  const rove = (rows, stop) => { for (const x of rows) for (const y of [x, ...x.querySelectorAll("input")]) y.tabIndex = x === stop ? 0 : -1; };
  // the rows of what is selected in the model
  function markSelected(show) {
    if (!shownNow() || !now) return;
    const sel = new Set(); for (const x of ed.selection) for (let o = ed.scene.objects.find(q => q.id === x.id); o && o.kind !== "storey"; o = ed.scene.objects.find(q => q.id === o.parent)) sel.add(o.id);
    let first = null; const rows = [...el.querySelectorAll(".c3-lst-row")];
    for (const x of rows) { const on = now.rows[x.dataset.i].ids.some(id => sel.has(id)); x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); if (on && !first) first = x; }
    const stop = rows.includes(document.activeElement) ? document.activeElement : first || rows[0]; rove(rows, stop);
    if (show && first && !el.contains(document.activeElement)) first.scrollIntoView({ block: "nearest" });
  }
  // A thing the reader would not see from here (the section took it away, or a wall stands before it in an
  // elevation) is shown in the plan of its storey; things on several storeys in perspective, the cut closed
  function bring(ids) {
    const objs = ed.scene.objects.filter(o => ids.includes(o.id)), sc = ed.section, flat = ed.view === "front" || ed.view === "right";
    const plan = ed.scene.view?.name === "plan", side = (p) => M.dot(sc.n, M.sub(p, sc.p)), boxes = objs.map(o => pointsOf(ed.scene, o)).filter(p => p.length).map(p => M.bounds(p));
    if (!boxes.length || (!sc && !flat)) return;
    const n = sc && flat && Math.abs(sc.n[2]) < 0.5 ? sc.n : ed.view === "front" ? [0, -1, 0] : [1, 0, 0], own = new Set(withAll(ed.scene, ids).map(o => o.id));
    const solid = flat ? ed.scene.objects.filter(o => ["wall", "slab", "column", "beam", "stairs"].includes(o.kind) && !own.has(o.id) && !isHidden(ed.scene, o)).map(o => worldMesh(o)).filter(m => m.f.length) : [];
    const seen = boxes.some(b => {
      const c = M.mul(M.add(b.lo, b.hi), 0.5), gone = sc && [b.lo, b.hi].every(p => side(p) > -1); if (gone) return false;
      const far = sc && M.dot(n, sc.n) > 0.99 ? -side(c) : 1e5;
      return !solid.some(m => crossed(m, c, n, far));
    });
    if (seen) return;
    const sts = [...new Set(objs.map(o => storeyOf(ed.scene, o)?.id || ""))];
    if (sts.length === 1 && sts[0]) { if (ed.inside !== sts[0]) ed.enter(sts[0]); ed.setView("plan"); }
    else { if (ed.inside) ed.enter(""); if (plan) ed.setView("persp"); ed.clearSection(); ed.setView("persp"); }
  }
  function press(tr) {
    const r = now.rows[tr.dataset.i];
    // (the area table: a storey's row goes into it; the plot's figures show the plot)
    if (now.id === "areas") { if (r.storeyId) { ed.enter(r.storeyId); if (ed.view !== "plan") ed.setView("plan"); ed.frameNext?.(); } else if (r.ids[0]) ed.showThings([r.ids[0]]); return; }
    const ids = idsOf(r).filter(id => ed.scene.objects.some(o => o.id === id)); if (!ids.length) return;
    bring(ids);
    ed.select(ids); ed.frameAll();
  }

  // ---------- what the reader does ----------
  function onClick(e) {
    const t = e.target.closest("[data-lst-tab]"), f = e.target.closest("[data-lst-fold]"), b = e.target.closest("button[data-lst]"), tr = e.target.closest(".c3-lst-row");
    if (t) go(t.dataset.lstTab);
    else if (f) { const k = f.dataset.lstFold; open.has(k) ? open.delete(k) : open.add(k); draw(); }
    else if (b) ({ side: () => { const x = $(".c3-lst-scroll"); x.scrollBy({ left: Math.max(80, x.clientWidth - 200), behavior: "smooth" }); }, wide: () => widen(!wide), csv: save, copy, sheet: toSheet })[b.dataset.lst]();
    else if (tr && !e.target.closest("input")) { tr.focus({ preventScroll: true }); press(tr); }
  }
  function onKey(e) {
    const t = e.target;
    const used = () => { e.preventDefault(); e.stopPropagation(); };
    if (t.matches("[data-lst-tab]") && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) { const i = TABS.indexOf(tab); go(TABS[e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length], true); used(); return; }
    if (t.matches("[data-lst-edit]")) {
      if (e.key === "Enter") { t.blur(); el.contains(document.activeElement) || t.closest("tr")?.focus({ preventScroll: true }); used(); }
      else if (e.key === "Escape") { if (t.value !== t.defaultValue) t.value = t.defaultValue; const row = t.closest("tr"); t.blur(); row?.focus({ preventScroll: true }); used(); }
      return;
    }
    if (t.matches("[data-lst=find]") && e.key === "Escape" && t.value) { t.value = query = ""; draw(); used(); return; }
    const stops = [...el.querySelectorAll(".c3-lst-row, [data-lst-fold]")], at = stops.indexOf(t);
    if (at < 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { const n = stops[at + (e.key === "ArrowDown" ? 1 : -1)]; if (n) { if (n.matches("tr")) rove(stops.filter(x => x.matches("tr")), n); n.focus(); } used(); }
    else if (t.matches("tr") && (e.key === "Enter" || e.key === " ")) { press(t); used(); }
    else if (t.matches("tr") && e.key === "F2") { const f = t.querySelector("[data-lst-edit]"); if (f) { f.focus(); f.select(); } used(); }
  }
  function onChange(e) {
    const t = e.target;
    if (t.dataset.lst === "storey") { storey = t.value; draw(); return; }
    if (!t.dataset.lstEdit || !now) return;
    const r = now.rows[t.closest("tr").dataset.i], v = t.value.trim();
    if (t.dataset.lstEdit === "name") {
      const o = ed.scene.objects.find(x => x.id === r.ids[0]); if (!v || !o || v === o.name) { t.value = t.defaultValue; return; }
      t.defaultValue = t.value; ed.edit(o.id, (x) => { x.name = uniqueName(ed.scene.objects.filter(y => y !== x), v.slice(0, 60)); }); return;
    }
    const why = t.dataset.lstEdit === "no" ? S.setRoomMark(ed, r.ids[0], v, ctx.ui) : S.setMark(ed, r.key, v, ctx.ui);
    if (why) { ctx.toast(w[why], true); t.value = t.defaultValue; return; }
    t.defaultValue = t.value; ctx.drawProps(true); later(0);
  }
  function widen(on) {
    wide = on; const b = $("[data-lst=wide]"); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? w.narrow : w.wide;
    el.closest(".c3-dock").classList.toggle("c3-lst-wide", on && shownNow());
  }
  const fileName = () => (slug(ed.scene.doc?.project?.name || ctx.project?.current?.name) || ctx.fileBase()) + "_" + FILES[now?.lang || ctx.ui][tab] + ".csv";
  function save() { if (!now) return; const f = fileName(); const L = now.lang || ctx.ui; ctx.download(new Blob([now.id === "areas" ? areaCSV(now, L) : S.toCSV(now, L, { storeyId: storey || null })], { type: "text/csv;charset=utf-8" }), f); say2(f); }
  // a file went out: said, with its name (the shell's toast; neutral)
  const say2 = (f) => { const t = (ctx.ui === "en" ? "Downloaded: " : "İndirildi: ") + f; if (/tone/.test(String(ctx.toast))) ctx.toast(t, { tone: "ok" }); else ctx.toast(t); };
  async function copy() {
    if (!now) return;
    const L = now.lang || ctx.ui, text = now.id === "areas" ? areaCSV(now, L).replace(/^\ufeff/, "").replace(L === "en" ? /,/g : /;/g, "\t") : S.toText(now, L, { sep: "\t", storeyId: storey || null });
    try { await navigator.clipboard.writeText(text); ctx.toast(w.copied); }
    catch {
      // (without the clipboard's permission: a hidden field, the old way)
      const a = document.createElement("textarea"), had = document.activeElement; a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
      const ok = document.execCommand("copy"); a.remove(); had?.focus(); ctx.toast(ok ? w.copied : w.copy_no, !ok);
    }
  }
  async function toSheet() {
    try { S.keepMarks(ed, ctx.ui); const m = await import("./sheets.js"); await m.addSheet(ctx, { type: "table", ref: tab }); ctx.toast(w.sheeted); }
    catch (e) { console.error("lists: sheet", e); ctx.toast(w.sheet_no, true); }
  }

  dock.add({ id: "lists", order: 60, title: w.title, tip: w.tip, mount: build,
    onOpen() { if (wide) widen(true); go(tab); }, onClose() { clearTimeout(timer); clearTimeout(busyTimer); turn++; el?.closest(".c3-dock").classList.remove("c3-lst-wide"); stale = true; } });
  ed.on("change", () => later()); ed.on("healed", () => later()); ed.on("load", () => { now = null; storey = ""; later(0); });
  ed.on("select", () => { if (shownNow()) markSelected(true); });
  // from elsewhere (the properties, the command search): the panel opened at a list, and at a thing in it
  function show(id) { tab = id; dock.open("lists"); go(id); }
  ctx.lists = { open: show };
  // (over a reload of the page: the list that was open, its storey)
  ctx.keep?.("lists", { get: () => ({ tab, storey }), set(x) { if (TABS.includes(x?.tab)) tab = x.tab; if (typeof x?.storey === "string" && (!x.storey || ed.scene.objects.some(o => o.id === x.storey))) storey = x.storey; } });
  // ---------- the language changed (i18n-live.js) ----------
  // The marked words go in again; the tables are read again in the new words (their cells carry them) and drawn
  // with what they keep: the tab, the storey, the search, the open trades, the scroll, the row with the focus. A
  // field being typed in keeps its row as after any change: the table waits until it is left.
  I.addTable("lists", WORDS);
  ctx.onLang?.(() => {
    dock.retitle("lists", { title: w.title, tip: w.tip });
    if (!el) return;
    I.apply(el); $("[data-lst=wide]").textContent = wide ? w.narrow : w.wide; sideways();
    if (said) say(said, said === "failed");
    if (shownNow()) { drawTabs(); later(0); } else stale = true;
  }, { order: I.ORDER.panel });
  ctx.root.addEventListener("click", (e) => { const b = e.target.closest("[data-lst-open]"); if (b) show(b.dataset.lstOpen || tab); });
  for (const t of TABS) ctx.commands.push({ id: "lists_" + t, get title() { return w.cmd.replace("{t}", w["t_" + t]); }, get group() { return w.group; }, when: () => !ctx.lesson, run: () => show(t) });

  // ---------- the mark of the door, window or room that is selected ----------
  ctx.sections.push({
    when: (o) => !!o && !!KIND[o.kind] && !ctx.lesson && !isHidden(ed.scene, o),
    html(o) {
      const all = S.marks(ed.scene, ctx.ui), m = all.get(o.id); if (!m) return "";
      const n = o.kind === "room" ? 0 : [...all.values()].filter(x => x === m).length;
      return `<p class="c3-lst-mark"><span>${esc(o.kind === "room" ? w.no : w.mark)}</span><b>${esc(m)}</b>${n > 1 ? `<small>${esc(w.same.replace("{n}", n))}</small>` : ""}<button type="button" class="c3-mini" data-lst-open="${KIND[o.kind]}">${esc(w.in_list)}</button></p>`;
    },
  });
}
