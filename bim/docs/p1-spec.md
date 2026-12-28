# P1 spec: the model kernel

Status: spec for one engineer, one long session. Read with `objectives.json` (what P1 must cover),
`behaviour-map.md` (what each concept mirrors, with sources) and `ifc-map.md` (export).

Ground rules carried from the plan:

- Plain JS ES modules, no build step, like 3d. Node runs every kernel module (no DOM in the kernel).
- Interface in Turkish (default) and English from the first commit.
- The tool's UI, file names, page titles and user-visible identifiers never say "BimApp" or "Vendor"
  (enforced by `bim/tests/brand.test.mjs`). Our UI words are general architecture/BIM words. Lessons and
  `bim/docs/` may name the program descriptively.
- Shared code comes from `bim/public/core/` (a copy of `core/`, `node scripts/sync-core.mjs`). P1 does **not**
  change `core/`; if something belongs there later (the formula evaluator, per the plan), it moves in its own
  commit with the 3d tests. P1 does not import from `3d/`.
- Prefer a small, solid kernel over breadth. Every inP1 objective is covered at least minimally; anything else is
  in the OUT list (§12).

inP1 objectives (28): 1.1.a 1.1.b 1.1.c 1.2.a 1.2.b 1.2.c 1.3.a 1.3.b 1.3.c 1.3.d 1.4 1.5.a 1.5.b 1.5.c 1.6.a
1.6.b 1.6.c 1.7.a 1.7.b 1.7.c 1.7.d 1.8.a 2.1.a 2.1.b 2.4.a 2.4.b 2.4.c 2.4.d.

## 1. Files

```
bim/public/
  index.html               the tool (replaces the placeholder; keeps <html data-core> for core-sync.test)
  licenses/index.html      licences page (three.js MIT; Apache-2.0 for our code), like 3d/public/licenses/
  vendor/three/            copied from 3d/public/vendor/three/ with its LICENSE (three.module.js, three.core.js, addons used)
  core/                    synced copy, never edited by hand
  app/
    strings.js             {tr: {...}, en: {...}} every UI string and every built-in parameter label
    i18n.js                t(), lang(), setLang(), label(key)
    params.js              parameter kinds, value parsing/formatting, built-in parameter catalogue
    formula.js             tokenizer, parser, unit checker, evaluator, dependency/cycle analysis
    library.js             built-in families (system and loadable) with their default types
    model.js               project data and all edit operations (pure)
    evaluate.js            parameters -> values -> geometry -> derived values, one pass, with errors
    geom/
      walls.js             wall layers, location line, joins, hosted cuts, attach to floor/roof
      slabs.js             floors, ceilings, shafts through them
      roof.js              footprint roofs (planes, overhang, cells)
      stairs.js            straight stairs, ramps, railings
      parts.js             doors, windows, openings, columns, components (template bodies)
      rooms.js             room loops from bounding elements and separation lines
    project-file.js        toJSON / fromJSON / migrate, version 1
    ifc.js                 IFC4 export (ifc-map.md), uses core/ifcstep.js
    plan.js                plan view: SVG per level, hit testing, snapping
    view3d.js              three.js view of the evaluated model
    tools.js               place/sketch tools (line, rectangle, pick walls, chain), move/copy/rotate
    ui/
      shell.js             layout, language switch, undo/redo, save/open, IFC export
      browser.js           left panel: levels (plans), categories › families › types (with counts), materials
      properties.js        properties panel: type block and instance block, separately
      typeeditor.js        type editor: duplicate, rename, delete, values, layers, family parameters + formulas
      levels.js            level and grid manager
      style.css
bim/tests/                 node tests (§10), plain node:assert like 3d/tests
bim/docs/                  objectives.json, behaviour-map.md, ifc-map.md, p1-spec.md, ifc-check.md
```

No manifold and no fonts in P1: walls are cut in 2D (elevation profile), slabs and roof planes are polygons with
holes triangulated with three's `ShapeUtils` (through `core/mesh.js`). No PDF/DXF output in P1.

## 2. Data model

Lengths are centimetres, z up (core convention). Angles in degrees. Areas m², volumes m³ when *shown*; stored
derived values are cm²/cm³ and converted at display.

### 2.1 Category › Family › Type › Instance

```js
Category  // fixed string, in code: "wall" "floor" "roof" "ceiling" "door" "window" "opening" "column"
          // "component" "stair" "ramp" "railing" "room" "separation" "level" "grid"
Family = {
  id, category, kind: "system" | "loadable",
  name,                    // e.g. "Basic wall" (shown translated for built-ins: name is a strings.js key "fam.wall.basic")
  template,                // geometry template: "wall" "floor" "roof" "ceiling" "door.single" "window.fixed"
                           // "window.casement" "column.rect" "component.box" "component.table" "stair.straight"
                           // "ramp.straight" "railing.simple" "room" "level" "grid" "opening.wall" "opening.shaft" "separation"
  params: [ParamDef],      // built-ins first (from params.js catalogue for the template), then user parameters
  types: [Type],
  libraryId?               // for loadable families: where it came from
}
Type = {
  id, name,                // unique within the family
  values: { [key]: value },// type-scope parameter values (no formula results stored)
  layers?: [Layer]         // wall, floor, roof, ceiling types
}
Layer = { function: "structure"|"substrate"|"thermal"|"finish1"|"finish2"|"membrane", material: materialId,
          thickness: cm, core: boolean }      // listed exterior -> interior (floors/roofs: top -> bottom)
Element (instance) = {
  id, category, family: familyId, type: typeId,
  values: { [key]: value },// instance-scope values
  geom: {...}              // placement, per category (§2.4)
}
Project = {
  format: "compu-bim", version: 1, guid, name, created, modified,
  units: { length: "m" | "cm" | "mm", digits },
  materials: [{ id, name, color }],
  families: [Family], elements: [Element],
  next: number             // id counter: ids are "f1", "t3", "e17", "m2"
}
```

Levels and grids are elements of system families (like every other element), so they have types too
(level type: head symbol; grid type: bubble size). This keeps one mechanism.

### 2.2 Parameter definitions

```js
ParamDef = {
  key,          // stable identifier: built-ins use camelCase keys ("sillHeight"); user params use their name
  name?,        // user parameters only: the name as typed (case sensitive, unique in the family, any language)
  kind,         // "length" "area" "volume" "angle" "number" "integer" "yesno" "text" "material"
                // built-ins may also use "level" (a level id or null) and "choice" (with options)
  scope,        // "type" | "instance"
  formula?,     // text, stored canonical (§3.6); when present the value is computed and read-only
  group,        // "constraints" "dimensions" "construction" "materials" "identity" "other"
  readOnly?,    // computed by the kernel (Area, Volume, Unconnected Height when a top level is set, ...)
  builtin?,     // true for catalogue parameters: cannot be removed or renamed
  options?,     // "choice" only: [key]
  default       // value for new types/instances
}
```

Rules:

- A built-in's label comes from strings.js (`param.<key>`), in TR and EN. User parameters show `name`.
- Formulas live on the definition, so they apply to every type (or every instance) of the family.
- A **type** formula may refer to type parameters only (error SCOPE otherwise). An **instance** formula may refer
  to type and instance parameters.
- User parameters may be added to **loadable** families (family parameters) in the type editor. System families
  have only built-ins in P1 (OUT: project/shared parameters).
- Built-in parameters that may carry a formula: the driving dimensions of loadable families (`width`, `height`,
  `depth`, `sillHeight`, `frameWidth`, ...). Read-only built-ins never take a formula.
- Value kinds: length/area/volume/angle/number → finite number; integer → integer; yesno → boolean; text → string;
  material → material id; level → level id or null; choice → one of options.

### 2.3 Built-in parameters per template

(I) instance, (T) type, (RO) read-only computed. Labels are ours (strings.js); the behaviour each mirrors is in
behaviour-map.md. Every element also has (I) `mark` text and `comments` text (identity).

| Template | Parameters |
|---|---|
| wall | (I) baseConstraint level, baseOffset length, topConstraint level\|null, topOffset length, unconnectedHeight length (RO when topConstraint set), locationLine choice [wallCenter, coreCenter, finishExterior, finishInterior, coreExterior, coreInterior], roomBounding yesno=true, topAttached yesno RO, baseAttached yesno RO, length RO, area RO, volume RO. (T) layers, width length RO (sum of layers), function choice [exterior, interior], structural yesno, fireRating text |
| floor | (I) level, heightOffset length (top face), roomBounding yesno=true, area RO, perimeter RO, volume RO. (T) layers, thickness RO, structural yesno, fireRating text |
| ceiling | (I) level, heightOffset length (lower face), roomBounding yesno=true, area RO, perimeter RO. (T) layers, thickness RO |
| roof | (I) baseLevel, baseOffset length, slope angle (sets every slope-defining edge), area RO, volume RO. (T) layers, thickness RO, fireRating text. Per sketch edge (geom, not parameters): definesSlope, slope, overhang |
| door | (I) level RO (host's base level), sillHeight length=0, headHeight length RO (= sillHeight + height), flipFacing, flipHand yesno. (T) width, height, frameWidth, frameDepth length, material material, fireRating text, accessible yesno |
| window | (I) level RO, sillHeight length=90, headHeight RO. (T) width, height, frameWidth, frameDepth length, glassMaterial, frameMaterial material, fireRating text |
| opening.wall | (I) width, height, sillHeight length |
| opening.shaft | (I) baseConstraint level, baseOffset, topConstraint level, topOffset length |
| column.rect | (I) baseLevel, baseOffset, topLevel, topOffset length, rotation angle, roomBounding yesno=true. (T) width, depth length, material |
| component.box/table | (I) level, offset length, rotation angle. (T) width, depth, height length, material |
| stair.straight | (I) baseLevel, baseOffset, topLevel, topOffset length, width length, desiredRisers integer, actualRiserHeight RO, actualTreadDepth length, height RO, landingAfter integer\|0 (0 = no landing). (T) maxRiserHeight length=18, minTreadDepth length=28, material |
| ramp.straight | (I) baseLevel, baseOffset, topLevel, topOffset length, width length, slope RO (1/x shown), length RO. (T) maxSlopeInverse number=12, maxInclineLength length, thickness length, material |
| railing.simple | (I) level, offset length (sketched) or host + side (hosted). (T) railingHeight length=100, balusterSpacing length=12, railDiameter length=5, material |
| room | (I) level RO, upperLimit level, limitOffset length, baseOffset length, name text, number text (unique), area RO, perimeter RO, unboundedHeight RO, volume RO, enclosed yesno RO |
| separation | (I) level |
| level | (I) name text, elevation length, buildingStory yesno=true, makePlan yesno=true, computationHeight length=0 |
| grid | (I) name text (unique), bubbleStart, bubbleEnd yesno |

### 2.4 Placement (`geom`) per category

| Category | geom |
|---|---|
| wall | `{a: [x,y], b: [x,y], flip: bool, attachTop?: elementId, attachBase?: elementId}` (the location line; straight only) |
| floor, ceiling | `{loop: [[x,y], ...]}` closed, simple, CCW after normalisation |
| roof | `{edges: [{a, b, definesSlope, slope, overhang}], pickedWalls?: [wallId]}` closed chain |
| door, window, opening.wall | `{host: wallId, t: cm along the location line from a to the centre}` |
| opening.shaft | `{loop}` |
| column, component | `{at: [x,y]}` |
| stair, ramp | `{a, b}` the run's centre line from bottom to top (plan) |
| railing | `{path: [[x,y], ...]}` or `{host: stairId\|rampId, side: "left"\|"right"}` |
| room | `{point: [x,y]}` |
| separation | `{a, b}` |
| grid | `{a, b}` |
| level | `{}` |

## 3. Formula language (`app/formula.js`)

A subset of what the program's own formula pages list (behaviour-map.md §3). Ours is stricter on units.

### 3.1 Grammar

```
formula    := expr
expr       := or
or         := and ( "or" and )*                  -- also the function forms below
and        := cmp ( "and" cmp )*
cmp        := sum ( ( "<" | ">" | "=" ) sum )?    -- "<=" ">=" "<>" "!=" are errors NOT_IMPLEMENTED with a hint
sum        := prod ( ( "+" | "-" ) prod )*
prod       := unary ( ( "*" | "/" ) unary )*
unary      := "-" unary | pow
pow        := atom ( "^" unary )?                 -- right associative
atom       := number unit? | name | call | "(" expr ")" | "yes" | "no" | string
call       := fname "(" ( expr ( argsep expr )* )? ")"
fname      := if | and | or | not | sqrt | abs | sin | cos | tan | asin | acos | atan | round | roundup | rounddown | pi
argsep     := "," | ";"
number     := digits ( "." digits )?              -- decimal POINT in both languages (comma separates arguments)
unit       := "mm" | "cm" | "m" | "°" | "deg"     -- m², cm² are written as products (2 m * 3 m)
name       := the longest parameter name or label that matches at this position (names may contain spaces)
string     := '"' ... '"'                         -- only as if() results for text parameters
```

- `and(a, b, ...)`, `or(a, b, ...)`, `not(a)` and the infix `and`/`or` are the same operations.
- Function names are matched case-insensitively; parameter names are **case sensitive** (as in the program).
- `yes`/`no` (TR: `evet`/`hayır`) are Boolean literals.

### 3.2 Values and dimensions

Every value is `{v, dim}` with `dim` one of `{L: n}` (n = 0 number, 1 length, 2 area, 3 volume), `"angle"`,
`"bool"`, `"text"`. Lengths are carried in cm internally; `2 m` → `{v: 200, dim: {L:1}}`.

| Operation | Rule (error UNITS otherwise) |
|---|---|
| `a + b`, `a - b` | same dim (L or angle); result that dim |
| `a * b` | L exponents add; angle × number = angle; result L > 3 is an error |
| `a / b` | L exponents subtract; angle / number = angle; angle / angle = number |
| `a ^ b` | b a plain number constant integer; L exponent × b |
| `sqrt(a)` | L exponent even; halves it (sqrt of area = length) |
| `abs`, `round`, `roundup`, `rounddown` | keep dim; a length is rounded as a number of **cm** (not in the display unit), simple and testable; to round to another step write `round(Width / 10 cm) * 10 cm` |
| `sin cos tan` | angle in, number out |
| `asin acos atan` | number in, angle out |
| `pi` | number |
| comparisons | same dim on both sides; result bool |
| `and or not` | bool in, bool out |
| `if(c, a, b)` | c bool; a and b same dim; result that dim |
| bare number | plain number (L0). **No guessing**: `Width + 10` → UNITS with hint "10 cm?" |

The result's dim must match the parameter's kind: length L1, area L2, volume L3, angle, number/integer L0
(integer: result rounded to nearest, error if not finite), yesno bool, text text. Material/level/choice cannot
have formulas.

### 3.3 Errors

`FormulaError {code, pos, len, key, args}`: `key` is a strings.js message key (TR/EN), `pos/len` underline the
source. Codes: `SYNTAX`, `UNKNOWN_NAME`, `UNKNOWN_FUNCTION`, `ARITY`, `UNITS`, `KIND`, `SCOPE`, `CYCLE`,
`NOT_IMPLEMENTED` (`<=`, `>=`, `log`, `ln`, `exp`, text functions), `DOMAIN` (sqrt of negative, asin/acos out of
[-1, 1], division by zero, result not finite), `SELF` (a formula naming its own parameter: a cycle of one).

Static errors (SYNTAX, UNKNOWN_*, ARITY, UNITS, KIND, SCOPE, CYCLE) are found when the formula is entered and the
formula is **not saved**. DOMAIN errors depend on values: the parameter gets no value, the element shows a warning
and geometry uses the parameter's `default`.

### 3.4 Dependency order and cycles

`deps(ast) -> Set<key>`. For a family: build a graph over its params (edge p → q when p's formula names q).
Tarjan SCC; any SCC of size > 1, or a self edge, is a CYCLE reported with its path (`A → B → C → A`). Evaluation
order is a topological order computed once per family per change of its definitions (cached on a hash of the
defs). Type-scope parameters are evaluated once per type; instance scope per instance, with the type's resolved
values in scope.

### 3.5 API

```js
parse(text, ctx) -> Ast                 // throws FormulaError; ctx = {names: Map<string, key>} (labels in both languages, user names, keys)
check(ast, ctx) -> dim                  // throws UNITS/KIND/SCOPE; ctx adds {kindOf(key), scopeOf(key), scope, kind}
evaluate(ast, scope) -> {v, dim}        // scope: key -> {v, dim}; throws DOMAIN
deps(ast) -> Set<key>
order(defs) -> {order: key[], cycles: string[][]}
canonical(ast) -> string                // stored form: built-ins by key, user params by name, numbers with units
display(ast, labelOf) -> string         // shown form in the current language
compile(text, ctx) -> {ast, canonical, deps, dim}   // parse + check, used by the type editor
```

### 3.6 Names and languages

Users type built-in labels in either language (`Denizlik Yüksekliği + Yükseklik` or `Sill Height + Height`) or the
keys. The stored text is canonical (`sillHeight + height`) so a project opens the same in TR and EN; the editor
shows `display()` in the current language. User parameter names are stored as typed.

## 4. Kernel API (`app/model.js`, `app/evaluate.js`)

The project is treated as **immutable**: every operation returns a new project; untouched elements, types and
families keep their identity (structural sharing). Undo is a stack of projects (cap 100) in the UI.
Operations that create something return `[project, id]`. Invalid input throws `ModelError {code, key, args}`
(nothing is changed).

```js
// project
createProject({name, lang}) -> Project      // two levels (0 and 300, "Kat 0/Kat 1" or "Level 0/Level 1" by lang),
                                            // every system family with its default types, the material list
// reading
get(p, id) -> Element | Family | Type | Material
elementsOf(p, category) -> Element[]
familyOf(p, elementOrType), typeOf(p, element), instancesOf(p, typeId) -> Element[]
levels(p) -> Element[]                      // sorted by elevation
// parameters
setParam(p, elementId, key, value) -> p     // instance scope only; ModelError READ_ONLY / SCOPE / KIND / FORMULA_DRIVEN
setTypeParam(p, typeId, key, value) -> p    // type scope only; every instance of the type changes
setLayers(p, typeId, layers) -> p           // validated (§5.1): LAYERS_* errors
setFormula(p, familyId, key, text|null) -> p   // compile + cycle check; null removes the formula
addParamDef(p, familyId, {name, kind, scope, group, formula?, default}) -> p    // loadable families only
removeParamDef(p, familyId, key) -> p       // refused if another formula uses it (IN_USE with the list)
// types and families
duplicateType(p, typeId, name) -> [p, typeId]   // copies values and layers; name unique in family (NAME_TAKEN)
renameType(p, typeId, name) -> p
deleteType(p, typeId) -> p                  // refused while instances exist (IN_USE) or if it is the last type
changeType(p, elementId, typeId) -> p       // same family, or same category for system families
loadFamily(p, libraryId) -> [p, familyId]   // copies the library family; loading twice returns the existing id
addMaterial(p, {name, color}) -> [p, id]
duplicateMaterial(p, id, name) -> [p, id], renameMaterial(p, id, name) -> p, setMaterialColor(p, id, color) -> p
setParamScope(p, familyId, key, "type" | "instance") -> p   // a loadable family's material parameter; the values move with it
// levels and grids
addLevel(p, {name, elevation, buildingStory, makePlan}) -> [p, id]
removeLevel(p, id) -> p                     // refused while anything is constrained to it (IN_USE, list)
addGrid(p, {a, b, name?}) -> [p, id]        // name defaults to the next in the pattern (1→2, A→B, A1→A2)
// placing
addWall(p, {type, a, b, level, values?}) -> [p, id]
addFloor(p, {type, loop, level, values?}) -> [p, id]
addCeiling(p, {type, loop, level, values?}) -> [p, id]
autoCeilingLoop(p, ev, {level, point}) -> loop | null        // the closed wall loop around a point, separation lines ignored (ev.wallBoundaryAt)
addRoof(p, {type, edges, level, values?}) -> [p, id]
roofFromWalls(p, ev, {wallIds, overhang, slope, extendToCore}) -> edges     // pick-walls sketch
addDoor(p, {type, host, t, values?}), addWindow(...), addWallOpening(p, {host, t, values})
addShaft(p, {loop, values}) -> [p, id]
addColumn(p, {type, at, values?}), addComponent(p, {type, at, level, values?})
addStair(p, {type, a, b, values?}), addRamp(p, {type, a, b, values?})
addRailing(p, {type, path, level} | {type, host, side}) -> [p, id]
addRoom(p, {point, level, values?}) -> [p, id]     // NOT_ENCLOSED is a warning, the room is kept
addSeparation(p, {a, b, level}) -> [p, id]
// editing
move(p, ids, [dx, dy]) -> p                 // hosted elements follow their host; moving a hosted element alone slides it along the host
copy(p, ids, [dx, dy]) -> [p, newIds]       // hosted elements copied with their host; new room numbers, grid names
rotate(p, ids, center, deg) -> p
remove(p, ids) -> p                         // cascades: hosted elements, hosted railings, attachments released
flip(p, id, which) -> p                     // wall: flip; door/window: "facing" | "hand"
pickNewHost(p, id, wallId, t) -> p
attach(p, wallId, "top"|"base", hostId) -> p, detach(p, wallId, "top"|"base") -> p
// evaluation (app/evaluate.js)
evaluate(p, prev?) -> Evaluated
  Evaluated = {
    values(id) -> {key: value}              // all params of the element: type + instance + formulas + derived (RO)
    typeValues(typeId) -> {key: value}
    geom(id) -> {solids: [{mesh, material, part}], plan: PlanGeom, cuts: [...], bbox}
    room(id) -> {loop, area, perimeter, volume, enclosed}
    issues: [{id, severity: "error"|"warning", key, args}]
  }
// prev lets evaluate reuse geometry of elements whose inputs (own values, type, family defs, levels used,
// host/hosted, attached hosts) did not change. Target: 300 elements re-evaluated in < 50 ms in node.
```

Every message key exists in TR and EN (tested).

## 5. Element behaviour (kernel rules)

### 5.1 Walls

- Location line `a→b`; "exterior" is the left side of a→b (flip swaps). Layers listed exterior→interior. The
  location line's offset from the exterior finish face is computed from layers and `locationLine`.
- Layer validation (`setLayers`, errors keep the old layers): at least one core layer; core layers contiguous
  and thickness > 0; membrane thickness = 0; other layers ≥ 0.4 cm; function order from the core outwards to each
  face may not rise (structure < substrate < thermal < finish1 < finish2; membrane skipped) — behaviour-map §7.
- Changing type keeps the location line in place (layers re-offset around it).
- Height: bottom = elev(baseConstraint) + baseOffset; top = elev(topConstraint) + topOffset, or bottom +
  unconnectedHeight. top ≤ bottom is an error issue (wall not built).
- Attach: the top follows the lower face of the attached floor/roof along the wall (roof: sampled at the wall's
  ends and where the wall crosses roof cell boundaries; the wall's elevation profile becomes a polygon). Base
  attached: bottom follows the upper face of a floor.
- Joins: two walls whose location-line ends meet within 1 cm: L-join, each layer face extended/trimmed to the
  other wall's corresponding face (miter of outer faces). A wall end on another wall's line (T): ends at the
  other wall's near finish face. No other joins; more than two walls at one end: butt ends, an info issue.
- Cuts: each hosted door/window/opening contributes a rectangle in the wall's elevation profile
  (t ± width/2, sillHeight..sillHeight+height). The wall body per layer = extrusion of (profile minus rectangles)
  through the layer's thickness. A rectangle that leaves the wall profile is an error issue on the hosted element.
- Room bounding: per §5.7.

### 5.2 Floors, ceilings, shafts

Floor: top face at elev(level) + heightOffset, layers downwards. Ceiling: lower face at elev(level) +
heightOffset, layers upwards. Loops must be simple (no self-intersection; SKETCH_* errors). Shafts subtract their
loop from every floor/ceiling/roof cell whose z-range they cross (bottom..top of the shaft); a shaft hole that
touches the outer loop is clipped (polygon difference of a simple polygon by a convex-or-simple hole: use
segment-arrangement code from rooms.js; if the result is not a simple polygon with holes, issue SHAFT_EDGE and
skip that host).

### 5.3 Roofs (footprint)

Plate height z0 = elev(baseLevel) + baseOffset. Each slope-defining edge (offset outwards by its overhang)
defines a plane through it at z0 rising inwards at `slope`. Top surface z(x, y) = min over those planes (no
slope-defining edge: flat at z0). Supported footprints: **convex** loops (any slope pattern; min-of-planes is
exact there) and orthogonal L/T/U/plus shapes via `core/roofplan.js` (`squareTo`, `roofFits`, `surface`, `cells`).
Other shapes: error ROOF_SHAPE ("split it into two roofs"). Body: each cell (part of the footprint where one plane
is lowest) extruded downwards by thickness / cos(slope). Pick walls: edges along the walls' exterior finish
faces, or their exterior core faces with "extend into wall (to core)", then offset by overhang.

### 5.4 Doors, windows, openings

Hosted on a wall; `level` = host's base level; `t` clamped so the opening stays inside the wall (error if the
wall is too short). Door: frame + one leaf body, plan swing arc (flipHand/flipFacing). Window: frame + glass.
Head height = sillHeight + height (RO). Moving the host moves them (they are stored in host coordinates).

### 5.5 Columns, components

Columns: rectangle width × depth rotated, base/top as walls. Snap to grid intersections in the place tool.
Components: box or table template from width/depth/height, on level + offset.

### 5.6 Stairs, ramps, railings

Stair: height h = top − base (> 0); desiredRisers default ceil(h / maxRiserHeight); actualRiserHeight = h /
desiredRisers (warning STAIR_RISER when > maxRiserHeight); treads = risers − 1; run length = treads ×
actualTreadDepth (+ landing length = width when landingAfter > 0); `a→b` gives direction, its length is
informational (warning when shorter than the run). Body: side profile (saw-tooth polygon, with landing) extruded
across width. Ramp: slope = h / run length; error RAMP_SLOPE when slope > 1 / maxSlopeInverse; warning
RAMP_LANDING when h > maxInclineLength. Railing: sketched path at elev(level) + offset, or generated on a
stair/ramp side (inset 5 cm) following the pitch line; body = top rail (square section railDiameter) at
railingHeight + posts at balusterSpacing.

### 5.7 Rooms

On the room's level L: cut height zc = elev(L) + computationHeight(L) (+1 cm so that walls starting at the level
count). Boundary segments: each room-bounding wall whose bottom ≤ zc < top contributes its finish-face outline
(with joins); room-bounding columns their outline; separation lines on L. Build the planar arrangement of all
segments (split at intersections, tolerance 0.1 cm), walk faces (half-edge), pick the smallest face that contains
the room point and is not inside a wall/column body. Area, perimeter from that loop; volume = area × height where
height = elev(upperLimit) + limitOffset − (elev(L) + baseOffset), cut at a room-bounding ceiling's lower face if one
covers the point. No face: `enclosed = false`, area 0, warning. Numbers unique (ModelError NUMBER_TAKEN on
`setParam`; `addRoom` takes the next free number).

## 6. Project file (`app/project-file.js`)

```js
toJSON(p) -> string             // the Project object (§2.1), keys sorted, 1-space indent
fromJSON(text) -> Project       // throws FileError {key}: NOT_JSON, NOT_OURS (format !== "compu-bim"),
                                // TOO_NEW (version > VERSION), INVALID (validate failed, with the path)
migrate(obj) -> obj             // version n -> VERSION, one step per version (none yet; the table exists)
validate(obj) -> [path, why][]  // ids unique, references resolve, kinds of values, layers valid
VERSION = 1
```

File name: `fileSlug(project.name) + ".json"` (core/zip.js). Autosave in `localStorage` key `compu-bim:autosave`
(the latest project only, debounced 1 s; a failed write (quota) shows a notice, nothing else). Open: file picker
or drop. Derived values are never stored.

## 7. IFC4 export (`app/ifc.js`)

`ifc(p, ev, {date, lang}) -> string`. Mapping as in ifc-map.md: spatial structure, one IFC type per kernel type
with IfcRelDefinesByType, layer sets on types and IfcMaterialLayerSetUsage on wall/slab/covering occurrences,
openings with IfcRelVoidsElement/IfcRelFillsElement (bodies uncut), standard Pset_*Common properties listed there
on the type or occurrence according to the parameter's scope, our other parameters in `compu_Parameters`,
Qto_SpaceBaseQuantities for rooms. Header: IFC4, Design Transfer View (as 3d). GlobalIds:
`globalId(project.guid + ":" + id)` (core/ifcstep.js) so the same element keeps its id across exports. Text:
`stepText`, numbers `stepNum`, lists `stepList`; lengths in metres. Extrusions where `prism()` recognises one,
otherwise triangulated face sets. The writer is new code; 3d/public/app/ifc.js is read as a reference only.

## 8. UI

Original layout and look (do not imitate any program's ribbon, palette or icons). Desktop first; ≥ 1280 px.

- **Top bar**: project name, undo/redo, save/open, "IFC" export, TR/EN switch (keeps the project and selection),
  link to the licences page.
- **Left: project tree** (`ui/browser.js`): Levels (each level with a plan: click = show its plan), then
  categories › families › types with instance counts (right click / buttons: duplicate type, rename, delete,
  select instances), "Load family" (library dialog), Materials.
- **Centre: two views side by side** (or toggled when narrow): plan of the current level (`plan.js`, SVG; fixed
  cut height 120 cm above the level; walls cut with core outlined, elements below in thin lines, rooms with name
  and number label, grids with bubbles on every plan, separation lines dashed, door swings, stair cut line), and
  the 3D view (`view3d.js`: orbit, pan, zoom, click to select, the current level highlighted). Selection is shared.
- **Tools** (a tool strip above the plan): select, wall, floor, ceiling (sketch / automatic), roof, door, window,
  opening, shaft, column, component, stair, ramp, railing (sketch / on stair), room, separation line, grid, move,
  copy, rotate. Sketch tools offer line, rectangle, pick walls (+ chain: picks the connected walls of a closed
  loop), and finish/cancel; the loop is validated live (open ends and crossings highlighted). Snaps: endpoints,
  midpoints, grid intersections, perpendicular, horizontal/vertical; typed length while drawing. Escape cancels.
  The type to place is chosen in a selector before clicking and can be changed after.
- **Right: properties** (`ui/properties.js`): header (category, family, type selector). Two separate blocks:
  "Type parameters" (values shown, not editable here, "Edit type" button, a line saying how many elements share
  the type) and "Instance parameters" (editable), both grouped by `group`. Formula-driven values show an ƒ mark
  and the formula on hover, read-only. Read-only values greyed. Errors and warnings of the element at the bottom.
  Multiple selection of one category: common instance parameters, mixed values shown as "—".
- **Type editor** (`ui/typeeditor.js`, modal): family and type list; Duplicate (asks a name), Rename, Delete;
  type parameters with values; for layered types a layer table (function, material, thickness, core flag,
  add/remove/move up/down) with a section preview and live validation; for loadable families a "Family
  parameters" tab: add/remove user parameters (name, kind, type/instance, group, formula) and formulas on
  built-ins, errors underlined at their position; footer: "N elements will change", Apply / Cancel. Duplicate
  does not switch the selected element; a checkbox "use the new type for the selection" (default off).
- **Level and grid manager** (`ui/levels.js`): table of levels (name, elevation, storey, has plan), add, delete
  (refused with the list of dependants); grids list with rename.
- Language: every string from strings.js; parameter labels translated; numbers formatted with core/units.js (TR
  decimal comma in fields; formulas use a decimal point, §3.1, and the formula field says so).
- No "BimApp"/"Vendor" anywhere in bim/public (brand test). Page title: the working name only.

## 9. Library (`app/library.js`)

System families (always in a project): wall (types: "Brick 19", "Brick 19 + plaster 2+2", "Partition 10"),
floor ("RC 15 + screed"), ceiling ("Suspended 2"), roof ("Timber 20"), stair ("Concrete"), ramp ("Concrete"),
railing ("Steel 100"), level, grid, room, separation, opening.wall, opening.shaft. Loadable families (in the
library, loaded on demand; the first project loads one door and one window): single door (types 80×210, 90×210),
fixed window (60×60, 120×150), casement window (100×150), rectangular column (30×30, 40×40), table, box
component. Type names are strings.js keys (TR/EN). Materials: concrete, brick, plaster, screed, timber, glass,
steel, insulation, gypsum board (names TR/EN).

## 10. Tests (`bim/tests/`, `for t in bim/tests/*.test.mjs; do node $t; done`)

| Test | Checks |
|---|---|
| formula.test.mjs | grammar and precedence; every function; units table §3.2 case by case; bare number rule; `<=`/`>=`/`log` NOT_IMPLEMENTED; case-sensitive names; names with spaces; TR and EN labels → same canonical; DOMAIN; error positions |
| cycles.test.mjs | self reference; 2- and 3-cycles with reported path; SCOPE (type formula → instance param); order stable |
| model.test.mjs | immutability (old project unchanged, untouched objects identical); type edit changes all instances and nothing else; duplicateType copies values/layers, unique names; deleteType IN_USE; loadFamily idempotent; remove cascades |
| constraints.test.mjs | wall bottom/top for each base/top/offset/unconnected combination; level elevation change moves walls, floors, stairs; removeLevel IN_USE; non-story level as constraint |
| walls.test.mjs | layer validation rules; location line offsets for all six options; flip; change type keeps line; L and T joins; hosted cuts (volume = full − openings); attach top to flat and sloped roof |
| slabs-roofs.test.mjs | floor/ceiling heights and areas; shaft cuts; hip, gable, shed on a rectangle; L-shape via roofplan; overhang; extend-to-core; ROOF_SHAPE |
| stairs.test.mjs | risers, riser height warning, landing, ramp slope error/warning, railing path on stair follows pitch |
| rooms.test.mjs | rectangle of walls → area; toggling roomBounding opens/closes the room; separation line splits a room; columns cut the area; computationHeight; unique numbers; NOT_ENCLOSED |
| file.test.mjs | toJSON → fromJSON round trip deep-equal; NOT_OURS, TOO_NEW, INVALID paths; derived values not stored |
| ifc.test.mjs | example project → counts of each entity/relationship in ifc-map.md; Pset names and the listed properties only; type vs occurrence placement of properties; layer set thickness sums; STEP syntax sanity (every `#n=` once, references resolve, header IFC4); same GlobalIds on re-export |
| i18n.test.mjs | every strings.js key in tr and en; every param key and message key used in code has a label |
| brand.test.mjs | no `bimapp`/`vendor` (any case) in any file under bim/public (excluding a `lessons/` folder if lessons are ever served from it) |
| licenses.test.mjs | every file in bim/public/vendor has its licence file and an entry on licenses/index.html |
| objectives.test.mjs | objectives.json is valid; every `inP1: true` id appears in `bim/tests/coverage.json` mapped to at least one test name that exists |
| core-sync.test.mjs | (exists) |
| browser: bim/tests/bench/smoke.mjs | with 3d/tests/bench/chrome.mjs, `node --experimental-websocket`, own php server on a port in 8270–8289: load (TR and EN), no console errors, draw 4 walls, a door, a floor, a room; edit the wall type's layer → all walls thicker in 3D; duplicate type; export IFC (text starts with ISO-10303-21) |

`coverage.json` maps each inP1 objective to tests, e.g. `"2.4.c": ["model.test.mjs#duplicateType", "walls.test.mjs#layers"]`.

## 11. Order of work (suggested)

1. params.js, formula.js + tests. 2. library.js, model.js (+ immutability, types) + tests. 3. evaluate.js with
walls/slabs/parts + constraints/walls tests. 4. rooms, roofs, stairs + tests. 5. project-file + ifc + tests.
6. UI: shell, plan, properties, type editor, tools, 3D, levels; i18n; brand/licences tests; smoke. 7. README
section for P1 and a coverage pass over objectives.json.

## 12. OUT (not in P1)

- Views as objects (plans/ceiling plans as views, sections, elevations, callouts, drafting, 3D views, cameras,
  crop regions, duplicate views), view properties, visibility/graphics, view range (plan cut height is fixed),
  underlay, view templates — P2a.
- Tags (beyond the plain room label), dimensions and dimensional constraints, text, leaders, detail lines and
  components, regions, insulation symbol, schedules, sheets, title blocks, revisions, PDF/DXF output — P2.
- Modify tools other than move/copy/rotate: trim/extend, split, align, offset, mirror, array, scale, pin,
  paste aligned (P1.5). Alt and PageUp have no job (what they do in BimApp is UNVERIFIED, behaviour-map.md §10);
  Esc, Shift, Tab and Space are in (p1b).
- True curved walls (an arc is kept as straight pieces of at most 15°: a curved wall is a chain of short straight
  walls, app/sketch.js); stacked walls, curtain walls, wall profile edits, regions, variable layers,
  layer wrapping, join priorities, slanted walls.
- (Done in p1b: shape editing by dragging the selected element's handles in the plan, besides the typed points of
  the Shape block; behaviour-map.md §10.) Joined wall ends do not follow a dragged end.
- (Done after the P1 reviews: the automatic ceiling ignores separation lines; several walls attached at once; the
  walls of the level below pickable in From walls; an insert's place typed (`reshape {t}`); Rotate by a typed angle;
  columns' Moves with grids; materials duplicated, renamed, recoloured; a loadable family's material parameter as an
  instance parameter (`setParamScope`); a warning for two rooms in one region.)
- Floors with slope (sloped arrows, shape editing of points' heights), extrusion roofs, roof by face, dormers, non-convex roofs other than
  orthogonal L/T/U/plus, fascia/gutters, ceiling grids.
- Stairs other than straight (L, U, spiral, sketched), multistory stairs, stair supports; ramp landings and
  ramp boundaries other than a straight rectangle (p1b: start edge + far edge); railing baluster patterns, railing types per segment.
- In-place families; a family editor with geometry (reference planes, constraints, nested families); global,
  shared and project parameters; text formulas; `log`, `ln`, `exp`; `<=`/`>=` (the program does not have them either).
- Phases, design options, groups, links, worksharing, areas and area plans, room volume settings, materials with
  appearance assets, rendering, topography, structural and MEP elements.
- IFC import; RVT/RFA/RTE files (never).
- Mobile layout; collaboration; accounts; server side.
- Deployment (bim.compu.tr route, DNS) — separate step, see bim/README.md.
