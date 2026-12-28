// compu.tr core: several files as one .zip, without a library. The files are stored, not packed (drawings and
// models of this size are small enough, and every program opens it). Pure: runs in node.
//   zip([{name: "02_dxf/M-01.dxf", data: string | Uint8Array}], {date}) -> Uint8Array
// Names are UTF-8 (flag 11), so that Turkish letters survive macOS and Windows; text is written as UTF-8.
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
// a part of a file's name that every system takes: no \ / : * ? " < > |, no dot or space at its end, no CON or NUL
export function safeName(s, or = "dosya") {
  const x = String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\\/:*?"<>|]+/g, " ").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80).replace(/[-.]+$/, "");
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(x) ? x + "_" : x || or;
}
// the project's part of a downloaded file's name: plain ASCII, so that every browser and system saves it as written
// ("İki katlı ev" -> "iki-katli-ev"; a browser that cannot take a letter puts "_" in its place).
// keepCase: for a sheet's number, "M-02", whose capitals are part of it.
const TRL = { ı: "i", İ: "I", ğ: "g", Ğ: "G", ş: "s", Ş: "S", ç: "c", Ç: "C", ö: "o", Ö: "O", ü: "u", Ü: "U", â: "a", Â: "A", î: "i", Î: "I", û: "u", Û: "U" };
export function fileSlug(s, or = "model", { keepCase = false } = {}) {
  let x = String(s ?? "").replace(/[ıİğĞşŞçÇöÖüÜâÂîÎûÛ]/g, c => TRL[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!keepCase) x = x.toLowerCase();
  x = x.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return x || (or === "" ? "" : fileSlug(or, "model"));
}
export function zip(files, { date = new Date() } = {}) {
  const enc = new TextEncoder(), taken = new Set(), list = [];
  for (const f of files) {
    // no way out of the folder, no two of one name (also where big and small letters are the same)
    let name = String(f.name).replace(/\\/g, "/").split("/").filter(p => p && p !== "." && p !== "..").join("/") || "dosya";
    const dot = name.lastIndexOf(".") > name.lastIndexOf("/") ? name.lastIndexOf(".") : name.length, stem = name.slice(0, dot), ext = name.slice(dot);
    for (let i = 2; taken.has(name.toLowerCase()); i++) name = `${stem}-${i}${ext}`;
    taken.add(name.toLowerCase());
    const data = typeof f.data === "string" ? enc.encode(f.data) : f.data; list.push({ name: enc.encode(name), data, crc: crc32(data) });
  }
  // (the times of a zip begin in 1980 and count two seconds)
  const y = Math.min(2107, Math.max(1980, date.getFullYear())), day = ((y - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(), time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const size = list.reduce((s, f) => s + 30 + 46 + 2 * f.name.length + f.data.length, 22);
  if (list.length > 65535 || size > 0xffffffff) throw new Error("too large for a zip");
  const out = new Uint8Array(size), view = new DataView(out.buffer); let at = 0;
  const w2 = (x) => { view.setUint16(at, x, true); at += 2; }, w4 = (x) => { view.setUint32(at, x, true); at += 4; }, put = (b) => { out.set(b, at); at += b.length; };
  const facts = (f) => { w2(20); w2(0x800); w2(0); w2(time); w2(day); w4(f.crc); w4(f.data.length); w4(f.data.length); w2(f.name.length); w2(0); };
  for (const f of list) { f.at = at; w4(0x04034b50); facts(f); put(f.name); put(f.data); }
  const start = at;
  for (const f of list) { w4(0x02014b50); w2(20); facts(f); w2(0); w2(0); w2(0); w4(0); w4(f.at); put(f.name); }
  const len = at - start; w4(0x06054b50); w2(0); w2(0); w2(list.length); w2(list.length); w4(len); w4(start); w2(0);
  return out;
}
