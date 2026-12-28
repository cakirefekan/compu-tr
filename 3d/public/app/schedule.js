// 3d.compu.tr: the lists that go with the drawings: rooms (mahal listesi), doors, windows, quantities. Pure: no
// DOM, runs in node. Everything is read from the model each time; only the marks already shown are kept.
//   marks(scene, lang) -> Map(id -> "K1" | "P2" | "Z01"): doors and windows by type, rooms by number. Synchronous
//   keepMarks(ed, lang)        writes the marks given so far into scene.doc.lists, so that they stay when a type or
//                              a room is added: called when a list is opened, a sheet made, a file exported
//   setMark(ed, key, text, lang), setRoomMark(ed, id, text, lang)   a reader's own mark -> "" or why not ("long", "taken")
//   await tables(scene, lang, {only: ["rooms", "doors", "windows", "quantities"]}) -> [table, ...]
//     table  {id, title, empty, cols: [{key, title, unit, align, tip}], rows, sum, notes}; empty: what to say with no rows
//     row    {cells, values, ids, kind, storeyId, ...}  cells: the texts to show, one a column (also by name:
//            cells.area); values: the same as plain numbers and words (for a file); ids: the things it speaks of;
//            kind: "" a row, "sub" a subtotal, "group" a heading; doors and windows also draw: {w, h, body} (a
//            small elevation in cm, y down, its lines in currentColor) and key (its type)
//            quantities also rule (how it was measured), trade, approx
//     sum    cells of the last line, or null
// scene.doc.lists = {marks: {typeKey: "K1"}, next: {K: 2, P: 5}, rooms: {roomId: "Z01"}}; a room's number typed by a
// reader is in its own data (o.data.mark) and wins.
// Units are fixed whatever the scene's: sizes of doors and windows in cm, the rest in m, m², m³.
import * as M from "../core/mesh.js";
import * as MT from "./materials.js";
import { matrixOf, storeyOf } from "./scene.js";
import { classify } from "./classify.js";
import { roomTable } from "./areas.js";
import { quantities, WORDS as QW, ADDS_UP, isHidden, storeysOf, roomRings, inRings, roomFinishes, wallItems, isTiled, floorKind, openingSize } from "./quantity.js";
import { Vector3 } from "../vendor/three/three.module.js";

export const WORDS = {
  tr: {
    rooms: "Mahal listesi", doors: "Kapı listesi", windows: "Pencere listesi", quantities: "Metraj",
    rooms_0: "Henüz mahal yok. Mahal aracıyla duvarların içine tıklayın.", doors_0: "Henüz kapı yok.", windows_0: "Henüz pencere yok.", quantities_0: "Henüz ölçülecek bir şey yok.",
    no: "No", name: "Mahal", storey: "Kat", area: "Net alan", per: "Çevre", height: "Net yükseklik", volume: "Hacim", floor: "Döşeme", wall: "Duvar", ceiling: "Tavan",
    mark: "Poz", draw: "Görünüş", size: "Ölçü (g × y)", clear: "Temiz geçiş", leaf: "Kanat", left: "Sol", right: "Sağ", total: "Toplam", where: "Yeri", panes: "Bölme", sill: "Denizlik", head: "Üst kot", glass: "Cam alanı",
    n_door: "Kapı yüksekliği bitmiş döşemeden ölçülür; duvardaki boşluk, döşeme kaplaması kadar daha yüksektir.", n_window: "Denizlik ve üst kot bitmiş döşemeden ölçülür.",
    n_how: "Miktarlar modelden ölçülmüştür: açıklıklar ile kolon ve kiriş payları düşülmüş, fire eklenmemiştir. Her satırın ölçme kuralı CSV dosyasındadır.",
    single: "Tek kanatlı", double: "Çift kanatlı", sliding: "Sürgülü", outside: "dış", none: "Kat dışı", subtotal: "{s} toplamı", pcs: "adet",
    trade: "İş", item: "İş kalemi", qty: "Miktar", unit: "Birim", rule: "Nasıl ölçüldü", all: "Bütün katlar",
    ceramic: "Seramik", wood: "Ahşap", other: "Kaplama", plaster: "Sıva", paint: "Boya", bare: "Sıvasız", render: "Sıva", etics: "Yalıtım", stone: "Taş",
    tip_per: "Mahalin dış çizgisi; merdiven boşluğunun kenarı dahil.", tip_area: "Duvar yüzleri arasında; merdiven boşluğu düşülmüş.", tip_height: "Bitmiş döşemeden bitmiş tavana; katman yoksa mahalin yüksekliği.", tip_volume: "Net alan × net yükseklik.", tip_size: "Duvardaki açıklık. Kapının yüksekliği bitmiş döşemeden.", tip_clear: "Kasalar arasında.",
    tip_hand: "Menteşenin tarafı, dışarıdan mahale bakarken (özelliklerdeki Menteşe ile aynı).", tip_sill: "Bitmiş döşemeden açıklığın altına (özelliklerdeki parapet yüksekliği ile aynı).", tip_head: "Bitmiş döşemeden açıklığın üstüne.", tip_glass: "Bütün pencerelerde camın gördüğü ışık alanı.",
  },
  en: {
    rooms: "Room schedule", doors: "Door schedule", windows: "Window schedule", quantities: "Quantities",
    rooms_0: "No rooms yet. Click inside the walls with the Room tool.", doors_0: "No doors yet.", windows_0: "No windows yet.", quantities_0: "Nothing to measure yet.",
    no: "No.", name: "Room", storey: "Storey", area: "Net area", per: "Perimeter", height: "Clear height", volume: "Volume", floor: "Floor", wall: "Walls", ceiling: "Ceiling",
    mark: "Mark", draw: "Elevation", size: "Size (w × h)", clear: "Clear width", leaf: "Leaf", left: "Left", right: "Right", total: "Total", where: "Where", panes: "Panes", sill: "Sill", head: "Head", glass: "Glass area",
    n_door: "A door's height is from the finished floor; the opening in the wall is higher by the floor's layers.", n_window: "Sill and head are measured from the finished floor.",
    n_how: "Measured from the model: openings, columns and beams deducted, no waste added. The rule of each row is in the CSV file.",
    single: "Single", double: "Double", sliding: "Sliding", outside: "outside", none: "On no storey", subtotal: "{s} total", pcs: "pcs",
    trade: "Trade", item: "Item", qty: "Quantity", unit: "Unit", rule: "How it was measured", all: "All storeys",
    ceramic: "Ceramic", wood: "Timber", other: "Finish", plaster: "Plaster", paint: "Paint", bare: "Bare", render: "Render", etics: "Insulation", stone: "Stone",
    tip_per: "The room's outline, the edge of a stair well included.", tip_area: "Between the walls' faces; the stair well deducted.", tip_height: "From finished floor to finished ceiling; without layers, the room's height.", tip_volume: "Net area × clear height.", tip_size: "The opening in the wall. A door's height is from the finished floor.", tip_clear: "Between the frames.",
    tip_hand: "The hinge side, looking into the room from outside (the same as Hinge in the properties).", tip_sill: "From the finished floor to the opening's bottom (the same as Sill height in the properties).", tip_head: "From the finished floor to the opening's top.", tip_glass: "The glass seen in all the windows of this type.",
  },
};
const wordsOf = (lang) => WORDS[lang] || WORDS.tr;
export const fmt = (x, lang, d = 2) => { if (x == null || !Number.isFinite(x)) return "-"; const s = x.toFixed(d); return lang === "en" ? s : s.replace(".", ","); };
const short = (x, lang) => { const s = String(Math.round(x * 10) / 10); return lang === "en" ? s : s.replace(".", ","); };

// ---------- which doors, windows and rooms ----------
const listed = (scene, kind) => { const c = classify(scene); return scene.objects.filter(o => { const k = c.get(o.id); return o.kind === kind && !k.part && !k.temporary && k.cat !== "site" && !isHidden(scene, o); }); };
const levelOf = (scene, o) => storeyOf(scene, o)?.elevation || 0;
// what one door or window is: its type is all but the hinge side and the way it swings
function factsOf(scene, o) {
  const p = (o.recipe && o.recipe.params) || {}, { w, h } = openingSize(o), z = new Vector3(0, 0, 0).applyMatrix4(matrixOf(o)).z - levelOf(scene, o), r = (x) => Math.round(x * 10) / 10;
  const f = { o, w: r(w), h: r(h), storeyId: storeyOf(scene, o)?.id || "", frame: p.frame || 5 };
  if (o.kind === "door") { f.leaf = ["double", "sliding"].includes(p.leaf) ? p.leaf : "single"; f.hinge = p.hinge === "right" ? "right" : "left"; f.key = ["door", f.w, f.h, f.leaf].join("|"); }
  else { const up = p.floor || 0; f.sill = r(z - up); f.head = r(z + h - up); f.panes = Math.max(1, Math.min(6, Math.round(p.panes || 1))); f.key = ["window", f.w, f.h, f.sill, f.panes].join("|"); if (up) f.old = ["window", f.w, f.h, r(z), f.panes].join("|"); }
  return f;
}
function typesOf(scene, kind) {
  const by = new Map();
  for (const o of listed(scene, kind)) { const f = factsOf(scene, o); if (!by.has(f.key)) by.set(f.key, { ...f, all: [] }); by.get(f.key).all.push(f); }
  return [...by.values()].sort((a, b) => b.w * b.h - a.w * a.h || b.w - a.w || (a.sill || 0) - (b.sill || 0) || (a.key < b.key ? -1 : 1));
}
// ---------- marks ----------
const MARK = 6;
const cleanMark = (x) => (typeof x === "string" ? x.trim().slice(0, MARK) : "");
const bag = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const langOf = (lang) => lang || (typeof document !== "undefined" && document.documentElement.lang) || "tr";
// all marks, those kept and those the new types and rooms get -> {marks, next, rooms, fresh: something new}
function allMarks(scene, lang) {
  const L = bag(scene.doc && scene.doc.lists), en = langOf(lang) === "en", out = { marks: {}, next: {}, rooms: {}, fresh: false };
  for (const [k, v] of Object.entries(bag(L.marks))) if (cleanMark(v)) out.marks[k] = cleanMark(v);
  for (const [k, v] of Object.entries(bag(L.next))) if (/^[A-Z]$/.test(k) && Number.isInteger(v) && v > 0) out.next[k] = v;
  const used = new Set(Object.values(out.marks));
  for (const [kind, letter] of [["door", en ? "D" : "K"], ["window", en ? "W" : "P"]]) { const types = typesOf(scene, kind), live = new Set(types.map(t => t.key)); for (const t of types) {
    if (out.marks[t.key]) continue;
    // (a window's sill was once counted from the slab: the mark kept so stays its own)
    if (t.old && out.marks[t.old] && !live.has(t.old)) { out.marks[t.key] = out.marks[t.old]; delete out.marks[t.old]; out.fresh = true; continue; }
    let n = out.next[letter] || 1; while (used.has(letter + n)) n++;
    used.add(out.marks[t.key] = letter + n); out.next[letter] = n + 1; out.fresh = true;
  } }
  const rooms = listed(scene, "room"), had = bag(L.rooms), taken = new Set(rooms.map(r => cleanMark(r.data && r.data.mark)).filter(Boolean));
  for (const g of byStorey(scene, rooms)) {
    const pre = prefixOf(scene, g.id, en), mine = (m) => m && m.startsWith(pre) && /^\d\d+$/.test(m.slice(pre.length)), fresh = [];
    for (const r of g.list) { const m = cleanMark(had[r.id]); if (mine(m) && !taken.has(m)) { out.rooms[r.id] = m; taken.add(m); } else if (!cleanMark(r.data && r.data.mark)) fresh.push(r); }
    let n = 1;
    for (const r of northWest(scene, fresh)) { while (taken.has(pre + String(n).padStart(2, "0"))) n++; const m = pre + String(n).padStart(2, "0"); out.rooms[r.id] = m; taken.add(m); out.fresh = true; }
  }
  return out;
}
// Z01 on the ground floor (G01 in English), 101 on the first, 201 on the second; B01 in the basement, 2B01 under
// it; 01 on no storey
function prefixOf(scene, id, en) {
  const sts = storeysOf(scene), i = sts.findIndex(s => s.id === id); if (i < 0) return "";
  let g = sts.findIndex(s => (s.elevation || 0) > -50); if (g < 0) g = sts.length;
  return i === g ? (en ? "G" : "Z") : i > g ? String(i - g) : (g - i > 1 ? String(g - i) : "") + "B";
}
const byStorey = (scene, list) => { const sts = [...storeysOf(scene).map(s => ({ id: s.id, name: s.name })), { id: "", name: "" }]; return sts.map(s => ({ ...s, list: list.filter(o => (storeyOf(scene, o)?.id || "") === s.id) })).filter(s => s.list.length); };
// from the north-west corner, row by row (rooms whose middles are within 1,5 m north to south make one row)
function northWest(scene, rooms) {
  const a = (scene.north || 0) * Math.PI / 180, n = [Math.sin(a), Math.cos(a)];
  const at = rooms.map(r => { const b = M.bounds(roomRings(r)[0].map(q => [...q, 0])), c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2]; return { r, y: c[0] * n[0] + c[1] * n[1], x: c[0] * n[1] - c[1] * n[0] }; }).sort((p, q) => q.y - p.y);
  const rows = []; for (const p of at) { const row = rows.at(-1); if (row && row[0].y - p.y < 150) row.push(p); else rows.push([p]); }
  return rows.flatMap(r => r.sort((p, q) => p.x - q.x).map(p => p.r));
}
export function marks(scene, lang) {
  const A = allMarks(scene, lang), out = new Map();
  for (const kind of ["door", "window"]) for (const o of listed(scene, kind)) out.set(o.id, A.marks[factsOf(scene, o).key]);
  for (const o of listed(scene, "room")) out.set(o.id, cleanMark(o.data && o.data.mark) || A.rooms[o.id]);
  return out;
}
function write(ed, A) { return ed.setDoc("lists", { ...bag(ed.scene.doc && ed.scene.doc.lists), marks: A.marks, next: A.next, rooms: A.rooms }); }
export function keepMarks(ed, lang) { const A = allMarks(ed.scene, lang); return A.fresh ? write(ed, A) : false; }
export function setMark(ed, key, text, lang) {
  const v = String(text || "").trim(), A = allMarks(ed.scene, lang);
  if (v.length > MARK) return "long";
  // empty: a number again, the lowest no type has
  if (!v) {
    const en = langOf(lang) === "en", letter = key.startsWith("door") ? (en ? "D" : "K") : en ? "W" : "P"; delete A.marks[key];
    let i = 1; const used = new Set(Object.values(A.marks)); while (used.has(letter + i)) i++;
    A.marks[key] = letter + i; A.next[letter] = Math.max(A.next[letter] || 1, i + 1); write(ed, A); return "";
  }
  const live = new Set(["door", "window"].flatMap(k => typesOf(ed.scene, k)).map(t => t.key));
  for (const [k, m] of Object.entries(A.marks)) if (k !== key && m.toLowerCase() === v.toLowerCase()) { if (live.has(k)) return "taken"; delete A.marks[k]; }
  A.marks[key] = v; write(ed, A);
  return "";
}
export function setRoomMark(ed, id, text, lang) {
  const v = String(text || "").trim(), now = marks(ed.scene, lang);
  if (v.length > MARK) return "long";
  if (v && listed(ed.scene, "room").some(r => r.id !== id && String(now.get(r.id)).toLowerCase() === v.toLowerCase())) return "taken";
  ed.setData([id], { mark: v || null });
  return "";
}

// ---------- the tables ----------
const withNames = (cols, list) => { const c = list.slice(); cols.forEach((k, i) => { c[k.key] = list[i]; }); return c; };
const row = (cols, texts, values, ids, more = {}) => ({ cells: withNames(cols, texts), values, ids, kind: "", storeyId: "", ...more });
export async function tables(scene, lang, { only } = {}) {
  const want = only == null ? ["rooms", "doors", "windows", "quantities"] : [].concat(only), l = langOf(lang) === "en" ? "en" : "tr", out = [];
  if (want.includes("rooms")) out.push(rooms(scene, l));
  if (want.includes("doors")) out.push(openings(scene, l, "door"));
  if (want.includes("windows")) out.push(openings(scene, l, "window"));
  if (want.includes("quantities")) out.push(await metraj(scene, l));
  return out;
}
const LAST = { boya: "paint", seramik: "ceramic", tas: "stone", yalitim: "etics" };
const seen = (list, w) => { const k = MT.listOf(list).at(-1); return k ? w[LAST[k] || "plaster"] : w.bare; };
function rooms(scene, lang) {
  const w = wordsOf(lang), nos = marks(scene, lang), t = roomTable(scene), of = new Map(t.rows.map(r => [r.id, r])), n = (x, d) => fmt(x, lang, d);
  const cols = [{ key: "no", title: w.no }, { key: "name", title: w.name }, { key: "storey", title: w.storey }, { key: "area", title: w.area, unit: "m²", align: "right", tip: w.tip_area }, { key: "per", title: w.per, unit: "m", align: "right", tip: w.tip_per },
    { key: "height", title: w.height, unit: "m", align: "right", tip: w.tip_height }, { key: "volume", title: w.volume, unit: "m³", align: "right", tip: w.tip_volume }, { key: "floor", title: w.floor }, { key: "wall", title: w.wall }, { key: "ceiling", title: w.ceiling }];
  const list = listed(scene, "room"), layers = scene.objects.filter(o => o.kind === "layer" && o.mesh.f.length && !isHidden(scene, o)), walls = scene.objects.filter(o => o.kind === "wall" && o.mesh.f.length && !isHidden(scene, o)), rows = [];
  const total = { area: 0, volume: 0 };
  for (const g of byStorey(scene, list)) {
    const sub = { area: 0, volume: 0 }, items = wallItems(scene, g.id, walls), name = g.name || w.none;
    for (const o of g.list.sort((a, b) => String(nos.get(a.id)).localeCompare(String(nos.get(b.id)), lang, { numeric: true }))) {
      const r = of.get(o.id), mine = (part) => layers.filter(x => x.parent === o.id && x.part === part), fl = mine("floor"), ce = mine("plaster");
      const ring = roomRings(o)[0] || [], per = ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
      const { height, volume } = r;
      // (what covers a sixth of the walls or more is named: a kitchen painted, with one tiled wall)
      const fin = roomFinishes(scene, o, items, isTiled(scene, o)), len = fin.reduce((s, x) => s + x[1], 0), wall = [...new Set(fin.filter(x => x[1] > len / 6).map(x => seen(x[0], w)))].join(", ") || "-";
      const a = r.area / 1e4, v = volume / 1e6, words = [fl.length ? w[floorKind(fl[0])] : "-", wall, ce.length ? w.plaster : "-"];
      sub.area += a; sub.volume += v;
      rows.push(row(cols, [nos.get(o.id), o.name, name, n(a), n(per / 100), n(height / 100), n(v), ...words], [nos.get(o.id), o.name, name, a, per / 100, height / 100, v, ...words], [o.id], { storeyId: g.id }));
    }
    total.area += sub.area; total.volume += sub.volume;
    const s = w.subtotal.replace("{s}", name);
    rows.push(row(cols, ["", s, "", n(sub.area), "", "", n(sub.volume), "", "", ""], ["", s, "", sub.area, "", "", sub.volume, "", "", ""], g.list.map(o => o.id), { kind: "sub", storeyId: g.id }));
  }
  const line = (f) => ["", w.total, "", f(total.area), "", "", f(total.volume), "", "", ""];
  return { id: "rooms", title: w.rooms, empty: w.rooms_0, cols, rows, sum: list.length ? withNames(cols, line(n)) : null, sumValues: line(x => x), notes: [] };
}
function openings(scene, lang, kind) {
  const w = wordsOf(lang), nos = allMarks(scene, lang).marks, types = typesOf(scene, kind), door = kind === "door", n = (x, d) => fmt(x, lang, d), roomsAt = door ? roomsBy(scene) : null;
  const sts = [...storeysOf(scene).map(s => ({ id: s.id, name: s.name })), ...(types.some(t => t.all.some(f => !f.storeyId)) ? [{ id: "", name: w.none }] : [])].filter(s => types.some(t => t.all.some(f => f.storeyId === s.id)));
  const cols = [{ key: "mark", title: w.mark }, { key: "draw", title: w.draw }, { key: "size", title: w.size, unit: "cm", align: "right", tip: w.tip_size },
    ...(door ? [{ key: "clear", title: w.clear, unit: "cm", align: "right", tip: w.tip_clear }, { key: "leaf", title: w.leaf }, { key: "left", title: w.left, align: "right", tip: w.tip_hand }, { key: "right", title: w.right, align: "right", tip: w.tip_hand }]
      : [{ key: "panes", title: w.panes, align: "right" }, { key: "sill", title: w.sill, unit: "cm", align: "right", tip: w.tip_sill }, { key: "head", title: w.head, unit: "m", align: "right", tip: w.tip_head }, { key: "area", title: lang === "en" ? "Area" : "Alan", unit: "m²", align: "right" }]),
    ...sts.map((s, i) => ({ key: "s" + i, title: s.name, align: "right", storeyId: s.id })), { key: "total", title: w.total, unit: w.pcs, align: "right" }, ...(door ? [{ key: "where", title: w.where }] : [{ key: "glass", title: w.glass, unit: "m²", align: "right", tip: w.tip_glass }])];
  const tot = { left: 0, right: 0, by: sts.map(() => 0), all: 0, glass: 0 };
  // K1, K2, K10: by letter, then by number
  types.sort((a, b) => nos[a.key].localeCompare(nos[b.key], lang, { numeric: true }));
  const rows = types.map(t => {
    const by = sts.map(s => t.all.filter(f => f.storeyId === s.id).length), ids = t.all.map(f => f.o.id), size = short(t.w, lang) + " × " + short(t.h, lang), more = { key: t.key, storeys: [...new Set(t.all.map(f => f.storeyId))] };
    by.forEach((x, i) => { tot.by[i] += x; }); tot.all += ids.length;
    if (door) {
      const left = t.all.filter(f => f.hinge === "left").length, right = ids.length - left, clear = Math.max(0, t.w - 2 * t.frame), hand = t.leaf === "single", where = [...new Set(t.all.map(f => whereOf(f, roomsAt, w)))].join("; ");
      if (hand) { tot.left += left; tot.right += right; }
      const v = [nos[t.key], "", size, clear, w[t.leaf], hand ? left : "", hand ? right : "", ...by, ids.length, where];
      return row(cols, v.map((x, i) => (i === 3 ? short(x, lang) : String(x))), v, ids, { ...more, draw: doorDrawing(t, right > left) });
    }
    const glass = ids.length * Math.max(0, t.w - 2 * t.frame - (t.panes - 1) * t.frame) * Math.max(0, t.h - 2 * t.frame) / 1e4, a = t.w * t.h / 1e4;
    tot.glass += glass;
    const lead = [nos[t.key], "", size, t.panes];
    return row(cols, [...lead.map(String), short(t.sill, lang), n(t.head / 100), n(a), ...by.map(String), String(ids.length), n(glass)], [...lead, t.sill, t.head / 100, a, ...by, ids.length, glass], ids, { ...more, draw: windowDrawing(t) });
  });
  const line = (f) => (door ? [w.total, "", "", "", "", tot.left, tot.right, ...tot.by, tot.all, ""] : [w.total, "", "", "", "", "", "", ...tot.by, tot.all, f(tot.glass)]);
  return { id: door ? "doors" : "windows", title: door ? w.doors : w.windows, empty: door ? w.doors_0 : w.windows_0, cols, rows, sum: rows.length ? withNames(cols, line(n).map(String)) : null, sumValues: line(x => x), notes: rows.length ? [door ? w.n_door : w.n_window] : [] };
}
// the rooms on the two sides of a door ("Salon / Giriş holü"; no room there: outside)
const roomsBy = (scene) => { const by = new Map(); for (const o of listed(scene, "room")) { const s = storeyOf(scene, o)?.id || ""; if (!by.has(s)) by.set(s, []); by.get(s).push({ o, rings: roomRings(o) }); } return by; };
function whereOf(f, by, w) {
  const Mw = matrixOf(f.o), d = (f.o.void ? f.o.void.depth : 20) / 2, list = by.get(f.storeyId) || [];
  // (a little way off first, then further: a wall thicker than its door's frame)
  const side = (s) => { for (const e of [15, 30, 50]) { const v = new Vector3(0, s * (d + e), 0).applyMatrix4(Mw), r = list.find(x => inRings([v.x, v.y], x.rings)); if (r) return r.o.name; } return w.outside; };
  return side(-1) + " / " + side(1);
}
// ---------- small elevations, as seen from the side the door opens away from ----------
const box = (x, y, w, h, more = "") => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="none" stroke="currentColor" stroke-width="2"${more}/>`;
const line = (pts, more = "") => `<polyline points="${pts.map(p => p.map(r1).join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-width="1.5"${more}/>`;
const r1 = (x) => Math.round(x * 10) / 10;
function doorDrawing({ w, h, frame: t, leaf }, right) {
  const dash = ` stroke-dasharray="7 5"`, x0 = t, x1 = w - t, y0 = t, mid = w / 2, out = [`<path d="M0 ${r1(h)}V0H${r1(w)}V${r1(h)}" fill="none" stroke="currentColor" stroke-width="3"/>`, `<path d="M-12 ${r1(h)}H${r1(w + 12)}" stroke="currentColor" stroke-width="2"/>`];
  // the dashed lines meet at the hinge side; a sliding leaf has an arrow the way it goes
  const swing = (a, b) => line([[b, y0], [a, (y0 + h) / 2], [b, h]], dash), handle = (x) => `<circle cx="${r1(x)}" cy="${r1(h - 100)}" r="3.5" fill="currentColor"/>`;
  if (leaf === "double") out.push(box(x0, y0, mid - x0, h - y0), box(mid, y0, x1 - mid, h - y0), swing(x0, mid), swing(x1, mid), handle(mid - 8), handle(mid + 8));
  else if (leaf === "sliding") { const s = right ? 1 : -1, y = (y0 + h) / 2, a = mid - s * w * 0.22, b = mid + s * w * 0.22; out.push(box(x0, y0, x1 - x0, h - y0), line([[a, y], [b, y]]), line([[b - s * 10, y - 7], [b, y], [b - s * 10, y + 7]])); }
  else out.push(box(x0, y0, x1 - x0, h - y0), right ? swing(x1, x0) : swing(x0, x1), handle(right ? x0 + 9 : x1 - 9));
  return { w, h, body: out.join("") };
}
function windowDrawing({ w, h, frame: t, panes }) {
  const out = [box(0, 0, w, h, ""), `<path d="M-6 ${r1(h + 4)}H${r1(w + 6)}" stroke="currentColor" stroke-width="4"/>`], each = (w - (panes + 1) * t) / panes;
  for (let i = 0; i < panes; i++) out.push(`<rect x="${r1(t + i * (each + t))}" y="${r1(t)}" width="${r1(each)}" height="${r1(h - 2 * t)}" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.5"/>`);
  return { w, h: h + 6, body: out.join("") };
}
async function metraj(scene, lang) {
  const w = wordsOf(lang), q = QW[lang], Q = await quantities(scene, lang), n = (x, u) => (u === q.pcs ? String(Math.round(x)) : fmt(x, lang, 2)), rows = [];
  const cols = [{ key: "item", title: w.item }, { key: "storey", title: w.storey }, { key: "qty", title: w.qty, align: "right" }, { key: "unit", title: w.unit }];
  for (const trade of [...new Set(Q.rows.map(r => r.trade))]) {
    const list = Q.rows.filter(r => r.trade === trade), name = q["t_" + trade];
    rows.push(row(cols, [name, "", "", ""], [name, "", "", ""], [], { kind: "group", trade }));
    for (const r of list) rows.push(row(cols, [r.name, r.storey, (r.approx ? "≈ " : "") + n(r.qty, r.unit), r.unit], [r.name, r.storey, r.qty, r.unit], r.ids, { storeyId: r.storeyId, trade, tradeName: name, unit: r.unit, rule: r.rule, approx: r.approx }));
    // rows of one unit added up, where that says something; not for one row alone
    if (ADDS_UP.has(trade)) for (const u of new Set(list.map(r => r.unit))) {
      const same = list.filter(r => r.unit === u); if (same.length < 2 || (trade === "roof" || trade === "railing" ? new Set(same.map(r => r.name)).size > 1 : false)) continue;
      const s = same.reduce((a, r) => a + r.qty, 0), t = w.subtotal.replace("{s}", name);
      rows.push(row(cols, [t, "", (same.some(r => r.approx) ? "≈ " : "") + n(s, u), u], [t, "", s, u], [...new Set(same.flatMap(r => r.ids))], { kind: "sub", trade, unit: u }));
    }
  }
  return { id: "quantities", title: w.quantities, empty: w.quantities_0, cols, rows, sum: null, notes: Q.rows.length ? [...Q.notes, w.n_how] : Q.notes.slice(1) };
}

// ---------- a table as text ----------
// sep ";" and a decimal comma in Turkish, "," and a point in English: what a spreadsheet of that language opens
// without asking. Rows only, and the last line; subtotals and headings are left out so that columns add up.
export function toText(t, lang, { sep = langOf(lang) === "en" ? "," : ";", storeyId = null, notes = false } = {}) {
  const w = wordsOf(lang), en = langOf(lang) === "en", q = t.id === "quantities", keep = t.cols.map((c, i) => i).filter(i => t.cols[i].key !== "draw");
  const cell = (x) => {
    if (typeof x === "number") { const s = String(Math.round(x * 1000) / 1000); return en ? s : s.replace(".", ","); }
    // (a name that starts like a formula stays a word in the spreadsheet)
    let s = String(x ?? ""); if (/^[=+@\t]/.test(s) || /^-[^\s]/.test(s)) s = "'" + s;
    s = s.replace(/[\t\r\n]+/g, " ");
    return sep !== "\t" && (s.includes(sep) || s.includes('"')) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const head = keep.map(i => t.cols[i].title + (t.cols[i].unit ? ` (${t.cols[i].unit})` : "")), body = t.rows.filter(r => !r.kind && (storeyId == null || (r.storeys ? r.storeys.includes(storeyId) : r.storeyId === storeyId)));
  const lines = [q ? [w.trade, ...head, w.rule] : head, ...body.map(r => { const v = keep.map(i => r.values[i]); return q ? [r.tradeName, ...v, (r.approx ? "≈ " : "") + r.rule] : v; })];
  if (t.sum && storeyId == null) lines.push(keep.map(i => t.sumValues[i]));
  // (what is missing and how it was measured goes along, under the table)
  if (notes && body.length && t.notes?.length) lines.push([], ...t.notes.map(x => [x]));
  return lines.map(l => l.map(cell).join(sep)).join("\r\n") + "\r\n";
}
export const toCSV = (t, lang, opt) => "\ufeff" + toText(t, lang, { ...opt, notes: true });
