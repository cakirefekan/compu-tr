// 3d.compu.tr: the interface around the editor: tools on the left, modes and views on the view,
// objects and properties on the right, hints and the value box below, a task strip on top when a
// lesson gives one. Every button explains itself in a tooltip (strings.js TIPS), every time.
import { createEditor } from "./editor.js";
import { DOOR_OPTIONS } from "./library.js";
import { S, TIPS, HINTS, KEYMAPS } from "./strings.js";
import * as M from "./mesh.js";
import * as SC from "./scene.js";
import * as X from "./export.js";
import { load as loadGeometry } from "./boolean.js";
import * as U from "./units.js";
import * as C from "./curve.js";
import * as K from "./kinds.js";
import * as R from "./recipes.js";
import { parseRules, evaluate, prepare } from "./checks.js";
import * as AR from "./areas.js";
import * as DXF from "./dxf.js";
import * as MT from "./materials.js";
import * as PS from "./plansvg.js";
import { markSVG, animate } from "./mark.js";

const ICONS = {
  select: '<path d="M6 3l13 8.5-6.2 1.6L9.6 19z"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  rotate: '<path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7M19.5 4v4.6h-4.6"/>',
  scale: '<path d="M4 20h7v-7H4zM11 13l9-9M14 4h6v6"/>',
  pushpull: '<path d="M4 15l8 4 8-4-8-4zM4 15v-1M20 15v-1M12 3v8M9 6l3-3 3 3"/>',
  extrude: '<path d="M4 20h16M7 20v-7h10v7M12 3v7M9 6l3-3 3 3"/>',
  inset: '<path d="M4 4h16v16H4z"/><path d="M8.5 8.5h7v7h-7z"/>',
  measure: '<path d="M3 16.5L16.5 3 21 7.5 7.5 21zM7 12.5l2 2M10 9.5l2 2M13 6.5l2 2"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  cylinder: '<path d="M5 6.5c0-1.9 3.1-3.5 7-3.5s7 1.6 7 3.5S15.9 10 12 10 5 8.4 5 6.5zM5 6.5v11c0 1.9 3.1 3.5 7 3.5s7-1.6 7-3.5v-11"/>',
  sphere: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12c0 2 3.8 3.6 8.5 3.6s8.5-1.6 8.5-3.6"/>',
  plane: '<path d="M2.5 16.5l5-8h14l-5 8z"/>',
  union: '<path d="M3 9h6V4h12v11h-6v5H3z"/>',
  difference: '<path d="M3 4h12v6h-6v6H3z"/><path d="M9 10h12v10H9z" stroke-dasharray="2.2 2"/>',
  duplicate: '<path d="M8.5 8.5h11.5v11.5H8.5zM4 15.5V4h11.5"/>',
  delete: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  frame: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.5"/>',
  grid: '<path d="M3 8h18M3 16h18M8 3v18M16 3v18"/>',
  snap: '<path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4"/>',
  share: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  export_stl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  export_glb: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  save_json: '<path d="M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7"/>',
  open_json: '<path d="M3 6h6l2 2h10v11H3z"/>',
  import: '<path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6M8 15h8M12 11v8"/>',
  structure: '<path d="M5 21V7M19 21V7M3 7h18M3 12h18"/><path d="M8 21v-5h8v5"/>',
  style: '<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z"/>',
  offset: '<path d="M4 18V8a4 4 0 0 1 4-4h10"/><path d="M8 20V12a4 4 0 0 1 4-4h8" stroke-dasharray="2 2"/>',
  trim: '<path d="M4 12h16M12 4v16"/><path d="M15 9l5-5M15 4l5 5"/>',
  extend: '<path d="M4 12h10M18 4v16"/><path d="M11 9l3 3-3 3"/>',
  fillet: '<path d="M4 20V12a8 8 0 0 1 8-8h8"/>',
  new: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  panel: '<path d="M3 4h18v16H3zM15 4v16"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  rect: '<path d="M4 6h16v12H4z"/><circle cx="4" cy="6" r="1.4"/><circle cx="20" cy="18" r="1.4"/>',
  circle: '<circle cx="12" cy="12" r="8"/><path d="M12 12h8"/><circle cx="12" cy="12" r="1.2"/>',
  line: '<path d="M4 19L11 6l9 9"/><circle cx="4" cy="19" r="1.4"/><circle cx="11" cy="6" r="1.4"/><circle cx="20" cy="15" r="1.4"/>',
  intersection: '<path d="M3 4h12v12H3z" stroke-dasharray="2.2 2"/><path d="M9 10h12v10H9z" stroke-dasharray="2.2 2"/><path d="M9 10h6v6H9z"/>',
  component: '<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M11 7.5h4.5V13" stroke-dasharray="2 1.6"/>',
  twin: '<path d="M4 6h7v12H4zM13 6h7v12h-7z"/><path d="M11 12h2" stroke-dasharray="1 1"/>',
  unique: '<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M14 6l4 4M18 6l-4 4"/>',
  repair: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.6-.6-.6-2.6z"/>',
  cleanup: '<path d="M14 3l7 7-9 9H6l-3-3z"/><path d="M9 8l7 7M6 19h14"/>',
  spline: '<path d="M3 17c3-9 6-11 9-5s6 4 9-5"/><circle cx="3" cy="17" r="1.4"/><circle cx="21" cy="7" r="1.4"/>',
  face_from: '<path d="M5 18c-1-6 2-12 8-12s8 6 6 10-9 6-14 2z" fill="currentColor" fill-opacity=".25"/>',
  weld: '<path d="M3 15l5-6 4 4M12 13l4-6 5 6"/><circle cx="12" cy="13" r="1.6" fill="currentColor"/>',
  sweep: '<path d="M4 19c0-8 5-13 14-13"/><path d="M15 3h6v6h-6z"/><path d="M3 17h3v4H3z"/>',
  terrain: '<path d="M2 18l5-6 3 3 5-7 7 10z"/><path d="M5 14c3-1 5 1 8-1s5-4 8-3" stroke-dasharray="2 1.6"/>',
  sculpt: '<path d="M2 19c4 0 5-9 10-9s6 9 10 9"/><path d="M12 3v5M9.5 5.5L12 8l2.5-2.5"/>',
  groundgrid: '<path d="M3 16l6-9h12l-6 9z"/><path d="M6 11.5h12M7 16l5-9M11 16l5-9M5 7"/>',
  stamp: '<path d="M2 19c3 0 4-4 7-4h6c3 0 4 4 7 4"/><path d="M8 5h8v9H8z"/>',
  drape: '<path d="M2 18c4 0 5-6 10-6s6 6 10 6"/><path d="M2 12c4 0 5-6 10-6s6 6 10 6" stroke-dasharray="2 1.6"/>',
  detail: '<path d="M3 20L12 4l9 16z"/><path d="M7.5 12h9M12 20l-4.5-8M12 20l4.5-8"/>',
  flip: '<path d="M4 4h16v16H4z"/><path d="M4 20L20 4" stroke-dasharray="2 1.6"/><path d="M4 4l16 16"/>',
  round: '<path d="M4 20V11a7 7 0 0 1 7-7h9"/><path d="M4 4h4M4 4v4" stroke-dasharray="1.6 1.6"/>',
  wall: '<path d="M3 20V8l9-4 9 4v12"/><path d="M3 12h18M3 16h18M8 8v4M16 8v4M12 12v4M8 16v4M16 16v4" stroke-width="1.3"/>',
  slab: '<path d="M2 14l5-6h15l-5 6z"/><path d="M2 14v3h15l5-6V8M17 14v3"/>',
  room: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z" fill="currentColor" fill-opacity=".15"/><path d="M4 8l8 4 8-4M12 12v9"/>',
  section: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z" stroke-dasharray="2 1.6"/><path d="M2 13h20" stroke-width="2.2"/>',
  export_obj: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16.5 4.5l3.6-1 4 15.5-3.6 1z" transform="scale(.92)"/>',
  assembly: '<path d="M3 3h7v7H3zM14 14h7v7h-7z"/><path d="M2 2h20v20H2z" stroke-dasharray="2 1.8"/>',
  breakapart: '<path d="M3 3h7v7H3zM14 14h7v7h-7z"/><path d="M14 3l7 7M21 3l-7 7"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eye_off: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" opacity=".35"/><path d="M4 20L20 4"/>',
  window: '<path d="M4 3h16v18H4zM12 3v18M4 12h16"/>',
  door: '<path d="M6 3h12v18H6z"/><circle cx="15" cy="12" r="1" fill="currentColor"/>',
  table: '<path d="M2 8h20v3H2zM5 11v9M19 11v9"/>',
  chair: '<path d="M7 3v17M7 12h10v8M7 12V3M17 12v8"/>',
  sofa: '<path d="M3 10h18v7H3zM3 10V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2M5 17v3M19 17v3"/>',
  bed: '<path d="M3 6v14M3 13h18v7M3 10h7v3M21 13v-2a2 2 0 0 0-2-2h-6v4"/>',
  wardrobe: '<path d="M5 2h14v20H5zM12 2v20M10 11v3M14 11v3"/>',
  shelf: '<path d="M4 2h16v20H4zM4 8h16M4 14h16"/>',
  counter: '<path d="M2 8h20v3H2zM3 11h18v9H3zM12 11v9"/>',
  stairs: '<path d="M3 21h5v-5h5v-5h5V6h3"/>',
  plant: '<path d="M8 15h8l-1 6H9zM12 15V9M12 9c0-3-2-5-5-5 0 3 2 5 5 5zM12 11c0-3 2-5 5-5 0 3-2 5-5 5z"/>',
  tree: '<path d="M12 21v-8M12 16l-3-2.5M12 14.5l3-2.5"/><path d="M7.5 13.5a4 4 0 0 1 .6-7.4 4.5 4.5 0 0 1 7.8 0 4 4 0 0 1 .6 7.4z"/>',
  wc: '<path d="M7 3h10v5H7zM8 8h8v3a4 4 0 0 1-8 0zM10 15h4v5h-4z"/>',
  basin: '<path d="M4 9h16v3a8 4 0 0 1-16 0zM12 9V5h3M10 16v5h4v-5"/>',
  shower: '<path d="M4 4h16v16H4zM4 4l16 16M20 4L4 20"/><circle cx="12" cy="12" r="1.5"/>',
  bath: '<rect x="3" y="7" width="18" height="10" rx="2"/><rect x="5" y="9" width="14" height="6" rx="3"/>',
  sink: '<path d="M3 6h18v12H3z"/><rect x="5" y="8" width="7" height="8" rx="1.5"/><rect x="14" y="8" width="5" height="8" rx="1.5"/>',
  hob: '<path d="M4 4h16v16H4z"/><circle cx="9" cy="9" r="2.5"/><circle cx="15" cy="9" r="2"/><circle cx="9" cy="15" r="2"/><circle cx="15" cy="15" r="2.5"/>',
  fridge: '<path d="M6 2h12v20H6zM6 10h12M15 5v3M15 13v4"/>',
  wallcab: '<path d="M3 4h18v8H3zM12 4v8M9 9h1M14 9h1M3 20h18"/>',
  hood: '<path d="M10 3h4v7h-4zM4 14l6-4h4l6 4zM4 14h16v2H4z"/>',
  nightstand: '<path d="M5 6h14v13H5zM5 12h14M11 9h2M11 15h2M7 19v2M17 19v2"/>',
  desk: '<path d="M2 9h20v2H2zM4 11v9M15 11h6v9h-6zM15 15h6"/>',
  coffeetable: '<path d="M3 11h18v2H3zM5 13v6M19 13v6M5 17h14"/>',
  tvunit: '<path d="M5 3h14v9H5zM10 12v2h4v-2M2 15h20v6H2zM9 15v6M15 15v6"/>',
  shoecab: '<path d="M4 3h16v2H4zM8 5v3M12 5v3M16 5v3M4 12h16v9H4zM12 12v9"/>',
  mirror: '<path d="M7 3h10v13H7zM5 19h14"/>',
  washer: '<path d="M4 3h16v18H4zM4 7h16"/><circle cx="12" cy="14" r="4"/>',
  radiator: '<path d="M3 8h18v10H3zM7 8v10M11 8v10M15 8v10M3 20v1M21 20v1"/>',
  ceilinglight: '<path d="M4 4h16M7 4v2h10V4M8 6l-2 4h12l-2-4"/>',
  pendant: '<path d="M12 2v8M7 16l2-6h6l2 6zM10 19h4"/>',
  shrub: '<path d="M4 20c0-5 3-9 8-9s8 4 8 9zM8 11c0-3 2-6 4-6s4 3 4 6"/>',
  dishwasher: '<path d="M4 3h16v18H4zM4 7h16M8 5h1M11 5h1"/><path d="M7 11h10v7H7z"/>',
  rug: '<path d="M3 7h18v10H3zM6 9h12v6H6zM2 7v10M22 7v10"/>',
  column: '<path d="M8 3h8v18H8z"/><path d="M6 3h12M6 21h12"/>',
  axis: '<path d="M3 12h13" stroke-dasharray="3 2"/><circle cx="19" cy="12" r="2.6"/><path d="M12 3v6" stroke-dasharray="3 2"/>',
  parcel: '<path d="M3 7l9-4 9 5-3 12-12 1z"/><path d="M7 9l5-2 5 3-2 6-7 1z" stroke-dasharray="2 1.6"/>',
  roof: '<path d="M2 12l10-8 10 8"/><path d="M5 10v10h14V10"/>',
  sheet: '<path d="M4 4h16v16H4z"/><path d="M4 16h16M14 16v4"/>',
  chamfer: '<path d="M4 20V9l5-5h11"/><path d="M4 4h5M4 4v5" stroke-dasharray="1.6 1.6"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ""}</svg>`;
const TOOL_GROUPS = [["select", "move", "rotate", "scale"], ["wall", "slab", "room", "column", "axis", "parcel"], ["rect", "circle", "line", "spline"], ["offset", "trim", "extend", "fillet"], ["pushpull", "extrude", "inset", "measure"], ["sculpt", "section", "library"]];
const TOOLS = TOOL_GROUPS.flat();
const SHAPES = ["box", "cylinder", "sphere", "plane", "groundgrid"];
// example projects, offered when opening a file: a scene in public/examples/<file>.json
const EXAMPLES = [
  { file: "iki-katli-ev", tr: "İki katlı ev, arazisiyle", en: "Two-storey house with its site",
    tr_short: "10 x 8 m; temelden çatıya, sıvası, merdiveni ve kesitiyle", en_short: "10 x 8 m; footings to roof, with its render, stair and section",
    tr_note: "10 x 8 m, iki katlı bir ev, yapım sırasıyla: tek aks düzeni, tekil temeller ve bağ kirişleri, filizler, zemin kat ve kat kirişleri, döşemeler, çatı döşemesine oturan kırma çatı, dolgu duvarlar, kolonlara çakışmayan kapı ve pencereler, U merdiven, adlandırılmış mekanlar ve eşya. Eğimli bir arazide, 3 basamaklı girişi, parseli (TAKS, KAKS, çekmeler), yolu, kaldırımı, giriş yolu, bahçe duvarı ve ağaçlarıyla.",
    en_note: "A 10 x 8 m two-storey house, in building order: one grid, pad footings and tie beams, starter bars, ground and floor beams, slabs, a hip roof on the roof slab, infill walls, doors and windows clear of the columns, a U stair, named rooms and furniture. On a sloping site with a three-step entrance, its plot (site coverage, floor area ratio, setbacks), street, pavement, path, garden wall and trees." },
];
const ACTIONS = ["import", "structure", "style", "roof", "union", "difference", "intersection", "face_from", "weld", "sweep", "terrain", "stamp", "drape", "detail", "flip", "round", "chamfer", "assembly", "breakapart", "duplicate", "twin", "repair", "cleanup", "delete"];
// tool sets: what the toolbar shows. An architect's first lesson does not need the sculpt brush;
// "all" shows everything (and the selection modes). A lesson's data-tools still decides in a lesson.
const TOOLSETS = {
  arch: ["select", "move", "rotate", "wall", "slab", "room", "column", "axis", "rect", "line", "offset", "trim", "extend", "fillet", "pushpull", "measure", "section", "library", "import", "structure", "style", "roof", "duplicate", "twin", "assembly", "delete"],
  mass: ["select", "move", "rotate", "scale", "rect", "circle", "line", "pushpull", "extrude", "inset", "measure", "section", "box", "cylinder", "sphere", "union", "difference", "intersection", "assembly", "breakapart", "duplicate", "twin", "delete"],
  site: ["select", "move", "line", "spline", "measure", "section", "parcel", "import", "groundgrid", "face_from", "terrain", "stamp", "drape", "delete"],
  all: null,
};
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = (s) => { const x = Number(String(s).trim().replace(",", ".")); return Number.isFinite(x) ? x : null; };
const fmt = (x) => String(Math.round(x * 1000) / 1000);

// root: an empty element; opts: {ui: "tr"|"en", embed, onChange, onCheck, links: {open}}
export function createUI(root, opts) {
  const ui = opts.ui, s = S[ui], tips = TIPS[ui], hints = HINTS[ui];
  const t = (k) => s[k] ?? k;
  let keymap = KEYMAPS[localStore("keys") === "blender" ? "blender" : "default"];
  const keyName = (k) => ({ " ": ui === "tr" ? "Boşluk tuşu" : "Space", Delete: ui === "tr" ? "Sil" : "Delete", Home: "Home", Tab: "Tab", Numpad1: "Num 1", Numpad3: "Num 3", Numpad7: "Num 7", Numpad5: "Num 5" }[k] || (k.length === 1 ? k.toUpperCase() : k)) + (k === "D" ? " (Shift)" : "");

  root.className = "c3" + (opts.embed ? " c3-embed" : "");
  root.innerHTML = `
  <header class="c3-bar">
    ${opts.embed ? "" : `<a class="c3-brand" href="/" data-tipraw="${esc(s.brand_title)}"><span class="c3-logo">${markSVG("3d", { size: 20 })}</span><b>compu<span>.tr</span></b></a>`}
    <div class="c3-group">${btn("undo")}${btn("redo")}</div>
    ${opts.embed ? "" : `<div class="c3-group">${btn("new")}${btn("open_json")}${btn("save_json")}</div>`}
    <div class="c3-group">${btn("export_stl", "STL")}${opts.embed ? "" : btn("export_glb", "glTF")}${opts.embed ? "" : btn("export_obj", "OBJ")}${opts.embed ? "" : btn("share")}</div>
    <span class="c3-sp"></span>
    <div class="c3-group">${btn("sheet", s.sheet)}${btn("settings")}${btn("panel")}</div>
    ${opts.embed ? openBadge() : ""}
  </header>
  <section class="c3-task" hidden>
    <p class="c3-task-text"></p>
    <button type="button" class="c3-restart" data-tip="restart" hidden>${icon("undo")}<span>${esc(s.restart)}</span></button>
    <button type="button" class="c3-checkbtn" data-tip="check">${icon("check")}<span>${esc(s.check)}</span></button>
    <div class="c3-result" role="status" aria-live="polite"></div>
  </section>
  <div class="c3-main">
    <nav class="c3-tools" aria-label="${ui === "tr" ? "Araçlar" : "Tools"}">
      <select class="c3-set" data-tip="toolset" aria-label="${esc(s.toolset)}">${Object.keys(TOOLSETS).map(k => `<option value="${k}">${esc(s["set_" + k])}</option>`).join("")}</select>
      ${TOOL_GROUPS.map(g => g.map(k => btn(k, tips[k][0].replace(/ \(.*\)$/, ""), "tool")).join("")).join("<hr>")}
      <hr>${SHAPES.map(k => btn(k, tips[k][0], "shape")).join("")}
      <hr>${ACTIONS.map(k => btn(k, tips[k][0], "action")).join("")}
    </nav>
    <div class="c3-view">
      <div class="c3-vtop"><div class="c3-modes" role="radiogroup">${["object", "face", "edge", "vertex"].map(m => `<button type="button" role="radio" data-mode="${m}" data-tip="mode_${m}">${esc(s["mode_" + m])}</button>`).join("")}</div>
      <div class="c3-views"><select class="c3-wallview" data-tip="wallview" aria-label="${esc(s.wv_label)}">${["finished", "plaster", "raw"].map(v => `<option value="${v}">${esc(s["wv_" + v])}</option>`).join("")}</select>${["plan", "top", "front", "right", "persp"].map(v => `<button type="button" data-view="${v}" data-tip="view_${v}">${esc(s["view_" + v])}</button>`).join("")}${btn("frame")}${btn("grid", "", "gridbtn")}</div></div>
      <div class="c3-secbar" role="toolbar" aria-label="${esc(s.sec_label)}" hidden>
        <span class="c3-seclabel" title="${esc(s.sec_label)}">${icon("section")}</span>
        <span class="c3-secaxes">${["x", "y", "z"].map(a => `<button type="button" data-sec="axis" data-axis="${a}" data-tip="sec_${a}">${a === "z" ? "Plan" : a.toUpperCase()}</button>`).join("")}</span>
        <button type="button" data-sec="minus" data-tip="sec_minus">−</button>
        <label class="c3-secpos" data-tip="sec_pos"><span class="c3-secvar">x</span><input type="text" inputmode="decimal" data-sec="pos" aria-label="${esc(s.sec_label)}"><span class="c3-secunit"></span></label>
        <button type="button" data-sec="plus" data-tip="sec_plus">+</button>
        <input type="range" data-sec="range" aria-label="${esc(s.sec_label)}">
        <button type="button" data-sec="flip" data-tip="sec_flip">⇄</button>
        <button type="button" data-sec="look" data-tip="sec_look">${icon("eye")}</button>
        <button type="button" data-sec="off" data-tip="section_off">✕</button>
      </div>
      <div class="c3-toast" role="status" aria-live="polite" hidden></div>
    </div>
    <aside class="c3-panel">
      <h2>${esc(s.tree)} <button type="button" class="c3-mini c3-addstorey" data-tip="addstorey">${esc(s.add_storey)}</button></h2>
      <nav class="c3-crumbs" aria-label="${esc(s.place)}"></nav><ul class="c3-list"></ul>
      <h2>${esc(s.props)}</h2><div class="c3-props"></div>
    </aside>
  </div>
  <footer class="c3-status">
    <span class="c3-hint"></span>
    <label class="c3-valuebox" data-tip="value"><span>${esc(s.value)}</span><input class="c3-value" type="text" inputmode="decimal" autocomplete="off" spellcheck="false"></label>
    <button type="button" class="c3-snap" data-tip="snap" aria-pressed="true">${icon("snap")}</button>
    <select class="c3-step" data-tip="grid" aria-label="${esc(s.grid)}"></select>
  </footer>
  ${opts.embed ? `<div class="c3-foot" hidden></div>` : ""}
  <div class="c3-tip" role="tooltip" hidden></div>
  <div class="c3-menu" hidden></div>
  <div class="c3-lib" hidden role="menu"></div>
  <input class="c3-file" type="file" accept=".json,application/json,.dxf,image/png,image/jpeg,image/webp" hidden>`;
  // "compu.tr'de aç": the compu.tr badge, the same in every embed (the IDE's too); only where it
  // goes (3d.compu.tr) and its tooltip say which tool opens. Narrow: a strip at the bottom (below).
  function openBadge() {
    const [before, after] = s.open.split("{brand}"), long = (x) => (x ? `<span class="c3-long">${esc(x)}</span>` : "");
    return `<a class="c3-open" target="_blank" rel="noopener" data-tip="open" aria-label="${esc(s.open_title)}" href="/">`
      + markSVG("compu", { size: 15 })
      + `<span>${long(before)}<b>compu<span>.tr</span></b>${long(after)}</span></a>`;
  }
  // A narrow frame (420 px or less, as the IDE's embeds): the badge leaves the top bar for a slim strip
  // at the bottom, with its full text. The same element moves, so its link and tooltip stay.
  function stripOpenBadge() {
    const a = $(".c3-open"), foot = $(".c3-foot");
    if (!a || !foot) return;
    const home = a.parentNode, mq = matchMedia("(max-width: 420px)");
    const place = () => { (mq.matches ? foot : home).append(a); foot.hidden = !mq.matches; };
    mq.addEventListener ? mq.addEventListener("change", place) : mq.addListener(place);
    place();
  }
  function btn(k, label, cls) {
    return `<button type="button" class="c3-b${cls ? " c3-" + cls : ""}" data-act="${k}" data-tip="${k}" aria-label="${esc(tips[k]?.[0] || k)}">${icon(k)}${label ? `<span>${esc(label)}</span>` : ""}</button>`;
  }
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const view = $(".c3-view");
  stripOpenBadge();
  // the compu.tr mark: the badge's plays once now and on hover; the tool's own (the hexagon) on hover
  { const a = $(".c3-open"); if (a) animate(a.querySelector("svg"), { once: true, hover: a }); }
  { const b = $(".c3-brand"); if (b) animate(b.querySelector("svg"), { hover: b }); }

  let ed;
  try { ed = createEditor(view, { t, ui }); }
  catch (e) { view.innerHTML = `<p class="c3-fail">${esc(s.gl_fail)}</p>`; throw e; }

  // ---------- tooltips ----------
  const tip = $(".c3-tip");
  let tipTimer = 0, tipFor = null;
  function tipHtml(el) {
    if (el.dataset.tipraw) return esc(el.dataset.tipraw);
    const k = el.dataset.tip, tt = tips[k];
    if (!tt) return "";
    const key = keymap[k] || (k === "undo" ? "Ctrl+Z" : k === "redo" ? "Ctrl+Y" : "");
    return `<b>${esc(tt[0])}</b>${key ? ` <kbd>${esc(keyName(key))}</kbd>` : ""}<br>${esc(tt[1])}`;
  }
  function showTip(el) {
    const html = tipHtml(el);
    if (!html) return;
    tipFor = el;
    tip.innerHTML = html;
    tip.hidden = false;
    const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left - rr.left + r.width / 2 - tw / 2, y = r.bottom - rr.top + 8;
    if (el.closest(".c3-tools")) { x = r.right - rr.left + 8; y = r.top - rr.top; }
    if (el.closest(".c3-status")) y = r.top - rr.top - th - 8;
    x = Math.max(6, Math.min(rr.width - tw - 6, x));
    if (y + th > rr.height - 4) y = Math.max(4, r.top - rr.top - th - 8);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { clearTimeout(tipTimer); tip.hidden = true; tipFor = null; }
  root.addEventListener("pointerover", (e) => {
    const el = e.target.closest?.("[data-tip],[data-tipraw]");
    if (!el || el === tipFor || e.pointerType === "touch") return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTip(el), tip.hidden ? 380 : 60);
  });
  root.addEventListener("pointerout", (e) => {
    const el = e.target.closest?.("[data-tip],[data-tipraw]");
    if (el && !el.contains(e.relatedTarget)) hideTip();
  });
  root.addEventListener("focusin", (e) => { const el = e.target.closest?.("[data-tip]"); if (el && el.matches(":focus-visible")) showTip(el); });
  root.addEventListener("focusout", hideTip);
  // a finger: the tooltip shows after the tap, for a while
  root.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch") return;
    const el = e.target.closest?.("[data-tip]");
    if (!el) return;
    showTip(el);
    clearTimeout(tipTimer);
    tipTimer = setTimeout(hideTip, 3200);
  });

  // ---------- toast and hints ----------
  const toastEl = $(".c3-toast");
  let toastTimer = 0;
  function toast(text, bad) {
    toastEl.textContent = text;
    toastEl.classList.toggle("bad", !!bad);
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
  }
  const hintEl = $(".c3-hint");
  const setHint = (k) => { hintEl.textContent = hints[k] || ""; };

  // ---------- buttons ----------
  const fileIn = $(".c3-file");
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    if (b.dataset.mode) { ed.setMode(b.dataset.mode); return; }
    if (b.dataset.view) { ed.setView(b.dataset.view); return; }
    if (b.dataset.example) { openMenu.hidden = true; openExample(b.dataset.example); return; }
    if (b.dataset.openfile != null) { openMenu.hidden = true; fileIn.click(); return; }
    // a library item (it has no action of its own): placing it starts
    if (b.dataset.item) { ed.startPlace(b.dataset.item); $(".c3-lib").hidden = true; ed.canvas.focus({ preventScroll: true }); return; }
    if (!act) return;
    if (act === "library") { toggleLibrary(b); return; }
    if (TOOLS.includes(act)) ed.setTool(act);
    else if (act === "assembly" || act === "breakapart") {
      // a library item broken apart loses its sizes, its opening and its wall: asked first
      if (act === "breakapart" && ed.selectedObjects().some(o => o.recipe && !R.isSized(o.recipe)) && !confirm(s.breakapart_lib)) return;
      const err = act === "assembly" ? ed.makeAssembly() : ed.breakApart();
      if (err) toast(s[err], true);
    }
    else if (act === "clearguides") { ed.clearGuides(); }
    else if (act === "roof") { const err = ed.roofSelection(); if (err) toast(s[err], true); else toast(s.roof_made); }
    else if (act === "sheet") { toggleSheet(b); }
    else if (act === "copystorey") { ed.copyStorey(b.dataset.id); toast(s.storey_copied); }
    else if (act === "storeybelow") { ed.addStoreyBelow(); }
    else if (act === "twin") { const err = ed.makeTwins(); if (err) toast(s[err], true); else toast(s.twinned); }
    else if (act === "backsized") { const o = ed.selectedObjects()[0]; if (o) { ed.backToSized(o.id); toast(s.backed_sized); } }
    else if (act === "delstorey") {
      const st = ed.scene.objects.find(x => x.id === b.dataset.id);
      if (st && confirm(s.del_storey_ask.replace("{n}", st.name))) ed.deleteStorey(st.id);
    }
    else if (act === "repair") { const r = ed.repairSelection(); if (r) toast(s.repaired.replace("{f}", r.filled).replace("{l}", r.left ? s.repaired_left.replace("{n}", r.left) : ""), r.left > 0); else toast(s.none_selected, true); }
    else if (act === "cleanup") {
      const n = ed.cleanupSelection(), open = ed.cleanupSelection.open || 0;
      toast((n ? s.cleaned.replace("{n}", n) : s.cleaned_none) + (open ? " " + s.cleaned_open.replace("{n}", open) : ""), !n && open > 0);
    }
    else if (act === "round" || act === "chamfer") {
      loadGeometry();
      let res;
      try { res = await ed.roundSelection(act); } catch { res = { err: "round_fail" }; }
      if (res.err) toast(s[res.err], true);
      else toast(s.rounded.replace("{n}", res.done).replace("{r}", U.show(res.r, ed.unit, ui) + " " + ed.unit) + (res.skipped ? s.rounded_skip.replace("{n}", res.skipped) : ""));
    }
    else if (["face_from", "weld", "sweep", "terrain", "stamp", "drape", "detail", "flip"].includes(act)) {
      const err = { face_from: ed.faceFromCurves, weld: ed.weldCurves, sweep: ed.sweepSelection, terrain: ed.terrainFromSelection,
        stamp: ed.stampSelection, drape: ed.drapeSelection, detail: ed.detailSelection, flip: ed.flipSelection }[act]();
      if (err) toast(s[err] || err, true);
      else if (act === "terrain") toast(s.terrain_hint);
    }
    else if (SHAPES.includes(act)) { ed.addShape(act, shapeNames()); if (!["select", "move", "rotate", "scale"].includes(ed.tool)) ed.setTool("move"); }
    else if (act === "union" || act === "difference" || act === "intersection") runBoolean(act);
    else if (act === "duplicate") ed.duplicate();
    else if (act === "delete") ed.deleteSelection();
    else if (act === "undo") ed.undo();
    else if (act === "redo") ed.redo();
    else if (act === "frame") ed.frameAll();
    else if (act === "grid") { const m = ed.gridShown ? "off" : "on"; ed.setGrid(m); localStore("grid", m); }
    else if (act === "export_stl") exportFile("stl");
    else if (act === "export_glb") exportFile("glb");
    else if (act === "export_obj") exportFile("obj");
    else if (act === "save_json") X.download(new Blob([JSON.stringify(SC.toJSON(ed.scene), null, 1)], { type: "application/json" }), fileBase() + ".json");
    else if (act === "open_json") toggleOpen(b);
    else if (act === "structure") toggleStructure(b);
    else if (act === "style") toggleStyle();
    else if (act === "import") { fileIn.accept = ".dxf,image/png,image/jpeg,image/webp"; fileIn.click(); fileIn.accept = ".json,application/json,.dxf,image/png,image/jpeg,image/webp"; }
    else if (act === "new") { if (!ed.scene.objects.length || confirm(s.new_scene)) ed.replace({ objects: [] }); }
    else if (act === "share") opts.onShare?.();
    else if (act === "panel") { root.classList.toggle(root.clientWidth <= 620 ? "c3-panelopen" : "c3-nopanel"); ed.resize(); }
    else if (act === "settings") toggleMenu(b);
    if (b.closest(".c3-tools")) ed.canvas.focus({ preventScroll: true });
  });
  fileIn.addEventListener("change", async () => {
    const f = fileIn.files[0];
    fileIn.value = "";
    if (!f) return;
    const ext = (f.name.split(".").pop() || "").toLowerCase(), base = f.name.replace(/\.[^.]+$/, "").slice(0, 40);
    // an AutoCAD plan: its lines, layer by layer, ready to become walls
    if (ext === "dxf") {
      try {
        const res = DXF.readDXF(await f.text());
        const r = ed.importDrawing(res, base);
        if (r.err) toast(s[r.err], true); else { toast(s.dxf_done.replace("{s}", DXF.dxfSummary(res, ui))); ed.setView("plan"); }
      } catch { toast(s.dxf_empty, true); }
      return;
    }
    // a picture (a scanned sketch, a site plan): an underlay, scaled next by two points and a length
    if (/^image\//.test(f.type)) {
      try { const { url, w, h } = await shrinkImage(f, 2400); ed.addUnderlay(url, w, h, base); } catch { toast(ui === "tr" ? "Görsel okunamadı." : "Cannot read the picture.", true); }
      return;
    }
    try { ed.replace(SC.parse(JSON.parse(await f.text()), shapeNames())); ed.setView("persp"); } catch { toast(ui === "tr" ? "Dosya okunamadı." : "Cannot read the file.", true); }
  });
  // a picture made at most max pixels wide or high (a scan can be huge), as a JPEG data URL
  async function shrinkImage(f, max) {
    const src = URL.createObjectURL(f);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      return { url: cv.toDataURL("image/jpeg", 0.85), w, h };
    } finally { URL.revokeObjectURL(src); }
  }
  const shapeNames = () => ({ box: tips.box[0], cylinder: tips.cylinder[0], sphere: tips.sphere[0], plane: tips.plane[0], groundgrid: s.shape_grid, object: ui === "tr" ? "Nesne" : "Object" });
  const fileBase = () => (opts.title || (ui === "tr" ? "model" : "model")).replace(/[^\p{L}\p{N}_ -]+/gu, "").trim().replace(/\s+/g, "-").toLowerCase() || "model";
  async function exportFile(kind) {
    // what is printed or sent on: the solids that show (no rooms' air, no plot, no hidden things)
    const objs = ed.scene.objects.filter(o => !ed.isHidden(o) && o.kind !== "room" && o.kind !== "parcel" && o.kind !== "guide" && o.kind !== "underlay");
    if (!objs.length) { toast(s.empty_scene, true); return; }
    const blob = kind === "stl" ? X.stl(objs) : kind === "obj" ? X.obj(objs) : await X.glb(objs);
    X.download(blob, fileBase() + "." + kind);
    ed.exported.add(kind);
    toast(s.exported.replace("{f}", fileBase() + "." + kind));
    opts.onChange?.("export");
  }
  async function runBoolean(op) {
    loadGeometry();
    try { await ed.booleanOp(op); }
    catch (e) {
      toast(e.message === "need" ? s.bool_need : e.message === "open" ? s.bool_open.replace("{n}", e.name_ || (e.message === "open" ? "" : "")) : e.message === "empty" ? s.bool_empty : s.bool_fail, true);
    }
  }

  // the library: its items, each a button that starts placing it
  const lib = $(".c3-lib");
  function toggleLibrary(b) {
    if (!lib.hidden) { lib.hidden = true; return; }
    const items = ["window", "door", "table", "chair", "sofa", "coffeetable", "tvunit", "rug", "bed", "nightstand", "wardrobe", "desk", "shelf", "shoecab", "counter", "sink", "dishwasher", "hob", "hood", "wallcab", "fridge", "wc", "basin", "mirror", "shower", "bath", "washer", "radiator", "ceilinglight", "pendant", "stairs", "plant", "shrub", "tree"];
    lib.innerHTML = `<b>${esc(s.library)}</b><div>${items.map(k => `<button type="button" role="menuitem" data-item="${k}">${icon(k)}<span>${esc(s["lib_" + k])}</span></button>`).join("")}</div>`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    lib.style.left = (r.right - rr.left + 6) + "px"; lib.style.top = "4px";
    lib.hidden = false;
    // beside the button, as low as it fits; taller than the window, it scrolls
    lib.style.top = Math.max(4, Math.min(rr.height - lib.offsetHeight - 4, r.top - rr.top - 40)) + "px";
  }
  document.addEventListener("pointerdown", (e) => { if (!lib.hidden && !lib.contains(e.target) && !e.target.closest('[data-act="library"]')) lib.hidden = true; });
  // opening: a file of one's own, or one of the example projects (whole scenes to look round and take apart)
  const openMenu = document.createElement("div");
  openMenu.className = "c3-menu c3-openmenu"; openMenu.hidden = true; openMenu.setAttribute("role", "menu"); root.appendChild(openMenu);
  function toggleOpen(b) {
    if (!openMenu.hidden) { openMenu.hidden = true; return; }
    const en = ui === "en";
    openMenu.innerHTML = `<button type="button" role="menuitem" class="c3-openfile" data-openfile>${icon("open_json")}<span><b>${esc(s.open_file)}</b><small>${esc(s.open_file_note)}</small></span></button>
      <b class="c3-libsub">${esc(s.examples)}</b>
      ${EXAMPLES.map(x => `<button type="button" role="menuitem" class="c3-openex" data-example="${x.file}" data-tipraw="${esc(x[en ? "en_note" : "tr_note"])}">${icon("roof")}<span><b>${esc(x[en ? "en" : "tr"])}</b><small>${esc(x[en ? "en_short" : "tr_short"])}</small></span></button>`).join("")}`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    openMenu.style.top = (r.bottom - rr.top + 6) + "px"; openMenu.style.left = Math.max(4, r.left - rr.left) + "px";
    openMenu.hidden = false;
  }
  document.addEventListener("pointerdown", (e) => { if (!openMenu.hidden && !openMenu.contains(e.target) && !e.target.closest('[data-act="open_json"]')) openMenu.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !openMenu.hidden) { openMenu.hidden = true; e.stopPropagation(); } }, true);
  // an example model replaces the scene (after asking, when there is one)
  async function openExample(file) {
    if (ed.scene.objects.length && !confirm(s.example_replace)) return;
    try {
      const r = await fetch(new URL("../examples/" + file + ".json", import.meta.url));
      if (!r.ok) throw new Error(String(r.status));
      ed.replace(SC.parse(await r.json(), shapeNames()));
      // the view it was saved with (a section, say), framed on the building rather than the whole site
      ed.showSaved();
      toast(s.example_open);
    } catch { toast(s.example_fail, true); }
  }

  // the structure first: the steps of a frame as it is built, each a button; and for walls drawn first,
  // a frame suggested under them
  const stMenu = document.createElement("div");
  stMenu.className = "c3-menu c3-stmenu"; stMenu.hidden = true; root.appendChild(stMenu);
  // a building phase's name, numbered: storey by storey (the editor's list)
  function phaseLabel(n) {
    const p = ed.phaseList()[n - 1]; if (!p) return "";
    const key = p.k === "frame" && p.roof ? "ph_frame_roof" : "ph_" + p.k;
    return n + ". " + (s[key] || "").replace("{s}", p.st || "");
  }
  function toggleStructure(b) {
    if (!stMenu.hidden) { stMenu.hidden = true; return; }
    const step = (n, k, btns) => `<li><b>${n}. ${esc(s["st_" + k])}</b><span class="c3-muted">${esc(s["st_" + k + "_note"])}</span><div class="c3-btns">${btns}</div></li>`;
    const b2 = (k, l, tip) => `<button type="button" class="c3-mini" data-st="${k}"${tip ? ` data-tipraw="${esc(tip)}"` : ""}>${esc(l)}</button>`;
    stMenu.innerHTML = `<b>${esc(s.st_title)}</b><p class="c3-muted">${esc(s.st_intro)}</p><ol class="c3-steps">
      ${step(1, "grid", b2("tool:axis", tips.axis[0]) + b2("tool:column", tips.column[0]))}
      ${step(2, "found", b2("found:pad", s.found_pad, s.found_pad_tip) + b2("found:strip", s.found_strip, s.found_strip_tip) + b2("found:raft", s.found_raft, s.found_raft_tip) + b2("bars", s.st_bars_show, s.st_bars_tip) + b2("ground", s.st_ground_do, s.st_ground_tip))}
      ${step(3, "beams", b2("beams", s.st_beams_do))}
      ${step(4, "slab", b2("slab", s.st_slab_do) + b2("stair", s.st_stair_do, s.st_stair_tip))}
      ${step(5, "walls", b2("walls", s.st_walls_do) + b2("lintels", s.st_lintels_do, s.st_lintels_tip))}
      ${step(6, "layers", b2("layers", s.st_layers_do, s.st_layers_tip))}
      </ol><hr><b>${esc(s.ph_title)}</b><p class="c3-muted">${esc(s.ph_note)}</p>
      <label class="c3-phase"><input type="range" min="1" max="${ed.phaseList().length}" step="1" value="${Math.min(ed.phase, ed.phaseList().length)}" data-st-phase><span>${esc(phaseLabel(Math.min(ed.phase, ed.phaseList().length)))}</span></label>
      ${b2("watch", s.tl_watch, s.tl_watch_tip)}
      <hr><b>${esc(s.st_suggest)}</b><p class="c3-muted">${esc(s.st_suggest_note)}</p>${b2("suggest", s.st_suggest_do)}
      <hr><b>${esc(s.chk_title)}</b><p class="c3-muted">${esc(s.chk_note)}</p>${b2("check", s.chk_do)}<div class="c3-chk"></div>`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    stMenu.style.left = (r.right - rr.left + 8) + "px"; stMenu.style.top = "8px";
    stMenu.hidden = false;
    // beside the button, as low as it fits
    stMenu.style.top = Math.max(8, Math.min(r.top - rr.top, rr.height - stMenu.offsetHeight - 8)) + "px";
  }
  stMenu.addEventListener("input", (e) => {
    if (!e.target.matches("[data-st-phase]")) return;
    const v = Number(e.target.value); ed.setPhase(v);
    e.target.nextElementSibling.textContent = phaseLabel(v);
  });
  // ---------- the building's timeline: its phases played one after another, like a film ----------
  // A bar over the view: play / pause, a phase back and on, the phases as a track (each a dot that goes
  // to it), the speed, the camera's slow turn on or off, and the phase's caption. It plays from the dug
  // pit to the finished building, the camera turning slowly round it; touching the view pauses it.
  const tl = document.createElement("div");
  tl.className = "c3-timeline"; tl.hidden = true; tl.setAttribute("role", "toolbar"); tl.setAttribute("aria-label", s.tl_label);
  view.appendChild(tl);
  const svgI = (d) => `<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
  const IC = { play: svgI("M4 2.5v11l9-5.5z"), pause: svgI("M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z"), prev: svgI("M3 2.5h2v11H3zM14 2.5v11L6 8z"), next: svgI("M11 2.5h2v11h-2zM2 2.5v11L10 8z"), orbit: `<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><ellipse cx="8" cy="9" rx="6.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 3.5h6v5H5z" fill="currentColor"/><path d="M12.2 5.4l2.6 2.4-3.4.9z" fill="currentColor"/></svg>`, close: svgI("M3.4 2 2 3.4 6.6 8 2 12.6 3.4 14 8 9.4l4.6 4.6 1.4-1.4L9.4 8 14 3.4 12.6 2 8 6.6z") };
  let tlPlaying = false, tlTimer = 0, tlRaf = 0, tlSpeed = 1, tlOrbit = true;
  const tlCount = () => ed.phaseList().length;   // the last one is the finished building
  const tlCaption = (n) => phaseLabel(n);
  // a phase's "why", in one sentence, under its name
  const tlWhy = (n) => { const p = ed.phaseList()[n - 1]; if (!p) return ""; return s["ph_why_" + (p.k === "frame" && p.roof ? "frame_roof" : p.k)] || ""; };
  function tlBuild() {
    const N = tlCount();
    tl.innerHTML = `<button type="button" class="c3-tl-btn" data-tl="prev" data-tipraw="${esc(s.tl_prev)}">${IC.prev}</button>
      <button type="button" class="c3-tl-btn c3-tl-play" data-tl="play" data-tipraw="${esc(s.tl_play)}">${IC.play}</button>
      <button type="button" class="c3-tl-btn" data-tl="next" data-tipraw="${esc(s.tl_next)}">${IC.next}</button>
      <div class="c3-tl-track"><input type="range" min="1" max="${N}" step="1" value="1" data-tl-range aria-label="${esc(s.tl_label)}">
        <div class="c3-tl-ticks">${Array.from({ length: N }, (_, i) => `<button type="button" data-tl-go="${i + 1}" data-tipraw="${esc(tlCaption(i + 1))}"></button>`).join("")}</div></div>
      <select data-tl-speed data-tipraw="${esc(s.tl_speed)}"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
      <button type="button" class="c3-tl-btn" data-tl="orbit" aria-pressed="${tlOrbit}" data-tipraw="${esc(s.tl_orbit)}">${IC.orbit}</button>
      <button type="button" class="c3-tl-btn" data-tl="close" data-tipraw="${esc(s.tl_close)}">${IC.close}</button>
      <div class="c3-tl-cap" aria-live="polite"><b></b> <span></span><small></small></div>`;
  }
  function tlSet(n) {
    const N = tlCount(); n = Math.max(1, Math.min(N, n));
    ed.setPhase(n >= N ? 99 : n);
    tl.querySelector("[data-tl-range]").value = n;
    tl.querySelectorAll("[data-tl-go]").forEach(b => b.classList.toggle("on", Number(b.dataset.tlGo) <= n));
    const cap = tl.querySelector(".c3-tl-cap"), name = tlCaption(n).replace(/^\d+\.\s*/, "");
    cap.querySelector("b").textContent = n + " / " + N; cap.querySelector("span").textContent = name; cap.querySelector("small").textContent = tlWhy(n);
    ed.flashPhase(n);
    const pb = tl.querySelector(".c3-tl-play"); if (pb && !tlPlaying) pb.dataset.tipraw = n >= N ? s.tl_replay : s.tl_play;
    const sl = stMenu.querySelector("[data-st-phase]"); if (sl) { sl.value = n; sl.nextElementSibling.textContent = phaseLabel(n); }
  }
  const tlAt = () => Number(tl.querySelector("[data-tl-range]").value);
  function tlPlay(on) {
    tlPlaying = on; clearTimeout(tlTimer); cancelAnimationFrame(tlRaf);
    const pb = tl.querySelector(".c3-tl-play"); pb.innerHTML = on ? IC.pause : IC.play; pb.dataset.tipraw = on ? s.tl_pause : tlAt() >= tlCount() ? s.tl_replay : s.tl_play;
    if (!on) return;
    if (tlAt() >= tlCount()) tlSet(1);
    const tick = () => { const n = tlAt() + 1; tlSet(n); if (n >= tlCount()) { tlPlay(false); return; } tlTimer = setTimeout(tick, 2800 / tlSpeed); };
    tlTimer = setTimeout(tick, 2800 / tlSpeed);
    let last = performance.now();
    const spin = (now) => { if (!tlPlaying) return; if (tlOrbit) ed.orbitBy(((now - last) / 1000) * 5 * tlSpeed); last = now; tlRaf = requestAnimationFrame(spin); };
    tlRaf = requestAnimationFrame(spin);
  }
  // (its last phase is the finished building, in the finished view: the editor ends the phases there)
  // (while it plays the scaffold is seen through: the walls going up behind it show)
  function tlOpen() { tlBuild(); tl.hidden = false; ed.setSiteGhost(true); ed.frameBuilding(); tlSet(1); tlPlay(true); }
  function tlClose() { tlPlay(false); tl.hidden = true; ed.setSiteGhost(false); ed.setPhase(99); }
  tl.addEventListener("click", (e) => {
    const go = e.target.closest("[data-tl-go]"); if (go) { tlPlay(false); tlSet(Number(go.dataset.tlGo)); return; }
    const b = e.target.closest("[data-tl]"); if (!b) return;
    const k = b.dataset.tl;
    if (k === "play") tlPlay(!tlPlaying);
    else if (k === "prev") { tlPlay(false); tlSet(tlAt() - 1); }
    else if (k === "next") { tlPlay(false); tlSet(tlAt() + 1); }
    else if (k === "orbit") { tlOrbit = !tlOrbit; b.setAttribute("aria-pressed", String(tlOrbit)); }
    else if (k === "close") tlClose();
  });
  tl.addEventListener("input", (e) => {
    if (e.target.matches("[data-tl-range]")) { tlPlay(false); tlSet(Number(e.target.value)); }
    if (e.target.matches("[data-tl-speed]")) { tlSpeed = Number(e.target.value) || 1; if (tlPlaying) tlPlay(true); }
  });
  // (a touch on the view itself, to look round: the film pauses)
  view.addEventListener("pointerdown", (e) => { if (tlPlaying && !tl.contains(e.target)) tlPlay(false); });
  stMenu.addEventListener("click", (e) => {
    const x = e.target.closest("[data-st]");
    if (!x) return;
    const k = x.dataset.st;
    if (k === "watch") { stMenu.hidden = true; tlOpen(); return; }
    if (k.startsWith("tool:")) { ed.setTool(k.slice(5)); stMenu.hidden = true; return; }
    if (k === "check") {
      const list = ed.checkStructure(), box = stMenu.querySelector(".c3-chk");
      box.innerHTML = list.length ? `<ul>${list.map(w => `<li class="c3-bad">${esc(s[w.key] || w.key)}${w.names.length ? ` <small>(${esc(w.names.slice(0, 6).join(", "))}${w.names.length > 6 ? ", ..." : ""})</small>` : ""}</li>`).join("")}</ul>` : `<p class="c3-good">${esc(s.chk_ok)}</p>`;
      return;
    }
    if (k === "bars") { const t2 = ed.toggleColumnsForBars(); if (t2.err) toast(s[t2.err], true); else toast(t2.hidden ? s.st_bars_shown : s.st_bars_hidden); return; }
    if (k === "layers") { ed.floorLayers().then(r => { if (r.err) toast(s[r.err] || r.err, true); else toast(s.st_done.replace("{n}", r.made)); }, () => toast(s.st_layers_fail, true)); return; }
    const r = k === "stair" ? ed.stairSupports() : k === "lintels" ? ed.placeLintels() : k === "ground" ? ed.framedGround() : k === "beams" ? ed.placeBeams() : k === "slab" ? ed.slabOnBeams() : k === "walls" ? ed.infillWalls() : k === "suggest" ? ed.suggestStructure() : k.startsWith("found:") ? ed.foundations(k.slice(6)) : null;
    if (!r) return;
    if (r.err) { toast(s[r.err] || r.err, true); return; }
    // the stairs and the slabs as they now are: the rooms over a stair well leave the well out
    if (k === "stair" || k === "slab") ed.fitRooms().catch(() => { });
    toast(k === "suggest" ? s.st_suggested.replace("{c}", r.columns).replace("{b}", r.beams) : s.st_done.replace("{n}", r.made));
  });
  document.addEventListener("pointerdown", (e) => { if (!stMenu.hidden && !stMenu.contains(e.target) && !e.target.closest('[data-act="structure"]')) stMenu.hidden = true; });
  // style guides: how a plan and a building are made in one approach (modern, brutalist, gothic,
  // Ottoman classical...), with the steps in this tool and what a teacher checks; printable
  const styleBox = document.createElement("div");
  styleBox.className = "c3-stylebox"; styleBox.hidden = true; root.appendChild(styleBox);
  let STYLES = [], styleId = localStore("style");
  const SEC = ["principles", "plan", "structure", "massing", "facade", "materials", "roof", "numbers", "in_tool", "checks", "avoid"];
  function styleHtml(st, forPrint) {
    const L = st[ui] || st.tr, list = (k) => (L[k] && L[k].length ? `<h3>${esc(s["sg_" + k])}</h3>${k === "in_tool" ? "<ol>" : "<ul>"}${L[k].map(x => `<li>${esc(x)}</li>`).join("")}${k === "in_tool" ? "</ol>" : "</ul>"}` : "");
    return `<h2>${esc(L.name)}</h2><p class="c3-sgmeta">${esc(st.period || "")}${st.examples && st.examples.length ? " · " + esc(s.sg_examples) + ": " + esc(st.examples.join(", ")) : ""}</p><p>${esc(L.summary || "")}</p>${SEC.map(list).join("")}${forPrint ? `<p class="c3-sgfoot">${esc(s.sg_foot)}</p>` : ""}`;
  }
  async function toggleStyle() {
    if (!styleBox.hidden) { styleBox.hidden = true; return; }
    // the guides load the first time they are opened (they are long)
    if (!STYLES.length) { try { STYLES = (await import("./styles.js")).STYLES; } catch { STYLES = []; } }
    if (!STYLES.length) { toast(s.sg_none, true); return; }
    if (!STYLES.some(x => x.id === styleId)) styleId = STYLES[0].id;
    const st = STYLES.find(x => x.id === styleId);
    styleBox.innerHTML = `<div class="c3-sghead"><b>${esc(s.sg_title)}</b><select data-sg="pick" aria-label="${esc(s.sg_title)}">${STYLES.map(x => `<option value="${x.id}"${x.id === styleId ? " selected" : ""}>${esc((x[ui] || x.tr).name)}</option>`).join("")}</select>
      <button type="button" class="c3-mini" data-sg="print">${esc(s.sg_print)}</button><button type="button" class="c3-mini" data-sg="close" aria-label="${esc(s.sg_close)}">✕</button></div>
      <p class="c3-muted">${esc(s.sg_intro)}</p><div class="c3-sgbody">${styleHtml(st)}</div>`;
    styleBox.hidden = false;
  }
  styleBox.addEventListener("change", (e) => { if (e.target.dataset.sg === "pick") { styleId = e.target.value; localStore("style", styleId); styleBox.hidden = true; toggleStyle(); } });
  styleBox.addEventListener("click", (e) => {
    const k = e.target.closest("[data-sg]") && e.target.closest("[data-sg]").dataset.sg;
    if (k === "close") styleBox.hidden = true;
    if (k === "print") {
      const st = STYLES.find(x => x.id === styleId), w = window.open("", "_blank");
      if (!w) { toast(s.popup_blocked, true); return; }
      w.document.write(`<!doctype html><html lang="${ui}"><meta charset="utf-8"><title>${esc((st[ui] || st.tr).name)} · ${esc(s.sg_title)}</title><style>body{font:11pt/1.45 system-ui,sans-serif;max-width:170mm;margin:12mm auto;color:#111}h2{font-size:18pt;margin:0 0 2mm}h3{font-size:11.5pt;margin:5mm 0 1mm;border-bottom:.3mm solid #999}ul,ol{margin:0;padding-left:6mm}li{margin:.6mm 0}.c3-sgmeta,.c3-sgfoot{color:#555;font-size:9.5pt}@page{size:A4;margin:12mm}</style>${styleHtml(st, true)}</html>`);
      w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
    }
  });
  // the hand-in: a plan, the four elevations, the maquette look, a PNG sheet at a scale
  const sheetMenu = document.createElement("div");
  sheetMenu.className = "c3-menu c3-sheetmenu"; sheetMenu.hidden = true; root.appendChild(sheetMenu);
  let sheetScale = 100, sheetPaper = "A3";
  function toggleSheet(b) {
    if (!sheetMenu.hidden) { sheetMenu.hidden = true; return; }
    const views = [["plan", s.v_plan], ["elev_N", s.v_elev_N], ["elev_S", s.v_elev_S], ["elev_E", s.v_elev_E], ["elev_W", s.v_elev_W], ["persp", s.view_persp]];
    sheetMenu.innerHTML = `<b>${esc(s.sheet)}</b>
      <div class="c3-sheetviews">${views.map(([k, l]) => `<button type="button" data-sview="${k}">${esc(l)}</button>`).join("")}</div>
      <label class="c3-check"><input type="checkbox" data-sset="maquette"${ed.maquette ? " checked" : ""}> ${esc(s.maquette)}</label>
      <label>${esc(s.sheet_scale)} <select data-sset="scale">${[50, 100, 200, 500].map(v => `<option value="${v}"${v === sheetScale ? " selected" : ""}>1:${v}</option>`).join("")}</select></label>
      <label>${esc(s.sheet_paper)} <select data-sset="paper">${["A4", "A3", "A2", "A1"].map(v => `<option${v === sheetPaper ? " selected" : ""}>${v}</option>`).join("")}</select></label>
      <button type="button" class="c3-checkbtn" data-sset="png">${esc(s.sheet_png)}</button>
      <button type="button" class="c3-checkbtn" data-sset="svg" data-tipraw="${esc(s.sheet_svg_tip)}">${esc(s.sheet_svg)}</button>
      <button type="button" class="c3-checkbtn" data-sset="print" data-tipraw="${esc(s.sheet_print_tip)}">${esc(s.sheet_print)}</button>
      <p class="c3-muted">${esc(s.sheet_note)}</p>`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    sheetMenu.style.top = (r.bottom - rr.top + 6) + "px"; sheetMenu.style.right = (rr.right - r.right) + "px";
    sheetMenu.hidden = false;
  }
  sheetMenu.addEventListener("click", async (e) => {
    const v = e.target.closest("[data-sview]");
    if (v) { if (v.dataset.sview !== "plan") ed.clearSection(); ed.setView(v.dataset.sview); return; }
    // the plan as a drawing: vector, with walls poché'd, door swings, window marks, room names and
    // areas, dimension chains, grid lines, the level, north and a scale bar
    const vec = e.target.closest('[data-sset="svg"], [data-sset="print"]');
    if (vec) {
      const svg = planSheet();
      if (!svg) { toast(s.empty_scene, true); return; }
      if (vec.dataset.sset === "svg") { X.download(new Blob([svg], { type: "image/svg+xml" }), fileBase() + "-plan.svg"); ed.exported.add("svg"); toast(s.exported.replace("{f}", fileBase() + "-plan.svg")); opts.onChange?.("export"); }
      else {
        const w = window.open("", "_blank");
        if (!w) { toast(s.popup_blocked, true); return; }
        w.document.write(`<!doctype html><title>${esc(fileBase())}</title><style>@page{size:${sheetPaper} landscape;margin:0}html,body{margin:0}svg{display:block;width:100%;height:auto}</style>${svg}`);
        w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
      }
      return;
    }
    if (e.target.closest('[data-sset="png"]')) {
      const blob = await ed.exportSheet({ paper: sheetPaper, scale: sheetScale, title: opts.title || "" });
      X.download(blob, fileBase() + "-" + (ed.view || "pafta") + ".png");
      ed.exported.add("png"); toast(s.exported.replace("{f}", fileBase() + ".png")); opts.onChange?.("export");
    }
  });
  function planSheet() {
    const sc = ed.scene, here = ed.inside && sc.objects.find(o => o.id === ed.inside);
    const st = here ? (here.kind === "storey" ? here : SC.storeyOf(sc, here)) : sc.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0))[0] || null;
    if (!sc.objects.some(o => !ed.isHidden(o) && o.mesh && (o.mesh.f.length))) return null;
    const hidden = new Set(sc.objects.filter(o => ed.isHidden(o) || o.kind === "underlay" || o.kind === "guide" || o.kind === "foundation" || o.kind === "rebar").map(o => o.id));
    const rooms = sc.objects.filter(o => o.kind === "room" && !ed.isHidden(o) && (!st || SC.storeyOf(sc, o) === st)).map(o => {
      const b = M.bounds(SC.worldMesh(o).v); return { name: o.name, area: AR.roomArea(o) / 1e4, at: [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2] };
    });
    // the rooms' finishes are not modelled yet; a clash (a column in an opening) is told, and drawn circled
    let warn = [];
    const hide = new Set([...hidden, ...sc.objects.filter(o => o.kind === "foundation" || o.kind === "rebar").map(o => o.id)]);
    try {
      const svg = PS.planSVG(sc, { storeyId: st ? st.id : null, scale: sheetScale, paper: sheetPaper, title: opts.title || "", lang: ui, rooms, hiddenIds: hide, onWarn: (l) => { warn = l || []; } });
      if (warn.length) toast(s.sheet_clash.replace("{n}", warn.length), true);
      return svg;
    } catch { return null; }
  }
  sheetMenu.addEventListener("change", (e) => {
    const k = e.target.dataset.sset;
    if (k === "maquette") ed.setMaquette(e.target.checked);
    if (k === "scale") sheetScale = Number(e.target.value) || 100;
    if (k === "paper") sheetPaper = e.target.value;
  });
  document.addEventListener("pointerdown", (e) => { if (!sheetMenu.hidden && !sheetMenu.contains(e.target) && !e.target.closest('[data-act="sheet"]')) sheetMenu.hidden = true; });
  // settings: shortcut letters, theme, language
  const menu = $(".c3-menu");
  function toggleMenu(b) {
    if (!menu.hidden) { menu.hidden = true; return; }
    const keys = localStore("keys") === "blender" ? "blender" : "default", theme = localStore("theme") || "auto";
    menu.innerHTML = `
      <label data-tip="units">${esc(s.units)} <select data-set="unit">${["m", "cm", "mm"].map(u => `<option value="${u}"${ed.unit === u ? " selected" : ""}>${u}</option>`).join("")}</select></label>
      <label data-tip="nav">${esc(s.nav)} <select data-set="nav"><option value="easy"${ed.nav === "easy" ? " selected" : ""}>${esc(s.nav_easy)}</option><option value="cad"${ed.nav === "cad" ? " selected" : ""}>${esc(s.nav_cad)}</option></select></label>
      <label>${esc(s.keys_label)} <select data-set="keys"><option value="default"${keys === "default" ? " selected" : ""}>${esc(s.keys_default)}</option><option value="blender"${keys === "blender" ? " selected" : ""}>${esc(s.keys_blender)}</option></select></label>
      ${opts.embed ? "" : `<label>${esc(s.theme)} <select data-set="theme">${["auto", "light", "dark"].map(v => `<option value="${v}"${theme === v ? " selected" : ""}>${{ auto: ui === "tr" ? "Sistem" : "System", light: ui === "tr" ? "Açık" : "Light", dark: ui === "tr" ? "Koyu" : "Dark" }[v]}</option>`).join("")}</select></label>
      <label>${esc(s.lang)} <select data-set="lang"><option value="tr"${ui === "tr" ? " selected" : ""}>Türkçe</option><option value="en"${ui === "en" ? " selected" : ""}>English</option></select></label>`}`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    menu.style.top = (r.bottom - rr.top + 6) + "px"; menu.style.right = (rr.right - r.right) + "px";
    menu.hidden = false;
  }
  menu.addEventListener("change", (e) => {
    const k = e.target.dataset.set, v = e.target.value;
    if (k === "unit") { ed.setUnit(v); return; }
    if (k === "nav") { ed.setNav(v); if (!opts.embed) localStore("nav", v); return; }
    localStore(k, v);
    if (k === "keys") { keymap = KEYMAPS[v === "blender" ? "blender" : "default"]; }
    if (k === "theme") opts.onTheme?.(v);
    if (k === "lang") opts.onLang?.(v);
  });
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('[data-act="settings"]')) menu.hidden = true; });

  // ---------- snapping and the value box ----------
  const snapBtn = $(".c3-snap"), stepSel = $(".c3-step"), valueIn = $(".c3-value");
  snapBtn.addEventListener("click", () => ed.setSnap(!ed.snap.on));
  stepSel.addEventListener("change", () => ed.setSnap(null, U.toCm(Number(stepSel.value), ed.unit)));
  function drawSteps() {
    const u = ed.unit, cur = Math.round(U.inUnit(ed.snap.step, u) * 1e6) / 1e6;
    const list = U.STEPS[u].includes(cur) ? U.STEPS[u] : [...U.STEPS[u], cur].sort((a, b) => a - b);
    stepSel.innerHTML = list.map(v => `<option value="${v}"${Math.abs(v - cur) < 1e-9 ? " selected" : ""}>${String(v).replace(".", ui === "tr" ? "," : ".")} ${u}</option>`).join("");
  }
  ed.on("snap", ({ on }) => { snapBtn.setAttribute("aria-pressed", String(on)); snapBtn.classList.toggle("on", on); drawSteps(); });
  ed.on("unit", () => { drawSteps(); drawProps(); });
  ed.on("notice", (k) => toast(t(k), k === "draw_outside"));
  snapBtn.classList.add("on");
  valueIn.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const err = ed.applyValue(valueIn.value);
      if (err) toast(s[err] && err !== "bad" ? s[err] : err === "need_sel" ? s.none_selected : (ui === "tr" ? "Bu değer kullanılamadı." : "That value cannot be used."), true);
      else { valueIn.value = ""; ed.canvas.focus({ preventScroll: true }); }
    } else if (e.key === "Escape") { valueIn.value = ""; ed.cancel(); ed.canvas.focus({ preventScroll: true }); }
    e.stopPropagation();
  });
  ed.on("value", ({ value, text }) => { if (document.activeElement !== valueIn) valueIn.value = text != null ? text : U.show(value, ed.unit, ui); });

  // ---------- keys ----------
  // the editor knows whether a number would be used (a tool's value, a stamp's margin, a terrain's base,
  // a section's height ...); else the digits are shortcuts (modes 1-4)
  const wantsValue = () => ed.wantsValue();
  root.ownerDocument.addEventListener("keydown", (e) => {
    const inField = e.target.closest?.("input, select, textarea") || e.target.isContentEditable;
    if (inField) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { ed.undo(); e.preventDefault(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { ed.redo(); e.preventDefault(); }
      else if (k === "d") { ed.duplicate(); e.preventDefault(); }
      return;
    }
    // "x5" after a copy: five copies in a row (before x locks the axis)
    if ((e.key === "x" && ed.canArray) || ((e.key === "*" || e.key === "/") && ed.hasCopy)) { valueIn.focus(); valueIn.value = e.key; e.preventDefault(); return; }
    if (ed.key(e)) { e.preventDefault(); return; }
    // Delete, and Backspace (the Mac's delete key): the selection goes
    if ((e.key === "Backspace" || e.key === "Delete") && !ed.drawing && !ed.dragging && ed.selection.length && (!opts.allowed || opts.allowed("delete"))) { ed.deleteSelection(); e.preventDefault(); return; }
    // a number: into the value box (the tool takes it at Enter)
    if (/^[0-9.,-]$/.test(e.key) && wantsValue()) {
      valueIn.focus();
      valueIn.value = e.key;
      e.preventDefault();
      return;
    }
    if (e.key === "Enter" && valueIn.value) { valueIn.focus(); return; }
    // Space switches to Select: not in the middle of a drawing, which it would throw away
    if (e.key === " " && (ed.drawing || ed.dragging)) { e.preventDefault(); return; }
    const act = Object.keys(keymap).find(a => keymap[a] === e.key || keymap[a] === e.code || (keymap[a].length === 1 && keymap[a] === e.key.toLowerCase() && !e.shiftKey));
    if (!act || e.altKey) return;
    if (opts.allowed && !opts.allowed(act)) return;
    e.preventDefault();
    if (TOOLS.includes(act)) ed.setTool(act);
    else if (act.startsWith("mode_")) {
      // with the mode bar hidden (a tool set), a digit must not switch to a mode nobody can see
      if ($(".c3-modes").hidden) return;
      const m = act.slice(5);
      ed.setMode(e.key === "Tab" ? (ed.mode === "object" ? (lastEditMode || "face") : "object") : m);
    }
    else if (act.startsWith("view_")) ed.setView(act.slice(5));
    else if (act === "frame") ed.frameAll();
    else if (act === "duplicate") ed.duplicate();
    else if (act === "delete") ed.deleteSelection();
  });
  let lastEditMode = "face";

  // ---------- state shown ----------
  ed.on("tool", (tl) => {
    // the wall tool shows its options in the panel
    if (tl === "wall" || ed.selection.length === 0) drawProps();
    $$(".c3-tool").forEach(b => b.classList.toggle("on", b.dataset.act === tl));
    setHint(tl);
  });
  ed.on("mode", (m) => {
    if (m !== "object") lastEditMode = m;
    $$(".c3-modes button").forEach(b => { b.classList.toggle("on", b.dataset.mode === m); b.setAttribute("aria-checked", String(b.dataset.mode === m)); });
  });
  ed.on("view", (v) => { $$(".c3-views button[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v || (v === "perspective" && b.dataset.view === "persp"))); opts.onChange?.("view"); });
  // the ground grid: on, off, or (never chosen) hidden where a terrain is
  { const g0 = localStore("grid"); if (g0 === "on" || g0 === "off") ed.setGrid(g0); const sync = () => { const b = $('[data-act="grid"]'); if (b) b.setAttribute("aria-pressed", String(ed.gridShown)); }; ed.on("grid", sync); ed.on("change", sync); sync(); }
  ed.on("wallview", (v) => { const wv = $(".c3-wallview"); if (wv && wv.value !== v) wv.value = v; });
  { const wv = $(".c3-wallview"); if (wv) { const v0 = localStore("wallview"); if (v0 && v0 !== "finished") { wv.value = v0; ed.setWallView(v0); } wv.addEventListener("change", () => { ed.setWallView(wv.value); localStore("wallview", wv.value); ed.canvas.focus({ preventScroll: true }); }); } }
  ed.on("status", ({ hint }) => setHint(hint === "select" && ed.planLock ? "select_plan" : hint));
  ed.on("history", ({ undo, redo }) => { $('[data-act="undo"]').disabled = !undo; $('[data-act="redo"]').disabled = !redo; });
  ed.on("change", () => { drawList(); drawProps(); opts.onChange?.("scene"); });
  ed.on("live", () => drawProps(true));
  ed.on("select", () => { drawList(); drawProps(); opts.onChange?.("select"); });
  ed.on("measure", (d) => toast(s.measure_d.replace("{d}", U.show(d, ed.unit, ui) + " " + ed.unit)));

  // ---------- the tree (Ağaç): storeys, things, their parts; guests under their host ----------
  const list = $(".c3-list"), crumbs = $(".c3-crumbs");
  const kindName = (k) => K.label(k, ui);
  function drawList() {
    const sc = ed.scene, ids = new Set(ed.selection.map(x => x.id)), inside = ed.inside;
    const path = new Set(inside ? [inside, ...SC.ancestors(sc, sc.objects.find(o => o.id === inside) || {}).map(a => a.id)] : []);
    const rows = [];
    const row = (o, depth, guest) => {
      const isC = K.KINDS[K.kindOf(o.kind)].container, here = o.id === inside;
      // a storey shows its level as architects write it: ±0,00 / +3,00
      const small = o.kind === "storey" ? kotText(o.elevation || 0) : o.curve ? s.curve.toLocaleLowerCase(ui === "tr" ? "tr" : "en") : kindName(o.kind);
      rows.push(`<li style="padding-left:${depth * 14}px" class="${here ? "here" : ""}"><button type="button" class="c3-eye${o.hidden ? " off" : ""}" data-eye="${o.id}" data-tip="eye" aria-label="${esc(o.hidden ? s.show : s.hide)}">${icon(o.hidden ? "eye_off" : "eye")}</button>`
        + `<button type="button" data-id="${o.id}" class="${ids.has(o.id) ? "on" : ""}">${guest ? "<em>↳</em>" : ""}<i style="background:${isC && o.kind === "storey" ? "transparent" : o.color}"></i><span>${esc(o.name)}</span><small>${esc(small)}</small></button></li>`);
      // what is in it: a storey always shows its things; a thing with parts only when the reader is in it
      if (isC && (o.kind === "storey" || o.kind === "building" || path.has(o.id))) for (const c of kidsOf(o.id)) walk(c, depth + 1);
    };
    const kidsOf = (id) => sc.objects.filter(o => (o.parent || "") === (id || "") && !(o.host && sc.objects.some(h => h.id === o.host)))
      .sort((a, b) => (a.kind === "storey" && b.kind === "storey" ? (b.elevation || 0) - (a.elevation || 0) : 0));
    const walk = (o, depth) => { row(o, depth, false); for (const g of sc.objects.filter(x => x.host === o.id)) row(g, depth + 1, true); };
    for (const o of kidsOf("")) walk(o, 0);
    list.innerHTML = rows.join("") || `<li class="c3-empty">${esc(s.empty_scene)}</li>`;
    // where the reader is: Sahne › Zemin Kat › Masa (each a way out)
    const here = sc.objects.find(o => o.id === inside), trail = here ? [...SC.ancestors(sc, here).reverse(), here] : [];
    crumbs.innerHTML = `<button type="button" data-in="">${esc(s.scene_root)}</button>` + trail.map(o => ` › <button type="button" data-in="${o.id}">${esc(o.name)}</button>`).join("");
  }
  list.addEventListener("click", (e) => {
    const eye = e.target.closest("[data-eye]");
    if (eye) { const o = ed.scene.objects.find(x => x.id === eye.dataset.eye); if (o) ed.setHidden(o.id, !o.hidden); return; }
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    const o = ed.scene.objects.find(x => x.id === b.dataset.id);
    if (!o) return;
    // a storey: go into it (it is where new things go); a thing: into its place, then pick it
    if (o.kind === "storey" || o.kind === "building") { ed.enter(o.id); return; }
    if ((o.parent || "") !== ed.inside) ed.enter(o.parent || "");
    const cur = ed.mode === "object" ? ed.selection.map(x => x.id) : [];
    ed.select(e.shiftKey ? (cur.includes(o.id) ? cur.filter(x => x !== o.id) : [...cur, o.id]) : [o.id]);
  });
  list.addEventListener("dblclick", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    const o = ed.scene.objects.find(x => x.id === b.dataset.id);
    if (o && K.KINDS[K.kindOf(o.kind)].container) ed.enter(o.id);
  });
  crumbs.addEventListener("click", (e) => { const b = e.target.closest("[data-in]"); if (b) ed.enter(b.dataset.in); });
  $(".c3-addstorey").addEventListener("click", () => { ed.addStorey(); });
  ed.on("inside", () => { drawList(); drawProps(); });
  // a section plane on: the section bar on the view: its axis, where it cuts (typed, a slider, - / +),
  // its other side, a square look at it, and away with it
  const secBar = $(".c3-secbar"), secPos = secBar.querySelector('[data-sec="pos"]'), secRange = secBar.querySelector('[data-sec="range"]');
  const unitName = () => U.unitOf(ed.scene.unit) === "mm" ? "mm" : U.unitOf(ed.scene.unit) === "cm" ? "cm" : "m";
  function showSecBar() {
    const i = ed.sectionInfo();
    secBar.hidden = !i;
    if (!i) return;
    for (const b of secBar.querySelectorAll('[data-sec="axis"]')) b.setAttribute("aria-pressed", String(b.dataset.axis === i.axis));
    secBar.querySelector(".c3-secvar").textContent = i.axis === "x" ? "x" : i.axis === "y" ? "y" : i.axis === "z" ? "h" : "d";
    secBar.querySelector(".c3-secunit").textContent = unitName();
    if (document.activeElement !== secPos) secPos.value = U.show(i.pos, ed.scene.unit, ui, 2);
    const pad = Math.max(i.step, (i.hi - i.lo) * 0.05);
    secRange.min = String(i.lo - pad); secRange.max = String(i.hi + pad); secRange.step = String(i.step || 1);
    if (document.activeElement !== secRange) secRange.value = String(i.pos);
  }
  ed.on("section", showSecBar);
  secBar.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-sec]");
    if (!b) return;
    const k = b.dataset.sec;
    if (k === "axis") ed.sectionAxis(b.dataset.axis);
    else if (k === "minus") ed.nudgeSection(-1);
    else if (k === "plus") ed.nudgeSection(1);
    else if (k === "flip") ed.flipSection();
    else if (k === "look") ed.lookAtSection();
    else if (k === "off") { ed.clearSection(); ed.canvas.focus({ preventScroll: true }); }
  });
  secRange.addEventListener("input", () => ed.setSectionPos(Number(secRange.value), true));
  secRange.addEventListener("change", () => { ed.setSectionPos(Number(secRange.value)); secRange.blur(); });
  const typedPos = () => { const v = U.parseLength(secPos.value, ed.scene.unit); if (v == null) { secPos.classList.add("c3-bad"); return; } secPos.classList.remove("c3-bad"); ed.setSectionPos(v); };
  secPos.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { typedPos(); secPos.blur(); } else if (e.key === "Escape") { secPos.blur(); showSecBar(); } else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); ed.nudgeSection(e.key === "ArrowUp" ? 1 : -1); } });
  secPos.addEventListener("change", typedPos);

  // ---------- the properties: Ad, Nedir?, Yer, Ölçüler, Tip ----------
  const props = $(".c3-props");
  let paramScope = null;     // for a library item's sizes: "all" | "one"
  // more for the scene panel: the room schedule (mahal listesi) with the storeys' gross areas, and zoning
  const pct = (x) => U.show(x * 100, "cm", ui, 2);
  const nr = (x, d = 2) => U.show(x, "cm", ui, d);
  function imarHtml(im) {
    if (!im) return "";
    const ok = (b) => `<b class="${b ? "c3-good" : "c3-bad"}">${esc(b ? s.imar_ok : s.imar_bad)}</b>`;
    return `<h3 class="c3-sub">${esc(s.imar_t)}</h3><table class="c3-table">
      <tr><td>${esc(s.parcel_area)}</td><td>${areaText(im.parcelArea)}</td></tr>
      <tr><td>${esc(s.footprint_a)}</td><td>${areaText(im.footprint)}</td></tr>
      <tr><td>TAKS</td><td>${nr(im.taks, 2)} / ${nr(im.limits.taks, 2)} ${ok(im.ok.taks)}</td></tr>
      <tr><td>KAKS</td><td>${nr(im.kaks, 2)} / ${nr(im.limits.kaks, 2)} ${ok(im.ok.kaks)}</td></tr>
      <tr><td>${esc(s.bldg_h)}</td><td>${nr(im.height / 100, 2)} / ${nr(im.limits.hmax / 100, 2)} m ${ok(im.ok.hmax)}</td></tr>
      <tr><td>${esc(s.setbacks_t)}</td><td>${ok(im.ok.setbacks)}</td></tr></table>
      ${im.outside && im.outside.length ? `<p class="c3-muted">${esc(s.imar_out)} ${im.outside.map(esc).join(", ")}</p>` : ""}`;
  }
  // the geometry engine (for areas) loads a little after the page; the panel shows the figures then
  setTimeout(() => AR.ready().then(() => drawProps(), () => { }), 1200);
  let sceneExtra = () => {
    let t, im = null;
    try { t = AR.roomTable(ed.scene); } catch { return ""; }
    try { im = AR.imar(ed.scene); } catch { im = null; }
    const rows = t.rows.map(r => `<tr><td>${esc(r.name)}${r.storey ? ` <small>${esc(r.storey)}</small>` : ""}</td><td>${areaText(r.area)}</td></tr>`).join("");
    const sts = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    const gross = (sts.length ? sts : [{ id: "", name: s.scene_root }]).map(st => { let g = 0; try { g = AR.grossArea(ed.scene, st.id); } catch { g = 0; } return g ? `<tr><td>${esc(s.gross_n)} · ${esc(st.name)}</td><td>${areaText(g)}</td></tr>` : ""; }).join("");
    return (t.rows.length || gross ? `<h3 class="c3-sub">${esc(s.rooms_list)}</h3><table class="c3-table"><tr><th>${esc(s.rl_room)}</th><th>${esc(s.rl_area)}</th></tr>${rows}
      ${t.rows.length ? `<tr class="c3-sum"><td>${esc(s.rl_total)}</td><td>${areaText(t.total.area)}</td></tr>` : ""}${gross}</table>` : "") + imarHtml(im);
  };
  // the storey the reader went into (its panel shows when nothing is selected)
  const storeyIn = () => { const o = ed.inside && ed.scene.objects.find(x => x.id === ed.inside); return o && o.kind === "storey" ? o : null; };
  // the wall tool: its type, thickness and side, chosen before drawing; shown above whatever is
  // selected (the wall just drawn stays selected, and its sizes show under these)
  function drawProps(live) {
    if (live && props.contains(document.activeElement)) return;
    drawProps0();
    if (ed.tool === "wall" && !ed.drawing) {
      const w = ed.wallOpts;
      props.insertAdjacentHTML("afterbegin", `<div class="c3-wallopts"><h3 class="c3-sub">${esc(s.wall_opts)}</h3>
        <label class="c3-row"><span>${esc(s.wall_type)}</span><select data-p="wtype">${[...Object.keys(ed.WALL_TYPES), "custom"].map(k => `<option value="${k}"${w.type === k ? " selected" : ""}>${esc(s["wt_" + k])}${ed.WALL_TYPES[k] ? " (" + U.show(ed.WALL_TYPES[k], ed.unit, ui) + " " + ed.unit + ")" : ""}</option>`).join("")}</select></label>
        <label class="c3-row"><span>${esc(s.sz_thickness)} <small>${esc(ed.unit)}</small></span><input data-p="wthick" type="text" inputmode="decimal" value="${U.show(w.thickness, ed.unit, ui)}"></label>
        <div class="c3-seg" data-tip="wjustify"><span>${esc(s.wall_justify)}</span>${["left", "axis", "right"].map(k => `<button type="button" data-wjust="${k}" class="${w.justify === k ? "on" : ""}">${esc(s["wj_" + k])}</button>`).join("")}</div>
        <p class="c3-muted">${esc(s.wall_opts_note)}</p></div>`);
    }
  }
  function drawProps0() {
    const sc = ed.scene, sel = ed.selection.length ? ed.selection : storeyIn() ? [{ id: ed.inside }] : [];
    if (ed.tool === "wall" && !ed.drawing && !ed.selection.length) {
      props.innerHTML = "";
      return;
    }
    // nothing selected: the scene's own settings (north) and what is in it
    if (!sel.length) {
      props.innerHTML = `<p class="c3-muted">${esc(s.none_selected)}</p>
        <h3 class="c3-sub">${esc(s.scene_panel)}</h3>
        <label class="c3-row" data-tipraw="${esc(s.north_tip)}"><span>${esc(s.north)} <small>°</small></span><input data-p="north" type="text" inputmode="decimal" value="${U.show(ed.north, "cm", ui, 1)}"></label>
        ${ed.guideCount ? `<p class="c3-muted">${esc(s.guides_n.replace("{n}", ed.guideCount))} <button type="button" class="c3-mini" data-act="clearguides">${esc(s.guides_clear)}</button></p>` : ""}
        ${sceneExtra ? sceneExtra() : ""}`;
      return;
    }
    if (ed.mode !== "object" && ed.selection.length) {
      const kind = sel[0].kind, c = ed.selectedCentre() || [0, 0, 0];
      props.innerHTML = `<p>${esc(s["sel_" + { face: "faces", edge: "edges", vertex: "verts" }[kind]].replace("{n}", sel.length))}</p>${triple("centre", s.centre, c)}${scopeChip()}`;
      return;
    }
    if (sel.length > 1) {
      // several lines or flat outlines: they can become walls, a slab or a room together
      const objs = [...new Set(sel.map(x => x.id))].map(id => sc.objects.find(o => o.id === id)).filter(Boolean);
      const drawn = objs.length && objs.every(o => o.curve || (o.kind === "shape" || o.kind === "guide") && isFlat(o.mesh));
      props.innerHTML = `<p>${esc(s.sel_objects.replace("{n}", sel.length))}</p>${drawn ? fromDrawHtml() : `<p class="c3-muted">${esc(tips.assembly[1])}</p><p class="c3-muted">${esc(tips.union[1])}</p>`}`; return;
    }
    const o = sc.objects.find(x => x.id === sel[0].id);
    if (!o) { props.innerHTML = ""; return; }
    const isC = K.KINDS[K.kindOf(o.kind)].container, twins = ed.instancesOf(o);
    const kinds = K.PICKABLE.includes(o.kind) ? K.PICKABLE : [o.kind, ...K.PICKABLE];
    const host = o.host && sc.objects.find(h => h.id === o.host), anc = SC.ancestors(sc, o).reverse();
    let html = `
      <label class="c3-row"><span>${esc(s.name)}</span><input data-p="name" value="${esc(o.name)}" maxlength="60"></label>
      <label class="c3-row" data-tip="what"><span>${esc(s.what)}</span><select data-p="kind"${K.KINDS[K.kindOf(o.kind)].guest || o.kind === "storey" ? " disabled" : ""}>${kinds.map(k => `<option value="${k}"${o.kind === k ? " selected" : ""}>${esc(kindName(k))}</option>`).join("")}</select></label>
      <p class="c3-place"><span>${esc(s.place)}</span> ${anc.length ? anc.map(a => esc(a.name)).join(" › ") : esc(s.scene_root)}${host ? `<br><span>${esc(s.attached)}</span> ${esc(host.name)}` : ""}</p>`;
    const pts = SC.pointsOf(sc, o), b = pts.length ? M.bounds(pts) : null, size = b ? [0, 1, 2].map(k => b.hi[k] - b.lo[k]) : [0, 0, 0];
    if (o.kind === "storey") {
      html += `<h3 class="c3-sub">${esc(s.sizes)}</h3>
        <label class="c3-row"><span>${esc(s.elevation)} <small>${esc(ed.unit)}</small></span><input data-p="elevation" type="text" inputmode="decimal" value="${U.show(o.elevation || 0, ed.unit, ui)}"></label>
        <label class="c3-row"><span>${esc(s.storey_height)} <small>${esc(ed.unit)}</small></span><input data-p="sheight" type="text" inputmode="decimal" value="${U.show(o.height || 300, ed.unit, ui)}"></label>
        <p class="c3-muted">${esc(s.storey_note.replace("{k}", kotText(o.elevation || 0)).replace("{h}", kotText(o.height || 300).replace(/^[+±]/, "")).replace("{w}", U.show(Math.max(20, (o.height || 300) - 20) / 100, "cm", ui, 2)))}</p>
        <p class="c3-muted">${esc(countKinds(o))}</p>
        <p><button type="button" class="c3-mini" data-act="copystorey" data-id="${esc(o.id)}" data-tip="copystorey">${esc(s.copy_storey)}</button> <button type="button" class="c3-mini" data-act="storeybelow" data-tip="storeybelow">${esc(s.storey_below)}</button></p>
        <button type="button" class="c3-mini c3-danger" data-act="delstorey" data-id="${esc(o.id)}" data-tip="delstorey">${esc(s.del_storey)}</button>`;
      props.innerHTML = html; return;
    }
    if (o.kind === "parcel" && o.recipe) {
      const p = o.recipe.params, LEN = ["front", "side", "rear", "hmax"];
      let im = null;
      try { im = AR.imar(sc, o.id); } catch { im = null; }
      html += ["front", "side", "rear", "taks", "kaks", "hmax", "frontEdge"].map(k => `<label class="c3-row"><span>${esc(s["p_" + k])}${LEN.includes(k) ? ` <small>${esc(ed.unit)}</small>` : ""}</span><input data-p="parcel" data-k="${k}" type="text" inputmode="decimal" value="${LEN.includes(k) ? U.show(p[k] || 0, ed.unit, ui) : nr(p[k] || 0, 2)}"></label>`).join("") + imarHtml(im);
      props.innerHTML = html; return;
    }
    if (o.recipe && !R.isSized(o.recipe)) {
      const p = o.recipe.params, COUNTS = ["panes", "seats", "doors", "shelves", "steps"];
      const sc0 = paramScope || (twins > 1 ? "all" : "one");
      html += `${triple("pos", s.position, o.pos)}
        <h3 class="c3-sub">${esc(s.type)} <small>${twins > 1 ? esc(s.twins_n.replace("{n}", twins)) : ""}</small></h3>
        ${twins > 1 ? `<div class="c3-seg" data-tip="scope"><span>${esc(s.scope_q)}</span><button type="button" data-pscope="all" class="${sc0 === "all" ? "on" : ""}">${esc(s.scope_all)}</button><button type="button" data-pscope="one" class="${sc0 === "one" ? "on" : ""}">${esc(s.scope_one)}</button></div>` : ""}
        ${Object.keys(p).map(k => typeof p[k] === "string" ? (DOOR_OPTIONS[k] ? `<label class="c3-row"><span>${esc(s["p_" + k] || k)}</span><select data-p="libw" data-k="${k}">${DOOR_OPTIONS[k].map(v => `<option value="${v}"${p[k] === v ? " selected" : ""}>${esc(s["opt_" + k + "_" + v] || v)}</option>`).join("")}</select></label>` : "")
          : `<label class="c3-row"><span>${esc(s["p_" + k] || k)}${COUNTS.includes(k) ? "" : ` <small>${esc(ed.unit)}</small>`}</span><input data-p="lib" data-k="${k}" type="text" inputmode="decimal" value="${COUNTS.includes(k) ? p[k] : U.show(p[k], ed.unit, ui)}"></label>`).join("")}
        ${(() => { const g = ed.guestOffsets(o.id); return g ? `<label class="c3-row"><span>${esc(s.off_left)} <small>${esc(ed.unit)}</small></span><input data-p="gleft" type="text" inputmode="decimal" value="${U.show(g.left, ed.unit, ui)}"></label><label class="c3-row"><span>${esc(s.off_right)} <small>${esc(ed.unit)}</small></span><input data-p="gright" type="text" inputmode="decimal" value="${U.show(g.right, ed.unit, ui)}"></label>` : ""; })()}
        ${o.kind === "window" || o.kind === "door" ? `<p class="c3-muted">${esc(s.head_h)} ${U.show((o.kind === "window" ? p.sill || 0 : 0) + (p.height || 0), ed.unit, ui)} ${esc(ed.unit)}</p>` : ""}`;
      props.innerHTML = html; return;
    }
    if (isC) {
      html += `${triple("pos", s.position, o.pos)}<p class="c3-muted">${esc(countKinds(o))}</p><p class="c3-muted">${esc(tips.breakapart[1])}</p>`;
      props.innerHTML = html; return;
    }
    if (R.isSized(o.recipe)) {
      const r = o.recipe, p = r.params, spec = R.RECIPES[r.type], ms = R.measures(r), LBL = { length: s.sz_length, height: s.sz_height, thickness: s.sz_thickness, width: s.sz_width, depth: s.sz_depth, rise: s.sz_rise, run: s.sz_run, landing: s.sz_landing, pitch: s.sz_pitch, overhang: s.sz_overhang, parapet: s.sz_parapet };
      const piece = r.type === "wall" ? (p.path.length === 2 && !p.closed ? ["length", "height"] : ["height"]) : r.type === "room" || r.type === "column" ? ["height"]
        : r.type === "stairs" ? ["rise", "run", "width", "landing"] : r.type === "roof" ? ["pitch", "overhang", "thickness", "parapet"] : [];
      // a choice among words: a stair's shape, a roof's form, a wall's side
      const pick = (k, opts2) => `<label class="c3-row"><span>${esc(s["sz_" + k])}</span><select data-p="sizedpick" data-k="${k}">${opts2.map(v => `<option value="${v}"${(p[k] || opts2[0]) === v ? " selected" : ""}>${esc(s[k + "_" + v])}</option>`).join("")}</select></label>`;
      const picks = r.type === "stairs" ? pick("shape", ["straight", "L", "U"]) + pick("rail", ["bars", "glass"]) : r.type === "roof" ? pick("form", ["flat", "shed", "gable", "hip"]) : r.type === "wall" && !p.closed ? pick("justify", ["axis", "left", "right"]) : "";
      // a stair: its risers and treads, and whether 2R + G is within 60-65 cm (green) or not (red)
      const stairLine = r.type === "stairs" ? `<p class="${ms.ok ? "c3-good" : "c3-bad"}">${esc(s.stair_line.replace("{n}", ms.risers).replace("{r}", U.show(ms.riser, "cm", ui, 1)).replace("{g}", U.show(ms.tread, "cm", ui, 1)).replace("{b}", U.show(ms.blondel, "cm", ui, 1)))}</p>` : "";
      const sc0 = paramScope || (twins > 1 && K.KINDS[K.kindOf(o.kind)].together ? "all" : "one");
      const field = (k, v) => k === "pitch" ? `<label class="c3-row"><span>${esc(LBL[k])} <small>°</small></span><input data-p="sized" data-k="${k}" type="text" inputmode="decimal" value="${U.show(v || 0, "cm", ui, 1)}"></label>`
        : `<label class="c3-row"><span>${esc(LBL[k])} <small>${esc(ed.unit)}</small></span><input data-p="sized" data-k="${k}" type="text" inputmode="decimal" value="${U.show(v || 0, ed.unit, ui)}"></label>`;
      html += `<label class="c3-row"><span>${esc(s.color)}</span><input data-p="color" type="color" value="${o.color}" data-tip="color"></label>
        ${triple("pos", s.position, o.pos)}
        <h3 class="c3-sub">${esc(s.sizes)} <small>${esc(s.sized_note)}</small></h3>
        ${picks}${piece.map(k => field(k, ms[k] != null ? ms[k] : p[k])).join("")}${stairLine}
        <h3 class="c3-sub">${esc(s.type)} <small>${twins > 1 ? esc(s.twins_n.replace("{n}", twins)) : esc(s.twin_none)}</small></h3>
        ${twins > 1 && spec.perType.length ? `<div class="c3-seg" data-tip="scope"><span>${esc(s.scope_q)}</span><button type="button" data-pscope="all" class="${sc0 === "all" ? "on" : ""}">${esc(s.scope_all)}</button><button type="button" data-pscope="one" class="${sc0 === "one" ? "on" : ""}">${esc(s.scope_one)}</button></div>` : ""}
        ${spec.perType.map(k => field(k, p[k])).join("")}
        ${r.type === "wall" ? wallDressHtml(p) : ""}
        <p class="c3-muted">${ms.length != null && !piece.includes("length") ? esc(s.sz_length) + " " + U.show(ms.length, ed.unit, ui) + " " + ed.unit + " · " : ""}${ms.area != null ? esc(s.sz_area) + " " + areaText(ms.area) + " · " : ""}${ms.volume != null ? esc(s.sz_volume) + " " + volText(ms.volume) : ""}</p>`;
      props.innerHTML = html; return;
    }
    if (o.kind === "underlay") {
      const b = M.bounds(o.mesh.v);
      html += `<p class="c3-muted">${esc(s.underlay_note)}</p>${triple("pos", s.position, o.pos)}
        <label class="c3-row"><span>${esc(s.underlay_op)} <small>${Math.round((o.opacity ?? 0.6) * 100)}%</small></span><input data-p="uop" type="range" min="10" max="100" step="5" value="${Math.round((o.opacity ?? 0.6) * 100)}"></label>
        <p class="c3-muted">${U.show(b.hi[0] - b.lo[0], ed.unit, ui)} × ${U.show(b.hi[1] - b.lo[1], ed.unit, ui)} ${ed.unit}</p>
        <button type="button" class="c3-mini" data-uscale="${o.id}">${esc(s.underlay_scale)}</button>`;
      props.innerHTML = html; return;
    }
    if (o.kind === "opening") {
      html += `${triple("pos", s.position, o.pos)}<p class="c3-muted">${esc(tips.opening_info[1])}</p>`;
      props.innerHTML = html; return;
    }
    html += `<label class="c3-row"><span>${esc(s.color)}</span><input data-p="color" type="color" value="${o.color}" data-tip="color"></label>
      ${triple("pos", s.position, o.pos)}${triple("rot", s.rotation, o.rot)}${triple("size", s.size, size)}`;
    if (o.curve) {
      html += `<label class="c3-row"><span>${esc(s.curve_type)}</span><select data-p="ctype">${["poly", "smooth", "control"].map(k => `<option value="${k}"${o.curve.type === k ? " selected" : ""}>${esc(s["curve_" + k])}</option>`).join("")}</select></label>
        ${o.curve.type === "poly" ? "" : `<label class="c3-row"><span>${esc(s.curve_seg)}</span><input data-p="cseg" type="number" min="1" max="64" value="${o.curve.seg}"></label>`}
        <label class="c3-check"><input data-p="cclosed" type="checkbox"${o.curve.closed ? " checked" : ""}${o.curve.pts.length < 3 ? " disabled" : ""}> ${esc(s.curve_closed)}</label>
        <p class="c3-muted">${esc(s.curve_len)} ${U.show(C.length(o.curve), ed.unit, ui)} ${ed.unit} · ${o.curve.pts.length} ${ui === "tr" ? "nokta" : "points"}</p>${fromDrawHtml()}`;
      props.innerHTML = html; return;
    }
    // a flat drawing (a plan's outline, a face on the ground): what it can become, not solid warnings
    if (isFlat(o.mesh)) {
      const n = M.faceNormal(o.mesh, 0), level = Math.abs(n[2]) > 0.99, area = o.mesh.f.reduce((a, _, i) => a + M.faceArea(o.mesh, i), 0);
      html += `<p class="c3-muted">${esc(s.flat_note)}${level ? " · " + esc(s.sz_area) + " " + areaText(area) : ""}</p>
        ${level ? fromDrawHtml() : ""}`;
      props.innerHTML = html; return;
    }
    const closed = M.isClosed(o.mesh), vol = closed ? M.volume(o.mesh) : null, open = closed ? 0 : M.openEdges(o.mesh).length, k = U.UNITS[ed.unit];
    html += `<label class="c3-row" data-tip="smooth"><span>${esc(tips.smooth[0])} <small>${Math.round(o.smooth ?? 22)}°</small></span><input data-p="smooth" type="range" min="0" max="90" step="1" value="${Math.round(o.smooth ?? 22)}"></label>
      <label class="c3-check" data-tip="softflat"><input data-p="softflat" type="checkbox"${o.softFlat ? " checked" : ""}> ${esc(tips.softflat[0])}</label>
      <h3 class="c3-sub">${esc(s.type)} <small>${twins > 1 ? esc(s.twins_n.replace("{n}", twins)) : esc(s.twin_none)}</small></h3>${scopeChip()}
      <p class="c3-muted">${esc(s.faces_n.replace("{n}", o.mesh.f.length))}${vol != null ? " · " + (ui === "tr" ? "hacim " : "volume ") + U.show(vol / (k * k), ed.unit, ui) + " " + ed.unit + "³" : ""}${o.made ? " · " + esc(s["made_" + o.made] || o.made) : ""}</p>
      <p class="c3-solid ${closed ? "ok" : "bad"}">${esc(closed ? s.solid_ok : s.solid_bad.replace("{n}", open))}${closed ? "" : ` <button type="button" class="c3-mini" data-act="repair" data-tip="repair">${esc(tips.repair[0])}</button>`}</p>
      ${o.wasSized ? `<p class="c3-muted">${esc(s.was_sized)} <button type="button" class="c3-mini" data-act="backsized" data-tip="backsized">${esc(s.back_sized)}</button></p>` : ""}`;
    props.innerHTML = html;
  }
  // what a wall is made of and finished with: its core, each face's layers, the paint; a section of them
  function wallDressHtml(p) {
    const L = ui === "en" ? "en" : "tr", core = p.material && MT.WALL_MATERIALS[p.material] ? p.material : "gazbeton";
    const fin = (side, val) => { const cur = MT.presetOf(val); return `<label class="c3-row"><span>${esc(s["wd_" + side])}</span><select data-p="wfin" data-side="${side}">${Object.keys(MT.PRESETS).map(k => `<option value="${k}"${cur === k ? " selected" : ""}>${esc(MT.PRESETS[k][L])}</option>`).join("")}${cur ? "" : `<option value="" selected>${esc(MT.listOf(val).map(k => MT.FINISHES[k][L]).join(", ") || s.wd_custom)}</option>`}</select></label>`; };
    const paint = (side, val, list) => MT.listOf(list).includes("boya") ? `<label class="c3-row"><span>${esc(s["wd_paint_" + side])}</span><input data-p="wpaint" data-side="${side}" type="color" value="${val || MT.DEFAULT_PAINT[side === "out" ? "out" : "in"]}"></label>` : "";
    const outer = !!p.outSide;
    return `<h3 class="c3-sub">${esc(s.wd_title)}</h3>
      <label class="c3-row"><span>${esc(s.wd_material)}</span><select data-p="wmat">${Object.keys(MT.WALL_MATERIALS).map(k => `<option value="${k}"${core === k ? " selected" : ""}>${esc(MT.WALL_MATERIALS[k][L])}</option>`).join("")}</select></label>
      ${outer ? fin("out", p.finishOut) + paint("out", p.paintOut, p.finishOut) : ""}${fin(outer ? "in" : "both", p.finishIn)}${paint("in", p.paintIn, p.finishIn)}
      ${layersSvg(p, core, outer)}`;
  }
  // the wall in section, its layers side by side with their thicknesses (the core to scale against them)
  function layersSvg(p, core, outer) {
    const L = ui === "en" ? "en" : "tr", inL = MT.listOf(p.finishIn), outL = outer ? MT.listOf(p.finishOut) : inL;
    const rows = [...outL.slice().reverse().map(k => ({ k, t: MT.FINISHES[k].t, name: MT.FINISHES[k][L], c: k === "boya" ? (p.paintOut || MT.DEFAULT_PAINT.out) : MT.FINISHES[k].color })),
      { core: true, t: p.thickness, name: MT.WALL_MATERIALS[core][L] + " " + U.show(p.thickness, "cm", ui, 1) + " cm", c: MT.WALL_MATERIALS[core].color },
      ...inL.map(k => ({ k, t: MT.FINISHES[k].t, name: MT.FINISHES[k][L], c: k === "boya" ? (p.paintIn || MT.DEFAULT_PAINT.in) : MT.FINISHES[k].color }))];
    const total = rows.reduce((a, r) => a + r.t, 0);
    // drawn as a legend, not to scale: each finish a row tall enough for its name, the core thicker
    let y = 4;
    const bars = rows.map(r => { const h = r.core ? 34 : 15, out = `<rect x="4" y="${y}" width="56" height="${h}" fill="${r.c}" stroke="#555" stroke-width=".5"/><text x="68" y="${y + h / 2 + 4}" font-size="10" fill="currentColor">${esc(r.name)}${r.core ? "" : " " + U.show(r.t, "cm", ui, 2) + " cm"}</text>`; y += h; return out; }).join("");
    return `<div class="c3-layers"><p class="c3-muted">${esc(outer ? s.wd_section_out : s.wd_section)} · ${esc(s.wd_total)} ${U.show(total, "cm", ui, 1)} cm</p><svg viewBox="0 0 260 ${y + 4}" width="100%" role="img" aria-label="${esc(s.wd_title)}">${bars}</svg></div>`;
  }
  // every face of the mesh on one plane (a drawing, not a body)
  function isFlat(m) {
    if (!m || !m.f.length || !m.v.length) return false;
    const n = M.faceNormal(m, 0), p0 = m.v[m.f[0][0][0]], sc = M.scaleOf(m.v) * 1e-6;
    return m.v.every(p => Math.abs(M.dot(M.sub(p, p0), n)) <= sc);
  }
  // "Çizimden yap": walls, a slab or a room from the drawing (selected lines or outlines)
  function fromDrawHtml() {
    return `<h3 class="c3-sub">${esc(s.fromdraw)}</h3><p class="c3-muted">${esc(s.fromdraw_note)}</p>
      <div class="c3-btns">${["wall_in", "wall_axis", "wall_out", "slab", "room"].map(k => `<button type="button" class="c3-mini" data-fromdraw="${k}" data-tipraw="${esc(s["fd_" + k + "_tip"])}">${esc(s["fd_" + k])}</button>`).join("")}</div>`;
  }
  // areas and volumes of buildings: always in m² and m³, as architects read them, whatever the unit
  // a level in metres, signed, two decimals: ±0,00, +3,00, -2,80
  const kotText = (cm) => { const v = Math.round(cm) / 100, t = Math.abs(v).toFixed(2); return (Math.abs(v) < 0.005 ? "±" : v > 0 ? "+" : "-") + (ui === "tr" ? t.replace(".", ",") : t); };
  const areaText = (cm2) => U.show(cm2 / 1e4, "cm", ui, 2) + " m²";
  const volText = (cm3) => U.show(cm3 / 1e6, "cm", ui, 2) + " m³";
  // the twins question after a change of shape: all of them, or this one alone
  function scopeChip() {
    const sc = ed.scope;
    if (!sc || !ed.selection.some(x => x.id === sc.id)) return "";
    const n = Object.keys(sc.twins).length;
    return `<div class="c3-seg" data-tip="scope"><span>${esc(s.scope_has.replace("{n}", n))}</span><button type="button" data-scope="all" class="${sc.scope === "all" ? "on" : ""}">${esc(s.scope_all)}</button><button type="button" data-scope="one" class="${sc.scope === "one" ? "on" : ""}">${esc(s.scope_one)}</button></div>`;
  }
  // "Pencere 6, Kapı 3": what is in a thing, by kind
  function countKinds(o) {
    const c = new Map();
    for (const x of SC.descendants(ed.scene, o.id)) if (!K.KINDS[K.kindOf(x.kind)].container || x.kind === "assembly") { if (x.parent && ed.scene.objects.find(p => p.id === x.parent && p.recipe)) continue; c.set(x.kind, (c.get(x.kind) || 0) + 1); }
    return [...c].map(([k, n]) => kindName(k) + " " + n).join(", ") || s.empty_thing;
  }
  ed.on("scope", () => drawProps());
  props.addEventListener("click", (e) => {
    const w = e.target.closest("[data-wjust]");
    if (w) { ed.setWallOpts({ justify: w.dataset.wjust }); drawProps(); return; }
    const us = e.target.closest("[data-uscale]");
    if (us) { ed.underlayScale(us.dataset.uscale); return; }
    const fd = e.target.closest("[data-fromdraw]");
    if (fd) { const r = ed.fromDrawing(fd.dataset.fromdraw); if (r && r.err) toast(s[r.err] || r.err, true); return; }
    const b = e.target.closest("[data-scope], [data-pscope]");
    if (!b) return;
    if (b.dataset.scope) ed.flipScope(b.dataset.scope);
    else { paramScope = b.dataset.pscope; drawProps(); }
  });
  ed.on("select", () => { paramScope = null; });
  function triple(key, label, v) {
    const dec = (x) => (key === "rot" ? fmt(x).replace(".", ui === "tr" ? "," : ".") : U.show(x, ed.unit, ui));
    const axes = ["X", "Y", "Z"];
    return `<div class="c3-row"><span>${esc(label)}${key === "rot" ? "" : ` <small>${esc(ed.unit)}</small>`}</span><div class="c3-xyz">${[0, 1, 2].map(k => `<label><i>${axes[k]}</i><input data-p="${key}" data-k="${k}" type="text" inputmode="decimal" value="${dec(v[k])}" aria-label="${esc(label)} ${axes[k]}"></label>`).join("")}</div></div>`;
  }
  props.addEventListener("change", (e) => {
    const inp = e.target, p = inp.dataset.p, sel = ed.selection.length ? ed.selection : storeyIn() ? [{ id: ed.inside }] : [];
    if (!p) return;
    if (p === "wtype") { ed.setWallOpts({ type: inp.value }); drawProps(); return; }
    if (p === "wthick") { const v = U.parseLength(inp.value, ed.unit); if (v != null && v > 0) ed.setWallOpts({ thickness: v }); drawProps(); return; }
    if (p === "parcel") {
      const k = inp.dataset.k, LEN = ["front", "side", "rear", "hmax"], v = LEN.includes(k) ? U.parseLength(inp.value, ed.unit) : U.parseNumber(inp.value);
      if (v != null && v >= 0 && sel.length) ed.setRecipeParams(sel[0].id, { [k]: k === "frontEdge" ? Math.round(v) : v });
      drawProps(); return;
    }
    if (p === "sizedpick") { if (sel.length) ed.setSized(sel[0].id, { [inp.dataset.k]: inp.value }, "one"); return; }
    if (p === "north") { const v = U.parseNumber(inp.value); if (v != null) ed.setNorth(v); return; }
    if (p === "gleft" || p === "gright") { const v = U.parseLength(inp.value, ed.unit); if (v != null && sel.length) ed.setGuestOffset(sel[0].id, p === "gleft" ? "left" : "right", v); return; }
    if (p === "centre") {
      const vals = [...props.querySelectorAll('[data-p="centre"]')].map(x => U.parseLength(x.value, ed.unit));
      if (vals.every(x => x != null)) ed.moveSelectionTo(vals);
      return;
    }
    const o = sel.length === 1 && (ed.mode === "object" || !ed.selection.length) ? ed.scene.objects.find(x => x.id === sel[0].id) : null;
    if (!o) return;
    if (p === "name") { const n = inp.value.trim(); if (n) ed.edit(o.id, (x) => { x.name = SC.uniqueName(ed.scene.objects.filter(y => y !== x), n.slice(0, 60)); }); return; }
    if (p === "kind") { ed.setKind(o.id, inp.value); return; }
    if (p === "color") { ed.edit(o.id, (x) => { x.color = inp.value; }); return; }
    if (p === "elevation" || p === "sheight") {
      const v = U.parseLength(inp.value, ed.unit);
      if (v == null) { drawProps(); return; }
      // the storeys above follow (a chain), and what reached the slab above grows with it
      if (p === "sheight") ed.setStorey(o.id, { height: v });
      else ed.setStorey(o.id, { elevation: v });
      return;
    }
    if (p === "sized") {
      const k = inp.dataset.k, v = k === "pitch" ? U.parseNumber(inp.value) : U.parseLength(inp.value, ed.unit);
      if (v == null || v < 0 || (v === 0 && !["landing", "parapet", "overhang"].includes(k))) { drawProps(); return; }
      const r = o.recipe, spec = R.RECIPES[r.type], scope = paramScope || (ed.instancesOf(o) > 1 && K.KINDS[K.kindOf(o.kind)].together ? "all" : "one");
      if (k === "length") {
        // the wall's far end moves along it
        const [a, b] = r.params.path, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        ed.setSized(o.id, { path: [a, [a[0] + (b[0] - a[0]) * v / L, a[1] + (b[1] - a[1]) * v / L]] }, scope);
      } else ed.setSized(o.id, { [k]: v }, spec.perType.includes(k) ? scope : "one");
      return;
    }
    if (p === "libw") { ed.setItemParams(o.id, { [inp.dataset.k]: inp.value }, paramScope || (ed.instancesOf(o) > 1 ? "all" : "one")); return; }
    if (p === "lib") {
      const k = inp.dataset.k, COUNTS = ["panes", "seats", "doors", "shelves", "steps"];
      const v = COUNTS.includes(k) ? num(inp.value) : U.parseLength(inp.value, ed.unit);
      if (v == null || v <= 0) { drawProps(); return; }
      ed.setItemParams(o.id, { [k]: v }, paramScope || (ed.instancesOf(o) > 1 ? "all" : "one"));
      return;
    }
    if (p === "wmat" || p === "wfin" || p === "wpaint") {
      const side = inp.dataset.side, ch = {};
      if (p === "wmat") ch.material = inp.value;
      if (p === "wfin" && MT.PRESETS[inp.value]) { const l = MT.PRESETS[inp.value].list.join(","); if (side === "out") ch.finishOut = l; else ch.finishIn = l; }
      if (p === "wpaint") { if (side === "out") ch.paintOut = inp.value; else ch.paintIn = inp.value; }
      if (Object.keys(ch).length) ed.setRecipeParams(o.id, ch);
      return;
    }
    if (p === "uop") { ed.edit(o.id, (x) => { x.opacity = Math.max(0.1, Math.min(1, Number(inp.value) / 100)); }); return; }
    if (p === "smooth") { ed.edit(o.id, (x) => { x.smooth = Math.max(0, Math.min(90, Number(inp.value) || 0)); }); return; }
    if (p === "softflat") { ed.edit(o.id, (x) => { x.softFlat = inp.checked; }); return; }
    if (p === "ctype") { ed.setCurveProps(o.id, { type: inp.value }); return; }
    if (p === "cseg") { const n = Math.max(1, Math.min(64, Math.round(Number(inp.value) || 8))); ed.setCurveProps(o.id, { seg: n }); return; }
    if (p === "cclosed") { ed.setCurveProps(o.id, { closed: inp.checked }); return; }
    const vals = [...props.querySelectorAll(`[data-p="${p}"]`)].map(x => (p === "rot" ? num(x.value) : U.parseLength(x.value, ed.unit)));
    if (vals.some(x => x == null)) { drawProps(); return; }
    // a thing with parts or guests moves and turns with them
    if (p === "pos") { ed.moveBy(M.sub(vals, o.pos), o.id); return; }
    if (p === "rot" && (K.KINDS[K.kindOf(o.kind)].container || ed.scene.objects.some(x => x.host === o.id))) { [0, 1, 2].forEach(i => { if (vals[i] !== o.rot[i]) ed.rotateBy("xyz"[i], vals[i] - o.rot[i], o.id); }); return; }
    if (p === "size") ed.setSize(o.id, vals);
    else ed.edit(o.id, (x) => { x[p] = vals; });
  });
  props.addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); e.stopPropagation(); });

  // ---------- tools a lesson allows (data-tools) ----------
  // the tool set chosen in the toolbar (kept in this browser); a lesson's own tools come first
  let lessonTools = null, toolset = TOOLSETS[localStore("toolset")] !== undefined ? localStore("toolset") : "arch";
  const setSel = $(".c3-set");
  setSel.value = toolset;
  setSel.addEventListener("change", () => { toolset = setSel.value; if (!opts.embed) localStore("toolset", toolset); limitTools(lessonTools); ed.canvas.focus({ preventScroll: true }); });
  function limitTools(allow) {
    lessonTools = allow && allow.length ? allow : null;
    // a lesson's tools, else the chosen set (all: everything)
    const set = lessonTools ? new Set(lessonTools) : TOOLSETS[toolset] ? new Set(TOOLSETS[toolset]) : null;
    setSel.hidden = !!lessonTools;
    // the selection modes (object, face, edge, point) only with every tool shown, or when a lesson names them
    $(".c3-modes").hidden = !!set && !(lessonTools && lessonTools.some(a => a.startsWith("mode")));
    $$(".c3-tools .c3-b").forEach(b => { b.hidden = !!set && !set.has(b.dataset.act) && b.dataset.act !== "select"; });
    $$(".c3-tools hr").forEach(h => {
      let n = h.nextElementSibling, any = false;
      while (n && n.tagName !== "HR") { if (!n.hidden) any = true; n = n.nextElementSibling; }
      h.hidden = !any;
    });
    // keys follow the lesson's tools; a tool set only tidies the toolbar (every key still works)
    const keys = lessonTools ? set : null;
    opts.allowed = (a) => !keys || keys.has(a) || a === "select" || a.startsWith("mode_") || a.startsWith("view_") || a === "frame";
    // a lesson that gives its tools: "Kat ekle" only when it names it
    $(".c3-addstorey").hidden = !!lessonTools && !lessonTools.includes("addstorey");
  }

  // ---------- the task ----------
  const taskEl = $(".c3-task"), resEl = $(".c3-result");
  let rules = [], shown = false, lastOk = null;
  // the task's start (its scene and unit): "Baştan al" brings it back, checks read in its unit
  let start = null, taskUnit = null;
  function setStart(scene) { start = scene || null; $(".c3-restart").hidden = !start || taskEl.hidden; }
  $(".c3-restart").addEventListener("click", () => {
    if (!start) return;
    ed.replace(SC.cloneScene(start));
    ed.setView("persp");
    toast(s.restarted);
  });
  function setTask(task, check, unit) {
    taskUnit = unit || null;
    rules = parseRules(check || "");
    taskEl.hidden = !task && !rules.length;
    $(".c3-task-text").textContent = task || "";
    $(".c3-checkbtn").hidden = !rules.length;
    $(".c3-restart").hidden = !start || taskEl.hidden;
    shown = false; lastOk = null;
    resEl.innerHTML = ""; resEl.className = "c3-result";
    ed.resize();
    runChecks();
    // area and zoning rules need the geometry engine: loaded, then checked again
    const mine = rules;
    prepare(rules).then(() => { if (rules === mine) runChecks(); }, () => { });
  }
  function state() {
    return { scene: ed.scene, unit: taskUnit, selected: ed.mode === "object" ? ed.selectedObjects().map(o => o.name) : [], view: ed.view, views: ed.views, exported: ed.exported };
  }
  // after every change; the result shows when it is right, or after "Check" (then it follows the scene)
  function runChecks(force) {
    if (!rules.length) return null;
    const r = evaluate(rules, state(), ui);
    if (force) shown = true;
    if (r.ok) {
      resEl.className = "c3-result ok";
      resEl.innerHTML = `${icon("check")}<b>${esc(s.check_ok)}</b>`;
    } else if (shown) {
      resEl.className = "c3-result bad";
      resEl.innerHTML = `<b>${esc(s.check_bad)}:</b> ${[...new Set(r.results.filter(x => !x.ok).map(x => x.text))].map(esc).join("; ")}`;
    } else { resEl.className = "c3-result"; resEl.innerHTML = ""; }
    if (r.ok !== lastOk) { lastOk = r.ok; opts.onCheck?.(r.ok); }
    return r;
  }
  $(".c3-checkbtn").addEventListener("click", () => runChecks(true));

  // first state
  ed.setNav(opts.nav || (!opts.embed && localStore("nav")) || "easy");
  drawSteps();
  ed.setTool("select");
  ed.setMode("object");
  drawList(); drawProps();
  $('[data-act="undo"]').disabled = $('[data-act="redo"]').disabled = true;
  return { ed, setTask, setStart, runChecks, limitTools, toast, state, shapeNames, drawSteps, setOpenLink(href) { const a = $(".c3-open"); if (a) a.href = href; },
    get checked() { return shown; }, set checked(v) { shown = !!v; } };
}

export function localStore(k, v) {
  try {
    if (v === undefined) return localStorage.getItem("compu3d:" + k);
    localStorage.setItem("compu3d:" + k, v);
  } catch { return null; }
}
