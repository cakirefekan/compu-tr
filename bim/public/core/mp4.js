// compu.tr core: an MP4 file (ISO BMFF) for one video track, without a library. Pure: runs in node.
//   mp4({ codec, width, height, timescale, samples, description, colorSpace }) -> { parts: [Uint8Array], size, duration }
//     codec: the WebCodecs string ("avc1.640028", "vp09.00.10.08", "av01.0.08M.08")
//     samples: [{ data: Uint8Array, key: bool, pts, dur }] in decode order; pts and dur in timescale units
//     description: the encoder's decoderConfig.description (avcC for H.264; av1C for AV1 where given)
//     colorSpace: the encoder's decoderConfig.colorSpace ({primaries, transfer, matrix, fullRange})
// The moov comes before the mdat ("faststart"): a player can start while the file still loads. One sample
// per chunk, so each stco (co64 past 4 GB) entry is the start of one frame. new Blob(parts) is the file.
const enc = new TextEncoder();
const u8 = (n) => [n & 255], u16 = (n) => [(n >>> 8) & 255, n & 255], u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const u64 = (n) => [...u32(Math.floor(n / 2 ** 32)), ...u32(n >>> 0)];
const s32 = (n) => u32(n >>> 0);
const fourcc = (s) => [...enc.encode(s)];
// a box: its size, its type, its content (numbers, arrays of numbers, Uint8Arrays or other boxes, flattened)
function box(type, ...content) {
  const parts = content.flat(Infinity);
  let n = 0; for (const p of parts) n += p instanceof Uint8Array ? p.length : 1;
  const out = new Uint8Array(8 + n); out.set([...u32(8 + n), ...fourcc(type)]);
  let i = 8; for (const p of parts) { if (p instanceof Uint8Array) { out.set(p, i); i += p.length; } else out[i++] = p; }
  return out;
}
const full = (type, version, flags, ...content) => box(type, u8(version), u8(flags >> 16), u16(flags & 0xffff), ...content);
const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].flatMap(u32);

// the colour of the pictures (ISO 23091-2 numbers) from WebCodecs' names; BT.709, limited range by default
const PRIM = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9, smpte432: 12 }, TRC = { bt709: 1, smpte170m: 6, "iec61966-2-1": 13, linear: 8, pq: 16, hlg: 18 }, MTX = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, "bt2020-ncl": 9 };
function colr(cs) {
  cs = cs || {};
  return box("colr", fourcc("nclx"), u16(PRIM[cs.primaries] ?? 1), u16(TRC[cs.transfer] ?? 1), u16(MTX[cs.matrix] ?? 1), u8(cs.fullRange ? 0x80 : 0));
}
// the codec's own box in the sample entry
function codecBox(codec, description, cs) {
  const d = description ? new Uint8Array(description.buffer ? description.buffer.slice(description.byteOffset ?? 0, (description.byteOffset ?? 0) + description.byteLength) : description) : null;
  if (/^avc[13]\./.test(codec)) { if (!d) throw new Error("mp4: H.264 needs the avcC (decoderConfig.description)"); return ["avc1", box("avcC", d)]; }
  if (/^vp09\./.test(codec)) {
    // vp09.PP.LL.DD[.CC.cp.tc.mc.FF]
    const p = codec.split(".").slice(1).map(Number), [profile = 0, level = 10, depth = 8, chroma = 1] = p;
    return ["vp09", full("vpcC", 1, 0, u8(profile), u8(level), u8((depth << 4) | (chroma << 1) | (cs?.fullRange ? 1 : 0)), u8(PRIM[cs?.primaries] ?? 1), u8(TRC[cs?.transfer] ?? 1), u8(MTX[cs?.matrix] ?? 1), u16(0))];
  }
  if (/^av01\./.test(codec)) {
    // the encoder's av1C as it is; else one made from the codec string: av01.P.LLT.DD
    if (d && d[0] === 0x81) return ["av01", box("av1C", d)];
    const [, P = "0", LT = "08M", DD = "08"] = codec.split("."), level = parseInt(LT, 10) || 0, high = LT.endsWith("H") ? 1 : 0, depth = Number(DD);
    return ["av01", box("av1C", u8(0x81), u8((Number(P) << 5) | level), u8((high << 7) | ((depth > 8 ? 1 : 0) << 6) | ((depth === 12 ? 1 : 0) << 5) | (0 << 4) | (1 << 3) | (1 << 2)), u8(0), d || [])];
  }
  throw new Error("mp4: no box for codec " + codec);
}
function sampleEntry(codec, w, h, description, cs) {
  const [type, own] = codecBox(codec, description, cs);
  return box(type, new Array(6).fill(0), u16(1), u16(0), u16(0), new Array(12).fill(0), u16(w), u16(h), u32(0x00480000), u32(0x00480000), u32(0), u16(1), new Array(32).fill(0), u16(0x18), u16(0xffff),
    own, colr(cs), box("pasp", u32(1), u32(1)));
}
// [[count, value], ...] of a list, run by run
const runs = (l) => { const out = []; for (const x of l) { const r = out.at(-1); if (r && r[1] === x) r[0]++; else out.push([1, x]); } return out; };

export function mp4({ codec, width, height, timescale = 30000, samples, description = null, colorSpace = null }) {
  if (!samples.length) throw new Error("mp4: no samples");
  const w = Math.round(width), h = Math.round(height);
  // decode times: the presentation times in order (no reordering: they are the same, and there is no ctts)
  const dts = samples.map(x => x.pts).sort((a, b) => a - b), t0 = dts[0];
  const durs = samples.map((x, i) => (i + 1 < samples.length ? dts[i + 1] - dts[i] : x.dur || (samples.length > 1 ? dts[i] - dts[i - 1] : timescale / 30)));
  const offsets = samples.map((x, i) => x.pts - dts[i]), reorder = offsets.some(Boolean);
  const duration = dts.at(-1) - t0 + durs.at(-1), movieScale = 1000, movieDur = Math.round(duration * movieScale / timescale);
  const total = samples.reduce((n, x) => n + x.data.length, 0);
  const ftyp = box("ftyp", fourcc("isom"), u32(0x200), fourcc("isom"), fourcc("iso2"), fourcc(/^avc/.test(codec) ? "avc1" : /^av01/.test(codec) ? "av01" : "iso6"), fourcc("mp41"));
  const moovOf = (chunkAt, wide) => box("moov",
    full("mvhd", 0, 0, u32(0), u32(0), u32(movieScale), u32(movieDur), u32(0x00010000), u16(0x0100), new Array(10).fill(0), MATRIX, new Array(24).fill(0), u32(2)),
    box("trak",
      full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(movieDur), new Array(8).fill(0), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(w * 65536), u32(h * 65536)),
      box("mdia",
        full("mdhd", 0, 0, u32(0), u32(0), u32(timescale), u32(duration), u16(0x55c4), u16(0)),
        full("hdlr", 0, 0, u32(0), fourcc("vide"), new Array(12).fill(0), [...enc.encode("VideoHandler")], 0),
        box("minf",
          full("vmhd", 0, 1, u16(0), u16(0), u16(0), u16(0)),
          box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
          box("stbl",
            full("stsd", 0, 0, u32(1), sampleEntry(codec, w, h, description, colorSpace)),
            (() => { const r = runs(durs); return full("stts", 0, 0, u32(r.length), r.map(([n, d]) => [u32(n), u32(d)])); })(),
            reorder ? (() => { const r = runs(offsets); return full("ctts", 1, 0, u32(r.length), r.map(([n, d]) => [u32(n), s32(d)])); })() : [],
            samples.every(x => x.key) ? [] : (() => { const k = samples.map((x, i) => (x.key ? i + 1 : 0)).filter(Boolean); return full("stss", 0, 0, u32(k.length), k.map(u32)); })(),
            full("stsc", 0, 0, u32(1), u32(1), u32(1), u32(1)),
            full("stsz", 0, 0, u32(0), u32(samples.length), samples.map(x => u32(x.data.length))),
            wide ? full("co64", 0, 0, u32(samples.length), chunkAt.map(u64)) : full("stco", 0, 0, u32(samples.length), chunkAt.map(u32)))))));
  // first with the offsets at 0 to learn the moov's size (it does not change with them), then with the real ones
  const zero = samples.map(() => 0), bigMdat = total + 8 > 0xffffffff, mdatHead = bigMdat ? 16 : 8;
  let wide = false, size0 = moovOf(zero, wide).length;
  if (ftyp.length + size0 + mdatHead + total > 0xffffffff) { wide = true; size0 = moovOf(zero, wide).length; }
  const at = []; let p = ftyp.length + size0 + mdatHead; for (const x of samples) { at.push(p); p += x.data.length; }
  const moov = moovOf(at, wide);
  const head = new Uint8Array(mdatHead); head.set(bigMdat ? [...u32(1), ...fourcc("mdat"), ...u64(total + 16)] : [...u32(total + 8), ...fourcc("mdat")]);
  const parts = [ftyp, moov, head, ...samples.map(x => x.data)];
  return { parts, size: p, duration: duration / timescale };
}
// all of it as one array (tests, small files)
export function joinParts(parts) {
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0)); let i = 0;
  for (const x of parts) { out.set(x, i); i += x.length; }
  return out;
}
// the boxes of a file, read back: [{type, at, size, body: [start, end], kids}] (the containers opened)
const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "dinf", "stbl"]);
export function readBoxes(b, from = 0, to = b.length) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  for (let i = from; i + 8 <= to;) {
    let size = v.getUint32(i), head = 8; const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    if (size === 1) { size = v.getUint32(i + 8) * 2 ** 32 + v.getUint32(i + 12); head = 16; } else if (size === 0) size = to - i;
    if (size < head || i + size > to) throw new Error(`mp4: box ${type} at ${i} runs out (${size})`);
    const x = { type, at: i, size, body: [i + head, i + size] };
    if (CONTAINERS.has(type)) x.kids = readBoxes(b, i + head, i + size);
    else if (type === "stsd") x.kids = readBoxes(b, i + head + 8, i + size).map(e => ({ ...e, kids: readBoxes(b, e.at + 8 + 78, e.at + e.size) }));
    out.push(x); i += size;
  }
  return out;
}
