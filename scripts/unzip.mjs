// A small zip reader for the pilot's scripts and tests (scripts/pilot-import.mjs): the other half of compu.tr core's
// zip.js, which writes stored entries. Node only (deflated entries go through zlib). Not part of core.
//   unzip(bytes) -> [{name, data: Uint8Array}]
// Reads the central directory; stored (0) and deflated (8) entries; a folder entry is skipped. A name that climbs out
// of the zip (.., an absolute path, a drive letter) is refused, so that no caller can be led to write outside its
// folder. Each entry's CRC-32 is checked.
import { inflateRawSync } from "node:zlib";
import { crc32 } from "../core/zip.js";

export const MAX_ENTRIES = 2000, MAX_TOTAL = 512 * 1024 * 1024;
export function unzip(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("not a zip file");
  const count = v.getUint16(e + 10, true); let at = v.getUint32(e + 16, true), total = 0;
  if (count > MAX_ENTRIES) throw new Error("too many entries");
  const dec = new TextDecoder("utf-8"), out = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > b.length || v.getUint32(at, true) !== 0x02014b50) throw new Error("a broken zip directory");
    const method = v.getUint16(at + 10, true), crc = v.getUint32(at + 16, true), csize = v.getUint32(at + 20, true), usize = v.getUint32(at + 24, true);
    const nlen = v.getUint16(at + 28, true), xlen = v.getUint16(at + 30, true), clen = v.getUint16(at + 32, true), off = v.getUint32(at + 42, true);
    const name = dec.decode(b.subarray(at + 46, at + 46 + nlen));
    at += 46 + nlen + xlen + clen;
    if (name.endsWith("/")) continue;
    if (/(^|[\\/])\.\.([\\/]|$)/.test(name) || /^[\\/]/.test(name) || /^[A-Za-z]:/.test(name) || name.includes("\0")) throw new Error("a zip entry outside the zip: " + name);
    if ((total += usize) > MAX_TOTAL) throw new Error("the zip is too big when opened");
    if (off + 30 > b.length || v.getUint32(off, true) !== 0x04034b50) throw new Error("a broken zip entry: " + name);
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = b.subarray(start, start + csize);
    let data;
    if (method === 0) data = raw.slice();
    else if (method === 8) data = new Uint8Array(inflateRawSync(raw, { maxOutputLength: Math.max(1, usize) }));
    else throw new Error("a zip entry packed in a way this reader cannot open: " + name);
    if (crc32(data) !== crc) throw new Error("a damaged zip entry (CRC): " + name);
    out.push({ name, data });
  }
  return out;
}
