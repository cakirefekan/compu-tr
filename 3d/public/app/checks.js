// 3d.compu.tr: a task's checks. One rule a line, as a page writes them in <pre data-check>:
//   height(Kutu) = 2          width / depth / height: the object's size along x / y / z
//   size(Kutu) = 2 x 2 x 1     all three at once
//   position(Kutu) = 3, 0, 0   where the object stands (its origin)
//   rotation(Kutu) = 0, 0, 45  degrees
//   faces(Kutu) = 6            flat faces
//   volume(Kutu) = 7.5 ± 0.1   cubic units (cm³)
//   closed(Kutu) = yes         a closed solid (it can be printed, booleans take it)
//   made(Kutu) = difference    the last boolean that made it: union | difference
//   count = 1                  objects in the scene
//   selected = Kutu            the selected objects (names, comma between them)
//   view = top                 the view now: top | front | right | perspective
//   views = top, front, right  views the reader has been to
//   exported = stl             files downloaded: stl | glb
//   twins(Kolon) = 4           objects of the same type as this one, itself included (instances: the old name)
//   count(Pencere) = 2         things of a kind (Duvar, Pencere, Kapı, Boşluk, Mobilya, ... or in English);
//   count(Pencere, kat = "1. Kat") = 2, count(Pencere, bağlı = "Kuzey Duvar") = 1   on a storey, in a host
//   an object by kind and name: height(Duvar "Kuzey Duvar") = 2.8
//   length(Duvar "Kuzey Duvar") = 5, thickness(Duvar) = 0.2, area(Mahal "Salon") >= 12, sill(Pencere) = 0.9
//                              a sized thing's own sizes (else measured: length the longer side, thickness the thinner)
//   items(window) = 2          library items of a type (window, door, table, chair, sofa, bed,
//                              wardrobe, shelf, counter, stairs, plant; or pencere, kapı, masa, ...)
// Lengths and volumes are in the scene's unit ("unit" in its JSON: m, cm or mm; cm by default).
// Operators: = (within the tolerance), >=, <=, >, <. Tolerance: "± 0.05" (or "+- 0.05") at the end;
// by default 0.01 (for volume 1% of the value). An object's name with spaces: height("Telefon standı").
// "*" for the object: all of them together (size, volume, faces add up).
// Areas and imar (areas.js; the parcel's limits come from the parcel, "parsel" as the value reads them):
//   netarea(Mahal "Salon") >= 12      a room's net area (net_alan; area(Mahal ...) is the same)
//   brut(kat = "1. Kat") = 120        a storey's gross area (brüt, gross(storey = ...)); brut() all storeys
//   taban() = 80                      the ground storey's footprint (footprint)
//   taks() <= 0,40                    footprint / parcel area (coverage)
//   kaks() <= 1,2                     gross area above ground / parcel area (emsal, far)
//   hmax() <= 9,5                     the building's highest point over the parcel (bina_yuksekligi, building_height)
//   cekme() = evet                    the building inside the setbacks (cekme_mesafesi, setbacks)
//   taks() <= parsel                  within the parcel's own limit; taks(Parsel "Ada 12") for one of two parcels
//                                     (no limit entered: it passes, "(parselde sınır yok)"; limit() below says whether one was)
// The limits typed into the parcel's panel (its recipe.params, as entered; sinir / sınır the same):
//   limit(taks) = 0,20                TAKS (coverage); limit(kaks) = 0,30 KAKS (emsal, far)
//   limit(hmax) = 9,5                 Hmax (height, yukseklik), a length in the lesson's unit
//   limit(front) = 5                  the setbacks: front (on, ön), side (yan), rear (arka); kot (level) as well
//   limit(taks, Parsel "Ada 12") = 0,20   one of two parcels (none named: the first)
//                                     A limit not entered fails ("girilmedi"); so does a setback that is still the
//                                     general value a new parcel starts with. The parcel keeps one mark for its three
//                                     setbacks: once any of them is typed (or the general values confirmed), all three
//                                     count as entered, so limit(side) = 3 passes on the general 3 m as well.
//                                     Default tolerance: 0.005 for taks / kaks, 0.01 for lengths.
// The section plane (the Section tool; the section bar), as the bar shows it:
//   section = y                       its direction: x | y | plan (a level cut: z, h, yatay) | oblique (eğik: any
//                                     other) | none (yok: no section); kesit the same
//   section(y) = 1 ± 0.05             where it cuts: the coordinate the bar shows (x = ..., y = ...), in the lesson's
//                                     unit; section(plan) = 1,2 a level cut's height over the floor of the storey it
//                                     cuts through (the bar's h when the reader is in that storey; with no storeys,
//                                     over z = 0), wherever the reader is; section() = 1 whichever direction it has.
//                                     Fails with no section, or one in another direction. Default tolerance 0.01;
//                                     the edge itself passes (1,05 against 1 ± 0,05).
//                                     The Plan view's own cut is not the reader's: while it is open, the cut kept
//                                     behind it is read (none: no section).
// A single number may be written with a decimal comma: 0,40; a tolerance too: ± 0,05.
import * as M from "../core/mesh.js";
import { worldPoints, worldMesh, pointsOf, withAll, storeyOf, ancestors } from "./scene.js";
import { kindByName, KINDS } from "./kinds.js";
import * as R from "./recipes.js";
import { UNITS, unitOf } from "../core/units.js";
import * as A from "./areas.js";

const RULE = /^\s*([a-zçğıöşü_]+)\s*(?:\(\s*(?:"([^"]+)"|'([^']+)'|([^)]*?))\s*\))?\s*(>=|<=|=|>|<|≈|≥|≤)\s*(.+?)\s*(?:(?:±|\+-|\+\/-)\s*([\d.,]+))?\s*$/i;

export function parseRules(text) {
  const out = [];
  for (const raw of String(text || "").split(/\r?\n|;/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    const m = RULE.exec(line);
    if (!m) { out.push({ line, bad: true }); continue; }
    const op = { "≈": "=", "≥": ">=", "≤": "<=" }[m[5]] || m[5];
    out.push({ line, fn: canon(m[1]), arg: (m[2] || m[3] || m[4] || "").trim(), op, want: m[6].trim(), tol: m[7] != null ? dec(m[7]) : null });
  }
  return out;
}

// a rule's name in Turkish or English, with or without Turkish letters -> the one it is
const ASCII = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const ALIAS = { coverage: "taks", emsal: "kaks", far: "kaks", bina_yuksekligi: "hmax", building_height: "hmax",
  cekme_mesafesi: "cekme", setbacks: "cekme", setback: "cekme", net_area: "netarea", netalan: "netarea", net_alan: "netarea",
  brut_alan: "brut", gross: "brut", gross_area: "brut", taban_alani: "taban", footprint: "taban",
  kesit: "section", sinir: "limit" };
const ascii = (name) => String(name).toLocaleLowerCase("tr").replace(/[çğıöşü]/g, c => ASCII[c]).replace(/i̇/g, "i");
function canon(name) {
  const n = ascii(name);
  return ALIAS[n] || n;
}
// limit(...): the parcel's params, by any of their names
const LIMIT = { taks: "taks", coverage: "taks", kaks: "kaks", emsal: "kaks", far: "kaks", hmax: "hmax", height: "hmax", yukseklik: "hmax",
  bina_yuksekligi: "hmax", building_height: "hmax", front: "front", on: "front", side: "side", yan: "side", rear: "rear", arka: "rear", kot: "kot", level: "kot" };
// section = ...: a direction's names -> x | y | plan | oblique | none
const SECTION = { x: "x", y: "y", z: "plan", h: "plan", plan: "plan", level: "plan", yatay: "plan", oblique: "oblique", egik: "oblique", other: "oblique",
  none: "none", yok: "none", no: "none" };
// the rules that need the geometry engine (unions of footprints)
const ENGINE = new Set(["brut", "taban", "taks", "kaks", "cekme", "hmax"]);
// before the first evaluate of rules about areas: load the engine (evaluate itself cannot wait)
export async function prepare(rules) {
  if ((rules || []).some(r => ENGINE.has(r.fn))) await A.ready();
}
// a number, a decimal comma allowed ("0,40")
const dec = (s) => Number(String(s).trim().replace(/^([+-]?\d*),(\d+)$/, "$1.$2"));

const T = {
  tr: { height: "Yükseklik", width: "Genişlik", depth: "Derinlik", size: "Boyut", position: "Konum", rotation: "Dönme", faces: "Yüz sayısı",
    volume: "Hacim", closed: "Kapalı gövde", made: "Boolean", count: "Nesne sayısı", selected: "Seçili", view: "Görünüm", views: "Gezilen görünümler",
    length: "Uzunluk", thickness: "Kalınlık", area: "Alan", sill: "Denizlik yüksekliği",
    exported: "İndirilen dosya", instances: "Eş sayısı", twins: "Eş sayısı", items: "Kütüphane öğesi", want: "beklenen", none: "yok", missing: "\"{n}\" adlı nesne yok", bad: "Kural okunamadı: {l}", yes: "evet", no: "hayır",
    top: "üst", front: "ön", right: "yan", perspective: "perspektif", union: "birleştirme", difference: "çıkarma", custom: "serbest",
    netarea: "Net alan", brut: "Brüt alan", taban: "Taban alanı", taks: "TAKS", kaks: "KAKS", hmax: "Bina yüksekliği (Hmax)", cekme: "Çekme mesafeleri",
    noparcel: "Parsel yok", nolimit: "parselde sınır yok", loading: "alan hesabı yükleniyor, yeniden dene",
    section: "Kesit", sec_x: "x", sec_y: "y", sec_plan: "plan (yatay kesit)", sec_oblique: "eğik", sec_none: "yok",
    nosection: "kesit yok", sec_other: "kesit {a} yönünde", limit: "Parsel sınırı",
    lim_taks: "TAKS sınırı", lim_kaks: "KAKS sınırı", lim_hmax: "Hmax sınırı", lim_front: "Ön bahçe çekmesi", lim_side: "Yan bahçe çekmesi", lim_rear: "Arka bahçe çekmesi", lim_kot: "Kot",
    notentered: "girilmedi", general: "genel değer {v}" },
  en: { height: "Height", width: "Width", depth: "Depth", size: "Size", position: "Position", rotation: "Rotation", faces: "Faces",
    volume: "Volume", closed: "Closed solid", made: "Boolean", count: "Objects", selected: "Selected", view: "View", views: "Views visited",
    length: "Length", thickness: "Thickness", area: "Area", sill: "Sill height",
    exported: "Downloaded file", instances: "Twins", twins: "Twins", items: "Library items", want: "expected", none: "none", missing: "There is no object named \"{n}\"", bad: "Cannot read the rule: {l}", yes: "yes", no: "no",
    top: "top", front: "front", right: "side", perspective: "perspective", union: "union", difference: "difference", custom: "free",
    netarea: "Net area", brut: "Gross area", taban: "Footprint", taks: "Site coverage", kaks: "Floor area ratio", hmax: "Maximum height", cekme: "Setbacks",
    noparcel: "There is no parcel", nolimit: "the parcel sets no limit", loading: "areas are loading, check again",
    section: "Section", sec_x: "x", sec_y: "y", sec_plan: "plan (level cut)", sec_oblique: "oblique", sec_none: "none",
    nosection: "there is no section", sec_other: "the section runs along {a}", limit: "Parcel limit",
    lim_taks: "Site coverage limit", lim_kaks: "Floor area ratio limit", lim_hmax: "Maximum height limit", lim_front: "Front setback", lim_side: "Side setback", lim_rear: "Rear setback", lim_kot: "Level (kot)",
    notentered: "not entered", general: "the general value {v}" },
};

let fmt = (x) => (Math.round(x * 1000) / 1000).toString();
const nums = (s) => String(s).split(/\s*[x×,]\s*|\s+/).filter(Boolean).map(Number);
const words = (s) => String(s).toLowerCase().split(/\s*,\s*|\s+/).filter(Boolean);

// state: {scene, unit?, selected: [names], view, views: Set, exported: Set}; -> {ok, results: [{ok, text}]}
export function evaluate(rules, state, ui = "tr") {
  const t = T[ui] || T.tr, results = [];
  fmt = (x) => { const s = (Math.round(x * 1000) / 1000).toString(); return ui === "tr" ? s.replace(".", ",") : s; };
  t.sep = ui === "tr" ? "; " : ", ";
  // the lesson's unit: its numbers stay right when the reader shows the scene in another unit
  t.unit = unitOf(state.unit || state.scene.unit); t.k = UNITS[t.unit];
  t.cache = new Map();
  for (const r of rules) {
    if (r.bad) { results.push({ ok: false, text: t.bad.replace("{l}", r.line) }); continue; }
    let res;
    try { res = one(r, state, t); } catch (e) { res = { ok: false, text: e.message }; }
    results.push(res);
  }
  return { ok: results.length > 0 && results.every(x => x.ok), results };
}

// the things of the scene a rule talks about: not the parts of something, not storeys
const things = (scene) => scene.objects.filter(o => {
  if (o.kind === "storey" || o.kind === "building") return false;
  const p = scene.objects.find(x => x.id === o.parent);
  return !p || p.kind === "storey" || p.kind === "building";
});
function objectsFor(arg, scene, t) {
  if (!arg || arg === "*") return things(scene);
  // Kind "Name"
  const kn = /^(\S+)\s+["'](.+)["']$/.exec(arg);
  if (kn && kindByName(kn[1])) {
    const k = kindByName(kn[1]), o = scene.objects.filter(x => x.kind === k && x.name.toLocaleLowerCase("tr") === kn[2].toLocaleLowerCase("tr"));
    if (!o.length) throw new Error(t.missing.replace("{n}", kn[2]));
    return o;
  }
  const o = scene.objects.filter(x => x.name === arg);
  if (!o.length) {
    const lower = scene.objects.filter(x => x.name.toLocaleLowerCase("tr") === arg.toLocaleLowerCase("tr"));
    if (lower.length) return lower;
    // a kind's name alone: every thing of that kind (height(Duvar) = 2.8: all walls)
    const k = kindByName(arg), ofKind = k ? scene.objects.filter(x => x.kind === k) : [];
    if (ofKind.length) return ofKind;
    throw new Error(t.missing.replace("{n}", arg));
  }
  return o;
}
// (a hair over the tolerance: 1,05 against 1 ± 0,05 is on the edge, not 0.050000000000000044 past it)
function compare(got, want, op, tol) {
  tol += 1e-9;
  if (op === ">=") return got >= want - tol;
  if (op === "<=") return got <= want + tol;
  if (op === ">") return got > want;
  if (op === "<") return got < want;
  return Math.abs(got - want) <= tol;
}
function one(r, state, t) {
  const { scene } = state, label = t[r.fn] || r.fn, name = r.arg && r.arg !== "*" ? label + " (" + r.arg + ")" : label;
  const opText = { "=": "", ">=": "≥ ", "<=": "≤ ", ">": "> ", "<": "< " }[r.op] || "";
  const say = (ok, got, want, u = "") => ({ ok, text: name + ": " + got + u + (ok ? "" : ", " + t.want + " " + opText + want + u) });
  const vecRule = (got, want, tol, sep, u) => {
    const ok = want.length === got.length && got.every((g, i) => compare(g, want[i], r.op, tol));
    return say(ok, got.map(fmt).join(sep), want.map(fmt).join(sep), u);
  };
  const L = " " + t.unit;
  if (ENGINE.has(r.fn) && !A.isReady()) { A.ready(); return { ok: false, text: name + ": " + t.loading }; }
  switch (r.fn) {
    case "netarea": {
      const objs = objectsFor(r.arg, scene, t), want = dec(r.want), k = t.k * t.k, tol = r.tol ?? 0.01;
      const vals = objs.map(o => (o.kind === "room" ? A.roomArea(o) : R.isSized(o.recipe) && R.measures(o.recipe).area != null ? R.measures(o.recipe).area : upArea(o)));
      const badV = vals.find(v => !compare(v / k, want, r.op, tol));
      return say(vals.length > 0 && badV === undefined, fmt((badV ?? vals[0] ?? 0) / k), fmt(want), L + "²");
    }
    case "brut": {
      // a storey by name: brut(kat = "1. Kat"), brut("1. Kat"); none: every storey
      const want = dec(r.want), name_ = /^(?:(?:kat|storey)\s*=\s*)?["']?(.*?)["']?$/i.exec(r.arg.trim())[1];
      const storeys = scene.objects.filter(o => o.kind === "storey");
      let got;
      if (name_) {
        const st = storeys.find(o => o.name.toLocaleLowerCase("tr") === name_.toLocaleLowerCase("tr"));
        if (!st) throw new Error(t.missing.replace("{n}", name_));
        got = A.grossArea(scene, st.id);
      } else got = storeys.length ? storeys.reduce((a, o) => a + A.grossArea(scene, o.id), 0) : A.grossArea(scene, "");
      got /= t.k * t.k;
      return say(compare(got, want, r.op, r.tol ?? 0.01), fmt(got), fmt(want), L + "²");
    }
    case "section": {
      const sec = sectionOf(state), have = sec ? sec.axis : "none";
      // section = y: its direction
      if (!r.arg && SECTION[ascii(r.want)]) {
        const want = SECTION[ascii(r.want)];
        if (r.op !== "=") throw new Error(t.bad.replace("{l}", r.line));
        return say(have === want, t["sec_" + have], t["sec_" + want]);
      }
      // section(y) = 1: where it cuts
      const axis = r.arg ? SECTION[ascii(r.arg)] : have, want = dec(r.want);
      if (!axis || (r.arg && axis === "none") || !Number.isFinite(want)) throw new Error(t.bad.replace("{l}", r.line));
      // (the label names the direction as the language does: section(Y), section(z) -> Kesit (y), Kesit (plan))
      const named = r.arg ? label + " (" + (axis === "plan" ? "plan" : axis === "oblique" ? t.sec_oblique : axis) + ")" : label;
      if (!sec) return { ok: false, text: named + ": " + t.nosection };
      if (axis !== have) return { ok: false, text: named + ": " + t.sec_other.replace("{a}", t["sec_" + have]) };
      const opS = { "=": "", ">=": "≥ ", "<=": "≤ ", ">": "> ", "<": "< " }[r.op] || "", ok = compare(sec.pos / t.k, want, r.op, r.tol ?? 0.01);
      return { ok, text: named + ": " + fmt(sec.pos / t.k) + L + (ok ? "" : ", " + t.want + " " + opS + fmt(want) + L) };
    }
    case "limit": {
      // limit(taks), limit(taks, Parsel "Ada 12"): what was typed into the parcel's panel
      const i = r.arg.indexOf(","), key = LIMIT[ascii(i < 0 ? r.arg : r.arg.slice(0, i)).trim()], which = i < 0 ? "" : r.arg.slice(i + 1).trim();
      if (!key) throw new Error(t.bad.replace("{l}", r.line));
      const p = parcelOf(state.scene, which, t), title = t["lim_" + key] + (which ? " (" + which.replace(/^(?:parsel|parcel)\s+/i, "").replace(/^["']|["']$/g, "") + ")" : "");
      if (!p) return { ok: false, text: title + ": " + t.noparcel };
      const P = (p.recipe && p.recipe.params) || {}, v = P[key], len = key !== "taks" && key !== "kaks", k = len ? t.k : 1, u = len ? L : "";
      const num = v != null && v !== "" && Number.isFinite(Number(v));
      // (taks, kaks, hmax: empty or 0 is no limit, as the panel has it; a setback the parcel was made with is not typed)
      const entered = num && (key === "taks" || key === "kaks" || key === "hmax" ? Number(v) > 0 : key === "kot" || !P.assumed);
      const want = dec(r.want), opT = { "=": "", ">=": "≥ ", "<=": "≤ ", ">": "> ", "<": "< " }[r.op] || "";
      if (!Number.isFinite(want)) throw new Error(t.bad.replace("{l}", r.line));
      if (!entered) return { ok: false, text: title + ": " + t.notentered + (num && Number(v) > 0 ? " (" + t.general.replace("{v}", fmt(Number(v) / k) + u) + ")" : "") + ", " + t.want + " " + opT + fmt(want) + u };
      const got = Number(v) / k, ok = compare(got, want, r.op, r.tol ?? (len ? 0.01 : 0.005));
      return { ok, text: title + ": " + fmt(got) + u + (ok ? "" : ", " + t.want + " " + opT + fmt(want) + u) };
    }
    case "taban": case "taks": case "kaks": case "hmax": case "cekme": {
      const im = imarOf(scene, r.arg, t);
      if (!im) return { ok: false, text: name + ": " + t.noparcel };
      if (r.fn === "cekme") {
        const want = /^(yes|evet|true|1)$/i.test(r.want), got = im.setbacksOk;
        return say(got === want, (got ? t.yes : t.no) + (im.outside.length ? " (" + im.outside.join(", ") + ")" : ""), want ? t.yes : t.no);
      }
      const k = r.fn === "taban" ? t.k * t.k : r.fn === "hmax" ? t.k : 1, u = r.fn === "taban" ? L + "²" : r.fn === "hmax" ? L : "";
      const got = (r.fn === "taban" ? im.footprint : r.fn === "hmax" ? im.height : im[r.fn]) / k;
      // "parsel": the parcel's own limit
      if (/^(parsel|parcel|limit|sınır|sinir)$/i.test(r.want)) {
        const lim = im.limits[r.fn];
        if (lim == null) return { ok: true, text: name + ": " + fmt(got) + u + " (" + t.nolimit + ")" };
        return say(compare(got, lim / k, r.op, r.tol ?? 0), fmt(got), fmt(lim / k), u);
      }
      const want = dec(r.want), tol = r.tol ?? (r.fn === "taks" || r.fn === "kaks" ? 0.005 : 0.01);
      return say(compare(got, want, r.op, tol), fmt(got), fmt(want), u);
    }
    case "height": case "width": case "depth": case "size": {
      const b = M.bounds(objectsFor(r.arg, scene, t).flatMap(o => pointsOf(scene, o))), d = [0, 1, 2].map(k => (b.hi[k] - b.lo[k]) / t.k);
      const tol = r.tol ?? 0.01;
      if (r.fn === "size") return vecRule(d, nums(r.want), tol, " × ", L);
      const got = d[{ width: 0, depth: 1, height: 2 }[r.fn]], want = dec(r.want);
      return say(compare(got, want, r.op, tol), fmt(got), fmt(want), L);
    }
    case "position": case "rotation": {
      const o = objectsFor(r.arg, scene, t)[0], want = nums(r.want), tol = r.tol ?? (r.fn === "rotation" ? 0.5 : 0.01);
      let got = (r.fn === "position" ? o.pos.map(x => x / t.k) : o.rot).slice();
      if (r.fn === "rotation") got = got.map((g, i) => { const w = want[i] ?? 0; return w + (((g - w) % 360 + 540) % 360 - 180); });
      return vecRule(got, want, tol, t.sep, r.fn === "position" ? L : "°");
    }
    case "faces": {
      const got = objectsFor(r.arg, scene, t).reduce((s, o) => s + withAll(scene, [o.id]).filter(x => x.id === o.id || !x.host).reduce((a, x) => a + x.mesh.f.length, 0), 0), want = dec(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "volume": {
      const got = objectsFor(r.arg, scene, t).reduce((s, o) => s + withAll(scene, [o.id]).filter(x => (x.id === o.id || !x.host) && x.mesh.f.length).reduce((a, x) => a + M.volume(worldMesh(x)), 0), 0) / t.k ** 3, want = dec(r.want);
      return say(compare(got, want, r.op, r.tol ?? Math.max(0.001, Math.abs(want) * 0.01)), fmt(got), fmt(want), L + "³");
    }
    case "closed": {
      const got = objectsFor(r.arg, scene, t).every(o => withAll(scene, [o.id]).filter(x => (x.id === o.id || !x.host) && x.mesh.f.length).every(x => M.isClosed(x.mesh))), want = /^(yes|evet|true|1)$/i.test(r.want);
      return say(got === want, got ? t.yes : t.no, want ? t.yes : t.no);
    }
    case "made": {
      const got = objectsFor(r.arg, scene, t)[0].made || "", want = r.want.toLowerCase();
      return say(got === want, t[got] || got || t.none, t[want] || want);
    }
    case "length": case "thickness": case "area": case "sill": {
      const objs = objectsFor(r.arg, scene, t);
      const one = (o) => {
        const m = R.isSized(o.recipe) ? R.measures(o.recipe) : {};
        if (r.fn === "sill") {
          if (o.recipe && o.recipe.params && o.recipe.params.sill != null) return o.recipe.params.sill;
          const h = scene.objects.find(x => x.id === o.host);
          return h ? o.pos[2] - M.bounds(worldPoints(h)).lo[2] : 0;
        }
        if (m[r.fn] != null) return m[r.fn];
        const b = M.bounds(pointsOf(scene, o)), d = [b.hi[0] - b.lo[0], b.hi[1] - b.lo[1]];
        if (r.fn === "length") return Math.max(...d);
        if (r.fn === "thickness") return Math.min(...d);
        // area: of what faces up (a floor's top)
        return o.mesh.f.reduce((a, f, i) => a + (M.faceNormal(o.mesh, i)[2] > 0.999 ? M.faceArea(o.mesh, i) : 0), 0);
      };
      const vals = objs.map(one), area = r.fn === "area", k = area ? t.k * t.k : t.k, want = dec(r.want), tol = r.tol ?? (area ? 0.01 : 0.01);
      const ok = vals.length > 0 && vals.every(v => compare(v / k, want, r.op, tol));
      const bad = vals.find(v => !compare(v / k, want, r.op, tol));
      return say(ok, fmt((bad ?? vals[0] ?? 0) / k), fmt(want), area ? L + "²" : L);
    }
    case "instances": case "twins": {
      const o = objectsFor(r.arg, scene, t)[0], got = scene.objects.filter(x => x.type === o.type).length, want = dec(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "items": {
      // a library item's type, in English or in Turkish
      const tr = { pencere: "window", kapı: "door", masa: "table", sandalye: "chair", koltuk: "sofa", yatak: "bed", dolap: "wardrobe", kitaplık: "shelf", tezgah: "counter", merdiven: "stairs", bitki: "plant" };
      const type = tr[r.arg.toLocaleLowerCase("tr")] || r.arg.toLowerCase();
      const got = scene.objects.filter(o => o.recipe && o.recipe.type === type).length, want = dec(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "count": {
      if (r.arg) return countRule(r, scene, t, say);
      const got = things(scene).length, want = dec(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "selected": {
      const got = [...state.selected].sort(), want = r.want.split(/\s*,\s*/).filter(Boolean).sort();
      const ok = got.length === want.length && got.every((g, i) => g.toLocaleLowerCase("tr") === want[i].toLocaleLowerCase("tr"));
      return say(ok, got.join(", ") || t.none, want.join(", "));
    }
    case "view": {
      const want = r.want.toLowerCase();
      return say(state.view === want, t[state.view] || state.view, t[want] || want);
    }
    case "views": case "exported": {
      const have = r.fn === "views" ? state.views : state.exported, want = words(r.want);
      const ok = want.every(w => have.has(w));
      return say(ok, [...have].map(x => t[x] || x).join(", ") || t.none, want.map(x => t[x] || x).join(", "));
    }
  }
  throw new Error(t.bad.replace("{l}", r.line));
}

// a thing's area of what faces up (a floor's top)
const upArea = (o) => o.mesh.f.reduce((a, f, i) => a + (M.faceNormal(o.mesh, i)[2] > 0.999 ? M.faceArea(o.mesh, i) : 0), 0);
// the parcel a rule names (by name, "Parsel \"A\"" or "A"; none: the first) -> it | null (none at all)
function parcelOf(scene, arg, t) {
  const n = /^(?:(?:parsel|parcel)\s+)?["']?(.*?)["']?$/i.exec((arg || "").trim())[1].toLocaleLowerCase("tr");
  const p = scene.objects.find(o => o.kind === "parcel" && (!n || o.name.toLocaleLowerCase("tr") === n));
  if (!p && n) throw new Error(t.missing.replace("{n}", n));
  return p || null;
}
// its imar figures, once an evaluate
function imarOf(scene, arg, t) {
  const p = parcelOf(scene, arg, t);
  if (!p) return null;
  if (!t.cache.has(p.id)) t.cache.set(p.id, A.imar(scene, p.id));
  return t.cache.get(p.id);
}
// the section now: {axis: x | y | plan | oblique, pos (cm)} | null. Where it is comes from the cut kept with the
// scene (scene.view.section: the editor writes it at every move, and the Plan view's own cut is not written there,
// so the cut behind the plan is the one read); a level cut's height is over the floor of the storey it cuts
// through (the highest storey whose floor is at most 1 cm above the cut; none: over z = 0), wherever the reader is.
// state.section (editor.js sectionInfo()) says whether there is a cut on the screen at all; a scene alone: its
// saved cut
function sectionOf(state) {
  const i = state.section, v = state.scene.view && state.scene.view.section;
  if (i === null) return null;
  if (!v || !Array.isArray(v.n) || !Array.isArray(v.p)) {
    if (!i || i.plan) return null;
    return { axis: i.axis === "z" ? "plan" : i.axis || "oblique", pos: i.pos };
  }
  const { n, p } = v, a = [0, 1, 2].find(k => Math.abs(n[k]) > 0.999);
  if (a == null) return { axis: "oblique", pos: M.dot(n, p) };
  if (a < 2) return { axis: ["x", "y"][a], pos: p[a] };
  const floors = state.scene.objects.filter(o => o.kind === "storey").map(o => Number(o.elevation) || 0).sort((x, y) => x - y);
  const under = floors.filter(e => e - 1 <= p[2]);
  return { axis: "plan", pos: p[2] - (under.length ? under[under.length - 1] : 0) };
}
// count(Kind, kat = "Storey", bağlı = "Host") / count(Kind, storey = ..., host = ...)
function countRule(r, scene, t, say) {
  const parts = r.arg.split(",").map(x => x.trim()).filter(Boolean);
  const kind = kindByName(parts[0]);
  if (!kind) throw new Error(t.bad.replace("{l}", r.line));
  let list = scene.objects.filter(o => o.kind === kind);
  for (const f of parts.slice(1)) {
    const m = /^(\S+)\s*=\s*["']?(.+?)["']?$/.exec(f);
    if (!m) throw new Error(t.bad.replace("{l}", r.line));
    const key = m[1].toLocaleLowerCase("tr"), val = m[2].toLocaleLowerCase("tr");
    if (key === "kat" || key === "storey") list = list.filter(o => (storeyOf(scene, o)?.name || "").toLocaleLowerCase("tr") === val);
    else if (key === "bağlı" || key === "host") list = list.filter(o => (scene.objects.find(h => h.id === o.host)?.name || "").toLocaleLowerCase("tr") === val);
    else throw new Error(t.bad.replace("{l}", r.line));
  }
  const got = list.length, want = dec(r.want);
  return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
}
