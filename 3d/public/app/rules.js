// 3d.compu.tr: the project's rules, each with its source. Pure (no DOM): audit.js shows what comes out.
//   check(scene, env) -> {rows, ran: [rule id, ...], im, frame}     (areas.js ready() must have resolved)
//   audit(scene, env) -> rows: [{rule, level, group, ids, storeyId, storeys, measured, limit, dir, text, source, verified, fix}]
//     level     "engel" (against a rule), "uyari" (to be looked at), "veri" (cannot be told: something is missing), "bilgi"
//     measured, limit   numbers (cm, cm² or a ratio); dir "min": less is worse, "max": more is worse
//     storeyId  its storey ("" for none or several: storeys names them all)
//     fix       {act, ...}: what audit.js can do about it in one step, or where it takes the reader
//   env: {lang, structure: ed.checkStructure(true) (what needs the 3D view: headroom, columns in openings)}
// A rule has verified: false when its figure or the way it is measured is not settled (doğrulanmalı): whatever
// it finds, it never gives more than "uyari". Figures: PAİY as consolidated on 1 July 2026; TBDY 2018.
// Twins with the same finding are one row (ids: all of them).
import * as A from "./areas.js";
import * as R from "./recipes.js";
import * as L from "./library.js";
import * as M from "../core/mesh.js";
import * as U from "../core/units.js";
import * as CL from "./clash.js";
import { heightAt } from "../core/shape.js";
import { worldPoints, matrixOf, storeyOf } from "./scene.js";
import { Vector3 } from "../vendor/three/three.module.js";

export const LEVELS = ["engel", "uyari", "veri", "bilgi"];
export const GROUPS = ["imar", "mahal", "stair", "opening", "guard", "structure", "drawing"];
// rooms (art. 29): the shorter side and the area at least; clear height (art. 28)
export const ROOM_USES = { salon: { side: 300, area: 12, light: true, h: 260 }, yatak: { side: 250, area: 9, light: true, h: 260 }, mutfak: { side: 150, area: 3.3, h: 260 }, banyo: { side: 150, area: 3, h: 220 }, wc: { side: 100, area: 1.2, h: 220 }, hol: { side: 120, h: 220 }, diger: {} };
// doors (art. 39): the clear width at least
export const DOOR_USES = { ic: 90, daire: 100, bina: 150 };
const DOOR_H = 210, SILL = 90, GUARD = 110, DROP = 60, RIDGE = 500, COL = 30, COL_ROUND = 35, BEAM = [25, 30];

export const WORDS = {
  tr: {
    g_imar: "İmar", g_mahal: "Mahaller", g_stair: "Merdiven", g_opening: "Kapı ve pencere", g_guard: "Korkuluk", g_structure: "Taşıyıcı ön kontrolü", g_drawing: "Çizim eksikleri",
    s_plan: "parselin imar durumu", s_own: "ön kontrol", s_general: "PAİY md. 23 genel değeri; imar durumu girilmedi", s_doc: "proje bilgileri", art: "PAİY md. {n}", tbdy: "TBDY 2018 md. 7.3.1.1",
    taks: "Taban alanı katsayısı (TAKS)", kaks: "Kat alanı katsayısı (KAKS / emsal)", floors: "Kat adedi", hmax: "Bina yüksekliği (Hmax)", setback: "Çekme mesafeleri", setback_given: "Çekmelerin kaynağı", terrace: "Açık zemin terası", gable: "Kalkan duvarı", no_storey: "Binanın katları", projection: "Çekme mesafesini geçen çıkma ve saçak", ridge: "Mahya yüksekliği", site: "Emsal ve çekme dışında bırakılanlar",
    room_use: "Mahalin kullanımı", room_walls: "Mahal ile duvarları", room_side: "Mahalin dar kenarı", room_area: "Mahalin alanı", room_height: "Temiz yükseklik", room_light: "Doğrudan ışık ve hava",
    stair_riser: "Rıht yüksekliği", stair_tread: "Basamak genişliği", stair_step: "Basamak formülü (2R+G)", stair_width: "Merdiven genişliği", stair_head: "Merdivende baş yüksekliği", stair_rail: "Merdiven korkuluğu", stair_landing: "Sahanlığı taşıyan kiriş", stair_opening: "Merdiven ile açıklık", stair_clash: "Merdiven ile duvar ya da kolon", stair_reach: "Kata çıkan merdiven", furn_clash: "Mobilya ile duvar ya da kolon",
    door_width: "Kapının net geçişi", door_height: "Kapı yüksekliği", open_col: "Açıklık ile kolon", open_wall: "Açıklığın duvara sığması", open_block: "Açıklığın önü", sill: "Alçak denizlikte korkuluk", edge: "Döşeme kenarında korkuluk",
    frame: "Katın taşıyıcısı", col_size: "Kolon boyutu", beam_size: "Kiriş boyutu", slab_bare: "Döşemenin altı", col_over: "Kolon kolon üstünde", footing: "Kolonun temeli", found: "Binanın temeli", span: "Kiriş açıklığı", beam_depth: "Kiriş yüksekliği", roof: "Çatının oturduğu yer", bars: "En üst katta filiz",
    plot: "Parsel", road: "Yola bakan kenar", north: "Kuzey yönü", room_name: "Mahal adları", rooms: "Katların mahalleri", project: "Proje adı", parcel_no: "Ada ve parsel", twice: "Üst üste iki eleman", entrance: "Binanın girişi", walls: "Katın duvarları", cover: "Binanın üstü",
    f_ratio: "{m}, en çok {l}", f_max: "{m}, en çok {l}", f_min: "{m}, en az {l}", f_none: "sınır girilmedi (değer {m})", f_none_taks: "sınır girilmedi (değer {m}); plan susuyorsa ayrık ve blok nizamda en çok 0,40 (PAİY md. 5)",
    f_out: "{e}: sınırdan {m}, en az {l}; {b} aşıyor", f_past: "{e}: sınırdan {m}, çekme {l}; çıkma en çok 1,50 m geçebilir, yan ve arka sınıra 3,00 m kalır", e_front: "ön ({w}) kenar", e_side: "yan ({w}) kenar", e_rear: "arka ({w}) kenar",
    f_gable: "iki ucu açık: kalkan duvarı yok", f_beyond: "{e}: parselin {m} dışında; sınırdan en az {l} içeride olmalı", f_n: " · {n} eleman", f_assumed: "çekmeler girilmedi, genel değerlerle bakıldı (ön {a}, yan {b}, arka {c}): imar durumundakini yazın ya da doğrulayın", f_high: "{n} katlı binada yan ve arka bahçe en az {l}: 4 kattan sonra her kat için 0,50 m eklenir", f_nofloor: "henüz döşeme ya da duvar yok: alan hesaplanmadı", f_nostorey: "çizilenler hiçbir katta değil: imar, giriş, çatı ve merdiven kurallarına bakılamıyor", f_terrace: "duvarların dışında ve üstü açık; şimdi taban alanına ve emsale sayılıyor. Plan notları izin veriyorsa çıkarın", f_site: "binaya yakın ama hiçbir katta değil: çevre işi sayıldı", f_use: "adından anlaşılmadı: kullanımını seçin", f_rwalls: "içinden duvar geçiyor ({w}): alanı ve kaplamaları güncel değil, mahali yeniden oluşturun",
    f_side: "dar kenar {m}, en az {l}", f_area: "net alan {m} m², en az {l} m²", f_h: "temiz yükseklik {m}, en az {l}", f_light: "dış duvarda penceresi yok",
    f_riser: "rıht {m} cm, en çok {l} cm ({w})", lift_no: "asansörsüz", lift_yes: "asansörlü", f_tread: "basamak {m} cm, en az {l} cm", f_step: "2R+G = {m} cm, 60 ile 64 cm arası", f_width: "genişlik {m}, en az {l}", f_head: "baş yüksekliği {m}, en az {l}", f_rail: "küpeşte ya da korkuluk yok", f_landing: "sahanlığın altında kiriş yok", f_cross: "kol ya da sahanlık bir pencereden ya da kapıdan geçiyor",
    f_net: "net geçiş {m}, en az {l} ({w})", d_ic: "iç kapı", d_daire: "daire girişi", d_bina: "bina girişi", f_dh: "yükseklik {m}, en az {l}", f_incol: "açıklık kolonun içine giriyor", f_otall: "duvarın üstünü {b} geçiyor: kirişe ya da döşemeye giriyor (yükseklik en çok {l})", f_oside: "duvarın ucunu {b} geçiyor", f_block: "açıklığın önünü bir duvar kapatıyor: {w}", f_nearcol: "kolonun yanında 25 cm'den az duvar kalıyor",
    f_sill: "denizlik bitmiş döşemeden {m}, en az {l} (ya da {g} korkuluk)", f_edge: "{n} m kenarda korkuluk yok, altı {m} aşağıda",
    f_frame: "döşeme var; kolon ya da taşıyıcı duvar yok", f_infill: "döşeme ve dolgu duvar var; kolon, betonarme perde ya da dolu tuğla duvar yok", f_col: "kesit {a} x {b} cm, en küçük kenar en az {l} cm", f_round: "çap {m} cm, en az {l} cm", f_beam: "kesit {a} x {b} cm, en az 25 x 30 cm", f_bare: "altında kiriş, kolon ya da duvar yok", f_float: "altında kolon yok (kirişe ya da döşemeye oturuyor)", f_nofoot: "altında temel yok ya da temele inmiyor", f_nofound: "en alt kattaki kolonların altında temel yok", f_span: "açıklık {m}, en çok {l}", f_depth: "yükseklik {m} cm, açıklık {s} için en az {l} cm", f_roof: "katın üstündeki döşemeye oturmuyor", f_bars: "yukarıda devam eden kolon yok",
    f_noplot: "çizilmedi: TAKS, KAKS, Hmax ve çekme denetlenemez", f_noroad: "seçilmedi: ilk çizilen kenar yol sayılıyor", f_nonorth: "girilmedi: planın yukarısı kuzey sayılıyor", f_noname: "adı yok", f_norooms: "duvarları var, mahali yok: alan ve mahal kuralları denetlenemez", f_through: "içinden geçiyor: {w}", f_noreach: "bu kata çıkan merdiven yok ({w})", f_noentrance: "dış duvarda kapı yok: binaya girilemiyor", f_nowalls: "duvarı yok", f_nocover: "üstünde çatı ya da tavan döşemesi yok", f_noproject: "boş: pafta antetinde görünür", f_noada: "boş: {w}", f_twice: "aynı yerde {n} kopya var",
    n_plot: "Parsel", n_scene: "Bina", n_project: "Proje",
    f_over_taks: "{e} fazla taban alanı ({a} / {b})", f_over_kaks: "{e} fazla emsal alanı ({a} / {b})", f_over_h: "{e} fazla yükseklik ({a} / {b})", f_floors: "{m} kat, en çok {l} kat",
  },
  en: {
    g_imar: "Zoning", g_mahal: "Rooms", g_stair: "Stairs", g_opening: "Doors and windows", g_guard: "Guards", g_structure: "Structure pre-check", g_drawing: "Missing from the drawing",
    s_plan: "the plot's zoning certificate", s_own: "pre-check", s_general: "PAİY art. 23, general value; no zoning certificate given", s_doc: "project details", art: "PAİY art. {n}", tbdy: "TBDY 2018 art. 7.3.1.1",
    taks: "Site coverage", kaks: "Floor area ratio", floors: "Number of storeys", hmax: "Maximum height", setback: "Setbacks", setback_given: "Where the setbacks come from", terrace: "Open terrace on the ground", gable: "Gable wall", no_storey: "The building's storeys", projection: "Projections and eaves past the setback", ridge: "Ridge height", site: "Left out of the floor area ratio and setbacks",
    room_use: "What a room is for", room_walls: "A room and its walls", room_side: "A room's shorter side", room_area: "A room's area", room_height: "Clear height", room_light: "Direct light and air",
    stair_riser: "Riser height", stair_tread: "Tread depth", stair_step: "Step formula (2R+G)", stair_width: "Stair width", stair_head: "Headroom over a stair", stair_rail: "The stair's guard", stair_landing: "A beam under the landing", stair_opening: "Stairs and openings", stair_clash: "Stairs, walls and columns", stair_reach: "A stair up to the storey", furn_clash: "Furniture, walls and columns",
    door_width: "A door's clear width", door_height: "Door height", open_col: "Openings and columns", open_wall: "Openings fit their wall", open_block: "In front of an opening", sill: "A guard at a low sill", edge: "A guard at a slab's edge",
    frame: "The storey's structure", col_size: "Column size", beam_size: "Beam size", slab_bare: "Under a slab", col_over: "Column over column", footing: "The column's footing", found: "The building's foundation", span: "Beam span", beam_depth: "Beam depth", roof: "The roof's seat", bars: "Starter bars at the top storey",
    plot: "Plot", road: "Edge on the road", north: "North", room_name: "Room names", rooms: "The storeys' rooms", project: "Project name", parcel_no: "Block and plot number", twice: "Two things in one place", entrance: "The way into the building", walls: "The storey's walls", cover: "The top of the building",
    f_ratio: "{m}, at most {l}", f_max: "{m}, at most {l}", f_min: "{m}, at least {l}", f_none: "no limit given (now {m})", f_none_taks: "no limit given (now {m}); where the plan is silent, at most 0.40 for detached and block layouts (PAİY art. 5)",
    f_out: "{e}: {m} from the boundary, at least {l}; {b} over", f_past: "{e}: {m} from the boundary, setback {l}; a projection may pass it by 1.50 m and stays 3.00 m from the side and rear boundaries", e_front: "front ({w}) edge", e_side: "side ({w}) edge", e_rear: "rear ({w}) edge",
    f_gable: "its ends are open: no gable wall", f_beyond: "{e}: {m} outside the plot; to be at least {l} inside the boundary", f_n: " · {n} elements", f_assumed: "no setbacks given, checked with the general values (front {a}, side {b}, rear {c}): type those of the zoning certificate or confirm these", f_high: "with {n} storeys the side and rear yards are at least {l}: 0.50 m more for each storey over four", f_nofloor: "no slab or wall yet: no area worked out", f_nostorey: "what is drawn is on no storey: the zoning, entrance, roof and stair rules cannot be checked", f_terrace: "outside the walls and open to the sky; it now counts in the footprint and in the floor area ratio. Leave it out if the plan notes allow", f_site: "near the building but on no storey: taken for site works", f_use: "its name does not say: choose what it is for", f_rwalls: "a wall runs through it ({w}): its area and finishes are out of date, make the room again",
    f_side: "shorter side {m}, at least {l}", f_area: "net area {m} m², at least {l} m²", f_h: "clear height {m}, at least {l}", f_light: "no window in an outside wall",
    f_riser: "riser {m} cm, at most {l} cm ({w})", lift_no: "no lift", lift_yes: "with a lift", f_tread: "tread {m} cm, at least {l} cm", f_step: "2R+G = {m} cm, to be 60 to 64 cm", f_width: "width {m}, at least {l}", f_head: "headroom {m}, at least {l}", f_rail: "no handrail or guard", f_landing: "no beam under the landing", f_cross: "a flight or a landing runs through a window or a door",
    f_net: "clear width {m}, at least {l} ({w})", d_ic: "inside door", d_daire: "dwelling entrance", d_bina: "building entrance", f_dh: "height {m}, at least {l}", f_incol: "the opening runs into a column", f_otall: "it passes the wall's top by {b}, into the beam or the slab (height at most {l})", f_oside: "it passes the wall's end by {b}", f_block: "a wall stands across the opening: {w}", f_nearcol: "less than 25 cm of wall is left beside a column",
    f_sill: "sill {m} over the finished floor, at least {l} (or a guard to {g})", f_edge: "no guard along {n} m of its edge, {m} over what is below",
    f_frame: "it has slabs, but no columns or bearing walls", f_infill: "it has slabs and infill walls, but no columns, concrete walls or solid brick walls", f_col: "section {a} x {b} cm, the smaller side at least {l} cm", f_round: "diameter {m} cm, at least {l} cm", f_beam: "section {a} x {b} cm, at least 25 x 30 cm", f_bare: "no beam, column or wall under it", f_float: "no column under it (it stands on a beam or a slab)", f_nofoot: "no footing under it, or it stops above it", f_nofound: "no foundation under the lowest storey's columns", f_span: "span {m}, at most {l}", f_depth: "depth {m} cm, at least {l} cm for a span of {s}", f_roof: "it does not sit on the slab over the storey", f_bars: "no column goes on above",
    f_noplot: "not drawn: site coverage, floor area ratio, maximum height and setbacks cannot be checked", f_noroad: "not chosen: the first edge drawn stands in for the road", f_nonorth: "not given: up on the plan is taken for north", f_noname: "it has no name", f_norooms: "it has walls but no rooms: areas and room rules cannot be checked", f_through: "it runs through: {w}", f_noreach: "no stair comes up to this storey ({w})", f_noentrance: "no door in an outside wall: there is no way in", f_nowalls: "it has no walls", f_nocover: "no roof or ceiling slab over it", f_noproject: "empty: it shows in the title block", f_noada: "empty: {w}", f_twice: "{n} copies in the same place",
    n_plot: "Plot", n_scene: "Building", n_project: "Project",
    f_over_taks: "{e} too much footprint ({a} / {b})", f_over_kaks: "{e} too much floor area ({a} / {b})", f_over_h: "{e} too high ({a} / {b})", f_floors: "{m} storeys, at most {l}",
  },
};
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

// ---------- what a thing is for, guessed from its name (o.data.use says otherwise) ----------
// (read without the dot of the i: "KITCHEN" in small Turkish letters is "kıtchen"). The last word says what a room
// is ("Mutfak balkonu" is a balcony, "Ebeveyn banyosu" a bathroom); rooms joined ("Salon + mutfak") are held to
// the first of the list. What is open to the air is no room of these ("Balkonlu salon" is still a living room).
const OPEN_AIR = /balkon(?!lu)|teras(?!li)|veranda(?!li)|(^|[^a-zçğöşü])loca(?![a-z])|loggia|sundurma|avlu(?!lu)|bahçe(?!li)|balcony|terrace|patio|porch|garden|courtyard/;
// What only serves another room is not that room ("Ebeveyn giyinme odası", "Mutfak kileri", "Salon merdiveni").
const SERVES = /giyinme(?!li)|gardirop(?!lu)|dolab|dolap(?!li)|kiler(?!li)|depo(?!lu)|ardiye|sandik oda|merdiven(?!li)|vestiyer(?!li)|çamaşir|ütü oda|teknik|kazan dairesi|siğinak|asansör(?!lü)|tesisat|dressing|wardrobe|closet|pantry|larder|storage|store ?room|stairs?(?![a-z])|laundry|utility|plant room|lift shaft/;
const USE_NAMES = [["banyo", /banyo|duş|bath|shower/], ["wc", /(^|[^a-zçğöşü])wc|tuvalet|hela|lavabo|toilet|cloakroom/], ["salon", /salon|oturma|yaşam|living|lounge|sitting/], ["mutfak", /mutfa[kğ](?!li)|kitchen/], ["yatak", /yatak|çocuk oda|ebeveyn|misafir oda|genç oda|bedroom|guest room/], ["hol", /(^|[^a-zçğöşü])hol(?![dl])|koridor|antre|giriş|hall|corridor|entrance|lobby|passage/], ["diger", OPEN_AIR], ["diger", SERVES]];
export const NO_NAME = /^(mekan|mahal|oda|room|space)?\s*\d*$/i;
export function roomUse(o) {
  const said = o.data && o.data.use; if (Object.hasOwn(ROOM_USES, said || "")) return said;
  const n = String(o.name || "").trim().toLocaleLowerCase("tr").replace(/ı/g, "i"); if (NO_NAME.test(n)) return "";
  const found = USE_NAMES.map(([use, re]) => ({ use, at: Math.max(-1, ...[...n.matchAll(new RegExp(re, "g"))].map(m => m.index + m[0].length)) })).filter(x => x.at >= 0);
  if (!found.length) return "diger";
  // (a bathroom with a toilet in it, however it is written, is held to the bathroom's sizes)
  if (found.some(x => x.use === "wc") && found.every(x => x.use === "banyo" || x.use === "wc")) return found[0].use;
  return (/[+\/&,]| ve | and | ile /.test(n) ? found : found.sort((a, b) => b.at - a.at))[0].use;
}
// a wall that runs through a room (it was turned or moved and the room could not follow): over 30 cm of its axis well inside
function strayWall(C, r) {
  const st = C.st(r.o); if (!r.loops.length) return null;
  return C.all("wall").find(o => {
    if (C.st(o) !== st || !o.recipe || !Array.isArray(o.recipe.params?.path)) return false;
    const p = o.recipe.params, Mw = matrixOf(o), P = (!p.closed && p.joined && p.joined.length === p.path.length ? p.joined : p.path).map(q => { const v = new Vector3(q[0], q[1], 0).applyMatrix4(Mw); return [v.x, v.y]; }), half = (p.thickness || 10) / 2;
    let len = 0;
    for (let i = 0; i < P.length - (p.closed ? 0 : 1); i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / (L || 1), (b[0] - a[0]) / (L || 1)], k = Math.floor(L / 5);
      const inside = (q) => A.inPoly(q, r.loops[0]) && !r.loops.slice(1).some(h => A.inPoly(q, h));
      for (let j = 0; j < k; j++) { const t = (j + 0.5) / k, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if ([-half, 0, half].every(d => inside([q[0] + n[0] * d, q[1] + n[1] * d]))) len += L / k; }
    }
    return len > 30;
  }) || null;
}
// a door's clear sizes: between its frames; over the finished floor
export function doorSize(o) { const p = L.paramsOf("door", (o.recipe && o.recipe.params) || {}); return { net: p.width - 2 * p.frame, height: p.height - Math.max(0, p.floor || 0), p }; }
// is a door or a window in an outside wall? one side of it in the building, the other out of it
export function isOutside(scene, o, shell = shellOf(scene, (storeyOf(scene, o) || {}).id || "")) {
  const host = scene.objects.find(x => x.id === o.host), T = (host && host.recipe && host.recipe.params.thickness) || 25, a = (o.rot[2] || 0) * Math.PI / 180, n = [-Math.sin(a), Math.cos(a)];
  return A.oneSideOut(shell, originOf(scene, o), n, T);
}
export function doorUse(scene, o, shell) { const said = o.data && o.data.use; return DOOR_USES[said] ? said : isOutside(scene, o, shell) ? "daire" : "ic"; }
const originOf = (scene, o) => { const v = new Vector3(0, 0, 0).applyMatrix4(matrixOf(o)); return [v.x, v.y, v.z]; };
export const shellOf = A.shellOf;

// ---------- a room's inside ----------
export function roomLoops(o) {
  const p = o.recipe && o.recipe.type === "room" && o.recipe.params, m = matrixOf(o), v = new Vector3();
  if (p && Array.isArray(p.outline)) return [p.outline, ...(Array.isArray(p.holes) ? p.holes : [])].filter(l => l.length > 2).map(l => l.map(q => { v.set(q[0], q[1], 0).applyMatrix4(m); return [v.x, v.y]; }));
  const f = A.upFaces(o); return f.length ? f.sort((a, b) => A.polyArea(b[0]) - A.polyArea(a[0]))[0] : [];
}
// The largest rectangle that fits in an outline with holes, along its longest edge -> {side, length, mid}: a
// room's shorter side is that rectangle's (an L-shaped hall is as wide as its wider arm, not as its box).
export function largestRect(loops) {
  if (!loops.length) return null;
  const O = loops[0], e = O.map((a, i) => { const b = O[(i + 1) % O.length]; return [b[0] - a[0], b[1] - a[1]]; }).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0], L = Math.hypot(...e) || 1, c = e[0] / L, s = e[1] / L;
  const T = loops.map(l => l.map(([x, y]) => [x * c + y * s, y * c - x * s])), all = T.flat();
  const cuts = (k) => {
    const out = [...new Set(all.map(q => Math.round(q[k] * 100) / 100))].sort((a, b) => a - b);
    // (a slanted or a round edge: lines at every 20 too)
    if (T.some(l => l.some((a, i) => { const b = l[(i + 1) % l.length]; return Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 0.5; }))) for (let x = out[0]; x < out.at(-1); x += Math.max(20, (out.at(-1) - out[0]) / 60)) out.push(x);
    return out.sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 0.05);
  };
  const X = cuts(0), Y = cuts(1), nx = X.length - 1, ny = Y.length - 1, isIn = (q) => A.inPoly(q, T[0]) && !T.slice(1).some(h => A.inPoly(q, h));
  const cell = (i, j) => { const w = X[i + 1] - X[i], h = Y[j + 1] - Y[j]; return [[0.5, 0.5], [0.02, 0.02], [0.98, 0.02], [0.02, 0.98], [0.98, 0.98]].every(([a, b]) => isIn([X[i] + w * a, Y[j] + h * b])); };
  let best = null; const up = Array(nx).fill(0);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) up[i] = cell(i, j) ? up[i] + 1 : 0;
    for (let i = 0; i < nx; i++) for (let k = i, h = Infinity; k < nx; k++) {
      h = Math.min(h, up[k]); if (!h) break;
      const w = X[k + 1] - X[i], d = Y[j + 1] - Y[j + 1 - h];
      if (!best || w * d > best.w * best.d) best = { w, d, x: (X[i] + X[k + 1]) / 2, y: (Y[j + 1] + Y[j + 1 - h]) / 2 };
    }
  }
  return best && { side: Math.min(best.w, best.d), length: Math.max(best.w, best.d), mid: [best.x * c - best.y * s, best.x * s + best.y * c] };
}

// ---------- the rules ----------
// each: {id, group, src: [word key, article], verified, run(C)}: run gives null when there is nothing to look
// at, else its findings {ids, level, measured, limit, dir, text, fix, storeyId}
export const RULES = [
  { id: "taks", group: "imar", src: ["s_plan"], verified: true, run: (C) => ratio(C, "taks") },
  { id: "kaks", group: "imar", src: ["s_plan"], verified: true, run: (C) => ratio(C, "kaks") },
  { id: "hmax", group: "imar", src: ["s_plan", 4], verified: true, run({ im, w, m, dec }) {
    if (!im) return null; const v = { m: m(im.heightSlab), l: m(im.limits.hmax || 0) }, ids = [im.parcelId];
    return im.state.hmax === "none" ? [{ ids, level: "veri", text: fill(w.f_none, v), fix: { act: "field", field: "hmax" } }] : im.state.hmax === "bad" ? [{ ids, measured: im.heightSlab, limit: im.limits.hmax, dir: "max", text: fill(w.f_over_h, { e: m(im.heightSlab - im.limits.hmax), a: dec(im.heightSlab / 100, 2), b: m(im.limits.hmax) }), fix: { act: "imar", field: "hmax" } }] : [];
  } },
  // the storeys counted (over the ground) against the number the zoning allows, when it is given
  { id: "floors", group: "imar", src: ["s_plan"], verified: true, run(C) {
    const q = C.im ? plotParams(C) : null; if (!q || !(q.floors >= 1)) return null;
    const n = C.im.all.filter(s => s.counted).length;
    return n > q.floors ? [{ ids: [C.im.parcelId], measured: n, limit: q.floors, dir: "max", text: fill(C.w.f_floors, { m: n, l: q.floors }), fix: { act: "imar", field: "floors" } }] : [];
  } },
  { id: "setback", group: "imar", src: ["s_plan"], verified: true, run: (C) => (C.im ? C.im.crosses.filter(x => !x.projection).map(x => out(C, x, "f_out")) : null) },
  // (figures the tool filled in are not the plot's: said until the reader types or confirms them)
  { id: "setback_given", group: "imar", src: ["art", 23], verified: false, run(C) {
    if (!C.im) return null;
    const q = plotParams(C), n = C.im.all.filter(s => s.counted).length, need = 300 + 50 * (n - 4), least = Math.min(q.side || 0, q.rear || 0), rows = [], ids = [C.im.parcelId];
    if (q.assumed) rows.push({ ids, level: "veri", text: fill(C.w.f_assumed, { a: C.m(q.front || 0), b: C.m(q.side || 0), c: C.m(q.rear || 0) }), fix: { act: "setbacks" } });
    if (q.assumed && n > 4 && least < need - 0.5) rows.push({ ids, level: "uyari", measured: least, limit: need, dir: "min", text: fill(C.w.f_high, { n, l: C.m(need) }) });
    return rows;
  } },
  // (an upper wall right over a ground wall that is over the line itself is not told twice)
  { id: "projection", group: "imar", src: ["art", 41], verified: false, run: (C) => (C.im ? C.im.crosses.filter(x => x.projection && !x.allowed && !C.im.crosses.some(y => !y.projection && y.edge === x.edge && y.measured <= x.measured + 1)).map(x => out(C, x, "f_past")) : null) },
  // a floor at the ground, outside the walls and open to the sky: whether it counts is the plan notes' to say
  { id: "terrace", group: "imar", src: ["s_own"], verified: false, run(C) {
    const s = C.im && C.storeys.find(x => C.im.storeys.some(y => y.id === x.id)); if (!s || (s.elevation || 0) > C.im.kot + 150 || !C.on(s.id, "wall").length) return null;
    const shell = C.shell(s.id), z = s.elevation || 0, within = (o, q) => A.upFaces(o).some(l => A.inPoly(q, l[0]) && !l.slice(1).some(h => A.inPoly(q, h)));
    const over = C.scene.objects.filter(x => (x.kind === "slab" || x.kind === "roof") && x.mesh.f.length && M.bounds(worldPoints(x)).lo[2] > z + 150);
    return C.on(s.id, "slab").filter(o => o.mesh.f.length && typeof (o.data || {}).site !== "boolean" && Math.abs(M.bounds(worldPoints(o)).hi[2] - z) < 60).map(o => {
      const b = M.bounds(worldPoints(o)), g = [];
      for (let i = 0.5; i < 10; i++) for (let j = 0.5; j < 10; j++) { const q = [b.lo[0] + (b.hi[0] - b.lo[0]) * i / 10, b.lo[1] + (b.hi[1] - b.lo[1]) * j / 10]; if (within(o, q)) g.push(q); }
      return g.length && g.filter(q => shell.some(l => A.inPoly(q, l)) || over.some(x => within(x, q))).length <= 0.2 * g.length && { ids: [o.id], level: "bilgi", text: C.w.f_terrace, fix: { act: "site", value: true } };
    }).filter(Boolean);
  } },
  { id: "ridge", group: "imar", src: ["art", 40], verified: true, run({ im, w, m, all }) { return !im || im.ridge == null ? null : im.ridge > RIDGE + 0.5 ? [{ ids: all("roof").map(o => o.id), measured: im.ridge, limit: RIDGE, dir: "max", text: fill(w.f_max, { m: m(im.ridge), l: m(RIDGE) }) }] : []; } },
  { id: "site", group: "imar", src: ["s_own"], verified: true, run({ im, w, scene, by }) {
    if (!im || !im.left.length) return null;
    // only what could be the building's: within a metre of it (a garden wall at the plot's edge is not asked about)
    const b = M.bounds(scene.objects.filter(o => im.storeys.some(s => s.id === (storeyOf(scene, o) || {}).id) && (o.kind === "wall" || o.kind === "slab" || o.kind === "column")).flatMap(worldPoints));
    return im.left.map(x => by.get(x.id)).filter(o => { const q = M.bounds(worldPoints(o)); return [0, 1].every(k => q.lo[k] < b.hi[k] + 100 && q.hi[k] > b.lo[k] - 100) && [0, 1].every(k => q.hi[k] - q.lo[k] < (b.hi[k] - b.lo[k]) * 1.1); })
      .map(o => ({ ids: [o.id], level: "bilgi", text: w.f_site, fix: { act: "site", value: false } }));
  } },

  { id: "room_use", group: "mahal", src: ["s_own"], verified: true, run: (C) => (C.rooms.length ? C.rooms.filter(r => !r.use && !NO_NAME.test(r.o.name)).map(r => ({ ids: [r.o.id], level: "veri", text: C.w.f_use, fix: { act: "use" } })) : null) },
  { id: "room_walls", group: "mahal", src: ["s_own"], verified: true, run: (C) => (C.rooms.length ? C.rooms.map(r => { const w = strayWall(C, r); return w && { ids: [r.o.id, w.id], level: "uyari", text: fill(C.w.f_rwalls, { w: w.name }) }; }).filter(Boolean) : null) },
  { id: "room_side", group: "mahal", src: ["art", 29], verified: true, run: (C) => rooms(C, (r, u) => u.side && r.rect && r.rect.side < u.side - 0.5 && { measured: r.rect.side, limit: u.side, text: fill(C.w.f_side, { m: C.m(r.rect.side), l: C.m(u.side) }) }, (u) => u.side) },
  { id: "room_area", group: "mahal", src: ["art", 29], verified: true, run: (C) => rooms(C, (r, u) => u.area && r.area < u.area - 0.005 && { measured: r.area, limit: u.area, text: fill(C.w.f_area, { m: C.n(r.area), l: C.n(u.area) }) }, (u) => u.area) },
  { id: "room_height", group: "mahal", src: ["art", 28], verified: true, run: (C) => rooms(C, (r, u) => u.h && r.h < u.h - 0.5 && { measured: r.h, limit: u.h, text: fill(C.w.f_h, { m: C.m(r.h), l: C.m(u.h) }) }, (u) => u.h) },
  { id: "room_light", group: "mahal", src: ["art", 32], verified: true, run: (C) => rooms(C, (r, u) => u.light && !r.lit && { text: C.w.f_light }, (u) => u.light) },

  { id: "furn_clash", group: "mahal", src: ["s_own"], verified: true, run: (C) => clashes(C, C.all("furniture"), "uyari") },

  { id: "stair_riser", group: "stair", src: ["art", 31], verified: true, run: (C) => stairs(C, ({ ms, lim, use, rise }) => ms.riser > lim.riser + 0.05 && { level: lim.soft && ms.riser <= R.STAIR.riserLift + 0.05 ? "uyari" : "engel", unsettled: lim.soft, measured: ms.riser, limit: lim.riser, dir: "max", text: fill(C.w.f_riser, { m: C.c(ms.riser), l: C.c(lim.riser), w: C.lift ? C.w.lift_yes : C.w.lift_no }), fix: stairFix(rise, lim) }) },
  { id: "stair_tread", group: "stair", src: ["art", 31], verified: true, run: (C) => stairs(C, ({ ms, lim, rise }) => ms.tread < lim.tread - 0.05 && { measured: ms.tread, limit: lim.tread, dir: "min", text: fill(C.w.f_tread, { m: C.c(ms.tread), l: C.c(lim.tread) }), fix: stairFix(rise, lim) }) },
  { id: "stair_step", group: "stair", src: ["art", 31], verified: true, run: (C) => stairs(C, ({ ms, lim, rise }) => (ms.blondel < lim.lo - 0.05 || ms.blondel > lim.hi + 0.05) && { measured: ms.blondel, limit: ms.blondel < lim.lo ? lim.lo : lim.hi, dir: ms.blondel < lim.lo ? "min" : "max", text: fill(C.w.f_step, { m: C.c(ms.blondel) }), fix: stairFix(rise, lim) }) },
  { id: "stair_width", group: "stair", src: ["art", 31], verified: true, run: (C) => stairs(C, ({ ms, lim }) => ms.width < lim.width - 0.05 && { measured: ms.width, limit: lim.width, dir: "min", text: fill(C.w.f_width, { m: C.m(ms.width), l: C.m(lim.width) }) }) },
  { id: "stair_head", group: "stair", src: ["s_own"], verified: false, run: (C) => seen(C, "chk_headroom", "stairs", (x) => ({ dir: "min", text: fill(C.w.f_head, { m: C.m(x.measured), l: C.m(x.limit) }) })) },
  { id: "stair_rail", group: "stair", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_no_rail", "stairs", () => ({ level: "uyari", text: C.w.f_rail })) },
  { id: "stair_landing", group: "stair", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_landing", "stairs", () => ({ level: "uyari", text: C.w.f_landing })) },
  { id: "stair_opening", group: "stair", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_stair_opening", "stairs", () => ({ text: C.w.f_cross })) },
  { id: "stair_clash", group: "stair", src: ["s_own"], verified: true, run: (C) => clashes(C, C.all("stairs").filter(o => R.isSized(o.recipe))) },
  // (a storey one can only look at: what is on it has no way up to it)
  { id: "stair_reach", group: "stair", src: ["s_own"], verified: true, run(C) {
    const used = C.storeys.filter((s, i) => i && ["wall", "column", "room"].some(k => C.on(s.id, k).length)); if (!used.length) return null;
    const ups = C.all("stairs").map(o => { const b = o.mesh.v.length ? M.bounds(worldPoints(o)) : { lo: o.pos, hi: o.pos }, z = originOf(C.scene, o)[2]; return { lo: b.lo[2], top: R.isSized(o.recipe) ? z + (o.recipe.params.rise || 300) : b.hi[2] }; });
    return used.filter(s => !ups.some(u => u.lo < s.elevation - 100 && Math.abs(u.top - s.elevation) < 40)).map(s => { const below = C.storeys[C.storeys.indexOf(s) - 1]; return { ids: [s.id], level: "uyari", text: fill(C.w.f_noreach, { w: below.name }), fix: { act: "tool", tool: "stairs", storeyId: below.id } }; });
  } },

  { id: "door_width", group: "opening", src: ["art", 39], verified: false, run: (C) => doors(C, ({ net, p, use, min }) => net < min - 0.05 && { measured: net, limit: min, text: fill(C.w.f_net, { m: C.m(net), l: C.m(min), w: C.w["d_" + use] }), fix: { act: "door", net: min, params: { width: min + 2 * p.frame } } }) },
  { id: "door_height", group: "opening", src: ["art", 39], verified: false, run: (C) => doors(C, ({ height }) => height < DOOR_H - 0.05 && { measured: height, limit: DOOR_H, text: fill(C.w.f_dh, { m: C.m(height), l: C.m(DOOR_H) }) }) },
  { id: "open_col", group: "opening", src: ["s_own"], verified: true, run: (C) => (C.all("column").length ? seen(C, "chk_open_col", ["window", "door"], (x) => (x.into ? { text: C.w.f_incol } : { level: "uyari", text: C.w.f_nearcol })) : null) },

  { id: "open_wall", group: "opening", src: ["s_own"], verified: true, run: (C) => openings(C, (g) => { const up = g.z1 - g.top, side = Math.max(-g.t0, g.t1 - g.run); return up > 1 ? { measured: g.z1 - g.z0, limit: g.top - g.z0, dir: "max", text: fill(C.w.f_otall, { b: C.m(up), l: C.m(Math.max(0, g.top - g.z0)) }) } : side > 1 && !g.ring && { level: "uyari", text: fill(C.w.f_oside, { b: C.m(side) }) }; }) },
  { id: "open_block", group: "opening", src: ["s_own"], verified: true, run: (C) => openings(C, (g) => { const w = C.solids().find(s => s.o.kind === "wall" && s.o.id !== g.host.id && blocks(g, s)); return w && { ids: [g.o.id, w.o.id], level: "uyari", text: fill(C.w.f_block, { w: w.o.name }) }; }) },

  { id: "sill", group: "guard", src: ["art", 38], verified: true, run: sills },
  { id: "edge", group: "guard", src: ["art", 38], verified: false, run: edges },

  { id: "frame", group: "structure", src: ["s_own"], verified: true, run: frames },
  { id: "col_size", group: "structure", src: ["tbdy"], verified: true, run(C) {
    const cols = C.all("column"); if (!cols.length) return null;
    return cols.map(o => { const p = sectionOf(o), lim = p.round ? COL_ROUND : COL, x = Math.min(p.width, p.depth); return x < lim - 0.05 && { ids: [o.id], level: o.part === "landing" ? "uyari" : "engel", measured: x, limit: lim, dir: "min", text: fill(p.round ? C.w.f_round : C.w.f_col, { m: C.c(x), a: C.c(p.width), b: C.c(p.depth), l: C.c(lim) }) }; }).filter(Boolean);
  } },
  { id: "beam_size", group: "structure", src: ["s_own"], verified: false, run(C) {
    const list = C.all("beam").filter(o => R.isSized(o.recipe)); if (!list.length) return null;
    return list.map(o => { const p = o.recipe.params, x = Math.min(p.width / BEAM[0], p.depth / BEAM[1]); return x < 0.998 && { ids: [o.id], measured: x, limit: 1, dir: "min", text: fill(C.w.f_beam, { a: C.c(p.width), b: C.c(p.depth) }) }; }).filter(Boolean);
  } },
  { id: "slab_bare", group: "structure", src: ["s_own"], verified: true, run: bareSlabs },
  { id: "col_over", group: "structure", src: ["s_own"], verified: true, run: (C) => (C.storeys.length > 1 ? seen(C, "chk_col_floating", "column", () => ({ level: "uyari", text: C.w.f_float })) : null) },
  { id: "footing", group: "structure", src: ["s_own"], verified: true, run: (C) => (C.all("foundation").length ? seen(C, "chk_col_no_footing", "column", () => ({ level: "uyari", text: C.w.f_nofoot })) : null) },
  { id: "found", group: "structure", src: ["s_own"], verified: true, run: (C) => (!C.all("column").length ? null : C.found("chk_no_found") ? [{ ids: [], level: "uyari", storeyId: (C.storeys[0] || {}).id || "", text: C.w.f_nofound }] : []) },
  { id: "span", group: "structure", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_beam_long", "beam", (x) => ({ level: "uyari", dir: "max", text: fill(C.w.f_span, { m: C.m(x.measured), l: C.m(x.limit) }) })) },
  { id: "beam_depth", group: "structure", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_beam_shallow", "beam", (x) => ({ level: "uyari", dir: "min", text: fill(C.w.f_depth, { m: C.c(x.measured), l: C.c(x.limit), s: C.m(x.span) }) })) },
  { id: "roof", group: "structure", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_roof_base", "roof", () => ({ level: "uyari", text: C.w.f_roof, fix: { act: "roofslab" } })) },
  { id: "gable", group: "structure", src: ["s_own"], verified: true, run: (C) => (!C.all("roof").length ? null : C.all("roof").filter(o => R.isSized(o.recipe) && !C.scene.objects.some(x => x.parent === o.id && x.part === "gablewall") && R.roofParts(o.recipe.params).some(x => x.part === "gablewall")).map(o => ({ ids: [o.id], level: "uyari", text: C.w.f_gable, fix: { act: "roof" } }))) },
  { id: "bars", group: "structure", src: ["s_own"], verified: true, run: (C) => seen(C, "chk_bars_top", "rebar", () => ({ level: "uyari", text: C.w.f_bars })) },

  { id: "plot", group: "drawing", src: ["s_own"], verified: true, run: (C) => (C.im ? [] : [{ ids: [], level: "veri", text: C.w.f_noplot, fix: { act: "tool", tool: "parcel" } }]) },
  { id: "road", group: "drawing", src: ["s_own"], verified: true, run(C) { const p = C.im && C.by.get(C.im.parcelId).recipe.params; return !p ? null : p.frontEdge == null || !String(p.frontEdge).length ? [{ ids: [C.im.parcelId], level: "veri", text: C.w.f_noroad, fix: { act: "field", field: "frontEdge" } }] : []; } },
  { id: "north", group: "drawing", src: ["s_own"], verified: true, run: (C) => (C.built ? (C.scene.north != null ? [] : [{ ids: [], level: "bilgi", text: C.w.f_nonorth, fix: { act: "north" } }]) : null) },
  { id: "room_name", group: "drawing", src: ["s_own"], verified: true, run: (C) => (C.rooms.length ? C.rooms.filter(r => NO_NAME.test(r.o.name)).map(r => ({ ids: [r.o.id], level: "veri", text: C.w.f_noname, fix: { act: "name" } })) : null) },
  { id: "rooms", group: "drawing", src: ["s_own"], verified: true, run(C) { const st = C.storeys.filter(s => C.on(s.id, "wall").length > 1); return !st.length ? null : st.filter(s => !C.on(s.id, "room").length).map(s => ({ ids: [s.id], storeyId: s.id, level: "veri", text: C.w.f_norooms, fix: { act: "tool", tool: "room", storeyId: s.id } })); } },
  // a storey with a frame or rooms and no walls; a building with walls and no door out; nothing over the last storey
  { id: "no_storey", group: "drawing", src: ["s_own"], verified: true, run(C) {
    if (C.storeys.length) return []; const L = ["wall", "slab", "column", "beam", "room"].flatMap(k => C.all(k)).filter(o => !(o.data && o.data.site === true));
    return !L.length ? null : [{ ids: L.map(o => o.id), level: "uyari", text: C.w.f_nostorey, fix: { act: "storey" } }];
  } },
  { id: "walls", group: "drawing", src: ["s_own"], verified: true, run(C) { const st = C.storeys.filter(s => ["wall", "column", "room"].some(k => C.on(s.id, k).length)); return !st.length ? null : st.filter(s => !C.on(s.id, "wall").length).map(s => ({ ids: [s.id], level: "veri", text: C.w.f_nowalls, fix: { act: "tool", tool: "wall", storeyId: s.id } })); } },
  { id: "entrance", group: "drawing", src: ["s_own"], verified: true, run(C) {
    const st = C.storeys.filter(s => C.shell(s.id).some(p => p.area > 1e5) && C.on(s.id, "wall").length); if (!st.length) return null;
    if ([...C.all("door"), ...C.all("opening")].some(o => isOutside(C.scene, o, C.shell(C.st(o))))) return [];
    const s = st.find(x => (x.elevation || 0) + (x.height || 300) > C.level + 100) || st[0]; return [{ ids: [s.id], level: "uyari", text: C.w.f_noentrance, fix: { act: "tool", tool: "door", storeyId: s.id } }];
  } },
  { id: "cover", group: "drawing", src: ["s_own"], verified: true, run(C) {
    const s = C.storeys.filter(x => ["wall", "column"].some(k => C.on(x.id, k).length)).at(-1); if (!s) return null;
    const z = (s.elevation || 0) + 150; return ["roof", "slab"].some(k => C.all(k).some(o => o.mesh.f.length && C.cls.get(o.id).cat !== "site" && M.bounds(worldPoints(o)).hi[2] > z)) ? [] : [{ ids: [s.id], level: "uyari", text: C.w.f_nocover }];
  } },
  { id: "project", group: "drawing", src: ["s_doc"], verified: true, run: (C) => (C.built ? (String(C.project.name || "").trim() ? [] : [{ ids: [], level: "veri", text: C.w.f_noproject, fix: { act: "dock", dock: "project" } }]) : null) },
  { id: "parcel_no", group: "drawing", src: ["s_doc"], verified: true, run(C) { if (!C.im) return null; const miss = ["ada", "parsel"].filter(k => !String(C.project[k] || "").trim()); return miss.length ? [{ ids: [], level: "veri", text: fill(C.w.f_noada, { w: miss.map(k => (C.lang === "en" ? { ada: "block", parsel: "plot" } : { ada: "ada", parsel: "parsel" })[k]).join(", ") }), fix: { act: "dock", dock: "project" } }] : []; } },
  { id: "twice", group: "drawing", src: ["s_own"], verified: true, run: doubles },
];

function ratio({ im, w, n, by, dec }, k) {
  if (!im) return null; const v = { m: n(im[k]), l: n(im.limits[k] || 0) }, ids = [im.parcelId];
  if (im.state[k] === "empty") return [{ ids, level: "veri", text: w.f_nofloor }];
  // a breach says by how much, in m² of the plot's own figures: "8 m² fazla taban alanı (88 / 72 m²)"; it is mended in the
  // zoning values or in the drawing, never waived (fix: imar)
  const have = k === "taks" ? im.footprint : im.gross, may = (im.limits[k] || 0) * im.parcelArea, a2 = (cm2) => dec(cm2 / 1e4, 0) + " m²";
  return im.state[k] === "none" ? [{ ids, level: "veri", text: fill(k === "taks" ? w.f_none_taks : w.f_none, v), fix: { act: "field", field: k } }] : im.state[k] === "bad" ? [{ ids, measured: im[k], limit: im.limits[k], dir: "max", text: fill(w["f_over_" + k], { e: a2(Math.max(0, have - may)), a: dec(have / 1e4, 0), b: a2(may) }) + " · " + fill(w.f_ratio, v), fix: { act: "imar", field: k } }] : [];
}
// what runs through a wall or a column, a row each with what it runs through
function clashes(C, list, level = "engel") {
  if (!list.length) return null; const all = C.solids();
  return list.map(o => { const n = CL.through(C.scene, o, all).map(id => C.by.get(id).name); return n.length && { ids: [o.id], level, text: fill(C.w.f_through, { w: n.slice(0, 3).join(", ") + (n.length > 3 ? " +" + (n.length - 3) : "") }) }; }).filter(Boolean);
}
const plotParams = (C) => C.by.get(C.im.parcelId).recipe?.params || {};
// one row an edge of the plot: the least distance there, and all that is past the line
const out = (C, x, word) => ({ ids: x.ids, sub: "e" + x.edge, measured: x.measured, limit: x.need, dir: "min", ...(plotParams(C).assumed ? { source: C.w.s_general, level: "uyari" } : {}),
  text: fill(C.w[x.measured < -0.5 ? "f_beyond" : word], { e: fill(C.w["e_" + x.side], { w: A.FACING[C.lang][A.edgeFacing(C.plot, x.edge, C.scene.north || 0)] }), m: C.m(Math.abs(x.measured) < 0.5 ? 0 : Math.abs(x.measured)), l: C.m(x.need), b: C.m(x.by) }) + (x.ids.length > 1 ? fill(C.w.f_n, { n: x.ids.length }) : "") });
function rooms(C, f, applies) {
  const list = C.rooms.filter(r => r.use && applies(ROOM_USES[r.use])); if (!list.length) return null;
  return list.map(r => { const x = f(r, ROOM_USES[r.use]); return x && { ids: [r.o.id], dir: "min", ...x }; }).filter(Boolean);
}
function stairs(C, f) {
  const list = C.all("stairs").filter(o => R.isSized(o.recipe)); if (!list.length) return null;
  return list.map(o => { const use = A.stairUse(C.scene, o), x = f({ o, ms: R.measures(o.recipe), rise: o.recipe.params.rise || 300, use, lim: R.stairLimits(use, C.lift) }); return x && { ids: [o.id], ...x }; }).filter(Boolean);
}
export const stairFix = R.stairFix;
function doors(C, f) {
  const list = C.all("door").filter(o => o.recipe && o.recipe.type === "door"); if (!list.length) return null;
  return list.map(o => { const st = (storeyOf(C.scene, o) || {}).id || "", use = doorUse(C.scene, o, C.shell(st)), x = f({ ...doorSize(o), use, min: DOOR_USES[use] }); return x && { ids: [o.id], dir: "min", ...x }; }).filter(Boolean);
}
// the windows and doors of sized walls, each with where it stands in its wall: along its run (t0 to t1 of run), z0 to z1
// under the wall's top; o along u, across it n, T thick
function openings(C, f) {
  const list = [...C.all("window"), ...C.all("door")].filter(o => o.recipe && C.by.get(o.host)?.recipe?.type === "wall"); if (!list.length) return null;
  return list.map(o => {
    const host = C.by.get(o.host), hp = host.recipe.params, p = L.paramsOf(o.recipe.type, o.recipe.params), c = originOf(C.scene, o), m = matrixOf(host), a = (o.rot[2] || 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)];
    const P = hp.path.map(q => { const v = new Vector3(q[0], q[1], 0).applyMatrix4(m); return [v.x, v.y, v.z]; }), segs = P.slice(0, hp.closed ? P.length : -1).map((q, i) => [q, P[(i + 1) % P.length]]);
    const near = ([q, r]) => { const L2 = (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((c[0] - q[0]) * (r[0] - q[0]) + (c[1] - q[1]) * (r[1] - q[1])) / L2)); return { t: t * Math.sqrt(L2), run: Math.sqrt(L2), d: Math.hypot(q[0] + (r[0] - q[0]) * t - c[0], q[1] + (r[1] - q[1]) * t - c[1]) }; };
    const s = segs.map(near).sort((x, y) => x.d - y.d)[0]; if (!s) return null;
    const x = f({ o, host, c, u, n: [-u[1], u[0]], T: hp.thickness || 10, w: p.width, run: s.run, ring: !!hp.closed || hp.path.length > 2, t0: s.t - p.width / 2, t1: s.t + p.width / 2, z0: c[2], z1: c[2] + p.height, top: P[0][2] + hp.height });
    return x && { ids: [o.id], ...x };
  }).filter(Boolean);
}
// does a wall stand across an opening, right at its wall's face? (over 3 cm of it, within its height)
function blocks(g, s) {
  if (Math.min(g.z1, s.b.hi[2]) - Math.max(g.z0, s.b.lo[2]) < 10) return false; let n = 0;
  for (let t = -g.w / 2 + 2; t <= g.w / 2 - 2; t += 1) if ([1, -1].some(k => { const d = k * (g.T / 2 + 2), q = [g.c[0] + g.u[0] * t + g.n[0] * d, g.c[1] + g.u[1] * t + g.n[1] * d]; return s.faces.some(l => A.inPoly(q, l[0]) && !l.slice(1).some(h => A.inPoly(q, h))); })) n++;
  return n > 3;
}
// what the editor's own checks saw (checkStructure): null when there is nothing of that kind to look at
function seen(C, key, kind, f) {
  if (!C.env.structure || ![].concat(kind).some(k => C.all(k).length)) return null;
  const x = C.found(key); return x ? (x.items || []).filter(i => C.by.has(i.id)).map(i => ({ ids: [i.id], measured: i.measured, limit: i.limit, ...f(i) })) : [];
}
const sectionOf = (o) => { const p = o.recipe && o.recipe.params; if (p && p.width) return { width: p.width, depth: p.round ? p.width : p.depth, round: !!p.round }; const b = M.bounds(worldPoints(o)); return { width: b.hi[0] - b.lo[0], depth: b.hi[1] - b.lo[1] }; };

function sills(C) {
  const list = C.all("window").filter(o => o.recipe && o.recipe.type === "window"); if (!list.length) return null;
  const guards = C.all("railing").filter(o => !["tempguard", "scaffold", "props"].includes(o.part) && o.mesh.v.length).map(o => M.bounds(worldPoints(o)));
  return list.map(o => {
    const st = storeyOf(C.scene, o), fin = C.finish(st), z = (st ? st.elevation || 0 : 0) + fin, sill = o.pos[2] - z, p = L.paramsOf("window", o.recipe.params), c = originOf(C.scene, o);
    if (sill >= SILL - 0.5 || !isOutside(C.scene, o, C.shell(st ? st.id : ""))) return null;
    const near = 40 + p.width / 2; if (guards.some(b => b.hi[2] >= z + GUARD - 2 && b.lo[0] < c[0] + near && b.hi[0] > c[0] - near && b.lo[1] < c[1] + near && b.hi[1] > c[1] - near && Math.min(b.hi[0] - c[0] + near, c[0] + near - b.lo[0], b.hi[1] - c[1] + near, c[1] + near - b.lo[1]) > 0)) return null;
    // near the ground the article names no exception, but how it is read there is not settled
    const low = z - C.ground(c[0], c[1]) < 150, height = Math.round((sill + p.height - SILL) * 10) / 10;
    return { ids: [o.id], level: low ? "uyari" : "engel", unsettled: low, measured: sill, limit: SILL, dir: "min", text: fill(C.w.f_sill, { m: C.m(sill), l: C.m(SILL), g: C.m(GUARD) }), ...(height >= 40 ? { fix: { act: "sill", sill: SILL, height } } : {}) };
  }).filter(Boolean);
}
// The edges of a storey's floor (its slabs, their wells) with no wall, column or guard by them, and more than
// 60 cm over what is below. A storey with no wall yet is still going up: not looked at.
function edges(C) {
  const out = []; let any = false;
  const tops = C.scene.objects.filter(o => ["slab", "stairs", "terrain", "shape"].includes(o.kind) && !C.temp(o) && o.mesh.f.length && (o.kind !== "shape" || !C.st(o))).map(o => { const m = { v: worldPoints(o), f: o.mesh.f }; return { m, b: M.bounds(m.v), tris: null }; });
  const under = (x, y, z) => { let best = C.level; for (const t of tops) { if (x < t.b.lo[0] || x > t.b.hi[0] || y < t.b.lo[1] || y > t.b.hi[1]) continue; const h = heightAt(t.m, x, y, t.tris ||= M.triangulate(t.m)); if (h !== null && h <= z + 5 && h > best) best = h; } return best; };
  const guards = C.all("railing").filter(o => !C.temp(o) && o.mesh.v.length).map(o => M.bounds(worldPoints(o)));
  for (const st of C.storeys) {
    const z = st.elevation || 0, solid = [...C.on(st.id, "wall"), ...C.on(st.id, "column")].flatMap(A.upFaces).map(l => l[0]);
    if (!C.on(st.id, "wall").length) continue;
    for (const s of C.scene.objects.filter(o => o.kind === "slab" && o.mesh.f.length && C.cls.get(o.id).cat !== "site")) {
      const b = M.bounds(worldPoints(s)); if (Math.abs(b.hi[2] - z) > 30) continue;
      any = true;
      let bad = 0, drop = 0;
      for (const loops of A.upFaces(s)) loops.forEach((l, li) => { const ccw = l.reduce((t, a, i) => { const q = l[(i + 1) % l.length]; return t + a[0] * q[1] - q[0] * a[1]; }, 0) > 0;
        l.forEach((a, i) => {
          const q = l[(i + 1) % l.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]), k = Math.max(1, Math.round(len / 25)), s1 = (ccw ? 1 : -1) * (li ? -1 : 1), nx = (q[1] - a[1]) / (len || 1) * s1, ny = -(q[0] - a[0]) / (len || 1) * s1;
          for (let j = 0; j < k; j++) {
            const t = (j + 0.5) / k, x = a[0] + (q[0] - a[0]) * t, y = a[1] + (q[1] - a[1]) * t, d = b.hi[2] - under(x + nx * 12, y + ny * 12, b.hi[2]);
            if (d <= DROP || solid.some(p => A.inPoly([x, y], p, 40)) || guards.some(g => g.hi[2] > z + 80 && g.lo[2] < z + 60 && x > g.lo[0] - 25 && x < g.hi[0] + 25 && y > g.lo[1] - 25 && y < g.hi[1] + 25)) continue;
            bad += len / k; drop = Math.max(drop, d);
          }
        }); });
      if (bad > 40) out.push({ ids: [s.id], storeyId: st.id, measured: drop, limit: DROP, dir: "max", text: fill(C.w.f_edge, { n: C.n(bad / 100), m: C.m(drop) }) });
    }
  }
  return any ? out : null;
}
const BEARING = new Set(["betonarme", "tugla_dolu"]);
function frames(C) {
  const list = C.storeys.filter(st => { const top = (st.elevation || 0) + (st.height || 300); return C.all("slab").some(o => C.cls.get(o.id).cat !== "site" && (() => { const b = M.bounds(worldPoints(o)); return Math.abs(b.hi[2] - top) < 30; })()); });
  if (!list.length) return null;
  return list.filter(st => !C.on(st.id, "column").some(o => o.part !== "landing") && !C.on(st.id, "wall").some(o => o.recipe && BEARING.has(o.recipe.params.material)))
    .map(st => ({ ids: [st.id], storeyId: st.id, level: "uyari", text: C.on(st.id, "wall").length ? C.w.f_infill : C.w.f_frame }));
}
function bareSlabs(C) {
  const low = C.storeys.length ? C.storeys[0].elevation || 0 : 0;
  const slabs = C.all("slab").filter(o => o.mesh.f.length && C.cls.get(o.id).cat !== "site").map(o => ({ o, b: M.bounds(worldPoints(o)) })).filter(({ b }) => b.hi[2] > low + 60);
  if (!slabs.length) return null;
  const props = ["beam", "wall", "column", "foundation"].flatMap(C.all).filter(o => o.mesh.v.length).map(o => M.bounds(worldPoints(o)));
  return slabs.filter(({ b }) => !props.some(p => p.hi[2] > b.lo[2] - 25 && p.lo[2] < b.lo[2] && [0, 1].every(k => p.lo[k] < b.hi[k] + 1 && p.hi[k] > b.lo[k] - 1))).map(({ o }) => ({ ids: [o.id], text: C.w.f_bare }));
}
function doubles(C) {
  const kinds = ["wall", "slab", "column", "beam", "window", "door", "stairs", "roof", "room"], at = new Map(); let any = false;
  for (const o of kinds.flatMap(C.all)) {
    const pts = o.mesh.v.length ? worldPoints(o) : null, b = pts && M.bounds(pts); any = true;
    const p = R.isSized(o.recipe) && o.recipe.params, Mw = p && (o.kind === "wall" || o.kind === "column") && matrixOf(o);
    const key = Mw ? o.kind + ":" + (C.st(o) || "") + ":" + (o.kind === "column" ? [o.pos] : (p.path || []).map(q => { const v = new Vector3(q[0], q[1], 0).applyMatrix4(Mw); return [v.x, v.y]; })).map(q => Math.round(q[0]) + "," + Math.round(q[1])).sort().join(";") + (o.kind === "wall" ? ":" + Math.round(o.pos[2]) : "") : o.kind + ":" + (b ? [...b.lo, ...b.hi] : [...o.pos, ...o.rot, o.type]).map(x => (typeof x === "number" ? Math.round(x) : x)).join(",");
    at.set(key, [...(at.get(key) || []), o]);
  }
  // foundations: one kind laid over another (pads and then a raft) has other corners, so by how much of the smaller
  // one lies in the other. Tie beams run into the pads they join, a landing's pad is its own
  const feet = C.all("foundation").filter(o => o.part !== "landing" && o.recipe && o.recipe.type === "footing" && o.mesh.v.length).map(o => ({ o, b: M.bounds(worldPoints(o)) })), over = new Set();
  const area = (b) => (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]);
  feet.forEach((p, i) => feet.slice(i + 1).forEach(q => { const m = [0, 1, 2].map(k => Math.min(p.b.hi[k], q.b.hi[k]) - Math.max(p.b.lo[k], q.b.lo[k])); if (m.every(x => x > 1) && m[0] * m[1] > 0.5 * Math.min(area(p.b), area(q.b))) { over.add(p.o); over.add(q.o); } }));
  if (over.size) { at.set("foundation", [...over]); }
  any = any || feet.length > 0;
  return any ? [...at.values()].filter(l => l.length > 1).map(l => ({ ids: l.map(o => o.id), level: "uyari", measured: l.length, limit: 1, dir: "max", text: fill(C.w.f_twice, { n: l.length }) })) : null;
}

// ---------- running them ----------
function context(scene, env) {
  const lang = env.lang === "en" ? "en" : "tr", w = WORDS[lang], by = new Map(scene.objects.map(o => [o.id, o])), kinds = new Map(), im = A.imar(scene), cls = env.cls, shells = new Map(), fins = new Map(); let walls = null;
  for (const o of scene.objects) { if (cls.get(o.id).temporary && o.kind !== "railing") continue; if (!kinds.has(o.kind)) kinds.set(o.kind, []); kinds.get(o.kind).push(o); }
  const all = (k) => kinds.get(k) || [], st = (o) => cls.get(o.id).storeyId, storeys = all("storey").slice().sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
  const dec = (x, d) => { const s = x.toFixed(d); return lang === "tr" ? s.replace(".", ",") : s; }, ground = A.groundOf(scene), level = im ? im.level : 0;
  const plot = im ? A.parcelOutline(by.get(im.parcelId)).pts : [];
  const C = { scene, env, lang, w, by, cls, im, all, st, storeys, plot, level, lift: !!(scene.doc && scene.doc.audit && scene.doc.audit.lift), project: (scene.doc && scene.doc.project) || {},
    dec, on: (id, k) => all(k).filter(o => st(o) === id), temp: (o) => cls.get(o.id).temporary, m: (cm) => dec(cm / 100, 2) + " m", c: (cm) => U.show(cm, "cm", lang, 1), n: (x) => dec(x, 2),
    ground: (x, y) => ground(x, y) ?? level, found: (key) => (env.structure || []).find(x => x.key === key),
    shell: (id) => { if (!shells.has(id)) shells.set(id, shellOf(scene, id)); return shells.get(id); },
    solids: () => (walls ||= CL.solids(scene, cls)),
    // how much the finished floor stands over the storey's level (its slab)
    finish(s) { const id = s ? s.id : ""; if (!fins.has(id)) { const z = s ? s.elevation || 0 : 0, f = all("layer").filter(o => o.part === "floor" && st(o) === id && o.mesh.v.length).map(o => M.bounds(worldPoints(o)).hi[2] - z).filter(x => x > 0 && x < 40); fins.set(id, f.length ? Math.max(...f) : 0); } return fins.get(id); } };
  C.built = ["wall", "slab", "column", "beam", "room", "storey", "roof"].some(k => all(k).length);
  C.rooms = all("room").map(o => {
    const loops = roomLoops(o), rect = largestRect(loops), base = o.mesh.v.length ? M.bounds(worldPoints(o)).lo[2] : o.pos[2], s = storeyOf(scene, o), fin = C.finish(s);
    // the clear height: from the finished floor to what is over the middle of the room (a slab, its plaster), or as drawn
    let top = Infinity;
    if (rect) for (const x of [...all("slab"), ...all("layer").filter(l => l.part === "plaster")]) { if (!x.mesh.v.length) continue; const b = M.bounds(worldPoints(x)); if (b.lo[2] > base + 150 && b.lo[2] < top && rect.mid.every((q, k) => q > b.lo[k] && q < b.hi[k]) && A.upFaces(x).some(l => A.inPoly(rect.mid, l[0]) && !l.slice(1).some(h => A.inPoly(rect.mid, h)))) top = b.lo[2]; }
    const own = (o.recipe && o.recipe.params && o.recipe.params.height) || (o.mesh.v.length ? M.bounds(worldPoints(o)).hi[2] - base : 0);
    return { o, use: roomUse(o), loops, rect, area: A.roomArea(o) / 1e4, h: (Number.isFinite(top) ? top - base : own) - fin, get lit() { return lit(C, o, loops); } };
  });
  return C;
}
// a window in an outside wall that opens into the room
function lit(C, o, loops) {
  if (!loops.length) return false;
  return C.on(C.st(o), "window").some(g => {
    const host = C.by.get(g.host), T = (host && host.recipe && host.recipe.params.thickness) || 25, a = (g.rot[2] || 0) * Math.PI / 180, n = [-Math.sin(a), Math.cos(a)], c = originOf(C.scene, g);
    return [1, -1].some(k => A.inPoly([c[0] + n[0] * k * (T / 2 + 15), c[1] + n[1] * k * (T / 2 + 15)], loops[0], 12)) && isOutside(C.scene, g, C.shell(C.st(o)));
  });
}
export const sourceText = (rule, lang = "tr") => { const w = WORDS[lang === "en" ? "en" : "tr"], [k, n] = rule.src; return k === "art" ? fill(w.art, { n }) : w[k] + (n ? ", " + fill(w.art, { n }) : ""); };

// is a finding no worse than when it was accepted? (was: what was measured then)
export const noWorse = (x, was) => x.measured == null || was == null || (x.dir === "max" ? x.measured <= was + 0.05 * Math.max(1, x.limit > 20 ? 1 : 0.1) : x.measured >= was - 0.05);

export function check(scene, env = {}) {
  env = { ...env, cls: env.cls || A.classify(scene) };
  const C = context(scene, env), rows = [], ran = [], failed = [], accepted = [], keep = (scene.doc && scene.doc.audit && Array.isArray(scene.doc.audit.accepted) ? scene.doc.audit.accepted : []).filter(x => x && typeof x === "object");
  for (const rule of RULES) {
    let found;
    // (one rule's fault stays its own: the others still run)
    try { found = rule.run(C); } catch (e) { failed.push({ rule: rule.id, error: e }); continue; }
    if (!found) continue;
    ran.push(rule.id);
    const merged = new Map();
    for (const x of found) {
      const settled = rule.verified && !x.unsettled, level = x.level || "engel", o = C.by.get(x.ids[0]);
      const row = { rule: rule.id, group: rule.group, measured: null, limit: null, dir: "", fix: null, ...x, level: !settled && level === "engel" ? "uyari" : level, verified: settled, source: x.source || sourceText(rule, C.lang) };
      delete row.unsettled;
      row.storeys = [x.storeyId ?? (o && o.kind !== "storey" ? C.st(o) : o ? o.id : "")].filter(Boolean);
      const mine = keep.filter(k => k.rule === rule.id && (!k.sub || k.sub === row.sub) && (row.ids.length ? row.ids.includes(k.id) : !k.id)), ok = mine.length >= Math.max(1, row.ids.length) && mine.every(k => noWorse(row, k.was)) && (row.level !== "engel" || String(mine[0].note || "").trim() !== "");   // (against a rule: only with a reason written)
      row.note = ok ? String(mine[0].note || "") : null;
      const key = [level, row.sub || "", row.text, o && row.ids.length === 1 ? o.type : row.ids.join(), ok ? "ok " + row.note : ""].join("|"), was = merged.get(key);
      if (was) { was.ids.push(...row.ids); was.storeys = [...new Set([...was.storeys, ...row.storeys])]; if (row.measured != null && (row.dir === "max" ? row.measured > was.measured : row.measured < was.measured)) was.measured = row.measured; }
      else { merged.set(key, row); (ok ? accepted : rows).push(row); }
    }
  }
  for (const r of [...rows, ...accepted]) r.storeyId = r.storeys.length === 1 ? r.storeys[0] : "";
  const by = (r) => LEVELS.indexOf(r.level) * 100 + GROUPS.indexOf(r.group);
  rows.sort((a, b) => by(a) - by(b));
  // counts.kept: how many against a rule were accepted with a reason
  return { rows, accepted, ran, failed, im: C.im, counts: { ...Object.fromEntries(LEVELS.map(l => [l, rows.filter(r => r.level === l).length])), kept: accepted.filter(r => r.level === "engel").length }, frame: ["column", "beam", "foundation"].some(k => C.all(k).length) || C.all("slab").some(o => C.cls.get(o.id).cat !== "site") || C.all("wall").some(o => C.st(o)), names: C.by };
}
export const audit = (scene, env) => check(scene, env).rows;
