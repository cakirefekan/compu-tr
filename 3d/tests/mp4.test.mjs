// node 3d/tests/mp4.test.mjs: the MP4 writer: synthetic frames muxed and read back box by box (sizes add up, the moov
// before the mdat, each stco offset at its frame's bytes, stts summing to the duration, stss naming the key frames)
import { mp4, joinParts, readBoxes } from "../public/core/mp4.js";
import assert from "node:assert/strict";

const find = (list, path) => { let l = list, x = null; for (const t of path.split("/")) { x = l.find(b => b.type === t); assert.ok(x, "no box " + t + " in " + path); l = x.kids || []; } return x; };
const u32 = (b, i) => new DataView(b.buffer, b.byteOffset).getUint32(i);
const str = (b, i, n = 4) => String.fromCharCode(...b.subarray(i, i + n));
// a fake avcC (version 1, High 4.0, one SPS and one PPS of made-up bytes) and frames whose bytes say which they are
const avcC = Uint8Array.from([1, 0x64, 0, 0x28, 0xff, 0xe1, 0, 4, 0x67, 0x64, 0, 0x28, 1, 0, 2, 0x68, 0xee]);
const frame = (i, key) => { const n = key ? 900 + i : 120 + (i * 37) % 200, d = new Uint8Array(n).fill(i & 255); d[0] = 0xab; d[1] = i >> 8; d[2] = i & 255; return d; };

function check({ codec, description, n = 95, fps = 30, gop = 60 }) {
  const ts = fps * 1000, samples = Array.from({ length: n }, (_, i) => ({ data: frame(i, i % gop === 0), key: i % gop === 0, pts: i * 1000, dur: 1000 }));
  const { parts, size, duration } = mp4({ codec, width: 1280, height: 720, timescale: ts, samples, description, colorSpace: { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false } });
  const f = joinParts(parts);
  assert.equal(f.length, size, "size as said");
  assert.equal(duration, n / fps, "duration in seconds");
  const top = readBoxes(f);
  assert.deepEqual(top.map(b => b.type), ["ftyp", "moov", "mdat"], "faststart: moov before mdat");
  assert.equal(top.reduce((s, b) => s + b.size, 0), f.length, "the boxes fill the file");
  assert.equal(str(f, 8), "isom");
  // every container's children fill it exactly
  const walk = (l) => { for (const b of l) if (b.kids && b.type !== "stsd") { assert.equal(b.kids.reduce((s, k) => s + k.size, 0), b.body[1] - b.body[0], b.type + " children"); walk(b.kids); } };
  walk(top);
  const mdat = top[2], [m0, m1] = mdat.body;
  // timescales and durations
  const mvhd = find(top, "moov/mvhd"), mdhd = find(top, "moov/trak/mdia/mdhd"), tkhd = find(top, "moov/trak/tkhd");
  assert.equal(u32(f, mvhd.body[0] + 12), 1000); assert.equal(u32(f, mvhd.body[0] + 16), Math.round(n / fps * 1000));
  assert.equal(u32(f, mdhd.body[0] + 12), ts); assert.equal(u32(f, mdhd.body[0] + 16), n * 1000);
  assert.equal(u32(f, tkhd.body[0] + 20), Math.round(n / fps * 1000)); assert.equal(u32(f, tkhd.body[1] - 8), 1280 * 65536); assert.equal(u32(f, tkhd.body[1] - 4), 720 * 65536);
  assert.equal(str(f, find(top, "moov/trak/mdia/hdlr").body[0] + 8), "vide");
  // the sample table
  const stbl = "moov/trak/mdia/minf/stbl/", stts = find(top, stbl + "stts"), stsz = find(top, stbl + "stsz"), stco = find(top, stbl + "stco"), stsc = find(top, stbl + "stsc"), stss = find(top, stbl + "stss");
  let sum = 0, count = 0; for (let k = 0, e = u32(f, stts.body[0] + 4); k < e; k++) { const c = u32(f, stts.body[0] + 8 + k * 8), d = u32(f, stts.body[0] + 12 + k * 8); count += c; sum += c * d; }
  assert.equal(count, n, "stts counts every frame"); assert.equal(sum, n * 1000, "stts sums to the duration");
  assert.deepEqual([u32(f, stsc.body[0] + 4), u32(f, stsc.body[0] + 8), u32(f, stsc.body[0] + 12)], [1, 1, 1], "one frame per chunk");
  assert.equal(u32(f, stsz.body[0] + 8), n);
  assert.equal(u32(f, stco.body[0] + 4), n);
  let end = m0;
  for (let i = 0; i < n; i++) {
    const at = u32(f, stco.body[0] + 8 + i * 4), len = u32(f, stsz.body[0] + 12 + i * 4);
    assert.ok(at >= m0 && at + len <= m1, "frame " + i + " inside the mdat");
    assert.equal(at, end, "frames back to back"); end += len;
    assert.deepEqual([f[at], f[at + 1], f[at + 2]], [0xab, i >> 8, i & 255], "stco " + i + " points at frame " + i);
    assert.equal(len, samples[i].data.length);
  }
  assert.equal(end, m1, "the mdat holds the frames and nothing else");
  const keys = []; for (let k = 0, e = u32(f, stss.body[0] + 4); k < e; k++) keys.push(u32(f, stss.body[0] + 8 + k * 4));
  assert.deepEqual(keys, samples.map((x, i) => (x.key ? i + 1 : 0)).filter(Boolean), "stss: the key frames, from 1");
  // the sample entry and its codec box
  const stsd = find(top, stbl + "stsd"), entry = stsd.kids[0];
  assert.equal(u32(f, stsd.body[0] + 4), 1);
  assert.equal(new DataView(f.buffer).getUint16(entry.at + 8 + 24), 1280); assert.equal(new DataView(f.buffer).getUint16(entry.at + 8 + 26), 720);
  return { f, entry, kids: entry.kids.map(k => k.type), top };
}

{ const { f, entry, kids } = check({ codec: "avc1.640028", description: avcC });
  assert.equal(entry.type, "avc1"); assert.deepEqual(kids, ["avcC", "colr", "pasp"]);
  const a = entry.kids[0]; assert.deepEqual([...f.subarray(a.body[0], a.body[1])], [...avcC], "the avcC as the encoder gave it");
  const c = entry.kids[1]; assert.equal(str(f, c.body[0]), "nclx"); assert.deepEqual([...f.subarray(c.body[0] + 4, c.body[1])], [0, 1, 0, 1, 0, 1, 0]); }
{ const { f, entry, kids } = check({ codec: "avc1.640028", description: avcC.buffer.slice(0) }); assert.deepEqual(kids, ["avcC", "colr", "pasp"]); assert.deepEqual([...f.subarray(entry.kids[0].body[0], entry.kids[0].body[1])], [...avcC], "an ArrayBuffer too"); }
{ const { f, entry } = check({ codec: "vp09.00.10.08" }); assert.equal(entry.type, "vp09"); const v = entry.kids[0]; assert.equal(v.type, "vpcC");
  assert.deepEqual([...f.subarray(v.body[0], v.body[1])], [1, 0, 0, 0, 0, 10, (8 << 4) | (1 << 1), 1, 1, 1, 0, 0], "vpcC: version 1, profile 0, level 1.0, 8 bit 4:2:0, BT.709"); }
{ const { f, entry } = check({ codec: "av01.0.08M.08" }); assert.equal(entry.type, "av01"); const v = entry.kids[0]; assert.equal(v.type, "av1C");
  assert.deepEqual([...f.subarray(v.body[0], v.body[1])], [0x81, 8, 0x0c, 0], "av1C: main profile, level 4.0, 8 bit 4:2:0"); }
// all key frames: no stss (every frame is one); a single frame
{ const s = [{ data: frame(0, true), key: true, pts: 0, dur: 1000 }], { parts } = mp4({ codec: "avc1.42e01f", width: 2, height: 2, samples: s, description: avcC }), top = readBoxes(joinParts(parts));
  assert.ok(!find(top, "moov/trak/mdia/minf/stbl").kids.some(b => b.type === "stss")); }
// frames out of order (B-frames): a ctts, and stts still on decode order
{ const pts = [0, 3, 1, 2, 6, 4, 5].map(x => x * 1000), s = pts.map((p, i) => ({ data: frame(i, i === 0), key: i === 0, pts: p, dur: 1000 })), f = joinParts(mp4({ codec: "avc1.640028", width: 64, height: 64, samples: s, description: avcC }).parts);
  const ctts = find(readBoxes(f), "moov/trak/mdia/minf/stbl/ctts"); assert.ok(ctts.size > 16); }
assert.throws(() => mp4({ codec: "avc1.640028", width: 2, height: 2, samples: [] }), /no samples/);
assert.throws(() => mp4({ codec: "avc1.640028", width: 2, height: 2, samples: [{ data: frame(0, true), key: true, pts: 0 }] }), /avcC/);
console.log("mp4 ok");
