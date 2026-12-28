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
].map(f => ({ ...f, kind: "system" }));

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
].map(f => ({ ...f, kind: "loadable" }));

export const byLibId = (id) => SYSTEM.find(f => f.libId === id) || LOADABLE.find(f => f.libId === id) || null;
// the furniture kind IFC is told (ifc-map.md §2): IfcFurnitureTypeEnum
export const FURNITURE = { "component.table": "TABLE", "component.box": "NOTDEFINED" };
