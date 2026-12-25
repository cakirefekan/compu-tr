// 3d.compu.tr: what a wall is made of and what is put on it. A wall's core is laid of units (a block,
// a brick) or cast (concrete); on each face lie its finishes, the first on the core, the last seen:
// render, gypsum, skim, finish plaster, paint, tiles, insulation. Sizes in cm.
//   unit: [length, height] of one unit's face (the joint pattern), joint: the joint's width
export const WALL_MATERIALS = {
  gazbeton: { tr: "Gazbeton", en: "Aerated concrete block", unit: [60, 25], joint: 0.3, color: "#e8e5dd", jointColor: "#c9c3b7" },
  tugla_yatay: { tr: "Yatay delikli tuğla", en: "Horizontal hollow brick", unit: [19, 19], joint: 1, color: "#c4714d", jointColor: "#e0d6c6" },
  tugla_dolu: { tr: "Dolu tuğla", en: "Solid brick", unit: [19, 5.5], joint: 1, color: "#b2563a", jointColor: "#ddd2c2" },
  bims: { tr: "Bims blok", en: "Pumice block", unit: [39, 19], joint: 1, color: "#b8b3aa", jointColor: "#d9d4ca" },
  briket: { tr: "Briket", en: "Concrete block", unit: [39, 19], joint: 1, color: "#a7a49d", jointColor: "#cfccc5" },
  betonarme: { tr: "Betonarme perde", en: "Reinforced concrete wall", unit: null, joint: 0, color: "#a9abab", jointColor: "#a9abab" },
};
// finishes, from the core outwards (t: thickness)
export const FINISHES = {
  yalitim: { tr: "Isı yalıtımı (mantolama, EPS)", en: "Insulation (ETICS, EPS)", t: 5, color: "#f1f1ee" },
  kaba: { tr: "Kaba sıva", en: "Base render", t: 2, color: "#b9b1a3", rough: true },
  alci: { tr: "Alçı sıva", en: "Gypsum plaster", t: 1, color: "#efebe4" },
  saten: { tr: "Saten alçı", en: "Skim coat", t: 0.2, color: "#f6f4ef" },
  ince: { tr: "İnce sıva", en: "Finish plaster", t: 0.5, color: "#e6e0d4" },
  boya: { tr: "Boya", en: "Paint", t: 0.05, color: null },
  seramik: { tr: "Seramik (fayans)", en: "Ceramic tiles", t: 1, color: "#e2eaed", tile: [30, 60] },
  tas: { tr: "Taş kaplama (subasman)", en: "Stone cladding (plinth)", t: 3, color: "#8f8a82", tile: [40, 20] },
};
// the usual sequences
export const PRESETS = {
  dis: { tr: "Dış cephe: kaba sıva, ince sıva, boya", en: "Facade: render, finish plaster, paint", list: ["kaba", "ince", "boya"] },
  dis_yalitim: { tr: "Dış cephe, yalıtımlı: mantolama, ince sıva, boya", en: "Facade, insulated: ETICS, finish plaster, paint", list: ["yalitim", "ince", "boya"] },
  ic: { tr: "İç mekan: kaba sıva, alçı, saten, boya", en: "Interior: render, gypsum, skim, paint", list: ["kaba", "alci", "saten", "boya"] },
  islak: { tr: "Islak hacim: kaba sıva, seramik", en: "Wet room: render, tiles", list: ["kaba", "seramik"] },
  ciplak: { tr: "Çıplak (sıvasız)", en: "Bare (unfinished)", list: [] },
};
export const DEFAULT_PAINT = { in: "#f3f0e9", out: "#efe3cf" };
// a finish list from its string ("kaba,ince,boya"), unknown names left out
export const listOf = (s) => String(s || "").split(",").map(x => x.trim()).filter(x => FINISHES[x]);
export const presetOf = (s) => { const l = listOf(s).join(","); return Object.keys(PRESETS).find(k => PRESETS[k].list.join(",") === l) || ""; };
export const layersThickness = (s) => listOf(s).reduce((a, k) => a + FINISHES[k].t, 0);

// ---------- textures (canvas, cached): a unit pattern two courses high, a plaster, a tile grid ----------
const cache = new Map();
const PX = 4;   // pixels per cm
function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); return c; }
function noise(g, w, h, amount, seed = 1) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  let s = seed;
  for (let i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; const n = ((s / 2147483647) - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
// -> {canvas, size: [cm wide, cm high]} the texture covers
export function patternOf(kind, key, color) {
  const id = kind + ":" + key + ":" + (color || "");
  if (cache.has(id)) return cache.get(id);
  let out;
  if (kind === "core") {
    const m = WALL_MATERIALS[key] || WALL_MATERIALS.gazbeton;
    if (!m.unit) {
      // cast concrete: smooth grey, the formwork's panel joints and tie holes every 60 x 120 cm
      const W = 120, H = 60, c = canvas(W * PX, H * PX), g = c.getContext("2d");
      g.fillStyle = m.color; g.fillRect(0, 0, c.width, c.height); noise(g, c.width, c.height, 10, 7);
      g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 1; g.strokeRect(0.5, 0.5, c.width - 1, c.height - 1);
      g.fillStyle = "rgba(0,0,0,.18)"; for (const [x, y] of [[15, 15], [105, 15], [15, 45], [105, 45]]) { g.beginPath(); g.arc(x * PX, y * PX, 1.2 * PX, 0, 7); g.fill(); }
      out = { canvas: c, size: [W, H] };
    } else {
      // a running bond: two courses, the second shifted half a unit
      const [L, H] = m.unit, j = Math.max(0.3, m.joint), c = canvas(L * PX, 2 * H * PX), g = c.getContext("2d");
      g.fillStyle = m.jointColor; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = m.color;
      for (const [row, shift] of [[0, 0], [1, L / 2]]) for (const x0 of [-L, 0, L]) g.fillRect((x0 + shift + j / 2) * PX, (row * H + j / 2) * PX, (L - j) * PX, (H - j) * PX);
      noise(g, c.width, c.height, 14, key.length * 31);
      out = { canvas: c, size: [L, 2 * H] };
    }
  } else if (kind === "roof") {
    // roof tiles (kiremit) in courses: 21 wide, 33 up the slope, each course half a tile on; the lower
    // edge of each tile darker (its shadow on the one under it)
    const L = 21, H = 33, c = canvas(2 * L * PX, 2 * H * PX), g = c.getContext("2d"), col = color || "#b5654a";
    g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); noise(g, c.width, c.height, 10, 5);
    for (const [row, shift] of [[0, 0], [1, L / 2]]) {
      g.fillStyle = "rgba(60,20,10,.28)"; g.fillRect(0, (row * H + H - 4) * PX, c.width, 4 * PX);
      g.fillStyle = "rgba(60,20,10,.22)"; for (const x0 of [-L, 0, L, 2 * L]) g.fillRect((x0 + shift) * PX, row * H * PX, 0.6 * PX, H * PX);
    }
    out = { canvas: c, size: [2 * L, 2 * H] };
  } else {
    const f = FINISHES[key] || FINISHES.kaba, col = color || f.color || DEFAULT_PAINT.in;
    if (f.tile) {
      const [L, H] = f.tile, c = canvas(L * PX, H * PX), g = c.getContext("2d");
      g.fillStyle = "#cfd5d6"; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = col; g.fillRect(0.15 * PX, 0.15 * PX, (L - 0.3) * PX, (H - 0.3) * PX); noise(g, c.width, c.height, 5, 3);
      out = { canvas: c, size: [L, H] };
    } else {
      const S = 50, c = canvas(S * PX, S * PX), g = c.getContext("2d");
      g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); noise(g, c.width, c.height, f.rough ? 26 : key === "boya" ? 4 : 9, 11);
      out = { canvas: c, size: [S, S] };
    }
  }
  cache.set(id, out);
  return out;
}

// ---------- section hatches: how a cut surface is filled on a section, by what was cut ----------
// The usual drawing conventions, as textures: concrete solid, blocks dotted, bricks hatched, soil in
// groups of lines, insulation zig-zag. size: [cm, cm] one tile of the pattern covers.
export const SECTION_FILLS = {
  concrete: { tr: "Betonarme", en: "Reinforced concrete", bg: "#3b3e44" },
  gazbeton: { tr: "Gazbeton", en: "Aerated concrete", bg: "#efece5", ink: "#7d776b", draw: "dots", step: 4 },
  tugla: { tr: "Tuğla", en: "Brick", bg: "#f2e4dc", ink: "#9c4f35", draw: "hatch", step: 4 },
  bims: { tr: "Bims / briket", en: "Pumice / concrete block", bg: "#e7e4de", ink: "#6f6b64", draw: "cross", step: 6 },
  plaster: { tr: "Sıva", en: "Plaster", bg: "#d3ccbf" },
  ceramic: { tr: "Seramik", en: "Tiles", bg: "#9fb3ba" },
  insulation: { tr: "Isı yalıtımı", en: "Insulation", bg: "#f3e8ae", ink: "#a08a2c", draw: "zigzag", step: 6 },
  soil: { tr: "Toprak", en: "Soil", bg: "#d6c3a0", ink: "#7a6141", draw: "soil", step: 12 },
  gravel: { tr: "Blokaj (kırma taş)", en: "Hardcore", bg: "#e4ddcf", ink: "#7d7466", draw: "rings", step: 6 },
  lean: { tr: "Grobeton", en: "Blinding concrete", bg: "#bdb9b1", ink: "#6c6862", draw: "dots", step: 3 },
  screed: { tr: "Şap", en: "Screed", bg: "#dedbd4", ink: "#8f8b83", draw: "dots", step: 2.5 },
  finish: { tr: "Döşeme kaplaması", en: "Floor finish", bg: "#8d7f70" },
  membrane: { tr: "Su yalıtımı", en: "Waterproofing", bg: "#1f2124" },
  timber: { tr: "Ahşap", en: "Timber", bg: "#d8b583", ink: "#8a6436", draw: "hatch", step: 3 },
  roof: { tr: "Çatı örtüsü", en: "Roof covering", bg: "#a9765a", ink: "#6e4630", draw: "hatch", step: 3 },
  metal: { tr: "Metal", en: "Metal", bg: "#5a5f68" },
  other: { tr: "Diğer", en: "Other", bg: "#8c9096" },
};
export function sectionFillOf(key) {
  const id = "section:" + key;
  if (cache.has(id)) return cache.get(id);
  const f = SECTION_FILLS[key] || SECTION_FILLS.other, S = f.draw ? f.step * 4 : 20, c = canvas(S * PX, S * PX), g = c.getContext("2d"), s = f.step * PX;
  g.fillStyle = f.bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = g.fillStyle = f.ink || f.bg; g.lineWidth = Math.max(1, PX * 0.35);
  const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const W = c.width;
  if (f.draw === "dots") for (let y = s / 2; y < W; y += s) for (let x = s / 2 + ((y / s) % 2 ? s / 2 : 0); x < W + s; x += s) { g.beginPath(); g.arc(x % W, y, PX * 0.45, 0, 7); g.fill(); }
  if (f.draw === "hatch" || f.draw === "cross") for (let k = -W; k < 2 * W; k += s) { line(k, W, k + W, 0); if (f.draw === "cross") line(k, 0, k + W, W); }
  if (f.draw === "zigzag") for (let y = s / 2; y < W; y += s) { g.beginPath(); for (let x = 0, up = 0; x <= W; x += s / 2, up ^= 1) g.lineTo(x, y + (up ? -s / 3 : s / 3)); g.stroke(); }
  if (f.draw === "rings") for (let y = s / 2; y < W; y += s) for (let x = s / 2 + ((y / s) % 2 ? s / 2 : 0); x < W + s; x += s) { g.beginPath(); g.arc(x % W, y, s / 3, 0, 7); g.stroke(); }
  if (f.draw === "soil") for (let y = 0; y < W; y += s) for (let x = 0; x < W; x += s) for (let k = 0; k < 3; k++) line(x + k * s / 6, y + s * 0.8, x + k * s / 6 + s * 0.35, y + s * 0.45);
  const out = { canvas: c, size: [S, S] };
  cache.set(id, out);
  return out;
}
