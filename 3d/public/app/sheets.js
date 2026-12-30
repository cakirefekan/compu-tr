// 3d.compu.tr: Pafta: the project's sheets as a set. The panel lists them in order (that is their number), the one
// chosen is drawn live in the view's place, and the ticked ones go out as one PDF (one page each, at true size), or as
// SVG and PNG files. The drawings come from plansvg.js, elevsvg.js, sitesvg.js, tablesvg.js; here is only the set.
//   scene.doc.sheets   = {prefix: "M", list: [{id, no, type, ref, title, scale, paper, on, opts}], skip: [storey ids no plan is wanted for]}
//                        type: site | plan (ref: storey) | roof | section (ref: section) | elevation (ref: N S E W) | view (ref: saved view) | table (ref: its id)
//                        title "": the drawing's own name, which follows the storey's and the language; opts: {trees, furniture}
//   scene.doc.sections = [{id, name, p: [x, y], n: [x, y] (the side taken away)}]      only this module writes these two
//   buildSheets(ctx, ids | null (the ticked ones), {signal, onProgress(done, all, title)}) -> Promise<[{id, no, title, scale, paper, svg}]>
//   addSheet(ctx, {type, ref})      one more sheet (P5's lists: {type: "table", ref: "doors"}); -> its id
//   saveSection(ctx, {p, n})        the section on the screen kept, with its sheet when there is a set; -> its letter
import * as PS from "./plansvg.js";
import * as EV from "./elevsvg.js";
import * as SV from "./sitesvg.js";
import * as TV from "./tablesvg.js";
import * as SC from "./scene.js";
import * as U from "../core/units.js";
import { PAPERS, SCALES } from "./sheetframe.js";
import { say as sayToast } from "./context.js";
import { fileSlug } from "../core/zip.js";
import * as I from "./i18n-live.js";

export const css = true;
export const live = true;
export const WORDS = {
  tr: {
    title: "Pafta", docTitle: "Paftalar", tip: "Vaziyet, planlar, çatı, kesitler ve cepheler: numaralı bir takım, tek PDF.",
    intro: "Çizimleriniz modelden çıkar ve model değişince kendini yeniler.", make: "Takımı oluştur", makeTip: "Vaziyet planı, her katın planı, çatı planı, kesitler ve dört cephe", empty: "Önce bir şey çizin: pafta modelden çıkar.", making: "Takım hazırlanıyor",
    prefix: "Numara öneki", no: "No", scale: "Ölçek", paper: "Kağıt", on: "{t}: PDF'e girsin", all: "Tümü", drag: "Sırasını değiştir: sürükleyin ya da Alt ile yukarı, aşağı ok", rename: "Yeniden adlandır", remove: "Paftayı çıkar", open: "{t}: aç", newName: "Paftanın adı",
    pdf: "Seçilenleri PDF indir ({n})", pdfTip: "Tek PDF dosyası: her pafta kendi kağıdında, gerçek ölçüde bir sayfa. Yazılar seçilip aranabilir; ölçü, mobilya gibi katmanlar PDF okuyucuda kapatılabilir.", other: "Diğer biçimler", svg: "SVG", png150: "PNG 150 dpi", png300: "PNG 300 dpi",
    add: "Pafta ekle…", addPlan: "Kat planı", addSection: "Kesit", addElevation: "Cephe", addView: "Saklı görünüm", addTable: "Liste", addOther: "Diğer", again: "Takımı baştan kur", againDone: "Takım yeniden kuruldu.", undo: "Geri al",
    noPlan: "{s} için plan paftası yok.", addIt: "Pafta ekle", skip: "Gerekmez", gone_plan: "kat silinmiş", gone_section: "kesit silinmiş", gone_view: "görünüm silinmiş", gone_table: "liste yok",
    noFit: "Sığmıyor: {x} deneyin", or: "ya da", never: "Hiçbir kağıda sığmıyor", back: "Modele dön", drawing: "Çiziliyor", zoomIn: "Yakınlaştır", zoomOut: "Uzaklaştır", fit: "Sayfayı sığdır", prev: "Önceki pafta", next: "Sonraki pafta", in3d: "3B'de göster", page: "Pafta", failed: "Bu pafta çizilemedi.",
    allTip: "Seçili paftaların hepsine birden", allScale: "Seçililerin ölçeği", allScaleTip: "Seçili plan, kesit ve cephelerin hepsine birden; vaziyet planı kendi ölçeğinde kalır", allPaper: "Seçililerin kağıdı", mixed: "karışık", ticked: "Seçili paftaların tümü:",
    preview: "Önizle: {t}", one_pdf: "PDF", one_pdf_tip: "Yalnız bu paftayı PDF olarak indir", stage_pdf: "PDF indir", more: "Ölçek, kağıt, çıkar: {t}", single: "Tek pafta…", single_tip: "Takım yerine yalnız bir pafta", single_plan: "{s} planı 1/50", dxf_note: "DXF'e {n} pafta girer (perspektifler ve listeler girmez).",
    hidden: "{n} gizli nesne çizimlerde yok.", audit: "{n} aykırılık açık", trees: "Ağaçlar", furniture: "Mobilya", letter: "Kesitin adı", plan: "{s} PLANI", site: "Vaziyet planı", roof: "Çatı planı",
    keep: "Kesit olarak sakla", keepTip: "Bu kesit, planda işaretiyle ve kendi paftasıyla saklanır", kept: "{n}-{n} kesiti saklandı.", none: "Hiçbir pafta seçili değil.", printing: "Paftalar hazırlanıyor", writing: "PDF yazılıyor", stop: "Durdur", stopped: "Durduruldu, bir şey indirilmedi.", done: "İndirildi: {f}", big: "Bu kağıt {d} dpi için çok büyük: 150 dpi seçin.", storey: "Kat",
  },
  en: {
    title: "Sheets", docTitle: "Sheets", tip: "Site, plans, roof, sections and elevations: a numbered set, one PDF.",
    intro: "Your drawings come from the model and follow it when it changes.", make: "Make the set", makeTip: "Site plan, a plan of each storey, roof plan, sections and four elevations", empty: "Draw something first: the sheets come from the model.", making: "Making the set",
    prefix: "Number prefix", no: "No", scale: "Scale", paper: "Paper", on: "{t}: into the PDF", all: "All", drag: "Change its place: drag, or Alt with the up and down arrows", rename: "Rename", remove: "Take the sheet out", open: "{t}: open", newName: "The sheet's name",
    pdf: "Download the ticked ones as PDF ({n})", pdfTip: "One PDF file: each sheet a page of its own paper, at true size. The text can be selected and searched; layers such as dimensions or furniture can be turned off in a PDF reader.", other: "Other formats", svg: "SVG", png150: "PNG 150 dpi", png300: "PNG 300 dpi",
    add: "Add a sheet…", addPlan: "Floor plan", addSection: "Section", addElevation: "Elevation", addView: "Saved view", addTable: "Schedule", addOther: "Other", again: "Make the set anew", againDone: "The set is made anew.", undo: "Undo",
    noPlan: "{s} has no plan sheet.", addIt: "Add sheet", skip: "Not needed", gone_plan: "storey deleted", gone_section: "section deleted", gone_view: "view deleted", gone_table: "no such list",
    noFit: "Does not fit: try {x}", or: "or", never: "Fits no paper", back: "Back to the model", drawing: "Drawing", zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit the page", prev: "Previous sheet", next: "Next sheet", in3d: "Show in 3D", page: "Sheet", failed: "This sheet could not be drawn.",
    allTip: "For all the ticked sheets at once", allScale: "Scale of the ticked ones", allScaleTip: "For all the ticked plans, sections and elevations at once; the site plan keeps its own", allPaper: "Paper of the ticked ones", mixed: "mixed", ticked: "All ticked sheets:",
    preview: "Preview: {t}", one_pdf: "PDF", one_pdf_tip: "Download this sheet alone as a PDF", stage_pdf: "Download PDF", more: "Scale, paper, remove: {t}", single: "One sheet…", single_tip: "Just one sheet instead of the set", single_plan: "{s} plan 1:50", dxf_note: "{n} sheets go into the DXF (perspectives and lists do not).",
    hidden: "{n} hidden objects are left out of the drawings.", audit: "{n} breaches open", trees: "Trees", furniture: "Furniture", letter: "The section's name", plan: "{s} PLAN", site: "Site plan", roof: "Roof plan",
    keep: "Keep as section", keepTip: "This section is kept, with its mark on the plan and a sheet of its own", kept: "Section {n}-{n} kept.", none: "No sheet is ticked.", printing: "Preparing the sheets", writing: "Writing the PDF", stop: "Stop", stopped: "Stopped, nothing was downloaded.", done: "Downloaded: {f}", big: "This paper is too large for {d} dpi: choose 150 dpi.", storey: "Storey",
  },
};
const DIRS = ["S", "N", "E", "W"], PAPER_NAMES = Object.keys(PAPERS), NO_COUNT = new Set(["guide", "underlay", "room", "parcel"]);
const list = (x) => (Array.isArray(x) ? x : []);
export const setOf = (scene) => { const d = scene?.doc?.sheets; return { prefix: String(d?.prefix ?? "M").slice(0, 6), list: list(d?.list).filter(x => x && x.id && x.type), skip: list(d?.skip) }; };
const upper = (s, lang) => String(s).toLocaleUpperCase(lang === "tr" ? "tr" : "en");
const viewsOf = (scene) => list(scene?.doc?.views).filter(v => v && v.id);

// ---------- the set, without a page (tests/sheets.test.mjs) ----------
const fresh = (scene) => { const used = new Set(setOf(scene).list.map(x => x.id)); let i = used.size + 1; return () => { while (used.has("p" + i)) i++; used.add("p" + i); return "p" + i; }; };
// the default set, in the order an office files it
export function defaultSet(scene, { tables = [], paper = "A3" } = {}) {
  const id = fresh({}), out = [], put = (type, ref = "", extra = {}) => out.push({ id: id(), type, ref, title: "", scale: 100, paper, on: true, ...extra }), sts = PS.storeysOf(scene), has = (k) => scene.objects.some(o => o.kind === k && !o.hidden);
  if (has("parcel") || has("terrain")) put("site", "", { scale: 200 });
  if (sts.length) for (const st of sts) put("plan", st.id); else put("plan", "");
  if (has("roof") || sts.length) put("roof");
  for (const s of PS.sectionsOf(scene)) put("section", s.id);
  for (const d of DIRS) put("elevation", d);
  // the views the reader kept: a set made anew keeps showing them
  for (const v of viewsOf(scene)) put("view", v.id);
  for (const t of tables) put("table", t.id);
  return numbered({ prefix: "M", list: out, skip: [] });
}
export function numbered(set) { const w = Math.max(2, String(set.list.length).length); return { ...set, list: set.list.map((x, i) => ({ ...x, no: (set.prefix ? set.prefix + "-" : "") + String(i + 1).padStart(w, "0") })) }; }
// The scale and the paper of the set: the building's drawings all at one scale and on one paper. The largest scale is
// tried first, on a larger paper where it needs one: a house goes at 1/50 on up to A2, a bigger building at 1/100 on up
// to A1, and so on. need(sheet, scale) -> the smallest paper that drawing fits at that scale, or null; the site plan by itself
export const HOUSE = new Set(["plan", "roof", "section", "elevation"]);
const MOST = { 50: "A2" }, ORDER = ["A3", "A2", "A1"];
export async function chooseScale(sheets, need, from = 50) {
  for (const scale of SCALES.filter(s => s >= from)) {
    let paper = "A3", fits = true; const most = MOST[scale] || "A1";
    for (const sh of sheets) { const p = await need(sh, scale); if (!p || ORDER.indexOf(p) > ORDER.indexOf(most)) { fits = false; break; } if (ORDER.indexOf(p) > ORDER.indexOf(paper)) paper = p; }
    if (fits) return { scale, paper };
  }
  return { scale: SCALES.at(-1), paper: "A1" };
}
// one scale or one paper for all the ticked sheets (a scale: the site plan keeps its own)
export const forTicked = (list, p) => list.map(x => (x.on === false || (p.scale && !HOUSE.has(x.type)) ? x : { ...x, ...p }));
// what a sheet is of; null: it is gone (a deleted storey)
export function refOf(scene, sh, tables = null) {
  if (sh.type === "plan") return sh.ref ? scene.objects.find(o => o.id === sh.ref && o.kind === "storey") || null : PS.storeysOf(scene).length ? null : {};
  if (sh.type === "section") return PS.sectionsOf(scene).find(s => s.id === sh.ref) || null;
  if (sh.type === "view") return viewsOf(scene).find(v => v.id === sh.ref) || null;
  if (sh.type === "table") return tables ? tables.find(t => t.id === sh.ref) || null : {};
  return {};
}
export function titleOf(scene, sh, lang = "tr", tables = null) {
  const W = WORDS[lang === "en" ? "en" : "tr"], r = refOf(scene, sh, tables);
  if (sh.title) return sh.title;
  if (sh.type === "plan") { if (!r) return upper(W.addPlan, lang); if (!sh.ref) return upper(W.addPlan, lang); const same = PS.storeysOf(scene).filter(s => s.name === r.name), n = same.length > 1 ? ` (${PS.kot(PS.elevationOf(r), lang)})` : ""; return W.plan.replace("{s}", upper(r.name || W.storey, lang) + n); }
  if (sh.type === "site") return upper(W.site, lang);
  if (sh.type === "roof") return upper(W.roof, lang);
  if (sh.type === "section") return r ? EV.sectionTitle(r.name, lang) : upper(W.addSection, lang);
  if (sh.type === "elevation") return EV.elevationTitle(DIRS.includes(sh.ref) ? sh.ref : "S", lang);
  return upper((r && (r.title || r.name)) || sh.type, lang);
}
// storeys no sheet shows a plan of (a new one), but those the reader does not want
export const withoutPlan = (scene) => { const s = setOf(scene); return s.list.length ? PS.storeysOf(scene).filter(st => !s.skip.includes(st.id) && !s.list.some(x => x.type === "plan" && x.ref === st.id)) : []; };
// a new sheet goes after the last of its kind, or where its kind stands in the set
const RANK = { site: 0, plan: 1, roof: 2, section: 3, elevation: 4, view: 5, table: 6 };
export function inserted(scene, set, sh) {
  const l = set.list.slice(), rank = (x) => RANK[x.type] ?? 9; let i = l.length;
  if (sh.type === "plan") { const order = PS.storeysOf(scene).map(s => s.id), k = order.indexOf(sh.ref), after = l.findLastIndex(x => x.type === "plan" && order.indexOf(x.ref) < k); i = after >= 0 ? after + 1 : l.findIndex(x => x.type === "plan"); if (i < 0) i = l.findIndex(x => rank(x) > 1); }
  else { const last = l.findLastIndex(x => rank(x) <= rank(sh)); i = last + 1; }
  if (i < 0) i = l.length;
  l.splice(i, 0, sh); return numbered({ ...set, list: l });
}
export const slug = (s) => fileSlug(s, "");
export const fileName = (project, sh) => [slug(project) || "proje", fileSlug(sh.no, "", { keepCase: true }), slug(sh.title), ...(sh.scale ? ["1-" + sh.scale] : [])].filter(Boolean).join("_");
// one document of many drawings: their patterns and clips carry the same names, so each gets its own
export const ownIds = (svg, n) => svg.replace(/<\?xml[^>]*\?>\s*/, "").replace(/ id="([^"]+)"/g, ` id="${n}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${n}-$1)`);
// The hatches as real lines under a clip, for the PDF: a pattern there is a tile a reader draws again and again, soft
// and seamed, and the lines can be a layer of their own. Reads the patterns the drawings make (lines, circles, short paths of M and l; turned or not).
export function inkHatches(svg) {
  const pats = new Map(), num = (s, k) => Number((s.match(new RegExp(`(?:^|\\s)${k}="(-?[\\d.]+)`)) || [])[1]), f3 = (x) => String(Math.round(x * 1000) / 1000); let n = 0;
  for (const [, at, inner] of svg.matchAll(/<pattern ([^>]*)>(.*?)<\/pattern>/gs)) {
    const marks = [];
    for (const [, tag, a] of inner.matchAll(/<(line|circle|path) ([^>]*?)\/?>/g)) {
      const w = num(a, "stroke-width") || 0.13;
      if (tag === "line") marks.push({ w, p: [[num(a, "x1"), num(a, "y1")], [num(a, "x2"), num(a, "y2")]] });
      else if (tag === "circle") { const c = [num(a, "cx"), num(a, "cy")], r = num(a, "r"); marks.push(/fill="#/.test(a) ? { w: 2 * r, p: [c, c] } : { w, p: Array.from({ length: 13 }, (_, i) => [c[0] + r * Math.cos(i * Math.PI / 6), c[1] + r * Math.sin(i * Math.PI / 6)]) }); }
      else { let q = [0, 0], s0 = q; const p = []; for (const [, c, x, y] of (a.match(/(?:^|\s)d="([^"]*)"/)?.[1] || "").matchAll(/([MLlZz])\s*(-?[\d.]+)?[ ,]?(-?[\d.]+)?/g)) { q = /[Zz]/.test(c) ? s0 : c === "l" ? [q[0] + +x, q[1] + +y] : [+x, +y]; if (c === "M") s0 = q; p.push(q); } marks.push({ w, p }); }
    }
    pats.set(at.match(/id="([^"]+)"/)[1], { w: num(at, "width"), h: num(at, "height"), a: (Number((at.match(/rotate\((-?[\d.]+)/) || [])[1]) || 0) * Math.PI / 180, marks });
  }
  return svg.replace(/<(path|rect)( [^>]*?)fill="url\(#([^)]+)\)"([^>]*?)\/>/g, (all, tag, a, id, b) => {
    const P = pats.get(id), at = a + b; if (!P?.marks.length) return all;
    const q = tag === "rect" ? [num(at, "x"), num(at, "y"), num(at, "x") + num(at, "width"), num(at, "y") + num(at, "height")] : null, d = tag === "path" ? at.match(/ d="([^"]*)"/)?.[1] : `M${q[0]} ${q[1]}L${q[2]} ${q[1]}L${q[2]} ${q[3]}L${q[0]} ${q[3]}Z`; if (!d) return all;
    const pts = [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(m => [+m[1], +m[2]]), c = Math.cos(P.a), s = Math.sin(P.a), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity], bx = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
    for (const [x, y] of [[bx[0], bx[1]], [bx[2], bx[1]], [bx[2], bx[3]], [bx[0], bx[3]]]) { const u = [x * c + y * s, y * c - x * s]; for (const k of [0, 1]) { lo[k] = Math.min(lo[k], u[k]); hi[k] = Math.max(hi[k], u[k]); } }
    const i0 = Math.floor(lo[0] / P.w), i1 = Math.floor(hi[0] / P.w), j0 = Math.floor(lo[1] / P.h), j1 = Math.floor(hi[1] / P.h); if ((i1 - i0 + 1) * (j1 - j0 + 1) > 4e4) return all;
    const by = new Map();
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const m of P.marks) {
      const l = m.p.map(([x, y]) => { const X = x + i * P.w, Y = y + j * P.h; return [X * c - Y * s, X * s + Y * c]; });
      if (l.every(p => p[0] < bx[0] - 1) || l.every(p => p[0] > bx[2] + 1) || l.every(p => p[1] < bx[1] - 1) || l.every(p => p[1] > bx[3] + 1)) continue;
      by.set(m.w, (by.get(m.w) || "") + "M" + l.map(p => f3(p[0]) + " " + f3(p[1])).join("L"));
    }
    const cid = "ink" + (++n);
    return `<${tag}${a}fill="#fff"${b}/><clipPath id="${cid}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${cid})" class="ink-hatch" fill="none" stroke="#000" stroke-linecap="round">${[...by].map(([w, x]) => `<path d="${x}" stroke-width="${w}"/>`).join("")}</g>`;
  });
}
// the sheets as one PDF made in the page (pdf.js, loaded the first time): each sheet a page of its own paper, at true
// size, the hatches as lines, every drawing's ids its own. opts: pdf.js sheetsPdf's {title, lang, author, onProgress, signal}
export async function sheetsToPdf(sheets, opts = {}) {
  const P = await import("./pdf.js");
  return P.sheetsPdf(sheets.map((s, i) => ({ ...s, svg: ownIds(inkHatches(s.svg), "s" + (i + 1)) })), opts);
}

// ---------- drawing one ----------
let schedule;                       // schedule.js, once; null: there is none
const lists = async () => { if (schedule === undefined) schedule = await import("./schedule.js").catch(() => null); return schedule; };
// the lists' tables, and Alan / Emsal (lists.js) with them: a sheet of its own like the others
let areaMod;
async function allTables(scene, lang, S) {
  const out = S ? await S.tables(scene, lang) : [];
  if (areaMod === undefined) areaMod = await import("./lists.js").catch(() => null);
  if (areaMod?.areaTable) try { out.push(await areaMod.areaTable(scene, lang)); } catch (e) { console.warn("sheets: area table", e); }
  return out;
}
const hiddenOf = (scene) => { const by = new Map(scene.objects.map(o => [o.id, o])); return new Set(scene.objects.filter(o => { for (let p = o, i = 0; p && i < 50; p = by.get(p.parent), i++) if (p.hidden || (p.host && by.get(p.host)?.hidden)) return true; return false; }).map(o => o.id)); };
async function draw(ctx, sh, { signal, onProgress, tables, lang = ctx.ui } = {}) {
  const { ed } = ctx, scene = { ...ed.scene, objects: ed.scene.objects.slice() }, project = scene.doc?.project || null; let warn = [];
  const S = await lists(), title = titleOf(scene, sh, lang, tables), ref = refOf(scene, sh, tables), pace = { signal, onProgress };
  let marks = null; try { marks = S?.marks?.(scene) || null; } catch { }
  const o = { scale: sh.scale, paper: sh.paper, lang, title: project?.name || ctx.opts?.title || "", sheetTitle: title, sheetNo: sh.no, hiddenIds: hiddenOf(scene), marks, onWarn: (l) => { warn = l || []; }, trees: !!sh.opts?.trees, furniture: sh.opts?.furniture !== false };
  let svg = "";
  if (ref) {
    if (sh.type === "plan") svg = PS.planSVG(scene, { ...o, storeyId: sh.ref || null, title: project?.name ? "" : o.title });
    else if (sh.type === "elevation") svg = await EV.paced(EV.elevationSVG.steps(scene, { ...o, dir: sh.ref }), pace);
    else if (sh.type === "section") svg = await EV.paced(EV.sectionSVG.steps(scene, { ...o, section: ref }), pace);
    else if (sh.type === "roof") { await (await import("./areas.js")).ready().catch(() => { }); svg = await EV.paced(SV.roofSVG.steps(scene, o), pace); }
    else if (sh.type === "site") { let imar = null; try { const AR = await import("./areas.js"); await AR.ready(); imar = AR.imar(scene); } catch { } svg = await EV.paced(SV.siteSVG.steps(scene, { ...o, trees: sh.opts?.trees !== false, imar }), pace); }
    else if (sh.type === "view") { const url = await ed.exportSheet({ view: ref, bare: TV.pictureSize(sh.paper), dpi: 200, scale: sh.scale || 100 }); svg = TV.pictureSVG(url, { ...o, project }); }
    else if (sh.type === "table") { const t = sh.ref === "areas" ? (await allTables(scene, lang, null)).find(x => x.id === "areas") : (S ? await S.tables(scene, lang, { only: [sh.ref] }) : []).find(x => x.id === sh.ref); svg = t ? TV.tableSVG(t, { ...o, project }) : ""; }
  }
  if (signal?.aborted) throw new DOMException("aborted", "AbortError");
  return { svg, warn, title, scale: ["view", "table"].includes(sh.type) ? 0 : sh.scale };
}
// lang: the language the drawings are made in (the language now when not given), kept to the end of the run
export async function buildSheets(ctx, ids = null, { signal, onProgress, lang = ctx.ui } = {}) {
  const S = await lists(); try { S?.keepMarks?.(ctx.ed); } catch { }
  let tables = null; try { tables = await allTables(ctx.ed.scene, lang, S); } catch { }
  const want = setOf(ctx.ed.scene).list.filter(x => (ids ? ids.includes(x.id) : x.on !== false) && refOf(ctx.ed.scene, x, tables)), out = [];
  for (const [i, sh] of want.entries()) {
    onProgress?.(i, want.length, titleOf(ctx.ed.scene, sh, lang, tables));
    const r = await draw(ctx, sh, { signal, tables, lang });
    if (r.svg) out.push({ id: sh.id, no: sh.no, title: r.title, scale: r.scale, paper: sh.paper, svg: r.svg });
    await EV.breath();
  }
  return out;
}
const save = (ctx, set) => ctx.ed.setDoc("sheets", numbered({ prefix: set.prefix, list: set.list, ...(set.skip.length ? { skip: set.skip } : {}) }));
// alone: the first sheet of a set, made with the scale and paper it is asked for (a plan at 1/50 on A2), in one step
export function addSheet(ctx, { type, ref = "", title = "", alone = null } = {}) {
  const scene = ctx.ed.scene, set = setOf(scene); if (!(type in RANK)) return "";
  const have = set.list.find(x => x.type === type && (x.ref || "") === ref); if (have) return have.id;
  // it takes the paper and the scale the others of its kind have
  const like = set.list.find(x => x.type === type) || set.list.find(x => x.type !== "site" && x.type !== "table"), sh = { id: fresh(scene)(), type, ref, title, scale: type === "site" ? 200 : like?.scale || 100, paper: like?.paper || "A3", on: true, ...(alone && !set.list.length ? alone : {}) };
  return save(ctx, inserted(scene, { ...set, skip: set.skip.filter(x => x !== ref) }, sh)) ? sh.id : "";
}
// (the two sections a building gets by itself become the document's own with the first one kept: the sheets name them)
const ownSections = (scene) => PS.sectionsOf(scene).map(s => ({ id: s.id, name: s.name, p: [...s.p], n: [...s.n] }));
export function saveSection(ctx, { p, n }) {
  const scene = ctx.ed.scene, L = Math.hypot(n[0], n[1]); if (!(L > 0.3)) return "";
  const all = ownSections(scene), names = new Set(all.map(s => s.name)); let i = 0; while (names.has(PS.letter(i))) i++;
  const r3 = (x) => Math.round(x * 1000) / 1000 || 0, b = PS.buildingBox(scene), u = [n[0] / L, n[1] / L], d = p[0] * u[0] + p[1] * u[1], c = b ? [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2] : p, e = d - (c[0] * u[0] + c[1] * u[1]);
  // (its point beside the building's middle: the mark on the plan does not depend on where the reader clicked)
  let id = "sec" + PS.letter(i); while (all.some(s => s.id === id)) id += "x";
  if (!ctx.ed.setDoc("sections", [...all, { id, name: PS.letter(i), p: [r3(c[0] + u[0] * e), r3(c[1] + u[1] * e)], n: u.map(r3) }])) return "";
  if (setOf(ctx.ed.scene).list.length) addSheet(ctx, { type: "section", ref: id });
  return PS.letter(i);
}

// ---------- the panel and the sheet on the screen ----------
export function mount(ctx) {
  // (the words in the language now: W reads it each time, ctx.ui too; a run that is going on keeps the one it began in)
  const { ed, esc, dock, toast, view, root } = ctx, W = I.live(WORDS), fill = (s, o) => U.one(s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ""));
  I.addTable("sht", WORDS);
  let body = null, open = "", tables = null, version = 0, busy = "", job = null, redrawT = 0, checkT = 0, checking = null, renaming = "", tablesLang = "";
  const drawn = new Map(), fits = new Map();         // id -> {key, svg, warn}; id -> {key, warn}
  const scene = () => ed.scene, set = () => setOf(scene()), one = (id) => set().list.find(x => x.id === id), name = (sh) => titleOf(scene(), sh, ctx.ui, tables);
  const keyOf = (sh) => version + ctx.ui + JSON.stringify([sh.type, sh.ref, sh.scale, sh.paper, sh.no, sh.title, sh.opts || 0]);
  // what decides whether a drawing fits: the building's size and the sheet's own settings
  const fitKey = (sh) => { const b = PS.buildingBox(scene()), pl = scene().objects.find(o => o.kind === "parcel"); return JSON.stringify([sh.type, sh.ref, sh.scale, sh.paper, b && [...b.lo, ...b.hi].map(Math.round), pl && sh.type === "site" && pl.recipe?.params?.outline, sh.type === "table" ? version : 0]); };
  const change = (f) => { const s = set(); f(s); return save(ctx, s); };
  const patch = (id, p) => change(s => { s.list = s.list.map(x => (x.id === id ? { ...x, ...p } : x)); });
  const note = (id, r, sh) => { drawn.set(id, { key: keyOf(sh), ...r }); fits.set(id, { key: fitKey(sh), warn: (r.warn || []).find(x => x.type === "fit") || null }); };

  // ---- the sheet, in the view's place
  // (its fixed words marked: i18n-live.js puts them in again; label: a word of WORDS, or a sign)
  const stage = document.createElement("section"); stage.className = "c3-sht-stage"; stage.hidden = true; stage.setAttribute("aria-label", W.page); stage.dataset.tAria = "sht:page";
  const b = (act, label, tip, cls = "") => `<button type="button" class="c3-sht-b ${cls}" data-sht="${act}"${tip ? ` aria-label="${esc(W[tip])}" data-tipraw="${esc(W[tip])}" data-t-aria="sht:${tip}" data-t-tipraw="sht:${tip}"` : ""}${label in WORDS.tr ? ` data-t="sht:${label}">${esc(W[label])}` : `>${label}`}</button>`;
  stage.innerHTML = `<header>${b("back", "back", "", "main")}<span class="c3-sht-nav">${b("prev", "‹", "prev")}<b class="c3-sht-name" aria-live="polite"></b>${b("next", "›", "next")}</span><span class="c3-sht-zoom">${b("pdf", "stage_pdf", "one_pdf_tip")}${b("in3d", "in3d")}${b("out", "−", "zoomOut")}${b("fit", "%", "fit")}${b("in", "+", "zoomIn")}</span></header>
    <div class="c3-sht-line" role="status"></div><div class="c3-sht-desk" tabindex="0" role="img"><div class="c3-sht-page"></div></div>`;
  view.append(stage);
  const desk = stage.querySelector(".c3-sht-desk"), page = stage.querySelector(".c3-sht-page"), line = stage.querySelector(".c3-sht-line"), paperRoot = page.attachShadow({ mode: "open" });
  let zoom = 0, size = PAPERS.A3;                    // px per mm; 0: the whole page
  const whole = () => Math.max(0.2, Math.min((desk.clientWidth - 32) / size[0], (desk.clientHeight - 32) / size[1]));
  function lay(at) {
    const z0 = page.offsetWidth / size[0] || 1, z = zoom || whole(), r = desk.getBoundingClientRect(), c = at || [r.left + r.width / 2, r.top + r.height / 2], q = page.getBoundingClientRect(), mm = [(c[0] - q.left) / z0, (c[1] - q.top) / z0];
    page.style.width = size[0] * z + "px"; page.style.height = size[1] * z + "px";
    stage.querySelector('[data-sht="fit"]').textContent = Math.round(z / (96 / 25.4) * 100) + "%";
    if (zoom) { const p = page.getBoundingClientRect(); desk.scrollLeft += p.left + mm[0] * z - c[0]; desk.scrollTop += p.top + mm[1] * z - c[1]; }
  }
  const zoomBy = (f, at) => { zoom = Math.max(whole() * 0.5, Math.min(40, (zoom || whole()) * f)); if (f < 1 && zoom <= whole() * 1.02) zoom = 0; lay(at); };
  async function show(id, again) {
    const sh = one(id); if (!sh || !refOf(scene(), sh, tables)) { hide(); rows(); return; }
    if (!again) zoom = 0;
    open = id; stage.hidden = false; root.classList.add("c3-sht-on", "c3-sheetview"); mark();
    const title = name(sh); stage.querySelector(".c3-sht-name").textContent = `${sh.no}  ${title}`; desk.setAttribute("aria-label", `${sh.no} ${title}`);
    stage.querySelector('[data-sht="in3d"]').hidden = !["plan", "section", "elevation", "view"].includes(sh.type) || !refOf(scene(), sh, tables);
    job?.abort(); const mine = job = new AbortController(), have = drawn.get(id);
    size = PAPERS[sh.paper] || PAPERS.A3;
    if (have && have.key === keyOf(sh)) { put(have.svg); line.textContent = ""; return; }
    if (!again) paperRoot.innerHTML = ""; lay();
    line.textContent = W.drawing + "…";
    try {
      await EV.breath();
      const r = await draw(ctx, sh, { signal: mine.signal, tables, onProgress: (p) => { if (job === mine) line.textContent = `${W.drawing}… ${Math.min(99, Math.round(p * 100))}%`; } });
      if (job !== mine) return;
      note(id, r, sh); put(r.svg); line.textContent = r.svg ? "" : W.failed; rows();
    } catch (e) { if (e.name === "AbortError") return; console.error(e); if (job === mine) line.textContent = W.failed; }
  }
  // (in a root of its own: the tool's styles do not reach into the drawing)
  const put = (svg) => { paperRoot.innerHTML = `<style>svg{display:block;width:100%;height:100%}</style>${svg.replace(/<\?xml[^>]*\?>\s*/, "")}`; lay(); };
  function hide(focus) { if (stage.hidden) return; job?.abort(); job = null; const had = stage.contains(document.activeElement); open = ""; stage.hidden = true; root.classList.remove("c3-sht-on", "c3-sheetview"); paperRoot.innerHTML = ""; mark(); if (focus && had) (body?.querySelector(".c3-sht-t") || ed.canvas).focus({ preventScroll: true }); }
  const step = (k) => { const l = set().list, i = l.findIndex(x => x.id === open); if (l[i + k]) show(l[i + k].id); };
  // the same thing in the model: the storey's plan, the façade, the cut
  function in3d() {
    const sh = one(open), r = sh && refOf(scene(), sh, tables); if (!r) return; hide();
    if (sh.type === "plan") { if (sh.ref) ed.enter?.(sh.ref); ed.setView("plan"); }
    else if (sh.type === "elevation") { ed.clearSection(); ed.setView("elev_" + sh.ref); }
    else if (sh.type === "view") ed.applyView?.(r);
    else if (sh.type === "section") { ed.clearSection(); ed.cutAt([...r.n, 0], [...r.p, 0]); ed.lookAtSection?.(); }
    ed.canvas.focus({ preventScroll: true });
  }
  const onStage = (act) => ({ back: () => hide(true), prev: () => step(-1), next: () => step(1), in: () => zoomBy(1.4), out: () => zoomBy(1 / 1.4), fit: () => { zoom = 0; lay(); }, in3d, pdf: () => { if (open) onePdf(open); } }[act]?.());
  stage.addEventListener("click", (e) => { const x = e.target.closest("[data-sht]"); if (x) onStage(x.dataset.sht); });
  desk.addEventListener("wheel", (e) => { e.preventDefault(); if (e.shiftKey) { desk.scrollLeft += e.deltaY || e.deltaX; return; } zoomBy(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.004)), [e.clientX, e.clientY]); }, { passive: false });
  desk.addEventListener("dblclick", (e) => { if (zoom) { zoom = 0; lay(); } else { zoom = whole() * 3; lay([e.clientX, e.clientY]); } });
  desk.addEventListener("pointerdown", (e) => {
    if (e.button > 1 || e.pointerType === "touch") return; const s = [e.clientX + desk.scrollLeft, e.clientY + desk.scrollTop];
    const move = (q) => { desk.scrollLeft = s[0] - q.clientX; desk.scrollTop = s[1] - q.clientY; }, up = () => { desk.removeEventListener("pointermove", move); desk.classList.remove("grab"); };
    desk.setPointerCapture(e.pointerId); desk.classList.add("grab"); desk.addEventListener("pointermove", move); desk.addEventListener("pointerup", up, { once: true }); desk.addEventListener("pointercancel", up, { once: true });
  });
  new ResizeObserver(() => { if (!stage.hidden && !zoom) lay(); }).observe(desk);
  // with a sheet open the model's keys rest (Delete would take away a wall nobody sees); undo goes on
  ctx.keys.push((e, inField) => {
    if (stage.hidden || inField || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.(".c3-dock, .c3-bar, .c3-menu, dialog, [role=dialog]")) return false;
    const act = { Escape: "back", "+": "in", "=": "in", "-": "out", 0: "fit", PageUp: "prev", PageDown: "next" }[e.key];
    if (act) { onStage(act); return true; }
    if (e.key.startsWith("Arrow") && e.target === desk) { desk.scrollBy({ ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key] ? { left: { ArrowLeft: -60, ArrowRight: 60 }[e.key] || 0, top: { ArrowUp: -60, ArrowDown: 60 }[e.key] || 0 } : {}); return true; }
    return !["Tab", "Enter", " ", "Shift", "F1", "F5", "F11", "F12"].includes(e.key);
  });

  // ---- the panel
  const opt = (v, on, l = v) => `<option value="${esc(v)}"${on ? " selected" : ""}>${esc(l)}</option>`;
  function addMenu(s) {
    const sc = scene(), has = (t, r = "") => s.list.some(x => x.type === t && (x.ref || "") === r), grp = (l, items) => (items.length ? `<optgroup label="${esc(l)}">${items.map(([t, r, n]) => opt(t + ":" + r, false, n)).join("")}</optgroup>` : ""), n = (t, r) => titleOf(sc, { type: t, ref: r }, ctx.ui, tables), of = (t, refs) => refs.filter(r => !has(t, r)).map(r => [t, r, n(t, r)]);
    const h = grp(W.addPlan, of("plan", PS.storeysOf(sc).map(x => x.id))) + grp(W.addSection, of("section", PS.sectionsOf(sc).map(x => x.id))) + grp(W.addElevation, of("elevation", DIRS)) + grp(W.addOther, [...of("site", [""]), ...of("roof", [""])]) + grp(W.addView, viewsOf(sc).filter(v => !has("view", v.id)).map(v => ["view", v.id, v.name || v.id])) + grp(W.addTable, list(tables).filter(t => !has("table", t.id)).map(t => ["table", t.id, t.title]));
    return h ? `<select class="c3-sht-add" data-sht="add" aria-label="${esc(W.add)}"><option value="">${esc(W.add)}</option>${h}</select>` : "";
  }
  function row(sh) {
    const gone = !refOf(scene(), sh, tables), t = name(sh), f = fits.get(sh.id), bad = !gone && f && f.key === fitKey(sh) ? f.warn : null, plain = ["view", "table"].includes(sh.type), sg = bad?.suggest || {};
    const fix = [sg.scale && `<button type="button" class="c3-sht-fix" data-sht="fixscale" data-v="${sg.scale}">1/${sg.scale}</button>`, sg.paper && `<button type="button" class="c3-sht-fix" data-sht="fixpaper" data-v="${sg.paper}">${sg.paper}</button>`].filter(Boolean);
    const extra = sh.id !== open || gone ? "" : sh.type === "elevation" || sh.type === "site" ? `<label class="c3-check"><input type="checkbox" data-sht="trees"${sh.type === "site" ? (sh.opts?.trees !== false ? " checked" : "") : sh.opts?.trees ? " checked" : ""}> ${esc(W.trees)}</label>` : sh.type === "section" ? `<label class="c3-check"><input type="checkbox" data-sht="furniture"${sh.opts?.furniture !== false ? " checked" : ""}> ${esc(W.furniture)}</label><label>${esc(W.letter)} <input type="text" class="c3-sht-letter" data-sht="letter" maxlength="4" value="${esc(refOf(scene(), sh).name)}"></label>` : "";
    return `<li data-id="${esc(sh.id)}" class="${gone ? "gone" : ""}${sh.id === open ? " open" : ""}">
      <div class="c3-sht-r1"><span class="c3-sht-grip" data-tipraw="${esc(W.drag)}" aria-hidden="true">⠿</span><input type="checkbox" data-sht="on" aria-label="${esc(fill(W.on, { t }))}"${sh.on !== false && !gone ? " checked" : ""}${gone ? " disabled" : ""}><span class="c3-sht-no"${gone ? "" : ` data-sht="open"`}>${esc(sh.no)}</span>${renaming === sh.id ? `<input type="text" class="c3-sht-in" data-sht="title" aria-label="${esc(W.newName)}" value="${esc(sh.title || t)}">` : `<button type="button" class="c3-sht-t" data-sht="open"${gone ? " disabled" : ""}${sh.id === open ? ` aria-current="true"` : ""} data-tipraw="${esc(fill(W.preview, { t }))}" aria-description="${esc(W.rename)}: F2. ${esc(W.drag)}"><svg class="c3-sht-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>${esc(t)}</span></button>`}${gone ? "" : `<button type="button" class="c3-sht-pdf" data-sht="onepdf" aria-label="${esc(W.one_pdf_tip + ": " + t)}" data-tipraw="${esc(W.one_pdf_tip)}"${busy ? " disabled" : ""}>${esc(W.one_pdf)}</button>`}<button type="button" class="c3-sht-dots" data-sht="menu" aria-expanded="${menuOf === sh.id}" aria-label="${esc(fill(W.more, { t }))}" data-tipraw="${esc(fill(W.more, { t }))}">⋯</button></div>
      <div class="c3-sht-r2"${menuOf === sh.id || gone ? "" : " hidden"}>${gone ? `<em>${esc(W["gone_" + sh.type] || "")}</em>` : `${plain ? "" : `<select data-sht="scale" aria-label="${esc(W.scale + ": " + t)}">${[...new Set([...SCALES, sh.scale])].sort((x, y) => x - y).map(v => opt(String(v), v === sh.scale, "1/" + v)).join("")}</select>`}<select data-sht="paper" aria-label="${esc(W.paper + ": " + t)}">${PAPER_NAMES.map(v => opt(v, v === sh.paper)).join("")}</select>${extra}`}<button type="button" class="c3-mini c3-sht-rm" data-sht="remove" aria-label="${esc(W.remove + ": " + t)}">${esc(W.remove)}</button></div>
      ${bad ? `<p class="c3-sht-warn"><span aria-hidden="true">▲</span> ${fix.length ? esc(W.noFit).replace("{x}", () => fix.join(` ${esc(W.or)} `)) : esc(W.never)}</p>` : ""}</li>`;
  }
  // one choice for all the ticked sheets: what they have in common, or "mixed"
  function every(s, k, l, vals, label, tip, say1) {
    if (!l.length) return ""; const now = new Set(l.map(x => x[k])), v = now.size === 1 ? l[0][k] : null;
    return `<label data-tipraw="${esc(tip)}">${esc(W[k])} <select data-sht="all${k}" aria-label="${esc(label)}">${v == null ? `<option value="" selected>${esc(W.mixed)}</option>` : ""}${[...new Set([...vals, ...(v == null ? [] : [v])])].map(x => opt(String(x), x === v, say1(x))).join("")}</select></label>`;
  }
  // Tek pafta: a plan of a storey (1/50), the site plan or a section, alone, instead of the whole set
  let menuOf = "";
  function singleMenu() {
    const sc = scene(), sts = PS.storeysOf(sc), secs = PS.sectionsOf(sc);
    const items = [...sts.map(st => opt("plan:" + st.id, false, fill(W.single_plan, { s: st.name || W.storey }))), opt("site:", false, W.site), ...secs.map(x => opt("section:" + x.id, false, titleOf(sc, { type: "section", ref: x.id }, ctx.ui, tables)))];
    return `<select class="c3-sht-add c3-sht-single" data-sht="single" aria-label="${esc(W.single_tip)}" data-tipraw="${esc(W.single_tip)}"><option value="">${esc(W.single)}</option>${items.join("")}</select>`;
  }
  async function onePdf(id) {
    if (busy) return; const sh = one(id); if (!sh) return;
    const lang = ctx.ui; say(() => W.printing + "…"); rows();
    try {
      const l = await buildSheets(ctx, [id], { lang }); if (!l.length) { toast(W.failed, true); return; }
      const pr = scene().doc?.project || {}, f = fileOf(l[0]) + ".pdf";
      const bytes = await sheetsToPdf(l, { title: [pr.name || ctx.opts?.title || "", l[0].title].filter(Boolean).join(" · "), lang, author: pr.architect || "" });
      ctx.download(new Blob([bytes], { type: "application/pdf" }), f); sayToast(ctx, fill(W.done, { f }), { tone: "ok" }); ctx.reportExport("pdf");
    } catch (e) { console.error(e); toast(W.failed, true); }
    finally { busy = ""; rows(); }
  }
  function rows() {
    if (!body || dock.current !== "sheets") return;
    const s = set(), at = document.activeElement, li = body.contains(at) ? at.closest("[data-id]")?.dataset.id : "", act = body.contains(at) ? at.dataset.sht : "", sel = act === "title" || act === "letter" ? [at.value, at.selectionStart, at.selectionEnd] : null, top = body.scrollTop;
    const n = s.list.filter(x => x.on !== false && refOf(scene(), x, tables)).length, dxfN = s.list.filter(x => x.on !== false && refOf(scene(), x, tables) && !["view", "table"].includes(x.type)).length, solid = scene().objects.some(o => o.mesh?.f.length && !o.hidden), hid = scene().objects.filter(o => o.hidden && !NO_COUNT.has(o.kind)).length, stops = ctx.audit?.counts?.()?.engel || 0;
    body.innerHTML = !s.list.length ? `<p>${esc(solid ? W.intro : W.empty)}</p>${solid ? `<div class="c3-sht-start"><button type="button" class="c3-sht-main" data-sht="make"${busy ? " disabled" : ""}>${esc(W.make)}</button>${singleMenu()}</div><p class="c3-muted">${esc(W.makeTip)}</p>` : ""}<p class="c3-sht-busy" role="status">${esc(busyText())}</p>`
      : `${withoutPlan(scene()).map(st => `<p class="c3-sht-note" data-st="${esc(st.id)}">${esc(fill(W.noPlan, { s: st.name || W.storey }))} <button type="button" class="c3-sht-fix" data-sht="addplan">${esc(W.addIt)}</button> <button type="button" class="c3-sht-link" data-sht="skip">${esc(W.skip)}</button></p>`).join("")}
      <div class="c3-sht-top"><label class="c3-check"><input type="checkbox" data-sht="all"${n === s.list.length ? " checked" : ""}> ${esc(W.all)}</label><label>${esc(W.prefix)} <input type="text" class="c3-sht-letter" data-sht="prefix" maxlength="6" value="${esc(s.prefix)}"></label></div>
      <div class="c3-sht-every${n ? "" : " off"}" role="group" aria-label="${esc(W.allTip)}"><b>${esc(W.ticked)}</b>${n ? every(s, "scale", s.list.filter(x => x.on !== false && HOUSE.has(x.type)), SCALES, W.allScale, W.allScaleTip, v => "1/" + v) + every(s, "paper", s.list.filter(x => x.on !== false), PAPER_NAMES, W.allPaper, W.allTip, v => v) : `<label>${esc(W.scale)} <select disabled aria-label="${esc(W.allScale)}"><option>–</option></select></label><label>${esc(W.paper)} <select disabled aria-label="${esc(W.allPaper)}"><option>–</option></select></label>`}</div>
      <ol class="c3-sht-list">${s.list.map(row).join("")}</ol>${addMenu(s)}
      <div class="c3-sht-go"><button type="button" class="c3-sht-main" data-sht="pdf" data-tipraw="${esc(W.pdfTip)}"${busy || !n ? " disabled" : ""}>${esc(fill(W.pdf, { n }))}</button><p class="c3-sht-busy" role="status">${esc(busyText())}</p>${making ? `<button type="button" class="c3-sht-link" data-sht="stop">${esc(W.stop)}</button>` : ""}</div>
      <div class="c3-sht-out"><details${other ? " open" : ""}><summary>${esc(W.other)}</summary><div class="c3-sht-more">${["svg", "png150", "png300"].map(k => `<button type="button" class="c3-sht-b" data-sht="${k}"${busy || !n ? " disabled" : ""}>${esc(W[k])}</button>`).join("")}</div></details>
      ${stops ? `<button type="button" class="c3-sht-link bad" data-sht="audit">${esc(fill(W.audit, { n: stops }))}</button>` : ""}${hid ? `<p class="c3-muted">${esc(fill(W.hidden, { n: hid }))}</p>` : ""}${dxfN < n ? `<p class="c3-muted">${esc(fill(W.dxf_note, { n: dxfN }))}</p>` : ""}<p class="c3-muted">${esc(W.pdfTip)}</p><button type="button" class="c3-sht-link" data-sht="again">${esc(W.again)}</button></div>`;
    body.scrollTop = top;
    if (act) { const q = (li ? [...body.querySelectorAll("[data-id]")].find(x => x.dataset.id === li) : body)?.querySelector(`[data-sht="${act}"]`); if (q) { q.focus({ preventScroll: true }); if (sel && q.setSelectionRange) { q.value = sel[0]; q.setSelectionRange(sel[1], sel[2]); } } else if (!body.contains(document.activeElement)) body.closest(".c3-dockpanel").querySelector("h2").focus({ preventScroll: true }); }
    const box = body.querySelector('[data-sht="all"]'); if (box) box.indeterminate = n > 0 && n < s.list.length;
    check();
  }
  let other = false;
  const mark = () => rows();
  // busy: what is being made, said in the language now (a function: read again when the language changes)
  const busyText = () => (typeof busy === "function" ? busy() : busy);
  const say = (t) => { busy = t; const p = body?.querySelector(".c3-sht-busy"); if (p) p.textContent = busyText(); };
  // which drawings do not fit: tried in quiet moments, one after another, each kept for when it is opened
  function check() {
    clearTimeout(checkT);
    checkT = setTimeout(async () => {
      if (checking || busy || dock.current !== "sheets") return;
      const sh = set().list.find(x => x.type !== "view" && x.id !== open && refOf(scene(), x, tables) && fits.get(x.id)?.key !== fitKey(x)); if (!sh) return;
      checking = new AbortController();
      try { note(sh.id, await draw(ctx, sh, { signal: checking.signal, tables }), sh); } catch (e) { if (e.name !== "AbortError") { console.error(e); fits.set(sh.id, { key: fitKey(sh), warn: null }); } }
      checking = null;
      // (only the row that has something to say is drawn again)
      if (fits.get(sh.id)?.warn && !renaming && !dragging) rows(); else check();
    }, 250);
  }
  // a button that rests while its work goes on loses the focus: given back when it is done
  const backTo = (sel) => { if (document.activeElement === document.body && dock.current === "sheets") body.querySelector(sel)?.focus({ preventScroll: true }); };
  async function make(renew) {
    const sc = scene(); if (!sc.objects.some(o => o.mesh?.f.length)) return;
    const lang = ctx.ui; say(() => W.making + "…"); rows();
    try {
      const S = await lists(); try { tables = await allTables(sc, lang, S); tablesLang = lang; S?.keepMarks?.(ed); } catch (e) { console.error(e); }
      const old = set(), s = defaultSet(scene(), { tables: list(tables).filter(t => t.rows?.length) }); if (renew) s.prefix = old.prefix;
      const need = async (sh, scale) => { const k = s.list.indexOf(sh) + 1; say(() => `${W.making}… ${k}/${s.list.length}`); await EV.breath(); const g = (await draw(ctx, { ...sh, scale, paper: "A3" }, { tables, lang, onProgress: () => { } })).warn.find(x => x.type === "fit"); return g ? g.suggest?.paper || null : "A3"; };
      for (const l of [s.list.filter(x => HOUSE.has(x.type)), s.list.filter(x => x.type === "site")]) if (l.length) { const c = await chooseScale(l, need, l[0].type === "site" ? 200 : 50); for (const sh of l) Object.assign(sh, c); }
      // (the sections by the document's own name from now on: one kept later must not push these out)
      if (!list(scene().doc?.sections).length && PS.sectionsOf(scene()).length) ed.setDoc("sections", ownSections(scene()));
      save(ctx, numbered(s)); if (renew) toast(() => W.againDone, { tone: "ok", action: { label: () => W.undo + (ctx.keyLabel ? " (" + ctx.keyLabel("Ctrl+Z") + ")" : ""), run: () => ed.undo() } });
    } finally { busy = ""; rows(); backTo(".c3-sht-t"); }
  }
  // ---- out: one PDF, files
  const fileOf = (sh) => fileName(scene().doc?.project?.name || ctx.opts?.title || "", sh);
  const progress = (i, n, t) => say(() => `${W.printing}… ${i + 1}/${n}: ${t}`);
  async function collect(lang) { return await buildSheets(ctx, null, { lang, onProgress: progress }); }
  // the file's name: the project's, as the zip names it (no letters a system refuses)
  const pdfFile = (lang) => (slug(scene().doc?.project?.name || ctx.opts?.title || "") || (lang === "en" ? "project" : "proje")) + (lang === "en" ? "_sheets.pdf" : "_paftalar.pdf");
  let making = null;
  async function pdf() {
    if (busy) return;
    const run = making = new AbortController(), t0 = performance.now(), lang = ctx.ui; say(() => W.printing + "…"); rows();
    try {
      const l = await buildSheets(ctx, null, { signal: run.signal, lang, onProgress: progress }); if (!l.length) { toast(W.none, true); return; }
      const pr = scene().doc?.project || {}, f = pdfFile(lang);
      const bytes = await sheetsToPdf(l, { title: [pr.name || ctx.opts?.title || "", WORDS[lang].docTitle].filter(Boolean).join(" · "), lang, author: pr.architect || "", signal: run.signal, onProgress: (i, n) => say(() => `${W.writing}… ${Math.min(i + 1, n)}/${n}`) });
      if (run.signal.aborted) throw new DOMException("aborted", "AbortError");
      ctx.download(new Blob([bytes], { type: "application/pdf" }), f); sayToast(ctx, fill(W.done, { f }) + (await import("./pdf.js")).lostNote(ctx.ui), { tone: "ok" }); ctx.reportExport("pdf");
      console.info(`pdf: ${l.length} sheets, ${bytes.length} bytes, ${Math.round(performance.now() - t0)} ms`);
    } catch (e) { if (e?.name === "AbortError") toast(W.stopped); else { console.error(e); toast(W.failed, true); } }
    finally { if (making === run) making = null; busy = ""; rows(); backTo('[data-sht="pdf"]'); }
  }
  function toPNG(sh, dpi) {
    return new Promise((ok, no) => {
      const [mw, mh] = PAPERS[sh.paper], w = Math.round(mw / 25.4 * dpi), h = Math.round(mh / 25.4 * dpi), url = URL.createObjectURL(new Blob([sh.svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, `width="${w}" height="${h}"`)], { type: "image/svg+xml" })), im = new Image();
      im.onload = () => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"); if (!g) { no(new Error("big")); return; } g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url); cv.toBlob(x => (x ? ok(x) : no(new Error("big"))), "image/png"); };
      im.onerror = () => no(new Error("svg")); im.src = url;
    });
  }
  async function files(kind) {
    if (busy) return; const dpi = kind === "png300" ? 300 : 150, lang = ctx.ui; say(() => W.printing + "…"); rows();
    try {
      const l = await collect(lang); if (!l.length) { toast(W.none, true); return; }
      for (const sh of l) {
        const f = fileOf(sh) + (kind === "svg" ? ".svg" : ".png");
        ctx.download(kind === "svg" ? new Blob([sh.svg], { type: "image/svg+xml" }) : await toPNG(sh, dpi), f); toast(fill(W.done, { f }));
        await new Promise(r => setTimeout(r, 150));        // (many at once and a browser keeps only the last)
      }
      ctx.reportExport(kind === "svg" ? "svg" : "png");
    } catch (e) { console.error(e); toast(e.message === "big" ? fill(W.big, { d: dpi }) : W.failed, true); }
    finally { busy = ""; rows(); backTo(`[data-sht="${kind}"]`); }
  }
  const moveBy = (id, k) => change(s => { const i = s.list.findIndex(x => x.id === id), j = Math.max(0, Math.min(s.list.length - 1, i + k)); if (i < 0 || i === j) return; const [x] = s.list.splice(i, 1); s.list.splice(j, 0, x); });
  function remove(id) { const sh = one(id), l = set().list, i = l.findIndex(x => x.id === id); if (open === id) hide(); change(s => { s.list = s.list.filter(x => x.id !== id); if (sh?.type === "plan" && sh.ref && scene().objects.some(o => o.id === sh.ref)) s.skip = [...s.skip, sh.ref]; }); const near = l[i + 1] || l[i - 1]; if (near) [...body.querySelectorAll("[data-id]")].find(x => x.dataset.id === near.id)?.querySelector(".c3-sht-t")?.focus({ preventScroll: true }); }
  const rename = (id) => { renaming = id; rows(); const i = body.querySelector(".c3-sht-in"); i?.focus(); i?.select(); };
  function endRename(keep) { const i = body.querySelector(".c3-sht-in"), id = renaming; if (!id) return; renaming = ""; const sh = one(id), v = i?.value.trim() || "", own = sh && titleOf(scene(), { ...sh, title: "" }, ctx.ui, tables); if (keep && sh && v !== name(sh)) patch(id, { title: v === own ? "" : v.slice(0, 80) }); rows(); [...body.querySelectorAll("[data-id]")].find(x => x.dataset.id === id)?.querySelector(".c3-sht-t")?.focus({ preventScroll: true }); }

  let dragging = false;
  function wire() {
    let click = 0;
    body.addEventListener("click", (e) => {
      const x = e.target.closest("[data-sht]"), id = e.target.closest("[data-id]")?.dataset.id; if (!x || x.matches("input, select")) return;
      const act = x.dataset.sht;
      if (act === "open") { if (e.detail > 1) return; clearTimeout(click); if (open !== id) show(id); }
      else if (act === "remove") remove(id);
      else if (act === "menu") { menuOf = menuOf === id ? "" : id; rows(); [...body.querySelectorAll("[data-id]")].find(q => q.dataset.id === id)?.querySelector('[data-sht="menu"]')?.focus({ preventScroll: true }); }
      else if (act === "onepdf") onePdf(id);
      else if (act === "fixscale") { patch(id, { scale: Number(x.dataset.v) }); }
      else if (act === "fixpaper") patch(id, { paper: x.dataset.v });
      else if (act === "make") make();
      else if (act === "again") make(true);
      else if (act === "addplan") { const st = x.closest("[data-st]").dataset.st; show(addSheet(ctx, { type: "plan", ref: st })); }
      else if (act === "skip") change(s => { s.skip = [...s.skip, x.closest("[data-st]").dataset.st]; });
      else if (act === "pdf") pdf();
      else if (act === "stop") making?.abort();
      else if (["svg", "png150", "png300"].includes(act)) files(act);
      else if (act === "audit") ctx.audit?.open?.();
    });
    body.addEventListener("dblclick", (e) => { if (e.target.closest(".c3-sht-t")) rename(e.target.closest("[data-id]").dataset.id); });
    body.addEventListener("toggle", (e) => { if (e.target.matches("details")) other = e.target.open; }, true);
    body.addEventListener("change", (e) => {
      const x = e.target, id = x.closest("[data-id]")?.dataset.id, sh = id && one(id), act = x.dataset.sht;
      if (act === "on") patch(id, { on: x.checked });
      else if (act === "all") change(s => { s.list = s.list.map(q => ({ ...q, on: x.checked })); });
      else if ((act === "allscale" || act === "allpaper") && x.value) change(s => { s.list = forTicked(s.list, act === "allscale" ? { scale: Number(x.value) } : { paper: x.value }); });
      else if (act === "scale") patch(id, { scale: Number(x.value) });
      else if (act === "paper") patch(id, { paper: x.value });
      else if (act === "trees" || act === "furniture") patch(id, { opts: { ...(sh.opts || {}), [act]: x.checked } });
      else if (act === "prefix") change(s => { s.prefix = x.value.trim().slice(0, 6); });
      else if (act === "letter") { const v = x.value.trim(), all = ownSections(scene()); if (v && !all.some(s => s.name === v && s.id !== sh.ref)) ed.setDoc("sections", all.map(s => (s.id === sh.ref ? { ...s, name: v } : s))); else rows(); }
      else if (act === "single" && x.value) {
        const i = x.value.indexOf(":"), type = x.value.slice(0, i), ref = x.value.slice(i + 1), nid = addSheet(ctx, { type, ref, alone: type === "plan" ? { scale: 50, paper: "A2" } : null });
        // (a plan alone at 1/50: on A2, where a house fits at that scale; made so in the same step, one undo takes it away)
        if (nid) { rows(); show(nid); }
      }
      else if (act === "add" && x.value) { const i = x.value.indexOf(":"), nid = addSheet(ctx, { type: x.value.slice(0, i), ref: x.value.slice(i + 1) }); if (nid) show(nid); }
    });
    body.addEventListener("focusout", (e) => { if (e.target.matches(".c3-sht-in") && renaming) setTimeout(() => { if (renaming && document.activeElement !== body.querySelector(".c3-sht-in")) endRename(true); }, 0); });
    body.addEventListener("keydown", (e) => {
      const li = e.target.closest("[data-id]"), id = li?.dataset.id, used = () => { e.preventDefault(); e.stopPropagation(); };
      if (e.target.matches(".c3-sht-in")) { if (e.key === "Enter") { used(); endRename(true); } else if (e.key === "Escape") { used(); endRename(false); } return; }
      if (e.target.matches("input[type=text]")) { if (e.key === "Enter") { used(); e.target.blur(); } return; }
      if (e.key === "Escape" && open) { used(); hide(); return; }
      if (!id || e.target.matches("select")) return;
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { used(); moveBy(id, e.key === "ArrowUp" ? -1 : 1); }
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") { const q = e.key === "ArrowUp" ? li.previousElementSibling : li.nextElementSibling; used(); q?.querySelector(".c3-sht-t, [data-sht=remove]")?.focus(); }
      else if (e.key === "F2") { used(); rename(id); }
      else if (e.key === "Delete" || (e.key === "Backspace" && e.metaKey)) { used(); remove(id); }
    });
    // a row dragged by its grip: the others make room, it is put down where the pointer lets go
    body.addEventListener("pointerdown", (e) => {
      const grip = e.target.closest(".c3-sht-grip"); if (!grip || e.button) return; e.preventDefault();
      const li = grip.closest("li"), id = li.dataset.id, ol = li.parentNode, all = [...ol.children], from = all.indexOf(li), mids = all.map(x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; }), y0 = e.clientY, h = li.offsetHeight + 4; let to = from;
      dragging = true; li.classList.add("moving"); grip.setPointerCapture(e.pointerId);
      const move = (q) => { const dy = q.clientY - y0, y = mids[from] + dy; to = mids.filter((m, i) => i !== from && m < y).length; li.style.transform = `translateY(${dy}px)`; all.forEach((x, i) => { if (i !== from) x.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ""; }); };
      const end = (q) => { grip.removeEventListener("pointermove", move); dragging = false; for (const x of all) x.style.transform = ""; li.classList.remove("moving"); if (q.type === "pointerup" && to !== from) moveBy(id, to - from); };
      grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", end, { once: true }); grip.addEventListener("pointercancel", end, { once: true });
    });
  }
  dock.add({
    id: "sheets", order: 70, title: W.title, tip: W.tip,
    mount(el) { body = el; body.classList.add("c3-sht"); wire(); lists().then(async S => { try { const lang = ctx.ui; tables = await allTables(scene(), lang, S); tablesLang = lang; rows(); } catch (e) { console.error(e); } }); },
    onOpen: () => setTimeout(rows, 0), onClose: () => { checking?.abort(); if (renaming) renaming = ""; hide(); },
  });

  // ---- the model changed: an open sheet follows, the panel's rows too (never at once: this comes at each step)
  function stale() {
    version++; if (dock.current !== "sheets") return;
    checking?.abort(); clearTimeout(redrawT);
    redrawT = setTimeout(() => { if (dragging || renaming) return; if (open) show(open, true); else rows(); }, 300);
  }
  ed.on("change", stale); ed.on("healed", stale); ed.on("load", () => { hide(); drawn.clear(); fits.clear(); stale(); });
  // (its own writes show at once)
  ed.on("doc", (k) => { version++; if (dock.current !== "sheets") return; if (["sheets", "sections", "views"].includes(k)) { if (open) show(open, true); else rows(); } });

  // ---- "Kesit olarak sakla": in the section's own bar, for an upright cut
  const bar = root.querySelector(".c3-secbar");
  if (bar) {
    const k = document.createElement("button"); k.type = "button"; k.className = "c3-sht-keep"; k.textContent = W.keep; k.dataset.tipraw = W.keepTip; k.dataset.t = "sht:keep"; k.dataset.tTipraw = "sht:keepTip";
    bar.insertBefore(k, bar.querySelector('[data-sec="off"]'));
    const follow = () => { const i = ed.sectionInfo(); k.hidden = !i || i.plan || Math.abs(i.n[2]) > 0.3 || ctx.lesson; };
    k.addEventListener("click", () => { const i = ed.sectionInfo(), p = ed.sectionPlane?.()?.p; if (!i) return; const n = saveSection(ctx, { p: p || [0, 0], n: i.n }); if (n) toast(fill(W.kept, { n })); });
    ed.on("section", follow); ed.on("lesson", follow); follow();
  }
  // ---- the language changed: the same panel and the same sheet open, in the new words; the drawing is made again
  // (keyOf has the language). The lists' titles are words too: read again, then the panel drawn once more.
  let langRun = 0;
  ctx.onLang(() => {
    I.apply(stage); const kb = root.querySelector(".c3-sht-keep"); if (kb) I.apply(kb);
    dock.retitle("sheets", { title: W.title, tip: W.tip });
    const p = body?.querySelector(".c3-sht-busy"); if (p) p.textContent = busyText();
    if (open) show(open, true); else rows();
    const lang = ctx.ui, mine = ++langRun;
    if (tables && tablesLang !== lang) lists().then(S => allTables(scene(), lang, S)).then(t => {
      if (mine !== langRun || ctx.ui !== lang) return; tables = t; tablesLang = lang;
      if (open && one(open)?.type === "table") show(open, true); else rows();
    }).catch(e => console.error(e));
  }, { order: I.ORDER.panel, el: stage });
  // (over a reload of the page: the sheet that was open; anything the panel is making: asked first)
  ctx.keep?.("sheets", { get: () => ({ open }), set(x) {
    const id = x && typeof x.open === "string" ? x.open : ""; if (!id || !one(id)) return;
    // (once the panel is open and its tables are read: a while at most)
    let n = 0; const go = () => { if (open || ++n > 40) return; if (dock.current === "sheets" && tables) { if (one(id)) show(id); } else setTimeout(go, 100); };
    setTimeout(go, 0);
  } });
  ctx.busy?.push(() => busyText());
  ctx.commands.push({ id: "sheets", get title() { return W.title + ": " + W.make; }, get group() { return W.title; }, run: () => { dock.open("sheets"); if (!set().list.length) make(); } });
}
