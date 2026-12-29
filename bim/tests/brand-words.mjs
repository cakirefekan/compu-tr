// The one list of names the BIM path never uses (the user's decision, 2026-12-29): another BIM program, its maker, the
// certification bodies and their sites, the program's own file types. Kept here only, written in base64 so that this
// file does not hold the words itself; every test that checks for them imports this (bim/tests/brand.test.mjs scans
// every file under bim/ with it).
const words = (s) => s.split(" ").map(w => Buffer.from(w, "base64").toString("utf8"));
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// names and the two certification titles, in any case, anywhere (also inside a longer word or an address)
const NAMES = words("cmV2aXQ= YXV0b2Rlc2s= Y2VydGlwb3J0 cGVhcnNvbg== Y2VydGlmaWVkIHVzZXI= Y2VydGlmaWVkIHByb2Zlc3Npb25hbA==");
// abbreviations and file types: a whole word in any case (capitals, small letters or mixed), or a file extension
// (a dot and the type, also at the end of a longer name)
const ABBR = words("QUNV QUNQ UlZU UkZB UlRF"), EXT = words("cnZ0 cmZh cnRl");
const SRC_I = NAMES.map(esc).join("|");
const SRC_C = [...ABBR.map(w => "(?<![\\p{L}\\p{N}])" + w + "(?![\\p{L}\\p{N}])"), ...EXT.map(w => "\\." + w + "(?![\\p{L}\\p{N}])")].join("|");
// Before matching, a text is folded so that a name cannot come back in disguise: compatibility forms (NFKC: full-width
// letters, ligatures), the Turkish dotted capital and dotless small i (U+0130, U+0131) read as I and i, and
// characters that do not show (zero-width space, joiners, marks, soft hyphen, word joiner, BOM) are dropped.
const HIDDEN = /[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/g;
export const fold = (text) => text.normalize("NFKC").replace(/\u0130/g, "I").replace(/\u0131/g, "i").replace(HIDDEN, "");
// how many times a text names one of them (0 when clean). binary: names only, unfolded (compressed bytes can hold any
// letters)
export function brandCount(text, binary = false) {
  if (binary) return (text.match(new RegExp(SRC_I, "gi")) || []).length;
  const t = fold(text);
  return (t.match(new RegExp(SRC_I, "giu")) || []).length + (t.match(new RegExp(SRC_C, "giu")) || []).length;
}
export const names = (text) => brandCount(text) > 0;
// Disguised forms of every word on the list, made here so that no other file holds them: brand.test.mjs checks that
// each one is caught. Turkish capitals (dotted İ for i), the dotless ı, a zero-width space and a soft hyphen inside
// the word, full-width letters, small letters for the abbreviations, capitals for the file types.
export function disguises() {
  const tr = (w) => w.toUpperCase().replace(/I/g, "\u0130"), mid = (w, c) => w.slice(0, 2) + c + w.slice(2);
  const fw = (w) => [...w].map(ch => /[a-z]/i.test(ch) ? String.fromCharCode(ch.charCodeAt(0) + 0xFEE0) : ch).join("");
  return [
    ...NAMES.flatMap(w => [tr(w), w.replace(/i/g, "\u0131"), mid(w, "\u200B"), mid(w, "\u00AD"), mid(w, "\u2060"), fw(w), "x" + w + "y"]),
    ...ABBR.flatMap(w => [w.toLowerCase() + " dosyası", w[0] + w.slice(1).toLowerCase(), mid(w, "\u200B")]),
    ...EXT.flatMap(w => ["plan." + w.toUpperCase(), "a." + w, "the ." + w + " file"]),
  ];
}
