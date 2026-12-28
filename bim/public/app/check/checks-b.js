// IFC4 checks for the mirror tasks of lessons 05, 06 and 07 (bim/lessons/05-columns-edit, 06-stairs-ramps-railings,
// 07-rooms-materials). Pure JS, no DOM: runs in node and in the browser, like ifccheck.js, whose reader and model it
// uses and whose shape it keeps:
//
//   modelB(step)                 -> ifcModel(step) plus columns (plan centre, turn, height), stairs, ramps, railings
//                                   (with the parts they aggregate), and the materials of every element and type
//   checkMirror05/06/07(text, expect) -> {ok, results: [{id, ok, severity, msg: {tr, en}}], facts, model}
//   checkLessonB(text, expect)   -> the check for expect.lesson
//   MIRROR_05, MIRROR_06, MIRROR_07 -> what each mirror task asks for (the lessons' expect.json hold the same values;
//                                   bim/tests/lesson-b-checks.test.mjs keeps them equal)
//   report(result, lang)         -> plain text, one line per check (ifccheck.js)
//
// Attribute positions (0-based here; the documentation counts from 1) were read on 2026-12-28 in the IFC4 ADD2 TC1
// documentation, standards.buildingsmart.org; the pages are listed in each lesson's sources.md, section C.
// Lengths in cm, areas in m². What another program writes for these elements was not confirmed on a page, so a check
// that depends on it (a property set, a turn, a height) is a warning, never an error.
//
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import { readStep, ifcModel, report } from "./ifccheck.js";
export { report };

const isRef = (v) => v && typeof v === "object" && "ref" in v;
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v ? str(v.value) : null);
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);
const fmt = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
const fmtTr = (x, d = 2) => fmt(x, d).replace(".", ",");
const lower = (s) => (s ?? "").toLocaleLowerCase("tr");

// ---------- 3D frames: [origin, x axis, y axis, z axis] ----------

const ID = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return l > 1e-12 ? a.map(x => x / l) : null; };
const vec = (a) => (Array.isArray(a) ? [num(a[0]) ?? 0, num(a[1]) ?? 0, num(a[2]) ?? 0] : null);
// a point given in frame f, in the frame f is given in
const apply = (f, p) => [0, 1, 2].map(i => f[0][i] + f[1][i] * p[0] + f[2][i] * p[1] + f[3][i] * p[2]);
const applyDir = (f, d) => [0, 1, 2].map(i => f[1][i] * d[0] + f[2][i] * d[1] + f[3][i] * d[2]);
const compose = (outer, inner) => [apply(outer, inner[0]), applyDir(outer, inner[1]), applyDir(outer, inner[2]), applyDir(outer, inner[3])];

// IfcAxis2Placement3D: Location, Axis, RefDirection; IfcAxis2Placement2D: Location, RefDirection
function axisFrame(step, e) {
  if (!e) return ID;
  const pt = step.get(e.args[0]), o = vec(pt?.args[0]) ?? [0, 0, 0];
  if (e.type === "IFCAXIS2PLACEMENT2D") {
    const x = unit(vec(step.get(e.args[1])?.args[0]) ?? [1, 0, 0]) ?? [1, 0, 0];
    return [o, x, [-x[1], x[0], 0], [0, 0, 1]];
  }
  const z = unit(vec(step.get(e.args[1])?.args[0]) ?? [0, 0, 1]) ?? [0, 0, 1];
  let x = vec(step.get(e.args[2])?.args[0]) ?? (Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  x = unit(x.map((v, i) => v - dot(x, z) * z[i])) ?? [1, 0, 0];
  return [o, x, cross(z, x), z];
}
// IfcLocalPlacement: PlacementRelTo, RelativePlacement (to the world)
function placementFrame(step, pl, depth = 0) {
  const p = step.get(pl);
  if (!p || p.type !== "IFCLOCALPLACEMENT" || depth > 32) return ID;
  return compose(placementFrame(step, p.args[0], depth + 1), axisFrame(step, step.get(p.args[1])));
}

// the plan of one body item, in the frame f: {pts (points of its outline or its vertices), dir (a direction of its
// profile, for the turn), z: [lo, hi]}, or null
function itemPlan(step, item, f, k = 0) {
  if (!item || k > 8) return null;
  if (item.type === "IFCMAPPEDITEM") {
    // MappingSource (IfcRepresentationMap: MappingOrigin, MappedRepresentation), MappingTarget (LocalOrigin = 3rd)
    const map = step.get(item.args[0]), target = step.get(item.args[1]);
    const t = target ? vec(step.get(target.args[2])?.args[0]) ?? [0, 0, 0] : [0, 0, 0];
    const g = compose(compose(f, [t, [1, 0, 0], [0, 1, 0], [0, 0, 1]]), axisFrame(step, step.get(map?.args[0])));
    const rep = step.get(map?.args[1]);
    return merge(refs(rep?.args[3]).map(r => itemPlan(step, step.get(r), g, k + 1)));
  }
  if (item.type === "IFCBOOLEANCLIPPINGRESULT" || item.type === "IFCBOOLEANRESULT") return itemPlan(step, step.get(item.args[1]), f, k + 1);
  if (item.type === "IFCEXTRUDEDAREASOLID") {
    // SweptArea, Position, ExtrudedDirection, Depth
    const g = compose(f, axisFrame(step, step.get(item.args[1])));
    const prof = step.get(item.args[0]), d = unit(vec(step.get(item.args[2])?.args[0]) ?? [0, 0, 1]) ?? [0, 0, 1], depth = num(item.args[3]) ?? 0;
    let local = null, dir = null;
    if (prof && prof.type === "IFCRECTANGLEPROFILEDEF") {
      // ProfileType, ProfileName, Position (2D), XDim, YDim
      const pf = axisFrame(step, step.get(prof.args[2])), X = (num(prof.args[3]) ?? 0) / 2, Y = (num(prof.args[4]) ?? 0) / 2;
      local = [[-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0]].map(q => apply(pf, q)); dir = pf[1];
    } else if (prof && prof.type === "IFCARBITRARYCLOSEDPROFILEDEF") {
      const c = step.get(prof.args[2]);
      if (c && c.type === "IFCPOLYLINE") {
        local = refs(c.args[0]).map(r => vec(step.get(r)?.args[0])).filter(Boolean);
        if (local.length > 1 && Math.hypot(...local[0].map((v, i) => v - local.at(-1)[i])) < 1e-9) local.pop();
        if (local.length > 1) dir = local[1].map((v, i) => v - local[0][i]);
      }
    }
    if (!local || !local.length) return null;
    const up = applyDir(g, d), pts = local.map(q => apply(g, q)), zs = pts.flatMap(q => [q[2], q[2] + up[2] * depth]);
    return { pts, dir: dir ? applyDir(g, dir) : null, z: [Math.min(...zs), Math.max(...zs)] };
  }
  if (item.type === "IFCTRIANGULATEDFACESET" || item.type === "IFCPOLYGONALFACESET") {
    const c = step.get(item.args[0]), pts = Array.isArray(c?.args[0]) ? c.args[0].map(vec).filter(Boolean).map(q => apply(f, q)) : [];
    return pts.length ? { pts, dir: null, z: [Math.min(...pts.map(q => q[2])), Math.max(...pts.map(q => q[2]))] } : null;
  }
  return null;
}
function merge(list) {
  const ok = list.filter(Boolean); if (!ok.length) return null;
  return { pts: ok.flatMap(x => x.pts), dir: ok.find(x => x.dir)?.dir ?? null, z: [Math.min(...ok.map(x => x.z[0])), Math.max(...ok.map(x => x.z[1]))] };
}
// a product's body in world coordinates (IfcProduct: ObjectPlacement 6th, Representation 7th; the "Body" shapes)
function bodyPlan(step, e) {
  const f = placementFrame(step, e.args[5]), shape = step.get(e.args[6]); if (!shape) return null;
  const out = [];
  for (const r of refs(shape.args[2])) {
    const rep = step.get(r); if (!rep || (str(rep.args[1]) ?? "") !== "Body") continue;
    for (const i of refs(rep.args[3])) out.push(itemPlan(step, step.get(i), f));
  }
  return merge(out);
}

// ---------- the model ----------

export function modelB(step) {
  const M = ifcModel(step), cm = (v) => (v == null ? null : v * M.facts.lengthFactor * 100);
  const name = (e) => str(e?.args[2]) ?? "";
  const typeOf = new Map(), materialOf = new Map(), parts = new Map(), psetsOf = new Map();
  const push = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
  for (const r of step.all("IFCRELDEFINESBYTYPE")) for (const o of refs(r.args[4])) typeOf.set(o.ref, step.get(r.args[5]));
  for (const r of step.all("IFCRELASSOCIATESMATERIAL")) for (const o of refs(r.args[4])) push(materialOf, o.ref, step.get(r.args[5]));
  for (const r of step.all("IFCRELAGGREGATES")) for (const o of refs(r.args[5])) push(parts, r.args[4]?.ref, o.ref);
  for (const r of step.all("IFCRELDEFINESBYPROPERTIES")) { const d = step.get(r.args[5]); for (const o of refs(r.args[4])) push(psetsOf, o.ref, d); }
  // material names of a material definition: IfcMaterial (Name), a layer set (usage), a constituent set, a list
  const matNames = (m, k = 0) => {
    if (!m || k > 6) return [];
    switch (m.type) {
      case "IFCMATERIAL": return [str(m.args[0]) ?? ""];
      case "IFCMATERIALLAYERSETUSAGE": return matNames(step.get(m.args[0]), k + 1);
      case "IFCMATERIALLAYERSET": return refs(m.args[0]).flatMap(r => matNames(step.get(step.get(r)?.args[0]), k + 1));
      case "IFCMATERIALCONSTITUENTSET": return refs(m.args[2]).flatMap(r => matNames(step.get(step.get(r)?.args[2]), k + 1));
      case "IFCMATERIALLIST": return refs(m.args[0]).flatMap(r => matNames(step.get(r), k + 1));
      default: return [];
    }
  };
  const materials = (id) => { const ty = typeOf.get(id); return [...new Set([...(materialOf.get(id) ?? []), ...(ty ? materialOf.get(ty.id) ?? [] : [])].flatMap(m => matNames(m)))]; };
  // a property's number from the occurrence's sets, then its type's (the occurrence overrides the type); for an
  // assembly (a stair of flights), the assembly first, then its parts
  const prop = (id, names) => {
    const sets = [...(psetsOf.get(id) ?? [])], ty = typeOf.get(id);
    if (ty) for (const r of refs(ty.args[5])) sets.push(step.get(r));
    for (const s of sets) {
      if (!s || s.type !== "IFCPROPERTYSET") continue;
      for (const r of refs(s.args[4])) { const p = step.get(r); if (p && p.type === "IFCPROPERTYSINGLEVALUE" && names.includes(str(p.args[0]))) { const v = num(p.args[2]); if (v != null) return { v, set: name(s) }; } }
    }
    return null;
  };
  const tree = (id, k = 0) => (k > 6 ? [] : [id, ...(parts.get(id) ?? []).flatMap(c => tree(c, k + 1))]);
  const planOf = (ids) => merge(ids.map(i => { const e = step.byId.get(i); return e ? bodyPlan(step, e) : null; }));
  const element = (e) => {
    const ty = typeOf.get(e.id) ?? null, ids = tree(e.id), plan = planOf(ids.filter(i => i === e.id || step.byId.get(i)?.type !== "IFCRAILING")); // (a stair's railings are not its body)
    const cx = plan ? plan.pts.reduce((s, q) => s + q[0], 0) / plan.pts.length : null, cy = plan ? plan.pts.reduce((s, q) => s + q[1], 0) / plan.pts.length : null;
    const turn = plan && plan.dir ? ((Math.atan2(plan.dir[1], plan.dir[0]) * 180 / Math.PI) % 90 + 90) % 90 : null;
    return { id: e.id, entity: e.type, name: name(e), type: ty ? { id: ty.id, name: name(ty) } : null, parts: ids.slice(1).map(i => step.byId.get(i)?.type),
      at: plan ? [cm(cx), cm(cy)] : null, turn, outline: plan && plan.pts.length === 4 ? plan.pts.map(q => [cm(q[0]), cm(q[1])]) : null, z: plan ? plan.z.map(cm) : null, height: plan ? cm(plan.z[1] - plan.z[0]) : null, materials: [...new Set(ids.flatMap(materials))], prop: (names) => { for (const i of ids) { const x = prop(i, names); if (x) return x; } return null; } };
  };
  const named = (...types) => step.all(...types).map(element);
  const flights = new Set(step.all("IFCSTAIRFLIGHT", "IFCRAMPFLIGHT").map(e => e.id));
  // railings aggregated into a stair or ramp still count as railings
  return { ...M, columns: named("IFCCOLUMN", "IFCCOLUMNSTANDARDCASE"), stairs: named("IFCSTAIR"), ramps: named("IFCRAMP"), railings: named("IFCRAILING"),
    flights: [...flights].length, doorsB: named("IFCDOOR", "IFCDOORSTANDARDCASE"), grids: step.all("IFCGRIDAXIS").map(a => str(a.args[0]) ?? "") };
}

// ---------- the common beginning: read, schema, units ----------

function begin(text) {
  const results = [];
  const add = (id, ok, tr, en, severity = "error") => results.push({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
  let step;
  try { step = readStep(text); }
  catch (e) {
    add("read", false, e.key === "STEP_NOT_STEP" ? "Bu bir IFC (STEP) dosyası değil: ilk satırı ISO-10303-21; olmalı. Düz IFC olarak dışa aktarın (sıkıştırılmış ya da XML değil)." : "Dosya okunamadı (" + e.key + "). Yeniden dışa aktarın.",
      e.key === "STEP_NOT_STEP" ? "This is not an IFC (STEP) file: its first line should be ISO-10303-21;. Export plain IFC (not zipped, not XML)." : "The file could not be read (" + e.key + "). Export it again.");
    return { results, add, M: null };
  }
  const s = step.schema;
  if (s === "IFC4") add("schema", true, "Şema IFC4.", "Schema IFC4.");
  else if (s.startsWith("IFC4X")) add("schema", false, `Şema ${s}: görev IFC4 ister; dosya yine de okundu.`, `Schema ${s}: the task asks for IFC4; the file was read anyway.`, "warning");
  else { add("schema", false, "Şema " + (s || "yok") + ": görev IFC4 ister. Dışa aktarma ayarında bir IFC4 seçeneği seçin.", "Schema " + (s || "missing") + ": the task asks for IFC4. Choose an IFC4 version in the export settings."); return { results, add, M: null }; }
  const M = modelB(step);
  if (!M.facts.lengthUnitKnown) add("units", false, "Projede uzunluk birimi bulunamadı; metre varsayıldı.", "No length unit in the project; metres assumed.", "warning");
  return { results, add, M };
}
const finish = (results, M) => ({ ok: results.every(r => r.ok || r.severity === "warning"), results, facts: M ? M.facts : null, model: M });
const has = (s, codes) => codes.some(c => lower(s).includes(lower(c)));
const typeHas = (el, code) => has(el.type?.name ?? "", [code]) || has(el.name, [code]);

// the distances between every two points, sorted: the same for a pattern however it is moved or turned
const distances = (pts) => { const d = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) d.push(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])); return d.sort((a, b) => a - b); };

// ---------- lesson 05: columns on a grid, copied and turned ----------

export const MIRROR_05 = {
  lesson: "05-columns-edit",
  columnType: "L05-COL",             // the columns' type name contains this code
  columns: 6,
  grid: { xs: [0, 500, 1000], ys: [0, 600] },  // the crossings the columns stand on, cm (only their distances matter)
  positionTolerance: 2,
  column: { width: 40, depth: 40 },
  height: 300, heightTolerance: 2,
  turned: { count: 1, angle: 45, tolerance: 1 },  // one column turned 45° (mod 90°)
  grids: ["1", "2", "3", "A", "B"],
};

export function checkMirror05(text, expect = MIRROR_05) {
  const { results, add, M } = begin(text);
  if (!M) return finish(results, M);
  const cols = M.columns.filter(c => typeHas(c, expect.columnType));
  if (!M.columns.length) add("columns", false, "Dosyada hiç kolon (IfcColumn) yok. Kolonlar mimari kolon olarak mı yerleştirildi, dışa aktarılan görünümde görünüyorlar mı?", "There are no columns (IfcColumn) in the file. Were they placed as architectural columns, and are they visible in the exported view?");
  else if (cols.length !== expect.columns) {
    const names = [...new Set(M.columns.map(c => c.type?.name || c.name))].join(", ");
    add("columns", false, `Adında "${expect.columnType}" geçen tipte ${cols.length} kolon var, görev ${expect.columns} ister. Dosyadaki kolon tipleri: ${names}.` + (cols.length > expect.columns ? " Bir kopya iki kez yapılmış olabilir." : " Tipi çoğaltıp bu adı verin; bütün kolonlar o tipte olsun."),
      `There are ${cols.length} columns of a type whose name contains "${expect.columnType}"; the task asks for ${expect.columns}. Column types in the file: ${names}.` + (cols.length > expect.columns ? " A copy may have been made twice." : " Duplicate a type, give it this name, and give it to every column."));
  } else add("columns", true, `"${expect.columnType}" tipinde ${cols.length} kolon var.`, `${cols.length} columns of the "${expect.columnType}" type.`);
  // the pattern: the crossings' distances
  if (cols.length === expect.columns) {
    const want = distances(expect.grid.xs.flatMap(x => expect.grid.ys.map(y => [x, y])));
    if (cols.some(c => !c.at)) add("pattern", false, "Kolonların yeri dosyadan okunamadı (bu denetleyicinin okuduğu bir gövde yok); aks kesişimleri denetlenmedi.", "The columns' positions could not be read (no body this checker reads); the grid crossings were not checked.", "warning");
    else {
      const got = distances(cols.map(c => c.at)), ok = got.every((d, i) => Math.abs(d - want[i]) <= expect.positionTolerance);
      add("pattern", ok, ok ? "Kolonlar 5 m ve 6 m aralıklı aks kesişimlerinde." : "Kolonlar görevin aks kesişimlerinde değil: 1, 2, 3 aksları 5 m, A ve B aksları 6 m aralıklı olmalı, her kolon bir kesişimde. Kopyalarken uzaklığı yazın (500 ve 600 cm) ya da kesişimi yakalayın.",
        ok ? "The columns stand on grid crossings 5 m and 6 m apart." : "The columns are not on the task's grid crossings: grids 1, 2, 3 are 5 m apart, A and B 6 m apart, one column on each crossing. When copying, type the distance (500 and 600 cm) or snap to the crossing.");
    }
    // the turn: one column 45° to the others
    const T = expect.turned, turns = cols.map(c => c.turn);
    if (turns.some(x => x == null)) add("turn", false, "Kolonların dönüşü dosyadan okunamadı; döndürme adımı denetlenmedi.", "The columns' turn could not be read from the file; the rotate step was not checked.", "warning");
    else {
      const near = (a, b) => { const d = Math.abs(a - b) % 90; return Math.min(d, 90 - d) <= T.tolerance; };
      const base = turns.filter(x => turns.filter(y => near(x, y)).length > cols.length / 2)[0] ?? turns[0];
      const off = turns.filter(x => !near(x, base)), ok = off.length === T.count && off.every(x => near(x, base + T.angle));
      add("turn", ok, ok ? `Bir kolon ötekilere göre ${T.angle}° dönük.` : `Ötekilerden ${T.angle}° dönük ${T.count} kolon bekleniyor; dosyada ${off.length} kolon farklı dönük.` + (off.length === 0 ? " Döndürme adımını atlamış olabilirsiniz." : ""),
        ok ? `One column is turned ${T.angle}° to the others.` : `${T.count} column turned ${T.angle}° to the others is expected; ${off.length} column(s) in the file are turned differently.` + (off.length === 0 ? " You may have skipped the rotate step." : ""), "warning");
    }
    // size and height (the body's outline; the size of a turned column is measured along its own sides)
    const sizes = cols.map(c => c.outline && [Math.hypot(c.outline[1][0] - c.outline[0][0], c.outline[1][1] - c.outline[0][1]), Math.hypot(c.outline[2][0] - c.outline[1][0], c.outline[2][1] - c.outline[1][1])].sort((a, b) => a - b));
    if (sizes.every(Boolean)) {
      const want = [expect.column.width, expect.column.depth].sort((a, b) => a - b), ok = sizes.every(s => Math.abs(s[0] - want[0]) <= 1 && Math.abs(s[1] - want[1]) <= 1);
      add("size", ok, ok ? `Kolonlar ${want[0]} × ${want[1]} cm.` : `Kolon kesitleri ${sizes.map(s => fmtTr(s[0], 0) + " × " + fmtTr(s[1], 0)).join(", ")} cm; görev ${want[0]} × ${want[1]} cm ister (tipin genişliği ve derinliği).`,
        ok ? `The columns are ${want[0]} × ${want[1]} cm.` : `The column sections are ${sizes.map(s => fmt(s[0], 0) + " × " + fmt(s[1], 0)).join(", ")} cm; the task asks for ${want[0]} × ${want[1]} cm (the type's width and depth).`, "warning");
    }
    const hs = cols.map(c => c.height).filter(x => x != null);
    if (hs.length === cols.length) {
      const ok = hs.every(h => Math.abs(h - expect.height) <= expect.heightTolerance);
      add("height", ok, ok ? `Kolonların yüksekliği ${expect.height} cm (Kat 0'dan Kat 1'e).` : `Kolon yükseklikleri ${hs.map(h => fmtTr(h, 0)).join(", ")} cm; görev ${expect.height} cm ister: alt seviye Level 0, üst seviye Level 1, kaçıklıklar 0.`,
        ok ? `The columns are ${expect.height} cm high (Level 0 to Level 1).` : `The column heights are ${hs.map(h => fmt(h, 0)).join(", ")} cm; the task asks for ${expect.height} cm: base level Level 0, top level Level 1, offsets 0.`, "warning");
    } else add("height", false, "Kolonların yüksekliği okunamadı.", "The columns' heights could not be read.", "warning");
  }
  // the grids, if the file carries them
  if (M.grids.length) {
    const miss = expect.grids.filter(g => !M.grids.includes(g));
    add("grids", !miss.length, miss.length ? `Akslardan bazıları dosyada yok: ${miss.join(", ")}.` : "Akslar 1, 2, 3, A, B dosyada.", miss.length ? `Some grids are not in the file: ${miss.join(", ")}.` : "Grids 1, 2, 3, A, B are in the file.", "warning");
  } else add("grids", false, "Dosyada aks (IfcGridAxis) yok; dışa aktarma aksları yazmamış olabilir. Kolonların yerleri yine denetlendi.", "There are no grid lines (IfcGridAxis) in the file; the export may not write them. The columns' positions were checked anyway.", "warning");
  return finish(results, M);
}

// ---------- lesson 06: a stair, a ramp, railings ----------

export const MIRROR_06 = {
  lesson: "06-stairs-ramps-railings",
  stairs: 1, risers: 17, riserHeight: 17.65, treadDepth: 28, stairRise: 300,
  ramps: 1, rampRise: 50,
  // five railings; fewer than three is an error, three or four a warning (how another program splits a stair's
  // railings into objects was not confirmed on a page)
  railingType: "L06-RAIL", railings: 5, railingsAtLeast: 3, railingHeight: 100,
  tolerance: 2,
};

export function checkMirror06(text, expect = MIRROR_06) {
  const { results, add, M } = begin(text);
  if (!M) return finish(results, M);
  const T = expect.tolerance, near = (a, b, t = T) => a != null && Math.abs(a - b) <= t;
  // the stair
  if (M.stairs.length !== expect.stairs) add("stair", false, `Dosyada ${M.stairs.length} merdiven (IfcStair) var, görev ${expect.stairs} ister.`, `The file has ${M.stairs.length} stair(s) (IfcStair); the task asks for ${expect.stairs}.`);
  else {
    const st = M.stairs[0];
    add("stair", true, `Merdiven "${st.name}" bulundu` + (st.parts.length ? ` (${st.parts.length} parçasıyla).` : "."), `Stair "${st.name}" found` + (st.parts.length ? ` (with ${st.parts.length} parts).` : "."));
    const n = st.prop(["NumberOfRiser", "NumberOfRisers"]);
    if (!n) add("risers", false, "Merdivende rıht sayısı (Pset_StairCommon NumberOfRiser) yok; ortak özellik kümelerini dışa aktarmayı açın. Rıhtlar denetlenmedi.", "The stair carries no number of risers (Pset_StairCommon NumberOfRiser); turn on the common property sets in the export. The risers were not checked.", "warning");
    else add("risers", n.v === expect.risers, n.v === expect.risers ? `${expect.risers} rıht.` : `${n.v} rıht; görev ${expect.risers} ister (300 cm / ${expect.risers} = ${fmtTr(expect.riserHeight)} cm). Rıht sayısını ya da en yüksek rıhtı (18 cm) denetleyin.`,
      n.v === expect.risers ? `${expect.risers} risers.` : `${n.v} risers; the task asks for ${expect.risers} (300 cm / ${expect.risers} = ${fmt(expect.riserHeight)} cm). Check the number of risers or the maximum riser height (18 cm).`);
    if (st.z) {
      // (the body may stop at the last tread, one riser under the top level: the floor up there is the last step)
      const ok = near(st.z[1] - st.z[0], expect.stairRise, 5) || near(st.z[1] - st.z[0], expect.stairRise - expect.riserHeight, 5);
      add("stair:rise", ok, ok ? "Merdiven Kat 0'dan Kat 1'e çıkıyor." : `Merdivenin yüksekliği ${fmtTr(st.z[1] - st.z[0], 0)} cm; görev 300 cm (Kat 0'dan Kat 1'e) ister.`, ok ? "The stair climbs from Level 0 to Level 1." : `The stair is ${fmt(st.z[1] - st.z[0], 0)} cm high; the task asks for 300 cm (Level 0 to Level 1).`, "warning");
    }
  }
  // the ramp
  if (M.ramps.length !== expect.ramps) add("ramp", false, `Dosyada ${M.ramps.length} rampa (IfcRamp) var, görev ${expect.ramps} ister.`, `The file has ${M.ramps.length} ramp(s) (IfcRamp); the task asks for ${expect.ramps}.`);
  else {
    const r = M.ramps[0];
    add("ramp", true, `Rampa "${r.name}" bulundu.`, `Ramp "${r.name}" found.`);
    // the rise: the walking surface goes from the base up by the rise; the body is a plate under it, so the top of the
    // body is what is measured (top − base level)
    if (r.z) {
      const base = M.storeys.find(s => Math.abs(s.elevation) < 1) ? 0 : (M.storeys[0]?.elevation ?? 0), rise = r.z[1] - base;
      const ok = near(rise, expect.rampRise, 3);
      add("ramp:rise", ok, ok ? `Rampa ${expect.rampRise} cm yükseliyor.` : `Rampanın üstü Kat 0'dan ${fmtTr(rise, 0)} cm yukarıda; görev ${expect.rampRise} cm ister (üst seviye Level 0, üst kaçıklık 50 cm).`,
        ok ? `The ramp rises ${expect.rampRise} cm.` : `The ramp's top is ${fmt(rise, 0)} cm above Level 0; the task asks for ${expect.rampRise} cm (top level Level 0, top offset 50 cm).`, "warning");
    }
  }
  // the railings
  const rails = M.railings.filter(r => typeHas(r, expect.railingType));
  if (!M.railings.length) add("railings", false, "Dosyada hiç korkuluk (IfcRailing) yok.", "There are no railings (IfcRailing) in the file.");
  else if (rails.length < expect.railings) add("railings", false, `Adında "${expect.railingType}" geçen ${rails.length} korkuluk var, görev ${expect.railings} ister: merdivenin iki yanı, rampanın iki yanı ve çizilen bir korkuluk.` + (rails.length < M.railings.length ? ` (Başka tipte ${M.railings.length - rails.length} korkuluk da var: tiplerini ${expect.railingType} yapın.)` : ""),
    `There are ${rails.length} railings whose type contains "${expect.railingType}"; the task asks for ${expect.railings}: both sides of the stair, both sides of the ramp, and one sketched railing.` + (rails.length < M.railings.length ? ` (There are ${M.railings.length - rails.length} railings of another type too: give them the ${expect.railingType} type.)` : ""),
    rails.length >= expect.railingsAtLeast ? "warning" : "error");
  else add("railings", true, `"${expect.railingType}" tipinde ${rails.length} korkuluk.` + (rails.length > expect.railings ? " (Fazlası, korkuluğun parçaları ayrı yazılmışsa olağandır.)" : ""), `${rails.length} railings of the "${expect.railingType}" type.` + (rails.length > expect.railings ? " (More than asked is normal when a railing's parts are written separately.)" : ""));
  if (rails.length) {
    const h = rails.map(r => r.prop(["Height"])).filter(Boolean);
    if (!h.length) add("railing:height", false, "Korkuluklarda yükseklik (Pset_RailingCommon Height) yok; denetlenmedi.", "The railings carry no height (Pset_RailingCommon Height); not checked.", "warning");
    else { const vs = h.map(x => x.v * M.facts.lengthFactor * 100), ok = vs.every(v => near(v, expect.railingHeight, 1));
      add("railing:height", ok, ok ? `Korkuluk yüksekliği ${expect.railingHeight} cm.` : `Korkuluk yükseklikleri ${[...new Set(vs.map(v => fmtTr(v, 0)))].join(", ")} cm; görev ${expect.railingHeight} cm ister (tipin korkuluk yüksekliği).`,
        ok ? `Railing height ${expect.railingHeight} cm.` : `Railing heights ${[...new Set(vs.map(v => fmt(v, 0)))].join(", ")} cm; the task asks for ${expect.railingHeight} cm (the type's railing height).`, "warning"); }
  }
  return finish(results, M);
}

// ---------- lesson 07: a room separation line, materials ----------

export const MIRROR_07 = {
  lesson: "07-rooms-materials",
  wallType: "L07-WALL", walls: 4, layers: [2, 19, 2], layerTolerance: 0.1,
  interiorMaterial: ["l07-gypsum", "gypsum", "alçı"],   // the interior layer's material name contains one of these
  // two rooms split by a separation line at 6 m of a 10 × 6 m box of 23 cm walls on their centre lines: between the
  // finish faces (5.885 × 5.77 = 33.96 m², 3.885 × 5.77 = 22.42 m²) and the core faces (2 cm further on each wall
  // side: 5.905 × 5.81 = 34.31 m², 3.905 × 5.81 = 22.69 m²), plus a margin for rounding
  rooms: [
    { number: "1", names: ["living", "salon"], min: 33.96 - 0.3, max: 34.31 + 0.3 },
    { number: "2", names: ["kitchen", "mutfak"], min: 22.42 - 0.3, max: 22.69 + 0.3 },
  ],
  doorType: "L07-DOOR", doorMaterial: ["timber", "wood", "ahşap", "l07-wood"],
};

export function checkMirror07(text, expect = MIRROR_07) {
  const { results, add, M } = begin(text);
  if (!M) return finish(results, M);
  // the wall type and the material of its interior layer
  const ofType = M.walls.filter(w => w.type && has(w.type.name, [expect.wallType]));
  if (!ofType.length) add("walltype", false, `Adında "${expect.wallType}" geçen bir duvar tipi yok. Dosyadaki duvar tipleri: ${[...new Set(M.walls.map(w => w.type?.name).filter(Boolean))].join(", ") || "-"}.`, `No wall type whose name contains "${expect.wallType}". Wall types in the file: ${[...new Set(M.walls.map(w => w.type?.name).filter(Boolean))].join(", ") || "-"}.`);
  else {
    add("walltype", ofType.length === expect.walls, ofType.length === expect.walls ? `"${expect.wallType}" tipinde ${expect.walls} duvar.` : `"${expect.wallType}" tipinde ${ofType.length} duvar var, görev ${expect.walls} ister.`, ofType.length === expect.walls ? `${expect.walls} walls of the "${expect.wallType}" type.` : `${ofType.length} walls of the "${expect.wallType}" type; the task asks for ${expect.walls}.`);
    const set = ofType.find(w => w.layerSet)?.layerSet;
    if (!set) add("layers", false, "Bu tipin duvarlarında malzeme katmanları (IfcMaterialLayerSet) yok.", "The walls of this type carry no material layers (IfcMaterialLayerSet).");
    else {
      const got = set.layers.map(l => l.thickness), want = expect.layers;
      const same = (a) => a.length === want.length && a.every((x, i) => Math.abs(x - want[i]) <= expect.layerTolerance);
      const okT = same(got) || same([...got].reverse());
      add("layers", okT, okT ? `Katmanlar ${got.map(x => fmtTr(x, 1)).join(" + ")} cm.` : `Katmanlar ${got.map(x => fmtTr(x, 1)).join(" + ")} cm; görev ${want.join(" + ")} cm ister.`, okT ? `Layers ${got.map(x => fmt(x, 1)).join(" + ")} cm.` : `Layers ${got.map(x => fmt(x, 1)).join(" + ")} cm; the task asks for ${want.join(" + ")} cm.`);
      // one finish layer is gypsum, the other is not: a part of the wall has another material
      const finishes = [set.layers[0], set.layers.at(-1)].map(l => l.material), hit = finishes.filter(m => has(m, expect.interiorMaterial));
      add("material:layer", hit.length === 1,
        hit.length === 1 ? `Bir kaplama katmanının malzemesi "${hit[0]}", ötekininki "${finishes.find(m => !has(m, expect.interiorMaterial))}".` : hit.length ? "İki kaplama katmanı da alçı: görev yalnız iç kaplamanın malzemesini değiştirmeyi ister." : `Kaplama katmanlarının malzemeleri ${finishes.join(", ")}; iç kaplama alçı levha (adında Gypsum ya da L07-GYPSUM) olmalı. Tipin katmanlarında iç kaplamanın malzemesini değiştirin.`,
        hit.length === 1 ? `One finish layer's material is "${hit[0]}", the other's "${finishes.find(m => !has(m, expect.interiorMaterial))}".` : hit.length ? "Both finish layers are gypsum: the task changes only the interior finish's material." : `The finish layers' materials are ${finishes.join(", ")}; the interior finish should be gypsum board (Gypsum or L07-GYPSUM in its name). Change the interior finish's material in the type's layers.`);
    }
  }
  // the rooms
  const withArea = M.spaces.filter(sp => sp.quantities.NetFloorArea);
  if (!M.spaces.length) add("rooms", false, "Dosyada mekan (IfcSpace) yok. Odaları yerleştirdiniz mi?", "There is no space (IfcSpace) in the file. Did you place the rooms?");
  else if (!withArea.length) add("rooms", false, "Mekanlarda alan miktarı (NetFloorArea) yok. Dışa aktarma ayarlarında temel miktarları açın.", "The spaces carry no area quantity (NetFloorArea). Turn on base quantities in the export settings.");
  else {
    if (M.spaces.length !== expect.rooms.length) {
      const one = M.spaces.length === 1 && withArea[0].quantities.NetFloorArea.m2 > expect.rooms[0].max;
      add("rooms", false, `Dosyada ${M.spaces.length} mekan var, görev ${expect.rooms.length} ister.` + (one ? " Tek mekan iki odanın alanını kaplıyor: mahal ayırma çizgisi eksik ya da duvarlara değmiyor." : ""), `The file has ${M.spaces.length} space(s); the task asks for ${expect.rooms.length}.` + (one ? " The one space covers both rooms: the room separation line is missing or does not reach the walls." : ""));
    } else add("rooms", true, `${expect.rooms.length} mekan.`, `${expect.rooms.length} spaces.`);
    for (const want of expect.rooms) {
      const sp = M.spaces.find(s => (s.name ?? "").trim() === want.number) ?? null;
      if (!sp) { add("room:" + want.number, false, `Numarası ${want.number} olan mekan yok (numaralar: ${M.spaces.map(s => s.name).join(", ")}).`, `No space numbered ${want.number} (numbers: ${M.spaces.map(s => s.name).join(", ")}).`); continue; }
      const q = sp.quantities.NetFloorArea, label = [sp.name, sp.longName].filter(Boolean).join(" ");
      if (!q) { add("room:" + want.number, false, `Mekan ${label} alan taşımıyor.`, `Space ${label} carries no area.`); continue; }
      const ok = q.m2 >= want.min && q.m2 <= want.max;
      add("room:" + want.number, ok, ok ? `Mekan ${label}: ${fmtTr(q.m2)} m².` : `Mekan ${label}: ${fmtTr(q.m2)} m²; beklenen ${fmtTr(want.min)} ile ${fmtTr(want.max)} m² arası. Ayırma çizgisi 6 m'de mi (sol dış duvarın ortasından)?`,
        ok ? `Space ${label}: ${fmt(q.m2)} m².` : `Space ${label}: ${fmt(q.m2)} m²; expected between ${fmt(want.min)} and ${fmt(want.max)} m². Is the separation line at 6 m (from the centre of the left wall)?`);
      const nameOk = want.names.includes(lower((sp.longName ?? "").trim()));
      if (!nameOk) add("room:" + want.number + ":name", false, `Mekan ${want.number}'in adı "${sp.longName ?? ""}"; görev ${want.names.join(" ya da ")} ister.`, `Space ${want.number} is called "${sp.longName ?? ""}"; the task asks for ${want.names.join(" or ")}.`, "warning");
    }
  }
  // the door's own type and material
  const doors = M.doorsB.filter(d => typeHas(d, expect.doorType));
  if (!doors.length) add("door", false, `Adında "${expect.doorType}" geçen tipte kapı yok.`, `No door of a type whose name contains "${expect.doorType}".`);
  else {
    add("door", true, `"${expect.doorType}" tipinde kapı bulundu.`, `A door of the "${expect.doorType}" type found.`);
    const mats = doors[0].materials, ok = mats.some(m => has(m, expect.doorMaterial));
    add("material:door", ok, ok ? `Kapının malzemeleri: ${mats.join(", ")}.` : mats.length ? `Kapının malzemeleri ${mats.join(", ")}; görev tipin malzemesini ahşap yapmayı ister.` : "Kapıda malzeme yazılı değil; tipin malzemesi denetlenmedi.",
      ok ? `The door's materials: ${mats.join(", ")}.` : mats.length ? `The door's materials are ${mats.join(", ")}; the task sets the type's material to wood.` : "The door carries no material; the type's material was not checked.", "warning");
  }
  return finish(results, M);
}

export const MIRRORS_B = { "05-columns-edit": [checkMirror05, MIRROR_05], "06-stairs-ramps-railings": [checkMirror06, MIRROR_06], "07-rooms-materials": [checkMirror07, MIRROR_07] };
export function checkLessonB(text, expect) {
  const m = MIRRORS_B[expect?.lesson]; if (!m) throw new Error("no check for lesson " + (expect && expect.lesson));
  return m[0](text, { ...m[1], ...expect });
}

// read by checks-p2a-a.js (lesson 08: wall axes and column bodies in world coordinates)
export { placementFrame, bodyPlan };
