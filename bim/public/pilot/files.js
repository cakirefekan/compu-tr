// The pilot form's files (bim/pilot/legal-requirements.json F-OWN-FILES-ONLY, F-PEOPLE-FIELDS, F-NO-SCREENSHOTS):
// pure, DOM-free. The form uses it before a file goes into the saved zip; scripts/pilot-import.mjs uses it again on
// the instructor's computer (I-AUDIT).
//   kindOf(name, bytes) -> {kind: "project" | "ifc" | "pdf" | "text" | "csv"} | {refused: reason key}
//     only the tool's own exports: its project file (.json, format "compu-bim" with its guid, families and
//     elements), its IFC (FILE_NAME written by bim.compu.tr), its sheet PDF (Creator bim.compu.tr) and its schedule
//     or sheet list text as the tool writes it (bim/public/app/schedule.js toText: every cell in double quotes; .txt
//     tab separated, .csv comma separated). Pictures and everything else are refused.
//   peopleOf(kind, bytes) -> [{where, key, value}]   the filled people fields and the project name
//   clearFile(kind, bytes, label) -> {data, cleared: [what]}   people fields replaced by MARK, the project name by label
//   auditOf(kind, bytes) -> [{where, value}]   what still looks personal (filled people fields, e-mail addresses,
//     file paths), for the import
// The people fields are the portfolio's (bim/public/app/portfolio/collect.js PEOPLE; bim/tests/pilot-form.test.mjs
// keeps the two lists the same). A cleared field gets MARK, not an empty text, so that a check that a field is filled
// (lesson 18's project information) reads the student's work as it was. A PDF's pages cannot be cleared here (their
// text is packed): the form says so, and clears only the document information (Author; Title is the project name).
export const MARK = "***";
export const MAX_BYTES = 25 * 1024 * 1024;
// all the attached files of one zip together (our rule, as the portfolio's: bim/README.md "Düzey 3")
export const MAX_TOTAL = 100 * 1024 * 1024;
export const PEOPLE = {
  sheet: ["drawnBy", "checkedBy", "designedBy", "approvedBy"],
  info: ["author", "clientName", "projectAddress", "organizationName", "organizationDescription"],
  revision: ["issuedTo", "issuedBy"],
};
// the column titles of a people field in the tool's texts (strings-p2b.js tb.f.*, param.*, ui.sh.r.*), both languages
export const PEOPLE_COLUMNS = ["çizen", "kontrol eden", "tasarlayan", "onaylayan", "işveren", "proje adresi", "kuruluş adı", "kuruluş açıklaması", "hazırlayan", "kime verildi", "kime", "veren",
  "drawn by", "checked by", "designed by", "approved by", "client name", "project address", "organisation name", "organisation description", "author", "issued to", "issued by"];
// a column title is a people field's in either language (Turkish letters lower-cased the Turkish way, English the plain way)
export const isPeopleColumn = (h) => { const t = String(h ?? "").trim(); return PEOPLE_COLUMNS.includes(t.toLocaleLowerCase("tr")) || PEOPLE_COLUMNS.includes(t.toLowerCase()); };
const filled = (v) => typeof v === "string" && v.trim() !== "" && v !== MARK;
const dec = (b) => new TextDecoder("utf-8").decode(b);
const enc = (s) => new TextEncoder().encode(s);
const latin = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
const u8 = (x) => (x instanceof Uint8Array ? x : Uint8Array.from(x ?? []));
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z0-9.-]+/;
// a path (C:\..., \\server, /Users/..., /home/...); in STEP a backslash is written twice
const PATHLIKE = /[A-Za-z]:(\\\\|\\|\/)|\\\\\\\\|(^|[\\/])(Users|home|Documents and Settings)[\\/]/i;

// a line as the tool writes it: every cell in double quotes ("" inside), cells joined by d
const toolLine = (d) => new RegExp('^"(?:[^"]|"")*"(?:' + (d === "\t" ? "\\t" : d) + '"(?:[^"]|"")*")*$');
export const delimiterOf = (kind) => (kind === "csv" ? "," : "\t");
export function kindOf(name, bytes) {
  const n = String(name ?? "").toLowerCase(), b = u8(bytes);
  const ext = (/\.([a-z0-9]+)$/.exec(n) || [])[1] || "";
  if (/^(png|jpe?g|gif|webp|bmp|heic|heif|tiff?|svg)$/.test(ext)) return { refused: "picture" };
  if (b.length > MAX_BYTES) return { refused: "tooBig" };
  if (!b.length) return { refused: "empty" };
  const head = latin(b.subarray(0, 4096));
  if (ext === "pdf") return head.startsWith("%PDF-") && /\/Creator\s*\(bim\.compu\.tr\)/.test(latin(b)) ? { kind: "pdf" } : { refused: "notOurs" };
  if (ext === "ifc") return /^\s*ISO-10303-21;/.test(head) && /FILE_NAME\s*\([^;]*'bim\.compu\.tr'/.test(head) ? { kind: "ifc" } : { refused: "notOurs" };
  if (ext === "json") {
    try { const o = JSON.parse(dec(b)); return o && o.format === "compu-bim" && typeof o.guid === "string" && Array.isArray(o.families) && Array.isArray(o.elements) ? { kind: "project" } : { refused: "notOurs" }; }
    catch { return { refused: "notOurs" }; }
  }
  if (ext === "txt" || ext === "csv") {
    const kind = ext === "csv" ? "csv" : "text", t = dec(b).replace(/^\uFEFF/, ""), re = toolLine(delimiterOf(kind));
    const lines = t.split(/\r?\n/), full = lines.filter(l => l !== "");
    const ok = lines[0] !== "" && full.length > 0 && full.every(l => re.test(l)) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/.test(t);
    return ok ? { kind } : { refused: "notOurs" };
  }
  return { refused: "notOurs" };
}

// ---------- the project file ----------
function projectPeople(p) {
  const out = [];
  for (const s of p.sheets || []) for (const k of PEOPLE.sheet) if (filled(s.values?.[k])) out.push({ where: "sheet " + s.number, key: k, value: s.values[k] });
  for (const k of PEOPLE.info) if (filled(p.info?.[k])) out.push({ where: "project", key: k, value: p.info[k] });
  for (const r of p.revisions || []) for (const k of PEOPLE.revision) if (filled(r[k])) out.push({ where: "revision " + r.id, key: k, value: r[k] });
  return out;
}
const blank = (o, keys) => ({ ...o, ...Object.fromEntries(keys.filter(k => filled(o[k])).map(k => [k, MARK])) });
function clearProject(text, label) {
  const p = JSON.parse(text), found = projectPeople(p), cleared = found.map(f => f.where + " " + f.key), q = { ...p };
  if (p.sheets) q.sheets = p.sheets.map(s => ({ ...s, values: blank(s.values || {}, PEOPLE.sheet) }));
  if (p.info) q.info = blank(p.info, PEOPLE.info);
  if (p.revisions) q.revisions = p.revisions.map(r => blank(r, PEOPLE.revision));
  if (typeof p.name === "string" && p.name !== label) { q.name = label; cleared.push("project name"); }
  return { text: JSON.stringify(q, null, 1) + "\n", cleared };
}

// ---------- IFC (STEP) ----------
// what counts as personal (IFC4: IfcPerson "represents an individual human being"): every string of IfcPerson,
// IfcOrganization, IfcPostalAddress, IfcTelecomAddress, IfcActorRole, IfcActor and IfcOccupant; FILE_NAME's author,
// organisation and authorisation; a property whose name says it holds a person; any string with a path or an
// e-mail address. The project name: IfcProject's Name and LongName, and FILE_NAME's name. Geometry, types, levels,
// quantities and GlobalIds stay, so the lesson checkers read a cleared file as they read the original.
const PERSONAL = new Set(["IFCPERSON", "IFCORGANIZATION", "IFCPOSTALADDRESS", "IFCTELECOMADDRESS", "IFCACTORROLE", "IFCACTOR", "IFCOCCUPANT"]);
const PERSON_PROP = /author|client|owner|organi[sz]ation|person|user|e-?mail|phone|address|designer|drawn|checked|approved|issued|creator|yazar|hazırlayan|çizen|cizen|kontrol eden|onaylayan|tasarlayan|işveren|isveren|müşteri|musteri/i;
function endOfString(t, i) { i++; while (i < t.length) { if (t[i] === "'") { if (t[i + 1] === "'") { i += 2; continue; } return i + 1; } i++; } return t.length; }
function closeOf(t, i) {
  let d = 0;
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === "'") { i = endOfString(t, i) - 1; continue; }
    if (c === "/" && t[i + 1] === "*") { const j = t.indexOf("*/", i + 2); i = j < 0 ? t.length : j + 1; continue; }
    if (c === "(") d++;
    else if (c === ")" && --d === 0) return i;
  }
  return -1;
}
function topArgs(t, open) {
  const close = closeOf(t, open), out = []; let d = 0, from = open + 1;
  for (let i = open + 1; i < close; i++) {
    const c = t[i];
    if (c === "'") { i = endOfString(t, i) - 1; continue; }
    if (c === "(") d++; else if (c === ")") d--;
    else if (c === "," && d === 0) { out.push([from, i]); from = i + 1; }
  }
  out.push([from, close]);
  return out;
}
// a STEP string's text as a person reads it: '' is ', \\ is \, \X2\hhhh…\X0\ are letters beyond ASCII (core/ifcstep.js writes them)
const stepDecode = (raw) => raw.replace(/\\X2\\((?:[0-9A-Fa-f]{4})+)\\X0\\/g, (m, h) => String.fromCharCode(...h.match(/..../g).map(x => parseInt(x, 16)))).replace(/''/g, "'").replace(/\\\\/g, "\\");
// every string literal in t[a, b): [[from, to, text]]
function strings(t, a, b) {
  const out = [];
  for (let i = a; i < b; i++) {
    if (t[i] === "'") { const e = endOfString(t, i); out.push([i, e, stepDecode(t.slice(i + 1, e - 1))]); i = e - 1; }
    else if (t[i] === "/" && t[i + 1] === "*") { const j = t.indexOf("*/", i + 2); i = j < 0 ? b : j + 1; }
  }
  return out;
}
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
function instances(t) {
  const out = [], ds = t.search(/\bDATA\s*;/);
  if (ds < 0) return out;
  const re = /#\d+\s*=\s*([A-Za-z0-9_]+)\s*\(/y;
  for (let i = ds; i < t.length; i++) {
    const c = t[i];
    if (c === "'") { i = endOfString(t, i) - 1; continue; }
    if (c === "/" && t[i + 1] === "*") { const j = t.indexOf("*/", i + 2); i = j < 0 ? t.length : j + 1; continue; }
    if (c !== "#") continue;
    re.lastIndex = i; const m = re.exec(t);
    if (!m) continue;
    const open = re.lastIndex - 1, close = closeOf(t, open);
    if (close < 0) break;
    out.push({ type: m[1].toUpperCase(), open, close });
    i = close;
  }
  return out;
}
function fileNameArgs(t) {
  const hs = t.search(/\bHEADER\s*;/), ds = t.search(/\bDATA\s*;/);
  if (hs < 0) return null;
  const re = /FILE_NAME\s*\(/gi; re.lastIndex = hs; const m = re.exec(t);
  if (!m || (ds >= 0 && m.index > ds)) return null;
  const args = topArgs(t, re.lastIndex - 1);
  return args.length >= 7 ? args : null;
}
// every personal or project-name string of an IFC: [{from, to, value, where, key, name}] (name: the project name)
function ifcFields(t) {
  const out = [], seen = new Set();
  const add = (a, b, value, where, key, name = false) => { if (!seen.has(a) && value !== "" && value !== MARK) { seen.add(a); out.push({ from: a, to: b, value, where, key, name }); } };
  const fn = fileNameArgs(t);
  if (fn) {
    for (const [a, b, s] of strings(t, fn[0][0], fn[0][1])) add(a, b, s, "FILE_NAME", "name", true);
    for (const [k, key] of [[2, "author"], [3, "organization"], [6, "authorization"]]) for (const [a, b, s] of strings(t, fn[k][0], fn[k][1])) add(a, b, s, "FILE_NAME", key);
  }
  for (const ins of instances(t)) {
    if (PERSONAL.has(ins.type)) { for (const [a, b, s] of strings(t, ins.open, ins.close)) add(a, b, s, ins.type, "text"); continue; }
    if (ins.type === "IFCPROJECT") {
      const args = topArgs(t, ins.open);
      for (const [k, key] of [[2, "name"], [5, "longName"]]) if (args[k]) for (const [a, b, s] of strings(t, args[k][0], args[k][1])) add(a, b, s, "IFCPROJECT", key, true);
      if (args[3]) for (const [a, b, s] of strings(t, args[3][0], args[3][1])) add(a, b, s, "IFCPROJECT", "description");
    } else if (ins.type === "IFCPROPERTYSINGLEVALUE") {
      const args = topArgs(t, ins.open), name = strings(t, args[0][0], args[0][1])[0]?.[2] ?? "";
      if (PERSON_PROP.test(name) && args[2]) for (const [a, b, s] of strings(t, args[2][0], args[2][1])) add(a, b, s, "property " + name, "value");
    }
  }
  for (const [a, b, s] of strings(t, 0, t.length)) if (PATHLIKE.test(s) || EMAIL.test(s)) add(a, b, s, PATHLIKE.test(s) ? "path" : "e-mail", "text");
  return out;
}
function clearIfc(text, label) {
  const t = String(text), edits = [], cleared = [];
  for (const f of ifcFields(t)) {
    const s = f.name ? (f.where === "FILE_NAME" ? label + ".ifc" : label) : MARK;
    if (f.value !== s) { edits.push([f.from, f.to, q(s)]); cleared.push(f.where + " " + f.key); }
  }
  edits.sort((x, y) => y[0] - x[0]);
  let out = t;
  for (const [a, b, s] of edits) out = out.slice(0, a) + s + out.slice(b);
  return { text: out, cleared };
}

// ---------- PDF: the document information, in place (the cross-reference offsets stay right) ----------
// /Author (literal or hex) and XMP dc:creator are blanked; /Title (the project name) becomes the label when it fits
// in the same bytes, padded with spaces after the string (a PDF allows white space there), else it is blanked.
// Only the document information dictionary's /Title (the one followed by /Creator), not a bookmark's.
const PDFSTR = String.raw`(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]*>)`;
const pdfText = (s) => {
  if (s[0] === "<") {
    const hex = s.slice(1, -1).replace(/\s+/g, ""), b = hex.match(/../g)?.map(h => parseInt(h, 16)) ?? [];
    if (b[0] === 0xfe && b[1] === 0xff) { let o = ""; for (let i = 2; i + 1 < b.length; i += 2) o += String.fromCharCode((b[i] << 8) | b[i + 1]); return o; }
    return String.fromCharCode(...b);
  }
  return s.slice(1, -1).replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (m, c) => ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" }[c] ?? (/^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) : c)));
};
function pdfFields(s) {
  const out = [];
  for (const m of s.matchAll(new RegExp(String.raw`<<\s*/Title\s*` + PDFSTR + String.raw`\s*/Creator`, "g"))) {
    const raw = m[1], at = m.index + m[0].indexOf(raw), value = pdfText(raw);
    if (value.trim()) out.push({ at, raw, value, where: "PDF", key: "title" });
  }
  for (const m of s.matchAll(new RegExp(String.raw`/Author\s*` + PDFSTR, "g"))) {
    const raw = m[1], at = m.index + m[0].length - raw.length, value = pdfText(raw);
    if (value.trim()) out.push({ at, raw, value, where: "PDF", key: "author" });
  }
  for (const m of s.matchAll(/<dc:creator>([\s\S]*?)<\/dc:creator>/g)) { const v = m[1].replace(/<[^>]*>/g, "").trim(); if (v) out.push({ at: m.index + 12, raw: m[1], value: v, where: "PDF XMP", key: "creator", xmp: true }); }
  return out;
}
function clearPdf(bytes, label) {
  const b = Uint8Array.from(bytes), s = latin(b), cleared = [];
  for (const f of pdfFields(s)) {
    const n = f.raw.length;
    let put;
    if (f.xmp) put = f.raw.replace(/(^|>)([^<]*)/g, (x, g, txt) => g + " ".repeat(txt.length));
    else if (f.key === "title" && /^[\x20-\x7e]*$/.test(label) && label.replace(/[\\()]/g, "").length + 2 <= n) put = ("(" + label.replace(/[\\()]/g, "") + ")").padEnd(n, " ");
    else put = f.raw[0] === "<" ? "<" + "".padEnd(n - 2, " ") + ">" : "()".padEnd(n, " ");
    if (put === f.raw) continue;
    for (let i = 0; i < n; i++) b[f.at + i] = put.charCodeAt(i);
    cleared.push(f.where + " " + f.key);
  }
  return { bytes: b, cleared };
}

// ---------- text (a schedule or a sheet list): the columns whose title is a people field ----------
// a line's cells as written (quotes kept), split at d outside double quotes
function cellsOf(line, d) {
  const out = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { cur += c; if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } }
    else if (c === '"') { q = true; cur += c; }
    else if (c === d) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}
const unq = (c) => c.trim().replace(/^"([\s\S]*)"$/, "$1").replace(/""/g, '"');
function textPeople(t, d) {
  const lines = t.replace(/^\uFEFF/, "").split(/\r?\n/), head = cellsOf(lines[0] || "", d).map(c => unq(c).trim());
  const cols = head.map((h, i) => [h, i]).filter(([h]) => isPeopleColumn(h));
  const out = [];
  for (const [h, i] of cols) for (const line of lines.slice(1)) { const v = unq(cellsOf(line, d)[i] ?? ""); if (filled(v)) out.push({ where: "column " + h, key: h, value: v }); }
  return { lines, cols, out };
}
function clearText(text, d) {
  const bom = text.startsWith("\uFEFF") ? "\uFEFF" : "", { lines, cols, out } = textPeople(text, d), idx = new Set(cols.map(([, i]) => i));
  if (!out.length) return { text, cleared: [] };
  const next = lines.map((line, n) => n === 0 || !line ? line : cellsOf(line, d).map((c, i) => idx.has(i) && filled(unq(c)) ? (/^\s*"/.test(c) ? '"' + MARK + '"' : MARK) : c).join(d));
  return { text: bom + next.join(text.includes("\r\n") ? "\r\n" : "\n"), cleared: [...new Set(out.map(o => o.where))] };
}
const isText = (kind) => kind === "text" || kind === "csv";

export function peopleOf(kind, bytes) {
  const b = u8(bytes);
  if (kind === "project") { const p = JSON.parse(dec(b)); return [...(typeof p.name === "string" && p.name ? [{ where: "project", key: "name", value: p.name }] : []), ...projectPeople(p)]; }
  if (kind === "ifc") return ifcFields(dec(b)).map(({ where, key, value }) => ({ where, key, value }));
  if (kind === "pdf") return pdfFields(latin(b)).map(({ where, key, value }) => ({ where, key, value }));
  if (isText(kind)) return textPeople(dec(b), delimiterOf(kind)).out;
  return [];
}
export function clearFile(kind, bytes, label) {
  const b = u8(bytes);
  if (kind === "project") { const r = clearProject(dec(b), label); return { data: enc(r.text), cleared: r.cleared }; }
  if (kind === "ifc") { const r = clearIfc(dec(b), label); return { data: enc(r.text), cleared: r.cleared }; }
  if (kind === "pdf") { const r = clearPdf(b, label); return { data: r.bytes, cleared: r.cleared }; }
  if (isText(kind)) { const r = clearText(dec(b), delimiterOf(kind)); return { data: enc(r.text), cleared: r.cleared }; }
  return { data: b, cleared: [] };
}
// what still looks personal: people fields with a value (not MARK), and e-mail addresses and paths anywhere in the
// file (a PDF: its uncompressed parts only). The project name is not listed: it is the instructor's call.
export function auditOf(kind, bytes) {
  const b = u8(bytes), bad = [], seen = (v) => bad.some(x => x.value.includes(v));
  let all;
  if (kind === "pdf") { all = latin(b); for (const f of pdfFields(all)) if (f.key !== "title") bad.push({ where: f.where + " " + f.key, value: f.value }); }
  else {
    all = dec(b);
    if (kind === "project") { try { for (const f of projectPeople(JSON.parse(all))) bad.push({ where: f.where + " " + f.key, value: f.value }); } catch { bad.push({ where: "project file", value: "not JSON" }); } }
    if (kind === "ifc") for (const f of ifcFields(all)) if (!f.name) bad.push({ where: f.where + " " + f.key, value: f.value });
    if (isText(kind)) for (const f of textPeople(all, delimiterOf(kind)).out) bad.push({ where: f.where, value: f.value });
  }
  for (const m of all.matchAll(new RegExp(EMAIL.source, "g"))) if (!seen(m[0])) bad.push({ where: "e-mail address", value: m[0] });
  if (kind !== "pdf") for (const m of all.matchAll(/(?:\b[A-Za-z]:\\{1,2}|\/(?:Users|home)\/)[^\s'"\t,;)]+/g)) if (!seen(m[0])) bad.push({ where: "path", value: m[0] });
  return bad;
}
