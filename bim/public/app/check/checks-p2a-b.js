// Checks for the mirror tasks of lessons 11, 12 and 13 (bim/lessons/11-text-tags, 12-dimensions-details,
// 13-schedules). Pure JS, no DOM: runs in node (each lesson's check.mjs) and in the browser (check/index.html, through
// lessons.js), with the shape of ifccheck.js's checks: {ok, results: [{id, ok, severity, msg: {tr, en}}], facts}.
//
//   readDelimited(text)          -> {delimiter, qualifier, rows: string[][]}: a delimited text file (a schedule export)
//                                   whose field delimiter (tab, semicolon, comma or space) and text qualifier (", '
//                                   or none) are found from its first lines
//   number(text)                 -> a number from a cell ("1 400 mm", "0,9", "2.5 m²"), or null
//   checkSchedule(text, spec)    -> checks one schedule file against one file of a lesson's expectations
//   whichFile(text, expect)      -> which of the lesson's files a text is (by its headings, then its values)
//   checkScheduleLesson(text, expect) -> whichFile, then checkSchedule; a lesson with two files is passed when each
//                                   of its files passes
//   wallLines(step)              -> every wall's axis as a plan line in cm, with its type's name
//   checkMirror12(text, expect)  -> lesson 12's IFC4 check: six parallel walls of a type, equally spaced, one span
//                                   typed, one locked distance
//   checkLessonP2aB(text, expect) -> the check for expect.lesson (IFC or delimited text)
//   MIRROR_11, MIRROR_12, MIRROR_13 -> what each mirror task asks for (the lessons' expect.json hold the same values;
//                                   bim/tests/lesson-p2a-b-checks.test.mjs keeps them equal)
//   report(result, lang)         -> plain text, one line per check (ifccheck.js)
//
// What another program writes in a schedule export beyond the options its export dialog names (extra title rows,
// units after numbers, heading words in another language) was not confirmed on a page, so the reader is lenient: the
// heading row is found by its words; a column whose heading is not found is found by its values (a warning); rows
// with one filled cell (a title, a group header or footer) are skipped (a warning). Lengths are compared in whichever
// of mm, cm or m the file uses.
//
// IFC attribute positions (0-based here; the documentation counts from 1) were read on 2026-12-28 in the IFC4 ADD2 TC1
// documentation, standards.buildingsmart.org (lesson 12's sources.md, rows C201-C206). The schedule export's options
// (field delimiter tab, space, comma or semicolon; text qualifier single quote, double quote or none; one header row)
// are those of the other program's help page on exporting a schedule (lesson 11's sources.md, row A218).
//
// This file is part of the tool's site: it never names a particular program (bim/tests/brand.test.mjs).
import { readStep, ifcModel, report } from "./ifccheck.js";
export { report };

const lower = (s) => String(s ?? "").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
const fmt = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString();
const fmtTr = (x, d = 1) => fmt(x, d).replace(".", ",");
const item = (id, ok, severity, tr, en) => ({ id, ok, severity: ok ? "ok" : severity, msg: { tr, en } });
const finish = (results, facts) => ({ ok: results.every(r => r.ok || r.severity !== "error"), results, facts });

// ---------- delimited text ----------

const DELIMS = ["\t", ";", ",", " "];
const DELIM_NAME = { "\t": ["sekme", "tab"], ";": ["noktalı virgül", "semicolon"], ",": ["virgül", "comma"], " ": ["boşluk", "space"] };
function splitLine(line, delim, q) {
  const out = []; let cur = "", inQ = false, quoted = false, i = 0;
  while (i < line.length) {
    const c = line[i];
    if (q && c === q) {
      if (inQ && line[i + 1] === q) { cur += q; i += 2; continue; }
      inQ = !inQ; quoted = true; i++; continue;
    }
    if (!inQ && c === delim) {
      if (delim === " " && !quoted && cur === "") { i++; continue; }   // a run of spaces is one delimiter
      out.push(cur); cur = ""; quoted = false; i++; continue;
    }
    cur += c; i++;
  }
  if (!(delim === " " && cur === "" && !quoted)) out.push(cur);
  return out.map(s => s.trim());
}
export function readDelimited(text) {
  const lines = String(text ?? "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim() !== "");
  const head = lines.slice(0, 12);
  // the qualifier: the quote that opens or closes the most fields
  const count = (q) => head.reduce((n, l) => n + (l.match(new RegExp("(^|[\\t;, ])" + q + "|" + q + "($|[\\t;, ])", "g")) ?? []).length, 0);
  const dq = count('"'), sq = count("'");
  const qualifier = dq >= 2 && dq >= sq ? '"' : sq >= 2 ? "'" : "";
  // the delimiter: of tab, semicolon, comma and space (in that order of preference), the one that splits the most
  // lines into the same number (> 1) of fields
  let delimiter = "\t", best = -Infinity;
  for (const d of DELIMS) {
    const n = head.map(l => splitLine(l, d, qualifier).length);
    const freq = new Map(); for (const k of n) if (k > 1) freq.set(k, (freq.get(k) || 0) + 1);
    if (!freq.size) continue;
    const steady = Math.max(...freq.values());
    const score = steady * 10 - DELIMS.indexOf(d);
    if (score > best) { best = score; delimiter = d; }
  }
  return { delimiter, qualifier, rows: lines.map(l => splitLine(l, delimiter, qualifier)) };
}

// a number from a cell: a unit and thousands spaces dropped, either decimal separator
export function number(text) {
  let s = String(text ?? "").replace(/[\u00a0\u202f ]/g, "").replace(/(mm|cm|m²|m2|m³|m3|m|°)$/i, "");
  if (!/^[-+]?[\d.,]+$/.test(s)) return null;
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (s.includes(",")) s = s.replace(",", ".");
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

// does a cell hold an expected value? kind "text": equal after trimming; "contains": the cell contains it (any case);
// "number": equal; "length": equal in mm, cm or m (the value is given in cm). A list is a choice of values.
function cellMatches(cell, want, kind, tol = 0.5) {
  if (Array.isArray(want)) return want.some(w => cellMatches(cell, w, kind, tol));
  if (kind === "number") { const v = number(cell); return v != null && Math.abs(v - want) <= tol; }
  if (kind === "length") { const v = number(cell); return v != null && [[10, 5], [1, tol], [0.01, 0.005]].some(([f, t]) => Math.abs(v - want * f) <= t); }
  if (kind === "contains") return lower(cell).includes(lower(want));
  return String(cell ?? "").trim() === String(want);
}
const shown = (want) => (Array.isArray(want) ? want.join(" / ") : String(want));

// the heading row (the first of the first six rows that holds a heading word) and each column's index
function locate(rows, spec) {
  const words = (c) => c.headings.map(lower);
  let headRow = -1;
  for (let r = 0; r < Math.min(rows.length, 6) && headRow < 0; r++) if (rows[r].some(cell => spec.columns.some(c => words(c).includes(lower(cell))))) headRow = r;
  // no heading word (another language, say): the heading row is the last row before the first expected value that
  // fills as many cells as a heading row would (at least two, or one for a one-column schedule)
  if (headRow < 0) {
    const first = rows.findIndex(r => spec.rows.some(er => r.some(cell => cellMatches(cell, er[0], spec.columns[0].kind))));
    for (let r = first - 1; r >= 0 && headRow < 0; r--) if (rows[r].filter(c => c !== "").length >= Math.min(2, spec.columns.length)) headRow = r;
  }
  const cols = {}, byValue = [], width = Math.max(...rows.map(r => r.length));
  spec.columns.forEach((c, ci) => {
    const i = headRow >= 0 ? rows[headRow].findIndex(cell => words(c).includes(lower(cell))) : -1;
    if (i >= 0) { cols[c.key] = i; return; }
    // by its values: the column where the most expected values are found
    let bestI = -1, bestN = 0;
    for (let j = 0; j < width; j++) {
      if (Object.values(cols).includes(j)) continue;
      const n = spec.rows.filter(er => rows.some((r, k) => k > headRow && cellMatches(r[j], er[ci], c.kind))).length;
      if (n > bestN) { bestN = n; bestI = j; }
    }
    if (bestI >= 0) { cols[c.key] = bestI; byValue.push(c.headings[0]); }
  });
  return { headRow, cols, byValue };
}

export function checkSchedule(text, spec) {
  const results = [], facts = {}, t = spec.title, hint = spec.hints ?? {};
  const { delimiter, qualifier, rows } = readDelimited(text);
  facts.delimiter = delimiter; facts.qualifier = qualifier; facts.lines = rows.length;
  if (rows.length < 2) {
    results.push(item("read", false, "error",
      `${t.tr}: dosyada bir başlık satırı ve satırlar okunamadı. Listeyi sınırlandırılmış metin olarak dışa aktarın (alan ayırıcı sekme, metin niteleyici çift tırnak).`,
      `${t.en}: no heading row and rows could be read in the file. Export the schedule as delimited text (field delimiter tab, text qualifier double quote).`));
    return finish(results, facts);
  }
  results.push(item("read", true, "error", `${t.tr}: ${rows.length} satır okundu (ayırıcı: ${DELIM_NAME[delimiter][0]}).`, `${t.en}: ${rows.length} lines read (delimiter: ${DELIM_NAME[delimiter][1]}).`));
  const { headRow, cols, byValue } = locate(rows, spec);
  facts.headRow = headRow; facts.cols = cols;
  const missing = spec.columns.filter(c => cols[c.key] == null);
  if (missing.length) {
    const names = missing.map(c => c.headings[0]).join(", "), namesTr = missing.map(c => c.headings[1] ?? c.headings[0]).join(", ");
    results.push(item("columns", false, "error",
      `${t.tr}: şu alan(lar) listede bulunamadı: ${namesTr}. Liste özelliklerinin Alanlar sekmesinden ekleyin.`,
      `${t.en}: these field(s) were not found in the schedule: ${names}. Add them on the Fields tab of the schedule's properties.`));
    return finish(results, facts);
  }
  const headOk = headRow >= 0 && !byValue.length;
  results.push(item("headings", headOk, "warning",
    headOk ? `${t.tr}: başlıklar bulundu (${spec.columns.map(c => rows[headRow][cols[c.key]]).join(", ")}).` : `${t.tr}: ${headRow >= 0 ? "şu sütunlar başlıklarından değil değerlerinden bulundu: " + byValue.join(", ") : "başlık satırı bulunamadı; sütunlar değerlerinden bulundu"}. Sütun başlıklarını dışa aktarmayı seçin (bir satır).`,
    headOk ? `${t.en}: headings found (${spec.columns.map(c => rows[headRow][cols[c.key]]).join(", ")}).` : `${t.en}: ${headRow >= 0 ? "these columns were found by their values, not their headings: " + byValue.join(", ") : "no heading row found; the columns were found by their values"}. Choose to export the column headers (one row).`));
  // data rows: after the heading row; rows with one filled cell (a title, a group header or footer) are skipped
  const body = rows.slice(headRow + 1).filter(r => r.some(c => c !== ""));
  const skipped = spec.columns.length > 1 ? body.filter(r => r.filter(c => c !== "").length < 2) : [];
  const data = body.filter(r => !skipped.includes(r));
  facts.rows = data.length; facts.skipped = skipped.length;
  if (skipped.length) results.push(item("skipped", false, "warning",
    `${t.tr}: tek hücreli ${skipped.length} satır (bir başlık, grup başlığı ya da altlığı) atlandı.`,
    `${t.en}: ${skipped.length} row(s) with one filled cell (a title, a group header or footer) skipped.`));
  const keyCol = spec.columns[0], val = (r, c) => r[cols[c.key]] ?? "";
  // each expected row, found by its first column
  const used = new Set(), found = [];
  for (const er of spec.rows) {
    const k = data.findIndex((r, i) => !used.has(i) && cellMatches(val(r, keyCol), er[0], keyCol.kind));
    if (k >= 0) used.add(k);
    found.push(k >= 0 ? k : null);
  }
  const lost = spec.rows.filter((er, i) => found[i] == null).map(er => shown(er[0]));
  const extra = data.filter((r, i) => !used.has(i)).map(r => val(r, keyCol) || r.filter(Boolean).join(" "));
  const rowsOk = !lost.length && !extra.length;
  results.push(item("rows", rowsOk, "error",
    rowsOk ? `${t.tr}: ${spec.rows.length} satır, beklenenler.` : `${t.tr}: ${data.length} satır var, ${spec.rows.length} bekleniyor.${lost.length ? " Bulunamayan: " + lost.join(", ") + "." : ""}${extra.length ? " Fazla: " + extra.join(", ") + "." : ""}${hint.rows ? " " + hint.rows.tr : ""}`,
    rowsOk ? `${t.en}: ${spec.rows.length} rows, the expected ones.` : `${t.en}: ${data.length} row(s), ${spec.rows.length} expected.${lost.length ? " Not found: " + lost.join(", ") + "." : ""}${extra.length ? " Extra: " + extra.join(", ") + "." : ""}${hint.rows ? " " + hint.rows.en : ""}`));
  // the other columns' values
  if (spec.columns.length > 1) {
    const wrong = [];
    spec.rows.forEach((er, i) => {
      if (found[i] == null) return;
      const r = data[found[i]];
      spec.columns.forEach((c, j) => { if (j > 0 && !cellMatches(val(r, c), er[j], c.kind)) wrong.push({ row: shown(er[0]), col: c.headings[0], colTr: c.headings[1] ?? c.headings[0], got: val(r, c), want: shown(er[j]) }); });
    });
    results.push(item("values", !wrong.length, "error",
      !wrong.length ? `${t.tr}: değerler doğru.` : `${t.tr}: ` + wrong.map(w => `${w.row} satırında ${w.colTr} "${w.got}", beklenen ${w.want}`).join("; ") + "." + (hint.values ? " " + hint.values.tr : ""),
      !wrong.length ? `${t.en}: the values are right.` : `${t.en}: ` + wrong.map(w => `in row ${w.row}, ${w.col} is "${w.got}", expected ${w.want}`).join("; ") + "." + (hint.values ? " " + hint.values.en : "")));
  }
  // the order of the rows
  if (spec.ordered && rowsOk) {
    const ok = found.every((k, i) => i === 0 || k > found[i - 1]);
    const want = spec.rows.map(r => shown(r[0])).join(", ");
    results.push(item("order", ok, "error",
      ok ? `${t.tr}: sıra doğru.` : `${t.tr}: satırlar beklenen sırada değil (${want}).${hint.order ? " " + hint.order.tr : ""}`,
      ok ? `${t.en}: the order is right.` : `${t.en}: the rows are not in the expected order (${want}).${hint.order ? " " + hint.order.en : ""}`));
  }
  return finish(results, facts);
}

export function whichFile(text, expect) {
  const { rows } = readDelimited(text), heads = rows.slice(0, 6).flat().map(lower);
  let best = expect.files[0], bestScore = -1;
  for (const f of expect.files) {
    const h = f.columns.filter(c => c.headings.some(w => heads.includes(lower(w)))).length;
    const v = f.rows.filter(er => rows.some(r => r.some(cell => cellMatches(cell, er[0], f.columns[0].kind)))).length;
    const score = h * 100 + v * 10 - f.columns.length;
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return best;
}
export function checkScheduleLesson(text, expect) {
  const f = whichFile(text, expect), r = checkSchedule(text, f), others = expect.files.filter(x => x !== f);
  r.results.unshift(item("file", true, "warning",
    `Bu dosya: ${f.title.tr}.${others.length ? " Görev için öteki dosyayı da denetleyin: " + others.map(x => x.title.tr).join(", ") + "." : ""}`,
    `This file: ${f.title.en}.${others.length ? " For the task, check the other file too: " + others.map(x => x.title.en).join(", ") + "." : ""}`));
  r.facts.file = f.file;
  return r;
}

// ---------- IFC: wall axes in plan ----------

const isRef = (v) => v && typeof v === "object" && "ref" in v;
const num = (v) => (typeof v === "number" ? v : v && typeof v === "object" && "value" in v ? num(v.value) : null);
const str = (v) => (typeof v === "string" ? v : v && typeof v === "object" && "value" in v ? str(v.value) : null);
const refs = (v) => (Array.isArray(v) ? v.filter(isRef) : isRef(v) ? [v] : []);
const ID = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + (a[2] ?? 0) * (b[2] ?? 0);
const unit = (a) => { const l = Math.hypot(...a); return l > 1e-12 ? a.map(x => x / l) : null; };
const vec = (a) => (Array.isArray(a) ? [num(a[0]) ?? 0, num(a[1]) ?? 0, num(a[2]) ?? 0] : null);
const apply = (f, p) => [0, 1, 2].map(i => f[0][i] + f[1][i] * p[0] + f[2][i] * p[1] + f[3][i] * (p[2] ?? 0));
const applyDir = (f, d) => [0, 1, 2].map(i => f[1][i] * d[0] + f[2][i] * d[1] + f[3][i] * d[2]);
const compose = (outer, inner) => [apply(outer, inner[0]), applyDir(outer, inner[1]), applyDir(outer, inner[2]), applyDir(outer, inner[3])];
// IfcAxis2Placement3D: 1 Location, 2 Axis, 3 RefDirection; IfcAxis2Placement2D: 1 Location, 2 RefDirection
function axisFrame(step, e) {
  if (!e) return ID;
  const o = vec(step.get(e.args[0])?.args[0]) ?? [0, 0, 0];
  if (e.type === "IFCAXIS2PLACEMENT2D") { const x = unit(vec(step.get(e.args[1])?.args[0]) ?? [1, 0, 0]) ?? [1, 0, 0]; return [o, x, [-x[1], x[0], 0], [0, 0, 1]]; }
  const z = unit(vec(step.get(e.args[1])?.args[0]) ?? [0, 0, 1]) ?? [0, 0, 1];
  let x = vec(step.get(e.args[2])?.args[0]) ?? (Math.abs(z[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  x = unit(x.map((v, i) => v - dot(x, z) * z[i])) ?? [1, 0, 0];
  return [o, x, cross(z, x), z];
}
// IfcLocalPlacement: 1 PlacementRelTo, 2 RelativePlacement
function placementFrame(step, pl, depth = 0) {
  const p = step.get(pl);
  if (!p || p.type !== "IFCLOCALPLACEMENT" || depth > 32) return ID;
  return compose(placementFrame(step, p.args[0], depth + 1), axisFrame(step, step.get(p.args[1])));
}
// the plan points of a body item (an extrusion's profile, or a face set's vertices) in the frame f
function bodyPoints(step, it, f, k = 0) {
  if (!it || k > 8) return [];
  if (it.type === "IFCBOOLEANCLIPPINGRESULT" || it.type === "IFCBOOLEANRESULT") return bodyPoints(step, step.get(it.args[1]), f, k + 1);
  if (it.type === "IFCEXTRUDEDAREASOLID") {
    const g = compose(f, axisFrame(step, step.get(it.args[1]))), prof = step.get(it.args[0]);
    if (prof?.type === "IFCRECTANGLEPROFILEDEF") {
      const pf = compose(g, axisFrame(step, step.get(prof.args[2]))), X = (num(prof.args[3]) ?? 0) / 2, Y = (num(prof.args[4]) ?? 0) / 2;
      return [[-X, -Y], [X, -Y], [X, Y], [-X, Y]].map(q => apply(pf, [q[0], q[1], 0]));
    }
    if (prof?.type === "IFCARBITRARYCLOSEDPROFILEDEF") { const c = step.get(prof.args[2]); return refs(c?.args[0]).map(r => apply(g, vec(step.get(r)?.args[0]) ?? [0, 0, 0])); }
    return [];
  }
  if (it.type === "IFCTRIANGULATEDFACESET" || it.type === "IFCPOLYGONALFACESET") { const c = step.get(it.args[0]); return (Array.isArray(c?.args[0]) ? c.args[0] : []).map(q => apply(f, vec(q))); }
  return [];
}
// every wall: its type's name and its axis as a plan line [[x, y], [x, y]] in cm. From its 'Axis' representation
// (IfcProductDefinitionShape 3 Representations; IfcShapeRepresentation 2 RepresentationIdentifier, 4 Items; an
// IfcPolyline's 1 Points) or, when it has none, the long middle line of its body's plan outline
export function wallLines(step) {
  const model = ifcModel(step), len = model.facts.lengthFactor * 100;
  return model.walls.map(w => {
    const e = step.byId.get(w.id), f = placementFrame(step, e.args[5]), shape = step.get(e.args[6]);
    let line = null, from = null;
    for (const r of refs(shape?.args[2])) {
      const rep = step.get(r);
      if (!rep || (str(rep.args[1]) ?? "") !== "Axis") continue;
      for (const i of refs(rep.args[3])) {
        const c = step.get(i);
        if (c?.type !== "IFCPOLYLINE") continue;
        const pts = refs(c.args[0]).map(p => apply(f, vec(step.get(p)?.args[0]) ?? [0, 0, 0]));
        if (pts.length >= 2) { line = [pts[0], pts[pts.length - 1]]; from = "axis"; }
      }
    }
    if (!line) {
      const pts = [];
      for (const r of refs(shape?.args[2])) { const rep = step.get(r); if ((str(rep?.args[1]) ?? "") === "Body") for (const i of refs(rep.args[3])) pts.push(...bodyPoints(step, step.get(i), f)); }
      if (pts.length >= 3) {
        let best = null;
        for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!best || l > best.l) best = { a, b, l }; }
        const d = unit([best.b[0] - best.a[0], best.b[1] - best.a[1], 0]), n = [-d[1], d[0]];
        const ts = pts.map(p => p[0] * d[0] + p[1] * d[1]), ss = pts.map(p => p[0] * n[0] + p[1] * n[1]);
        const s = (Math.min(...ss) + Math.max(...ss)) / 2, t0 = Math.min(...ts), t1 = Math.max(...ts);
        line = [[d[0] * t0 + n[0] * s, d[1] * t0 + n[1] * s], [d[0] * t1 + n[0] * s, d[1] * t1 + n[1] * s]]; from = "body";
      }
    }
    return { id: w.id, type: w.type?.name ?? "", name: w.name, line: line ? line.map(p => [p[0] * len, p[1] * len]) : null, from };
  });
}

// ---------- lesson 12: equal spacing, a typed span, a locked distance ----------

export const MIRROR_12 = {
  lesson: "12-dimensions-details",
  wallType: "L12-WALL",
  walls: 6,
  span: 1400,
  locked: 100,
  tolerance: 1,
};
export function checkMirror12(text, expect = MIRROR_12) {
  const results = [], facts = {};
  let step;
  try { step = readStep(text); } catch (e) { return finish([item("read", false, "error", "Dosya okunamadı: " + e.message, "The file could not be read: " + e.message)], facts); }
  const schema = String(step.schema ?? "");
  results.push(item("schema", /^IFC4/i.test(schema), "error", `Şema: ${schema || "?"} (IFC4 bekleniyor).`, `Schema: ${schema || "?"} (IFC4 expected).`));
  const all = wallLines(step), want = lower(expect.wallType);
  const walls = all.filter(w => lower(w.type).includes(want) || lower(w.name).includes(want));
  facts.walls = walls.length; facts.allWalls = all.length;
  const nOk = walls.length === expect.walls;
  results.push(item("walls", nOk, "error",
    `${expect.wallType} tipinde ${walls.length} duvar (${expect.walls} bekleniyor).` + (nOk ? "" : walls.length ? " Bir duvar eksik ya da iki kez çizilmiş." : " Duvar tipini çoğaltıp adlandırdınız mı?"),
    `${walls.length} wall(s) of the type ${expect.wallType} (${expect.walls} expected).` + (nOk ? "" : walls.length ? " A wall is missing or drawn twice." : " Did you duplicate and name the wall type?")));
  if (!nOk || walls.some(w => !w.line)) return finish(results, facts);
  const dir = (w) => unit([w.line[1][0] - w.line[0][0], w.line[1][1] - w.line[0][1], 0]);
  const d0 = dir(walls[0]), n = [-d0[1], d0[0]];
  const parallel = walls.every(w => Math.abs(Math.abs(dot(dir(w), d0)) - 1) < 1e-3);
  results.push(item("parallel", parallel, "error", parallel ? "Duvarlar paralel." : "Duvarlar paralel değil: altı duvar da aynı yönde çizilir.", parallel ? "The walls are parallel." : "The walls are not parallel: all six are drawn in one direction."));
  if (!parallel) return finish(results, facts);
  // positions along the walls' normal, from the end where the short (locked) gap is last
  let pos = walls.map(w => ((w.line[0][0] + w.line[1][0]) / 2) * n[0] + ((w.line[0][1] + w.line[1][1]) / 2) * n[1]).sort((a, b) => a - b);
  if (pos[1] - pos[0] < pos[5] - pos[4]) pos = pos.map(x => -x).reverse();
  pos = pos.map(x => x - pos[0]);
  facts.positions = pos.map(x => Math.round(x * 10) / 10);
  const tol = expect.tolerance, gaps = [1, 2, 3, 4].map(i => pos[i] - pos[i - 1]), span = pos[4], locked = pos[5] - pos[4];
  const spanOk = Math.abs(span - expect.span) <= tol, eqOk = gaps.every(g => Math.abs(g - span / 4) <= tol), lockOk = Math.abs(locked - expect.locked) <= tol;
  const g = gaps.map(x => fmt(x)).join(", "), gTr = gaps.map(x => fmtTr(x)).join("; ");
  results.push(item("span", spanOk, "error",
    spanOk ? `Birinci ile beşinci duvarın eksenleri arası ${fmtTr(span)} cm.` : `Birinci ile beşinci duvarın eksenleri arası ${fmtTr(span)} cm, ${expect.span} cm bekleniyor: beşinci duvarı seçip toplam ölçünün değerini ${expect.span} yazın.`,
    spanOk ? `The first to the fifth wall, axis to axis: ${fmt(span)} cm.` : `The first to the fifth wall, axis to axis: ${fmt(span)} cm, ${expect.span} cm expected: select the fifth wall and type ${expect.span} into the overall dimension.`));
  results.push(item("equal", eqOk, "error",
    eqOk ? `İlk beş duvar eşit aralıklı (${gTr} cm).` : `İlk beş duvarın aralıkları eşit değil (${gTr} cm): çok parçalı ölçüde EQ açık mı?`,
    eqOk ? `The first five walls are equally spaced (${g} cm).` : `The gaps of the first five walls are not equal (${g} cm): is EQ on in the multi-segment dimension?`));
  results.push(item("locked", lockOk, "error",
    lockOk ? `Altıncı duvar beşinciden ${fmtTr(locked)} cm uzakta: kilit tuttu.` : `Altıncı duvar beşinciden ${fmtTr(locked)} cm uzakta, ${expect.locked} cm bekleniyor: bu ölçü, beşinci duvar taşınmadan önce kilitlenmeliydi.`,
    lockOk ? `The sixth wall is ${fmt(locked)} cm from the fifth: the lock held.` : `The sixth wall is ${fmt(locked)} cm from the fifth, ${expect.locked} cm expected: that dimension had to be locked before the fifth wall moved.`));
  const fromBody = walls.filter(w => w.from === "body").length;
  if (fromBody) results.push(item("axis", false, "warning", `${fromBody} duvarın ekseni dosyada yok; gövdesinden bulundu.`, `${fromBody} wall(s) have no axis in the file; it was found from the body.`));
  return finish(results, facts);
}

// ---------- the lessons' schedule files ----------

const H = {
  mark: ["Mark", "İşaret"],
  number: ["Number", "Numara"],
  name: ["Name", "Ad"],
  familyType: ["Family and Type", "Aile ve tip"],
  width: ["Width", "Genişlik"],
  count: ["Count", "Adet"],
};
export const MIRROR_11 = {
  lesson: "11-text-tags",
  files: [
    { file: "doors", title: { tr: "L11 kapı listesi", en: "L11 door schedule" },
      columns: [{ key: "mark", headings: H.mark, kind: "text" }],
      rows: [["D-01"], ["D-02"], ["D-03"]],
      hints: { rows: { tr: "Kapı numaralarını etiketlerinde D-01, D-02, D-03 yaptınız mı?", en: "Did you make the door numbers D-01, D-02, D-03 in their tags?" } } },
    { file: "rooms", title: { tr: "L11 mahal listesi", en: "L11 room schedule" },
      columns: [{ key: "number", headings: H.number, kind: "text" }, { key: "name", headings: H.name, kind: "text" }],
      rows: [["101", ["Office", "Ofis"]], ["102", ["Store", "Depo"]]],
      hints: { rows: { tr: "Mahal numaralarını mahal etiketlerinde 101 ve 102 yaptınız mı?", en: "Did you make the room numbers 101 and 102 in their room tags?" } } },
  ],
};
export const MIRROR_13 = {
  lesson: "13-schedules",
  files: [
    { file: "doors", title: { tr: "L13 kapı listesi (özet)", en: "L13 door schedule (summary)" }, ordered: true,
      columns: [{ key: "familyType", headings: H.familyType, kind: "contains" }, { key: "width", headings: H.width, kind: "length" }, { key: "count", headings: H.count, kind: "number" }],
      rows: [["L13-D80", 80, 2], ["L13-D90", 90, 3]],
      hints: {
        rows: { tr: "Her tip bir satır olmalı: her örneği ayrı satırda gösterme kapalı, Aile ve tip ile sıralı.", en: "One row per type: Itemize every instance off, sorted by Family and Type." },
        values: { tr: "Adetler 2 ve 3 değilse süzgeç eksik olabilir (üst katın kapıları da sayılıyor).", en: "If the counts are not 2 and 3, the filter may be missing (the doors of the upper level are counted too)." },
        order: { tr: "Aile ve tip artan sırada olmalı.", en: "Family and Type, ascending." } } },
    { file: "windows", title: { tr: "L13 pencere listesi", en: "L13 window schedule" }, ordered: true,
      columns: [{ key: "mark", headings: H.mark, kind: "text" }, { key: "familyType", headings: H.familyType, kind: "contains" }],
      rows: [["W-01", "L13-W120"], ["W-02", "L13-W120"], ["W-03", "L13-W60"], ["W-04", "L13-W60"]],
      hints: {
        rows: { tr: "İşaretleri listenin hücrelerinde W-01 … W-04 yaptınız mı? Her örnek ayrı satırda olmalı.", en: "Did you type the marks W-01 … W-04 into the schedule's cells? Every instance on its own row." },
        order: { tr: "İşarete göre artan sırada olmalı.", en: "Sorted by Mark, ascending." } } },
  ],
};

const CHECK = { "11-text-tags": checkScheduleLesson, "12-dimensions-details": checkMirror12, "13-schedules": checkScheduleLesson };
export const MIRRORS_P2A_B = { "11-text-tags": MIRROR_11, "12-dimensions-details": MIRROR_12, "13-schedules": MIRROR_13 };
export function checkLessonP2aB(text, expect) {
  const f = CHECK[expect?.lesson];
  if (!f) throw new Error("no check for lesson " + expect?.lesson);
  return f(text, expect);
}
// the check page's entries for these lessons (lessons.js adds them to its list): accept, the files the page takes
export const LESSONS_P2A_B = [
  { id: "11-text-tags", n: "11", accept: ".txt,.csv", name: { tr: "Yazılar ve etiketler (iki liste, TXT)", en: "Text and tags (two schedules, TXT)" } },
  { id: "12-dimensions-details", n: "12", accept: ".ifc", name: { tr: "Ölçüler ve ayrıntılar (IFC)", en: "Dimensions and details (IFC)" } },
  { id: "13-schedules", n: "13", accept: ".txt,.csv", name: { tr: "Listeler (iki liste, TXT)", en: "Schedules (two schedules, TXT)" } },
];
