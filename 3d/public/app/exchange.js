// 3d.compu.tr: İndir, the last step of the route: the drawings as DXF, the building as IFC, the model as glTF, OBJ and
// STL, and everything a hand-in needs as one folder. The panel says what will be written before it is written.
// The writers are modules of their own, loaded when first used: dxfout.js, ifc.js, export.js, zip.js.
//   outgoing(scene, {rebar, furniture, site, visible}) -> {ids, hidden, things, floor}: what goes out. Pure
//     The finished building: scaffolds, props and guards never, starter bars only when asked for, hidden things not
//     (as in the drawings and the lists). visible (ed.visibleIds()): just what is on screen, whatever it is: the
//     other choices then say nothing
//     hidden: how many hidden things stay behind    things: how many things go (a window is one)
//     floor: Map(id -> storey id) for what stands on a storey without saying so (a window's outer render)
// Sheets come from sheets.js buildSheets, lists from schedule.js; without those one plan a storey, and no lists.
// Nothing is downloaded before all of it is made: a stopped run leaves no half file.
import * as SC from "./scene.js";
import * as U from "../core/units.js";
import * as M from "../core/mesh.js";
import { classify } from "./classify.js";
import { fileSlug } from "../core/zip.js";
import { say } from "./context.js";
import * as I from "./i18n-live.js";

export const css = true;
export const live = true;
export const WORDS = {
  tr: {
    title: "Teslim", tip: "İndir ve teslim et: pafta, DXF, IFC, klasör, video",
    v_t: "Yapım süreci videosu (MP4)", v_d: "Bina aşama aşama yükselir, kamera çevresinde döner: sunum ve jüri için.", v_b: "Videoyu hazırla", other: "Diğer biçimler", other_d: "DXF, IFC, glTF, OBJ, STL ve proje dosyası; ayarlarıyla.", fix: "Düzelt", d_audit: "05_denetim", audit_file: "denetim", area_file: "alan-hesabi",
    finished: "Bitmiş bina yazılır", onscreen: "Ekranda görünenler yazılır", nothing: "Henüz yazılacak bir şey yok. Soldan bir araçla çizmeye başlayın.",
    phase: "Ekranda aşama {p} var; dosyaya bitmiş bina yazılır.", show_done: "Bitmiş binayı göster", filter: "Ekranda süzgeç açık; dosyaya binanın tamamı yazılır.", raw: "Ekranda kaba inşaat var; dosyaya bitmiş bina yazılır.", hidden: "{n} gizli nesne dosyaya girmez.",
    folder: "Teslim klasörü (.zip)", folder_d: "Paftalar (tek PDF'te ve ayrı ayrı SVG ve DXF), listeler, alan hesabı, denetim raporu, IFC ve proje dosyası tek klasörde.", folder_b: "Klasörü hazırla", pdf: "Yalnız paftaların PDF'i için: Pafta panelinde Seçilenleri PDF indir.", pdf_file: "paftalar",
    ck: "Teslimden önce", ck_name: "Proje adı", ck_plot: "Ada / parsel", ck_sheets: "Paftalar", ck_audit: "Denetim", none: "yazılmamış", sheets_n: "{n} pafta", sheets_auto: "takım yok, kat planları yazılır", audit_ok: "açık aykırılık yok", audit_n: "{n} açık aykırılık", audit_kept: "{n} aykırılık gerekçesiyle kabul edildi", audit_idle: "henüz denetlenecek bir şey yok", audit_warn: "{n} uyarı", audit_data: "{n} veri eksik", audit_plot: "parsel yok", go: "Git", ck_idle: "Henüz yok", ck_warn: "Bakılmalı", ck_ok: "Tamam", ck_no: "Eksik",
    dxf_d: "AutoCAD ve mühendisler için, gerçek ölçüde.", dxf_pick: "Paftalar", all: "Hepsi", dxf_none: "Çizilecek kat ya da pafta yok.", dxf_n: "{n} pafta seçili",
    model: "Model", in_model: "Dosyaya girenler", rebar: "Donatı dahil", furniture: "Mobilya", site: "Arazi ve çevre", visible: "Yalnız görünenler", visible_d: "Aşama ve süzgeç ekrandaki gibi; donatı ve iskele de görünüyorsa yazılır.",
    ifc_d: "BIM programları ve koordinasyon için: katlar, türler, malzemeler.", ifc_more: "Bir nesnenin kimliği (GlobalId) her indirişte aynıdır. Yeniden serilen sıva ve kaplama yeni kimlik alır.", glb_d: "Görselleştirme, web, Blender.", obj_d: "Hemen her 3B program. Renkleriyle birlikte, küçük bir zip.", stl_d: "3B baskı. Yalnız kapalı gövdeler, milimetre.",
    json: "Proje dosyası (.json)", json_d: "3d.compu.tr'de yeniden açılır.", get: "İndir", get_f: "{f} indir",
    working: "Hazırlanıyor", stop: "Durdur", stopped: "Durduruldu, dosya indirilmedi.", failed: "{f} hazırlanamadı.", missed: "Klasöre girmeyen: {l}", done: "İndirildi: {f}", open_left: "{n} açık yüzey dışarıda kaldı.", stl_none: "Basılacak kapalı gövde yok.", still: "Önce süren iş bitsin ya da durdurun.",
    s_plan: "{s} Planı", s_whole: "Plan", d_sheets: "01_paftalar", d_dxf: "02_dxf", d_lists: "03_listeler", d_model: "04_model", readme: "OKU.txt",
    r_head: "Teslim klasörü", r_date: "Tarih", r_project: "Proje", r_plot: "Ada / Parsel", r_list: "İçindekiler", r_units: "Ölçü ve birimler", r_dxf: "DXF: AutoCAD R2000, gerçek ölçüde, 1 birim = 1 cm. Katmanlar: KESIT-BETON, KESIT-DUVAR, GORUNUS, KAPI, PENCERE, OLCU, AKS ve ötekiler.", r_ifc: "IFC: IFC4, metre. Kat, tür, malzeme ve mahal alanları içindedir. İskele, kalıp ve filizler yoktur.", r_glb: "GLB: metre, Y yukarı.", r_svg: "SVG: her pafta ayrı dosya, kağıt ölçüsünde (mm).", r_pdf: "PDF: bütün paftalar tek dosyada, her biri kendi kağıdında, gerçek ölçüde. Yazılar seçilip aranabilir; ölçü, mobilya, tarama gibi katmanlar PDF okuyucuda kapatılabilir. Kağıda basarken gerçek boyutu (yüzde 100) seçin.", r_csv: "CSV: Excel ve Numbers ile açılır.", r_json: "JSON: 3d.compu.tr'de Aç ile yeniden açılır.", r_audit: "Denetimde açık aykırılık", r_missed: "Hazırlanamayanlar", r_note: "Statik hesap yerine geçmez; ölçüleri şantiyede doğrulayın.",
  },
  en: {
    title: "Hand in", tip: "Download and hand in: sheets, DXF, IFC, the folder, the video",
    v_t: "Construction video (MP4)", v_d: "The building rises phase by phase while the camera turns round it: for a presentation or a jury.", v_b: "Make the video", other: "Other formats", other_d: "DXF, IFC, glTF, OBJ, STL and the project file, with their options.", fix: "Fix", d_audit: "05_checks", audit_file: "checks", area_file: "area-table",
    finished: "The finished building is written", onscreen: "What is on screen is written", nothing: "Nothing to write yet. Start drawing with a tool on the left.",
    phase: "Phase {p} is on screen; the file holds the finished building.", show_done: "Show the finished building", filter: "A filter is on; the file holds the whole building.", raw: "The structural shell is on screen; the file holds the finished building.", hidden: "{n} hidden objects stay out of the file.",
    folder: "Hand-in folder (.zip)", folder_d: "Sheets (in one PDF, and each as SVG and DXF), lists, the area table, the check report, IFC and the project file in one folder.", folder_b: "Prepare the folder", pdf: "For the sheets' PDF alone: Download the ticked ones as PDF in the Sheets panel.", pdf_file: "sheets",
    ck: "Before the hand-in", ck_name: "Project name", ck_plot: "Block / plot", ck_sheets: "Sheets", ck_audit: "Checks", none: "not filled in", sheets_n: "{n} sheets", sheets_auto: "no set yet, floor plans are written", audit_ok: "no open breach", audit_n: "{n} open breaches", audit_kept: "{n} breaches accepted with a reason", audit_idle: "nothing to check yet", audit_warn: "{n} warnings", audit_data: "{n} data missing", audit_plot: "no plot", go: "Go", ck_idle: "Not yet", ck_warn: "To look at", ck_ok: "Done", ck_no: "Missing",
    dxf_d: "For AutoCAD and the engineers, at real size.", dxf_pick: "Sheets", all: "All", dxf_none: "No storey or sheet to draw.", dxf_n: "{n} sheets ticked",
    model: "Model", in_model: "What goes in", rebar: "With starter bars", furniture: "Furniture", site: "Site and surroundings", visible: "Only what is on screen", visible_d: "Phase and filter as on screen; starter bars and scaffold too when they show.",
    ifc_d: "For BIM programs and coordination: storeys, types, materials.", ifc_more: "An object keeps its id (GlobalId) in every download. A coat that is laid again gets a new one.", glb_d: "Visualisation, web, Blender.", obj_d: "Nearly every 3D program. With its colours, in a small zip.", stl_d: "3D printing. Closed solids only, millimetres.",
    json: "Project file (.json)", json_d: "Opens again in 3d.compu.tr.", get: "Download", get_f: "Download {f}",
    working: "Preparing", stop: "Stop", stopped: "Stopped, nothing was downloaded.", failed: "Could not prepare {f}.", missed: "Left out of the folder: {l}", done: "Downloaded: {f}", open_left: "{n} open surfaces were left out.", stl_none: "No closed solid to print.", still: "Let the running job finish, or stop it.",
    s_plan: "{s} Plan", s_whole: "Plan", d_sheets: "01_sheets", d_dxf: "02_dxf", d_lists: "03_lists", d_model: "04_model", readme: "README.txt",
    r_head: "Hand-in folder", r_date: "Date", r_project: "Project", r_plot: "Block / Plot", r_list: "Contents", r_units: "Sizes and units", r_dxf: "DXF: AutoCAD R2000, real size, 1 unit = 1 cm. Layers: CUT-CONCRETE, CUT-WALL, SEEN, DOOR, WINDOW, DIMENSION, AXIS and others.", r_ifc: "IFC: IFC4, metres. Holds storeys, types, materials and room areas. No scaffold, formwork or starter bars.", r_glb: "GLB: metres, Y up.", r_svg: "SVG: each sheet a file of its own, at paper size (mm).", r_pdf: "PDF: all the sheets in one file, each on its own paper, at true size. The text can be selected and searched; layers such as dimensions, furniture and hatches can be turned off in a PDF reader. To put it on paper, choose actual size (100 percent).", r_csv: "CSV: opens in Excel and Numbers.", r_json: "JSON: opens again in 3d.compu.tr with Open.", r_audit: "Open breaches in the checks", r_missed: "Could not be prepared", r_note: "Not a structural calculation; check the sizes on site.",
  },
};

// ---------- what goes out ----------
export function outgoing(scene, { rebar = false, furniture = true, site = true, visible = null } = {}) {
  const cls = classify(scene), by = new Map(scene.objects.map(o => [o.id, o])), ids = new Set(), floor = new Map(), named = new Set(), storeys = scene.objects.filter(o => o.kind === "storey");
  let hidden = 0;
  // hidden itself, in something hidden, in a hidden wall (a door with all its parts); a name with "__" is a helper of the tool
  const gone = (o) => { for (let x = o, i = 0; x && i < 100; x = by.get(x.parent), i++) if (x.hidden || String(x.name || "").startsWith("__") || (x.host && by.get(x.host)?.hidden)) return true; return false; };
  for (const o of scene.objects) {
    const c = cls.get(o.id);
    if (["guide", "underlay", "parcel"].includes(o.kind)) continue;
    // (a storey is a place, not a thing on the screen: it is there whenever something on it is)
    if (visible && o.kind !== "storey" ? !visible.has(o.id) : c.temporary) continue;
    if (!visible && ((o.kind === "rebar" && !rebar) || (c.cat === "furniture" && !furniture) || (c.cat === "site" && !site))) continue;
    if (!visible && gone(o)) { if (!c.part && o.kind !== "storey") hidden++; continue; }
    ids.add(o.id);
    if (o.mesh.f.length && o.kind !== "room") named.add(c.owner);
    if (!c.storeyId && c.cat !== "site" && !c.part && storeys.length && o.mesh.v.length) {
      const b = M.bounds(SC.worldPoints(o)), s = storeys.find(x => b.lo[2] > (x.elevation || 0) - 20 && b.hi[2] <= (x.elevation || 0) + (x.height || 300) + 5); if (s) floor.set(o.id, s.id);
    }
  }
  return { ids, hidden, things: named.size, floor };
}

// ---------- before the hand-in: what is ready, what is not ----------
// a name the tool gave (nobody has written one yet) is no name
export const realName = (s) => (/^\s*(Adsız proje|Untitled project)?\s*$/i.test(String(s ?? "")) ? "" : String(s).trim());
// the checks in a line -> [true | "warn" | false | "idle" (nothing looked at yet), text]: failures first, then those accepted with a reason and all that still waits
export function auditSays(c, plot, W) {
  if (!c) return ["idle", W.audit_idle];
  const rest = [c.kept && fill(W.audit_kept, { n: c.kept }), c.uyari && fill(W.audit_warn, { n: c.uyari }), c.veri && fill(W.audit_data, { n: c.veri }), !plot && W.audit_plot].filter(Boolean);
  if (c.engel) return [false, [fill(W.audit_n, { n: c.engel }), ...rest].join(", ")];
  return rest.length ? ["warn", rest.join(", ")] : [true, W.audit_ok];
}

// ---------- names, tables, the folder ----------
export const slug = (s, or = "model") => fileSlug(s, or);
const fill = (s, o) => U.one(s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)));
export const sheetFile = (base, x) => [base, x.no ? fileSlug(x.no, "", { keepCase: true }) : "", slug(x.title, "pafta") + (x.scale ? "_1-" + x.scale : "")].filter(Boolean).join("_");
// files: [name, ...]; facts: {project, plot, date, audit, missed}
export function readmeText(W, files, { project, plot, date, audit, missed = [] }) {
  const has = (ext) => files.some(f => f.endsWith(ext)), l = [W.r_head, "=".repeat(W.r_head.length), "", `${W.r_project}: ${project || "-"}`, `${W.r_plot}: ${plot || "-"}`, `${W.r_date}: ${date}`, ...(audit == null ? [] : [`${W.r_audit}: ${audit}`]), "",
    W.r_list, "-".repeat(W.r_list.length), ...files, "", W.r_units, "-".repeat(W.r_units.length), ...[[".pdf", W.r_pdf], [".svg", W.r_svg], [".dxf", W.r_dxf], [".csv", W.r_csv], [".ifc", W.r_ifc], [".glb", W.r_glb], [".json", W.r_json]].filter(x => has(x[0])).map(x => x[1]), "", ...(missed.length ? [W.r_missed + ": " + missed.join(", "), ""] : []), W.r_note, "3d.compu.tr"];
  return "\ufeff" + l.join("\r\n") + "\r\n";
}
const stopped = () => Object.assign(new Error("stopped"), { name: "AbortError" });
const optional = (f) => import(`./${f}.js`).catch(() => null);

export function mount(ctx) {
  // W: the panel's words in the language now. A job keeps the language it began in (L, V = WORDS[L]) to its end: the
  // files it writes are in one language, whatever is chosen meanwhile
  const { ed, esc, dock } = ctx, W = I.live(WORDS), w = (k, o = {}) => esc(fill(W[k], o)), wordsOf = (L) => WORDS[L === "en" ? "en" : "tr"];
  I.addTable("out", WORDS);
  const pick = { rebar: false, furniture: true, site: true, visible: false }, off = new Set();      // off: the sheets not ticked
  let el = null, busy = null, sheetsMod;
  ctx.busy?.push(() => (busy ? W.working : ""));
  const project = () => { const p = ed.scene.doc?.project; return p && typeof p === "object" ? p : {}; };
  const name = () => String(project().name || ctx.opts.title || "").trim();
  const base = () => (name() ? slug(name()) : ctx.fileBase());
  const chosen = (scene) => outgoing(scene, { ...pick, visible: pick.visible ? ed.visibleIds() : null });

  // ---- the sheets: the set made in Pafta (those whose storey, section or view is still there), else a plan of each storey
  const drawn = (x) => x && x.type !== "view" && x.type !== "table";
  function sheetList(scene, L = ctx.ui) {
    const l = sheetsMod?.buildSheets && scene.doc?.sheets?.list, V = wordsOf(L);
    if (Array.isArray(l) && l.some(drawn)) return l.filter(x => x && x.on !== false && (!sheetsMod.refOf || sheetsMod.refOf(scene, x))).map(x => ({ id: String(x.id), no: String(x.no || ""), title: String((sheetsMod.titleOf ? sheetsMod.titleOf(scene, x, L) : x.title) || x.no || ""), drawn: drawn(x) }));
    const st = scene.objects.filter(o => o.kind === "storey" && !o.hidden).sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    if (!st.length && !scene.objects.some(o => o.mesh.f.length && !["terrain", "parcel", "underlay", "plant"].includes(o.kind))) return [];
    return (st.length ? st : [null]).map((s, i) => ({ id: s ? s.id : "whole", storey: s, own: true, no: String(i + 1).padStart(2, "0"), title: s ? fill(V.s_plan, { s: s.name }) : V.s_whole, drawn: true }));
  }
  const madeSet = (scene) => sheetList(scene).some(x => !x.own);
  async function makeSheets(scene, list, run, L) {
    if (list.length && !list[0].own) return sheetsMod.buildSheets(ctx, list.map(x => x.id), { signal: run.signal, lang: L, onProgress: (k, n) => run.say(n ? k / n : k) });
    const PS = await import("./plansvg.js"), AR = await import("./areas.js"), out = [];
    // the building alone: no garden round it, no footings under it
    const { ids } = outgoing(scene, { site: false }), hiddenIds = new Set(scene.objects.filter(o => !ids.has(o.id) || o.kind === "foundation").map(o => o.id));
    for (const [i, x] of list.entries()) {
      await run.tick(i / list.length);
      const rooms = scene.objects.filter(o => o.kind === "room" && o.mesh.v.length && ids.has(o.id) && (!x.storey || SC.storeyOf(scene, o)?.id === x.id)).map(o => { const b = M.bounds(SC.worldPoints(o)); return { name: o.name, area: AR.roomArea(o) / 1e4, at: [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2] }; });
      out.push({ id: x.id, no: x.no, title: x.title, scale: 100, paper: "A3", svg: PS.planSVG(scene, { storeyId: x.storey ? x.id : null, scale: 100, paper: "A3", title: name(), lang: L, rooms, hiddenIds, sheetNo: x.no }) });
    }
    return out;
  }

  // ---- a job: its progress, its stop; what it makes is handed over only at its end
  // label: the job's name, or a function that says it in the language now (the bar follows a change of language)
  const said = (label) => (typeof label === "function" ? label() : label);
  async function job(label, make) {
    if (busy) { ctx.toast(W.still, true); return; }
    const ac = new AbortController(), bar = el.querySelector(".c3-out-run"), t0 = Date.now(), from = document.activeElement, L = ctx.ui, V = wordsOf(L); let k = 0;
    // shown after a moment: what is ready at once needs no bar
    const paint = () => { const on = Date.now() - t0 > 400; if (on && bar.hidden) { bar.hidden = false; bar.querySelector("b").textContent = `${W.working}: ${said(label)}`; } bar.querySelector("progress").value = k; };
    busy = { signal: ac.signal, label, say(x) { k = Math.max(0, Math.min(1, x)); if (ac.signal.aborted) throw stopped(); }, async tick(x) { this.say(x); paint(); await new Promise(r => setTimeout(r, 0)); if (ac.signal.aborted) throw stopped(); }, part(a, b) { const all = this; return { ...all, say: (x) => all.say(a + (b - a) * x), tick: (x) => all.tick(a + (b - a) * x) }; } };
    const stop = () => { ac.abort(); }, timer = setInterval(paint, 200); bar.querySelector("button").onclick = stop;
    el.setAttribute("aria-busy", "true");
    try {
      // (what an edit still changes by itself, the openings and the coats, comes to rest first)
      for (let i = 0; ed.settling && i < 100; i++) { await new Promise(r => setTimeout(r, 50)); if (ac.signal.aborted) throw stopped(); }
      await ed.cutReady?.();
      sheetsMod = sheetsMod === undefined ? await optional("sheets") : sheetsMod;
      const sch = await optional("schedule"); try { sch?.keepMarks?.(ed, L); } catch (e) { console.warn(e); }
      const scene = SC.cloneScene(ed.scene), marks = (() => { try { return sch?.marks?.(scene, L) || null; } catch { return null; } })();
      const file = await make(scene, busy, { marks, sch, L, V });
      if (ac.signal.aborted) throw stopped();
      if (file) { ctx.download(file.blob, file.name); say(ctx, [fill(W.done, { f: file.name }), file.note].filter(Boolean).join(" "), { tone: file.bad ? "warn" : "ok" }); ctx.reportExport(file.kind); }
    } catch (e) {
      if (e.name === "AbortError") ctx.toast(W.stopped); else { console.error(e); ctx.toast(fill(W.failed, { f: said(label) }), true); }
    } finally {
      clearInterval(timer); busy = null; const here = bar.contains(document.activeElement); bar.hidden = true; el.removeAttribute("aria-busy");
      if (here) (from?.isConnected && !bar.contains(from) ? from : el.querySelector("button"))?.focus({ preventScroll: true });
    }
  }
  const text = (s, type) => new Blob([s], { type });
  const empty = () => { ctx.toast(ctx.s.empty_scene, true); return null; };

  async function dxfs(scene, run, list, L) {
    const [{ svgToDXF }, frame, sheets] = [await import("../core/dxfout.js"), await optional("sheetframe"), await makeSheets(scene, list, run.part(0, 0.8), L)], out = [];
    for (const [i, x] of sheets.entries()) { await run.tick(0.8 + 0.2 * i / sheets.length); out.push({ sheet: x, dxf: svgToDXF(x.svg, { lang: L, roles: frame?.ROLES || null }) }); }
    return out;
  }
  async function ifcOf(scene, run, marks, opts, L) { const { ifc } = await import("./ifc.js"), o = opts || chosen(scene); return ifc(scene, { ids: o.ids, floor: o.floor, lang: L, marks, title: name(), tick: (k) => run.tick(k) }); }
  async function treeOf(scene, marks, opts, L) { const X = await import("./export.js"), o = opts || chosen(scene); return { X, o, tree: X.modelTree(scene, o.ids, { lang: L, name: name(), marks, floor: o.floor }) }; }
  const zipped = async (files) => new Blob([(await import("../core/zip.js")).zip(files)], { type: "application/zip" });

  const MAKE = {
    dxf: () => job("DXF", async (scene, run, { L }) => {
      const list = sheetList(scene, L).filter(x => x.drawn && !off.has(x.id)); if (!list.length) { ctx.toast(W.dxf_none, true); return null; }
      const all = await dxfs(scene, run, list, L), file = (x) => sheetFile(base(), x.sheet) + ".dxf";
      return all.length === 1 ? { kind: "dxf", name: file(all[0]), blob: text(all[0].dxf, "image/vnd.dxf") } : { kind: "dxf", name: base() + "_dxf.zip", blob: await zipped(all.map(x => ({ name: file(x), data: x.dxf }))) };
    }),
    ifc: () => job("IFC", async (scene, run, { marks, L }) => (chosen(scene).things ? { kind: "ifc", name: base() + ".ifc", blob: text(await ifcOf(scene, run, marks, null, L), "application/x-step") } : empty())),
    glb: () => job("glTF", async (scene, run, { marks, L }) => { await run.tick(0.1); const { X, o, tree } = await treeOf(scene, marks, null, L); return o.things ? { kind: "glb", name: base() + ".glb", blob: await X.glb(tree) } : empty(); }),
    obj: () => job("OBJ", async (scene, run, { marks, L }) => { await run.tick(0.1); const { X, o, tree } = await treeOf(scene, marks, null, L); if (!o.things) return empty(); const f = X.obj(tree, base()); return { kind: "obj", name: base() + "_obj.zip", blob: await zipped([{ name: base() + ".obj", data: f.obj }, { name: base() + ".mtl", data: f.mtl }]) }; }),
    stl: () => job("STL", async (scene, run) => {
      await run.tick(0.1); const X = await import("./export.js"), { ids, things } = chosen(scene); if (!things) return empty();
      const { closed, open } = X.closedOnly(scene.objects.filter(o => ids.has(o.id) && o.kind !== "room")); if (!closed.length) { ctx.toast(W.stl_none, true); return null; }
      return { kind: "stl", name: base() + ".stl", blob: X.stl(closed), note: open ? fill(W.open_left, { n: open }) : "" };
    }),
    // (Cmd+S does the same)
    json: () => { if (ctx.project?.saveFile) { ctx.project.saveFile(); return; } ctx.download(text(JSON.stringify(SC.toJSON(ed.scene), null, 1), "application/json"), base() + ".json"); say(ctx, fill(W.done, { f: base() + ".json" }), { tone: "ok" }); },
    // the construction video: the shell's film dialog (ui.js ctx.film), when it is there
    video: () => ctx.film?.video?.(),
    zip: () => job(() => W.folder, folder),
  };
  // everything for the hand-in: always the finished building, whatever the boxes for the model files say
  async function folder(scene, run, { marks, sch, L, V }) {
    const o = outgoing(scene, {}); if (!o.things) return empty();
    const files = [], missed = [], b = base(), step = async (what, f) => { try { await f(); } catch (e) { if (e.name === "AbortError") throw e; console.error(e); missed.push(what); } };
    const list = sheetList(scene, L); let made = [];
    await step(V.ck_sheets, async () => {
      made = await makeSheets(scene, list, run.part(0, 0.5), L); const { svgToDXF } = await import("../core/dxfout.js"), frame = await optional("sheetframe"), lines = new Set(list.filter(x => x.drawn).map(x => x.id));
      for (const x of made) files.push({ name: `${V.d_sheets}/${sheetFile(b, x)}.svg`, data: x.svg });
      for (const [i, x] of made.entries()) if (lines.has(String(x.id))) { await run.tick(0.5 + 0.1 * i / made.length); files.push({ name: `${V.d_dxf}/${sheetFile(b, x)}.dxf`, data: svgToDXF(x.svg, { lang: L, roles: frame?.ROLES || null }) }); }
    });
    // the sheets once more as one PDF, beside their SVGs (the hatches as lines: sheets.js; without it, pdf.js alone)
    if (made.length) await step("PDF", async () => {
      const o = { title: [name(), V.ck_sheets].filter(Boolean).join(" · "), lang: L, author: project().architect || "", signal: run.signal, onProgress: (i, n) => run.say(0.6 + 0.02 * i / n) };
      const bytes = sheetsMod?.sheetsToPdf ? await sheetsMod.sheetsToPdf(made, o) : await (await import("./pdf.js")).sheetsPdf(made, o);
      files.splice(files.filter(f => f.name.startsWith(V.d_sheets + "/")).length, 0, { name: `${V.d_sheets}/${b}_${V.pdf_file}.pdf`, data: bytes });
    });
    if (sch?.tables && sch.toCSV) await step("CSV", async () => { await run.tick(0.62); for (const t of await sch.tables(scene, L)) if (t.rows.length) files.push({ name: `${V.d_lists}/${b}_${slug(t.title, t.id)}.csv`, data: sch.toCSV(t, L) }); });
    // the area / FAR table (lists.js) and the check report (audit.js), as the municipality asks for them
    await step(V.area_file, async () => { const L = await optional("lists"); if (!L?.areaTable) return; const t = await L.areaTable(scene, L); if (t.rows.length) files.push({ name: `${V.d_lists}/${V.area_file}.csv`, data: L.areaCSV(t, L) }); });
    if (ctx.audit?.pdfBytes) await step(V.ck_audit, async () => { await run.tick(0.66); const bytes = await ctx.audit.pdfBytes(); if (bytes) files.push({ name: `${V.d_audit}/${V.audit_file}.pdf`, data: bytes }); });
    await step("IFC", async () => { files.push({ name: `${V.d_model}/${b}.ifc`, data: await ifcOf(scene, run.part(0.7, 0.85), marks, o, L) }); });
    await step("GLB", async () => { await run.tick(0.86); const { X, tree } = await treeOf(scene, marks, o, L); files.push({ name: `${V.d_model}/${b}.glb`, data: new Uint8Array(await (await X.glb(tree)).arrayBuffer()) }); });
    await run.tick(0.95);
    files.push({ name: b + ".json", data: JSON.stringify(SC.toJSON(scene)) });
    const p = project(), day = new Date().toLocaleDateString(L === "en" ? "en-GB" : "tr-TR"), { engel: n, kept = 0 } = ctx.audit?.counts?.() || {};
    files.push({ name: V.readme, data: readmeText(W, files.map(f => f.name), { project: name(), plot: [p.ada, p.parsel].filter(Boolean).join(" / "), date: day, audit: n == null ? n : n + (kept ? ` (${fill(V.audit_kept, { n: kept })})` : ""), missed }) });
    await run.tick(0.98);
    // (one folder inside, so that opening it does not scatter the files)
    return { kind: "zip", name: `${b}_${L === "en" ? "hand-in" : "teslim"}.zip`, blob: await zipped(files.map(f => ({ ...f, name: b + "/" + f.name }))), note: missed.length ? fill(V.missed, { l: missed.join(", ") }) : "", bad: missed.length > 0 };
  }

  // ---- the panel
  // (the fixed words marked, data-t="out:key": i18n-live.js puts them in again; those made of two, by relabel)
  const T = (k) => ` data-t="out:${k}"`, getLabel = (k, title) => fill(W.get_f, { f: title in WORDS.tr ? W[title] : title });
  const legend = () => `${W.model}: ${W.in_model.toLocaleLowerCase(ctx.ui)}`;
  const row = (k, title, says, more = "") => `<section class="c3-out-row"><div><h3${title in WORDS.tr ? T(title) : ""}>${title in WORDS.tr ? w(title) : title}</h3><p class="c3-muted"${T(says)}>${w(says)}</p></div><button type="button" class="c3-mini" data-out="${k}" data-f="${title}" aria-label="${esc(getLabel(k, title))}"${T("get")}>${w("get")}</button>${more}</section>`;
  const check = (k, tip = "") => `<label class="c3-out-ck"><input type="checkbox" data-opt="${k}"${pick[k] ? " checked" : ""}><span><span${T(k)}>${w(k)}</span>${tip ? ` <small class="c3-muted"${T(tip)}>${w(tip)}</small>` : ""}</span></label>`;
  function build(box) {
    el = box; box.classList.add("c3-out");
    box.innerHTML = `<section class="c3-out-folder"><h3${T("folder")}>${w("folder")}</h3><p class="c3-muted"${T("folder_d")}>${w("folder_d")}</p><div class="c3-out-what" role="status"></div><h4${T("ck")}>${w("ck")}</h4><ul class="c3-out-list"></ul><button type="button" class="c3-out-main" data-out="zip"${T("folder_b")}>${w("folder_b")}</button><p class="c3-muted" data-pdf hidden${T("pdf")}>${w("pdf")}</p></section>
      <section class="c3-out-video" data-video hidden><div><h3${T("v_t")}>${w("v_t")}</h3><p class="c3-muted"${T("v_d")}>${w("v_d")}</p></div><button type="button" class="c3-out-main c3-out-second" data-out="video"${T("v_b")}>${w("v_b")}</button></section>
      <details class="c3-out-other"><summary><b${T("other")}>${w("other")}</b> <small class="c3-muted"${T("other_d")}>${w("other_d")}</small></summary>
      ${row("dxf", "DXF", "dxf_d", `<details class="c3-out-more"><summary></summary><div class="c3-out-sheets"></div></details>`)}
      <fieldset class="c3-out-opts"><legend>${esc(legend())}</legend>${check("furniture")}${check("site")}${check("rebar")}${check("visible", "visible_d")}</fieldset>
      ${row("ifc", "IFC", "ifc_d", `<p class="c3-muted c3-out-more"${T("ifc_more")}>${w("ifc_more")}</p>`)}${row("glb", "glTF", "glb_d")}${row("obj", "OBJ", "obj_d")}${row("stl", "STL", "stl_d")}${row("json", "json", "json_d")}</details>
      <div class="c3-out-run" hidden><b role="status"></b><progress max="1" value="0"></progress><button type="button" class="c3-mini"${T("stop")}>${w("stop")}</button></div>`;
    box.addEventListener("click", (e) => { const b = e.target.closest("[data-out]"), go = e.target.closest("[data-go]"); if (b) MAKE[b.dataset.out](); else if (e.target.closest("[data-finished]")) { ctx.film.finished(); draw(); } else if (go) { if (go.dataset.go === "project" && ctx.openProject) ctx.openProject("info", go.dataset.f.split(",")); else dock.open(go.dataset.go); } });
    box.addEventListener("change", (e) => {
      const { opt, sheet, every } = e.target.dataset, on = e.target.checked;
      if (opt) pick[opt] = on; else if (sheet) on ? off.delete(sheet) : off.add(sheet); else if (every != null) for (const x of box.querySelectorAll("[data-sheet]")) { x.checked = on; on ? off.delete(x.dataset.sheet) : off.add(x.dataset.sheet); } else return;
      draw(sheet || every != null);
    });
    draw();
    optional("sheets").then(m => { sheetsMod = m; draw(); });
  }
  // keep: the ticks themselves are in use, only what they say is written again
  function draw(keep) {
    if (!el) return;
    const scene = ed.scene, { things, hidden } = chosen(scene), p = project(), P = ed.phaseList?.().length || 99, at = ed.phase, staged = at && at < P, notes = [];
    if (!pick.visible && things) { if (staged) notes.push(w("phase", { p: at }) + (ctx.film?.finished ? ` <button type="button" class="c3-linkbtn" data-finished>${w("show_done")}</button>` : "")); else if (ed.wallView === "raw") notes.push(w("raw")); if (ed.viewFilter) notes.push(w("filter")); if (hidden) notes.push(w("hidden", { n: hidden })); }
    // (what goes out is said in the card's own line; here only what differs from the screen, or that nothing is there yet)
    const says = things ? notes.map(n => `<span>${n}</span>`).join("") : `<span>${w("nothing")}</span>`, box = el.querySelector(".c3-out-what");
    if (box.dataset.says !== says) { box.dataset.says = says; box.innerHTML = says; }
    const list = sheetList(scene), set = madeSet(scene), named = realName(name()), au = things ? auditSays(ctx.audit?.counts?.(), scene.objects.some(o => o.kind === "parcel"), W) : ["idle", W.audit_idle];
    const items = [["project", "ck_name", named, named || W.none], ["project", "ck_plot", p.ada && p.parsel, [p.ada, p.parsel].filter(Boolean).join(" / ") || W.none], ["sheets", "ck_sheets", things || set ? set : "idle", set ? fill(W.sheets_n, { n: list.length }) : W.sheets_auto], ...(ctx.audit ? [["audit", "ck_audit", ...au]] : [])];
    el.querySelector(".c3-out-list").innerHTML = items.map(([id, k, ok, v]) => `<li data-ok="${ok === "idle" || ok === "warn" ? ok : !!ok}"><i aria-label="${w(ok === "idle" ? "ck_idle" : ok === "warn" ? "ck_warn" : ok ? "ck_ok" : "ck_no")}" role="img">${ok === "idle" ? "–" : ok && ok !== "warn" ? "✓" : "!"}</i><span>${w(k)}<small>${esc(v)}</small></span>${dock.has(id) ? `<button type="button" class="c3-mini" data-go="${id}"${id === "project" ? ` data-f="${k === "ck_name" ? "name" : "ada,parsel"}"` : ""} aria-label="${w(k)}: ${w(ok === "warn" || !ok ? "fix" : "go")}">${w(ok === "warn" || !ok ? "fix" : "go")}</button>` : ""}</li>`).join("");
    for (const k of ["furniture", "site", "rebar"]) el.querySelector(`[data-opt="${k}"]`).disabled = pick.visible;
    el.querySelector("[data-pdf]").hidden = !dock.has("sheets");
    const lines = list.filter(x => x.drawn), on = lines.filter(x => !off.has(x.id)).length, more = el.querySelector(".c3-out-row details");
    more.hidden = !lines.length; more.querySelector("summary").textContent = fill(W.dxf_n, { n: on });
    if (!keep) more.querySelector("div").innerHTML = (lines.length > 1 ? `<label class="c3-out-ck"><input type="checkbox" data-every><span>${w("all")}</span></label>` : "") + lines.map(x => `<label class="c3-out-ck"><input type="checkbox" data-sheet="${esc(x.id)}"${off.has(x.id) ? "" : " checked"}><span>${x.no ? `<b>${esc(x.no)}</b> ` : ""}${esc(x.title)}</span></label>`).join("");
    const every = more.querySelector("[data-every]"); if (every) { every.checked = on === lines.length; every.indeterminate = on > 0 && on < lines.length; }
    for (const b of el.querySelectorAll("[data-out]")) b.disabled = (b.dataset.out !== "video" && !things) || (b.dataset.out === "dxf" && !on);
    // (the video: when the shell has the film, and there is a building to film)
    el.querySelector("[data-video]").hidden = !ctx.film?.video || !things;
  }
  // after a change, when the tool has a moment and the panel is open
  let timer = 0; const later = () => { clearTimeout(timer); if (el && dock.current === "out") timer = setTimeout(() => (ed.dragging || busy ? later() : draw()), 250); };
  for (const ev of ["change", "phase", "wallview", "doc", "load", "filter"]) ed.on(ev, later);
  dock.add({ id: "out", order: 80, title: W.title, tip: W.tip, mount: build, onOpen: () => draw() });
  // ---- the language changed: the panel's words put in again, what it says drawn again; a job goes on in its own
  // (its bar says what it does in the new words)
  const relabel = () => {
    if (!el) return;
    I.apply(el);
    el.querySelector(".c3-out-opts legend").textContent = legend();
    for (const b of el.querySelectorAll(".c3-out-row > [data-out][data-f]")) b.setAttribute("aria-label", getLabel(b.dataset.out, b.dataset.f));
    const bar = el.querySelector(".c3-out-run"); if (busy && !bar.hidden) bar.querySelector("b").textContent = `${W.working}: ${said(busy.label)}`;
    // (the sheets' ticks are drawn again: the focus stays on the one it was on)
    const at = document.activeElement, f = el.contains(at) ? (at.dataset.sheet != null ? `[data-sheet="${CSS.escape(at.dataset.sheet)}"]` : at.dataset.every != null ? "[data-every]" : "") : "";
    draw();
    if (f) el.querySelector(f)?.focus({ preventScroll: true });
  };
  ctx.onLang(() => { dock.retitle("out", { title: W.title, tip: W.tip }); relabel(); }, { order: I.ORDER.panel });
  ctx.commands.push({ id: "out_video", get title() { return W.v_t; }, get group() { return W.title; }, when: () => !!ctx.film?.video, run: () => ctx.film.video() });
  for (const [k, t] of [["zip", () => W.folder], ["dxf", () => "DXF"], ["ifc", () => "IFC"], ["glb", () => "glTF"], ["obj", () => "OBJ"], ["stl", () => "STL"]]) ctx.commands.push({ id: "out_" + k, get title() { return fill(W.get_f, { f: t() }); }, get group() { return W.title; }, run: () => { dock.open("out"); MAKE[k](); } });
}
