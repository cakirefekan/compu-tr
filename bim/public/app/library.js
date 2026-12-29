// The tool's own family library (p1-spec.md §9): the system families every project has, and the loadable families
// a project loads on demand. Plain data; names are strings.js keys (shown in TR or EN). Materials are named by
// their library key here; a project gets its own material ids (model.js).
export const MATERIALS = [
  { key: "concrete", name: "mat.concrete", color: "#b8b5ad" },
  { key: "brick", name: "mat.brick", color: "#b5653f" },
  { key: "plaster", name: "mat.plaster", color: "#e8e2d6" },
  { key: "screed", name: "mat.screed", color: "#a8a49c" },
  { key: "timber", name: "mat.timber", color: "#b48a5a" },
  { key: "glass", name: "mat.glass", color: "#9cc7d8" },
  { key: "steel", name: "mat.steel", color: "#7c858c" },
  { key: "insulation", name: "mat.insulation", color: "#e9d36b" },
  { key: "gypsum", name: "mat.gypsum", color: "#f1efe9" },
];

const layer = (fn, material, thickness, core = false) => ({ function: fn, material, thickness, core });

// system families: one per template, always in a project, never deleted
export const SYSTEM = [
  { libId: "sys.wall", category: "wall", template: "wall", name: "fam.wall.basic", types: [
    { name: "type.wall.brick19", values: { function: "exterior", structural: true }, layers: [layer("structure", "brick", 19, true)] },
    { name: "type.wall.brick19plaster", values: { function: "exterior", structural: true }, layers: [layer("finish1", "plaster", 2), layer("structure", "brick", 19, true), layer("finish1", "plaster", 2)] },
    { name: "type.wall.partition10", values: { function: "interior" }, layers: [layer("finish1", "gypsum", 1.25), layer("thermal", "insulation", 7.5, true), layer("finish1", "gypsum", 1.25)] },
  ] },
  { libId: "sys.floor", category: "floor", template: "floor", name: "fam.floor", types: [
    { name: "type.floor.rc15", values: { structural: true }, layers: [layer("finish1", "screed", 5), layer("structure", "concrete", 15, true)] },
  ] },
  { libId: "sys.ceiling", category: "ceiling", template: "ceiling", name: "fam.ceiling", types: [
    { name: "type.ceiling.suspended2", values: {}, layers: [layer("finish1", "gypsum", 2, true)] },
  ] },
  { libId: "sys.roof", category: "roof", template: "roof", name: "fam.roof", types: [
    { name: "type.roof.timber20", values: {}, layers: [layer("structure", "timber", 20, true)] },
  ] },
  { libId: "sys.stair", category: "stair", template: "stair.straight", name: "fam.stair", types: [{ name: "type.stair.concrete", values: { material: "concrete" } }] },
  { libId: "sys.ramp", category: "ramp", template: "ramp.straight", name: "fam.ramp", types: [{ name: "type.ramp.concrete", values: { material: "concrete" } }] },
  { libId: "sys.railing", category: "railing", template: "railing.simple", name: "fam.railing", types: [{ name: "type.railing.steel100", values: { railingHeight: 100, material: "steel" } }] },
  { libId: "sys.level", category: "level", template: "level", name: "fam.level", types: [{ name: "type.level.head", values: {} }] },
  { libId: "sys.grid", category: "grid", template: "grid", name: "fam.grid", types: [{ name: "type.grid.bubble", values: {} }] },
  { libId: "sys.room", category: "room", template: "room", name: "fam.room", types: [{ name: "type.room", values: {} }] },
  { libId: "sys.separation", category: "separation", template: "separation", name: "fam.separation", types: [{ name: "type.separation", values: {} }] },
  { libId: "sys.opening.wall", category: "opening", template: "opening.wall", name: "fam.opening.wall", types: [{ name: "type.opening.wall", values: {} }] },
  { libId: "sys.opening.shaft", category: "opening", template: "opening.shaft", name: "fam.opening.shaft", types: [{ name: "type.opening.shaft", values: {} }] },
  // P2a (B): annotation families (p2a-spec.md §2.3): text, dimensions, detail lines (line styles as types), filled
  // and masking regions, insulation, model text. A project made before them gets them on first use (model.js
  // ensureFamily).
  { libId: "sys.text", category: "text", template: "text", name: "fam.text", types: [
    { name: "type.text.25", values: { size: 2.5 } },
    { name: "type.text.35", values: { size: 3.5 } },
    { name: "type.text.5b", values: { size: 5, bold: true } },
  ] },
  { libId: "sys.dimension", category: "dimension", template: "dimension", name: "fam.dimension", types: [
    { name: "type.dim.slash", values: { tick: "slash" } },
    { name: "type.dim.arrow", values: { tick: "arrow", digits: 1, unit: "cm" } },
  ] },
  { libId: "sys.detailline", category: "detailline", template: "detailline", name: "fam.detailline", types: [
    { name: "type.line.thin", values: { weight: 1 } },
    { name: "type.line.medium", values: { weight: 3 } },
    { name: "type.line.wide", values: { weight: 6 } },
    { name: "type.line.dashed", values: { weight: 2, dash: "dash" } },
  ] },
  { libId: "sys.region", category: "region", template: "region", name: "fam.region", types: [
    { name: "type.region.solid", values: { pattern: "solid", color: "#9a9a9a" } },
    { name: "type.region.diagonal", values: { pattern: "diagonal" } },
    { name: "type.region.cross", values: { pattern: "cross" } },
    { name: "type.region.dots", values: { pattern: "dots" } },
  ] },
  { libId: "sys.masking", category: "region", template: "region", name: "fam.masking", types: [{ name: "type.region.masking", values: { pattern: "none", masking: true, weight: 1 } }] },
  { libId: "sys.insulation", category: "insulation", template: "insulation", name: "fam.insulation", types: [{ name: "type.insulation", values: {} }] },
  { libId: "sys.modeltext", category: "modeltext", template: "modeltext", name: "fam.modeltext", types: [{ name: "type.modeltext.30", values: { textHeight: 30, depth: 5 } }] },
  // P2b (p2b-spec.md §2.2): viewports (three types: their titles), schedules placed on sheets, revision clouds. Not
  // in a new project: installed on first use (SHEET_SYSTEM, model.js ensureFamily)
  { libId: "sys.viewport", category: "viewport", template: "viewport", name: "fam.viewport", types: [
    { name: "type.viewport.titleLine", values: {} },
    { name: "type.viewport.titleOnly", values: { extLine: false } },
    { name: "type.viewport.noTitle", values: { title: "none", extLine: false } },
  ] },
  { libId: "sys.schedview", category: "schedview", template: "schedview", name: "fam.schedview", types: [{ name: "type.schedview", values: {} }] },
  { libId: "sys.revcloud", category: "revcloud", template: "revcloud", name: "fam.revcloud", types: [{ name: "type.revcloud", values: {} }] },
].map(f => ({ ...f, kind: "system" }));
// the annotation system families a new project carries (and an older one gets on first use)
export const ANNOT_SYSTEM = ["sys.text", "sys.dimension", "sys.detailline", "sys.region", "sys.masking", "sys.insulation", "sys.modeltext"];
// (P2b) the sheet system families: installed on first use only, so that a new project's ids stay as P2a made them
export const SHEET_SYSTEM = ["sys.viewport", "sys.schedview", "sys.revcloud"];

// loadable families: in the library, copied into a project by loadFamily
export const LOADABLE = [
  { libId: "door.single", category: "door", template: "door.single", name: "fam.door.single", types: [
    { name: "type.door.80x210", values: { width: 80, height: 210, material: "timber" } },
    { name: "type.door.90x210", values: { width: 90, height: 210, material: "timber" } },
  ] },
  { libId: "window.fixed", category: "window", template: "window.fixed", name: "fam.window.fixed", types: [
    { name: "type.window.60x60", values: { width: 60, height: 60, glassMaterial: "glass", frameMaterial: "timber" } },
    { name: "type.window.120x150", values: { width: 120, height: 150, glassMaterial: "glass", frameMaterial: "timber" } },
  ] },
  { libId: "window.casement", category: "window", template: "window.casement", name: "fam.window.casement", types: [
    { name: "type.window.100x150", values: { width: 100, height: 150, glassMaterial: "glass", frameMaterial: "timber" } },
  ] },
  { libId: "column.rect", category: "column", template: "column.rect", name: "fam.column.rect", types: [
    { name: "type.column.30x30", values: { width: 30, depth: 30, material: "concrete" } },
    { name: "type.column.40x40", values: { width: 40, depth: 40, material: "concrete" } },
  ] },
  { libId: "component.table", category: "component", template: "component.table", name: "fam.component.table", types: [
    { name: "type.table.160x80", values: { width: 160, depth: 80, height: 75, material: "timber" } },
  ] },
  { libId: "component.box", category: "component", template: "component.box", name: "fam.component.box", types: [
    { name: "type.box.60x60", values: { width: 60, depth: 60, height: 60, material: "timber" } },
  ] },
  // P2a (A): tag families (p2a-spec.md §2.3); label: the parameter keys a tag shows (engineer B extends them)
  { libId: "tag.room", category: "tag", template: "tag", name: "fam.tag.room", label: ["name", "number"], types: [{ name: "type.tag.room", values: { showArea: true, size: 3.5 } }] },   // (3.5 mm: a room's name read at a plan's scale on screen, tasarim.md §6)
  { libId: "tag.door", category: "tag", template: "tag", name: "fam.tag.door", label: ["mark"], types: [{ name: "type.tag.door", values: {} }] },
  { libId: "tag.window", category: "tag", template: "tag", name: "fam.tag.window", label: ["mark"], types: [{ name: "type.tag.window", values: {} }] },
  // P2a (B): tags of other categories (label "type": the element's type name), a round column for radial and diameter
  // dimensions, and 2D detail components: a shape of polylines in a unit box, drawn at the type's width and depth in
  // model size (behaviour-map §22). Point-based: x, y in [-0.5, 0.5]; line-based: x along a -> b in [0, 1], y in
  // [-0.5, 0.5] across.
  { libId: "tag.wall", category: "tag", template: "tag", name: "fam.tag.wall", label: ["type"], types: [{ name: "type.tag.wall", values: {} }] },
  { libId: "tag.column", category: "tag", template: "tag", name: "fam.tag.column", label: ["type"], types: [{ name: "type.tag.column", values: {} }] },
  { libId: "tag.component", category: "tag", template: "tag", name: "fam.tag.component", label: ["type"], types: [{ name: "type.tag.component", values: {} }] },
  { libId: "column.round", category: "column", template: "column.round", name: "fam.column.round", types: [
    { name: "type.column.d30", values: { diameter: 30, material: "concrete" } },
    { name: "type.column.d50", values: { diameter: 50, material: "concrete" } },
  ] },
  { libId: "detail.break", category: "detail", template: "detail.line", name: "fam.detail.break", shape: [[[0, 0], [0.42, 0], [0.47, 0.5], [0.53, -0.5], [0.58, 0], [1, 0]]], types: [{ name: "type.detail.break", values: { depth: 20 } }] },
  { libId: "detail.brick", category: "detail", template: "detail.point", name: "fam.detail.brick", shape: [[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]], [[-0.5, -0.5], [0.5, 0.5]]], types: [{ name: "type.detail.brick", values: { width: 19, depth: 9 } }] },
  { libId: "detail.stud", category: "detail", template: "detail.point", name: "fam.detail.stud", shape: [[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]], [[-0.5, -0.5], [0.5, 0.5]], [[-0.5, 0.5], [0.5, -0.5]]], types: [{ name: "type.detail.stud", values: { width: 5, depth: 10 } }] },
  { libId: "detail.blocking", category: "detail", template: "detail.point", name: "fam.detail.blocking", shape: [[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]], [[-0.5, 0.5], [0.5, -0.5]]], types: [{ name: "type.detail.blocking", values: { width: 5, depth: 15 } }] },
  { libId: "detail.concrete", category: "detail", template: "detail.point", name: "fam.detail.concrete", shape: [[[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]], [[-0.3, -0.2], [-0.25, -0.15]], [[0.1, 0.25], [0.15, 0.2]], [[0.2, -0.3], [0.28, -0.3]]], types: [{ name: "type.detail.concrete", values: { width: 30, depth: 15 } }] },
  // P2b (p2b-spec.md §2.2, §4.2): our title blocks, one type per paper size (mm; landscape unless named), and a plain
  // border without fields; the revision tag (its label: the cloud's revision number)
  { libId: "titleblock.std", category: "titleblock", template: "titleblock", name: "fam.titleblock.std", types: [
    { name: "type.tb.A0", values: { paperW: 1189, paperH: 841, revisionRows: 8 } },
    { name: "type.tb.A1", values: { paperW: 841, paperH: 594, revisionRows: 8 } },
    { name: "type.tb.A2", values: { paperW: 594, paperH: 420 } },
    { name: "type.tb.A3", values: { paperW: 420, paperH: 297 } },
    { name: "type.tb.A4", values: { paperW: 297, paperH: 210, revisionRows: 4 } },
    { name: "type.tb.A4p", values: { paperW: 210, paperH: 297, revisionRows: 3 } },
  ] },
  { libId: "titleblock.plain", category: "titleblock", template: "titleblock", name: "fam.titleblock.plain", types: [
    { name: "type.tb.A3", values: { paperW: 420, paperH: 297, revisionRows: 0 } },
    { name: "type.tb.A1", values: { paperW: 841, paperH: 594, revisionRows: 0 } },
  ] },
  { libId: "tag.revcloud", category: "tag", template: "tag", name: "fam.tag.revcloud", label: ["revisionNumber"], types: [{ name: "type.tag.revcloud", values: {} }] },
].map(f => ({ ...f, kind: "loadable" }));

// the tag family of each taggable category (p2a-spec.md §5.2)
export const TAG_LIBS = { room: "tag.room", door: "tag.door", window: "tag.window", wall: "tag.wall", column: "tag.column", component: "tag.component", revcloud: "tag.revcloud" };
export const byLibId = (id) => SYSTEM.find(f => f.libId === id) || LOADABLE.find(f => f.libId === id) || null;
// the furniture kind IFC is told (ifc-map.md §2): IfcFurnitureTypeEnum
export const FURNITURE = { "component.table": "TABLE", "component.box": "NOTDEFINED" };
