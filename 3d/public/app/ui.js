// 3d.compu.tr: the interface around the editor: tools on the left, modes and views on the view,
// objects and properties on the right, hints and the value box below, a task strip on top when a
// lesson gives one. Every button explains itself in a tooltip (strings.js TIPS), every time.
import { createEditor } from "./editor.js";
import { DOOR_OPTIONS, LIB_GROUPS, paramsOf, shownSizes } from "./library.js";
import { S, TIPS, HINTS, TOUCH, KEYMAPS, LEARN, devHost } from "./strings.js";
import * as I from "./i18n-live.js";
import * as M from "../core/mesh.js";
import * as SC from "./scene.js";
import * as X from "./export.js";
import { zip, safeName } from "../core/zip.js";
import * as ZIP from "../core/zip.js";
import { load as loadGeometry } from "../core/boolean.js";
import * as U from "../core/units.js";
import * as C from "../core/curve.js";
import * as K from "./kinds.js";
import * as R from "./recipes.js";
import { parseRules, evaluate, prepare } from "./checks.js";
import * as AR from "./areas.js";
import * as DXF from "../core/dxf.js";
import * as MT from "./materials.js";
import * as PS from "./plansvg.js";
import { markSVG, animate } from "./mark.js";
import { createDock } from "./dock.js";
import { classify } from "./classify.js";
import { loadFeatures } from "./features.js";
import { keyLabel } from "./palette.js";
import * as AP from "./attrpanel.js";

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
  // (a gear: a sun with rays read as a theme switch)
  settings: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><path d="M19.4 13.5l1.6 1.2-1.8 3.1-1.9-.7a7 7 0 0 1-1.9 1.1l-.3 2h-3.6l-.3-2a7 7 0 0 1-1.9-1.1l-1.9.7-1.8-3.1 1.6-1.2a7 7 0 0 1 0-2.2L3.5 10l1.8-3.1 1.9.7a7 7 0 0 1 1.9-1.1l.3-2h3.6l.3 2a7 7 0 0 1 1.9 1.1l1.9-.7 1.8 3.1-1.6 1.2a7 7 0 0 1 0 2.2z"/>',
  panel: '<path d="M3 4h18v16H3zM15 4v16"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  lock: '<path d="M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/>',
  unlock: '<path d="M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 6.8-1.2" opacity=".55"/>',
  only: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M9 9h6v6H9z" fill="currentColor"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="3.6"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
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
  draw: '<path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M13 7l3 3"/><path d="M17 17h4M19 15v4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  caret: '<path d="M7 10l5 5 5-5"/>',
  film: '<path d="M4 5h16v14H4z"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/>',
  storey_to: '<path d="M4 20h16M4 14h16M4 8h16"/><path d="M12 20V9M9 12l3-3 3 3"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ""}</svg>`;
const TOOL_GROUPS = [["select", "move", "rotate", "scale"], ["wall", "door", "window", "slab", "room", "column", "stairs", "axis", "parcel"], ["rect", "circle", "line", "spline"], ["offset", "trim", "extend", "fillet"], ["pushpull", "extrude", "inset", "measure"], ["sculpt", "section", "library"]];
const TOOLS = TOOL_GROUPS.flat();
// tools that place a library item: their button and key start placing it
const PLACE = ["door", "window", "stairs"];
const SHAPES = ["box", "cylinder", "sphere", "plane", "groundgrid"];
// example projects, offered when opening a file: a scene in public/examples/<file>.json
const EXAMPLES = [
  { file: "iki-katli-ev", tr: "Örnek ev (iki katlı, arazisiyle)", en: "Example house (two storeys, with its site)",
    tr_short: "10 x 8 m; temelden çatıya, sıvası, merdiveni ve kesitiyle", en_short: "10 x 8 m; footings to roof, with its render, stair and section",
    tr_note: "10 x 8 m, iki katlı bir ev, yapım sırasıyla: tek aks düzeni, tekil temeller ve bağ kirişleri, filizler, zemin kat ve kat kirişleri, döşemeler, çatı döşemesine oturan kırma çatı, dolgu duvarlar, kolonlara çakışmayan kapı ve pencereler, U merdiven, adlandırılmış mahaller ve eşya. Eğimli bir arazide, 3 basamaklı girişi, parseli (TAKS, KAKS, çekmeler), yolu, kaldırımı, giriş yolu, bahçe duvarı ve ağaçlarıyla.",
    en_note: "A 10 x 8 m two-storey house, in building order: one grid, pad footings and tie beams, starter bars, ground and floor beams, slabs, a hip roof on the roof slab, infill walls, doors and windows clear of the columns, a U stair, named rooms and furniture. On a sloping site with a three-step entrance, its plot (site coverage, floor area ratio, setbacks), street, pavement, path, garden wall and trees." },
];
const ACTIONS = ["import", "structure", "style", "roof", "union", "difference", "intersection", "face_from", "weld", "sweep", "terrain", "stamp", "drape", "detail", "flip", "round", "chamfer", "assembly", "breakapart", "duplicate", "twin", "repair", "cleanup", "delete"];
// tool sets: what the toolbar shows. An architect's first lesson does not need the sculpt brush;
// "all" shows everything (and the selection modes). A lesson's data-tools still decides in a lesson.
// arch: the architect's rail, in this order; "|" is a line between groups, "draw" the flyout of the drawing tools
// (DRAW_MORE). Object actions are on the selection bar, the structure is a step of the route, import and style
// guides are in the file menu: none of them waits on the rail with nothing selected. Every key still works.
const TOOLSETS = {
  arch: ["select", "move", "|", "wall", "door", "window", "slab", "roof", "stairs", "column", "room", "|", "section", "measure", "draw"],
  mass: ["select", "move", "rotate", "scale", "rect", "circle", "line", "pushpull", "extrude", "inset", "measure", "section", "box", "cylinder", "sphere", "union", "difference", "intersection", "assembly", "breakapart", "duplicate", "twin", "delete"],
  site: ["select", "move", "line", "spline", "measure", "section", "parcel", "import", "groundgrid", "face_from", "terrain", "stamp", "drape", "delete"],
  all: null,
};
const DRAW_MORE = ["rotate", "rect", "line", "offset", "trim", "extend", "fillet", "pushpull", "axis", "parcel", "library"];
// a frame with no tools named, and a lesson in the full tool that names none, keep the rail it was published with
const ARCH_OLD = ["select", "move", "rotate", "wall", "door", "window", "slab", "room", "column", "stairs", "axis", "parcel", "rect", "line", "offset", "trim", "extend", "fillet", "pushpull", "measure", "section", "library", "import", "structure", "style", "roof", "duplicate", "twin", "assembly", "delete"];
// what the selection bar holds: the actions on what is selected
const SELBAR = ["duplicate", "twin", "assembly", "breakapart", "delete"];
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = (s) => { const x = Number(String(s).trim().replace(",", ".")); return Number.isFinite(x) ? x : null; };
const fmt = (x) => String(Math.round(x * 1000) / 1000);

// root: an empty element; opts: {ui: "tr"|"en", embed, onChange, onCheck, links: {open}}
export function createUI(root, opts) {
  // (let: the language changes in place, i18n-live.js; these follow it before anything is drawn again, and every
  // function here reads them when it draws. What was drawn already is drawn again in relabel(), at the end)
  let ui = opts.ui, s = S[ui], tips = TIPS[ui], hints = HINTS[ui], touch = TOUCH[ui];
  I.addTable("s", S); I.addTable("tips", (k, L) => TIPS[L][k]); I.addTable("tool", (k, L) => TIPS[L][k] && TIPS[L][k][0].replace(/ \(.*\)$/, ""));
  I.addTable("ui", (k, L) => UIW[k]?.(L));
  const offLang = [I.onLangChange((v) => { ui = v; s = S[ui]; tips = TIPS[ui]; hints = HINTS[ui]; touch = TOUCH[ui]; }, { order: I.ORDER.state })];
  const t = (k) => s[k] ?? k;
  let keymap = KEYMAPS[localStore("keys") === "blender" ? "blender" : "default"];
  const keyName = (k) => ({ " ": ui === "tr" ? "Boşluk tuşu" : "Space", Delete: ui === "tr" ? "Sil" : "Delete", Home: "Home", Tab: "Tab", Numpad1: "Num 1", Numpad3: "Num 3", Numpad7: "Num 7", Numpad5: "Num 5" }[k] || (k.length === 1 ? k.toUpperCase() : k)) + (k === "D" ? " (Shift)" : "");

  root.className = "c3" + (opts.embed ? " c3-embed" : "");
  // (Ayarlar > Yazı boyutu: Büyük sets the bars, panels and docks larger; the drawing in the view keeps its size)
  if (!opts.embed && localStore("textsize") === "big") root.classList.add("c3-big");
  // The top bar is laid out here once and for all; the packages fill its places and do not edit it. It reads from
  // left to right: the brand, undo and redo, the project's name with its file menu (▾), the steps, the command
  // search, help and the settings:
  //   .c3-project  the project's name and save state (project.js)     .c3-route  the docks' buttons, numbered (dock.js)
  //   .c3-files    the four file buttons as they were: in a lesson only (the file menu holds them in the full tool)
  //   .c3-stepsbtn the steps folded into one menu under 1100 px
  //   data-old     the download buttons and Pafta as they were: always in a lesson and in a frame; in the full
  //                tool only while no dock "out" / "sheets" is there to take their place (showOld)
  const mac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), cmdK = mac ? "⌘K" : "Ctrl+K";
  // words made of words (data-t="ui:..."): the marked elements below whose word is not one of strings.js as it stands
  const UIW = { tools: (L) => (L === "tr" ? "Araçlar" : "Tools"), close: (L) => (L === "tr" ? "Kapat" : "Close"), search: (L) => S[L].help_search + " (" + cmdK + ")", draw_more: (L) => S[L].draw_more + " ▸" };
  root.innerHTML = `
  <header class="c3-bar">
    ${opts.embed ? "" : `<a class="c3-brand" href="/" data-tipraw="${esc(s.brand_title)}" data-t-tipraw="brand_title"><span class="c3-logo">${markSVG("3d", { size: 20 })}</span><b>compu<span>.tr</span></b></a>`}
    <div class="c3-group">${btn("undo")}${btn("redo")}</div>
    ${opts.embed ? "" : `<div class="c3-project"></div><button type="button" class="c3-b c3-filebtn" data-act="filemenu" data-tour="file" data-tipraw="${esc(s.file_menu)}" aria-label="${esc(s.file_menu)}" data-t-tipraw="file_menu" data-t-aria="file_menu" aria-haspopup="menu" aria-expanded="false">${icon("caret")}</button>
    <div class="c3-group c3-files">${btn("new")}${btn("open_json")}${btn("save_json")}${btn("share")}</div>`}
    <div class="c3-group" data-old="out">${btn("export_stl", "STL")}${opts.embed ? "" : btn("export_glb", "glTF")}${opts.embed ? "" : btn("export_obj", "OBJ")}</div>
    <span class="c3-sp"></span>
    ${opts.embed ? "" : `<nav class="c3-route" data-tour="route" aria-label="${esc(s.steps_label)}" data-t-aria="steps_label"></nav><button type="button" class="c3-b c3-stepsbtn" data-act="stepsmenu" data-tour="route-menu" aria-haspopup="menu" aria-expanded="false"><span data-t="steps_btn">${esc(s.steps_btn)}</span><i class="c3-badge" hidden></i>${icon("caret")}</button><span class="c3-sp"></span>
    <button type="button" class="c3-search" data-act="search" data-tipraw="${esc(s.help_search + " (" + cmdK + ")")}" aria-label="${esc(s.help_search + " (" + cmdK + ")")}" data-t-tipraw="ui:search" data-t-aria="ui:search">${icon("search")}<span data-t="search_ph">${esc(s.search_ph)}</span><kbd>${esc(cmdK)}</kbd></button>`}
    <div class="c3-group"><span class="c3-old" data-old="sheets">${btn("sheet", s.sheet, "", "sheet")}</span>${opts.embed ? "" : `<button type="button" class="c3-b c3-helpbtn" data-act="helpmenu" data-tour="help" data-tipraw="${esc(s.help)}" aria-label="${esc(s.help)}" data-t-tipraw="help" data-t-aria="help" aria-haspopup="menu" aria-expanded="false">${icon("help")}</button>`}${btn("settings")}${btn("panel")}</div>
    ${opts.embed ? openBadge() : ""}
  </header>
  <section class="c3-task" hidden>
    <p class="c3-task-text"></p>
    <button type="button" class="c3-restart" data-tip="restart" hidden>${icon("undo")}<span data-t="restart">${esc(s.restart)}</span></button>
    <button type="button" class="c3-checkbtn" data-tip="check">${icon("check")}<span data-t="check">${esc(s.check)}</span></button>
    <div class="c3-result" role="status" aria-live="polite"></div>
  </section>
  <div class="c3-main">
    <nav class="c3-tools" data-tour="tools" aria-label="${esc(UIW.tools(ui))}" data-t-aria="ui:tools">
      ${opts.embed ? "" : `<span class="c3-setcap" aria-hidden="true" data-t="tools_cap">${esc(s.tools_cap)}</span>`}<select class="c3-set" data-tip="toolset" aria-label="${esc(s.toolset)}" data-t-aria="toolset">${Object.keys(TOOLSETS).map(k => `<option value="${k}" data-t="set_${k}">${esc(s["set_" + k])}</option>`).join("")}</select>
      ${TOOL_GROUPS.map(g => g.map(k => btn(k, tips[k][0].replace(/ \(.*\)$/, ""), "tool", k === "extrude" ? "" : "tool:" + k)).join("")).join("<hr>")}
      <hr>${SHAPES.map(k => btn(k, tips[k][0], "shape", "tips:" + k)).join("")}
      <hr>${ACTIONS.map(k => btn(k, tips[k][0], "action", "tips:" + k)).join("")}
      ${opts.embed ? "" : `<button type="button" class="c3-b c3-drawbtn" data-act="draw" data-tipraw="${esc(s.draw_more_tip)}" aria-label="${esc(s.draw_more_tip)}" data-t-tipraw="draw_more_tip" data-t-aria="draw_more_tip" aria-haspopup="menu" aria-expanded="false" hidden>${icon("draw")}<span data-t="ui:draw_more">${esc(s.draw_more)} ▸</span></button>
      <span class="c3-railmore" aria-hidden="true" title="${esc(s.rail_more)}" data-t-title="rail_more">⌄</span>`}
    </nav>
    ${opts.embed ? "" : `<section class="c3-dock" hidden></section>`}
    <div class="c3-view">
      <div class="c3-vtop"><div class="c3-modes" role="radiogroup">${["object", "face", "edge", "vertex"].map(m => `<button type="button" role="radio" data-mode="${m}" data-tip="mode_${m}" data-t="mode_${m}">${esc(s["mode_" + m])}</button>`).join("")}</div>
      <div class="c3-views" data-tour="views"><select class="c3-wallview" data-tip="wallview" aria-label="${esc(s.wv_label)}" data-t-aria="wv_label">${["finished", "plaster", "raw"].map(v => `<option value="${v}" data-t="wv_${v}">${esc(s["wv_" + v])}</option>`).join("")}</select>${["plan", "top", "front", "right", "persp"].map(v => `<button type="button" data-view="${v}" data-tip="view_${v}" data-t="view_${v}">${esc(s["view_" + v])}</button>`).join("")}${opts.embed ? "" : `<span class="c3-stchips" data-tour="storeys" role="group" aria-label="${esc(s.chips_label)}" data-t-aria="chips_label" hidden></span>`}${btn("frame")}${btn("grid", "", "gridbtn")}</div>${opts.embed ? "" : `<div class="c3-storeyrow" data-tour="storeys" hidden></div>`}</div>
      ${opts.embed ? "" : `<div class="c3-selbar" role="toolbar" aria-label="${esc(s.sb_label)}" data-t-aria="sb_label" hidden><span class="c3-selname"></span><span class="c3-selbtns"></span></div>`}
      <div class="c3-secbar" role="toolbar" aria-label="${esc(s.sec_label)}" data-t-aria="sec_label" hidden>
        <span class="c3-seclabel">${icon("section")}<span>${esc(s.sec_cut)}</span></span>
        ${opts.embed ? "" : `<button type="button" data-sec="vert" data-tipraw="${esc(s.sec_vert_tip)}" data-t-tipraw="sec_vert_tip" data-t="sec_vert" aria-pressed="false" hidden>${esc(s.sec_vert)}</button>`}
        <span class="c3-secaxes">${["x", "y", "z"].map(a => `<button type="button" data-sec="axis" data-axis="${a}" data-tip="sec_${a}">${a === "z" ? "Plan" : a.toUpperCase()}</button>`).join("")}</span>
        <button type="button" data-sec="minus" data-tip="sec_minus" aria-label="${esc(tips.sec_minus[0])}" data-t-aria="tips:sec_minus">−</button>
        <label class="c3-secpos" data-tip="sec_pos"><span class="c3-secvar">x</span><input type="text" inputmode="decimal" data-sec="pos" aria-label="${esc(s.sec_label)}" data-t-aria="sec_label"><span class="c3-secunit"></span></label>
        <button type="button" data-sec="plus" data-tip="sec_plus" aria-label="${esc(tips.sec_plus[0])}" data-t-aria="tips:sec_plus">+</button>
        <input type="range" data-sec="range" aria-label="${esc(s.sec_label)}" data-t-aria="sec_label">
        <button type="button" data-sec="flip" data-tip="sec_flip" aria-label="${esc(tips.sec_flip[0])}" data-t-aria="tips:sec_flip">⇄</button>
        <button type="button" data-sec="look" data-tip="sec_look" aria-label="${esc(tips.sec_look[0])}" data-t-aria="tips:sec_look">${icon("eye")}</button>
        <button type="button" data-sec="off" data-tip="section_off" aria-label="${esc(tips.section_off[0])}" data-t-aria="tips:section_off"${opts.embed ? "" : ` class="c3-secoff" data-t="sec_close"`}>${opts.embed ? "✕" : esc(s.sec_close)}</button>
      </div>
      ${opts.embed ? "" : `<div class="c3-toolline" hidden><p></p><div></div></div><div class="c3-keycard" role="status" hidden></div>`}
      <div class="c3-toast" role="status" aria-live="polite" hidden></div>
    </div>
    <aside class="c3-panel" data-tour="panel">
      <section class="c3-treebox"><h2>${esc(s.tree)} <button type="button" class="c3-mini c3-addstorey" data-tip="addstorey" data-t="add_storey">${esc(s.add_storey)}</button></h2>
        <nav class="c3-crumbs" aria-label="${esc(s.place)}" data-t-aria="place"></nav><ul class="c3-list"></ul></section>
      ${opts.embed ? "" : `<div class="c3-split" role="separator" tabindex="0" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(s.split)}" data-tipraw="${esc(s.split_tip)}" data-t-aria="split" data-t-tipraw="split_tip"></div>`}
      <section class="c3-propbox"><h2 data-t="props">${esc(s.props)}</h2>${opts.embed ? "" : `<header class="c3-prophead" hidden></header>`}<div class="c3-props"></div></section>
    </aside>
    ${opts.embed ? "" : `<div class="c3-stepsheet" role="group" aria-label="${esc(s.nb_steps)}" data-t-aria="nb_steps"></div>`}
  </div>
  ${opts.embed ? "" : `<nav class="c3-narrow" aria-label="${esc(s.nb_label)}" data-t-aria="nb_label">${["tools", "tree", "props", "steps"].map(k => `<button type="button" data-sheet="${k}" data-tour="nb-${k}" aria-pressed="false">${icon({ tools: "wall", tree: "assembly", props: "panel", steps: "sheet" }[k])}<span data-t="nb_${k}">${esc(s["nb_" + k])}</span></button>`).join("")}</nav>`}
  <footer class="c3-status">
    ${opts.embed ? "" : `<span class="c3-selchip" role="status" hidden></span>`}<span class="c3-hint"></span>
    <label class="c3-valuebox" data-tip="value"><span data-t="value">${esc(s.value)}</span><input class="c3-value" aria-label="${esc(s.value)}" placeholder="${esc(s.value)}" data-t-aria="value" data-t-placeholder="value" type="text" inputmode="decimal" autocomplete="off" spellcheck="false"></label>
    <button type="button" class="c3-snap" data-tip="snap" aria-label="${esc(tips.snap[0])}" data-t-aria="tips:snap" aria-pressed="true">${icon("snap")}</button>
    <select class="c3-step" data-tip="snapstep" aria-label="${esc(s.grid)}" data-t-aria="grid"></select>
  </footer>
  ${opts.embed ? `<div class="c3-foot" hidden></div>` : ""}
  <div class="c3-tip" role="tooltip" hidden></div>
  <div class="c3-menu" hidden></div>
  <div class="c3-lib" hidden role="dialog" aria-label="${esc(s.library)}" data-t-aria="library"></div>
  <input class="c3-file" type="file" accept=".json,application/json,.dxf,image/png,image/jpeg,image/webp" hidden>`;
  // "compu.tr'de aç": the compu.tr badge, the same in every embed (the IDE's too); only where it
  // goes (3d.compu.tr) and its tooltip say which tool opens. Narrow: a strip at the bottom (below).
  function openWords() { const [before, after] = s.open.split("{brand}"), long = (x) => (x ? `<span class="c3-long">${esc(x)}</span>` : ""); return `${long(before)}<b>compu<span>.tr</span></b>${long(after)}`; }
  function openBadge() {
    return `<a class="c3-open" target="_blank" rel="noopener" data-tip="open" aria-label="${esc(s.open_title)}" href="/">`
      + markSVG("compu", { size: 15 })
      + `<span>${openWords()}</span></a>`;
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
  // (spec: the word of its label, data-t: "" for a label that is not a word, STL, or one set elsewhere)
  function btn(k, label, cls, spec = "") {
    return `<button type="button" class="c3-b${cls ? " c3-" + cls : ""}" data-act="${k}" data-tip="${k}" aria-label="${esc(tips[k]?.[0] || k)}"${tips[k] ? ` data-t-aria="tips:${k}"` : ""}>${icon(k)}${label ? `<span${spec ? ` data-t="${spec}"` : ""}>${esc(label)}</span>` : ""}</button>`;
  }
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const view = $(".c3-view");
  stripOpenBadge();
  // the compu.tr mark: the badge's plays once now and on hover; the tool's own (the hexagon) on hover
  { const a = $(".c3-open"); if (a) animate(a.querySelector("svg"), { once: true, hover: a }); }
  { const b = $(".c3-brand"); if (b) animate(b.querySelector("svg"), { hover: b }); }

  let ed, ctx = null;
  try { ed = createEditor(view, { t, get ui() { return ui; }, framed: !!opts.embed }); }
  catch (e) { view.innerHTML = `<p class="c3-fail">${esc(s.gl_fail)}</p>`; throw e; }

  // ---------- what the feature modules get and add (features.js): ctx ----------
  //   ed, ui ("tr" | "en"), s and tips (the words of strings.js), root, view (elements), opts, esc, icon(name),
  //   toast(text, bad) or toast(text, {tone: "ok" | "warn" | "bad", action: {label, run}, ms})   (see "toast and hints")
  //   shapeNames(), fileBase(), drawProps(), drawList(), areaText(cm2), volText(cm3), kotText(cm), download(blob, name)
  //   dock       the docked panels and the route (dock.js)
  //   lesson     true while a task, a check or a lesson's own tools are set, here too and not only in /embed/ (a lesson
  //              link opens in the full tool): the old menus and buttons stay then, no route, no dock. The event is
  //              ed.on("lesson", f(on)); the class c3-lesson is on root
  //   allowed(act)       may this lesson use that action? ask before a key or a command does what a button would
  //   reportExport(kind) after a file went out ("stl", "glb", "obj", "png", "svg", ...): lessons check it (exported = stl)
  //   sections: push {when(o | null, ed), html(o | null), change(o | null, input, event), click(o | null, element)}: at the end
  //             of the properties. o: the one thing selected, or the storey the reader is in when nothing is; null: neither.
  //             Not called for several things or for faces. Fields and buttons carry data-x="name", never data-p
  //   keys:     push (event, inField) => true when used. They run before every other key, also inside fields and before a
  //             lesson's limits: return false when inField unless Cmd or Ctrl is held, and ask allowed()
  //   commands: push {id, title, group, key?, when?(), run()}: what the command search lists
  //   loading    settles when all modules are mounted; ready: true from then on
  //   film       {play(), video()}: the building's film and its video (the hand-in panel lists it)
  //   focusProp(name)    the field of a property in sight and focused (a check's finding: "risers"); goStorey(id): into a storey
  //                      and its plan fitted
  //   keep(id, {get(), set(x)})   what a part keeps of the reader's place over a reload of the page (the language
  //              changed, keep.js): get() -> a small plain value; set(x) after the project is open again, before its
  //              panel is opened (x may be from an older page: check it)
  //   busy:     push () => a word while a long job runs (a video, a PDF), else "": asked before the page is reloaded
  // Set by a module for the others, each perhaps missing (ctx.audit?.counts()): palette {open(), sheet()},
  // project (main.js: {current, dirtyState, list, open,
  // openPayload, create, rename, saveFile, onState}), outliner {reveal(id), search(text)}, audit {counts(), open()}
  // tour {label(), start(step)} (tour.js: the first visit's tour, in the "?" menu); setLang(v): the language, as the settings change it
  const keepers = new Map();
  const extra = { sections: [], keys: [], commands: [], keep: (id, k) => keepers.set(id, k), busy: [] };
  const dock = createDock(root, { resize: () => ed.resize(), esc, closeLabel: UIW.close(ui), names: { out: () => ({ title: s.step_out, tip: s.step_out_tip }) } });
  // the wall tool's own options stand in the panel (not while a wall is being drawn); a language redraw keeps
  // what the panel showed before it, so a switch mid-drawing does not swap them for the summary
  let keepWall = null;
  const wallPanel = () => ed.tool === "wall" && (keepWall ?? !ed.drawing);
  // (undefined: several things, or faces: no sections)
  const extraFor = () => { const sel = ed.selection.length ? ed.selection : storeyIn() ? [{ id: ed.inside }] : []; return !sel.length ? null : sel.length === 1 && (ed.mode === "object" || !ed.selection.length) ? ed.scene.objects.find(x => x.id === sel[0].id) : undefined; };
  // a module's fault stays its own: said in the console, the rest of the panel and the other keys go on
  const guarded = (f) => { try { return f(); } catch (e) { console.error(e); return undefined; } };
  function drawExtra() {
    // (the wall tool with nothing selected: the panel is its options alone)
    const o = extraFor(); if (o === undefined || (o === null && wallPanel())) return;
    // (with nothing selected the full tool's panel is a summary to read: a section with fields waits for its own place)
    const readOnly = o === null && shell();
    extra.sections.forEach((x, i) => { const html = guarded(() => (x.when(o, ed) ? x.html(o) : "")); if (html && !(readOnly && /<(input|select|textarea)\b/.test(html))) props.insertAdjacentHTML("beforeend", `<div class="c3-xsec" data-xsec="${i}">${html}</div>`); });
  }
  root.addEventListener("change", (e) => { const b = e.target.closest?.("[data-xsec]"); if (b && e.target.dataset.x) extra.sections[b.dataset.xsec].change?.(extraFor(), e.target, e); });
  root.addEventListener("click", (e) => { const b = e.target.closest?.("[data-xsec]"), x = e.target.closest?.("[data-x]"); if (b && x) extra.sections[b.dataset.xsec].click?.(extraFor(), x); });
  function reportExport(kind) { ed.exported.add(kind); opts.onChange?.("export"); }
  const allowed = (act) => !opts.allowed || opts.allowed(act);
  const emptyText = () => (opts.embed || isLesson() ? s.empty_lesson : s.empty_scene);
  const isLesson = () => !!lessonTools || !taskEl.hidden;
  let wasLesson = false, featuresIn = !!opts.embed;
  // the old buttons: see the top bar's layout above (hidden while the modules load, so that they do not blink)
  function showOld() {
    if (opts.embed) return;
    for (const el of $$("[data-old]")) el.hidden = !isLesson() && (!featuresIn || dock.has(el.dataset.old));
  }
  // a lesson begins or ends (its task or its tools set or taken away)
  function lessonNow() {
    const on = isLesson();
    if (on && !opts.embed) dock.close();
    root.classList.toggle("c3-lesson", on);
    showOld();
    // (the rail too: a lesson keeps the old one, the full tool the architect's)
    if (on !== wasLesson) { wasLesson = on; ed.emit("lesson", on); limitTools(lessonTools); ed.resize(); }
    // (the shell's pieces come and go with a lesson; they are defined further on and are not there at the first call)
    if (typeof drawSelBar === "function" && ed.scene) { drawSelBar(); drawChips(); }
  }
  // the old popover, or the docked panel that took its place (never in a lesson)
  const dockOr = (id, old) => { if (!isLesson() && dock.has(id)) dock.open(id); else old(); };

  // ---------- tooltips ----------
  const tip = $(".c3-tip");
  let tipTimer = 0, tipFor = null, tipOff = null; const stepNamed = { undo: "", redo: "" };   // tipOff: the button just pressed, until the pointer leaves it
  function tipHtml(el) {
    if (el.dataset.tipraw) return esc(el.dataset.tipraw);
    const k = el.dataset.tip, tt = tips[k];
    if (!tt) return "";
    const key = keymap[k] ? keyName(keymap[k]) : k === "undo" ? keyLabel("Ctrl+Z") : k === "redo" ? keyLabel("Ctrl+Shift+Z") : "";
    // (undo and redo name the step, when the editor said it: "Yinele: Duvar 3")
    const what = k === "undo" || k === "redo" ? stepNamed[k] || (k === "undo" ? ed.undoWhat : ed.redoWhat) || "" : "";
    return `<b>${esc(tt[0])}${what ? ": " + esc(what) : ""}</b>${key ? ` <kbd>${esc(key)}</kbd>` : ""}<br>${esc(tt[1])}`;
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
    if (!el || el === tipFor || el === tipOff || e.pointerType === "touch") return;
    // an open menu is not covered: neither by its own button's tooltip nor by those of the buttons round it
    if (el.getAttribute("aria-expanded") === "true" || popups.some(p => !p.el.hidden && !p.el.contains(el))) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTip(el), tip.hidden ? 380 : 60);
  });
  root.addEventListener("pointerout", (e) => {
    const el = e.target.closest?.("[data-tip],[data-tipraw]");
    if (el && !el.contains(e.relatedTarget)) { hideTip(); tipOff = null; }
  });
  root.addEventListener("pointerdown", (e) => { hideTip(); tipOff = e.target.closest?.("[data-tip],[data-tipraw]") || null; }, true);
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
  // toast(text, bad) as it always was (bad: red), or toast(text, {tone, action, ms}): tone "ok" (the usual dark one),
  // "warn" (yellow: a notice, not a failure) or "bad" (red: only what did not happen); action {label, run}: a button
  // in it, which keeps it at least 6 s and can be reached with Tab. A pointer or the focus on it holds it.
  const toastEl = $(".c3-toast");
  // (text and an action's label may be functions () => words: then the toast follows a change of the language;
  // one of plain words is put away then, as it would be read in the other language)
  let toastTimer = 0, coatsAt = 0, steps = 0, toastMs = 3200, toastSays = null;
  const toastText = (x) => { const v = typeof x === "function" ? x() : x; return ui === "en" ? U.one(v) : v; };
  function toast(text, o) {
    const op = typeof o === "object" && o ? o : { tone: o ? "bad" : "ok" }, tone = op.tone === "bad" || op.tone === "warn" ? op.tone : "ok";
    toastEl.textContent = "";
    const t0 = document.createElement("span"); t0.textContent = toastText(text); toastEl.append(t0);
    // (one action, or a choice of two: actions [{label, run}])
    const acts = (op.actions || [op.action]).filter(a => a && a.label && typeof a.run === "function").slice(0, 2);
    toastSays = typeof text === "function" ? { text, acts } : null;
    for (const a of acts) {
      const b = document.createElement("button"); b.type = "button"; b.className = "c3-toastbtn"; b.textContent = typeof a.label === "function" ? a.label() : a.label;
      b.addEventListener("click", () => { toastEl.hidden = true; clearTimeout(toastTimer); try { a.run(); } catch (e) { console.error(e); } });
      toastEl.append(b);
    }
    toastEl.classList.toggle("bad", tone === "bad"); toastEl.classList.toggle("warn", tone === "warn");
    toastEl.hidden = false; coatsAt = 0;
    toastMs = Math.max(op.ms || 0, acts.length ? 6000 : tone === "ok" ? 3200 : 4500);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, toastMs);
  }
  const holdToast = () => clearTimeout(toastTimer), letToast = () => { if (toastEl.matches(":hover") || toastEl.contains(document.activeElement)) return; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2000); };
  toastEl.addEventListener("pointerenter", holdToast); toastEl.addEventListener("focusin", holdToast);
  toastEl.addEventListener("pointerleave", letToast); toastEl.addEventListener("focusout", () => setTimeout(letToast));
  const hintEl = $(".c3-hint"), cardEl = $(".c3-keycard"), coarse = matchMedia("(pointer: coarse)");
  let hintNow = "";
  // the wall tool says which wall comes next, before what to do: "Dış duvar 25 · Duvarın başladığı noktaya tıklayın."
  const wallNow = () => { const w = ed.wallOpts; return (s["wt_" + w.type] || s.wt_custom) + " " + U.show(w.thickness, "cm", ui, 1); };
  function hintText(k, finger) {
    const h = (finger && touch[k]) || hints[k] || "";
    return h && (k === "wall" || k === "wall2") && ed?.wallOpts ? wallNow() + " · " + h : h;
  }
  // Under a mouse, while a tool is on, its hint also stands in a card at the bottom left of the view, whole (the
  // status line cuts it); under a finger the status line says it as for a finger (TOUCH) and the tool's line does
  function setHint(k) {
    hintNow = k; const finger = coarse.matches;
    hintEl.textContent = hintText(k, finger);
    if (cardEl) { const on = !!ed && ed.tool !== "select" && !!hints[k] && !finger && !isLesson(); cardEl.hidden = !on; if (on) cardEl.textContent = hintText(k, false); root.classList.toggle("c3-carding", on); }
    root.classList.toggle("c3-finger", finger);
    drawToolLine();
  }
  // Under a finger (a phone, a tablet: style.css): while a tool is on, what to do in a few words on a line of its
  // own over the view, and buttons for what the keys do
  const lineEl = $(".c3-toolline"), phone = matchMedia("(max-width: 620px)");
  phone.addEventListener?.("change", () => drawToolLine());
  function drawToolLine() {
    if (!lineEl || !ed) return;
    const on = ed.tool !== "select", type = ed.tool === "place" && ed.placing ? ed.placing.type : "", k = hintNow === "place_wall" && type === "door" ? "place_door" : hintNow;
    lineEl.hidden = !on; root.classList.toggle("c3-tooling", on);
    // (on a phone the line is the status row's, beside the value box: one row less over the drawing; and the plan's
    // cut folds to its height while a tool other than the section draws)
    const row = on && phone.matches, home = row ? $(".c3-status") : view;
    if (lineEl.parentElement !== home) { if (row) home.insertBefore(lineEl, $(".c3-valuebox")); else view.insertBefore(lineEl, cardEl); }
    root.classList.toggle("c3-secfold", row && ed.tool !== "section");
    if (!on) return;
    lineEl.firstElementChild.textContent = hintText(k, true);
    const keys = [...(type === "stairs" ? ["turn"] : type === "door" ? ["hinge", "swing"] : []), ...(["wall2", "line2", "spline2"].includes(k) ? ["finish"] : []), ...(["wall2", "line2", "spline2", "parcel2"].includes(k) ? ["back"] : [])];
    const html = keys.map(x => `<button type="button" class="c3-mini" data-tk="${x}">${esc(s["tk_" + x])}</button>`).join("") + `<button type="button" class="c3-mini" data-tk="off" aria-label="${esc(s.tk_off_l)}">${esc(s.tk_off)}</button>`;
    if (lineEl.lastElementChild.innerHTML !== html) lineEl.lastElementChild.innerHTML = html;
  }
  lineEl?.addEventListener("click", (e) => {
    const k = e.target.closest("[data-tk]")?.dataset.tk; if (!k) return;
    if (k === "off") ed.setTool("select"); else ed.key({ type: "keydown", key: { turn: "ArrowLeft", hinge: "ArrowLeft", swing: "ArrowUp", finish: "Enter", back: "Backspace" }[k] });
    ed.canvas.focus({ preventScroll: true });
  });
  if (lineEl && window.ResizeObserver) new ResizeObserver(() => view.style.setProperty("--toolline", lineEl.offsetHeight && lineEl.parentElement === view ? lineEl.offsetHeight + 8 + "px" : "0px")).observe(lineEl);

  // ---------- buttons ----------
  const fileIn = $(".c3-file");
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    if (b.dataset.mode) { ed.setMode(b.dataset.mode); return; }
    if (b.dataset.view) { ed.setView(b.dataset.view); return; }
    if (b.dataset.example) { openPop.close(); openExample(b.dataset.example); return; }
    if (b.dataset.openmine != null) { openPop.close(); ctx.openProject?.("mine"); return; }
    if (b.dataset.openfile != null) { openPop.close(); fileIn.click(); return; }
    // a library item (it has no action of its own): placing it starts
    // (with Shift the library stays open beside the view, for the next one)
    if (b.dataset.item) {
      ed.startPlace(b.dataset.item);
      if (e.shiftKey) { libPop.keep = true; lib.querySelectorAll("[data-item]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); } else libPop.close();
      ed.canvas.focus({ preventScroll: true }); return;
    }
    if (!act) return;
    // (a drawing tool chosen from the flyout: the flyout closes; the library opens beside the rail's button)
    if (b.closest(".c3-drawmenu")) { drawPop.close(); if (act === "library") { toggleLibrary($('.c3-tools [data-act="draw"]') || b); return; } }
    if (act === "library") { toggleLibrary(b); return; }
    if (act === "draw") { toggleDraw(b); return; }
    if (act === "filemenu") { toggleFile(b); return; }
    if (act === "helpmenu") { toggleHelp(b); return; }
    if (act === "stepsmenu") { toggleStepsMenu(b); return; }
    if (act === "search") { ctx.palette?.open(); return; }
    if (act === "tostorey") { toggleToStorey(b); return; }
    // (undo in the bar while the building's film plays: the film ends first)
    if (!tl.hidden && (act === "undo" || act === "redo")) tlClose();
    if (PLACE.includes(act)) ed.startPlace(act);
    else if (TOOLS.includes(act)) ed.setTool(act);
    else if (act === "assembly" || act === "breakapart") {
      // a library item broken apart loses its sizes, its opening and its wall: asked first
      if (act === "breakapart" && ed.selectedObjects().some(o => o.recipe && !R.isSized(o.recipe)) && !confirm(s.breakapart_lib)) return;
      const err = act === "assembly" ? ed.makeAssembly() : ed.breakApart();
      if (err) toast(s[err], true);
    }
    else if (act === "clearguides") { ed.clearGuides(); }
    else if (act === "roof") roofNow();
    else if (act === "sheet") dockOr("sheets", () => toggleSheet(b));
    else if (act === "copystorey") copyUp(b.dataset.id);
    else if (act === "storeybelow") { ed.addStoreyBelow(); }
    else if (act === "twin") { const err = ed.makeTwins(); if (err) toast(s[err], true); else toast(s.twinned); }
    else if (act === "backsized") { const o = ed.selectedObjects()[0]; if (o) { ed.backToSized(o.id); toast(s.backed_sized); } }
    else if (act === "delstorey") {
      const st = ed.scene.objects.find(x => x.id === b.dataset.id);
      const n = st ? ed.lockedIn([st.id]).length : 0;
      if (st && confirm(s.del_storey_ask.replace("{n}", () => st.name) + (n ? "\n" + s.del_locked_too.replace("{n}", n) : ""))) ed.deleteStorey(st.id, true);
    }
    else if (act === "splitwall") { const n = ed.splitWall(ed.selection[0]?.id); if (n) toast(s.split_done.replace("{n}", n)); }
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
    else if (act === "frame") ed.frameNext();
    else if (act === "grid") { const m = ed.gridShown ? "off" : "on"; ed.setGrid(m); localStore("grid", m); }
    else if (act === "export_stl") dockOr("out", () => exportFile("stl"));
    else if (act === "export_glb") dockOr("out", () => exportFile("glb"));
    else if (act === "export_obj") dockOr("out", () => exportFile("obj"));
    else if (act === "save_json") saveToFile();
    else if (act === "open_json") toggleOpen(b.offsetParent ? b : $(".c3-filebtn") || b);
    else if (act === "structure") dockOr("frame", () => toggleStructure(b));
    else if (act === "style") toggleStyle(b);
    else if (act === "import") { fileIn.accept = ".dxf,image/png,image/jpeg,image/webp"; fileIn.click(); fileIn.accept = ".json,application/json,.dxf,image/png,image/jpeg,image/webp"; }
    else if (act === "new") { dock.close(); ctx.project?.create(); }   // (no dock left over it: the start card shows)
    else if (act === "share") opts.onShare?.();
    else if (act === "panel" && !opts.embed && root.clientWidth <= 620) toggleSheetOf(root.dataset.sheet === "props" ? "" : "props");
    else if (act === "panel") { root.classList.toggle(root.clientWidth <= 620 ? "c3-panelopen" : "c3-nopanel"); ed.resize(); }
    else if (act === "settings") toggleMenu(b);
  });
  // a button pressed with the mouse gives the keys back to the view (Space is then the Select tool, Enter ends a
  // line); one pressed with the keyboard keeps the focus, and what has opened has taken it already
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b && e.detail && document.activeElement === b && b.matches(".c3-tools *, .c3-vtop *, .c3-selbar *, .c3-bar > .c3-group *")) ed.canvas.focus({ preventScroll: true });
  });

  // ---------- menus ----------
  // One helper for all of them (the settings, the library, the style guide, and the menus a lesson keeps): the
  // focus goes in, Escape and a press outside close it, the focus returns to its button. keep: a press in the
  // view does not close it (the library, chosen from with Shift). act: its button's action
  const popups = [];
  // on a phone the bar scrolls, and a menu hung from its button could run off the edge
  const fitIn = (el) => { const over = el.getBoundingClientRect().right - root.getBoundingClientRect().right + 8; if (over > 0 && el.style.left) el.style.left = Math.max(4, parseFloat(el.style.left) - over) + "px"; };
  function popup(el, act) {
    let from = null;
    const back = () => { if (from?.offsetParent) from.focus({ preventScroll: true }); else ed.canvas.focus({ preventScroll: true }); };
    const p = {
      el, act, back, keep: false, get from() { return from; },
      open(b) {
        popups.forEach(q => q !== p && q.close());
        from = b || $(`[data-act="${act}"]`); from?.setAttribute("aria-expanded", "true");
        el.hidden = false;
        fitIn(el);
        el.querySelector("input[type=search], select, button, input")?.focus({ preventScroll: true });
        hideTip();
      },
      close(giveBack) { if (el.hidden) return; el.hidden = true; p.keep = false; from?.setAttribute("aria-expanded", "false"); if (giveBack) back(); },
    };
    $$(`[data-act="${act}"]`).forEach(b => { b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); });
    popups.push(p);
    return p;
  }
  document.addEventListener("pointerdown", (e) => {
    const p = popups.find(q => !q.el.hidden);
    if (!p || p.el.contains(e.target) || e.target.closest?.(`[data-act="${p.act}"]`) || (p.keep && view.contains(e.target))) return;
    p.close();
    // (what was pressed takes the focus, if it can)
    setTimeout(() => { if (document.activeElement === document.body) p.back(); });
  });
  document.addEventListener("keydown", (e) => { const p = e.key === "Escape" && popups.find(q => !q.el.hidden); if (p) { p.close(true); e.preventDefault(); e.stopPropagation(); } }, true);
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
    // a project's file: a project of its own, the one that is open stays (session.js; nothing changes when it is no scene)
    let j = null; try { j = JSON.parse(await f.text()); } catch { }
    const sc = j && (j.scene && j.scene.objects ? j.scene : j);
    let ok = false; try { ok = !!sc && await ctx.project?.openPayload({ scene: sc }, { name: (j.doc && j.doc.project && j.doc.project.name) || base }); } catch (e) { console.warn(e); }
    if (!ok) toast(sc && SC.parseReport(sc).far ? s.file_far : s.not_scene, true);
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
  // a file's name without its ending: the project's (a lesson's title in a frame), fit for every system
  // (ASCII, so every browser and system saves it as written: zip.js fileSlug, "İki katlı ev" -> "iki-katli-ev")
  const fileBase = () => ZIP.fileSlug ? ZIP.fileSlug(opts.title || "", "model") : (opts.title || "model").replace(/[^\p{L}\p{N}_ -]+/gu, " ").trim().replace(/\s+/g, "-").toLocaleLowerCase(ui).normalize("NFC").replace(/i\u0307/g, "i") || "model"; // "İ" lowercased in English leaves a dot mark
  async function exportFile(kind) {
    // what is printed or sent on: the solids that show (no rooms' air, no plot, no hidden things)
    const objs = ed.scene.objects.filter(o => !ed.isHidden(o) && o.kind !== "room" && o.kind !== "parcel" && o.kind !== "guide" && o.kind !== "underlay");
    if (!objs.length) { toast(emptyText(), true); return; }
    // (a lesson's glTF and OBJ; the full tool's come from the panel İndir, exchange.js)
    const tree = kind === "stl" ? null : X.modelTree(ed.scene, new Set(objs.map(o => o.id)), { lang: ui, name: opts.title || "" }), name = fileBase() + (kind === "obj" ? "-obj.zip" : "." + kind);
    const zipped = () => { const f = X.obj(tree, fileBase()); return new Blob([zip([{ name: fileBase() + ".obj", data: f.obj }, { name: fileBase() + ".mtl", data: f.mtl }])], { type: "application/zip" }); };
    X.download(kind === "stl" ? X.stl(objs) : kind === "obj" ? zipped() : await X.glb(tree), name);
    toast(s.exported.replace("{f}", name));
    reportExport(kind);
  }
  async function runBoolean(op) {
    loadGeometry();
    try { await ed.booleanOp(op); }
    catch (e) {
      toast(e.message === "need" ? s.bool_need : e.message === "open" ? s.bool_open.replace("{n}", e.name_ || (e.message === "open" ? "" : "")) : e.message === "empty" ? s.bool_empty : s.bool_fail, true);
    }
  }

  // the library: its items, each a button that starts placing it
  const lib = $(".c3-lib"), libPop = popup(lib, "library");
  function toggleLibrary(b) {
    if (!lib.hidden) { libPop.close(true); return; }
    lib.innerHTML = `<b>${esc(s.library)}</b> <small class="c3-muted">${esc(s.lib_keep)}</small><input type="search" autocomplete="off" spellcheck="false" placeholder="${esc(s.lib_search)}" aria-label="${esc(s.lib_search)}">
      ${LIB_GROUPS.map(([g, items]) => `<section><h3>${esc(s["libg_" + g])}</h3><div>${items.map(k => `<button type="button" data-item="${k}" data-find="${esc(plain(s["lib_" + k] + " " + s["libg_" + g]))}">${icon(k)}<span>${esc(s["lib_" + k])}</span></button>`).join("")}</div></section>`).join("")}
      <p class="c3-muted" role="status" data-none hidden>${esc(s.lib_none)}</p>`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    lib.style.left = (r.right - rr.left + 6) + "px"; lib.style.top = "4px";
    libPop.open(b); lib.scrollTop = 0;
    // beside the button, as low as it fits; taller than the window, it scrolls
    lib.style.top = Math.max(4, Math.min(rr.height - lib.offsetHeight - 4, r.top - rr.top - 40)) + "px";
  }
  // the search: by a word of the name or of the heading, with or without the Turkish letters
  const plain = (x) => x.toLocaleLowerCase(ui).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
  lib.addEventListener("input", (e) => {
    const words = plain(e.target.value).split(/\s+/).filter(Boolean);
    lib.querySelectorAll("[data-item]").forEach(b => { b.hidden = !words.every(w => b.dataset.find.includes(w)); });
    lib.querySelectorAll("section").forEach(x => { x.hidden = !x.querySelector("[data-item]:not([hidden])"); });
    lib.querySelector("[data-none]").hidden = !!lib.querySelector("section:not([hidden])");
  });
  // Enter in the search takes the first one found; the arrows walk through the items
  lib.addEventListener("keydown", (e) => {
    const shown = [...lib.querySelectorAll("[data-item]")].filter(b => !b.hidden), inSearch = e.target.matches("input"), i = shown.indexOf(e.target);
    if (inSearch && e.key === "Enter") { if (e.target.value.trim()) shown[0]?.click(); e.preventDefault(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1, ...(inSearch ? {} : { ArrowRight: 1, ArrowLeft: -1 }) }[e.key];
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    if (i + step < 0) lib.querySelector("input").focus(); else shown[Math.min(shown.length - 1, i + step)]?.focus();
  });
  // opening: a file of one's own, or one of the example projects (whole scenes to look round and take apart)
  const openMenu = document.createElement("div");
  openMenu.className = "c3-menu c3-openmenu"; openMenu.hidden = true; openMenu.setAttribute("role", "dialog"); openMenu.setAttribute("aria-label", tips.open_json[0]); openMenu.dataset.tAria = "tips:open_json"; root.appendChild(openMenu);
  const openPop = popup(openMenu, "open_json");
  function toggleOpen(b) {
    if (!openMenu.hidden) { openPop.close(true); return; }
    const en = ui === "en";
    openMenu.innerHTML = `<button type="button" class="c3-openfile" data-openfile>${icon("open_json")}<span><b>${esc(s.open_file)}</b><small>${esc(s.open_file_note)}</small></span></button>
      ${!isLesson() && dock.has("project") ? `<button type="button" data-openmine>${icon("save_json")}<span><b>${esc(s.open_mine)}</b><small>${esc(s.open_mine_note)}</small></span></button>` : ""}
      <b class="c3-libsub">${esc(s.examples)}</b>
      ${EXAMPLES.map(x => `<button type="button" class="c3-openex" data-example="${x.file}" data-tipraw="${esc(x[en ? "en_note" : "tr_note"])}">${icon("roof")}<span><b>${esc(x[en ? "en" : "tr"])}</b><small>${esc(x[en ? "en_short" : "tr_short"])}</small></span></button>`).join("")}`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    openMenu.style.top = (r.bottom - rr.top + 6) + "px"; openMenu.style.left = Math.max(4, r.left - rr.left) + "px";
    openPop.open(b);
  }
  // an example model opens as a project of its own
  async function openExample(file) {
    try {
      const r = await fetch(new URL("../examples/" + file + ".json", import.meta.url));
      if (!r.ok) throw new Error(String(r.status));
      // as a house first, not in the flat section it was saved in; framed on the building, not the whole site
      const j = await r.json(), x = EXAMPLES.find(e => e.file === file);
      if (await ctx.project.openPayload({ scene: { ...j, view: { ...j.view, name: "persp" } } }, { name: x ? x[ui === "en" ? "en" : "tr"].split(" (")[0] : file })) toast(s.example_open);
    } catch { toast(s.example_fail, true); }
  }

  // ---------- the shell a newcomer meets (never in a frame, put away in a lesson) ----------
  const shell = () => !opts.embed && !isLesson();
  // a menu hung under (or, from the rail, beside) its button, kept inside the tool
  function hang(el, b, beside) {
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    el.style.right = ""; el.style.left = (beside ? r.right - rr.left + 6 : r.left - rr.left) + "px"; el.style.top = (beside ? r.top - rr.top : r.bottom - rr.top + 6) + "px";
    el.hidden = false;
    const over = el.getBoundingClientRect().right - rr.right + 8; if (over > 0) el.style.left = Math.max(4, parseFloat(el.style.left) - over) + "px";
    const low = el.getBoundingClientRect().bottom - rr.bottom + 8; if (low > 0) el.style.top = Math.max(4, parseFloat(el.style.top) - low) + "px";
    el.hidden = true;
  }
  const menuEl = (cls, label, spec) => { const m = document.createElement("div"); m.className = "c3-menu c3-pmenu " + cls; m.hidden = true; m.setAttribute("role", "menu"); m.setAttribute("aria-label", label); if (spec) m.dataset.tAria = spec; root.appendChild(m); return m; };
  // the arrows walk through a menu's items; Home and End go to its ends
  const walkMenu = (m) => m.addEventListener("keydown", (e) => {
    const l = [...m.querySelectorAll("button:not(:disabled), a[href]")].filter(x => x.offsetParent), i = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) l[(i + d + l.length) % l.length]?.focus(); else if (e.key === "Home") l[0]?.focus(); else if (e.key === "End") l.at(-1)?.focus(); else return;
    e.preventDefault(); e.stopPropagation();
  });
  const actKeyLabel = (k) => { const x = keymap[k]; return x ? keyName(x) : ""; };
  // the drawing tools, out of the rail's way until asked for: each with its name and its key
  const drawMenu = menuEl("c3-drawmenu", s.draw_more, "draw_more"), drawPop = popup(drawMenu, "draw"); walkMenu(drawMenu);
  function toggleDraw(b) {
    if (!drawMenu.hidden) { drawPop.close(true); return; }
    const on = ed.tool === "place" && ed.placing ? ed.placing.type : ed.tool;
    drawMenu.innerHTML = DRAW_MORE.filter(allowed).map(k => `<button type="button" role="menuitem" data-act="${k}" class="${on === k ? "on" : ""}">${icon(k)}<span>${esc(tips[k][0].replace(/ \(.*\)$/, ""))}</span>${actKeyLabel(k) ? `<kbd>${esc(actKeyLabel(k))}</kbd>` : ""}</button>`).join("");
    hang(drawMenu, b, true); drawPop.open(b);
  }
  // the project's file: one menu next to its name, in place of four icons without words
  const fileMenu = menuEl("c3-filemenu", s.file_menu, "file_menu"), filePop = popup(fileMenu, "filemenu"); walkMenu(fileMenu);
  function toggleFile(b) {
    if (!fileMenu.hidden) { filePop.close(true); return; }
    const it = (attr, ic, label, more = "") => `<button type="button" role="menuitem" ${attr}>${icon(ic)}<span>${esc(label)}</span>${more}</button>`;
    fileMenu.innerHTML = it('data-act="new"', "new", s.fm_new) + it('data-act="open_json"', "open_json", s.fm_open, `<kbd>${mac ? "⌘O" : "Ctrl+O"}</kbd>`) + it('data-act="save_json"', "save_json", s.fm_save, `<kbd>${mac ? "⌘S" : "Ctrl+S"}</kbd>`) + it('data-act="share"', "share", s.fm_share)
      + `<hr>` + it('data-act="import"', "import", s.fm_import) + it('data-act="style"', "style", s.fm_style) + (dock.has("project") ? it("data-openmine", "save_json", s.fm_mine) : "");
    hang(fileMenu, b); filePop.open(b);
  }
  fileMenu.addEventListener("click", (e) => { if (e.target.closest("button")) filePop.close(); }, true);
  // a file downloaded is said, with its name (the save state beside the project's name is the browser's own)
  function saveToFile() { if (!ctx.project?.saveFile) return; ctx.project.saveFile(); toast(s.downloaded.replace("{f}", () => fileBase() + ".json")); }
  // help: the shortcut sheet, the command search, the example, the lessons
  const helpMenu = menuEl("c3-helpmenu", s.help, "help"), helpPop = popup(helpMenu, "helpmenu"); walkMenu(helpMenu);
  function toggleHelp(b) {
    if (!helpMenu.hidden) { helpPop.close(true); return; }
    helpMenu.innerHTML = `<button type="button" role="menuitem" data-help="keys">${icon("help")}<span>${esc(s.help_keys)}</span><kbd>?</kbd></button>
      <button type="button" role="menuitem" data-help="search">${icon("search")}<span>${esc(s.help_search)}</span><kbd>${esc(cmdK)}</kbd></button>
      <button type="button" role="menuitem" data-help="example">${icon("roof")}<span>${esc(s.help_example)}</span></button>${ctx.tour ? `
      <button type="button" role="menuitem" data-help="tour">${ctx.tour.icon || icon("help")}<span>${esc(ctx.tour.label())}</span></button>` : ""}<hr>
      <a role="menuitem" href="${LEARN[ui] || LEARN.tr}" target="_blank" rel="noopener" data-help="lessons">${icon("sheet")}<span>${esc(s.help_learn)}</span></a>${devHost() ? `
      <a role="menuitem" href="/__tests/dersler.html" target="_blank" rel="noopener" data-help="lessons1">${icon("sheet")}<span>${esc(s.help_lessons)}</span></a>
      <a role="menuitem" href="/__tests/mimari.html" target="_blank" rel="noopener" data-help="lessons2">${icon("wall")}<span>${esc(s.help_lessons2)}</span></a>` : ""}
      <small class="c3-muted">${esc(s.help_note)}</small><hr>
      <a role="menuitem" href="/licenses/" target="_blank" rel="noopener" data-help="licences">${icon("component")}<span>${esc(s.help_licences)}</span></a>`;
    hang(helpMenu, b); helpMenu.style.left = ""; { const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect(); helpMenu.style.right = Math.max(4, rr.right - r.right) + "px"; }
    helpPop.open(b);
  }
  helpMenu.addEventListener("click", (e) => {
    const k = e.target.closest("[data-help]")?.dataset.help; if (!k) return;
    helpPop.close();
    if (k === "keys") ctx.palette?.sheet(); else if (k === "search") ctx.palette?.open(); else if (k === "example") openExample(EXAMPLES[0].file);
    else if (k === "tour") ctx.tour?.start();   // (tour.js)
  });
  // the steps folded into one menu (under 1100 px), each with its number and its badge
  const stepsMenu = menuEl("c3-stepmenu", s.steps_label, "steps_label"), stepsPop = popup(stepsMenu, "stepsmenu"); walkMenu(stepsMenu);
  function toggleStepsMenu(b) {
    if (!stepsMenu.hidden) { stepsPop.close(true); return; }
    stepsMenu.innerHTML = dock.steps().map(x => `<button type="button" role="menuitem" data-dockgo="${esc(x.id)}" class="${x.open ? "on" : ""}"><i class="c3-stepno">${x.n}</i><span><b>${esc(x.title)}</b><small>${esc(x.tip)}</small></span>${x.badge ? `<i class="c3-badge" data-tone="${esc(x.tone)}">${esc(x.badge)}</i>` : ""}</button>`).join("");
    hang(stepsMenu, b); stepsPop.open(b);
  }
  stepsMenu.addEventListener("click", (e) => { if (e.target.closest("[data-dockgo]")) stepsPop.close(); }, true);
  // the folded button shows the worst badge of the steps it holds
  function stepsBadge() {
    const i = $(".c3-stepsbtn .c3-badge"); if (!i) return;
    const l = dock.steps(), w = l.find(x => x.tone === "bad") || l.find(x => x.tone === "warn");
    i.hidden = !w; if (w) { i.textContent = w.badge; i.dataset.tone = w.tone; }
  }
  dock.onSteps(stepsBadge);

  // ---------- the selection bar: what can be done with what is selected, over the view, only while it is ----------
  const selBar = $(".c3-selbar");
  const objsOf = () => [...new Set(ed.selection.map(x => x.id))].map(id => ed.scene.objects.find(o => o.id === id)).filter(Boolean);
  function drawSelBar() {
    if (!selBar) return;
    const objs = ed.mode === "object" ? objsOf() : [], acts = SELBAR.filter(allowed);
    const on = shell() && objs.length > 0 && !ed.drawing && !objs.every(o => o.kind === "storey") && ["select", "move", "rotate", "scale"].includes(ed.tool) && acts.length > 0;
    selBar.hidden = !on; root.classList.toggle("c3-selbaron", on);
    if (!on) return;
    const one = objs.length === 1 ? objs[0] : null, group = one && one.kind === "assembly";
    selBar.querySelector(".c3-selname").innerHTML = selChip.innerHTML;
    // (twins and a group want two things or more: with one, the button says so when pressed)
    const list = acts.filter(k => k === "assembly" ? !group : k === "breakapart" ? group : true);
    const html = list.map(k => (k === "delete" ? toStoreyBtn() : "") + `<button type="button" class="c3-sbtn${k === "delete" ? " c3-sbdel" : ""}" data-act="${k}" data-tip="${k}" aria-label="${esc(tips[k][0])}">${icon(k)}<span>${esc(tips[k][0].replace(/ \(.*\)$/, ""))}</span></button>`).join("") + (list.includes("delete") ? "" : toStoreyBtn());
    const box = selBar.querySelector(".c3-selbtns"); if (box.innerHTML !== html) box.innerHTML = html;
  }
  // "Başka kata ▾": into another storey, copied or moved (the editor's copyToStorey; not there yet: said so)
  const toStoreyBtn = () => (storeysAll().length > 1 ? `<button type="button" class="c3-sbtn" data-act="tostorey" aria-haspopup="menu" aria-expanded="false" data-tipraw="${esc(ed.copyToStorey ? s.sb_other_tip : s.sb_soon)}"${ed.copyToStorey ? "" : " disabled"}>${icon("storey_to")}<span>${esc(s.sb_other)} ▾</span></button>` : "");
  const storeysAll = () => ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
  const toMenu = menuEl("c3-tomenu", s.sb_other, "sb_other"), toPop = popup(toMenu, "tostorey"); walkMenu(toMenu);
  function toggleToStorey(b) {
    if (!toMenu.hidden) { toPop.close(true); return; }
    const here = new Set(objsOf().map(o => (SC.storeyOf(ed.scene, o) || {}).id)), list = storeysAll().reverse().filter(st => !(here.size === 1 && here.has(st.id)));
    toMenu.innerHTML = list.length ? list.map(st => `<div class="c3-torow"><span><b>${esc(st.name)}</b> <small>${esc(kotText(st.elevation || 0))}</small></span><button type="button" role="menuitem" class="c3-mini" data-ts="copy" data-id="${esc(st.id)}">${esc(s.sb_copy)}</button><button type="button" role="menuitem" class="c3-mini" data-ts="move" data-id="${esc(st.id)}">${esc(s.sb_move)}</button></div>`).join("") : `<p class="c3-muted">${esc(s.sb_none)}</p>`;
    hang(toMenu, b); toPop.open(b);
  }
  toMenu.addEventListener("click", (e) => {
    const x = e.target.closest("[data-ts]"); if (!x || !ed.copyToStorey) return;
    toPop.close(true);
    const st = ed.scene.objects.find(o => o.id === x.dataset.id), move = x.dataset.ts === "move", r = ed.copyToStorey(objsOf().map(o => o.id), x.dataset.id, { move });
    if (!r || typeof r === "string" || r.err) { const k = typeof r === "string" ? r : r?.err; toast(s[k] || k || s.sb_soon, true); return; }
    toast((move ? s.sb_moved : s.sb_copied).replace("{s}", () => st ? st.name : "").replace("{n}", r.n ?? ""));
  });

  // ---------- the storey switch: in a plan, one chip a storey; a click goes into it, the plan follows ----------
  const chipsEl = $(".c3-stchips");
  // the storey a plan shows: the one the reader is in, else the one its cut runs through
  function storeyShown() {
    const here = ed.inside && ed.scene.objects.find(o => o.id === ed.inside), st = here ? (here.kind === "storey" ? here : SC.storeyOf(ed.scene, here)) : null;
    if (st) return st;
    const i = ed.sectionInfo(), z = i && i.plan ? ed.section?.p?.[2] : null;
    return z == null ? null : storeysAll().find(x => z >= (x.elevation || 0) - 1 && z < (x.elevation || 0) + (x.height || 300)) || null;
  }
  function drawChips() {
    if (!chipsEl) return;
    const i = ed.sectionInfo(), sts = storeysAll(), on = shell() && !!(i && i.plan) && sts.length > 0;
    chipsEl.hidden = !on; if (!on) { fitChips(); return; }
    const cur = storeyShown(), html = sts.map(st => `<button type="button" data-storey="${esc(st.id)}" aria-pressed="${cur && cur.id === st.id}" data-tipraw="${esc(st.name + " · " + kotText(st.elevation || 0) + " · " + s.sum_enter)}">${esc(st.name)}</button>`).join("");
    if (chipsEl.innerHTML !== html) chipsEl.innerHTML = html;
    fitChips();
  }
  // the view bar never hides what it holds. Where it does not fit on one line, step by step: the storey chips go to a
  // row of their own under it (beside nothing, so no chip of views.js can wipe them), then Göster / Görünümler / Yapım
  // süreci keep only their icons, then the bar wraps onto a second tidy line. Labels stay whenever there is room
  const viewsEl = $(".c3-views"), chipsNext = chipsEl?.nextElementSibling || null, stRow = $(".c3-storeyrow");
  function fitChips() {
    const top = $(".c3-vtop"); if (opts.embed || !viewsEl || !top || !top.clientWidth) return;
    viewsEl.classList.remove("c3-vwtight", "c3-vwwrap");
    if (chipsEl && chipsEl.parentElement !== viewsEl) { viewsEl.insertBefore(chipsEl, chipsNext && chipsNext.parentElement === viewsEl ? chipsNext : null); chipsEl.classList.remove("c3-stchips-row"); }
    if (stRow) stRow.hidden = true;
    const over = () => viewsEl.scrollWidth + viewsEl.offsetWidth - viewsEl.clientWidth > top.clientWidth + 1;
    if (!over()) return;
    if (chipsEl && stRow && !chipsEl.hidden) { stRow.append(chipsEl); chipsEl.classList.add("c3-stchips-row"); stRow.hidden = false; if (!over()) return; }
    viewsEl.classList.add("c3-vwtight"); if (!over()) return;
    viewsEl.classList.add("c3-vwwrap");
  }
  if (viewsEl && window.ResizeObserver) new ResizeObserver(() => fitChips()).observe(view);
  // into a storey, and its plan fitted in the view (what stands in it, not the whole site)
  // (a storey gone into from a plan's chips is the plan's: leaving Plan for a 3D view leaves it again, the whole
  // building back. One gone into from the tree or by a double click stays)
  let planIn = "";
  function goStorey(id) {
    const st = ed.scene.objects.find(o => o.id === id && o.kind === "storey"); if (!st) return;
    ed.enter(id); planIn = ed.sectionInfo()?.plan ? id : "";
    const kinds = classify(ed.scene), ids = SC.descendants(ed.scene, id).filter(o => o.mesh?.v?.length && !kinds.get(o.id)?.part && !ed.isHidden(o)).map(o => o.id);
    if (ids.length && ed.sectionInfo()?.plan) { ed.select(ids); ed.frameNext(); ed.select([]); }
  }
  ed.on("inside", (id) => { if (id !== planIn) planIn = ""; });
  ed.on("view", (v) => { if (planIn && v !== "plan" && ed.inside === planIn && !ed.sectionInfo()?.plan) { planIn = ""; ed.enter(""); } });
  chipsEl?.addEventListener("click", (e) => { const b = e.target.closest("[data-storey]"); if (b) { goStorey(b.dataset.storey); ed.canvas.focus({ preventScroll: true }); } });

  // ---------- a roof made: said as made, and what is missing under it as a notice with its remedy ----------
  function roofNow() {
    const err = ed.roofSelection();
    if (err === "need_roof") { toast(s[err], { tone: "warn" }); return; }
    if (err && !/^roof_/.test(err)) { toast(s[err] || err, true); return; }
    if (err === "roof_no_frame" || err === "roof_open_frame") {
      const ids = ed.selection.map(x => x.id);
      toast(s.roof_nobase, { tone: "warn", action: ed.slabUnder ? { label: s.roof_slab_do, run: () => { const r = ed.slabUnder(ids); if (r && (r.err || typeof r === "string")) toast(s[r.err || r] || r.err || r, true); else toast(s.roof_slab_done, { tone: "ok" }); } }
        : dock.has("audit") && !isLesson() ? { label: s.go_audit, run: () => dock.open("audit") } : null });
      return;
    }
    if (err) { toast(s[err] || err, { tone: "warn" }); return; }
    // (in a plan the roof stands above the cut: one click shows it)
    toast(s.roof_made, ed.sectionInfo()?.plan ? { tone: "ok", action: { label: s.roof_see, run: () => ed.setView("persp") } } : false);
  }

  // the structure first: the steps of a frame as it is built, each a button; and for walls drawn first,
  // a frame suggested under them
  const stMenu = document.createElement("div");
  stMenu.className = "c3-menu c3-stmenu"; stMenu.hidden = true; root.appendChild(stMenu);
  const stPop = popup(stMenu, "structure");
  // a building phase's name, numbered: storey by storey (the editor's list)
  function phaseLabel(n) {
    const p = ed.phaseList()[n - 1]; if (!p) return "";
    const key = p.k === "frame" && p.roof ? "ph_frame_roof" : "ph_" + p.k;
    return n + ". " + (s[key] || "").replace("{s}", p.st || "");
  }
  // Its content, for the popover (a lesson, a frame) and for the docked panel. The docked one is a checklist: a row a
  // phase with what is there already, its buttons and a ✓ when there is something; each "why" folded under "Neden?".
  // The building's film is not here: it has its own button on the view bar ("Yapım süreci")
  const why = (text) => `<details class="c3-why"><summary>${esc(s.why)}</summary><p class="c3-muted">${esc(text)}</p></details>`;
  const stDockHtml = () => {
    const b2 = (k, l, tip) => `<button type="button" class="c3-mini" data-st="${k}"${tip ? ` data-tipraw="${esc(tip)}"` : ""}>${esc(l)}</button>`;
    const row = (n, k, btns, note = s["st_" + k + "_note"]) => `<li class="c3-strow"><div class="c3-strh"><i class="c3-stno">${n}</i><b>${esc(s["st_" + k])}</b><i class="c3-stok" data-st-ok="${k}" title="${esc(s.st_done_mark)}" hidden>✓</i></div><small class="c3-muted" data-st-state="${k}"></small><div class="c3-btns">${btns}</div>${why(note)}</li>`;
    return `<p class="c3-muted">${esc(s.st_short)}</p>${why(s.st_intro)}<p class="c3-muted" data-st-where></p><ol class="c3-steps c3-stlist">
      ${row(1, "grid", b2("tool:axis", tips.axis[0]) + b2("tool:column", tips.column[0]))}
      ${row(2, "found", b2("found:pad", s.found_pad, s.found_pad_tip) + b2("found:strip", s.found_strip, s.found_strip_tip) + b2("found:raft", s.found_raft, s.found_raft_tip) + b2("bars", s.st_bars_show, s.st_bars_tip) + b2("ground", s.st_ground_do, s.st_ground_tip))}
      ${row(3, "beams", b2("beams", s.st_beams_do))}
      ${row(4, "slab", b2("slab", s.st_slab_do) + b2("stair", s.st_stair_do, s.st_stair_tip))}
      ${row(5, "walls", b2("walls", s.st_walls_do) + b2("lintels", s.st_lintels_do, s.st_lintels_tip))}
      ${row(6, "layers", b2("layers", s.st_layers_do, s.st_layers_tip))}
      </ol><ul class="c3-steps c3-stlist c3-stmore"><li class="c3-strow"><div class="c3-strh"><b>${esc(s.st_suggest)}</b></div><div class="c3-btns">${b2("suggest", s.st_suggest_do)}</div>${why(s.st_suggest_note)}</li>
      <li class="c3-strow" data-slot="check"><div class="c3-strh"><b>${esc(s.chk_title)}</b></div><div class="c3-btns">${b2("check", s.chk_do)}</div>${why(s.chk_note)}<div class="c3-chk"></div></li></ul>`;
  };
  const stHtml = (docked) => {
    const step = (n, k, btns) => `<li><b>${n}. ${esc(s["st_" + k])}${docked ? ` <small data-st-state="${k}"></small>` : ""}</b><span class="c3-muted">${esc(s["st_" + k + "_note"])}</span><div class="c3-btns">${btns}</div></li>`;
    const b2 = (k, l, tip) => `<button type="button" class="c3-mini" data-st="${k}"${tip ? ` data-tipraw="${esc(tip)}"` : ""}>${esc(l)}</button>`;
    return `${docked ? "" : `<b>${esc(s.st_title)}</b>`}<p class="c3-muted">${esc(s.st_intro)}</p>${docked ? `<p class="c3-muted" data-st-where></p>` : ""}<ol class="c3-steps">
      ${step(1, "grid", b2("tool:axis", tips.axis[0]) + b2("tool:column", tips.column[0]))}
      ${step(2, "found", b2("found:pad", s.found_pad, s.found_pad_tip) + b2("found:strip", s.found_strip, s.found_strip_tip) + b2("found:raft", s.found_raft, s.found_raft_tip) + b2("bars", s.st_bars_show, s.st_bars_tip) + b2("ground", s.st_ground_do, s.st_ground_tip))}
      ${step(3, "beams", b2("beams", s.st_beams_do))}
      ${step(4, "slab", b2("slab", s.st_slab_do) + b2("stair", s.st_stair_do, s.st_stair_tip))}
      ${step(5, "walls", b2("walls", s.st_walls_do) + b2("lintels", s.st_lintels_do, s.st_lintels_tip))}
      ${step(6, "layers", b2("layers", s.st_layers_do, s.st_layers_tip))}
      </ol><hr><b>${esc(s.ph_title)}</b><p class="c3-muted">${esc(s.ph_note)}</p>
      <label class="c3-phase"><input type="range" min="1" max="${ed.phaseList().length}" step="1" value="${Math.min(ed.phase, ed.phaseList().length)}" data-st-phase><span>${esc(phaseLabel(Math.min(ed.phase, ed.phaseList().length)))}</span></label>
      ${b2("watch", s.tl_watch, s.tl_watch_tip)}${b2("video", s.tl_video_do, s.tl_video_tip)}
      <hr><b>${esc(s.st_suggest)}</b><p class="c3-muted">${esc(s.st_suggest_note)}</p>${b2("suggest", s.st_suggest_do)}
      <hr><div data-slot="check"><b>${esc(s.chk_title)}</b><p class="c3-muted">${esc(s.chk_note)}</p>${b2("check", s.chk_do)}<div class="c3-chk"></div></div>`;
  };
  function toggleStructure(b) {
    if (!stMenu.hidden) { stPop.close(true); return; }
    stMenu.innerHTML = stHtml(false);
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    stMenu.style.left = (r.right - rr.left + 8) + "px"; stMenu.style.top = "8px";
    stPop.open(b);
    // beside the button, as low as it fits
    stMenu.style.top = Math.max(8, Math.min(r.top - rr.top, rr.height - stMenu.offsetHeight - 8)) + "px";
  }
  // the docked panel (never in a frame): it stays open, and each step says how much of it is there, in the storey
  // the reader is in or in the whole building
  let stDock = null, stTimer = 0;
  if (!opts.embed) dock.add({ id: "frame", order: 30, title: tips.structure[0], tip: tips.structure[1],
    mount(el) { stDock = document.createElement("div"); stDock.className = "c3-stdock"; el.append(stDock); stDock.innerHTML = stDockHtml(); stListen(stDock); },
    onOpen: () => stState() });
  function stState() {
    if (!stDock || dock.current !== "frame") return;
    const st = storeyIn(), kinds = classify(ed.scene), n = {}, named = (o, k) => [S.tr, S.en].some(w => o.name.startsWith(w[k])), add = (k) => { n[k] = (n[k] || 0) + 1; };
    // a storey's slab is the one on its own beams, though it is the floor of the storey over it
    const top = st ? (st.elevation || 0) + (st.height || 300) : 0, over = (o) => !!o.mesh.v.length && Math.abs(M.bounds(SC.worldPoints(o)).hi[2] - top) < 2;
    for (const o of ed.scene.objects) {
      const c = kinds.get(o.id);
      if (st && o.kind === "slab" && !c.part && !c.temporary) { if (over(o)) add("slab"); continue; }
      if (c.part || c.temporary || c.cat === "site" || o.part === "landing" || o.part === "well" || (st && c.storeyId !== st.id && !(o.kind === "layer" && !c.storeyId))) continue;
      add(o.kind);
      if (o.kind === "foundation") add(o.recipe?.type === "beam" ? "tie" : named(o, "found_strip") ? "strip" : named(o, "found_raft") ? "raft" : "pad");
    }
    const say = (list) => list.filter(([k]) => n[k]).map(([k, w]) => n[k] + " " + w).join(" · ");
    const text = { grid: say([["column", s.sn_columns]]), found: say([["pad", s.sn_pad], ["strip", s.sn_strip], ["raft", s.sn_raft], ["tie", s.sn_tie]]), beams: say([["beam", s.sn_beams]]),
      slab: say([["slab", s.sn_slabs], ["stairs", s.sn_stairs]]), walls: say([["wall", s.sn_walls], ["lintel", s.sn_lintels]]), layers: say([["layer", s.sn_layers]]) };
    { const ax = (ed.scene.guides || []).filter(g => g.name).length; if (ax) text.grid = ax + " " + s.sn_axes + (text.grid ? " · " + text.grid : ""); }
    stDock.querySelectorAll("[data-st-state]").forEach(el => { const v = text[el.dataset.stState]; el.textContent = v || s.sn_none; el.classList.toggle("c3-good", !!v); const ok = stDock.querySelector(`[data-st-ok="${el.dataset.stState}"]`); if (ok) ok.hidden = !v; });
    // (beams, slabs, walls go into the storey the reader is in: with none entered, the way into each is here)
    const sts = st ? [] : ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    stDock.querySelector("[data-st-where]").innerHTML = st ? esc(s.sn_in.replace("{s}", () => st.name)) : esc(s.sn_all) + (sts.length ? ` ${esc(s.sn_enter)}<span class="c3-btns">${sts.map(o => `<button type="button" class="c3-mini" data-st="enter:${esc(o.id)}">${esc(o.name)}</button>`).join("")}</span>` : "");
    stPhase();
  }
  function stPhase() {
    const N = ed.phaseList().length, at = Math.min(ed.phase, N);
    for (const sl of [stDock, stMenu].map(x => x?.querySelector("[data-st-phase]"))) if (sl) { sl.max = String(N); if (document.activeElement !== sl) sl.value = String(at); sl.nextElementSibling.textContent = phaseLabel(at); }
  }
  const stSoon = () => { if (dock.current !== "frame") return; clearTimeout(stTimer); stTimer = setTimeout(stState, 60); };
  for (const k of ["change", "inside", "load"]) ed.on(k, stSoon);
  ed.on("phase", stPhase);
  function stListen(box) { box.addEventListener("input", onStInput); box.addEventListener("click", onStClick); }
  function onStInput(e) { if (e.target.matches("[data-st-phase]")) { ed.setPhase(Number(e.target.value)); e.target.nextElementSibling.textContent = phaseLabel(Number(e.target.value)); } }
  stListen(stMenu);
  // ---------- the building's timeline: its phases played one after another, like a film ----------
  // A bar over the view: play / pause, a phase back and on, the phases as a track (each a dot that goes
  // to it), the speed, the camera's slow turn on or off, and the phase's caption. It plays from the dug
  // pit to the finished building, the camera turning slowly round it; touching the view pauses it.
  const tl = document.createElement("div");
  tl.className = "c3-timeline"; tl.hidden = true; tl.setAttribute("role", "toolbar"); tl.setAttribute("aria-label", s.tl_label); tl.dataset.tAria = "tl_label";
  view.appendChild(tl);
  const svgI = (d) => `<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
  const IC = { play: svgI("M4 2.5v11l9-5.5z"), pause: svgI("M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z"), prev: svgI("M3 2.5h2v11H3zM14 2.5v11L6 8z"), next: svgI("M11 2.5h2v11h-2zM2 2.5v11L10 8z"), orbit: `<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><ellipse cx="8" cy="9" rx="6.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 3.5h6v5H5z" fill="currentColor"/><path d="M12.2 5.4l2.6 2.4-3.4.9z" fill="currentColor"/></svg>`, close: svgI("M3.4 2 2 3.4 6.6 8 2 12.6 3.4 14 8 9.4l4.6 4.6 1.4-1.4L9.4 8 14 3.4 12.6 2 8 6.6z"), video: svgI("M1.5 4h9v8h-9zM11.5 6.8l3-2v6.4l-3-2z") };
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
      <button type="button" class="c3-tl-btn c3-tl-video" data-tl="video" aria-label="${esc(s.tl_video)}" data-tipraw="${esc(s.tl_video_tip)}">${IC.video}<span>${esc(s.tl_video)}</span></button>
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
    stPhase();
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
  // Its keys: Space plays and pauses, the arrows go a phase back or on, Escape ends it. The keys that change the
  // model rest meanwhile, undo too (it once took the building away under the film); the views' keys go on.
  // -> true when the key ends here
  function filmKey(e, inField) {
    if (tl.hidden || (inField && !tl.contains(e.target))) return false;
    const mod = e.ctrlKey || e.metaKey, k = e.key;
    if (k === "Escape") { tlClose(); e.preventDefault(); return true; }
    if (inField && !(k === " " && e.target.matches("[data-tl-range]"))) return true;
    if (mod) { if (!"zydxvgj".includes(k.toLowerCase())) return false; e.preventDefault(); return true; }
    if (onButton(e)) return true;
    if (k === " ") { tlPlay(!tlPlaying); e.preventDefault(); return true; }
    if (k === "ArrowLeft" || k === "ArrowRight") { tlPlay(false); tlSet(tlAt() + (k === "ArrowRight" ? 1 : -1)); e.preventDefault(); return true; }
    const a = actOf(e);
    return !(a && (a.startsWith("view_") || a === "frame"));
  }
  // another project, or another number of storeys (an undo): the film ends, or its track is laid again
  ed.on("load", () => { if (!tl.hidden) tlClose(); });
  ed.on("change", () => { if (tl.hidden || tl.querySelectorAll("[data-tl-go]").length === tlCount()) return; const n = tlAt(); tlPlay(false); tlBuild(); tlSet(n); });
  // the section bar and the messages stand over the film's bar, however high it is
  if (window.ResizeObserver) new ResizeObserver(() => view.style.setProperty("--film", tl.hidden ? "0px" : tl.offsetHeight + 10 + "px")).observe(tl);
  // (nothing selected while it plays: a chosen roof drawn in orange would stand there from the first phase)
  function tlOpen() { ed.select([]); tlBuild(); tl.hidden = false; ed.setSiteGhost(true); ed.frameForFilm(); tlSet(1); tlPlay(true); tl.querySelector(".c3-tl-play").focus({ preventScroll: true }); hideTip(); }
  function tlClose() { const had = tl.contains(document.activeElement); tlPlay(false); tl.hidden = true; ed.setSiteGhost(false); ed.setPhase(99); if (had) stPop.back(); }
  tl.addEventListener("click", (e) => {
    const go = e.target.closest("[data-tl-go]"); if (go) { tlPlay(false); tlSet(Number(go.dataset.tlGo)); return; }
    const b = e.target.closest("[data-tl]"); if (!b) return;
    const k = b.dataset.tl;
    if (k === "play") tlPlay(!tlPlaying);
    else if (k === "prev") { tlPlay(false); tlSet(tlAt() - 1); }
    else if (k === "next") { tlPlay(false); tlSet(tlAt() + 1); }
    else if (k === "orbit") { tlOrbit = !tlOrbit; b.setAttribute("aria-pressed", String(tlOrbit)); }
    else if (k === "close") tlClose();
    else if (k === "video") openFilm(b);
  });
  // the phases as a video file, made in the page frame by frame (film.js, loaded when first asked for)
  async function openFilm(from) {
    if (!tl.hidden) tlPlay(false);
    try { (await import("./film.js")).open(ctx, from); } catch (e) { console.error(e); toast(s.tl_video_fail, true); }
  }
  tl.addEventListener("input", (e) => {
    if (e.target.matches("[data-tl-range]")) { tlPlay(false); tlSet(Number(e.target.value)); }
    if (e.target.matches("[data-tl-speed]")) { tlSpeed = Number(e.target.value) || 1; if (tlPlaying) tlPlay(true); }
  });
  // (a touch on the view itself, to look round: the film pauses)
  view.addEventListener("pointerdown", (e) => { if (tlPlaying && !tl.contains(e.target)) tlPlay(false); });
  function onStClick(e) { const x = e.target.closest("[data-st]"); if (x) runStep(x.dataset.st, e.currentTarget); }
  // a step of the frame, from the menu, the docked panel or the command search
  function runStep(k, from = stDock || stMenu) {
    if (k === "watch") { stPop.close(); freeView(); tlOpen(); return; } // (on a phone the panel would hide the bar and half the film)
    if (k === "video") { const b = from?.querySelector?.('[data-st="video"]'); stPop.close(); openFilm(b && b.offsetParent ? b : null); return; }
    if (k.startsWith("enter:")) { ed.enter(k.slice(6)); stDock?.closest(".c3-dock").querySelector("h2")?.focus({ preventScroll: true }); return; }
    if (k.startsWith("tool:")) { ed.setTool(k.slice(5)); stPop.close(); ed.canvas.focus({ preventScroll: true }); return; }
    if (k === "check" && !isLesson() && dock.has("audit")) { stPop.close(); dock.open("audit"); return; }
    if (k === "check") {
      if (dock.has("audit") && !isLesson()) { dock.open("audit"); return; }
      const list = ed.checkStructure(), box = from.querySelector(".c3-chk"); if (!box) return;
      box.innerHTML = list.length ? `<ul>${list.map(w => `<li class="c3-bad">${esc(s[w.key] || w.key)}${w.names.length ? ` <small>(${esc(w.names.slice(0, 6).join(", "))}${w.names.length > 6 ? ", ..." : ""})</small>` : ""}</li>`).join("")}</ul>` : `<p class="c3-good">${esc(s.chk_ok)}</p>`;
      return;
    }
    if (k === "bars") { const t2 = ed.toggleColumnsForBars(); if (t2.err) toast(s[t2.err], true); else toast(t2.hidden ? s.st_bars_shown : s.st_bars_hidden); return; }
    if (k === "layers") { renewCoats(); return; }
    const r = k === "stair" ? ed.stairSupports() : k === "lintels" ? ed.placeLintels() : k === "ground" ? ed.framedGround() : k === "beams" ? ed.placeBeams() : k === "slab" ? ed.slabOnBeams() : k === "walls" ? ed.infillWalls() : k === "suggest" ? ed.suggestStructure() : k.startsWith("found:") ? ed.foundations(k.slice(6)) : null;
    if (!r) return;
    // (nothing there because no storey is entered, not because nothing was placed)
    if (r.err) { toast(!ed.inside && !opts.embed && /^st_need/.test(r.err) && ed.scene.objects.some(o => o.kind === "storey") ? s.sn_first : s[r.err] || r.err, true); return; }
    // the stairs and the slabs as they now are: the rooms over a stair well leave the well out
    if (k === "stair" || k === "slab") ed.fitRooms().catch(() => { });
    if (k === "slab" && r.storey) { toast(s.st_slab_done.replace("{s}", () => r.storey)); return; }
    if (r.bare) { toast(s.st_ground_bare.replace("{n}", r.made), true); return; }
    toast(r.replaced ? s.st_found_new : k === "suggest" ? s.st_suggested.replace("{c}", r.columns).replace("{b}", r.beams) : !r.made ? (k === "lintels" ? s.st_no_lintels : s.st_none) : s.st_done.replace("{n}", r.made));
  }
  // style guides: how a plan and a building are made in one approach (modern, brutalist, gothic,
  // Ottoman classical...), with the steps in this tool and what a teacher checks; downloaded as a PDF
  const styleBox = document.createElement("div");
  styleBox.className = "c3-stylebox"; styleBox.hidden = true; styleBox.setAttribute("role", "dialog"); styleBox.setAttribute("aria-label", s.sg_title); styleBox.dataset.tAria = "sg_title"; root.appendChild(styleBox);
  const stylePop = popup(styleBox, "style");
  let STYLES = [], styleId = localStore("style");
  const SEC = ["principles", "plan", "structure", "massing", "facade", "materials", "roof", "numbers", "in_tool", "checks", "avoid"];
  function styleHtml(st) {
    const L = st[ui] || st.tr, list = (k) => (L[k] && L[k].length ? `<h3>${esc(s["sg_" + k])}</h3>${k === "in_tool" ? "<ol>" : "<ul>"}${L[k].map(x => `<li>${esc(x)}</li>`).join("")}${k === "in_tool" ? "</ol>" : "</ul>"}` : "");
    return `<h2>${esc(L.name)}</h2><p class="c3-sgmeta">${esc(st.period || "")}${st.examples && st.examples.length ? " · " + esc(s.sg_examples) + ": " + esc(st.examples.join(", ")) : ""}</p><p>${esc(L.summary || "")}</p>${SEC.map(list).join("")}`;
  }
  async function toggleStyle(b) {
    if (!styleBox.hidden) { stylePop.close(true); return; }
    // the guides load the first time they are opened (they are long)
    if (!STYLES.length) { try { STYLES = (await import("./styles.js")).STYLES; } catch { STYLES = []; } }
    if (!STYLES.length) { toast(s.sg_none, true); return; }
    if (!STYLES.some(x => x.id === styleId)) styleId = STYLES[0].id;
    const st = STYLES.find(x => x.id === styleId);
    styleBox.innerHTML = `<div class="c3-sghead"><b>${esc(s.sg_title)}</b><select data-sg="pick" aria-label="${esc(s.sg_title)}">${STYLES.map(x => `<option value="${x.id}"${x.id === styleId ? " selected" : ""}>${esc((x[ui] || x.tr).name)}</option>`).join("")}</select>
      <button type="button" class="c3-mini" data-sg="pdf">${esc(s.sg_pdf)}</button><button type="button" class="c3-mini" data-sg="close" aria-label="${esc(s.sg_close)}">✕</button></div>
      <p class="c3-muted">${esc(s.sg_intro)}</p><div class="c3-sgbody">${styleHtml(st)}</div>`;
    stylePop.open(b); styleBox.scrollTop = 0;
  }
  styleBox.addEventListener("change", (e) => { if (e.target.dataset.sg === "pick") { styleId = e.target.value; localStore("style", styleId); stylePop.close(); toggleStyle(); } });
  styleBox.addEventListener("click", (e) => {
    const k = e.target.closest("[data-sg]") && e.target.closest("[data-sg]").dataset.sg;
    if (k === "close") stylePop.close(true);
    if (k === "pdf") stylePdf(e.target.closest("[data-sg]"));
  });
  // the guide as a PDF file made here (pdf.js): headings, lists, the same words as in the box
  async function stylePdf(btn) {
    const st = STYLES.find(x => x.id === styleId); if (!st || btn?.disabled) return;
    const L = st[ui] || st.tr, f = safeName(`${fileBase()}-${L.name || st.id}`) + ".pdf", blocks = [{ h: 1, text: L.name }];
    const meta = [st.period || "", st.examples && st.examples.length ? s.sg_examples + ": " + st.examples.join(", ") : ""].filter(Boolean).join(" · ");
    if (meta) blocks.push({ small: meta }); if (L.summary) blocks.push({ p: L.summary });
    for (const k of SEC) if (L[k] && L[k].length) blocks.push({ h: 3, text: s["sg_" + k] }, k === "in_tool" ? { ol: L[k] } : { ul: L[k] });
    blocks.push({ small: s.sg_foot });
    if (btn) btn.disabled = true;
    try {
      const P = await import("./pdf.js"), bytes = await P.docPdf({ title: `${L.name} · ${s.sg_title}`, lang: ui, blocks }, { footer: `${s.sg_title} · 3d.compu.tr` });
      X.download(new Blob([bytes], { type: "application/pdf" }), f); toast(s.exported.replace("{f}", f) + P.lostNote(ui)); reportExport("pdf");
    } catch (err) { console.error(err); toast(s.pdf_failed, true); }
    finally { if (btn) btn.disabled = false; }
  }
  // the hand-in: a plan, the four elevations, the maquette look, a PNG sheet at a scale
  const sheetMenu = document.createElement("div");
  sheetMenu.className = "c3-menu c3-sheetmenu"; sheetMenu.hidden = true; root.appendChild(sheetMenu);
  const sheetPop = popup(sheetMenu, "sheet");
  let sheetScale = 100, sheetPaper = "A3";
  function toggleSheet(b) {
    if (!sheetMenu.hidden) { sheetPop.close(true); return; }
    const views = [["plan", s.v_plan], ["elev_N", s.v_elev_N], ["elev_S", s.v_elev_S], ["elev_E", s.v_elev_E], ["elev_W", s.v_elev_W], ["persp", s.view_persp]];
    sheetMenu.innerHTML = `<b>${esc(s.sheet)}</b>
      <div class="c3-sheetviews">${views.map(([k, l]) => `<button type="button" data-sview="${k}">${esc(l)}</button>`).join("")}</div>
      <label class="c3-check"><input type="checkbox" data-sset="maquette"${ed.maquette ? " checked" : ""}> ${esc(s.maquette)}</label>
      <label>${esc(s.sheet_scale)} <select data-sset="scale">${[50, 100, 200, 500].map(v => `<option value="${v}"${v === sheetScale ? " selected" : ""}>1:${v}</option>`).join("")}</select></label>
      <label>${esc(s.sheet_paper)} <select data-sset="paper">${["A4", "A3", "A2", "A1"].map(v => `<option${v === sheetPaper ? " selected" : ""}>${v}</option>`).join("")}</select></label>
      <button type="button" class="c3-checkbtn" data-sset="png">${esc(s.sheet_png)}</button>
      <button type="button" class="c3-checkbtn" data-sset="svg" data-tipraw="${esc(s.sheet_svg_tip)}">${esc(s.sheet_svg)}</button>
      <button type="button" class="c3-checkbtn" data-sset="pdf" data-tipraw="${esc(s.sheet_pdf_tip)}">${esc(s.sheet_pdf)}</button>
      <p class="c3-muted">${esc(s.sheet_note)}</p>`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    sheetMenu.style.top = (r.bottom - rr.top + 6) + "px"; sheetMenu.style.right = Math.max(8, rr.right - r.right) + "px";
    sheetPop.open(b);
  }
  sheetMenu.addEventListener("click", async (e) => {
    const v = e.target.closest("[data-sview]");
    if (v) { if (v.dataset.sview !== "plan") ed.clearSection(); ed.setView(v.dataset.sview); return; }
    // the plan as a drawing: vector, with walls poché'd, door swings, window marks, room names and
    // areas, dimension chains, grid lines, the level, north and a scale bar
    const vec = e.target.closest('[data-sset="svg"], [data-sset="pdf"]');
    if (vec) {
      const svg = planSheet();
      if (!svg) { toast(emptyText(), true); return; }
      if (vec.dataset.sset === "svg") { X.download(new Blob([svg], { type: "image/svg+xml" }), fileBase() + "-plan.svg"); toast(s.exported.replace("{f}", fileBase() + "-plan.svg")); reportExport("svg"); }
      else {
        // one page of the plan's paper, at true size, made here (sheets.js and pdf.js load the first time)
        if (vec.disabled) return; vec.disabled = true;
        try {
          const SH = await import("./sheets.js"), f = fileBase() + "-plan.pdf", t = svg.match(/<title>([^<]*)<\/title>/)?.[1] || "";
          const bytes = await SH.sheetsToPdf([{ svg, paper: sheetPaper, title: t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'), no: "" }], { title: opts.title || t, lang: ui });
          X.download(new Blob([bytes], { type: "application/pdf" }), f); toast(s.exported.replace("{f}", f) + (await import("./pdf.js")).lostNote(ui)); reportExport("pdf");
        } catch (err) { console.error(err); toast(s.pdf_failed, true); }
        finally { vec.disabled = false; }
      }
      return;
    }
    if (e.target.closest('[data-sset="png"]')) {
      const blob = await ed.exportSheet({ paper: sheetPaper, scale: sheetScale, title: opts.title || "" });
      X.download(blob, fileBase() + "-" + (ed.view || "pafta") + ".png");
      toast(s.exported.replace("{f}", fileBase() + ".png")); reportExport("png");
    }
  });
  function planSheet() {
    const sc = ed.scene, here = ed.inside && sc.objects.find(o => o.id === ed.inside);
    const st = here ? (here.kind === "storey" ? here : SC.storeyOf(sc, here)) : sc.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0))[0] || null;
    if (!sc.objects.some(o => !ed.isHidden(o) && o.mesh && (o.mesh.f.length))) return null;
    const hidden = new Set(sc.objects.filter(o => ed.isHidden(o) || o.kind === "underlay" || o.kind === "guide" || o.kind === "foundation" || o.kind === "rebar").map(o => o.id));
    // the rooms' finishes are not modelled yet; a clash (a column in an opening) is told, and drawn circled
    let warn = [];
    const hide = new Set([...hidden, ...sc.objects.filter(o => o.kind === "foundation" || o.kind === "rebar").map(o => o.id)]);
    try {
      const svg = PS.planSVG(sc, { storeyId: st ? st.id : null, scale: sheetScale, paper: sheetPaper, title: opts.title || "", lang: ui, hiddenIds: hide, onWarn: (l) => { warn = (l || []).filter(x => x.type === "clash"); } });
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
  // settings: shortcut letters, theme, language
  const menu = $(".c3-menu"), menuPop = popup(menu, "settings");
  function toggleMenu(b) {
    if (!menu.hidden) { menuPop.close(true); return; }
    const keys = localStore("keys") === "blender" ? "blender" : "default", theme = localStore("theme") || "auto";
    menu.innerHTML = `
      <label data-tip="units">${esc(s.units)} <select data-set="unit">${["m", "cm", "mm"].map(u => `<option value="${u}"${ed.unit === u ? " selected" : ""}>${u}</option>`).join("")}</select></label>
      <label data-tip="nav">${esc(s.nav)} <select data-set="nav"><option value="easy"${ed.nav === "easy" ? " selected" : ""}>${esc(s.nav_easy)}</option><option value="cad"${ed.nav === "cad" ? " selected" : ""}>${esc(s.nav_cad)}</option></select></label>
      <label>${esc(s.keys_label)} <select data-set="keys"><option value="default"${keys === "default" ? " selected" : ""}>${esc(s.keys_default)}</option><option value="blender"${keys === "blender" ? " selected" : ""}>${esc(s.keys_blender)}</option></select></label>
      ${opts.embed ? "" : `<label>${esc(s.theme)} <select data-set="theme">${["auto", "light", "dark"].map(v => `<option value="${v}"${theme === v ? " selected" : ""}>${{ auto: ui === "tr" ? "Sistem" : "System", light: ui === "tr" ? "Açık" : "Light", dark: ui === "tr" ? "Koyu" : "Dark" }[v]}</option>`).join("")}</select></label>
      <label>${esc(s.textsize)} <select data-set="textsize"><option value="normal">${esc(s.ts_normal)}</option><option value="big"${root.classList.contains("c3-big") ? " selected" : ""}>${esc(s.ts_big)}</option></select></label>
      <label>${esc(s.lang)} <select data-set="lang"><option value="tr"${ui === "tr" ? " selected" : ""}>Türkçe</option><option value="en"${ui === "en" ? " selected" : ""}>English</option></select></label>`}`;
    const r = b.getBoundingClientRect(), rr = root.getBoundingClientRect();
    menu.style.top = (r.bottom - rr.top + 6) + "px"; menu.style.right = Math.max(8, rr.right - r.right) + "px";
    menuPop.open(b);
  }
  menu.addEventListener("change", (e) => {
    const k = e.target.dataset.set, v = e.target.value;
    if (k === "unit") { ed.setUnit(v); return; }
    if (k === "nav") { ed.setNav(v); if (!opts.embed) localStore("nav", v); return; }
    localStore(k, v);
    if (k === "keys") { keymap = KEYMAPS[v === "blender" ? "blender" : "default"]; }
    if (k === "theme") opts.onTheme?.(v);
    // (main.js keeps the choice and reloads, or puts the menu back when the reader would rather wait)
    if (k === "lang") opts.onLang?.(v, () => { e.target.value = ui; localStore("lang", ui); });
    if (k === "textsize") { root.classList.toggle("c3-big", v === "big"); ed.resize(); }
  });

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
  // a notice: a word's key; or {kind, ...}: a room whose area went stale after a wall moved (editor.js), said with a
  // button that makes it again
  ed.on("notice", (k) => {
    if (k && typeof k === "object") {
      if (k.kind === "room_stale") {
        const names = (k.rooms || []).map(id => ed.scene.objects.find(o => o.id === id)?.name).filter(Boolean);
        toast(s.room_stale.replace("{n}", () => names.slice(0, 3).join(", ") + (names.length > 3 ? " …" : "")), { tone: "warn", ...(typeof k.fix === "function" ? { action: { label: s.room_update, run: k.fix } } : {}) });
      } else if (k.text) toast(k.text, k);
      return;
    }
    toast(t(k), k === "draw_outside");
  });
  snapBtn.classList.add("on");
  valueIn.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const err = ed.applyValue(valueIn.value);
      if (err) toast(s[err] && err !== "bad" ? s[err] : err === "need_sel" ? s.none_selected : (ui === "tr" ? "Bu değer kullanılamadı." : "That value cannot be used."), true);
      else { valueIn.value = ""; ed.canvas.focus({ preventScroll: true }); }
    } else if (e.key === "Escape") { valueIn.value = ""; if (!ed.drawing) ed.cancel(); ed.canvas.focus({ preventScroll: true }); }
    e.stopPropagation();
  });
  ed.on("value", ({ value, text }) => { if (document.activeElement !== valueIn) valueIn.value = text != null ? text : U.show(value, ed.unit, ui); });

  // ---------- keys ----------
  // the editor knows whether a number would be used (a tool's value, a stamp's margin, a terrain's base,
  // a section's height ...); else the digits are shortcuts (modes 1-4)
  const wantsValue = () => ed.wantsValue();
  // the action a key stands for in the chosen key map
  const actOf = (e) => Object.keys(keymap).find(a => keymap[a] === e.key || keymap[a] === e.code || (keymap[a].length === 1 && keymap[a] === e.key.toLowerCase() && !e.shiftKey));
  // Space and Enter on a button, a link or a menu item press it
  const onButton = (e) => (e.key === " " || e.key === "Enter") && !!e.target.closest?.("button, a[href], summary, [role=button], [role=menuitem]");
  root.ownerDocument.addEventListener("keydown", (e) => {
    const inField = e.target.closest?.("input, select, textarea") || e.target.isContentEditable;
    if (filmKey(e, !!inField)) return;
    if (extra.keys.some(f => guarded(() => f(e, !!inField)))) { e.preventDefault(); return; }
    if (inField) return;
    if (onButton(e)) return;
    // in the docked panel (a row, a button) the keys that change the model do nothing: Delete on a list's row
    // must not take away the wall behind it, and Space and Enter press the panel's own buttons. Undo goes on,
    // and a tool's or a view's key takes the reader back to the view.
    const inDock = !!e.target.closest?.(".c3-dock");
    if ((e.ctrlKey || e.metaKey) && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { ed.undo(); e.preventDefault(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { ed.redo(); e.preventDefault(); }
      else if (k === "d" && !inDock) { ed.duplicate(); e.preventDefault(); }
      return;
    }
    if (inDock) { const a = actOf(e); if (e.altKey || e.key === " " || !a || !(TOOLS.includes(a) || a.startsWith("view_") || a === "frame")) return; ed.canvas.focus({ preventScroll: true }); }
    // "x5" after a copy: five copies in a row (before x locks the axis)
    if ((e.key === "x" && ed.canArray) || ((e.key === "*" || e.key === "/") && ed.hasCopy)) { valueIn.focus(); valueIn.value = e.key; e.preventDefault(); return; }
    if (ed.key(e)) { e.preventDefault(); return; }
    // Delete, and Backspace (the Mac's delete key): the selection goes
    if ((e.key === "Backspace" || e.key === "Delete") && !ed.drawing && !ed.dragging && ed.selection.length && allowed("delete")) { ed.deleteSelection(); e.preventDefault(); return; }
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
    const act = actOf(e);
    if (!act || e.altKey) return;
    if (!allowed(act)) return;
    e.preventDefault();
    if (PLACE.includes(act)) ed.startPlace(act);
    else if (TOOLS.includes(act)) ed.setTool(act);
    else if (act.startsWith("mode_")) {
      // with the mode bar hidden (a tool set), a digit must not switch to a mode nobody can see
      // (it says where the mode is; back to whole objects is always there)
      const m = e.key === "Tab" ? (ed.mode === "object" ? (lastEditMode || "face") : "object") : act.slice(5);
      if ($(".c3-modes").hidden && m !== "object") { if (!lessonTools) toast(s.mode_hidden.replace("{m}", s["mode_" + m])); return; }
      ed.setMode(m);
    }
    else if (act.startsWith("view_")) ed.setView(act.slice(5));
    else if (act === "frame") ed.frameNext();
    else if (act === "duplicate") ed.duplicate();
    else if (act === "delete") ed.deleteSelection();
  });
  let lastEditMode = "face";

  // ---------- state shown ----------
  ed.on("tool", (tl) => {
    // the wall tool, a door, a window and a column show their options in the panel
    if (tl === "wall" || tl === "place" || tl === "column" || ed.selection.length === 0) drawProps();
    const on = tl === "place" && PLACE.includes(ed.placing?.type) ? ed.placing.type : tl;
    $$(".c3-tool").forEach(b => b.classList.toggle("on", b.dataset.act === on));
    // (a drawing tool from the flyout: its button on the rail shows that one of them is on)
    { const d = $(".c3-drawbtn"); if (d) d.classList.toggle("on", DRAW_MORE.includes(on) && !$(`.c3-tools [data-act="${on}"]:not([hidden])`)); }
    setHint(tl); drawSelBar();
  });
  ed.on("wallopts", () => { if (hintNow === "wall" || hintNow === "wall2") setHint(hintNow); });
  // the coats could not follow an edit: said with a button that makes them all again
  const renewCoats = () => ed.floorLayers().then(r => { if (r.err) toast(s[r.err] || r.err, true); else toast(s.st_done.replace("{n}", r.made)); }, () => toast(s.st_layers_fail, true));
  // (the step that made them old taken back: nothing is old any more)
  ed.on("history", ({ undo }) => { steps = undo; if (coatsAt && undo < coatsAt) { coatsAt = 0; toastEl.hidden = true; } });
  ed.on("coats", () => { toast(s.coats_old, { tone: "warn", action: { label: s.coats_renew, run: renewCoats }, ms: 12000 }); coatsAt = steps; });
  ed.on("placeopts", () => { if (!props.contains(document.activeElement)) drawProps(); });
  ed.on("mode", (m) => {
    if (m !== "object") lastEditMode = m;
    $$(".c3-modes button").forEach(b => { b.classList.toggle("on", b.dataset.mode === m); b.setAttribute("aria-checked", String(b.dataset.mode === m)); });
  });
  $('.c3-views [data-view="persp"]').classList.add("on");   // where it starts
  ed.on("view", (v) => { $$(".c3-views button[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v || (v === "perspective" && b.dataset.view === "persp"))); opts.onChange?.("view"); });
  // the ground grid: on, off, or (never chosen) hidden where a terrain is
  // nothing built yet (the scale figure alone): the view bar leaves out what has nothing to show (the finish select, the
  // construction film); they come back with the first wall
  { const bare = () => { if (root.classList.contains("c3-bare") !== root.classList.toggle("c3-bare", !opts.embed && !ed.scene.objects.some(o => !(o.kind === "furniture" && ((o.data && o.data.scale) || /^(İnsan \(ölçek\)|Person \(scale\))$/.test(o.name || "")))) && !(ed.scene.guides || []).length)) fitChips(); }; ed.on("change", bare); ed.on("load", bare); bare(); }
  { const g0 = localStore("grid"); if (g0 === "on" || g0 === "off") ed.setGrid(g0); const sync = () => { const b = $('[data-act="grid"]'); if (b) b.setAttribute("aria-pressed", String(ed.gridShown)); }; ed.on("grid", sync); ed.on("change", sync); sync(); }
  ed.on("wallview", (v) => { const wv = $(".c3-wallview"); if (wv && wv.value !== v) wv.value = v; });
  { const wv = $(".c3-wallview"); if (wv) { const v0 = localStore("wallview"); if (v0 && v0 !== "finished") { wv.value = v0; ed.setWallView(v0); } wv.addEventListener("change", () => { ed.setWallView(wv.value); localStore("wallview", wv.value); ed.canvas.focus({ preventScroll: true }); }); } }
  ed.on("status", ({ hint }) => setHint(hint === "select" && ed.planLock ? "select_plan" : hint));
  ed.on("history", ({ undo, redo }) => { $('[data-act="undo"]').disabled = !undo; $('[data-act="redo"]').disabled = !redo; if (!redo) stepNamed.redo = ""; if (!undo) stepNamed.undo = ""; });
  // the editor names what an undo or a redo changed (editor.js "undone" / "redone"): said, and kept for the other
  // button's tooltip
  ed.on("undone", (e) => { const w = e && typeof e.what === "string" ? e.what : ""; stepNamed.redo = w; stepNamed.undo = ""; toast(w ? s.undone.replace("{w}", () => w) : s.undone_plain); });
  ed.on("redone", (e) => { const w = e && typeof e.what === "string" ? e.what : ""; stepNamed.undo = w; stepNamed.redo = ""; toast(w ? s.redone.replace("{w}", () => w) : s.redone_plain); });
  ed.on("change", () => { drawList(); drawProps(); opts.onChange?.("scene"); });
  // (walls of an opened scene cut again: drawn anew and checked, but no change of the reader's to keep)
  ed.on("healed", () => { drawList(); drawProps(); opts.onChange?.("healed"); });
  ed.on("live", () => drawProps(true));
  ed.on("select", () => { drawList(); drawProps(); opts.onChange?.("select"); });
  ed.on("measure", (d) => toast(s.measure_d.replace("{d}", U.show(d, ed.unit, ui) + " " + ed.unit)));

  // ---------- the tree (Ağaç): storeys, things, their parts; guests under their host ----------
  const list = $(".c3-list"), crumbs = $(".c3-crumbs");
  const kindName = (k) => K.label(k, ui);
  let listed = null;
  function drawList() {
    const sc = ed.scene, ids = new Set(ed.selection.map(x => x.id)), inside = ed.inside;
    // (in the full tool the tree is outliner.js's; this list stands in for it only when it could not be loaded)
    if (ctx?.outliner || !featuresIn) { list.innerHTML = ""; list.hidden = true; drawCrumbs(); return; }
    list.hidden = false;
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
    // (written only when it reads otherwise: hundreds of rows, asked for several times in one edit)
    const html = rows.join("") || `<li class="c3-empty">${esc(emptyText())}</li>`;
    if (html !== listed) list.innerHTML = listed = html;
    drawCrumbs();
  }
  // where the reader is: Sahne › Zemin Kat › Masa (each a way out)
  function drawCrumbs() {
    const sc = ed.scene, here = sc.objects.find(o => o.id === ed.inside), trail = here ? [...SC.ancestors(sc, here).reverse(), here] : [];
    crumbs.innerHTML = `<button type="button" data-in="">${esc(s.scene_root)}</button>` + trail.map(o => ` › <button type="button" data-in="${o.id}">${esc(o.name)}</button>`).join("");
    crumbs.hidden = !opts.embed && !trail.length;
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
  // a storey copied up ("Üst kata kopyala"), said: what went where, the roof, what stayed below
  function copyUp(id) {
    ed.copyStorey.said = ""; if (!ed.copyStorey(id)) return;
    const said = ed.copyStorey.said;
    toast((said ? said + " " + (ed.copyStorey.roof ? s.storey_roof_up : s.storey_twins) : (ed.copyStorey.roof ? s.storey_copied_roof : s.storey_copied)) + (ed.copyStorey.base ? " " + s.storey_copied_base : ""), { tone: "ok", ms: 7000 });
  }
  // Kat ekle: an empty storey; when the one under it has walls, the toast offers it as a copy of that one instead
  // (the empty storey taken back, the one below copied up in its place: one step to undo)
  $(".c3-addstorey").addEventListener("click", () => {
    const below = storeysAll().reduce((a, b) => (!a || (b.elevation || 0) > (a.elevation || 0) ? b : a), null);
    const st = ed.addStorey(); if (!st) return;
    const text = ed.addStorey.roof ? s.storey_added_roof : s["storey_added_" + ed.addStorey.floor].replace("{n}", st.name), at = steps;
    const walled = below && below.id !== st.id && ed.scene.objects.some(o => o.kind === "wall" && SC.storeyOf(ed.scene, o)?.id === below.id);
    // (what the new storey holds now: the roof raised onto it, a slab laid; untouched since, it can be taken back)
    const inSt = () => ed.scene.objects.filter(o => o.parent === st.id).map(o => o.id).sort().join(), had = inSt();
    toast(text, walled ? { tone: "ok", ms: 9000, action: { label: s.storey_as_copy, run: () => {
      if (!ed.scene.objects.some(o => o.id === below.id)) return;
      if (steps === at && ed.scene.objects.some(o => o.id === st.id) && inSt() === had) ed.undo();
      copyUp(below.id);
    } } } : undefined);
  });
  ed.on("inside", () => { drawList(); drawProps(); });
  // a section plane on: the section bar on the view: its axis, where it cuts (typed, a slider, - / +),
  // its other side, a square look at it, and away with it
  const secBar = $(".c3-secbar"), secPos = secBar.querySelector('[data-sec="pos"]'), secRange = secBar.querySelector('[data-sec="range"]');
  const unitName = () => U.unitOf(ed.scene.unit) === "mm" ? "mm" : U.unitOf(ed.scene.unit) === "cm" ? "cm" : "m";
  // In the full tool it says what it is ("Plan kesiti", "Kesit") and, in a plan, the height over the storey shown
  // ("1. Kat + 1,20 m"); in a plan the upright cuts (X, Y, the other side) wait behind "Düşey kesit"; the slider runs
  // over the building and a metre round it, not the whole site
  let secVert = false;
  function showSecBar() {
    const i = ed.sectionInfo();
    secBar.hidden = !i;
    if (!i) { secVert = false; return; }
    const full = !opts.embed && !isLesson(), plan = full && i.plan && !secVert, st = full && i.axis === "z" ? storeyShown() : null;
    for (const b of secBar.querySelectorAll('[data-sec="axis"]')) b.setAttribute("aria-pressed", String(b.dataset.axis === i.axis));
    secBar.querySelector(".c3-seclabel span").textContent = full && i.plan ? s.sec_plan : s.sec_cut;
    secBar.querySelector(".c3-secvar").textContent = st ? st.name + " +" : i.axis === "x" ? "x" : i.axis === "y" ? "y" : i.axis === "z" ? "h" : "d";
    secBar.querySelector(".c3-secunit").textContent = unitName();
    const vert = secBar.querySelector('[data-sec="vert"]'); if (vert) { vert.hidden = !(full && i.plan); vert.setAttribute("aria-pressed", String(secVert)); }
    for (const el of secBar.querySelectorAll('.c3-secaxes, [data-sec="flip"]')) el.hidden = plan;
    // (a plan's height as architects write it: 1,20 m)
    if (document.activeElement !== secPos) secPos.value = st && unitName() === "m" ? (i.pos / 100).toFixed(2).replace(".", ui === "tr" ? "," : ".") : U.show(i.pos, ed.scene.unit, ui, 2);
    let lo = i.lo, hi = i.hi, pad = Math.max(i.step, (i.hi - i.lo) * 0.05);
    if (full) { const r = buildingRange(i); if (r) { lo = Math.min(r[0], i.pos); hi = Math.max(r[1], i.pos); pad = 0; } }
    secRange.min = String(lo - pad); secRange.max = String(hi + pad); secRange.step = String(i.step || 1);
    if (document.activeElement !== secRange) secRange.value = String(i.pos);
  }
  // the building's extent along the cut's direction, a metre each side, as the bar's positions -> [lo, hi] | null
  function buildingRange(i) {
    const sec = ed.section; if (!sec) return null;
    const kinds = classify(ed.scene), objs = ed.scene.objects.filter(o => o.mesh?.f?.length && !ed.isHidden(o) && kinds.get(o.id)?.cat !== "site" && !["parcel", "guide", "underlay", "terrain", "plant"].includes(o.kind) && !kinds.get(o.id)?.temporary);
    if (!objs.length) return null;
    const b = SC.worldBounds(objs), n = i.n, k = i.axis === "x" ? n[0] : i.axis === "y" ? n[1] : i.axis === "z" ? n[2] : 1, base = k * M.dot(n, sec.p) - i.pos;
    let lo = Infinity, hi = -Infinity;
    for (const x of [b.lo[0], b.hi[0]]) for (const y of [b.lo[1], b.hi[1]]) for (const z of [b.lo[2], b.hi[2]]) { const v = k * M.dot(n, [x, y, z]) - base; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return [lo - 100, hi + 100];
  }
  ed.on("section", (x) => { showSecBar(); drawChips(); if (!x && ed.tool === "section" && !opts.embed && !isLesson()) ed.setTool("select"); });
  for (const k of ["inside", "change", "load"]) ed.on(k, () => { drawChips(); if (!secBar.hidden) showSecBar(); });
  // (a message stands over the bar, not on it)
  if (window.ResizeObserver) new ResizeObserver(() => view.style.setProperty("--secbar", secBar.offsetHeight ? secBar.offsetHeight + 4 + "px" : "0px")).observe(secBar);
  secBar.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-sec]");
    if (!b) return;
    const k = b.dataset.sec;
    if (k === "axis") ed.sectionAxis(b.dataset.axis);
    else if (k === "minus") ed.nudgeSection(-1);
    else if (k === "plus") ed.nudgeSection(1);
    else if (k === "flip") ed.flipSection();
    else if (k === "look") ed.lookAtSection();
    else if (k === "off") { ed.clearSection(); if (!opts.embed && !isLesson()) ed.setTool("select"); ed.canvas.focus({ preventScroll: true }); }
    else if (k === "vert") { secVert = !secVert; showSecBar(); }
  });
  secRange.addEventListener("input", () => ed.setSectionPos(Number(secRange.value), true));
  secRange.addEventListener("change", () => { ed.setSectionPos(Number(secRange.value)); secRange.blur(); });
  const typedPos = () => { const v = U.parseLength(secPos.value, ed.scene.unit); if (v == null) { secPos.classList.add("c3-bad"); return; } secPos.classList.remove("c3-bad"); ed.setSectionPos(v); };
  secPos.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { typedPos(); secPos.blur(); } else if (e.key === "Escape") { secPos.blur(); showSecBar(); } else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); ed.nudgeSection(e.key === "ArrowUp" ? 1 : -1); } });
  secPos.addEventListener("change", typedPos);

  // ---------- the properties: Ad, Nedir?, Yer, Ölçüler, Tip ----------
  const props = $(".c3-props");
  // for the sizes of a thing with twins: "all" | "one" (null: "one"). The reader's last choice holds for the session:
  // a change to one window changes that window, unless "all of this type" was chosen
  let paramScope = null;
  const scopeFor = (o, twins) => (twins > 1 ? paramScope || "one" : "one");
  const scopeSeg = (o, twins, sc0) => { const k = kindName(o.kind).toLocaleLowerCase(ui === "tr" ? "tr" : "en"); return `<div class="c3-seg c3-scope" data-tip="scope"><span>${esc(s.scope_head)}</span><button type="button" data-pscope="one" aria-pressed="${sc0 === "one"}" class="${sc0 === "one" ? "on" : ""}">${esc(s.scope_this.replace("{k}", k))}</button><button type="button" data-pscope="all" aria-pressed="${sc0 === "all"}" class="${sc0 === "all" ? "on" : ""}">${esc(s.scope_all_n.replace("{n}", twins).replace("{k}", k))}</button></div>`; };
  // after a change that went to every twin: said, with the way back
  const twinsSaid = (o, n) => { if (n > 1) toast(s.twins_changed.replace("{n}", n).replace("{k}", kindName(o.kind).toLocaleLowerCase(ui === "tr" ? "tr" : "en")), { action: { label: s.undo_do, run: () => ed.undo() } }); };
  // more for the scene panel: the room schedule (mahal listesi) with the storeys' gross areas, and zoning
  const pct = (x) => U.show(x * 100, "cm", ui, 2);
  const nr = (x, d = 2) => U.show(x, "cm", ui, d);
  // Two blocks of the panel when nothing is selected, each its own package's:
  // roomsSummary (the rooms and the gross areas) is P5's, imarSummary (zoning) and imarHtml P6's.
  // a limit nobody gave is said so in grey, never "fits". In a lesson and in a frame the height is the highest
  // point, as the lesson's hmax() reads it; else the regulation's, to the top of the last ceiling slab
  function imarHtml(im) {
    if (!im) return "";
    const st = (k) => `<b class="${{ ok: "c3-good", bad: "c3-bad", warn: "c3-warn" }[k] || "c3-none"}">${esc(s["imar_" + k])}</b>`, of = (x) => (x == null ? "" : " / " + nr(x, 2)), taught = opts.embed || isLesson();
    const h = taught ? im.height : im.heightSlab, hs = im.limits.hmax == null ? "none" : taught ? (im.ok.hmax ? "ok" : "bad") : im.state.hmax;
    return `<h3 class="c3-sub">${esc(s.imar_t)}</h3><table class="c3-table">
      <tr><td>${esc(s.parcel_area)}</td><td>${areaText(im.parcelArea)}</td></tr>
      <tr><td>${esc(s.footprint_a)}</td><td>${areaText(im.footprint)}</td></tr>
      <tr><td>${esc(s.imar_taks)}</td><td>${nr(im.taks, 2)}${of(im.limits.taks)} ${st(im.state.taks)}</td></tr>
      <tr><td>${esc(s.imar_kaks)}</td><td>${nr(im.kaks, 2)}${of(im.limits.kaks)} ${st(im.state.kaks)}</td></tr>
      <tr><td>${esc(s.bldg_h)}</td><td>${nr(h / 100, 2)}${of(im.limits.hmax == null ? null : im.limits.hmax / 100)} m ${st(hs)}</td></tr>
      <tr><td>${esc(s.setbacks_t)}</td><td>${st(taught ? (im.ok.setbacks ? "ok" : "bad") : im.state.setbacks)}</td></tr></table>
      ${im.outside.length ? `<p class="c3-muted">${esc(s.imar_out)} ${im.outside.map(esc).join(", ")}</p>` : ""}`;
  }
  // the geometry engine (for areas) loads a little after the page; the panel shows the figures then
  setTimeout(() => AR.ready().then(() => drawProps(), () => { }), 1200);
  function roomsSummary() {
    let t;
    try { t = AR.roomTable(ed.scene); } catch { return ""; }
    // in the full tool three lines and the way to the lists (lists.js); the table stays in frames and lessons
    if (!opts.embed && !isLesson() && dock.has("lists")) return roomsShort(t);
    const rows = t.rows.map(r => `<tr><td>${esc(r.name)}${r.storey ? ` <small>${esc(r.storey)}</small>` : ""}</td><td>${areaText(r.area)}</td></tr>`).join("");
    const sts = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    const gross = (sts.length ? sts : [{ id: "", name: s.scene_root }]).map(st => { let g = 0; try { g = AR.grossArea(ed.scene, st.id); } catch { g = 0; } return g ? `<tr><td>${esc(s.gross_n)} · ${esc(st.name)}</td><td>${areaText(g)}</td></tr>` : ""; }).join("");
    return t.rows.length || gross ? `<h3 class="c3-sub">${esc(s.rooms_list)}</h3><table class="c3-table"><tr><th>${esc(s.rl_room)}</th><th>${esc(s.rl_area)}</th></tr>${rows}
      ${t.rows.length ? `<tr class="c3-sum"><td>${esc(s.rl_total)}</td><td>${areaText(t.total.area)}</td></tr>` : ""}${gross}</table>` : "";
  }

  // a room's figures as the lists have them: its clear height, not the drawn one
  const roomMeasures = (o) => { const m = R.measures(o.recipe); try { const h = AR.roomClear(ed.scene, o).height; return { ...m, height: h, volume: m.area * h }; } catch { return m; } };
  function roomsShort(t) {
    const line = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`, sts = ed.scene.objects.filter(o => o.kind === "storey").sort((a, b) => (a.elevation || 0) - (b.elevation || 0));
    const gross = (sts.length ? sts : [{ id: "", name: s.scene_root }]).map(st => { let g = 0; try { g = AR.grossArea(ed.scene, st.id); } catch { g = 0; } return g ? line(s.gross_n + " · " + st.name, areaText(g)) : ""; }).join("");
    if (!t.rows.length && !gross) return "";
    return `<h3 class="c3-sub">${esc(s.rooms_list)}</h3><table class="c3-table">${t.rows.length ? line(s.rl_count, String(t.rows.length)) + line(s.rl_net, areaText(t.total.area)) : ""}${gross}</table><button type="button" class="c3-mini" data-lst-open="rooms">${esc(s.rl_open)}</button>`;
  }
  function imarSummary() {
    if (dock.has("audit") && !isLesson()) return "";   // (audit.js says it in one line, and opens the panel)
    let im = null;
    try { im = AR.imar(ed.scene); } catch { im = null; }
    return imarHtml(im);
  }

  // the storey the reader went into (its panel shows when nothing is selected)
  const storeyIn = () => { const o = ed.inside && ed.scene.objects.find(x => x.id === ed.inside); return o && o.kind === "storey" ? o : null; };
  // the wall tool: its type, thickness and side, chosen before drawing; shown above whatever is
  // selected (the wall just drawn stays selected, and its sizes show under these)
  function drawProps(live) {
    drawHead();
    if (live && props.contains(document.activeElement)) return;
    drawProps0();
    if (!(toolFirst() && ed.selection.length && !opts.embed && !isLesson())) drawExtra();
    if (placeFields()) props.insertAdjacentHTML("afterbegin", placeOptsHtml());
    if (wallPanel()) {
      // (in the full tool: what the next wall will be; the wall just drawn shows after Esc or a click with Seç)
      const w = ed.wallOpts, next = !opts.embed && !isLesson();
      props.insertAdjacentHTML("afterbegin", `<div class="c3-wallopts"><h3 class="c3-sub${next ? " c3-nexthead" : ""}">${esc(next ? s.next_wall : s.wall_opts)}</h3>
        <label class="c3-row"><span>${esc(s.wall_type)}</span><select data-p="wtype">${[...Object.keys(ed.WALL_TYPES), "custom"].map(k => `<option value="${k}"${w.type === k ? " selected" : ""}>${esc(s["wt_" + k])}${ed.WALL_TYPES[k] ? " (" + U.show(ed.WALL_TYPES[k], ed.unit, ui) + " " + ed.unit + ")" : ""}</option>`).join("")}</select></label>
        <label class="c3-row"><span>${esc(s.sz_thickness)} <small>${esc(ed.unit)}</small></span><input data-p="wthick" type="text" inputmode="decimal" value="${U.show(w.thickness, ed.unit, ui)}"></label>
        <div class="c3-seg" data-tip="wjustify"><span>${esc(s.wall_justify)}</span>${["left", "axis", "right"].map(k => `<button type="button" data-wjust="${k}" class="${w.justify === k ? "on" : ""}">${esc(s["wj_" + k])}</button>`).join("")}</div>
        <p class="c3-muted">${esc(s.wall_opts_note)}${next ? " " + esc(coarse.matches ? s.next_wall_touch : s.next_wall_note) : ""}</p></div>`);
    }
  }
  // a tool whose own settings stand in the panel: the wall tool, a door, a window, a column, a stair
  const toolFirst = () => !!placeFields() || (wallPanel());
  // a door, a window or a column before it is placed: its sizes (and a door's leaf, hinge and swing)
  const PLACE_FIELDS = { door: ["width", "height", "leaf", "hinge", "swing"], window: ["width", "height", "sill", "panes"], column: ["width", "depth"], stairs: ["shape", "width"] };
  const placeFields = () => (ed.tool === "column" ? PLACE_FIELDS.column : ed.tool === "place" && ed.placing ? PLACE_FIELDS[ed.placing.type] : null);
  function placeOptsHtml() {
    const type = ed.tool === "column" ? "column" : ed.placing.type, p = type === "column" ? ed.columnOpts : type === "stairs" ? { shape: "straight", width: ed.stairWidth, ...ed.placing.params } : paramsOf(type, ed.placing.params);
    if (type === "stairs") return `<div class="c3-wallopts"><h3 class="c3-sub">${esc(s.place_opts.replace("{k}", kindName(type)))}</h3>
      <label class="c3-row"><span>${esc(s.sz_shape)}</span><select data-p="plopt" data-k="shape">${["straight", "L", "U"].map(v => `<option value="${v}"${p.shape === v ? " selected" : ""}>${esc(s["shape_" + v])}</option>`).join("")}</select></label>
      <label class="c3-row"><span>${esc(s.sz_width)} <small>${esc(ed.unit)}</small></span><input data-p="plopt" data-k="width" type="text" inputmode="decimal" value="${U.show(p.width, ed.unit, ui)}"></label>
      <p class="c3-muted">${esc(s.place_note_stairs)}</p></div>`;
    return `<div class="c3-wallopts"><h3 class="c3-sub">${esc(s.place_opts.replace("{k}", kindName(type)))}</h3>${placeFields().map(k => DOOR_OPTIONS[k]
      ? `<label class="c3-row"><span>${esc(s["p_" + k])}</span><select data-p="plopt" data-k="${k}">${DOOR_OPTIONS[k].map(v => `<option value="${v}"${p[k] === v ? " selected" : ""}>${esc(s["opt_" + k + "_" + v])}</option>`).join("")}</select></label>`
      : `<label class="c3-row"><span>${esc(s["p_" + k])}${k === "panes" ? "" : ` <small>${esc(ed.unit)}</small>`}</span><input data-p="plopt" data-k="${k}" type="text" inputmode="decimal" value="${k === "panes" ? p[k] : U.show(p[k], ed.unit, ui)}"></label>`).join("")}
      <p class="c3-muted">${esc(s["place_note_" + type])}</p></div>`;
  }
  // ---------- what is selected, said twice: over the properties, and at the left of the status bar ----------
  // a thing's sizes as its trade gives them (cm): a wall's length, height and thickness; a window's width and height
  function sizesOf(o) {
    const p = o.recipe && o.recipe.params, m = R.isSized(o.recipe) ? R.measures(o.recipe) : null;
    if (o.kind === "wall" && m) return [m.length, m.height, m.thickness];
    if (o.kind === "beam" && m) return [m.length, m.width, m.depth];
    if (o.kind === "column" && m) return [m.width, m.depth, m.height];
    if ((o.kind === "window" || o.kind === "door") && p && p.width) return [p.width, p.height];
    const pts = SC.pointsOf(ed.scene, o); if (!pts.length) return [];
    const b = M.bounds(pts); return [0, 1, 2].map(k => b.hi[k] - b.lo[k]);
  }
  const sizeText = (o) => { if (o.kind === "storey") return kotText(o.elevation || 0); if (o.kind === "room") { try { return areaText(AR.roomArea(o)); } catch { /* the engine is not in yet: its box */ } } const l = sizesOf(o); return l.length ? l.map(x => U.show(x, ed.unit, ui)).join(" × ") + " " + ed.unit : ""; };
  const headEl = $(".c3-prophead"), selChip = $(".c3-selchip");
  function drawHead() {
    if (!headEl) return;
    const sel = ed.selection, one = sel.length === 1 && ed.mode === "object" ? ed.scene.objects.find(x => x.id === sel[0].id) : null, ids = [...new Set(sel.map(x => x.id))], objs = ids.map(id => ed.scene.objects.find(x => x.id === id)).filter(Boolean);
    const many = !one && sel.length ? (ed.mode === "object" ? s.sel_objects : s["sel_" + { face: "faces", edge: "edges", vertex: "verts" }[ed.mode]]).replace("{n}", sel.length) : "";
    const st = one && one.kind !== "storey" ? SC.storeyOf(ed.scene, one) : null, all = (f) => objs.length > 0 && objs.every(f), locked = all(ed.isLocked), hidden = all(ed.isHidden), out = !hidden && all(o => !ed.passes(o));
    const note = [locked && s.is_locked, hidden && s.is_hidden, out && s.is_filtered].filter(Boolean).join(" · "), mark = one && one.data && one.data.mark;
    selChip.hidden = headEl.hidden = !sel.length;
    if (!sel.length) { drawSelBar(); return; }
    selChip.innerHTML = one ? `<b>${esc(one.name)}</b>${[mark, st && st.name, sizeText(one), note].filter(Boolean).map(x => " · " + esc(x)).join("")}` : `<b>${esc(many)}</b>${note ? " · " + esc(note) : ""}`;
    // (the selection bar over the view says it: the status line does not say it twice)
    drawSelBar(); if (selBar && !selBar.hidden) selChip.hidden = true;
    const twins = one && one.kind !== "storey" ? ed.instancesOf(one) : 1;
    const b = (k, ic, label, on) => `<button type="button" class="c3-eye" data-head="${k}" data-tipraw="${esc(label)}" aria-label="${esc(label.split("\n")[0])}"${on == null ? "" : ` aria-pressed="${on}"`}>${icon(ic)}</button>`;
    // (redrawn at every change: the button under the focus keeps it)
    const had = headEl.contains(document.activeElement) && document.activeElement.dataset.head;
    headEl.innerHTML = `<div>${one ? `<i style="background:${esc(one.color)}"></i>` : ""}<b title="${esc(one ? one.name : many)}">${esc(one ? one.name : many)}</b></div>
      <p>${esc([one && kindName(one.kind), st && st.name, twins > 1 && s.twins_n.replace("{n}", twins), note].filter(Boolean).join(" · ") || s.sel_several)}</p>
      <span>${b("zoom", "frame", s.h_zoom)}${b("hide", hidden ? "eye_off" : "eye", hidden ? s.show : s.hide)}${b("only", "only", s.h_only)}${b("lock", locked ? "lock" : "unlock", locked ? s.h_unlock : s.h_lock, locked)}${allowed("delete") ? b("del", "delete", tips.delete[0]) : ""}</span>`;
    if (had) headEl.querySelector(`[data-head="${had}"]`)?.focus({ preventScroll: true });
  }
  headEl?.addEventListener("click", (e) => {
    const k = e.target.closest("[data-head]")?.dataset.head, ids = [...new Set(ed.selection.map(x => x.id))]; if (!k || !ids.length) return;
    const objs = ids.map(id => ed.scene.objects.find(x => x.id === id)).filter(Boolean);
    if (k === "zoom") ed.frameNext();
    else if (k === "hide") ed.setHiddenMany(ids, !objs.every(o => o.hidden));
    else if (k === "only") ed.setViewFilter({ ids });
    else if (k === "lock") ed.setLockedMany(ids, !objs.every(o => o.locked));
    else if (k === "del") { ed.deleteSelection(); if (e.detail) ed.canvas.focus({ preventScroll: true }); else propsHead.focus({ preventScroll: true }); }
  });
  for (const k of ["filter", "mode"]) ed.on(k, () => drawHead());
  const propsHead = $(".c3-propbox > h2"); propsHead.tabIndex = -1;
  // ---------- the panel's two parts ----------
  // Tree above, properties below, each scrolling for itself; the line between them is dragged, or moved with the
  // arrows; a double click puts it back. In a low frame they are one scroll, and a selection brings its properties up.
  const panelEl = $(".c3-panel"), splitEl = $(".c3-split"), SPLIT = 0.45;
  function setSplit(f, keep) {
    const H = panelEl.clientHeight || 800, m = Math.min(0.4, 120 / H), v = Math.max(m, Math.min(1 - m, f));
    panelEl.style.setProperty("--split", (v * 100).toFixed(2) + "%"); splitEl.setAttribute("aria-valuenow", String(Math.round(v * 100)));
    if (keep) localStore("split", v.toFixed(4));
  }
  if (splitEl) {
    const now = () => $(".c3-treebox").offsetHeight / (panelEl.clientHeight || 1);
    setSplit(Number(localStore("split")) || SPLIT);
    splitEl.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      splitEl.setPointerCapture(e.pointerId); const y0 = e.clientY, f0 = now();
      const go = (v) => setSplit(f0 + (v.clientY - y0) / panelEl.clientHeight), end = () => { splitEl.removeEventListener("pointermove", go); setSplit(now(), true); };
      splitEl.addEventListener("pointermove", go); splitEl.addEventListener("lostpointercapture", end, { once: true });
    });
    splitEl.addEventListener("dblclick", () => setSplit(SPLIT, true));
    splitEl.addEventListener("keydown", (e) => { const d = { ArrowUp: -0.04, ArrowDown: 0.04 }[e.key]; if (d) setSplit(now() + d, true); else if (e.key === "Home") setSplit(SPLIT, true); else return; e.preventDefault(); e.stopPropagation(); });
  } else {
    // (a frame: one scroll for the whole panel when it is low, the tree and the properties apart when it is not.) A
    // thing newly selected: the properties from their top, so that its name field is in sight, whichever box scrolls
    let shownFor = "";
    const canScroll = (el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight - el.clientHeight > 1;
    ed.on("select", () => {
      const key = ed.selection.map(x => x.id).join();
      if (!ed.selection.length || key === shownFor) { shownFor = key; return; }
      shownFor = key;
      requestAnimationFrame(() => {
        const pb = $(".c3-propbox"), n = props.querySelector('[data-p="name"]') || pb;
        if (canScroll(panelEl)) panelEl.scrollTop = pb.offsetTop - panelEl.offsetTop;
        if (canScroll(pb)) { const r = n.getBoundingClientRect(), b = pb.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) pb.scrollTop = 0; }
      });
    });
    // The wheel over the panel scrolls the panel and never the lesson's page behind the frame (learn.compu.tr: it did,
    // once a box was at its end or had nothing of its own to scroll): the box under the pointer if it can move that
    // way, else the properties, else the panel. A panel with nothing to scroll at all leaves the wheel to the page.
    if (opts.embed) panelEl.addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      const boxes = [panelEl, $(".c3-treebox"), $(".c3-propbox")];
      if (!boxes.some(canScroll)) return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? panelEl.clientHeight : 1);
      const moves = (el) => canScroll(el) && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0);
      let t = null;
      for (let el = e.target; el && el !== root; el = el.parentElement) if (el.nodeType === 1 && moves(el)) { t = el; break; }
      t = t || [boxes[2], boxes[0], boxes[1]].find(moves);
      if (t) t.scrollTop += dy;
    }, { passive: false });
  }
  // ---------- a phone: one part at a time, over the lower part of the view ----------
  function toggleSheetOf(k) {
    if (k) dock.close(); if (k) root.dataset.sheet = k; else delete root.dataset.sheet;
    $$("[data-sheet]").forEach(b => b !== root && b.setAttribute("aria-pressed", String(b.dataset.sheet === k)));
    // (a line a step, all six in sight above the tabs: its number, its name, its count; what it is for stays in the
    // wider window's tooltip)
    if (k === "steps") $(".c3-stepsheet").innerHTML = dock.steps().map(x => `<button type="button" data-dockgo="${esc(x.id)}"${x.open ? ' class="on"' : ""}><i class="c3-stepno" aria-hidden="true">${x.n}</i><b>${esc(x.title)}</b>${x.badge ? `<i class="c3-badge" data-tone="${esc(x.tone)}">${esc(x.badge)}</i>` : ""}</button>`).join("") || `<p class="c3-muted">${esc(s.nb_none)}</p>`;
    if (k === "tree" && ctx.outliner) { if (ed.selection.length) ctx.outliner.reveal(ed.selection[0].id); else ctx.outliner.draw(); }
  }
  // the properties in sight, wherever they are: a sheet on a phone, folded beside a dock, or under one
  function showProps() {
    if (!opts.embed && $(".c3-narrow").offsetWidth) { if (root.dataset.sheet !== "props") toggleSheetOf("props"); return; }
    freeView();
    if (root.classList.contains("c3-nopanel")) { root.classList.remove("c3-nopanel"); ed.resize(); }
  }
  // a dock that lies over the view (a narrow page) goes, for what is done in the view
  function freeView() { if (dock.current && getComputedStyle($(".c3-dock")).position === "absolute") dock.close(); }
  root.addEventListener("click", (e) => {
    const go = e.target.closest("[data-dockgo]"), b = e.target.closest(".c3-narrow [data-sheet]");
    if (go) { toggleSheetOf(""); dock.open(go.dataset.dockgo); }
    else if (b) toggleSheetOf(root.dataset.sheet === b.dataset.sheet ? "" : b.dataset.sheet);
    // (a tool chosen from its sheet is used in the view, which it covers)
    else if (root.dataset.sheet === "tools" && e.target.closest(".c3-tools [data-act]")) toggleSheetOf("");
  });
  dock.on((id) => { if (id && root.dataset.sheet) toggleSheetOf(""); });
  // several things: what they are and where, the sizes they share (one that differs is empty until it is given), and
  // what can be made of them together
  const manyKeys = (objs) => {
    const r = objs[0].recipe; if (!r || !objs.every(o => o.kind === objs[0].kind && o.recipe && o.recipe.type === r.type && R.isSized(o.recipe) === R.isSized(r))) return [];
    const keys = R.isSized(r) ? [...(["wall", "room", "column"].includes(r.type) ? ["height"] : []), ...R.RECIPES[r.type].perType] : ["width", "height", "depth", "sill"];
    return keys.filter(k => objs.every(o => typeof o.recipe.params[k] === "number") && (R.isSized(r) || shownSizes(r.params).includes(k)));
  };
  function manyHtml(objs) {
    const kinds = new Map(), at = new Set(); for (const o of objs) { kinds.set(o.kind, (kinds.get(o.kind) || 0) + 1); at.add(o.kind === "storey" ? "" : (SC.storeyOf(ed.scene, o) || {}).name || s.no_storey); }
    const same = (k) => { const v = objs[0].recipe.params[k]; return objs.every(o => Math.abs(o.recipe.params[k] - v) < 0.01) ? v : null; }, label = (k) => s["sz_" + k] || s["p_" + k] || k;
    const bs = ["assembly", "union"].filter(allowed), places = [...at].filter(Boolean), keys = manyKeys(objs), field = storeyField(objs);
    return `<table class="c3-table">${[...kinds].map(([k, n]) => `<tr><td>${esc(kindName(k))}</td><td>${n}</td></tr>`).join("")}</table>${field || (places.length ? `<p class="c3-place"><span>${esc(s.place)}</span> ${places.map(esc).join(", ")}</p>` : "")}
      ${keys.length ? `<h3 class="c3-sub">${esc(s.many_sizes)}</h3>${keys.map(k => { const v = same(k); return `<label class="c3-row"><span>${esc(label(k))} <small>${esc(ed.unit)}</small></span><input data-p="many" data-k="${k}" type="text" inputmode="decimal" placeholder="${esc(s.many_differ)}" value="${v == null ? "" : U.show(v, ed.unit, ui)}"></label>`; }).join("")}` : ""}
      ${bs.length ? `<div class="c3-btns">${bs.map(k => `<button type="button" class="c3-mini" data-act="${k}" data-tip="${k}">${esc(tips[k][0])}</button>`).join("")}</div>` : ""}`;
  }
  // a group's or a library item's attributes and formulas (attrpanel.js): folded, in the full tool only
  const attrsFold = (o) => (opts.embed || isLesson() || o.kind === "storey" || o.kind === "parcel" ? "" : AP.html(o, { S, lang: ui, unit: ed.unit, solved: ed.attrsNow(o) }));
  const driven = (o, k) => !!(o.attrs && o.attrs.drive && o.attrs.drive[k]);
  function drawProps0() {
    const sc = ed.scene, sel = ed.selection.length ? ed.selection : storeyIn() ? [{ id: ed.inside }] : [];
    if (((wallPanel()) || placeFields()) && !ed.selection.length) {
      props.innerHTML = "";
      return;
    }
    // a tool that places things is on: its own settings stand above, and a second set of the same fields (those of the
    // thing just placed) would be typed into by mistake
    if (toolFirst() && ed.selection.length && !opts.embed && !isLesson()) {
      const n = ed.selection.length, o1 = sc.objects.find(x => x.id === ed.selection[0].id);
      props.innerHTML = `<p class="c3-muted">${esc(s.placed_props.replace("{n}", n > 1 ? n + " " + (ui === "en" ? "things" : "nesne") : o1 ? o1.name : ""))}</p>`; return;
    }
    // nothing selected, in the full tool: a summary to read, not to edit (the storeys, the areas, the check); a storey's
    // row goes into it. North and the grid are set in the Proje step
    if (!sel.length && shell() && featuresIn) { props.innerHTML = summaryHtml(); return; }
    // nothing selected (a lesson, a frame): the scene's own settings (north) and what is in it
    if (!sel.length) {
      props.innerHTML = `<p class="c3-muted">${esc(s.none_selected)}</p>
        <h3 class="c3-sub">${esc(s.scene_panel)}</h3>
        <label class="c3-row" data-tipraw="${esc(s.north_tip)}"><span>${esc(s.north)} <small>°</small></span><input data-p="north" type="text" inputmode="decimal" value="${ed.northGiven ? U.show(ed.north, "cm", ui, 1) : ""}" placeholder="${esc(s.north_none)}"></label>
        ${ed.guideCount ? `<p class="c3-muted">${esc(s.guides_n.replace("{n}", ed.guideCount))} <button type="button" class="c3-mini" data-act="clearguides">${esc(s.guides_clear)}</button></p>` : ""}
        ${roomsSummary()}
        ${imarSummary()}`;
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
      props.innerHTML = `${opts.embed ? `<p>${esc(s.sel_objects.replace("{n}", sel.length))}</p>` : ""}${drawn ? fromDrawHtml() : manyHtml(objs)}`; return;
    }
    const o = sc.objects.find(x => x.id === sel[0].id);
    if (!o) { props.innerHTML = ""; return; }
    const isC = K.KINDS[K.kindOf(o.kind)].container, twins = ed.instancesOf(o);
    const kinds = K.PICKABLE.includes(o.kind) ? K.PICKABLE : [o.kind, ...K.PICKABLE];
    const host = o.host && sc.objects.find(h => h.id === o.host), anc = SC.ancestors(sc, o).reverse();
    let html = `
      <label class="c3-row"><span>${esc(s.name)}</span><input data-p="name" value="${esc(o.name)}" maxlength="60"></label>
      <label class="c3-row" data-tip="what"><span>${esc(s.what)}</span><select data-p="kind"${K.KINDS[K.kindOf(o.kind)].guest || o.kind === "storey" ? " disabled" : ""}>${kinds.map(k => `<option value="${k}"${o.kind === k ? " selected" : ""}>${esc(kindName(k))}</option>`).join("")}</select></label>
      ${!opts.embed && !host && anc.every(a => a.kind === "storey") ? "" : `<p class="c3-place"><span>${esc(s.place)}</span> ${anc.length ? anc.map(a => esc(a.name)).join(" › ") : esc(s.scene_root)}${host ? `<br><span>${esc(s.attached)}</span> ${esc(host.name)}` : ""}</p>`}${storeyField([o])}`;
    const pts = SC.pointsOf(sc, o), b = pts.length ? M.bounds(pts) : null, size = b ? [0, 1, 2].map(k => b.hi[k] - b.lo[k]) : [0, 0, 0];
    if (o.kind === "storey") {
      // (the floor-to-floor height first: it is what is asked of a storey; then its name; the copy button says where
      // the copy goes)
      if (!opts.embed && !isLesson()) html = "";
      html += `<h3 class="c3-sub">${esc(s.sizes)}</h3>
        <label class="c3-row"><span>${esc(s.storey_height)} <small>${esc(ed.unit)}</small></span><input data-p="sheight" type="text" inputmode="decimal" value="${U.show(o.height || 300, ed.unit, ui)}"></label>
        <label class="c3-row"><span>${esc(s.elevation)} <small>${esc(ed.unit)}</small></span><input data-p="elevation" type="text" inputmode="decimal" value="${U.show(o.elevation || 0, ed.unit, ui)}"></label>
        ${!opts.embed && !isLesson() ? `<label class="c3-row"><span>${esc(s.name)}</span><input data-p="name" value="${esc(o.name)}" maxlength="60"></label>` : ""}
        <p class="c3-muted">${esc(s.storey_note.replace("{k}", kotText(o.elevation || 0)).replace("{h}", kotText(o.height || 300).replace(/^[+±]/, "")).replace("{w}", U.show(Math.max(20, (o.height || 300) - 20) / 100, "cm", ui, 2)))}</p>
        <p class="c3-muted">${esc(countKinds(o))}</p>
        <p><button type="button" class="c3-mini" data-act="copystorey" data-id="${esc(o.id)}" data-tip="copystorey">${esc(opts.embed || isLesson() ? s.copy_storey : copyLabel(o))}</button> <button type="button" class="c3-mini" data-act="storeybelow" data-tip="storeybelow">${esc(s.storey_below)}</button></p>
        <button type="button" class="c3-mini c3-danger" data-act="delstorey" data-id="${esc(o.id)}" data-tip="delstorey">${esc(s.del_storey)}</button>`;
      props.innerHTML = html; return;
    }
    if (o.kind === "parcel" && o.recipe) {
      const p = o.recipe.params, LEN = ["front", "side", "rear", "hmax", "kot"], pts = AR.parcelOutline(o).pts;
      let im = null;
      try { im = AR.imar(sc, o.id); } catch { im = null; }
      const hint = (k) => (k === "kot" ? (im ? s["kot_" + im.kotFrom].replace("{k}", U.show(im.kot, ed.unit, ui)) : "") : ["taks", "kaks", "hmax"].includes(k) ? s.imar_none : "");
      const fronts = [].concat(p.frontEdge ?? []);
      html += ["front", "side", "rear", "taks", "kaks", "hmax", "kot"].map(k => `<label class="c3-row"${s["p_" + k + "_tip"] ? ` data-tipraw="${esc(s["p_" + k + "_tip"])}"` : ""}><span>${esc(s["p_" + k])}${LEN.includes(k) ? ` <small>${esc(ed.unit)}</small>` : ""}</span><input data-p="parcel" data-k="${k}" type="text" inputmode="decimal" placeholder="${esc(hint(k))}" value="${p[k] == null || (hint(k) && k !== "kot" && !(p[k] > 0)) ? "" : LEN.includes(k) ? U.show(p[k], ed.unit, ui) : nr(p[k], 2)}"></label>`).join("")
        + `<fieldset class="c3-edges"><legend>${esc(s.p_frontEdge)}</legend>${pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return `<label class="c3-check"><input data-p="parcel" data-k="frontEdge" type="checkbox" value="${i}"${fronts.includes(i) ? " checked" : ""}> ${esc(s.edge_n.replace("{n}", i + 1).replace("{w}", AR.FACING[ui === "en" ? "en" : "tr"][AR.edgeFacing(pts, i, ed.north)]))} <small>${U.show(Math.hypot(b[0] - a[0], b[1] - a[1]), ed.unit, ui)} ${esc(ed.unit)}</small></label>`; }).join("")}${fronts.length ? "" : `<p class="c3-muted">${esc(s.front_none)}</p>`}</fieldset>` + imarHtml(im);
      props.innerHTML = html; return;
    }
    if (o.recipe && !R.isSized(o.recipe)) {
      const p = o.recipe.params, COUNTS = ["panes", "seats", "doors", "shelves", "steps", "seed"];
      const sc0 = scopeFor(o, twins);
      html += `${triple("pos", s.position, o.pos)}${o.host ? "" : turnField(o)}
        <h3 class="c3-sub">${esc(s.type)} <small>${twins > 1 ? esc(s.twins_n.replace("{n}", twins)) : ""}</small></h3>
        ${twins > 1 ? scopeSeg(o, twins, sc0) : ""}
        ${shownSizes(p).map(k => typeof p[k] === "string" ? (DOOR_OPTIONS[k] ? `<label class="c3-row"><span>${esc(s["p_" + k] || k)}</span><select data-p="libw" data-k="${k}">${DOOR_OPTIONS[k].map(v => `<option value="${v}"${p[k] === v ? " selected" : ""}>${esc(s["opt_" + k + "_" + v] || v)}</option>`).join("")}</select></label>` : "")
          : `<label class="c3-row"${driven(o, k) ? ` data-tipraw="${esc(AP.drivenNote(ui))}"` : ""}><span>${esc(s["p_" + k] || k)}${COUNTS.includes(k) ? "" : ` <small>${esc(ed.unit)}</small>`}</span><input data-p="lib" data-k="${k}" type="text" inputmode="decimal" value="${COUNTS.includes(k) ? p[k] : U.show(p[k], ed.unit, ui)}"${driven(o, k) ? " readonly" : ""}></label>`).join("")}
        ${(() => { const g = ed.guestOffsets(o.id); return g ? `<label class="c3-row"><span>${esc(s.off_left)} <small>${esc(ed.unit)}</small></span><input data-p="gleft" type="text" inputmode="decimal" value="${U.show(g.left, ed.unit, ui)}"></label><label class="c3-row"><span>${esc(s.off_right)} <small>${esc(ed.unit)}</small></span><input data-p="gright" type="text" inputmode="decimal" value="${U.show(g.right, ed.unit, ui)}"></label>` : ""; })()}
        ${o.kind === "window" || o.kind === "door" ? `<p class="c3-muted">${esc(s.head_h)} ${U.show((o.kind === "window" ? (p.sill || 0) + (p.floor || 0) : 0) + (p.height || 0), ed.unit, ui)} ${esc(ed.unit)}</p>` : ""}${attrsFold(o)}`;
      props.innerHTML = html; return;
    }
    if (isC) {
      html += `${triple("pos", s.position, o.pos)}${turnField(o)}<p class="c3-muted">${esc(countKinds(o))}</p><p class="c3-muted">${esc(tips.breakapart[1])}</p>${attrsFold(o)}`;
      props.innerHTML = html; return;
    }
    if (R.isSized(o.recipe)) {
      const r = o.recipe, p = r.params, spec = R.RECIPES[r.type], ms = r.type === "room" ? roomMeasures(o) : R.measures(r), LBL = { length: s.sz_length, height: s.sz_height, thickness: s.sz_thickness, width: s.sz_width, depth: s.sz_depth, rise: s.sz_rise, run: s.sz_run, landing: s.sz_landing, pitch: s.sz_pitch, overhang: s.sz_overhang, parapet: s.sz_parapet };
      const piece = r.type === "wall" ? (p.path.length === 2 && !p.closed ? ["length", "height"] : ["height"]) : r.type === "room" || r.type === "column" ? ["height"]
        : r.type === "stairs" ? ["rise", "run", "width", "landing"] : r.type === "roof" ? ["pitch", "overhang", "thickness", "parapet"] : [];
      // a choice among words: a stair's shape, a roof's form, a wall's side
      const pick = (k, opts2) => `<label class="c3-row"><span>${esc(s["sz_" + k])}</span><select data-p="sizedpick" data-k="${k}">${opts2.map(v => `<option value="${v}"${(p[k] || opts2[0]) === v ? " selected" : ""}>${esc(s[k + "_" + v])}</option>`).join("")}</select></label>`;
      const picks = r.type === "stairs" ? pick("shape", ["straight", "L", "U"]) + pick("rail", ["bars", "glass"]) : r.type === "roof" ? pick("form", ["flat", "shed", "gable", "hip"]) : r.type === "wall" && !p.closed ? pick("justify", ["axis", "left", "right"]) : "";
      // a stair: each of its figures with its limit, and a mark (colour is not alone): right, to be looked at, wrong
      const stairLine = r.type === "stairs" ? stairLimitsHtml(o, ms) : "";
      // a stair's riser count, which sets its riser height (and its run, so that 2R+G stays right)
      const risersField = r.type === "stairs" ? (() => { const lim = stairLim(o); return `<label class="c3-row"><span>${esc(s.risers_l)}</span><input data-p="risers" data-k="risers" type="text" inputmode="numeric" value="${ms.risers}"></label><p class="c3-muted c3-risernow"><b class="${ms.riser <= lim.riser + 0.05 ? "c3-good" : lim.soft && ms.riser <= R.STAIR.riserLift + 0.05 ? "c3-warn" : "c3-bad"}">${esc(s.riser_now.replace("{r}", U.show(ms.riser, "cm", ui, 1)).replace("{l}", U.show(lim.riser, "cm", ui, 1)))}</b></p>`; })() : "";
      // a wall's type (its thickness by role), the thickness under it
      const wtype = r.type === "wall" && !opts.embed ? Object.keys(ed.WALL_TYPES).find(k => Math.abs(ed.WALL_TYPES[k] - p.thickness) < 0.01) || "custom" : null;
      const wtypeField = wtype ? `<label class="c3-row"><span>${esc(s.wall_type)}</span><select data-p="wtypeof">${[...Object.keys(ed.WALL_TYPES), "custom"].map(k => `<option value="${k}"${wtype === k ? " selected" : ""}${k === "custom" && wtype !== "custom" ? " disabled" : ""}>${esc(s["wt_" + k])}${ed.WALL_TYPES[k] ? " (" + U.show(ed.WALL_TYPES[k], ed.unit, ui) + " " + ed.unit + ")" : ""}</option>`).join("")}</select></label>` : "";
      const sc0 = scopeFor(o, twins);
      const field = (k, v) => k === "pitch" ? `<label class="c3-row"><span>${esc(LBL[k])} <small>°</small></span><input data-p="sized" data-k="${k}" type="text" inputmode="decimal" value="${U.show(v || 0, "cm", ui, 1)}"></label>`
        : `<label class="c3-row"><span>${esc(LBL[k])} <small>${esc(ed.unit)}</small></span><input data-p="sized" data-k="${k}" type="text" inputmode="decimal" value="${U.show(v || 0, ed.unit, ui)}"></label>`;
      html += `<label class="c3-row"><span>${esc(s.color)}</span><input data-p="color" type="color" value="${o.color}" data-tip="color"></label>
        ${triple("pos", s.position, o.pos)}${r.type === "stairs" || r.type === "column" ? turnField(o) : ""}
        <h3 class="c3-sub">${esc(s.sizes)} <small>${esc(s.sized_note)}</small></h3>
        ${picks}${risersField}${stairLine}${piece.map(k => field(k, ms[k] != null ? ms[k] : p[k])).join("")}
        <h3 class="c3-sub">${esc(s.type)} <small>${twins > 1 ? esc(s.twins_n.replace("{n}", twins)) : esc(s.twin_none)}</small></h3>
        ${twins > 1 && spec.perType.length ? scopeSeg(o, twins, sc0) : ""}
        ${wtypeField}${spec.perType.map(k => field(k, p[k])).join("")}
        ${r.type === "wall" ? wallDressHtml(p) : ""}
        ${r.type === "wall" && p.path.length > 2 ? `<p class="c3-muted">${esc(s.split_note)}</p><button type="button" class="c3-mini" data-act="splitwall">${esc(s.split_go)}</button>` : ""}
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
  // "Üst kata kopyala → 1. Kat (boş)" / "→ yeni kat (+6,00)": where the copy goes, from the editor when it can say
  // (copyStoreyTarget), else as copyStorey does it: a new storey on the top one
  function copyLabel(st) {
    let t = null; try { t = ed.copyStoreyTarget?.(st.id) || null; } catch { t = null; }
    if (t && t.name && !t.fresh) return s.copy_to.replace("{t}", () => t.empty ? s.copy_to_empty.replace("{n}", () => t.name) : t.name);
    const top = storeysAll().at(-1), e = t && Number.isFinite(t.elevation) ? t.elevation : top ? (top.elevation || 0) + (top.height || 300) : (st.elevation || 0) + (st.height || 300);
    return s.copy_to.replace("{t}", () => s.copy_to_new.replace("{e}", kotText(e)));
  }
  // the panel with nothing selected: the building's storeys (each a way in), its areas, the check, and what to do
  function summaryHtml() {
    const sts = storeysAll().slice().reverse(), row = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`;
    let net = 0, rooms = 0, gross = 0;
    try { const t = AR.roomTable(ed.scene); net = t.total.area; rooms = t.rows.length; } catch { /* the engine is not in yet */ }
    for (const st of sts) { try { gross += AR.grossArea(ed.scene, st.id) || 0; } catch { /* idem */ } }
    const c = ctx.audit?.counts?.(), bad = c ? (c.engel || 0) : 0, warn = c ? (c.uyari || 0) : 0;
    const auditLine = dock.has("audit") ? `<button type="button" class="c3-sumaudit" data-sum="audit"><span>${esc(s.sum_audit)}</span><b class="${bad ? "c3-bad" : warn ? "c3-warn" : "c3-good"}">${esc(c ? [bad && `${bad} ${tipsWord("bad", bad)}`, warn && `${warn} ${tipsWord("warn", warn)}`].filter(Boolean).join(", ") || s.sum_audit_ok : "…")}</b><small>${esc(s.sum_audit_go)} ›</small></button>` : "";
    return `<p class="c3-sumhint">${esc(s.sum_hint)}</p>
      <h3 class="c3-sub">${esc(s.sum_title)}</h3>
      ${sts.length ? `<ul class="c3-sumstoreys" aria-label="${esc(s.sum_storeys)}">${sts.map(st => `<li><button type="button" data-sum="enter" data-id="${esc(st.id)}" data-tipraw="${esc(s.sum_enter)}"><b>${esc(st.name)}</b><small>${esc(kotText(st.elevation || 0))} · ${esc(kotText(st.height || 300).replace(/^[+±]/, ""))} m</small></button></li>`).join("")}</ul>` : `<p class="c3-muted">${esc(s.sum_empty)}</p>`}
      ${rooms || gross ? `<table class="c3-table">${rooms ? row(s.sum_net, areaText(net)) : ""}${gross ? row(s.sum_gross, areaText(gross)) : ""}</table>` : ""}
      ${auditLine}`;
  }
  const tipsWord = (k, n) => (ui === "tr" ? { bad: "aykırılık", warn: "uyarı" } : { bad: "breach", warn: "warning" })[k] + (ui === "en" && n !== 1 ? (k === "bad" ? "es" : "s") : "");
  props.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sum]"); if (!b) return;
    if (b.dataset.sum === "enter") ed.enter(b.dataset.id); else if (b.dataset.sum === "audit") dock.open("audit");
  });
  // the limits of a stair where it stands (recipes.js STAIR; its use and the building's lift: audit.js). In a
  // lesson and in a frame the riser is held to 18, as the stair makes itself
  const stairLim = (o) => { const a = ed.scene.doc?.audit; return R.stairLimits(AR.stairUse(ed.scene, o), opts.embed || isLesson() || !!(a && a.lift)); };
  function stairLimitsHtml(o, ms) {
    const lim = stairLim(o), cm = (x) => U.show(x, "cm", ui, 1), mt = (x) => (x / 100).toFixed(2).replace(".", ui === "tr" ? "," : ".") + " m", max = (x) => s.lim_max.replace("{l}", x), min = (x) => s.lim_min.replace("{l}", x);
    const line = (label, v, limit, state) => `<tr><td>${label === s.st_riser.replace("{n}", ms.risers) && !opts.embed ? `<button type="button" class="c3-linkbtn" data-focus="risers" data-tipraw="${esc(s.riser_focus)}">${esc(label)}</button>` : esc(label)} <small>${esc(limit)}</small></td><td><b class="${{ ok: "c3-good", warn: "c3-warn", bad: "c3-bad" }[state]}">${esc(v)} ${{ ok: "✓", warn: "!", bad: "✕" }[state]}</b></td></tr>`, ok = (x, soft) => (x ? "ok" : soft ? "warn" : "bad");
    return `<table class="c3-table c3-stairfig">${line(s.st_riser.replace("{n}", ms.risers), cm(ms.riser) + " cm", max(cm(lim.riser)), ok(ms.riser <= lim.riser + 0.05, lim.soft && ms.riser <= R.STAIR.riserLift + 0.05))}${line(s.st_tread, cm(ms.tread) + " cm", min(lim.tread), ok(ms.tread >= lim.tread - 0.05))}${line("2R+G", cm(ms.blondel) + " cm", lim.lo + "-" + lim.hi, ok(ms.blondel >= lim.lo - 0.05 && ms.blondel <= lim.hi + 0.05))}${line(s.sz_width, mt(ms.width), min(mt(lim.width)), ok(ms.width >= lim.width - 0.05))}</table>`;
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
  // (a stair's riser row: to its field)
  props.addEventListener("click", (e) => { const f = e.target.closest("[data-focus]"); if (f) focusProp(f.dataset.focus); });
  // a property's field in sight and focused (ctx.focusProp: a check's finding sends the reader to the field that fixes it)
  // A riser count the stair's run cannot hold (recipes.js stairWith {err: "run", need, have, risers}): nothing changes;
  // the reader chooses, the stair as long as the count needs, or the most risers its run holds
  function runShort(o, r) {
    const len = (v) => U.show(v, ed.unit, ui) + " " + ed.unit, lim = stairLim(o), acts = [];
    const hits = ed.stairHits ? ed.stairHits(o.id, { risers: r.risers, run: r.need }) : [];
    acts.push({ label: (hits.length ? s.run_anyway : s.run_longer).replace("{m}", () => len(r.need)), run: () => { ed.setSized(o.id, { risers: r.risers, run: r.need }, "one"); toast(s.run_set.replace("{n}", r.risers).replace("{m}", len(r.need))); } });
    const had = o.recipe.params.risers || R.stairPlan(o.recipe.params).n; // (the count the stair has already is no choice: offering it would change nothing)
    for (let k = r.risers - 1; k >= 2 && k !== had; k--) { const q = R.stairWith(o.recipe.params, k, lim); if (q.err === "risers") break; if (!q.err) { acts.push({ label: s.run_fit.replace("{n}", k), run: () => { ed.setSized(o.id, { risers: q.risers, run: q.run }, "one"); toast(s.run_set.replace("{n}", q.risers).replace("{m}", len(q.run))); } }); break; } }
    // (a longer stair that would run through a wall is said before it is chosen; the shorter choice comes first then)
    if (hits.length && acts.length > 1) acts.push(acts.shift());
    toast(s.run_short.replace("{n}", r.risers).replace("{a}", () => len(r.have)).replace("{b}", () => len(r.need)) + (hits.length ? " " + s.run_clash.replace("{w}", () => hits.join(", ")) : ""), { tone: "warn", actions: acts, ms: hits.length ? 16000 : 12000 });
  }
  function focusProp(name) {
    showProps(); const f = props.querySelector(`[data-k="${name}"], [data-p="${name}"]`); if (!f) return false;
    // (a stair's riser count with its figures under it, Rıht / Basamak / 2R+G / Genişlik: both in sight)
    const with_ = name === "risers" ? props.querySelector(".c3-stairfig") : null;
    with_?.scrollIntoView({ block: "nearest" }); f.scrollIntoView({ block: "nearest" }); f.focus({ preventScroll: true }); f.select?.(); return true;
  }
  // the storey things belong to, to be changed (not for a guest of a wall, a part, or what belongs to the plot)
  const IN_STOREY = new Set(["wall", "slab", "room", "column", "beam", "stairs", "roof", "furniture", "plant", "object", "shape", "group", "assembly"]);
  function storeyField(objs) {
    const sts = ed.scene.objects.filter(x => x.kind === "storey").sort((a, b) => (b.elevation || 0) - (a.elevation || 0)), par = (o) => ed.scene.objects.find(x => x.id === o.parent);
    if (opts.embed || !sts.length || !objs.length || !objs.every(o => IN_STOREY.has(o.kind) && !o.host && (!o.parent || par(o)?.kind === "storey"))) return "";
    const at = [...new Set(objs.map(o => o.parent || ""))], one = at.length === 1 ? at[0] : null;
    return `<label class="c3-row" data-tipraw="${esc(s.storey_of_tip)}"><span>${esc(s.storey_of)}</span><select data-p="storeyof">${one == null ? `<option value="?" selected>${esc(s.storey_mixed)}</option>` : ""}${sts.map(x => `<option value="${x.id}"${one === x.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}<option value=""${one === "" ? " selected" : ""}>${esc(s.storey_none)}</option></select></label>`;
  }
  // how far it is turned seen from above
  const turnField = (o) => (o.kind === "storey" ? "" : `<label class="c3-row"><span>${esc(s.rotation)}</span><input data-p="turn" type="text" inputmode="decimal" value="${fmt(Math.round((((o.rot[2] % 360) + 360) % 360) * 100) / 100).replace(".", ui === "tr" ? "," : ".")}"></label>`);
  function triple(key, label, v) {
    const dec = (x) => (key === "rot" ? fmt(x).replace(".", ui === "tr" ? "," : ".") : U.show(x, ed.unit, ui));
    const axes = ["X", "Y", "Z"];
    return `<div class="c3-row"><span>${esc(label)}${key === "rot" ? "" : ` <small>${esc(ed.unit)}</small>`}</span><div class="c3-xyz">${[0, 1, 2].map(k => `<label><i>${axes[k]}</i><input data-p="${key}" data-k="${k}" type="text" inputmode="decimal" value="${dec(v[k])}" aria-label="${esc(label)} ${axes[k]}"></label>`).join("")}</div></div>`;
  }
  props.addEventListener("change", (e) => {
    const inp = e.target, p = inp.dataset.p, sel = ed.selection.length ? ed.selection : storeyIn() ? [{ id: ed.inside }] : [];
    if (!p) return;
    if (p === "storeyof") { if (inp.value !== "?" && !ed.toStorey([...new Set(sel.map(x => x.id))], inp.value)) drawProps(); return; }
    if (p === "wtype") { ed.setWallOpts({ type: inp.value }); drawProps(); return; }
    if (p === "wthick") { const v = U.parseLength(inp.value, ed.unit); if (v != null && v > 0) ed.setWallOpts({ thickness: v }); drawProps(); return; }
    if (p === "plopt") {
      const k = inp.dataset.k, v = DOOR_OPTIONS[k] || k === "shape" ? inp.value : k === "panes" ? Math.max(1, Math.min(6, Math.round(U.parseNumber(inp.value) || 0))) : U.parseLength(inp.value, ed.unit);
      if (v != null && (typeof v === "string" || v > 0 || (k === "sill" && v === 0))) (ed.tool === "column" ? ed.setColumnOpts : ed.setPlaceOpts)({ [k]: v }); else toast(s.bad_size, true);
      drawProps(); return;
    }
    if (p === "parcel") {
      // (an empty limit is no limit, an empty kot follows the ground; a corner plot has two edges on roads)
      const k = inp.dataset.k, open = ["taks", "kaks", "hmax", "kot"].includes(k), v = !inp.value.trim() ? null : ["front", "side", "rear", "hmax", "kot"].includes(k) ? U.parseLength(inp.value, ed.unit) : U.parseNumber(inp.value);
      if (!sel.length) return;
      if (k === "frontEdge") { const on = [...props.querySelectorAll('[data-k="frontEdge"]:checked')].map(x => Number(x.value)); ed.setRecipeParams(sel[0].id, { frontEdge: on.length > 1 ? on : on[0] ?? null }); }
      else if (!inp.value.trim() ? open : v != null && (v >= 0 || k === "kot")) ed.setRecipeParams(sel[0].id, { ...(["front", "side", "rear"].includes(k) ? { assumed: null } : {}), [k]: open && k !== "kot" && !(v > 0) ? null : v });
      drawProps(); return;
    }
    if (p === "sizedpick") { if (sel.length) ed.setSized(sel[0].id, { [inp.dataset.k]: inp.value }, "one"); return; }
    if (p === "many") {
      const k = inp.dataset.k, v = U.parseLength(inp.value, ed.unit), ids = sel.map(x => x.id);
      if (v == null || v < 0 || (v === 0 && k !== "sill")) { drawProps(); toast(s.bad_size, true); return; }
      // (a sill moves its own window)
      if (k === "sill") { ed.oneStep(() => ids.forEach(id => ed.setItemParams(id, { sill: v }, "one"))); ed.select(ids); } else ed.setSizeMany(ids, { [k]: v });
      return;
    }
    if (p === "north") { const v = U.parseNumber(inp.value); if (!inp.value.trim()) { if (ed.northGiven) ed.setNorth(null); return; } if (v != null) ed.setNorth(v); return; }
    if (p === "gleft" || p === "gright") { const v = U.parseLength(inp.value, ed.unit); if (v != null && sel.length) ed.setGuestOffset(sel[0].id, p === "gleft" ? "left" : "right", v); return; }
    if (p === "centre") {
      const vals = [...props.querySelectorAll('[data-p="centre"]')].map(x => U.parseLength(x.value, ed.unit));
      if (vals.every(x => x != null)) ed.moveSelectionTo(vals);
      return;
    }
    const o = sel.length === 1 && (ed.mode === "object" || !ed.selection.length) ? ed.scene.objects.find(x => x.id === sel[0].id) : null;
    if (!o) return;
    if (p.startsWith("attr")) {
      const r = AP.change(o, inp, { S, lang: ui, unit: ed.unit });
      if (r && r.say !== undefined) { if (r.say) toast(r.say, true); drawProps(); return; }
      ed.setAttrs(o.id, r); return;
    }
    if (p === "name") { const n = inp.value.trim(); if (n) ed.edit(o.id, (x) => { x.name = SC.uniqueName(ed.scene.objects.filter(y => y !== x), n.slice(0, 60)); }); return; }
    if (p === "kind") { ed.setKind(o.id, inp.value); return; }
    if (p === "color") { ed.edit(o.id, (x) => { x.color = inp.value; }); return; }
    if (p === "elevation" || p === "sheight") {
      const v = U.parseLength(inp.value, ed.unit);
      if (v == null) { drawProps(); toast(s.bad_size, true); return; }
      // the storeys above follow (a chain), and what reached the slab above grows with it
      if (p === "sheight") ed.setStorey(o.id, { height: v });
      else ed.setStorey(o.id, { elevation: v });
      return;
    }
    if (p === "sized") {
      const k = inp.dataset.k, v = k === "pitch" ? U.parseNumber(inp.value) : U.parseLength(inp.value, ed.unit);
      if (v == null || v < 0 || (v === 0 && !["landing", "parapet", "overhang"].includes(k))) { drawProps(); toast(s.bad_size, true); return; }
      const r = o.recipe, spec = R.RECIPES[r.type], twins = ed.instancesOf(o), scope = scopeFor(o, twins);
      if (k === "length") {
        // the wall's far end moves along it
        const [a, b] = r.params.path, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        ed.setSized(o.id, { path: [a, [a[0] + (b[0] - a[0]) * v / L, a[1] + (b[1] - a[1]) * v / L]] }, scope);
      } else { ed.setSized(o.id, { [k]: v }, spec.perType.includes(k) ? scope : "one"); if (spec.perType.includes(k) && scope === "all") twinsSaid(o, twins); }
      return;
    }
    if (p === "wtypeof") {
      const v = ed.WALL_TYPES[inp.value]; if (!v) { drawProps(); return; }
      const twins = ed.instancesOf(o), scope = scopeFor(o, twins); ed.setSized(o.id, { thickness: v }, scope); if (scope === "all") twinsSaid(o, twins); return;
    }
    if (p === "risers") {
      const r = R.stairWith(o.recipe.params, U.parseNumber(inp.value), stairLim(o));
      if (r.err === "run") { runShort(o, r); drawProps(); return; }
      if (r.err) { toast(s.risers_bad.replace("{a}", r.min).replace("{b}", r.max), true); drawProps(); return; }
      ed.setSized(o.id, { risers: r.risers, run: r.run }, "one");
      toast(s.run_set.replace("{n}", r.risers).replace("{m}", U.show(r.run, ed.unit, ui) + " " + ed.unit));
      return;
    }
    if (p === "libw") { const twins = ed.instancesOf(o), scope = scopeFor(o, twins); ed.setItemParams(o.id, { [inp.dataset.k]: inp.value }, scope); if (scope === "all") twinsSaid(o, twins); return; }
    if (p === "lib") {
      const k = inp.dataset.k, COUNTS = ["panes", "seats", "doors", "shelves", "steps", "seed"];
      const v = COUNTS.includes(k) ? num(inp.value) : U.parseLength(inp.value, ed.unit);
      if (v == null || v < 0 || (v === 0 && k !== "seed")) { drawProps(); toast(s.bad_size, true); return; }
      const twins = ed.instancesOf(o), scope = scopeFor(o, twins); ed.setItemParams(o.id, { [k]: v }, scope); if (scope === "all") twinsSaid(o, twins);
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
    if (p === "turn") { const v = inp.value.trim() ? num(inp.value) : null; if (v == null) drawProps(); else if (Math.abs(v - o.rot[2]) > 1e-6) ed.rotateBy("z", v - o.rot[2], o.id); return; }
    const vals = [...props.querySelectorAll(`[data-p="${p}"]`)].map(x => (p === "rot" ? num(x.value) : U.parseLength(x.value, ed.unit)));
    if (vals.some(x => x == null)) { drawProps(); toast(s.bad_size, true); return; }
    // a thing with parts or guests moves and turns with them
    if (p === "pos") { ed.moveBy(M.sub(vals, o.pos), o.id); return; }
    if (p === "rot" && (K.KINDS[K.kindOf(o.kind)].container || ed.scene.objects.some(x => x.host === o.id))) { [0, 1, 2].forEach(i => { if (vals[i] !== o.rot[i]) ed.rotateBy("xyz"[i], vals[i] - o.rot[i], o.id); }); return; }
    if (p === "size") ed.setSize(o.id, vals);
    else ed.edit(o.id, (x) => { x[p] = vals; });
  });
  props.addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); e.stopPropagation(); });
  // the attributes' fold: open or closed stays over a redraw; adding and removing one
  props.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.c3-attrs")) AP.toggled(e.target); }, true);
  props.addEventListener("click", (e) => {
    const add = e.target.closest("[data-attr-add]"), rm = e.target.closest("[data-attr-rm]");
    if (!add && !rm) return;
    const o = ed.selection.length === 1 ? ed.scene.objects.find(x => x.id === ed.selection[0].id) : null;
    if (!o) return;
    const r = add ? AP.added(o, { S, lang: ui }) : AP.removed(o, rm.dataset.attrRm, { S, lang: ui });
    if (r && r.say) { toast(r.say, true); return; }
    ed.setAttrs(o.id, r);
    if (add) requestAnimationFrame(() => { const f = props.querySelector(".c3-attr:last-of-type [data-p='attrname']"); if (f) { f.focus(); f.select(); } });
  });

  // ---------- tools a lesson allows (data-tools) ----------
  // the tool set chosen in the toolbar (kept in this browser); a lesson's own tools come first
  let lessonTools = null, toolset;
  const storedSet = () => (TOOLSETS[localStore("toolset")] !== undefined ? localStore("toolset") : "arch");
  toolset = storedSet();
  const setSel = $(".c3-set");
  setSel.value = toolset;
  setSel.addEventListener("change", () => { toolset = setSel.value; if (!opts.embed && !lessonAll) localStore("toolset", toolset); limitTools(lessonTools); ed.canvas.focus({ preventScroll: true }); });
  // (a lesson that names no tools has them all, whatever set the reader works with)
  let lessonAll = false;
  function limitTools(allow, lesson = lessonAll) {
    const all = !!lesson && !(allow && allow.length); if (all !== lessonAll) { lessonAll = all; if (all && toolset !== "all") { toolset = "all"; setSel.value = "all"; } else if (!all) { toolset = opts.embed ? "arch" : storedSet(); setSel.value = toolset; } }
    lessonTools = allow && allow.length ? allow : null;
    // a lesson's tools, else the chosen set (all: everything); a frame and a lesson keep the old architect's rail
    const listOf = (k) => (k === "arch" && (opts.embed || isLesson()) ? ARCH_OLD : TOOLSETS[k]);
    const set = lessonTools ? new Set(lessonTools) : listOf(toolset) ? new Set(listOf(toolset)) : null;
    // a frame with no tools named keeps the toolbar it was published with
    if (opts.embed && !lessonTools && set) { PLACE.forEach(k => set.delete(k)); if (toolset === "arch") set.delete("parcel"); }
    setSel.hidden = !!lessonTools; { const c = $(".c3-setcap"); if (c) c.hidden = setSel.hidden; }
    // the rail in the order of its set (the architect's), its groups lined off; else as it was laid out
    railOrder(!lessonTools && listOf(toolset) === TOOLSETS.arch ? TOOLSETS.arch : null);
    // the selection modes (object, face, edge, point) only with every tool shown, or when a lesson names them
    $(".c3-modes").hidden = !!set && !(lessonTools && lessonTools.some(a => a.startsWith("mode")));
    ed.wholeOnly = $(".c3-modes").hidden && !lessonTools && !opts.embed;
    $$(".c3-tools .c3-b").forEach(b => { b.hidden = (!!set && !set.has(b.dataset.act) && b.dataset.act !== "select") || (!set && !!opts.embed && PLACE.includes(b.dataset.act)) || (b.dataset.act === "draw" && (!set || !!lessonTools)); });
    // (the lessons already out call extrude "Uzat"; with "extend" beside it that would be two of one name)
    { const x = $('.c3-tools [data-act="extrude"] span'); if (x) x.textContent = lessonTools && !set.has("extend") ? s.extrude_lesson : tips.extrude[0].replace(/ \(.*\)$/, ""); }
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
    lessonNow();
    railFits();
  }
  // the rail's buttons put in the order of a set ("|": a line between groups), or back where they were laid out
  const railEl = $(".c3-tools"), railHome = [...railEl.children];
  function railOrder(order) {
    railEl.querySelectorAll("hr[data-sep]").forEach(h => h.remove());
    if (!order) { if (railEl.dataset.ordered) { railHome.forEach(x => railEl.append(x)); delete railEl.dataset.ordered; } return; }
    const first = [...railEl.querySelectorAll(".c3-setcap, .c3-set")], placed = new Set(first);
    for (const k of order) {
      if (k === "|") { const h = document.createElement("hr"); h.dataset.sep = "1"; first.push(h); continue; }
      const b = railEl.querySelector(`.c3-b[data-act="${k}"]`); if (b) { first.push(b); placed.add(b); }
    }
    for (const x of [...first, ...railHome.filter(x => !placed.has(x) && !x.matches(".c3-railmore")), railEl.querySelector(".c3-railmore")]) if (x) railEl.append(x);
    railEl.dataset.ordered = "1";
  }
  // taller than the window: a fade and a cue at its foot, until it is scrolled to the end
  function railFits() { const more = railEl.scrollHeight > railEl.clientHeight + 2 && railEl.scrollTop + railEl.clientHeight < railEl.scrollHeight - 4; railEl.classList.toggle("c3-railover", more); }
  railEl.addEventListener("scroll", railFits, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(railFits).observe(railEl);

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
    lessonNow();
    ed.resize();
    runChecks();
    // area and zoning rules need the geometry engine: loaded, then checked again
    const mine = rules;
    prepare(rules).then(() => { if (rules === mine) runChecks(); }, () => { });
  }
  function state() {
    return { scene: ed.scene, unit: taskUnit, selected: ed.mode === "object" ? ed.selectedObjects().map(o => o.name) : [], view: ed.view, views: ed.views, exported: ed.exported, section: ed.sectionInfo() };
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
  // a section moved or taken away is no change to the scene: the rules about it are checked again by themselves
  ed.on("section", () => { if (rules.some(r => r.fn === "section")) runChecks(); });

  // first state
  ed.setNav(opts.nav || (!opts.embed && localStore("nav")) || "easy");
  drawSteps();
  ed.setTool("select");
  ed.setMode("object");
  drawList(); drawProps();
  $('[data-act="undo"]').disabled = $('[data-act="redo"]').disabled = true;
  ctx = { ed, get ui() { return ui; }, get s() { return s; }, get tips() { return tips; }, lang: I.lang, onLang: (fn, o) => I.onLangChange(fn, o), root, view, opts, dock, ...extra, toast, esc, icon, shapeNames, fileBase, drawProps, showProps, freeView, drawList, areaText, volText, kotText, sizeText, download: X.download, runStep, phaseLabel, allowed, reportExport, get lesson() { return isLesson(); }, ready: false };
  // (project.js: the first page's card)
  ctx.openExample = openExample; ctx.examples = EXAMPLES; ctx.phaseWhy = tlWhy;
  // the building's film for the others (the hand-in panel lists its video), a property's field, a storey's plan
  ctx.film = { play: () => runStep("watch"), video: () => openFilm(null), finished: () => { if (!tl.hidden) tlClose(); else ed.setPhase(99); } };
  ctx.focusProp = focusProp; ctx.goStorey = goStorey;
  // (tour.js: the language chosen on its first card goes the settings' way: kept, then opts.onLang)
  // (the same way back as the settings: when the switch does not happen, the stored choice goes back to this page's)
  ctx.setLang = (v, back) => { localStore("lang", v); opts.onLang?.(v, () => { localStore("lang", ui); back?.(); }); };
  if (!opts.embed) {
    extra.commands.push({ id: "film", get title() { return s.film_cmd; }, get group() { return tips.structure[0]; }, more: "video film yapım inşaat şantiye construction build", when: () => !isLesson(), run: () => runStep("watch") },
      { id: "film_video", get title() { return s.film_video; }, get group() { return tips.structure[0]; }, more: "video film mp4 indir download yapım", when: () => !isLesson(), run: () => openFilm(null) });
    // the summary with nothing selected follows the check's count
    dock.onSteps(() => { if (!ed.selection.length && !storeyIn()) drawProps(true); });
  }
  // the selection bar stands under the view bar, however many rows that has
  { const vt = $(".c3-vtop"); if (vt && window.ResizeObserver) new ResizeObserver(() => view.style.setProperty("--vtop", vt.offsetHeight + "px")).observe(vt); }
  // the film's button on the view bar, after the panels views.js puts there
  function placeFilm() {
    const bar = $(".c3-views"); if (!bar || bar.querySelector("[data-film]")) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "c3-vwbtn c3-filmbtn"; b.dataset.film = "1"; b.dataset.tipraw = s.film_tip; b.setAttribute("aria-label", s.film_btn); b.dataset.tTipraw = "film_tip"; b.dataset.tAria = "film_btn";
    b.innerHTML = icon("film") + `<span data-t="film_btn">${esc(s.film_btn)}</span>`; b.addEventListener("click", () => runStep("watch"));
    bar.insertBefore(b, bar.querySelector('[data-act="frame"]')); fitChips();
  }
  // when they are in: the old buttons for the docks that are not there, and the properties with the new sections
  if (!opts.embed) ctx.loading = loadFeatures(ctx).then(() => { featuresIn = true; placeFilm(); showOld(); drawList(); drawProps(true); drawChips(); stepsBadge(); });
  showOld();
  // ---------- over a reload of the page (the language changed): the reader's place (main.js, keep.js) ----------
  // What is looked at (the camera, plan or perspective, the section, the walls' view, the phase, the filter: the
  // editor's captureView), where the reader is, the selection and its mode, the tool, the grid, the open panel and
  // what each part keeps (ctx.keep), the scroll of the panels. The undo steps are main.js's.
  const scrolls = () => ({ dock: $(".c3-dockpanel:not([hidden]) .c3-dockbody")?.scrollTop || 0, tree: $(".c3-treebox")?.scrollTop || 0, ol: $(".c3-ol")?.scrollTop || 0, props: $(".c3-propbox")?.scrollTop || 0 });
  function keepState() {
    const st = { view: ed.captureView(), inside: ed.inside, mode: ed.mode, selection: ed.selection.map(x => (x.kind ? { id: x.id, kind: x.kind, key: x.key } : { id: x.id })), tool: ed.tool, grid: ed.gridMode,
      place: ed.tool === "place" && ed.placing ? { type: ed.placing.type, params: ed.placing.params } : null, timeline: !tl.hidden,
      dock: dock.current, scroll: scrolls(), parts: {} };
    for (const [id, k] of keepers) { try { const v = k.get(); if (v !== undefined) st.parts[id] = JSON.parse(JSON.stringify(v)); } catch (e) { console.warn("keep " + id, e); } }
    return st;
  }
  // back to it: each piece on its own, what has gone since (a storey, a thing, a panel) passed over
  function restoreState(st) {
    if (!st || typeof st !== "object") return;
    const step = (f) => { try { f(); } catch (e) { console.warn("restore", e); } };
    const has = (id) => typeof id === "string" && ed.scene.objects.some(o => o.id === id);
    step(() => ed.applyView(st.view));
    step(() => { const id = has(st.inside) ? st.inside : ""; if (id !== ed.inside) ed.enter(id); });
    step(() => { if (["on", "off", "auto"].includes(st.grid) && st.grid !== ed.gridMode) ed.setGrid(st.grid); });
    // (the tool before the selection: a face tool takes the faces' mode, and empties the selection)
    step(() => { if (st.tool === "place" && st.place && st.place.type) ed.startPlace(st.place.type, st.place.params || {}); else if (typeof st.tool === "string" && /^[a-z_]+$/.test(st.tool) && st.tool !== "place" && st.tool !== ed.tool) ed.setTool(st.tool); });
    step(() => {
      const list = (Array.isArray(st.selection) ? st.selection : []).filter(x => x && has(x.id));
      if (st.mode && st.mode !== "object" && list.length && list.every(x => x.kind)) ed.selectComponents(list);
      else { if (["object", "face", "edge", "vertex"].includes(st.mode) && st.mode !== ed.mode) ed.setMode(st.mode); if (list.length) { if (st.mode === "object" || !st.mode) ed.select(list.map(x => x.id)); } }
    });
    step(() => { if (st.timeline && !isLesson() && tl.hidden && st.view && st.view.phase && st.view.phase < 99) { tlBuild(); tl.hidden = false; ed.setSiteGhost(true); tlSet(st.view.phase); } });
    for (const [id, k] of keepers) if (st.parts && id in st.parts) step(() => k.set(st.parts[id]));
    step(() => { if (st.dock && dock.has(st.dock) && dock.current !== st.dock) dock.open(st.dock); else if (!st.dock && dock.current) dock.close(); });
    // (the panels draw in the next frames: their scroll after them)
    const sc = st.scroll || {}, put = () => { for (const [k, sel] of [["dock", ".c3-dockpanel:not([hidden]) .c3-dockbody"], ["tree", ".c3-treebox"], ["ol", ".c3-ol"], ["props", ".c3-propbox"]]) { const el = $(sel); if (el && sc[k] > 0) el.scrollTop = sc[k]; } };
    requestAnimationFrame(() => requestAnimationFrame(put)); setTimeout(put, 400);
  }
  // ---------- the language changed in place (main.js, i18n-live.js): the shell's words, all it has drawn ----------
  // What it holds stays as it is: the scene, the selection, the tool, the camera, the open panel and menu, the undo
  // steps. The marked elements take their words again (data-t, I.apply); what was drawn from words is drawn again by
  // the same functions that drew it; an open menu is filled again in its place, the focus where it was (the language
  // <select> of the settings). The modules (features.js) follow by their own onLang, after this (ORDER.panel).
  const TOGGLES = { settings: toggleMenu, library: toggleLibrary, open_json: toggleOpen, draw: toggleDraw, filemenu: toggleFile, helpmenu: toggleHelp, stepsmenu: toggleStepsMenu, tostorey: toggleToStorey, structure: toggleStructure, style: toggleStyle, sheet: toggleSheet };
  const FOCUS_KEYS = ["set", "act", "item", "help", "dockgo", "sg", "sset", "sview", "ts", "st", "example", "openfile", "openmine"];
  const focusKey = (el) => { const k = el && FOCUS_KEYS.find(x => el.dataset?.[x] != null); return k ? `[data-${k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())}="${CSS.escape(el.dataset[k])}"]` : ""; };
  async function refill(p) {
    const f = TOGGLES[p.act], b = p.from; if (!f || !b || !b.isConnected) { p.close(); return; }
    const had = p.el.contains(document.activeElement) ? focusKey(document.activeElement) : "", keep = p.keep, find = p.el.querySelector("input[type=search]")?.value || "", top = p.el.scrollTop;
    p.close(); await f(b); p.keep = keep;
    if (find) { const i = p.el.querySelector("input[type=search]"); if (i) { i.value = find; i.dispatchEvent(new Event("input", { bubbles: true })); } }
    p.el.scrollTop = top;
    if (had) p.el.querySelector(had)?.focus({ preventScroll: true });
  }
  function tlRelabel() {
    const n = tlAt(), speed = tl.querySelector("[data-tl-speed]")?.value, had = tl.contains(document.activeElement) ? focusKey(document.activeElement) || (document.activeElement.dataset.tl ? `[data-tl="${document.activeElement.dataset.tl}"]` : "") : "";
    tlBuild();
    const N = tlCount(); tl.querySelector("[data-tl-range]").value = n; if (speed) tl.querySelector("[data-tl-speed]").value = speed;
    tl.querySelectorAll("[data-tl-go]").forEach(b => b.classList.toggle("on", Number(b.dataset.tlGo) <= n));
    const cap = tl.querySelector(".c3-tl-cap"); cap.querySelector("b").textContent = n + " / " + N; cap.querySelector("span").textContent = tlCaption(n).replace(/^\d+\.\s*/, ""); cap.querySelector("small").textContent = tlWhy(n);
    const pb = tl.querySelector(".c3-tl-play"); pb.innerHTML = tlPlaying ? IC.pause : IC.play; pb.dataset.tipraw = tlPlaying ? s.tl_pause : n >= N ? s.tl_replay : s.tl_play;
    if (had) tl.querySelector(had)?.focus({ preventScroll: true });
  }
  function relabel() {
    const step = (f) => { try { f(); } catch (e) { console.error("language", e); } };
    hideTip();
    step(() => I.apply(root));
    step(() => { const h = $(".c3-treebox > h2"); if (h && h.firstChild && h.firstChild.nodeType === 3) h.firstChild.nodeValue = s.tree + " "; });
    step(() => { const x = $('.c3-tools [data-act="extrude"] span'); if (x) x.textContent = lessonTools && !lessonTools.includes("extend") ? s.extrude_lesson : tips.extrude[0].replace(/ \(.*\)$/, ""); });
    step(() => { dock.setCloseLabel(UIW.close(ui)); if (!opts.embed) { dock.retitle("frame", { title: tips.structure[0], tip: tips.structure[1] }); dock.retitle("out"); } });
    // (a toast of plain words would stay in the language it was said in: it goes; one of words that follow stays)
    step(() => {
      if (toastEl.hidden) return;
      if (!toastSays) { toastEl.hidden = true; clearTimeout(toastTimer); return; }
      toastEl.querySelector("span").textContent = toastText(toastSays.text);
      toastEl.querySelectorAll(".c3-toastbtn").forEach((b, i) => { const l = toastSays.acts[i]?.label; b.textContent = typeof l === "function" ? l() : l; });
    });
    // (the "open in compu.tr" badge of a frame: its words in place, the same element, wherever it sits)
    step(() => { const a = $(".c3-open"); if (!a) return; a.setAttribute("aria-label", s.open_title); const w = a.querySelector(":scope > span"); if (w) w.innerHTML = openWords(); });
    step(() => setHint(hintNow));
    step(drawSteps); step(showSecBar); step(drawList); step(() => { keepWall = ed.drawing ? !!props.querySelector(".c3-wallopts") : null; try { drawProps(); } finally { keepWall = null; } }); step(drawChips); step(stepsBadge);
    step(() => { if (root.dataset.sheet === "steps") toggleSheetOf("steps"); });
    step(() => {
      if (!stDock) return;
      const open = [...stDock.querySelectorAll("details")].map(d => d.open), top = stDock.scrollTop;
      stDock.innerHTML = stDockHtml(); stDock.querySelectorAll("details").forEach((d, i) => { d.open = !!open[i]; }); stDock.scrollTop = top;
      stState();
    });
    step(() => { if (!tl.hidden) tlRelabel(); });
    step(() => runChecks());
    for (const p of popups) if (!p.el.hidden) refill(p).catch(e => console.error("language", e));
    step(() => ed.invalidate());
  }
  offLang.push(I.onLangChange(relabel, { order: I.ORDER.shell }));
  return { ed, ctx, setTask, setStart, runChecks, limitTools, toast, state, shapeNames, drawSteps, keepState, restoreState, busyJobs: () => extra.busy.map(f => { try { return f() || ""; } catch { return ""; } }).filter(Boolean), setOpenLink(href) { const a = $(".c3-open"); if (a) a.href = href; },
    get checked() { return shown; }, set checked(v) { shown = !!v; } };
}

export function localStore(k, v) {
  try {
    if (v === undefined) return localStorage.getItem("compu3d:" + k);
    localStorage.setItem("compu3d:" + k, v);
  } catch { return null; }
}
