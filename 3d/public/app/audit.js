// 3d.compu.tr: Denetim, the project's one check (rules.js) as a panel that stays open: the zoning table with its
// limits, then what was found, a row each. A row shows its thing in the model; the arrows step through them.
// It runs by itself after a change, when the page is idle: at once with the panel open, else every 5 s at most
// for the badge on the route's button. And what a thing says of itself for the checks, in the properties: site
// works, a storey counted or not, what a room, a door or a stair is for (o.data.site, emsal, use).
//   scene.doc.audit   {lift: true (the building has one), accepted: [{rule, id, note, was}]}  (was: what was
//                     measured when it was accepted; a worse figure brings the row back)
//   ctx.audit         {counts() -> {engel, uyari, veri, bilgi, kept (against a rule, accepted with a reason)} (null before the first run), open(), rows()}
import * as Q from "./rules.js";
import * as U from "../core/units.js";
import * as R from "./recipes.js";
import * as AR from "./areas.js";
import * as SC from "./scene.js";
import * as K from "./kinds.js";
import { fileSlug } from "../core/zip.js";
import { say } from "./context.js";
import * as I from "./i18n-live.js";
// the check list's PDF: "iki-katli-ev_denetim-listesi.pdf"
export const listFile = (project, printed) => `${fileSlug(project)}_${fileSlug(printed, "liste")}.pdf`;

export const css = true;
// it follows a change of the language in place (i18n-live.js, docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    title: "Denetim", tip: "Projeyi imar, mahal, merdiven, kapı, korkuluk ve taşıyıcı kurallarına göre denetler; satıra tıklayınca eleman modelde gösterilir.",
    engel: "Aykırılık", uyari: "Uyarı", veri: "Veri eksik", bilgi: "Bilgi", looked: "Bakılan {n} kural · {v} veri eksik", wait: "Denetleniyor…", level_tip: "Yalnız bunları listeler; yeniden basınca hepsi gelir.",
    again: "Yeniden denetle", pdf: "PDF indir", pdf_tip: "Denetim listesi bir PDF dosyası olarak iner", col_level: "Düzey", col_item: "Eleman", col_rule: "Kural ve bulgu", col_source: "Kaynak", pdf_failed: "PDF yazılamadı.", lift: "Asansör var", f_storey: "Kat", f_group: "Konu", all_storeys: "Bütün katlar", all_groups: "Bütün konular", none_here: "Bu süzgeçte satır yok.",
    ok: "Bakılan {n} kuralda sorun görülmedi.", ok_but: "Denetim tamam değil: {v} veri eksik. Bakılabilen {n} kuralda sorun görülmedi.", kept: "{n} aykırılık gerekçesiyle kabul edildi.", note_must: "Aykırılığı kabul etmek için gerekçesini yazın.", no_frame: "Denetlenecek taşıyıcı yok.", foot: "Ön kontroldür; idarenin ve mühendisin incelemesinin yerine geçmez. PAİY, 1 Temmuz 2026 metni.", list: "Bulunanlar",
    unsettled: "madde metni kesinleşmedi: yalnız uyarı", unsettled_tip: "Bu kuralın sayısı ya da ölçme biçimi kesinleşmedi; bu yüzden yalnız uyarı verir.", more: "{a} ve {n} eleman daha", in_storeys: "{n} katta",
    accept: "Kabul et (gerekçeyle)", note: "Gerekçe", fx_imar: "İmar durumunu düzelt", fx_risers: "Basamak sayısını aç", col_have: "Projede", col_may: "İzin verilen", plot_go: "Parseli göster", save: "Kaydet", cancel: "Vazgeç", accepted: "Kabul edilenler ({n})", undo_accept: "Geri al", no_note: "not yok", rules: "Bakılan kurallar ({n})", r_ok: "sorun yok", r_rows: "{n} satır", r_none: "bakılacak bir şey yok",
    fx_door: "{n} cm net yap", fx_stairs: "{n} rıht yap", fx_sill: "Denizliği 90 cm yap", fx_limit: "Sınırı gir", fx_front: "Kenarı seç", fx_use: "Kullanım seç", fx_name: "Ad ver", fx_north: "Kuzeyi gir", fx_plot: "Parsel çiz", fx_room: "Mahal ekle", fx_stair: "Merdiven koy", fx_wall: "Duvar çiz", fx_doorway: "Kapı koy", fx_project: "Proje bilgileri", fx_site: "Binaya say", fx_out: "Emsale sayma", fx_setbacks: "Değerler doğru", fx_storey: "Zemin kata al", fx_roof: "Kalkan duvarını ör", fx_roofslab: "Çatı döşemesi koy", roofslab_done: "Çatı döşemesi kondu, çatı onun üstüne oturdu. Geri al ile eski haline döner.", storey_done: "Zemin kat açıldı, çizilenler ona alındı.", setbacks_done: "Çekmeler doğrulandı.", im_eaves: "saçakla {m}", im_bare: "henüz döşeme ya da duvar yok",
    done: "Düzeltildi. Geri al ile eski haline döner.", stairs_done: "Merdiven {n} rıhta bölündü, kolu uzadı: üstteki boşluğu ve sahanlığı gözden geçirin.", stairs_kept: "Merdiven {n} rıhta bölündü, kol boyu aynı kaldı.", stairs_short: "{n} rıht {have} kola sığmaz (en az {need}). Hiçbir şey değişmedi.", stairs_grow: "Kolu uzat", stairs_clash: "Uzarsa şunların içinden geçer: {w}. Bu bir aykırılık olur.", stairs_anyway: "Yine de uzat", bad_setback: "Çekme 0 ya da daha büyük bir uzunluk olmalı.", unhidden: "Gizli eleman gösterildi.",
    im_plot: "Parsel alanı", im_foot: "Taban alanı", im_taks: "TAKS", im_kaks: "KAKS", im_kaks_note: "KAKS: brüt alan / parsel; emsal harici alanlar düşülmedi.", im_left: "{a} kaldı", im_h: "Yükseklik, son tavan döşemesine", im_ridge: "Mahya, döşemeden", im_top: "En yüksek nokta, kottan", im_kot: "Kot alınan nokta", im_edges: "Çekme: gereken / ölçülen", im_storeys: "Katlar", im_none: "sınır girilmedi", front: "Ön", side: "Yan", rear: "Arka", near: "en yakın: {n}", counted: "emsale dahil", not_counted: "emsal harici",
    line_ok: "İmar: sorun görülmedi", line: "İmar: {t}", n_engel: "{n} aykırılık", n_uyari: "{n} uyarı", n_veri: "{n} veri eksik", open_check: "Taşıyıcıyı denetle",
    use_t: "Kullanım", use_auto: "Kendiliğinden: {u}", use_unknown: "belirsiz", u_salon: "Oturma odası, salon", u_yatak: "Yatak odası", u_mutfak: "Mutfak", u_banyo: "Banyo", u_wc: "Tuvalet", u_hol: "Hol, koridor", u_diger: "Diğer", use_door: "Yeri", u_ic: "İç kapı", u_daire: "Daire girişi", u_bina: "Bina girişi", u_konut_ici: "Konut içi", u_ortak: "Ortak merdiven", use_stair: "Kullanım",
    net: "Net geçiş {m}", net_min: "en az {l}", rs_side: "Dar kenar", rs_area: "Net alan", rs_h: "Temiz yükseklik", printed: "Denetim listesi", parcel: "Ada / parsel", unnamed: "Adsız proje", group: "Proje",
    site_t: "Çevre işi", site_l: "Çevre işi (emsale ve çekmeye girmez)", site_guess: "Katlarda durmadığı için çevre işi sayıldı.",
    emsal_l: "Emsale dahil", emsal_auto_y: "Kendiliğinden: evet", emsal_auto_n: "Kendiliğinden: hayır", emsal_y: "Evet", emsal_n: "Hayır",
    why_over: "Tavanı parselin üstünde: sayılır.", why_under: "Tavanı parselin altında: sayılmaz.", why_evet: "Siz dahil ettiniz.", why_hayir: "Siz hariç tuttunuz.",
  },
  en: {
    title: "Check", tip: "Checks the project against the zoning, room, stair, door, guard and structure rules; a click on a row shows the thing in the model.",
    engel: "Breaches", uyari: "Warnings", veri: "Data missing", bilgi: "Notes", looked: "{n} rules looked at · {v} data missing", wait: "Checking…", level_tip: "Lists only these; press again for all.",
    again: "Check again", pdf: "Download PDF", pdf_tip: "The audit list is downloaded as a PDF file", col_level: "Level", col_item: "Element", col_rule: "Rule and finding", col_source: "Source", pdf_failed: "The PDF could not be written.", lift: "It has a lift", f_storey: "Storey", f_group: "Subject", all_storeys: "All storeys", all_groups: "All subjects", none_here: "No rows with this filter.",
    ok: "No problems seen in the {n} rules looked at.", ok_but: "The check is not complete: {v} data missing. No problems seen in the {n} rules that could be looked at.", kept: "{n} breaches accepted with a reason.", note_must: "To accept a breach, write the reason.", no_frame: "There is no structure to check.", foot: "A pre-check: it does not replace the review of the authority and the engineer. PAİY as of 1 July 2026.", list: "Found",
    unsettled: "the article is not settled: a warning only", unsettled_tip: "The figure of this rule or the way it is measured is not settled yet, so it only warns.", more: "{a} and {n} more", in_storeys: "on {n} storeys",
    accept: "Accept with a reason", note: "Reason", fx_imar: "Correct the zoning values", fx_risers: "Open the riser count", col_have: "In the project", col_may: "Allowed", plot_go: "Show the plot", save: "Save", cancel: "Cancel", accepted: "Accepted ({n})", undo_accept: "Take back", no_note: "no note", rules: "Rules looked at ({n})", r_ok: "no problem", r_rows: "{n} rows", r_none: "nothing to look at",
    fx_door: "Make it {n} cm clear", fx_stairs: "Make it {n} risers", fx_sill: "Raise the sill to 90 cm", fx_limit: "Give the limit", fx_front: "Choose the edge", fx_use: "Choose a use", fx_name: "Name it", fx_north: "Give the north", fx_plot: "Draw the plot", fx_room: "Add a room", fx_stair: "Place a stair", fx_wall: "Draw walls", fx_doorway: "Place a door", fx_project: "Project details", fx_site: "Count it in", fx_out: "Leave it out", fx_setbacks: "They are right", fx_storey: "Put it on a ground floor", fx_roof: "Build the gable wall", fx_roofslab: "Add a roof slab", roofslab_done: "A roof slab is cast and the roof sits on it. Undo takes it back.", storey_done: "A ground floor was made and what is drawn is on it.", setbacks_done: "Setbacks confirmed.", im_eaves: "{m} with eaves", im_bare: "no slab or wall yet",
    done: "Corrected. Undo brings it back.", stairs_done: "The stair has {n} risers now and its flight is longer: look at the well above and the landing.", stairs_kept: "The stair has {n} risers now, in the same flight length.", stairs_short: "{n} risers do not fit a {have} flight (it needs at least {need}). Nothing was changed.", stairs_grow: "Lengthen the flight", stairs_clash: "Longer, it would run through {w}: that is a breach.", stairs_anyway: "Lengthen anyway", bad_setback: "A setback is a length of 0 or more.", unhidden: "A hidden thing was shown.",
    im_plot: "Plot area", im_foot: "Footprint", im_taks: "Site coverage", im_kaks: "Floor area ratio", im_kaks_note: "Floor area ratio: gross area / plot; exempt areas are not taken off.", im_left: "{a} left", im_h: "Height, to the last ceiling slab", im_ridge: "Ridge, over that slab", im_top: "Highest point, from the datum", im_kot: "Datum level", im_edges: "Setbacks: needed / measured", im_storeys: "Storeys", im_none: "no limit given", front: "Front", side: "Side", rear: "Rear", near: "nearest: {n}", counted: "counts in FAR", not_counted: "not in FAR",
    line_ok: "Zoning: no problems seen", line: "Zoning: {t}", n_engel: "{n} breaches", n_uyari: "{n} warnings", n_veri: "{n} data missing", open_check: "Check the structure",
    use_t: "Use", use_auto: "By itself: {u}", use_unknown: "not known", u_salon: "Living room", u_yatak: "Bedroom", u_mutfak: "Kitchen", u_banyo: "Bathroom", u_wc: "Toilet", u_hol: "Hall, corridor", u_diger: "Other", use_door: "Where", u_ic: "Inside door", u_daire: "Dwelling entrance", u_bina: "Building entrance", u_konut_ici: "Inside a dwelling", u_ortak: "Shared stair", use_stair: "Use",
    net: "Clear width {m}", net_min: "at least {l}", rs_side: "Shorter side", rs_area: "Net area", rs_h: "Clear height", printed: "Check list", parcel: "Block / plot", unnamed: "Unnamed project", group: "Project",
    site_t: "Site works", site_l: "Site works (left out of the floor area ratio and setbacks)", site_guess: "Taken for site works, as it stands on no storey.",
    emsal_l: "Counts in the floor area ratio", emsal_auto_y: "By itself: yes", emsal_auto_n: "By itself: no", emsal_y: "Yes", emsal_n: "No",
    why_over: "Its ceiling is over the plot: it counts.", why_under: "Its ceiling is under the plot: it does not count.", why_evet: "You counted it in.", why_hayir: "You left it out.",
  },
};

const LIMITS = ["taks", "kaks", "hmax", "kot"], fill = (t, v) => U.one(t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ""));
// a level's mark: its shape says it as well as its colour
const MARK = { engel: '<path d="M8 1.5h0l6.5 6.5L8 14.5 1.5 8z"/><path class="k" d="M8 4.6v4M8 10.9v.1"/>', uyari: '<path d="M8 2l6.6 12H1.4z"/><path class="k" d="M8 6.3v3.6M8 11.9v.1"/>', veri: '<circle class="o" cx="8" cy="8" r="6" stroke-dasharray="2.6 2.1"/>', bilgi: '<circle class="o" cx="8" cy="8" r="6"/><path class="t" d="M8 7.4v3.8M8 4.9v.1"/>' };
const mark = (l) => `<svg class="c3-aud-m" data-l="${l}" viewBox="0 0 16 16" aria-hidden="true">${MARK[l]}</svg>`;

export function mount(ctx) {
  // (the words of the language now: ctx.ui and these read it when they are drawn)
  const { ed, esc, dock } = ctx, w = I.live(WORDS), qw = I.live(Q.WORDS);
  const by = (id) => ed.scene.objects.find(o => o.id === id), plotOf = () => ed.scene.objects.find(o => o.kind === "parcel" && o.recipe);
  const m2 = (cm2) => ctx.areaText(cm2), m = (cm) => { const x = (cm / 100).toFixed(2); return (ctx.ui === "tr" ? x.replace(".", ",") : x) + " m"; }, nr = (x) => U.show(x, "cm", ctx.ui, 2);
  let printing = false, last = null, body = null, storey = "", group = "", level = "", timer = 0, lastRun = 0, asking = null, at = "";
  const doc = () => { const d = ed.scene.doc?.audit; return d && typeof d === "object" && !Array.isArray(d) ? d : {}; };
  const accepted = () => (Array.isArray(doc().accepted) ? doc().accepted.filter(x => x && typeof x === "object" && typeof x.rule === "string") : []);
  // (sub: the edge of the plot a row is about)
  const isOf = (r, x) => x.rule === r.rule && (!x.sub || x.sub === r.sub) && (r.ids.length ? r.ids.includes(x.id) : !x.id);
  const save = (patch) => ed.setDoc("audit", { ...doc(), ...patch });

  // ---------- running ----------
  const isOpen = () => dock.current === "audit", idle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 30);
  function later() {
    if (timer || ctx.lesson) return;
    timer = setTimeout(() => idle(() => { timer = 0; if (ed.dragging || ed.settling) later(); else run(); }), isOpen() ? 250 : Math.max(400, 5000 - (performance.now() - lastRun)));
  }
  async function run() {
    if (ctx.lesson) return;
    clearTimeout(timer); timer = 0;
    try { await AR.ready(); } catch (e) { console.warn("audit: " + e.message); return; }
    // (the walls cut for their windows first: editor.js cutReady)
    try { await ed.cutReady?.(); } catch { }
    if (ed.dragging) { later(); return; }   // (a drag began while the engine loaded)
    let structure = null; try { structure = ed.checkStructure(true); } catch (e) { console.error("audit: structure", e); }
    last = Q.check(ed.scene, { lang: ctx.ui, structure }); last.lang = ctx.ui; lastRun = performance.now();
    for (const f of last.failed) console.error("audit: rule " + f.rule, f.error);
    // (nothing against a rule and nothing to look at: a tick, which the shell shows when it knows the tone)
    const c = last.counts; dock.badge("audit", c.engel ? String(c.engel) : c.uyari ? String(c.uyari) : last.frame && !c.veri ? "✓" : "", c.engel ? "bad" : c.uyari ? "warn" : "ok");
    draw();
    if (!ed.selection.length) ctx.drawProps(true);     // (the line on zoning in the scene's own panel)
  }

  // ---------- the panel ----------
  const key = (r) => r.rule + ":" + (r.sub ? r.sub + ":" : "") + (r.ids[0] || "");
  const title = (r) => { const n = r.ids.map(by).filter(Boolean).map(o => o.name); return !n.length ? (r.group === "imar" || r.rule === "plot" ? qw.n_plot : r.rule === "project" || r.rule === "parcel_no" ? qw.n_project : qw.n_scene) : n.length === 1 ? n[0] : fill(w.more, { a: n[0], n: n.length - 1 }); };
  const place = (r) => (r.storeys.length > 1 ? fill(w.in_storeys, { n: r.storeys.length }) : r.storeyId && r.ids[0] !== r.storeyId ? by(r.storeyId)?.name || "" : "");
  const shown = () => (last ? last.rows.filter(r => (!level || r.level === level) && (!group || r.group === group) && (!storey || r.storeys.includes(storey))) : []);
  const stairParts = (id) => ed.scene.objects.some(o => o.parent === id && o.kind !== "railing");
  // what can be done about a row: {label, auto} (auto: corrected here in one step)
  function fixOf(r) {
    const f = r.fix; if (!f) return null;
    if (f.act === "door") return { label: fill(w.fx_door, { n: Math.round(f.net) }), auto: true };
    // (a stair already on its landing beams is not stretched under them)
    if (f.act === "stairs") return r.ids.some(stairParts) ? null : { label: fill(w.fx_stairs, { n: f.risers }), auto: true };
    if (f.act === "sill") return { label: w.fx_sill, auto: true };
    if (f.act === "site") return { label: f.value ? w.fx_out : w.fx_site, auto: true };
    if (["setbacks", "storey", "roof", "roofslab"].includes(f.act)) return { label: w["fx_" + f.act], auto: true };
    if (f.act === "field") return { label: f.field === "frontEdge" ? w.fx_front : w.fx_limit };
    if (f.act === "imar") return { label: w.fx_imar };
    if (f.act === "dock") return dock.has(f.dock) ? { label: w.fx_project } : null;
    return { label: { use: w.fx_use, name: w.fx_name, north: w.fx_north, tool: { parcel: w.fx_plot, stairs: w.fx_stair, wall: w.fx_wall, door: w.fx_doorway }[f.tool] || w.fx_room }[f.act] };
  }
  // a breach of the zoning is mended (the values, or the drawing), not accepted: a permit cannot waive it
  const waivable = (r) => !(r.group === "imar" && r.level === "engel");
  function rowHtml(r, done) {
    const k = esc(key(r)), f = done ? null : fixOf(r), p = place(r);
    return `<li class="c3-aud-row${key(r) === at ? " on" : ""}" data-key="${k}"><button type="button" class="c3-aud-go" data-aud="go"${!done && key(r) === at ? ' aria-current="true"' : ""}>${mark(r.level)}<span><b>${esc(title(r))}</b>${p ? ` <i>· ${esc(p)}</i>` : ""}<em>${esc(qw[r.rule])}</em><span class="c3-aud-t">${esc(r.text)}</span>${done ? `<q>${esc(r.note || w.no_note)}</q>` : ""}</span></button>
      <div class="c3-aud-foot"><small>${esc([r.source === qw.s_own ? "" : r.source, r.verified ? "" : w.unsettled].filter(Boolean).join(" · "))}</small>${f ? `<button type="button" class="c3-mini c3-aud-fix" data-aud="fix">${esc(f.label)}</button>` : ""}${!done && r.rule === "stair_riser" ? `<button type="button" class="c3-mini" data-aud="risers">${esc(w.fx_risers)}</button>` : ""}${waivable(r) || done ? `<button type="button" class="c3-mini" data-aud="${done ? "back" : "accept"}">${esc(done ? w.undo_accept : w.accept)}</button>` : ""}</div>
      ${!done && asking && asking.key === key(r) ? `<form class="c3-aud-ask"><input data-aud="note" maxlength="200" aria-label="${esc(w.note)}" placeholder="${esc(w.note)}" value="${esc(asking.note)}">${asking.must ? `<small class="c3-bad" role="alert">${esc(w.note_must)}</small>` : ""}<button type="submit" class="c3-mini">${esc(w.save)}</button><button type="button" class="c3-mini" data-aud="cancel">${esc(w.cancel)}</button></form>` : ""}</li>`;
  }
  const good = { ok: "c3-good", bad: "c3-bad", warn: "c3-warn", none: "c3-none" }, sign = { ok: "✓", bad: "✕", warn: "!", none: "" };
  function imarHtml(im) {
    if (!im) return "";
    const p = by(im.parcelId)?.recipe?.params || {}, unit = ed.unit, outline = AR.parcelOutline(by(im.parcelId)).pts;
    const field = (k, ph) => `<input data-lim="${k}" type="text" inputmode="decimal" aria-label="${esc(ctx.s["p_" + k])}" placeholder="${esc(ph)}" value="${p[k] == null || p[k] === "" || (k !== "kot" && !(p[k] > 0)) ? "" : k === "taks" || k === "kaks" ? nr(p[k]) : U.show(p[k], unit, ctx.ui)}">${k === "hmax" || k === "kot" ? `<small>${esc(unit)}</small>` : ""}`;
    // the setbacks typed here like TAKS above: the same values of the plot as Proje › İmar durumu (0 is a value)
    const setback = (k) => `<input data-lim="${k}" type="text" inputmode="decimal" aria-label="${esc(ctx.s["p_" + k] || w[k])}" value="${U.show(Math.max(0, Number(p[k]) || 0), unit, ctx.ui)}"><small>${esc(unit)}</small>`;
    const line = (label, v, k, st) => `<tr><td>${label}</td><td>${v}</td><td>${k ? field(k, w.im_none) : ""}</td><td class="${good[st] || ""}">${sign[st] || ""}</td></tr>`;
    const rest = im.bare ? `<small>${esc(w.im_bare)}</small>` : im.limits.kaks != null && im.state.kaks === "ok" ? `<small>${esc(fill(w.im_left, { a: m2(im.limits.kaks * im.parcelArea - im.gross) }))}</small>` : "";
    // the mark comes from the row's own two figures; eaves and balconies, which may pass the line, are written beside
    const edge = (e) => {
      const past = im.crosses.filter(x => x.edge === e.i), v = e.body ?? e.measured, st = past.some(x => !x.projection) || (v != null && v < e.need - 0.5) ? "bad" : past.some(x => !x.allowed) ? "warn" : v == null ? "none" : "ok";
      return `<tr data-tipraw="${esc(v == null ? "" : fill(w.near, { n: e.bodyBy || e.by }))}"><td>${esc(w[e.side])} <small>${esc(AR.FACING[ctx.ui === "en" ? "en" : "tr"][AR.edgeFacing(outline, e.i, ed.north)])}</small></td><td>${setback(e.side)}</td><td>${v == null ? "" : m(v)}${v != null && e.measured < v - 0.5 ? ` <small>${esc(fill(w.im_eaves, { m: m(e.measured) }))}</small>` : ""}</td><td class="${good[st]}">${sign[st]}</td></tr>`;
    };
    // (folded: its verdict and its three figures in one line, so that what was found is the first thing seen)
    const worst = last.rows.filter(r => r.group === "imar").map(r => r.level), v = ["engel", "uyari", "veri"].find(l => worst.includes(l));
    const of = (a, b) => (b == null ? a : a + " / " + b), hm = (cm) => m(cm).replace(/ m$/, ""), f2 = (x) => { const t = x.toFixed(2); return ctx.ui === "en" ? t : t.replace(".", ","); };
    return `<details class="c3-aud-im"><summary>${v ? mark(v) : `<b class="c3-good">✓</b>`} ${esc(qw.g_imar)} <small>${esc(w.im_taks)} ${of(f2(im.taks), im.limits.taks != null ? f2(im.limits.taks) : null)} · ${esc(w.im_kaks)} ${of(f2(im.kaks), im.limits.kaks != null ? f2(im.limits.kaks) : null)} · H ${im.limits.hmax != null ? of(hm(im.heightSlab), m(im.limits.hmax)) : m(im.heightSlab)}</small></summary><p class="c3-muted"><button type="button" class="c3-aud-plot" data-aud="plot" data-tipraw="${esc(w.plot_go)}">${esc(by(im.parcelId).name)} · ${m2(im.parcelArea)}</button></p><table class="c3-table">
      <tr><th></th><th>${esc(w.col_have)}</th><th>${esc(w.col_may)}</th><th></th></tr>
      ${line(`${esc(w.im_taks)} <small>${esc(w.im_foot)} ${m2(im.footprint)}</small>`, nr(im.taks), "taks", im.state.taks)}${line(esc(w.im_kaks) + " " + rest, nr(im.kaks), "kaks", im.state.kaks)}
      ${line(esc(w.im_h), m(im.heightSlab), "hmax", im.state.hmax)}<tr><td>${esc(w.im_kot)}</td><td></td><td>${field("kot", U.show(im.kot, unit, ctx.ui))}</td><td></td></tr>
      ${im.ridge == null ? "" : line(esc(w.im_ridge), m(im.ridge), "", im.ridge > 500.5 ? "bad" : "ok")}${line(esc(w.im_top), m(im.height + im.level - im.kot), "", "")}</table>
      <table class="c3-table"><tr><th colspan="4">${esc(w.im_edges)}</th></tr>${im.sides.map(edge).join("")}</table>
      ${im.all.length ? `<table class="c3-table"><tr><th colspan="3">${esc(w.im_storeys)}</th></tr>${im.all.map(x => `<tr data-tipraw="${esc(w["why_" + x.why])}"><td><button type="button" class="c3-aud-st" data-aud="storey" data-id="${esc(x.id)}">${esc(x.name)}</button></td><td>${m2(x.area)}</td><td>${esc(x.counted ? w.counted : w.not_counted)}</td></tr>`).join("")}</table>` : ""}
      <p class="c3-muted">${esc(w.im_kaks_note)}</p></details>`;
  }
  function draw() {
    if (!body) return;
    // (typing in the panel: its fields stay as they are until they are left)
    const f = document.activeElement, inside = body.contains(f);
    if (inside && f.matches("input[data-lim], input[data-aud=note]") && f.value !== f.defaultValue) { body.dataset.stale = "1"; return; }
    delete body.dataset.stale;
    const go = [...body.querySelectorAll(".c3-aud-list [data-aud=go]")], back = inside || body.dataset.at ? { n: inside && f.closest("[data-key]") ? go.indexOf(f.closest("[data-key]").firstElementChild) : +body.dataset.at, key: f.closest?.("[data-key]")?.dataset.key || body.dataset.at && "gone", sel: f.dataset.aud ? `[data-aud="${f.dataset.aud}"]` : f.dataset.lim ? `[data-lim="${f.dataset.lim}"]` : f.matches("summary") ? "." + f.parentElement.className + ">summary" : "" } : null, top = body.scrollTop, shut = new Map([...body.querySelectorAll("details")].map(d => [d.className, d.open]));
    if (!last) { body.innerHTML = `<p class="c3-muted">${esc(w.wait)}</p>`; return; }
    const c = last.counts, rows = shown(), groups = Q.GROUPS.filter(g => last.rows.some(r => r.group === g)), sts = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    if (level && !c[level]) level = ""; if (group && !groups.includes(group)) group = ""; if (storey && !sts.some(x => x.id === storey)) storey = "";
    const bad = c.engel + c.uyari;
    body.innerHTML = `<div class="c3-aud-head">${Q.LEVELS.map(l => `<button type="button" class="c3-aud-n" data-aud="level" data-l="${l}" aria-pressed="${l === level}"${c[l] ? "" : " disabled"} data-tipraw="${esc(w.level_tip)}">${mark(l)}<b>${c[l]}</b> ${esc(w[l])}</button>`).join("")}</div>${c.kept ? `<p class="c3-aud-say c3-warn">${esc(fill(w.kept, { n: c.kept }))}</p>` : ""}
      <div class="c3-aud-tools"><button type="button" class="c3-mini" data-aud="again">${esc(w.again)}</button><button type="button" class="c3-mini" data-aud="pdf" data-tipraw="${esc(w.pdf_tip)}">${esc(w.pdf)}</button></div>
      ${imarHtml(last.im)}
      <h3 class="c3-sub">${esc(w.list)}</h3>
      ${last.rows.length ? `<div class="c3-aud-filter"><select data-aud="storeyf" aria-label="${esc(w.f_storey)}"><option value="">${esc(w.all_storeys)}</option>${sts.map(x => `<option value="${esc(x.id)}"${x.id === storey ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select><select data-aud="groupf" aria-label="${esc(w.f_group)}"><option value="">${esc(w.all_groups)}</option>${groups.map(g => `<option value="${g}"${g === group ? " selected" : ""}>${esc(qw["g_" + g])} (${last.rows.filter(r => r.group === g).length})</option>`).join("")}</select></div>` : ""}
      ${!last.frame && (!group || group === "structure") ? `<p class="c3-aud-say">${esc(w.no_frame)}</p>` : ""}${!bad && last.frame ? `<p class="c3-aud-say${c.veri || c.kept ? "" : " c3-good"}">${esc(fill(c.veri ? w.ok_but : w.ok, { n: last.ran.length, v: c.veri }))}</p>` : ""}
      ${rows.length ? `<ul class="c3-aud-list">${rows.map(r => rowHtml(r)).join("")}</ul>` : last.rows.length ? `<p class="c3-muted">${esc(w.none_here)}</p>` : ""}
      ${last.accepted.length ? `<details class="c3-aud-acc"><summary>${esc(fill(w.accepted, { n: last.accepted.length }))}</summary><ul class="c3-aud-list">${last.accepted.map(r => rowHtml(r, true)).join("")}</ul></details>` : ""}
      <details class="c3-aud-rules"><summary>${esc(fill(w.rules, { n: last.ran.length }))}</summary>${Q.GROUPS.map(g => `<h4>${esc(qw["g_" + g])}</h4><ul>${Q.RULES.filter(r => r.group === g).map(r => { const n = last.rows.filter(x => x.rule === r.id).length; return `<li><span>${esc(qw[r.id])}</span> <small>${esc([Q.sourceText(r, ctx.ui) === qw.s_own ? "" : Q.sourceText(r, ctx.ui), r.verified ? "" : w.unsettled].filter(Boolean).join(" · "))}</small><small class="c3-aud-res">${esc(!last.ran.includes(r.id) ? w.r_none : n ? fill(w.r_rows, { n }) : w.r_ok)}</small></li>`; }).join("")}</ul>`).join("")}</details>
      <p class="c3-muted c3-aud-looked" aria-live="polite">${esc(fill(w.looked, { n: last.ran.length, v: c.veri }))}</p>
      <p class="c3-muted c3-aud-end">${esc(w.foot)}</p>`;
    for (const d of body.querySelectorAll("details")) if (shut.has(d.className)) d.open = shut.get(d.className);
    body.scrollTop = top;
    if (asking && asking.fresh) { asking.fresh = false; const i = body.querySelector("[data-aud=note]"); i?.focus({ preventScroll: true }); i?.scrollIntoView({ block: "nearest" }); }
    else if (back) { const row = back.key && [...body.querySelectorAll("[data-key]")].find(x => x.dataset.key === back.key), el = (row || (back.key ? null : body))?.querySelector(back.sel || "button") || (back.key ? [...body.querySelectorAll(".c3-aud-list [data-aud=go]")].filter((x, i, l) => i === Math.min(back.n, l.length - 1))[0] : null) || body.querySelector("[data-aud=again]"); el?.focus({ preventScroll: true }); delete body.dataset.at; }
  }
  const rowOf = (el) => { const k = el.closest("[data-key]")?.dataset.key; return last && (last.rows.find(r => key(r) === k && !el.closest(".c3-aud-acc")) || last.accepted.find(r => key(r) === k)); };

  // ---------- a row in the model ----------
  // (on a narrow page the panel lies over the lower part of the view)
  const covered = () => { const v = ed.canvas.getBoundingClientRect(), b = body.getBoundingClientRect(); return b.left < v.left + v.width / 4 && b.right > v.right - v.width / 4 ? Math.max(0, (v.bottom - b.top + 34) / v.height) : 0; };
  function go(r, el) {
    at = key(r);
    for (const x of body.querySelectorAll(".c3-aud-row")) { const on = x.dataset.key === at; x.classList.toggle("on", on); const b = x.firstElementChild; if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
    const ids = r.ids.filter(by);
    if (!ids.length) ed.select([]); else if (ed.showThings(ids, covered())) ctx.toast(w.unhidden);
    el?.focus({ preventScroll: true });
  }
  // a field of the properties panel, in sight and ready to type in (the panel may be folded beside the dock)
  function toField(sel) {
    ctx.showProps();
    if (ctx.root.classList.contains("c3-nopanel")) { ctx.root.classList.remove("c3-nopanel"); ed.resize(); }
    ctx.drawProps();
    const el = ctx.root.querySelector(".c3-props " + sel); el?.scrollIntoView({ block: "center" }); el?.focus({ preventScroll: true }); if (el?.select && el.type === "text") el.select();
  }
  function fix(r) {
    const f = r.fix, ids = r.ids.filter(by);
    if (f.act === "door" || f.act === "sill") {
      ed.oneStep(() => {
        // (those that were twins stay twins of each other)
        ed.setItemParams(ids[0], f.act === "door" ? f.params : { height: f.height, sill: f.sill }, ids);
      });
      ed.showThings(ids, covered()); ctx.toast(w.done);
    } else if (f.act === "stairs") {
      // the run is the room the stair has: it is kept while the treads fit, and lengthened only when asked
      const plans = ids.map(id => ({ id, r: R.stairWith(by(id).recipe.params, f.risers, R.STAIR) })), set = (l) => ed.oneStep(() => { for (const x of l) ed.setSized(x.id, { risers: x.r.risers, run: x.r.run }, "one"); });
      for (let i = plans.length - 1; i >= 0; i--) if (plans[i].r.err && plans[i].r.err !== "run") plans.splice(i, 1);
      const short = plans.filter(x => x.r.err === "run");
      if (short.length) {
        const m = (cm) => U.show(Math.ceil(cm - 1e-6), ed.unit, ctx.ui, ed.unit === "m" ? 2 : undefined) + " " + ed.unit, x = short[0].r;
        const hits = ed.stairHits ? ed.stairHits(short[0].id, { risers: x.risers, run: x.need }) : [];
        say(ctx, () => fill(w.stairs_short, { n: f.risers, have: m(x.have), need: m(x.need) }) + (hits.length ? " " + fill(w.stairs_clash, { w: hits.join(", ") }) : ""), { tone: "warn", action: { label: () => (hits.length ? w.stairs_anyway : w.stairs_grow), run: () => { set(plans); ctx.toast(fill(w.stairs_done, { n: f.risers })); run(); } } });
        return;
      }
      set(plans); ctx.toast(fill(w.stairs_kept, { n: f.risers }));
    } else if (f.act === "site") { ed.setData(ids, { site: f.value }); ctx.toast(w.done); }
    else if (f.act === "setbacks") { ed.setRecipeParams(ids[0], { assumed: null }); ctx.toast(w.setbacks_done); }
    else if (f.act === "roof") { ed.roofAgain(ids); ctx.toast(w.done); }
    else if (f.act === "roofslab") { const e = ed.slabUnder(ids); if (e) { ctx.toast(ctx.s[e] || e, true); return; } ctx.toast(w.roofslab_done); }
    else if (f.act === "storey") { ed.wrapStorey(); ctx.toast(w.storey_done); }
    else if (f.act === "field") {
      if (f.field === "frontEdge") { ed.select(ids); toField('[data-k="frontEdge"]'); return; }
      const d = body.querySelector(".c3-aud-im"); d.open = true; const i = d.querySelector(`[data-lim="${f.field}"]`); i.scrollIntoView({ block: "center" }); i.focus({ preventScroll: true }); i.select(); return;
    } else if (f.act === "use" || f.act === "name") { go(r); toField(f.act === "use" ? '[data-x="use"]' : '[data-p="name"]'); return; }
    else if (f.act === "north") { if (ed.inside) ed.enter(""); ed.select([]); toField('[data-p="north"]'); return; }
    else if (f.act === "imar") { if (ctx.openProject) ctx.openProject("info", [f.field === "floors" ? "-floors" : "-" + f.field]); return; }
    else if (f.act === "dock") { if (f.dock === "project" && ctx.openProject) ctx.openProject("info", r.rule === "project" ? ["name"] : ["ada", "parsel"]); else dock.open(f.dock); return; }
    else if (f.act === "tool") { ctx.freeView(); if (f.storeyId) ed.enter(f.storeyId); if (f.tool === "stairs" || f.tool === "door") ed.startPlace(f.tool); else ed.setTool(f.tool); ed.canvas.focus({ preventScroll: true }); return; }
    run();
  }
  function accept(r, note) {
    const keep = accepted().filter(x => !isOf(r, x));
    asking = null; body.dataset.at = String([...body.querySelectorAll("[data-key]")].findIndex(x => x.dataset.key === key(r))); body.querySelector("[data-aud=note]")?.blur();
    save({ accepted: [...keep, ...(r.ids.length ? r.ids : [""]).map(id => ({ rule: r.rule, id, note, ...(r.sub ? { sub: r.sub } : {}), ...(r.measured != null ? { was: r.measured } : {}) }))] });
    run();
  }
  function onClick(e) {
    const el = e.target.closest("[data-aud]"); if (!el || el.matches("select, input")) return;
    const k = el.dataset.aud, r = rowOf(el);
    if (k === "go" && r) go(r, el);
    else if (k === "fix" && r) fix(r);
    else if (k === "accept" && r) { asking = asking && asking.key === key(r) ? null : { key: key(r), note: "", fresh: true }; draw(); }
    else if (k === "cancel") stopAsking();
    else if (k === "back" && r) { save({ accepted: accepted().filter(x => !isOf(r, x)) }); run(); }
    else if (k === "level") { level = level === el.dataset.l ? "" : el.dataset.l; draw(); [...body.querySelectorAll("[data-aud=level]")].find(x => x.dataset.l === el.dataset.l)?.focus({ preventScroll: true }); (level ? body.querySelector(".c3-aud-list") : body.firstElementChild)?.scrollIntoView({ block: "nearest" }); }
    else if (k === "again") run();
    else if (k === "pdf") pdf(e.target.closest("[data-aud]"));
    else if (k === "storey") { ed.enter(el.dataset.id); }
    else if (k === "plot" && last?.im) ed.showThings([last.im.parcelId], covered());
    else if (k === "risers" && r) { go(r); if (ctx.focusProp) ctx.focusProp("risers"); else toField('[data-k="risers"], [data-x="risers"], [data-p="risers"]'); }
  }
  function stopAsking() { const k = asking?.key; asking = null; draw(); [...body.querySelectorAll("[data-key]")].find(x => x.dataset.key === k)?.querySelector("[data-aud=accept]")?.focus({ preventScroll: true }); }
  function onKey(e) {
    if (e.target.matches("[data-aud=note]")) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stopAsking(); } return; }
    if (e.target.matches("[data-lim]")) {
      if (e.key === "Enter") { e.preventDefault(); e.target.dispatchEvent(new Event("change", { bubbles: true })); }
      if (e.key === "Escape" && e.target.value !== e.target.defaultValue) { e.preventDefault(); e.stopPropagation(); e.target.value = e.target.defaultValue; }
      return;
    }
    // the arrows step through the rows, each shown as it is reached
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.target.matches("select, input")) return;
    const list = [...body.querySelectorAll(".c3-aud-list [data-aud=go]")].filter(x => x.offsetParent), now = e.target.closest("[data-key]")?.querySelector("[data-aud=go]"), i = list.indexOf(now), to = list[now ? i + (e.key === "ArrowDown" ? 1 : -1) : e.key === "ArrowDown" ? 0 : -1];
    e.preventDefault(); e.stopPropagation();
    if (to) { to.focus({ preventScroll: true }); to.closest("li").scrollIntoView({ block: "nearest" }); go(rowOf(to), to); }
  }
  function onChange(e) {
    const el = e.target, k = el.dataset.aud;
    if (k === "storeyf") { storey = el.value; draw(); }
    else if (k === "groupf") { group = el.value; draw(); }
    else if (k === "lift") { save({ lift: el.checked }); run(); }
    else if (["front", "side", "rear"].includes(el.dataset.lim)) {
      // (a setback is 0 or more: an empty or wrong one goes back to what it was; typed, it is no longer an assumed value)
      const id = last?.im?.parcelId, f = el.dataset.lim, v = U.parseLength(el.value, ed.unit), o = id && by(id);
      if (!o || v == null || !(v >= 0)) { if (el.value.trim()) ctx.toast(ctx.s.bad_value || w.bad_setback, true); el.value = el.defaultValue; return; }
      if (Math.abs(v - (Number(o.recipe.params[f]) || 0)) > 0.004 || o.recipe.params.assumed) ed.setRecipeParams(id, { [f]: v, assumed: null });
      el.defaultValue = el.value; run();
    } else if (el.dataset.lim) {
      const id = last?.im?.parcelId, f = el.dataset.lim, empty = !el.value.trim(), v = empty ? null : f === "taks" || f === "kaks" ? U.parseNumber(el.value) : U.parseLength(el.value, ed.unit);
      if (id && by(id) && (empty || (v != null && (f === "kot" || v >= 0)))) { const x = f !== "kot" && !(v > 0) ? null : v; if (x !== (by(id).recipe.params[f] ?? null)) ed.setRecipeParams(id, { [f]: x }); }
      el.defaultValue = el.value; run();
    }
  }
  // the list as a PDF file made here (pdf.js): what was found, where, by which rule and source
  // (the same list goes into the hand-in folder: exchange.js asks ctx.audit.pdfBytes)
  async function pdfBytes() {
    // (the list in the language now: a check made in the other one is made again first)
    if (!last || last.lang !== ctx.ui) await run();
    if (!last) return null;
    // (and it ends in that language, whatever happens meanwhile)
    const ui = last.lang, w = WORDS[ui] || WORDS.tr;
    const p = ed.scene.doc?.project || {}, date = new Date().toLocaleDateString(ui === "tr" ? "tr-TR" : "en-GB"), name = String(p.name || "").trim() || w.unnamed;
    const row = (r) => [w[r.level], [{ text: title(r), b: true }, place(r) ? "\n" + place(r) : ""], `${qw[r.rule]}: ${r.text}` + (r.note != null ? `\n${w.accept}: ${r.note || w.no_note}` : ""), r.source + (r.verified ? "" : "\n" + w.unsettled)];
    const head = [w.col_level, w.col_item, w.col_rule, w.col_source], widths = [12, 26, 44, 18];
    const blocks = [{ h: 1, text: name }, { p: `${w.printed} · ${date}${p.ada || p.parsel ? ` · ${w.parcel} ${[p.ada, p.parsel].filter(Boolean).join(" / ")}` : ""}` },
      { p: [Q.LEVELS.map(l => ui === "tr" ? last.counts[l] + " " + w[l] : w[l] + ": " + last.counts[l]).join(" · "), ...(last.counts.kept ? [" · ", { text: fill(w.kept, { n: last.counts.kept }), b: true }] : []), " · " + fill(w.looked, { n: last.ran.length, v: last.counts.veri })] },
      last.rows.length ? { table: { head, widths, rows: last.rows.map(row) } } : { p: fill(w.ok, { n: last.ran.length }) }];
    if (last.accepted.length) blocks.push({ h: 2, text: fill(w.accepted, { n: last.accepted.length }) }, { table: { head, widths, rows: last.accepted.map(row) } });
    blocks.push({ small: w.foot });
    const P = await import("./pdf.js");
    return { bytes: await P.docPdf({ title: `${w.printed} · ${name}`, lang: ui, blocks }, { footer: `${name} · ${w.printed} · ${date}`, author: p.architect || "" }), file: listFile(name, w.printed), lost: P.lostNote(ui) };
  }
  async function pdf(btn) {
    if (!last || btn?.disabled) return;
    if (btn) btn.disabled = true;
    printing = true;
    try {
      const r = await pdfBytes(); if (!r) return;
      ctx.download(new Blob([r.bytes], { type: "application/pdf" }), r.file); ctx.toast(ctx.s.exported.replace("{f}", r.file) + r.lost); ctx.reportExport?.("pdf");
    } catch (e) { console.error(e); ctx.toast(w.pdf_failed, true); }
    finally { printing = false; if (btn) btn.disabled = false; }
  }
  dock.add({ id: "audit", order: 50, title: w.title, tip: w.tip,
    mount(el) {
      body = el; el.classList.add("c3-aud");
      el.addEventListener("click", onClick); el.addEventListener("keydown", onKey); el.addEventListener("change", onChange);
      el.addEventListener("submit", (e) => { e.preventDefault(); const r = rowOf(e.target); if (!r) return; const note = e.target.querySelector("input").value.trim(); if (note || r.level !== "engel") accept(r, note); else { asking = { key: key(r), note: "", fresh: true, must: true }; draw(); } });
      el.addEventListener("focusout", () => { if (el.dataset.stale) setTimeout(draw); });
      draw();
    },
    onOpen() { run(); }, onClose() { asking = null; } });
  ctx.keep?.("audit", { get: () => ({ storey, group, level }), set(x) { for (const [k, v] of Object.entries(x || {})) if (typeof v === "string") { if (k === "storey") storey = !v || ed.scene.objects.some(o => o.id === v) ? v : ""; if (k === "group") group = v; if (k === "level") level = v; } } });
  ctx.busy?.push(() => (printing ? w.pdf : ""));
  ctx.audit = { counts: () => last && { ...last.counts }, rows: () => (last ? last.rows : []), open: () => dock.open("audit"), pdfBytes: async () => (await pdfBytes())?.bytes || null };
  ctx.commands.push({ id: "audit", get title() { return w.title; }, get group() { return w.group; }, when: () => !ctx.lesson, run: () => dock.open("audit") });
  // the building panel's place for a check (its own, or one another module leaves empty)
  const slots = () => { for (const x of ctx.root.querySelectorAll('[data-slot="check"]:empty')) { x.innerHTML = `<button type="button" class="c3-mini" data-t="audit:open_check">${esc(w.open_check)}</button>`; x.firstChild.addEventListener("click", () => { level = ""; group = "structure"; dock.open("audit"); }); } };
  dock.on(slots);
  // ---------- the language changed (i18n-live.js) ----------
  // The panel's name and the building panel's button again; the check made again in the new words (its rows carry
  // their text) and drawn with all it keeps: the filters, the row shown, the open folds, the scroll, the focus. With
  // the panel closed it is checked again soon, as after a change (the badge is a number).
  I.addTable("audit", WORDS);
  ctx.onLang?.(() => {
    dock.retitle("audit", { title: w.title, tip: w.tip });
    slots();
    if (!last) return;
    if (body && isOpen()) run(); else later();
  }, { order: I.ORDER.panel });
  // (another project: the old one's count goes at once, and the new one is checked soon, not in five seconds)
  for (const e of ["change", "load", "doc"]) ed.on(e, () => { if (e === "load") { last = null; at = storey = group = level = ""; asking = null; dock.badge("audit", ""); draw(); clearTimeout(timer); timer = 0; lastRun = 0; } later(); });
  ed.on("lesson", (on) => { if (!on) later(); });
  setTimeout(later, 1500);

  // ---------- the properties ----------
  // nothing selected: the plot's zoning in one line, which opens the panel
  ctx.sections.push({
    when: (o) => o === null && !ctx.lesson && !!plotOf(),
    html() {
      if (!last) return "";
      const n = (l) => last.rows.filter(r => r.group === "imar" && r.level === l).length, t = ["engel", "uyari", "veri"].filter(l => n(l)).map(l => fill(w["n_" + l], { n: n(l) })).join(", ");
      return `<button type="button" class="c3-aud-line" data-x="open">${mark(n("engel") ? "engel" : n("uyari") ? "uyari" : n("veri") ? "veri" : "bilgi")}<span>${esc(t ? fill(w.line, { t }) : w.line_ok)}</span></button>`;
    },
    click() { group = level = ""; dock.open("audit"); },
  });
  // what a room, a door, a stair is for: guessed until the reader says; with its figures
  const pickUse = (o, label, uses, auto) => `<label class="c3-row"><span>${esc(label)}</span><select data-x="use"><option value="">${esc(fill(w.use_auto, { u: auto ? w["u_" + auto] : w.use_unknown }))}</option>${uses.map(u => `<option value="${u}"${o.data?.use === u ? " selected" : ""}>${esc(w["u_" + u])}</option>`).join("")}</select></label>`;
  const bare = (o) => ({ ...o, data: undefined }), setUse = (o, inp) => { if (o && inp.dataset.x === "use") ed.setData([o.id], { use: inp.value || null }); ctx.drawProps(); };
  const figure = (label, v, limit, ok, soft) => `<tr><td>${esc(label)} <small>${esc(limit)}</small></td><td><b class="${ok ? "c3-good" : soft ? "c3-warn" : "c3-bad"}">${esc(v)} ${ok ? "✓" : soft ? "!" : "✕"}</b></td></tr>`;
  ctx.sections.push({
    when: (o) => !!o && !ctx.lesson && (o.kind === "room" || (o.kind === "door" && o.recipe?.type === "door") || (o.kind === "stairs" && R.isSized(o.recipe))),
    html(o) {
      const min = (l) => fill(w.net_min, { l });
      if (o.kind === "stairs") return pickUse(o, w.use_stair, AR.STAIR_USES, AR.stairUse(ed.scene, bare(o)));
      if (o.kind === "door") { const { net } = Q.doorSize(o), use = Q.doorUse(ed.scene, o), lim = Q.DOOR_USES[use]; return `<p class="c3-aud-net"><b class="${net >= lim - 0.05 ? "c3-good" : "c3-warn"}">${esc(fill(w.net, { m: m(net) }))} ${net >= lim - 0.05 ? "✓" : "!"}</b> <small>${esc(min(m(lim)))}</small></p>${pickUse(o, w.use_door, Object.keys(Q.DOOR_USES), Q.doorUse(ed.scene, bare(o)))}`; }
      const use = Q.roomUse(o), u = Q.ROOM_USES[use] || {}, side = Q.largestRect(Q.roomLoops(o)), area = AR.roomArea(o) / 1e4;
      return `${pickUse(o, w.use_t, Object.keys(Q.ROOM_USES), Q.roomUse(bare(o)))}${u.side && side ? `<table class="c3-table">${figure(w.rs_side, m(side.side), min(m(u.side)), side.side >= u.side - 0.5)}${u.area ? figure(w.rs_area, m2(area * 1e4), min(nr(u.area) + " m²"), area >= u.area - 0.005) : ""}</table>` : ""}`;
    },
    change: setUse,
  });
  // a loose wall, slab or shape: of the building or of the site?
  ctx.sections.push({
    when: (o) => !!o && !ctx.lesson && ["wall", "slab", "shape"].includes(K.kindOf(o.kind)) && (!SC.storeyOf(ed.scene, o) || o.kind === "slab" || (o.data && o.data.site === true)) && !o.host && ed.scene.objects.some(x => x.kind === "storey" || x.kind === "parcel"),
    html(o) {
      const said = o.data && typeof o.data.site === "boolean", on = !AR.buildingOf(ed.scene).parts.some(p => p.o === o || p.owner === o);
      return `<h3 class="c3-sub">${esc(w.site_t)}</h3><label class="c3-check"><input data-x="site" type="checkbox"${on ? " checked" : ""}> ${esc(w.site_l)}</label>${on && !said && !SC.storeyOf(ed.scene, o) ? `<p class="c3-muted">${esc(w.site_guess)}</p>` : ""}`;
    },
    change(o, inp) { if (o && inp.dataset.x === "site") ed.setData([o.id], { site: inp.checked }); ctx.drawProps(); },
  });
  // a storey: does it count in the plot's figures?
  ctx.sections.push({
    when: (o) => !!o && !ctx.lesson && o.kind === "storey",
    html(o) {
      const p = plotOf(), level = p ? AR.parcelOutline(p).level : 0, said = o.data && o.data.emsal, own = said === "evet" || said === "hayır";
      const auto = AR.countedStoreys({ objects: [{ ...o, data: undefined }] }, level)[0], now = AR.countedStoreys({ objects: [o] }, level)[0];
      return `<label class="c3-row"><span>${esc(w.emsal_l)}</span><select data-x="emsal"><option value=""${own ? "" : " selected"}>${esc(auto.counted ? w.emsal_auto_y : w.emsal_auto_n)}</option><option value="evet"${said === "evet" ? " selected" : ""}>${esc(w.emsal_y)}</option><option value="hayır"${said === "hayır" ? " selected" : ""}>${esc(w.emsal_n)}</option></select></label><p class="c3-muted">${esc(w["why_" + now.why])}</p>`;
    },
    change(o, inp) { if (o && inp.dataset.x === "emsal") ed.setData([o.id], { emsal: inp.value || null }); ctx.drawProps(); },
  });
}
