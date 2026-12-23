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
//   length(Duvar "Kuzey Duvar") = 5, thickness(Duvar) = 0.2, area(Mekan "Salon") >= 12, sill(Pencere) = 0.9
//                              a sized thing's own sizes (else measured: length the longer side, thickness the thinner)
//   items(window) = 2          library items of a type (window, door, table, chair, sofa, bed,
//                              wardrobe, shelf, counter, stairs, plant; or pencere, kapı, masa, ...)
// Lengths and volumes are in the scene's unit ("unit" in its JSON: m, cm or mm; cm by default).
// Operators: = (within the tolerance), >=, <=, >, <. Tolerance: "± 0.05" (or "+- 0.05") at the end;
// by default 0.01 (for volume 1% of the value). An object's name with spaces: height("Telefon standı").
// "*" for the object: all of them together (size, volume, faces add up).
import * as M from "./mesh.js";
import { worldPoints, worldMesh, pointsOf, withAll, storeyOf, ancestors } from "./scene.js";
import { kindByName, KINDS } from "./kinds.js";
import * as R from "./recipes.js";
import { UNITS, unitOf } from "./units.js";

const RULE = /^\s*([a-z]+)\s*(?:\(\s*(?:"([^"]+)"|'([^']+)'|([^)]*?))\s*\))?\s*(>=|<=|=|>|<|≈|≥|≤)\s*(.+?)\s*(?:(?:±|\+-|\+\/-)\s*([\d.]+))?\s*$/i;

export function parseRules(text) {
  const out = [];
  for (const raw of String(text || "").split(/\r?\n|;/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) continue;
    const m = RULE.exec(line);
    if (!m) { out.push({ line, bad: true }); continue; }
    const op = { "≈": "=", "≥": ">=", "≤": "<=" }[m[5]] || m[5];
    out.push({ line, fn: m[1].toLowerCase(), arg: (m[2] || m[3] || m[4] || "").trim(), op, want: m[6].trim(), tol: m[7] != null ? Number(m[7]) : null });
  }
  return out;
}

const T = {
  tr: { height: "Yükseklik", width: "Genişlik", depth: "Derinlik", size: "Boyut", position: "Konum", rotation: "Dönme", faces: "Yüz sayısı",
    volume: "Hacim", closed: "Kapalı gövde", made: "Boolean", count: "Nesne sayısı", selected: "Seçili", view: "Görünüm", views: "Gezilen görünümler",
    length: "Uzunluk", thickness: "Kalınlık", area: "Alan", sill: "Denizlik yüksekliği",
    exported: "İndirilen dosya", instances: "Eş sayısı", twins: "Eş sayısı", items: "Kütüphane öğesi", want: "beklenen", none: "yok", missing: "\"{n}\" adlı nesne yok", bad: "Kural okunamadı: {l}", yes: "evet", no: "hayır",
    top: "üst", front: "ön", right: "yan", perspective: "perspektif", union: "birleştirme", difference: "çıkarma", custom: "serbest" },
  en: { height: "Height", width: "Width", depth: "Depth", size: "Size", position: "Position", rotation: "Rotation", faces: "Faces",
    volume: "Volume", closed: "Closed solid", made: "Boolean", count: "Objects", selected: "Selected", view: "View", views: "Views visited",
    length: "Length", thickness: "Thickness", area: "Area", sill: "Sill height",
    exported: "Downloaded file", instances: "Twins", twins: "Twins", items: "Library items", want: "expected", none: "none", missing: "There is no object named \"{n}\"", bad: "Cannot read the rule: {l}", yes: "yes", no: "no",
    top: "top", front: "front", right: "side", perspective: "perspective", union: "union", difference: "difference", custom: "free" },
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
function compare(got, want, op, tol) {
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
  switch (r.fn) {
    case "height": case "width": case "depth": case "size": {
      const b = M.bounds(objectsFor(r.arg, scene, t).flatMap(o => pointsOf(scene, o))), d = [0, 1, 2].map(k => (b.hi[k] - b.lo[k]) / t.k);
      const tol = r.tol ?? 0.01;
      if (r.fn === "size") return vecRule(d, nums(r.want), tol, " × ", L);
      const got = d[{ width: 0, depth: 1, height: 2 }[r.fn]], want = Number(r.want);
      return say(compare(got, want, r.op, tol), fmt(got), fmt(want), L);
    }
    case "position": case "rotation": {
      const o = objectsFor(r.arg, scene, t)[0], want = nums(r.want), tol = r.tol ?? (r.fn === "rotation" ? 0.5 : 0.01);
      let got = (r.fn === "position" ? o.pos.map(x => x / t.k) : o.rot).slice();
      if (r.fn === "rotation") got = got.map((g, i) => { const w = want[i] ?? 0; return w + (((g - w) % 360 + 540) % 360 - 180); });
      return vecRule(got, want, tol, t.sep, r.fn === "position" ? L : "°");
    }
    case "faces": {
      const got = objectsFor(r.arg, scene, t).reduce((s, o) => s + withAll(scene, [o.id]).filter(x => x.id === o.id || !x.host).reduce((a, x) => a + x.mesh.f.length, 0), 0), want = Number(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "volume": {
      const got = objectsFor(r.arg, scene, t).reduce((s, o) => s + withAll(scene, [o.id]).filter(x => (x.id === o.id || !x.host) && x.mesh.f.length).reduce((a, x) => a + M.volume(worldMesh(x)), 0), 0) / t.k ** 3, want = Number(r.want);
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
      const vals = objs.map(one), area = r.fn === "area", k = area ? t.k * t.k : t.k, want = Number(r.want), tol = r.tol ?? (area ? 0.01 : 0.01);
      const ok = vals.length > 0 && vals.every(v => compare(v / k, want, r.op, tol));
      const bad = vals.find(v => !compare(v / k, want, r.op, tol));
      return say(ok, fmt((bad ?? vals[0] ?? 0) / k), fmt(want), area ? L + "²" : L);
    }
    case "instances": case "twins": {
      const o = objectsFor(r.arg, scene, t)[0], got = scene.objects.filter(x => x.type === o.type).length, want = Number(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "items": {
      // a library item's type, in English or in Turkish
      const tr = { pencere: "window", kapı: "door", masa: "table", sandalye: "chair", koltuk: "sofa", yatak: "bed", dolap: "wardrobe", kitaplık: "shelf", tezgah: "counter", merdiven: "stairs", bitki: "plant" };
      const type = tr[r.arg.toLocaleLowerCase("tr")] || r.arg.toLowerCase();
      const got = scene.objects.filter(o => o.recipe && o.recipe.type === type).length, want = Number(r.want);
      return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
    }
    case "count": {
      if (r.arg) return countRule(r, scene, t, say);
      const got = things(scene).length, want = Number(r.want);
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
  const got = list.length, want = Number(r.want);
  return say(compare(got, want, r.op, r.tol ?? 0), String(got), String(want));
}
