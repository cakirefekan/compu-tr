// 3d.compu.tr: the building's phases as a video file (.mp4), made in the browser without a screen recording.
// Each frame is drawn by itself from its own time (editor.js filmFrame: the phase, the camera's turn, the new
// parts' outline fading), off the screen at the video's own size; the captions are laid over it on a 2D canvas;
// WebCodecs' VideoEncoder packs it (H.264, else VP9, else AV1) and mp4.js writes the file. Nothing waits for a
// screen frame or a timer, so it runs as fast as the computer allows, in a tab behind another too; between
// frames it lets the page breathe (a MessageChannel message: never throttled) so the progress and Cancel answer.
// Loaded only when asked for (ui.js: the timeline's "Video", the Frame panel, the command search).
//   open(ctx, from)  the dialog: size, seconds per phase, camera turn, captions; then the progress and the file
//   plan(...), frameAt(...), codecsFor(W, H), bitrateFor(W, H) are pure (tests/film.test.mjs)
import { mp4 } from "../core/mp4.js";
import { fileSlug } from "../core/zip.js";
import * as I from "./i18n-live.js";

export const WORDS = {
  tr: {
    title: "Yapım sürecini video olarak indir", intro: "Bina aşama aşama yükselir, kamera çevresinde döner; her aşamanın adı ve kısa açıklaması altta yazar. Video bu bilgisayarda kare kare oluşturulur, hiçbir yere yüklenmez; ekran kaydı gerekmez, sekme arkada kalsa da sürer.",
    size: "Boyut", per: "Aşama başına süre", sec: "{n} sn", orbit: "Kamera binanın çevresinde dönsün, şu anki bakışınızda dursun", caps: "Altyazılar: aşama numarası, adı ve kısa açıklaması", by: "Açılış kartında alt satır (isteğe bağlı)", by_ph: "Ad Soyad · ders, stüdyo, okul",
    s720: "720p (1280×720)", s1080: "1080p (1920×1080)", s4k: "4K (3840×2160)", sq: "Kare 1080×1080 (Instagram gönderisi)", vert: "Dikey 1080×1920 (Reels, Story, WhatsApp durum)",
    est: "{len} sn video, {w}×{h}, 30 kare/sn, {codec}", go: "Videoyu oluştur", cancel: "Vazgeç", stop: "İptal", close: "Kapat",
    probing: "Bu tarayıcının video kodlayıcısına bakılıyor...", none: "Bu tarayıcı sayfanın içinde video oluşturamıyor (WebCodecs VideoEncoder yok ya da H.264, VP9, AV1 kodlayamıyor). Chrome, Edge ya da güncel Safari ile deneyin.",
    card: "Yapım süreci", phases: "{n} aşama", left: "yaklaşık {t} kaldı", s_short: "{n} sn", m_short: "{m} dk {s} sn", working: "Oluşturuluyor: {p}", opening: "açılış", finishing: "dosya yazılıyor",
    done: "Video hazır, tarayıcıya indirilmek üzere verildi: {f} ({mb} MB, {len} sn).", stopped: "Video oluşturma iptal edildi.", failed: "Video oluşturulamadı: {e}", big: "Bu boyut bu ekran kartı için çok büyük; daha küçük bir boyut seçin.",
    empty: "Modelde yapım aşaması gösterecek taşıyıcı ya da duvar yok.", busy: "Bir video zaten oluşturuluyor.", file: "yapim-sureci", tag_sq: "kare", tag_vert: "dikey",
  },
  en: {
    title: "Download the construction sequence as a video", intro: "The building goes up phase by phase while the camera turns round it; each phase's name and a short note run along the bottom. The video is made frame by frame on this computer and uploaded nowhere; no screen recording, and it goes on with the tab in the background.",
    size: "Size", per: "Seconds per phase", sec: "{n} s", orbit: "Turn the camera round the building, ending on your current view", caps: "Captions: the phase's number, name and short note", by: "A line under the title on the opening card (optional)", by_ph: "Your name · course, studio, school",
    s720: "720p (1280×720)", s1080: "1080p (1920×1080)", s4k: "4K (3840×2160)", sq: "Square 1080×1080 (Instagram post)", vert: "Vertical 1080×1920 (Reels, Story, WhatsApp status)",
    est: "{len} s of video, {w}×{h}, 30 fps, {codec}", go: "Make the video", cancel: "Cancel", stop: "Stop", close: "Close",
    probing: "Looking at this browser's video encoder...", none: "This browser cannot make videos in the page (no WebCodecs VideoEncoder, or none for H.264, VP9 or AV1). Try Chrome, Edge or a recent Safari.",
    card: "Construction sequence", phases: "{n} phases", left: "about {t} left", s_short: "{n} s", m_short: "{m} min {s} s", working: "Making: {p}", opening: "opening", finishing: "writing the file",
    done: "Video ready and handed to the browser to download: {f} ({mb} MB, {len} s).", stopped: "Making the video was stopped.", failed: "The video could not be made: {e}", big: "This size is too large for this graphics card; pick a smaller one.",
    empty: "The model has no frame or walls for the building phases to show.", busy: "A video is already being made.", file: "construction", tag_sq: "square", tag_vert: "vertical",
  },
};
const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] ?? ""));
// The dialog follows a change of the language in place (i18n-live.js); a video being made ends in the language it
// began in (makeFilm reads its words once).
I.addTable("film", WORDS);
I.markLive("film");

export const FPS = 30;
export const SIZES = [
  { id: "720", w: 1280, h: 720, word: "s720" }, { id: "1080", w: 1920, h: 1080, word: "s1080" }, { id: "4k", w: 3840, h: 2160, word: "s4k", big: true },
  { id: "sq", w: 1080, h: 1080, word: "sq" }, { id: "vert", w: 1080, h: 1920, word: "vert" },
];
export const PERS = [1.5, 2.5, 4];
// the encoder's settings for a size: about 8 Mbit/s for 1080p, by the number of pixels
export const bitrateFor = (W, H) => Math.round(Math.min(40e6, Math.max(2.5e6, 8e6 * (W * H) / (1920 * 1080))));
// the codecs to try, best first: H.264 High, Main, Baseline (the level by the size), then VP9 and AV1, all in MP4
export function codecsFor(W, H) {
  const big = W * H > 1920 * 1088 || Math.max(W, H) > 2048, l = big ? "33" : "28";
  return [`avc1.6400${l}`, `avc1.4d00${l}`, `avc1.42e0${l}`, big ? "vp09.00.51.08" : "vp09.00.40.08", "vp09.00.10.08", big ? "av01.0.12M.08" : "av01.0.08M.08"];
}
export const configFor = (codec, W, H) => ({ codec, width: W, height: H, bitrate: bitrateFor(W, H), framerate: FPS, hardwareAcceleration: "no-preference", latencyMode: "quality", bitrateMode: "variable", ...(codec.startsWith("avc1") ? { avc: { format: "avc" } } : {}) });
// the first config the browser's encoder takes, or null (no WebCodecs, or none of them)
export async function pickCodec(W, H, VE = globalThis.VideoEncoder) {
  if (!VE || !VE.isConfigSupported) return null;
  for (const c of codecsFor(W, H)) {
    try { const r = await VE.isConfigSupported(configFor(c, W, H)); if (r && r.supported) return { ...configFor(c, W, H), ...(r.config || {}), codec: c }; } catch { /* not this one */ }
  }
  return null;
}
export const codecName = (c) => (c.startsWith("avc1") ? "H.264" : c.startsWith("vp09") ? "VP9" : c.startsWith("av01") ? "AV1" : c);

// ---- the film's time line (seconds): the opening card, every phase held for per seconds (the last one, the
// finished building, longer), a short cross-fade into each
export function plan({ phases, per = 2.5, card = 2.2, fade = 0.5, hold = 2.5 }) {
  const parts = [{ kind: "card", t0: 0, t1: card }];
  let t = card;
  for (let n = 1; n <= phases; n++) { const d = per + (n === phases ? hold : 0); parts.push({ kind: "phase", n, t0: t, t1: t + d }); t += d; }
  return { parts, seconds: t, frames: Math.round(t * FPS), fade, card, per };
}
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// the camera's turn (degrees): coming up to 5 a second over the first second the building shows (under the
// card's fade), slowing through the last phase (the finished building) to stand still for the film's last second
// at 0, the view the film ends on. -> the angle at time t (negative before the end); turnOf: the whole turn
const turnAt = (p, t, speed) => {
  const ph = p.parts.filter(x => x.kind === "phase"); if (!ph.length) return 0;
  const a0 = ph[0].t0 - p.fade, E = 1, a1 = a0 + E, b0 = Math.max(a1, ph.at(-1).t0), b1 = Math.max(b0 + 0.5, p.seconds - 1), D = b1 - b0;
  const F = (x) => x <= a0 ? 0 : x <= a1 ? (x - a0) ** 2 / (2 * E) : x <= b0 ? E / 2 + (x - a1) : x <= b1 ? E / 2 + (b0 - a1) + D / 2 * (1 - (1 - (x - b0) / D) ** 2) : E / 2 + (b0 - a1) + D / 2;
  return speed * (F(t) - F(b1));
};
export const turnOf = (p, speed = 5) => -turnAt(p, 0, speed);
// what frame i shows: {n (1..phases; 0 on the card alone), card (its opacity over the picture), mix (how far the
// cross-fade from the last phase's picture is: 1 = done), flash (the new parts' outline), angle (the turn,
// turnAt), cap (the caption's opacity), first/last (of its phase)}
export function frameAt(p, i, { orbit = true, speed = 5 } = {}) {
  const t = i / FPS, ph = p.parts.filter(x => x.kind === "phase"), N = ph.length, start = ph[0] ? ph[0].t0 : p.card;
  const cur = t < start ? null : ph.find(x => t < x.t1) || ph[N - 1];
  const out = { t, n: cur ? cur.n : 0, card: 0, mix: 1, flash: 0, angle: 0, cap: 0, first: false, last: false };
  // the card, then fading into phase 1 (which is drawn under it from fade seconds before the card's end)
  if (orbit) out.angle = turnAt(p, t, speed);
  if (t < start) { out.card = 1; const k = (start - t) / p.fade; if (k < 1) { out.n = 1; out.card = ease(k); } return out; }
  const local = t - cur.t0, frameOf = (s) => Math.round(s * FPS);
  out.first = frameOf(cur.t0) === i; out.last = frameOf(cur.t1) - 1 === i;
  out.mix = cur.n === 1 ? 1 : ease(local / p.fade);
  // as in the timeline (editor.js flashPhase): full, then fading as 1 - f², over 1.8 s or most of a short phase
  const fd = Math.min(1.8, p.per * 0.8); out.flash = local < fd ? 1 - (local / fd) ** 2 : 0;
  // the caption comes in with its phase and leaves for the last second of the film
  const end = p.seconds - t;
  out.cap = Math.min(cur.n === 1 ? ease(local / p.fade) : 1, ease(end - 0.2));
  return out;
}
// the file's name: the project's, what it is and its size (two sizes made in a row are told apart)
export const fileName = (project, size = "1080", ui = "tr") => {
  const Wd = WORDS[ui === "en" ? "en" : "tr"], tag = { 720: "720p", 1080: "1080p", "4k": "4k", sq: Wd.tag_sq, vert: Wd.tag_vert }[size] || size;
  return `${fileSlug(project, "model")}_${Wd.file}_${tag}.mp4`;
};
const breath = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });
const stopped = () => Object.assign(new Error("stopped"), { name: "AbortError" });

// ---- the captions and the card, drawn on the frame's 2D canvas (sizes for 1080 pixels, scaled)
const INK = "#1b1f27", MUTED = "#4b5466", ACCENT = "#2d69fd", FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
function wrap(g, text, maxW, maxLines) {
  const words = String(text || "").split(/\s+/).filter(Boolean), lines = [];
  let line = "";
  for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width <= maxW || !line) line = t; else { lines.push(line); line = w; } }
  if (line) lines.push(line);
  if (lines.length > maxLines) { lines.length = maxLines; let l = lines[maxLines - 1]; while (l && g.measureText(l + "…").width > maxW) l = l.replace(/\s*\S+$/, ""); lines[maxLines - 1] = l.replace(/[\s,;:·–-]+$/, "") + "…"; }
  return lines;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// the bands of the frame kept free of what matters: a vertical film is for Reels, Stories, TikTok, whose own
// buttons and text cover about a fifth of the bottom, a strip down the right and the top bar; the others keep a
// plain margin. (parts of 1080 pixels; top and bottom as parts of the height)
export function safeOf(W, H) {
  const u = Math.min(W, H) / 1080;
  return W < H ? { left: Math.round(64 * u), right: Math.round(150 * u), bottom: Math.round(0.2 * H), top: 0.12 } : { left: Math.round(44 * u), right: Math.round(44 * u), bottom: Math.round(44 * u), top: 0.04 };
}
// the lower third's size and lines: -> {x, y, boxW, h, nameL, whyL, u, pad}
function captionBox(g, W, H, { name, why }) {
  const u = Math.min(W, H) / 1080, sf = safeOf(W, H), pad = Math.round(26 * u), boxW = Math.min(W - sf.left - sf.right, Math.max(820 * u, W * 0.58)), tw = boxW - 2 * pad;
  g.save();
  g.font = `600 ${Math.round(38 * u)}px ${FONT}`; const nameL = wrap(g, name, tw, W <= H ? 3 : 2);
  g.font = `400 ${Math.round(27 * u)}px ${FONT}`; const whyL = wrap(g, why, tw, W < H ? 4 : 3);
  g.restore();
  const lhN = 46 * u, lhW = 36 * u, numH = 40 * u, barH = 6 * u, h = pad + numH + nameL.length * lhN + (whyL.length ? 10 * u + whyL.length * lhW : 0) + 18 * u + barH + pad;
  return { x: sf.left, y: H - sf.bottom - h, boxW, h, nameL, whyL, u, pad, tw, lhN, lhW, numH, barH };
}
// the lower third: "3 / 9", the phase's name, its one line of why, and a thin bar of the phases
function drawCaption(g, W, H, cap, alpha) {
  if (alpha <= 0.003) return;
  const { n, N } = cap, { x, y, boxW, h, nameL, whyL, u, pad, tw, lhN, lhW, numH, barH } = captionBox(g, W, H, cap);
  g.save(); g.globalAlpha = alpha;
  g.shadowColor = "rgba(0,0,0,0.18)"; g.shadowBlur = 24 * u; g.shadowOffsetY = 6 * u;
  g.fillStyle = "rgba(255,255,255,0.92)"; rrect(g, x, y, boxW, h, 18 * u); g.fill();
  g.shadowColor = "transparent";
  g.textBaseline = "alphabetic"; let yy = y + pad + 30 * u;
  g.fillStyle = ACCENT; g.font = `700 ${Math.round(30 * u)}px ${FONT}`; g.fillText(`${n} / ${N}`, x + pad, yy); yy += numH - 30 * u;
  g.fillStyle = INK; g.font = `600 ${Math.round(38 * u)}px ${FONT}`; for (const l of nameL) { yy += lhN; g.fillText(l, x + pad, yy - 10 * u); }
  if (whyL.length) { yy += 10 * u; g.fillStyle = MUTED; g.font = `400 ${Math.round(27 * u)}px ${FONT}`; for (const l of whyL) { yy += lhW; g.fillText(l, x + pad, yy - 8 * u); } }
  // the phases as a thin bar: done ones in the accent
  const by = y + h - pad - barH, gap = 6 * u, seg = (tw - gap * (N - 1)) / N;
  for (let k = 0; k < N; k++) { g.fillStyle = k < n ? ACCENT : "rgba(27,31,39,0.14)"; rrect(g, x + pad + k * (seg + gap), by, seg, barH, barH / 2); g.fill(); }
  g.restore();
}
function drawCard(g, W, H, { project, sub, date, phases, by }, alpha) {
  if (alpha <= 0.003) return;
  const u = Math.min(W, H) / 1080, cx = W / 2;
  g.save(); g.globalAlpha = alpha;
  g.fillStyle = "#f3f4f6"; g.fillRect(0, 0, W, H);
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillStyle = ACCENT; g.fillRect(cx - 40 * u, H / 2 - 150 * u, 80 * u, 8 * u);
  g.fillStyle = INK; g.font = `700 ${Math.round(76 * u)}px ${FONT}`;
  const lines = wrap(g, project, W - 160 * u, 2); let y = H / 2 - 40 * u - (lines.length - 1) * 44 * u;
  for (const l of lines) { g.fillText(l, cx, y); y += 88 * u; }
  g.fillStyle = MUTED; g.font = `500 ${Math.round(40 * u)}px ${FONT}`; g.fillText(sub, cx, y + 6 * u);
  g.font = `400 ${Math.round(30 * u)}px ${FONT}`; g.fillText([date, phases].filter(Boolean).join("  ·  "), cx, y + 62 * u);
  if (by) { g.fillStyle = INK; g.font = `500 ${Math.round(32 * u)}px ${FONT}`; wrap(g, by, W - 160 * u, 2).forEach((l, k) => g.fillText(l, cx, y + 136 * u + k * 42 * u)); }
  g.fillStyle = "rgba(27,31,39,0.45)"; g.font = `500 ${Math.round(24 * u)}px ${FONT}`; g.fillText("3d.compu.tr", cx, H - 54 * u);
  g.restore();
}

// ---- the film itself: -> {blob, name, seconds, frames, codec, ms}. opts: {w, h, per, orbit, caps}; signal stops it
export async function makeFilm(ctx, { w: W, h: H, per = 2.5, orbit = true, caps = true, by = "", size = "", config = null }, { signal, onProgress = () => { } } = {}) {
  const { ed, ui } = ctx, Wd = WORDS[ui === "en" ? "en" : "tr"];
  const cfg = config || await pickCodec(W, H);
  if (!cfg) throw Object.assign(new Error(Wd.none), { code: "codec" });
  ed.select([]);   // (a chosen thing would be drawn in orange in every phase)
  const N = ed.phaseList().length, p = plan({ phases: N, per }), total = p.frames;
  const project = String(ed.scene.doc?.project?.name || ctx.opts?.title || "").trim() || "3d.compu.tr";
  const cardInfo = { project, sub: Wd.card, date: new Date().toLocaleDateString(ui === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long", year: "numeric" }), phases: fill(Wd.phases, { n: N }), by: String(by || "").trim().slice(0, 120) };
  // (the captions read once: a change of the language while it is made does not reach the film)
  const caps0 = Array.from({ length: N }, (_, k) => ({ n: k + 1, N, name: (ctx.phaseLabel(k + 1) || "").replace(/^\d+\.\s*/, ""), why: ctx.phaseWhy ? ctx.phaseWhy(k + 1) : "" })), capOf = (n) => caps0[n - 1] || { n, N, name: "", why: "" };
  // the frame's canvas (the picture, the last phase's picture for the cross-fade, the captions), one ImageData reused
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const out = mk(), g = out.getContext("2d", { alpha: false }), prev = mk(), gp = prev.getContext("2d", { alpha: false }), img = g.createImageData(W, H), row = W * 4;
  // the building framed in what the bands and the tallest caption leave free, through the whole turn
  const sf = safeOf(W, H), capTop = caps ? Math.min(...Array.from({ length: N }, (_, k) => captionBox(g, W, H, capOf(k + 1)).y)) : H - sf.bottom;
  const framing = { top: sf.top, bottom: Math.min(0.5, (H - capTop) / H + 0.02), turn: orbit ? turnOf(p) : 0 };
  const chunks = []; let decoder = null, failure = null;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      if (meta && meta.decoderConfig && !decoder) decoder = meta.decoderConfig;
      const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
      chunks.push({ data, key: chunk.type === "key", pts: Math.round(chunk.timestamp * FPS * 1000 / 1e6), dur: 1000 });
    },
    error(e) { failure = e; },
  });
  const t0 = performance.now(); let began = false;
  try {
    encoder.configure(cfg);
    for (let i = 0; i < total; i++) {
      if (signal && signal.aborted) throw stopped();
      if (failure) throw failure;
      const f = frameAt(p, i, { orbit });
      if (f.n > 0) {
        if (!began) { ed.filmBegin(W, H, framing); began = true; }
        // (the GPU's rows come bottom first)
        const shot = (n, flash, to, under = false) => { const buf = ed.filmFrame({ phase: n >= N ? 99 : n, angle: f.angle, flash, under }); for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * row, (H - y) * row), y * row); to.putImageData(img, 0, 0); };
        // the cross-fade: the last phase drawn from the same camera, under the new one coming in (not its last
        // picture: the camera has turned since, and the two would show double)
        const fading = f.mix < 1 && f.n > 1;
        if (fading) shot(f.n - 1, 0, gp, true);
        shot(f.n, f.card > 0 ? 1 : f.flash, g);
        if (fading) { g.globalAlpha = 1 - f.mix; g.drawImage(prev, 0, 0); g.globalAlpha = 1; }
        // (one caption at a time: the last one fades out in the cross-fade's first half, the new one in in its second)
        if (caps && f.card === 0) { if (f.mix < 0.5 && f.n > 1) drawCaption(g, W, H, capOf(f.n - 1), 1 - 2 * f.mix); else drawCaption(g, W, H, capOf(f.n), f.n > 1 && f.mix < 1 ? Math.min(f.cap, 2 * f.mix - 1) : f.cap); }
      }
      if (f.card > 0) drawCard(g, W, H, cardInfo, f.card);
      const frame = new VideoFrame(out, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      try { encoder.encode(frame, { keyFrame: i % (2 * FPS) === 0 }); } finally { frame.close(); }
      // a few frames ahead at most (the encoder's queue), and a breath for the page every frame
      while (encoder.encodeQueueSize > 3 && !failure) await (("ondequeue" in encoder) ? new Promise(r => encoder.addEventListener("dequeue", r, { once: true })) : breath());
      await breath();
      const ms = performance.now() - t0;
      onProgress({ i: i + 1, total, n: f.n, N, phase: f.n ? capOf(f.n).name : "", left: i > 5 ? ms / (i + 1) * (total - i - 1) : null });
    }
    if (began) { ed.filmEnd(); began = false; }
    onProgress({ i: total, total, n: N, N, phase: "", left: 0, finishing: true });
    await encoder.flush();
    if (failure) throw failure;
  } finally {
    if (began) ed.filmEnd();
    if (encoder.state !== "closed") try { encoder.close(); } catch { /* closed by an error */ }
  }
  if (!chunks.length) throw new Error("no frames");
  const file = mp4({ codec: cfg.codec, width: W, height: H, timescale: FPS * 1000, samples: chunks, description: decoder && decoder.description, colorSpace: decoder && decoder.colorSpace });
  return { blob: new Blob(file.parts, { type: "video/mp4" }), name: fileName(project === "3d.compu.tr" ? (ctx.fileBase ? ctx.fileBase() : "model") : project, size, ui), seconds: file.duration, frames: chunks.length, codec: cfg.codec, ms: performance.now() - t0, bytes: file.size };
}

// ---- the dialog
let running = null;
// (a reload of the page asks first while one is being made: ui.js ctx.busy)
const filmBusy = () => (running ? "video" : "");
// (the last choices, kept in this browser; none where it keeps nothing)
const KEY = "compu3d:film";
function remembered() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "{}"), r = {};
    if (SIZES.some(z => z.id === o.size)) r.size = o.size;
    if (PERS.includes(o.per)) r.per = o.per;
    for (const k of ["orbit", "caps"]) if (typeof o[k] === "boolean") r[k] = o[k];
    if (typeof o.by === "string") r.by = o.by.slice(0, 120);
    return r;
  } catch { return {}; }
}
function remember(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* not kept */ } }
export function open(ctx, from) {
  // (the words of the language now: read when they are put in)
  const { ed, root, esc } = ctx, Wd = I.live(WORDS), w = (k, o = {}) => esc(fill(Wd[k], o)), t = (k) => `<span data-t="film:${k}">${w(k)}</span>`;
  const secOf = (x) => fill(Wd.sec, { n: String(x).replace(".", ctx.ui === "en" ? "." : ",") });
  if (running) { ctx.toast(Wd.busy, true); return null; }
  if (!ctx.busy?.includes(filmBusy)) ctx.busy?.push(filmBusy);
  if (!ed.scene.objects.some(o => ["column", "beam", "slab", "wall", "foundation", "roof"].includes(o.kind) && o.mesh?.v?.length)) { ctx.toast(Wd.empty, true); return null; }
  const back = from || document.activeElement;
  // the choices of the last film (this browser), else a vertical film on a phone, 1080p elsewhere
  const phone = !!globalThis.matchMedia?.("(max-width: 620px), (pointer: coarse)").matches;
  const pick = { size: phone ? "vert" : "1080", per: 2.5, orbit: true, caps: true, by: "", ...remembered() };
  const shade = document.createElement("div");
  shade.className = "c3-film-shade";
  shade.innerHTML = `<div class="c3-film" role="dialog" aria-modal="true" aria-labelledby="c3-film-h">
    <h2 id="c3-film-h" data-t="film:title">${w("title")}</h2>
    <p class="c3-muted" data-t="film:intro">${w("intro")}</p>
    <div class="c3-film-set">
      <label>${t("size")}<select data-f="size">${SIZES.map(x => `<option value="${x.id}"${x.id === pick.size ? " selected" : ""}${x.big ? " hidden disabled" : ""} data-t="film:${x.word}">${w(x.word)}</option>`).join("")}</select></label>
      <label>${t("per")}<select data-f="per">${PERS.map(x => `<option value="${x}"${x === pick.per ? " selected" : ""}>${esc(secOf(x))}</option>`).join("")}</select></label>
      <label class="c3-film-ck"><input type="checkbox" data-f="orbit"${pick.orbit ? " checked" : ""}>${t("orbit")}</label>
      <label class="c3-film-ck"><input type="checkbox" data-f="caps"${pick.caps ? " checked" : ""}>${t("caps")}</label>
      <label>${t("by")}<input type="text" data-f="by" maxlength="120" autocomplete="off" placeholder="${w("by_ph")}" data-t-placeholder="film:by_ph" value="${esc(pick.by)}"></label>
    </div>
    <p class="c3-film-est" data-f="est" aria-live="polite">${w("probing")}</p>
    <div class="c3-film-run" data-f="run" hidden>
      <b data-f="what"></b>
      <progress max="1" value="0"></progress>
      <small data-f="left"></small>
    </div>
    <div class="c3-film-btns"><button type="button" class="c3-film-go" data-f="go" disabled data-t="film:go">${w("go")}</button><button type="button" data-f="close">${w("cancel")}</button></div>
  </div>`;
  root.appendChild(shade);
  const box = shade.querySelector(".c3-film"), $ = (k) => box.querySelector(`[data-f="${k}"]`);
  let configs = {}, ac = null, gone = false;
  const sizeOf = () => SIZES.find(x => x.id === $("size").value) || SIZES[1];
  const secText = (sec) => { sec = Math.max(1, Math.round(sec)); return sec < 60 ? fill(Wd.s_short, { n: sec }) : fill(Wd.m_short, { m: Math.floor(sec / 60), s: sec % 60 }); };
  function estimate() {
    const z = sizeOf(), c = configs[z.id], p = plan({ phases: ed.phaseList().length, per: Number($("per").value) });
    if (configs.none) { $("est").textContent = Wd.none; $("est").classList.add("c3-bad"); $("go").disabled = true; return; }
    $("est").textContent = c ? fill(Wd.est, { len: (Math.round(p.seconds * 10) / 10).toLocaleString(ctx.ui === "en" ? "en" : "tr"), w: z.w, h: z.h, codec: codecName(c.codec) }) : Wd.probing;
    $("go").disabled = !c;
  }
  // which sizes the encoder takes (4K shown only where it does)
  (async () => {
    const found = await Promise.all(SIZES.map(z => pickCodec(z.w, z.h).catch(() => null)));
    if (gone) return;
    SIZES.forEach((z, i) => { if (found[i]) configs[z.id] = found[i]; const o = $("size").querySelector(`option[value="${z.id}"]`); if (z.big && found[i]) { o.hidden = false; o.disabled = false; } else if (!found[i]) o.disabled = true; });
    if (!found.some(Boolean)) configs.none = true;
    if (found.some(Boolean) && configs[pick.size]) $("size").value = pick.size;
    else if (found.some(Boolean) && !configs[$("size").value]) $("size").value = SIZES.find(z => configs[z.id]).id;
    estimate();
  })();
  box.addEventListener("change", estimate);
  // ---------- the language changed: the dialog's words again, all it holds kept (the choices, the focus, the
  // progress); the film being made goes on in its own language
  let shownAt = null;
  const said = () => {
    if (!shownAt) return;
    const x = shownAt;
    $("what").textContent = fill(Wd.working, { p: x.finishing ? Wd.finishing : x.n ? `${x.n} / ${x.N} · ${(ctx.phaseLabel(x.n) || "").replace(/^\d+\.\s*/, "")}` : Wd.opening });
    $("left").textContent = x.left == null || x.finishing ? "" : fill(Wd.left, { t: secText(x.left / 1000) });
  };
  const offLang = I.onLangChange(() => {
    I.apply(box);
    box.querySelectorAll('[data-f="per"] option').forEach(o => { o.textContent = secOf(Number(o.value)); });
    $("close").textContent = running && running === ac ? Wd.stop : Wd.cancel;
    estimate(); said();
  }, { order: I.ORDER.panel, el: shade });
  function close() {
    if (gone) return; gone = true;
    offLang();
    if (ac) ac.abort();
    shade.remove(); document.removeEventListener("focusin", keepIn, true);
    (back && back.isConnected && back.offsetParent !== null ? back : ed.canvas).focus({ preventScroll: true });
  }
  // the focus stays in the dialog while it is open
  const keepIn = (e) => { if (!gone && !shade.contains(e.target)) box.querySelector("select, button:not(:disabled)")?.focus({ preventScroll: true }); };
  document.addEventListener("focusin", keepIn, true);
  box.addEventListener("keydown", (e) => {
    e.stopPropagation();   // (the editor's keys rest while it is open)
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") {
      const f = [...box.querySelectorAll("select, input, button")].filter(x => !x.disabled && x.offsetParent !== null);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { f.at(-1).focus(); e.preventDefault(); } else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault(); }
    }
  });
  shade.addEventListener("pointerdown", (e) => { if (e.target === shade && !running) close(); });
  $("close").addEventListener("click", close);
  $("go").addEventListener("click", async () => {
    const z = sizeOf(); if (!configs[z.id] || running) return;
    ac = new AbortController(); running = ac;
    const chosen = { size: z.id, per: Number($("per").value), orbit: $("orbit").checked, caps: $("caps").checked, by: $("by").value.trim() };
    remember(chosen);
    box.querySelectorAll(".c3-film-set select, .c3-film-set input").forEach(x => { x.disabled = true; });
    $("go").hidden = true; $("close").textContent = Wd.stop; $("run").hidden = false; $("est").hidden = true;
    box.setAttribute("aria-busy", "true"); $("close").focus({ preventScroll: true });
    const bar = $("run").querySelector("progress");
    let painted = 0;
    try {
      const r = await makeFilm(ctx, { w: z.w, h: z.h, ...chosen, config: configs[z.id] }, {
        signal: ac.signal,
        onProgress(x) {
          const now = performance.now(); if (now - painted < 80 && x.i < x.total) return; painted = now;
          bar.value = x.i / x.total;
          shownAt = x; said();
        },
      });
      if (ac.signal.aborted) throw stopped();
      ctx.download(r.blob, r.name);
      ctx.toast(() => fill(Wd.done, { f: r.name, mb: (r.bytes / 1e6).toLocaleString(ctx.ui === "en" ? "en" : "tr", { maximumFractionDigits: 1 }), len: (Math.round(r.seconds * 10) / 10).toLocaleString(ctx.ui === "en" ? "en" : "tr") }));
      ctx.reportExport?.("mp4");
      console.info(`film: ${r.frames} frames, ${r.codec}, ${Math.round(r.ms)} ms, ${r.bytes} bytes`);
    } catch (e) {
      if (e.name === "AbortError") ctx.toast(Wd.stopped);
      else { console.error(e); ctx.toast(e.code === "size" ? Wd.big : fill(Wd.failed, { e: e.message || e }), true); }
    } finally {
      running = null; ac = null; close();
    }
  });
  box.querySelector("select").focus({ preventScroll: true });
  return { close, el: shade };
}
