// 3d.compu.tr: a building set up at once (storeys, grid, columns, plot) and the grid as a table (Aks sistemi).
// The first half is pure: numbers in, objects out (tests/setup.test.mjs). Lengths in cm.
import * as U from "../core/units.js";
import { storeyObj, columnObj, parcelObj, axisGuide, nextAxisName, AXIS_NAME } from "./make.js";
import { MAX_OBJECTS, newId } from "./scene.js";
import * as R from "./recipes.js";
import { SECTIONS, morph } from "./project.js";
import * as I from "./i18n-live.js";

export const css = true;
// it follows a change of the language in place: its two sections of the Proje panel are drawn again by project.js
// (draw(el, again)), the numbers typed and the focus kept (docs/live-language.md)
export const live = true;
export const WORDS = {
  tr: {
    t: "Yeni bina kur", intro: "Tek adımda kurulur, tek geri almayla kalkar. Sonra her şeyi tek tek değiştirebilirsiniz.", storeys: "Kat sayısı", height: "Kat yüksekliği", basement: "Bodrum kat", x: "Aks aralıkları, soldan sağa (1, 2, 3)", y: "Aks aralıkları, önden arkaya (A, B, C)", sp_tip: "Aralıkları ; ile ayırın: 5; 5 üç aks demektir.", size: "Bina, akstan aksa: {w} x {d} {u}",
    columns: "Kesişimlere kolon koy", cw: "Kolon eni", cd: "Kolon boyu", plot: "Parsel", pw: "Parsel eni", pd: "Parsel derinliği", front: "Ön çekme", side: "Yan çekme", rear: "Arka çekme", taks: "TAKS", kaks: "KAKS", hmax: "Hmax", empty: "sınır yok",
    b_plot: "Parsel ve imar", b_plot_n: "İmar durumundaki değerler: sonra Proje › İmar durumu'ndan da değişir.", noplot: "Parsel yok (atla)", adaparsel: "Ada · Parsel no", ada: "Ada", parsel: "Parsel no", optional: "isteğe bağlı", floors: "Kat adedi (en çok)", b_grid: "Kat ve akslar", slabs: "Her kata döşeme koy", slabs_n: "kütle ve TAKS/KAKS hemen görünür", slab: "Döşeme",
    go: "Kur", go_new: "Yeni projede kur", busy_note: "Bu projede çizim var: bina yeni bir projede kurulur, bu proje Projelerim listesinde durur.", done: "Bina kuruldu: {s} kat, {a} aks, {c} kolon. Zemin kat planındasınız.", sketch: "Aks, parsel ve bina krokisi",
    sum: "{w} x {d} {u}, bir katta {c} kolon", road: "yol", e_storeys: "Kat sayısı 1 ile 40 arasında olmalı.", e_height: "Kat yüksekliği 2 m ile 10 m arasında olmalı.", e_sp: "Aks aralıkları okunamadı: 5; 5 gibi, sıfırdan büyük sayılar yazın.", e_col: "Kolon ölçüleri 10 cm ile 200 cm arasında olmalı.", e_plot: "Parselin eni ve derinliği sıfırdan büyük olmalı.", e_set: "Çekme mesafeleri 0 ya da daha büyük olmalı.", e_lim: "TAKS 0 ile 1 arasında, KAKS, Hmax ve kat adedi sıfırdan büyük olmalı; sınır yoksa boş bırakın.", e_many: "Bu kadar kolon çok fazla: aks ya da kat sayısını azaltın.",
    w_out: "Bina çekme mesafelerine sığmıyor.", w_taks: "Aks dikdörtgeni TAKS sınırını aşıyor.", w_hmax: "Katların toplamı Hmax sınırını aşıyor.", w_floors: "Kat sayısı izin verilen kat adedini aşıyor.",
    ax: "Aks sistemi", ax_none: "Henüz aks yok. Aks aracıyla çizin, Yeni bina kur ile kurun ya da buradan ekleyin.", ax_x: "Soldan sağa", ax_y: "Önden arkaya", ax_skew: "Eğik akslar", skew: "eğik", ax_name: "Aks adı", ax_dist: "Öncekine uzaklık", ax_first: "ilk aks", add: "+ Aks", del: "Aksı sil", along: "Bina da aksla birlikte kaysın", along_done: "{a} aksı kaydı; üstündeki kolon, kiriş, temel, duvar ve döşemeler de. Geri al ile döner.", ax_note: "Bir aralık değişince o aks ve sonrakiler birlikte kayar.", dup: "Bu ad başka bir aksta var.", bad: "Uzaklık sıfırdan büyük bir sayı olmalı.", left: "{n} kolon eski aksta kaldı.", pick: "Seç",
  },
  en: {
    t: "Set up a building", intro: "Set up in one step, taken away with one undo. After that everything can be changed piece by piece.", storeys: "Storeys", height: "Storey height", basement: "Basement", x: "Grid spacings, left to right (1, 2, 3)", y: "Grid spacings, front to back (A, B, C)", sp_tip: "Separate the spacings with ; : 5; 5 makes three grid lines.", size: "The building, axis to axis: {w} x {d} {u}",
    columns: "Columns at the crossings", cw: "Column width", cd: "Column depth", plot: "Plot", pw: "Plot width", pd: "Plot depth", front: "Front setback", side: "Side setback", rear: "Rear setback", taks: "Site coverage", kaks: "Floor area ratio", hmax: "Maximum height", empty: "no limit",
    b_plot: "Plot and zoning", b_plot_n: "The values of the zoning certificate: they change later in Project › Zoning too.", noplot: "No plot (skip)", adaparsel: "Block · Plot no", ada: "Block (ada)", parsel: "Plot no", optional: "optional", floors: "Storeys (at most)", b_grid: "Storeys and grid", slabs: "A slab on every storey", slabs_n: "the mass, site coverage and floor area ratio show at once", slab: "Slab",
    go: "Set up", go_new: "Set up in a new project", busy_note: "This project has a drawing: the building is set up in a new project, this one stays in My projects.", done: "Building set up: {s} storeys, {a} grid lines, {c} columns. You are in the ground floor plan.", sketch: "Sketch of the grid, the plot and the building",
    sum: "{w} x {d} {u}, {c} columns on a storey", road: "road", e_storeys: "Between 1 and 40 storeys.", e_height: "A storey is between 2 m and 10 m high.", e_sp: "Cannot read the spacings: numbers above zero, like 5; 5.", e_col: "A column is between 10 cm and 200 cm wide.", e_plot: "The plot's width and depth must be above zero.", e_set: "Setbacks are 0 or more.", e_lim: "Site coverage is between 0 and 1; floor area ratio, maximum height and storeys above zero; leave them empty for no limit.", e_many: "Too many columns: fewer grid lines or storeys.",
    w_out: "The building does not fit inside the setbacks.", w_taks: "The grid's rectangle is over the site coverage limit.", w_hmax: "The storeys together are higher than the maximum height.", w_floors: "More storeys than the zoning allows.",
    ax: "Grid lines", ax_none: "No grid lines yet. Draw them with the Grid line tool, set up a building, or add them here.", ax_x: "Left to right", ax_y: "Front to back", ax_skew: "Skewed grid lines", skew: "skewed", ax_name: "Grid line's name", ax_dist: "Distance to the one before", ax_first: "first one", add: "+ Grid line", del: "Delete the grid line", along: "Move the building with the grid line", along_done: "Grid line {a} moved, with the columns, beams, footings, walls and slabs on it. Undo brings it back.", ax_note: "When a spacing changes, that grid line and those after it move together.", dup: "Another grid line has this name.", bad: "The distance must be a number above zero.", left: "{n} columns stayed on the old grid line.", pick: "Select",
  },
};

// ---------- the building ----------
// (the plot first and on: a permit begins with the zoning certificate; a slab on every storey: a mass to test it against)
export const START = { storeys: 2, height: 300, basement: false, x: [500, 500], y: [400, 400], columns: true, cw: 30, cd: 30, slabs: true, plot: true, pw: 2000, pd: 3000, front: 500, side: 300, rear: 300, taks: null, kaks: null, hmax: null, floors: null };
const SLAB_T = 15;
const r4 = (x) => Math.round(x * 1e4) / 1e4 || 0;
const OVER = 150;      // a grid line runs this far past the outer ones, to its bubble
const sums = (a) => a.reduce((l, d) => [...l, l.at(-1) + d], [0]);
const letters = (i) => (i >= 26 ? letters(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + i % 26);
// what is wrong with the numbers ("" when nothing is), and what is only worth telling
export function faults(s) {
  const n = (x, lo, hi = Infinity) => Number.isFinite(x) && x >= lo && x <= hi, sp = (a) => Array.isArray(a) && a.length > 0 && a.every(d => n(d, 1));
  if (!n(s.storeys, 1, 40) || s.storeys % 1) return "e_storeys";
  if (!n(s.height, 200, 1000)) return "e_height";
  if (!sp(s.x) || !sp(s.y)) return "e_sp";
  if (s.columns && !(n(s.cw, 10, 200) && n(s.cd, 10, 200))) return "e_col";
  if (s.columns && (s.x.length + 1) * (s.y.length + 1) * (s.storeys + (s.basement ? 1 : 0)) > MAX_OBJECTS * 0.6) return "e_many";
  if (!s.plot) return "";
  if (!n(s.pw, 1) || !n(s.pd, 1)) return "e_plot";
  if (![s.front, s.side, s.rear].every(d => n(d, 0))) return "e_set";
  return (s.taks == null || (s.taks > 0 && s.taks <= 1)) && (s.kaks == null || s.kaks > 0) && (s.hmax == null || s.hmax > 0) && (s.floors == null || (s.floors >= 1 && s.floors % 1 === 0)) ? "" : "e_lim";
}
export function warnings(s) {
  if (!s.plot) return [];
  const e = s.columns ? [s.cw, s.cd] : [0, 0], w = sums(s.x).at(-1) + e[0], d = sums(s.y).at(-1) + e[1], tight = 1e-6;
  return [w > s.pw - 2 * s.side + tight || d > s.pd - s.front - s.rear + tight ? "w_out" : "", s.taks != null && w * d > s.taks * s.pw * s.pd + tight ? "w_taks" : "", s.hmax != null && s.storeys * s.height > s.hmax + tight ? "w_hmax" : "", s.floors != null && s.storeys > s.floors ? "w_floors" : ""].filter(Boolean);
}
// the block and plot numbers typed in the form, written where Proje bilgileri keeps them -> the project's facts, or
// null when there is nothing to write
export const IDS = ["ada", "parsel"];
export function factsWith(s, project = {}) {
  if (!s.plot) return null;
  const p = { ...(project && typeof project === "object" ? project : {}) }; let changed = false;
  for (const k of IDS) { const v = String(s[k] ?? "").trim().slice(0, 40); if (v && p[k] !== v) { p[k] = v; changed = true; } }
  return changed ? p : null;
}
// the plot's corners: the building in the middle of what may be built on, the road along its front
export function plotOf(s) {
  const W = sums(s.x).at(-1), D = sums(s.y).at(-1), x0 = (W - s.pw) / 2, y0 = D / 2 - (s.front + s.pd - s.rear) / 2;
  return [[x0, y0], [x0 + s.pw, y0], [x0 + s.pw, y0 + s.pd], [x0, y0 + s.pd]];
}
// names: {ground, storey: "{n}. Kat", basement, column, parcel} -> {objects, guides, enter}. The first grid
// lines cross at the origin; the storeys stand on one another from level 0, the plot lies at level 0
export function setupObjects(s, names) {
  const X = sums(s.x), Y = sums(s.y), objects = [], guides = [], numbered = (base, n) => (n ? base + " " + (n + 1) : base);
  const levels = [...(s.basement ? [-1] : []), ...Array.from({ length: s.storeys }, (_, i) => i)];
  const storeys = levels.map(i => storeyObj({ name: i < 0 ? names.basement : i ? names.storey.replace("{n}", i) : names.ground, elevation: i * s.height, height: s.height }));
  objects.push(...storeys);
  if (s.columns) {
    let type, k = 0;
    for (const st of storeys) for (const y of Y) for (const x of X) { const c = columnObj({ name: numbered(names.column, k++), x, y, z: st.elevation, height: s.height, width: s.cw, depth: s.cd, parent: st.id, type }); type = c.type; objects.push(c); }
  }
  // a slab on every storey over the grid, out to the columns' faces, its top at the storey's level (twins of one type)
  if (s.slabs) {
    const ex = s.columns ? [s.cw / 2, s.cd / 2] : [0, 0], lo = [-ex[0], -ex[1]], hi = [X.at(-1) + ex[0], Y.at(-1) + ex[1]], c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    const outline = [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]].map(([x, y]) => [x - c[0], y - c[1]].map(r4)), recipe = { type: "slab", params: { outline, thickness: SLAB_T } }, mesh = R.make(recipe), type = newId("t");
    storeys.forEach((st, i) => objects.push({ id: newId(), name: numbered(names.slab || "Döşeme", i), kind: "slab", color: "#c9c4bb", pos: [c[0], c[1], st.elevation - SLAB_T].map(r4), rot: [0, 0, 0], mesh, type, parent: st.id, made: "", recipe: { type: "slab", params: { outline: outline.map(q => q.slice()), thickness: SLAB_T } } }));
  }
  X.forEach((x, i) => guides.push(axisGuide({ p: [x, -OVER], end: [x, Y.at(-1) + OVER], name: String(i + 1) })));
  Y.forEach((y, i) => guides.push(axisGuide({ p: [-OVER, y], end: [X.at(-1) + OVER, y], name: letters(i) })));
  if (s.plot) objects.push(parcelObj({ name: names.parcel, outline: plotOf(s), z: 0, params: { front: s.front, side: s.side, rear: s.rear, taks: s.taks ?? null, kaks: s.kaks ?? null, hmax: s.hmax ?? null, ...(s.floors != null ? { floors: s.floors } : {}), frontEdge: 0, assumed: s.typed ? null : true } }));
  return { objects, guides, enter: storeys.find(o => o.elevation === 0).id };
}

// ---------- the grid ----------
// a scene's named guides as rows: {x: across the page (each at its x), y: up the page, skew}; i: its place in guides
export function gridOf(guides) {
  const out = { x: [], y: [], skew: [] };
  (guides || []).forEach((g, i) => { if (!g.name) return; const k = Math.abs(g.d[0]) < 1e-4 ? "x" : Math.abs(g.d[1]) < 1e-4 ? "y" : "skew"; out[k].push({ i, name: g.name, at: g.p[k === "y" ? 1 : 0] }); });
  out.x.sort((a, b) => a.at - b.at); out.y.sort((a, b) => a.at - b.at);
  return out;
}
const copy = (g) => ({ ...g, p: [...g.p], d: [...g.d], ...(g.end ? { end: [...g.end] } : {}) });
// The lines of dir moved so that rows[k] stands dist after the one before it, with all that follow; the lines
// across them reach as far past the outer one as they did. -> {guides, moved: [{from, to}]}
export function respace(guides, dir, k, dist) {
  const rows = gridOf(guides)[dir], a = dir === "x" ? 0 : 1, by = dist - (rows[k].at - rows[k - 1].at), out = guides.map(copy), last = rows.at(-1).at;
  for (const r of rows.slice(k)) { out[r.i].p[a] += by; if (out[r.i].end) out[r.i].end[a] += by; }
  stretch(out, guides, dir, last, last + by);
  return { guides: out, moved: rows.slice(k).map(r => ({ from: r.at, to: r.at + by })) };
}
// the ends of the lines across, that ran past the outer line, moved with it
function stretch(out, guides, dir, was, now) {
  const a = dir === "x" ? 0 : 1;
  for (const r of gridOf(guides)[dir === "x" ? "y" : "x"]) for (const q of [out[r.i].p, out[r.i].end]) if (q && q[a] >= was - 1) q[a] += now - was;
}
// one more after the last, as far from it as that one is from the one before (5 m when it is alone)
export function addLine(guides, dir) {
  const g = gridOf(guides), rows = g[dir], other = g[dir === "x" ? "y" : "x"], a = dir === "x" ? 0 : 1, out = (guides || []).map(copy);
  const step = rows.length > 1 ? rows.at(-1).at - rows.at(-2).at : 500, at = rows.length ? rows.at(-1).at + (step || 500) : 0;
  let lo = other.length ? other[0].at - OVER : -OVER, hi = other.length ? other.at(-1).at + OVER : 1000 + OVER;
  const like = rows.length && guides[rows.at(-1).i]; if (like && like.end) { lo = Math.min(like.p[1 - a], like.end[1 - a]); hi = Math.max(like.p[1 - a], like.end[1 - a]); }
  const p = a ? [lo, at] : [at, lo], end = a ? [hi, at] : [at, hi];
  if (rows.length) stretch(out, guides, dir, rows.at(-1).at, at);
  return [...out, axisGuide({ p, end, name: nextAxisName(guides, p, end) })];
}
// the columns that stood on the lines that moved, and are on no line now
export function leftBehind(scene, dir, moved) {
  const a = dir === "x" ? 0 : 1, on = (v) => (o) => Math.abs(o.pos[a] - v) < 1, now = gridOf(scene.guides)[dir];
  return scene.objects.filter(o => o.kind === "column" && moved.some(m => Math.abs(m.from - m.to) > 0.01 && on(m.from)(o)) && !now.some(r => on(r.at)(o)));
}

export function mount(ctx) {
  const { ed, esc } = ctx, w = I.live(WORDS);
  // (the names of what it makes, in the language of the moment they are made: they are the reader's data after that)
  const names = () => { const S = ctx.s, tr = ctx.ui === "tr"; return { ground: S.storey_ground, storey: S.storey_n, basement: S.storey_basement, column: tr ? "Kolon" : "Column", parcel: tr ? "Parsel" : "Plot", slab: w.slab }; };
  const show = (cm) => U.show(cm, ed.unit, ctx.ui), drawn = () => ed.scene.objects.some(o => !(o.data && o.data.scale)) || (ed.scene.guides || []).length > 0;
  // ---------- Yeni bina kur ----------
  let form = null, spec = { ...START };
  const LEN = ["height", "cw", "cd", "pw", "pd", "front", "side", "rear", "hmax"], LISTS = ["x", "y"], OPEN = ["taks", "kaks", "hmax", "floors"];
  const text = (k) => { const v = spec[k]; return v == null ? "" : IDS.includes(k) ? String(v) : LISTS.includes(k) ? v.map(show).join("; ") : LEN.includes(k) ? show(v) : U.show(v, "cm", ctx.ui); };
  // (again: the language changed; what is being typed stays as typed, with the caret and the focus)
  function drawForm(el, again) {
    if (again && form === el && el.querySelector("[data-s]") && morph(el, formHtml(), { values: !faults(spec), skip: ".c3-set2-say, .c3-set2-size, .c3-set2-fig, .c3-set2-go" })) { refresh(); return; }
    form = el;
    el.innerHTML = formHtml();
    refresh();
  }
  function formHtml() {
    const f = (k, more = "") => `<label class="c3-row"><span>${esc(w[k])}${LEN.includes(k) || LISTS.includes(k) ? ` <small>${esc(ed.unit)}</small>` : ""}</span><input data-s="${k}" type="text" inputmode="${LISTS.includes(k) ? "text" : "decimal"}" autocomplete="off" value="${esc(text(k))}"${OPEN.includes(k) ? ` placeholder="${esc(w.empty)}"` : ""}${more}></label>`;
    const id = (k) => `<input data-s="${k}" type="text" autocomplete="off" maxlength="40" value="${esc(spec[k] || "")}" placeholder="${esc(w.optional)}" aria-label="${esc(w[k])}">`;
    const tick = (k, note) => `<label class="c3-check"><input data-s="${k}" type="checkbox"${(k === "noplot" ? !spec.plot : spec[k]) ? " checked" : ""}> ${esc(w[k])}${note ? ` <small class="c3-muted">${esc(note)}</small>` : ""}</label>`;
    // the plot and its zoning first (open: a permit begins there), then the storeys and the grid; the button stays in sight
    return `<p class="c3-muted">${esc(w.intro)}</p>
      <fieldset class="c3-set2-blk"><legend>${esc(w.b_plot)}</legend>${tick("noplot")}
        <div data-if="plot"><div class="c3-prj-two">${f("pw")}${f("pd")}</div><div class="c3-row c3-setup-ids"><span>${esc(w.adaparsel)}</span><div>${id("ada")}${id("parsel")}</div></div><div class="c3-set2-three">${f("front")}${f("side")}${f("rear")}${f("taks")}${f("kaks")}${f("hmax")}</div><div class="c3-prj-two">${f("floors")}</div><p class="c3-muted c3-set2-note">${esc(w.b_plot_n)}</p></div></fieldset>
      <fieldset class="c3-set2-blk"><legend>${esc(w.b_grid)}</legend>
        <div class="c3-prj-two">${f("storeys")}${f("height")}</div>${tick("basement")}
        ${f("x", ` data-tipraw="${esc(w.sp_tip)}"`)}${f("y", ` data-tipraw="${esc(w.sp_tip)}"`)}<p class="c3-muted c3-set2-size" aria-live="polite"></p>
        ${tick("columns")}<div class="c3-prj-two" data-if="columns">${f("cw")}${f("cd")}</div>${tick("slabs", w.slabs_n)}
        <figure class="c3-set2-fig"></figure></fieldset>
      <div class="c3-set2-foot"><p class="c3-set2-say" role="status"></p><button type="button" class="c3-set2-go" data-set2="go"></button></div>`;
  }
  function refresh() {
    const bad = faults(spec), told = bad ? [bad] : warnings(spec), busy = drawn();
    for (const x of form.querySelectorAll("[data-if]")) x.hidden = !spec[x.dataset.if];
    const say = form.querySelector(".c3-set2-say"), go = form.querySelector('[data-set2="go"]');
    say.innerHTML = told.map(k => `<span class="c3-bad">${esc(w[k])}</span>`).join(" ") + (busy ? `<span class="c3-muted">${esc(w.busy_note)}</span>` : "");
    go.textContent = busy ? w.go_new : w.go; go.disabled = !!bad;
    const size = form.querySelector(".c3-set2-size"); size.textContent = bad ? "" : w.size.replace("{w}", show(sums(spec.x).at(-1))).replace("{d}", show(sums(spec.y).at(-1))).replace("{u}", ed.unit);
    if (!bad) form.querySelector("figure").innerHTML = sketch(spec, w, esc) + `<figcaption>${esc(w.sum.replace("{w}", show(sums(spec.x).at(-1))).replace("{d}", show(sums(spec.y).at(-1))).replace("{u}", ed.unit).replace("{c}", spec.columns ? (spec.x.length + 1) * (spec.y.length + 1) : 0))}</figcaption>`;
  }
  function read(i) {
    const k = i.dataset.s, v = i.value.trim();
    if (["front", "side", "rear"].includes(k)) spec.typed = true;
    if (k === "noplot") spec.plot = !i.checked;
    else if (IDS.includes(k)) spec[k] = v;
    else if (i.type === "checkbox") spec[k] = i.checked;
    else if (OPEN.includes(k) && !v) spec[k] = null;
    // (NaN: typed, but no number; faults() says it)
    else spec[k] = LISTS.includes(k) ? U.parseLengths(v, ed.unit) || [NaN] : (v ? (LEN.includes(k) ? U.parseLength(v, ed.unit) : U.parseNumber(v)) : null) ?? NaN;
    refresh();
  }
  async function build() {
    if (faults(spec)) return;
    // (never over a drawing: a project of its own then)
    if (drawn() && !await ctx.project.create()) return;
    // (the setbacks seen in the form and accepted with Kur are the reader's: the checks do not call them general values)
    const { objects, guides, enter } = setupObjects({ ...spec, typed: true }, names());
    // (the block and plot numbers go to Proje bilgileri, in the same undo step)
    ed.oneStep(() => { ed.addObjects(objects, { guides, enter }); const p = factsWith(spec, ed.scene.doc?.project); if (p) ed.setDoc("project", p); });
    // the panel goes: the plan is what comes next (the grid is in Proje › Aks sistemi); the building is framed in the
    // view the panel leaves (on a phone the panel took half the height: framed under it, the plan came out tiny)
    form.closest("details").open = false; ctx.dock.close();
    ed.setView("plan");
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); ed.resize?.();
    if (ed.frameNext) ed.frameNext(); else ed.frameAll();
    ctx.toast(w.done.replace("{s}", spec.storeys + (spec.basement ? 1 : 0)).replace("{a}", guides.length).replace("{c}", objects.filter(o => o.kind === "column").length));
    ed.canvas.focus({ preventScroll: true });
  }
  SECTIONS.push({
    id: "setup", get title() { return w.t; }, order: 10, mount(el) {
      el.classList.add("c3-set2");
      el.addEventListener("input", (e) => { if (e.target.dataset.s) read(e.target); });
      el.addEventListener("change", (e) => { const k = e.target.dataset.s; if (k && e.target.type !== "checkbox" && !faults(spec)) e.target.value = text(k); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input:not([type=checkbox])")) {
        e.preventDefault();
        // (Enter goes on to the next field; past the last one to the button, which builds)
        const list = [...el.querySelectorAll("input:not([type=checkbox]), [data-set2=go]")].filter(x => x.offsetParent), to = list[list.indexOf(e.target) + 1]; to?.focus(); to?.select?.();
      } });
      el.addEventListener("click", (e) => { if (e.target.closest('[data-set2="go"]')) build(); });
    }, draw: drawForm,
  });
  ctx.commands.push({ id: "project.setup", get title() { return w.t; }, get group() { return ctx.ui === "tr" ? "Proje" : "Project"; }, when: () => !ctx.lesson, run: () => ctx.openProject?.("setup") });

  // ---------- Aks sistemi: in the panel, and in the properties when nothing is selected ----------
  // along: the building goes with the grid line (else only the line moves, and what stood on it is counted)
  let along = true, left = { ids: [], dir: "x" }, axBox = null;
  // (an undo, or the columns moved after it: nothing is left behind any more)
  const behind = () => { const a = left.dir === "x" ? 0 : 1, on = gridOf(ed.scene.guides)[left.dir]; return left.ids.filter(id => { const o = ed.scene.objects.find(x => x.id === id); return o && !on.some(r => Math.abs(r.at - o.pos[a]) < 1); }); };
  function gridHtml() {
    const g = gridOf(ed.scene.guides), del = (r) => `<button type="button" class="c3-mini" data-x="del" data-i="${r.i}" aria-label="${esc(w.del + " " + r.name)}" data-tipraw="${esc(w.del)}">✕</button>`;
    const nameIn = (r) => `<input data-x="name" data-i="${r.i}" maxlength="${AXIS_NAME}" value="${esc(r.name)}" aria-label="${esc(w.ax_name)}" class="c3-set2-n">`;
    const group = (dir) => `<div class="c3-set2-ax"><h4>${esc(w["ax_" + dir])}</h4>${g[dir].map((r, k) => `<div>${nameIn(r)}${k ? `<label><input data-x="dist" data-dir="${dir}" data-k="${k}" type="text" inputmode="decimal" value="${show(r.at - g[dir][k - 1].at)}" aria-label="${esc(w.ax_dist + ", " + r.name)}"><small>${esc(ed.unit)}</small></label>` : `<small>${esc(w.ax_first)}</small>`}${del(r)}</div>`).join("")}<button type="button" class="c3-mini" data-x="add" data-dir="${dir}">${esc(w.add)}</button></div>`;
    const cols = behind(), any = g.x.length + g.y.length + g.skew.length;
    return `${any ? "" : `<p class="c3-muted">${esc(w.ax_none)}</p>`}${cols.length ? `<p class="c3-set2-left" role="status">${esc(w.left.replace("{n}", cols.length))} <button type="button" class="c3-mini" data-x="pick">${esc(w.pick)}</button></p>` : ""}
      <div class="c3-set2-grid">${group("x")}${group("y")}</div>${g.skew.length ? `<div class="c3-set2-ax"><h4>${esc(w.ax_skew)}</h4>${g.skew.map(r => `<div>${nameIn(r)}<small>${esc(w.skew)}</small>${del(r)}</div>`).join("")}</div>` : ""}${any ? `<label class="c3-check"><input data-x="along" type="checkbox"${along ? " checked" : ""}> ${esc(w.along)}</label><p class="c3-muted">${esc(w.ax_note)}</p>` : ""}`;
  }
  function gridChange(i) {
    const gs = ed.scene.guides || [];
    if (i.dataset.x === "along") along = i.checked;
    else if (i.dataset.x === "name") {
      const g = gs[i.dataset.i], v = i.value.trim().slice(0, AXIS_NAME); if (!g || !v || v === g.name) { i.value = g ? g.name : ""; return; }
      if (gs.some(x => x !== g && x.name === v)) { ctx.toast(w.dup, true); i.value = g.name; return; }
      ed.setGuides(gs.map(x => (x === g ? { ...x, name: v } : x)));
    } else if (i.dataset.x === "dist") {
      const v = U.parseLength(i.value, ed.unit), dir = i.dataset.dir, k = Number(i.dataset.k), rows = gridOf(gs)[dir], old = rows[k].at - rows[k - 1].at;
      if (v == null || !(v > 0)) { ctx.toast(w.bad, true); i.value = show(old); return; }
      if (Math.abs(v - old) < 0.005) { i.value = show(old); return; }
      const r = respace(gs, dir, k, v);
      const lo = rows[k - 1].at, n = along ? ed.setBay(r.guides, { dir, lo, hi: rows[k].at, by: v - old }).moved.length : (ed.setGuides(r.guides), 0);
      left = { dir, ids: leftBehind(ed.scene, dir, r.moved).map(o => o.id) };
      if (n) ctx.toast(w.along_done.replace("{a}", rows.slice(k).map(x => x.name).join(", ")));
      if (left.ids.length) ctx.toast(w.left.replace("{n}", left.ids.length));
    }
  }
  function gridClick(b) {
    const k = b.dataset.x, gs = ed.scene.guides || [];
    if (k === "add") ed.setGuides(addLine(gs, b.dataset.dir));
    if (k === "del") ed.setGuides(gs.filter((_, i) => i !== Number(b.dataset.i)));
    if (k === "pick") { const ids = behind(); if (ed.inside) ed.enter(""); ed.select(ids); }
  }
  // drawn again with the focus on the same field: a change here, and an undo, come back through the scene
  // (again: the language changed: a field being typed keeps what is typed in it)
  function drawGrid(el, again) {
    axBox = el; const a = document.activeElement, had = el.contains(a) && a.dataset.x && `[data-x="${a.dataset.x}"]` + ["i", "k", "dir"].filter(k => a.dataset[k] != null).map(k => `[data-${k}="${a.dataset[k]}"]`).join("");
    const html = gridHtml(); if (el._was === html) return;
    // (a field with the focus is not taken away: that would commit it)
    if (again && had && morph(el, html)) { el._was = html; return; }
    el._was = html; el.innerHTML = html; if (had) el.querySelector(had)?.focus({ preventScroll: true });
  }
  SECTIONS.push({
    id: "axes", get title() { return w.ax; }, order: 30, open: true, mount(el) {
      el.classList.add("c3-set2");
      el.addEventListener("change", (e) => { if (e.target.dataset.x) { gridChange(e.target); el._was = ""; drawGrid(el); } });
      el.addEventListener("click", (e) => { const b = e.target.closest("button[data-x]"); if (b) gridClick(b); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); e.target.dispatchEvent(new Event("change", { bubbles: true })); } });
    }, draw: drawGrid,
  });
  const inPanel = () => ctx.dock.current === "project" && axBox && axBox.closest("details").open;
  ctx.sections.push({
    when: (o) => o === null && !ctx.lesson && gridOf(ed.scene.guides).x.length + gridOf(ed.scene.guides).y.length + gridOf(ed.scene.guides).skew.length > 0 && !inPanel(),
    html: () => `<h3 class="c3-sub">${esc(w.ax)}</h3><div class="c3-set2">${gridHtml()}</div>`, change: (o, i) => gridChange(i), click: (o, b) => { if (b.matches("button")) gridClick(b); },
  });
  ctx.dock.on(() => ctx.drawProps(true));
  let wait = 0;
  ed.on("change", () => { clearTimeout(wait); wait = setTimeout(() => { if (inPanel()) drawGrid(axBox); if (form && ctx.dock.current === "project" && form.closest("details").open) refresh(); }, 60); });
  ed.on("load", () => { left = { ids: [], dir: "x" }; });
  ed.on("unit", () => { if (inPanel()) drawGrid(axBox); if (form && !form.contains(document.activeElement)) drawForm(form); });
}

// the set-up in plan: the plot with its setbacks and the road, the grid with its bubbles, the columns
function sketch(s, w, esc) {
  const X = sums(s.x), Y = sums(s.y), W = X.at(-1), D = Y.at(-1), P = s.plot ? plotOf(s) : null, m = Math.max(W, D) * 0.14 + 60;
  const lo = [Math.min(-m, P ? P[0][0] : 0), Math.min(-m, P ? P[0][1] : 0)], hi = [Math.max(W + m, P ? P[2][0] : 0), Math.max(D + m, P ? P[2][1] : 0)];
  const k = Math.min(270 / (hi[0] - lo[0]), 190 / (hi[1] - lo[1])), r = 8, x = (v) => (150 + (v - (lo[0] + hi[0]) / 2) * k).toFixed(1), y = (v) => (112 - (v - (lo[1] + hi[1]) / 2) * k).toFixed(1);
  const rect = (a, b, c) => `<rect x="${x(a[0])}" y="${y(b[1])}" width="${((b[0] - a[0]) * k).toFixed(1)}" height="${((b[1] - a[1]) * k).toFixed(1)}" class="${c}"/>`;
  const step = (l) => Math.max(1, Math.ceil(l.length / 14)), bub = (cx, cy, t) => `<circle cx="${cx}" cy="${cy}" r="${r}"/><text x="${cx}" y="${Number(cy) + 3.2}">${esc(t)}</text>`, off = m - 20;
  const fits = P && s.pw > 2 * s.side && s.pd > s.front + s.rear;
  return `<svg viewBox="0 0 300 224" role="img" aria-label="${esc(w.sketch)}">${P ? rect(P[0], P[2], "plot") + (fits ? rect([P[0][0] + s.side, P[0][1] + s.front], [P[2][0] - s.side, P[2][1] - s.rear], "in") : "") + `<text x="150" y="${Number(y(P[0][1])) + 9}" class="road">${esc(w.road)}</text>` : ""}${rect([0, 0], [W, D], "bld")}
    ${X.map((v, i) => `<line x1="${x(v)}" x2="${x(v)}" y1="${y(-off / 2)}" y2="${y(D + off)}"/>` + (i % step(X) ? "" : bub(x(v), y(D + off), String(i + 1)))).join("")}${Y.map((v, i) => `<line y1="${y(v)}" y2="${y(v)}" x1="${x(-off)}" x2="${x(W + off / 2)}"/>` + (i % step(Y) ? "" : bub(x(-off), y(v), letters(i)))).join("")}
    ${s.columns ? X.flatMap(a => Y.map(b => { const cw = Math.max(3, s.cw * k), cd = Math.max(3, s.cd * k); return `<rect x="${(x(a) - cw / 2).toFixed(1)}" y="${(y(b) - cd / 2).toFixed(1)}" width="${cw.toFixed(1)}" height="${cd.toFixed(1)}" class="col"/>`; })).join("") : ""}</svg>`;
}
