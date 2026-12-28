// IFC4 checks for the mirror task of lesson 08 (bim/lessons/08-modify-tools): the modify tools (trim/extend, align,
// offset, mirror, split, arrays, scale, paste aligned to a level) leave a model whose walls and columns can be read
// back. Pure JS, no DOM: runs in node and in the browser, like ifccheck.js and checks-b.js, whose reader, model and
// shape it keeps:
//
//   model08(step)               -> modelB(step) plus walls as lines in plan: {id, type, storey (elevation, cm), line:
//                                  {a, b, dir: "h" | "v" | "o", at (the line's y or x), lo, hi (its span), from: "axis" | "body"}}
//   checkMirror08(text, expect) -> {ok, results: [{id, ok, severity, msg: {tr, en}}], facts, model}
//   checkLessonP2aA(text, expect) -> the check for expect.lesson
//   MIRROR_08                   -> what the mirror task asks for (the lesson's expect.json holds the same values;
//                                  bim/tests/lesson-p2a-a-checks.test.mjs keeps them equal)
//   report(result, lang)        -> plain text, one line per check (ifccheck.js)
//
// A wall's line comes from its 'Axis' representation when the file has one (IFC4 IfcWall: "The wall axis is
// represented by a two-dimensional open curve", an IfcPolyline of two points; lessons/08-modify-tools/sources.md C44),
// else from its body's outline in plan (its long direction, its middle, its ends). An axis ends where the wall's
// location line ends; a body may reach past a join by up to half a wall, so ends at a join are compared with
// expect.endTolerance. Every position is measured from the rectangle's lower-left corner (the leftmost long vertical
// wall and the lowest long horizontal wall), so where the model sits in the file does not matter.
//
// What another program writes for walls and columns (an axis or not, which body) was not confirmed on a page, so a
// check that needs a body this file cannot read becomes a warning; counts, types and storeys stay errors.
//
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import { readStep, report } from "./ifccheck.js";
import { modelB, placementFrame, bodyPlan } from "./checks-b.js";
export { report };

const isRef = (v) => v && typeof v === "object" && "ref" in v;
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v ? str(v.value) : null);
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);
const fmt = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString();
const fmtTr = (x, d = 1) => fmt(x, d).replace(".", ",");
const lower = (s) => (s ?? "").toLocaleLowerCase("tr");
const has = (s, code) => lower(s).includes(lower(code));
const WALLS = ["IFCWALL", "IFCWALLSTANDARDCASE", "IFCWALLELEMENTEDCASE"];

// ---------- what the task asks for ----------

// Lengths in cm, angles in degrees, all measured from the rectangle's lower-left corner (centre lines).
export const MIRROR_08 = {
  lesson: "08-modify-tools",
  wallType: "L08-WALL",                // the walls' type name contains this code
  storeys: [0, 300],
  lowerWalls: 11,                      // on the lower storey: 6 pieces of the rectangle, 2 inner walls, 2 arms, 1 scaled
  upperWalls: 2,                       // pasted to the upper storey
  tolerance: 2,                        // a line's position, a length, a spacing
  endTolerance: 15,                    // a wall end at a join (an axis or a body)
  rectangle: { w: 1000, d: 600 },      // trimmed/extended to its corners
  inner: { x: 500, from: 0, to: 600 }, // aligned to grid 2, then extended to both long walls
  offset: { dist: 200, from: 150, to: 600 },   // its copy 200 cm to the right, extended to the top wall
  gap: { y: 0, size: 2, tolerance: 0.5 },      // the bottom wall split with a 2 cm gap
  split: { x: 1000, at: 300, tolerance: 10 },  // the right wall split without a gap, near its middle
  mirror: { columnType: "L08-MIR", axis: 300, half: 150, turns: [30, 60], armLength: 300, armHalf: 200, angleTolerance: 1 },
  linear: { columnType: "L08-LIN", count: 5, spacing: 300 },
  radial: { columnType: "L08-RAD", count: 6, radius: 200, angleTolerance: 1 },
  scaled: { y: 900, from: 200, length: 600, before: 300 },
  pasted: { xs: [500, 700] }
};

// ---------- the model ----------

// a polyline's points (IfcPolyline: Points), or null
const polyPoints = (step, c) => (c && c.type === "IFCPOLYLINE" ? refs(c.args[0]).map(r => step.get(r)?.args[0]).filter(Array.isArray).map(q => [num(q[0]) ?? 0, num(q[1]) ?? 0, num(q[2]) ?? 0]) : null);
const apply = (f, p) => [0, 1, 2].map(i => f[0][i] + f[1][i] * p[0] + f[2][i] * p[1] + f[3][i] * p[2]);

// a line in plan from its two ends (cm): horizontal, vertical or oblique, with its coordinate and span
function asLine(a, b, from, thickness = null) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const dir = L < 1e-6 ? "o" : Math.abs(dy) <= L * 0.01 ? "h" : Math.abs(dx) <= L * 0.01 ? "v" : "o";
  const at = dir === "h" ? (a[1] + b[1]) / 2 : dir === "v" ? (a[0] + b[0]) / 2 : null;
  const [lo, hi] = dir === "h" ? [Math.min(a[0], b[0]), Math.max(a[0], b[0])] : dir === "v" ? [Math.min(a[1], b[1]), Math.max(a[1], b[1])] : [null, null];
  return { a, b, length: L, dir, at, lo, hi, from, thickness };
}

// a body's outline in plan as a line: its long direction (the principal axis of its points), its middle, its ends
function bodyLine(pts) {
  if (!pts || pts.length < 2) return null;
  const n = pts.length, cx = pts.reduce((s, q) => s + q[0], 0) / n, cy = pts.reduce((s, q) => s + q[1], 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const q of pts) { sxx += (q[0] - cx) ** 2; syy += (q[1] - cy) ** 2; sxy += (q[0] - cx) * (q[1] - cy); }
  const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), u = [Math.cos(ang), Math.sin(ang)], w = [-u[1], u[0]];
  const s = pts.map(q => (q[0] - cx) * u[0] + (q[1] - cy) * u[1]), t = pts.map(q => (q[0] - cx) * w[0] + (q[1] - cy) * w[1]);
  const s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), tm = (t0 + t1) / 2;
  const at = (k) => [cx + u[0] * k + w[0] * tm, cy + u[1] * k + w[1] * tm];
  return { a: at(s0), b: at(s1), thickness: t1 - t0 };
}

export function model08(step) {
  const M = modelB(step), cm = (v) => v * M.facts.lengthFactor * 100;
  const storeyZ = new Map(M.storeys.map(s => [s.id, s.elevation]));
  const byId = new Map(M.walls.map(w => [w.id, w]));
  const lines = step.all(...WALLS).map(e => {
    const w = byId.get(e.id), f = placementFrame(step, e.args[5]), shape = step.get(e.args[6]);
    let line = null;
    for (const r of refs(shape?.args[2])) {
      const rep = step.get(r); if (!rep || (str(rep.args[1]) ?? "") !== "Axis") continue;
      for (const i of refs(rep.args[3])) {
        const pts = polyPoints(step, step.get(i));
        if (pts && pts.length >= 2) { const a = apply(f, pts[0]), b = apply(f, pts.at(-1)); line = asLine([cm(a[0]), cm(a[1])], [cm(b[0]), cm(b[1])], "axis"); }
      }
    }
    if (!line) {
      const bp = bodyPlan(step, e), bl = bp ? bodyLine(bp.pts.map(q => [cm(q[0]), cm(q[1])])) : null;
      if (bl) line = asLine(bl.a, bl.b, "body", bl.thickness);
    }
    return { id: e.id, name: w?.name ?? "", type: w?.type?.name ?? "", storey: w?.storey != null ? storeyZ.get(w.storey) ?? null : null, line };
  });
  return { ...M, wallLines: lines };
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
  const M = model08(step);
  if (!M.facts.lengthUnitKnown) add("units", false, "Projede uzunluk birimi bulunamadı; metre varsayıldı.", "No length unit in the project; metres assumed.", "warning");
  return { results, add, M };
}
const finish = (results, M) => ({ ok: results.every(r => r.ok || r.severity === "warning"), results, facts: M ? M.facts : null, model: M });

// ---------- lesson 08 ----------

export function checkMirror08(text, expect = MIRROR_08) {
  const E = { ...MIRROR_08, ...expect };
  const { results, add, M } = begin(text);
  if (!M) return finish(results, M);
  const tol = E.tolerance, endTol = E.endTolerance;
  const near = (a, b, t = tol) => Math.abs(a - b) <= t;

  // storeys
  const zs = M.storeys.map(s => s.elevation);
  const z0 = zs.find(z => near(z, E.storeys[0], 1)), z1 = zs.find(z => near(z, E.storeys[1], 1));
  if (z0 == null || z1 == null) add("storeys", false, `Dosyada ±0,00 ve +3,00 kotlarında iki kat (IfcBuildingStorey) olmalı; bulunanlar: ${zs.map(z => fmtTr(z / 100, 2)).join("; ") || "yok"} m.`, `The file should have two storeys (IfcBuildingStorey) at ±0.00 and +3.00; found: ${zs.map(z => fmt(z / 100, 2)).join(", ") || "none"} m.`);
  else add("storeys", true, "İki kat var: ±0,00 ve +3,00.", "Two storeys: ±0.00 and +3.00.");

  // the walls of the type, per storey
  const ofType = M.wallLines.filter(w => has(w.type, E.wallType) || has(w.name, E.wallType));
  if (!ofType.length) {
    const names = [...new Set(M.wallLines.map(w => w.type).filter(Boolean))];
    add("walltype", false, `Adında "${E.wallType}" geçen bir duvar tipi yok. Dosyadaki duvar tipleri: ${names.join(", ") || "(tipsiz duvarlar)"}. Bir duvar tipini çoğaltıp bu adı verin.`, `No wall type whose name contains "${E.wallType}". Wall types in the file: ${names.join(", ") || "(walls without a type)"}. Duplicate a wall type and give it this name.`);
    return finish(results, M);
  }
  add("walltype", true, `Duvar tipi "${ofType[0].type || ofType[0].name}" bulundu.`, `Wall type "${ofType[0].type || ofType[0].name}" found.`);
  const lowW = ofType.filter(w => w.storey != null && z0 != null && near(w.storey, z0, 1)), upW = ofType.filter(w => w.storey != null && z1 != null && near(w.storey, z1, 1));
  {
    const n = lowW.length, want = E.lowerWalls, ok = n === want;
    add("lowerWalls", ok,
      ok ? `Alt katta ${n} duvar.` : `Alt katta ${n} duvar var, görev ${want} ister.` + (n < want ? " Bir bölme yapılmamış (adım 6) ya da bir kopya eksik olabilir (ayna, öteleme)." : " Bir duvar iki kez çizilmiş ya da fazladan bölünmüş olabilir."),
      ok ? `${n} walls on the lower storey.` : `There are ${n} walls on the lower storey; the task asks for ${want}.` + (n < want ? " A split may be missing (step 6), or a copy (mirror, offset)." : " A wall may be drawn twice, or split once too often."));
  }
  {
    const n = upW.length, want = E.upperWalls, ok = n === want;
    add("upperWalls", ok,
      ok ? `Üst katta ${n} duvar.` : `Üst katta ${n} duvar var, görev ${want} ister.` + (n === 0 ? " İki iç duvar üst kata hizalı yapıştırılmamış (adım 10: seçili katlara)." : " Yalnız iki iç duvarı kopyalayın."),
      ok ? `${n} walls on the upper storey.` : `There are ${n} walls on the upper storey; the task asks for ${want}.` + (n === 0 ? " The two inner walls were not pasted aligned to the upper level (step 10: to selected levels)." : " Copy only the two inner walls."));
  }

  // lines in plan
  const lowL = lowW.filter(w => w.line), unread = lowW.length - lowL.length;
  if (unread) add("lines", false, `${unread} duvarın planı dosyadan okunamadı (ne bir eksen ne okunabilir bir gövde var); onların konumları denetlenmedi.`, `The plan of ${unread} walls could not be read from the file (no axis and no body this checker reads); their positions were not checked.`, "warning");
  const H = lowL.filter(w => w.line.dir === "h"), V = lowL.filter(w => w.line.dir === "v");
  if (!H.length || !V.length) {
    add("orient", false, "Duvarlar planda yatay ve düşey değil: dikdörtgen x ve y doğrultularında çizilmeli (modeli döndürmeyin).", "The walls are not horizontal and vertical in plan: draw the rectangle along x and y (do not turn the model).", unread ? "warning" : "error");
    return finish(results, M);
  }
  const { w: W, d: D } = E.rectangle;
  // the corner: the leftmost long vertical wall, the lowest long horizontal wall
  const longV = V.filter(w => w.line.hi - w.line.lo >= D * 0.4), longH = H.filter(w => w.line.hi - w.line.lo >= W * 0.2);
  const ox = Math.min(...(longV.length ? longV : V).map(w => w.line.at)), oy = Math.min(...(longH.length ? longH : H).map(w => w.line.at));
  const rel = (w) => ({ ...w.line, at: w.line.at - (w.line.dir === "h" ? oy : ox), lo: w.line.lo - (w.line.dir === "h" ? ox : oy), hi: w.line.hi - (w.line.dir === "h" ? ox : oy) });
  const RH = H.map(rel), RV = V.map(rel);
  const on = (list, at, t = tol) => list.filter(l => near(l.at, at, t)).sort((p, q) => p.lo - q.lo);

  // 1.8.b: the rectangle's four sides reach its corners
  {
    const sides = [["bottom", "alt", RH, 0, W], ["top", "üst", RH, D, W], ["left", "sol", RV, 0, D], ["right", "sağ", RV, W, D]];
    const bad = [];
    for (const [en, tr, list, at, len] of sides) {
      const ls = on(list, at).filter(l => l.lo < len - tol && l.hi > tol);
      const lo = ls.length ? Math.min(...ls.map(l => l.lo)) : null, hi = ls.length ? Math.max(...ls.map(l => l.hi)) : null;
      if (!ls.length) bad.push([tr + ": yok", en + ": missing"]);
      else if (!near(lo, 0, endTol) || !near(hi, len, endTol)) bad.push([`${tr}: ${fmtTr(lo)}–${fmtTr(hi)} cm (0–${len} olmalı)`, `${en}: ${fmt(lo)}–${fmt(hi)} cm (should be 0–${len})`]);
    }
    add("corners", !bad.length,
      bad.length ? `Dikdörtgenin kenarları köşelere varmıyor ya da taşıyor: ${bad.map(b => b[0]).join("; ")}. Köşeye kırp/uzat'ı her köşe için kullanın; tıkladığınız parça kalır.` : `Dikdörtgenin dört kenarı köşelerde buluşuyor (${W} × ${D} cm).`,
      bad.length ? `The rectangle's sides do not reach the corners, or run past them: ${bad.map(b => b[1]).join("; ")}. Use trim/extend to corner at every corner; the part you click is the part kept.` : `The rectangle's four sides meet at the corners (${W} × ${D} cm).`);
  }

  // 1.8.b, 1.8.c: the inner wall aligned to grid 2 and extended to both long walls
  {
    const inner = on(RV, E.inner.x);
    if (!inner.length) {
      const others = RV.filter(l => l.at > tol && l.at < W - tol).map(l => l.at);
      add("inner", false, `x = ${E.inner.x} cm'de (2 aksı) bir iç duvar yok${others.length ? "; iç duvarlar x = " + others.map(x => fmtTr(x)).join("; ") + " cm'de" : ""}. Duvarın ortasını 2 aksına hizalayın (adım 3).`,
        `No inner wall at x = ${E.inner.x} cm (grid 2)${others.length ? "; inner walls are at x = " + others.map(x => fmt(x)).join(", ") + " cm" : ""}. Align the wall's centre line to grid 2 (step 3).`);
    } else {
      const l = inner[0], ok = near(l.lo, E.inner.from, endTol) && near(l.hi, E.inner.to, endTol);
      add("inner", ok, ok ? `İç duvar 2 aksında ve iki uzun duvara uzanıyor.` : `İç duvar 2 aksında ama ${fmtTr(l.lo)}–${fmtTr(l.hi)} cm arasında; ${E.inner.from}–${E.inner.to} olmalı. Çok elemana kırp/uzat (üst duvara) ve tek elemana kırp/uzat (alt duvara) adımlarına bakın.`,
        ok ? `The inner wall is on grid 2 and reaches both long walls.` : `The inner wall is on grid 2 but runs ${fmt(l.lo)}–${fmt(l.hi)} cm; it should run ${E.inner.from}–${E.inner.to}. See the trim/extend multiple (to the top wall) and single (to the bottom wall) steps.`);
    }
  }

  // 1.8.c: its offset copy
  {
    const x = E.inner.x + E.offset.dist, ls = on(RV, x);
    if (!ls.length) add("offset", false, `İç duvarın ${E.offset.dist} cm sağında (x = ${x}) bir kopya yok. Öteleme: sayısal, ${E.offset.dist} cm, kopyalayarak, imleç duvarın sağında (adım 4).`,
      `No copy ${E.offset.dist} cm to the right of the inner wall (x = ${x}). Offset: numerical, ${E.offset.dist} cm, as a copy, the cursor on the wall's right (step 4).`);
    else {
      const l = ls[0], ok = near(l.lo, E.offset.from, endTol) && near(l.hi, E.offset.to, endTol);
      add("offset", ok, ok ? `Ötelenmiş kopya x = ${x} cm'de, üst duvara uzanıyor.` : `Ötelenmiş kopya x = ${x} cm'de ama ${fmtTr(l.lo)}–${fmtTr(l.hi)} cm arasında; ${E.offset.from}–${E.offset.to} olmalı (alt ucu yerinde, üst ucu üst duvara uzatılmış).`,
        ok ? `The offset copy is at x = ${x} cm and reaches the top wall.` : `The offset copy is at x = ${x} cm but runs ${fmt(l.lo)}–${fmt(l.hi)} cm; it should run ${E.offset.from}–${E.offset.to} (its lower end where it was, its upper end extended to the top wall).`);
    }
  }

  // 1.8.e: the bottom wall split with a gap; the right wall split without one
  {
    const ls = on(RH, E.gap.y);
    if (ls.length !== 2) add("gap", false, `Alt duvar (y = ${E.gap.y}) ${ls.length} parça; görev aralıkla bölünmüş iki parça ister (adım 6).`, `The bottom wall (y = ${E.gap.y}) is in ${ls.length} pieces; the task asks for two, split with a gap (step 6).`);
    else {
      const g = ls[1].lo - ls[0].hi, ok = Math.abs(g - E.gap.size) <= E.gap.tolerance;
      add("gap", ok, ok ? `Alt duvar iki parça, aralarında ${fmtTr(g)} cm.` : `Alt duvar iki parça ama aralarında ${fmtTr(g)} cm var; ${E.gap.size} cm olmalı. Aralıkla bölerken aralık değerine ${E.gap.size} cm yazın (adım 6).`,
        ok ? `The bottom wall is in two pieces, ${fmt(g)} cm apart.` : `The bottom wall is in two pieces but ${fmt(g)} cm apart; the gap should be ${E.gap.size} cm. When splitting with a gap, type ${E.gap.size} cm as the gap (step 6).`);
    }
    const rs = on(RV, E.split.x);
    if (rs.length !== 2) add("split", false, `Sağ duvar (x = ${E.split.x}) ${rs.length} parça; görev aralıksız bölünmüş iki parça ister (adım 6).`, `The right wall (x = ${E.split.x}) is in ${rs.length} pieces; the task asks for two, split without a gap (step 6).`);
    else {
      const g = rs[1].lo - rs[0].hi, at = (rs[0].hi + rs[1].lo) / 2, okGap = Math.abs(g) <= E.gap.tolerance;
      add("split", okGap, okGap ? `Sağ duvar aralıksız iki parça.` : `Sağ duvarın iki parçası arasında ${fmtTr(g)} cm var; aralıksız bölünmeliydi (aralıksız bölme, aralıkla bölme değil; adım 6).`,
        okGap ? `The right wall is in two pieces with no gap.` : `The right wall's two pieces are ${fmt(g)} cm apart; it should be split with no gap (a plain split, not a split with a gap; step 6).`);
      if (okGap && !near(at, E.split.at, E.split.tolerance)) add("splitAt", false, `Sağ duvar y = ${fmtTr(at)} cm'de bölünmüş; görev ortasını (y = ${E.split.at}) ister.`, `The right wall is split at y = ${fmt(at)} cm; the task asks for its middle (y = ${E.split.at}).`, "warning");
    }
  }

  // columns of a type
  const cols = (code) => M.columns.filter(c => has(c.type?.name ?? "", code) || has(c.name, code));
  const atRel = (c) => [c.at[0] - ox, c.at[1] - oy];

  // 1.8.d: the mirrored wing: a turned column and an arm wall, reflected about the building's middle line
  {
    const m = E.mirror, cs = cols(m.columnType);
    if (cs.length !== 2) add("mirrorColumns", false, `"${m.columnType}" tipinde ${cs.length} kolon var; görev biri ötekinin aynası iki kolon ister (adım 5: kopyalayarak aynalayın).`, `There are ${cs.length} columns of the "${m.columnType}" type; the task asks for two, one the mirror image of the other (step 5: mirror as a copy).`);
    else if (!cs.every(c => c.at)) add("mirrorColumns", false, "Kolonların gövdesi okunamadı; aynalama denetlenmedi.", "The columns' bodies could not be read; the mirror was not checked.", "warning");
    else {
      const [p, q] = cs.map(atRel).sort((u, v) => u[1] - v[1]);
      const ok = near(p[0], q[0]) && near(p[1] + q[1], 2 * m.axis, 2 * tol) && near(q[1] - p[1], 2 * m.half, 2 * tol);
      add("mirrorColumns", ok, ok ? `İki "${m.columnType}" kolonu y = ${m.axis} çizgisine göre simetrik.` : `İki "${m.columnType}" kolonu (${fmtTr(p[0])}; ${fmtTr(p[1])}) ve (${fmtTr(q[0])}; ${fmtTr(q[1])}) cm'de; y = ${m.axis} çizgisine göre simetrik olmalılar: ekseni binanın orta çizgisine çizin.`,
        ok ? `The two "${m.columnType}" columns are symmetric about the line y = ${m.axis}.` : `The two "${m.columnType}" columns are at (${fmt(p[0])}, ${fmt(p[1])}) and (${fmt(q[0])}, ${fmt(q[1])}) cm; they should be symmetric about the line y = ${m.axis}: draw the axis on the building's middle line.`);
      const ts = cs.map(c => c.turn).filter(t => t != null).map(t => Math.round(t * 10) / 10).sort((a, b) => a - b);
      const want = [...m.turns].sort((a, b) => a - b), tok = ts.length === 2 && ts.every((t, i) => Math.abs(t - want[i]) <= m.angleTolerance);
      add("mirrorTurn", tok, tok ? `Kolonlar ${want.join("° ve ")}° dönük: biri ötekinin aynası.` : `Kolonların dönüşü (90°'ye göre) ${ts.join("° ve ") || "?"}°; aynalanan ${m.turns[0]}°'lik bir kolon ${m.turns[1]}° olur. İki kez aynı açı, aynalama yerine kopyalama demektir; ya da ilk kolon döndürülmemiş.`,
        tok ? `The columns are turned ${want.join("° and ")}°: one is the other's mirror image.` : `The columns' turns (modulo 90°) are ${ts.join("° and ") || "?"}°; a ${m.turns[0]}° column mirrored becomes ${m.turns[1]}°. The same angle twice means a copy, not a mirror, or the first column was not turned.`, "warning");
    }
    const arms = RH.filter(l => l.lo >= W - tol && near(l.hi - l.lo, m.armLength, tol)).sort((u, v) => u.at - v.at);
    const okArms = arms.length === 2 && near(arms[0].at + arms[1].at, 2 * m.axis, 2 * tol) && near(arms[1].at - arms[0].at, 2 * m.armHalf, 2 * tol) && near(arms[0].lo, arms[1].lo);
    add("mirrorArms", okArms, okArms ? `Binanın sağındaki iki ${m.armLength} cm'lik kol duvarı y = ${m.axis} çizgisine göre simetrik.` : `Binanın sağında ${m.armLength} cm'lik, y = ${m.axis} çizgisine göre simetrik iki kol duvarı olmalı; bulunan: ${arms.length ? arms.map(l => "y = " + fmtTr(l.at)).join("; ") : "yok"}.`,
      okArms ? `The two ${m.armLength} cm arm walls to the building's right are symmetric about the line y = ${m.axis}.` : `To the building's right there should be two ${m.armLength} cm arm walls, symmetric about the line y = ${m.axis}; found: ${arms.length ? arms.map(l => "y = " + fmt(l.at)).join(", ") : "none"}.`);
  }

  // 1.8.f: a linear and a radial array of columns
  {
    const L = E.linear, cs = cols(L.columnType), pts = cs.map(c => c.at).filter(Boolean);
    if (cs.length !== L.count) add("linear", false, `"${L.columnType}" tipinde ${cs.length} kolon var; doğrusal dizi ilk kolonla birlikte ${L.count} kolon ister; diziyi yaptıktan sonra kolonları sayın (adım 7).`, `There are ${cs.length} columns of the "${L.columnType}" type; the linear array asks for ${L.count}, the first one included; count the columns after making the array (step 7).`);
    else if (pts.length !== cs.length) add("linear", false, "Kolonların gövdesi okunamadı; dizi aralığı denetlenmedi.", "The columns' bodies could not be read; the array's spacing was not checked.", "warning");
    else {
      const dx = Math.max(...pts.map(q => q[0])) - Math.min(...pts.map(q => q[0])), dy = Math.max(...pts.map(q => q[1])) - Math.min(...pts.map(q => q[1]));
      const k = dx >= dy ? 0 : 1, s = pts.map(q => q[k]).sort((a, b) => a - b), gaps = s.slice(1).map((v, i) => v - s[i]);
      const straight = Math.min(dx, dy) <= tol, ok = straight && gaps.every(g => near(g, L.spacing));
      add("linear", ok, ok ? `${L.count} "${L.columnType}" kolonu bir doğru üzerinde, ${L.spacing} cm arayla.` : `${L.count} "${L.columnType}" kolonu ${straight ? "bir doğru üzerinde ama aralıkları " + gaps.map(g => fmtTr(g)).join("; ") + " cm" : "bir doğru üzerinde değil"}; ${L.spacing} cm olmalı. İkinci üyenin uzaklığını (aralığı) yazın (adım 7).`,
        ok ? `${L.count} "${L.columnType}" columns in a line, ${L.spacing} cm apart.` : `The ${L.count} "${L.columnType}" columns are ${straight ? "in a line, but " + gaps.map(g => fmt(g)).join(", ") + " cm apart" : "not in a line"}; they should be ${L.spacing} cm apart. Type the second member's distance, the spacing (step 7).`);
    }
    const R = E.radial, rs = cols(R.columnType), rp = rs.map(c => c.at).filter(Boolean);
    if (rs.length !== R.count) add("radial", false, `"${R.columnType}" tipinde ${rs.length} kolon var; dairesel dizi ${R.count} ister.`, `There are ${rs.length} columns of the "${R.columnType}" type; the radial array asks for ${R.count}.`);
    else if (rp.length !== rs.length) add("radial", false, "Kolonların gövdesi okunamadı; dairesel dizi denetlenmedi.", "The columns' bodies could not be read; the radial array was not checked.", "warning");
    else {
      const cx = rp.reduce((a, q) => a + q[0], 0) / rp.length, cy = rp.reduce((a, q) => a + q[1], 0) / rp.length;
      const rad = rp.map(q => Math.hypot(q[0] - cx, q[1] - cy)), ang = rp.map(q => Math.atan2(q[1] - cy, q[0] - cx) * 180 / Math.PI).sort((a, b) => a - b);
      const steps = ang.map((a, i) => ((i + 1 < ang.length ? ang[i + 1] : ang[0] + 360) - a));
      const step = 360 / R.count, ok = rad.every(r => near(r, R.radius)) && steps.every(d => Math.abs(d - step) <= R.angleTolerance);
      add("radial", ok, ok ? `${R.count} "${R.columnType}" kolonu ${R.radius} cm yarıçaplı bir çemberde, ${fmtTr(step)}° arayla.` : `${R.count} "${R.columnType}" kolonunun ortak merkeze uzaklıkları ${rad.map(r => fmtTr(r)).join("; ")} cm, aralarındaki açılar ${steps.map(d => fmtTr(d)).join("; ")}°; ${R.radius} cm ve ${fmtTr(step)}° olmalı. Dönme merkezini çemberin ortasına taşıyın ve iki üye arasındaki açıyı ${fmtTr(step)}° verin (adım 7).`,
        ok ? `${R.count} "${R.columnType}" columns on a circle of radius ${R.radius} cm, ${fmt(step)}° apart.` : `The ${R.count} "${R.columnType}" columns are ${rad.map(r => fmt(r)).join(", ")} cm from their common centre, ${steps.map(d => fmt(d)).join(", ")}° apart; they should be ${R.radius} cm and ${fmt(step)}°. Move the centre of rotation to the circle's centre and give ${fmt(step)}° between two members (step 7).`);
    }
  }

  // 1.8.g: the scaled wall
  {
    const S = E.scaled, ls = RH.filter(l => l.at > D + endTol);
    if (!ls.length) add("scaled", false, `Binanın üstünde (y > ${D}) yatay bir duvar yok; ölçeklenecek duvarı y = ${S.y}'de çizin (adım 8).`, `No horizontal wall above the building (y > ${D}); draw the wall to be scaled at y = ${S.y} (step 8).`);
    else {
      const l = ls[0], len = l.hi - l.lo, ok = near(len, S.length);
      add("scaled", ok, ok ? `Ölçeklenen duvar ${fmtTr(len)} cm: ${S.before} cm'nin iki katı.` : `Binanın üstündeki duvar ${fmtTr(len)} cm; ${S.before} cm'lik duvar 2 kat ölçeklenince ${S.length} cm olur.` + (near(len, S.before) ? " Ölçekleme adımı yapılmamış görünüyor." : ""),
        ok ? `The scaled wall is ${fmt(len)} cm: twice ${S.before} cm.` : `The wall above the building is ${fmt(len)} cm; the ${S.before} cm wall scaled by 2 is ${S.length} cm.` + (near(len, S.before) ? " The scale step seems to be missing." : ""));
      if (ok && !(near(l.at, S.y, endTol) && near(l.lo, S.from, tol))) add("scaledAt", false, `Ölçeklenen duvar (${fmtTr(l.lo)}; ${fmtTr(l.at)}) noktasından başlıyor; görev başlangıcı (${S.from}; ${S.y}) olan duvarı başlangıcı merkez alarak ölçekler.`, `The scaled wall starts at (${fmt(l.lo)}, ${fmt(l.at)}); the task scales the wall that starts at (${S.from}, ${S.y}) about its start.`, "warning");
    }
  }

  // 1.8.h: the two inner walls pasted aligned to the upper level: same plan positions
  if (upW.length) {
    const ul = upW.filter(w => w.line && w.line.dir === "v").map(w => w.line.at - ox).sort((a, b) => a - b);
    const ok = ul.length === E.pasted.xs.length && ul.every((x, i) => near(x, E.pasted.xs[i]));
    add("pastedAt", ok, ok ? `Üst kattaki duvarlar alttakilerle aynı yerde (x = ${E.pasted.xs.join("; ")}).` : `Üst kattaki duvarlar x = ${ul.map(x => fmtTr(x)).join("; ") || "?"} cm'de; alttaki iç duvarlarla aynı yerde (x = ${E.pasted.xs.join("; ")}) olmalı: hizalı yapıştırma planda yeri değiştirmez.`,
      ok ? `The walls on the upper storey are where the lower ones are (x = ${E.pasted.xs.join(", ")}).` : `The walls on the upper storey are at x = ${ul.map(x => fmt(x)).join(", ") || "?"} cm; they should be where the lower inner walls are (x = ${E.pasted.xs.join(", ")}): pasting aligned keeps the plan position.`, "warning");
  }
  return finish(results, M);
}

const MIRRORS = { "08-modify-tools": [checkMirror08, MIRROR_08] };
export function checkLessonP2aA(text, expect) {
  const m = MIRRORS[expect?.lesson]; if (!m) throw new Error("no check for lesson " + (expect && expect.lesson));
  return m[0](text, { ...m[1], ...expect });
}
