// node 3d/tests/film.test.mjs: the video of the phases, its pure parts: the time line (card, phases, hold, fades),
// what each frame shows, the codecs tried and their order, the bitrate, the file's name, and the words
import { plan, frameAt, turnOf, safeOf, codecsFor, configFor, pickCodec, bitrateFor, fileName, codecName, WORDS, FPS, SIZES } from "../public/app/film.js";
import assert from "node:assert/strict";

const p = plan({ phases: 9, per: 2.5 });
assert.equal(p.parts[0].kind, "card"); assert.equal(p.parts.length, 10);
assert.equal(p.seconds, 2.2 + 9 * 2.5 + 2.5); assert.equal(p.frames, Math.round(p.seconds * FPS));
// the phases follow each other with no gap, the last one held longer
for (let k = 1; k < p.parts.length; k++) assert.equal(p.parts[k].t0, p.parts[k - 1].t1);
assert.equal(p.parts.at(-1).t1 - p.parts.at(-1).t0, 5);
const all = Array.from({ length: p.frames }, (_, i) => frameAt(p, i));
assert.equal(all[0].card, 1); assert.equal(all[0].n, 0, "the card alone at the start: nothing drawn under it");
// the card fades into phase 1 in its last half second
const fadeIn = all.filter(f => f.card > 0 && f.card < 1); assert.ok(fadeIn.length >= 13 && fadeIn.every(f => f.n === 1));
// every phase is there, in order, and each has one first and one last frame
const seen = [...new Set(all.map(f => f.n).filter(Boolean))]; assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
for (let n = 1; n <= 9; n++) { assert.equal(all.filter(f => f.n === n && f.first).length, 1, "first of " + n); assert.equal(all.filter(f => f.n === n && f.last).length, 1, "last of " + n); }
// the last frame of a phase comes just before the first of the next
all.forEach((f, i) => { if (f.last && i + 1 < all.length) assert.ok(all[i + 1].first && all[i + 1].n === f.n + 1); });
// a cross-fade into each phase but the first; the outline full at a phase's start, gone by its end
const at = (n) => all.find(f => f.n === n && f.first);
assert.equal(at(1).mix, 1); assert.equal(at(2).mix, 0); assert.equal(at(2).flash, 1);
assert.ok(all.filter(f => f.n === 3).at(-1).flash === 0 && all.filter(f => f.n === 3).at(-1).mix === 1);
// the camera: still on the card, then turning 5 degrees a second, never back, slowing through the finished
// building to stand on the view the film ends on (0) for its last second
const T = turnOf(p); assert.ok(T > 100 && T < 160, "the whole turn " + T);
assert.ok(all.filter(f => f.card === 1 && f.n === 0).every(f => f.angle === -T), "still on the card alone");
for (let i = 1; i < all.length; i++) assert.ok(all[i].angle >= all[i - 1].angle);
const sp = (i) => (all[i + 1].angle - all[i].angle) * FPS;
assert.ok(Math.abs(sp(at(3).t * FPS | 0) - 5) < 1e-6, "5 a second in the middle");
assert.ok(all.filter(f => f.t >= p.seconds - 1).every(f => f.angle === 0), "still for the last second");
for (let i = 1; i < all.length - 1; i++) assert.ok(Math.abs(sp(i) - sp(i - 1)) < 0.3, "no jolt in the turn at " + i);
assert.ok(Array.from({ length: p.frames }, (_, i) => frameAt(p, i, { orbit: false })).every(f => f.angle === 0), "no turn when it is off");
// the caption: in with phase 1, out at the very end
assert.equal(all.at(-1).cap, 0); assert.ok(all.find(f => f.n === 5).cap === 1);
// a short film: 1 s a phase still has its fades inside each phase
const q = plan({ phases: 3, per: 1 }); assert.equal(q.frames, Math.round((2.2 + 3 + 2.5) * FPS));
// the codecs: H.264 High, Main, Baseline, then VP9 and AV1; the level by the size
assert.deepEqual(codecsFor(1920, 1080), ["avc1.640028", "avc1.4d0028", "avc1.42e028", "vp09.00.40.08", "vp09.00.10.08", "av01.0.08M.08"]);
assert.deepEqual(codecsFor(1080, 1920).slice(0, 1), ["avc1.640028"]);
assert.deepEqual(codecsFor(3840, 2160).slice(0, 4), ["avc1.640033", "avc1.4d0033", "avc1.42e033", "vp09.00.51.08"]);
assert.deepEqual(configFor("avc1.640028", 1920, 1080).avc, { format: "avc" }); assert.equal(configFor("vp09.00.40.08", 1920, 1080).avc, undefined);
assert.equal(configFor("avc1.640028", 1920, 1080).hardwareAcceleration, "no-preference");
assert.equal(bitrateFor(1920, 1080), 8e6); assert.ok(bitrateFor(1280, 720) < 4e6 && bitrateFor(3840, 2160) > 25e6);
assert.equal(codecName("avc1.640028"), "H.264"); assert.equal(codecName("vp09.00.10.08"), "VP9"); assert.equal(codecName("av01.0.08M.08"), "AV1");
// every size even (H.264 4:2:0 needs it)
for (const z of SIZES) assert.ok(z.w % 2 === 0 && z.h % 2 === 0);
// the probe: the first the encoder takes; none at all (no WebCodecs) is null, not an error
const fake = (ok) => ({ isConfigSupported: async (c) => ({ supported: ok(c.codec), config: c }) });
assert.equal((await pickCodec(1920, 1080, fake(c => c.startsWith("vp09")))).codec, "vp09.00.40.08");
assert.equal((await pickCodec(1920, 1080, fake(c => c === "avc1.4d0028"))).codec, "avc1.4d0028");
assert.equal(await pickCodec(1920, 1080, fake(() => false)), null); assert.equal(await pickCodec(1920, 1080, undefined), null);
assert.equal(await pickCodec(1920, 1080, { isConfigSupported: async () => { throw new TypeError("bad"); } }), null);
assert.equal(fileName("İki katlı ev: A/B"), "iki-katli-ev-a-b_yapim-sureci_1080p.mp4"); assert.equal(fileName(""), "model_yapim-sureci_1080p.mp4");
assert.equal(fileName("Ev", "vert"), "ev_yapim-sureci_dikey.mp4"); assert.equal(fileName("Ev", "sq", "en"), "ev_construction_square.mp4"); assert.equal(fileName("Ev", "720", "en"), "ev_construction_720p.mp4");
// the safe bands: a vertical film keeps a fifth of the bottom and a strip on the right free (the apps' own buttons)
assert.equal(safeOf(1080, 1920).bottom, 384); assert.ok(safeOf(1080, 1920).right > safeOf(1080, 1920).left); assert.equal(safeOf(1920, 1080).bottom, 44);
assert.deepEqual(Object.keys(WORDS.tr).sort(), Object.keys(WORDS.en).sort());
for (const l of ["tr", "en"]) for (const [k, v] of Object.entries(WORDS[l])) assert.ok(String(v).trim(), l + "." + k);
console.log("film ok");
