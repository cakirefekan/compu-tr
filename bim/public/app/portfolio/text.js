// The portfolio's words and small helpers that the HTML (html.js) and the PDF (pages.js) share. Pure.
import { t } from "../i18n.js";

export const LIMIT = 25 * 1024 * 1024;   // the size above which the dialog warns (our rule: an e-mail attachment's usual limit)
// the size above which a portfolio is not made at all (our rule, twice LIMIT): the builder adds up what it has drawn so
// far and stops before the HTML, the PDF and the zip are put together, so that a very big choice cannot exhaust the
// browser's memory (a page of 64 MB took about 0.7 GB to build); the dialog says to choose fewer sheets or views
export const HARD_LIMIT = 2 * LIMIT;
// the direction controls of bidirectional text (U+202A-U+202E, U+2066-U+2069, U+200E, U+200F, U+061C): a name typed
// with them could show its letters in another order; they are taken out of every text the portfolio shows
export const clean = (s) => String(s ?? "").replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f\u061c]/g, "");
export const esc = (s) => clean(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// (the day on this computer's calendar, as the zip's times: the student's own date)
export const isoDate = (d) => (d instanceof Date && !isNaN(d) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");
export function sizeText(n, lang) {
  const [v, u] = n >= 1024 * 1024 ? [n / 1024 / 1024, "MB"] : n >= 1024 ? [n / 1024, "kB"] : [n, "B"];
  const s = u === "B" ? String(n) : v.toFixed(v < 10 ? 1 : 0);
  return (lang === "tr" ? s.replace(".", ",") : s) + " " + u;
}
const utf8 = (s) => new TextEncoder().encode(s);
export function base64(bytes) {
  const u8 = typeof bytes === "string" ? utf8(bytes) : bytes;
  if (typeof Buffer !== "undefined") return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString("base64");
  let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export const dataUri = (type, bytes) => `data:${type};base64,${base64(bytes)}`;
// an SVG picture as a data: address without base64 (a quarter smaller), for an attribute in single quotes: only the
// characters that would end the attribute (an apostrophe), start an entity or a fragment, or be dropped by the address
// parser (line breaks, tabs) are %-escaped
export const svgUri = (svg) => "data:image/svg+xml," + String(svg).replace(/[%#'&\r\n\t]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
export const byteLength = (x) => (typeof x === "string" ? utf8(x).length : x.length);
// what a project's part shows, in words
export function shows(P, lang) {
  const out = [];
  if (P.sheets.length) out.push(t("pf.sheets", {}, lang) + " (" + P.sheets.length + ")");
  if (P.views.length || P.snapshots.length) out.push(t("pf.views", {}, lang) + " (" + (P.views.length + P.snapshots.length) + ")");
  if (P.schedules.length) out.push(t("pf.schedules", {}, lang) + " (" + P.schedules.length + ")");
  if (P.ifc) out.push("IFC");
  if (P.check) out.push(t("pf.brief", {}, lang));
  if (P.history) out.push(t("pf.doc.history", {}, lang));
  if (P.reflection) out.push(t("pf.doc.reflection", {}, lang));
  return out.join(", ") || t("pf.nothing", {}, lang);
}
// the personal fields as typed (trimmed; an empty one is not shown)
export const personalOf = (x = {}) => Object.fromEntries(["name", "school", "contact"].map(k => [k, String(x[k] ?? "").trim().slice(0, 200)]));
export const mark = (r) => (r.severity === "ok" ? "√" : r.severity === "warning" ? "!" : "×");
// one criterion of a capstone brief's automatic evidence (lesson 18's rubric), in words and as a mark
export const evidenceText = (c, T) => (c.checks ? T(c.ok ? "pf.cap.held" : "pf.cap.notHeld", { n: c.checks }) : T("pf.cap.none"));
export const evidenceMark = (c) => (c.checks ? (c.ok ? "√" : "×") : "!");
